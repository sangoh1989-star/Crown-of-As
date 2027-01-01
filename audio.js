/* ============================================================
   크라운 오브 애쉬 — 전투·마을 사운드 엔진 (audio.js)
   ------------------------------------------------------------
   · 전투 BGM  : 실제 오디오 파일 assets/audio/battle_bgm.mp3 를 HTMLAudioElement(loop=true)로 심리스 루프한다.
                 전투 시작 시 부드러운 페이드 인(1.25초), 전투 종료 시 페이드 아웃(0.85초), 상단 소리/음소거 버튼과 완전 연동.
                 파일 로드·자동재생이 막히면 조용히 예외를 삼키고 게임 진행을 막지 않는다.
   · 마을 BGM  : assets/audio/town_bgm.mp3 — 51.3초 원본 한 곡을 HTMLAudioElement(loop=true)로 되돌려 돈다(0.9.18: 0.9.0 원본 복구).
                 0.9.14 — 시작·재개 때 실제 재생이 시작된 뒤부터 1.5초 사인 곡선 페이드 인(0 → 0.3), 멈출 때 0.9초 페이드 아웃.
   · 효과음    : 외부 음원 0건 — attack(무기별 타격) · skill · spell · crit(강타) · miss(빗나감) · evade(회피) · enemyAttack · guard · guardBlock을
                 Web Audio API로 그 자리에서 합성한다(리미터·리버브 포함).
                 0.5.22 — attack/skill/crit을 날렵한 베기(whoosh) + 짧은 파열 타격 + 90~160Hz 저역 + 얇은 고역 날 스침으로 재설계.
                 0.9.14 — 무기 15종(검·대검·창·낫·맨손·활·석궁·단검·쌍검·완드·지팡이·도끼·폴엑스·메이스·워해머)마다 고유한 합성 설계
                 (WEAPON_ATTACK_BUILDERS)로 나누고, 주문(spell)도 완드·지팡이에 따라 가볍게/깊게 달라진다(피치 ±5% · 필터 ±8% 변주).
   · 음소거    : 설정 모달의 소리 스위치(#setting-sound)가 setMuted()를 부르고 상태는 localStorage('crown-of-ash-muted-v1')에 남는다.
   · AudioContext가 없는 환경(Node 점검 도구 등)에서는 조용한 no-op으로 동작하며, 트리거 횟수는 getStats()로 확인할 수 있다.
   ============================================================ */
