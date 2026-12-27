/* ==========================================================================
 * 0.5.27 — 영웅(4등급)·전설(5등급) 이상 무기를 감싸는 붉은 번개 (CrownLightning)
 *   - 2차(자연 번개 · 어두운 톤): 1차의 "균일한 나선 코일"(모양이 늘 같고 밝은 네온 진홍)을
 *     버리고, 실제 번개 사진처럼 **불규칙하게 접히고 갈라지는(fractal) 번개**로 다시 그린다.
 *       · 줄기(trunk): 무기 중심선(스파인) 둘레를 좌우로 불규칙하게 오가며(휘감으며) 지나가고,
 *         여러 단계 중점 변위(midpoint displacement)로 잔물결처럼 잘게 접힌다.
 *       · 가지(1→2→3세대): 줄기에서 비대칭으로 갈라져 나가 거미줄처럼 부챗살을 이루고,
 *         굵기는 뿌리에서 머리카락 같은 실끝까지 가늘어진다(채워 넣지 않고 조각별로 굵기를 바꿔 그림).
 *       · 주기(≈0.65~0.95초)마다 새 시드로 모양을 다시 뽑아 같은 궤적이 얼어붙지 않는다.
 *   - 색: 1차의 밝은 네온 진홍(255,38,58 · 흰빛 분홍 코어)에서 크게 낮춘 **어두운 핏빛 크림슨 +
 *     절제된 잔불(ember) 코어**. 밝기·번짐·불투명도를 1차의 절반 안팎으로 줄였다.
 *   - 무기별 중심선(스파인)을 512×512 주인공 일러스트(hero)와 무기 아이콘(weapon) 좌표(%)로 두고,
 *     그 축 둘레(반지름 rPx)를 감는 영역 안에서만 번개가 그려진다.
 *   - 화면 전체 섬광·깜빡임 없음. 일반·고급·희귀(1~3등급) 무기에는 캔버스 자체가 없다.
 *   - prefers-reduced-motion: reduce 이면 정지된 한 프레임만 그린다.
 *   - 브라우저: <canvas class="hero-lightning|weapon-lightning" data-lightning="hero|weapon"
 *     data-family="scythe" data-grade="4"> 를 DOM에 넣은 뒤 CrownLightning.attach(컨테이너)를 부른다.
 *   - Node 점검 도구(캔버스 없음)에서는 조용히 아무 일도 하지 않는다.
 * ========================================================================== */
