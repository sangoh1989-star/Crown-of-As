/* ============================================================
   크라운 오브 애쉬 — 0.5.20 전투 사운드 엔진 (audio.js)
   ------------------------------------------------------------
   · 외부 음원 URL 0건: 모든 소리를 Web Audio API로 그 자리에서 합성한다(file://·오프라인·Pages 모두 즉시 동작).
   · 전투 BGM  : D 단조의 낮은 첼로/드론 + 전쟁 북 오스티나토 + 현악 화음 스웰 + 낮은 뿔나팔 + 고역 트레몰로.
                 전투 시작 시 페이드 인, 전투 중 8마디 심리스 루프, 전투 종료 시 페이드 아웃. 보스전은 더 빠르고 무겁게.
   · 효과음    : attack(검격) · skill · spell · crit(강타) · miss(빗나감) · evade(회피) · enemyAttack · guard · guardBlock.
   · 브라우저 자동재생 정책: 첫 포인터/키 입력에서 AudioContext를 열고(resume) 잠시 대기 중인 BGM을 이어 시작한다.
   · 음소거    : 상단 상태 바 버튼(#hud-audio)이 toggleMuted()를 부르고 상태는 localStorage('crown-of-ash-muted-v1')에 남는다.
   · AudioContext가 없는 환경(Node 점검 도구 등)에서는 조용한 no-op으로 동작하며, 트리거 횟수는 getStats()로 확인할 수 있다.
   ============================================================ */
