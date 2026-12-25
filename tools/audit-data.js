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
const terrainClasses = new Set([
  'water', 'marsh', 'forest', 'plain', 'hill', 'mountain', 'ravine', 'road', 'ruin',
  'desert', 'rock', 'snow', 'volcano', 'cave', 'mine', 'underground', 'crypt', 'graveyard'
]);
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

section('3) 몬스터 — 고정 로스터 59종 · 4티어 · 5단계 등급');
const bestiaryIds = Object.keys(W.monsters).filter(id => id.startsWith('bestiary-'));
check(bestiaryIds.length === 320, '개체 320(bestiary-001~320)', String(bestiaryIds.length));
check(
  bestiaryIds.every((id, i) => id === `bestiary-${String(i + 1).padStart(3, '0')}`),
  'bestiary-001~320 연속 id'
);
const rosterNames = W.MONSTER_ROSTER.map(r => r[0]);
check(rosterNames.length === 59, '고정 몬스터 로스터 59종', String(rosterNames.length));
check(new Set(rosterNames).size === 59, '로스터 이름 고유');
const monsterNames = [...new Set(Object.values(W.monsters).map(m => m.name))];
check(monsterNames.length === 59 && monsterNames.every(n => rosterNames.includes(n)), '320개체가 59종 고정 이름만 사용', String(monsterNames.length));
check(!monsterNames.some(n => W.MONSTER_EXCLUDED.some(e => !/\(\d+\)$/.test(e.name) && e.name === n)), '제외 몬스터가 등장하지 않음');
check(monsterNames.includes('고대의 드래곤') && !monsterNames.includes('고대의 드레곤'), '고대의 드래곤 오타 교정');
const grades5 = ['일반', '강화', '정예', '희귀', '보스'];
check(grades5.every(g => Object.values(W.monsters).some(m => m.gradeLabel === g)), '등급 5단계(일반/강화/정예/희귀/보스) 모두 존재');
const regionIds = new Set(W.regions.map(r => r.id));
const categories = new Set(['동물형', '식물형', '고블린형', '오크형', '인간형', '언데드형', '용족', '거인형', '구성체', '정령형', '악마형']);
let tierProblems = [], gradeProblems = [];
for (const [id, m] of Object.entries(W.monsters)) {
  const wantTier = m.level <= 4 ? 1 : m.level <= 8 ? 2 : m.level <= 12 ? 3 : 4;
  if (m.tier !== wantTier) tierProblems.push(`${id} Lv${m.level} tier ${m.tier}≠${wantTier}`);
  if (/드래곤/.test(m.name) && m.level < 19) tierProblems.push(`${id} 드래곤 Lv${m.level}`);
  if (m.level <= 4 && /드래곤|리치|데몬|대악마|발록|타이탄|케르베로스|히드라|키메라|데스나이트/.test(m.name)) tierProblems.push(`${id} 초반 고위 괴물 ${m.name}`);
  if (!grades5.includes(m.gradeLabel) || !m.gradeKey) gradeProblems.push(`${id} 등급`);
  if (['정예', '희귀', '보스'].includes(m.gradeLabel) && !m.special) gradeProblems.push(`${id} 특수 능력`);
}
check(tierProblems.length === 0, '티어(1~4)·레벨 구간·드래곤 Lv.19+·초반 고위 괴물 차단', tierProblems.slice(0, 4).join(' / '));
check(gradeProblems.length === 0, '5단계 등급·정예 이상 특수 능력', gradeProblems.slice(0, 4).join(' / '));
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
check(!allItemArr.some(i => /신화 등급|고대 등급|유물 등급|신성 등급|초월 등급/.test(i.description || '')), '6~10등급 아이템 없음');
check(W.ARMOR_SETS.every(s => s.bonuses[2] && s.bonuses[3] && s.bonuses[5]), '모든 세트 2/3/5세트 효과 정의');
const skillOk = ['longsword-g1', 'longsword-g2', 'longsword-g3', 'longsword-g4', 'longsword-g5'].every(id => DATA.items[id]);
check(skillOk && DATA.items['longsword-g1'].skills.length === 0 && DATA.items['longsword-g5'].skills.length === 2, '등급별 스킬 0~2개(1등급 0 · 5등급 2)');
check(allItemArr.filter(i => i.slot === 'weapon' && !i.quality && i.grade === 5 && i.family !== 'staff' && i.family !== 'wand').every(i => i.skills.length === 2), '5등급 무기 전부 스킬 2개');
check(['spear-g5', 'greatsword-g5', 'axe-g5', 'warhammer-g5', 'bow-g5', 'longbow-g5', 'dagger-g5'].every(id => DATA.items[id].element?.status), '속성 무기(화상/감전/둔화) 정의');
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
check(mapHtml.includes('방문한 마을 1/32'), '지도 방문 마을 집계');
check(mapHtml.includes('수도 사건 3/3'), '지도 수도 사건 집계');
check(mapHtml.includes('map-event-mark'), '지도 수도 사건 완료 표시');
check(G.SCHEMA_VERSION === 4, 'SCHEMA_VERSION 4 (0.5.0 등급 장비 마이그레이션)', String(G.SCHEMA_VERSION));

