/* ==========================================================================
 * CrownLightning — 영웅(4등급)·전설(5등급) 이상 무기를 감싸는 번개
 *   0.5.27에 처음 넣고 0.6.1에서 다시 그렸다.
 *   - 빛깔: 영웅은 붉은 번개, 전설 이상은 보랏빛 번개(PALETTE).
 *   - 모양: 무기 중심선(스파인)을 나선으로 휘감는 빛줄기 2~3가닥 + 무기에서 솟았다 돌아오는 짧은 방전.
 *     연속 잡음으로 흔들리므로 모양이 툭툭 바뀌지 않고 흐른다. 앞쪽은 밝고 뒤쪽은 어두워 감긴 느낌이 난다.
 *   - 번짐: 작은 버퍼에 굵게 그려 늘린다(shadowBlur 없음).
 *   - 공격 시트가 넘어가면(data-pose="1"~"5") 그 컷의 스파인으로 바꿔 무기를 계속 따라간다.
 *   - 모션 줄이기(prefers-reduced-motion)에서는 멈춘 한 장면만 그린다.
 * ========================================================================== */
(function (global) {
  'use strict';

  var TAU = Math.PI * 2;
  var ICON_PAD = 3; /* .weapon-lightning { inset: -3px } — 아이콘 밖으로 번짐을 조금 허용 */

  /* ------------------------------------------------------------------------
   * 스파인 데이터 — [ [x1,y1,x2,y2,...], w ]
   *   좌표: 이미지 폭·높이의 %(0~100), w: 짧은 변 기준 반지름 %(무기 날/자루 반두께 + 여유).
   *   hero   = assets/combat/player/sheets/<계열>_5f.jpg 의 다섯 컷(컷마다 한 묶음, 17계열 → 14장 매핑)
   *   weapon = assets/weapons/<계열>.jpg (480×640, 17계열)
   * ---------------------------------------------------------------------- */
  var HERO_PATHS = {
    /* 도끼 */
    axe: [
      [[[31.2, 66.4, 48.8, 58.6, 66.4, 50.8], 1.1], [[62.5, 49, 68.2, 50.8, 69.8, 56, 67.2, 62], 1.8]],
      [[[31.5, 38.5, 44.5, 27.1, 57.6, 15.6], 1.1], [[44, 18.8, 47.1, 12, 56.2, 7.3], 2]],
      [[[66.9, 39.1, 60.4, 52.1, 53.9, 65.1], 1.1], [[51, 68.2, 57, 70.3, 62.5, 66.7], 2]],
      [[[47.7, 62, 58.1, 70.1, 68.5, 78.1], 1.1], [[55.5, 79.4, 60.7, 84.6, 68.5, 82.8], 2]],
      [[[34.4, 65.9, 52.9, 57.4, 71.4, 49], 1.1], [[65.1, 46.9, 68.2, 52.1, 69, 59.9, 66.1, 63.5], 1.8]]
    ],
    /* 활 */
    bow: [
      [[[68.2, 26.8, 69.3, 35.4, 67.2, 45.8, 63, 53.6, 57.3, 62.8, 48.2, 67.2], 1], [[52.1, 45.8, 61.8, 52.3, 71.6, 58.9], 0.7]],
      [[[56.2, 8.9, 62.8, 15.9, 68, 25, 68, 34.1, 64.6, 43.2, 59.4, 53.6, 58.1, 59.4], 1], [[41.9, 32.3, 56.2, 31.2, 70.6, 30.2], 0.7]],
      [[[58.3, 8.9, 65.1, 15.9, 68.8, 25, 68.8, 34.1, 65.6, 44.5, 60.9, 56.2], 1]],
      [[[67.7, 26.8, 69.3, 38, 67.2, 48.4, 62, 57.6, 54.2, 64.1, 46.9, 68], 1]],
      [[[68.8, 32.8, 68.8, 41.9, 64.8, 51, 58.9, 58.3, 50.5, 65.4], 1]]
    ],
    /* 석궁 */
    crossbow: [
      [[[48.2, 31.2, 59.5, 31, 70.8, 30.7], 1.2], [[59.9, 15.6, 66.4, 22.7, 68.2, 30.5, 65.6, 38.3, 60.4, 46.1], 1]],
      [[[44.5, 31.8, 57.6, 31.2, 70.6, 30.7], 1.2], [[58.9, 16.1, 65.4, 22.9, 67.4, 30.5, 64.8, 38.3, 59.9, 46.1], 1]],
      [[[50, 30.5, 60.4, 30.9, 70.8, 31.2], 1.2], [[63, 27.9, 69.8, 31, 63, 36.5, 53.9, 38.3], 1]],
      [[[46.4, 38.3, 58.1, 33.1, 69.8, 27.9], 1.2], [[59.4, 26, 67.7, 29.2, 64.6, 35.7, 56.8, 38.3], 1]],
      [[[38.8, 39.6, 54.4, 49.3, 70.1, 59.1], 1.2], [[67.4, 48.7, 68, 56.5, 60.9, 59.9, 49.2, 59.1], 1]]
    ],
    /* 단검 */
    dagger: [
      [[[61.2, 39.8, 55.3, 44.4, 49.5, 49], 1.3]],
      [[[35.9, 50.3, 43.2, 53.3, 50.5, 56.2], 1.3]],
      [[[70.3, 21.6, 68.2, 27.2, 66.1, 32.8], 1.3]],
      [[[70.3, 37.2, 63.8, 41.8, 57.3, 46.4], 1.3]],
      [[[62.8, 35.9, 57, 42.4, 51.3, 49], 1.3]]
    ],
    /* 쌍검 */
    dualsword: [
      [[[64.3, 27.9, 54.3, 39.2, 44.3, 50.5], 1.1], [[38.3, 28.4, 47.5, 39.2, 56.8, 50], 1.1]],
      [[[43.8, 14.1, 37.4, 25.8, 31, 37.5], 1.1], [[56.8, 13.5, 63, 25.5, 69.3, 37.5], 1.1]],
      [[[37, 30.5, 52.6, 39.5, 68.2, 48.4], 1.1], [[69.5, 29.7, 53.9, 39.1, 38.3, 48.4], 1.1]],
      [[[60.7, 40.1, 66.1, 43.1, 71.6, 46.1], 1.1], [[60.7, 51.8, 66.3, 55.7, 71.9, 59.6], 1.1]],
      [[[51.8, 14.1, 57.7, 27.1, 63.5, 40.1], 1.1], [[71.9, 36.2, 64.5, 46, 57, 55.7], 1.1]]
    ],
    /* 대검 */
    greatsword: [
      [[[43.8, 50.8, 57.3, 59.2, 70.8, 67.7], 1.6], [[33.9, 45.6, 38.4, 47.9, 43, 50.3], 1]],
      [[[41.9, 26, 54.6, 17.3, 67.2, 8.6], 1.6], [[34.1, 33.9, 37.8, 30.2, 41.4, 26.6], 1]],
      [[[37.5, 10.4, 49.6, 18.2, 61.7, 26], 1.6], [[62.2, 26.6, 65.9, 30.9, 69.5, 35.2], 1]],
      [[[65.9, 56, 68.9, 58.6, 71.9, 61.2], 1.4], [[55.5, 53.4, 60.4, 54.6, 65.4, 55.7], 1]],
      [[[69.5, 24, 60.7, 36.1, 51.8, 48.2], 1.6]]
    ],
    /* 메이스 */
    mace: [
      [[[69.8, 60.9, 55.7, 57.3, 41.7, 53.6], 1], [[42.2, 54.2, 36.5, 51, 30.7, 49], 2.6]],
      [[[30.2, 36.7, 41.9, 28.3, 53.6, 19.8], 1], [[53.6, 19.8, 57.8, 16.9, 62, 14.1], 2.6]],
      [[[68.2, 35.4, 62.4, 47.1, 56.5, 58.9], 1], [[56.5, 58.9, 54.3, 62, 52.1, 65.1], 2.6]],
      [[[50.3, 57.6, 55.5, 67.3, 60.7, 77.1], 1], [[60.7, 77.1, 63.3, 81.6, 65.9, 86.2], 2.6]],
      [[[41.4, 64.1, 51.8, 54.9, 62.2, 45.8], 1], [[62.2, 45.8, 65.8, 40.8, 69.3, 35.7], 2.6]]
    ],
    /* 폴엑스 */
    poleaxe: [
      [[[32.6, 69, 52.1, 49.5, 71.6, 29.9], 1], [[65.1, 37, 65.6, 44.8, 70.3, 44.3], 1.8]],
      [[[29.7, 43.5, 44.5, 27.9, 59.4, 12.2], 1], [[43.2, 20.1, 45.3, 12.2, 52.3, 9.6], 1.8]],
      [[[68.2, 35.7, 60.4, 50, 52.6, 64.3], 1], [[68.2, 50, 66.9, 57.8, 60.4, 61.2], 1.8]],
      [[[50.3, 51.3, 61.1, 57.2, 71.9, 63], 1], [[63.3, 63, 65.9, 70.8, 70.3, 72.1], 1.8]],
      [[[32.3, 69, 52.1, 49.1, 71.9, 29.2], 1], [[64.8, 34.4, 66.1, 44.8, 71.4, 43.5], 1.8]]
    ],
    /* 사이드 */
    scythe: [
      [[[30.7, 41.1, 50.5, 52.2, 70.3, 63.3], 1], [[70.8, 64.6, 66.4, 73.7, 52.1, 81.5], 1.6]],
      [[[28.9, 38.5, 44.5, 26.2, 60.2, 13.8], 1], [[60.2, 13.8, 53.6, 8.6, 39.8, 5.2], 1.6]],
      [[[68.8, 37.2, 61.3, 47, 53.9, 56.8], 1], [[53.9, 56.8, 63, 56.5, 72.1, 54.7], 1.6]],
      [[[52.9, 52.9, 62, 60.7, 71.1, 68.5], 1], [[71.1, 73.7, 64.6, 80.7, 50.3, 83.6], 1.6]],
      [[[69.5, 66.7, 54.2, 42.8, 38.8, 19], 1], [[38.8, 19, 47.9, 12.5, 63.5, 12], 1.6]]
    ],
    /* 창 */
    spear: [
      [[[29.2, 60.4, 46.5, 49.6, 63.8, 38.8], 1], [[63.8, 38.8, 67.7, 35.8, 71.6, 32.8], 1.6]],
      [[[28.9, 43.2, 43.9, 50.8, 58.9, 58.3], 1], [[58.9, 58.3, 64.7, 61.6, 70.6, 64.8], 1.6]],
      [[[62, 45.1, 66.4, 43.6, 70.8, 42.2], 1]],
      [[[53.9, 40.1, 62.6, 50.5, 71.4, 60.9], 1]],
      [[[34.4, 70.8, 49, 51.6, 63.5, 32.3], 1], [[63.5, 32.3, 67.4, 27.3, 71.4, 22.4], 1.6]]
    ],
    /* 지팡이 */
    staff: [
      [[[43.8, 88, 56, 52.1, 65.1, 27.3], 1], [[65.1, 27.3, 66.7, 24.3, 68.2, 21.4], 2]],
      [[[28.9, 34.6, 42.4, 25.8, 56, 16.9], 1], [[56, 16.9, 60.7, 14.3, 65.4, 11.7], 2]],
      [[[53.9, 89.8, 65.1, 54.7, 67.2, 33.9], 1], [[67.2, 33.9, 68.1, 30.6, 69, 27.3], 2]],
      [[[55.5, 89.8, 62.5, 52.1, 66.4, 29.9], 1], [[66.4, 29.9, 67.3, 26, 68.2, 22.1], 2]],
      [[[43.5, 88, 55.7, 52.1, 64.3, 27.3], 1], [[64.3, 27.3, 65.9, 24.1, 67.4, 20.8], 2]]
    ],
    /* 한손검 */
    sword: [
      [[[43, 26.8, 54, 16.5, 65.1, 6.2], 1.4]],
      [[[42.7, 26.8, 54.9, 17.7, 67.2, 8.6], 1.4]],
      [[[65.6, 42.7, 59.1, 53.4, 52.6, 64.1], 1.4]],
      [[[63.3, 54.9, 67.2, 57.2, 71.1, 59.4], 1.3]],
      [[[69.5, 23.7, 60.7, 36.1, 51.8, 48.4], 1.4]]
    ],
    /* 완드 */
    wand: [
      [[[35.2, 33.3, 38.7, 25.5, 42.2, 17.7], 1.2]],
      [[[42.7, 31.2, 51, 29, 59.4, 26.8], 1.2]],
      [[[56.5, 35.9, 63.7, 33.6, 70.8, 31.2], 1.2]],
      [[[63.3, 33.3, 67.2, 32, 71.1, 30.7], 1.1]],
      [[[45.8, 50.3, 54, 45.1, 62.2, 39.8], 1.2]]
    ],
    /* 워해머 */
    warhammer: [
      [[[69.8, 64.8, 54.4, 56.6, 39.1, 48.4], 1], [[33.9, 39.1, 33.2, 44.8, 32.6, 50.5], 3]],
      [[[31.5, 40.1, 40.6, 29.7, 49.7, 19.3], 1], [[45.3, 14.1, 50.8, 18, 56.2, 21.9], 3]],
      [[[50, 62.2, 56.5, 70.7, 63, 79.2], 1], [[60.4, 86.5, 65, 81.5, 69.5, 76.6], 3]],
      [[[50.3, 62.2, 56.1, 70.1, 62, 77.9], 1], [[60.7, 87, 64.6, 81.8, 68.5, 76.6], 3]],
      [[[68.8, 63, 54.4, 55.5, 40.1, 47.9], 1], [[31.8, 40.6, 32.6, 46.6, 33.3, 52.6], 3]]
    ]
  };

  /* 대기 그림(player_*.jpg)과 정지 공격 그림(player_*_atk.jpg)이 시트의 몇 번째 컷인가 */
  var IDLE_FRAME = { sword: 5 };
  var ATTACK_FRAME = 3;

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

  /* 등급별 빛깔 — core: 가장 밝은 심, mid: 줄기, glow: 둘레 번짐 */
  var PALETTE = {
    4: { core: [255, 206, 190], mid: [238, 44, 50], glow: [188, 12, 28] }, // 영웅 — 붉은 번개
    5: { core: [240, 224, 255], mid: [164, 84, 255], glow: [104, 34, 214] } // 전설 이상 — 보랏빛 번개
  };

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
  function rgba(c, a) {
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.round(clamp(a, 0, 1) * 1000) / 1000 + ')';
  }

  /* 시간과 위치에 따라 끊김 없이 변하는 2차원 잡음(−1~1). 모양을 다시 뽑지 않으므로 번개가 툭툭 바뀌지 않고 흐른다. */
  function lattice(x, y) {
    var h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  }
  function noise(x, y) {
    var xi = Math.floor(x),
      yi = Math.floor(y),
      fx = x - xi,
      fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    var a = lattice(xi, yi),
      b = lattice(xi + 1, yi),
      c = lattice(xi, yi + 1),
      d = lattice(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }

  /* ======================================================================
   * 기하 계산 — 캔버스 크기나 자세가 바뀔 때만 다시 만든다(스파인 → 매끄러운 곡선의 등간격 표본 + 법선)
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
      step = icon ? 1.6 : Math.max(2, min * 0.0085),
      strokes = [];
    for (var si = 0; si < inst.strokes.length; si++) {
      var src = inst.strokes[si].pts,
        P = [],
        q;
      for (q = 0; q < src.length; q++) P.push([pad + (src[q][0] / 100) * iw, pad + (src[q][1] / 100) * ih]);
      /* Catmull-Rom으로 꺾인 모서리를 둥글게 이은 뒤 같은 간격으로 다시 뽑는다. */
      var dense = [P[0]];
      for (q = 0; q < P.length - 1; q++) {
        var p0 = P[q - 1] || P[q],
          p1 = P[q],
          p2 = P[q + 1],
          p3 = P[q + 2] || P[q + 1];
        for (var k = 1; k <= 10; k++) {
          var t = k / 10,
            t2 = t * t,
            t3 = t2 * t;
          dense.push([0, 1].map(function (a) {
            return 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3);
          }));
        }
      }
      var L = 0,
        cum = [0];
      for (q = 1; q < dense.length; q++) {
        L += Math.hypot(dense[q][0] - dense[q - 1][0], dense[q][1] - dense[q - 1][1]);
        cum.push(L);
      }
      if (L < 3) continue;
      var n = Math.max(6, Math.round(L / step)),
        xs = [],
        ys = [],
        nx = [],
        ny = [],
        j = 0;
      for (q = 0; q <= n; q++) {
        var want = (q / n) * L;
        while (j < cum.length - 2 && cum[j + 1] < want) j++;
        var f = clamp((want - cum[j]) / (cum[j + 1] - cum[j] || 1), 0, 1);
        xs.push(dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f);
        ys.push(dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f);
      }
      for (q = 0; q <= n; q++) {
        var a0 = Math.max(0, q - 1),
          b0 = Math.min(n, q + 1),
          dx = xs[b0] - xs[a0],
          dy = ys[b0] - ys[a0],
          dl = Math.hypot(dx, dy) || 1;
        nx.push(-dy / dl);
        ny.push(dx / dl);
      }
      var half = (inst.strokes[si].w / 100) * min;
      strokes.push({ xs: xs, ys: ys, nx: nx, ny: ny, n: n, L: L, R: icon ? clamp(half, min * 0.055, min * 0.15) : Math.min(half + min * 0.006, Math.max(L * 0.1, min * 0.012)) });
    }
    if (!strokes.length) return false;
    inst.geom = { strokes: strokes, W: W, H: H, dpr: dpr, min: min, icon: icon };
    inst.gW = W;
    inst.gH = H;
    inst.gDpr = dpr;
    return true;
  }

  /* 무기를 휘감는 빛줄기 한 가닥 — 나선으로 감기고(앞쪽은 밝고 굵게, 뒤쪽은 어둡고 가늘게) 잡음으로 자연스럽게 흔들린다. */
  function buildFilament(st, seed, time, phase, amp, icon) {
    var pts = [],
      lambda = Math.max(st.R * 9, st.L / (icon ? 1.6 : 3.2)),
      fine = 1 / Math.max(3, st.R * 1.5),
      wide = 1 / Math.max(8, st.R * 5);
    for (var i = 0; i <= st.n; i++) {
      var u = i / st.n,
        s = u * st.L,
        turn = (s / lambda) * TAU + phase - time * 2.1 + noise(s * wide, time * 0.5 + seed) * 0.9,
        ends = 0.22 + 0.78 * smooth(0, 0.14, u) * (1 - smooth(0.86, 1, u)),
        crackle = Math.abs(noise(s * fine + seed * 3.1, time * 2.6)) * 2 - 0.7,
        off = st.R * amp * ends * (Math.sin(turn) * 0.86 + noise(s * wide * 1.8 + seed, time * 1.3) * 0.5 + crackle * 0.3),
        front = 0.5 + 0.5 * Math.cos(turn);
      pts.push([st.xs[i] + st.nx[i] * off, st.ys[i] + st.ny[i] * off, (0.3 + 0.7 * front) * smooth(0, 0.07, u) * (1 - smooth(0.93, 1, u))]);
    }
    return pts;
  }

  /* 무기에서 솟았다가 다시 무기로 돌아오는 짧은 방전 — 생겨나고 사라지는 동안 밝기가 부드럽게 오르내린다. */
  function buildArc(st, seed, time, slot, icon) {
    var rate = 0.62 + 0.36 * fract(seed * 0.77 + slot * 0.31),
      clockAt = time * rate + slot * 0.381 + seed,
      gen = Math.floor(clockAt),
      life = clockAt - gen,
      r = function (k) {
        return lattice(gen * 7 + k, slot * 131 + Math.floor(seed * 1000)) * 0.5 + 0.5;
      },
      span = clamp((st.R * (4.5 + 6 * r(1))) / st.L, 0.12, 0.6),
      from = r(2) * (1 - span),
      side = r(3) < 0.5 ? -1 : 1,
      high = st.R * (icon ? 1.1 : 1.5 + 2.1 * r(4)) * (0.55 + 0.45 * smooth(0, 0.7, life)),
      glow = Math.pow(Math.sin(Math.PI * life), 1.4) * (r(5) < 0.24 ? 0 : 1),
      pts = [],
      n = icon ? 9 : 20;
    if (glow < 0.03) return null;
    for (var i = 0; i <= n; i++) {
      var u = i / n,
        at = clamp(from + span * (u + 0.05 * noise(u * 3 + gen, time + slot)), 0, 1) * st.n,
        a = Math.floor(at),
        b = Math.min(st.n, a + 1),
        f = at - a,
        arch = Math.pow(Math.sin(Math.PI * u), 0.72),
        off = side * (st.R * 0.5 + high * arch) + arch * st.R * (0.75 * noise(u * 5 + gen * 1.7, time * 2.2 + slot * 9) + 0.42 * noise(u * 12 + gen, time * 3.4 + slot * 5));
      pts.push([
        st.xs[a] + (st.xs[b] - st.xs[a]) * f + st.nx[a] * off,
        st.ys[a] + (st.ys[b] - st.ys[a]) * f + st.ny[a] * off,
        glow * (0.45 + 0.55 * arch)
      ]);
    }
    return pts;
  }

  /* 점들을 2차 곡선으로 부드럽게 이어 굵기·밝기를 따라가며 그린다. */
  function strokeCurve(ctx, pts, color, width, alpha) {
    ctx.lineCap = 'butt'; /* 조각 끝이 겹치면 구슬처럼 밝은 점이 생긴다 */
    for (var i = 1; i < pts.length - 1; i++) {
      var a = pts[i - 1],
        b = pts[i],
        c = pts[i + 1],
        k = b[2];
      if (k < 0.02) continue;
      ctx.strokeStyle = rgba(color, alpha * k);
      ctx.lineWidth = width * (0.45 + 0.55 * k);
      ctx.beginPath();
      ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      ctx.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2);
      ctx.stroke();
    }
  }

  /* 작은 버퍼에 굵게 그려 크게 늘리면 가장자리 없는 부드러운 빛 번짐이 된다(shadowBlur보다 훨씬 가볍다). */
  var glowCanvas = null;
  function glowBuffer(w, h) {
    if (!glowCanvas) glowCanvas = global.document.createElement('canvas');
    if (glowCanvas.width < w) glowCanvas.width = w;
    if (glowCanvas.height < h) glowCanvas.height = h;
    var g = glowCanvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
    return g;
  }

  function draw(inst, time) {
    var c = inst.canvas,
      ctx = inst.ctx,
      W = c.clientWidth || 0,
      H = c.clientHeight || 0;
    if (W < 4 || H < 4) return;
    var pose = c.getAttribute('data-pose') || 'idle';
    if (inst.frames && pose !== inst.pose) {
      inst.pose = pose;
      inst.strokes = inst.frames[frameOf(inst.key, pose) - 1];
      inst.geom = null;
    }
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    if (!inst.geom || inst.gW !== W || inst.gH !== H || inst.gDpr !== dpr) {
      if (!buildGeometry(inst)) return;
    }
    var g = inst.geom,
      legend = inst.grade >= 5,
      ink = PALETTE[legend ? 5 : 4],
      icon = g.icon,
      base = inst.seed * 1e-7 + 3,
      breath = 0.88 + 0.12 * Math.sin(time * 1.7 + base),
      line = icon ? 1.05 : clamp(g.min * 0.0054, 1, 2.6),
      curves = [],
      si,
      i;
    for (si = 0; si < g.strokes.length; si++) {
      var st = g.strokes[si],
        key = base + si * 5.3,
        turns = icon ? 2 : legend ? 3 : 2;
      for (i = 0; i < turns; i++)
        curves.push({ pts: buildFilament(st, key + i * 2.9, time, (i / turns) * TAU + key, i === 2 ? 1.4 : 1.05, icon), w: i === 0 ? 1 : i === 1 ? 0.78 : 0.5, a: i === 2 ? 0.7 : 1 });
      var arcs = icon ? 1 : clamp(Math.round(st.L / (g.min * (legend ? 0.085 : 0.11))), 1, legend ? 6 : 4);
      for (i = 0; i < arcs; i++) {
        var arc = buildArc(st, fract(key * 0.37) + 1, time, i + si * 11, icon);
        if (arc) curves.push({ pts: arc, w: 0.55, a: 0.9 });
      }
    }

    /* 1) 번짐 */
    var q = icon ? 0.5 : 0.25,
      gw = Math.ceil(W * q),
      gh = Math.ceil(H * q),
      gx = glowBuffer(gw, gh);
    gx.setTransform(q, 0, 0, q, 0, 0);
    gx.globalCompositeOperation = 'lighter';
    for (si = 0; si < g.strokes.length; si++) {
      var body = g.strokes[si],
        spine = [];
      for (i = 0; i <= body.n; i++) spine.push([body.xs[i], body.ys[i], smooth(0, 0.12, i / body.n) * (1 - smooth(0.88, 1, i / body.n))]);
      strokeCurve(gx, spine, ink.glow, body.R * 3.4, 0.045 * breath);
    }
    for (i = 0; i < curves.length; i++) {
      strokeCurve(gx, curves[i].pts, ink.glow, line * curves[i].w * (icon ? 4 : 7), 0.13 * curves[i].a * breath);
      strokeCurve(gx, curves[i].pts, ink.mid, line * curves[i].w * (icon ? 2.4 : 3.6), 0.2 * curves[i].a * breath);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(glowCanvas, 0, 0, gw, gh, 0, 0, gw * (g.dpr / q), gh * (g.dpr / q));

    /* 2) 줄기와 밝은 심 */
    ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < curves.length; i++) strokeCurve(ctx, curves[i].pts, ink.mid, line * curves[i].w * 1.45, 0.66 * curves[i].a * breath);
    for (i = 0; i < curves.length; i++) strokeCurve(ctx, curves[i].pts, ink.core, line * curves[i].w * 0.62, 0.82 * curves[i].a * breath);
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

  function frameOf(key, pose) {
    if (pose === 'attack') return ATTACK_FRAME;
    var n = Number(pose);
    return n >= 1 && n <= 5 ? n : IDLE_FRAME[key] || 1;
  }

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
    var unpack = function (list) {
      return list.map(function (row) {
        var pts = [];
        for (var j = 0; j < row[0].length; j += 2) pts.push([row[0][j], row[0][j + 1]]);
        return { pts: pts, w: row[1] };
      });
    };
    var frames = kind === 'hero' ? raw.map(unpack) : null;
    var strokes = frames ? frames[frameOf(key, 'idle') - 1] : unpack(raw);
    var seed = hashStr(kind + ':' + family);
    return {
      canvas: canvas,
      ctx: ctx,
      kind: kind,
      family: family,
      grade: grade,
      strokes: strokes,
      frames: frames,
      key: key,
      pose: 'idle',
      seed: seed,
      geom: null,
      gW: 0,
      gH: 0,
      gDpr: 0,
      next: 0,
      dead: false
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
      /* 끊김 없이 흐르도록 큰 무대는 약 40fps, 작은 아이콘은 약 20fps로 그린다. */
      inst.next = now + (inst.kind === 'hero' ? 24 : 48);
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
    /* 점검용 — 등급별 빛깔 */
    palette: PALETTE
  };
})(typeof window !== 'undefined' ? window : this);