(function (global) {
  'use strict';

  const STORAGE_MUTED = 'crown-of-ash-muted-v1';
  const AudioCtor = global.AudioContext || global.webkitAudioContext || null;
  const OfflineCtor = global.OfflineAudioContext || global.webkitOfflineAudioContext || null;

  /* ---------- 음량 설계(마스터 기준) ----------
   * BGM은 효과음보다 뒤에 깔려야 타격음이 묻히지 않고, 오래 들어도 귀가 피곤하지 않도록
   * 마지막 단에 리미터(컴프레서)를 두어 합산 피크가 0dBFS를 넘지 않게 한다. */
  const LEVELS = {
    master: 0.82,
    bgm: 0.42,
    sfx: 1.0,
    reverbReturn: 0.3,
    bgmWet: 0.4,
    sfxWet: 0.22
  };

  /* ---------- BGM 구조 ---------- */
  const BGM_TEMPO = { normal: 96, boss: 112 }; // BPM
  const BGM_BEATS_PER_BAR = 4;
  const BGM_BARS = 8; // 8마디 루프(96BPM이면 20초)
  const BGM_FADE_IN = 1.25;
  const BGM_FADE_OUT = 0.85;
  const BGM_LOOKAHEAD = 1.6; // 초: 이만큼 앞선 마디까지 미리 예약한다
  const BGM_TICK_MS = 120;

  /* 8마디 진행 — D 단조(i) → C(VII) → Bb(VI) → A7(V, 가락 단음계의 C#) → Dm 으로 돌아오는 어두운 긴장.
   * root = 저음 현악·첼로의 기준음, chord = 화음 스웰·트레몰로에 쓰는 3~4성. */
  const PROGRESSION = [
    { root: 73.42, chord: [146.83, 174.61, 220.0] }, // 0 Dm
    { root: 73.42, chord: [146.83, 174.61, 220.0] }, // 1 Dm
    { root: 73.42, chord: [146.83, 174.61, 220.0] }, // 2 Dm
    { root: 65.41, chord: [130.81, 164.81, 196.0] }, // 3 C
    { root: 58.27, chord: [116.54, 146.83, 174.61] }, // 4 Bb
    { root: 58.27, chord: [116.54, 146.83, 174.61] }, // 5 Bb
    { root: 55.0, chord: [110.0, 138.59, 164.81, 196.0] }, // 6 A7 (C#)
    { root: 55.0, chord: [110.0, 138.59, 164.81, 196.0] } // 7 A7 (C#)
  ];

  /* 화음 스웰이 시작하는 마디 → 지속 마디 수 (같은 화음이 이어지는 구간에 맞춘다) */
  const SWELL_STARTS = { 0: 2, 2: 1, 3: 1, 4: 2, 6: 2 };

  /* 낮은 뿔나팔 모티프: [시작 16분 스텝, 길이 16분 스텝, 주파수(Hz)] — Bb: F3→Bb3→A3, A7: G3→E3→C#3 */
  const HORN_MOTIF = {
    4: [[0, 8, 174.61], [8, 8, 233.08]],
    5: [[0, 12, 233.08], [12, 4, 220.0]],
    6: [[0, 8, 220.0], [8, 8, 196.0]],
    7: [[0, 6, 164.81], [8, 8, 138.59]]
  };

  /* 전쟁 북 오스티나토(16분 격자): [스텝, 세기, 종류] — low(큰북) mid(중간 북) rim(테두리·작은 북) boom(팀파니) */
  const DRUM_BASE = [
    [0, 1.0, 'low'],
    [3, 0.42, 'mid'],
    [4, 0.28, 'rim'],
    [6, 0.6, 'mid'],
    [8, 0.92, 'low'],
    [10, 0.34, 'rim'],
    [11, 0.5, 'mid'],
    [13, 0.3, 'rim'],
    [14, 0.62, 'low']
  ];
  const DRUM_VAR = [
    [2, 0.24, 'rim'],
    [7, 0.3, 'rim'],
    [15, 0.45, 'mid']
  ];
  const DRUM_FILL = [
    [12, 0.5, 'mid'],
    [13, 0.58, 'mid'],
    [14, 0.7, 'mid'],
    [15, 0.85, 'low']
  ];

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

  /* 부드러운 포화 곡선 — 낮은 첼로의 배음을 살려 작은 스피커에서도 존재감이 있게 한다(따뜻한 아날로그 질감) */
  function softClipCurve(amount = 1) {
    const n = 1024;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    return curve;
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

  /* 일반 공격(검격): 날카로운 검기 스윽 → 묵직한 저역 펀치 + 타격 크랙 + 강철의 짧은 여운 */
  function buildAttack(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const heavy = opts.heavy || 1;
    const p = 1 + (rnd() - 0.5) * 0.1; // 매번 ±5% 피치가 달라져 같은 소리가 반복되지 않는다
    const out = voiceOut(mix, { dry: 1, wet: 0.24 + 0.07 * (heavy - 1) });
    const hit = t + 0.05;

    /* 1) 칼날이 공기를 가르는 스윽 — 밴드패스 노이즈가 2.6k → 0.7k로 내려앉는다 */
    {
      const src = noiseSrc(ctx, mix.noise, t, 0.17);
      const bp = biquad(ctx, 'bandpass', 2600 * p, 1.15);
      bp.frequency.setValueAtTime(2900 * p, t);
      bp.frequency.exponentialRampToValueAtTime(760 * p, t + 0.13);
      const g = gainNode(ctx, 0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.42, t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
    }
    /* 2) 묵직한 저역 펀치 — 사인 165Hz → 48Hz로 떨어진다 */
    {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.004, peak: 0.7 * Math.min(1.25, heavy), decay: 0.2 + 0.04 * heavy });
      osc(ctx, 'sine', 165 * p, hit, 0.32, { glideTo: 48, glideTime: 0.15 }).connect(g);
      g.connect(out);
      if (heavy > 1) {
        const g2 = gainNode(ctx, 0);
        decayEnv(g2.gain, hit, { attack: 0.006, peak: 0.42, decay: 0.36 });
        osc(ctx, 'triangle', 84 * p, hit, 0.42, { glideTo: 36, glideTime: 0.22 }).connect(g2);
        g2.connect(out);
      }
    }
    /* 3) 타격 크랙 — 고역에서 저역으로 떨어지는 노이즈 버스트 */
    {
      const src = noiseSrc(ctx, mix.noise, hit, 0.15);
      const lp = biquad(ctx, 'lowpass', 2500, 0.8);
      lp.frequency.setValueAtTime(2500, hit);
      lp.frequency.exponentialRampToValueAtTime(380, hit + 0.1);
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.002, peak: 0.58, decay: 0.085 });
      src.connect(lp);
      lp.connect(g);
      g.connect(out);
    }
    /* 4) 강철의 짧은 여운 — 비조화 배음 두 개 */
    {
      const ring = gainNode(ctx, 0.08);
      ring.connect(out);
      [1860, 2740].forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: 0.002, peak: 1 - i * 0.3, decay: 0.13 + i * 0.06 });
        osc(ctx, 'triangle', f * p * (1 + i * 0.05), hit, 0.26).connect(g);
        g.connect(ring);
      });
    }
  }

  /* 무기 스킬: 일반 공격의 무거운 변주(더 깊은 저역 + 긴 울림) */
  function buildSkill(mix, t, opts = {}) {
    buildAttack(mix, t, { heavy: 1.38 });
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

  /* 크리티컬: 일반 공격과 확연히 다른 묵직한 강타 — 금속성 예고 → 저역 드롭 + 강타 + 하모닉 크랙 + 긴 강철 공명 */
  function buildCrit(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const p = 1 + (rnd() - 0.5) * 0.05;
    const out = voiceOut(mix, { dry: 1, wet: 0.42 });
    const hit = t + 0.055;

    /* 0) 강타 직전의 짧은 금속성 예고 */
    {
      const src = noiseSrc(ctx, mix.noise, t, 0.08);
      const bp = biquad(ctx, 'bandpass', 5200, 2.4);
      bp.frequency.setValueAtTime(3200, t);
      bp.frequency.exponentialRampToValueAtTime(6400, t + 0.05);
      const g = gainNode(ctx, 0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
    }
    /* 1) 저역 드롭 + 묵직한 강타(사인 140 → 30Hz, 삼각파 보강) */
    {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.003, peak: 1.0, decay: 0.42 });
      osc(ctx, 'sine', 140 * p, hit, 0.55, { glideTo: 30, glideTime: 0.3 }).connect(g);
      g.connect(out);
      const g2 = gainNode(ctx, 0);
      decayEnv(g2.gain, hit, { attack: 0.005, peak: 0.55, decay: 0.5 });
      osc(ctx, 'triangle', 70 * p, hit, 0.62, { glideTo: 34, glideTime: 0.35 }).connect(g2);
      g2.connect(out);
    }
    /* 2) 날카로운 하모닉 크랙 + 저역 폭발 노이즈 */
    {
      const src = noiseSrc(ctx, mix.noise, hit, 0.12);
      const bp = biquad(ctx, 'bandpass', 4200, 2.8);
      bp.frequency.setValueAtTime(4600, hit);
      bp.frequency.exponentialRampToValueAtTime(900, hit + 0.09);
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.0015, peak: 0.62, decay: 0.08 });
      src.connect(bp);
      bp.connect(g);
      g.connect(out);

      const src2 = noiseSrc(ctx, mix.noise, hit, 0.32);
      const lp = biquad(ctx, 'lowpass', 1400, 0.7);
      lp.frequency.setValueAtTime(1800, hit);
      lp.frequency.exponentialRampToValueAtTime(180, hit + 0.26);
      const g2 = gainNode(ctx, 0);
      decayEnv(g2.gain, hit, { attack: 0.003, peak: 0.66, decay: 0.3 });
      src2.connect(lp);
      lp.connect(g2);
      g2.connect(out);
    }
    /* 3) 강철 공명 — 비조화 배음이 맥놀이하며 길게 울린다(일반 공격과 가장 크게 갈리는 부분) */
    {
      const ring = gainNode(ctx, 0.2);
      ring.connect(out);
      const partials = [528, 1397, 2231, 3190, 4410];
      const amps = [1, 0.78, 0.62, 0.46, 0.32];
      partials.forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: 0.002, peak: amps[i], decay: 0.78 - i * 0.1 });
        osc(ctx, i < 2 ? 'triangle' : 'sine', f * p, hit, 0.9).connect(g);
        g.connect(ring);
        const g2 = gainNode(ctx, 0);
        decayEnv(g2.gain, hit, { attack: 0.003, peak: amps[i] * 0.5, decay: 0.58 - i * 0.07 });
        osc(ctx, 'sine', f * 1.007 * p, hit, 0.72).connect(g2);
        g2.connect(ring);
      });
    }
  }

  /* 적의 공격이 주인공을 때림: 더 어둡고 할퀴는 듯한 타격 */
  function buildEnemyAttack(mix, t, opts = {}) {
    const ctx = mix.ctx;
    const p = 1 + (rnd() - 0.5) * 0.1;
    const out = voiceOut(mix, { dry: 1, wet: 0.3 });
    const hit = t + 0.045;

    /* 1) 앞발·무기가 스치는 거친 바람 */
    {
      const src = noiseSrc(ctx, mix.noise, t, 0.15);
      const bp = biquad(ctx, 'bandpass', 1400, 1.0);
      bp.frequency.setValueAtTime(1500 * p, t);
      bp.frequency.exponentialRampToValueAtTime(420 * p, t + 0.12);
      const g = gainNode(ctx, 0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
    }
    /* 2) 묵직한 타격 120 → 38 */
    {
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.004, peak: 0.78, decay: 0.24 });
      osc(ctx, 'sine', 122 * p, hit, 0.36, { glideTo: 38, glideTime: 0.17 }).connect(g);
      g.connect(out);
    }
    /* 3) 둔탁한 노이즈 */
    {
      const src = noiseSrc(ctx, mix.noise, hit, 0.2);
      const lp = biquad(ctx, 'lowpass', 950, 0.8);
      lp.frequency.setValueAtTime(1100 * p, hit);
      lp.frequency.exponentialRampToValueAtTime(260, hit + 0.13);
      const g = gainNode(ctx, 0);
      decayEnv(g.gain, hit, { attack: 0.002, peak: 0.55, decay: 0.13 });
      src.connect(lp);
      lp.connect(g);
      g.connect(out);
    }
    /* 4) 낮게 긁히는 금속음 */
    {
      const ring = gainNode(ctx, 0.05);
      ring.connect(out);
      [410, 730].forEach((f, i) => {
        const g = gainNode(ctx, 0);
        decayEnv(g.gain, hit, { attack: 0.002, peak: 1 - i * 0.3, decay: 0.16 + i * 0.05 });
        osc(ctx, 'triangle', f * p, hit, 0.26).connect(g);
        g.connect(ring);
      });
    }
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
     전투 BGM — 8마디 루프 (D 단조)
     ============================================================ */
  function beatSeconds(boss) {
    return 60 / (boss ? BGM_TEMPO.boss : BGM_TEMPO.normal);
  }
  function barSeconds(boss) {
    return beatSeconds(boss) * BGM_BEATS_PER_BAR;
  }

  /* BGM 전용 버스: 악기군마다 필터를 한 번만 만들어 두고 마디마다 그 입력으로 노드를 보낸다. */
  function createBgmBuses(mix) {
    const ctx = mix.ctx;
    const cello = gainNode(ctx, 1);
    const celloDrive = gainNode(ctx, 6);
    const celloShape = ctx.createWaveShaper();
    celloShape.curve = softClipCurve(1);
    celloShape.oversample = '2x';
    const celloLP = biquad(ctx, 'lowpass', 1000, 0.8);
    const celloPost = gainNode(ctx, 0.2);
    cello.connect(celloDrive);
    celloDrive.connect(celloShape);
    celloShape.connect(celloLP);
    celloLP.connect(celloPost);
    celloPost.connect(mix.bgm);

    const pad = gainNode(ctx, 1);
    const padLP = biquad(ctx, 'lowpass', 2400, 0.6);
    pad.connect(padLP);
    padLP.connect(mix.bgm);

    const horn = gainNode(ctx, 1);
    const hornLP = biquad(ctx, 'lowpass', 2000, 0.9);
    horn.connect(hornLP);
    hornLP.connect(mix.bgm);

    const trem = gainNode(ctx, 1);
    const tremHP = biquad(ctx, 'highpass', 360, 0.7);
    trem.connect(tremHP);
    tremHP.connect(mix.bgm);

    const drum = gainNode(ctx, 1);
    drum.connect(mix.bgm);

    const riserBus = gainNode(ctx, 1);
    riserBus.connect(mix.bgm);

    return { cello, pad, horn, trem, drum, riser: riserBus, nodes: [cello, celloDrive, celloShape, celloLP, celloPost, pad, padLP, horn, hornLP, trem, tremHP, drum, riserBus] };
  }
  function destroyBgmBuses(buses) {
    if (!buses) return;
    for (const n of buses.nodes) {
      try {
        n.disconnect();
      } catch (error) {
        /* 이미 끊겼으면 넘어간다 */
      }
    }
  }

  /* 전쟁 북 한 방: 사인 피치 드롭 몸통 + 저역 노이즈 북피 + (작은 북은) 짧은 클릭 */
  const DRUM_SPEC = {
    low: { f: 58, up: 1.7, decay: 0.34, skin: 0.6, lp: 720, click: 0.06, level: 0.6 },
    mid: { f: 88, up: 1.55, decay: 0.24, skin: 0.5, lp: 950, click: 0.14, level: 0.48 },
    rim: { f: 146, up: 1.4, decay: 0.12, skin: 0.5, lp: 2100, click: 0.38, level: 0.42 },
    boom: { f: 43, up: 1.6, decay: 0.55, skin: 0.55, lp: 480, click: 0, level: 0.7 }
  };
  function drumHit(mix, dest, t, kind, gain) {
    const ctx = mix.ctx;
    const spec = DRUM_SPEC[kind] || DRUM_SPEC.mid;
    const g = gainNode(ctx, Math.max(0, gain) * spec.level);
    g.connect(dest);

    /* 몸통 */
    const body = gainNode(ctx, 0);
    decayEnv(body.gain, t, { attack: 0.004, peak: 0.95, decay: spec.decay });
    osc(ctx, 'sine', spec.f * spec.up, t, spec.decay + 0.06, { glideTo: spec.f, glideTime: spec.decay * 0.35 }).connect(body);
    body.connect(g);

    /* 북피 */
    const skin = noiseSrc(ctx, mix.noise, t, Math.min(0.2, spec.decay + 0.02));
    const lp = biquad(ctx, 'lowpass', spec.lp, 0.9);
    const sg = gainNode(ctx, 0);
    decayEnv(sg.gain, t, { attack: 0.003, peak: spec.skin, decay: Math.min(0.16, spec.decay * 0.55) });
    skin.connect(lp);
    lp.connect(sg);
    sg.connect(g);

    /* 테두리 클릭 */
    if (spec.click) {
      const c = noiseSrc(ctx, mix.noise, t, 0.04);
      const bp = biquad(ctx, 'bandpass', 2200, 1.6);
      const cg = gainNode(ctx, 0);
      decayEnv(cg.gain, t, { attack: 0.001, peak: spec.click, decay: 0.022 });
      c.connect(bp);
      bp.connect(cg);
      cg.connect(g);
    }

    /* 북통이 방 안에 퍼지는 저역 공기 */
    const air = noiseSrc(ctx, mix.noise, t + 0.008, 0.28);
    const alp = biquad(ctx, 'lowpass', 220, 0.7);
    const ag = gainNode(ctx, 0);
    decayEnv(ag.gain, t, { attack: 0.012, peak: 0.22, decay: 0.26 });
    air.connect(alp);
    alp.connect(ag);
    ag.connect(g);
  }

  /* 첼로/저음 현악 오스티나토: 16분 격자 [0, 3, 6, 8, 11, 14]의 무거운 활긋기 */
  function celloBar(mix, dest, t, root, step, boss) {
    const ctx = mix.ctx;
    const pattern = [
      [0, 1.0, 1],
      [3, 0.6, 1],
      [6, 0.78, 1],
      [8, 0.95, 1],
      [11, 0.58, 1],
      [14, 0.72, 1.5]
    ];
    for (const [s, vel, mult] of pattern) {
      const at = t + s * step;
      const f = root * mult;
      const len = Math.min(0.7, step * 4.2);
      const g = gainNode(ctx, 0);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime((boss ? 0.08 : 0.07) * vel, at + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      g.connect(dest);
      osc(ctx, 'sawtooth', f, at, len + 0.1, { detune: -5 }).connect(g);
      osc(ctx, 'sawtooth', f * 1.003, at, len + 0.1, { detune: 6 }).connect(g);
      /* 한 옥타브 위를 옅게 겹쳐 낮은 근음(C2 등)이 작은 스피커에서도 들리게 한다 */
      const oct = gainNode(ctx, 0.4);
      oct.connect(g);
      osc(ctx, 'triangle', f * 2, at, len + 0.1).connect(oct);
    }
  }

  /* 현악 화음 스웰: 길게 부풀었다가 가라앉는 패드 */
  function swellChord(mix, dest, t, dur, freqs, boss) {
    const ctx = mix.ctx;
    const peak = boss ? 0.115 : 0.1;
    for (const f of freqs) {
      const g = gainNode(ctx, 0);
      const rise = Math.min(dur * 0.45, 2.4);
      const holdEnd = Math.max(rise + 0.2, dur * 0.75);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + rise);
      g.gain.setValueAtTime(peak, t + holdEnd);
      /* 가라앉을 때 너무 빨리 사라지지 않도록 두 단계로 부드럽게 풀어 준다 */
      g.gain.exponentialRampToValueAtTime(Math.max(0.0004, peak * 0.32), t + dur + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.7);
      g.connect(dest);
      osc(ctx, 'sawtooth', f, t, dur + 0.8, { detune: -7 }).connect(g);
      osc(ctx, 'sawtooth', f * 1.002, t, dur + 0.8, { detune: 6 }).connect(g);
      /* 낮은 옥타브 보강은 옅게(저역이 너무 무거워지지 않게) */
      const low = gainNode(ctx, 0.4);
      low.connect(g);
      osc(ctx, 'triangle', f * 0.5, t, dur + 0.8).connect(low);
    }
  }

  /* 낮은 뿔나팔: 살짝 비브라토가 도는 묵직한 긴 음 */
  function hornNote(mix, dest, t, dur, freq, boss) {
    const ctx = mix.ctx;
    const g = gainNode(ctx, 0);
    const peak = boss ? 0.165 : 0.14;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.13);
    g.gain.setValueAtTime(peak, t + Math.max(0.14, dur - 0.14));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
    g.connect(dest);

    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const vibG = gainNode(ctx, 4.5);
    vib.connect(vibG);
    vib.start(t);
    vib.stop(t + dur + 0.3);

    for (const [mult, det] of [
      [1, -4],
      [1, 5]
    ]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freq * mult, t);
      o.detune.setValueAtTime(det, t);
      vibG.connect(o.detune);
      o.connect(g);
      o.start(t);
      o.stop(t + dur + 0.3);
    }
    if (boss) {
      /* 보스전: 옥타브 위를 옅게 겹쳐 더 웅장하게 */
      const og = gainNode(ctx, 0);
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(peak * 0.4, t + 0.15);
      og.gain.setValueAtTime(peak * 0.4, t + Math.max(0.16, dur - 0.14));
      og.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
      og.connect(dest);
      osc(ctx, 'sawtooth', freq * 2, t, dur + 0.25, { detune: -3 }).connect(og);
    }
  }

  /* 고역 현악 트레몰로: 가느다란 긴장감. 8Hz 안팎의 떨림으로 불안을 깐다. */
  function tremoloCluster(mix, dest, t, dur, freqs, boss) {
    const ctx = mix.ctx;
    const base = boss ? 0.08 : 0.07;
    for (const f of freqs) {
      const env = gainNode(ctx, 0);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(1, t + Math.min(1.3, dur * 0.3));
      env.gain.setValueAtTime(1, t + dur * 0.82);
      env.gain.linearRampToValueAtTime(0.0001, t + dur + 0.12);
      env.connect(dest);

      const tg = gainNode(ctx, base);
      tg.connect(env);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 8.2 + rnd() * 1.8;
      const lg = gainNode(ctx, base * 0.85);
      lfo.connect(lg);
      lg.connect(tg.gain);
      lfo.start(t);
      lfo.stop(t + dur + 0.2);

      osc(ctx, 'sawtooth', f, t, dur + 0.15, { detune: -6 }).connect(tg);
      osc(ctx, 'sawtooth', f * 1.004, t, dur + 0.15, { detune: 6 }).connect(tg);
    }
  }

  /* 마지막 마디 끝의 상승 노이즈 — 루프 첫 마디로 긴장을 넘긴다 */
  function riser(mix, dest, t, dur) {
    const ctx = mix.ctx;
    const src = noiseSrc(ctx, mix.noise, t, dur + 0.06);
    const bp = biquad(ctx, 'bandpass', 400, 1.0);
    bp.frequency.setValueAtTime(320, t);
    bp.frequency.exponentialRampToValueAtTime(2600, t + dur);
    const g = gainNode(ctx, 0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + dur * 0.92);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
  }

  /* 지속 저음(드론): D2 · A2 · D3 — 전투 내내 깔리는 어두운 바닥 */
  function startDrone(mix, t, boss) {
    const ctx = mix.ctx;
    const g = gainNode(ctx, 0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(boss ? 0.042 : 0.035, t + 2.6);
    g.connect(mix.bgm);

    const lp = biquad(ctx, 'lowpass', 320, 0.9);
    lp.connect(g);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lg = gainNode(ctx, 55);
    lfo.connect(lg);
    lg.connect(lp.frequency);
    lfo.start(t);
    const nodes = [lfo];

    const voice = (freq, type, amp, detune = 0) => {
      const vg = gainNode(ctx, amp);
      vg.connect(lp);
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (detune) o.detune.setValueAtTime(detune, t);
      o.connect(vg);
      o.start(t);
      nodes.push(o);
    };
    voice(73.42, 'sawtooth', 0.45, -5);
    voice(73.42, 'sawtooth', 0.45, 6);
    voice(73.42, 'triangle', 0.8);
    voice(110.0, 'triangle', 0.2);
    voice(146.83, 'triangle', 0.1);

    return {
      stop(at) {
        for (const n of nodes) {
          try {
            n.stop(at);
          } catch (error) {
            /* 이미 멈춘 마디 */
          }
        }
        try {
          g.disconnect();
        } catch (error) {}
      }
    };
  }

  function drumPatternFor(i, boss) {
    const fillBar = i === 3 || i === 7;
    const list = DRUM_BASE.filter(([s]) => !fillBar || s < 12).map(x => x.slice());
    if (i >= 1) list.push(...DRUM_VAR.map(x => x.slice()));
    if (fillBar) list.push(...DRUM_FILL.map(x => x.slice()));
    if (i === 2 || i === 5) list.push([12, 0.38, 'mid']);
    if (i === 7) list.push([0, 1.15, 'boom']);
    if (boss) list.push([5, 0.26, 'rim'], [9, 0.3, 'mid'], [12, 0.36, 'mid'], [1, 0.2, 'rim']);
    return list;
  }

  /* 마디 하나 분량의 모든 소리를 시간 t에 예약한다.
   * bar는 0부터 무한히 늘어나고 BGM_BARS(8)로 나눈 나머지가 8마디 루프의 위치다. */
  function scheduleBar(mix, buses, bar, t, opts = {}) {
    const boss = Boolean(opts.boss);
    const step = beatSeconds(boss) / 4; // 16분음표
    const beat = beatSeconds(boss);
    const i = ((bar % BGM_BARS) + BGM_BARS) % BGM_BARS;
    const prog = PROGRESSION[i];

    /* 1) 전쟁 북 */
    for (const [s, v, kind] of drumPatternFor(i, boss)) drumHit(mix, buses.drum, t + s * step, kind, v);

    /* 2) 첼로/저음 현악 오스티나토 */
    celloBar(mix, buses.cello, t, prog.root, step, boss);

    /* 3) 현악 화음 스웰 */
    const swBars = SWELL_STARTS[i];
    if (swBars) swellChord(mix, buses.pad, t, swBars * BGM_BEATS_PER_BAR * beat, prog.chord, boss);

    /* 4) 뿔나팔 모티프 */
    const motif = HORN_MOTIF[i];
    if (motif) for (const [s, len, f] of motif) hornNote(mix, buses.horn, t + s * step, len * step, f, boss);

    /* 5) 고역 트레몰로 (Bb · A7 구간) */
    if (i === 4 || i === 6) tremoloCluster(mix, buses.trem, t, 2 * BGM_BEATS_PER_BAR * beat, prog.chord.map(f => f * 2), boss);

    /* 6) 마지막 마디 끝의 상승 라이저 */
    if (i === BGM_BARS - 1) riser(mix, buses.riser, t + 2 * beat, 2 * beat);
  }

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
    playing: false, // 실제로 엔진이 돌고 있는가
    timer: 0,
    nextBarTime: 0,
    bar: 0,
    drone: null,
    buses: null,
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
      /* 소리를 꺼도 전투 중 음악은 논리적으로 이어 가고, 다시 켜면 그 자리에서 시작한다. */
    } else if (bgm.active && !bgm.playing) {
      engineStart();
    }
    return state.muted;
  }
  function toggleMuted() {
    return setMuted(!state.muted);
  }
  function isMuted() {
    return state.muted;
  }

  function engineStart() {
    const ctx = ensureContext();
    if (!ctx) return false;
    if (ctx.state !== 'running') {
      resumeContext();
      if (state.ctx.state !== 'running') return false;
    }
    if (bgm.playing) return true;
    if (!state.mix) return false;
    stopDrone();
    bgm.playing = true;
    bgm.generation++;
    bgm.bar = 0;
    bgm.nextBarTime = ctx.currentTime + 0.08;

    const g = state.mix.bgm.gain;
    try {
      g.cancelScheduledValues(ctx.currentTime);
      g.setValueAtTime(0, ctx.currentTime);
      /* 귀에 자연스러운 선형 페이드 인(약 1.25초에 걸쳐 BGM 음량까지) */
      g.linearRampToValueAtTime(LEVELS.bgm, ctx.currentTime + BGM_FADE_IN);
    } catch (error) {
      g.value = LEVELS.bgm;
    }
    bgm.buses = createBgmBuses(state.mix);
    bgm.drone = startDrone(state.mix, ctx.currentTime + 0.02, bgm.boss);
    bgm.timer = global.setInterval(bgmTick, BGM_TICK_MS);
    bgmTick();
    return true;
  }

  function stopDrone() {
    if (bgm.drone) {
      try {
        bgm.drone.stop(state.ctx ? state.ctx.currentTime + 0.05 : 0);
      } catch (error) {}
      bgm.drone = null;
    }
  }

  function bgmTick() {
    const ctx = state.ctx;
    if (!ctx || !bgm.playing || !state.mix || !bgm.buses) return;
    const now = ctx.currentTime;
    /* 탭이 백그라운드에 있다 돌아오면 밀린 마디를 몰아 치지 않고 지금 위치에서 다시 잇는다. */
    if (bgm.nextBarTime < now - 0.35) bgm.nextBarTime = now + 0.06;
    let guard = 0;
    while (bgm.nextBarTime < now + BGM_LOOKAHEAD && guard++ < 8) {
      scheduleBar(state.mix, bgm.buses, bgm.bar, bgm.nextBarTime, { boss: bgm.boss });
      bgm.bar++;
      stats.bars++;
      bgm.nextBarTime += barSeconds(bgm.boss);
    }
  }

  /* 전투 BGM 시작. boss=true면 더 빠르고 웅장한 변주. */
  function startCombat(opts = {}) {
    const boss = Boolean(opts.boss);
    if (bgm.active && bgm.boss === boss) return;
    if (bgm.active) stopCombat(true);
    bgm.active = true;
    bgm.boss = boss;
    stats.bgmStart++;
    if (state.muted) return; // 음소거 중에는 켤 때까지 조용히 대기한다
    engineStart();
  }

  /* 전투 종료(승리·패배·도망·저장 불러오기·초기화) — 부드럽게 페이드 아웃 후 정리 */
  function stopCombat(immediate = false) {
    if (!bgm.active && !bgm.playing) return;
    if (bgm.active) stats.bgmStop++;
    bgm.active = false;
    if (!bgm.playing) return;
    bgm.playing = false;
    const ctx = state.ctx;
    if (!ctx) return;
    if (bgm.timer) {
      global.clearInterval(bgm.timer);
      bgm.timer = 0;
    }
    const g = state.mix && state.mix.bgm && state.mix.bgm.gain;
    const t = ctx.currentTime;
    const fade = immediate ? 0.08 : BGM_FADE_OUT;
    if (g) {
      try {
        if (typeof g.cancelAndHoldAtTime === 'function') g.cancelAndHoldAtTime(t);
        else {
          g.cancelScheduledValues(t);
          g.setValueAtTime(Math.max(0, g.value), t);
        }
        g.linearRampToValueAtTime(0, t + fade);
      } catch (error) {}
    }
    const gen = bgm.generation;
    const buses = bgm.buses;
    const timerId = global.setTimeout(() => {
      if (gen !== bgm.generation) return; // 그 사이 새 전투 음악이 시작됐으면 그대로 둔다
      stopDrone();
      destroyBgmBuses(buses);
      bgm.buses = null;
      if (g) {
        try {
          g.cancelScheduledValues(ctx.currentTime);
          g.setValueAtTime(0, ctx.currentTime);
        } catch (error) {}
      }
    }, (fade + 0.25) * 1000);
    if (timerId && typeof timerId.unref === 'function') timerId.unref();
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
      version: '0.5.20',
      supported: Boolean(AudioCtor),
      offlineSupported: Boolean(OfflineCtor),
      ctxState: state.ctx ? state.ctx.state : 'none',
      sampleRate: state.ctx ? state.ctx.sampleRate : 0,
      unlocked: state.unlocked,
      muted: state.muted,
      masterGain: state.mix ? Number(state.mix.master.gain.value.toFixed(3)) : 0,
      bgmGain: state.mix ? Number(state.mix.bgm.gain.value.toFixed(3)) : 0,
      bgmActive: bgm.active,
      bgmPlaying: bgm.playing,
      bgmBoss: bgm.boss,
      bgmBarsScheduled: stats.bars,
      bgmStarts: stats.bgmStart,
      bgmStops: stats.bgmStop,
      sfx: Object.assign({}, stats.sfx),
      sfxTotal: stats.sfxTotal,
      lastError: state.lastError
    };
  }

  const BGM_BUS_NAMES = ['cello', 'pad', 'horn', 'trem', 'drum', 'riser'];

  const api = {
    isSupported: () => Boolean(AudioCtor),
    isMuted,
    setMuted,
    toggleMuted,
    unlock,
    startCombat,
    stopCombat,
    sfx,
    getStats,
    _resetStats: () => {
      stats.bgmStart = 0;
      stats.bgmStop = 0;
      stats.bars = 0;
      stats.sfx = {};
      stats.sfxTotal = 0;
    },
    /* 점검 도구용 내부(오프라인 렌더로 파형·스펙트럼을 재는 데 쓴다) */
    __internals: {
      LEVELS,
      BGM_TEMPO,
      BGM_BARS,
      PROGRESSION,
      SWELL_STARTS,
      HORN_MOTIF,
      DRUM_BASE,
      DRUM_FILL,
      BGM_BUS_NAMES,
      createMix,
      createBgmBuses,
      destroyBgmBuses,
      scheduleBar,
      startDrone,
      drumPatternFor,
      barSeconds,
      beatSeconds,
      sfxBuilders: SFX_BUILDERS,
      makeImpulseResponse,
      makeNoiseBuffer,
      BGM_FADE_IN,
      BGM_FADE_OUT
    }
  };

  global.CrownAudio = api;
  bindGestures();
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
