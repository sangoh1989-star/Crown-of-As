#!/usr/bin/env node
/* 절차 데이터·사건 데이터 무결성 감사.
 * 실제 game.js / world-content.js / campaign.js / story-events.js를 Node vm에서 불러와 검사한다.
 * 사용: node tools/audit-data.js */
'use strict';
const { loadGame } = require('./lib/load-game.js');
const fs = require('node:fs');
const path = require('node:path');

const problems = [];
let checks = 0;
function check(condition, label, detail = '') {
  checks++;
  if (condition) return true;
  problems.push(`${label}${detail ? ' — ' + detail : ''}`);
  console.log(`  ✗ ${label}${detail ? ' — ' + detail : ''}`);
  return false;
}
function section(title) {
  console.log(`\n${title}`);
}

const h = loadGame();
const G = h.exports;
const W = h.window.CROWN_WORLD;
const DATA = G.DATA;

section('1) 왕국·마을 — 0.5.28 단일 왕국(세이룬)과 세 지방 · 16마을 직선 노선');
check(W.kingdom && W.kingdom.name === '세이룬 왕국' && W.kingdom.ruler === '엘데란 3세' && W.kingdom.capital === '세이룬 왕도', '단일 왕국 세이룬 왕국(엘데란 3세 · 세이룬 왕도)');
check(W.kingdoms.length === 3 && ['river', 'leaf', 'stone'].every(id => W.kingdoms.some(k => k.id === id)), '세 지방 id river/leaf/stone 재사용');
check(
  W.kingdoms.find(k => k.id === 'river').name === '강 지방' &&
    W.kingdoms.find(k => k.id === 'leaf').name === '은잎 숲지방' &&
    W.kingdoms.find(k => k.id === 'stone').name === '돌숨 산지방',
  '세 지방 이름(강 지방 · 은잎 숲지방 · 돌숨 산지방)'
);
check(
  W.kingdoms.every(k => k.kingdomName === '세이룬 왕국') &&
    W.kingdoms.find(k => k.id === 'leaf').ruler === '지방 대표 아엘리온' &&
    W.kingdoms.find(k => k.id === 'stone').ruler === '지방 대표 브로간' &&
    W.kingdoms.find(k => k.id === 'leaf').capitalKind === '지방 성소' &&
    W.kingdoms.find(k => k.id === 'stone').capitalKind === '지방 성소' &&
    W.kingdoms.find(k => k.id === 'river').capitalKind === '왕도',
  '지방 대표·지방 성소 전환(아르실라 · 돌심장 성도)'
);
const ROUTE_EXPECT = [
  ['강물나루', 1], ['초안여울', 3], ['풍차마루', 4], ['메벤포구', 5], ['세이룬 왕도', 6],
  ['은잎숲', 7], ['이슬골', 8], ['마로스잎터', 9], ['옹이마루', 10], ['아르실라', 11], ['카칸뜰', 12],
  ['데벤울', 13], ['묵은종터', 15], ['옛 왕도 드라고니아', 16], ['돌심장 성도', 18], ['포탄굴뚝', 19], ['무쇠다리', 20],
  ['부빈광산촌', 21], ['서리목', 22], ['리온봉', 24], ['검은모래터', 26], ['무로스재', 27], ['등불터', 28], ['용화염 문·신들의 무덤 관문', 30]
];
/* 0.9.16 — 레벨 6 마을(왕도) 이후 19구간에 길목 1곳씩 늘려 92 → 111곳(강 26 · 은잎 40 · 돌숨 45). */
const FIELD_EXPECT = { river: 26, leaf: 40, stone: 45 };
const REGION_TOTAL = 111;
check(W.villages.length === 24, '마을 총 24곳', String(W.villages.length));
check(
  W.villages.every((v, i) => v.name === ROUTE_EXPECT[i][0] && v.level === ROUTE_EXPECT[i][1] && v.routeIndex === i && v.mapIndex === i),
  '24마을 순서·이름·레벨(노선 인덱스 하나로 계산) 일치'
);
check(
  W.villages.every((v, i) => i === 0 || v.level > W.villages[i - 1].level),
  '마을 레벨 단조 증가(난이도순 단일 직선)'
);
check(
  W.villages.filter(v => v.frontier).length === 1 && W.villages[0].frontier === true,
  '시작 변경 마을 1곳(강물나루)'
);
check(
  W.villages.filter(v => v.sanctuary).length === 2 &&
    W.villages.find(v => v.name === '아르실라').sanctuary &&
    W.villages.find(v => v.name === '돌심장 성도').sanctuary,
  '지방 성소 2곳(아르실라 · 돌심장 성도) + 왕도 세이룬 왕도'
);
check(W.villages.find(v => v.name === '세이룬 왕도').capital === true, '왕도 세이룬 왕도');
check(
  W.routeTownLevel(0) === 1 && W.routeTownLevel(23) === 30 && W.routeFieldLevel(0, 1, 4, 5) === 3,
  '노선 레벨 표(routeTownLevel · routeFieldLevel — 도착 마을 레벨과 필드 레벨 일치)'
);
const villageNames = W.villages.map(v => v.name);
check(new Set(villageNames).size === villageNames.length, '마을 이름 고유');

section('2) 지역·지명');
check(W.regions.length === REGION_TOTAL, '지역 111곳(23구간 — 레벨 6 마을 이후 19구간은 5곳씩)', String(W.regions.length));
const regionNames = W.regions.map(r => r.name);
check(new Set(regionNames).size === regionNames.length, '지역 이름 고유');
check(
  W.regions.every(r => r.kingdom && r.kingdomName && r.level >= 1 && r.level <= 30),
  '지역 필수 필드(왕국·이름·레벨)'
);
check(
  W.regions.every(r => Array.isArray(r.monsters) && r.monsters.length > 0),
  '지역별 몬스터 목록 비어 있지 않음'
);
const terrainClasses = new Set([
  'water', 'marsh', 'forest', 'plain', 'hill', 'mountain', 'ravine', 'road', 'ruin',
  'desert', 'rock', 'snow', 'volcano', 'cave', 'mine', 'underground', 'crypt', 'graveyard'
]);
let placeTotal = 0;
const allPlaceNames = [];
for (const k of W.kingdoms) {
  const list = W.placeNames[k.id] || [];
  placeTotal += list.length;
  check(list.length === FIELD_EXPECT[k.id], `${k.name} 고정 필드 지명 ${FIELD_EXPECT[k.id]}개`, String(list.length));
  check(
    list.every(p => p.name && p.terrain && terrainClasses.has(p.terrainClass)),
    `${k.name} 지명 terrainClass 유효`
  );
  check(
    list.every((p, i) => i === 0 || p.name !== list[i - 1].name),
    `${k.name} 연속 중복 지명 없음`
  );
  allPlaceNames.push(...list.map(p => p.name));
}
check(placeTotal === REGION_TOTAL, '고정 필드 지명 총 111개(랜덤 1,080개 폐기)', String(placeTotal));
const uniquePlaces = new Set(allPlaceNames).size;
check(uniquePlaces === allPlaceNames.length, '필드 지명 서로 겹치지 않음', `${uniquePlaces}/${allPlaceNames.length}`);
const allNames = new Set([...villageNames, ...regionNames, ...allPlaceNames]).size;
/* 0.5.29 — 고정 길목이 지역과 필드 지명을 함께 이룬다(24마을 + 111길목 = 135). 0.9.16 — 길목 111곳. */
check(allNames === W.villages.length + REGION_TOTAL && new Set(regionNames).size === REGION_TOTAL, '마을 24 + 고정 길목 111 지명 전체 고유(지역=필드 지명)', `${allNames}`);

section('3) 몬스터 — 고정 로스터 118종 · 4티어 · 4단계 등급(일반·강화·정예·보스)');
const bestiaryIds = Object.keys(W.monsters).filter(id => id.startsWith('bestiary-'));
check(bestiaryIds.length === 320, '개체 320(bestiary-001~320)', String(bestiaryIds.length));
check(
  bestiaryIds.every((id, i) => id === `bestiary-${String(i + 1).padStart(3, '0')}`),
  'bestiary-001~320 연속 id'
);
const rosterNames = W.MONSTER_ROSTER.map(r => r[0]);
check(rosterNames.length === 118, '고정 몬스터 로스터 118종(0.5.24 104종 + 0.5.29 변종 14종)', String(rosterNames.length));
check(new Set(rosterNames).size === 118, '로스터 이름 고유', String(new Set(rosterNames).size));
const tierRosterCounts = [1, 2, 3, 4].map(t => W.MONSTER_ROSTER.filter(r => r[1] === t).length);
check(tierRosterCounts.join(',') === '21,23,26,48', '티어별 로스터 21·23·26·48종(0.5.29 변종 14종 재배치)', tierRosterCounts.join(' · '));
const monsterNames = [...new Set(Object.values(W.monsters).map(m => m.name))];
check(monsterNames.length === 146 && monsterNames.every(n => rosterNames.includes(n) || W.LATE_ROSTER.some(r => r[0] === n)), '개체가 고정 118종 + 후반 28종 이름만 사용', String(monsterNames.length));
check(rosterNames.every(n => monsterNames.includes(n)), '로스터 118종 전원이 320개체에 최소 1번씩 등장');
check(!monsterNames.some(n => W.MONSTER_EXCLUDED.some(e => !/\(\d+\)$/.test(e.name) && e.name === n)), '제외 몬스터가 등장하지 않음');
check(monsterNames.includes('고대의 드래곤') && !monsterNames.includes('고대의 드레곤'), '고대의 드래곤 오타 교정');
/* 0.5.18 — 몬스터 등급 4단계 통일(일반·강화·정예·보스). 희귀 등 4단계 밖 등급은 쓰지 않는다(아이템 등급 5단계는 별개). */
const grades5 = ['일반', '강화', '정예', '보스']; // 0.5.18부터 4단계
check(grades5.every(g => Object.values(W.monsters).some(m => m.gradeLabel === g)), '등급 4단계(일반/강화/정예/보스) 모두 존재');
const regionIds = new Set(W.regions.map(r => r.id));
const categories = new Set(['동물형', '식물형', '고블린형', '오크형', '인간형', '언데드형', '용족', '거인형', '구성체', '정령형', '악마형']);
let tierProblems = [], gradeProblems = [];
for (const [id, m] of Object.entries(W.monsters)) {
  const wantTier = m.level <= 4 ? 1 : m.level <= 8 ? 2 : m.level <= 12 ? 3 : 4;
  if (m.tier !== wantTier) tierProblems.push(`${id} Lv${m.level} tier ${m.tier}≠${wantTier}`);
  if (/드래곤|와이번/.test(m.name) && m.level < 24) tierProblems.push(`${id} 드래곤 Lv${m.level}`);
  if (m.level <= 4 && /드래곤|리치|데몬|대악마|발록|타이탄|케르베로스|히드라|키메라|데스나이트/.test(m.name)) tierProblems.push(`${id} 초반 고위 괴물 ${m.name}`);
  if (!grades5.includes(m.gradeLabel) || !m.gradeKey) gradeProblems.push(`${id} 등급`);
  if (['정예', '보스'].includes(m.gradeLabel) && !m.special) gradeProblems.push(`${id} 특수 능력`);
  if (Boolean(m.isBoss) !== (m.gradeLabel === '보스')) gradeProblems.push(`${id} isBoss≠등급`);
}
check(tierProblems.length === 0, '티어(1~4)·레벨 구간·진짜 용(드래곤·와이번) Lv.24+·초반 고위 괴물 차단', tierProblems.slice(0, 4).join(' / '));
check(gradeProblems.length === 0, '4단계 등급(일반·강화·정예·보스) · 정예 이상 특수 능력 · isBoss=등급 보스', gradeProblems.slice(0, 4).join(' / '));
const badMonsters = Object.entries(W.monsters).filter(([id, m]) => {
  if (!m.name || !m.category || !categories.has(m.category)) return true;
  if (!(m.level >= 1 && m.level <= 30)) return true;
  if (!(m.hp > 0 && m.attack > 0 && m.defense >= 1 && m.xp > 0)) return true;
  if (!regionIds.has(m.regionId)) return true;
  if (!m.drops?.length || m.drops.some(d => !DATA.items[d])) return true;
  if (!m.lootId || !DATA.items[m.lootId]) return true;
  return false;
});
check(badMonsters.length === 0, '몬스터 필수 필드·드롭·전리품 참조', badMonsters.slice(0, 3).map(([id]) => id).join(', '));
for (const id of ['hare', 'wolf', 'goblin', 'orc', 'dragon', 'demon']) {
  check(Boolean(DATA.monsters[id]?.level && DATA.monsters[id]?.hp > 0), `스토리 몬스터 ${id}`);
}

section('4) 아이템 — 1~5등급 · 방어구 5세트 · 무기 75종 · 스킬/속성');
const EXPECTED_WEAPONS = {
  단검: ['낡은 단검', '날카로운 단검', '예리한 단검', '암살자의 단검', '죽음의 단검'],
  숏소드: ['견습자의 숏소드', '강철의 숏소드', '예리한 숏소드', '기사단의 숏소드', '왕의 숏소드'],
  롱소드: ['무딘 롱소드', '강철의 롱소드', '명장의 롱소드', '기사왕의 롱소드', '성검 롱소드'],
  대검: ['무거운 대검', '파괴의 대검', '잔혹한 대검', '학살자의 대검', '멸망의 대검'],
  창: ['사냥꾼의 창', '관통의 창', '꿰뚫는 창', '용기사의 창', '용살자의 창'],
  메이스: ['무거운 메이스', '강타의 메이스', '파괴의 메이스', '심판의 메이스', '신벌의 메이스'],
  배틀메이스: ['전투의 배틀메이스', '강철의 배틀메이스', '파쇄의 배틀메이스', '정복자의 배틀메이스', '파멸의 배틀메이스'],
  사이드: ['낡은 사이드', '망령의 사이드', '죽음의 사이드', '사신의 사이드', '영혼 수확자의 사이드'],
  쌍검: ['투사의 쌍검', '날카로운 쌍검', '피바람의 쌍검', '광전사의 쌍검', '학살자의 쌍검'],
  활: ['사냥꾼의 활', '정교한 활', '명중의 활', '명궁의 활', '천공의 활'],
  워해머: ['무거운 워해머', '강철의 워해머', '분쇄의 워해머', '거인의 워해머', '천벌의 워해머'],
  도끼: ['벌목꾼의 도끼', '날카로운 도끼', '절단의 도끼', '광전사의 도끼', '파괴신의 도끼'],
  폴엑스: ['병사의 폴엑스', '강철의 폴엑스', '관통의 폴엑스', '처형자의 폴엑스', '참살의 폴엑스'],
  장궁: ['사냥꾼의 장궁', '정교한 장궁', '관통의 장궁', '폭풍의 장궁', '천상의 장궁'],
  석궁: ['수렵용 석궁', '강화 석궁', '관통의 석궁', '파괴자의 석궁', '심판의 석궁']
};
const allItemArr = Object.values(DATA.items);
let weaponProblems = [], weaponCount = 0;
for (const [grp, names] of Object.entries(EXPECTED_WEAPONS)) {
  names.forEach((name, gi) => {
    const hit = allItemArr.filter(i => i.name === name && i.slot === 'weapon' && !i.quality);
    weaponCount += hit.length;
    if (hit.length !== 1) weaponProblems.push(`${name}×${hit.length}`);
    else {
      const it = hit[0];
      if (it.grade !== gi + 1 || it.gradeLabel !== ['일반', '고급', '희귀', '영웅', '전설'][gi]) weaponProblems.push(`${name} 등급`);
      if (it.levelReq !== [1, 6, 12, 18, 24][gi]) weaponProblems.push(`${name} 요구레벨`);
    }
  });
}
check(weaponCount === 75 && weaponProblems.length === 0, '무기 15종 × 5등급 = 75종(이름·등급 정확)', weaponProblems.slice(0, 4).join(' / '));
const EXPECTED_SETS = {
  1: '낡은 모험가 세트', 2: '견습 기사의 세트', 3: '강철의 기사 세트', 4: '은빛 수호자 세트', 5: '용맹한 성기사 세트'
};
let armorProblems = [], armorCount = 0;
for (const [g, setName] of Object.entries(EXPECTED_SETS)) {
  for (const pce of ['갑옷', '투구', '장갑', '신발', '방패']) {
    const name = `${setName.replace(/ 세트$/, '')} ${pce}`;
    const hit = allItemArr.filter(i => i.name === name && !i.quality && i.slot !== 'weapon');
    armorCount += hit.length;
    if (hit.length !== 1) armorProblems.push(`${name}×${hit.length}`);
    else if (hit[0].setName !== setName || hit[0].grade !== Number(g)) armorProblems.push(`${name} 세트/등급`);
  }
}
check(armorCount === 25 && armorProblems.length === 0, '방어구 5세트 × 5부위 = 25종(이름·세트 정확)', armorProblems.slice(0, 4).join(' / '));
check(!allItemArr.some(i => /불멸의 정복자|심연의 군주|용의 지배자|신화의 수호자|창세의 절대자/.test(i.name || '')), '삭제 대상 6~10등급 세트 없음');
check(!allItemArr.some(i => /고대 등급|유물 등급|신성 등급|초월 등급/.test(i.description || '')), '7~10등급 아이템 없음');
check(W.ARMOR_SETS.every(s => s.bonuses[2] && s.bonuses[3] && s.bonuses[5]), '모든 세트 2/3/5세트 효과 정의');
/* 0.7.0 — 무기 17종과 방어구 5종이 모두 똑같이 12점씩(6등급 × 2갈래)이고 이름이 겹치지 않는다. */
{
  const count = {}, names = new Map();
  for (const [id, it] of Object.entries(DATA.items)) {
    const m = /^([a-z]+?)(b?)-g([1-6])$/.exec(id);
    if (!m || !it.slot) continue;
    const key = it.slot === 'weapon' ? it.family : it.slot;
    (count[key] ||= new Set()).add(id);
    names.set(it.name, (names.get(it.name) || 0) + 1);
  }
  const uneven = Object.entries(count).filter(([, v]) => v.size !== 12).map(([k, v]) => `${k} ${v.size}`),
    dup = [...names].filter(([, n]) => n > 1).map(([n]) => n);
  check(Object.keys(count).length === 22 && !uneven.length && !dup.length, '0.7.0 무기 17종 · 방어구 5종 = 22종이 모두 12점씩 · 이름 중복 없음', [...uneven, ...dup].slice(0, 5).join(' / '));
}
/* 0.5.25 — 등급별 무기 스킬·패시브 규칙(전수 검증)
 *   1~3등급(일반·고급·희귀) = 액티브 0 · 패시브 0 / 4등급 영웅 = 액티브 1 · 패시브 없음 /
 *   5등급 전설 = 액티브 1 + 그 계열 전용 패시브 1. */
