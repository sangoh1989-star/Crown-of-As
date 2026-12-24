#!/usr/bin/env node
/* 전투 밸런스 시뮬레이션: 실제 game.js의 전투 함수(startCombat·combatTurn·적응형 난이도)를 그대로 굴려
 * 기준 플레이어(인간, 힘 40%·민첩 30%·체력 30% 배분, 해당 레벨 상점 장비)의 승률·턴 수·HP 손실을 확인한다.
 * 사용: node tools/simulate-combat.js [--check] [--fights 200] */
'use strict';
const { loadGame } = require('./lib/load-game.js');

const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const FIGHTS = (() => {
  const i = args.indexOf('--fights');
  return i >= 0 ? Number(args[i + 1]) || 150 : 150;
})();

const h = loadGame();
const G = h.exports;
const W = h.window.CROWN_WORLD;
const town = W.villages[0];

function seedRandom(seed) {
  h.run(`(() => {
    let s = ${seed >>> 0};
    Math.random = () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })()`);
}
seedRandom(424242);

function makeCampaign() {
  return {
    completed: {},
    visitedFields: 0,
    completedFieldKeys: [],
    visitedTowns: [town.id],
    currentTown: town,
    lastTown: town,
    kingdom: town.kingdom,
    kingdomIndex: 0,
    townIndex: 0,
    fieldStep: 0,
    fieldTarget: 10,
    townEncounters: {},
    townContacts: {},
    recentFieldEvents: []
  };
}

function baseGame(level, { armorTierOffset = 0, omitArmor = false } = {}) {
  const ref = G.referenceGame(level);
  if (armorTierOffset || omitArmor) {
    const t = Math.max(0, G.tierForLevel(level) - 2 - armorTierOffset);
    const id = family => `${family}-${String(t).padStart(2, '0')}`;
    ref.equipment = {
      weapon: ref.equipment.weapon,
      // 방어구 부족: 갑옷만 비운 상태(나머지 부위는 유지)
      armor: omitArmor ? '비어 있음' : ref.equipment.armor,
      helmet: ref.equipment.helmet,
      shield: ref.equipment.shield,
      gloves: ref.equipment.gloves,
      boots: ref.equipment.boots
    };
    if (armorTierOffset) {
      ref.equipment.armor = id('armor');
      ref.equipment.helmet = id('helmet');
      ref.equipment.shield = id('shield');
      ref.equipment.gloves = id('gloves');
      ref.equipment.boots = id('boots');
      ref.equipment.weapon = `${G.DATA.items[ref.equipment.weapon]?.family || 'sword'}-${String(t).padStart(2, '0')}`;
    }
  }
  ref.campaign = makeCampaign();
  ref.flags = {};
  ref.route = 'explore';
  ref.race = 'human';
  ref.name = '기준';
  ref.nature = 'might';
  ref.age = 17;
  ref.startedJourney = true;
  ref.calendar = { year: 843, month: 6 };
  ref.gold = 100;
  ref.inventory = [];
  ref.customItems = {};
  ref.schemaVersion = 3;
  ref.node = 'town';
  ref.location = town.name;
  ref.xp = 0;
  ref.xpNext = G.xpForLevel(level);
  ref.bonusStatPoints = 0;
  ref.natureMilestonesApplied = 0;
  G.setGame(ref);
  G.syncEquipmentVitals();
  ref.hp = ref.maxHp;
  ref.mp = ref.maxMp;
  return ref;
}

function simulate(level, options) {
  let wins = 0,
    turnsTotal = 0,
    lossTotal = 0,
    scaleTotal = 0;
  const monsterId = `sim-${level}`;
  G.DATA.monsters[monsterId] = {
    ...G.monsterStatsForLevel(level),
    name: '훈련용 허수아비',
    category: '동물형',
    level,
    drops: [],
    xp: 0
  };
  const base = baseGame(level, options);
  for (let i = 0; i < FIGHTS; i++) {
    const game = JSON.parse(JSON.stringify(base));
    G.setGame(game);
    G.startCombat(monsterId, '밸런스 점검', 'smoke-win');
    const combat = G.getCombat();
    if (!combat) throw new Error('전투 시작 실패');
    scaleTotal += combat.scale || 1;
    const maxHp = game.maxHp;
    let turns = 0;
    while (G.getCombat() && turns < 120) {
      G.combatTurn('attack');
      turns++;
    }
    if (G.getGame().node === 'smoke-win') {
      wins++;
      turnsTotal += turns;
      lossTotal += Math.max(0, 1 - G.getGame().hp / maxHp);
    } else {
      turnsTotal += turns;
    }
  }
  return {
    level,
    fights: FIGHTS,
    winRate: wins / FIGHTS,
    avgTurns: turnsTotal / FIGHTS,
    avgHpLoss: (lossTotal / Math.max(1, wins)) * 100,
    avgScale: scaleTotal / FIGHTS
  };
}

const levels = [1, 5, 10, 15, 20, 25, 30];
const scenarios = [
  { key: 'standard', label: '상점 장비', options: {} },
  { key: 'behind3', label: '장비 3티어 뒤처짐', options: { armorTierOffset: 3 } },
  { key: 'noArmor', label: '방어구 없음', options: { omitArmor: true } }
];
const results = {};
let failed = 0;
const thresholds = {
  standard: { winRate: 0.97, turnsMin: 3, turnsMax: 12, hpMin: 8, hpMax: 45 },
  behind3: { winRate: 0.85 },
  noArmor: { winRate: 0.85 }
};

console.log(`전투 시뮬레이션 — 레벨별 ${FIGHTS}전, 동레벨 일반 몬스터, 기본 공격 반복`);
console.log('레벨 | ' + scenarios.map(s => `${s.label} 승률/턴/HP손실`).join(' | '));
for (const level of levels) {
  const row = [];
  for (const s of scenarios) {
    const r = simulate(level, s.options);
    (results[s.key] ||= []).push(r);
    row.push(`${(r.winRate * 100).toFixed(1)}% / ${r.avgTurns.toFixed(1)}턴 / ${r.avgHpLoss.toFixed(0)}% (×${r.avgScale.toFixed(2)})`);
  }
  console.log(`Lv${String(level).padStart(2)} | ` + row.join(' | '));
}

if (CHECK) {
  console.log('\n설계서 기준 점검');
  for (const s of scenarios) {
    const t = thresholds[s.key];
    for (const r of results[s.key]) {
      const issues = [];
      if (r.winRate < t.winRate) issues.push(`승률 ${(r.winRate * 100).toFixed(1)}% < ${(t.winRate * 100).toFixed(0)}%`);
      if (t.turnsMin && (r.avgTurns < t.turnsMin || r.avgTurns > t.turnsMax))
        issues.push(`평균 턴 ${r.avgTurns.toFixed(1)} ∉ [${t.turnsMin}, ${t.turnsMax}]`);
      if (t.hpMin && r.winRate >= 0.5 && (r.avgHpLoss < t.hpMin || r.avgHpLoss > t.hpMax))
        issues.push(`HP 손실 ${r.avgHpLoss.toFixed(1)}% ∉ [${t.hpMin}, ${t.hpMax}]%`);
      if (issues.length) {
        failed++;
        console.log(`  ✗ ${s.label} Lv${r.level}: ${issues.join(' · ')}`);
      }
    }
  }
  if (!failed) console.log('  ✓ 모든 레벨·시나리오가 기준을 통과했습니다.');
  console.log(failed ? `\n기준 미달 ${failed}건` : '\n밸런스 점검 통과');
  if (failed) process.exit(1);
}
