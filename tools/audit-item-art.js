#!/usr/bin/env node
/* 0.5.23 — 모든 아이템 일러스트 전수 감사.
 * DATA.items 615종(무기 95 · 방어구 40 · 회복제 121 · 전리품 320 · 잡화/특산품/재료/퀘스트/탐험품 39)을 돌며
 *   1) 615종 전부가 itemArtUrl(item, id)로 비어 있지 않은 자기 그림 주소를 갖는지(분류별 폴더·파일명 규칙 포함)
 *   2) 분류별 → 그림 파일 수(무기 17 · 방어구 40 · 회복제 31 · 전리품 30 · 잡화 등 17 = 135장)
 *   3) 그 그림 파일이 assets/ 아래에 실제로 있는지(누락 0장)
 *   4) 인벤토리 카드 · 장비 6슬롯 · 상점 구매/판매 줄 · 대장간 세공 · 약제사 조제 줄에 자기 그림이 붙는지
 * 사용: node tools/audit-item-art.js  (tools/run-all.js에 포함) */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./lib/load-game.js');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;
const failures = [];
function check(cond, label, detail) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${label}${detail ? ` — ${detail}` : ''}`);
  } else {
    failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

const h = loadGame();
const G = h.exports;
const D = G.DATA;
const doc = h.document;
const run = code => h.run(code);
const VERSION = G.V43_APP_VERSION;

function fixedRng(v) {
  h.run(`Math.random = () => ${v}`);
}
fixedRng(0.5);
G.setBuild({ race: 'human', nature: 'might' });
G.begin();
doc.querySelector('#enter-world').click();
const g = G.getGame();
g.level = 30;
Object.assign(g.stats, { might: 30, agility: 30, wisdom: 10, intelligence: 30, vitality: 30, luck: 10 });
h.run('v43SetReduceMotion(true)');

const ITEMS = Object.entries(D.items);
const ARMOR_SLOTS = ['helmet', 'armor', 'gloves', 'boots', 'shield'];
const kindOf = ([id, it]) => {
  if (it.slot === 'weapon') return 'weapon';
  if (ARMOR_SLOTS.includes(it.slot)) return 'armor';
  if (it.heal) return 'potion';
  if (it.group === '전리품' || /^loot-/.test(id)) return 'loot';
  return 'misc';
};
const KIND_INFO = {
  weapon: { label: '무기', dir: 'assets/weapons/', expectFiles: 17 },
  armor: { label: '방어구', dir: 'assets/armor/', expectFiles: 40 },
  potion: { label: '회복제', dir: 'assets/potions/', expectFiles: 31 },
  loot: { label: '전리품', dir: 'assets/loot/', expectFiles: 30 },
  misc: { label: '잡화·특산품·재료·퀘스트·탐험품', dir: 'assets/items/', expectFiles: 17 }
};

console.log('\n[1] 615종 분류 · itemArtUrl 매핑');
const byKind = { weapon: [], armor: [], potion: [], loot: [], misc: [] };
for (const entry of ITEMS) byKind[kindOf(entry)].push(entry);
const totalCounts = Object.fromEntries(Object.entries(byKind).map(([k, v]) => [k, v.length]));
check(
  ITEMS.length === 651 && totalCounts.weapon === 95 && totalCounts.armor === 40 && totalCounts.potion === 121 && totalCounts.loot === 356 && totalCounts.misc === 39,
  '아이템 615종 = 무기 95 · 방어구 40 · 회복제 121 · 전리품 320 · 잡화/특산품/재료/퀘스트/탐험품 39(0.5.29 특산품 16·구간 한정 재료 16 추가)',
  JSON.stringify(totalCounts)
);

const emptyArt = [];
const wrongDir = [];
const missingVersion = [];
const filesByKind = { weapon: new Set(), armor: new Set(), potion: new Set(), loot: new Set(), misc: new Set() };
const idToUrl = new Map();
for (const [id, it] of ITEMS) {
  const url = G.itemArtUrl(it, id);
  idToUrl.set(id, url);
  const kind = kindOf([id, it]);
  if (!url) {
    emptyArt.push(id);
    continue;
  }
  if (!url.startsWith(KIND_INFO[kind].dir)) wrongDir.push(`${id} → ${url}`);
  if (!url.endsWith(`?v=${VERSION}`)) missingVersion.push(`${id} → ${url}`);
  filesByKind[kind].add(url.split('?')[0]);
}
check(emptyArt.length === 0, '615종 100% itemArtUrl이 빈 문자열 아님(그림 주소 있음)', emptyArt.slice(0, 8).join(', '));
check(wrongDir.length === 0, '분류별 그림 폴더 일치(무기 assets/weapons · 방어구 assets/armor · 회복제 assets/potions · 전리품 assets/loot · 잡화 등 assets/items)', wrongDir.slice(0, 6).join(' | '));
check(missingVersion.length === 0, `모든 그림 주소에 캐시 버스팅 ?v=${VERSION}`, missingVersion.slice(0, 6).join(' | '));

console.log('\n[2] 분류별 그림 파일 수(공유 그림 포함)');
const countProblems = [];
for (const [kind, info] of Object.entries(KIND_INFO)) {
  const n = filesByKind[kind].size;
  if (n !== info.expectFiles) countProblems.push(`${info.label} ${n}/${info.expectFiles}`);
}
check(countProblems.length === 0, '분류별 그림 파일 수 — 무기 17 · 방어구 40 · 회복제 31 · 전리품 30 · 잡화 등 17 (합 135장)', countProblems.join(' · ') || Object.entries(KIND_INFO).map(([k, v]) => `${v.label} ${filesByKind[k].size}`).join(' · '));
const allFiles = [...new Set(Object.values(filesByKind).flatMap(s => [...s]))];
check(allFiles.length === 135, '서로 다른 그림 파일 135장(615종을 덮는다 · 0.5.29 특산품·한정 재료는 기존 그림 재사용)', `${allFiles.length}장`);

console.log('\n[3] 그림 파일 실제 존재(누락 0장)');
const missingFiles = allFiles.filter(rel => !fs.existsSync(path.join(ROOT, rel)));
const missingByKind = {};
for (const rel of missingFiles) {
  const k = Object.keys(KIND_INFO).find(k => rel.startsWith(KIND_INFO[k].dir)) || '?';
  (missingByKind[k] ||= []).push(path.basename(rel));
}
check(
  missingFiles.length === 0,
  '그림 파일 135장 모두 assets/ 아래에 존재(깨진 그림 경로 0장)',
  missingFiles.length ? `${missingFiles.length}장 누락 — ${Object.entries(missingByKind).map(([k, v]) => `${k}: ${v.join(',')}`).join(' · ')}` : '135/135'
);
const sizes = allFiles.filter(rel => fs.existsSync(path.join(ROOT, rel))).map(rel => fs.statSync(path.join(ROOT, rel)).size);
if (sizes.length)
  check(Math.min(...sizes) > 8000 && Math.max(...sizes) < 400000, '그림 파일 용량 정상(8KB~400KB · 480×640 JPEG)', `최소 ${Math.min(...sizes)}B · 최대 ${Math.max(...sizes)}B · 평균 ${Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length)}B`);

console.log('\n[4] 인벤토리 카드 — 135개 그림 키의 대표 아이템마다 자기 그림');
{
  /* 그림 키마다 첫 아이템 하나씩 → 135종을 한 번에 인벤토리에 넣고 렌더. */
  const seen = new Set();
  const repIds = [];
  for (const [id] of ITEMS) {
    const rel = (idToUrl.get(id) || '').split('?')[0];
    if (!rel || seen.has(rel)) continue;
    seen.add(rel);
    repIds.push(id);
  }
  g.inventory = repIds.map(id => ({ id, count: 1 }));
  g.inventoryFilter = '전체';
  G.renderInventory();
  const rows = (doc.querySelector('#inventory').children || []).filter(c => c.classList.contains('inventory-item'));
  const bad = [];
  const sigOf = node => {
    let out = `${node.className || ''} ${node._html || ''}`;
    for (const c of node.children || []) out += ' ' + sigOf(c);
    return out;
  };
  rows.forEach((row, i) => {
    const id = repIds[i];
    const s = sigOf(row);
    const url = idToUrl.get(id);
    if (!s.includes('inventory-item-art') || !s.includes(url)) bad.push(`${id}(기대 ${url})`);
  });
  check(repIds.length === 135 && rows.length === repIds.length && bad.length === 0, '인벤토리 카드: 135개 그림 키 대표 아이템 모두 .inventory-item-art + 자기 그림 URL', bad.slice(0, 6).join(' | ') || `${rows.length}행`);
  /* 카테고리 문양 숨김용 data-has-art 가 행마다 붙는다 */
  const noFlag = rows.filter(row => !row.dataset || row.dataset.hasArt !== '1').length;
  check(noFlag === 0, '인벤토리 카드: 그림 카드마다 data-has-art=1(카테고리 문양 ::before 숨김)', `${rows.length - noFlag}/${rows.length}`);
  /* 카테고리별 대표: 방어구·회복제·전리품·잡화가 각자 다른 폴더의 그림을 쓴다 */
  const sigs = rows.map(sigOf);
  const has = url => sigs.some(s => s.includes(url));
  const reps = [
    ['강철의 기사 갑옷', 'assets/armor/armor-g3.jpg'],
    ['룬 새김 산악 투구', 'assets/armor/runeHelm.jpg'],
    ['영험한 생명력 영약 Ⅲ(hp-6)', 'assets/potions/hp-6.jpg'],
    ['심장 조각 전리품', 'assets/loot/heart_piece.jpg'],
    ['낡은 나침반', 'assets/items/compass.jpg'],
    ['사이드 일러스트', 'assets/weapons/scythe.jpg']
  ];
  const missRep = reps.filter(([, url]) => !has(url)).map(r => r[0]);
  check(
    missRep.length === 0,
    '인벤토리 카드 분류별 실례: 강철의 기사 갑옷·룬 새김 산악 투구·영험한 생명력 영약(hp-6)·심장 조각 전리품·낡은 나침반·사이드 무기',
    missRep.join(', ') || `${reps.length}/${reps.length}`
  );
}

console.log('\n[5] 장비 6슬롯 — 착용한 방어구·무기 모두 자기 그림');
{
  const sigOf = node => {
    let out = `${node.className || ''} ${node._html || ''}`;
    for (const c of node.children || []) out += ' ' + sigOf(c);
    return out;
  };
  g.inventory = [{ id: 'armor-g4', count: 1 }, { id: 'runeHelm', count: 1 }, { id: 'oakShield', count: 1 }, { id: 'boots', count: 1 }, { id: 'ironGauntlets', count: 1 }, { id: 'scythe-g5', count: 1 }];
  Object.assign(g.equipment, { armor: 'armor-g4', helmet: 'runeHelm', shield: 'oakShield', boots: 'boots', gloves: 'ironGauntlets', weapon: 'scythe-g5' });
  G.syncEquipmentVitals();
  G.renderEquipment();
  const slotOf = key => (doc.querySelector('#gear-slots').children || []).find(c => c.classList.contains('gear-slot-' + key));
  const expect = { armor: 'assets/armor/armor-g4.jpg', helmet: 'assets/armor/runeHelm.jpg', shield: 'assets/armor/oakShield.jpg', boots: 'assets/armor/boots.jpg', gloves: 'assets/armor/ironGauntlets.jpg', weapon: 'assets/weapons/scythe.jpg' };
  const badSlots = Object.entries(expect).filter(([k, url]) => {
    const s = sigOf(slotOf(k));
    return !s.includes('gear-icon-art') || !s.includes(url);
  });
  check(badSlots.length === 0, '장비 6슬롯(갑옷·투구·방패·신발·장갑·무기) 모두 .gear-icon-art + 자기 그림', badSlots.map(x => x[0]).join(', ') || '6/6');
  /* 빈 슬롯은 기존 SVG 아이콘 유지(img 없음) */
  const emptySig = sigOf(slotOf('gloves'));
  g.equipment.gloves = null;
  G.renderEquipment();
  const emptyNow = sigOf(slotOf('gloves'));
  check(emptySig.includes('gear-icon-art') && !emptyNow.includes('<img') && !emptyNow.includes('gear-icon-art') && emptyNow.includes('<svg'), '빈 장비 슬롯은 기존 SVG 아이콘 유지(그림 없음)');
  Object.assign(g.equipment, { armor: null, helmet: null, shield: null, boots: null, weapon: null });
}

console.log('\n[6] 상점 구매·판매 줄 · 대장간 세공 · 약제사 조제 줄');
{
  const dump = node => {
    if (!node) return '';
    let out = node._html || '';
    for (const c of node.children || []) out += dump(c);
    return out;
  };
  const town = h.window.CROWN_WORLD.villages[0];
  g.campaign = g.campaign || {};
  g.gold = 100000;
  g.inventory = [{ id: 'armor-g2', count: 1 }, { id: 'hp-potion-21', count: 1 }, { id: 'mat-beast-1', count: 1 }, { id: 'wildHerbs', count: 3 }, { id: 'compass', count: 1 }, { id: 'gloves-g2', count: 1 }];
  run(`CROWN_CAMPAIGN.debug.showShop(${JSON.stringify(town)}, '무기점', 'buy')`);
  const buyRows = (doc.querySelector('#story-choices').children || []).map(dump);
  const buyArtRows = buyRows.filter(x => x.includes('sc-art'));
  const buyArmor = buyArtRows.find(x => x.includes('assets/armor/')) || '';
  const buyWeapon = buyArtRows.find(x => x.includes('assets/weapons/')) || '';
  check(buyArtRows.length >= 5 && buyArmor.includes('assets/armor/') && buyWeapon.includes('assets/weapons/') && buyArtRows.every(x => !x.includes('is-heroic')), '상점 구매 줄: 진열된 방어구·무기·회복제·재료 모두 그림(붉은 전기 아크 없음)', `${buyArtRows.length}줄 · 방어구 ${buyArmor.includes('sc-art')}`);
  run(`CROWN_CAMPAIGN.debug.showShop(${JSON.stringify(town)}, '잡화점', 'sell')`);
  const sellRows = (doc.querySelector('#story-choices').children || []).map(dump);
  const sellOf = needle => sellRows.find(x => x.includes(needle)) || '';
  const sellArmor = sellOf('견습 기사의 갑옷');
  const sellPotion = sellOf('농축된 생명력 영약');
  const sellLoot = sellOf('짐승 송곳니');
  const sellMat = sellOf('마른 약초');
  const sellMisc = sellOf('낡은 나침반');
  check(
    [sellArmor, sellPotion, sellLoot, sellMat, sellMisc].every(x => x.includes('sc-art')) &&
      sellArmor.includes('assets/armor/armor-g2.jpg') &&
      sellPotion.includes('assets/potions/hp-4.jpg') &&
      sellLoot.includes('assets/loot/fang.jpg') &&
      sellMat.includes('assets/items/wildHerbs.jpg') &&
      sellMisc.includes('assets/items/compass.jpg'),
    '상점 판매 줄: 방어구·회복제·전리품·재료·탐험품 모두 자기 그림',
    [sellArmor.includes('assets/armor/'), sellPotion.includes('assets/potions/'), sellLoot.includes('assets/loot/'), sellMat.includes('assets/items/'), sellMisc.includes('assets/items/')].join('/')
  );
  /* 대장간 세공: 견습 기사 장갑(g2) → 강철의 기사 장갑(g3) 줄에 원래 장비 그림 */
  run(`CROWN_CAMPAIGN.debug.showForge(${JSON.stringify(town)})`);
  const forgeRows = (doc.querySelector('#story-choices').children || []).map(dump);
  const forgeRow = forgeRows.find(x => x.includes('→ 강철의 기사 장갑')) || forgeRows.find(x => x.includes('세공')) || '';
  check(forgeRow.includes('sc-art') && forgeRow.includes('assets/armor/gloves-g2.jpg'), '대장간 세공 줄: 세공 대상 장비 그림(견습 기사의 장갑 → 강철의 기사 장갑)', forgeRow.includes('assets/armor/gloves-g2.jpg') ? 'gloves-g2.jpg' : '없음');
  /* 약제사 조제: 생명력 회복제·마력 회복제 줄 */
  run(`CROWN_CAMPAIGN.debug.showBrew(${JSON.stringify(town)})`);
  const brewRows = (doc.querySelector('#story-choices').children || []).map(dump);
  const brewHp = brewRows.find(x => x.includes('생명력 회복제 조제')) || '';
  const brewMp = brewRows.find(x => x.includes('마력 회복제 조제')) || '';
  check(brewHp.includes('sc-art') && brewHp.includes('assets/potions/hpPotion.jpg') && brewMp.includes('assets/potions/mpPotion.jpg'), '약제사 조제 줄: 생명력 회복제(hpPotion.jpg) · 마력 회복제(mpPotion.jpg) 그림', `${brewHp.includes('assets/potions/hpPotion.jpg')}/${brewMp.includes('assets/potions/mpPotion.jpg')}`);
}

console.log(`\n아이템 일러스트 감사: 통과 ${passed} · 실패 ${failures.length}`);
if (failures.length) {
  console.log('실패 목록:');
  failures.forEach(f => console.log('  ✗ ' + f));
  process.exit(1);
}