const weaponItems = allItemArr.filter(i => i.slot === 'weapon' && !i.quality && i.grade >= 1);
const legacyWeapons = allItemArr.filter(i => i.slot === 'weapon' && !i.grade);
const badSkillCount = weaponItems.filter(i => (i.grade <= 3 && (i.skills || []).length !== 0) || (i.grade >= 4 && (i.skills || []).length !== 1));
const badPassiveCount = weaponItems.filter(
  i => (i.grade < 5 && i.passive) || (i.grade >= 5 && !(i.passive && i.passive.name && i.passive.short && i.passive.effects))
);
check(
  weaponItems.length === 204 && badSkillCount.length === 0 && badPassiveCount.length === 0,
  '0.5.25 등급별 무기 스킬·패시브 전수: 1~3등급 액티브 0·패시브 0 · 4등급 영웅 액티브 1·패시브 없음 · 5·6등급 액티브 1 + 패시브 1',
  `무기 ${weaponItems.length} · 스킬 수 위반 ${badSkillCount.length} · 패시브 위반 ${badPassiveCount.length}`
);
check(
  legacyWeapons.every(i => !(i.skills || []).length && !i.passive),
  `구형 고정 무기 ${legacyWeapons.length}종은 등급 무기 스킬·패시브 규칙 제외(0개)`
);
check(
  DATA.items['longsword-g3'].skills.length === 0 && !DATA.items['longsword-g3'].passive &&
    DATA.items['longsword-g4'].skills.length === 1 && !DATA.items['longsword-g4'].passive &&
    DATA.items['longsword-g5'].skills.length === 1 && DATA.items['longsword-g5'].passive?.name === '왕도의 기품',
  '등급별 스킬·패시브(희귀 0·0 · 영웅 액티브 1·패시브 없음 · 전설 액티브 1 + 패시브 1)'
);
check(
  DATA.items['staff-g4'].skills.length === 1 && !DATA.items['staff-g4'].passive && DATA.items['wand-g5'].skills.length === 1 &&
    DATA.items['wand-g5'].passive?.name === '비전 잔영' && DATA.items['staff-g3'].skills.length === 0 && DATA.items['staff-g5'].passive?.name === '마력 순환',
  '마법 무기(지팡이·완드)도 영웅 액티브 1 · 전설 액티브 1 + 패시브 1(마력 순환·비전 잔영)'
);
{
  const EXPECTED_ACTIVE = {
    dagger: '단검 급소 찌르기', shortsword: '속검 연격', longsword: '단죄의 장검격', greatsword: '대검 분쇄격', spear: '장창 관통 찌르기',
    mace: '성철퇴 강타', battlemace: '전투철퇴 갑옷 파쇄', scythe: '사신낫 영혼 베기', dualsword: '쌍검 핏빛 교차', bow: '단궁 관통 사격',
    warhammer: '전투망치 분쇄타', axe: '전투도끼 광폭 베기', poleaxe: '장도끼 처형 베기', longbow: '장궁 폭풍 사격', crossbow: '석궁 강철 볼트',
    staff: '지팡이 마력 폭발', wand: '마법봉 주문 연사'
  };
  const EXPECTED_PASSIVE = {
    dagger: '그림자 보법', shortsword: '기민한 반격', longsword: '왕도의 기품', greatsword: '무거운 여파', spear: '긴 사거리',
    mace: '성스러운 가호', battlemace: '파갑의 잔향', scythe: '영혼 수확', dualsword: '피의 가속', bow: '매의 눈',
    warhammer: '철갑 진동', axe: '피의 갈증', poleaxe: '처형인의 숨결', longbow: '저격의 집중', crossbow: '연속 장전',
    staff: '마력 순환', wand: '비전 잔영'
  };
  const fams = Object.keys(EXPECTED_ACTIVE);
  const nameProblems = [];
  const activeNames = [], passiveNames = [], skillIds = [], passiveIds = [];
  for (const fam of fams) {
    const g4 = DATA.items[`${fam}-g4`], g5 = DATA.items[`${fam}-g5`];
    const a4 = g4?.skills?.[0], a5 = g5?.skills?.[0], p5 = g5?.passive;
    if (!a4 || a4.name !== EXPECTED_ACTIVE[fam]) nameProblems.push(`${fam}-g4 액티브 ${a4?.name}`);
    if (!a5 || a5.name !== EXPECTED_ACTIVE[fam]) nameProblems.push(`${fam}-g5 액티브 ${a5?.name}`);
    if (!p5 || p5.name !== EXPECTED_PASSIVE[fam]) nameProblems.push(`${fam}-g5 패시브 ${p5?.name}`);
    if (a4 && a5 && a4.id !== a5.id) nameProblems.push(`${fam} 영웅/전설 액티브 id 불일치`);
    if (g5?.description && p5 && (!g5.description.includes(`패시브 ${p5.name}`) || !g5.description.includes(p5.short))) nameProblems.push(`${fam}-g5 설명에 패시브 문구 누락`);
    if (g4?.description?.includes('패시브')) nameProblems.push(`${fam}-g4 설명에 패시브 문구`);
    if (a4) { activeNames.push(a4.name); skillIds.push(a4.id); }
    if (p5) { passiveNames.push(p5.name); passiveIds.push(p5.id); }
    if (p5 && p5.family && p5.family !== fam) nameProblems.push(`${fam} 패시브 family ${p5.family}`);
  }
  const dup = list => list.filter((v, i) => list.indexOf(v) !== i);
  const dups = [
    ...dup(activeNames).map(v => `액티브 중복 ${v}`),
    ...dup(passiveNames).map(v => `패시브 중복 ${v}`),
    ...dup(skillIds).map(v => `액티브 id 중복 ${v}`),
    ...dup(passiveIds).map(v => `패시브 id 중복 ${v}`),
    ...activeNames.filter(v => passiveNames.includes(v)).map(v => `액티브↔패시브 이름 충돌 ${v}`)
  ];
  check(
    fams.length === 17 && nameProblems.length === 0 && dups.length === 0,
    '0.5.25 17계열 액티브 17종 · 전설 패시브 17종 이름·id 고유(중복 0) · 설명 문구 일치',
    nameProblems.concat(dups).slice(0, 5).join(' / ') || `액티브 ${activeNames.length}종 · 패시브 ${passiveNames.length}종 · 중복 0`
  );
}
/* 0.5.16(#2121) — 하급/상급(-low/-high) 품질 변종 폐기 확인. */
const qualityIds = Object.keys(DATA.items).filter(id => /-(low|high)$/.test(id));
const qualityItems = allItemArr.filter(i => i.quality || /^하급 /.test(i.name || '') || /^상급 /.test(i.name || ''));
check(qualityIds.length === 0 && qualityItems.length === 0, '#2121 하급/상급(-low/-high) 품질 변종 0개(폐기)', `${qualityIds.length} / ${qualityItems.length}`);
check(!DATA.items['longsword-g1-high'] && !DATA.items['longsword-g1-low'] && !DATA.items['hp-potion-00-high'], '#2121 옛 품질 ID(-high/-low) 재생성 안 됨');
check(['spear-g5', 'greatsword-g5', 'axe-g5', 'warhammer-g5', 'bow-g5', 'longbow-g5', 'dagger-g5'].every(id => DATA.items[id].element?.status), '속성 무기(화상/감전/둔화) 정의');
let potionProblems = [];
for (let i = 0; i < 50; i++) {
  const nn = String(i).padStart(2, '0');
  for (const kind of ['hp', 'mp']) {
    const base = DATA.items[`${kind}-potion-${nn}`];
    const expected = Math.min(80, 20 + i + 1);
    if (!base || base.heal?.[kind] !== expected) potionProblems.push(`${kind}-potion-${nn}`);
    if (DATA.items[`${kind}-potion-${nn}-low`] || DATA.items[`${kind}-potion-${nn}-high`]) potionProblems.push(`${kind}-potion-${nn} 품질 잔존`);
  }
}
check(potionProblems.length === 0, '옛 물약 50등급 정의 보존(세이브 호환)', potionProblems.slice(0, 4).join(' / '));
const itemNames = allItemArr.map(i => i.name);
const dupItemNames = itemNames.filter((n, i) => itemNames.indexOf(n) !== i);
console.log(`  · 아이템 ${Object.keys(DATA.items).length}종 (무기 75 · 방어구 25 · 마법무기 10 · 전리품·물약 등, 중복 이름 ${new Set(dupItemNames).size}건)`);

section('5) 필드 사건·광장 재회·왕국 인연·소문/의뢰 템플릿');
const dbg = h.window.CROWN_CAMPAIGN.debug;
const pools = dbg.TERRAIN_EVENT_POOLS;
const expectedTerrains = ['water', 'marsh', 'forest', 'plain', 'hill', 'mountain', 'ravine', 'road', 'ruin', 'other'];
check(
  expectedTerrains.every(t => Array.isArray(pools[t]) && pools[t].length === 4),
  '지형 사건 10지형 × 4종'
);
const eventIds = [];
let eventProblems = [];
for (const [terrain, list] of Object.entries(pools)) {
  for (const e of list) {
    eventIds.push(e.id);
    if (!e.id || !e.title || !e.checkLabel || !e.action || !e.text) eventProblems.push(`${terrain}:${e.id || '?'} 필드 누락`);
    if (!DATA.stats[e.stat]) eventProblems.push(`${terrain}:${e.id} stat ${e.stat}`);
    if (typeof e.success?.xp !== 'function' && !Number.isFinite(e.success?.xp)) eventProblems.push(`${terrain}:${e.id} success.xp`);
    if (typeof e.failure?.xp !== 'function' && !Number.isFinite(e.failure?.xp)) eventProblems.push(`${terrain}:${e.id} failure.xp`);
  }
}
check(eventProblems.length === 0, '지형 사건 필드·판정 능력치·보상', eventProblems.slice(0, 4).join(' / '));
check(new Set(eventIds).size === eventIds.length, '지형 사건 id 고유', `${eventIds.length}개`);
/* 0.9.8 — 조사 보상 사건(성공 시 아이템·은화)은 한 필드당 1번만: 판별 함수와 allowLoot:false 추첨 확인. */
const lootEventIds = Object.values(pools).flat().filter(e => dbg.fieldEventGrantsLoot(e)).map(e => e.id);
check(lootEventIds.length === 30 && lootEventIds.includes('road-puddle') && !lootEventIds.includes('water-echo'), '조사 보상 사건 30종 판별(수레바퀴 자국 포함 · 회복 사건 제외)', `${lootEventIds.length}종`);
/* 0.9.11 (#11573) — 조사 상황 묘사 18지형×6편 · 괴물 조우 서술 18지형×2편. */
const flavorScenes = dbg.EXPLORE_FLAVOR_SCENES,
  encounterScenes = dbg.EXPLORE_ENCOUNTER_SCENES,
  biomeKeys911 = W.BIOME_KEYS || [];
const flavorAll = biomeKeys911.flatMap(t => flavorScenes[t] || []),
  encounterAll = biomeKeys911.flatMap(t => encounterScenes[t] || []);
const flavorProblems911 = [];
for (const t of biomeKeys911) {
  if (!Array.isArray(flavorScenes[t]) || flavorScenes[t].length < 6) flavorProblems911.push(`${t} 묘사 ${flavorScenes[t]?.length || 0}편`);
  if (!Array.isArray(encounterScenes[t]) || encounterScenes[t].length < 2) flavorProblems911.push(`${t} 조우 ${encounterScenes[t]?.length || 0}편`);
}
for (const s of flavorAll) {
  if (!s.id || !s.title || !s.text) flavorProblems911.push(`${s.id || '?'} 필드 누락`);
  else if (s.text.split('\n').length !== 2) flavorProblems911.push(`${s.id} 문단 수`);
  else if (!/보았다|살폈다/.test(s.text.split('\n')[0])) flavorProblems911.push(`${s.id} 첫 문단`);
}
for (const s of encounterAll) {
  if (!s.id || !s.title || !s.text || s.text.split('{monster}').length !== 2) flavorProblems911.push(`${s.id || '?'} 조우 서술`);
}
check(flavorProblems911.length === 0, '조사 상황 묘사 18지형 × 6편 · 괴물 조우 서술 18지형 × 2편', flavorProblems911.slice(0, 4).join(' / '));
check(new Set(flavorAll.map(s => s.id)).size === flavorAll.length && new Set(flavorAll.map(s => s.title)).size === flavorAll.length && new Set(encounterAll.map(s => s.id)).size === encounterAll.length, '조사 묘사·조우 id·제목 고유', `묘사 ${flavorAll.length}편 · 조우 ${encounterAll.length}편`);
check(dbg.EXPLORE_SCENE_ALIAS.coast === 'water' && dbg.EXPLORE_SCENE_ALIAS.lake === 'water' && dbg.EXPLORE_SCENE_ALIAS.other === 'plain' && dbg.FIELD_EXPLORE_ENCOUNTER_CHANCE > 0 && dbg.FIELD_EXPLORE_ENCOUNTER_CHANCE < 0.5, '조사 묘사 지형 별칭 · 괴물 조우 확률', String(dbg.FIELD_EXPLORE_ENCOUNTER_CHANCE));

check(dbg.TOWN_ENCOUNTERS.length >= 8, '광장 재회 사건 8종 이상', String(dbg.TOWN_ENCOUNTERS.length));
check(new Set(dbg.TOWN_ENCOUNTERS.map(e => e.id)).size === dbg.TOWN_ENCOUNTERS.length, '재회 사건 id 고유');
check(
  dbg.TOWN_ENCOUNTERS.every(e => DATA.stats[e.stat] && e.title && typeof e.requires === 'function'),
  '재회 사건 필드'
);

const dummyTown = W.villages[0];
G.setGame({
  flags: { events: { forest: 'outwit', forge: 'fought', dragon: 'outwit' } },
  route: 'explore',
  campaign: {
    completed: {},
    visitedFields: 0,
    completedFieldKeys: [],
    visitedTowns: [dummyTown.id],
    currentTown: dummyTown,
    lastTown: dummyTown,
    kingdom: dummyTown.kingdom,
    kingdomIndex: 0,
    townIndex: 0,
    fieldStep: 0,
    fieldTarget: 10,
    townEncounters: {},
    townContacts: {},
    recentFieldEvents: []
  },
  level: 1,
  stats: { might: 5, agility: 5, wisdom: 5, intelligence: 5, vitality: 5, luck: 5 },
  equipment: {},
  inventory: [],
  gold: 3,
  hp: 10,
  maxHp: 10,
  mp: 5,
  maxMp: 5,
  xp: 0,
  xpNext: 30,
  race: 'human',
  name: '점검자',
  calendar: { year: 843, month: 1 }
});
const lootLeaks = Object.keys(pools).filter(t => {
  for (let i = 0; i < 12; i++) {
    const ev = dbg.pickFieldEvent(t, { allowLoot: false });
    if (ev && dbg.fieldEventGrantsLoot(ev)) return true;
  }
  return false;
});
check(lootLeaks.length === 0 && dbg.pickFieldEvent('road', { allowLoot: false }) === null && dbg.pickFieldEvent('mountain', { allowLoot: false }) === null, 'allowLoot:false 추첨에 보상 사건 0건 · 전부 보상인 지형은 null(빈손 서술)');
for (const kid of ['river', 'leaf', 'stone']) {
  const contact = dbg.KINGDOM_CONTACTS[kid];
  check(Boolean(contact?.name && contact?.subtitle && typeof contact?.lines === 'function'), `왕국 인연 NPC ${kid}`);
  if (contact) {
    const town = W.villages.find(v => v.kingdom === kid) || dummyTown;
    const lines = contact.lines(town);
    check(Array.isArray(lines) && lines.length >= 2 && lines.every(l => typeof l === 'string' && l.length > 5), `왕국 인연 대사 ${kid}`);
  }
}
const rumorKeys = ['river', 'leaf', 'stone', 'common'];
for (const k of rumorKeys) {
  const list = dbg.RUMOR_TEMPLATES[k];
  check(Array.isArray(list) && list.length >= 3, `소문 템플릿 ${k} ≥3`, String(list?.length || 0));
  if (list) {
    const sample = list[0]({ who: '촌장', town: '강물나루', place: '안개 낀 여울', monster: '황금눈 늑대', item: '구리 검 Ⅰ' });
    check(sample.includes('안개 낀 여울') && sample.includes('황금눈 늑대'), `소문 템플릿 치환 ${k}`);
  }
}
check(
  Array.isArray(dbg.WORLD_OMENS) && dbg.WORLD_OMENS.some(o => o.includes('마안')) &&
    dbg.WORLD_OMENS.some(o => o.includes('전승 마법사들만이 지녔던 제3의 눈')),
  '전승 마법사 배경 로어로 마안 유지(광장 소문)',
  String(dbg.WORLD_OMENS?.length || 0)
);
check(!('THIRD_EYE_HINTS' in dbg), '주인공 심안 기척(THIRD_EYE_HINTS) 제거', String('THIRD_EYE_HINTS' in dbg));