(function (global) {
  'use strict';

  var TAU = Math.PI * 2;
  var ICON_PAD = 3; /* .weapon-lightning { inset: -3px } — 아이콘 밖으로 번짐을 조금 허용 */

  /* ------------------------------------------------------------------------
   * 스파인 데이터 — [ [x1,y1,x2,y2,...], w ]
   *   좌표: 이미지 폭·높이의 %(0~100), w: 짧은 변 기준 반지름 %(무기 날/자루 반두께 + 여유).
   *   hero   = assets/combat/player/player_<계열>.jpg (512×512, 17계열 → 14장 매핑)
   *   weapon = assets/weapons/<계열>.jpg (480×640, 17계열)
   * ---------------------------------------------------------------------- */
  var HERO_PATHS = {
    /* 사이드 — 낫날 위·아래 갈래 + 머리 금속 + 자루 끝(후드는 비켜 지난다) */
    scythe: [
      [[19.5, 15.5, 22, 11.5, 26.5, 8.3, 32, 6.2, 39, 5.1, 46, 4.9, 52, 5.2, 58, 5.8], 2.6],
      [[18.5, 18.5, 16.8, 23, 15.6, 28.5, 15.2, 34, 15.5, 39.5, 16.8, 44.5, 18.6, 49.5, 20.8, 54.5, 22.5, 57.5], 2.2],
      [[19, 18.5, 25, 20.5, 31, 22.3, 37, 24, 43, 26], 1.8],
      [[67, 36.2, 75, 39.5, 83.5, 43], 1.5]
    ],
    /* 도끼 — 자루 + 도끼머리 + 턱 */
    axe: [
      [[43, 37, 38, 31, 33, 26, 28, 22, 23, 19], 1.7],
      [[22, 19, 25, 14, 29, 11, 34, 9.5, 39, 14], 3.8],
      [[21, 20, 20, 26, 21.5, 31, 24, 34.5], 1.9]
    ],
    /* 워해머 — 자루 + 큰 머리 */
    warhammer: [
      [[44, 27.7, 38, 25.4, 32, 23, 27, 21], 1.6],
      [[30, 17, 30, 12, 32, 9.5, 35, 11, 35.5, 16, 34, 21, 33, 25.5, 31, 29.5, 27, 31.5, 23, 30.5, 21, 28.5], 2.8]
    ],
    /* 메이스 — 오른손 아래쪽 자루와 머리(오른쪽 가장자리) */
    mace: [
      [[66.5, 79, 71, 73.5, 75, 68, 79, 62.5, 81.5, 58], 1.5],
      [[80.5, 60, 82, 56.5], 3.6]
    ],
    /* 대검 — 검날 + 손잡이 */
    greatsword: [
      [[95.6, 6.5, 92.5, 15, 89, 25, 85.5, 35, 82, 45, 78.5, 54], 2.6],
      [[77.5, 56, 76, 62, 74.2, 69, 72.3, 75, 71, 77.2], 1.6]
    ],
    /* 한손검 — 검날 + 손잡이 */
    sword: [
      [[92, 15.9, 87.5, 25, 83.5, 35, 79.5, 45, 76.5, 53], 2.0],
      [[75.5, 57.5, 74, 63, 72.3, 68.5, 71.5, 71.5], 1.4]
    ],
    /* 쌍검 — 오른손 검 + 왼손(아래로 뻗은) 검 */
    dualsword: [
      [[89.8, 16, 88.3, 25, 85, 33, 81, 42, 77, 50, 74.5, 56], 1.6],
      [[74, 59, 72.5, 65, 71.3, 70], 1.3],
      [[24.5, 64.5, 20, 66.8, 15, 68.8, 9.5, 70.8, 4.5, 72.2, 2.2, 72.7], 1.7]
    ],
    /* 폴엑스 — 창자루(방패 뒤는 비켜 지난다) + 머리(도끼날·창끝·위 갈고리) */
    poleaxe: [
      [[7.2, 55.2, 19, 59.3, 33, 63.4, 46, 66.8, 52, 68.2], 1.4],
      [[71, 72.4, 78, 74.2, 84, 76.4], 1.5],
      [[95.5, 78.9, 90, 77.8, 84, 76.4, 82.6, 72, 82.5, 68.8], 1.5],
      [[83.5, 77.2, 83.2, 81.8, 80, 84.8, 75, 85], 2.2]
    ],
    /* 창 — 창자루 + 창끝 */
    spear: [
      [[7.5, 55.4, 20, 59.2, 35, 62.9, 48, 65.9, 52, 66.9], 1.4],
      [[70.5, 72.3, 78, 74.2, 83, 75.6, 90, 77.6, 95.7, 79.2], 1.9]
    ],
    /* 활 — 활대 + 화살 */
    bow: [
      [[72.6, 4.5, 74.5, 13, 78, 21.5, 80.6, 29.3, 82.6, 36.5, 82.5, 45.5, 80.8, 55, 78.6, 65, 74.5, 73, 69.8, 81, 66.8, 89.5], 1.5],
      [[52, 42.5, 65, 43.5, 77, 44.5, 85, 45.2, 92.5, 45.9], 1.0]
    ],
    /* 석궁 — 몸통 + 활쇠 */
    crossbow: [
      [[53, 38.5, 65, 41.4, 78, 44.2, 90, 46, 94.3, 45.9], 1.8],
      [[78.6, 32.8, 82.6, 38, 85.2, 44, 84, 51, 79.3, 55.7, 68.9, 59], 1.4]
    ],
    /* 지팡이 — 수정 + 자루 */
    staff: [
      [[26, 10.5, 26.2, 15, 27, 20.5], 2.5],
      [[27.5, 21, 29.5, 26, 30.6, 32, 31, 39], 1.5]
    ],
    /* 완드 — 수정 + 자루 */
    wand: [
      [[75, 13, 75.2, 17.5, 76.5, 21.5, 78.5, 27, 80.3, 32.5, 81.6, 36], 2.1]
    ],
    /* 단검 — 휘어진 단검날 + 자루 */
    dagger: [
      [[90.5, 51.2, 88.6, 56.5, 86, 60.5, 82, 64.6, 78.3, 67.9], 1.6],
      [[78.3, 67.9, 75.5, 70.5, 72.5, 73, 69, 75], 1.3]
    ]
  };

  var WEAPON_PATHS = {
    dagger: [
      [[44, 36, 32, 45, 22, 51, 12, 58, 2, 65, 0, 66.5], 3.2],
      [[68, 55, 56, 62, 46, 68, 36, 74, 27, 81, 22, 86], 2.8]
    ],
    shortsword: [
      [[50, 33, 49.6, 45, 49.5, 60, 49.5, 75, 50, 92], 3.0],
      [[50, 32, 50, 20, 50, 9.5], 1.7]
    ],
    longsword: [
      [[50, 4, 49.6, 18, 49.5, 35, 49.5, 52, 49.5, 66], 2.8],
      [[49.5, 67, 49.5, 78, 49.5, 90], 1.5]
    ],
    greatsword: [
      [[48, 33, 48.5, 48, 49, 65, 49.2, 82, 49, 97], 3.4],
      [[48, 33, 48, 20, 48, 8, 48, 5.5], 1.8]
    ],
    spear: [
      [[35, 89.5, 41, 74, 47, 59, 53, 44, 58, 31, 60, 25], 1.9],
      [[59, 24, 61.5, 15, 64, 5.5], 3.4]
    ],
    mace: [
      [[45, 28, 50, 36, 56, 45, 63, 55, 70, 65, 77, 75, 84, 85, 89, 92], 1.9],
      [[32, 14, 42, 19, 50, 23], 16.5]
    ],
    battlemace: [
      [[56, 24, 53, 35, 50, 47, 46, 60, 42, 73, 38, 85, 36, 91], 2.0],
      [[50, 10, 57, 16, 64, 21], 16.5]
    ],
    scythe: [
      [[47, 8, 46.5, 20, 47, 32, 48, 45, 48, 58, 48, 72, 48, 85, 48, 92], 1.9],
      [[48, 11, 58, 11, 68, 13, 77, 16, 86, 22], 2.8]
    ],
    dualsword: [
      [[17.5, 9, 35, 31, 48, 48, 62, 63, 68, 70, 76, 79, 84, 87], 2.4],
      [[82.5, 9, 65, 31, 48, 48, 33, 64, 24, 70, 18, 78, 13, 87], 2.4]
    ],
    bow: [
      [[1.5, 45, 8, 49, 16, 53, 25, 56, 36, 57, 45, 58, 55, 62, 65, 66, 75, 68, 85, 69, 95, 67, 99, 66], 2.4]
    ],
    warhammer: [
      [[30, 18, 42, 18, 54, 19], 11.0],
      [[60, 20, 70, 23, 80, 25], 3.5],
      [[49, 28, 49, 42, 49, 56, 49, 70, 49, 84, 48.5, 90], 2.0]
    ],
    axe: [
      [[52, 26, 49, 38, 46, 50, 43, 62, 40, 74, 37, 86], 2.2],
      [[40, 9, 33, 14, 30, 22, 31, 31, 36, 37], 6.0],
      [[52, 26, 46, 22, 40, 18], 3.5]
    ],
    poleaxe: [
      [[37, 99, 41, 85, 45, 72, 48, 58, 51, 44, 54, 31, 56, 20, 57, 10, 57.5, 2], 1.7],
      [[57, 15, 63, 14, 68, 17, 69, 21, 66, 25], 3.8],
      [[55, 15, 48, 13, 41, 15], 1.5]
    ],
    longbow: [
      [[53.5, 4, 50, 12, 47.5, 25, 45.5, 40, 45, 50, 45.5, 60, 46, 72, 49, 83, 53, 93, 54, 96], 2.0]
    ],
    crossbow: [
      [[1, 56, 15, 52, 30, 47, 45, 41, 56, 36], 5.5],
      [[1, 61, 14, 67, 28, 71, 40, 74, 49, 77], 2.5]
    ],
    staff: [
      [[50, 8, 50, 15, 50, 22], 6.0],
      [[50, 22, 49, 33, 48, 45, 47, 58, 46, 72, 46, 86, 47, 95], 1.9]
    ],
    wand: [
      [[0, 36, 15, 41, 30, 46, 45, 51, 60, 56, 75, 60, 90, 64, 100, 67], 3.5]
    ]
  };

  /* 주인공 일러스트 파일이 계열을 공유하는 경우(예: 숏소드·롱소드 → player_sword) */
  var HERO_FAMILY_ALIAS = { shortsword: 'sword', longsword: 'sword', battlemace: 'mace', longbow: 'bow' };

  function hashStr(text) {
    var h = 2166136261 >>> 0;
    var s = String(text || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function fract(x) {
    return x - Math.floor(x);
  }
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function smooth(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /* 가벼운 시드 PRNG — 시드가 같으면 언제나 같은 번개가 나온다(모션 줄이기 정지 프레임·재현용). */
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------------
   * 색 — 1차의 밝고 진한 네온 진홍(255,38,58 · 흰빛 분홍 코어)에서 채도와 밝기를 크게 낮춘
   *   "어두운 핏빛 크림슨 + 잔불(ember)" 팔레트. 흰빛·분홍빛은 쓰지 않는다.
   * ---------------------------------------------------------------------- */
  var INK = {
    aura: [74, 12, 18],
    auraGlow: [100, 18, 26],
    halo: [94, 16, 24],
    haloGlow: [124, 24, 32],
    trunk: [122, 34, 38],
    branch1: [128, 44, 48],
    branch2: [124, 46, 50],
    hair: [120, 48, 52],
    emberL: [202, 130, 114],
    emberH: [184, 112, 100],
    spark: [196, 128, 112],
    sparkGlow: [148, 44, 46]
  };
  function rgba(c, a) {
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.round(clamp(a, 0, 1) * 1000) / 1000 + ')';
  }

  /* ======================================================================
   * 기하 계산 — 캔버스 크기가 바뀔 때만 다시 만든다(스파인 → 등간격 표본 + 법선)
   * ==================================================================== */
  function buildGeometry(inst) {
    var c = inst.canvas;
    var W = c.clientWidth || 0,
      H = c.clientHeight || 0;
    if (W < 4 || H < 4) return false;
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    var bw = Math.round(W * dpr),
      bh = Math.round(H * dpr);
    if (c.width !== bw || c.height !== bh) {
      c.width = bw;
      c.height = bh;
    }
    var icon = inst.kind !== 'hero',
      pad = icon ? ICON_PAD : 0,
      iw = Math.max(1, W - pad * 2),
      ih = Math.max(1, H - pad * 2),
      min = Math.min(iw, ih),
      legend = inst.grade >= 5;
    var geoms = [];
    for (var si = 0; si < inst.strokes.length; si++) {
      var st = inst.strokes[si],
        src = st.pts,
        P = [];
      for (var q = 0; q < src.length; q++) P.push([pad + (src[q][0] / 100) * iw, pad + (src[q][1] / 100) * ih]);
      var step = Math.max(1.05, min * 0.0075);
      var xs = [],
        ys = [],
        nx = [],
        ny = [],
        ss = [],
        acc = 0;
      for (var k = 0; k < P.length - 1; k++) {
        var ax = P[k][0],
          ay = P[k][1],
          bx = P[k + 1][0],
          by = P[k + 1][1],
          dx = bx - ax,
          dy = by - ay,
          len = Math.sqrt(dx * dx + dy * dy);
        if (len < 0.001) continue;
        var tx = dx / len,
          ty = dy / len,
          n = Math.max(1, Math.round(len / step));
        for (var j = 0; j < n; j++) {
          var f = j / n;
          xs.push(ax + dx * f);
          ys.push(ay + dy * f);
          nx.push(-ty);
          ny.push(tx);
          ss.push(acc + len * f);
        }
        acc += len;
      }
      if (!xs.length) continue;
      xs.push(P[P.length - 1][0]);
      ys.push(P[P.length - 1][1]);
      nx.push(nx[nx.length - 1]);
      ny.push(ny[ny.length - 1]);
      ss.push(acc);
      /* 꺾이는 모서리의 법선을 이웃과 평균해 가지가 휘어지는 방향이 부드럽게 이어지게 */
      for (var pass = 0; pass < 2; pass++) {
        for (var i = 1; i < nx.length - 1; i++) {
          var mx = nx[i - 1] + nx[i] * 2 + nx[i + 1],
            my = ny[i - 1] + ny[i] * 2 + ny[i + 1],
            ml = Math.sqrt(mx * mx + my * my) || 1;
          nx[i] = mx / ml;
          ny[i] = my / ml;
        }
      }
      var L = acc;
      if (L < 2) continue;
      var rBase = (st.w / 100) * min;
      /* 아이콘(42×54 등)은 무기 반두께가 1~2px밖에 안 되어, 짧은 변의 10% 이상으로 키워야
       * 번개가 무기 둘레를 감싸는 것이 보인다. */
      var rPx = icon ? Math.max(rBase * 1.15, min * 0.1) : rBase + 0.4;
      if (legend) rPx *= 1.06;
      geoms.push({ xs: xs, ys: ys, nx: nx, ny: ny, ss: ss, L: L, rPx: rPx });
    }
    if (!geoms.length) return false;
    inst.geom = { strokes: geoms, W: W, H: H, dpr: dpr, min: min, icon: icon, pad: pad };
    inst.gW = W;
    inst.gH = H;
    inst.gDpr = dpr;
    return true;
  }

  /* 스파인 위의 위치(t: 0~1)와 그 지점의 단위 법선 */
  function spineAt(st, t) {
    var s = clamp(t, 0, 1) * st.L;
    var ss = st.ss,
      lo = 0,
      hi = ss.length - 1;
    while (lo < hi - 1) {
      var m = (lo + hi) >> 1;
      if (ss[m] <= s) lo = m;
      else hi = m;
    }
    var span = ss[hi] - ss[lo] || 1;
    var f = clamp((s - ss[lo]) / span, 0, 1);
    var x = st.xs[lo] + (st.xs[hi] - st.xs[lo]) * f;
    var y = st.ys[lo] + (st.ys[hi] - st.ys[lo]) * f;
    var nx = st.nx[lo] + (st.nx[hi] - st.nx[lo]) * f;
    var ny = st.ny[lo] + (st.ny[hi] - st.ny[lo]) * f;
    var nl = Math.sqrt(nx * nx + ny * ny) || 1;
    return { x: x, y: y, nx: nx / nl, ny: ny / nl };
  }

  /* ======================================================================
   * 자연 번개 골격 — 중점 변위(fractal midpoint displacement)
   *   선분의 중점을 선분에 수직으로 점점 작게 밀어 구불구불한 번개 궤적을 만든다.
   *   각 단계의 변위를 절반 넘게 줄여(0.56) 고주파 잔접힘이 살아 있는 "실제 번개" 결이 난다.
   * ==================================================================== */
  function fractalize(p0, p1, depth, amp, rnd, out) {
    if (depth <= 0) {
      out.push(p1);
      return;
    }
    var dx = p1[0] - p0[0],
      dy = p1[1] - p0[1];
    var len = Math.sqrt(dx * dx + dy * dy) || 0.0001;
    var k = rnd() * 2 - 1;
    /* 0.8제곱으로 꼬리 쪽으로 치우치게 → 뾰족하고 예측 불가능한 꺾임 */
    var d = (k < 0 ? -1 : 1) * Math.pow(Math.abs(k), 0.8) * Math.min(amp, len * 0.46);
    var mx = (p0[0] + p1[0]) * 0.5 - (dy / len) * d;
    var my = (p0[1] + p1[1]) * 0.5 + (dx / len) * d;
    var m = [mx, my];
    fractalize(p0, m, depth - 1, amp * 0.56, rnd, out);
    fractalize(m, p1, depth - 1, amp * 0.56, rnd, out);
  }

  /* 거친 점(coarse) 배열 → 접힌 폴리라인 { pts, us } (us: 누적 길이 0~1) */
  function makePoly(coarse, depth, amp, rnd) {
    var pts = [coarse[0]];
    for (var i = 0; i < coarse.length - 1; i++) {
      var a = amp * (0.72 + 0.56 * rnd());
      fractalize(coarse[i], coarse[i + 1], depth, a, rnd, pts);
    }
    var us = [0],
      total = 0;
    for (var j = 1; j < pts.length; j++) {
      var ddx = pts[j][0] - pts[j - 1][0],
        ddy = pts[j][1] - pts[j - 1][1];
      total += Math.sqrt(ddx * ddx + ddy * ddy);
      us.push(total);
    }
    if (total > 0) for (j = 0; j < us.length; j++) us[j] /= total;
    return { pts: pts, us: us };
  }

  function idxAtU(poly, u) {
    var us = poly.us,
      lo = 0,
      hi = us.length - 1;
    while (lo < hi - 1) {
      var m = (lo + hi) >> 1;
      if (us[m] <= u) lo = m;
      else hi = m;
    }
    return lo;
  }

  /* 캔버스 안쪽 경계까지 남은 거리 — 가지가 캔버스 밖에서 뚝 잘리지 않게 길이를 제한한다. */
  function distToEdge(x, y, dx, dy, W, H) {
    var t = 1e9;
    if (dx > 1e-5) t = Math.min(t, (W - 1.5 - x) / dx);
    else if (dx < -1e-5) t = Math.min(t, (1.5 - x) / dx);
    if (dy > 1e-5) t = Math.min(t, (H - 1.5 - y) / dy);
    else if (dy < -1e-5) t = Math.min(t, (1.5 - y) / dy);
    return Math.max(2, t);
  }

  /* 폴리라인 굵기 — 줄기는 가운데가 살짝 굵고 양끝이 가늘며, 가지는 뿌리에서 실끝으로 가늘어진다. */
  function polyWidth(poly, t) {
    if (poly.mode === 0) {
      var s = Math.sin(Math.PI * clamp(t, 0.02, 0.98));
      return poly.wRoot * (0.18 + 0.82 * Math.sqrt(s));
    }
    return poly.wTip + (poly.wRoot - poly.wTip) * Math.pow(1 - clamp(t, 0, 1), 0.85);
  }

  /* 가지가 주기 안에서 나타났다 사라지는 창(uneven crackle) */
  function winAlpha(u, on) {
    if (!on) return 1;
    return smooth(on[0] - 0.07, on[0] + 0.07, u) * (1 - smooth(on[1] - 0.08, on[1] + 0.08, u));
  }

  /* 굵기를 따라가며 폴리라인을 조각내 그린다(캔버스는 한 획에 굵기를 바꿀 수 없으므로). */
  function strokeTapered(ctx, poly, chunk, wScale, wMin) {
    var pts = poly.pts,
      us = poly.us,
      n = pts.length,
      i = 0;
    while (i < n - 1) {
      var j = i + chunk;
      if (j > n - 1) j = n - 1;
      var tm = (us[i] + us[j]) * 0.5;
      var w = polyWidth(poly, tm) * wScale;
      if (w < wMin) w = wMin;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(pts[i][0], pts[i][1]);
      for (var k = i + 1; k <= j; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.stroke();
      i = j;
    }
  }

  /* ======================================================================
   * 한 주기(cycle) 분의 번개 나무 만들기 — 시드(인스턴스 + 주기)가 바뀌면 모양 전체가 다시 뽑힌다.
   * ==================================================================== */
  function buildStrokeBolt(st, rnd, icon, legend, wTrunk, hairMin, W, H) {
    var R = st.rPx;
    var polies = [];
    var depthTrunk = icon ? 3 : 4;
    var depth1 = icon ? 2 : 3;

    /* 줄기: 무기 축을 따라 불규칙한 마디마다 좌우를 오가며(휘감으며) 지나간다. */
    function weave(spanA, spanB, coarseN, ampScale) {
      var ws = [],
        sum = 0,
        i;
      for (i = 0; i < coarseN; i++) {
        var ww = 0.55 + rnd() * 0.95;
        ws.push(ww);
        sum += ww;
      }
      var coarse = [];
      var acc = spanA;
      var side = rnd() < 0.5 ? -1 : 1;
      for (i = 0; i <= coarseN; i++) {
        var tt = i === 0 ? spanA : i === coarseN ? spanB : (acc += (ws[i - 1] / sum) * (spanB - spanA));
        var sp = spineAt(st, tt);
        var endEnv = smooth(spanA, spanA + 0.1, tt) * (1 - smooth(spanB - 0.1, spanB, tt));
        var env = 0.34 + 0.66 * endEnv;
        if (i > 0) side = rnd() < 0.74 ? -side : side; /* 대개 좌우를 오가며 감는다 */
        var mag = (0.5 + 0.62 * rnd()) * env * R * ampScale;
        coarse.push([
          clamp(sp.x + sp.nx * side * mag, 1, W - 1),
          clamp(sp.y + sp.ny * side * mag, 1, H - 1)
        ]);
      }
      var amp0 = R * (1.0 + 0.9 * rnd()) * ampScale;
      return makePoly(coarse, depthTrunk, amp0, rnd);
    }

    var t0 = 0.02 + rnd() * 0.05,
      t1 = 0.98 - rnd() * 0.05;
    var mainN = icon ? 2 + (rnd() < 0.5 ? 1 : 0) : 3 + Math.floor(rnd() * 3);
    var main = weave(t0, t1, mainN, 1);
    main.mode = 0;
    main.gen = 0;
    main.wRoot = wTrunk * (0.88 + 0.24 * rnd());
    main.wTip = hairMin;
    main.alpha = 1;
    main.ink = INK.trunk;
    main.chunk = 4;
    main.on = null;
    main.fl = 0;
    main.ph = 0;
    polies.push(main);

    /* 긴 줄기에는 반대편을 타고 흐르는 보조 아크 한 갈래(더 가늘고 짧게) */
    if (!icon && st.L > R * 17 && rnd() < 0.55) {
      var cA = 0.08 + rnd() * 0.16,
        cB = 0.92 - rnd() * 0.16;
      var comp = weave(cA, cB, 2 + Math.floor(rnd() * 2), 0.84);
      comp.mode = 0;
      comp.gen = 0;
      comp.wRoot = wTrunk * 0.5;
      comp.wTip = hairMin;
      comp.alpha = 0.78;
      comp.ink = INK.trunk;
      comp.chunk = 4;
      comp.on = null;
      comp.fl = 0;
      comp.ph = 0;
      polies.push(comp);
    }

    /* 1세대 가지 — 몇 곳에 몰리고(군집) 나머지는 띄엄띄엄, 좌우도 제각각으로 뻗는다. */
    var nF = icon ? (legend ? 3 : 2) + (rnd() < 0.5 ? 1 : 0) : legend ? 8 + Math.floor(rnd() * 3) : 6 + Math.floor(rnd() * 3);
    var nC = 1 + Math.floor(rnd() * (icon ? 2 : 3));
    var clusters = [];
    for (var ci = 0; ci < nC; ci++) clusters.push({ t: 0.1 + rnd() * 0.8, side: rnd() < 0.5 ? -1 : 1, spread: 0.035 + rnd() * 0.075 });
    var gen1 = [];
    for (var f = 0; f < nF; f++) {
      var cl = clusters[f % nC];
      var tf = clamp(cl.t + (rnd() * 2 - 1) * cl.spread, 0.05, 0.95);
      var side = rnd() < 0.78 ? cl.side : -cl.side;
      var sp = spineAt(st, tf);
      var idx = idxAtU(main, tf);
      var ax = main.pts[idx][0],
        ay = main.pts[idx][1];
      var nAng = Math.atan2(sp.ny * side, sp.nx * side);
      var ang = nAng + (rnd() * 2 - 1) * 0.7 + (rnd() < 0.5 ? 1 : -1) * (0.1 + rnd() * 0.42);
      /* 길이도 제각각 — 짧은 가시(35%)와 길게 뻗은 가지(65%)가 섞여야 자연스럽다 */
      var len = icon
        ? R * (1.2 + 1.9 * rnd())
        : rnd() < 0.32
          ? R * (0.9 + 1.1 * rnd())
          : R * (3.0 + 4.4 * rnd());
      if (!icon) len = Math.min(len, st.L * 0.4);
      len = Math.min(len, distToEdge(ax, ay, Math.cos(ang), Math.sin(ang), W, H) * 0.95);
      if (len < 3.5) continue;
      var segs = 3 + Math.floor(rnd() * 2);
      var coarse = [[ax, ay]];
      var cx = ax,
        cy = ay,
        segLen = len / segs;
      /* 바깥으로 뻗되 조금씩 휘고(굽이), 조각마다 제각각 꺾인다 — 제자리에서 맴돌지 않게 */
      var curl = (rnd() * 2 - 1) * 0.7;
      for (var k = 0; k < segs; k++) {
        var stepA = ang + curl * ((k + 1) / segs) + (rnd() * 2 - 1) * 0.5;
        cx += Math.cos(stepA) * segLen;
        cy += Math.sin(stepA) * segLen;
        coarse.push([cx, cy]);
      }
      var poly = makePoly(coarse, depth1, len * (0.1 + 0.06 * rnd()), rnd);
      poly.mode = 1;
      poly.gen = 1;
      poly.parentLen = len;
      poly.wRoot = Math.max(hairMin + 0.25, wTrunk * (0.5 + 0.26 * rnd()));
      poly.wTip = hairMin * (0.95 + 0.25 * rnd());
      poly.alpha = 0.88 + 0.12 * rnd();
      poly.ink = INK.branch1;
      poly.chunk = icon ? 2 : 4;
      poly.on = rnd() < 0.7 ? null : [rnd() * 0.25, 0.7 + rnd() * 0.3];
      poly.fl = 2 + rnd() * 2.2;
      poly.ph = rnd() * TAU;
      polies.push(poly);
      gen1.push(poly);
    }

    /* 2세대 가지 — 1세대 가지에서 한쪽으로 툭 꺾여 나가는 불규칙한 잔가지 */
    var gen2 = [];
    function spawnChildren(par, list, gen, maxN, prob, lenMin, lenMax) {
      var nSub = rnd() < prob ? (rnd() < 0.35 ? 2 : 1) : 0;
      if (icon) nSub = Math.min(nSub, 1);
      if (nSub > maxN) nSub = maxN;
      for (var s2 = 0; s2 < nSub; s2++) {
        var u2 = 0.22 + rnd() * 0.6;
        var i2 = idxAtU(par, u2);
        var bx = par.pts[i2][0],
          by = par.pts[i2][1];
        var i3 = i2 + 1 < par.pts.length ? i2 + 1 : i2,
          i0 = i2 > 0 ? i2 - 1 : i2;
        var pdx = par.pts[i3][0] - par.pts[i0][0],
          pdy = par.pts[i3][1] - par.pts[i0][1];
        if (Math.abs(pdx) + Math.abs(pdy) < 0.0001) continue;
        var pa = Math.atan2(pdy, pdx) + (rnd() < 0.5 ? 1 : -1) * (0.5 + rnd() * 0.75);
        var l2 = par.parentLen * (lenMin + (lenMax - lenMin) * rnd()) * (1 - 0.35 * u2);
        l2 = Math.min(l2, distToEdge(bx, by, Math.cos(pa), Math.sin(pa), W, H) * 0.95);
        if (l2 < 2.5) continue;
        var sg2 = 2 + Math.floor(rnd() * 2);
        var c2 = [[bx, by]],
          x2 = bx,
          y2 = by,
          sl2 = l2 / sg2;
        var curl2 = (rnd() * 2 - 1) * 0.65;
        for (var k2 = 0; k2 < sg2; k2++) {
          var stA2 = pa + curl2 * ((k2 + 1) / sg2) + (rnd() * 2 - 1) * 0.5;
          x2 += Math.cos(stA2) * sl2;
          y2 += Math.sin(stA2) * sl2;
          c2.push([x2, y2]);
        }
        var p2 = makePoly(c2, gen === 2 ? (icon ? 2 : 3) : 2, l2 * (0.13 + 0.08 * rnd()), rnd);
        p2.mode = 1;
        p2.gen = gen;
        p2.parentLen = l2;
        p2.wRoot = Math.max(hairMin + (gen === 2 ? 0.12 : 0.0), polyWidth(par, u2) * (gen === 2 ? 0.5 + 0.18 * rnd() : 0.55 + 0.15 * rnd()));
        p2.wTip = hairMin * (gen === 2 ? 0.95 : 0.85);
        p2.alpha = gen === 2 ? 0.78 + 0.12 * rnd() : 0.62 + 0.14 * rnd();
        p2.ink = gen === 2 ? INK.branch2 : INK.hair;
        p2.chunk = 2;
        p2.on = rnd() < 0.65 ? null : [rnd() * 0.3, 0.65 + rnd() * 0.35];
        p2.fl = 2.4 + rnd() * 2.4;
        p2.ph = rnd() * TAU;
        polies.push(p2);
        list.push(p2);
      }
    }
    for (var g1i = 0; g1i < gen1.length; g1i++) spawnChildren(gen1[g1i], gen2, 2, 2, legend ? 0.92 : 0.8, 0.36, 0.72);
    var gen3 = [];
    for (var g2i = 0; g2i < gen2.length; g2i++) spawnChildren(gen2[g2i], gen3, 3, 2, 0.65, 0.34, 0.64);

    /* 불티 — 무기 가장자리를 스치며 천천히 떠오르는 작은 잔불 */
    var scount = icon ? (legend ? 2 : 1) : legend ? 6 : 3;
    var sparks = [];
    for (var spi = 0; spi < scount; spi++) {
      sparks.push({
        t: 0.08 + 0.84 * rnd(),
        side: rnd() < 0.5 ? 1 : -1,
        off: 0.9 + 0.7 * rnd(),
        spd: 0.55 + 0.7 * rnd(),
        seed: rnd() * TAU
      });
    }
    return { st: st, polies: polies, sparks: sparks };
  }

  function buildBolt(inst, cyc) {
    var g = inst.geom;
    if (!g) return null;
    var icon = g.icon,
      legend = inst.grade >= 5,
      min = g.min;
    var bolt = {
      wTrunk: clamp(min * 0.0122, 0.75, 2.95) * (legend ? 1.05 : 1),
      hairMin: clamp(min * 0.0033, 0.6, 0.95),
      glowBlur: clamp(min * 0.034, 1.6, 7) * (legend ? 1.08 : 1),
      strokes: []
    };
    /* 인스턴스 시드 + 주기 번호 → 주기마다 완전히 다른 번개 모양 */
    var rnd = makeRng((inst.seed ^ Math.imul(cyc + 1, 2654435761)) >>> 0);
    for (var si = 0; si < g.strokes.length; si++) {
      bolt.strokes.push(buildStrokeBolt(g.strokes[si], rnd, icon, legend, bolt.wTrunk, bolt.hairMin, g.W, g.H));
    }
    return bolt;
  }

  /* ======================================================================
   * 그리기 — 한 프레임
   * ==================================================================== */
  function drawStroke(ctx, tree, time, u, env, icon, legend, bolt, noWindows) {
    var st = tree.st,
      polies = tree.polies,
      i,
      p,
      k;

    /* 1) 무기 자체를 감싸는 아주 옅은 어둠빛 온기(뒤 레이어) */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgba(INK.aura, (icon ? 0.075 : 0.12) * (legend ? 1.06 : 1) * env);
    ctx.lineWidth = Math.max(1.1, st.rPx * 1.3);
    ctx.shadowColor = rgba(INK.auraGlow, 0.36 * env);
    ctx.shadowBlur = Math.max(2, st.rPx * 1.3);
    ctx.beginPath();
    ctx.moveTo(st.xs[0], st.ys[0]);
    for (i = 1; i < st.xs.length; i += 2) ctx.lineTo(st.xs[i], st.ys[i]);
    ctx.lineTo(st.xs[st.xs.length - 1], st.ys[st.xs.length - 1]);
    ctx.stroke();
    ctx.restore();

    /* 2) 넓고 흐릿한 어두운 번짐 — 줄기 + 1세대 가지만 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (i = 0; i < polies.length; i++) {
      p = polies[i];
      if (p.gen > 1) continue;
      var a0 = (p.on && !noWindows ? winAlpha(u, p.on) : 1) * env;
      if (a0 <= 0.012) continue;
      ctx.beginPath();
      ctx.moveTo(p.pts[0][0], p.pts[0][1]);
      for (k = 1; k < p.pts.length; k++) ctx.lineTo(p.pts[k][0], p.pts[k][1]);
      if (p.gen === 0) {
        ctx.strokeStyle = rgba(INK.halo, 0.23 * a0 * (p.alpha < 0.9 ? 0.7 : 1));
        ctx.lineWidth = Math.max(1.4, p.wRoot * 2.1);
        ctx.shadowColor = rgba(INK.haloGlow, 0.42 * a0);
        ctx.shadowBlur = bolt.glowBlur;
      } else {
        ctx.strokeStyle = rgba(INK.halo, 0.11 * a0);
        ctx.lineWidth = Math.max(1.0, p.wRoot * 2.0);
        ctx.shadowColor = 'rgba(0,0,0,0)';
        ctx.shadowBlur = 0;
      }
      ctx.stroke();
    }
    ctx.restore();

    /* 3) 본체 — 3세대(실끝)부터 줄기 순서로 겹쳐 그린다(굵기를 따라가며 조각별로). */
    for (var pass = 3; pass >= 0; pass--) {
      for (i = 0; i < polies.length; i++) {
        p = polies[i];
        if (p.gen !== pass) continue;
        var wA = p.on && !noWindows ? winAlpha(u, p.on) : 1;
        if (wA <= 0.02) continue;
        var fl = p.gen === 0 ? 1 : 0.84 + 0.16 * Math.sin(time * p.fl + p.ph);
        var al = p.alpha * env * wA * fl * (legend ? 1.04 : 1);
        if (al <= 0.02) continue;
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = rgba(p.ink, al);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        strokeTapered(ctx, p, p.chunk, 1, 0);
        ctx.restore();
      }
    }

    /* 4) 잔불 코어 — 줄기 한가운데만 가늘게 감도는 어두운 불씨(흰빛·분홍빛 없음) */
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = rgba(legend ? INK.emberL : INK.emberH, (legend ? 0.58 : 0.48) * env);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (i = 0; i < polies.length; i++) {
      p = polies[i];
      if (p.gen !== 0 || p.alpha < 0.9) continue;
      strokeTapered(ctx, p, 4, 0.38, 0.4);
    }
    ctx.restore();

    /* 5) 불티 */
    var n = st.xs.length;
    for (var spi = 0; spi < tree.sparks.length; spi++) {
      var spk = tree.sparks[spi];
      var cyc = fract(time * 0.13 * spk.spd + spk.seed * 0.159);
      var sa = Math.sin(Math.PI * cyc);
      if (sa < 0.06) continue;
      var ti = clamp(spk.t + 0.04 * cyc, 0, 1);
      var ii = clamp(Math.round(ti * (n - 1)), 0, n - 1);
      var sd2 = st.rPx * (spk.off + cyc * 0.95) * spk.side;
      var sxp = st.xs[ii] + st.nx[ii] * sd2 + st.ny[ii] * (cyc - 0.5) * st.rPx * 0.9;
      var syp = st.ys[ii] + st.ny[ii] * sd2 - st.nx[ii] * (cyc - 0.5) * st.rPx * 0.9;
      var rad = (icon ? 0.5 : 0.85) * (0.72 + 0.5 * fract(spk.seed * 0.37));
      ctx.save();
      ctx.globalCompositeOperation = 'source-over'; /* 더하기 합성 금지 — 잔불 점이 흰빛으로 튀지 않게 */
      ctx.fillStyle = rgba(INK.spark, 0.66 * sa * env);
      ctx.shadowColor = rgba(INK.sparkGlow, 0.45);
      ctx.shadowBlur = bolt.glowBlur * 0.5;
      ctx.beginPath();
      ctx.arc(sxp, syp, rad, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function draw(inst, time) {
    var c = inst.canvas,
      ctx = inst.ctx,
      W = c.clientWidth || 0,
      H = c.clientHeight || 0;
    if (W < 4 || H < 4) return;
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    if (!inst.geom || inst.gW !== W || inst.gH !== H || inst.gDpr !== dpr) {
      if (!buildGeometry(inst)) return;
      inst.bolt = null;
    }
    var g = inst.geom;
    ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    /* 주기마다 새 시드로 번개 모양을 다시 뽑는다(같은 궤적이 얼어붙지 않게). */
    var ph = time * inst.cycleRate + inst.cyclePhase;
    var cyc = Math.floor(ph);
    var u = ph - cyc;
    if (inst.boltCycle !== cyc || !inst.bolt) {
      inst.boltCycle = cyc;
      inst.bolt = buildBolt(inst, cyc);
    }
    var bolt = inst.bolt;
    if (!bolt) return;

    /* 잔불이 튀었다가 서서히 가라앉는 맥박(밝기 변화 폭도 작다) — 화면 섬광·스트로브 없음.
     * 모션 줄이기 정지 프레임은 가장 또렷한 한 순간으로 고정한다. */
    var pulse = reducedMotion ? 1 : 0.58 + 0.42 * (1 - smooth(0.22, 0.98, u));
    var env = pulse * (0.94 + 0.06 * Math.sin(time * 1.3 + inst.seed * 0.001));
    var legend = inst.grade >= 5;
    for (var si = 0; si < bolt.strokes.length; si++) drawStroke(ctx, bolt.strokes[si], time, u, env, g.icon, legend, bolt, reducedMotion);
  }

  /* ======================================================================
   * 등록·애니메이션 루프
   * ==================================================================== */
  var instances = [];
  var rafId = 0,
    lastNow = 0,
    clock = 0,
    reducedMotion = false;
  try {
    reducedMotion = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {}

  function makeInstance(canvas, kind, family, grade) {
    if (kind !== 'hero' && kind !== 'weapon') return null;
    var ctx = null;
    try {
      ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    } catch (e) {
      ctx = null;
    }
    if (!ctx) return null;
    var table = kind === 'hero' ? HERO_PATHS : WEAPON_PATHS;
    var key = kind === 'hero' ? HERO_FAMILY_ALIAS[family] || family : family;
    var raw = table[key];
    if (!raw || !raw.length) return null;
    var strokes = [];
    for (var i = 0; i < raw.length; i++) {
      var flat = raw[i][0],
        pts = [];
      for (var j = 0; j < flat.length; j += 2) pts.push([flat[j], flat[j + 1]]);
      strokes.push({ pts: pts, w: raw[i][1] });
    }
    var seed = hashStr(kind + ':' + family);
    return {
      canvas: canvas,
      ctx: ctx,
      kind: kind,
      family: family,
      grade: grade,
      strokes: strokes,
      seed: seed,
      geom: null,
      gW: 0,
      gH: 0,
      gDpr: 0,
      next: 0,
      dead: false,
      /* 주기 ≈ 0.62~0.95초(주인공) / 0.85~1.25초(아이콘) — 인스턴스마다 조금씩 다르게 */
      cycleRate: (kind === 'hero' ? 1.05 : 0.8) + 0.4 * fract(seed * 0.000173),
      cyclePhase: fract(seed * 0.000211) * 97,
      boltCycle: null,
      bolt: null
    };
  }

  function drawStatic() {
    for (var i = 0; i < instances.length; i++) {
      try {
        draw(instances[i], 0.6);
      } catch (e) {}
    }
  }

  function schedule() {
    if (rafId || reducedMotion) return;
    if (typeof global.requestAnimationFrame !== 'function') return;
    rafId = global.requestAnimationFrame(tick);
  }

  function tick(ts) {
    rafId = 0;
    var now = typeof ts === 'number' ? ts : global.performance ? global.performance.now() : Date.now();
    var dt = lastNow ? clamp((now - lastNow) / 1000, 0, 0.12) : 0.016;
    lastNow = now;
    clock += dt;
    var alive = 0;
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      if (inst.dead || !inst.canvas || inst.canvas.isConnected === false) {
        inst.dead = true;
        continue;
      }
      alive++;
      if (inst.next > now) continue;
      /*큰 무대(주인공 일러스트)는 24fps, 작은 아이콘은 10fps — 잔물결처럼 천천히 어른거린다.*/
      inst.next = now + (inst.kind === 'hero' ? 42 : 100);
      try {
        draw(inst, clock);
      } catch (e) {
        inst.dead = true;
      }
    }
    if (alive !== instances.length) instances = instances.filter(function (x) {
      return !x.dead;
    });
    if (instances.length) schedule();
    else lastNow = 0;
  }

  function attach(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    var nodes;
    try {
      nodes = root.querySelectorAll('canvas[data-lightning]');
    } catch (e) {
      return;
    }
    if (!nodes || !nodes.length) return;
    for (var i = 0; i < nodes.length; i++) {
      var c = nodes[i];
      if (c._crownLightning) continue;
      var kind = c.getAttribute ? c.getAttribute('data-lightning') || '' : '';
      var family = c.getAttribute ? c.getAttribute('data-family') || '' : '';
      var grade = Number(c.getAttribute ? c.getAttribute('data-grade') : 0) || 0;
      if (grade < 4) {
        c._crownLightning = { dead: true };
        continue;
      }
      var inst = makeInstance(c, kind, family, grade);
      c._crownLightning = inst || { dead: true };
      if (inst) {
        instances.push(inst);
        /* 모션 줄이기에서는 크기(무대 높이·CSS 변수)가 바뀔 때 정지 프레임을 다시 맞춘다. */
        if (reducedMotion && typeof global.ResizeObserver === 'function') {
          try {
            inst.ro = new global.ResizeObserver(function () {
              if (!inst.dead) {
                inst.geom = null;
                draw(inst, 0.6);
              }
            });
            inst.ro.observe(c);
          } catch (e) {}
        }
      }
    }
    if (!instances.length) return;
    if (reducedMotion) drawStatic();
    else schedule();
  }

  global.addEventListener &&
    global.addEventListener('resize', function () {
      for (var i = 0; i < instances.length; i++) instances[i].geom = null;
      if (reducedMotion) drawStatic();
    });

  global.CrownLightning = {
    attach: attach,
    families: {
      hero: Object.keys(HERO_PATHS),
      weapon: Object.keys(WEAPON_PATHS)
    },
    heroFamilyOf: function (family) {
      return HERO_FAMILY_ALIAS[family] || family;
    },
    hasPaths: function (kind, family) {
      if (kind === 'hero') return !!HERO_PATHS[HERO_FAMILY_ALIAS[family] || family];
      return !!WEAPON_PATHS[family];
    },
    instanceCount: function () {
      return instances.length;
    },
    /* 점검용 — 지금 보이는 주기 번호와 폴리라인 수(모양이 주기마다 바뀌는지 확인) */
    boltInfo: function () {
      var out = [];
      for (var i = 0; i < instances.length; i++) {
        var inst = instances[i];
        var polies = 0,
          pts = 0;
        if (inst.bolt) {
          for (var s = 0; s < inst.bolt.strokes.length; s++) {
            var ps = inst.bolt.strokes[s].polies;
            polies += ps.length;
            for (var q = 0; q < ps.length; q++) pts += ps[q].pts.length;
          }
        }
        out.push({ kind: inst.kind, family: inst.family, grade: inst.grade, cycle: inst.boltCycle, rate: inst.cycleRate, polies: polies, pts: pts });
      }
      return out;
    }
  };
})(typeof window !== 'undefined' ? window : this);