(function (global) {
  'use strict';

  const STORAGE_MUTED = 'crown-of-ash-muted-v1';
  const AudioCtor = global.AudioContext || global.webkitAudioContext || null;
  const OfflineCtor = global.OfflineAudioContext || global.webkitOfflineAudioContext || null;

  /* ---------- 음량 설계(마스터 기준) ----------
   * BGM은 실제 MP3(assets/audio/battle_bgm.mp3)를 효과음보다 뒤에 깔리는 음량(0.42)으로 재생해 타격음이 묻히지 않게 한다.
   * 효과음은 Web Audio 마지막 단의 리미터(컴프레서)를 거쳐 합산 피크가 0dBFS를 넘지 않게 한다. */
  const LEVELS = {
    master: 0.82,
    bgm: 0.42,
    sfx: 1.0,
    reverbReturn: 0.3,
    bgmWet: 0.4,
    sfxWet: 0.22
  };

  /* ---------- 전투 BGM 파일·페이드 ---------- */
  const BGM_SRC = 'assets/audio/battle_bgm.mp3';
  const BGM_FADE_IN = 1.25; // 초: 전투 시작 시 0 → LEVELS.bgm
  const BGM_FADE_OUT = 0.85; // 초: 전투 종료 시 현재 음량 → 0
  const BGM_FADE_IMMEDIATE = 0.08; // 초: 즉시 정지(새 전투로 교체·음소거)
  const BGM_FADE_STEP_MS = 40; // element.volume 보간 간격

  /* ---------- 작은 수학 도구 ---------- */
  let rngState = 0x2545f491;
  function rnd() {
    rngState ^= rngState << 13;
    rngState >>>= 0;
    rngState ^= rngState >>> 17;
    rngState ^= rngState << 5;
    rngState >>>= 0;
    return rngState / 4294967296;
  }
  const clampFreq = f => Math.max(20, Math.min(18000, f));
  const nowSec = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) / 1000;

  /* ---------- 노드 도우미 ---------- */
  function gainNode(ctx, value = 1) {
    const g = ctx.createGain();
    g.gain.value = value;
    return g;
  }
  function biquad(ctx, type, freq, q = 0.7) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = clampFreq(freq);
    if (q !== undefined && q !== null) f.Q.value = q;
    return f;
  }
  /* 어택 → 지수 감쇠: 시작·끝에 클릭(뚝 끊김)이 없도록 0.0001에서 오르내린다. */
  function decayEnv(param, t, { attack = 0.004, peak = 0.5, decay = 0.2, hold = 0 }) {
    const a = Math.max(0.0005, attack);
    const p = Math.max(0.0002, peak);
    const endT = t + a + hold + Math.max(0.01, decay);
    param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(p, t + a);
    if (hold > 0) param.setValueAtTime(p, t + a + hold);
    param.exponentialRampToValueAtTime(0.0001, endT);
    param.setValueAtTime(0, endT + 0.001);
    return endT;
  }
  function osc(ctx, type, freq, t, dur, opts = {}) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(clampFreq(freq), t);
    if (opts.glideTo != null) o.frequency.exponentialRampToValueAtTime(clampFreq(opts.glideTo), t + (opts.glideTime ?? dur));
    if (opts.detune) o.detune.setValueAtTime(opts.detune, t);
    o.start(t);
    o.stop(t + Math.max(0.01, dur) + 0.06);
    return o;
  }
  function noiseSrc(ctx, buffer, t, dur, offset = null) {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    const span = Math.max(0.05, buffer.duration - 0.6);
    const off = offset == null ? rnd() * span : Math.max(0, offset % span);
    s.start(t, off);
    s.stop(t + Math.max(0.01, dur) + 0.04);
    return s;
  }

  /* ---------- 결정적 노이즈 버퍼 · 돌 성당 리버브 임펄스 ---------- */
  function makeNoiseBuffer(ctx, seconds = 2.5) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let s = 0x9e3779b9;
    for (let i = 0; i < len; i++) {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      data[i] = (s / 4294967296) * 2 - 1;
    }
    return buf;
  }
  function makeImpulseResponse(ctx, seconds = 2.7) {
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * seconds));
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let s = 0x1a2b3c4d + ch * 7919;
      for (let i = 0; i < len; i++) {
        s ^= s << 13;
        s >>>= 0;
        s ^= s >>> 17;
        s ^= s << 5;
        s >>>= 0;
        const r = (s / 4294967296) * 2 - 1;
        const x = i / len;
        /* 초기 반사가 조금 늦게 차오른 뒤 길게 잦아드는 돌 계단식 잔향 */
        const env = Math.pow(1 - x, 2.6) * (1 - Math.exp(-i / (sr * 0.018)));
        d[i] = r * env;
      }
    }
    return buf;
  }

  /* ---------- 믹서 그래프 ----------
   *   sfx ─┐                       ┌─ (dry) ────────────────────────────┐
   *        ├─→ limiter ─→ master ─→ destination
   *   bgm ─┘   ↑
   *   revIn → lowpass → convolver → revOut ─┘
   */
  function createMix(ctx, destination, opts = {}) {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 14;
    limiter.ratio.value = 9;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.22;

    const master = gainNode(ctx, opts.master != null ? opts.master : LEVELS.master);
    limiter.connect(master);
    master.connect(destination);

    const sfx = gainNode(ctx, opts.sfx != null ? opts.sfx : LEVELS.sfx);
    sfx.connect(limiter);

    const bgm = gainNode(ctx, 0);
    bgm.connect(limiter);

    const revIn = gainNode(ctx, 1);
    const revDark = biquad(ctx, 'lowpass', 3600, 0.7);
    const convolver = ctx.createConvolver();
    convolver.buffer = makeImpulseResponse(ctx, 2.7);
    const revOut = gainNode(ctx, opts.reverbReturn != null ? opts.reverbReturn : LEVELS.reverbReturn);
    revIn.connect(revDark);
    revDark.connect(convolver);
    convolver.connect(revOut);
    revOut.connect(limiter);

    const bgmWet = gainNode(ctx, opts.bgmWet != null ? opts.bgmWet : LEVELS.bgmWet);
    bgm.connect(bgmWet);
    bgmWet.connect(revIn);

    return { ctx, limiter, master, sfx, bgm, revIn, convolver, revOut, bgmWet, noise: makeNoiseBuffer(ctx, 2.5) };
  }

  /* 출력 버스: 이펙트의 공통 꼬리. dry는 sfx로, wet은 리버브로 보낸다. */
  function voiceOut(mix, { dry = 1, wet = 0.25 } = {}) {
    const ctx = mix.ctx;
    const out = gainNode(ctx, dry);
    out.connect(mix.sfx);
    if (wet > 0) {
      const send = gainNode(ctx, wet);
      out.connect(send);
      send.connect(mix.revIn);
    }
    return out;
  }

  /* ============================================================
     효과음 합성 — 공격 · 스킬 · 주문 · 빗나감 · 회피 · 크리티컬 · 적 공격 · 방어
     ============================================================ */

  /* ============================================================
     0.5.22 — 공격 효과음 전면 재설계
     곡괭이처럼 둔탁하던(저역 사인 165→48Hz 0.2초 + 500~1200Hz 강철 덩어리) 소리를 걷어 내고,
     날렵한 공기 베기(whoosh) → 찰나의 파열 어택 → 따뜻하고 짧은 저역(90~160Hz, 80~110ms) →
     아주 얇은 고역 날 스침(3~6kHz)만 남긴 전통 RPG 검격으로 바꿨다.
     연속으로 때려도 같은 소리가 반복되지 않게 피치 ±5% · 필터 중심 ±8% 랜덤 변주를 넣는다.
     ============================================================ */
  /* 0.9.14 — 무기 15종(검·대검·창·낫·맨손·활·석궁·단검·쌍검·완드·지팡이·도끼·폴엑스·메이스·워해머)별 타격음 톤 표.
     17계열(family)과 맨손('')을 모두 15무기 키 하나로 묶고, 무기마다 고유한 합성 설계(WEAPON_ATTACK_BUILDERS)로 보낸다. */
  const ATTACK_FAMILY_TONES = {
    unarmed: { weapon: 'unarmed', kind: 'impact', pitch: 1.0, weight: 0.85 },
    dagger: { weapon: 'dagger', kind: 'slash', pitch: 1.1, weight: 0.82 },
    shortsword: { weapon: 'sword', kind: 'slash', pitch: 1.04, weight: 0.95 },
    longsword: { weapon: 'sword', kind: 'slash', pitch: 1.0, weight: 1.0 },
    sword: { weapon: 'sword', kind: 'slash', pitch: 1.0, weight: 1.0 },
    dao: { weapon: 'sword', kind: 'slash', pitch: 1.02, weight: 0.98 },
    dualsword: { weapon: 'dualsword', kind: 'slash', pitch: 1.08, weight: 0.9 },
    greatsword: { weapon: 'greatsword', kind: 'slash', pitch: 0.9, weight: 1.16 },
    scythe: { weapon: 'scythe', kind: 'slash', pitch: 0.96, weight: 1.08 },
    axe: { weapon: 'axe', kind: 'cleave', pitch: 0.95, weight: 1.08 },
    poleaxe: { weapon: 'poleaxe', kind: 'cleave', pitch: 0.93, weight: 1.12 },
    spear: { weapon: 'spear', kind: 'thrust', pitch: 1.02, weight: 1.0 },
    mace: { weapon: 'mace', kind: 'blunt', pitch: 0.96, weight: 1.1 },
    battlemace: { weapon: 'mace', kind: 'blunt', pitch: 0.94, weight: 1.14 },
    warhammer: { weapon: 'warhammer', kind: 'blunt', pitch: 0.88, weight: 1.22 },
    hammer: { weapon: 'warhammer', kind: 'blunt', pitch: 0.9, weight: 1.2 },
    bow: { weapon: 'bow', kind: 'bow', pitch: 1.0, weight: 0.95 },
    longbow: { weapon: 'bow', kind: 'bow', pitch: 0.94, weight: 1.05 },
    crossbow: { weapon: 'crossbow', kind: 'bow', pitch: 0.9, weight: 1.0 },
    staff: { weapon: 'staff', kind: 'magic', pitch: 1.0, weight: 1.0 },
    wand: { weapon: 'wand', kind: 'magic', pitch: 1.1, weight: 0.9 }
  };
  /* 무기 15종 키 — 검 계열(숏소드·롱소드·검·도)은 sword, 배틀메이스는 mace, 장궁은 bow, 망치는 warhammer, 빈 계열은 맨손. */
  const WEAPON_SFX_KEYS = ['sword', 'greatsword', 'spear', 'scythe', 'unarmed', 'bow', 'crossbow', 'dagger', 'dualsword', 'wand', 'staff', 'axe', 'poleaxe', 'mace', 'warhammer'];
  /* 타격(소리)이 터지는 시점 — 무기마다 바람을 가르는 앞길이 조금씩 다르다(쌍검은 두 번째 타격). */
  const WEAPON_HIT_LEADS = {
    sword: 0.045, dagger: 0.04, dualsword: 0.114, greatsword: 0.075, scythe: 0.075, axe: 0.06, poleaxe: 0.065,
    spear: 0.03, mace: 0.045, warhammer: 0.05, bow: 0.045, crossbow: 0.03, unarmed: 0.03, wand: 0.045, staff: 0.07
  };
  function attackToneFor(family) {
    if (family === '' || family == null) return ATTACK_FAMILY_TONES.unarmed;
    return ATTACK_FAMILY_TONES[family] || ATTACK_FAMILY_TONES.longsword;
  }
  function hitLeadOf(weapon) {
    return WEAPON_HIT_LEADS[weapon] != null ? WEAPON_HIT_LEADS[weapon] : 0.045;
  }

  function vary(amount) {
    return 1 + (rnd() - 0.5) * 2 * amount; // ±amount
  }
  /* 필터를 거친 노이즈 한 겹: freqPath([[sec, Hz], ...])로 스윕하고 decayEnv로 감쇠한다 */
  function noiseLayer(mix, out, t, opts) {
    const ctx = mix.ctx;
    const dur = Math.max(0.02, opts.dur);
    const src = noiseSrc(ctx, mix.noise, t, dur + 0.05);
    let node = src;
    if (opts.hp) {
      const hp = biquad(ctx, 'highpass', opts.hp, opts.hpQ ?? 0.6);
      node.connect(hp);
      node = hp;
    }
    const flt = biquad(ctx, opts.filter || 'bandpass', opts.freq, opts.q ?? 0.8);
    if (Array.isArray(opts.freqPath)) {
      const p0 = opts.freqPath[0];
      flt.frequency.setValueAtTime(clampFreq(p0[1]), t + p0[0]);
      for (let i = 1; i < opts.freqPath.length; i++)
        flt.frequency.exponentialRampToValueAtTime(clampFreq(opts.freqPath[i][1]), t + opts.freqPath[i][0]);
    }
    if (opts.qTo != null) {
      flt.Q.setValueAtTime(opts.q ?? 0.8, t);
      flt.Q.linearRampToValueAtTime(opts.qTo, t + Math.max(0.01, opts.qTime ?? dur));
    }
    node.connect(flt);
    const g = gainNode(ctx, 0);
    decayEnv(g.gain, t, {
      attack: opts.attack ?? 0.002,
      peak: opts.peak,
      decay: opts.decay ?? dur,
      hold: opts.hold ?? 0
    });
    flt.connect(g);
    g.connect(out);
    return g;
  }

  /* ---------- 무기별 타격음 공용 조각 (0.9.14) ---------- */

  /* 칼날·창끝이 닿는 찰나의 파열 — 날카로운 파열 + 고역 틱 + 살붙은 크랙 */
  function bladeImpact(mix, out, hit, { p, fc, heavy = 1, crack = 0.58, tick = 0.3, flesh = 0.34 }) {
    const boost = Math.max(0, heavy - 1);
    noiseLayer(mix, out, hit, {
      dur: 0.05, filter: 'bandpass', freq: 3400 * p * fc,
      freqPath: [[0, 3800 * p * fc], [0.04, 1900 * p * fc]],
      q: 0.72, attack: 0.0012, peak: crack + 0.08 * boost, decay: 0.036
    });
    noiseLayer(mix, out, hit, { dur: 0.022, filter: 'highpass', freq: 5600 * p * fc, q: 0.6, attack: 0.0008, peak: tick, decay: 0.016 });
    noiseLayer(mix, out, hit, {
      dur: 0.06, filter: 'bandpass', freq: 1700 * p * fc,
      freqPath: [[0, 2100 * p * fc], [0.035, 980 * p * fc]],
      q: 0.85, attack: 0.0015, peak: flesh + 0.04 * boost, decay: 0.045
    });
  }
  /* 칼날이 남기는 얇은 금속 울림 — 좁은 고역 노이즈 "싱" + 부분음 몇 개 */
  function bladeRing(mix, out, hit, { p, fc, partials, noiseF, decay, peak, mix: ringMix = 0.05 }) {
    const ctx = mix.ctx;
    noiseLayer(mix, out, hit + 0.002, {
      dur: decay, filter: 'bandpass', freq: noiseF * p * fc,
      freqPath: [[0, noiseF * 1.12 * p * fc], [decay * (0.9), noiseF * 0.8 * p * fc]],
      q: 2.2, qTo: 1.4, qTime: decay * 0.9, attack: 0.004, peak, decay: decay * 0.95
    });
    const ring = gainNode(ctx, ringMix);
    ring.connect(out);
    partials.forEach((f, i) => {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.004, peak: 0.9 - i * 0.25, decay: Math.max(0.02, decay * (1 - i * 0.22)) });
      osc(ctx, i ? 'sine' : 'triangle', f * p * fc, hit, decay * 1.5).connect(g);
      g.connect(ring);
    });
  }
  /* 0.9.18 — 도끼·둔기용 짧고 둔탁한 쇠붙이 부딪힘. bladeRing과 달리 삼각파·긴 피치 글라이드·긴 현 울림을 쓰지 않고,
     사인 부분음과 짧은 금속 노이즈만 남겨 활 시위가 튕기는 소리와 확실히 갈린다. */
  function dullClank(mix, out, hit, { p, fc, partials, noiseF, decay = 0.06, peak = 0.1, mix: clankMix = 0.035 }) {
    const ctx = mix.ctx;
    noiseLayer(mix, out, hit, {
      dur: decay, filter: 'bandpass', freq: noiseF * p * fc,
      freqPath: [[0, noiseF * 1.08 * p * fc], [decay, noiseF * 0.82 * p * fc]],
      q: 1.1, qTo: 0.75, qTime: decay, attack: 0.0012, peak, decay: decay * 0.9
    });
    const ring = gainNode(ctx, clankMix);
    ring.connect(out);
    partials.forEach((f, i) => {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.0012, peak: 0.8 - i * 0.25, decay: Math.max(0.02, decay * (1 - i * 0.18)) });
      osc(ctx, 'sine', f * p * fc, hit, decay * 1.3).connect(g);
      g.connect(ring);
    });
  }
  /* 묵직한 몸통 저역 — 사인파가 f0→f1로 빠르게 떨어지고, 삼각파(tri>0)가 아래를 받친다 */
  function bodyLow(ctx, out, hit, { f0, f1, peak, decay, glide = 0.032, tri = 0.13, type = 'sine' }) {
    const g = gainNode(ctx, 0);
    decayEnv(g.gain, hit, { attack: 0.003, peak, decay });
    osc(ctx, type, f0, hit, decay + 0.07, { glideTo: f1, glideTime: glide }).connect(g);
    g.connect(out);
    if (tri > 0) {
      const g2 = gainNode(ctx, 0);
      decayEnv(g2.gain, hit, { attack: 0.004, peak: tri, decay: Math.max(0.03, decay * 0.8) });
      osc(ctx, 'triangle', f0 * 0.72, hit, decay + 0.04, { glideTo: f0 * 0.5, glideTime: glide + 0.008 }).connect(g2);
      g2.connect(out);
    }
  }
  /* 마법 차임 한 음 — 반짝이는 사인/삼각 종소리 */
  function chime(ctx, out, t, freq, { peak = 0.14, decay = 0.25, type = 'sine', detune = 0 } = {}) {
    const g = gainNode(ctx, 0);
    decayEnv(g.gain, t, { attack: 0.004, peak, decay });
    osc(ctx, type, freq, t, decay + 0.05, { detune }).connect(g);
    g.connect(out);
    return g;
  }

  /* ---------- 무기 15종 타격음 ---------- */

  /* 검(숏소드·롱소드·검·도): 날카롭고 매끄러운 금속 베기 — 바람 스윽 + 선명한 파열 + 얇은 날 울림 */
  function buildSwordSlash(mix, out, t, { p, fc, heavy, lead }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    const boost = Math.max(0, heavy - 1);
    noiseLayer(mix, out, t, {
      dur: 0.15, hp: 420, hpQ: 0.5, filter: 'bandpass', freq: 900 * p * fc,
      freqPath: [[0, 900 * p * fc], [0.042, 5600 * p * fc], [0.11, 3600 * p * fc], [0.15, 1900 * p * fc]],
      q: 0.62, qTo: 0.5, qTime: 0.14, attack: 0.032, peak: 0.45 + 0.05 * boost, decay: 0.105 + 0.025 * boost
    });
    noiseLayer(mix, out, t, {
      dur: 0.12, hp: 2500, hpQ: 0.5, filter: 'bandpass', freq: 5200 * p * fc,
      freqPath: [[0, 4000 * p * fc], [0.04, 6400 * p * fc], [0.12, 5200 * p * fc]],
      q: 0.55, attack: 0.032, peak: 0.19 + 0.04 * boost, decay: 0.08
    });
    bladeImpact(mix, out, hit, { p, fc, heavy });
    bladeRing(mix, out, hit, { p, fc, partials: [3950, 5850], noiseF: 4800, decay: 0.13, peak: 0.11, mix: 0.05 });
    bodyLow(ctx, out, hit, { f0: 156 * p, f1: 90 * p, peak: 0.5 + 0.08 * boost, decay: 0.088, glide: 0.032, tri: 0.13 + 0.03 * boost });
  }

  /* 단검: 가볍고 날카로운 휙 + 짧은 찔림 — 높고 얇게, 몸통은 작게 */
  function buildDaggerStrike(mix, out, t, { p, fc, heavy, lead }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    noiseLayer(mix, out, t, {
      dur: 0.09, hp: 900, hpQ: 0.5, filter: 'bandpass', freq: 1700 * p * fc,
      freqPath: [[0, 1700 * p * fc], [0.028, 7200 * p * fc], [0.09, 4600 * p * fc]],
      q: 0.8, qTo: 0.6, qTime: 0.085, attack: 0.012, peak: 0.36 + 0.04 * Math.max(0, heavy - 1), decay: 0.06
    });
    /* 찌르는 순간의 얇은 파열 — 4.8k → 2.6k */
    noiseLayer(mix, out, hit, {
      dur: 0.03, filter: 'bandpass', freq: 4800 * p * fc,
      freqPath: [[0, 5200 * p * fc], [0.025, 2600 * p * fc]],
      q: 0.9, attack: 0.001, peak: 0.52, decay: 0.024
    });
    noiseLayer(mix, out, hit, { dur: 0.016, filter: 'highpass', freq: 6500 * p * fc, q: 0.6, attack: 0.0007, peak: 0.3, decay: 0.011 });
    /* 찌르는 살점의 아주 짧은 파열 */
    noiseLayer(mix, out, hit, {
      dur: 0.035, filter: 'bandpass', freq: 2300 * p * fc,
      freqPath: [[0, 2600 * p * fc], [0.025, 1400 * p * fc]],
      q: 0.9, attack: 0.0012, peak: 0.26, decay: 0.026
    });
    bodyLow(ctx, out, hit, { f0: 212 * p, f1: 128 * p, peak: 0.3, decay: 0.045, glide: 0.018, tri: 0.07 });
    bladeRing(mix, out, hit, { p, fc, partials: [6200, 8800], noiseF: 6400, decay: 0.085, peak: 0.1, mix: 0.045 });
  }

  /* 쌍검: 빠른 2연타 — 왼→오 첫 베기 뒤 곧바로 오→왼 두 번째 베기(조금 더 크게) */
  function buildDualSlash(mix, out, t, { p, fc, heavy, lead }) {
    const ctx = mix.ctx;
    const boost = Math.max(0, heavy - 1);
    const strike = (at, hit, spec) => {
      const sub = gainNode(ctx, spec.gain);
      panSweep(ctx, sub, out, at, 0.14, spec.panFrom, spec.panTo);
      noiseLayer(mix, sub, at, {
        dur: 0.11, hp: 700, hpQ: 0.5, filter: 'bandpass', freq: 1300 * p * fc,
        freqPath: [[0, 1300 * p * fc], [0.03, 6000 * p * fc], [0.11, 3400 * p * fc]],
        q: 0.7, qTo: 0.55, qTime: 0.1, attack: 0.02, peak: 0.4, decay: 0.075
      });
      noiseLayer(mix, sub, hit, {
        dur: 0.04, filter: 'bandpass', freq: 3900 * p * fc,
        freqPath: [[0, 4300 * p * fc], [0.035, 2100 * p * fc]],
        q: 0.8, attack: 0.0011, peak: 0.5, decay: 0.03
      });
      noiseLayer(mix, sub, hit, { dur: 0.018, filter: 'highpass', freq: 6000 * p * fc, q: 0.6, attack: 0.0008, peak: 0.26, decay: 0.013 });
      noiseLayer(mix, sub, hit, {
        dur: 0.05, filter: 'bandpass', freq: 1900 * p * fc,
        freqPath: [[0, 2300 * p * fc], [0.03, 1100 * p * fc]],
        q: 0.88, attack: 0.0014, peak: 0.28, decay: 0.038
      });
    };
    const hit1 = t + 0.042;
    const hit2 = t + lead;
    strike(t, hit1, { panFrom: -0.5, panTo: -0.12, gain: 0.9 });
    strike(hit2 - 0.042, hit2, { panFrom: 0.5, panTo: 0.12, gain: 1.05 });
    bodyLow(ctx, out, hit1, { f0: 184 * p, f1: 110 * p, peak: 0.3, decay: 0.06, glide: 0.024, tri: 0.07 });
    bodyLow(ctx, out, hit2, { f0: 156 * p, f1: 92 * p, peak: 0.46 + 0.06 * boost, decay: 0.075, glide: 0.026, tri: 0.1 });
    bladeRing(mix, out, hit2, { p, fc, partials: [4100, 6050], noiseF: 5000, decay: 0.11, peak: 0.1, mix: 0.05 });
  }

  /* 대검: 넓고 깊은 바람 가르기 + 묵직한 베기 충격 + 깊은 저역 */
  function buildGreatswordSlash(mix, out, t, { p, fc, heavy, lead }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    const boost = Math.max(0, heavy - 1);
    /* 넓고 깊은 바람 — 520 → 4.3k → 2.4k → 1.1k, 0.24초 */
    noiseLayer(mix, out, t, {
      dur: 0.24, hp: 260, hpQ: 0.5, filter: 'bandpass', freq: 520 * p * fc,
      freqPath: [[0, 520 * p * fc], [0.06, 4300 * p * fc], [0.15, 2400 * p * fc], [0.24, 1100 * p * fc]],
      q: 0.55, qTo: 0.45, qTime: 0.22, attack: 0.062, peak: 0.56, decay: 0.17
    });
    /* 아래로 깔리는 무게감 있는 바람 — 로우패스 260 → 900Hz */
    noiseLayer(mix, out, t, {
      dur: 0.22, filter: 'lowpass', freq: 260 * p * fc,
      freqPath: [[0, 260 * p * fc], [0.07, 900 * p * fc], [0.22, 380 * p * fc]],
      q: 0.7, attack: 0.06, peak: 0.3, decay: 0.16
    });
    noiseLayer(mix, out, t, {
      dur: 0.18, hp: 2200, hpQ: 0.5, filter: 'bandpass', freq: 4600 * p * fc,
      freqPath: [[0, 3600 * p * fc], [0.06, 6500 * p * fc], [0.18, 4800 * p * fc]],
      q: 0.55, attack: 0.055, peak: 0.24, decay: 0.12
    });
    bladeImpact(mix, out, hit, { p, fc, heavy, crack: 0.72, tick: 0.36, flesh: 0.46 });
    bladeRing(mix, out, hit, { p: p * 0.86, fc, partials: [2850, 4250], noiseF: 3900, decay: 0.3, peak: 0.15, mix: 0.06 });
    bodyLow(ctx, out, hit, { f0: 118 * p, f1: 54 * p, peak: 0.76 + 0.08 * boost, decay: 0.2, glide: 0.06, tri: 0.36 });
    bodyLow(ctx, out, hit + 0.004, { f0: 78 * p, f1: 40 * p, peak: 0.34, decay: 0.28, glide: 0.1, tri: 0 });
  }

  /* 낫: 크게 원을 그리는 넓은 바람(가느다란 휘익) + 길게 살을 가르는 베기 */
  function buildScytheSweep(mix, out, t, { p, fc, heavy, lead }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    const boost = Math.max(0, heavy - 1);
    noiseLayer(mix, out, t, {
      dur: 0.26, hp: 300, hpQ: 0.5, filter: 'bandpass', freq: 680 * p * fc,
      freqPath: [[0, 680 * p * fc], [0.07, 5200 * p * fc], [0.17, 1700 * p * fc], [0.26, 720 * p * fc]],
      q: 0.5, qTo: 1.7, qTime: 0.2, attack: 0.07, peak: 0.52, decay: 0.18
    });
    /* 낫날이 허공을 가르는 가느다란 휘익 — 5.2k → 7.4k → 3.8k */
    noiseLayer(mix, out, t + 0.02, {
      dur: 0.2, hp: 2000, hpQ: 0.5, filter: 'bandpass', freq: 5200 * p * fc,
      freqPath: [[0, 5200 * p * fc], [0.08, 7400 * p * fc], [0.2, 3800 * p * fc]],
      q: 1.6, qTo: 0.9, qTime: 0.2, attack: 0.06, peak: 0.22, decay: 0.13
    });
    noiseLayer(mix, out, t, {
      dur: 0.24, filter: 'lowpass', freq: 240 * p * fc,
      freqPath: [[0, 240 * p * fc], [0.08, 700 * p * fc], [0.24, 300 * p * fc]],
      q: 0.7, attack: 0.07, peak: 0.24, decay: 0.17
    });
    /* 쓸어 베는 충격 — 파열은 조금 부드럽지만 살을 길게 가른다 */
    bladeImpact(mix, out, hit, { p: p * 0.96, fc, heavy, crack: 0.6, tick: 0.32, flesh: 0.42 });
    noiseLayer(mix, out, hit + 0.01, {
      dur: 0.11, filter: 'bandpass', freq: 1500 * p * fc,
      freqPath: [[0, 1900 * p * fc], [0.06, 1000 * p * fc], [0.11, 760 * p * fc]],
      q: 0.75, attack: 0.004, peak: 0.3, decay: 0.085
    });
    bladeRing(mix, out, hit, { p: p * 0.9, fc, partials: [3450, 5175], noiseF: 4300, decay: 0.32, peak: 0.14, mix: 0.055 });
    bodyLow(ctx, out, hit, { f0: 128 * p, f1: 62 * p, peak: 0.58 + 0.06 * boost, decay: 0.17, glide: 0.05, tri: 0.26 });
  }

  /* 도끼: 묵직하게 찍어 장작이 쪼개지는 "쩍" — 크런치 + 나무 갈라짐 세 마디 + 둔탁한 공명 */
  function buildAxeChop(mix, out, t, { p, fc, heavy, lead }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    const boost = Math.max(0, heavy - 1);
    noiseLayer(mix, out, t, {
      dur: 0.1, hp: 420, hpQ: 0.5, filter: 'bandpass', freq: 900 * p * fc,
      freqPath: [[0, 800 * p * fc], [0.03, 3800 * p * fc], [0.1, 2100 * p * fc]],
      q: 0.62, attack: 0.03, peak: 0.38, decay: 0.065
    });
    /* 도끼날이 파고드는 충격 — 1.7k → 600Hz로 무겁게 내려앉는다 */
    noiseLayer(mix, out, hit, {
      dur: 0.085, filter: 'bandpass', freq: 1700 * p * fc,
      freqPath: [[0, 2000 * p * fc], [0.03, 1050 * p * fc], [0.085, 600 * p * fc]],
      q: 0.7, attack: 0.0014, peak: 0.68 + 0.06 * boost, decay: 0.06
    });
    /* 장작이 쪼개지는 "쩍" — 아주 짧은 고역 파열 세 마디 */
    noiseLayer(mix, out, hit, { dur: 0.02, filter: 'highpass', freq: 4200 * p * fc, q: 0.6, attack: 0.0007, peak: 0.34, decay: 0.012 });
    noiseLayer(mix, out, hit + 0.014, { dur: 0.02, filter: 'bandpass', freq: 2600 * p * fc, q: 1.3, attack: 0.001, peak: 0.3, decay: 0.016 });
    noiseLayer(mix, out, hit + 0.03, { dur: 0.024, filter: 'bandpass', freq: 1900 * p * fc, q: 1.4, attack: 0.001, peak: 0.2, decay: 0.02 });
    /* 쪼개지는 나무의 둔탁한 공명 — 아주 짧은 노크 */
    noiseLayer(mix, out, hit + 0.004, { dur: 0.07, filter: 'bandpass', freq: 420 * p, q: 2.6, attack: 0.003, peak: 0.24, decay: 0.06 });
    /* 0.9.18 — 저역은 짧은 사인 펀치만(삼각파·긴 피치 글라이드 없음), 쇳날 울림은 짧고 거칠게 */
    bodyLow(ctx, out, hit, { f0: 116 * p, f1: 90 * p, peak: 0.66 + 0.06 * boost, decay: 0.085, glide: 0.012, tri: 0 });
    dullClank(mix, out, hit, { p, fc, partials: [1040, 1560], noiseF: 1900, decay: 0.055, peak: 0.07, mix: 0.035 });
  }

  /* 폴엑스: 긴 자루를 휘두르는 깊은 바람 + 단단한 강철 충격 + 오래 남는 날 울림 */
  function buildPoleaxeChop(mix, out, t, { p, fc, heavy, lead }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    const boost = Math.max(0, heavy - 1);
    noiseLayer(mix, out, t, {
      dur: 0.13, hp: 360, hpQ: 0.5, filter: 'bandpass', freq: 720 * p * fc,
      freqPath: [[0, 650 * p * fc], [0.04, 3600 * p * fc], [0.13, 1500 * p * fc]],
      q: 0.58, qTo: 0.5, qTime: 0.12, attack: 0.045, peak: 0.4, decay: 0.085
    });
    noiseLayer(mix, out, hit, {
      dur: 0.1, filter: 'bandpass', freq: 1500 * p * fc,
      freqPath: [[0, 1900 * p * fc], [0.035, 950 * p * fc], [0.1, 520 * p * fc]],
      q: 0.72, attack: 0.0013, peak: 0.72 + 0.06 * boost, decay: 0.072
    });
    noiseLayer(mix, out, hit, { dur: 0.022, filter: 'highpass', freq: 4400 * p * fc, q: 0.6, attack: 0.0007, peak: 0.34, decay: 0.013 });
    noiseLayer(mix, out, hit + 0.016, { dur: 0.022, filter: 'bandpass', freq: 2300 * p * fc, q: 1.3, attack: 0.001, peak: 0.26, decay: 0.018 });
    /* 0.9.18 — 강철 날의 울림은 도끼보다 조금 단단하되 짧게 끊고(긴 현 울림 없음), 저역은 짧은 사인 펀치만 */
    dullClank(mix, out, hit, { p, fc, partials: [1180, 1720], noiseF: 2100, decay: 0.065, peak: 0.08, mix: 0.04 });
    bodyLow(ctx, out, hit, { f0: 104 * p, f1: 78 * p, peak: 0.72 + 0.06 * boost, decay: 0.1, glide: 0.014, tri: 0 });
  }

  /* 창: 짧은 직선 찌르기 바람 + 날카로운 관통 + 자루가 손에 전하는 "툭" */
  function buildSpearThrust(mix, out, t, { p, fc, heavy, lead }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    noiseLayer(mix, out, t, {
      dur: 0.085, hp: 900, hpQ: 0.5, filter: 'bandpass', freq: 2200 * p * fc,
      freqPath: [[0, 2200 * p * fc], [0.022, 5600 * p * fc], [0.085, 4400 * p * fc]],
      q: 1.5, qTo: 1.1, qTime: 0.08, attack: 0.011, peak: 0.4 + 0.04 * Math.max(0, heavy - 1), decay: 0.05
    });
    /* 창끝이 꿰뚫는 날카로운 관통 — 4.4k → 2.4k */
    noiseLayer(mix, out, hit, {
      dur: 0.035, filter: 'bandpass', freq: 4400 * p * fc,
      freqPath: [[0, 4600 * p * fc], [0.03, 2400 * p * fc]],
      q: 0.85, attack: 0.001, peak: 0.62, decay: 0.028
    });
    noiseLayer(mix, out, hit, { dur: 0.016, filter: 'highpass', freq: 6500 * p * fc, q: 0.6, attack: 0.0007, peak: 0.32, decay: 0.011 });
    noiseLayer(mix, out, hit, {
      dur: 0.05, filter: 'bandpass', freq: 2100 * p * fc,
      freqPath: [[0, 2500 * p * fc], [0.03, 1200 * p * fc]],
      q: 0.9, attack: 0.0013, peak: 0.34, decay: 0.036
    });
    bodyLow(ctx, out, hit, { f0: 232 * p, f1: 138 * p, peak: 0.46, decay: 0.052, glide: 0.018, tri: 0.12 });
    bladeRing(mix, out, hit, { p: p * 1.02, fc, partials: [3100, 4650], noiseF: 3800, decay: 0.1, peak: 0.09, mix: 0.04 });
  }

  /* 메이스·워해머: 묵직한 저역 쿵 + 갑옷·뼈가 울리는 금속 공명 — 망치는 더 깊고 크게, 초저역까지 */
  function buildBluntStrike(mix, out, t, { p, fc, heavy, weapon, lead }) {
    const ctx = mix.ctx;
    const hammer = weapon === 'warhammer';
    const hit = t + lead;
    const boost = Math.max(0, heavy - 1);
    noiseLayer(mix, out, t, {
      dur: hammer ? 0.1 : 0.085, hp: 500, hpQ: 0.5, filter: 'bandpass', freq: 1300 * p * fc,
      freqPath: [[0, 1000 * p * fc], [0.03, 4200 * p * fc], [hammer ? 0.1 : 0.085, 2600 * p * fc]],
      q: 0.58, attack: 0.02, peak: 0.34 + 0.04 * boost, decay: 0.055
    });
    /* 부서지는 크런치 */
    noiseLayer(mix, out, hit, {
      dur: hammer ? 0.1 : 0.085, filter: 'bandpass', freq: 2000 * p * fc,
      freqPath: [[0, (hammer ? 1900 : 2300) * p * fc], [0.035, 1100 * p * fc], [hammer ? 0.1 : 0.085, (hammer ? 520 : 850) * p * fc]],
      q: 0.62, attack: 0.0015, peak: (hammer ? 0.78 : 0.64) + 0.06 * boost, decay: hammer ? 0.072 : 0.058
    });
    noiseLayer(mix, out, hit, { dur: 0.024, filter: 'highpass', freq: (hammer ? 3800 : 4400) * p * fc, q: 0.6, attack: 0.0008, peak: hammer ? 0.3 : 0.34, decay: 0.016 });
    /* 갑옷·뼈가 울리는 둔탁한 금속 공명 — 0.9.18: 삼각파·긴 저역 글라이드를 걷어 내고 사인 부분음만 짧게 남긴다(활줄 튕김 제거) */
    {
      const ring = gainNode(ctx, hammer ? 0.055 : 0.045);
      ring.connect(out);
      /* 비화성(inharmonic) 사인 부분음 — 음정이 남지 않게 살짝 어긋난 간격 */
      const partials = hammer ? [517, 801, 1213, 1667] : [603, 947, 1461];
      const amps = hammer ? [1, 0.8, 0.6, 0.4] : [1, 0.75, 0.5];
      const d0 = hammer ? 0.13 : 0.09;
      partials.forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: 0.0018, peak: amps[i], decay: Math.max(0.03, d0 - i * 0.035) });
        osc(ctx, 'sine', f * p, hit, d0 + 0.05).connect(g);
        g.connect(ring);
      });
    }
    /* 뼈·나무가 울리는 둔탁한 노크 */
    noiseLayer(mix, out, hit + 0.002, { dur: 0.06, filter: 'bandpass', freq: (hammer ? 260 : 330) * p, q: 2.4, attack: 0.002, peak: hammer ? 0.26 : 0.2, decay: 0.05 });
    /* 묵직한 저역 쿵 */
    /* 0.9.18 — 묵직한 "쿵/퍽" 저역 타격감만: 짧은 사인 서브 펀치(삼각파 0 · 긴 피치 글라이드 없음) */
    if (hammer) {
      bodyLow(ctx, out, hit, { f0: 95 * p, f1: 42 * p, peak: 0.92 + 0.05 * boost, decay: 0.105, glide: 0.018, tri: 0 });
      bodyLow(ctx, out, hit + 0.004, { f0: 64 * p, f1: 42 * p, peak: 0.34, decay: 0.13, glide: 0.02, tri: 0 });
    } else {
      bodyLow(ctx, out, hit, { f0: 118 * p, f1: 56 * p, peak: 0.74 + 0.05 * boost, decay: 0.09, glide: 0.016, tri: 0 });
    }
    noiseLayer(mix, out, hit + 0.002, { dur: 0.05, filter: 'bandpass', freq: 3600 * p * fc, q: 1.5, attack: 0.003, peak: 0.06, decay: 0.04 });
  }

  /* 활·석궁: 시위 튕김 + 화살 바람 + 꽂히는 "퍽" — 석궁은 방아쇠 딸깍 + 더 빠르고 짧은 발사 */
  function buildBowShot(mix, out, t, { p, fc, heavy, weapon, lead }) {
    const ctx = mix.ctx;
    const crossbow = weapon === 'crossbow';
    const hit = t + lead;
    /* 석궁 — 방아쇠를 당기는 단단한 딸깍(쇠 걸쇠 두 마디) + 개머리판의 둔탁한 울림 */
    if (crossbow) {
      noiseLayer(mix, out, t, { dur: 0.014, filter: 'bandpass', freq: 2900 * p * fc, q: 3.2, attack: 0.0006, peak: 0.44, decay: 0.009 });
      noiseLayer(mix, out, t + 0.011, { dur: 0.02, filter: 'bandpass', freq: 1500 * p * fc, q: 2.4, attack: 0.0006, peak: 0.34, decay: 0.016 });
      bodyLow(ctx, out, t + 0.006, { f0: 196 * p, f1: 136 * p, peak: 0.36, decay: 0.05, glide: 0.02, tri: 0.14 });
    }
    /* 시위가 튕기는 탕 */
    {
      const root = (crossbow ? 150 : 216) * p;
      const on = t + (crossbow ? 0.004 : 0);
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, on, { attack: 0.002, peak: crossbow ? 0.46 : 0.48, decay: crossbow ? 0.085 : 0.13 });
      osc(ctx, 'triangle', root, on, crossbow ? 0.14 : 0.18, { glideTo: root * 0.74, glideTime: crossbow ? 0.045 : 0.085 }).connect(g);
      g.connect(out);
      const g2 = gainNode(ctx, 0);
      decayEnv(g2.gain, on, { attack: 0.001, peak: 0.2, decay: 0.035 });
      osc(ctx, 'sine', root * 2.02, on, 0.08).connect(g2);
      g2.connect(out);
      /* 시위 현의 가는 배음 — 활은 길게, 석궁은 짧게 */
      const g3 = gainNode(ctx, 0);
      decayEnv(g3.gain, on, { attack: 0.003, peak: 0.06, decay: crossbow ? 0.07 : 0.15 });
      osc(ctx, 'triangle', root * 3.01, on, 0.2).connect(g3);
      g3.connect(out);
    }
    /* 시위가 풀리는 짧은 지핑 */
    noiseLayer(mix, out, t, { dur: 0.045, filter: 'bandpass', freq: (crossbow ? 2300 : 1600) * p * fc, q: crossbow ? 2.4 : 2.0, attack: 0.001, peak: crossbow ? 0.34 : 0.22, decay: crossbow ? 0.026 : 0.035 });
    /* 화살이 공기를 가르는 바람 — 석궁은 더 짧고 빠르게 */
    noiseLayer(mix, out, t + 0.008, {
      dur: crossbow ? 0.085 : 0.12, hp: 600, hpQ: 0.5, filter: 'bandpass', freq: 1700 * p * fc,
      freqPath: [[0, 1500 * p * fc], [crossbow ? 0.028 : 0.04, 5200 * p * fc], [crossbow ? 0.085 : 0.12, 3000 * p * fc]],
      q: 0.6, attack: crossbow ? 0.016 : 0.028, peak: 0.42, decay: crossbow ? 0.062 : 0.085
    });
    /* 화살이 꽂히는 "퍽" — 파열 + 살점 + 단단한 저역 */
    noiseLayer(mix, out, hit, {
      dur: 0.045, filter: 'bandpass', freq: 3600 * p * fc,
      freqPath: [[0, 4000 * p * fc], [0.04, 2200 * p * fc]],
      q: 0.75, attack: 0.0012, peak: 0.5 + 0.06 * Math.max(0, heavy - 1), decay: 0.03
    });
    noiseLayer(mix, out, hit, { dur: 0.022, filter: 'highpass', freq: 5800 * p * fc, q: 0.6, attack: 0.0008, peak: 0.26, decay: 0.014 });
    noiseLayer(mix, out, hit, {
      dur: 0.055, filter: 'bandpass', freq: 1800 * p * fc,
      freqPath: [[0, 2100 * p * fc], [0.03, 1050 * p * fc]],
      q: 0.85, attack: 0.0015, peak: 0.28, decay: 0.04
    });
    bodyLow(ctx, out, hit, { f0: 154 * p, f1: 90 * p, peak: 0.48 + 0.08 * Math.max(0, heavy - 1), decay: 0.082, glide: 0.03, tri: 0 });
    /* 화살대가 박히며 남는 짧은 떨림 */
    noiseLayer(mix, out, hit + 0.006, {
      dur: 0.06, filter: 'bandpass', freq: 4800 * p * fc,
      freqPath: [[0, 5300 * p * fc], [0.06, 3900 * p * fc]],
      q: 2.0, qTo: 1.4, qTime: 0.06, attack: 0.004, peak: 0.08, decay: 0.055
    });
  }

  /* 맨손: 짧은 주먹 타격 — 둔탁한 퍽 + 살갗 찰싹 + 주먹 몸통 190→92Hz */
  function buildPunchStrike(mix, out, t, { p, fc, heavy, lead }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    noiseLayer(mix, out, t, {
      dur: 0.06, hp: 500, hpQ: 0.5, filter: 'bandpass', freq: 900 * p * fc,
      freqPath: [[0, 900 * p * fc], [0.018, 2200 * p * fc], [0.06, 1400 * p * fc]],
      q: 0.7, attack: 0.014, peak: 0.24, decay: 0.04
    });
    noiseLayer(mix, out, hit, {
      dur: 0.05, filter: 'bandpass', freq: 1100 * p * fc,
      freqPath: [[0, 1300 * p * fc], [0.03, 560 * p * fc]],
      q: 0.75, attack: 0.0016, peak: 0.58 + 0.05 * Math.max(0, heavy - 1), decay: 0.036
    });
    noiseLayer(mix, out, hit, { dur: 0.018, filter: 'highpass', freq: 2600 * p * fc, q: 0.6, attack: 0.0008, peak: 0.16, decay: 0.012 });
    bodyLow(ctx, out, hit, { f0: 190 * p, f1: 92 * p, peak: 0.64, decay: 0.065, glide: 0.02, tri: 0.24 });
  }

  /* 완드·지팡이: 반짝이는 마법 차임 + 에너지 터짐 — 완드는 가볍고 빠르게(높은 음), 지팡이는 깊고 풍성하게(낮은 화음) */
  function buildMagicStrike(mix, out, t, { p, fc, heavy, weapon, lead }) {
    const ctx = mix.ctx;
    const staff = weapon === 'staff';
    const hit = t + lead;
    const root = (staff ? 1 : 1.5) * p;
    /* 마력이 모이는 짧은 상승 스윕 */
    noiseLayer(mix, out, t, {
      dur: staff ? 0.16 : 0.1, hp: 500, hpQ: 0.5, filter: 'bandpass', freq: (staff ? 420 : 900) * p * fc,
      freqPath: [[0, (staff ? 420 : 900) * p * fc], [staff ? 0.07 : 0.045, (staff ? 2400 : 3600) * p * fc], [staff ? 0.16 : 0.1, (staff ? 1200 : 2200) * p * fc]],
      q: 1.3, qTo: 0.8, qTime: staff ? 0.15 : 0.09, attack: 0.03, peak: staff ? 0.3 : 0.24, decay: staff ? 0.11 : 0.065
    });
    /* 반짝이는 마법 차임 */
    const chimes = staff ? [293.66, 440, 587.33, 880] : [587.33, 880, 1174.66, 1567.98];
    chimes.forEach((f, i) => chime(ctx, out, hit + i * (staff ? 0.014 : 0.008), f * root, { peak: (staff ? 0.2 : 0.16) - i * (staff ? 0.025 : 0.02), decay: (staff ? 0.62 : 0.24) - i * (staff ? 0.06 : 0.03), type: i % 2 ? 'sine' : 'triangle' }));
    /* 차임 위의 반짝이는 고역 부분음 */
    (staff ? [1174.66, 1760] : [1760, 2349.32, 3135.96]).forEach((f, i) => chime(ctx, out, hit + 0.01 + i * 0.01, f * root, { peak: staff ? 0.07 : 0.075, decay: staff ? 0.4 : 0.16, type: 'sine', detune: 4 }));
    /* 에너지가 터지는 노이즈 버스트 */
    noiseLayer(mix, out, hit, {
      dur: staff ? 0.2 : 0.1, filter: 'bandpass', freq: (staff ? 800 : 2200) * p * fc,
      freqPath: [[0, (staff ? 800 : 2200) * p * fc], [0.03, (staff ? 3800 : 6800) * p * fc], [staff ? 0.2 : 0.1, (staff ? 1600 : 3600) * p * fc]],
      q: 0.75, qTo: 0.6, qTime: 0.2, attack: 0.004, peak: staff ? 0.38 : 0.3, decay: staff ? 0.15 : 0.07
    });
    /* 반짝임 가루 — 아주 짧은 고역 반짝임 몇 마디 */
    const sparks = staff ? 2 : 3;
    for (let i = 0; i < sparks; i++)
      noiseLayer(mix, out, hit + 0.02 + i * (staff ? 0.035 : 0.022), { dur: 0.03, filter: 'bandpass', freq: (5200 + i * 1100) * p * fc, q: 4.2, attack: 0.002, peak: staff ? 0.1 : 0.12, decay: 0.025 });
    /* 저역 — 지팡이는 깊은 울림, 완드는 가벼운 톡 */
    bodyLow(ctx, out, hit, { f0: (staff ? 92 : 230) * p, f1: (staff ? 42 : 130) * p, peak: staff ? 0.58 : 0.3, decay: staff ? 0.32 : 0.06, glide: staff ? 0.18 : 0.03, tri: staff ? 0.2 : 0.08 });
  }

  /* 무기 15종 → 합성 함수 */
  const WEAPON_ATTACK_BUILDERS = {
    sword: buildSwordSlash,
    dagger: buildDaggerStrike,
    dualsword: buildDualSlash,
    greatsword: buildGreatswordSlash,
    scythe: buildScytheSweep,
    axe: buildAxeChop,
    poleaxe: buildPoleaxeChop,
    spear: buildSpearThrust,
    mace: buildBluntStrike,
    warhammer: buildBluntStrike,
    bow: buildBowShot,
    crossbow: buildBowShot,
    unarmed: buildPunchStrike,
    wand: buildMagicStrike,
    staff: buildMagicStrike
  };

  /* 일반 공격: 무기 계열(15무기)에 맞는 타격음 — 피치 ±5% · 필터 ±8% 미세 랜덤 변주 */
  function buildAttack(mix, t, opts = {}) {
    const tone = attackToneFor(opts.family);
    const heavy = (opts.heavy || 1) * tone.weight;
    const p = tone.pitch * vary(0.05); // 무기 계열 ± 피치 랜덤 ±5%
    const fc = vary(0.08); // 필터 중심 ±8%
    const crit = opts.variant === 'crit' || opts.crit === true;
    const wet = 0.12 + 0.04 * Math.max(0, Math.min(1.2, heavy - 1)) + (crit ? 0.16 : 0);
    const out = voiceOut(mix, { dry: 1, wet });
    /* 짧은 감쇠로 전체 RMS가 내려가므로 입력을 1.45배 올려 BGM(0.42)에 묻히지 않게 한다(리미터가 피크를 누른다) */
    out.gain.value = crit ? 1.7 : 1.45;
    const lead = hitLeadOf(tone.weapon);
    const builder = WEAPON_ATTACK_BUILDERS[tone.weapon] || buildSwordSlash;
    builder(mix, out, t, { p, fc, heavy, crit, weapon: tone.weapon, lead });
    /* 무기 스킬 같은 묵직한 변주(heavy ≥ 1.3) — 같은 무기 소리에 깊은 여운과 긴 꼬리를 더한다. */
    if (heavy >= 1.3 && !crit) buildWeightTail(mix, out, t, { p, lead, weapon: tone.weapon });
    if (crit) buildCritOverlay(mix, out, t, { p, fc, weapon: tone.weapon, lead });
  }

  /* 스킬·강한 한 수의 무게 — 깊은 저역 여운 + 낮게 깔리는 바람 + 길게 남는 고역 꼬리 */
  function buildWeightTail(mix, out, t, { p, lead, weapon }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    const magic = weapon === 'staff' || weapon === 'wand';
    const bow = weapon === 'bow' || weapon === 'crossbow';
    if (magic) {
      bodyLow(ctx, out, hit, { f0: 92 * p, f1: 40 * p, peak: 0.32, decay: 0.3, glide: 0.14, tri: 0.12 });
      noiseLayer(mix, out, hit, { dur: 0.34, filter: 'bandpass', freq: 3200 * p, freqPath: [[0, 3400 * p], [0.1, 6400 * p], [0.34, 3600 * p]], q: 1.4, qTo: 0.8, qTime: 0.34, attack: 0.006, peak: 0.14, decay: 0.3 });
    } else if (bow) {
      bodyLow(ctx, out, hit, { f0: 124 * p, f1: 56 * p, peak: 0.3, decay: 0.22, glide: 0.07, tri: 0.12 });
      noiseLayer(mix, out, hit + 0.01, { dur: 0.26, hp: 800, hpQ: 0.5, filter: 'bandpass', freq: 2400 * p, freqPath: [[0, 2200 * p], [0.05, 5200 * p], [0.26, 2600 * p]], q: 0.6, attack: 0.03, peak: 0.2, decay: 0.2 });
    } else {
      /* 0.9.18 — 도끼·둔기 스킬의 무게 꼬리도 삼각파·긴 피치 글라이드 없이 짧은 사인 저역으로만 */
      const bluntOrCleave = weapon === 'axe' || weapon === 'poleaxe' || weapon === 'mace' || weapon === 'warhammer';
      bodyLow(ctx, out, hit + 0.004, bluntOrCleave
        ? { f0: 84 * p, f1: 58 * p, peak: 0.3, decay: 0.18, glide: 0.02, tri: 0 }
        : { f0: 92 * p, f1: 46 * p, peak: 0.3, decay: 0.22, glide: 0.08, tri: 0.1 });
      noiseLayer(mix, out, hit, { dur: 0.22, filter: 'lowpass', freq: 220 * p, freqPath: [[0, 200 * p], [0.05, 520 * p], [0.22, 200 * p]], q: 0.7, attack: 0.01, peak: 0.22, decay: 0.17 });
      noiseLayer(mix, out, hit + 0.004, { dur: 0.3, filter: 'bandpass', freq: 4600 * p * 0.8, freqPath: [[0, 5200 * p * 0.8], [0.3, 3600 * p * 0.8]], q: 1.8, qTo: 1.1, qTime: 0.28, attack: 0.006, peak: 0.1, decay: 0.27 });
    }
  }

  /* 무기 스킬: 같은 무기 타격음의 묵직하고 긴 변주 */
  function buildSkill(mix, t, opts = {}) {
    buildAttack(mix, t, { ...opts, heavy: 1.38 });
  }

  /* 마법 주문: 공기의 상승 스윕 + 공명 화음 + 반짝이는 차임 + 에너지 터짐 — 지팡이는 깊고 풍성, 완드는 가볍고 빠르게 */
  function buildSpell(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const tone = opts.family ? ATTACK_FAMILY_TONES[opts.family] : null;
    const staff = Boolean(tone && tone.weapon === 'staff');
    const wand = Boolean(tone && tone.weapon === 'wand');
    const p = 1 + (rnd() - 0.5) * 0.06;
    const out = voiceOut(mix, { dry: 1, wet: staff ? 0.45 : 0.38 });
    const hit = t + (staff ? 0.09 : 0.065);

    /* 1) 기력이 모이는 스윕 */
    {
      const src = noiseSrc(ctx, mix.noise, t, 0.2);
      const bp = biquad(ctx, 'bandpass', 480, 1.3);
      bp.frequency.setValueAtTime((staff ? 340 : wand ? 760 : 480) * p, t);
      bp.frequency.exponentialRampToValueAtTime((staff ? 2800 : wand ? 5200 : 3200) * p, hit + 0.03);
      const g = gainNode(ctx, 0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(staff ? 0.34 : 0.3, hit);
      g.gain.exponentialRampToValueAtTime(0.0001, hit + 0.08);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
    }
    /* 2) 공명 화음 — 지팡이(D3·A3·D4·F#4) · 완드(D5·A5·D6) · 그 밖은 D4·A4·D5 */
    {
      const chord = staff ? [146.83, 220.0, 293.66, 369.99] : wand ? [587.33, 880.0, 1174.66] : [293.66, 440.0, 587.33];
      chord.forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: staff ? 0.016 : 0.008, peak: (staff ? 0.2 : wand ? 0.14 : 0.16) - i * 0.03, decay: (staff ? 0.8 : wand ? 0.3 : 0.5) - i * 0.05 });
        osc(ctx, 'triangle', f * p, hit, staff ? 0.95 : 0.6).connect(g);
        osc(ctx, 'sine', f * 1.005 * p, hit, staff ? 0.95 : 0.6).connect(g);
        g.connect(out);
      });
    }
    /* 2b) 반짝이는 차임 — 완드·지팡이 주문의 반짝임 */
    const chimes = wand ? [1760, 2349.32, 3135.96] : staff ? [880, 1174.66, 1567.98] : [880, 1318.51];
    chimes.forEach((f, i) => chime(ctx, out, hit + i * (wand ? 0.02 : 0.03), f * p, { peak: wand ? 0.1 : 0.09, decay: wand ? 0.26 : 0.46, type: 'sine', detune: 4 }));
    /* 3) 에너지가 터지는 노이즈 */
    noiseLayer(mix, out, hit, {
      dur: staff ? 0.2 : 0.12, filter: 'bandpass', freq: (staff ? 700 : 1600) * p,
      freqPath: [[0, (staff ? 700 : 1600) * p], [0.03, (staff ? 3600 : 5600) * p], [staff ? 0.2 : 0.12, (staff ? 1400 : 3000) * p]],
      q: 0.7, attack: 0.004, peak: staff ? 0.34 : 0.26, decay: staff ? 0.16 : 0.085
    });
    /* 4) 저역 충격 — 지팡이는 깊게 86→38Hz, 완드는 가벼운 톡 + 반짝임 가루 */
    if (!wand) {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.005, peak: staff ? 0.62 : 0.5, decay: staff ? 0.36 : 0.26 });
      osc(ctx, 'sine', (staff ? 86 : 92) * p, hit, staff ? 0.46 : 0.34, { glideTo: staff ? 38 : 42, glideTime: staff ? 0.24 : 0.18 }).connect(g);
      g.connect(out);
    } else {
      bodyLow(ctx, out, hit, { f0: 240 * p, f1: 130 * p, peak: 0.26, decay: 0.06, glide: 0.03, tri: 0.06 });
      [0.05, 0.085, 0.13].forEach((d, i) => noiseLayer(mix, out, hit + d, { dur: 0.03, filter: 'bandpass', freq: (5600 + i * 1200) * p, q: 4.2, attack: 0.002, peak: 0.1, decay: 0.026 }));
    }
  }

  /* 빗나감: 공기를 허공에 가르는 짧고 높은 휙 */
  function buildMiss(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const out = voiceOut(mix, { dry: 1, wet: 0.12 });
    const dur = 0.2;
    const src = noiseSrc(ctx, mix.noise, t, dur + 0.03);
    const bp = biquad(ctx, 'bandpass', 900, 1.5);
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + dur * 0.4);
    bp.frequency.exponentialRampToValueAtTime(1400, t + dur);
    bp.Q.setValueAtTime(1.1, t);
    bp.Q.linearRampToValueAtTime(2.0, t + dur * 0.4);
    bp.Q.linearRampToValueAtTime(1.2, t + dur);
    const g = gainNode(ctx, 0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.85, t + dur * 0.32);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    panSweep(ctx, g, out, t, dur, -0.35, 0.35);
    src.connect(bp);
    bp.connect(g);
  }

  /* 회피: 적의 공격을 몸을 굴려 흘려보내는 선명한 휙(밴드패스 스윕 + 좌→우로 스치는 바람) */
  function buildEvade(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const out = voiceOut(mix, { dry: 1, wet: 0.16 });
    const dur = 0.27;
    const src = noiseSrc(ctx, mix.noise, t, dur + 0.04);
    const bp = biquad(ctx, 'bandpass', 600, 1.25);
    bp.frequency.setValueAtTime(520, t);
    bp.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.42);
    bp.frequency.exponentialRampToValueAtTime(820, t + dur);
    bp.Q.setValueAtTime(1.0, t);
    bp.Q.linearRampToValueAtTime(1.9, t + dur * 0.42);
    bp.Q.linearRampToValueAtTime(1.2, t + dur);
    const g = gainNode(ctx, 0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1.05, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    panSweep(ctx, g, out, t, dur, -0.45, 0.45);
    src.connect(bp);
    bp.connect(g);

    /* 옷자락·바람의 얇은 고역 */
    const air = noiseSrc(ctx, mix.noise, t + 0.01, dur);
    const hp = biquad(ctx, 'highpass', 3200, 0.7);
    const ag = gainNode(ctx, 0);
    ag.gain.setValueAtTime(0.0001, t);
    ag.gain.exponentialRampToValueAtTime(0.17, t + dur * 0.35);
    ag.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    air.connect(hp);
    hp.connect(ag);
    ag.connect(out);
  }

  /* StereoPanner가 있으면 소리를 좌→우로 스쳐 지나가게 한다(없는 환경은 그냥 통과). */
  function panSweep(ctx, node, dest, t, dur, from, to) {
    if (typeof ctx.createStereoPanner !== 'function') {
      node.connect(dest);
      return;
    }
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(from, t);
    pan.pan.linearRampToValueAtTime(to, t + dur);
    node.connect(pan);
    pan.connect(dest);
  }

  /* 치명타(강타) 가산 레이어 — 어떤 무기 타격음 위에나 얹혀 확연히 크고 시원하게.
     더 크게 열리는 파열 + 깊은 저역 드롭 + 3~7kHz의 긴 고역 날 울림(마법은 반짝이는 울림으로 대신). */
  function buildCritOverlay(mix, out, t, { p, fc, weapon, lead }) {
    const ctx = mix.ctx;
    const hit = t + lead;
    const magic = weapon === 'staff' || weapon === 'wand';
    const soft = magic || weapon === 'unarmed' || weapon === 'dagger';
    const bow = weapon === 'bow' || weapon === 'crossbow';
    /* 0) 강타 직전의 짧은 공기 예고 — 2.6k → 7.2k로 열리는 바람 */
    if (!bow && !magic) {
      noiseLayer(mix, out, t, {
        dur: 0.09, hp: 1800, hpQ: 0.5, filter: 'bandpass', freq: 2800 * p * fc,
        freqPath: [[0, 2600 * p * fc], [0.05, 7200 * p * fc], [0.09, 5400 * p * fc]],
        q: 1.15, qTo: 0.7, qTime: 0.09, attack: 0.038, peak: 0.24, decay: 0.045
      });
    }
    /* 1) 찰나의 강한 파열 + 6kHz 틱 */
    noiseLayer(mix, out, hit, {
      dur: 0.075, filter: 'bandpass', freq: 3900 * p * fc,
      freqPath: [[0, 4400 * p * fc], [0.06, 1900 * p * fc]],
      q: 0.7, attack: 0.001, peak: magic ? 0.4 : 0.76, decay: 0.056
    });
    noiseLayer(mix, out, hit, { dur: 0.028, filter: 'highpass', freq: 6000 * p * fc, q: 0.6, attack: 0.0007, peak: 0.42, decay: 0.02 });
    /* 2) 강타의 깊은 저역 — 가벼운 무기는 조금 작게, 마법은 반짝이는 울림으로 대신 */
    if (!magic) {
      bodyLow(ctx, out, hit, { f0: 150 * p, f1: 58 * p, peak: soft ? 0.5 : 0.84, decay: 0.29, glide: 0.07, tri: soft ? 0.2 : 0.38 });
    } else {
      noiseLayer(mix, out, hit, {
        dur: 0.28, filter: 'bandpass', freq: 3600 * p,
        freqPath: [[0, 3800 * p], [0.08, 7200 * p], [0.28, 4200 * p]],
        q: 1.2, qTo: 0.8, qTime: 0.28, attack: 0.004, peak: 0.26, decay: 0.24
      });
      chime(ctx, out, hit, (weapon === 'staff' ? 1174.66 : 2349.32) * p, { peak: 0.14, decay: 0.5, type: 'sine', detune: 6 });
    }
    /* 3) 길게 남는 시원한 고역 날 울림 — 3.5~7kHz의 긴 "싱" */
    noiseLayer(mix, out, hit + 0.002, {
      dur: 0.45, filter: 'bandpass', freq: 5600 * p * fc,
      freqPath: [[0, 6800 * p * fc], [0.12, 5200 * p * fc], [0.45, 3900 * p * fc]],
      q: 2.0, qTo: 1.2, qTime: 0.4, attack: 0.005, peak: 0.22, decay: 0.42
    });
    {
      const ring = gainNode(ctx, 0.06);
      ring.connect(out);
      const partials = [3480, 4950, 6640];
      const amps = [1, 0.75, 0.5];
      partials.forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: 0.004, peak: amps[i], decay: 0.56 - i * 0.1 });
        osc(ctx, i < 2 ? 'triangle' : 'sine', f * p, hit, 0.7).connect(g);
        g.connect(ring);
        const g2 = gainNode(ctx, 0);
        decayEnv(g2.gain, hit, { attack: 0.005, peak: amps[i] * 0.45, decay: 0.42 - i * 0.06 });
        osc(ctx, 'sine', f * 1.006 * p, hit, 0.56).connect(g2);
        g2.connect(ring);
      });
    }
  }

  /* 크리티컬(강타): 무기별 타격음 + 강타 가산 레이어 */
  function buildCrit(mix, t, opts = {}) {
    buildAttack(mix, t, { ...opts, heavy: (opts.heavy || 1) * 1.15, variant: 'crit' });
  }

  /* 적의 공격이 주인공을 때림: 더 어둡고 할퀴는 듯한 타격(날카로운 할퀴기 + 짧은 저역) */
  function buildEnemyAttack(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const p = vary(0.05);
    const fc = vary(0.08);
    const out = voiceOut(mix, { dry: 1, wet: 0.18 });
    out.gain.value = 1.2;
    const hit = t + 0.045;

    /* 1) 앞발·무기가 스치는 거친 할퀴는 바람 — 0.9k → 4.2k → 1.7k */
    noiseLayer(mix, out, t, {
      dur: 0.155,
      hp: 350,
      hpQ: 0.5,
      filter: 'bandpass',
      freq: 900 * p * fc,
      freqPath: [[0, 850 * p * fc], [0.042, 4200 * p * fc], [0.155, 1700 * p * fc]],
      q: 0.78,
      qTo: 0.62,
      qTime: 0.15,
      attack: 0.034,
      peak: 0.33,
      decay: 0.11
    });
    /* 2) 짧고 묵직한 타격 135 → 64Hz(0.12초) */
    {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.003, peak: 0.58, decay: 0.115 });
      osc(ctx, 'sine', 136 * p, hit, 0.2, { glideTo: 64 * p, glideTime: 0.045 }).connect(g);
      g.connect(out);
    }
    /* 3) 살을 긁는 크랙 — 2.4k → 0.9k, 짧다 */
    noiseLayer(mix, out, hit, {
      dur: 0.085,
      filter: 'bandpass',
      freq: 2300 * p * fc,
      freqPath: [[0, 2700 * p * fc], [0.05, 1100 * p * fc], [0.085, 900 * p * fc]],
      q: 0.85,
      attack: 0.0015,
      peak: 0.44,
      decay: 0.062
    });
    /* 3b) 발톱이 두 번 긁히는 듯한 늦은 두 번째 스침 */
    noiseLayer(mix, out, hit + 0.032, {
      dur: 0.045,
      filter: 'bandpass',
      freq: 3200 * p * fc,
      freqPath: [[0, 3600 * p * fc], [0.045, 2000 * p * fc]],
      q: 1.1,
      attack: 0.002,
      peak: 0.17,
      decay: 0.036
    });
    /* 4) 낮게 깔리는 아주 작은 공기 울림(쇠 파이프 공명 없음) */
    noiseLayer(mix, out, hit + 0.004, {
      dur: 0.12,
      filter: 'bandpass',
      freq: 520 * p * fc,
      q: 1.8,
      attack: 0.006,
      peak: 0.07,
      decay: 0.11
    });
  }

  /* 방어(막아서 피해 20%): 방패·가죽에 둔탁하게 받아내는 소리 */
  function buildGuard(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const out = voiceOut(mix, { dry: 1, wet: 0.2 });
    const hit = t + 0.03;
    {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.004, peak: 0.6, decay: 0.2 });
      osc(ctx, 'sine', 112, hit, 0.28, { glideTo: 48, glideTime: 0.14 }).connect(g);
      g.connect(out);
    }
    {
      const src = noiseSrc(ctx, mix.noise, hit, 0.14);
      const lp = biquad(ctx, 'lowpass', 520, 0.9);
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.002, peak: 0.36, decay: 0.1 });
      src.connect(lp);
      lp.connect(g);
      g.connect(out);
    }
    {
      const ring = gainNode(ctx, 0.045);
      ring.connect(out);
      [386, 612].forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: 0.002, peak: 1 - i * 0.3, decay: 0.15 + i * 0.04 });
        osc(ctx, 'triangle', f, hit, 0.24).connect(g);
        g.connect(ring);
      });
    }
  }

  /* 완전 방어(20%): 방패로 공격을 통째로 흘리며 '챙' 하고 맑게 울리는 금속음 */
  function buildGuardBlock(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const out = voiceOut(mix, { dry: 1, wet: 0.28 });
    const hit = t + 0.02;
    {
      const src = noiseSrc(ctx, mix.noise, hit, 0.12);
      const bp = biquad(ctx, 'bandpass', 1150, 3.2);
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.0015, peak: 0.5, decay: 0.07 });
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
    }
    {
      const ring = gainNode(ctx, 0.22);
      ring.connect(out);
      [392, 613, 1040, 1640].forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: 0.002, peak: 1 - i * 0.22, decay: 0.3 - i * 0.05 });
        osc(ctx, i < 2 ? 'triangle' : 'sine', f, hit, 0.42).connect(g);
        g.connect(ring);
      });
    }
    {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.003, peak: 0.32, decay: 0.14 });
      osc(ctx, 'sine', 104, hit, 0.2, { glideTo: 52, glideTime: 0.1 }).connect(g);
      g.connect(out);
    }
  }

  const SFX_BUILDERS = {
    attack: buildAttack,
    skill: buildSkill,
    spell: buildSpell,
    miss: buildMiss,
    evade: buildEvade,
    crit: buildCrit,
    enemyAttack: buildEnemyAttack,
    guard: buildGuard,
    guardBlock: buildGuardBlock
  };

  /* ============================================================
     상태 · 공개 API
     ============================================================ */
  const state = {
    ctx: null,
    mix: null,
    muted: false,
    unlocked: false,
    gestureBound: false,
    lastError: ''
  };
  const bgm = {
    active: false, // 논리 상태: 전투 중이라 음악이 흘러야 한다
    boss: false,
    playing: false, // 실제로 엘리먼트가 재생 중인가
    el: null, // HTMLAudioElement (assets/audio/battle_bgm.mp3 · loop=true)
    volume: 0, // 현재 element.volume
    fadeTarget: LEVELS.bgm,
    fadeTimer: 0,
    fromStart: false, // 음소거 중 새 전투가 시작되면 해제 때 처음부터 재생
    generation: 0
  };
  const stats = { bgmStart: 0, bgmStop: 0, bars: 0, sfx: {}, sfxTotal: 0 };

  try {
    state.muted = global.localStorage && global.localStorage.getItem(STORAGE_MUTED) === '1';
  } catch (error) {
    state.muted = false;
  }

  function persistMuted() {
    try {
      global.localStorage && global.localStorage.setItem(STORAGE_MUTED, state.muted ? '1' : '0');
    } catch (error) {
      /* 저장 공간을 쓸 수 없으면 이번 화면에만 적용한다 */
    }
  }

  function ensureContext() {
    if (state.ctx || !AudioCtor) return state.ctx;
    try {
      state.ctx = new AudioCtor({ latencyHint: 'interactive' });
    } catch (error) {
      try {
        state.ctx = new AudioCtor();
      } catch (error2) {
        state.ctx = null;
        state.lastError = String(error2 && error2.message ? error2.message : error2);
      }
    }
    if (!state.ctx) return null;
    try {
      state.mix = createMix(state.ctx, state.ctx.destination, {});
      state.mix.master.gain.value = state.muted ? 0 : LEVELS.master;
    } catch (error) {
      state.lastError = String(error && error.message ? error.message : error);
      state.ctx = null;
      state.mix = null;
    }
    return state.ctx;
  }

  function resumeContext() {
    const ctx = state.ctx;
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        const p = ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(
            () => {
              if (state.ctx && state.ctx.state === 'running' && !state.unlocked) {
                state.unlocked = true;
                if (bgm.active && !bgm.playing && !state.muted) engineStart();
              }
            },
            () => {}
          );
        }
      } catch (error) {
        return false;
      }
    }
    return ctx.state === 'running';
  }

  /* 첫 포인터·터치·키 입력에서 AudioContext를 깨운다(브라우저 자동재생 정책). */
  function unlock() {
    const ctx = ensureContext();
    if (!ctx) return false;
    const running = resumeContext();
    if (running) state.unlocked = true;
    if (bgm.active && !bgm.playing && !state.muted && running) engineStart();
    return running;
  }

  function bindGestures() {
    if (state.gestureBound || typeof global.document === 'undefined' || !global.document.addEventListener) return;
    state.gestureBound = true;
    const onGesture = () => {
      townPlay();
      const ctx = ensureContext();
      if (!ctx) return;
      const running = state.ctx.state === 'running' ? true : resumeContext();
      if (running) {
        state.unlocked = true;
        if (bgm.active && !bgm.playing && !state.muted) engineStart();
      }
    };
    const opts = { capture: true, passive: true };
    global.document.addEventListener('pointerdown', onGesture, opts);
    global.document.addEventListener('touchstart', onGesture, opts);
    global.document.addEventListener('keydown', onGesture, opts);
    global.document.addEventListener('mousedown', onGesture, opts);
  }

  function setMasterGain(value, t) {
    const m = state.mix && state.mix.master;
    if (!m) return;
    const now = t != null ? t : state.ctx.currentTime;
    const g = m.gain;
    try {
      if (typeof g.cancelAndHoldAtTime === 'function') g.cancelAndHoldAtTime(now);
      else {
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
      }
    } catch (error) {
      g.value = value;
      return;
    }
    g.linearRampToValueAtTime(value, now + 0.06);
  }

  function setMuted(next) {
    state.muted = Boolean(next);
    persistMuted();
    if (state.mix) setMasterGain(state.muted ? 0 : LEVELS.master);
    if (state.muted) {
      /* 소리를 꺼도 전투 중 음악은 논리적으로 이어 가고, 다시 켜면 그 자리에서 이어 재생한다. */
      bgm.fromStart = false;
      if (bgm.playing) bgmPause(true);
      townPause(0.1);
    } else if (bgm.active && !bgm.playing) {
      engineStart();
    }
    townPlay();
    return state.muted;
  }
  function toggleMuted() {
    return setMuted(!state.muted);
  }
  function isMuted() {
    return state.muted;
  }

  /* ============================================================
     전투 BGM — 실제 오디오 파일(assets/audio/battle_bgm.mp3) 심리스 루프
     · HTMLAudioElement(loop=true)로 재생하고 element.volume을 짧은 간격으로 보간해 페이드한다.
     · Web Audio(리미터·리버브)는 효과음 전용이며 BGM은 Web Audio를 거치지 않는다(file:// CORS 안전).
     ============================================================ */
  function getBgmElement() {
    if (bgm.el) return bgm.el;
    let el = null;
    try {
      if (typeof global.Audio === 'function') el = new global.Audio();
    } catch (error) {
      el = null;
    }
    if (!el && global.document && typeof global.document.createElement === 'function') {
      try {
        el = global.document.createElement('audio');
      } catch (error) {
        el = null;
      }
    }
    if (!el) return null;
    try {
      el.src = BGM_SRC;
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0;
      if (typeof el.setAttribute === 'function') {
        el.setAttribute('loop', '');
        el.setAttribute('data-crown-bgm', 'battle');
        el.setAttribute('aria-hidden', 'true');
      }
      if (typeof el.addEventListener === 'function') {
        el.addEventListener('error', () => {
          state.lastError = 'bgm-load-error';
          bgm.playing = false;
        });
      }
      if (global.document && global.document.body && typeof global.document.body.appendChild === 'function' && !el.parentNode) {
        try {
          if (el.style) el.style.display = 'none';
          global.document.body.appendChild(el);
        } catch (error) {}
      }
    } catch (error) {
      state.lastError = String(error && error.message ? error.message : error);
    }
    bgm.el = el;
    return el;
  }

  /* ============================================================
     0.9.0 — 마을 음악 (assets/audio/town_bgm.mp3)
     마을 안에 있는 동안만 낮은 음량으로 흐른다. 전투·길목·음소거·다른 창으로 옮긴 동안에는 멈추고, 돌아오면 이어서 흐른다.
     0.9.14 — 시작·재개 때 0 → 0.3으로 1.5초 사인 곡선 페이드 인(실제 재생이 시작된 뒤에 시작), 멈출 때 0.9초 페이드 아웃.
              음원은 51.3초 원본 한 바퀴를 loop=true로 그대로 돈다(0.9.18 — 0.9.15에서 늘렸던 확장 루프를 걷어 내고 0.9.0 원본 파일 그대로 복구).
              곡 시작과 끝은 원곡이 지은 그대로라 이음매에 다른 소리가 겹치지 않는다. 페이드 인은 재생을 새로 시작할 때만 걸린다.
     ============================================================ */
  const TOWN_SRC = 'assets/audio/town_bgm.mp3';
  const TOWN_LEVEL = 0.3;
  const TOWN_FADE_IN = 1.5; // 초: 0 → TOWN_LEVEL (마을 진입·복귀·소리 켜기·다시 재생)
  const TOWN_FADE_OUT = 0.9; // 초: TOWN_LEVEL → 0 (마을 이탈·전투 진입)
  const town = { active: false, playing: false, el: null, timer: 0, volume: 0, starts: 0, ramp: 0 };
  const pageHidden = () => Boolean(global.document && global.document.hidden);
  /* 진행 중인 페이드 타이머는 언제나 하나만 — 새 페이드가 시작되면 옛 타이머는 지우고 그 마무리 콜백도 버려진다(ramp 토큰). */
  function townClearFade() {
    town.ramp++;
    if (town.timer) {
      global.clearInterval(town.timer);
      town.timer = 0;
    }
  }
  function townSetVolume(v) {
    const vv = Math.max(0, Math.min(1, Number(v) || 0));
    town.volume = vv;
    if (town.el) {
      try {
        town.el.volume = vv;
      } catch (error) {}
    }
  }
  /* 사인 곡선(0.5 - 0.5cos)으로 음량을 보간한다 — 시작과 끝의 기울기가 0이라 뚝 끊기지 않는다. */
  function townFade(to, sec, done) {
    townClearFade();
    const token = town.ramp;
    const el = town.el;
    const from = Math.max(0, Math.min(1, Number(town.volume) || 0));
    const target = Math.max(0, Math.min(1, to));
    if (!el || from === target || !(sec > 0)) {
      townSetVolume(target);
      if (done) done();
      return;
    }
    const steps = Math.max(1, Math.round((sec * 1000) / BGM_FADE_STEP_MS));
    let i = 0;
    town.timer = global.setInterval(() => {
      if (token !== town.ramp) return;
      i++;
      const k = Math.min(1, i / steps);
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * k);
      townSetVolume(from + (target - from) * eased);
      if (i >= steps) {
        townClearFade();
        if (done) done();
      }
    }, BGM_FADE_STEP_MS);
    if (town.timer && typeof town.timer.unref === 'function') town.timer.unref();
  }
  /* 재생이 실제로 시작된 뒤(play() 약속이 풀린 뒤)에만 0 → TOWN_LEVEL 페이드 인을 건다. */
  function townBegin(expectPlaying) {
    if (!town.playing || !expectPlaying || !town.active || state.muted || pageHidden()) return;
    townFade(TOWN_LEVEL, TOWN_FADE_IN);
  }
  function townPlay() {
    if (!town.active || town.playing || state.muted || pageHidden() || typeof global.Audio !== 'function') return;
    if (!town.el) {
      try {
        town.el = new global.Audio(TOWN_SRC);
        town.el.loop = true;
        town.el.preload = 'auto';
        town.el.volume = 0;
        if (typeof town.el.setAttribute === 'function') town.el.setAttribute('data-crown-bgm', 'town');
      } catch (error) {
        town.el = null;
        return;
      }
    }
    town.playing = true;
    /* 시작은 언제나 무음에서 — 앞선 페이드·남은 음량을 지우고 0으로 맞춘 뒤 재생한다. */
    townClearFade();
    townSetVolume(0);
    let p = null;
    try {
      p = town.el.play();
    } catch (error) {
      town.playing = false;
      return;
    }
    /* 버퍼링이 길어도 이미 올라간 음량에서 뚝 시작하지 않도록, play()가 시작을 알린 때부터 페이드 인한다. */
    if (p && typeof p.then === 'function') {
      p.then(
        () => {
          if (town.el) town.el.loop = true; // 루프 플래그가 풀렸으면 되돌린다
          townBegin(town.playing);
        },
        () => {
          if (town.playing) {
            town.playing = false;
            townClearFade();
            townSetVolume(0);
          }
        }
      );
    } else {
      townBegin(town.playing);
    }
  }
  function townPause(sec) {
    if (!town.playing) return;
    town.playing = false;
    const fade = sec != null ? sec : TOWN_FADE_OUT;
    if (fade <= 0.12) {
      /* 다른 창으로 가림·소리 끄기 — 40ms 타이머가 백그라운드에서 늦게 돌므로 곧바로 멈춘다. */
      townClearFade();
      townSetVolume(0);
      if (town.el) {
        try {
          town.el.pause();
        } catch (error) {}
      }
      return;
    }
    townFade(0, fade, () => {
      if (!town.playing && town.el) {
        try {
          town.el.pause();
        } catch (error) {}
      }
    });
  }
  function setTown(on) {
    if (on && !town.active) town.starts++;
    town.active = Boolean(on);
    if (town.active) townPlay();
    else townPause(TOWN_FADE_OUT);
  }
  if (global.document && global.document.addEventListener)
    global.document.addEventListener('visibilitychange', () => (pageHidden() ? townPause(0.1) : townPlay()));

  function clearBgmFade() {
    if (bgm.fadeTimer) {
      global.clearInterval(bgm.fadeTimer);
      bgm.fadeTimer = 0;
    }
  }

  /* HTMLAudioElement.volume은 0~1만 받으므로 짧은 간격으로 선형 보간해 페이드 인/아웃한다. */
  function fadeBgmTo(target, duration, done) {
    clearBgmFade();
    const el = bgm.el;
    const gen = bgm.generation;
    const to = Math.max(0, Math.min(1, target));
    bgm.fadeTarget = to;
    if (!el) {
      bgm.volume = to;
      if (done) done();
      return;
    }
    const from = Math.max(0, Math.min(1, Number(el.volume) || 0));
    const apply = v => {
      const vv = Math.max(0, Math.min(1, v));
      try {
        el.volume = vv;
      } catch (error) {}
      bgm.volume = vv;
    };
    if (to === from || !(duration > 0)) {
      apply(to);
      if (done) done();
      return;
    }
    const steps = Math.max(1, Math.ceil((duration * 1000) / BGM_FADE_STEP_MS));
    let step = 0;
    bgm.fadeTimer = global.setInterval(() => {
      if (gen !== bgm.generation) {
        clearBgmFade();
        return;
      }
      step++;
      const k = Math.min(1, step / steps);
      apply(from + (to - from) * k);
      if (k >= 1) {
        clearBgmFade();
        if (done) done();
      }
    }, BGM_FADE_STEP_MS);
    if (bgm.fadeTimer && typeof bgm.fadeTimer.unref === 'function') bgm.fadeTimer.unref();
  }

  function bgmPlay(opts = {}) {
    if (bgm.playing) return true;
    const el = getBgmElement();
    bgm.playing = true;
    bgm.generation++;
    const gen = bgm.generation;
    if (!el || typeof el.play !== 'function') {
      /* Audio/DOM 대역이 없는 점검 환경 — 재생은 no-op이지만 논리 상태·음량은 기록한다 */
      bgm.volume = LEVELS.bgm;
      bgm.fadeTarget = LEVELS.bgm;
      return true;
    }
    if (opts.fromStart) {
      try {
        el.currentTime = 0;
      } catch (error) {}
    }
    try {
      el.volume = 0;
    } catch (error) {}
    bgm.volume = 0;
    let result = null;
    try {
      result = el.play();
    } catch (error) {
      bgm.playing = false;
      state.lastError = String(error && error.message ? error.message : error);
      return false;
    }
    if (result && typeof result.then === 'function') {
      result.then(
        () => {
          if (gen !== bgm.generation || !bgm.playing) return;
          fadeBgmTo(LEVELS.bgm, BGM_FADE_IN);
        },
        error => {
          if (gen !== bgm.generation) return;
          bgm.playing = false; // 자동재생 정책에 막힘 → 다음 입력 제스처에서 다시 시도
          state.lastError = String(error && error.message ? error.message : error);
        }
      );
    } else {
      fadeBgmTo(LEVELS.bgm, BGM_FADE_IN);
    }
    return true;
  }

  function bgmPause(immediate) {
    clearBgmFade();
    bgm.playing = false;
    bgm.generation++;
    const el = bgm.el;
    if (!el || typeof el.pause !== 'function') {
      bgm.volume = 0;
      bgm.fadeTarget = 0;
      return;
    }
    if (immediate) {
      try {
        el.pause();
        el.volume = 0;
      } catch (error) {}
      bgm.volume = 0;
      bgm.fadeTarget = 0;
      return;
    }
    fadeBgmTo(0, BGM_FADE_OUT, () => {
      try {
        el.pause();
      } catch (error) {}
    });
  }

  function engineStart() {
    if (bgm.playing) return true;
    const fromStart = Boolean(bgm.fromStart);
    bgm.fromStart = false;
    return bgmPlay({ fromStart });
  }

  /* 전투 BGM 시작 — 전투 중이 되면 MP3를 처음부터(또는 이어서) 루프 재생한다. */
  function startCombat(opts = {}) {
    const boss = Boolean(opts.boss);
    if (bgm.active && bgm.boss === boss) return;
    if (bgm.active) stopCombat(true);
    bgm.active = true;
    bgm.boss = boss;
    stats.bgmStart++;
    setTown(false);
    if (state.muted) {
      bgm.fromStart = true; // 음소거 중에는 켤 때까지 조용히 대기
      return;
    }
    bgmPlay({ fromStart: true });
  }

  /* 전투 종료(승리·패배·도망·저장 불러오기·초기화) — 부드럽게 페이드 아웃 후 정지 */
  function stopCombat(immediate = false) {
    if (!bgm.active && !bgm.playing) return;
    if (bgm.active) stats.bgmStop++;
    bgm.active = false;
    bgm.fromStart = false;
    if (!bgm.playing) return;
    bgmPause(immediate ? true : false);
  }

  /* 효과음 트리거. 오디오를 쓸 수 없는 환경에서도 횟수는 stats에 남는다. */
  function sfx(name, opts = {}) {
    const key = typeof name === 'string' && SFX_BUILDERS[name] ? name : 'attack';
    stats.sfx[key] = (stats.sfx[key] || 0) + 1;
    stats.sfxTotal++;
    if (state.muted) return false;
    const ctx = state.ctx;
    if (!ctx || ctx.state !== 'running' || !state.mix) return false;
    try {
      SFX_BUILDERS[key](state.mix, ctx.currentTime + 0.005, opts || {});
      return true;
    } catch (error) {
      state.lastError = String(error && error.message ? error.message : error);
      return false;
    }
  }

  function getStats() {
    return {
      version: '0.5.22',
      supported: Boolean(AudioCtor),
      offlineSupported: Boolean(OfflineCtor),
      ctxState: state.ctx ? state.ctx.state : 'none',
      sampleRate: state.ctx ? state.ctx.sampleRate : 0,
      unlocked: state.unlocked,
      muted: state.muted,
      masterGain: state.mix ? Number(state.mix.master.gain.value.toFixed(3)) : 0,
      bgmGain: Number((bgm.volume || 0).toFixed(3)),
      bgmActive: bgm.active,
      bgmPlaying: bgm.playing,
      bgmBoss: bgm.boss,
      bgmSrc: BGM_SRC,
      bgmLoop: bgm.el ? Boolean(bgm.el.loop) : true,
      bgmTargetGain: LEVELS.bgm,
      bgmPaused: bgm.el ? Boolean(bgm.el.paused) : null,
      bgmCurrentTime: bgm.el ? Number(bgm.el.currentTime || 0) : 0,
      bgmReadyState: bgm.el ? Number(bgm.el.readyState || 0) : 0,
      bgmStarts: stats.bgmStart,
      bgmStops: stats.bgmStop,
      townActive: town.active,
      townPlaying: town.playing,
      townVolume: Number(town.volume.toFixed(3)),
      townStarts: town.starts,
      townFadeIn: TOWN_FADE_IN,
      townFadeOut: TOWN_FADE_OUT,
      townLevel: TOWN_LEVEL,
      sfx: Object.assign({}, stats.sfx),
      sfxTotal: stats.sfxTotal,
      lastError: state.lastError
    };
  }

  const api = {
    isSupported: () => Boolean(AudioCtor),
    isMuted,
    setMuted,
    toggleMuted,
    unlock,
    startCombat,
    stopCombat,
    setTown,
    sfx,
    getStats,
    _resetStats: () => {
      stats.bgmStart = 0;
      stats.bgmStop = 0;
      stats.bars = 0;
      stats.sfx = {};
      stats.sfxTotal = 0;
    },
    /* 점검 도구용 내부(효과음 합성·BGM 설정을 확인한다) */
    __internals: {
      LEVELS,
      BGM_SRC,
      BGM_FADE_IN,
      BGM_FADE_OUT,
      BGM_FADE_IMMEDIATE,
      BGM_FADE_STEP_MS,
      createMix,
      sfxBuilders: SFX_BUILDERS,
      makeImpulseResponse,
      makeNoiseBuffer,
      ATTACK_FAMILY_TONES,
      attackToneFor,
      hitLeadOf,
      WEAPON_SFX_KEYS,
      WEAPON_HIT_LEADS,
      WEAPON_ATTACK_BUILDERS,
      buildWeightTail,
      TOWN_SRC,
      TOWN_LEVEL,
      TOWN_FADE_IN,
      TOWN_FADE_OUT,
      townState: town,
      townFade,
      townPlay
    }
  };

  global.CrownAudio = api;
  bindGestures();
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
