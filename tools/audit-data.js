#!/usr/bin/env node
/* 절차 데이터·사건 데이터 무결성 감사.
 * 실제 game.js / world-content.js / campaign.js / story-events.js를 Node vm에서 불러와 검사한다.
 * 사용: node tools/audit-data.js */
'use strict';
const { loadGame } = require('./lib/load-game.js');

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

section('1) 왕국·마을');
check(W.kingdoms.length === 3, '왕국 3개', String(W.kingdoms.length));
check(
  ['river', 'leaf', 'stone'].every(id => W.kingdoms.some(k => k.id === id)),
  '왕국 id river/leaf/stone'
);
let villageTotal = 0;
for (const k of W.kingdoms) {
  const towns = W.villages.filter(v => v.kingdom === k.id);
  villageTotal += towns.length;
  check(towns.length === k.townCount, `${k.name} 마을 수 = townCount`, `${towns.length}/${k.townCount}`);
  check(towns.length >= 8 && towns.length <= 12, `${k.name} 마을 8~12개`, String(towns.length));
  check(towns[0]?.frontier === true && towns.filter(t => t.frontier).length === 1, `${k.name} 변경 마을 1곳`);
  check(towns.some(t => t.capital && t.name === k.capital), `${k.name} 수도 ${k.capital}`);
  check(
    towns.every((t, i) => t.mapIndex === i),
    `${k.name} mapIndex 연속`
  );
  check(
    towns.every(t => t.level >= 1 && t.level <= 30),
    `${k.name} 마을 권장 레벨 1~30`
  );
}
check(villageTotal === 32, '마을 총 32곳', String(villageTotal));
const villageNames = W.villages.map(v => v.name);
check(new Set(villageNames).size === villageNames.length, '마을 이름 고유');

