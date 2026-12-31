#!/usr/bin/env node
/* 무기 종류별 실전 비교 (0.7.0 신설)
 * 같은 레벨·같은 방어구·그 무기의 능력치에 맞춘 주인공으로, 무기만 바꿔 실제 전투를 굴린다.
 * 스킬이 있으면 마력과 재사용 대기를 보며 쓴다. 한손 무기는 방패를 들고, 양손 무기는 방패를 들지 못한다.
 *   점수 = 한 번 쓰러질 만큼의 생명력으로 몇 마리를 잡는가(빠르게 잡고 덜 맞을수록 높다). 그 등급 평균 = 100.
 * --tune n을 주면 평균에 가까워지도록 위력을 n번 고쳐 가며 world-content.js의 WEAPON_TUNE에 넣을 값을 알려 준다(파일은 고치지 않는다).
 * 사용: node tools/simulate-weapons.js [--check] [--fights 200] [--grade 4] [--line b] [--tune 6] */
'use strict';
const { loadGame } = require('./lib/load-game.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const FIGHTS = Number(arg('--fights', 200)), LINE = arg('--line', ''), ONLY = Number(arg('--grade', 0)), TUNE = Number(arg('--tune', 0));
const LEVEL = { 1: 3, 2: 8, 3: 14, 4: 20, 5: 28, 6: 42 }, TOLERANCE = 15;
const h = loadGame(), G = h.exports, W = h.window.CROWN_WORLD;
/* 등급마다 난수를 처음부터 — 등급별로 나눠 돌려도 한꺼번에 돌린 것과 결과가 같다 */
const reseed = () => h.run(`(() => { let s = 777; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`);
/* 화면 그리기는 결과에 영향을 주지 않으므로 건너뛴다 */
h.run(`for (const f of ['render', 'log', 'renderCombatMeters', 'renderCombatMainChoices', 'renderCombatStatuses', 'spawnCombatFloater', 'spawnCombatHitImage', 'setStageAnimClass', 'crownSfx', 'crownBgm']) if (typeof globalThis[f] === 'function') globalThis[f] = () => {};`);
const defs = [...W.WEAPON_TYPES, ...W.CASTER_WEAPONS];
let failed = 0;
for (const grade of [1, 2, 3, 4, 5, 6]) {
  if ((ONLY && ONLY !== grade) || !G.DATA.items[`dagger${LINE}-g${grade}`]) continue;
  reseed();
  const L = LEVEL[grade], ids = defs.map(d => `${d.id}${LINE}-g${grade}`), base = ids.map(id => G.DATA.items[id].attack), tune = base.map(() => 1);
  let rows, mean;
  for (let round = 0; round <= TUNE; round++) {
  rows = [];
  for (const def of defs) {
    let turns = 0, taken = 0, wins = 0, hpMax = 1;
    for (let i = 0; i < FIGHTS; i++) {
      const g = G.referenceGame(L), pts = L - 1;
      const own = def.stat, st = { might: 5, agility: 5, wisdom: 5, intelligence: 5, vitality: 5, luck: 5 };
      /* 능력치: 무기의 능력치에 45%, 민첩 25%(민첩 무기는 지구력으로), 나머지는 지구력 */
      st[own] += 2 + Math.round(pts * 0.45);
      if (own === 'agility') st.vitality += Math.round(pts * 0.25); else st.agility += Math.round(pts * 0.25);
      st.vitality += Math.round(pts * 0.3);
      g.stats = st;
      g.equipment.weapon = `${def.id}${LINE}-g${grade}`;
      Object.assign(g, { race: 'human', name: '시험', route: 'explore', startedJourney: true, gold: 0, inventory: [], customItems: {}, schemaVersion: 4, node: 'town', location: '', xp: 0, xpNext: 1e9, bonusStatPoints: 0 });
      G.setGame(g);
      if (h.run(`isTwoHanded(DATA.items[${JSON.stringify(g.equipment.weapon)}])`)) g.equipment.shield = '비어 있음';
      G.syncEquipmentVitals();
      g.hp = g.maxHp; g.mp = g.maxMp; hpMax = g.maxHp;
      /* 셋 중 하나는 정예 */
      const elite = i % 3 === 2, late = W.lateMonsterMult(L, elite ? '정예' : '일반'),
        s = G.monsterStatsForLevel(L, { hp: late.hp * (elite ? 1.75 : 1), attack: late.attack * (elite ? 1.3 : 1), defense: elite ? 1.24 : 1 });
      G.DATA.monsters.dummy = { name: '시험 상대', ...s, level: L, drops: [], tier: 1, gradeLabel: '일반', category: '동물형', species: '늑대' };
      G.startCombat('dummy', '시험', 'test');
      let t = 0;
      g.gold = 1000;
      while (G.getCombat() && t++ < 60) {
        const cds = G.getCombat().cooldowns || {},
          skill = G.weaponSkillList().findIndex(x => g.mp >= x.mp && !(cds[x.id] > 0));
        G.combatTurn(skill >= 0 ? `skill:${skill}` : 'attack');
      }
      /* 쓰러지면 은화를 잃는다 — 그것으로 패배를 가려낸다 */
      const won = !G.getCombat() && g.gold >= 1000;
      if (G.getCombat()) G.setCombat(null);
      if (won) wins++;
      turns += t; taken += won ? hpMax - g.hp : hpMax;
    }
    const dmg = taken / FIGHTS / hpMax, tt = turns / FIGHTS;
    rows.push({ name: def.group, id: def.id, turns: tt, loss: dmg * 100, wins: (wins / FIGHTS) * 100, raw: 1 / Math.sqrt(tt * Math.max(0.02, dmg)) });
  }
  mean = rows.reduce((n, r) => n + r.raw, 0) / rows.length;
  if (round < TUNE) rows.forEach((r, i) => {
    tune[i] = Math.max(0.6, Math.min(1.8, tune[i] * Math.pow(mean / r.raw, 0.5)));
    G.DATA.items[ids[i]].attack = Math.max(1, Math.round(base[i] * tune[i]));
  });
  }
  if (TUNE) console.log('TUNE ' + JSON.stringify({ grade, line: LINE, tune: Object.fromEntries(defs.map((d, i) => [d.id, Math.round(tune[i] * 100) / 100])) }));
  console.log(`\n${grade}등급${LINE ? ' 둘째 갈래' : ''} · Lv${L}`);
  for (const r of rows.sort((a, b) => b.raw - a.raw)) {
    const score = Math.round((r.raw / mean) * 100), ok = Math.abs(score - 100) <= TOLERANCE;
    if (!ok) failed++;
    console.log(`${ok ? '✓' : '✗'} ${String(score).padStart(4)}  ${r.name.padEnd(6, '　')} ${r.turns.toFixed(1)}턴 · 손실 ${r.loss.toFixed(0)}% · 승 ${r.wins.toFixed(0)}% ${r.id}`);
  }
}
console.log(failed ? `\n평균에서 ±${TOLERANCE}%를 벗어난 무기 ${failed}` : '\n무기 균형 점검 통과');
if (process.argv.includes('--check') && failed) process.exit(1);
