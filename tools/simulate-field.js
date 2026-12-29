#!/usr/bin/env node
/* 길목 전투 시뮬레이션 (0.6.7 신설)
 * simulate-combat.js는 '같은 레벨의 평범한 괴물'만 굴린다. 이 도구는 실제 길목 배치에서 괴물을 뽑고
 * 무리까지 그대로 만들어 레벨대별 승률·턴·생명력 손실과 마릿수를 본다.
 * 사용: node tools/simulate-field.js [--check] [--fights 60] [--part 1/3] */
'use strict';
const { loadGame } = require('./lib/load-game.js');
const args = process.argv.slice(2),
  at = args.indexOf('--fights'),
  FIGHTS = at >= 0 ? Number(args[at + 1]) || 60 : 60,
  partAt = args.indexOf('--part'),
  /* --part 1/3처럼 주면 레벨을 나눠 맡아 여러 개를 동시에 돌릴 수 있다. */
  [PART, PARTS] = (partAt >= 0 ? args[partAt + 1] : '1/1').split('/').map(Number);
let turnNo = 0;
const h = loadGame(),
  G = h.exports,
  W = h.window.CROWN_WORLD,
  api = h.window.CROWN_CAMPAIGN.api;
/* 화면 그리기는 결과에 영향을 주지 않으므로 건너뛴다 */
h.run(`for (const f of ['render', 'log', 'renderCombatMeters', 'renderCombatMainChoices', 'renderCombatStatuses', 'spawnCombatFloater', 'spawnCombatHitImage', 'setStageAnimClass', 'crownSfx', 'crownBgm']) if (typeof globalThis[f] === 'function') globalThis[f] = () => {};`);
h.run(`(() => { let s = 20261229; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`);
/* 생명력 손실(이긴 전투 평균)과 승률의 허용 범위 */
const BANDS = [
  { levels: [3, 6], win: 0.95, loss: [2, 35] },
  { levels: [10, 13], win: 0.95, loss: [3, 40] },
  { levels: [16, 19], win: 0.9, loss: [5, 45] },
  { levels: [22, 25, 28, 30], win: 0.85, loss: [10, 50] }
];
let failed = 0;
console.log(`길목 시뮬레이션 — 레벨마다 ${FIGHTS}전, 제 등급 장비, 공격만 반복`);
for (const band of BANDS)
  for (const level of band.levels) {
    if (turnNo++ % PARTS !== PART - 1) continue;
    const region = W.regions.slice().sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level))[0],
      town = W.villages[region.legIndex];
    let wins = 0, turns = 0, loss = 0, heads = 0;
    const names = new Set();
    for (let i = 0; i < FIGHTS; i++) {
      const g = G.referenceGame(level);
      Object.assign(g, {
        race: 'human', name: '기준', route: 'explore', startedJourney: true, gold: 100, inventory: [], customItems: {}, schemaVersion: 4,
        node: 'town', location: town.name, xp: 0, xpNext: 1e9, bonusStatPoints: 0,
        campaign: { currentTown: town, lastTown: town, kingdom: town.kingdom, visitedTowns: [town.id], actGates: {} }
      });
      G.setGame(g);
      G.syncEquipmentVitals();
      g.hp = g.maxHp;
      g.mp = g.maxMp;
      api.ensureCampaign();
      const id = api.pickFieldMonster(region, region.level, region.terrainClass);
      g.campaign.currentRegion = region;
      g.campaign.currentField = { name: region.name, region, terrainClass: region.terrainClass, terrain: region.terrain, monsterId: id };
      names.add(W.monsters[id].name);
      G.startCombat(id, W.monsters[id].name, 'field-won');
      const foes = G.getCombat().pack?.map(e => e.name) || [W.monsters[id].name];
      heads += foes.length;
      let t = 0,
        low = g.hp;
      while (G.getCombat() && t++ < 120) {
        G.combatTurn('attack');
        if (G.getCombat()) low = g.hp;
      }
      turns += t;
      if (g.campaign.currentField?.monsterDefeated) {
        wins++;
        loss += 1 - low / g.maxHp;
      } else if (args.includes('--losses')) console.log(`   패배 Lv${level}: ${W.monsters[id].gradeLabel} ${foes.join(' + ')}`);
    }
    const win = wins / FIGHTS,
      lossPct = (loss / Math.max(1, wins)) * 100,
      bad = win < band.win || lossPct < band.loss[0] || lossPct > band.loss[1];
    if (bad) failed++;
    console.log(`${bad ? '✗' : '✓'} Lv${String(level).padStart(2)} 승률 ${(win * 100).toFixed(0)}% · ${(turns / FIGHTS).toFixed(1)}턴 · 생명력 손실 ${lossPct.toFixed(0)}% · 평균 ${(heads / FIGHTS).toFixed(1)}마리 · ${names.size}종`);
  }
console.log(failed ? `기준 미달 ${failed}건` : '길목 난이도 점검 통과');
if (failed && args.includes('--check')) process.exit(1);
