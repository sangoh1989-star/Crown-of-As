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

section('7) 0.4.9 — 몬스터 일러스트 전수 매핑·회복제·상점 가격·세공·조제·납품 의뢰');
{
  // (a) 모든 기본 몬스터 종이 실제로 존재하는 assets/combat/*.jpg로 매핑되는지 전수 확인
  const combatArtFor = h.run('combatArtFor');
  const combatDir = path.join(__dirname, '..', 'assets', 'combat');
  const artFiles = new Set(fs.readdirSync(combatDir).filter(f => f.endsWith('.jpg')));
  const legendKinds = ['고대 드래곤', '화염룡', '잿빛 비룡', '서리 비룡'];
  const allKinds = [...new Set([...Object.values(W.TIER_MONSTER_KINDS).flat(), ...legendKinds])];
  const kindArt = {};
  const missingArt = [];
  for (const kind of allKinds) {
    const monster = Object.values(W.monsters).find(m => m.species === kind);
    if (!monster) {
      missingArt.push(`${kind}(개체 없음)`);
      continue;
    }
    const art = combatArtFor(
      { species: kind, name: kind, category: monster.category },
      monster.category,
      monster.tier,
      monster.gradeLabel
    );
    kindArt[kind] = art;
    if (!artFiles.has(art)) missingArt.push(`${kind}→${art}`);
  }
  check(allKinds.length >= 100, '기본 몬스터 종 전수 수집', `${allKinds.length}종`);
  check(missingArt.length === 0, '모든 종이 존재하는 전투 일러스트(.jpg)로 매핑', missingArt.slice(0, 5).join(', '));
  check(artFiles.size === 32, '전투 일러스트 32종(기존 14 + 0.4.9 추가 18)', String(artFiles.size));
  check(
    kindArt['골렘'] === 'construct.jpg' && kindArt['진흙 골렘'] === 'construct.jpg',
    '골렘·진흙 골렘 → construct.jpg(돌 골렘)',
    `${kindArt['골렘']} / ${kindArt['진흙 골렘']}`
  );
  check(
    kindArt['강철 골렘'] === 'iron_golem.jpg' && kindArt['룬 수호자'] === 'iron_golem.jpg',
    '강철 골렘·룬 수호자 → iron_golem.jpg',
    `${kindArt['강철 골렘']} / ${kindArt['룬 수호자']}`
  );
  check(kindArt['가고일'] === 'gargoyle.jpg', '가고일만 → gargoyle.jpg', String(kindArt['가고일']));
  check(
    ['좀비', '구울', '부패한 시체'].every(k => kindArt[k] === 'zombie.jpg'),
    '좀비·구울·부패한 시체 → zombie.jpg',
    ['좀비', '구울', '부패한 시체'].map(k => kindArt[k]).join(' / ')
  );
  check(
    ['해골 궁수', '해골기사', '듀라한'].every(k => kindArt[k] === 'undead.jpg'),
    '해골 계열 → undead.jpg(좀비와 분리)',
    ['해골 궁수', '해골기사', '듀라한'].map(k => kindArt[k]).join(' / ')
  );
  check(
    ['리치', '밴시', '망령', '망령 기사', '핏빛 망령', '리퍼', '유령선 선원'].every(k => kindArt[k] === 'lich_wraith.jpg'),
    '리치·밴시·망령 계열 → lich_wraith.jpg',
    ['리치', '밴시', '망령', '망령 기사', '핏빛 망령', '리퍼', '유령선 선원'].map(k => kindArt[k]).join(' / ')
  );
  check(
    ['흡혈귀', '박쥐 귀족'].every(k => kindArt[k] === 'vampire.jpg'),
    '흡혈귀·박쥐 귀족 → vampire.jpg'
  );
  check(kindArt['미라'] === 'mummy.jpg', '미라 → mummy.jpg', String(kindArt['미라']));
  check(kindArt['슬라임'] === 'slime.jpg', '슬라임 → slime.jpg', String(kindArt['슬라임']));
  check(kindArt['미믹'] === 'mimic.jpg', '미믹 → mimic.jpg', String(kindArt['미믹']));
  check(
    ['광신도', '검은 수도사', '이단 심문관', '용병', '저주받은 기사'].every(k => kindArt[k] === 'cultist_knight.jpg'),
    '광신도·수도사·심문관·용병·저주받은 기사 → cultist_knight.jpg'
  );
  check(
    kindArt['불의 정령'] === 'fire_elemental.jpg' && kindArt['서리 정령'] === 'frost_elemental.jpg',
    '불의 정령·서리 정령 → 전용 정령 일러스트'
  );
  check(
    ['거미', '수정 거미', '전갈', '거대 지네', '거대 벌레', '벌레 군주'].every(k => kindArt[k] === 'spider_insect.jpg'),
    '거미·전갈·지네·벌레 → spider_insect.jpg'
  );
  check(
    ['독사', '악어', '바실리스크', '리자드맨'].every(k => kindArt[k] === 'snake_reptile.jpg'),
    '독사·악어·바실리스크·리자드맨 → snake_reptile.jpg'
  );
  check(
    ['곰', '멧돼지'].every(k => kindArt[k] === 'bear_boar.jpg'),
    '곰·멧돼지 → bear_boar.jpg'
  );
  check(
    ['큰까마귀', '매', '박쥐떼', '하피', '그리핀', '콕카트리스'].every(k => kindArt[k] === 'bird_harpy.jpg'),
    '큰까마귀·매·박쥐떼·하피·그리핀·콕카트리스 → bird_harpy.jpg'
  );
  check(
    ['만드라고라', '식인 식물', '들버섯', '뿌리 정령'].every(k => kindArt[k] === 'plant_monster.jpg'),
    '만드라고라·식인 식물·들버섯·뿌리 정령 → plant_monster.jpg'
  );
  check(
    ['문어 괴물', '심연 문어', '늪 괴물', '켈피'].every(k => kindArt[k] === 'tentacle_abyss.jpg'),
    '문어·늪 괴물·켈피 → tentacle_abyss.jpg'
  );
  check(
    ['미노타우로스', '사이클롭스'].every(k => kindArt[k] === 'minotaur_cyclops.jpg'),
    '미노타우로스·사이클롭스 → minotaur_cyclops.jpg'
  );
  check(
    ['히드라', '키메라', '만티코어', '스핑크스'].every(k => kindArt[k] === 'hydra_chimera.jpg'),
    '히드라·키메라·만티코어·스핑크스 → hydra_chimera.jpg'
  );
  check(
    ['와이번', '잿빛 비룡', '서리 비룡'].every(k => kindArt[k] === 'wyvern_drake.jpg') &&
      ['고대 드래곤', '화염룡'].every(k => kindArt[k] === 'dragon.jpg'),
    '용족 기존 일러스트 유지(와이번·비룡 / 고대 드래곤·화염룡)'
  );
  check(
    ['오우거', '트롤', '숲 트롤', '바다 트롤'].every(k => kindArt[k] === 'ogre_troll.jpg') &&
      ['거대 거인', '얼음 거인', '화염 거인', '돌 거인'].every(k => kindArt[k] === 'giant.jpg'),
    '거인형 기존 일러스트 유지(오우거·트롤 / 거인)'
  );
  check(
    ['그림자정령', '번개 정령', '대지 정령', '폭풍 정령'].every(k => kindArt[k] === 'spirit.jpg'),
    '나머지 정령 → spirit.jpg'
  );
  check(
    ['임프', '서큐버스', '상급 마족', '고대 악마', '지옥 기사'].every(k => kindArt[k] === 'demon_boss.jpg'),
    '악마형 → demon_boss.jpg'
  );
  check(
    ['악마견', '지옥의 사냥개'].every(k => kindArt[k] === 'beast.jpg'),
    '악마견·지옥의 사냥개 → beast.jpg'
  );
  check(
    ['늑대', '들개', '여우', '살쾡이', '하이에나', '숲표범', '그림자 늑대', '버그베어', '뿔토끼'].every(
      k => kindArt[k] === 'beast.jpg'
    ),
    '야생동물 → beast.jpg'
  );
  check(kindArt['도적'] === 'goblin_scout.jpg' && kindArt['암살자'] === 'rogue.jpg', '도적 1티어 정찰병 / 2티어 이상 두건 도적');
  check(
    ['고블린', '코볼트', '요정 도깨비'].every(k => kindArt[k] === 'goblin_scout.jpg') &&
      ['오크', '오크 광전사', '오크 주술사', '놀', '홉고블린'].every(k => kindArt[k] === 'orc_gnoll.jpg'),
    '고블린·오크 기존 일러스트 유지'
  );

  // (b) 단일 회복제 2종(HP 25% / MP 25%), 상점 진열대·가격
  const hpP = DATA.items.hpPotion,
    mpP = DATA.items.mpPotion;
  check(hpP?.heal?.hp === 25 && !hpP?.heal?.mp && hpP.group === 'HP 회복제', '생명력 회복제 = HP 25% 단일', JSON.stringify(hpP?.heal));
  check(mpP?.heal?.mp === 25 && !mpP?.heal?.hp && mpP.group === 'MP 회복제', '기력 회복제 = MP 25% 단일', JSON.stringify(mpP?.heal));
  check(Boolean(DATA.items.hpSmall && DATA.items['hp-potion-00'] && DATA.items['mp-potion-49']), '옛 물약 정의 보존(세이브 호환)');
  const shop = dbg.storeItems(dummyTown, '잡화점');
  check(shop.includes('hpPotion') && shop.includes('mpPotion'), '잡화점 진열대 = 생명력·기력 회복제', shop.join(', '));
  check(
    !shop.some(id => /^(hpSmall|hpMedium|mpSmall|mpMedium|hp-potion|mp-potion)/.test(id)),
    '잡화점에서 옛 등급 물약 미판매'
  );
  const weaponShop = dbg.storeItems(dummyTown, '무기점');
  check(weaponShop.length >= 3 && weaponShop.every(id => DATA.items[id]?.slot), '무기점 진열대 구성');
  check(dbg.price(hpP) === 30 && dbg.price(mpP) === 30, '회복제 고정 기본가 30닢', `${dbg.price(hpP)} / ${dbg.price(mpP)}`);
  check(
    [...weaponShop, ...shop].every(id => dbg.buyCost(DATA.items[id]) > dbg.sellValue(DATA.items[id])),
    '모든 상점 품목 buyCost > sellValue(무한 차익 방지)'
  );
  const sample = weaponShop[0];
  check(
    dbg.price(DATA.items[sample]) === Math.round(DATA.items[sample].value * 2.75),
    '장비 가격 ×2.75 상향',
    `${sample}: ${DATA.items[sample].value} → ${dbg.price(DATA.items[sample])}`
  );

  // (c) 대장간 세공 레시피 — 부위·유형·단계별 특정 전리품 요구
  const forgeCases = [
    ['sword-00-low', 'sword-00', 1],
    ['sword-10', 'sword-10-high', 2],
    ['bow-20', 'bow-20-high', 2],
    ['armor-05', 'armor-05-high', 2],
    ['helmet-33', 'helmet-33-high', 2],
    ['staff-15', 'staff-15-high', 2],
    ['wand-40', 'wand-40-high', 2]
  ];
  const forgeProblems = [];
  for (const [fromId, targetId, stage] of forgeCases) {
    const item = DATA.items[fromId],
      target = DATA.items[targetId];
    if (!item || !target) {
      forgeProblems.push(`${fromId}→${targetId} 아이템 없음`);
      continue;
    }
    const recipe = dbg.forgeRecipe(item, targetId, stage);
    if (!recipe.needs.length) forgeProblems.push(`${fromId} 재료 없음`);
    for (const n of recipe.needs) {
      const it = DATA.items[n.id];
      if (!it || !n.count) forgeProblems.push(`${fromId}: ${n.id} 없음`);
      else if (!['전리품', '재료'].includes(it.group)) forgeProblems.push(`${fromId}: ${n.id}는 전리품/재료가 아님(${it.group})`);
    }
    if (stage === 2 && recipe.needs.length < 2) forgeProblems.push(`${fromId}: +2는 주+보조 2종이어야 함`);
    if (!(recipe.fee > 0)) forgeProblems.push(`${fromId}: 수수료 0`);
  }
  check(forgeProblems.length === 0, '세공 레시피 7종 — 실제 전리품/재료 id·수량·수수료', forgeProblems.slice(0, 4).join(' / '));

  // (d) 잡화점 전리품 조제 레시피
  const brewProblems = [];
  for (const id of ['hpPotion', 'mpPotion']) {
    const r = dbg.brewRecipe(id, 5);
    if (!r || !r.needs.length) brewProblems.push(`${id} 레시피 없음`);
    else
      for (const n of r.needs) {
        const it = DATA.items[n.id];
        if (!it || !n.count) brewProblems.push(`${id}: ${n.id} 없음`);
      }
  }
  check(brewProblems.length === 0, '조제 레시피 2종 — 실제 아이템 id', brewProblems.join(' / '));

  // (e) 마을 납품 의뢰 — 실제로 드롭되는 특정 전리품·보상
  const gameRef = G.getGame();
  const offer = dbg.makeDeliveryOffer(dummyTown, gameRef.campaign);
  check(Boolean(offer), '납품 의뢰 생성');
  if (offer) {
    check(
      DATA.items[offer.itemId]?.group === '전리품' && W.monsters[offer.monsterId]?.lootId === offer.itemId,
      '납품 의뢰 품목 = 실제 몬스터 전리품(lootId)',
      `${offer.itemId} / ${W.monsters[offer.monsterId]?.name}`
    );
    check(offer.count >= 1 && offer.rewardGold > 0 && offer.rewardXp > 0 && Boolean(DATA.items[offer.rewardId]), '납품 의뢰 수량·보상(은화·경험치·장비)', `×${offer.count} · ${offer.rewardGold}닢 · XP ${offer.rewardXp}`);
  }
}

console.log(`\n검사 ${checks}항목 · 실패 ${problems.length}건`);
if (problems.length) {
  problems.forEach(p => console.log('  ✗ ' + p));
  process.exit(1);
}
console.log('데이터 감사 통과');
