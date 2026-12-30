/* ============================================================
   크라운 오브 애쉬 — 0.5.22 전투 사운드 엔진 (audio.js)
   ------------------------------------------------------------
   · 전투 BGM  : 실제 오디오 파일 assets/audio/battle_bgm.mp3 를 HTMLAudioElement(loop=true)로 심리스 루프한다.
                 전투 시작 시 부드러운 페이드 인(1.25초), 전투 종료 시 페이드 아웃(0.85초), 상단 소리/음소거 버튼과 완전 연동.
                 파일 로드·자동재생이 막히면 조용히 예외를 삼키고 게임 진행을 막지 않는다.
   · 효과음    : 외부 음원 0건 — attack(검격) · skill · spell · crit(강타) · miss(빗나감) · evade(회피) · enemyAttack · guard · guardBlock을
                 Web Audio API로 그 자리에서 합성한다(리미터·리버브 포함).
                 0.5.22 — attack/skill/crit을 날렵한 베기(whoosh) + 짧은 파열 타격 + 90~160Hz 저역 + 얇은 고역 날 스침으로
                 재설계하고, 무기 계열(family)별로 검·둔기·활 톤을 가볍게 달리한다(피치 ±5% · 필터 ±8% 변주).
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
  /* 무기 계열별 가벼운 톤 변주 — 기본(검·도끼·창 등)은 날카로운 베기, 둔기는 묵직한 타격, 활은 시위+화살 */
  const ATTACK_FAMILY_TONES = {
    dagger: { kind: 'slash', pitch: 1.08, weight: 0.9 },
    shortsword: { kind: 'slash', pitch: 1.03, weight: 0.95 },
    longsword: { kind: 'slash', pitch: 1.0, weight: 1 },
    dualsword: { kind: 'slash', pitch: 1.06, weight: 0.94 },
    scythe: { kind: 'slash', pitch: 0.96, weight: 1.08 },
    greatsword: { kind: 'slash', pitch: 0.92, weight: 1.14 },
    axe: { kind: 'slash', pitch: 0.95, weight: 1.1 },
    poleaxe: { kind: 'slash', pitch: 0.97, weight: 1.08 },
    spear: { kind: 'thrust', pitch: 1.02, weight: 1.0 },
    mace: { kind: 'blunt', pitch: 0.96, weight: 1.12 },
    battlemace: { kind: 'blunt', pitch: 0.93, weight: 1.16 },
    warhammer: { kind: 'blunt', pitch: 0.9, weight: 1.22 },
    bow: { kind: 'bow', pitch: 1.0, weight: 0.95 },
    longbow: { kind: 'bow', pitch: 0.95, weight: 1.05 },
    crossbow: { kind: 'bow', pitch: 0.88, weight: 1.05 },
    staff: { kind: 'slash', pitch: 1.0, weight: 0.9 },
    wand: { kind: 'slash', pitch: 1.05, weight: 0.86 }
  };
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

  /* 일반 공격: 날렵한 베기(검·도끼·창) — 기본 attack 소리 */
  function buildAttack(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const tone = (opts.family && ATTACK_FAMILY_TONES[opts.family]) || { kind: 'slash', pitch: 1, weight: 1 };
    const heavy = (opts.heavy || 1) * tone.weight;
    const p = tone.pitch * vary(0.05); // 무기 계열 ± 피치 랜덤 ±5%
    const fc = vary(0.08); // 필터 중심 ±8%
    const wet = 0.12 + 0.04 * Math.max(0, Math.min(1.2, heavy - 1));
    const out = voiceOut(mix, { dry: 1, wet });
    /* 짧은 감쇠로 전체 RMS가 내려가므로 입력을 1.45배 올려 BGM(0.42)에 묻히지 않게 한다(리미터가 피크를 누른다) */
    out.gain.value = 1.45;
    const hit = t + 0.045;

    if (tone.kind === 'blunt') {
      buildBluntStrike(mix, out, t, hit, { p, fc, heavy });
      return;
    }
    if (tone.kind === 'bow') {
      buildBowShot(mix, out, t, hit, { p, fc, heavy, family: opts.family });
      return;
    }

    const thrust = tone.kind === 'thrust';
    /* 1) 칼날이 공기를 가르는 스윽 — 넓은(Q 0.65) 밴드패스가 0.9k → 5.6k로 열리며 고역까지 깔끔하게 올라간다 */
    noiseLayer(mix, out, t, {
      dur: thrust ? 0.11 : 0.15,
      hp: 420,
      hpQ: 0.5,
      filter: 'bandpass',
      freq: 900 * p * fc,
      freqPath: thrust
        ? [[0, 1100 * p * fc], [0.04, 5200 * p * fc], [0.095, 3400 * p * fc]]
        : [[0, 900 * p * fc], [0.042, 5600 * p * fc], [0.11, 3600 * p * fc], [0.15, 1900 * p * fc]],
      q: 0.62,
      qTo: 0.5,
      qTime: 0.14,
      attack: thrust ? 0.022 : 0.032,
      peak: (thrust ? 0.4 : 0.45) + 0.05 * Math.max(0, heavy - 1),
      decay: (thrust ? 0.075 : 0.105) + 0.025 * Math.max(0, heavy - 1)
    });
    /* 2) 고역 공기 베임 — 2.6kHz 위로만 지나가는 얇은 바람 (3~6kHz 날 스침의 앞결) */
    noiseLayer(mix, out, t, {
      dur: 0.12,
      hp: 2500,
      hpQ: 0.5,
      filter: 'bandpass',
      freq: 5200 * p * fc,
      freqPath: [[0, 4000 * p * fc], [0.04, 6400 * p * fc], [0.12, 5200 * p * fc]],
      q: 0.55,
      attack: 0.032,
      peak: 0.19 + 0.04 * Math.max(0, heavy - 1),
      decay: 0.08
    });
    /* 3) 찰나의 파열 어택 — 1ms 남짓의 선명한 "촥" (날이 닿는 순간) */
    noiseLayer(mix, out, hit, {
      dur: 0.05,
      filter: 'bandpass',
      freq: 3400 * p * fc,
      freqPath: [[0, 3800 * p * fc], [0.04, 1900 * p * fc]],
      q: 0.72,
      attack: 0.0012,
      peak: 0.58 + 0.08 * Math.max(0, heavy - 1),
      decay: 0.036
    });
    /* 3b) 아주 짧은 고역 틱 — 6kHz 위의 날카로운 끝맺음(1ms) */
    noiseLayer(mix, out, hit, {
      dur: 0.022,
      filter: 'highpass',
      freq: 5600 * p * fc,
      q: 0.6,
      attack: 0.0008,
      peak: 0.3,
      decay: 0.016
    });
    /* 3c) 고기·가죽을 가르는 살붙은 크랙 — 1.6kHz 중심의 짧은 대역(500~1200Hz 울림 없음) */
    noiseLayer(mix, out, hit, {
      dur: 0.06,
      filter: 'bandpass',
      freq: 1700 * p * fc,
      freqPath: [[0, 2100 * p * fc], [0.035, 980 * p * fc]],
      q: 0.85,
      attack: 0.0015,
      peak: 0.34 + 0.04 * Math.max(0, heavy - 1),
      decay: 0.045
    });
    /* 4) 따뜻하고 단단한 저역 — 90~160Hz에서 빠르게 떨어지고 80~110ms 만에 사그라진다 */
    {
      const bodyF = Math.max(118, 156 - 16 * Math.max(0, heavy - 1)) * p;
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, {
        attack: 0.003,
        peak: 0.5 + 0.1 * Math.min(1.4, Math.max(0, heavy - 0.8)),
        decay: 0.088 + 0.03 * Math.max(0, heavy - 1)
      });
      osc(ctx, 'sine', bodyF, hit, 0.16, { glideTo: Math.max(82, bodyF * 0.58), glideTime: 0.032 }).connect(g);
      g.connect(out);
      const g2 = gainNode(ctx, 0);
      decayEnv(g2.gain, hit, { attack: 0.004, peak: 0.13 * Math.min(1.3, heavy), decay: 0.07 });
      osc(ctx, 'triangle', bodyF * 0.72, hit, 0.13, { glideTo: bodyF * 0.5, glideTime: 0.04 }).connect(g2);
      g2.connect(out);
    }
    /* 4b) 무거운 변주(스킬·대검)만: 아주 짧은 깊은 울림 88→54Hz로 묵직함을 더한다(0.17초) */
    if (heavy >= 1.3) {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.006, peak: 0.26 + 0.1 * (heavy - 1.3), decay: 0.16 });
      osc(ctx, 'sine', 88 * p, hit, 0.24, { glideTo: 54, glideTime: 0.08 }).connect(g);
      g.connect(out);
    }
    /* 5) 아주 미세하고 얇은 고역 날 스침(3~6kHz) — 좁은 대역의 바람 같은 "싱" + 귀에 거슬리지 않을 만큼 작은 배음 */
    noiseLayer(mix, out, hit + 0.002, {
      dur: 0.1,
      filter: 'bandpass',
      freq: 4700 * p * fc,
      freqPath: [[0, 5200 * p * fc], [0.09, 3800 * p * fc]],
      q: 2.2,
      qTo: 1.4,
      qTime: 0.09,
      attack: 0.004,
      peak: 0.11,
      decay: 0.095
    });
    {
      const ring = gainNode(ctx, 0.045);
      ring.connect(out);
      [3900, 5800].forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: 0.004, peak: 0.9 - i * 0.25, decay: 0.13 - i * 0.04 });
        osc(ctx, i ? 'sine' : 'triangle', f * p, hit, 0.2).connect(g);
        g.connect(ring);
      });
    }
  }

  /* 둔기(메이스·배틀메이스·워해머): 베기 대신 묵직하게 부수는 "쿵" — 짧은 크런치 + 단단한 저역 90~165Hz */
  function buildBluntStrike(mix, out, t, hit, { p, fc, heavy }) {
    const ctx = mix.ctx;
    /* 1) 내려찍는 짧은 바람 */
    noiseLayer(mix, out, t, {
      dur: 0.085,
      hp: 500,
      hpQ: 0.5,
      filter: 'bandpass',
      freq: 1300 * p * fc,
      freqPath: [[0, 1000 * p * fc], [0.03, 4200 * p * fc], [0.085, 2600 * p * fc]],
      q: 0.58,
      attack: 0.02,
      peak: 0.34 + 0.04 * Math.max(0, heavy - 1),
      decay: 0.055
    });
    /* 2) 부서지는 크런치 — 넓은 노이즈가 2.2k → 0.9k로 내려앉는다 */
    noiseLayer(mix, out, hit, {
      dur: 0.085,
      filter: 'bandpass',
      freq: 2000 * p * fc,
      freqPath: [[0, 2300 * p * fc], [0.035, 1150 * p * fc], [0.085, 850 * p * fc]],
      q: 0.62,
      attack: 0.0015,
      peak: 0.64 + 0.06 * Math.max(0, heavy - 1),
      decay: 0.058
    });
    /* 2b) 단단한 틱 — 4.4kHz 이상의 짧은 끝맺음 */
    noiseLayer(mix, out, hit, {
      dur: 0.024,
      filter: 'highpass',
      freq: 4400 * p * fc,
      q: 0.6,
      attack: 0.0008,
      peak: 0.34,
      decay: 0.016
    });
    /* 3) 단단한 저역 — 165→80Hz 빠른 드롭, 105~130ms 감쇠 */
    {
      const bodyF = 166 * p;
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, {
        attack: 0.003,
        peak: 0.56 + 0.12 * Math.min(1.2, heavy - 1),
        decay: 0.105 + 0.03 * Math.max(0, heavy - 1)
      });
      osc(ctx, 'sine', bodyF, hit, 0.18, { glideTo: 78 * p, glideTime: 0.038 }).connect(g);
      g.connect(out);
      const g2 = gainNode(ctx, 0);
      decayEnv(g2.gain, hit, { attack: 0.004, peak: 0.2 * heavy, decay: 0.1 });
      osc(ctx, 'triangle', bodyF * 0.66, hit, 0.15, { glideTo: 58 * p, glideTime: 0.05 }).connect(g2);
      g2.connect(out);
    }
    /* 4) 아주 작은 금속 틱(5kHz 대역의 짧은 바람) */
    noiseLayer(mix, out, hit + 0.002, {
      dur: 0.05,
      filter: 'bandpass',
      freq: 5200 * p * fc,
      q: 1.6,
      attack: 0.003,
      peak: 0.07,
      decay: 0.045
    });
  }

  /* 활·장궁·석궁: 시위가 튕기는 탕 + 화살이 가르는 바람 + 짧은 명중 */
  function buildBowShot(mix, out, t, hit, { p, fc, heavy, family }) {
    const ctx = mix.ctx;
    const crossbow = family === 'crossbow';
    /* 1) 시위 튕김 — 삼각파가 210→160Hz로 빠르게 떨어진다(석궁은 낮게) */
    {
      const root = (crossbow ? 152 : 216) * p;
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, t, { attack: 0.002, peak: 0.48, decay: crossbow ? 0.1 : 0.13 });
      osc(ctx, 'triangle', root, t, 0.18, { glideTo: root * 0.74, glideTime: 0.085 }).connect(g);
      g.connect(out);
      const g2 = gainNode(ctx, 0);
      decayEnv(g2.gain, t, { attack: 0.001, peak: 0.2, decay: 0.035 });
      osc(ctx, 'sine', root * 2.02, t, 0.08).connect(g2);
      g2.connect(out);
    }
    /* 1b) 시위가 풀리는 짧은 지핑 — 1.5kHz 좁은 노이즈(석궁은 딸깍하는 기계음) */
    noiseLayer(mix, out, t, {
      dur: crossbow ? 0.05 : 0.045,
      filter: 'bandpass',
      freq: (crossbow ? 2300 : 1600) * p * fc,
      q: crossbow ? 2.4 : 2.0,
      attack: 0.001,
      peak: crossbow ? 0.34 : 0.22,
      decay: crossbow ? 0.028 : 0.035
    });
    /* 2) 화살이 공기를 가르는 바람 — 1.8k → 5.2k로 열렸다가 3k로 잦아든다 */
    noiseLayer(mix, out, t + 0.008, {
      dur: 0.12,
      hp: 600,
      hpQ: 0.5,
      filter: 'bandpass',
      freq: 1700 * p * fc,
      freqPath: [[0, 1500 * p * fc], [0.04, 5200 * p * fc], [0.12, 3000 * p * fc]],
      q: 0.6,
      attack: 0.028,
      peak: 0.42,
      decay: 0.085
    });
    /* 3) 명중 — 짧은 파열 + 단단한 저역 90~155Hz */
    noiseLayer(mix, out, hit, {
      dur: 0.045,
      filter: 'bandpass',
      freq: 3600 * p * fc,
      freqPath: [[0, 4000 * p * fc], [0.04, 2200 * p * fc]],
      q: 0.75,
      attack: 0.0012,
      peak: 0.5 + 0.06 * Math.max(0, heavy - 1),
      decay: 0.03
    });
    noiseLayer(mix, out, hit, {
      dur: 0.022,
      filter: 'highpass',
      freq: 5800 * p * fc,
      q: 0.6,
      attack: 0.0008,
      peak: 0.26,
      decay: 0.014
    });
    noiseLayer(mix, out, hit, {
      dur: 0.055,
      filter: 'bandpass',
      freq: 1800 * p * fc,
      freqPath: [[0, 2100 * p * fc], [0.03, 1050 * p * fc]],
      q: 0.85,
      attack: 0.0015,
      peak: 0.28,
      decay: 0.04
    });
    {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.003, peak: 0.48 + 0.08 * Math.max(0, heavy - 1), decay: 0.082 });
      osc(ctx, 'sine', 154 * p, hit, 0.15, { glideTo: 90 * p, glideTime: 0.03 }).connect(g);
      g.connect(out);
    }
    noiseLayer(mix, out, hit + 0.002, {
      dur: 0.07,
      filter: 'bandpass',
      freq: 4800 * p * fc,
      freqPath: [[0, 5300 * p * fc], [0.07, 3900 * p * fc]],
      q: 2.0,
      qTo: 1.4,
      qTime: 0.07,
      attack: 0.004,
      peak: 0.08,
      decay: 0.065
    });
  }

  /* 무기 스킬: 일반 공격의 묵직하고 긴 변주(깊은 저역 + 긴 꼬리 + 고역 날 스침은 그대로) */
  function buildSkill(mix, t, opts = {}) {
    buildAttack(mix, t, { ...opts, heavy: 1.38 });
  }

  /* 마법 스킬: 공기의 상승 스윕 + 부드러운 공명 화음 + 낮은 울림 (쨍한 전자음 없이) */
  function buildSpell(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const p = 1 + (rnd() - 0.5) * 0.06;
    const out = voiceOut(mix, { dry: 1, wet: 0.4 });
    const hit = t + 0.065;

    /* 1) 기력이 모이는 스윕: 밴드패스 480 → 3200 */
    {
      const src = noiseSrc(ctx, mix.noise, t, 0.2);
      const bp = biquad(ctx, 'bandpass', 480, 1.3);
      bp.frequency.setValueAtTime(480 * p, t);
      bp.frequency.exponentialRampToValueAtTime(3200 * p, hit + 0.03);
      const g = gainNode(ctx, 0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3, hit);
      g.gain.exponentialRampToValueAtTime(0.0001, hit + 0.08);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
    }
    /* 2) 공명 화음(D4 · A4 · D5) — 부드러운 삼각파가 잔향 속에 퍼진다 */
    {
      const chord = [293.66, 440.0, 587.33];
      chord.forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: 0.012, peak: 0.16 - i * 0.035, decay: 0.5 - i * 0.06 });
        osc(ctx, 'triangle', f * p, hit, 0.6).connect(g);
        osc(ctx, 'sine', f * 1.005 * p, hit, 0.6).connect(g);
        g.connect(out);
      });
    }
    /* 3) 저역 충격 90 → 42 */
    {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.005, peak: 0.5, decay: 0.26 });
      osc(ctx, 'sine', 92 * p, hit, 0.34, { glideTo: 42, glideTime: 0.18 }).connect(g);
      g.connect(out);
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

  /* 크리티컬(강타): 일반 공격보다 확연히 묵직하고 시원한 강타 —
     더 크게 열리는 베기 + 찰나의 파열 + 깊은 저역 드롭 + 3~7kHz의 긴 고역 날 울림 */
  function buildCrit(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const tone = (opts.family && ATTACK_FAMILY_TONES[opts.family]) || { kind: 'slash', pitch: 1, weight: 1 };
    const p = tone.pitch * vary(0.05);
    const fc = vary(0.08);
    const out = voiceOut(mix, { dry: 1, wet: 0.3 });
    const hit = t + 0.05;
    const blunt = tone.kind === 'blunt';
    const bow = tone.kind === 'bow';

    /* 0) 강타 직전의 짧은 공기 예고 — 금속성 클랭 대신 3k → 7.2k로 열리는 바람 */
    if (!bow) {
      noiseLayer(mix, out, t, {
        dur: 0.09,
        hp: 1800,
        hpQ: 0.5,
        filter: 'bandpass',
        freq: 2800 * p * fc,
        freqPath: [[0, 2600 * p * fc], [0.05, 7200 * p * fc], [0.09, 5400 * p * fc]],
        q: 1.15,
        qTo: 0.7,
        qTime: 0.09,
        attack: 0.038,
        peak: 0.24,
        decay: 0.045
      });
    }
    /* 1) 크게 열리는 베기 — 0.9k → 6.8k → 3.2k, 일반 공격보다 길고 넓다 */
    if (!blunt) {
      noiseLayer(mix, out, bow ? t + 0.008 : t, {
        dur: 0.2,
        hp: 400,
        hpQ: 0.5,
        filter: 'bandpass',
        freq: 900 * p * fc,
        freqPath: [[0, 850 * p * fc], [0.048, 6900 * p * fc], [0.12, 4200 * p * fc], [0.2, 2000 * p * fc]],
        q: 0.62,
        qTo: 0.5,
        qTime: 0.18,
        attack: 0.04,
        peak: 0.54,
        decay: 0.15
      });
      /* 1b) 고역 공기 베임 — 2.8kHz 위의 얇은 고역 바람 */
      noiseLayer(mix, out, t, {
        dur: 0.16,
        hp: 2600,
        hpQ: 0.5,
        filter: 'bandpass',
        freq: 5200 * p * fc,
        freqPath: [[0, 4200 * p * fc], [0.05, 7200 * p * fc], [0.16, 5600 * p * fc]],
        q: 0.55,
        attack: 0.04,
        peak: 0.28,
        decay: 0.115
      });
    }
    /* 1c) 활 강타: 시위 탕 + 화살 바람 */
    if (bow) {
      noiseLayer(mix, out, t, {
        dur: 0.06,
        filter: 'bandpass',
        freq: 1800 * p * fc,
        freqPath: [[0, 1700 * p * fc], [0.05, 5000 * p * fc]],
        q: 1.2,
        attack: 0.035,
        peak: 0.32,
        decay: 0.04
      });
      const g0 = gainNode(ctx, 0);
      decayEnv(g0.gain, t, { attack: 0.002, peak: 0.36, decay: 0.13 });
      osc(ctx, 'triangle', 200 * p, t, 0.2, { glideTo: 148 * p, glideTime: 0.09 }).connect(g0);
      g0.connect(out);
    }
    /* 2) 찰나의 파열 어택 — 강타 순간 1ms의 날카로운 파열 + 6kHz 틱 */
    noiseLayer(mix, out, hit, {
      dur: 0.07,
      filter: 'bandpass',
      freq: 3700 * p * fc,
      freqPath: [[0, 4200 * p * fc], [0.06, 1900 * p * fc]],
      q: 0.7,
      attack: 0.001,
      peak: 0.78,
      decay: 0.052
    });
    noiseLayer(mix, out, hit, {
      dur: 0.028,
      filter: 'highpass',
      freq: 6000 * p * fc,
      q: 0.6,
      attack: 0.0007,
      peak: 0.44,
      decay: 0.02
    });
    /* 2b) 살붙은 크랙 — 2.2k → 0.9k로 내려앉는 짧은 대역 */
    noiseLayer(mix, out, hit, {
      dur: 0.085,
      filter: 'bandpass',
      freq: 2000 * p * fc,
      freqPath: [[0, 2400 * p * fc], [0.045, 1000 * p * fc]],
      q: 0.8,
      attack: 0.0013,
      peak: 0.46,
      decay: 0.062
    });
    /* 3) 깊고 묵직한 저역 드롭 — 150→62Hz, 빠른 드롭과 0.3초 감쇠(일반 공격보다 묵직) */
    {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.003, peak: 0.82, decay: 0.29 });
      osc(ctx, 'sine', 152 * p, hit, 0.44, { glideTo: 62 * p, glideTime: 0.07 }).connect(g);
      g.connect(out);
      const g2 = gainNode(ctx, 0);
      decayEnv(g2.gain, hit, { attack: 0.005, peak: 0.36, decay: 0.31 });
      osc(ctx, 'triangle', 92 * p, hit, 0.46, { glideTo: 48 * p, glideTime: 0.1 }).connect(g2);
      g2.connect(out);
    }
    /* 4) 시원한 고역 날 울림 — 3.5~7kHz의 긴 "싱"(일반 공격과 가장 크게 갈리는 부분) */
    noiseLayer(mix, out, hit + 0.002, {
      dur: 0.45,
      filter: 'bandpass',
      freq: 5600 * p * fc,
      freqPath: [[0, 6800 * p * fc], [0.12, 5200 * p * fc], [0.45, 3900 * p * fc]],
      q: 2.0,
      qTo: 1.2,
      qTime: 0.4,
      attack: 0.005,
      peak: 0.23,
      decay: 0.42
    });
    {
      const ring = gainNode(ctx, 0.07);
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
     ============================================================ */
  const TOWN_SRC = 'assets/audio/town_bgm.mp3';
  const TOWN_LEVEL = 0.3;
  const town = { active: false, playing: false, el: null, timer: 0, volume: 0, starts: 0 };
  const pageHidden = () => Boolean(global.document && global.document.hidden);
  function townFade(to, sec, done) {
    if (town.timer) global.clearInterval(town.timer);
    const from = town.volume,
      steps = Math.max(1, Math.round((sec * 1000) / BGM_FADE_STEP_MS));
    let i = 0;
    town.timer = global.setInterval(() => {
      i++;
      town.volume = from + (to - from) * Math.min(1, i / steps);
      try {
        town.el.volume = Math.max(0, Math.min(1, town.volume));
      } catch (error) {}
      if (i >= steps) {
        global.clearInterval(town.timer);
        town.timer = 0;
        if (done) done();
      }
    }, BGM_FADE_STEP_MS);
    if (town.timer && typeof town.timer.unref === 'function') town.timer.unref();
  }
  function townPlay() {
    if (!town.active || town.playing || state.muted || pageHidden() || typeof global.Audio !== 'function') return;
    if (!town.el) {
      try {
        town.el = new global.Audio(TOWN_SRC);
        town.el.loop = true;
        town.el.volume = 0;
      } catch (error) {
        town.el = null;
        return;
      }
    }
    town.playing = true;
    let p = null;
    try {
      p = town.el.play();
    } catch (error) {
      town.playing = false;
      return;
    }
    townFade(TOWN_LEVEL, 2);
    /* 자동재생이 막히면 다음 입력에서 다시 시도한다 */
    if (p && typeof p.catch === 'function') p.catch(() => (town.playing = false));
  }
  function townPause(sec) {
    if (!town.playing) return;
    town.playing = false;
    townFade(0, sec, () => {
      if (!town.playing) town.el.pause();
    });
  }
  function setTown(on) {
    if (on && !town.active) town.starts++;
    town.active = Boolean(on);
    if (town.active) townPlay();
    else townPause(1);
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
      makeNoiseBuffer
    }
  };

  global.CrownAudio = api;
  bindGestures();
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