section('2) 지역·지명');
check(W.regions.length === 80, '지역 80곳', String(W.regions.length));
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
const terrainClasses = new Set(['water', 'marsh', 'forest', 'plain', 'hill', 'mountain', 'ravine', 'road', 'ruin']);
let placeTotal = 0;
const allPlaceNames = [];
for (const k of W.kingdoms) {
  const list = W.placeNames[k.id] || [];
  placeTotal += list.length;
  check(list.length === 360, `${k.name} 필드 지명 360개`, String(list.length));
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
check(placeTotal === 1080, '필드 지명 총 1,080개', String(placeTotal));
const uniquePlaces = new Set(allPlaceNames).size;
check(uniquePlaces === allPlaceNames.length, '필드 지명 서로 겹치지 않음', `${uniquePlaces}/${allPlaceNames.length}`);
const allNames = new Set([...villageNames, ...regionNames, ...allPlaceNames]).size;
check(allNames === villageTotal + 80 + placeTotal, '마을·지역·필드 지명 전체 고유', `${allNames}`);

section('3) 몬스터');
const bestiaryIds = Object.keys(W.monsters).filter(id => id.startsWith('bestiary-'));
check(bestiaryIds.length === 320, '절차 몬스터 320종', String(bestiaryIds.length));
check(
  bestiaryIds.every((id, i) => id === `bestiary-${String(i + 1).padStart(3, '0')}`),
  'bestiary-001~320 연속 id'
);
const monsterNames = Object.values(W.monsters).map(m => m.name);
check(new Set(monsterNames).size === monsterNames.length, '몬스터 이름 고유', `${new Set(monsterNames).size}/${monsterNames.length}`);
const regionIds = new Set(W.regions.map(r => r.id));
const categories = new Set(['동물형', '식물형', '고블린형', '오크형', '인간형', '언데드형', '용족', '거인형', '구성체', '정령형', '악마형']);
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
check(
  Object.values(W.monsters).every(m => m.level >= 1 && m.level <= 30),
  '몬스터 레벨 1~30'
);
for (const id of ['hare', 'wolf', 'goblin', 'orc', 'dragon', 'demon']) {
  check(Boolean(DATA.monsters[id]?.level && DATA.monsters[id]?.hp > 0), `스토리 몬스터 ${id}`);
}

section('4) 아이템·물약·장비');
const FAMILIES = [
  'sword', 'dao', 'spear', 'axe', 'greatsword', 'bow', 'dagger', 'staff', 'wand',
  'helmet', 'armor', 'gloves', 'boots', 'shield'
];
let itemProblems = [];
for (const fam of FAMILIES) {
  for (let i = 0; i < 50; i++) {
    const nn = String(i).padStart(2, '0');
    const base = DATA.items[`${fam}-${nn}`];
    if (!base) {
      itemProblems.push(`${fam}-${nn} 없음`);
      continue;
    }
    if (!base.name || !base.group || !base.slot || !base.itemLevel || !base.levelReq) itemProblems.push(`${fam}-${nn} 필드 누락`);
    const expectedReq = 1 + Math.floor((i * 29) / 49);
    if (base.levelReq !== expectedReq) itemProblems.push(`${fam}-${nn} levelReq ${base.levelReq}≠${expectedReq}`);
    if (!DATA.items[`${fam}-${nn}-low`] || !DATA.items[`${fam}-${nn}-high`]) itemProblems.push(`${fam}-${nn} 하급/상급 누락`);
    if (!(base.value > 0)) itemProblems.push(`${fam}-${nn} 가격 0`);
  }
}
check(itemProblems.length === 0, '14계열 × 50 ilvl × 하급/일반/상급', itemProblems.slice(0, 4).join(' / '));
let potionProblems = [];
for (let i = 0; i < 50; i++) {
  const nn = String(i).padStart(2, '0');
  for (const kind of ['hp', 'mp']) {
    const base = DATA.items[`${kind}-potion-${nn}`];
    const expected = Math.min(80, 20 + i + 1);
    if (!base || base.heal?.[kind] !== expected) potionProblems.push(`${kind}-potion-${nn}`);
    if (!DATA.items[`${kind}-potion-${nn}-low`] || !DATA.items[`${kind}-potion-${nn}-high`]) potionProblems.push(`${kind}-potion-${nn} 품질`);
  }
}
check(potionProblems.length === 0, '물약 50등급 × 생명력/기력 × 품질', potionProblems.slice(0, 4).join(' / '));
const itemNames = Object.values(DATA.items).map(i => i.name);
const dupItemNames = itemNames.filter((n, i) => itemNames.indexOf(n) !== i);
console.log(`  · 아이템 ${Object.keys(DATA.items).length}종 (중복 이름 ${new Set(dupItemNames).size}건)`);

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

check(dbg.TOWN_ENCOUNTERS.length >= 9, '광장 재회 사건 9종 이상', String(dbg.TOWN_ENCOUNTERS.length));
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
check(dbg.REQUEST_TEMPLATES.length >= 5, '의뢰 템플릿 ≥5', String(dbg.REQUEST_TEMPLATES.length));
check(
  dbg.REQUEST_TEMPLATES.every(
    t =>
      typeof t({ who: '오르반', town: '강물나루', monsterName: '갈퀴고블린', itemName: '검댕 동전 주머니' }) === 'string'
  ),
  '의뢰 템플릿 실행'
);
check(dbg.THIRD_EYE_HINTS.length >= 4, '심안 기척 문구 ≥4', String(dbg.THIRD_EYE_HINTS.length));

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
check(mapHtml.includes('방문한 마을 1/32'), '지도 방문 마을 집계');
check(mapHtml.includes('수도 사건 3/3'), '지도 수도 사건 집계');
check(mapHtml.includes('map-event-mark'), '지도 수도 사건 완료 표시');
check(G.SCHEMA_VERSION === 3, 'SCHEMA_VERSION 3 유지', String(G.SCHEMA_VERSION));

console.log(`\n검사 ${checks}항목 · 실패 ${problems.length}건`);
if (problems.length) {
  problems.forEach(p => console.log('  ✗ ' + p));
  process.exit(1);
}
console.log('데이터 감사 통과');