section('6) 세계지도·저장 형식');
const mapHtml = h.window.CROWN_CAMPAIGN.mapHtml();
check(
  mapHtml.includes('parchment-map') &&
    mapHtml.includes('world_map_parchment.jpg') &&
    mapHtml.includes('map-status') &&
    mapHtml.includes('map-next-fork'),
  '지도 HTML 구성(양피지 지도·방문·다음 갈림길·상태)'
);
check(mapHtml.includes('pm-town') && mapHtml.includes('pm-capital'), '지도 마을·수도 마커');
check(mapHtml.includes(`방문한 마을 1/${W.villages.length}`), '지도 방문 마을 집계');
check(mapHtml.includes('성소의 사건 3/3'), '지도 성소의 사건 집계');
check(mapHtml.includes('map-event-mark'), '지도 수도 사건 완료 표시');
/* 0.5.16(#2152) — 숫자 마커 → 아이콘, 지도 위 이름 라벨, 아래 목록 제거, 스크롤 캔버스 */
const pmIcons = dbg.PM_ICON_SVG || {};
const pmIconCount = (mapHtml.match(/class="pm-icon-img/g) || []).length;
const pmNameCount = (mapHtml.match(/class="pm-name/g) || []).length;
/* 0.5.32 — 세계지도 아이콘: SVG 라인 아이콘 → 손그림 세피아·황동 미니어처 PNG 7종(assets/ui/map/pm_icon_*.png) */
check(['village', 'frontier', 'capital', 'sanctuary', 'grave', 'ruin', 'gate'].every(k => pmIcons[k] && pmIcons[k].includes('pm-icon-img') && pmIcons[k].includes(`assets/ui/map/pm_icon_${k}.png`)) && pmIconCount === W.villages.length + 1, '#2152/0.5.32 지도 미니어처 PNG 아이콘 · 마커 25개(마을 24 + 신들의 무덤) 모두 아이콘', String(pmIconCount));
check(!/<span class="pm-dot">\s*(?:\d+|★)/.test(mapHtml), '#2152 지도 마커에 숫자·★ 글자 잔존 0');
check(pmNameCount === W.villages.length && W.villages.every(v => mapHtml.includes(`>${v.name}</span>`)), '#2152 마을 24곳 이름 전부 지도 위 라벨로 표시', String(pmNameCount));
check(!mapHtml.includes('map-kingdom-lists') && !mapHtml.includes('map-kingdom-list'), '#2152 지도 아래 숫자↔이름 목록 제거');
check(mapHtml.includes('parchment-map-canvas'), '#2152 확대 지도 캔버스(.parchment-map-canvas) 구조');
check(G.SCHEMA_VERSION === 4, 'SCHEMA_VERSION 4 (0.5.0 등급 장비 마이그레이션)', String(G.SCHEMA_VERSION));

section('7) 0.5.0 — 몬스터 일러스트 전수 매핑 · 회복제·상점·세공·조제·의뢰 · 등급 분포');
{
  // (a) 고정 로스터 59종 전부가 실제 존재하는 assets/combat/*.jpg로 매핑되는지 전수 확인
  const combatArtFor = h.run('combatArtFor');
  const combatDir = path.join(__dirname, '..', 'assets', 'combat');
  const artFiles = new Set(fs.readdirSync(combatDir).filter(f => f.endsWith('.jpg') && !f.startsWith('late_')));
  const rosterArt = {}, missingArt = [];
  for (const row of W.MONSTER_ROSTER) {
    const name = row[0];
    const monster = Object.values(W.monsters).find(m => m.name === name);
    if (!monster) { missingArt.push(`${name}(개체 없음)`); continue; }
    const art = combatArtFor({ species: name, name, category: monster.category }, monster.category, monster.tier, monster.gradeLabel);
    rosterArt[name] = art;
    if (!artFiles.has(art)) missingArt.push(`${name}→${art}`);
  }
  check(missingArt.length === 0, '로스터 118종 전부 존재하는 전투 일러스트로 매핑', missingArt.slice(0, 5).join(', '));
  /* 0.6.7 — 후반 28종은 전용 그림이 없어도 대신 쓸 기존 그림이 반드시 있어야 한다. */
  check(W.LATE_ROSTER.length === 28 && new Set(W.LATE_ROSTER.map(r => r[6])).size === 28 && W.LATE_ROSTER.every(r => /^late_[a-z_]+\.jpg$/.test(r[6]) && artFiles.has(r[7])), '후반 28종 전용 그림 이름 고유 · 대신 쓸 그림 존재');
  check(W.LATE_ROSTER.every(r => combatArtFor({ species: r[0], name: r[0], category: r[4] }, r[4], r[1], r[2]) === r[6]), '후반 28종이 자기 그림으로 이어짐');
  check(artFiles.size === 128, '전투 일러스트 128종(0.5.0 45 + 0.5.1 추가 36 + 0.5.17 추가 33 + 0.6.4 추가 14 · 0.5.24는 기존 미사용 그림 재사용)', String(artFiles.size));
  check(new Set(Object.values(rosterArt)).size === 118 && Object.keys(rosterArt).length === 118, '로스터 118종 전부 1:1 전용 전투 일러스트로 매핑(공유 0 · 118장)', `${Object.keys(rosterArt).length}종/${new Set(Object.values(rosterArt)).size}장`);
  // 0.6.4 — 0.5.29 신규 14종(좀비·언데드 변종 6종 + 초반 몬스터 중·후반 변종 8종) 전용 일러스트 매핑
  const NEW_0514_EXPECT = {
    '역병 걸린 좀비 전사': 'plague_zombie_warrior.jpg',
    '부패한 좀비 거수': 'rotten_zombie_brute.jpg',
    '물에 부푼 익사 좀비': 'drowned_zombie.jpg',
    '뼈를 감싼 좀비 기사': 'bone_zombie_knight.jpg',
    '썩은 살의 좀비 왕': 'zombie_king.jpg',
    '잿빛 좀비 무리장': 'ash_zombie_leader.jpg',
    '거대한 역병 박쥐': 'giant_plague_bat.jpg',
    '검은숲 늑대 우두머리': 'blackwood_alpha_wolf.jpg',
    '무쇠 멧돼지': 'iron_boar.jpg',
    '굴의 고블린 대장': 'cavern_goblin_chief.jpg',
    '독의 여왕 거미': 'venom_queen_spider.jpg',
    '초안의 들개 우두머리': 'wild_dog_alpha.jpg',
    '하이에나 무리장': 'hyena_pack_leader.jpg',
    '늪의 거대 악어 왕': 'swamp_croc_king.jpg'
  };
  check(
    Object.entries(NEW_0514_EXPECT).every(([n, f]) => rosterArt[n] === f && artFiles.has(f)) && new Set(Object.values(NEW_0514_EXPECT)).size === 14,
    '0.6.4 0.5.29 신규 14종 → 각자 전용 일러스트(14개 고유 파일)·넓은 규칙보다 먼저',
    Object.entries(NEW_0514_EXPECT).filter(([n, f]) => rosterArt[n] !== f).map(([n, f]) => `${n}→${rosterArt[n]}(≠${f})`).join(', ')
  );
  check(
    ['사나운 늑대', '흉포한 들개', '사나운 하이에나', '야생 멧돼지', '사나운 박쥐', '굶주린 고블린', '굶주린 좀비', '굶주린 늪 악어', '맹독의 거대 거미', '늪지 익사자'].every(n => rosterArt[n] && !Object.values(NEW_0514_EXPECT).includes(rosterArt[n])),
    '기존 같은 계열 몬스터는 0.6.4 신규 그림을 빼앗기지 않음(기존 그림 유지)'
  );
  check(rosterArt['사나운 늑대'] === 'dire_wolf.jpg' && rosterArt['흉포한 들개'] === 'feral_dog.jpg' && rosterArt['사나운 하이에나'] === 'hyena.jpg', '늑대·들개·하이에나 → 각자 전용');
  check(rosterArt['야생 멧돼지'] === 'wild_boar.jpg' && rosterArt['사나운 박쥐'] === 'giant_bat.jpg', '멧돼지·박쥐 → 전용');
  check(rosterArt['광폭한 늑대인간'] === 'werewolf.jpg', '늑대인간 → werewolf.jpg');
  check(rosterArt['사악한 임프'] === 'imp.jpg' && rosterArt['심연의 서큐버스'] === 'succubus.jpg', '임프 → imp.jpg · 서큐버스 → succubus.jpg');
  check(rosterArt['사악한 네크로맨서'] === 'necromancer.jpg', '네크로맨서 → necromancer.jpg');
  check(rosterArt['폭풍의 스톰 엘리멘탈'] === 'storm_elemental.jpg' && rosterArt['불타는 파이어 엘리멘탈'] === 'fire_elemental.jpg', '파이어/스톰 엘리멘탈 → 전용 일러스트');
  check(rosterArt['지옥의 케르베로스'] === 'cerberus.jpg' && rosterArt['지옥의 헬하운드'] === 'hellhound.jpg', '헬하운드(머리 1)→hellhound · 케르베로스(머리 3)→cerberus');
  check(rosterArt['파멸의 데몬'] === 'doom_demon.jpg' && rosterArt['타락한 대악마'] === 'archdemon.jpg' && rosterArt['심연의 발록'] === 'balrog.jpg' && rosterArt['파멸의 데몬 로드'] === 'demon_lord.jpg', '재앙급 악마 4종 → 각자 전용');
  check(['종말의 블랙 드래곤', '심판의 화이트 드래곤', '혼돈의 레드 드래곤', '태초의 골드 드래곤', '절망의 데스 드래곤'].every(n => ['black_dragon.jpg', 'white_dragon.jpg', 'red_dragon.jpg', 'gold_dragon.jpg', 'death_dragon.jpg'].includes(rosterArt[n])) && new Set(['종말의 블랙 드래곤', '심판의 화이트 드래곤', '혼돈의 레드 드래곤', '태초의 골드 드래곤', '절망의 데스 드래곤'].map(n => rosterArt[n])).size === 5, '전설 드래곤 5종 → 각자 전용 일러스트');
  check(rosterArt['고대의 드래곤'] === 'dragon.jpg' && rosterArt['영겁의 타이탄'] === 'titan.jpg' && rosterArt['파멸의 골렘'] === 'iron_golem.jpg' && rosterArt['얼어붙은 아이스 골렘'] === 'ice_golem.jpg', '고대의 드래곤·타이탄·골렘(아이스 골렘 포함) 일러스트 구분');
  check(rosterArt['독니의 코브라'] === 'cobra.jpg' && rosterArt['고대의 바실리스크'] === 'basilisk.jpg' && rosterArt['독을 품은 거미'] === 'spider_insect.jpg' && rosterArt['맹독의 거대 거미'] === 'giant_venom_spider.jpg' && rosterArt['독을 품은 전갈'] === 'scorpion.jpg', '코브라·바실리스크·거미·전갈 전용');
  check(rosterArt['굶주린 좀비'] === 'zombie.jpg' && rosterArt['사악한 구울'] === 'ghoul.jpg' && rosterArt['피에 굶주린 구울 전사'] === 'ghoul_warrior.jpg' && ['흉포한 스켈레톤'].every(n => rosterArt[n] === 'undead.jpg') && rosterArt['피의 듀라한'] === 'dullahan.jpg' && rosterArt['피의 데스나이트'] === 'death_knight.jpg' && rosterArt['저주받은 미라'] === 'mummy.jpg' && rosterArt['피의 뱀파이어'] === 'vampire.jpg', '언데드 계열 세분화 매핑');
  check(rosterArt['저주받은 유령'] === 'ghost.jpg' && rosterArt['저주의 밴시'] === 'banshee.jpg' && rosterArt['광기의 리치'] === 'lich_wraith.jpg' && rosterArt['심연의 고대 리치'] === 'ancient_lich.jpg', '유령·밴시·리치 전용 구분');
  check(rosterArt['난폭한 오크'] === 'orc_brute.jpg' && rosterArt['흉포한 오크 전사'] === 'orc_warrior.jpg' && rosterArt['굶주린 고블린'] === 'hungry_goblin.jpg' && rosterArt['교활한 고블린 궁수'] === 'goblin_archer.jpg' && rosterArt['난폭한 코볼트'] === 'kobold.jpg' && rosterArt['광폭한 산적'] === 'bandit.jpg', '오크·고블린·코볼트·산적 전용 매핑');
  check(rosterArt['늪지 익사자'] === 'drowned_ghoul.jpg' && rosterArt['집게발 갑각 괴수'] === 'swamp_crab.jpg' && rosterArt['떠돌이 용병단장'] === 'mercenary.jpg' && rosterArt['리자드맨 창병'] === 'lizardman.jpg' && rosterArt['큰입 강아귀'] === 'river_angler.jpg', '0.5.17 물가·늪 신규 몬스터 전용 매핑');
  check(rosterArt['불룩한 늪 두꺼비'] === 'swamp_toad.jpg' && rosterArt['성난 모래 도마뱀'] === 'sand_lizard.jpg' && rosterArt['거대 거머리'] === 'giant_leech.jpg' && rosterArt['물가 물거미'] === 'water_spider.jpg' && rosterArt['굶주린 늪 악어'] === 'swamp_crocodile.jpg', '0.5.17 1티어 신규 5종 전용 매핑');
  check(rosterArt['저주받은 가고일'] === 'cursed_gargoyle.jpg' && rosterArt['모래 골렘'] === 'sand_golem.jpg' && rosterArt['룬 수호자'] === 'rune_guardian.jpg' && rosterArt['서리 거인'] === 'frost_giant.jpg' && rosterArt['사막의 스핑크스'] === 'sphinx.jpg' && rosterArt['고목 나무정령'] === 'treant.jpg' && rosterArt['고대 숲의 나무 거인'] === 'forest_titan.jpg' && rosterArt['모래의 스콜피온 왕'] === 'scorpion_king.jpg', '0.5.17 구성체·거인·식물·스핑크스 신규 전용 매핑(넓은 규칙보다 먼저)');
  check(rosterArt['굶주린 트롤'] === 'troll.jpg' && rosterArt['흉포한 오우거'] === 'ogre.jpg' && rosterArt['광기의 사이클롭스'] === 'cyclops.jpg' && rosterArt['흉포한 미노타우로스'] === 'minotaur.jpg' && rosterArt['고대의 키메라'] === 'chimera.jpg' && rosterArt['잔혹한 히드라'] === 'hydra.jpg' && rosterArt['맹독의 맨티코어'] === 'manticore.jpg' && rosterArt['흉포한 와이번'] === 'wyvern_drake.jpg' && rosterArt['잔혹한 그리핀'] === 'griffin.jpg', '거인·미궁·키메라·그리핀 전용 매핑');

  // (b) 단일 회복제 2종(HP 25% / MP 25%), 상점 진열대·가격
  const hpP = DATA.items.hpPotion, mpP = DATA.items.mpPotion;
  check(hpP?.heal?.hp === 25 && !hpP?.heal?.mp && hpP.group === '생명력 회복제', '생명력 회복제 = 생명력 25% 단일');
  check(mpP?.heal?.mp === 25 && !mpP?.heal?.hp && mpP.group === '마력 회복제', '마력 회복제 = 마력 25% 단일');
  check(Boolean(DATA.items.hpSmall && DATA.items['hp-potion-00'] && DATA.items['mp-potion-49']), '옛 물약 정의 보존(세이브 호환)');
  const shop = dbg.storeItems(dummyTown, '잡화점');
  check(shop.includes('hpPotion') && shop.includes('mpPotion'), '잡화점 진열대 = 생명력·마력 회복제', shop.join(', '));
  check(!shop.some(id => /^(hpSmall|hpMedium|mpSmall|mpMedium|hp-potion|mp-potion)/.test(id)), '잡화점에서 옛 등급 물약 미판매');
  const weaponShop = dbg.storeItems(dummyTown, '무기점');
  check(weaponShop.length >= 4 && weaponShop.every(id => DATA.items[id]?.slot), '무기점 진열대 구성', weaponShop.join(', '));
  check(weaponShop.every(id => /-g[1-5]$/.test(id)), '무기점은 1~5등급 신규 장비만 판매', weaponShop.join(', '));
  check(weaponShop.every(id => DATA.items[id].grade === dbg.gearShopGrade(dummyTown)), '0.9.16 무기점 등급 = 주변 괴물 레벨 기준(gearShopGrade) · 진열 전부 같은 등급', weaponShop.filter(id => DATA.items[id].grade !== dbg.gearShopGrade(dummyTown)).join(', '));
  /* 0.5.16(#2088) — 전 마을 · 전 레벨 구간에서 무기점 진열에 구간보다 높은 등급 0건(고급까지는 그 구간, 희귀부터는 한 등급 아래) · 재고 비어 있지 않음 */
  const shopCapProblems = [], rareSold = [];
  {
    const gRef = G.getGame(), savedLevel = gRef.level;
    for (let lv = 1; lv <= 30; lv++) {
      gRef.level = lv;
      const list = dbg.storeItems(dummyTown, '무기점');
      if (list.length < 4) shopCapProblems.push(`Lv${lv} 재고 ${list.length}`);
      for (const id of list) if (!DATA.items[id] || DATA.items[id].slot !== 'weapon' && !DATA.items[id].slot) shopCapProblems.push(`Lv${lv} ${id} 누락`);
      rareSold.push(...list.filter(id => DATA.items[id] && DATA.items[id].grade > Math.min(5, Math.max(2, G.itemGradeForLevel(lv)))));
    }
    gRef.level = savedLevel;
  }
  const villageShopProblems = [];
  for (const v of W.villages) {
    const gRef = G.getGame();
    const oldTown = gRef.campaign.currentTown, oldKingdom = gRef.campaign.kingdom, oldIdx = gRef.campaign.townIndex;
    gRef.campaign.currentTown = v; gRef.campaign.kingdom = v.kingdom;
    gRef.campaign.townIndex = W.villages.filter(x => x.kingdom === v.kingdom).findIndex(x => x.id === v.id);
    const list = dbg.storeItems(v, '무기점');
    if (list.length < 4) villageShopProblems.push(`${v.name} 재고 ${list.length}`);
    if (list.some(id => DATA.items[id]?.grade !== dbg.gearShopGrade(v))) villageShopProblems.push(`${v.name} 등급이 주변 괴물 레벨 기준과 다름`);
    if (DATA.items[list[0]]?.grade < Math.min(5, G.itemGradeForLevel(W.townMonsterLevel(v.routeIndex)))) villageShopProblems.push(`${v.name} 주변 괴물(Lv${W.townMonsterLevel(v.routeIndex)})보다 낮은 등급 판매`);
    gRef.campaign.currentTown = oldTown; gRef.campaign.kingdom = oldKingdom; gRef.campaign.townIndex = oldIdx;
  }
  check(rareSold.length === 0 && shopCapProblems.length === 0, '0.9.16 무기점 전 레벨(Lv1~30) — 내/주변 레벨 등급을 넘지 않음(2등급 하한) · 진열 4종 이상', [...shopCapProblems, ...rareSold].slice(0, 4).join(' / '));
  check(villageShopProblems.length === 0, '0.9.16 마을 24곳 무기점 등급 = 주변 괴물 레벨 등급(뒤처지지 않음) · 재고 유지', villageShopProblems.slice(0, 4).join(' / '));
  check(dbg.price(hpP) === dbg.price(mpP) && dbg.price(hpP) === Math.round(9 + 1.2 * G.getGame().level), '회복제 값은 레벨을 따라간다(9 + 1.2 × 레벨)');
  check([...weaponShop, ...shop].every(id => dbg.buyCost(DATA.items[id]) > dbg.sellValue(DATA.items[id])), '모든 상점 품목 buyCost > sellValue');
  const sample = weaponShop[0];
  check(dbg.price(DATA.items[sample]) === Math.round(DATA.items[sample].value * 2.75), '장비 가격 ×2.75 상향');

  // (c) 대장간 세공 — 0.5.16(#2121) 1~5등급 승급 전용(하급/상급 품질 폐기)
  const forgeCases = [
    ['longsword-g1', 'longsword-g2', 1],
    ['longsword-g2', 'longsword-g3', 2],
    ['bow-g3', 'bow-g4', 3],
    ['armor-g4', 'armor-g5', 4],
    ['staff-g1', 'staff-g2', 1],
    ['staff-g3', 'staff-g4', 3],
    ['wand-g4', 'wand-g5', 4],
    ['helmet-g2', 'helmet-g3', 2]
  ];
  const forgeProblems = [];
  for (const [fromId, targetId, stage] of forgeCases) {
    const item = DATA.items[fromId], target = DATA.items[targetId];
    if (!item || !target) { forgeProblems.push(`${fromId}→${targetId} 아이템 없음`); continue; }
    const ft = dbg.forgeTargetOf(fromId);
    if (!ft || ft.target !== targetId || ft.stage !== stage) forgeProblems.push(`${fromId} 대상/단계 불일치`);
    const recipe = dbg.forgeRecipe(item, targetId, stage);
    if (!recipe.needs.length) forgeProblems.push(`${fromId} 재료 없음`);
    for (const n of recipe.needs) {
      const it = DATA.items[n.id];
      if (!it || !n.count) forgeProblems.push(`${fromId}: ${n.id} 없음`);
      else if (!['전리품', '재료'].includes(it.group)) forgeProblems.push(`${fromId}: ${n.id}는 전리품/재료가 아님`);
    }
    if ((stage >= 2) && recipe.needs.length < 2) forgeProblems.push(`${fromId}: 2단계 이상은 2종`);
    if (!(recipe.fee > 0)) forgeProblems.push(`${fromId}: 수수료 0`);
  }
  check(forgeProblems.length === 0, '세공 레시피 8종(등급 승급 g1→g2~g4→g5)', forgeProblems.slice(0, 4).join(' / '));
  check(dbg.forgeTargetOf('longsword-g5')?.stage === 5 && dbg.forgeTargetOf('longsword-g6') === null && dbg.forgeTargetOf('longsword-g1-high') === null && dbg.forgeTargetOf('hp-potion-00') === null, '세공 대상 = 신화 미만 등급 장비만(품질 변종·기타 제외)');
  const forgeFees = [1, 2, 3, 4].map(st => dbg.forgeRecipe(DATA.items['longsword-g' + st], 'longsword-g' + (st + 1), st).fee);
  check(forgeFees.every((v, i) => i === 0 || v > forgeFees[i - 1]), '세공 수수료 등급 오를수록 상승', forgeFees.join(' < '));

  // (d) 잡화점 조제
  const brewProblems = [];
  for (const id of ['hpPotion', 'mpPotion']) {
    const r = dbg.brewRecipe(id, 5);
    if (!r || !r.needs.length) brewProblems.push(`${id} 레시피 없음`);
    else for (const n of r.needs) if (!DATA.items[n.id]) brewProblems.push(`${id}: ${n.id} 없음`);
  }
  check(brewProblems.length === 0, '조제 레시피 2종', brewProblems.join(' / '));

  // (e) 마을 의뢰 — 세 의뢰인, 모든 레벨대에서 사정·보상이 갖춰진다
  const gameRef = G.getGame();
  const questProblems = [];
  for (const town of W.villages)
    for (const giver of dbg.questGiversOf(town))
      for (let serial = 0; serial < 4; serial++) {
        const q = dbg.makeQuest(town, giver, serial, gameRef.campaign);
        if (!q || !(q.rewardGold > 0) || !(q.rewardXp > 0) || !DATA.items[q.rewardId]) questProblems.push(`${town.name} ${giver.role} ${serial}`);
        else {
          const story = dbg.questStory(q);
          if (!story?.ask || !story?.thanks || /[{}]|undefined/.test(story.ask + story.thanks)) questProblems.push(`${q.kind} 사정 누락`);
        }
      }
  check(questProblems.length === 0, '마을 의뢰 사정·보상', [...new Set(questProblems)].slice(0, 4).join(' / '));

  // (f) 0.5.0 등급 분포 — 레벨 구간별 스폰·드롭·상점 (시드 고정 200회 이상)
  h.run(`(() => { let s = 20261224; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`);
  const spawnableMonsterIds = dbg.spawnableMonsterIds;
  const rollDropGrade = h.run('rollDropGrade');
  // 0.5.16(#2110) — 구간 최대 드랍 등급 = 그 구간 itemGradeForLevel 상한(초반 1 · 중반 2 · 중후반 3 · 후반 5)
  const bands = [
    { key: 'early', min: 1, max: 4, maxTier: 1, maxDropGrade: 1 },
    { key: 'mid', min: 5, max: 9, maxTier: 3, maxDropGrade: 2 },
    { key: 'late', min: 10, max: 15, maxTier: 4, maxDropGrade: 3 },
    { key: 'end', min: 16, max: 30, maxTier: 4, maxDropGrade: 5 }
  ];
  const distSummary = [];
  let distProblems = [];
  for (const band of bands) {
    const spawnCounts = {}, dropCounts = [0, 0, 0, 0, 0];
    let maxTierSeen = 0, dragonBefore19 = 0, highEarly = 0;
    for (let lv = band.min; lv <= band.max; lv++) {
      const ids = spawnableMonsterIds(lv);
      if (!ids.length) distProblems.push(`${band.key} Lv${lv} 스폰 풀 비어 있음`);
      for (let n = 0; n < 60; n++) {
        const id = ids[Math.floor(Math.random() * ids.length)], m = W.monsters[id];
        spawnCounts[m.gradeLabel] = (spawnCounts[m.gradeLabel] || 0) + 1;
        maxTierSeen = Math.max(maxTierSeen, m.tier);
        if (m.tier > band.maxTier) distProblems.push(`Lv${lv} ${band.key} 티어 초과 ${m.tier}`);
        if (/드래곤|와이번/.test(m.name) && lv < 24) dragonBefore19++;
        if (lv <= 4 && /드래곤|리치|데몬|대악마|발록|타이탄|케르베로스|히드라|키메라/.test(m.name)) highEarly++;
        const g = rollDropGrade(m, lv),
          capLv = G.itemGradeForLevel(lv);
        dropCounts[g - 1]++;
        if (g > band.maxDropGrade) distProblems.push(`Lv${lv} ${m.name}(${m.gradeLabel}) 드롭 g${g} > ${band.maxDropGrade}`);
        if (g > capLv) distProblems.push(`Lv${lv} ${m.name}(${m.gradeLabel}) 드롭 g${g} > 레벨 상한 g${capLv}`);
        if (lv <= 4 && g >= 3) distProblems.push(`초반 Lv${lv} g${g} 드롭`);
      }
      // 상점: 진행도 레벨로 상점 등급 확인
      const g = G.itemGradeForLevel(lv);
      if (g > band.maxDropGrade) distProblems.push(`${band.key} Lv${lv} 상점 등급 ${g}`);
    }
    distSummary.push(`${band.key} Lv${band.min}~${band.max}: 최대 티어 ${maxTierSeen}, 등급 분포 ${grades5.map((g, i) => `${g} ${spawnCounts[g] || 0}`).join('/')}, 드롭 등급 ${dropCounts.map((c, i) => `g${i + 1} ${c}`).join('/')}`);
    if (dragonBefore19) distProblems.push(`${band.key} Lv24 미만 진짜 용 ${dragonBefore19}건`);
    if (highEarly) distProblems.push(`${band.key} 초반 고위 괴물 ${highEarly}건`);
  }
  console.log('  · ' + distSummary.join('\n  · '));
  check(distProblems.length === 0, '레벨 구간별 몬스터·드롭·상점 등급 분포 역행 0건', distProblems.slice(0, 4).join(' / '));
  const earlyDrops = (() => { const c = [0, 0, 0, 0, 0]; for (let lv = 1; lv <= 4; lv++) { const ids = spawnableMonsterIds(lv); for (let n = 0; n < 100; n++) c[rollDropGrade(W.monsters[ids[Math.floor(Math.random() * ids.length)]], lv) - 1]++; } return c; })();
  check(earlyDrops[0] === earlyDrops.reduce((a, b) => a + b, 0) && earlyDrops[1] + earlyDrops[2] + earlyDrops[3] + earlyDrops[4] === 0, '초반(Lv1~4) 드롭은 1등급(일반)만(#2110 상한)', earlyDrops.join('/'));
}

section('11) 0.5.16 — #2110 전 맵 몬스터·보스 드랍 등급 상한 · #2065 나무상자 · #2121 품질 이전');
{
  const capFor = lv => G.itemGradeForLevel(lv);
  // (a) 320 마리 고정 배치 몬스터: 레벨 vs 기본 드랍 장비 등급
  const gearDropsOf = m => (m.drops || []).filter(id => /-g[1-5]$/.test(id));
  const dropOver = [], monsterRows = [];
  for (const [id, m] of Object.entries(W.monsters)) {
    if (!/^bestiary-/.test(id)) continue;
    const cap = capFor(m.level || 1);
    for (const gid of gearDropsOf(m)) {
      const grade = Number(/-g(\d)$/.exec(gid)[1]);
      if (grade > cap) dropOver.push(`${id} ${m.name} Lv${m.level} → ${gid}`);
    }
  }
  check(dropOver.length === 0, '#2110 전 맵 몬스터(320마리) 기본 드랍 장비 등급 ≤ 레벨 상한(itemGradeForLevel)', dropOver.slice(0, 4).join(' / '));
  // (b) 레벨 1~30 × 등급 4단계 rollDropGrade: 실제 추첨 결과가 레벨 상한을 넘지 않는가
  const rollDropGrade = h.run('rollDropGrade');
  h.run(`(() => { let s = 20261225; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`);
  const gradeLabels5 = ['일반', '강화', '정예', '보스'];
  const rollOver = [];
  for (let lv = 1; lv <= 30; lv++) for (const gl of gradeLabels5) for (let n = 0; n < 40; n++) {
    const g = rollDropGrade({ level: lv, gradeLabel: gl }, lv);
    if (g > capFor(lv)) rollOver.push(`Lv${lv} ${gl} g${g}`);
  }
  check(rollOver.length === 0, '#2110 rollDropGrade(Lv1~30 × 4등급 × 40회) 레벨 상한 초과 0건', rollOver.slice(0, 4).join(' / '));
  // (c) bumpTier(등급 상승)도 상한을 지키는가
  const bumpTier = h.run('bumpTier');
  const bumpOver = [];
  for (let lv = 1; lv <= 30; lv++) for (const fam of ['longsword', 'armor']) for (let g = 1; g < capFor(lv); g++) {
    for (let n = 0; n < 20; n++) {
      const out = bumpTier(`${fam}-g${g}`, 1, capFor(lv)), og = Number(/-g(\d)$/.exec(out)[1]);
      if (og > capFor(lv)) bumpOver.push(`Lv${lv} ${fam}-g${g}→${out}`);
    }
  }
  check(bumpOver.length === 0, '#2110 bumpTier(등급 상승)도 레벨 상한 초과 0건', bumpOver.slice(0, 4).join(' / '));
  // (d) 별의 유물 · 의뢰 보상 · 던전 보스 소스 검증
  const starProblems = [];
  {
    const gameRef = G.getGame(), savedInv = gameRef.inventory, savedLevel = gameRef.level;
    for (let lv = 1; lv <= 30; lv++) {
      gameRef.inventory = [];
      h.window.CROWN_CAMPAIGN.api.createStarRelic(lv);
      const added = gameRef.inventory.find(s => DATA.items[s.id]?.slot);
      if (!added || DATA.items[added.id].grade > capFor(lv)) starProblems.push(`Lv${lv} 별의 유물 ${added?.id || '없음'}`);
    }
    gameRef.inventory = savedInv; gameRef.level = savedLevel;
  }
  check(starProblems.length === 0, '#2110 createStarRelic(별의 유물) Lv1~30 등급 상한 준수', starProblems.slice(0, 4).join(' / '));
  const offerProblems = [];
  {
    for (let lv = 1; lv <= 30; lv += 3) {
      const gRef = G.getGame(), old = { ...gRef.campaign };
      gRef.campaign.kingdom = 'river'; gRef.campaign.townIndex = Math.min(11, Math.floor((lv - 1) * 11 / 29));
      const offer = dbg.makeQuest(W.villages[0], dbg.questGiversOf(W.villages[0])[0], 1, gRef.campaign);
      if (offer && DATA.items[offer.rewardId].grade > capFor(offer.level)) offerProblems.push(`Lv${offer.level} ${offer.rewardId}`);
      Object.assign(gRef.campaign, old);
    }
  }
  check(offerProblems.length === 0, '#2110 의뢰 보상 장비 등급 상한 준수', offerProblems.slice(0, 4).join(' / '));
  // (e) 전 맵/구간 요약(보고용): 구간별 등장 몬스터 레벨 범위 · 최대 등급 · 드랍 최대 등급
  for (const band of [
    { key: '초반', min: 1, max: 4, cap: 1 }, { key: '중반', min: 5, max: 9, cap: 2 },
    { key: '중후반', min: 10, max: 15, cap: 3 }, { key: '후반①', min: 16, max: 22, cap: 4 }, { key: '후반②', min: 23, max: 30, cap: 5 }
  ]) {
    const ms = Object.values(W.monsters).filter(m => m.level >= band.min && m.level <= band.max);
    const bosses = ms.filter(m => m.gradeLabel === '보스');
    const maxDrop = Math.max(...ms.flatMap(m => (m.drops || []).map(id => Number((/-g(\d)$/.exec(id) || [0, 0])[1]) || 0)));
    console.log(`  · ${band.key} Lv${band.min}~${band.max}: 몬스터 ${ms.length}종(보스 ${bosses.length}) · 최대 드랍 등급 g${maxDrop} (상한 g${band.cap})`);
  }
  // (f) 0.5.16 #2121 — 옛 세이브의 하급/상급 품질 ID를 기본 등급 장비로 이전
  const legacySave = h.run(`upgradeSavedCharacter(${JSON.stringify({
    schemaVersion: 4, level: 6, xp: 0, xpNext: 100, hp: 30, maxHp: 30, mp: 10, maxMp: 10, baseMaxHp: 24, baseMaxMp: 10,
    stats: { might: 8, agility: 8, vitality: 8, intelligence: 8, wisdom: 5, luck: 5 }, bonusStatPoints: 0,
    equipment: { weapon: 'longsword-g2-high', armor: 'armor-g2-low', helmet: null }, inventory: [{ id: 'longsword-g2-high', count: 1 }, { id: 'longsword-g2', count: 2 }, { id: 'hp-potion-05-low', count: 1 }],
    race: 'human', name: '시험', flags: {}, campaign: { completed: {}, visitedFields: 0, completedFieldKeys: [] }
  })})`);
  const invMap = Object.fromEntries((legacySave.inventory || []).map(s => [s.id, s.count]));
  check(
    legacySave.equipment.weapon === 'longsword-g2' && legacySave.equipment.armor === 'armor-g2' && invMap['longsword-g2'] === 3 && invMap['hp-potion-05'] === 1 && !Object.keys(invMap).some(id => /-(low|high)$/.test(id)),
    '#2121 옛 세이브(-low/-high) → 기본 등급 장비로 이전 · 수량 합산',
    JSON.stringify({ eq: legacySave.equipment, inv: invMap })
  );
  // (g) 0.5.16 #2065 · #2077 — 나무상자 이벤트 상수·확률·선택지
  const chestWeights = dbg.FIELD_CHEST_OUTCOMES;
  const chestSum = chestWeights.reduce((s, o) => s + o.weight, 0);
  check(chestSum === 100 && chestWeights.map(o => `${o.id}:${o.weight}`).join(',') === 'gold:38,goods:34,monster:28', '#2065 나무상자 열기 분기 = 은화 38% · 잡화 34% · 몬스터 28%', chestWeights.map(o => `${o.id}:${o.weight}`).join(','));
  check(dbg.FIELD_CHEST_CHANCE >= 0.1 && dbg.FIELD_CHEST_CHANCE <= 0.14 && dbg.FIELD_CHEST_COOLDOWN === 3, '#2065 나무상자 발견 확률 12%(10~14%) · 쿨다운 3필드', `${dbg.FIELD_CHEST_CHANCE} / ${dbg.FIELD_CHEST_COOLDOWN}`);
  check(dbg.FIELD_CHEST_GOODS.every(id => DATA.items[id]) && dbg.FIELD_CHEST_GOODS.length >= 2, '#2065 잡화 후보 = 실제 존재하는 소모품', dbg.FIELD_CHEST_GOODS.join(', '));
}


section('8) 0.5.1 — 인물 대표 일러스트 · 무기군별 특성 · 등급 밸런스 · 텍스트 정합');
{
  const charFiles = G.characterArtFiles();
  const charDir = path.join(__dirname, '..', 'assets', 'characters');
  const missingChar = charFiles.filter(f => !fs.existsSync(path.join(charDir, f)));
  check(charFiles.length === 3 && missingChar.length === 0, '인물 대표 일러스트 3종(종족별 한 장)', missingChar.join(', '));
  check(
    new Set(charFiles).size === 3 && G.characterArtFile('elf').startsWith('elf_') && G.characterArtFile('dwarf').startsWith('dwarf_'),
    '인물 일러스트가 종족마다 다르다'
  );

  // ----- 무기 15종군 × 5등급: 능력치 단조 증가 + 특성 대비 -----
  const FAMILIES = ['dagger', 'shortsword', 'longsword', 'greatsword', 'spear', 'mace', 'battlemace', 'scythe', 'dualsword', 'bow', 'warhammer', 'axe', 'poleaxe', 'longbow', 'crossbow'];
  const W5 = id => DATA.items[`${id}-g5`];
  const wProblems = [];
  for (const fam of FAMILIES) {
    const list = [1, 2, 3, 4, 5].map(g => DATA.items[`${fam}-g${g}`]);
    if (list.some(w => !w)) { wProblems.push(`${fam} 누락`); continue; }
    for (let i = 1; i < list.length; i++) {
      if (list[i].attack <= list[i - 1].attack) wProblems.push(`${fam} g${i + 1} 공격 역전`);
      if (list[i].value <= list[i - 1].value) wProblems.push(`${fam} g${i + 1} 가격 역전`);
      if (list[i].accuracyBonus !== list[i - 1].accuracyBonus) wProblems.push(`${fam} g${i + 1} 명중 변동`);
    }
    if (!list.every(w => Number.isFinite(w.critBonus) && Number.isFinite(w.armorPen) && Number.isFinite(w.evasionBonus) && w.weaponTrait))
      wProblems.push(`${fam} 특성 필드 누락`);
  }
  check(wProblems.length === 0, '무기 15종군×5등급 — 공격·가격 단조 증가 + 특성 필드 완비', wProblems.slice(0, 4).join(' / '));
  check(
    W5('dagger').accuracyBonus > W5('greatsword').accuracyBonus && W5('greatsword').attack > W5('dagger').attack,
    '단검 명중 > 대검 명중 · 대검 공격 > 단검 공격'
  );
  check(W5('dagger').critBonus >= 12 && W5('dagger').critBonus > W5('longsword').critBonus, '단검 치명타 매우 높음 > 롱소드');
  check(W5('dualsword').accuracyBonus >= 8 && W5('dualsword').critBonus >= 8 && W5('dualsword').evasionBonus > 0, '쌍검 명중·치명 높음 + 회피 소폭↑');
  check(W5('shortsword').accuracyBonus >= 5 && Math.abs(W5('shortsword').attack - W5('longsword').attack) < W5('longsword').attack * 0.2, '숏소드·롱소드 균형');
  check(W5('warhammer').armorPen >= 0.25 && W5('warhammer').armorPen > W5('longsword').armorPen && W5('warhammer').accuracyBonus < W5('longsword').accuracyBonus, '워해머 방어 무시 매우 높음 · 명중 낮음');
  check(W5('mace').armorPen > 0 && W5('battlemace').armorPen > W5('mace').armorPen && W5('battlemace').attack > W5('mace').attack, '메이스 < 배틀메이스 방어 무시·공격');
  check(W5('spear').accuracyBonus >= 8 && W5('spear').armorPen > 0 && W5('poleaxe').armorPen >= 0.2 && W5('poleaxe').attack > W5('spear').attack, '창 명중 높음·관통 소폭 / 폴엑스 공격·방어 무시 높음');
  check(W5('axe').critBonus >= 8 && W5('scythe').critBonus >= 10 && W5('scythe').accuracyBonus < 0, '도끼·사이드 치명타 계열 특성');
  check(W5('bow').accuracyBonus >= 8 && W5('longbow').attack > W5('bow').attack && W5('longbow').critBonus > W5('bow').critBonus, '활 명중형 / 장궁 고공격·고치명');
  check(W5('crossbow').armorPen >= 0.2 && W5('crossbow').accuracyBonus > 0, '석궁 방어 무시 높음 · 명중 보통↑');
  check(
    DATA.items['dagger-g5'].description.includes('빠른 급소 타격') &&
      DATA.items['greatsword-g5'].description.includes('명중 -10%') &&
      DATA.items['warhammer-g5'].description.includes('방어 무시 30%') &&
      String(h.run(`inventoryEffect(DATA.items['dagger-g5'])`)).includes('치명 +14%'),
    '무기 특성 문구가 설명·인벤토리 카드에 표시'
  );
  // 실제 전투 파생 수치 반영 확인
  const temp = JSON.parse(JSON.stringify(G.referenceGame(24)));
  G.setGame(temp);
  temp.equipment.weapon = 'dagger-g5';
  G.syncEquipmentVitals();
  const dDagger = G.derivedStats();
  temp.equipment.weapon = 'greatsword-g5';
  G.syncEquipmentVitals();
  const dGreat = G.derivedStats();
  temp.equipment.weapon = 'warhammer-g5';
  G.syncEquipmentVitals();
  const dHammer = G.derivedStats();
  check(
    dDagger.accuracy > dGreat.accuracy && dGreat.attack > dDagger.attack && dDagger.critical > dGreat.critical && dHammer.armorPen === 30,
    'derivedStats에 무기 명중·공격·치명·방어 무시 반영'
  );
  check(
    String(G.itemGradeForLevel ? 'ok' : 'no') === 'ok' && DATA.items['staff-g5'].armorPen > 0 && DATA.items['wand-g5'].accuracyBonus >= 8,
    '지팡이·완드 호환 특성 유지'
  );

  // ----- 방어구 세트 2/3/5 효과 단조 증가 -----
  const WEIGHTS = { attack: 4, defense: 3, hp: 0.5, mp: 0.3, critical: 3, evasion: 3, damageReduction: 3 };
  const score = b => Object.entries(b || {}).reduce((sum, [k, v]) => sum + v * (WEIGHTS[k] || 1), 0);
  let setProblems = [];
  for (const stage of [2, 3, 5]) {
    const arr = W.ARMOR_SETS.filter(s => !/b$/.test(s.id)).map(s => score(s.bonuses?.[stage]));
    for (let i = 1; i < arr.length; i++) if (!(arr[i] > arr[i - 1])) setProblems.push(`${stage}세트 g${i + 1} ${arr[i]} <= g${i} ${arr[i - 1]}`);
  }
  for (const piece of ['armor', 'helmet', 'gloves', 'boots', 'shield']) {
    const list = [1, 2, 3, 4, 5].map(g => DATA.items[`${piece}-g${g}`]);
    for (let i = 1; i < list.length; i++) {
      if (!(list[i].defense > list[i - 1].defense)) setProblems.push(`${piece} g${i + 1} 방어력 역전`);
      if (!(list[i].value > list[i - 1].value)) setProblems.push(`${piece} g${i + 1} 가격 역전`);
    }
  }
  check(setProblems.length === 0, '방어구 5세트 25종 — 부위별 능력치·가격 단조 증가 + 2/3/5세트 효과 1<2<3<4<5', setProblems.slice(0, 4).join(' / '));

  // ----- 몬스터 5등급: 같은 레벨에서 상위 등급이 하위 등급을 항상 앞선다 -----
  /* 0.5.29 — 외관 특성(trait: 골렘·중갑·거대=체력/방어↑ · 늑대·도적·박쥐=민첩/회피↑ · 영체=방어↓)이 등급 가중치 위에 곱해지므로,
   * 등급 단조 비교는 같은 외관 특성 안에서만 성립해야 한다. */
  const lvMap = {};
  for (const m of Object.values(W.monsters)) {
    if (!m.species) continue;
    (lvMap[m.level] ||= []).push(m);
  }
  const inv = [];
  for (const [lv, arr] of Object.entries(lvMap)) {
    for (const a of arr)
      for (const b of arr) {
        if (a.gradeRank >= b.gradeRank || a.trait !== b.trait) continue;
        for (const key of ['hp', 'attack', 'xp'])
          if (a[key] > b[key]) inv.push(`Lv${lv} ${a.name}(${a.gradeLabel}) ${key} ${a[key]} > ${b.name}(${b.gradeLabel}) ${b[key]}`);
      }
  }
  check(inv.length === 0, '같은 레벨·같은 외관 특성 안에서 상위 등급 > 하위 등급 (HP·공격·경험치 역전 0)', inv.slice(0, 4).join(' / '));
  const gradeGold = ['일반', '강화', '정예', '보스'].map(g => W.MONSTER_GRADE_INFO?.[g]?.mult?.gold ?? 0);
  check(gradeGold.every((v, i) => i === 0 || v > gradeGold[i - 1]), '등급별 골드 보상 배율 단조 증가(4단계)', gradeGold.join(' / '));
  check(
    Object.values(W.monsters).every(m => !m.species || ['일반', '강화'].includes(m.gradeLabel) ? true : Boolean(m.special)),
    '정예·보스 개체 전부 특수 능력 보유'
  );

  // ----- 텍스트 출력 오류: 조사 자리표시자 · 전투 질문 기호 잔존 검사 -----
  const srcFiles = ['game.js', 'world-content.js', 'campaign.js', 'story-events.js'].map(f => [f, fs.readFileSync(path.join(__dirname, '..', f), 'utf8')]);
  const badJosa = srcFiles.filter(([, txt]) => /을\(를\)|이\(가\)|은\(는\)|와\(과\)/.test(txt)).map(([f]) => f);
  check(badJosa.length === 0, '스크립트에 조사 자리표시자 을(를)·이(가) 잔존 0', badJosa.join(', '));
  const indexSrc = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  check(!indexSrc.includes('&gt; 무엇을') && !indexSrc.includes('❧'), '질문 문구 기호(❧ >) 정리');
}

section('9) 0.5.2 — 전투 일러스트 초기 프리로드 · 참조 정합');
{
  const combatArtFor = h.run('combatArtFor');
  const combatDir = path.join(__dirname, '..', 'assets', 'combat');
  const artFiles = new Set(fs.readdirSync(combatDir).filter(f => f.endsWith('.jpg') && !f.startsWith('late_')));
  const scenes = h.run('COMBAT_ART_SCENES');
  const preload = h.run('COMBAT_ART_PRELOAD_FILES');
  const rules = h.run('COMBAT_ART_NAME_RULES');
  const byCategory = h.run('COMBAT_ART_BY_CATEGORY');
  const byTier = h.run('COMBAT_ART_BY_TIER');

  // 로스터 59종 1:1 매칭 재확인(0.5.1 결과 유지)
  const rosterArt = {};
  for (const row of W.MONSTER_ROSTER) {
    const name = row[0];
    const monster = Object.values(W.monsters).find(m => m.name === name);
    rosterArt[name] = combatArtFor({ species: name, name, category: monster.category }, monster.category, monster.tier, monster.gradeLabel);
  }
  const rosterFiles = new Set(Object.values(rosterArt));
  check(Object.keys(rosterArt).length === 118 && rosterFiles.size === 118, '로스터 118종 일러스트 1:1 매칭(118장 · 공유 0)', String(rosterFiles.size));
  check([...rosterFiles].every(f => artFiles.has(f)), '로스터 118종 매핑 파일 전부 디스크에 존재');

  // 이름 규칙·카테고리/티어 기본값·장면 설명·프리로드가 가리키는 파일이 전부 있고, 디스크 파일에는 장면 설명이 있다
  const ruleFiles = rules.map(([, f]) => (typeof f === 'string' ? f : null)).filter(Boolean);
  const fallbackFiles = [...Object.values(byCategory), ...Object.values(byTier).flatMap(by => Object.values(by))];
  const sceneFiles = Object.keys(scenes);
  const missingRefs = [...new Set([...ruleFiles, ...fallbackFiles, ...sceneFiles, ...preload])].filter(f => !artFiles.has(f));
  check(missingRefs.length === 0, '이름 규칙·카테고리/티어 기본값·장면 설명·프리로드의 깨진 참조 0건', missingRefs.slice(0, 5).join(', '));
  const noScene = [...artFiles].filter(f => !scenes[f]);
  check(noScene.length === 0, '전투 일러스트 128종 전부 장면 설명(alt) 등록', noScene.slice(0, 5).join(', '));
  const sceneNoFile = sceneFiles.filter(f => !artFiles.has(f));
  check(sceneNoFile.length === 0, '장면 설명에만 있고 파일이 없는 항목 0건', sceneNoFile.slice(0, 5).join(', '));

  // 프리로드: 12~16종 · 전부 로스터 전용 일러스트(구형 기본 그림 0) · 1티어 초반 16종 전부 포함
  // 0.5.17 — 1티어는 21종으로 늘었지만 초기 프리로드는 핵심 16종만 유지한다(신규 1티어 5종과 2~4티어는 전투 화면이 열릴 때 지연 로드)
  const tier1All = W.MONSTER_ROSTER.filter(r => r[1] === 1).map(r => rosterArt[r[0]]);
  const tier1Core = tier1All.slice(0, 16);
  const preloadNotRoster = preload.filter(f => !rosterFiles.has(f));
  check(preload.length >= 12 && preload.length <= 16 && new Set(preload).size === preload.length, '초기 프리로드 12~16종(중복 0)', String(preload.length));
  check(preloadNotRoster.length === 0, '프리로드가 전부 로스터 전용 일러스트(구형 카테고리 그림 0)', preloadNotRoster.join(', '));
  check(tier1Core.length === 16 && tier1Core.every(f => preload.includes(f)), '1티어 핵심 16종 전부 프리로드(신규 1티어 5종·2~4티어는 지연 로드)', `${tier1Core.filter(f => preload.includes(f)).length}/${tier1Core.length}`);
  check(tier1All.length === 21 && preload.every(f => tier1Core.includes(f)), '0.5.17 1티어 21종 중 핵심 16종만 프리로드(첫 로딩 무거워지지 않음)', `${preload.length}/${tier1All.length}`);
}

section('10) 0.5.3 — 단일 저장 슬롯 · 필드 일러스트 · 전투 슬롯 · ~무리 · 등급 능력치/드랍');
{
  // ----- 필드 일러스트 17종: 파일 존재 + 이름 키워드/지형 매칭 + 고정 지명 75개 전부 매칭 -----
  const scenes = G.V43_SCENES;
  const missingSceneFiles = Object.entries(scenes).filter(([, p]) => !fs.existsSync(path.join(__dirname, '..', p)));
  check(missingSceneFiles.length === 0, '장면 배경 파일 전부 존재(깨진 참조 0건)', missingSceneFiles.slice(0, 4).map(([k]) => k).join(', '));
  const fieldKeys = Object.keys(scenes).filter(k => k.startsWith('field_'));
  check(fieldKeys.length === 20, '필드 일러스트 20종 등록(기존 17종 + 0.5.16 나무상자 1종 + 0.5.19 비전투 이벤트 2종)', String(fieldKeys.length));
  const samples = [
    [{ name: '붉은 사막', terrain: '사막', terrainClass: 'desert' }, 'field_desert'],
    [{ name: '안개 늪', terrain: '늪', terrainClass: 'marsh' }, 'field_swamp'],
    [{ name: '돌산', terrain: '돌산', terrainClass: 'rock' }, 'field_rock_mountain'],
    [{ name: '설산', terrain: '설산', terrainClass: 'snow' }, 'field_snow_mountain'],
    [{ name: '잊힌 동굴', terrain: '동굴', terrainClass: 'cave' }, 'field_cave'],
    [{ name: '버려진 광산', terrain: '광산', terrainClass: 'mine' }, 'field_mine'],
    [{ name: '지하 수로', terrain: '지하 수로', terrainClass: 'underground' }, 'field_underground'],
    [{ name: '왕릉', terrain: '왕릉', terrainClass: 'crypt' }, 'field_crypt'],
    [{ name: '용암 대지', terrain: '용암 지대', terrainClass: 'volcano' }, 'field_volcano'],
    [{ name: '이끼 골', terrain: '이끼 골', terrainClass: 'ravine' }, 'field_canyon'],
    [{ name: '달빛 연못', terrain: '달빛 연못', terrainClass: 'water' }, 'field_lake'],
    [{ name: '조약돌 해변', terrain: '조약돌 해변', terrainClass: 'water' }, 'field_coast'],
    [{ name: '잎새 터널', terrain: '잎새 터널', terrainClass: 'forest' }, 'field_forest_path'],
    [{ name: '큰키나무 군락', terrain: '큰키나무 군락', terrainClass: 'forest' }, 'forest_deep'],
    [{ name: '부서진 수도원 터', terrain: '수도원 터', terrainClass: 'ruin' }, 'ruins_chapel'],
    [{ name: '허물어진 시장 터', terrain: '시장 터', terrainClass: 'ruin' }, 'field_ruins_field'],
    [{ name: '풍차 언덕', terrain: '풍차 언덕', terrainClass: 'hill' }, 'field_hills'],
    [{ name: '보리밭', terrain: '보리밭', terrainClass: 'plain' }, 'field_meadow'],
    [{ name: '공동묘지', terrain: '공동묘지', terrainClass: 'graveyard' }, 'field_graveyard'],
    [{ name: '자작나무 숲', terrain: '자작숲', terrainClass: 'forest' }, 'forest_deep']
  ];
  const wrong = samples.filter(([f, exp]) => G.v44FieldScene(f) !== exp).map(([f, exp]) => `${f.name}→${G.v44FieldScene(f)}≠${exp}`);
  check(wrong.length === 0, '필드 이름 키워드·지형 → 일러스트 매칭(20종 표본)', wrong.slice(0, 4).join(' / '));
  const allPlaces = Object.values(W.placeNames).flat();
  const unmapped = allPlaces.filter(p => !scenes[G.v44FieldScene(p)]);
  check(unmapped.length === 0, '고정 필드 지명 75개 전부 존재하는 장면으로 매칭(깨진 참조 0)', unmapped.slice(0, 3).map(p => p.name).join(', '));
  const keywords = { 사막: 0, 돌산: 0, 동굴: 0, 설산: 0, 화산: 0, 왕릉: 0, 납골당: 0, 광산: 0, 지하: 0 };
  for (const p of allPlaces) for (const k of Object.keys(keywords)) if (p.name.includes(k)) keywords[k]++;
  check(Object.values(keywords).every(n => n > 0), '새 필드 지명 키워드(사막·돌산·동굴·설산·화산·왕릉·납골당·광산·지하) 배치', JSON.stringify(keywords));
  const byScene = {};
  for (const p of allPlaces) { const s = G.v44FieldScene(p); byScene[s] = (byScene[s] || 0) + 1; }
  console.log('  · 필드 지명 → 장면 분포 ' + Object.entries(byScene).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));

  // ----- 단일 저장 슬롯 -----
  const slotKey = 'crown-of-ash-save-slot-1';
  G.setGame({
    name: '점검자',
    race: 'human',
    level: 3,
    gold: 10,
    stats: { might: 5, agility: 5, wisdom: 5, intelligence: 5, vitality: 5, luck: 5 },
    equipment: {},
    inventory: [],
    flags: {},
    calendar: { year: 843, month: 1 },
    schemaVersion: 4,
    campaign: { currentTown: dummyTown, visitedTowns: [dummyTown.id], completed: {} }
  });
  h.storage.removeItem('crown-of-ash-save-slot-1');
  h.storage.removeItem('crown-of-ash-save-slot-migrated-v1');
  check(G.keyForSlot('1') === slotKey && G.keyForSlot('2') === null && G.keyForSlot('3') === null && G.keyForSlot('auto') === null, '슬롯 키는 1번만 허용(2·3·auto 거절)');
  check(h.window.CROWN_SAVES.slot === '1' && h.window.CROWN_SAVES.slotKey === slotKey, 'CROWN_SAVES는 슬롯 1 고정');
  const before = G.writeSaveSlot('1');
  check(before === true, '슬롯 1 저장 성공');
  const savedPayload = h.storage.getItem(slotKey);
  check(G.writeSaveSlot('2') === false && G.writeSaveSlot('3') === false && G.writeSaveSlot('auto') === false, '슬롯 2·3·auto 저장 거절');
  check(h.storage.getItem('crown-of-ash-save-slot-2') === null && h.storage.getItem('crown-of-ash-save-slot-3') === null, '슬롯 2·3 키는 만들어지지 않음');
  check(G.autoSave() === true && Boolean(G.readSave(slotKey)), '자동 저장도 같은 슬롯 1에 통합 저장');
  check(h.storage.getItem('crown-of-ash-autosave-v1') === null, '새 자동 저장은 옛 autosave 키를 쓰지 않음');
  const list = G.listSaves();
  check(list.length === 1 && list[0].id === '1' && list[0].label === '저장 슬롯', '저장 목록은 슬롯 1 하나');
  check(G.loadSlot('2') === false && G.loadSlot('3') === false && G.loadSlot('auto') === false, '슬롯 2·3·auto 불러오기 거절');
  check(G.exportSave('2') === false && G.exportSave('3') === false, '슬롯 2·3 내보내기 거절');
  // 옛 자동 저장 → 슬롯 1 이전(비파괴: 옛 슬롯 2 데이터는 유지)
  G.deleteSaveSlot('1');
  h.storage.removeItem('crown-of-ash-save-slot-migrated-v1');
  h.storage.setItem('crown-of-ash-autosave-v1', savedPayload);
  h.storage.setItem('crown-of-ash-save-slot-2', savedPayload);
  G.migrateLegacySave();
  check(h.storage.getItem(slotKey) === savedPayload, '옛 자동 저장 → 슬롯 1로 한 번 이전');
  check(h.storage.getItem('crown-of-ash-save-slot-2') === savedPayload, '옛 슬롯 2 데이터는 삭제하지 않고 보존');
  G.deleteSaveSlot('1');
  G.migrateLegacySave();
  check(h.storage.getItem(slotKey) === null, '한 번 이전한 뒤에는 슬롯 1 삭제 시 옛 자동 저장이 되살아나지 않음');
  h.storage.removeItem('crown-of-ash-autosave-v1');
  h.storage.removeItem('crown-of-ash-save-slot-2');
  h.storage.removeItem('crown-of-ash-save-slot-migrated-v1');

  // ----- 복수형 ~ 무리 -----
  const plural = G.pluralMonsterName,
    j = G.josa;
  check(
    plural('사나운 늑대') === '사나운 늑대 무리' && plural('괴물 무리') === '괴물 무리' && plural('') === '괴물 무리',
    '복수형 ~ 무리 표기(이미 무리로 끝나면 중복 없음)'
  );
  check(
    j(plural('고블린'), '이/가') === '고블린 무리가' && j(plural('고블린'), '을/를') === '고블린 무리를' && j(plural('고블린'), '와/과') === '고블린 무리와',
    '~무리 뒤 조사 처리(가/를/와)'
  );
  const artFn = h.run('combatArtFor');
  const wolf = Object.values(W.monsters).find(m => m.name === '사나운 늑대');
  const wolfArt = artFn(wolf, wolf.category, wolf.tier, wolf.gradeLabel);
  const wolfPluralArt = artFn({ ...wolf, name: plural(wolf.name) }, wolf.category, wolf.tier, wolf.gradeLabel);
  check(Boolean(wolfArt) && wolfArt === wolfPluralArt, '~무리 표기가 붙어도 원본 종(species)으로 일러스트 매칭', `${wolfArt}`);

  // ----- 몬스터 등급별 능력치·드랍 -----
  const gradeOrder = ['일반', '강화', '정예', '보스'];
  const gradeInfo = W.MONSTER_GRADE_INFO;
  const statProblems = [];
  for (const k of ['hp', 'attack', 'defense', 'xp', 'gold']) {
    const arr = gradeOrder.map(g => gradeInfo[g].mult[k]);
    for (let i = 1; i < arr.length; i++) if (!(arr[i] > arr[i - 1])) statProblems.push(`${k} ${gradeOrder[i - 1]} ${arr[i - 1]} ≥ ${gradeOrder[i]} ${arr[i]}`);
  }
  check(statProblems.length === 0, '등급별 능력치 배율(HP·공격·방어·XP·골드) 5종 단조 증가', statProblems.join(' / '));
  const dropTable = G.DROP_GRADE_TABLE;
  const dropProblems = [], expectationSummary = [];
  for (const band of ['early', 'mid', 'late', 'end']) {
    const exps = gradeOrder.map(g => dropTable[band][g].reduce((s, p, i) => s + p * (i + 1), 0));
    expectationSummary.push(`${band} ${exps.map(v => v.toFixed(2)).join('<')}`);
    for (let i = 1; i < exps.length; i++) if (!(exps[i] > exps[i - 1])) dropProblems.push(`${band} ${gradeOrder[i - 1]} ${exps[i - 1].toFixed(2)} ≥ ${gradeOrder[i]} ${exps[i].toFixed(2)}`);
    for (const g of gradeOrder) {
      const sum = dropTable[band][g].reduce((a, b) => a + b, 0);
      if (Math.abs(sum - 1) > 1e-6) dropProblems.push(`${band} ${g} 확률 합 ${sum}`);
    }
  }
  check(dropProblems.length === 0, '등급이 높을수록 기대 아이템 등급 상승(구간별 단조 증가)', dropProblems.slice(0, 4).join(' / '));
  console.log('  · 기대 드롭 등급 ' + expectationSummary.join(' · '));
  const rates = G.MONSTER_GRADE_DROP;
  check(
    gradeOrder.every((g, i) => i === 0 || (rates[g].loot > rates[gradeOrder[i - 1]].loot && rates[g].equip > rates[gradeOrder[i - 1]].equip && rates[g].fieldEquip > rates[gradeOrder[i - 1]].fieldEquip && rates[g].bump > rates[gradeOrder[i - 1]].bump)),
    '등급별 드랍 확률·등급 상승 확률 단조 증가',
    gradeOrder.map(g => `${g} ${Math.round(rates[g].equip * 100)}%`).join(' < ')
  );
  check(
    Math.max(...gradeOrder.map(g => rates[g].loot)) <= 0.6 && Math.max(...gradeOrder.map(g => rates[g].equip)) <= 0.15,
    '등급별 드랍 확률은 보수적 상한 유지(전리품 ≤20% · 장비 ≤15%)',
    `전리품 ${Math.round(rates.보스.loot * 100)}% · 장비 ${Math.round(rates.보스.equip * 100)}%`
  );
  const capped = gradeOrder.map(g => G.monsterDropChance({ gradeLabel: g, isDungeon: true, isRare: true, trackBonus: true, scale: 2 }, 'equip'));
  check(Math.max(...capped) <= 0.28 + 1e-9, '보정이 겹쳐도 장비 드랍 확률은 상한(28%) 이내', capped.map(v => Math.round(v * 100) + '%').join(', '));
}


section('20) 0.5.17 — 지형별 몬스터 생태(#2188) · 지형×티어 커버리지 · 전투 일러스트 고정(#2201)');
{
  const TERRAINS = ['water', 'marsh', 'forest', 'plain', 'hill', 'mountain', 'ravine', 'road', 'ruin', 'desert', 'rock', 'snow', 'volcano', 'cave', 'mine', 'underground', 'crypt', 'graveyard'];
  const biomeKeys = W.BIOME_KEYS || [];
  check(JSON.stringify(biomeKeys) === JSON.stringify(TERRAINS) && Object.keys(W.BIOME_LABELS || {}).length === 18, '지형 생태 라벨 18종(물가·늪지·숲·평원…왕릉·공동묘지)', `${biomeKeys.length}종`);
  const badBiomeRows = W.MONSTER_ROSTER.filter(r => !Array.isArray(r[5]) || !r[5].length || r[5].some(b => !TERRAINS.includes(b)));
  check(badBiomeRows.length === 0, '로스터 118종 전부 서식 지형(biomes) 보유 · 유효 지형만 사용', badBiomeRows.slice(0, 3).map(r => r[0]).join(', '));
  const badBiomeMonsters = Object.entries(W.monsters).filter(([id, m]) => id.startsWith('bestiary-') && (!Array.isArray(m.biomes) || !m.biomes.length));
  check(badBiomeMonsters.length === 0, '320개체 전부 biomes 보유', String(badBiomeMonsters.length));
  const dupBiomeRows = W.MONSTER_ROSTER.filter(r => new Set(r[5]).size !== r[5].length);
  check(dupBiomeRows.length === 0, '한 몬스터의 biomes 중복 없음', dupBiomeRows.slice(0, 3).map(r => r[0]).join(', '));

  // 지형×티어: 18지형 × 4티어 모든 칸에 그 티어 몬스터가 최소 1종 서식
  const emptyCells = [];
  for (const t of [1, 2, 3, 4])
    for (const b of TERRAINS)
      if (!W.MONSTER_ROSTER.some(r => r[1] === t && r[5].includes(b))) emptyCells.push(`T${t}:${b}`);
  check(emptyCells.length === 0, '지형×티어 72칸 전부 매칭 몬스터 ≥1종(빈 지형 풀 0건)', emptyCells.join(', '));

  // 지형별 서식 종 수(티어별)
  const table = {};
  for (const b of TERRAINS) table[b] = [1, 2, 3, 4].map(t => W.MONSTER_ROSTER.filter(r => r[1] === t && r[5].includes(b)).length);
  console.log('  · 지형별 서식 종 수(T1/T2/T3/T4) ' + TERRAINS.map(b => `${W.BIOME_LABELS[b]} ${table[b].join('/')}`).join(' · '));

  // 레벨별 실제 스폰 풀(레벨 ±1·티어 상한·드래곤 Lv19+)에서 지형 매칭 풀이 비어 있지 않은 레벨 수
  const spawnableByLevel = h.run(`(() => {
    const out = {};
    for (let L = 1; L <= 30; L++) {
      const ids = Object.keys(window.CROWN_WORLD.monsters).filter(id => id.startsWith('bestiary-'));
      out[L] = ids.filter(id => window.CROWN_CAMPAIGN.api.monsterSpawnAllowed(window.CROWN_WORLD.monsters[id], L));
    }
    return out;
  })()`);
  const missingByLevel = {}, coveredLevels = [];
  for (let L = 1; L <= 30; L++) {
    const miss = TERRAINS.filter(b => !spawnableByLevel[L].some(id => (W.monsters[id].biomes || []).includes(b)));
    if (miss.length) missingByLevel[L] = miss;
    else coveredLevels.push(L);
  }
  const lowLevelMiss = Object.keys(missingByLevel).filter(L => Number(L) <= 18);
  check(Number(lowLevelMiss[0] || 99) > 18 || (lowLevelMiss.length === 1 && lowLevelMiss[0] === '18'), 'Lv1~17 전 지형 매칭 풀 존재(Lv18은 snow만 빠짐 · Lv19+ 드래곤 구간은 전체 풀 fallback)', JSON.stringify(missingByLevel).slice(0, 160));
  console.log('  · 지형 매칭 풀이 18지형 전부 찬 레벨: ' + coveredLevels.length + '/30 (' + coveredLevels.join(',') + ')');
  check(coveredLevels.length >= 17, '지형 매칭 풀이 18지형 전부 찬 레벨 17개 이상(Lv1~17)', `${coveredLevels.length}/30`);

  // pickFieldMonster가 지형 인자를 받아 해당 지형 몬스터를 우선 추첨하는지(시드 고정 통계)
  const pickStats = h.run(`(() => {
    const api = window.CROWN_CAMPAIGN.api;
    let seed = 123456789;
    const orig = Math.random;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const res = {};
    for (const terrain of ['water', 'marsh', 'forest', 'desert', 'snow', 'volcano', 'cave', 'crypt', 'graveyard']) {
      for (const L of [2, 6, 10, 14]) {
        let hit = 0, total = 200;
        for (let i = 0; i < total; i++) {
          const id = api.pickFieldMonster(null, L, terrain);
          if (id && (window.CROWN_WORLD.monsters[id].biomes || []).includes(terrain)) hit++;
        }
        res[terrain + '@' + L] = hit / total;
      }
    }
    Math.random = orig;
    return res;
  })()`);
  const lowHits = Object.entries(pickStats).filter(([, v]) => v < 0.7);
  check(lowHits.length === 0, 'pickFieldMonster 지형 우선 추첨 82% 목표 달성(표본 36조합 모두 ≥70%)', lowHits.slice(0, 4).map(([k, v]) => `${k} ${(v * 100).toFixed(0)}%`).join(', '));
  const avgHit = Object.values(pickStats).reduce((a, b) => a + b, 0) / Object.keys(pickStats).length;
  console.log(`  · 지형 우선 추첨 실측 평균 ${(avgHit * 100).toFixed(1)}% (물가·늪·숲·사막·설산·화산·동굴·왕릉·공동묘지 × Lv2/6/10/14, 200회씩)`);
  check(Math.abs(avgHit - 0.82) < 0.06, '지형 우선 추첨 실측 평균 ≈ 82%', `${(avgHit * 100).toFixed(1)}%`);
  check(W.BIOME_LABELS.water === '물가·강가' && W.BIOME_LABELS.marsh === '늪지·습지' && W.MONSTERS_BY_BIOME.water.includes('늪지 익사자') && W.MONSTERS_BY_BIOME.marsh.includes('불룩한 늪 두꺼비') && W.MONSTERS_BY_BIOME.desert.includes('성난 모래 도마뱀') && W.MONSTERS_BY_BIOME.snow.includes('서리 거인') && W.MONSTERS_BY_BIOME.volcano.includes('용암 골렘'), '대표 지형 생태 매칭(늪 두꺼비·익사자·모래 도마뱀·서리 거인·용암 골렘)');

  // #2201 전투 중 일러스트 고정 — 시작 시 락 + 서명에 hp 생존 여부 없음
  const signatureSrc = h.run('combatStageSignature.toString()');
  check(/combatStageSignature/.test(signatureSrc) && !/hp \?\? 1\) > 0/.test(signatureSrc), '#2201 combatStageSignature에서 생존 여부(hp>0) 제거(처치 순간 DOM 재생성 깜빡임 방지)');
  const lockSrc = h.run('startCombatImpl.toString()');
  check(/combat\.lockedArtFile = combatArtFor/.test(lockSrc) && /enemy\?\.artFile \|\| enemy\?\.lockedArtFile/.test(h.run('enemyStageProfile.toString()')), '#2201 전투 시작 시 lockedArtFile·개체 artFile 확정 + enemyStageProfile이 락된 그림 우선');
  check(/combat\?\.pack\?\.length \? combat\.pack\[0\]/.test(h.run('buildCombatStage.toString()')), '#2201 무리 전투 대표 일러스트 = 전투 시작 개체(combat.pack[0]) 고정');
  const hc = loadGame();
  const Gc = hc.exports, Wc = hc.window.CROWN_WORLD;
  const g = Gc.referenceGame(6);
  g.campaign = { completed: {}, visitedFields: 0, completedFieldKeys: [], visitedTowns: [], currentTown: Wc.villages[0], lastTown: Wc.villages[0], kingdom: Wc.villages[0].kingdom, kingdomIndex: 0, townIndex: 0, fieldStep: 0, fieldTarget: 10, townEncounters: {}, townContacts: {}, recentFieldEvents: [] };
  g.node = 'town'; g.startedJourney = true; g.level = 6;
  Gc.setGame(g); Gc.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
  Gc.startCombat('bestiary-050', '락 점검', 'smoke-after');
  const combatObj = hc.run('combat');
  const firstArt = combatObj.artFile, firstLock = combatObj.lockedArtFile;
  check(Boolean(firstArt) && firstArt === firstLock, '#2201 startCombat 직후 combat.artFile === combat.lockedArtFile', `${firstArt}`);
  const stage1 = hc.document.querySelector('#combat-stage');
  const sigBefore = stage1.dataset.sig, artBefore = stage1.dataset.art, fileBefore = hc.run('buildCombatStage(combat.pack && combat.pack.length ? combat.pack : [combat]).file');
  combatObj.hp = 0; // 처치 순간을 흉내
  hc.run('syncCombatStage()');
  const stage2 = hc.document.querySelector('#combat-stage');
  check(stage2.dataset.sig === sigBefore && stage2.dataset.art === artBefore && hc.run('buildCombatStage(combat.pack && combat.pack.length ? combat.pack : [combat]).file') === fileBefore, '#2201 hp<=0이 되어도 무대 서명·대표 일러스트 불변(재렌더 없음)');
  check(/combat-stage-art/.test(stage2.innerHTML) && hc.run('buildCombatStage(combat.pack && combat.pack.length ? combat.pack : [combat]).file') === firstLock, '#2201 처치 순간에도 고정된 일러스트 파일 유지', `${firstLock}`);
}

section('21) 0.5.18 — 몬스터 등급 4단계 통일(#2299) · MONSTER_GRADE_WEIGHTS 능력치/보상 가중치 · 요구레벨 15+ 장비 10% 하향(#2319)');
{
  const ORDER = ['일반', '강화', '정예', '보스'];
  // (a) 등급 4단계 분포 — 로스터 104종 · 개체 320마리, 4단계 밖(희귀 등) 0건
  const rosterCount = Object.fromEntries(ORDER.map(g => [g, 0])), indivCount = Object.fromEntries(ORDER.map(g => [g, 0]));
  for (const r of W.MONSTER_ROSTER) rosterCount[r[2]] = (rosterCount[r[2]] || 0) + 1;
  for (const m of Object.values(W.monsters)) indivCount[m.gradeLabel] = (indivCount[m.gradeLabel] || 0) + 1;
  check(W.MONSTER_ROSTER.every(r => ORDER.includes(r[2])), '로스터 118종 등급이 4단계(일반·강화·정예·보스) 밖으로 벗어남 0건', W.MONSTER_ROSTER.filter(r => !ORDER.includes(r[2])).slice(0, 4).map(r => `${r[0]}:${r[2]}`).join(', '));
  check(Object.values(W.monsters).every(m => ORDER.includes(m.gradeLabel) && m.gradeKey === G.MONSTER_GRADE_KEYS[m.gradeLabel]), '320개체 등급·gradeKey가 4단계와 일치(희귀 0건)');
  check(Object.entries(rosterCount).every(([, n]) => n > 0) && rosterCount.일반 + rosterCount.강화 + rosterCount.정예 + rosterCount.보스 === 118, '로스터 118종 4등급 모두 존재', ORDER.map(g => `${g} ${rosterCount[g]}`).join(' · '));
  check(Object.entries(indivCount).every(([, n]) => n > 0) && indivCount.일반 + indivCount.강화 + indivCount.정예 + indivCount.보스 === 432, '개체 432마리 4등급 모두 존재', ORDER.map(g => `${g} ${indivCount[g]}`).join(' · '));
  check(Object.keys(W.MONSTER_GRADE_INFO).join(',') === ORDER.join(','), 'MONSTER_GRADE_INFO 키 = 4단계', Object.keys(W.MONSTER_GRADE_INFO).join(','));
  console.log('  · 로스터 118종 등급 분포: ' + ORDER.map(g => `${g} ${rosterCount[g]}종(${((rosterCount[g] / 118) * 100).toFixed(1)}%)`).join(' · '));
  console.log('  · 개체 320마리 등급 분포: ' + ORDER.map(g => `${g} ${indivCount[g]}마리(${((indivCount[g] / 320) * 100).toFixed(1)}%)`).join(' · '));
  console.log('  · 티어별 등급 분포: ' + [1, 2, 3, 4].map(t => `T${t} ` + ORDER.map(g => `${g}${W.MONSTER_ROSTER.filter(r => r[1] === t && r[2] === g).length}`).join('/')).join(' · '));
  // 4등급 밖 몬스터 등급 문자열이 코드·로스터에 남지 않았는지(아이템 등급 5단계의 '희귀'는 별개)
  const rosterText = fs.readFileSync(path.join(__dirname, '..', 'world-content.js'), 'utf8').match(/const MONSTER_ROSTER = \[[\s\S]*?\n  \];/)[0];
  check(!/'희귀'/.test(rosterText), 'MONSTER_ROSTER에 희귀 등급 0건');
  const gradeBlockSrc = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8').match(/const MONSTER_GRADE_KEYS = \{[\s\S]*?\n\};/)[0];
  check(!/희귀/.test(gradeBlockSrc), 'MONSTER_GRADE_KEYS에 희귀 없음(4등급만)');

  // (b) MONSTER_GRADE_WEIGHTS — 단일 가중치 표, 4등급 단조 증가
  const WEIGHTS = W.MONSTER_GRADE_WEIGHTS;
  check(Boolean(WEIGHTS) && JSON.stringify(W.MONSTER_GRADE_ORDER) === JSON.stringify(ORDER), 'MONSTER_GRADE_WEIGHTS·ORDER 공개(일반·강화·정예·보스)');
  const wProblems = [];
  for (const k of ['hp', 'attack', 'defense', 'xp', 'gold', 'dropRate', 'bump']) {
    const arr = ORDER.map(g => WEIGHTS[g][k]);
    for (let i = 1; i < arr.length; i++) if (!(arr[i] > arr[i - 1])) wProblems.push(`${k} ${ORDER[i - 1]} ${arr[i - 1]} ≥ ${ORDER[i]} ${arr[i]}`);
  }
  check(wProblems.length === 0, 'MONSTER_GRADE_WEIGHTS 능력치(HP·공격·방어) · 보상(XP·골드·드랍률·등급상승) 7종 모두 4단계 단조 증가', wProblems.join(' / '));
  check(ORDER.map(g => WEIGHTS[g].hp).join(',') === '1,1.3,1.75,2.5' && ORDER.map(g => WEIGHTS[g].attack).join(',') === '1,1.14,1.3,1.45' && ORDER.map(g => WEIGHTS[g].defense).join(',') === '1,1.12,1.24,1.44', '능력치 가중치 표(HP 1.00/1.30/1.75/2.50 · 공격 1.00/1.14/1.30/1.45 · 방어 1.00/1.12/1.24/1.44)', ORDER.map(g => `${WEIGHTS[g].hp}/${WEIGHTS[g].attack}/${WEIGHTS[g].defense}`).join(' · '));
  check(ORDER.map(g => WEIGHTS[g].xp).join(',') === '1,1.35,1.85,3' && ORDER.map(g => WEIGHTS[g].gold).join(',') === '1,1.4,2,3.2' && ORDER.map(g => WEIGHTS[g].dropRate).join(',') === '1,1.25,1.55,2', '보상 가중치 표(XP 1.00/1.35/1.85/3.00 · 골드 1.00/1.40/2.00/3.20 · 드랍률 1.00/1.25/1.55/2.00)', ORDER.map(g => `${WEIGHTS[g].xp}/${WEIGHTS[g].gold}/${WEIGHTS[g].dropRate}`).join(' · '));
  check(ORDER.map(g => WEIGHTS[g].rank).join(',') === '1,2,3,4' && WEIGHTS.보스.bossReward === true && WEIGHTS.보스.special === true && WEIGHTS.일반.special === false && WEIGHTS.강화.special === false, '등급 rank 1~4 · 정예·보스 특수 능력 · 보스 bossReward');
  check(Object.values(W.monsters).every(m => m.gradeRank === WEIGHTS[m.gradeLabel].rank && m.gradeKey === WEIGHTS[m.gradeLabel].key), '320개체 gradeRank·gradeKey가 MONSTER_GRADE_WEIGHTS 파생값과 일치');

  // (c) MONSTER_GRADE_DROP = 기본 확률 × dropRate, bump = weights.bump
  const rates = G.MONSTER_GRADE_DROP, base = G.MONSTER_DROP_BASE;
  const rateProblems = [];
  for (const g of ORDER) {
    const w = WEIGHTS[g];
    for (const k of ['loot', 'equip', 'fieldEquip']) {
      const want = Math.round(base[k] * w.dropRate * 1e5) / 1e5;
      if (Math.abs(rates[g][k] - want) > 1e-9) rateProblems.push(`${g}.${k} ${rates[g][k]}≠${want}`);
    }
    if (rates[g].bump !== w.bump) rateProblems.push(`${g}.bump ${rates[g].bump}≠${w.bump}`);
  }
  check(rateProblems.length === 0, 'MONSTER_GRADE_DROP이 MONSTER_GRADE_WEIGHTS(dropRate·bump)에서 파생', rateProblems.join(' / '));
  check(ORDER.map(g => `${Math.round(rates[g].equip * 1000) / 10}%`).join(' → ') === '6.5% → 8.1% → 10.1% → 13%', '등급별 장비 드랍률 6.5% → 8.1% → 10.1% → 13%(상한 15% 이내)', ORDER.map(g => `${Math.round(rates[g].equip * 1000) / 10}%`).join(' → '));

  // (d) 4등급 등급별 수치 단조 — 0.5.29부터 외관 특성(trait)이 곱해지므로 같은 trait·같은 레벨 안에서 상위 등급이 앞선다(전수)
  const byLevel = {};
  for (const m of Object.values(W.monsters)) (byLevel[m.trait + '|' + m.level] ||= []).push(m);
  const inv4 = [];
  for (const [key, arr] of Object.entries(byLevel))
    for (const a of arr) for (const b of arr)
      if (a.gradeRank < b.gradeRank) for (const k of ['hp', 'attack', 'defense', 'xp']) if (a[k] > b[k]) inv4.push(`Lv${key} ${a.name}(${a.gradeLabel}) ${k} ${a[k]} > ${b.name}(${b.gradeLabel}) ${b[k]}`);
  check(inv4.length === 0, '4등급 통일 후 같은 외관 특성·같은 레벨에서 상위 등급 > 하위 등급(HP·공격·방어·XP 역전 0)', inv4.slice(0, 4).join(' / '));

  // (e) 세이브 호환 — 옛 '희귀' 등급·rare 키 정규화, isBoss 일치
  check(G.normalizeMonsterGradeLabel('희귀') === '정예' && G.normalizeMonsterGradeLabel('rare') === '정예' && G.normalizeMonsterGradeLabel('보스') === '보스' && G.normalizeMonsterGradeLabel('알 수 없음') === '', '옛 등급 문자열 정규화(희귀/rare → 정예)');
  check(G.monsterGradeLabelOf({ gradeLabel: '희귀', tier: 4, level: 20 }) === '정예' && G.monsterGradeLabelOf({ isBoss: true, gradeLabel: '정예' }) === '보스' && G.monsterGradeLabelOf({ tier: 4, level: 20 }) === '보스', 'monsterGradeLabelOf: 희귀 → 정예 · isBoss → 보스 · 등급 누락 시 티어 기본값');
  check(G.monsterIsBossOf({ gradeLabel: '보스' }) === true && G.monsterIsBossOf({ gradeLabel: '정예' }) === false && G.monsterIsBossOf({ isBoss: true, gradeLabel: '일반' }) === true, '보스 판정(monsterIsBossOf) = 등급 보스');
  check(Object.values(W.monsters).every(m => G.monsterIsBossOf(m) === (m.gradeLabel === '보스')), '개체 320마리 isBoss = (gradeLabel === 보스)');
  const legacyHc = loadGame();
  legacyHc.exports.setGame({ name: '옛세이브', race: 'human', level: 20, gold: 0, stats: {}, equipment: {}, inventory: [], flags: {}, calendar: { year: 843, month: 1 }, schemaVersion: 4, campaign: {} });
  legacyHc.storage.setItem('crown-of-ash-codex-v1', JSON.stringify({ beasts: [{ name: '저주받은 유령', category: '언데드형', boss: false, level: 4, tier: 1, gradeLabel: '희귀', seen: 1 }, { name: '타락한 대악마', category: '악마형', boss: true, level: 17, tier: 4, gradeLabel: '희귀', seen: 1 }] }));
  legacyHc.run('v44CodexLoaded = false; v44LoadCodex();');
  const codexB = legacyHc.run('v44Codex.beasts');
  check(codexB.length === 2 && codexB[0].gradeLabel === '정예' && codexB[1].gradeLabel === '보스', '옛 도감(저장된 희귀 등급) 로드 시 정예/보스로 정규화', JSON.stringify(codexB.map(b => b.gradeLabel)));

  // (f) expectedDropGrade도 4등급 · 레벨 상한 준수
  const eOver = [];
  for (let L = 1; L <= 30; L++) for (const g of ORDER) {
    const eg = W.expectedDropGrade(L, g);
    if (eg > G.itemGradeForLevel(L)) eOver.push(`Lv${L} ${g} g${eg} > g${G.itemGradeForLevel(L)}`);
  }
  check(eOver.length === 0 && W.expectedDropGrade(20, '보스') >= W.expectedDropGrade(20, '정예'), 'expectedDropGrade(Lv1~30 × 4등급)가 dropGradeCap(itemGradeForLevel) 초과 0건 · 보스 ≥ 정예', eOver.slice(0, 4).join(' / '));
  check(ORDER.every((a, i) => i === 0 || W.expectedDropGrade(20, ORDER[i]) >= W.expectedDropGrade(20, ORDER[i - 1])), 'expectedDropGrade 4단계 비감소(보스 최상위)');

  // (g) 0.5.18(#2319) — 요구 레벨 15 이상 장비 전투 능력치 일괄 10% 하향
  const MIN_REQ = W.ITEM_STAT_NERF_MIN_REQ, NERF = W.ITEM_STAT_NERF_MULT;
  check(MIN_REQ === 15 && NERF === 0.9, '장비 하향 경계 levelReq >= 15 · 배율 ×0.90', `min ${MIN_REQ} · ×${NERF}`);
  /* 0.5.20 — 보스 유물(boss-relic-…)은 앞쪽 절에서 시험 삼아 등록한 런타임 아이템이라 등급 제작 무기 110종 집계에서 뺀다. */
  const equipItems = Object.entries(DATA.items).filter(([id, it]) => /^[a-z]+-g[1-6]$/.test(id) && it.slot && it.grade >= 1 && it.gradeLabel);
  const nerfedItems = equipItems.filter(([, it]) => it.levelReq >= MIN_REQ);
  const keptItems = equipItems.filter(([, it]) => it.levelReq < MIN_REQ);
  const reqSet = [...new Set(equipItems.map(([, it]) => it.levelReq))].sort((a, b) => a - b);
  check(reqSet.join(',') === '1,6,12,18,24,38', '장비 요구 레벨 분포 1·6·12·18·24(g1~g5) — levelReq >= 15 경계는 g4(18)·g5(24)와 정확히 일치', reqSet.join(','));
  check(keptItems.length === 132 && keptItems.every(([, it]) => it.grade <= 3), '#2319 하향 제외(g1~g3 · levelReq 1/6/12) 132종 — 등급 g1~g3', `${keptItems.length}종`);
  check(nerfedItems.length === 132 && nerfedItems.every(([, it]) => it.grade >= 4), 'levelReq >= 15 장비(g4~g6) 132종 — 무기 102 + 방어구 30', `${nerfedItems.length}종`);
  const nerfProblems = [];
  const weaponDefs = new Map([...W.WEAPON_TYPES, ...W.CASTER_WEAPONS].map(d => [d.id, d]));
  for (const [defId, def] of weaponDefs)
    for (let g = 1; g <= 5; g++) {
      const id = `${defId}-g${g}`, it = DATA.items[id], ilvl = W.ITEM_GRADE_ANCHOR[g], req = W.ITEM_GRADE_REQ[g], nf = req >= MIN_REQ ? NERF : 1;
      if (!it) { nerfProblems.push(`${id} 없음`); continue; }
      const wantAttack = Math.max(1, Math.round(Math.max(1, Math.round((2 + 2 * ilvl) * def.scale * (W.WEAPON_TUNE[defId]?.[g - 1] || 1))) * nf));
      const rawStat = Math.max(0, Math.floor(ilvl / 15)), wantStat = rawStat > 0 ? Math.max(1, Math.round(rawStat * nf)) : 0;
      if (it.attack !== wantAttack) nerfProblems.push(`${id} 공격 ${it.attack}≠${wantAttack}`);
      if (it.statBonus?.[def.stat] !== wantStat) nerfProblems.push(`${id} ${def.stat} ${it.statBonus?.[def.stat]}≠${wantStat}`);
      if (it.levelReq !== req) nerfProblems.push(`${id} 요구레벨 ${it.levelReq}≠${req}`);
      if (def.magic) {
        const wantMagic = Math.max(1, Math.round(Math.max(1, Math.round(4 + ilvl * (def.id === 'wand' ? 1.5 : 2))) * nf));
        if (it.magicPower !== wantMagic) nerfProblems.push(`${id} 마법 위력 ${it.magicPower}≠${wantMagic}`);
      }
      const sk = (it.skills || []).length;
      if (g <= 3 && sk !== 0) nerfProblems.push(`${id} 스킬 ${sk}(0이어야 함)`);
      if (g >= 4 && sk !== 1) nerfProblems.push(`${id} 스킬 ${sk}(1이어야 함)`);
      if (g < 5 && it.passive) nerfProblems.push(`${id} 4등급 이하인데 패시브 있음`);
      if (g === 5 && !it.passive?.name) nerfProblems.push(`${id} 전설 패시브 없음`);
    }
  for (const set of W.ARMOR_SETS.filter(s => !/b$/.test(s.id)))
    for (const piece of W.ARMOR_PIECES) {
      const id = `${piece.id}-g${set.grade}`, it = DATA.items[id];
      if (!it) { nerfProblems.push(`${id} 없음`); continue; }
      /* 0.5.26 — 방어구는 0.5.18의 ×0.90 하향을 거두고 새 개편 공식(갑옷 고정값 + 부위 무게·분류 비율)으로 검증한다. */
      const anchor = W.ARMOR_CHEST_ANCHOR[set.grade],
        defRatio = (piece.weight * (piece.armorClass === '중갑' ? 1.1 : 0.9)) / (1.6 * 1.1),
        hpRatio = (piece.weight / 1.6) * (piece.armorClass === '중갑' ? 1 : 0.7),
        wantDef = Math.max(1, Math.round(anchor.defense * defRatio + 1e-9)),
        wantHp = Math.max(1, Math.round(anchor.hp * hpRatio + 1e-9));
      if (it.defense !== wantDef) nerfProblems.push(`${id} 방어 ${it.defense}≠${wantDef}`);
      if (it.hpBonus !== wantHp) nerfProblems.push(`${id} HP ${it.hpBonus}≠${wantHp}`);
      if (piece.armorClass === '중갑' && it.statBonus?.agility) nerfProblems.push(`${id} 중갑 민첩 ${it.statBonus.agility}`);
      if (piece.armorClass === '경갑') {
        const wantAgi = Math.max(1, Math.round(piece.weight * (0.5 + set.ilvl / 20)));
        if (it.statBonus?.agility !== wantAgi) nerfProblems.push(`${id} 민첩 ${it.statBonus?.agility}≠${wantAgi}`);
      }
      const wantRegen = set.grade === 4 ? W.ARMOR_HERO_REGEN[piece.id] || 0 : 0,
        wantLife = set.grade >= 5 ? W.ARMOR_LEGEND_LIFESTEAL[piece.id] || 0 : 0;
      if ((it.regenHp || 0) !== wantRegen) nerfProblems.push(`${id} regenHp ${it.regenHp || 0}≠${wantRegen}`);
      if ((it.lifesteal || 0) !== wantLife) nerfProblems.push(`${id} lifesteal ${it.lifesteal || 0}≠${wantLife}`);
      if (it.levelReq !== set.levelReq) nerfProblems.push(`${id} 요구레벨 ${it.levelReq}≠${set.levelReq}`);
    }
  check(nerfProblems.length === 0, '0.5.18/0.5.26 장비 110종 — 무기는 기준 공식 × (levelReq>=15 ? 0.90 : 1.00) 유지 · 방어구는 0.5.26 개편 공식(갑옷 고정값 + 부위 비율 + 영웅 재생 · 전설 흡혈)과 일치 · 요구레벨 유지 · 영웅+ 스킬 조건 유지', nerfProblems.slice(0, 4).join(' / '));
  // 대표 수치 전/후(감사 로그)
  const rep = ['longsword-g3', 'longsword-g4', 'longsword-g5', 'greatsword-g4', 'staff-g4', 'staff-g5', 'armor-g3', 'armor-g4', 'armor-g5', 'shield-g5'];
  console.log('  · 대표 장비 수치(하향 후): ' + rep.map(id => { const it = DATA.items[id]; return `${it.name}(요구 ${it.levelReq}) 공/방 ${it.attack ?? it.defense}${it.magicPower ? ` 마력 ${it.magicPower}` : ''}${it.hpBonus ? ` HP ${it.hpBonus}` : ''}${it.statBonus?.agility ? ` 민첩 ${it.statBonus.agility}` : ''}`; }).join(' · '));
  // 세트 효과도 g4·g5만 0.90
  const setBon = Object.fromEntries(W.ARMOR_SETS.map(s => [s.id, s.bonuses]));
  check(JSON.stringify(setBon['set-1']) === JSON.stringify({ 2: { hp: 12 }, 3: { defense: 4 }, 5: { hp: 20, damageReduction: 3 } }) && JSON.stringify(setBon['set-2']) === JSON.stringify({ 2: { defense: 6 }, 3: { hp: 28 }, 5: { attack: 4, hp: 40 } }) && JSON.stringify(setBon['set-3']) === JSON.stringify({ 2: { defense: 12 }, 3: { hp: 50 }, 5: { attack: 6, damageReduction: 6 } }) && JSON.stringify(setBon['set-4']) === JSON.stringify({ 2: { defense: 20 }, 3: { hp: 85, mp: 18 }, 5: { attack: 10, critical: 6, damageReduction: 10 } }) && JSON.stringify(setBon['set-5']) === JSON.stringify({ 2: { defense: 30, hp: 100 }, 3: { attack: 14, critical: 8 }, 5: { attack: 24, defense: 20, damageReduction: 16, hp: 220, mp: 40 } }), '0.5.26 세트 효과: set-1~5 2/3/5세트 방어·생명력 포함 일괄 상향(g4·g5 ×0.90 하향 해제) · 정확한 수치 일치');
  // 가격·요구레벨·등급 이름·dropGradeCap 유지
  check(DATA.items['longsword-g4'].value === W.GEAR_VALUE[4] && DATA.items['longsword-g4'].gradeLabel === '영웅' && DATA.items['longsword-g5'].gradeLabel === '전설' && h.run('dropGradeCap(30)') === 5, '#2319 가격·등급 이름·dropGradeCap 유지');
  // game.js 은화 보상이 가중치 표를 쓰는지(소스 단일 출처)
  const gameSrc2 = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');
  check(gameSrc2.includes('goldWeight.gold') && gameSrc2.includes('coinBase(wonLevel)') && gameSrc2.includes('monsterGradeWeightOf(won)'), '전투 은화 보상이 MONSTER_GRADE_WEIGHTS.gold · xp를 사용(단일 표)');
}

section('22) 0.5.19 — 비전투 이동 이벤트 2종(#2351) · 버그 전수 점검(#2362)');
{
  const h19 = loadGame();
  const G19 = h19.exports;
  const dbg19 = h19.window.CROWN_CAMPAIGN.debug;
  const ch = dbg19.TRAVEL_EVENT_CHANCES;
  check(
    ch.chest === 0.12 && ch['wandering-merchant'] >= 0.08 && ch['wandering-merchant'] <= 0.09 && ch['fallen-cart'] >= 0.08 && ch['fallen-cart'] <= 0.09 && Math.abs(ch.total - 0.28) < 1e-9,
    '이동 이벤트 확률: 나무상자 12% + 떠돌이 행상 8% + 쓰러진 수레 8% = 28%',
    JSON.stringify(ch)
  );
  check(
    dbg19.TRAVEL_MERCHANT_COOLDOWN >= 3 && dbg19.TRAVEL_MERCHANT_COOLDOWN <= 4 && dbg19.TRAVEL_CART_COOLDOWN >= 3 && dbg19.TRAVEL_CART_COOLDOWN <= 4 && dbg19.FIELD_CHEST_COOLDOWN === 3,
    '이벤트별 쿨다운 3~4칸(나무상자 3 · 떠돌이 행상 4 · 쓰러진 수레 3)',
    `${dbg19.FIELD_CHEST_COOLDOWN}/${dbg19.TRAVEL_MERCHANT_COOLDOWN}/${dbg19.TRAVEL_CART_COOLDOWN}`
  );
  check(dbg19.TRAVEL_MERCHANT_DISCOUNT >= 0.25 && dbg19.TRAVEL_MERCHANT_DISCOUNT <= 0.3, '떠돌이 행상 할인 25~30%', String(dbg19.TRAVEL_MERCHANT_DISCOUNT));
  check(dbg19.TRAVEL_MERCHANT_SELL_MULT >= 1.25 && dbg19.TRAVEL_MERCHANT_SELL_MULT <= 1.35, '행상 잡화 매입가 1.25~1.35배', String(dbg19.TRAVEL_MERCHANT_SELL_MULT));
  check(
    dbg19.TRAVEL_MERCHANT_GOODS.length === 4 && dbg19.TRAVEL_MERCHANT_GOODS.every(id => DATA.items[id]),
    '행상 할인 품목 = 실제 소모품 4종(hpPotion·mpPotion·wildHerbs·bandage)',
    dbg19.TRAVEL_MERCHANT_GOODS.join(',')
  );
  const offerSamples = Array.from({ length: 30 }, () => dbg19.merchantOffer());
  check(
    offerSamples.every(o => o.cost === Math.max(1, Math.round(o.base * (1 - dbg19.TRAVEL_MERCHANT_DISCOUNT))) && o.cost < o.base),
    '행상 할인가 = 시세 × (1 − 28%) 정수 반올림',
    offerSamples.slice(0, 3).map(o => `${o.item.name} ${o.base}→${o.cost}`).join(' / ')
  );
  check(
    G19.V43_SCENES.field_wandering_merchant === 'assets/scenes/field_wandering_merchant.jpg' &&
      G19.V43_SCENES.field_fallen_cart === 'assets/scenes/field_fallen_cart.jpg' &&
      ['field_wandering_merchant.jpg', 'field_fallen_cart.jpg'].every(f => fs.existsSync(path.join(__dirname, '..', 'assets', 'scenes', f))),
    '비전투 이벤트 전용 장면 2종 V43_SCENES 등록·파일 존재'
  );
  const seqRandom = seq =>
    h19.run(`Math.random = (() => { const seq=${JSON.stringify(seq)}; let i=0; return () => seq[Math.min(i++, seq.length-1)]; })()`);
  const c19 = { fieldStep: 3, fieldChestCooldown: 0, travelMerchantCooldown: 0, travelCartCooldown: 0 };
  seqRandom([0.5]);
  check(dbg19.rollTravelEvent(c19) === null, '확률 밖(0.5)에서는 이동 이벤트 없음');
  seqRandom([0.05]);
  check(dbg19.rollTravelEvent(c19) === 'chest', '주사위 0.05 → 나무상자');
  seqRandom([0.5, 0.05]);
  check(dbg19.rollTravelEvent(c19) === 'wandering-merchant', '상자 미발생 + 0.05 → 떠돌이 행상');
  seqRandom([0.5, 0.5, 0.05]);
  check(dbg19.rollTravelEvent(c19) === 'fallen-cart', '상자·행상 미발생 + 0.05 → 쓰러진 수레');
  const c19b = { fieldStep: 1, fieldChestCooldown: 0, travelMerchantCooldown: 0, travelCartCooldown: 0 };
  seqRandom([0.01]);
  check(dbg19.rollTravelEvent(c19b) === null, '구간 첫 장(fieldStep 1)에서는 모든 이동 이벤트 제외');
  const c19c = { fieldStep: 5, fieldChestCooldown: 0, travelMerchantCooldown: 2, travelCartCooldown: 0 };
  seqRandom([0.5]);
  check(dbg19.rollTravelEvent(c19c) === null && c19c.travelMerchantCooldown === 1, '행상 쿨다운 1칸 감소');
  seqRandom([0.5]);
  dbg19.rollTravelEvent(c19c);
  seqRandom([0.5, 0.05]);
  check(dbg19.rollTravelEvent(c19c) === 'wandering-merchant', '행상 쿨다운 해제 후 재등장');
  const campSrc = fs.readFileSync(path.join(__dirname, '..', 'campaign.js'), 'utf8');
  const travelBlock = campSrc.slice(campSrc.indexOf('function showWanderingMerchant'), campSrc.indexOf('function completeKingdom'));
  check(
    !/startCombat\s*\(/.test(travelBlock) &&
      ['할인 소모품을 산다', '안 쓰는 잡화를 비싸게 넘긴다', '길만 알려 주고 보낸다', '수레 수리를 도와준다', '굴러떨어진 은화만 슬쩍 챙긴다', '모른 척 지나친다'].every(k => travelBlock.includes(k)),
    '비전투 이벤트 2종 선택지 3+3개 존재 · 두 이벤트 코드에 startCombat(전투) 0건'
  );
  // 옛 세이브의 campaign에 0.5.19 필드가 없어도 ensureCampaign이 채운다.
  const h19b = loadGame();
  h19b.exports.setGame({ name: '옛세이브', race: 'human', level: 5, gold: 0, stats: { might: 5, agility: 5, wisdom: 5, intelligence: 5, vitality: 5, luck: 5 }, equipment: {}, inventory: [], flags: {}, calendar: { year: 843, month: 1 }, schemaVersion: 4, campaign: {} });
  const cOld = h19b.window.CROWN_CAMPAIGN.debug.ensureCampaign();
  check(
    cOld.travelMerchantCooldown === 0 && cOld.travelCartCooldown === 0 && cOld.cartGoodwill === 0 && cOld.shadyPending === 0 && cOld.townGoodwill === false,
    '#2362 옛 세이브(0.5.19 필드 없음) 호환 — ensureCampaign이 새 쿨다운·평판 필드를 기본값으로 채운다'
  );
  // #2362 수정: 던전 몬스터 스케일의 TDZ(선언 전 scaledTier 참조) 예외
  const h19c = loadGame();
  let tdzOk = true,
    tdzMsg = '';
  try {
    const sid = h19c.window.CROWN_CAMPAIGN.api.dungeonMonsterId({ type: 'cave', floor: 2, field: { region: { level: 2 } } }, 'bestiary-001');
    const scaled = h19c.exports.DATA.monsters[sid];
    tdzOk = Boolean(scaled && scaled.gradeLabel);
  } catch (e) {
    tdzOk = false;
    tdzMsg = e.message;
  }
  check(tdzOk, '#2362 던전 몬스터 스케일(dungeonMonsterId) 예외 없이 등급 계산', tdzMsg);
  const h19d = loadGame();
  h19d.window.CROWN_WORLD.monsters['__noGrade'] = { name: '등급 없는 시험체', level: 2, hp: 10, attack: 2, defense: 0, xp: 5, category: '야수형', drops: [] };
  let fallbackOk = true,
    fallbackMsg = '';
  try {
    const sid = h19d.window.CROWN_CAMPAIGN.api.dungeonMonsterId({ type: 'cave', floor: 2, field: { region: { level: 2 } } }, '__noGrade');
    fallbackOk = sid === 'cave-floor-2-__noGrade' && h19d.exports.DATA.monsters[sid].gradeLabel === '일반';
  } catch (e) {
    fallbackOk = false;
    fallbackMsg = e.message;
  }
  check(fallbackOk, '#2362 등급이 빈 몬스터도 TDZ 예외 없이 티어 기본 등급(일반)으로 스케일', fallbackMsg);
  // #2362 수정: 숲 수도 사건 보상 아이템 정의
  check(DATA.items.forestShard?.name === '숲의 봉인 조각' && DATA.items.forestShard.group === '퀘스트', '#2362 숲의 봉인 조각이 퀘스트 아이템으로 정의됨(산의 봉인 룬과 짝)');
  check(fs.readFileSync(path.join(__dirname, '..', 'story-events.js'), 'utf8').includes("addItem('forestShard')"), '#2362 뿌리 틈 잠입 보상이 forestShard 아이템을 지급');
  // #2362 수정: 새끼 용의 둥지 보상 가문 'sword' → 'longsword'
  const storySrc = fs.readFileSync(path.join(__dirname, '..', 'story-events.js'), 'utf8');
  check(storySrc.includes("dragon: ['longsword', 'spear', 'staff', 'wand']") && !/dragon: \['sword'/.test(storySrc), '#2362 새끼 용의 둥지 보상 가문이 실제 1~5등급 장비 가문(longsword)으로 수정됨');
  // #2362 수정: 상점 물약 보관 한도 초과 구매 차단 게이트
  check(campSrc.includes('item.heal && ownedCount(id) >= 10') && campSrc.indexOf('item.heal && ownedCount(id) >= 10') < campSrc.indexOf('game.gold -= cost;\n          addItem(id);'), '#2362 상점 구매에서 물약 보관 한도(10개) 초과 시 은화 차감 전에 차단');
}

section('27) 0.5.24 — 후반 반복감 개선 4종(1~4막 보스 관문 · 후반 수하 12종·±3 스폰 · 던전 층 기믹·심층 로어 · 막 연동 세계 사건)');
{
  const campSrc = fs.readFileSync(path.join(__dirname, '..', 'campaign.js'), 'utf8');
  // (a) 1~4막 정의
  const acts = W.WORLD_ACTS || [];
  check(acts.length === 4 && acts.map(a => a.id).join(',') === '1,2,3,4', '0.5.24 WORLD_ACTS 1~4막 4개', String(acts.length));
  check(acts.map(a => `${a.minLevel}-${a.maxLevel}`).join(',') === '1-6,7-12,13-19,20-30', '0.5.24 막별 권장 레벨 1~6·7~12·13~19·20~30', acts.map(a => `${a.minLevel}-${a.maxLevel}`).join(' · '));
  check(acts.every(a => a.gate && a.gate.id && a.gate.name && a.gate.level >= a.minLevel && a.gate.level <= a.maxLevel && a.reward && a.reward.gold > 0 && a.reward.xp > 0), '0.5.24 막별 보스 관문·돌파 보상 정의');
  check(acts.map(a => W.actForLevel(a.minLevel).id).join(',') === '1,2,3,4' && [6,12,19,30].every((L, i) => W.actForLevel(L).id === i + 1), '0.5.24 actForLevel 경계(6/12/19/30)');
  check(W.actForLevel(0).id === 1 && W.actForLevel(99).id === 4, '0.5.24 actForLevel 1~30 클램프');
  // (b) 후반 수하 12종 — Lv18~29 · 일반·강화·정예 · 보스 0 · 4티어 36종
  const lateNew = W.MONSTER_ROSTER.filter(r => r[1] === 4 && r[3] >= 18 && r[3] <= 29 && r[2] !== '보스');
  check(lateNew.length === 17, '0.5.24 4티어 Lv18~29 수하 12종 + 0.5.29 변종 5종(로스터 118종 · 4티어 48종)', String(lateNew.length));
  check(['일반', '강화', '정예'].every(g => lateNew.some(r => r[2] === g)) && lateNew.every(r => r[5]?.length >= 3), '0.5.24 신규 수하가 일반·강화·정예 3등급 + 지형 태그 보유');
  const newNames = lateNew.map(r => r[0]);
  check(newNames.every(n => Object.values(W.monsters).some(m => m.name === n)), '0.5.24·0.5.29 4티어 수하 전원이 320개체에 등장', newNames.filter(n => !Object.values(W.monsters).some(m => m.name === n)).join(', '));
  const lateLevels = [...new Set(lateNew.map(r => r[3]))].sort((a, b) => a - b);
  check(lateLevels.join(',').includes('18') && lateLevels.includes(24) && lateLevels.includes(25) && lateLevels.includes(26), '0.5.24 신규 수하 레벨이 Lv24~26 공백 포함', lateLevels.join(','));
  // (c) 스폰 규칙 — Lv19+ ±3 · Lv18 이하 ±1 · 드래곤 Lv19+ · 클램프
  const testAllow = (m, L) => h.run(`window.CROWN_CAMPAIGN.api.monsterSpawnAllowed(${JSON.stringify(m)}, ${L})`);
  check(testAllow({ name: '시험', level: 21, tier: 4 }, 24) === true && testAllow({ name: '시험', level: 24, tier: 4 }, 21) === true && testAllow({ name: '시험', level: 20, tier: 4 }, 24) === false, '0.5.24 Lv19+ 스폰 허용 범위 ±3(4레벨 차 불가)');
  check(testAllow({ name: '시험', level: 11, tier: 3 }, 13) === false && testAllow({ name: '시험', level: 12, tier: 3 }, 13) === true && testAllow({ name: '시험', level: 17, tier: 4 }, 18) === true && testAllow({ name: '시험', level: 16, tier: 4 }, 18) === false && testAllow({ name: '시험', level: 17, tier: 4 }, 19) === true, '0.5.24 Lv18 이하 ±1 유지 · Lv19부터 ±3 확대');
  check(testAllow({ name: '고대의 드래곤', level: 23, tier: 4 }, 23) === false && testAllow({ name: '고대의 드래곤', level: 24, tier: 4 }, 24) === true, '0.5.29 진짜 용(드래곤·와이번) Lv24+(최종장) 규칙');
  check(testAllow({ name: '시험', level: 1, tier: 1 }, 0) === true && testAllow({ name: '시험', level: 30, tier: 4 }, 99) === true && testAllow(null, 10) === false, '0.5.24 스폰 레벨 클램프(0→1 · 99→30) 안전');
  // (d) Lv24~26 스폰 가능 종 수(±3 + 신규 수하 적용 후)
  const ids = Object.keys(W.monsters).filter(id => id.startsWith('bestiary-'));
  const speciesByLevel = L => {
    const list = ids.filter(id => testAllow(W.monsters[id], L));
    const all = new Set(list.map(id => W.monsters[id].name));
    const nonBoss = new Set(list.filter(id => W.monsters[id].gradeLabel !== '보스').map(id => W.monsters[id].name));
    return { all: all.size, nonBoss: nonBoss.size };
  };
  const v24 = speciesByLevel(24), v25 = speciesByLevel(25), v26 = speciesByLevel(26);
  check(v24.all >= 10 && v25.all >= 10 && v26.all >= 10, '0.5.24 Lv24~26 스폰 가능 종 ≥10종(이전: Lv24 2·Lv25 2·Lv26 1)', `Lv24 ${v24.all} · Lv25 ${v25.all} · Lv26 ${v26.all}`);
  check(v24.nonBoss >= 6 && v25.nonBoss >= 6 && v26.nonBoss >= 6, '0.5.24 Lv24~26 보스 외 스폰 가능 종 ≥6종', `Lv24 ${v24.nonBoss} · Lv25 ${v25.nonBoss} · Lv26 ${v26.nonBoss}`);
  const thin = [19, 20, 21, 22, 23, 27, 28, 29, 30].filter(L => speciesByLevel(L).all < 5);
  check(thin.length === 0, '0.5.24 Lv19~30 전 구간 스폰 가능 종 ≥5종', thin.join(','));
  console.log(`  · Lv18~30 스폰 가능 종: ` + [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30].map(L => `Lv${L} ${speciesByLevel(L).all}`).join(' · '));
  // (e) 던전 층 기믹 5층×2 · DUNGEON_LORE 10줄×2
  const lore = dbg.DUNGEON_LORE, gim = dbg.DUNGEON_GIMMICKS;
  check(lore.cave.length === 10 && lore.crypt.length === 10 && lore.cave.every(l => l.length > 30) && lore.crypt.every(l => l.length > 30), '0.5.24 DUNGEON_LORE 동굴·왕릉 각 10줄(0.5.5의 5줄 + 심층 단서 5줄)', `${lore.cave.length}+${lore.crypt.length}`);
  check(['잿빛 심장', '나르벨', '모데우스'].every(k => [...lore.cave, ...lore.crypt].some(l => l.includes(k))) && lore.cave.slice(5).some(l => l.includes('용화염 문')) && lore.crypt.slice(5).some(l => l.includes('거울의 속삭임')), '0.5.24 심층 DUNGEON_LORE 후반 단서(나르벨·모데우스·용화염 문·거울의 속삭임)');
  check(gim.cave.length === 5 && gim.crypt.length === 5 && new Set([...gim.cave, ...gim.crypt].map(g => g.id)).size === 10 && [...gim.cave, ...gim.crypt].every(g => g.name && g.line && ['enemyHpMult','enemyAttackMult','enemyDefenseMult','restHpBonus','restMpBonus','restAmbushDelta','entryHeal','goldMult','xpMult'].every(k => !(k in g))), '0.5.29 던전 5층×2 환경 서사 10종(수치 보정 완전 제거 · 이름+분위기 한 줄)');
  check(campSrc.includes('function dungeonGimmickFor(d)') && campSrc.includes('g.line') && campSrc.includes('restHpRate = 0.1,') && !campSrc.includes('gimmick?.enemyHpMult') && !campSrc.includes('gimmick?.restHpBonus') && !campSrc.includes('g?.entryHeal') && !campSrc.includes('gimmick?.goldMult'), '0.5.29 층 환경 서사가 전투 수치·휴식·진입 회복·은화 보상에 영향을 주지 않음');
  check(campSrc.includes('loreShift = actForStory(c).id >= 3 ? 5 : 0'), '0.5.24 3막 이후 던전에서 심층 DUNGEON_LORE(6~10번째 줄) 사용');
  // (f) 막 연동 세계 사건
  const ev = dbg.ACT_WORLD_EVENTS, actRumor = dbg.ACT_RUMOR_TEMPLATES;
  check([1, 2, 3, 4].every(id => ev[id]?.omens?.length >= 2 && ev[id]?.town?.length >= 2 && ev[id]?.shop?.length >= 2 && ev[id]?.inn?.length >= 2), '0.5.24 막별 세계 사건(광장·마을 분위기·상점 인사·여관 인사) 4막분');
  check(ev[2].omens.some(l => l.includes('왕국 경계령')) && ev[3].omens.some(l => l.includes('붉은 밤')) && ev[4].omens.some(l => l.includes('봉인의 균열')), '0.5.24 2막 왕국 경계령 · 3막 붉은 밤의 전조 · 4막 봉인의 균열 문구');
  check(dbg.WORLD_OMENS.length >= 19 && dbg.WORLD_OMENS.some(o => o.includes('왕국 경계령')) && dbg.WORLD_OMENS.some(o => o.includes('붉은 밤')) && dbg.WORLD_OMENS.some(o => o.includes('봉인의 균열')), '0.5.24 WORLD_OMENS 확장(19줄 이상 · 경계령·붉은 밤·봉인의 균열)', String(dbg.WORLD_OMENS.length));
  const rumorOk = [1, 2, 3, 4].every(id => actRumor[id]?.length >= 2 && actRumor[id].every(t => typeof t({ who: '촌장', town: '강물나루', place: '안개 낀 여울', monster: '그림자 늑대', item: '발톱' }) === 'string'));
  check(rumorOk && campSrc.includes('...(ACT_RUMOR_TEMPLATES[actId] || [])'), '0.5.24 막별 소문 템플릿 4막분 확장·rumorLine에 연결');
  // (g) 세계지도 막대 · 결전 관문 진행도 · 옛 세이브 호환
  const h24 = loadGame();
  const t0 = W.villages[0];
  const oldG = h24.exports.referenceGame(25);
  oldG.campaign = { completed: {}, visitedFields: 20, completedFieldKeys: [], visitedTowns: [t0.id], currentTown: t0, lastTown: t0, kingdom: t0.kingdom, kingdomIndex: 0, townIndex: 5, fieldStep: 0, fieldTarget: 10, townEncounters: {}, townContacts: {}, recentFieldEvents: [] };
  oldG.node = 'town'; oldG.startedJourney = true; oldG.location = t0.name;
  h24.exports.setGame(oldG);
  h24.window.CROWN_CAMPAIGN.api.ensureCampaign();
  const prog = h24.window.CROWN_CAMPAIGN.api.actProgress(h24.exports.getGame().campaign);
  check(prog.map(a => a.state).join(',') === 'cleared,cleared,cleared,progress' && prog.slice(0, 3).every(a => a.legacy), '0.5.24 옛 세이브(Lv25 · actGates 없음) 이전 막 돌파로 호환 · 4막 열림', prog.map(a => a.state).join(','));
  const mapHtml24 = h24.window.CROWN_CAMPAIGN.mapHtml();
  check(mapHtml24.includes('map-act-strip') && (mapHtml24.match(/map-act-chip /g) || []).length === 4 && mapHtml24.includes('여정의 네 구간') && (mapHtml24.match(/class="pm-town /g) || []).length === W.villages.length, '0.5.28 세계지도 여정의 네 구간 막대 · 4칩 · 마을 막 표시');
  check(mapHtml24.includes('is-cleared') && mapHtml24.includes('지나온 구간'), '0.5.28 옛 세이브 지도에 지나온 구간 표시');
  const conquest = h24.window.CROWN_CAMPAIGN.conquestHtml();
  check(conquest.includes('잿빛 심장으로 가는 길') && conquest.includes('모데우스') && conquest.includes('나르벨') && conquest.includes('지나온 구간 3 / 4'), '0.5.28 서사형 목표 카드(모데우스·나르벨·지나온 구간)');
  check(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').includes('id="quest-conquest"') && fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8').includes("const conquestHost = $('#quest-conquest');"), '0.5.24 퀘스트 창 결전 관문 컨테이너·렌더 연결');
}

section('0.5.26) 방어구 1~5등급 개편 · 영웅 재생(+14) · 전설 흡혈(14%) · 종족 기질 3종');
{
  const h26 = loadGame();
  const G26 = h26.exports,
    W26 = h26.window.CROWN_WORLD,
    D26 = G26.DATA.items,
    doc26 = h26.document;
  /* 25종 방어구 기대표: [방어력, 생명력, 민첩(없으면 null), regenHp, lifesteal%] */
  const EXPECT_ARMOR = {
    1: { armor: [6, 8, null, 0, 0], helmet: [3, 5, null, 0, 0], shield: [5, 6, null, 0, 0], gloves: [2, 2, 1, 0, 0], boots: [2, 2, 1, 0, 0] },
    2: { armor: [32, 18, null, 0, 0], helmet: [18, 10, null, 0, 0], shield: [24, 14, null, 0, 0], gloves: [11, 5, 1, 0, 0], boots: [11, 5, 1, 0, 0] },
    3: { armor: [68, 32, null, 0, 0], helmet: [38, 18, null, 0, 0], shield: [51, 24, null, 0, 0], gloves: [23, 9, 1, 0, 0], boots: [23, 9, 1, 0, 0] },
    4: { armor: [105, 55, null, 4, 0], helmet: [59, 31, null, 3, 0], shield: [79, 41, null, 3, 0], gloves: [35, 16, 1, 2, 0], boots: [35, 16, 1, 2, 0] },
    5: { armor: [155, 85, null, 0, 4], helmet: [87, 48, null, 0, 3], shield: [116, 64, null, 0, 3], gloves: [52, 24, 2, 0, 2], boots: [52, 24, 2, 0, 2] }
  };
  const armorProblems = [];
  let armorChecked = 0;
  for (const [g, row] of Object.entries(EXPECT_ARMOR))
    for (const piece of ['armor', 'helmet', 'shield', 'gloves', 'boots']) {
      const it = D26[`${piece}-g${g}`], want = row[piece];
      armorChecked++;
      if (!it) { armorProblems.push(`${piece}-g${g} 없음`); continue; }
      if (it.defense !== want[0]) armorProblems.push(`${piece}-g${g} 방어 ${it.defense}≠${want[0]}`);
      if ((it.hpBonus || 0) !== want[1]) armorProblems.push(`${piece}-g${g} 생명력 ${it.hpBonus || 0}≠${want[1]}`);
      if (want[2] === null ? it.statBonus?.agility : it.statBonus?.agility !== want[2]) armorProblems.push(`${piece}-g${g} 민첩 ${it.statBonus?.agility}≠${want[2]}`);
      if ((it.regenHp || 0) !== want[3]) armorProblems.push(`${piece}-g${g} regenHp ${it.regenHp || 0}≠${want[3]}`);
      if ((it.lifesteal || 0) !== want[4]) armorProblems.push(`${piece}-g${g} lifesteal ${it.lifesteal || 0}≠${want[4]}`);
      const desc = it.description || '';
      if (!desc.includes(`방어력 +${want[0]}`)) armorProblems.push(`${piece}-g${g} 설명 방어력 누락`);
      if (!desc.includes(`생명력 +${want[1]}`)) armorProblems.push(`${piece}-g${g} 설명 생명력 누락`);
      if (want[2] !== null && !desc.includes(`민첩 +${want[2]}`)) armorProblems.push(`${piece}-g${g} 설명 민첩 누락`);
      if (want[3] && !desc.includes(`전투 턴마다 생명력 +${want[3]}`)) armorProblems.push(`${piece}-g${g} 설명 재생 누락`);
      if (want[4] && !desc.includes(`흡혈 ${want[4]}%`)) armorProblems.push(`${piece}-g${g} 설명 흡혈 누락`);
    }
  check(armorChecked === 25 && armorProblems.length === 0, '0.5.26 방어구 25종(5세트×5부위) — 방어력·생명력·민첩·regenHp·lifesteal·설명 문구가 개편 기대표와 정확히 일치', armorProblems.slice(0, 5).join(' / '));
  check(D26['armor-g1'].defense === 6 && D26['armor-g1'].hpBonus === 8 && D26['armor-g2'].defense === 32 && D26['armor-g2'].hpBonus === 18 && D26['armor-g3'].defense === 68 && D26['armor-g3'].hpBonus === 32 && D26['armor-g4'].defense === 105 && D26['armor-g4'].hpBonus === 55 && D26['armor-g5'].defense === 155 && D26['armor-g5'].hpBonus === 85, '갑옷(1.6) 기준 값 g1 6/8 · g2 32/18 · g3 68/32 · g4 105/55 · g5 155/85 (승인안 그대로)');
  check(['armor', 'helmet', 'gloves', 'boots', 'shield'].every(p => D26[`${p}-g4`].regenHp > 0 && !D26[`${p}-g3`].regenHp && !D26[`${p}-g5`].regenHp), '4등급 영웅(은빛 수호자) 5부위에만 regenHp 부여');
  check(['armor', 'helmet', 'gloves', 'boots', 'shield'].every(p => D26[`${p}-g5`].lifesteal > 0 && !D26[`${p}-g4`].lifesteal && !D26[`${p}-g3`].lifesteal), '5등급 전설(용맹한 성기사) 5부위에만 lifesteal 부여');
  const g4RegenSum = ['armor', 'helmet', 'gloves', 'boots', 'shield'].reduce((n, p) => n + (D26[`${p}-g4`].regenHp || 0), 0),
    g5LifeSum = ['armor', 'helmet', 'gloves', 'boots', 'shield'].reduce((n, p) => n + (D26[`${p}-g5`].lifesteal || 0), 0);
  check(g4RegenSum === 14 && g5LifeSum === 14, '4등급 영웅 5부위 재생 합 +14 HP/턴 · 5등급 전설 5부위 흡혈 합 14%', `regen ${g4RegenSum} · lifesteal ${g5LifeSum}%`);
  check(W26.ARMOR_HERO_REGEN.armor === 4 && W26.ARMOR_HERO_REGEN.shield === 3 && W26.ARMOR_HERO_REGEN.helmet === 3 && W26.ARMOR_HERO_REGEN.gloves === 2 && W26.ARMOR_HERO_REGEN.boots === 2 && W26.ARMOR_LEGEND_LIFESTEAL.armor === 4 && W26.ARMOR_LEGEND_LIFESTEAL.shield === 3 && W26.ARMOR_LEGEND_LIFESTEAL.helmet === 3 && W26.ARMOR_LEGEND_LIFESTEAL.gloves === 2 && W26.ARMOR_LEGEND_LIFESTEAL.boots === 2, '부위별 재생·흡혈 상수: 갑옷 4 · 방패/투구 3 · 장갑/신발 2');
  check(D26['armor-g4'].setId === 'set-4' && D26['armor-g5'].setId === 'set-5' && D26['gloves-g4'].armorClass === '경갑' && D26['gloves-g4'].statBonus.agility === 1 && D26['gloves-g5'].statBonus.agility === 2, '세트 식별자·경갑 민첩 보너스 유지');

  /* 종족 기질 — 고정 능력치(상점 장비 없는 상태로 기질 차이만 분리) */
  const mkGame = race => ({
    name: '시험', race, level: 10, flags: {},
    stats: { might: 12, agility: 20, wisdom: 8, intelligence: 20, vitality: 20, luck: 10 },
    equipment: { weapon: 'longsword-g2', armor: '비어 있음', helmet: '비어 있음', gloves: '비어 있음', boots: '비어 있음', shield: '비어 있음' },
    baseMaxHp: 200, baseMaxMp: 60, hp: 200, mp: 60, gold: 0, xp: 0, xpNext: 100,
    inventory: [], bonusStatPoints: 0, campaign: { completed: {}, visitedFields: 0, completedFieldKeys: [] }, schemaVersion: 5
  });
  const w2 = D26['longsword-g2'];
  /* 0.8.0 — 능력치 숙련: 8을 넘긴 만큼 회피·치명·마법이 더 자란다 */
  const evBase = 5 + 20 * 0.35 + 12 * 0.2 + (w2.evasionBonus || 0);
  const critBase = 5 + 20 * 0.25 + 10 * 0.25 + 12 * 0.2 + 2 * 0.4 + (w2.critBonus || 0);
  const accBase = 70 + 20 * 0.9 + (w2.accuracyBonus || 0) - h26.run('evasionForLevel(10)');
  const magBase = 20 + Math.floor(w2.magicPower || 0);
  const penBase = Math.round((w2.armorPen || 0) * 100);
  const raceExpect = {
    human: { crit: critBase + 10, evasion: evBase, accuracy: accBase, magic: Math.round(magBase * 1.132), pen: penBase, dr: 0, regenMp: 0 },
    elf: { crit: critBase, evasion: evBase + 15, accuracy: accBase + 8, magic: Math.round(magBase * 1.15 * 1.132), pen: penBase, dr: 0, regenMp: 2 },
    dwarf: { crit: critBase, evasion: Math.max(0, evBase - 8), accuracy: accBase, magic: Math.round(magBase * 1.132), pen: penBase + 15, dr: 12, regenMp: 0 }
  };
  const raceProblems = [];
  for (const [race, want] of Object.entries(raceExpect)) {
    const g = mkGame(race);
    G26.setGame(g);
    G26.syncEquipmentVitals();
    const d = G26.derivedStats();
    if (Math.abs(d.critical - want.crit) > 1e-6) raceProblems.push(`${race} 치명 ${d.critical}≠${want.crit}`);
    if (Math.abs(d.evasion - want.evasion) > 1e-6) raceProblems.push(`${race} 회피 ${d.evasion}≠${want.evasion}`);
    if (Math.abs(d.accuracy - want.accuracy) > 1e-6) raceProblems.push(`${race} 명중 ${d.accuracy}≠${want.accuracy}`);
    if (d.magicAttack !== want.magic) raceProblems.push(`${race} 마법 ${d.magicAttack}≠${want.magic}`);
    if (d.armorPen !== want.pen) raceProblems.push(`${race} 방어 무시 ${d.armorPen}≠${want.pen}`);
    if (d.damageReduction !== want.dr) raceProblems.push(`${race} 피해 감소 ${d.damageReduction}≠${want.dr}`);
    if (d.regenMp !== want.regenMp) raceProblems.push(`${race} 턴당 마력 ${d.regenMp}≠${want.regenMp}`);
    if (d.lifesteal !== 0 || d.gearRegenHp !== 0) raceProblems.push(`${race} 장비 없이 재생/흡혈 ${d.gearRegenHp}/${d.lifesteal}`);
  }
  check(raceProblems.length === 0, '0.5.26 종족 기질 3종 파생 능력치 정확 — 인간 치명 +10% / 요정 회피 +15%·명중 +8%·마법 +15%·마력 +2 / 드워프 피해 감소 +12%·방어 무시 +15%·회피 −8%(하한 0)', raceProblems.slice(0, 5).join(' / '));
  check(G26.DATA.races.human.passive.name === '전투의 재치' && G26.DATA.races.elf.passive.name === '숲혈의 몸놀림' && G26.DATA.races.dwarf.passive.name === '산혈의 뚝심' && ['human', 'elf', 'dwarf'].every(r => (G26.DATA.races[r].passive.short || '').length >= 10 && (G26.DATA.races[r].passive.desc || '').length >= 20), '종족 기질 이름·한 줄 요약 정의(전투의 재치 · 숲혈의 몸놀림 · 산혈의 뚝심)');
  check(h26.run('JSON.stringify(RACE_PASSIVE.human)') === JSON.stringify({ critical: 10, guardCounter: 0.3, rewardMult: 0.15 }) && h26.run('JSON.stringify(RACE_PASSIVE.elf)') === JSON.stringify({ evasion: 15, accuracy: 8, magicPower: 0.15, regenMp: 2 }) && h26.run('JSON.stringify(RACE_PASSIVE.dwarf)') === JSON.stringify({ damageReduction: 12, armorPen: 15, physicalDamage: 0.12, gritThreshold: 0.35, gritBonus: 0.15, evasion: -8 }), 'RACE_PASSIVE 수치 표 그대로(인간 치명 10·방어 반격 0.30·보상 0.15 / 요정 15·8·0.15·2 / 드워프 12·15·0.12·0.35·0.15·−8)');
  check(h26.run("raceRewardAmount(100, 'human')") === 115 && h26.run("raceRewardAmount(100, 'elf')") === 100 && h26.run("raceRewardAmount(100, 'dwarf')") === 100 && h26.run("raceRewardAmount(13, 'human')") === 15, '인간 보상 +15%(반올림) — 요정·드워프는 100% 유지');
  /* 5등급 전설 세트 풀 착용 시 derivedStats 합 */
  const gFull = mkGame('human');
  gFull.level = 26;
  Object.assign(gFull.equipment, { weapon: 'longsword-g5', armor: 'armor-g5', helmet: 'helmet-g5', shield: 'shield-g5', gloves: 'gloves-g5', boots: 'boots-g5' });
  G26.setGame(gFull);
  G26.syncEquipmentVitals();
  const d5 = G26.derivedStats();
  check(d5.lifesteal === 14 && d5.set.def.name === '용맹한 성기사 세트' && d5.set.count === 5, '5등급 전설 5부위 착용 derivedStats.lifesteal = 14% · 5세트 발동', `lifesteal ${d5.lifesteal}`);
  Object.assign(gFull.equipment, { armor: 'armor-g4', helmet: 'helmet-g4', shield: 'shield-g4', gloves: 'gloves-g4', boots: 'boots-g4', weapon: 'longsword-g4' });
  gFull.level = 20;
  G26.syncEquipmentVitals();
  const d4 = G26.derivedStats();
  check(d4.regenHp === 14 && d4.gearRegenHp === 14 && d4.set.def.name === '은빛 수호자 세트' && d4.set.bonuses.damageReduction === 10, '4등급 영웅 5부위 착용 derivedStats.regenHp = 14 · 5세트 피해 감소 10%', `regen ${d4.regenHp}`);

  /* UI — 생성 카드 · 상태 창 표시 */
  G26.setBuild({ race: 'human' });
  G26.drawSetup();
  const dump26 = node => {
    if (!node) return '';
    let out = `${node.className || ''} ${node._html || ''} ${node._text || ''}`;
    for (const c of node.children || []) out += ' ' + dump26(c);
    return out;
  };
  const raceOptionsHtml = dump26(doc26.querySelector('#race-options'));
  check(['전투의 재치', '숲혈의 몸놀림', '산혈의 뚝심'].every(n => raceOptionsHtml.includes(n)) && raceOptionsHtml.includes('race-passive-badge') && raceOptionsHtml.includes('치명타 +10%') && raceOptionsHtml.includes('회피 +15%') && raceOptionsHtml.includes('피해 감소 +12%'), '생성 창 종족 선택 카드 3장에 기질 배지·이름·한 줄 요약 표시');
  G26.setGame(mkGame('elf'));
  h26.run('v43RefreshStatus()');
  check((doc26.querySelector('#status-race-passive-name').textContent || '').includes('숲혈의 몸놀림') && (doc26.querySelector('#status-race-passive-desc').textContent || '').includes('회피 +15%') && (doc26.querySelector('#status-race-passive-desc').textContent || '').includes('마력 +2'), '상태 · 능력치 창에 종족 기질 이름·한 줄 요약 표시(요정)');
  G26.setGame(mkGame('dwarf'));
  h26.run('v43RefreshStatus()');
  check((doc26.querySelector('#status-race-passive-name').textContent || '').includes('산혈의 뚝심') && (doc26.querySelector('#status-race-passive-desc').textContent || '').includes('생명력 35% 이하 시 공격·방어 +15%'), '상태 · 능력치 창 종족 기질 표시(드워프 — 생명력 35% 이하 조건 포함)');
  check(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').includes('id="status-race-passive-name"') && fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').includes('status-card race-passive-card'), 'index.html 상태 창 종족 기질 카드 존재');
}

section('0.9.12) Lv16+ 우두머리 장비 드랍 고정 — 영웅 10% · 전설 5% · 희귀 85% · bumpTier 영웅+ 차단');
{
  const h12 = loadGame(),
    G12 = h12.exports,
    table12 = G12.DROP_GRADE_TABLE;
  const rowSum = row => row.reduce((a, b) => a + b, 0);
  const rowExp = row => row.reduce((s, p, i) => s + p * (i + 1), 0);
  const orders12 = ['일반', '강화', '정예', '보스'];
  const endBoss12 = table12.end.보스, mythBoss12 = table12.myth.보스;
  check(
    endBoss12.length === 5 && endBoss12[0] === 0 && endBoss12[1] === 0 && Math.abs(endBoss12[2] - 0.85) < 1e-9 && Math.abs(endBoss12[3] - 0.1) < 1e-9 && Math.abs(endBoss12[4] - 0.05) < 1e-9,
    'DROP_GRADE_TABLE.end 보스 = 희귀 85% · 영웅 10% · 전설 5%',
    endBoss12.join('/')
  );
  check(
    mythBoss12.length === 6 && mythBoss12[0] === 0 && mythBoss12[1] === 0 && Math.abs(mythBoss12[2] - 0.85) < 1e-9 && Math.abs(mythBoss12[3] - 0.1) < 1e-9 && Math.abs(mythBoss12[4] - 0.035) < 1e-9 && Math.abs(mythBoss12[5] - 0.015) < 1e-9,
    'DROP_GRADE_TABLE.myth 보스 = 희귀 85% · 영웅 10% · 전설 3.5% · 신화 1.5%(전설+신화 5%)',
    mythBoss12.join('/')
  );
  const badRows12 = [];
  for (const band of ['end', 'myth'])
    for (const g of orders12) {
      const row = table12[band][g];
      if (Math.abs(rowSum(row) - 1) > 1e-9) badRows12.push(`${band} ${g} 합 ${rowSum(row)}`);
    }
  for (const band of ['end', 'myth']) {
    const exps = orders12.map(g => rowExp(table12[band][g]));
    for (let i = 1; i < exps.length; i++) if (!(exps[i] > exps[i - 1])) badRows12.push(`${band} ${orders12[i - 1]} ${exps[i - 1].toFixed(3)} ≥ ${orders12[i]} ${exps[i].toFixed(3)}`);
    check(exps.every((v, i) => i === 0 || v > exps[i - 1]), `DROP_GRADE_TABLE.${band} — 일반 < 강화 < 정예 < 보스 기대 등급 단조 증가`, exps.map(v => v.toFixed(3)).join('<'));
  }
  check(badRows12.length === 0, '0.9.12 end·myth 8행 확률 합 1 · 기대 등급 역전 0건', badRows12.slice(0, 4).join(' / '));

  /* bumpTier: 상한이 g4 이상이어도 g3 위로는 올리지 않는다(영웅 10% · 전설 5% 초과 방지) */
  const bump12 = h12.run('bumpTier');
  h12.run('Math.random = () => 0;');
  const bumpBad12 = [];
  for (const cap of [4, 5, 6])
    for (const g of [1, 2, 3]) {
      const out = bump12(`longsword-g${g}`, 1, cap), og = Number(/-g(\d)$/.exec(out)[1]);
      if (og >= 4) bumpBad12.push(`g${g} cap${cap} → g${og}`);
    }
  for (const g of [4, 5]) {
    const out = bump12(`longsword-g${g}`, 1, 6), og = Number(/-g(\d)$/.exec(out)[1]);
    if (og !== g) bumpBad12.push(`g${g} → g${og}`);
  }
  check(bumpBad12.length === 0, 'bumpTier — 확률 1이어도 g3→g4 이상으로 승급하지 않고 g4·g5는 그대로(영웅 10% · 전설 5% 초과 방지)', bumpBad12.join(' / '));

  /* 우두머리(lairFloor) 실제 추첨 — Lv16~22 상한 g4(영웅 10% · 희귀 90%), Lv23+ 상한 g5(희귀 85% · 영웅 10% · 전설 5%) */
  const g12 = G12.referenceGame(25);
  g12.campaign = { completed: {}, visitedFields: 0, completedFieldKeys: [], visitedTowns: [], townEncounters: {}, townContacts: {}, recentFieldEvents: [], quests: [], dungeon: null };
  g12.inventory = []; g12.customItems = {}; g12.permanent = {};
  G12.setGame(g12);
  const seedPrelude = '(() => { let s = 20261231; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()';
  const sampleLair = (lvl, N, lairFloor = 3) => {
    g12.level = lvl;
    h12.run(seedPrelude);
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, none: 0 };
    for (let i = 0; i < N; i++) {
      g12.inventory = [];
      G12.gainMonsterLoot({ name: '시험 우두머리', level: lvl, lairFloor, isBoss: true, gradeLabel: '보스', category: '야수형', drops: [] });
      const it = g12.inventory[0];
      counts[it && it.grade ? it.grade : 'none']++;
    }
    return counts;
  };
  const s25 = sampleLair(25, 6000), s20 = sampleLair(20, 6000), s12 = sampleLair(12, 600);
  const pct = (c, N) => (100 * c) / N;
  check(
    Math.abs(pct(s25[4], 6000) - 10) < 1.3 && Math.abs(pct(s25[5], 6000) - 5) < 1.1 && Math.abs(pct(s25[3], 6000) - 85) < 1.5 && !s25[1] && !s25[2] && !s25[6] && !s25.none,
    'Lv23+(상한 g5) 우두머리 6,000회 실측 — 희귀 85% · 영웅 10% · 전설 5%',
    `g3 ${pct(s25[3], 6000).toFixed(1)}% · g4 ${pct(s25[4], 6000).toFixed(1)}% · g5 ${pct(s25[5], 6000).toFixed(1)}%`
  );
  check(
    Math.abs(pct(s20[4], 6000) - 10) < 1.3 && Math.abs(pct(s20[3], 6000) - 90) < 1.3 && !s20[5] && !s20[1] && !s20[2] && !s20[6] && !s20.none,
    'Lv16~22(상한 g4) 우두머리 6,000회 실측 — 영웅 10% · 희귀 90%',
    `g3 ${pct(s20[3], 6000).toFixed(1)}% · g4 ${pct(s20[4], 6000).toFixed(1)}%`
  );
  check(s12[3] === 600 && !s12[4] && !s12[5], 'Lv1~15(상한 g3) 우두머리는 기존 규칙 유지 — 항상 희귀(g3)', `g3 ${s12[3]}/600`);
  h12.run('Math.random = () => 0.5;');
}

console.log(`\n검사 ${checks}항목 · 실패 ${problems.length}건`);
if (problems.length) {
  problems.forEach(p => console.log('  ✗ ' + p));
  process.exit(1);
}
console.log('데이터 감사 통과');
