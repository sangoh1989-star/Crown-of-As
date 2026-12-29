#!/usr/bin/env node
/* 보스 밸런스 시뮬레이션 (0.5.36 신설)
 * 기존 tools/simulate-combat.js는 '동레벨 일반 몬스터'만 굴려서, 1~4막 보스 관문과 던전 우두머리의
 * 난이도는 한 번도 자동으로 검증되지 않았다. 이 도구는 실제 WORLD_ACTS의 관문 능력치(actGateMonster와
 * 같은 배율)와 던전 보스를 기준 플레이어로 굴려 승률·턴·HP 손실을 본다.
 * 사용: node tools/simulate-boss.js [--check] [--fights 200] [--part 1/4]
 *   --part는 우두머리를 나눠 맡는다 — 네 부분을 함께 돌리면 네 배 빨리 끝난다. */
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

/* 0.6.5 — 배율은 게임이 쓰는 표(BOSS_TUNING)를 그대로 읽는다. */
const statsFor = h.run('bossStatsFor');
/* 화면 그리기는 결과에 영향을 주지 않으므로 건너뛴다 */
h.run(`for (const f of ['render', 'log', 'renderCombatMeters', 'renderCombatMainChoices', 'renderCombatStatuses', 'spawnCombatFloater', 'spawnCombatHitImage', 'setStageAnimClass', 'crownSfx', 'crownBgm']) if (typeof globalThis[f] === 'function') globalThis[f] = () => {};`);
/* 무거운 한 수의 전조가 보이면 방어하고, 생명력이 40% 아래면 턴마다 물약 하나를 마시는 사람을 흉내 낸다. */
const POTION_AT = 0.4,
  POTIONS = 3,
  POTION_HEAL = 0.35;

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
  G.setGame(ref);
  G.syncEquipmentVitals();
  ref.hp = ref.maxHp;
  ref.mp = ref.maxMp;
  return ref;
}