section('7) 0.5.0 — 몬스터 일러스트 전수 매핑 · 회복제·상점·세공·조제·의뢰 · 등급 분포');
{
  // (a) 고정 로스터 59종 전부가 실제 존재하는 assets/combat/*.jpg로 매핑되는지 전수 확인
  const combatArtFor = h.run('combatArtFor');
  const combatDir = path.join(__dirname, '..', 'assets', 'combat');
  const artFiles = new Set(fs.readdirSync(combatDir).filter(f => f.endsWith('.jpg')));
  const rosterArt = {}, missingArt = [];
  for (const row of W.MONSTER_ROSTER) {
    const name = row[0];
    const monster = Object.values(W.monsters).find(m => m.name === name);
    if (!monster) { missingArt.push(`${name}(개체 없음)`); continue; }
    const art = combatArtFor({ species: name, name, category: monster.category }, monster.category, monster.tier, monster.gradeLabel);
    rosterArt[name] = art;
    if (!artFiles.has(art)) missingArt.push(`${name}→${art}`);
  }
  check(missingArt.length === 0, '로스터 59종 전부 존재하는 전투 일러스트로 매핑', missingArt.slice(0, 5).join(', '));
  check(artFiles.size === 81, '전투 일러스트 81종(0.5.0 45 + 0.5.1 추가 36)', String(artFiles.size));
  check(new Set(Object.values(rosterArt)).size === 59, '로스터 59종 전부 1:1 전용 일러스트(공유 0)', String(new Set(Object.values(rosterArt)).size));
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
  check(rosterArt['굶주린 트롤'] === 'troll.jpg' && rosterArt['흉포한 오우거'] === 'ogre.jpg' && rosterArt['광기의 사이클롭스'] === 'cyclops.jpg' && rosterArt['흉포한 미노타우로스'] === 'minotaur.jpg' && rosterArt['고대의 키메라'] === 'chimera.jpg' && rosterArt['잔혹한 히드라'] === 'hydra.jpg' && rosterArt['맹독의 맨티코어'] === 'manticore.jpg' && rosterArt['흉포한 와이번'] === 'wyvern_drake.jpg' && rosterArt['잔혹한 그리핀'] === 'griffin.jpg', '거인·미궁·키메라·그리핀 전용 매핑');

  // (b) 단일 회복제 2종(HP 25% / MP 25%), 상점 진열대·가격
  const hpP = DATA.items.hpPotion, mpP = DATA.items.mpPotion;
  check(hpP?.heal?.hp === 25 && !hpP?.heal?.mp && hpP.group === 'HP 회복제', '생명력 회복제 = HP 25% 단일');
  check(mpP?.heal?.mp === 25 && !mpP?.heal?.hp && mpP.group === 'MP 회복제', '기력 회복제 = MP 25% 단일');
  check(Boolean(DATA.items.hpSmall && DATA.items['hp-potion-00'] && DATA.items['mp-potion-49']), '옛 물약 정의 보존(세이브 호환)');
  const shop = dbg.storeItems(dummyTown, '잡화점');
  check(shop.includes('hpPotion') && shop.includes('mpPotion'), '잡화점 진열대 = 생명력·기력 회복제', shop.join(', '));
  check(!shop.some(id => /^(hpSmall|hpMedium|mpSmall|mpMedium|hp-potion|mp-potion)/.test(id)), '잡화점에서 옛 등급 물약 미판매');
  const weaponShop = dbg.storeItems(dummyTown, '무기점');
  check(weaponShop.length >= 4 && weaponShop.every(id => DATA.items[id]?.slot), '무기점 진열대 구성', weaponShop.join(', '));
  check(weaponShop.every(id => /-g[1-5]$/.test(id)), '무기점은 1~5등급 신규 장비만 판매', weaponShop.join(', '));
  check(dbg.price(hpP) === 30 && dbg.price(mpP) === 30, '회복제 고정 기본가 30닢');
  check([...weaponShop, ...shop].every(id => dbg.buyCost(DATA.items[id]) > dbg.sellValue(DATA.items[id])), '모든 상점 품목 buyCost > sellValue');
  const sample = weaponShop[0];
  check(dbg.price(DATA.items[sample]) === Math.round(DATA.items[sample].value * 2.75), '장비 가격 ×2.75 상향');

  // (c) 대장간 세공 — 0.5.0 등급 장비 id
  const forgeCases = [
    ['longsword-g1-low', 'longsword-g1', 1],
    ['longsword-g3', 'longsword-g3-high', 2],
    ['bow-g2', 'bow-g2-high', 2],
    ['armor-g4', 'armor-g4-high', 2],
    ['helmet-g5', 'helmet-g5-high', 2],
    ['staff-g2', 'staff-g2-high', 2],
    ['wand-g4', 'wand-g4-high', 2]
  ];
  const forgeProblems = [];
  for (const [fromId, targetId, stage] of forgeCases) {
    const item = DATA.items[fromId], target = DATA.items[targetId];
    if (!item || !target) { forgeProblems.push(`${fromId}→${targetId} 아이템 없음`); continue; }
    const recipe = dbg.forgeRecipe(item, targetId, stage);
    if (!recipe.needs.length) forgeProblems.push(`${fromId} 재료 없음`);
    for (const n of recipe.needs) {
      const it = DATA.items[n.id];
      if (!it || !n.count) forgeProblems.push(`${fromId}: ${n.id} 없음`);
      else if (!['전리품', '재료'].includes(it.group)) forgeProblems.push(`${fromId}: ${n.id}는 전리품/재료가 아님`);
    }
    if (stage === 2 && recipe.needs.length < 2) forgeProblems.push(`${fromId}: +2는 2종`);
    if (!(recipe.fee > 0)) forgeProblems.push(`${fromId}: 수수료 0`);
  }
  check(forgeProblems.length === 0, '세공 레시피 7종(신규 등급 장비)', forgeProblems.slice(0, 4).join(' / '));

  // (d) 잡화점 조제
  const brewProblems = [];
  for (const id of ['hpPotion', 'mpPotion']) {
    const r = dbg.brewRecipe(id, 5);
    if (!r || !r.needs.length) brewProblems.push(`${id} 레시피 없음`);
    else for (const n of r.needs) if (!DATA.items[n.id]) brewProblems.push(`${id}: ${n.id} 없음`);
  }
  check(brewProblems.length === 0, '조제 레시피 2종', brewProblems.join(' / '));

  // (e) 마을 납품 의뢰
  const gameRef = G.getGame();
  const offer = dbg.makeDeliveryOffer(dummyTown, gameRef.campaign);
  check(Boolean(offer), '납품 의뢰 생성');
  if (offer) {
    check(DATA.items[offer.itemId]?.group === '전리품' && W.monsters[offer.monsterId]?.lootId === offer.itemId, '납품 의뢰 품목 = 실제 몬스터 전리품');
    check(offer.count >= 1 && offer.rewardGold > 0 && offer.rewardXp > 0 && Boolean(DATA.items[offer.rewardId]), '납품 의뢰 수량·보상');
    check(/-g[1-5]$/.test(offer.rewardId), '납품 의뢰 보상 = 1~5등급 장비', offer.rewardId);
  }

  // (f) 0.5.0 등급 분포 — 레벨 구간별 스폰·드롭·상점 (시드 고정 200회 이상)
  h.run(`(() => { let s = 20261224; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`);
  const spawnableMonsterIds = dbg.spawnableMonsterIds;
  const rollDropGrade = h.run('rollDropGrade');
  const bands = [
    { key: 'early', min: 1, max: 4, maxTier: 1, maxDropGrade: 2 },
    { key: 'mid', min: 5, max: 9, maxTier: 3, maxDropGrade: 4 },
    { key: 'late', min: 10, max: 15, maxTier: 4, maxDropGrade: 5 },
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
        if (/드래곤/.test(m.name) && lv < 19) dragonBefore19++;
        if (lv <= 4 && /드래곤|리치|데몬|대악마|발록|타이탄|케르베로스|히드라|키메라/.test(m.name)) highEarly++;
        const g = rollDropGrade(m, lv);
        dropCounts[g - 1]++;
        if (g > band.maxDropGrade) distProblems.push(`Lv${lv} ${m.name}(${m.gradeLabel}) 드롭 g${g} > ${band.maxDropGrade}`);
        if (lv <= 4 && g >= 3) distProblems.push(`초반 Lv${lv} g${g} 드롭`);
      }
      // 상점: 진행도 레벨로 상점 등급 확인
      const g = G.itemGradeForLevel(lv);
      if (g > band.maxDropGrade) distProblems.push(`${band.key} Lv${lv} 상점 등급 ${g}`);
    }
    distSummary.push(`${band.key} Lv${band.min}~${band.max}: 최대 티어 ${maxTierSeen}, 등급 분포 ${grades5.map((g, i) => `${g} ${spawnCounts[g] || 0}`).join('/')}, 드롭 등급 ${dropCounts.map((c, i) => `g${i + 1} ${c}`).join('/')}`);
    if (dragonBefore19) distProblems.push(`${band.key} Lv19 미만 드래곤 ${dragonBefore19}건`);
    if (highEarly) distProblems.push(`${band.key} 초반 고위 괴물 ${highEarly}건`);
  }
  console.log('  · ' + distSummary.join('\n  · '));
  check(distProblems.length === 0, '레벨 구간별 몬스터·드롭·상점 등급 분포 역행 0건', distProblems.slice(0, 4).join(' / '));
  const earlyDrops = (() => { const c = [0, 0, 0, 0, 0]; for (let lv = 1; lv <= 4; lv++) { const ids = spawnableMonsterIds(lv); for (let n = 0; n < 100; n++) c[rollDropGrade(W.monsters[ids[Math.floor(Math.random() * ids.length)]], lv) - 1]++; } return c; })();
  check(earlyDrops[0] + earlyDrops[1] === earlyDrops.reduce((a, b) => a + b, 0) && earlyDrops[2] + earlyDrops[3] + earlyDrops[4] === 0, '초반(Lv1~4) 드롭은 1~2등급만(일반/고급)', earlyDrops.join('/'));
}


