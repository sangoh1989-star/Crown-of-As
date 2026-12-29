#!/usr/bin/env node
/* 보스 밸런스 시뮬레이션 (0.5.36 신설)
 * 기존 tools/simulate-combat.js는 '동레벨 일반 몬스터'만 굴려서, 1~4막 보스 관문과 던전 우두머리의
 * 난이도는 한 번도 자동으로 검증되지 않았다. 이 도구는 실제 WORLD_ACTS의 관문 능력치(actGateMonster와
 * 같은 배율)와 던전 보스를 기준 플레이어로 굴려 승률·턴·HP 손실을 본다.
 * 사용: node tools/simulate-boss.js [--check] [--fights 200] */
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

h.run(`(() => {
  let s = 20260101;
  Math.random = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})()`);

/* actGateMonster(campaign.js)와 같은 배율 */
const GATE_MULT = { hp: 1.9, attack: 1.12, defense: 1.15, xp: 3 };

function baseGame(level, { armorTierOffset = 0 } = {}) {
  const ref = G.referenceGame(level);
  if (armorTierOffset) {
    const g = Math.max(1, G.itemGradeForLevel(level) - armorTierOffset);
    const id = family => `${family}-g${g}`;
    ref.equipment.armor = id('armor');
    ref.equipment.helmet = id('helmet');
    ref.equipment.shield = id('shield');
    ref.equipment.gloves = id('gloves');
    ref.equipment.boots = id('boots');
    ref.equipment.weapon = `${G.DATA.items[ref.equipment.weapon]?.family || 'longsword'}-g${g}`;
  }
  ref.campaign = {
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
  ref.flags = {};
  ref.route = 'explore';
  ref.race = 'human';
  ref.name = '기준';
  ref.nature = 'might';
  ref.startedJourney = true;
  ref.gold = 100;
  ref.inventory = [];
  ref.customItems = {};
  ref.schemaVersion = 4;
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

function simulate(gate, playerLevel, options) {
  const monsterId = `boss-sim-${gate.id}-${playerLevel}`;
  G.DATA.monsters[monsterId] = {
    ...G.monsterStatsForLevel(gate.level, GATE_MULT),
    name: gate.name,
    category: gate.category,
    species: gate.species,
    level: gate.level,
    gradeLabel: '보스',
    isBoss: true,
    drops: []
  };
  const base = baseGame(playerLevel, options);
  let wins = 0,
    turnsTotal = 0,
    lossTotal = 0;
  for (let i = 0; i < FIGHTS; i++) {
    const game = JSON.parse(JSON.stringify(base));
    G.setGame(game);
    G.startCombat(monsterId, '보스 점검', 'smoke-win');
    if (!G.getCombat()) throw new Error('전투 시작 실패');
    const maxHp = game.maxHp;
    let turns = 0;
    while (G.getCombat() && turns < 200) {
      G.combatTurn('attack');
      turns++;
    }
    turnsTotal += turns;
    if (G.getGame().node === 'smoke-win') {
      wins++;
      lossTotal += Math.max(0, 1 - G.getGame().hp / maxHp);
    }
  }
  return {
    winRate: wins / FIGHTS,
    avgTurns: turnsTotal / FIGHTS,
    avgHpLoss: (lossTotal / Math.max(1, wins)) * 100
  };
}

const gates = (W.WORLD_ACTS || []).map(a => a.gate);
const acts = W.WORLD_ACTS || [];
const scenarios = [
  { key: 'standard', label: '상점 장비', options: {} },
  { key: 'behind1', label: '장비 1등급 뒤처짐', options: { armorTierOffset: 1 } }
];
/* 관문은 선택 전투다. 기준은 두 가지다.
 * 1) 권장 레벨에 그 레벨 상점 장비로 왔다면 이길 수 있어야 한다(승률 90% 이상 · 30턴 이내).
 * 2) 도전 전 전력 안내(actGateOutlook)의 판정이 정직해야 한다 —
 *    '해 볼 만하다'고 말했으면 실제로 이기고, '위험하다'고 말했으면 실제로 어려워야 한다. */
const STANDARD = { winRate: 0.9, turnsMax: 30 };
const OUTLOOK_READY_MIN = 0.9;
const OUTLOOK_RISKY_MAX = 0.7;

function outlookFor(gate, playerLevel, options) {
  baseGame(playerLevel, options);
  return h.window.CROWN_CAMPAIGN.debug.actGateOutlook({ gate });
}

let failed = 0;
console.log(`보스 관문 시뮬레이션 — 관문당 ${FIGHTS}전, 기본 공격 반복`);
console.log('관문 | 권장 레벨 | ' + scenarios.map(s => `${s.label} 판정/승률/턴/HP손실`).join(' | '));
const rows = [];
for (const act of acts) {
  const gate = act.gate,
    cells = [];
  for (const s of scenarios) {
    const look = outlookFor(gate, gate.level, s.options),
      r = simulate(gate, gate.level, s.options);
    rows.push({ gate, scenario: s, verdict: look.verdict, ...r });
    cells.push(
      `${look.verdict} / ${(r.winRate * 100).toFixed(1)}% / ${r.avgTurns.toFixed(1)}턴 / ${r.avgHpLoss.toFixed(0)}%`
    );
  }
  console.log(`${gate.name} | Lv${gate.level} | ` + cells.join(' | '));
}

if (CHECK) {
  console.log('\n기준 점검');
  for (const r of rows) {
    const issues = [];
    if (r.scenario.key === 'standard') {
      if (r.winRate < STANDARD.winRate)
        issues.push(`승률 ${(r.winRate * 100).toFixed(1)}% < ${STANDARD.winRate * 100}%`);
      if (r.avgTurns > STANDARD.turnsMax) issues.push(`평균 턴 ${r.avgTurns.toFixed(1)} > ${STANDARD.turnsMax}`);
    }
    /* 안내 판정의 정직성 — 모든 시나리오에 적용 */
    if (r.verdict === 'ready' && r.winRate < OUTLOOK_READY_MIN)
      issues.push(`'해 볼 만하다'고 안내했는데 실제 승률 ${(r.winRate * 100).toFixed(1)}%`);
    if (r.verdict === 'risky' && r.winRate > OUTLOOK_RISKY_MAX)
      issues.push(`'위험하다'고 안내했는데 실제 승률 ${(r.winRate * 100).toFixed(1)}%`);
    if (issues.length) {
      failed++;
      console.log(`  \u2717 ${r.scenario.label} ${r.gate.name}: ${issues.join(' · ')}`);
    }
  }
  if (!failed) console.log('  \u2713 모든 관문이 기준을 통과했습니다(안내 판정 정직성 포함).');
  console.log(failed ? `\n기준 미달 ${failed}건` : '\n보스 밸런스 점검 통과');
  if (failed) process.exit(1);
}
