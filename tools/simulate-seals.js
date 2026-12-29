#!/usr/bin/env node
/* 다섯 봉인 원정 자동 플레이 (0.7.0 신설)
 * 30레벨에 마지막 관문에 선 주인공이 원정을 거듭해 나르벨까지 가는 과정을 그대로 굴린다.
 * 은화로 단련하고, 떨어진 장비가 나으면 갈아입고, 쓰러지면 여관에서 쉬고 다시 들어간다.
 * 사용: node tools/simulate-seals.js [--runs 3] [--seed 1] [--weapon longsword] [--verbose] [--check] */
'use strict';
const { loadGame, clickChoice, findChoice, choiceLabels } = require('./lib/load-game.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const RUNS = Number(arg('--runs', 2)), SEED = Number(arg('--seed', 1)), WEAPON = arg('--weapon', 'longsword'), VERBOSE = process.argv.includes('--verbose');
const fails = [], finals = [];
for (let n = 0; n < RUNS; n++) {
  const h = loadGame(), G = h.exports, W = h.window.CROWN_WORLD, X = h.window.CROWN_SEALS, doc = h.document, api = h.window.CROWN_CAMPAIGN.api, dbg = h.window.CROWN_CAMPAIGN.debug;
  h.run(`(() => { let s = ${SEED * 1000 + n * 77}; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`);
  h.run(`for (const f of ['renderCombatMeters', 'spawnCombatFloater', 'spawnCombatHitImage', 'setStageAnimClass', 'crownSfx', 'crownBgm']) if (typeof globalThis[f] === 'function') globalThis[f] = () => {};`);
  G.setBuild({ race: 'human' });
  G.begin();
  doc.querySelector('#enter-world').click();
  const g = G.getGame(), ref = G.referenceGame(30), last = W.villages.at(-1);
  Object.assign(g, { level: 30, xp: 0, xpNext: G.xpForLevel(30), stats: ref.stats, equipment: { ...ref.equipment, weapon: `${WEAPON}-g5` }, training: ref.training, baseMaxHp: ref.baseMaxHp, baseMaxMp: ref.baseMaxMp, gold: 800, route: 'explore', startedJourney: true, node: 'town' });
  g.campaign = { currentTown: last, lastTown: last, kingdom: 'stone', kingdomIndex: 2, visitedTowns: W.villages.map(v => v.id), actGates: {}, fieldStep: 0, fieldTarget: 4 };
  h.run('stowBlockedShield()');
  G.syncEquipmentVitals();
  g.hp = g.maxHp; g.mp = g.maxMp;
  api.ensureCampaign();
  let fights = 0, deaths = 0, tries = 0, silver = 0, guard = 0;
  const score = it => {
    if (!it) return 0;
    const w = G.withGame ? 1 : 1;
    return ((it.attack || 0) * 3 + (it.defense || 0) + (it.hpBonus || 0) * 0.6 + (it.opts?.length || 0) * 6) * w;
  };
  const prepare = () => {
    while (g.bonusStatPoints > 0) { g.stats[['might', 'vitality', 'agility', 'might', 'vitality'][g.level % 5]]++; g.bonusStatPoints--; if (g.bonusStatPoints) g.stats.vitality++, g.bonusStatPoints--; }
    for (const s of g.inventory.slice()) {
      const it = G.DATA.items[s.id];
      if (!it?.slot || (it.levelReq || 1) > g.level) continue;
      if (it.slot === 'weapon' && it.family !== WEAPON) continue;
      const cur = G.DATA.items[h.run(`itemIdOf(game.equipment[${JSON.stringify(it.slot)}]) || ''`)];
      if (score(it) > score(cur)) G.equipItem(s.id);
    }
    /* 쓰지 않는 장비는 판다 */
    for (const s of g.inventory.slice()) {
      const it = G.DATA.items[s.id];
      if (it?.slot && it.slot !== 'quest') { const v = dbg.sellValue(it, last) * s.count; g.gold += v; silver += v; g.inventory.splice(g.inventory.indexOf(s), 1); }
    }
    /* 자기 무기의 새 등급은 명품이나 진열대에서 산다 */
    for (const f of dbg.fineStock(last).slice()) {
      const it = G.DATA.items[f.id], cur = G.DATA.items[h.run(`itemIdOf(game.equipment[${JSON.stringify(it.slot)}]) || ''`)];
      if ((it.slot !== 'weapon' || it.family === WEAPON) && (it.levelReq || 1) <= g.level && (it.grade || 0) > (cur?.grade || 0) && g.gold >= dbg.fineCost(f, last)) { g.gold -= dbg.fineCost(f, last); G.addItem(f.id); G.equipItem(f.id); }
    }
    for (let k = 0; k < 60; k++) {
      const slot = ['weapon', 'armor', 'shield', 'helmet', 'gloves', 'boots'].filter(s => (g.training[s] || 0) < h.run('trainCap()')).sort((a, b) => h.run(`trainCost('${a}')`) - h.run(`trainCost('${b}')`))[0];
      if (!slot || g.gold < h.run(`trainCost('${slot}')`)) break;
      g.gold -= h.run(`trainCost('${slot}')`); g.training[slot] = (g.training[slot] || 0) + 1;
    }
    G.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
  };
  const combat = () => {
    fights++;
    let t = 0;
    while (G.getCombat() && t++ < 150) {
      const c = G.getCombat(), cds = c.cooldowns || {}, sk = G.weaponSkillList().findIndex(x => g.mp >= x.mp && !(cds[x.id] > 0));
      if (g.hp < g.maxHp * 0.35 && g.inventory.some(s => s.id === 'hpPotion') && !X.potionsBlocked()) G.useItem('hpPotion');
      G.combatTurn(c.telegraph && c.attack > g.maxHp * 0.1 ? 'defend' : sk >= 0 ? `skill:${sk}` : 'attack');
    }
    return t;
  };
  const rows = [];
  while (!X.allOpen() || g.level < 50) {
    if (tries++ > 60) { fails.push(`${n}: 60번 원정해도 끝나지 않음 (Lv ${g.level}, 봉인 ${X.openCount()})`); break; }
    prepare();
    while (g.inventory.filter(s => s.id === 'hpPotion').reduce((a, s) => a + s.count, 0) < 4 && g.gold > 200) { g.gold -= dbg.buyCost(G.DATA.items.hpPotion, last); G.addItem('hpPotion'); }
    const lv0 = g.level, open0 = X.openCount() + X.deepCount();
    /* 권장 레벨이 가장 낮은, 아직 남은 봉인으로 */
    const left = X.SEALS.flatMap(s => [1, 2].filter(d => (g.seals?.cleared?.[s.id] || 0) === d - 1).map(d => ({ s, d, lv: X.levelFor(s, d) }))).sort((a, b) => a.lv - b.lv)[0];
    const go = left || { s: X.SEALS[tries % 5], d: 2 };
    X.showSeals();
    X.begin(go.s.id, go.d);
    guard = 0;
    while (X.runNow() && guard++ < 40) {
      if (G.getCombat()) { combat(); continue; }
      const run = X.runNow(), btns = [...doc.querySelectorAll('#story-choices button')];
      if (!btns.length) { fails.push('빈 화면'); break; }
      /* 생명력이 낮으면 샘을, 아니면 정예나 싸움을 고른다 */
      const kinds = run.doors || [], low = g.hp < g.maxHp * 0.55;
      let i = 0;
      if (!run.offer && kinds.length) i = low && kinds.includes('spring') ? kinds.indexOf('spring') : !low && kinds.includes('elite') ? kinds.indexOf('elite') : kinds.includes('trial') ? kinds.indexOf('trial') : 0;
      btns[i].click();
    }
    const won = X.openCount() + X.deepCount() > open0;
    if (!won) deaths++;
    if (VERBOSE) rows.push(`   ${go.s.name}${go.d > 1 ? '(깊은 곳)' : ''} ${won ? '돌파' : '실패'} · Lv ${lv0}→${g.level} · 은화 ${g.gold} · 공 ${G.derivedStats().attack} 방 ${G.derivedStats().defense} 생 ${g.maxHp}`);
  }
  prepare();
  const lvN = g.level;
  /* 나르벨 — 같은 상태에서 여러 번 */
  let wins = 0, turns = 0;
  for (let k = 0; k < 12; k++) {
    g.hp = g.maxHp; g.mp = g.maxMp; g.gold = Math.max(g.gold, 100);
    h.run(`startFinaleFight('ending-seal')`);
    const foe = G.getCombat(), maxT = combat();
    if (g.flags.narbelDown) wins++;
    turns += maxT; g.flags.narbelDown = null;
    fights--;
    if (G.getCombat()) G.setCombat(null);
  }
  finals.push({ level: lvN, tries, fights, deaths, deep: X.deepCount(), wins, turns: turns / 12 });
  console.log(`${n + 1}회차 · 다섯 봉인을 푼 레벨 ${lvN} · 원정 ${tries}번(실패 ${deaths}) · 전투 ${fights} · 깊은 곳 ${X.deepCount()} · 나르벨 승률 ${Math.round((wins / 12) * 100)}% (${(turns / 12).toFixed(1)}턴)`);
  rows.forEach(r => console.log(r));
}
for (const f of finals) {
  if (f.level < 48 || f.level > 58) fails.push(`나르벨 도전 레벨 ${f.level}`);
  if (f.tries > 22) fails.push(`원정 ${f.tries}번은 너무 길다`);
}
if (fails.length) { console.log('✗ ' + fails.join('\n✗ ')); if (process.argv.includes('--check')) process.exit(1); } else console.log('✓ 봉인 원정 점검 통과');
