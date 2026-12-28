#!/usr/bin/env node
/* 0.5.31 전수 검증 — ① 결말 분기 매트릭스(모든 결말 도달·충돌 0·후일담 오매칭 0)
 *                       ② 3혈통(인간/요정/드워프) × 전 16마을 전체 페이싱 자동 시뮬레이션
 * 사용: node tools/verify-0531.js [--json out.json] */
'use strict';
const fs = require('node:fs');
const { loadGame, clickChoice, findChoice, choiceLabels } = require('./lib/load-game.js');

const args = process.argv.slice(2);
const jsonIdx = args.indexOf('--json');
const OUT_JSON = jsonIdx >= 0 ? args[jsonIdx + 1] : null;

let failures = 0;
const assert = (cond, msg) => {
  if (!cond) {
    failures++;
    console.log(`  ✗ ${msg}`);
  }
};

function seedRandom(h, seed) {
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

/* ============================================================
 * ① 결말 분기 매트릭스
 * ============================================================ */
const h = loadGame();
const G = h.exports;
const L = h.window.CROWN_LEGACY;
const W = h.window.CROWN_WORLD;

const RACES = ['human', 'elf', 'dwarf'];
const CHOICES = ['seal', 'covenant', 'echad', 'home', 'bond', 'dark'];
const TRUST_TIERS = [30, 55, 70, 78, 85, 100];
const LEGACY_TIERS = [0, 1, 2, 3];
const COMPANION_STATES = [
  null,
  { kind: 'bond', trust: 0 },
  { kind: 'bond', trust: 35 },
  { kind: 'bond', trust: 60 },
  { kind: 'bond', trust: 85 },
  { kind: 'mercenary', trust: 20 },
  { kind: 'mercenary', trust: 70 }
];
const SANCTUARY_SEALS = [0, 1, 2, 3];

const counts = Object.fromEntries(L.ENDING_IDS.map(k => [k, 0]));
const examples = {};
let combos = 0;
let invalid = 0;

for (const race of RACES) {
  const home = G.V43_KINGDOM_BY_RACE ? G.V43_KINGDOM_BY_RACE[race] : W.kingdoms.find(k => k.id === ({ human: 'river', elf: 'leaf', dwarf: 'stone' }[race])).id;
  for (const choice of CHOICES) {
    for (const a of TRUST_TIERS) {
      for (const b of TRUST_TIERS) {
        for (const c of TRUST_TIERS) {
          for (const legacyCount of LEGACY_TIERS) {
            for (const comp of COMPANION_STATES) {
              for (const sanc of SANCTUARY_SEALS) {
                combos++;
                const state = {
                  choice,
                  race,
                  home,
                  standings: { river: a, leaf: b, stone: c },
                  legacyCount,
                  seals: { sanctuary: sanc, dragon: 0 },
                  companion: comp ? { ...comp } : null
                };
                const kind = L.resolveEnding(state);
                if (!L.ENDING_IDS.includes(kind)) {
                  invalid++;
                  continue;
                }
                counts[kind]++;
                if (!examples[kind]) examples[kind] = { race, choice, standings: state.standings, legacyCount, companion: comp, sanctuarySeals: sanc };
              }
            }
          }
        }
      }
    }
  }
}

console.log('=== ① 결말 분기 매트릭스 ===');
console.log(`조합 수: ${combos.toLocaleString()} (3혈통 × 6선택 × 지방신뢰 ${TRUST_TIERS.length}단계³ × 유산 ${LEGACY_TIERS.length} × 동행 ${COMPANION_STATES.length}상태 × 성소봉랍 ${SANCTUARY_SEALS.length}단계)`);
const matrixRows = L.ENDING_IDS.map(k => {
  const label = G.ENDING_LABELS[k] || '';
  return { ending: k, label, count: counts[k], reachable: counts[k] > 0, example: examples[k] };
});
console.table(matrixRows.map(r => ({ ending: r.ending, label: r.label, count: r.count, reachable: r.reachable ? 'O' : 'X', example: JSON.stringify(r.example) })));
const unreachable = matrixRows.filter(r => !r.reachable).map(r => r.ending);
assert(unreachable.length === 0, `도달 불가 결말: ${unreachable.join(', ')}`);
assert(invalid === 0, `ENDING_IDS 밖의 결과 ${invalid}건`);
assert(L.ENDING_IDS.length >= 4, `결말 가짓수 ${L.ENDING_IDS.length} < 4`);
// 중복/충돌: 같은 상태·같은 선택은 언제나 하나의 결말(결정 함수)이고, 결말 id·라벨·본문이 서로 달라야 한다
for (let i = 0; i < L.ENDING_IDS.length; i++) {
  for (let j = i + 1; j < L.ENDING_IDS.length; j++) {
    const x = L.ENDING_IDS[i], y = L.ENDING_IDS[j];
    assert(G.ENDING_LABELS[x] !== G.ENDING_LABELS[y], `결말 라벨 중복: ${x}/${y}`);
    assert(G.ENDING_TEXTS[x] !== G.ENDING_TEXTS[y], `결말 본문 중복: ${x}/${y}`);
    assert(G.ENDING_MEMORIES[x] !== G.ENDING_MEMORIES[y], `결말 기억 중복: ${x}/${y}`);
  }
}
for (const k of L.ENDING_IDS) {
  assert(Boolean(G.ENDING_LABELS[k]), `ENDING_LABELS 누락: ${k}`);
  assert(Boolean(G.ENDING_TEXTS[k] && G.ENDING_TEXTS[k].length > 40), `ENDING_TEXTS 누락/짧음: ${k}`);
  assert(Boolean(G.ENDING_MEMORIES[k]), `ENDING_MEMORIES 누락: ${k}`);
  assert(Boolean(L.ENDINGS[k]), `ENDINGS 누락: ${k}`);
  // 같은 상태가 두 결말로 갈리지 않는지: 결정성 재확인
  const s1 = { choice: 'covenant', standings: { river: 80, leaf: 80, stone: 80 }, legacyCount: 2, seals: { sanctuary: 2 }, companion: { trust: 80 } };
  assert(L.resolveEnding(s1) === L.resolveEnding({ ...s1, standings: { ...s1.standings } }), `resolveEnding 비결정: ${k}`);
}
// 후일담 텍스트 오매칭 0 — 실제 게임 상태를 하나 만들어 각 결말의 본문 + 후일담을 뽑아 서명 키워드 검사
function setupEndingProbe() {
  G.setBuild({ race: 'human', nature: 'might' });
  G.begin();
  const g = G.getGame();
  g.campaign = {
    completed: {}, visitedFields: 40, completedFieldKeys: [], visitedTowns: W.villages.map(v => v.id),
    currentTown: W.villages[15], lastTown: W.villages[15], kingdom: 'stone', kingdomIndex: 2, townIndex: 15,
    fieldStep: 0, fieldTarget: 5, townEncounters: {}, townContacts: {}, recentFieldEvents: [], actGates: {}, townUnique: {}, temperBattles: 0
  };
  g.startedJourney = true; g.age = 17; g.location = '신들의 무덤 · 잿빛 심장 앞';
  g.flags = { trust: true, villagers: true, relic: true, dragon: true, waystone: true, goblins: true, events: { forest: 'outwit', forge: 'outwit', dragon: 'outwit' } };
  g.route = 'explore'; g.calendar = { year: 861, month: 1 };
  h.window.CROWN_CAMPAIGN.api.ensureCampaign();
  L.ensure(g.campaign);
  L.recordOath('explore');
  L.recordSanctuary('forest', 'outwit');
  L.recordSanctuary('forge', 'outwit');
  L.recordSanctuary('dragon', 'outwit');
  g.campaign.legacyQuests = { river: 'cleared', leaf: 'cleared', stone: 'cleared' };
  g.campaign.companion = { id: 'serian', since: 'v-1', trust: 85, zeroAt: '' };
  return g;
}
setupEndingProbe();
const SIGNATURES = {
  harmony: { own: ['혈통의 화해', '세 지방의 신뢰', '같은 붉은 봉랍'], ban: ['한 혈통의 패권', '고독한 봉인', '다음 천 년의 에하드', '검은 문의 유혹'] },
  oath: { own: ['500년 만의 서약'], ban: ['한 혈통의 패권', '고독한 봉인 수호', '혈통의 화해', '다음 천 년의 에하드'] },
  hegemony: { own: ['한 혈통의 패권'], ban: ['혈통의 화해', '고독한 봉인', '다음 천 년의 에하드', '동행과 걷는 새 길'] },
  seal: { own: ['고독한 봉인 수호', '홀로 잿빛 심장'], ban: ['혈통의 화해', '한 혈통의 패권', '동행과 걷는 새 길', '다음 천 년의 에하드'] },
  echad: { own: ['에하드', '감시자'], ban: ['혈통의 화해', '한 혈통의 패권', '고독한 봉인 수호'] },
  bonds: { own: ['동행과 걷는 새 길', '세리안'], ban: ['혈통의 화해', '한 혈통의 패권', '고독한 봉인'] },
  dark: { own: ['검은 문의 유혹'], ban: ['혈통의 화해', '한 혈통의 패권', '고독한 봉인'] }
};
const epilogueByKind = {};
const mismatches = [];
for (const kind of L.ENDING_IDS) {
  const text = `${G.ENDING_TEXTS[kind] || ''}\n${(L.endingEpilogue(kind) || []).join('\n')}`;
  epilogueByKind[kind] = { text, lines: L.endingEpilogue(kind) };
  const sig = SIGNATURES[kind];
  if (!sig.own.some(k => text.includes(k))) mismatches.push(`${kind}: 자기 서명 키워드 없음`);
  for (const ban of sig.ban) if (text.includes(ban)) mismatches.push(`${kind}: 다른 결말 키워드 '${ban}' 포함`);
  if (!L.endingEpilogue(kind).length) mismatches.push(`${kind}: 후일담 비어 있음`);
}
assert(mismatches.length === 0, `후일담 오매칭: ${mismatches.join(' | ')}`);
// 실제 결말 화면(ending())도 7갈래 모두 정상 기록·연대기 책 렌더
const endingScreenCheck = [];
for (const kind of L.ENDING_IDS) {
  const g = setupEndingProbe();
  const before = g.campaign.chronicle.length;
  G.ending(G.ENDING_TEXTS[kind], kind);
  const feed = h.document.querySelector('#story-feed').textContent;
  const book = Boolean(h.document.querySelector('.ending-chronicle'));
  const recorded = g.campaign.chronicle.length === before + 1 && g.campaign.chronicle[g.campaign.chronicle.length - 1].seal === 'ending';
  const label = G.ENDING_LABELS[kind];
  endingScreenCheck.push({ kind, label, book, recorded, feedHasLabel: feed.includes(label), endingKind: g.endingKind === kind });
  assert(book && recorded && feed.includes(label) && g.endingKind === kind, `결말 화면 렌더 오류: ${kind}`);
}

/* ============================================================
 * ② 3혈통 × 16마을 전체 페이싱 자동 시뮬레이션
 * ============================================================ */
let lastCombatInfo = null;
function resolveCombatSmart(hh) {
  const GG = hh.exports, doc = hh.document, g = GG.getGame();
  let turns = 0;
  const start = GG.getCombat();
  lastCombatInfo = start
    ? { name: start.name, level: start.level, grade: start.gradeLabel, category: start.category, hp: start.hp, atk: start.attack, def: start.defense, playerHp: g.hp, playerMax: g.maxHp, playerAtk: GG.derivedStats().attack, playerDef: GG.derivedStats().defense, potions: (g.inventory || []).filter(s => s.id === 'hpPotion').reduce((n, s) => n + s.count, 0), gold: g.gold, multi: Boolean(start.pack) }
    : null;
  while (GG.getCombat() && turns++ < 200) {
    const c = GG.getCombat();
    // 생명력이 낮으면 생명력 회복제를 쓴다(합리적인 플레이)
    if (g.hp / g.maxHp < 0.5) {
      const potion = (g.inventory || []).find(s => s.id === 'hpPotion' && s.count > 0);
      if (potion) {
        try {
          GG.useItem('hpPotion');
        } catch (e) {}
      }
    }
    // 전조가 떴을 때: 그 한 방이 최대 생명력의 15%를 넘을 것 같으면 방어로 흘려내고,
    // 아니면 맞아 가며 공격을 밀어붙인다(전조를 읽고 판단하는 플레이).
    if (c.telegraph) {
      const heavyHit = (Number(c.attack) || 0) * 1.8 * 0.55 > g.maxHp * 0.15;
      const def = doc.querySelector('#defend');
      if (heavyHit && def) def.click();
      else {
        const atk = doc.querySelector('#attack');
        if (atk) atk.click();
        else break;
      }
    } else {
      const atk = doc.querySelector('#attack');
      if (atk) atk.click();
      else break;
    }
  }
  return turns;
}

function spendBonusPoints(GG = G) {
  const g = GG.getGame();
  const order = ['might', 'agility', 'vitality', 'might', 'agility', 'vitality', 'might', 'agility', 'vitality', 'might'];
  let guard = 0, i = 0;
  while ((g.bonusStatPoints || 0) > 0 && guard++ < 200) {
    const key = order[i++ % order.length];
    if ((g.stats[key] || 0) < 99) {
      g.stats[key]++;
      g.bonusStatPoints -= 1;
    }
  }
  if (guard) GG.syncEquipmentVitals();
}
function buyPotions(GG, town, dbg) {
  const g = GG.getGame();
  let guard = 0;
  while (guard++ < 4) {
    const owned = (g.inventory || []).filter(s => s.id === 'hpPotion').reduce((n, s) => n + (s.count || 0), 0);
    if (owned >= 4) break;
    const cost = dbg.buyCost(GG.DATA.items.hpPotion, town, '잡화점');
    if ((g.gold || 0) < cost) break;
    g.gold -= cost;
    GG.addItem('hpPotion');
  }
}

function upgradeToBaseline(GG, level) {
  // 기준 플레이어(같은 레벨의 상점·제작 장비 수준)와 비교 가능하도록 레퍼런스 장비로 맞춘다.
  const ref = GG.referenceGame(level);
  const g = GG.getGame();
  const gradeOf = id => {
    const m = /-g(\d)$/.exec(String(id || ''));
    return m ? Number(m[1]) : 0;
  };
  let changed = false;
  for (const [slot, id] of Object.entries(ref.equipment)) {
    if (gradeOf(g.equipment[slot]) < gradeOf(id)) {
      g.equipment[slot] = id;
      changed = true;
    }
  }
  if (changed) {
    GG.syncEquipmentVitals();
    g.hp = Math.min(g.maxHp, Math.max(g.hp, Math.floor(g.maxHp * 0.8)));
    g.mp = Math.min(g.maxMp, Math.max(g.mp, Math.floor(g.maxMp * 0.8)));
  }
}

const pacingReports = {};
for (const race of RACES) {
  const hh = loadGame();
  seedRandom(hh, 20261231 + race.length * 17);
  const GG = hh.exports, doc = hh.document, hw = hh.window;
  GG.setBuild({ race, nature: 'might' });
  GG.begin();
  doc.querySelector('#enter-world').click();
  clickChoice(doc, '성년의 아침을 맞는다');
  clickChoice(doc, '국경 길목의 괴물 흔적을 쫓는다');
  resolveCombatSmart(hh);
  clickChoice(doc, '강물나루에서 여정을 시작한다');

  const g = GG.getGame();
  const rows = [];
  const issues = [];
  const legStats0 = { combats: 0, turns: [], deaths: 0 };
  const seenLines = new Map();
  const feedLines = [];
  let deaths = 0;
  let deadEnds = 0;
  let maxTurnsField = 0;
  let minTurnsField = 999;
  let totalCombats = 0;
  let telegraphSeen = 0;
  let companionAssistSeen = 0;
  let lastFeedLen = 0;

  const captureFeed = () => {
    const t = doc.querySelector('#story-feed').textContent.replace(/\s+/g, ' ').trim();
    if (t.length > lastFeedLen) {
      const delta = t.slice(lastFeedLen);
      lastFeedLen = t.length;
      for (const line of delta.split(/(?<=[.!?”])\s+/)) {
        const s = line.trim();
        if (s.length < 12) continue;
        feedLines.push(s);
        seenLines.set(s, (seenLines.get(s) || 0) + 1);
      }
    }
  };

  for (let townIdx = 0; townIdx < W.villages.length; townIdx++) {
    const town = W.villages[townIdx];
    const cur = g.campaign.currentTown;
    assert(cur && cur.id === town.id, `[${race}] ${townIdx}번째 마을 불일치: ${cur?.name} ≠ ${town.name}`);
    if (!cur || cur.id !== town.id) break;

    // 마을 도착 상태 기록
    spendBonusPoints(GG);
    upgradeToBaseline(GG, Math.max(town.level, g.level));
    buyPotions(GG, town, hw.CROWN_CAMPAIGN.debug);
    const lvGap = g.level - town.level;
    if (process.env.VDEBUG) console.log(`TOWN[${race}] ${town.name} Lv${town.level} player Lv${g.level} atk ${GG.derivedStats().attack} def ${GG.derivedStats().defense} hp ${g.hp}/${g.maxHp} eq ${g.equipment.weapon}/${g.equipment.armor} gold ${g.gold} pot ${(g.inventory || []).filter(s => s.id === 'hpPotion').reduce((n, s) => n + s.count, 0)}`);
    captureFeed();

    // 여관: 숙박(회복) · 소문 듣기 · 장비 손질
    const choices0 = choiceLabels(doc);
    if (choices0.length < 4) {
      deadEnds++;
      issues.push(`${town.name}: 마을 선택지 ${choices0.length}개(데드엔드 의심)`);
    }
    const innBtn = findChoice(doc, '여관');
    let innOk = false;
    if (innBtn) {
      innBtn.click();
      const innLabels = choiceLabels(doc);
      if (innLabels.some(l => l.includes('소문 듣기')) && innLabels.some(l => l.includes('장비 손질'))) innOk = true;
      // 숙박
      if ((g.gold || 0) >= 3 + Math.floor(g.level * 0.8)) {
        const stay = findChoice(doc, '하룻밤 묵는다');
        if (stay && !stay.classList.contains('is-disabled')) stay.click();
      }
      const rum = findChoice(doc, '소문 듣기');
      if (rum) {
        rum.click();
        captureFeed();
        const back = findChoice(doc, '여관으로 돌아간다');
        if (back) back.click();
      }
      if ((g.campaign.gearCare || 0) <= 0) {
        const care = findChoice(doc, '장비 손질');
        if (care) {
          care.click();
          captureFeed();
        }
      }
      const leaveInn = findChoice(doc, '마을 거리로 나간다');
      if (leaveInn) leaveInn.click();
      else if (findChoice(doc, '여관으로 돌아간다')) {
        findChoice(doc, '여관으로 돌아간다').click();
        findChoice(doc, '마을 거리로 나간다')?.click();
      }
    }
    if (!innOk) issues.push(`${town.name}: 여관 소문/손질 버튼 누락`);

    // 동행 인연 합류(첫 제안) · 용병 계약(은화 충분하면)
    const bondBtn = choiceLabels(doc).find(b => b.includes('동행의 인연 ·'));
    if (bondBtn && !g.campaign.companion) {
      findChoice(doc, '동행의 인연 ·').click();
      const acc = findChoice(doc, '동행으로 받아들인다');
      if (acc) acc.click();
      captureFeed();
    }
    const mercBtn = choiceLabels(doc).find(b => b.includes('용병 계약 ·'));
    if (mercBtn && !g.campaign.companion && (g.gold || 0) > 200) {
      findChoice(doc, '용병 계약 ·').click();
      const sign = findChoice(doc, '계약을 맺는다');
      if (sign && !sign.classList.contains('is-disabled')) sign.click();
      else findChoice(doc, '다음에 다시 찾아온다')?.click();
      captureFeed();
    }
    // 동행과 대화 1회
    if (g.campaign.companion) {
      const talkBtn = findChoice(doc, '동행 ·');
      if (talkBtn) {
        talkBtn.click();
        const t = findChoice(doc, '옛 노래') || findChoice(doc, '되짚는다') || findChoice(doc, '조건을') || findChoice(doc, '이야기를') || findChoice(doc, '약초를 배운다');
        if (t) t.click();
        captureFeed();
        findChoice(doc, '마을로 돌아간다')?.click();
      }
    }

    // 옛 유산 퀘스트
    let legacyDone = false;
    const legacyBtn = choiceLabels(doc).find(b => b.includes('옛 유산 ·'));
    if (legacyBtn) {
      findChoice(doc, '옛 유산 ·').click();
      captureFeed();
      const qChoices = choiceLabels(doc).filter(l => !l.includes('다음에 다시'));
      if (!qChoices.length) issues.push(`${town.name}: 옛 유산 선택지 없음`);
      const pick = doc.querySelector('#story-choices .story-choice-line');
      if (pick) pick.click();
      captureFeed();
      legacyDone = Boolean(g.campaign.legacyQuests && Object.keys(g.campaign.legacyQuests).length);
      findChoice(doc, '마을로 돌아간다')?.click();
    }

    // 지방 성소 주요 사건 — 수도의 봉인 사건(지혜/민첩으로 풀고, 실패하면 전투)
    let storyDone = false;
    if (findChoice(doc, '주요 사건 ·')) {
      findChoice(doc, '주요 사건 ·').click();
      captureFeed();
      const pref = ['통로로 잠입', '룬을 직접 읽는다', '사슬의 룬을 풀어준다'].find(k => findChoice(doc, k));
      if (!pref) issues.push(`${town.name}: 주요 사건 선택지 없음`);
      else {
        findChoice(doc, pref).click();
        captureFeed();
        let sg = 0;
        while (sg++ < 400) {
          if (GG.getCombat()) {
            const turns = resolveCombatSmart(hh);
            captureFeed();
            legStats0.combats++; legStats0.turns.push(turns); totalCombats++;
            if (g.hp === 1 && choiceLabels(doc).some(l => l.includes('하룻밤 묵는다'))) {
              legStats0.deaths++; deaths++;
              findChoice(doc, '하룻밤 묵는다')?.click();
              findChoice(doc, '마을 거리로 나간다')?.click();
              break;
            }
            continue;
          }
          if (g.campaign.currentTown.id === town.id && choiceLabels(doc).some(l => l.includes('길목으로 나간다'))) {
            storyDone = true;
            break;
          }
          if (findChoice(doc, '지금은 지나친다')) {
            findChoice(doc, '지금은 지나친다').click();
            break;
          }
          break;
        }
      }
    }

    // 마을 선택지에서 길목으로 출발 (마지막 관문 마을은 '신들의 무덤으로 향한다')
    const departChoices = choiceLabels(doc);
    if (!departChoices.some(l => l.includes('길목으로 나간다'))) {
      if (departChoices.some(l => l.includes('신들의 무덤으로 향한다'))) {
        // 마지막 관문 마을: 용화염 문으로 출발 → 최후막 장면 선택지 확인
        findChoice(doc, '신들의 무덤으로 향한다').click();
        captureFeed();
        const gateButtons = choiceLabels(doc);
        if (gateButtons.some(l => l.includes('신들의 무덤 아래로 향한다'))) {
          findChoice(doc, '신들의 무덤 아래로 향한다').click();
          captureFeed();
        }
        const finaleChoices = choiceLabels(doc);
        rows.push({
          town: `${town.name} → 최후막`,
          level: town.level,
          playerLevel: g.level,
          lvGap,
          combats: 0,
          avgTurns: 0,
          maxTurns: 0,
          avgHpLoss: 0,
          deaths: 0,
          inn: innOk ? 'O' : 'X',
          legacy: legacyDone ? 'O' : '',
          companion: g.campaign.companion ? `${L.COMPANION_BY_ID[g.campaign.companion.id].name}` : '—',
          chronicle: g.campaign.chronicle.length
        });
        if (finaleChoices.length < 2) issues.push(`${town.name}: 최후막 선택지 ${finaleChoices.length}개`);
        break;
      }
      deadEnds++;
      issues.push(`${town.name}: '길목으로 나간다' 선택지 없음 (${departChoices.map(s => s.slice(0, 18)).join(' | ')})`);
      break;
    }
    findChoice(doc, '길목으로 나간다').click();

    // 이 구간(5필드) 걷기
    const legStats = { combats: 0, turns: [], hpLoss: [], deaths: 0, events: [], telegraph: 0, assists: 0 };
    let guard = 0;
    let leftTown = false;
    while (!leftTown && guard++ < 600) {
      if (g.campaign.currentTown && g.campaign.currentTown.id !== town.id) {
        leftTown = true;
        break;
      }
      if (GG.getCombat()) {
        const hpBefore = g.hp;
        const maxHp = g.maxHp;
        const turns = resolveCombatSmart(hh);
        captureFeed();
        const feedNow = doc.querySelector('#story-feed').textContent;
        legStats.combats++;
        totalCombats++;
        legStats.turns.push(turns);
        legStats.hpLoss.push(Math.max(0, (hpBefore - g.hp) / maxHp));
        maxTurnsField = Math.max(maxTurnsField, turns);
        minTurnsField = Math.min(minTurnsField, turns);
        if (process.env.VDEBUG && turns > 12) console.log(`LONG[${race}] ${town.name}:`, JSON.stringify(lastCombatInfo), 'turns', turns);
        // 패배 → 마지막 마을 여관에서 hp 1로 깨어남(여관 화면 + '하룻밤 묵는다')
        if (g.hp === 1 && choiceLabels(doc).some(l => l.includes('하룻밤 묵는다'))) {
          legStats.deaths++;
          deaths++;
          if (process.env.VDEBUG) console.log(`DEATH[${race}] ${town.name}:`, JSON.stringify(lastCombatInfo), 'turns', turns);
        } else {
          // 레벨이 오르면 그 레벨 등급의 장비를 갖춘다(드랍·제작으로 단계 상승)
          spendBonusPoints(GG);
          upgradeToBaseline(GG, Math.max(town.level, g.level));
        }
        continue;
      }
      const labels = choiceLabels(doc);
      if (!labels.length) {
        deadEnds++;
        issues.push(`${town.name} 구간: 선택지 없는 화면(데드엔드) — ${doc.querySelector('#story-title')?.textContent}`);
        break;
      }
      // 패배 뒤 여관 화면이면 숙박해 회복하고 다시 마을로
      if (labels.some(l => l.includes('하룻밤 묵는다'))) {
        const stay = findChoice(doc, '하룻밤 묵는다');
        if (stay) stay.click();
        const leave = findChoice(doc, '마을 거리로 나간다');
        if (leave) leave.click();
        const depart = findChoice(doc, '길목으로 나간다');
        if (depart) depart.click();
        continue;
      }
      // 우선순위로 선택
      if (labels.some(l => l.includes('괴물과 정면으로 맞선다'))) {
        findChoice(doc, '괴물과 정면으로 맞선다').click();
        continue;
      }
      if (labels.some(l => l.includes('현재 지역을 더 깊게 조사한다'))) {
        if (g.hp / g.maxHp > 0.65) {
          findChoice(doc, '현재 지역을 더 깊게 조사한다').click();
          // 지형 사건의 실행 선택지(첫 번째)를 누른다
          const acts = choiceLabels(doc);
          if (acts.some(l => l.includes('조사를 미루고'))) {
            const b = doc.querySelector('#story-choices .story-choice-line');
            if (b) b.click();
            captureFeed();
          }
          continue;
        }
        // 생명력이 여유롭지 않으면 조사를 건너뛰고 길을 이어간다
        findChoice(doc, '길을 이어간다')?.click();
        captureFeed();
        continue;
      }
      if (labels.some(l => l.includes('상자를 연다'))) {
        findChoice(doc, '그냥 지나친다').click();
        continue;
      }
      if (labels.some(l => l.includes('할인 소모품을 산다'))) {
        (findChoice(doc, '길만 알려 주고 보낸다') || findChoice(doc, '할인 소모품을 산다'))?.click();
        captureFeed();
        continue;
      }
      if (labels.some(l => l.includes('수레 수리를 도와준다'))) {
        findChoice(doc, '수레 수리를 도와준다').click();
        captureFeed();
        continue;
      }
      if (labels.some(l => l.includes('정중히 사양하고 길을 간다'))) {
        findChoice(doc, '정중히 사양하고 길을 간다').click();
        captureFeed();
        continue;
      }
      if (labels.some(l => l.includes('제단을 건드리지 않고 떠난다'))) {
        findChoice(doc, '제단을 건드리지 않고 떠난다').click();
        captureFeed();
        continue;
      }
      if (labels.some(l => l.includes('위험을 피하고 지나간다'))) {
        findChoice(doc, '위험을 피하고 지나간다').click();
        captureFeed();
        continue;
      }
      if (labels.some(l => l.includes('길을 이어간다'))) {
        findChoice(doc, '길을 이어간다').click();
        captureFeed();
        continue;
      }
      if (labels.some(l => l.includes('마을 거리로 나간다'))) {
        findChoice(doc, '마을 거리로 나간다').click();
        continue;
      }
      if (labels.some(l => l.includes('신들의 무덤으로 향한다'))) {
        leftTown = true;
        break;
      }
      if (labels.some(l => l.includes('여관'))) {
        // 패배 후 여관/마을 화면: 마을로 복귀
        const inn = findChoice(doc, '여관');
        if (inn) {
          inn.click();
          findChoice(doc, '마을 거리로 나간다')?.click();
        }
        // 여기서 마을에 머문 것이므로 다시 길목으로 출발
        if (choiceLabels(doc).some(l => l.includes('길목으로 나간다'))) {
          findChoice(doc, '길목으로 나간다').click();
          continue;
        }
      }
      // 필드 특수 사건(굶주린 노인 · 다친 전령 · 낡은 제단 등)은 첫 선택지로 넘긴다
      if (g.campaign.currentField) {
        const first = doc.querySelector('#story-choices .story-choice-line');
        if (first && !first.classList.contains('is-disabled')) {
          first.click();
          captureFeed();
          continue;
        }
      }
      deadEnds++;
      issues.push(`${town.name} 구간: 처리 못 한 화면 '${doc.querySelector('#story-title')?.textContent}' — ${labels.slice(0, 4).map(s => s.slice(0, 22)).join(' | ')}`);
      break;
    }
    if (!leftTown) {
      issues.push(`${town.name}: 다음 마을에 닿지 못함`);
      break;
    }
    legStats.combats += legStats0.combats;
    legStats.turns.push(...legStats0.turns);
    legStats.deaths += legStats0.deaths;
    legStats0.combats = 0; legStats0.turns = []; legStats0.deaths = 0;

    const avgTurns = legStats.turns.length ? legStats.turns.reduce((a, b) => a + b, 0) / legStats.turns.length : 0;
    const avgHpLoss = legStats.hpLoss.length ? (legStats.hpLoss.reduce((a, b) => a + b, 0) / legStats.hpLoss.length) * 100 : 0;
    rows.push({
      town: town.name,
      level: town.level,
      playerLevel: g.level,
      lvGap,
      combats: legStats.combats,
      avgTurns: Number(avgTurns.toFixed(1)),
      maxTurns: Math.max(0, ...legStats.turns),
      avgHpLoss: Number(avgHpLoss.toFixed(0)),
      deaths: legStats.deaths,
      inn: innOk ? 'O' : 'X',
      legacy: legacyDone ? 'O' : '',
      story: storyDone ? 'O' : '',
      companion: g.campaign.companion ? `${L.COMPANION_BY_ID[g.campaign.companion.id].name}` : '—',
      chronicle: g.campaign.chronicle.length
    });
    if (legStats.deaths >= 2) issues.push(`${town.name}: 사망 ${legStats.deaths}회(벽)`);
    if (avgHpLoss > 55) issues.push(`${town.name}: 평균 생명력 손실 ${avgHpLoss.toFixed(0)}% (난이도 급등)`);
    if (avgTurns > 11) issues.push(`${town.name}: 평균 전투 ${avgTurns.toFixed(1)}턴 (침체/난이도 급등)`);
    if (avgTurns > 0 && avgTurns < 1.5) issues.push(`${town.name}: 평균 전투 ${avgTurns.toFixed(1)}턴 (허무하게 쉬움)`);
    if (lvGap < -5) issues.push(`${town.name}: 권장 레벨 대비 ${lvGap} (레벨 뒤처짐)`);
  }
  // 반복 대사 점검: 같은 긴 문장이 5회 이상 반복되면 침체 신호로 기록
  const repeated = [...seenLines.entries()].filter(([line, n]) => n >= 5 && line.length > 20).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const finalTown = g.campaign.currentTown?.name || '';
  const report = {
    race,
    reachedTown: finalTown,
    townCount: rows.length,
    deaths,
    deadEnds,
    totalCombats,
    maxTurnsField,
    minTurnsField,
    finalLevel: g.level,
    companion: g.campaign.companion ? L.COMPANION_BY_ID[g.campaign.companion.id].name : null,
    legacyQuests: Object.keys(g.campaign.legacyQuests || {}),
    chronicle: (g.campaign.chronicle || []).map(e => `${e.seal}:${e.title}`),
    repeatedLines: repeated.map(([line, n]) => `${n}회 · ${line.slice(0, 48)}`),
    issues
  };
  pacingReports[race] = { report, rows };
  console.log(`\n=== ② [${race}] 16마을 페이싱 ===`);
  console.table(rows);
  console.log(`도달 마을: ${finalTown} (${rows.length}/16) · 사망 ${deaths} · 데드엔드 ${deadEnds} · 전투 ${totalCombats} · 최종 Lv ${g.level}`);
  console.log(`동행: ${report.companion || '없음'} · 옛 유산: ${report.legacyQuests.join(', ') || '없음'} · 연대기 봉랍 ${report.chronicle.length}개`);
  if (repeated.map(r => r).length) console.log(`반복 문장: ${report.repeatedLines.join(' / ')}`);
  if (issues.length) console.log(`문제 ${issues.length}건:\n  - ${issues.join('\n  - ')}`);
  else console.log('문제 0건');
  assert(rows.length === 16, `[${race}] 16마을을 모두 걷지 못함 (${rows.length})`);
  assert(deaths <= 1, `[${race}] 사망 ${deaths}회(1회 초과)`);
  assert(deadEnds === 0, `[${race}] 데드엔드 ${deadEnds}건`);
  assert(issues.length === 0, `[${race}] 페이싱 문제 ${issues.length}건`);
}

console.log('\n=== 요약 ===');
console.log(`결말 매트릭스: ${combos.toLocaleString()}조합 · 결말 ${L.ENDING_IDS.length}갈래 모두 도달 ${unreachable.length === 0 ? 'O' : 'X'} · 도달 불가 ${unreachable.length} · 오매칭 ${mismatches.length}`);
console.log(`페이싱: 3혈통 × 16마을 · 실패 ${failures}건`);
if (OUT_JSON) {
  fs.writeFileSync(
    OUT_JSON,
    JSON.stringify(
      {
        at: new Date().toISOString(),
        combos,
        endingMatrix: matrixRows,
        endingScreens: endingScreenCheck,
        epilogueMismatches: mismatches,
        pacing: pacingReports,
        failures
      },
      null,
      2
    )
  );
  console.log(`JSON 저장: ${OUT_JSON}`);
}
if (failures) {
  console.log(`\n검증 실패 ${failures}건`);
  process.exit(1);
}
console.log('\n0.5.31 전수 검증 통과');
