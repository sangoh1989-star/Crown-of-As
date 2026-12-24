#!/usr/bin/env node
/* 시나리오 스모크 점검: 실제 게임 스크립트를 Node vm에서 굴려 유년기 → 성년 → 마을 → 광장 →
 * 필드·심안 → 전투(심안·이전 행동 다시·간략 로그) → 저장/불러오기 → 결말·다회차 계승 → 장비 비교를 확인한다.
 * 사용: node tools/smoke-scenario.js [--seed 12345] */
'use strict';
const { loadGame, clickChoice, findChoice, choiceLabels, choiceButtons } = require('./lib/load-game.js');

const seedArg = process.argv.indexOf('--seed');
const SEED = seedArg >= 0 && process.argv[seedArg + 1] ? Number(process.argv[seedArg + 1]) : 20261224;

let passed = 0;
const failures = [];
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
    console.log(`  ✗ ${name} — ${error.message}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg || '단언 실패');
}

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

function resolveCombat(h, max = 300) {
  const G = h.exports,
    doc = h.document;
  let turns = 0;
  while (G.getCombat() && turns++ < max) {
    const repeat = doc.querySelector('#repeat-action');
    if (repeat && !repeat.classList.contains('hidden')) repeat.click();
    else doc.querySelector('#attack').click();
  }
  if (G.getCombat()) throw new Error('전투가 끝나지 않았습니다.');
  return turns;
}

function playToTown(h, race) {
  const G = h.exports,
    doc = h.document;
  G.setBuild({ race, nature: 'might' });
  G.begin();
  doc.querySelector('#enter-world').click();
  clickChoice(doc, '시간의 흐름을 받아들인다');
  clickChoice(doc, '어른에게 여행자를 알린다'); // trust
  clickChoice(doc, '수풀을 살피며 토끼를 구한다');
  resolveCombat(h);
  clickChoice(doc, '북쪽의 돌문을 찾아간다');
  clickChoice(doc, '그림자에 숨어 지나간다');
  resolveCombat(h);
  // crossroads → openCampaign
  clickChoice(doc, '변경 마을');
  return G.getGame();
}

console.log(`시나리오 스모크 점검 (seed ${SEED})`);

for (const race of ['human', 'elf', 'dwarf']) {
  console.log(`\n[${race}] 유년기 → 성년 → 마을 → 광장 → 필드`);
  const h = loadGame();
  seedRandom(h, SEED + race.length);
  const G = h.exports,
    doc = h.document;
  let town = null;
  test(`${race}: 유년기~변경 마을 도착`, () => {
    const g = playToTown(h, race);
    town = g.campaign.currentTown;
    assert(g.location === town.name, `마을 도착 실패: ${g.location}`);
    assert(g.campaign.visitedTowns.includes(town.id), 'visitedTowns 미기록');
    const labels = choiceLabels(doc);
    assert(labels.some(l => l.includes('여관')), '여관 선택지 없음');
    assert(labels.some(l => l.includes('무기점')), '무기점 선택지 없음');
    assert(labels.some(l => l.includes('잡화점')), '잡화점 선택지 없음');
    assert(labels.some(l => l.includes('광장')), '광장 선택지 없음');
    assert(labels.some(l => l.includes('길목으로 나간다')), '길목 선택지 없음');
  });

  test(`${race}: 광장 · 왕국 인연 · 소문 템플릿`, () => {
    clickChoice(doc, '광장');
    const g = G.getGame();
    assert(choiceLabels(doc).some(l => l.includes('왕국 인연')), '왕국 인연 선택지 없음');
    clickChoice(doc, '왕국 인연');
    const title = doc.querySelector('#story-title').textContent;
    assert(title.length > 2 && !title.includes('광장'), `인연 화면 제목 이상: ${title}`);
    assert(g.campaign.townContacts[town.id], 'townContacts 미기록');
    const feed = doc.querySelector('#story-feed').textContent;
    assert(feed.length > 60, '인연 대사가 비어 있음');
    assert(/폐하|여왕|2세|브로간|아엘리온|엘데란/.test(feed), '인연 대사에 삼왕국 인물 연결이 없음');
    clickChoice(doc, '광장으로 돌아간다');
    assert(!choiceLabels(doc).some(l => l.includes('✦ 왕국 인연')), '인연 선택지가 반복됨');
    clickChoice(doc, '촌장의 소문');
    assert(g.campaign.rumor?.monster, '소문이 기록되지 않음');
    assert(doc.querySelector('#story-feed').textContent.includes('목격') || doc.querySelector('#story-feed').textContent.includes(g.campaign.rumor.monster), '소문 로그 없음');
  });

  test(`${race}: 의뢰 수락·전달 템플릿`, () => {
    const g = G.getGame(),
      c = g.campaign;
    // 의뢰가 있는 광장 화면
    const monId = Object.keys(h.window.CROWN_WORLD.monsters)[0];
    const mon = h.window.CROWN_WORLD.monsters[monId];
    const lootId = mon.lootId;
    c.request = { townId: town.id, requester: '오르반', monsterId: monId, itemId: lootId, rewardId: 'sword-01' };
    G.addItem(lootId);
    h.window.CROWN_CAMPAIGN.debug.showSquare(town);
    assert(doc.querySelector('#story-feed').textContent.includes('구해 주기로'), '의뢰 알림 문구 없음');
    const btn = findChoice(doc, '건넨다');
    assert(btn, '의뢰 전달 선택지 없음');
    btn.click();
    assert(!G.getGame().campaign.request, '의뢰가 완료되지 않음');
    clickChoice(doc, '광장을 떠난다');
    assert(choiceLabels(doc).some(l => l.includes('길목으로 나간다')), '광장을 떠나지 못함');
  });

  test(`${race}: 갈림길 → 필드 전투 → 심안 → 지형 사건`, () => {
    clickChoice(doc, '길목으로 나간다');
    assert(choiceLabels(doc).some(l => l.includes('권장 레벨')), '갈림길 선택지 없음');
    // 첫 번째 지형 갈래 선택(세계 지도·마을로 돌아간다 제외)
    const options = choiceButtons(doc).filter(
      b => b.innerHTML.includes('지형 · 권장 레벨')
    );
    assert(options.length >= 1, '갈림길 지형 선택지 없음');
    options[0].click();
    assert(G.getCombat(), '필드 진입 전투가 시작되지 않음');
    resolveCombat(h);
    const g = G.getGame();
    const field = g.campaign.currentField;
    assert(field, 'currentField 없음');
    const labels = choiceLabels(doc);
    assert(labels.some(l => l.includes('심안을 연다')), '심안 선택지 없음');
    clickChoice(doc, '심안을 연다');
    assert(field.insight === true, 'field.insight 미설정');
    assert(field.insightEventId, 'insightEventId 미설정');
    const peek = h.window.CROWN_CAMPAIGN.debug.TERRAIN_EVENT_POOLS;
    const allEvents = Object.values(peek).flat();
    const expected = allEvents.find(e => e.id === field.insightEventId);
    assert(expected, '미리 본 사건 id가 풀에 없음');
    assert(doc.querySelector('#story-feed').textContent.includes(expected.title), '심안 안내에 사건 제목 없음');
    assert(!choiceLabels(doc).some(l => l.includes('심안을 연다')), '심안 선택지가 남아 있음');
    clickChoice(doc, '더 깊게 조사한다');
    assert(doc.querySelector('#story-title').textContent === expected.title, `조사 사건 불일치: ${doc.querySelector('#story-title').textContent} / ${expected.title}`);
    assert(choiceLabels(doc).some(l => l.includes('심안 +2')), '조사 판정에 심안 +2 표시 없음');
    // 조사 실행 → 필드로 복귀
    const actionBtn = choiceButtons(doc).find(b => b.innerHTML.includes('성공 시 보상'));
    actionBtn.click();
    assert(doc.querySelector('#story-title').textContent === field.name, '조사 후 필드로 돌아오지 않음');
    // 다음 필드로 이동
    clickChoice(doc, '다음 지역으로 이동한다');
    assert(choiceLabels(doc).some(l => l.includes('권장 레벨')) || doc.querySelector('#story-title').textContent.includes('필드'), '다음 갈림길로 넘어가지 않음');
  });

  test(`${race}: 전투 심안 · 이전 행동 다시 · 간략 로그 · 방문 지도`, () => {
    const g = G.getGame();
    G.startCombat('bestiary-001', '스모크 전투', 'smoke-after');
    assert(G.getCombat(), '스모크 전투 시작 실패');
    const insight = doc.querySelector('#insight');
    assert(insight && !insight.disabled, '심안 버튼 없음');
    insight.click();
    assert(G.getCombat().insightUsed && G.getCombat().insightOpen, '전투 심안 미적용');
    assert(doc.querySelector('#attack-preview').textContent.includes('심안'), '공격 예상치에 심안 미반영');
    // 간략 로그 토글
    const toggle = doc.querySelector('#combat-log-toggle');
    assert(toggle, '간략 로그 토글 없음');
    toggle.click();
    assert(h.storage.getItem('crown-of-ash-compact-log') === '1', '간략 로그 저장 실패');
    assert(doc.querySelector('#combat-log-toggle').textContent === '자세한 로그', '간략 로그 문구 미갱신');
    toggle.click();
    assert(h.storage.getItem('crown-of-ash-compact-log') === '0', '간략 로그 해제 실패');
    // 첫 행동 후 이전 행동 다시
    doc.querySelector('#attack').click();
    assert(G.getLastCombatAction() === 'attack', '마지막 전투 행동 미기록');
    const repeat = doc.querySelector('#repeat-action');
    assert(repeat && !repeat.classList.contains('hidden'), '이전 행동 다시 버튼이 숨겨져 있음');
    assert(repeat.textContent.includes('공격한다'), '이전 행동 라벨 없음');
    resolveCombat(h);
    // 지도 표시
    const map = h.window.CROWN_CAMPAIGN.mapHtml();
    assert(map.includes('map-status'), '지도 상태 표시 없음');
    assert(/방문한 마을 [1-9]\d*\/32/.test(map), '지도 방문 마을 집계 없음');
    assert(map.includes('map-next-fork'), '지도 다음 갈림길 표시 없음');
    assert(map.includes('map-visited-ring') || map.includes('map-visited-tick'), '지도 방문 표시 없음');
  });
}

console.log('\n[공통] 저장·옛 세이브·장비 비교·결말·다회차 계승');
const h = loadGame();
seedRandom(h, SEED);
const G = h.exports,
  doc = h.document;
let town = null;
playToTown(h, 'human');
town = G.getGame().campaign.currentTown;

test('다중 슬롯 저장·불러오기 왕복', () => {
  const g = G.getGame();
  g.campaign.visitedTowns = [town.id];
  assert(G.writeSaveSlot('1') === true, '슬롯 1 저장 실패');
  const savedGold = g.gold;
  g.gold = 999;
  assert(G.loadSlot('1') === true, '슬롯 1 불러오기 실패');
  const loaded = G.getGame();
  assert(loaded.gold === savedGold, '불러오기 후 은화 불일치');
  assert(loaded.campaign.visitedTowns.includes(town.id), '불러오기 후 visitedTowns 손실');
});

test('옛 세이브(schemaVersion 없음 + 옛 장비 이름) 보정', () => {
  const legacy = h.window.CROWN_WORLD.legacyItemNames();
  const legacyName = Object.keys(legacy).find(k => !/^하급|^상급/.test(k) && legacy[k].startsWith('sword-'));
  const snapshot = JSON.parse(JSON.stringify(G.getGame()));
  delete snapshot.schemaVersion;
  snapshot.equipment.weapon = legacyName;
  snapshot.xpNext = 1;
  const upgraded = G.upgradeSavedCharacter(snapshot);
  assert(upgraded.schemaVersion === 3, 'schemaVersion 3 미기록');
  assert(upgraded.equipment.weapon === legacy[legacyName], `옛 장비 이름 매핑 실패: ${upgraded.equipment.weapon}`);
  assert(upgraded.xpNext === G.xpForLevel(upgraded.level), 'xpNext 재계산 실패');
  assert(Array.isArray(upgraded.campaign.visitedTowns), 'visitedTowns 기본값 없음');
});

test('장비 착용 전/후 스탯 비교 표시', () => {
  const g = G.getGame();
  G.addItem('sword-05');
  const cmp = G.equipmentComparison({ ...G.DATA.items['sword-05'], id: 'sword-05' });
  assert(cmp && cmp.deltas.length > 0, '비교 델타 없음');
  const atk = cmp.deltas.find(d => d.label === '공격력');
  assert(atk && atk.delta > 0, '공격력 증가 델타 없음');
  const html = G.equipmentComparisonHtml({ ...G.DATA.items['sword-05'], id: 'sword-05' });
  assert(html.includes('착용 비교') && html.includes('cmp-delta up'), '비교 HTML 형식 오류');
  const before = G.derivedStats().attack;
  G.getGame().level = Math.max(5, G.getGame().level);
  G.equipItem('sword-05');
  assert(G.getGame().equipment.weapon === 'sword-05', '장착 실패');
  assert(G.derivedStats().attack > before, '장착 후 공격력 미상승');
  assert(!G.getGame().inventory.some(s => s.id === 'sword-05'), '장착 후 인벤토리 잔존');
});

test('간략 로그 축약 규칙', () => {
  const out = G.compactCombatLines(
    'd9 겨룸 — 플레이어 5 · 적 3\n적에게 12 피해를 줍니다. (명중률 85% · 방어력 3 차감)\n공격이 빗나갔습니다. (명중률 85%)'
  );
  assert(out.includes('12 피해를 줍니다.') && !out.includes('('), '축약 실패');
  assert(!out.includes('d9 겨룸'), 'd9 줄이 남음');
  assert(out.includes('빗나갔습니다.'), '빗나감 줄 누락');
});

test('결말 분기 서술·삼왕국 우호도·요약', () => {
  const g = G.getGame();
  Object.assign(g.flags, { trust: true, villagers: true, relic: true, dragon: true, map: true, goblins: true });
  g.flags.events = { forest: 'outwit', forge: 'fought', dragon: 'outwit' };
  g.campaign.completed = { leaf: true };
  G.ending('스모크 결말', 'oath');
  assert(g.endingKind === 'oath', 'endingKind 미기록');
  const feed = doc.querySelector('#story-feed').textContent;
  assert(feed.includes('세 왕국의 우호도'), '우호도 요약 없음');
  assert(feed.includes('여정 요약'), '여정 요약 없음');
  assert(feed.includes('신뢰 ○') && feed.includes('봉인의 조각 ○'), '플래그 요약 누락');
  assert(feed.includes('용화염 문에 첫 불꽃'), 'oath·dragon 연동 후일담 없음');
  assert(feed.includes('봉인의 조각이 500년 만의 서약문에'), 'oath·relic 연동 후일담 없음');
  const chronicle = G.readEndingChronicle();
  assert(chronicle.seen.oath?.count === 1, '결말 연대기 기록 실패');
  assert(doc.querySelector('#ending-memory').innerHTML.includes('500년 만의 서약'), '첫 화면 기억 표시 없음');
  for (const kind of ['seal', 'oath', 'echad']) {
    assert(G.endingChoiceHint(kind).length > 0, `${kind} 결말 힌트 없음`);
  }
  G.ending('스모크 결말 2', 'dark');
  assert(doc.querySelector('#story-feed').textContent.includes('검은 문의 유혹'), 'dark 결말 서술 없음');
  assert(G.readEndingChronicle().seen.dark?.count === 1, 'dark 연대기 기록 실패');
});

test('다회차 결말 계승(기억 문장·보너스 스탯·열람)', () => {
  G.reset();
  G.setBuild({ race: 'elf', nature: 'agility' });
  G.begin();
  const g = G.getGame();
  assert(g.bonusStatPoints === 1, '다회차 보너스 스탯 미지급');
  assert(g.recollection?.lastKind === 'dark', '이전 결말 recollection 없음');
  doc.querySelector('#enter-world').click();
  assert(doc.querySelector('#story-feed').textContent.includes('기억의 파편'), '기억 문장 없음');
  assert(doc.querySelector('#story-feed').textContent.includes('보너스 스탯 1점'), '보너스 안내 없음');
});

console.log(`\n통과 ${passed} · 실패 ${failures.length}`);
if (failures.length) {
  failures.forEach(f => console.log('  ✗ ' + f));
  process.exit(1);
}
console.log('시나리오 스모크 점검 통과');