section('8) 0.5.1 — 인물 대표 일러스트 · 무기군별 특성 · 등급 밸런스 · 텍스트 정합');
{
  const charFiles = G.characterArtFiles();
  const charDir = path.join(__dirname, '..', 'assets', 'characters');
  const missingChar = charFiles.filter(f => !fs.existsSync(path.join(charDir, f)));
  check(charFiles.length === 18 && missingChar.length === 0, '인물 대표 일러스트 18종(3종족 × 6천성)', missingChar.join(', '));
  check(
    G.characterArtFile('human', 'might') === 'human_might.jpg' &&
      G.characterArtFile('elf', 'luck') === 'elf_luck.jpg' &&
      G.characterArtFile('dwarf', 'wisdom') === 'dwarf_wisdom.jpg',
    '인물 일러스트 파일명 규칙 {race}_{nature}.jpg'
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
    const arr = W.ARMOR_SETS.map(s => score(s.bonuses?.[stage]));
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
  const lvMap = {};
  for (const m of Object.values(W.monsters)) {
    if (!m.species) continue;
    (lvMap[m.level] ||= []).push(m);
  }
  const inv = [];
  for (const [lv, arr] of Object.entries(lvMap)) {
    for (const a of arr)
      for (const b of arr) {
        if (a.gradeRank >= b.gradeRank) continue;
        for (const key of ['hp', 'attack', 'xp'])
          if (a[key] > b[key]) inv.push(`Lv${lv} ${a.name}(${a.gradeLabel}) ${key} ${a[key]} > ${b.name}(${b.gradeLabel}) ${b[key]}`);
      }
  }
  check(inv.length === 0, '같은 레벨에서 상위 등급 > 하위 등급 (HP·공격·경험치 역전 0)', inv.slice(0, 4).join(' / '));
  const gradeGold = ['일반', '강화', '정예', '희귀', '보스'].map(g => W.MONSTER_GRADE_INFO?.[g]?.mult?.gold ?? 0);
  check(gradeGold.every((v, i) => i === 0 || v > gradeGold[i - 1]), '등급별 골드 보상 배율 단조 증가', gradeGold.join(' / '));
  check(
    Object.values(W.monsters).every(m => !m.species || ['일반', '강화'].includes(m.gradeLabel) ? true : Boolean(m.special)),
    '정예·희귀·보스 개체 전부 특수 능력 보유'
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
  const artFiles = new Set(fs.readdirSync(combatDir).filter(f => f.endsWith('.jpg')));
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
  check(Object.keys(rosterArt).length === 59 && rosterFiles.size === 59, '로스터 59종 1:1 전용 일러스트 매칭 유지(공유 0)', String(rosterFiles.size));
  check([...rosterFiles].every(f => artFiles.has(f)), '로스터 59종 매핑 파일 전부 디스크에 존재');

  // 이름 규칙·카테고리/티어 기본값·장면 설명·프리로드가 가리키는 파일이 전부 있고, 디스크 파일에는 장면 설명이 있다
  const ruleFiles = rules.map(([, f]) => (typeof f === 'string' ? f : null)).filter(Boolean);
  const fallbackFiles = [...Object.values(byCategory), ...Object.values(byTier).flatMap(by => Object.values(by))];
  const sceneFiles = Object.keys(scenes);
  const missingRefs = [...new Set([...ruleFiles, ...fallbackFiles, ...sceneFiles, ...preload])].filter(f => !artFiles.has(f));
  check(missingRefs.length === 0, '이름 규칙·카테고리/티어 기본값·장면 설명·프리로드의 깨진 참조 0건', missingRefs.slice(0, 5).join(', '));
  const noScene = [...artFiles].filter(f => !scenes[f]);
  check(noScene.length === 0, '전투 일러스트 81종 전부 장면 설명(alt) 등록', noScene.slice(0, 5).join(', '));
  const sceneNoFile = sceneFiles.filter(f => !artFiles.has(f));
  check(sceneNoFile.length === 0, '장면 설명에만 있고 파일이 없는 항목 0건', sceneNoFile.slice(0, 5).join(', '));

  // 프리로드: 12~16종 · 전부 로스터 전용 일러스트(구형 기본 그림 0) · 1티어 초반 16종 전부 포함
  const tier1 = W.MONSTER_ROSTER.filter(r => r[1] === 1).map(r => rosterArt[r[0]]);
  const preloadNotRoster = preload.filter(f => !rosterFiles.has(f));
  check(preload.length >= 12 && preload.length <= 16 && new Set(preload).size === preload.length, '초기 프리로드 12~16종(중복 0)', String(preload.length));
  check(preloadNotRoster.length === 0, '프리로드가 전부 로스터 전용 일러스트(구형 카테고리 그림 0)', preloadNotRoster.join(', '));
  check(tier1.length === 16 && tier1.every(f => preload.includes(f)), '1티어 초반 몬스터 16종 전부 프리로드', `${tier1.filter(f => preload.includes(f)).length}/${tier1.length}`);
}

section('10) 0.5.3 — 단일 저장 슬롯 · 필드 일러스트 · 전투 슬롯 · ~무리 · 등급 능력치/드랍');
{
  // ----- 필드 일러스트 17종: 파일 존재 + 이름 키워드/지형 매칭 + 실제 지명 1080개 전부 매칭 -----
  const scenes = G.V43_SCENES;
  const missingSceneFiles = Object.entries(scenes).filter(([, p]) => !fs.existsSync(path.join(__dirname, '..', p)));
  check(missingSceneFiles.length === 0, '장면 배경 파일 전부 존재(깨진 참조 0건)', missingSceneFiles.slice(0, 4).map(([k]) => k).join(', '));
  const fieldKeys = Object.keys(scenes).filter(k => k.startsWith('field_'));
  check(fieldKeys.length === 17, '필드 일러스트 17종 등록(기존 forest_deep·mountain_pass 등과 별도)', String(fieldKeys.length));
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
  check(unmapped.length === 0, '필드 지명 1,080개 전부 존재하는 장면으로 매칭(깨진 참조 0)', unmapped.slice(0, 3).map(p => p.name).join(', '));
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
  const gradeOrder = ['일반', '강화', '정예', '희귀', '보스'];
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
    Math.max(...gradeOrder.map(g => rates[g].loot)) <= 0.2 && Math.max(...gradeOrder.map(g => rates[g].equip)) <= 0.15,
    '등급별 드랍 확률은 보수적 상한 유지(전리품 ≤20% · 장비 ≤15%)',
    `전리품 ${Math.round(rates.보스.loot * 100)}% · 장비 ${Math.round(rates.보스.equip * 100)}%`
  );
  const capped = gradeOrder.map(g => G.monsterDropChance({ gradeLabel: g, isDungeon: true, isRare: true, trackBonus: true, scale: 2 }, 'equip'));
  check(Math.max(...capped) <= 0.28 + 1e-9, '보정이 겹쳐도 장비 드랍 확률은 상한(28%) 이내', capped.map(v => Math.round(v * 100) + '%').join(', '));
}

console.log(`\n검사 ${checks}항목 · 실패 ${problems.length}건`);
if (problems.length) {
  problems.forEach(p => console.log('  ✗ ' + p));
  process.exit(1);
}
console.log('데이터 감사 통과');