function simulate(gate, playerLevel, options, play) {
  const monsterId = `boss-sim-${gate.id}-${playerLevel}`;
  G.DATA.monsters[monsterId] = {
    ...(gate.stats || statsFor(gate.kind, gate.level)),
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
    let turns = 0,
      potions = POTIONS;
    while (G.getCombat() && turns < 200) {
      const foe = G.getCombat();
      if (play === 'reader' && game.hp < game.maxHp * POTION_AT && potions > 0) {
        potions--;
        game.hp = Math.min(game.maxHp, game.hp + Math.ceil(game.maxHp * POTION_HEAL));
      }
      G.combatTurn(play === 'reader' && foe.telegraph ? 'defend' : 'attack');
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

/* 관문 넷에 던전 우두머리·나르벨·되살아난 메아리를 더해 굴린다. level은 도전하는 사람의 레벨이다. */
const lair = (level, deep) => ({
  id: `lair-${level}${deep ? 'd' : ''}`,
  name: deep ? '5층 우두머리' : '얕은 층 우두머리',
  level: level + (deep ? 2 : 0),
  playerLevel: level,
  category: '구성체',
  species: '골렘',
  kind: deep ? 'lairDeep' : 'lair'
});
const echo = (rank, playerLevel) => {
  baseGame(playerLevel);
  const foe = h.window.CROWN_CAMPAIGN.debug.echoFoe(rank);
  return { ...foe.gate, id: `echo-${rank}`, name: `메아리 ${rank}단계`, stats: foe.stats, playerLevel };
};
const bosses = [
  ...(W.WORLD_ACTS || []).map(a => ({ ...a.gate, kind: 'gate' })),
  lair(8, false), lair(8, true), lair(16, false), lair(16, true), lair(26, false), lair(26, true),
  { id: 'demon', name: '문지기 나르벨', level: 52, category: '악마형', species: '상급 마족', kind: 'guardian' },
  ...h.window.CROWN_SEALS.SEALS.map(seal => ({ id: `seal-${seal.id}`, name: seal.boss.name, level: seal.level, category: '악마형', species: seal.boss.from, kind: 'seal', stats: h.window.CROWN_SEALS.guardianStats(seal, 1), stretch: true })),
  echo(1, 53), echo(5, 55),
  /* 봉인지기는 축복 없이, 메아리 10단계는 별의 유물 없이 굴리므로 승률 하한을 두지 않는다. */
  { ...echo(10, 58), stretch: true }
];
const plays = [
  { key: 'spam', label: '공격만 반복' },
  { key: 'reader', label: `전조에 방어·물약 ${POTIONS}병` }
];
const scenarios = [
  { key: 'standard', label: '제 등급 장비', options: {} },
  { key: 'behind1', label: '한 등급 뒤처짐', options: { armorTierOffset: 1 } }
];
/* 0.6.5 기준 — 우두머리는 쉽게 이겨서는 안 되지만, 읽고 싸우면 이길 수 있어야 한다.
 * 1) 제 등급 장비로 공격만 반복하면 승률 80% 이하(거듭 잡는 얕은 층 우두머리는 예외).
 * 2) 제 등급 장비로 전조에 방어하고 물약을 마시면 승률 75% 이상 · 36턴 이내.
 * 3) 안내 판정이 정직해야 한다: '해 볼 만하다'면 공격만 반복해도 85% 이상 이기고, '위험하다'면 공격만으로는 50%를 넘지 못하며,
 *    '무모하다'면 읽고 싸워도 60%를 넘지 못한다. */
const LIMIT = { spamMax: 0.8, readerMin: 0.75, turnsMax: 36, readyMin: 0.85, riskyMax: 0.5, hopelessMax: 0.6 };
const pct = v => `${(v * 100).toFixed(0)}%`;
let failed = 0;
const issues = [];
console.log(`우두머리 시뮬레이션 — ${FIGHTS}전씩`);
const [part, parts] = (args.includes('--part') ? args[args.indexOf('--part') + 1] : '1/1').split('/').map(Number);
for (const boss of bosses.filter((_, i) => i % parts === part - 1)) {
  const level = boss.playerLevel || boss.level;
  for (const s of scenarios) {
    baseGame(level, s.options);
    const stats = boss.stats || statsFor(boss.kind, boss.level),
      look = h.window.CROWN_CAMPAIGN.debug.bossOutlook(boss, boss.level, stats),
      r = Object.fromEntries(plays.map(p => [p.key, simulate(boss, level, s.options, p.key)]));
    console.log(
      `${boss.name} Lv${boss.level} (나 Lv${level}) | ${s.label} | ${look.verdict} ${look.margin.toFixed(2)} | ` +
        plays.map(p => `${p.label} ${pct(r[p.key].winRate)} · ${r[p.key].avgTurns.toFixed(1)}턴 · 손실 ${r[p.key].avgHpLoss.toFixed(0)}%`).join(' | ')
    );
    const tag = `${boss.name} Lv${boss.level} ${s.label}`;
    if (s.key === 'standard') {
      if (boss.kind !== 'lair' && r.spam.winRate > LIMIT.spamMax) issues.push(`${tag}: 공격만 반복해도 승률 ${pct(r.spam.winRate)}`);
      if (!boss.stretch && r.reader.winRate < LIMIT.readerMin) issues.push(`${tag}: 읽고 싸워도 승률 ${pct(r.reader.winRate)}`);
      if (r.reader.avgTurns > LIMIT.turnsMax) issues.push(`${tag}: 평균 ${r.reader.avgTurns.toFixed(1)}턴`);
    }
    if (look.verdict === 'ready' && r.spam.winRate < LIMIT.readyMin) issues.push(`${tag}: '해 볼 만하다'인데 공격만으로 ${pct(r.spam.winRate)}`);
    if (look.verdict === 'risky' && r.spam.winRate > LIMIT.riskyMax) issues.push(`${tag}: '위험하다'인데 공격만으로 ${pct(r.spam.winRate)}`);
    if (look.verdict === 'hopeless' && r.reader.winRate > LIMIT.hopelessMax) issues.push(`${tag}: '무모하다'인데 승률 ${pct(r.reader.winRate)}`);
  }
}
if (CHECK) {
  failed = issues.length;
  for (const x of issues) console.log(`  \u2717 ${x}`);
  console.log(failed ? `\n기준 미달 ${failed}건` : '\n보스 밸런스 점검 통과');
  if (failed) process.exit(1);
}
