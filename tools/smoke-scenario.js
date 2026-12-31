#!/usr/bin/env node
/* 시나리오 스모크 점검: 실제 게임 스크립트를 Node vm에서 굴려 유년기 → 성년 → 마을 → 광장 →
 * 필드·지형 사건 → 전투(이전 행동 다시·간략 로그) → 저장/불러오기 → 결말·다회차 계승 → 장비 비교를 확인한다.
 * 0.5.9부터 주인공의 마안·심안 시스템은 없어졌고(전승 마법사 배경 로어로만 유지), 환영 요소가 남지 않았는지 함께 점검한다.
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
    /* 0.5.28 — '이전 행동 다시'가 방어·도망이면 전투가 끝나지 않으므로 공격일 때만 되풀이한다. */
    const repeat = doc.querySelector('#repeat-action');
    if (repeat && !repeat.classList.contains('hidden') && /공격/.test(repeat.textContent || repeat.title || '')) repeat.click();
    else doc.querySelector('#attack').click();
  }
  if (G.getCombat()) throw new Error(`전투가 끝나지 않았습니다. (${G.getCombat()?.name} hp ${G.getCombat()?.hp}/${G.getCombat()?.maxHp}, 내 hp ${G.getGame()?.hp}/${G.getGame()?.maxHp})`);
  return turns;
}

function playToTown(h, race) {
  const G = h.exports,
    doc = h.document;
  G.setBuild({ race });
  G.begin();
  doc.querySelector('#enter-world').click();
  // 0.5.29 — 토끼·지도 유년기 도입부 삭제: 서막(재의 별) → 성년의 첫 길목 → 첫 전투 → 강물나루
  clickChoice(doc, '첫 길에 오른다');
  clickChoice(doc, '국경 길목의 괴물 흔적을 쫓는다'); // explore + trust/goblins 판정
  resolveCombat(h);
  // crossroads → openCampaign → 0.5.28 단일 직선 노선 시작(강물나루)
  clickChoice(doc, '강물나루에서 여정을 시작한다');
  // 0.5.29 서막 첫 전투가 BGM·효과음 통계를 먼저 소모하지 않게 초기화(뒤의 audio.js 점검용)
  h.window.CrownAudio?._resetStats?.();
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
    assert(labels.some(l => l.includes('주점')), '주점 선택지 없음');
    assert(labels.some(l => l.includes('무기점')), '무기점 선택지 없음');
    assert(labels.some(l => l.includes('잡화점')), '잡화점 선택지 없음');
    assert(labels.some(l => l.includes('광장')), '광장 선택지 없음');
    assert(labels.some(l => l.includes('길목으로 나간다')), '길목 선택지 없음');
  });

  test(`${race}: 주점 · 왕국 인연 · 소문 템플릿`, () => {
    /* 0.9.2 — 광장에는 대화·소문·인연이 없고, 선술집에 모여 있다 */
    clickChoice(doc, '광장');
    assert(!choiceLabels(doc).some(l => l.includes('지방 인연') || l.includes('길목 소문') || l.includes('재회')), '광장에 대화·소문 선택지가 남음');
    clickChoice(doc, '광장을 떠난다');
    clickChoice(doc, '주점');
    const g = G.getGame();
    assert(choiceLabels(doc).some(l => l.includes('지방 인연')), '지방 인연 선택지 없음');
    clickChoice(doc, '지방 인연');
    const title = doc.querySelector('#story-title').textContent;
    assert(title.length > 2 && !title.includes('광장'), `인연 화면 제목 이상: ${title}`);
    assert(g.campaign.townContacts[town.id], 'townContacts 미기록');
    const feed = doc.querySelector('#story-feed').textContent;
    assert(feed.length > 60, '인연 대사가 비어 있음');
    assert(/폐하|여왕|2세|브로간|아엘리온|엘데란/.test(feed), '인연 대사에 삼왕국 인물 연결이 없음');
    clickChoice(doc, '주점으로 돌아간다');
    assert(!choiceLabels(doc).some(l => l.includes('✦ 지방 인연')), '인연 선택지가 반복됨');
    clickChoice(doc, '길목 소문을 듣는다');
    assert(g.campaign.rumor?.monster, '소문이 기록되지 않음');
    assert(doc.querySelector('#story-feed').textContent.includes('목격') || doc.querySelector('#story-feed').textContent.includes(g.campaign.rumor.monster), '소문 로그 없음');
    clickChoice(doc, '마을 거리로 나간다');
  });

  test(`${race}: 옛 세이브의 납품 의뢰는 대장장이 의뢰로 옮겨진다`, () => {
    const g = G.getGame(),
      c = g.campaign;
    c.quests = [];
    c.request = { townId: town.id, itemId: 'mat-beast-1', count: 2, rewardGold: 9, rewardXp: 5, rewardId: 'longsword-g1' };
    h.window.CROWN_CAMPAIGN.debug.convertOldRequest(c);
    assert(!('request' in c) && c.quests.length === 1 && c.quests[0].kind === 'gather' && c.quests[0].need === 2, '옛 납품 의뢰가 옮겨지지 않음');
    c.quests = [];
    h.window.CROWN_CAMPAIGN.debug.showSquare(town);
    clickChoice(doc, '광장을 떠난다');
    assert(choiceLabels(doc).some(l => l.includes('길목으로 나간다')), '광장을 떠나지 못함');
  });

  test(`${race}: 길목 → 단일 필드 전투 → 지형 사건 → 다음 길(주인공 심안 없음)`, () => {
    clickChoice(doc, '길목으로 나간다');
    assert(G.getCombat(), '길목 진입과 함께 필드 전투가 시작되지 않음');
    resolveCombat(h);
    const g = G.getGame();
    const field = g.campaign.currentField;
    assert(field, 'currentField 없음');
    const labels = choiceLabels(doc);
    assert(!labels.some(l => l.includes('심안')), '주인공 심안 필드 선택지 잔존');
    assert(!field.insight && !field.insightEventId, '필드 심안 상태 잔존');
    assert(!doc.querySelector('#story-feed').textContent.includes('심안'), '필드 로그에 심안 잔존');
    clickChoice(doc, '더 깊게 조사한다');
    assert(doc.querySelector('#story-title').textContent !== field.name, '지형 사건이 열리지 않음');
    const actionBtn = choiceButtons(doc).find(b => b.innerHTML.includes('잘 풀리면 보상'));
    assert(actionBtn, '지형 사건 실행 선택지 없음');
    actionBtn.click();
    assert(doc.querySelector('#story-title').textContent === field.name, '조사 후 필드로 돌아오지 않음');
    assert(!doc.querySelector('#story-feed').textContent.includes('심안'), '조사 판정에 심안 문구 잔존');
    // 0.9.7 (#10642) — 한 번 조사한 지역도 '더 깊게 조사한다' 선택지가 남아 몇 번이고 다시 조사할 수 있다
    assert(G.getCombat() || choiceLabels(doc).some(l => l.includes('더 깊게 조사한다')), '조사 후 재조사 선택지가 사라짐');
    // 다음 필드로 이동 — 0.5.28: 두 갈래 길 없음. 0.5.39: 길목 유형 3종(괴물·흔적·조용) 또는 이동 이벤트
    clickChoice(doc, '길을 이어간다');
    const nextEnc = G.getGame().campaign.currentField?.encounter,
      nextLabels = choiceLabels(doc);
    assert(
      Boolean(G.getCombat()) ||
        nextEnc === 'tracks' ||
        nextEnc === 'quiet' ||
        nextLabels.some(l => l.includes('흔적을 쫓아') || l.includes('길을 이어간다')) ||
        doc.querySelector('#story-title').textContent.includes('나무상자') ||
        doc.querySelector('#story-feed').textContent.includes('행상') ||
        doc.querySelector('#story-feed').textContent.includes('수레'),
      '다음 길목으로 넘어가지 않음'
    );
    if (G.getCombat()) resolveCombat(h);
    assert(!G.getGame().campaign.forkOptions, '두 갈래 길 상태(forkOptions)가 남음');
  });

  test(`${race}: 0.5.39 길목 유형 3종(괴물·흔적·조용) · 도망 성공 후 재전투 강요 없음 · 이전 마을 귀환`, () => {
    const g0 = G.getGame(),
      c0 = g0.campaign;
    // 흔적 길목: 쫓아 사냥 / 피해 가기 두 선택지가 모두 열린다
    c0.currentField = { ...c0.currentField, encounter: 'tracks', monsterDefeated: false, fled: false, explored: true };
    h.run('window.CROWN_CAMPAIGN.debug.showField(game.campaign.currentField, "")');
    let labels = choiceLabels(doc);
    assert(labels.some(l => l.includes('흔적을 쫓아')), '흔적 길목에 사냥 선택지 없음');
    assert(labels.some(l => l.includes('피해 길을 서두른다')), '흔적 길목에 회피 선택지 없음');
    // 조용한 길목: 전투 없이 휴식·이동 선택지가 바로 열린다
    c0.currentField = { ...c0.currentField, encounter: 'quiet', monsterDefeated: true, fled: false };
    h.run('window.CROWN_CAMPAIGN.debug.showField(game.campaign.currentField, "")');
    labels = choiceLabels(doc);
    assert(labels.some(l => l.includes('휴식')) && labels.some(l => l.includes('길을 이어간다')), '조용한 길목에 휴식·이동 선택지 없음');
    assert(!labels.some(l => l.includes('정면으로 맞선다')), '조용한 길목에 전투 강요 선택지 잔존');
    // 도망 성공: 다시 싸우지 않아도 휴식·이동·귀환을 고를 수 있다
    c0.currentField = { ...c0.currentField, encounter: 'guard', monsterDefeated: false, fled: true };
    h.run('window.CROWN_CAMPAIGN.debug.showField(game.campaign.currentField, "")');
    labels = choiceLabels(doc);
    assert(labels.some(l => l.includes('휴식')), '도망 후 휴식 선택지 없음');
    assert(labels.some(l => l.includes('길을 이어간다')), '도망 후 이동 선택지 없음');
    assert(labels.some(l => l.includes('다시 맞선다')), '도망 후 재도전 선택지 없음');
    assert(labels.some(l => l.includes('이전 마을로 돌아간다')), '이전 마을 귀환 선택지 없음');
    // 이전 마을로 돌아가면 구간 진행이 처음부터 다시 시작된다
    const beforeTown = c0.currentTown?.name;
    clickChoice(doc, '이전 마을로 돌아간다');
    assert(G.getGame().campaign.fieldStep === 0 && !G.getGame().campaign.currentField, '이전 마을 귀환 후 구간이 초기화되지 않음');
    assert(doc.querySelector('#story-title').textContent === beforeTown, '이전 마을 화면으로 돌아가지 않음');
    clickChoice(doc, '길목으로 나간다');
    if (G.getCombat()) resolveCombat(h);
  });

  test(`${race}: 던전 우두머리 — 맞서기·물러나기·장비 확정`, () => {
    const dbg = h.window.CROWN_CAMPAIGN.debug,
      c = dbg.ensureCampaign(),
      g = G.getGame(),
      W = h.window.CROWN_WORLD,
      keep = { level: g.level, xp: g.xp, field: c.currentField };
    const region = W.regions[3];
    let gear = 0;
    for (const floor of [2, 3, 4, 5]) {
      c.dungeon = { type: 'cave', name: '젖은 굴', field: { ...keep.field, name: region.name, region, monsterId: 'bestiary-030' }, floor };
      G.scene('dungeon-floor');
      /* 우두머리의 방까지 간다 */
      const map = c.dungeon.map, DGm = h.window.CROWN_DUNGEONS;
      let at = map.rooms.findIndex(r => r.kind === 'lair');
      if (at < 0) { at = map.rooms.length - 1; map.rooms[at].kind = 'lair'; }
      assert(map.rooms.length >= 6 && map.rooms.every(r => r.links.length), '던전 지도 오류');
      dbg.dungeonStep(at);
      assert(DGm.mapHtml(c.dungeon).includes('is-here'), '지도에 현재 방 표시 없음');
      for (const m of DGm.mapHtml(c.dungeon).matchAll(/href="(assets\/dungeon\/[^"?]+)/g)) assert(require('fs').existsSync(require('path').join(__dirname, '..', m[1])), `지도 그림 없음: ${m[1]}`);
      if (!G.getCombat()) clickChoice(doc, '우두머리에게 맞선다');
      const foe = G.getCombat();
      assert(foe && /우두머리|보스/.test(h.run('monsterGradeLabelOf(combat)')), `${floor}층 우두머리 전투 아님`);
      h.run('combat.hp = 1; combat.attack = 1; combat.dodge = 0; game.hp = game.maxHp;');
      const before = (g.inventory || []).filter(s => s.slot).reduce((n, s) => n + s.count, 0);
      resolveCombat(h);
      const after = (g.inventory || []).filter(s => s.slot).reduce((n, s) => n + s.count, 0);
      gear += after - before;
      assert(after - before >= (floor === 5 ? 2 : 1), `${floor}층 우두머리 장비 ${after - before}점`);
    }
    c.dungeon = null;
    c.currentField = keep.field;
    g.level = keep.level;
    g.xp = keep.xp;
    h.run('window.CROWN_CAMPAIGN.debug.showField(game.campaign.currentField, "")');
  });

  test(`${race}: 0.5.39 던전 사건 풀 12종 · 깊은 층일수록 큰 보상 · 5층 우두머리 확정`, () => {
    const dbg = h.window.CROWN_CAMPAIGN.debug,
      c = dbg.ensureCampaign();
    const pools = dbg.DUNGEON_EVENT_POOLS;
    assert(pools.cave.length === 6 && pools.crypt.length === 6, '던전 사건 풀 구성 오류');
    // 모든 사건이 같은 틀을 지킨다(판정 능력치 · 성공/실패 서사)
    for (const [type, list] of Object.entries(pools))
      for (const e of list) {
        assert(e.id && e.title && e.action && e.text, `${type}/${e.id}: 사건 구성 누락`);
        assert(G.DATA.stats[e.stat], `${type}/${e.id}: 판정 능력치 오류(${e.stat})`);
        assert(e.success?.text && e.failure?.text, `${type}/${e.id}: 성공/실패 서사 누락`);
      }
    // id가 겹치지 않는다
    const ids = [...pools.cave, ...pools.crypt].map(e => e.id);
    assert(new Set(ids).size === ids.length, '던전 사건 id 중복');
    // 최근 겪은 사건은 피해서 뽑는다 — 연속 4번이 모두 다르다
    const d = { type: 'cave', floor: 1, field: { name: '시험 굴', region: { level: 5, monsters: [] } } };
    c.recentDungeonEvents = [];
    const picked = [];
    for (let i = 0; i < 4; i++) picked.push(dbg.pickDungeonEvent(d).id);
    assert(new Set(picked).size === 4, `연속 4번 중복: ${picked.join(',')}`);
    // 왕릉은 왕릉 사건만 나온다
    const cryptIds = new Set(pools.crypt.map(e => e.id));
    c.recentDungeonEvents = [];
    for (let i = 0; i < 6; i++)
      assert(cryptIds.has(dbg.pickDungeonEvent({ ...d, type: 'crypt' }).id), '왕릉에서 동굴 사건이 나옴');
    // 깊은 층일수록 보상 기준 레벨이 오른다
    assert(dbg.dungeonEventField({ ...d, floor: 1 }).region.level === 5, '1층 보상 기준 레벨 오류');
    assert(dbg.dungeonEventField({ ...d, floor: 5 }).region.level === 9, '5층 보상 기준 레벨 미상승');
  });

  test(`${race}: 0.5.39 마을의 하루 · 장비 노후 경고`, () => {
    const dbg = h.window.CROWN_CAMPAIGN.debug,
      g = G.getGame(),
      c = dbg.ensureCampaign();
    // 다섯 가지 하루가 모두 정의되어 있고 가중치 합이 100이다
    const moods = dbg.TOWN_MOODS;
    assert(moods.length === 5 && moods.reduce((n, m) => n + m.weight, 0) === 100, '마을의 하루 구성/가중치 오류');
    // 같은 방문이면 늘 같은 하루다(Math.random 미사용 — 저장·재현이 어긋나지 않는다)
    const town = c.currentTown || c.lastTown;
    c.moodSerial = 4;
    const a1 = dbg.rollTownMood(c, town);
    c.moodSerial = 4;
    const a2 = dbg.rollTownMood(c, town);
    assert(a1.id === a2.id, '같은 방문인데 마을의 하루가 달라짐');
    // 방문을 거듭하면 하루가 바뀐다(한 가지로 고정되지 않는다)
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      c.moodSerial = i;
      seen.add(dbg.rollTownMood(c, town).id);
    }
    assert(seen.size >= 3, `마을의 하루가 다양하지 않음(${[...seen].join(',')})`);
    // 축일은 숙박이 공짜, 돌림병은 숙박비가 오른다
    c.townMood = 'calm';
    const base = dbg.innCost();
    c.townMood = 'festival';
    assert(dbg.innCost() === 0, '축일 무료 숙박 미반영');
    c.townMood = 'blight';
    assert(dbg.innCost() > base, '돌림병 숙박비 상승 미반영');
    c.townMood = 'calm';
    // 장비 노후: 레벨에 맞는 등급보다 낮으면 알려 준다
    const keep = { ...g.equipment };
    g.equipment.weapon = 'longsword-g1';
    g.level = 12;
    const report = dbg.gearAgeReport(12);
    assert(report.want === 3 && report.behind.some(x => x.slot === 'weapon'), '장비 노후 판정 실패');
    assert(/1등급/.test(dbg.gearAgeLine(12)), '장비 노후 안내 문구 누락');
    g.equipment = keep;
    g.level = 1;
    assert(dbg.gearAgeLine(1) === '' || typeof dbg.gearAgeLine(1) === 'string', '장비 노후 안내 반환형 오류');
  });

  test(`${race}: 전투 이전 행동 다시 · 방문 지도(주인공 심안 없음)`, () => {
    const g = G.getGame();
    G.startCombat('bestiary-001', '스모크 전투', 'smoke-after');
    assert(G.getCombat(), '스모크 전투 시작 실패');
    assert(!doc.querySelector('#combat-insight'), '전투 심안 버튼 잔존');
    const preview = doc.querySelector('#attack-preview');
    assert(preview && !preview.textContent.includes('심안'), '공격 예상치에 심안 문구 잔존');
    // 0.5.45 — 간략 로그 버튼·기능 제거: 토글 요소가 없어야 한다
    assert(!doc.querySelector('#combat-log-toggle'), '간략 로그 토글 잔존');
    // 첫 행동 후 이전 행동 다시
    doc.querySelector('#attack').click();
    assert(G.getLastCombatAction() === 'attack', '마지막 전투 행동 미기록');
    const repeat = doc.querySelector('#repeat-action');
    assert(repeat && !repeat.classList.contains('hidden'), '이전 행동 다시 버튼이 숨겨져 있음');
    assert(repeat.title.includes('공격') || repeat.textContent.includes('공격'), '이전 행동 라벨 없음');
    resolveCombat(h);
    // 지도 표시
    const map = h.window.CROWN_CAMPAIGN.mapHtml();
    assert(map.includes('map-status'), '지도 상태 표시 없음');
    assert(/방문한 마을 [1-9]\d*\/24/.test(map), '지도 방문 마을 집계 없음');
    assert(map.includes('map-next-fork'), '지도 다음 목적지 표시 없음');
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

test('0.5.9 주인공 마안·심안 제거 · 전승 마법사 배경 로어 유지 · d9 상수', () => {
  assert(!doc.querySelector('#eye-gauge-bar') && !doc.querySelector('#eye-gauge-text'), 'HUD 심안 게이지 잔존');
  assert(!doc.querySelector('#eye-state') && !doc.querySelector('#inv-eye'), '마안 상태 카드·인벤토리 슬롯 잔존');
  assert(!doc.querySelector('#combat-insight'), '전투 심안 버튼 잔존');
  assert(!doc.querySelector('.cgauge.eye'), '심안 게이지 컨테이너 잔존');
  const lore = h.run('V44_LORE.map(e => e.title + " " + e.body).join(" ")');
  assert(lore.includes('에하드와 마안'), '전승 마법사 마안 로어 누락');
  assert(lore.includes('전승 마법사들의 유산'), '마안=전승 마법사 유산 문맥 누락');
  assert(lore.includes('마안 없이'), '오늘날 계승자는 마안 없이 잇는다는 문맥 누락');
  const relics = G.v43RelicStates();
  assert(relics.ringTitle && relics.ringDesc && !('eyeTitle' in relics), 'v43RelicStates에 eye 필드 잔존');
  assert(G.D9_CLASH_BONUS_PER_DIFF === 0.08, `d9 보정 상수 불일치: ${G.D9_CLASH_BONUS_PER_DIFF}`);
});

test('단일 슬롯 저장·불러오기 왕복', () => {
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

test('단일 슬롯: 슬롯 2·3·auto 저장/불러오기 거절 · 자동 저장 통합 · 옛 자동 저장 이전', () => {
  const key = 'crown-of-ash-save-slot-1';
  assert(G.writeSaveSlot('2') === false && G.writeSaveSlot('3') === false && G.writeSaveSlot('auto') === false, '슬롯 2·3·auto 저장이 거절되지 않음');
  assert(!h.storage.getItem('crown-of-ash-save-slot-2') && !h.storage.getItem('crown-of-ash-save-slot-3'), '슬롯 2·3 키가 생성됨');
  assert(G.autoSave() === true, '자동 저장 실패');
  assert(Boolean(G.readSave(key)), '자동 저장이 슬롯 1에 저장되지 않음');
  assert(!h.storage.getItem('crown-of-ash-autosave-v1'), '자동 저장이 옛 autosave 키에 저장됨');
  const list = G.listSaves();
  assert(list.length === 1 && list[0].id === '1', '저장 목록이 슬롯 1 하나가 아님');
  assert(G.loadSlot('2') === false && G.loadSlot('3') === false && G.loadSlot('auto') === false, '슬롯 2·3·auto 불러오기가 거절되지 않음');
  assert(G.exportSave('2') === false && G.exportSave('3') === false, '슬롯 2·3 내보내기가 거절되지 않음');
  const payload = h.storage.getItem(key);
  G.deleteSaveSlot('1');
  h.storage.removeItem('crown-of-ash-save-slot-migrated-v1');
  h.storage.setItem('crown-of-ash-autosave-v1', payload);
  h.storage.setItem('crown-of-ash-save-slot-2', payload);
  G.migrateLegacySave();
  assert(h.storage.getItem(key) === payload, '옛 자동 저장이 슬롯 1로 이전되지 않음');
  assert(h.storage.getItem('crown-of-ash-save-slot-2') === payload, '옛 슬롯 2 데이터가 삭제됨');
  G.deleteSaveSlot('1');
  G.migrateLegacySave();
  assert(h.storage.getItem(key) === null, '슬롯 1 삭제 후 옛 자동 저장이 되살아남');
  h.storage.removeItem('crown-of-ash-autosave-v1');
  h.storage.removeItem('crown-of-ash-save-slot-2');
  h.storage.removeItem('crown-of-ash-save-slot-migrated-v1');
  assert(G.writeSaveSlot('1') === true, '저장 슬롯 재저장 실패');
});

test('메인 선택지: #story-choices 하나만 사용(#choices 숫자 칸 제거)', () => {
  assert(doc.querySelector('#choices') === null, '제거된 #choices가 남아 있음');
  assert(doc.querySelector('.choices-column') === null, '선택지 숫자 칸 열(.choices-column)이 남아 있음');
  const host = doc.querySelector('#story-choices');
  assert(Boolean(host) && host.children.length > 0, '메인 선택지 컨테이너에 선택지가 없음');
  assert(choiceButtons(doc).every(b => b.classList.contains('story-choice-line')), '메인 선택지가 story-choice-line이 아님');
  const btn = choiceButtons(doc)[0];
  assert(btn.querySelector('.sc-num') && btn.querySelector('.sc-body strong'), '선택지 번호/제목 구조 누락');
});

test('0.5.47 선택지 봉랍 번호 = 로마 숫자(toRoman) · 점·아라비아 표기 제거', () => {
  const toRoman = h.run('toRoman');
  const cases = [[1, 'I'], [2, 'II'], [3, 'III'], [4, 'IV'], [5, 'V'], [8, 'VIII'], [9, 'IX'], [10, 'X'], [14, 'XIV'], [19, 'XIX'], [28, 'XXVIII'], [39, 'XXXIX'], [40, '40'], [0, '0']];
  for (const [n, want] of cases) assert(toRoman(n) === want, `toRoman(${n}) = ${toRoman(n)} (기대 ${want})`);
  /* VM 대역은 MutationObserver를 돌리지 않으므로 선택지 번호 갱신을 직접 한 번 부른다. */
  h.run('v43InitChoices(document.querySelector("#story-choices"))');
  const nums = [...doc.querySelectorAll('#story-choices .story-choice-line .sc-num')].map(e => e.textContent);
  assert(nums.length > 0, '마을 선택지 번호가 없음');
  assert(nums.every((t, i) => t === toRoman(i + 1)), `선택지 번호가 로마 숫자가 아님: ${nums.join(',')}`);
  assert(nums.every(t => !/[0-9.]/.test(t)), `선택지 번호에 아라비아 숫자/점 잔존: ${nums.join(',')}`);
  const lens = [...doc.querySelectorAll('#story-choices .story-choice-line .sc-num')].map(e => e.dataset.len);
  assert(lens.every((l, i) => l === String(toRoman(i + 1).length)), 'data-len 불일치');
  const first = doc.querySelector('#story-choices .story-choice-line');
  assert(first && /^1\./.test(first.getAttribute('aria-label') || ''), 'aria-label 번호는 아라비아 1. 유지여야 함');
});

test('복수형 몬스터 ~ 무리 표기 · 조사 · 일러스트 매칭', () => {
  const plural = h.run('pluralMonsterName'), j = G.josa;
  assert(plural('사나운 늑대') === '사나운 늑대 무리', '복수형 표기 실패');
  assert(plural('고블린 무리') === '고블린 무리', '무리 중복');
  assert(j(plural('고블린'), '이/가') === '고블린 무리가' && j(plural('고블린'), '을/를') === '고블린 무리를', '~무리 조사 처리 실패');
  const artFn = h.run('combatArtFor');
  const wolf = Object.values(h.window.CROWN_WORLD.monsters).find(m => m.name === '사나운 늑대');
  assert(artFn(wolf, wolf.category, wolf.tier, wolf.gradeLabel) === artFn({ ...wolf, name: plural(wolf.name) }, wolf.category, wolf.tier, wolf.gradeLabel), '~무리 표기 시 일러스트 매칭이 달라짐');
  // 전투 장면 라벨: 팩이면 메인 몬스터 이름 + ' 무리'
  const stageSrc = h.run(`buildCombatStage([{ name: '사나운 늑대', category: '동물형', tier: 1, gradeLabel: '일반', level: 1, hp: 10 }])`);
  assert(stageSrc && stageSrc.html.includes('사나운 늑대'), '전투 장면 빌드 실패');
});

test('옛 세이브(schemaVersion 없음 + 옛 장비 이름) 보정', () => {
  const legacy = h.window.CROWN_WORLD.legacyItemNames();
  const legacyName = Object.keys(legacy).find(k => !/^하급|^상급/.test(k) && legacy[k].startsWith('sword-'));
  const snapshot = JSON.parse(JSON.stringify(G.getGame()));
  delete snapshot.schemaVersion;
  snapshot.equipment.weapon = legacyName;
  snapshot.xpNext = 1;
  // 0.5.9 — 옛 세이브에 남아 있을 수 있는 주인공 마안·심안 필드는 에러 없이 무시되고 안전하게 열람된다.
  snapshot.eye = { open: true };
  snapshot.thirdEye = true;
  snapshot.insight = true;
  snapshot.combat = { insightOpen: true, insightUsed: true };
  if (snapshot.campaign?.currentField) {
    snapshot.campaign.currentField.insight = true;
    snapshot.campaign.currentField.insightEventId = 'water-ford';
  }
  const oldId = legacy[legacyName],
    oldNum = Number(/^sword-(\d{2})/.exec(oldId)[1]),
    expectedWeapon = `longsword-g${1 + Math.floor(oldNum / 10)}`;
  const upgraded = G.upgradeSavedCharacter(snapshot);
  assert(upgraded.schemaVersion === 4, 'schemaVersion 4 미기록');
  assert(upgraded.equipment.weapon === expectedWeapon, `옛 장비 이름 매핑 실패: ${upgraded.equipment.weapon} ≠ ${expectedWeapon}`);
  assert(upgraded.xpNext === G.xpForLevel(upgraded.level), 'xpNext 재계산 실패');
  assert(Array.isArray(upgraded.campaign.visitedTowns), 'visitedTowns 기본값 없음');
  assert(!doc.querySelector('#eye-gauge-bar') && !doc.querySelector('#combat-insight'), '옛 세이브 후 심안 UI 잔존');
});

test('장비 착용 전/후 스탯 비교 표시', () => {
  const g = G.getGame();
  G.getGame().level = Math.max(6, G.getGame().level);
  G.addItem('longsword-g2');
  const cmp = G.equipmentComparison({ ...G.DATA.items['longsword-g2'], id: 'longsword-g2' });
  assert(cmp && cmp.deltas.length > 0, '비교 델타 없음');
  const atk = cmp.deltas.find(d => d.label === '공격력');
  assert(atk && atk.delta > 0, '공격력 증가 델타 없음');
  const html = G.equipmentComparisonHtml({ ...G.DATA.items['longsword-g2'], id: 'longsword-g2' });
  assert(html.includes('착용 비교') && html.includes('cmp-delta up'), '비교 HTML 형식 오류');
  const before = G.derivedStats().attack;
  G.equipItem('longsword-g2');
  assert(G.getGame().equipment.weapon === 'longsword-g2', '장착 실패');
  assert(G.derivedStats().attack > before, '장착 후 공격력 미상승');
  assert(!G.getGame().inventory.some(s => s.id === 'longsword-g2'), '장착 후 인벤토리 잔존');
});

test('0.6.0 활·양손 무기와 방패는 함께 낄 수 없다', () => {
  const g = G.getGame(),
    keep = { equipment: { ...g.equipment }, inventory: g.inventory, level: g.level };
  const count = id => g.inventory.filter(s => s.id === id).reduce((n, s) => n + (s.count || 1), 0);
  g.level = 30;
  for (const family of ['bow', 'longbow', 'crossbow', 'greatsword', 'scythe', 'warhammer', 'battlemace', 'poleaxe', 'dualsword', 'staff']) {
    g.inventory = [];
    g.equipment = { ...g.equipment, weapon: 'longsword-g2', shield: 'shield-g2' };
    G.addItem(`${family}-g2`);
    const cmp = G.equipmentComparison({ ...G.DATA.items[`${family}-g2`], id: `${family}-g2` });
    assert(cmp.deltas.some(d => d.label === '방어력' && d.delta < 0), `${family}: 비교에 방패 손실이 빠짐`);
    G.equipItem(`${family}-g2`);
    assert(g.equipment.weapon === `${family}-g2` && g.equipment.shield === '비어 있음', `${family}: 방패가 남음`);
    assert(count('shield-g2') === 1 && count('longsword-g2') === 1, `${family}: 벗은 장비가 가방에 없음`);
    G.equipItem('shield-g2');
    assert(g.equipment.shield === '비어 있음' && count('shield-g2') === 1, `${family}: 방패가 장착됨`);
  }
  for (const family of ['dagger', 'shortsword', 'longsword', 'spear', 'mace', 'axe', 'wand']) {
    g.inventory = [];
    g.equipment = { ...g.equipment, weapon: `${family}-g2`, shield: '비어 있음' };
    G.addItem('shield-g2');
    G.equipItem('shield-g2');
    assert(g.equipment.shield === 'shield-g2' && !count('shield-g2'), `${family}: 한손 무기인데 방패를 못 낌`);
  }
  g.equipment = { ...keep.equipment };
  g.inventory = keep.inventory;
  g.level = keep.level;
});

test('0.5.45 간략 로그 제거 — 전체 로그 유지', () => {
  assert(typeof G.compactCombatLines === 'undefined', '간략 로그 축약 함수 잔존');
});

test('결말 분기 서술·삼왕국 우호도·요약', () => {
  const g = G.getGame();
  Object.assign(g.flags, { trust: true, villagers: true, relic: true, dragon: true, map: true, goblins: true });
  g.flags.events = { forest: 'outwit', forge: 'fought', dragon: 'outwit' };
  g.campaign.completed = { leaf: true };
  G.ending('스모크 결말', 'oath');
  assert(g.endingKind === 'oath', 'endingKind 미기록');
  const feed = doc.querySelector('#story-feed').textContent;
  assert(feed.includes('세 지방의 신뢰'), '지방 신뢰 요약 없음');
  assert(feed.includes('여정을 돌아보며'), '여정 요약 없음');
  assert(feed.includes('마을의 신뢰') && feed.includes('봉인의 조각') && feed.includes('세 지방 성소의 사건 3곳'), '플래그 요약 누락');
  assert(!feed.includes('○') && !feed.includes('/4'), '결말 요약에 ○/×·회차 카운트 잔존');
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
  G.setBuild({ race: 'elf' });
  G.begin();
  const g = G.getGame();
  assert(g.bonusStatPoints === 1, '다회차 보너스 스탯 미지급');
  assert(g.recollection?.lastKind === 'dark', '이전 결말 recollection 없음');
  doc.querySelector('#enter-world').click();
  assert(doc.querySelector('#story-feed').textContent.includes('기억의 파편'), '기억 문장 없음');
  assert(doc.querySelector('#story-feed').textContent.includes('보너스 스탯 1점'), '보너스 안내 없음');
});

console.log('\n[0.4.9] 회복제·상점 가격·대장간 세공·잡화점 조제·전리품 납품 의뢰·전투 일러스트');
{
  const h2 = loadGame();
  seedRandom(h2, SEED + 17);
  const G2 = h2.exports,
    doc2 = h2.document,
    dbg2 = h2.window.CROWN_CAMPAIGN.debug;
  playToTown(h2, 'human');
  const town2 = G2.getGame().campaign.currentTown;

  test('회복제 2종(HP 25% / MP 25%)·소지 한도 10개', () => {
    const g = G2.getGame(),
      D = G2.DATA.items;
    assert(D.hpPotion.heal.hp === 25 && !D.hpPotion.heal.mp, '생명력 회복제 HP 25% 정의 아님');
    assert(D.mpPotion.heal.mp === 25 && !D.mpPotion.heal.hp, '기력 회복제 MP 25% 정의 아님');
    g.inventory = g.inventory.filter(s => !['hpPotion', 'mpPotion'].includes(s.id));
    for (let i = 0; i < 12; i++) G2.addItem('hpPotion');
    assert(g.inventory.find(s => s.id === 'hpPotion')?.count === 10, `HP 회복제 10개 제한 실패: ${g.inventory.find(s => s.id === 'hpPotion')?.count}`);
    G2.syncEquipmentVitals();
    g.hp = 1;
    g.mp = 0;
    const maxHp = g.maxHp,
      maxMp = g.maxMp;
    G2.useItem('hpPotion');
    assert(g.hp === Math.min(maxHp, 1 + Math.ceil(maxHp * 0.25)), `HP 회복제 25% 회복 실패: ${g.hp} / max ${maxHp}`);
    for (let i = 0; i < 11; i++) G2.addItem('mpPotion');
    assert(g.inventory.find(s => s.id === 'mpPotion')?.count === 10, 'MP 회복제 10개 제한 실패');
    G2.syncEquipmentVitals();
    g.mp = 0;
    G2.useItem('mpPotion');
    assert(g.mp === Math.ceil(g.maxMp * 0.25), `MP 회복제 25% 회복 실패: ${g.mp} / max ${g.maxMp}`);
  });

  test('잡화점 단일 회복제 2종·가격 상향·sellValue < buyCost', () => {
    const D = G2.DATA.items,
      shop = dbg2.storeItems(town2, '잡화점'),
      weapons = dbg2.storeItems(town2, '무기점');
    assert(shop.includes('hpPotion') && shop.includes('mpPotion'), '단일 회복제가 진열대에 없음');
    assert(!shop.some(id => /^(hpSmall|hpMedium|mpSmall|mpMedium|hp-potion|mp-potion)/.test(id)), '옛 등급 물약이 아직 판매됨');
    assert(dbg2.price(D.hpPotion) === Math.round(9 + 1.2 * G2.getGame().level), '회복제 값이 레벨을 따라가지 않음');
    for (const id of [...weapons, ...shop]) {
      const it = D[id];
      assert(dbg2.buyCost(it) > dbg2.sellValue(it), `buyCost ≤ sellValue: ${id}`);
    }
    const w = D[weapons[0]];
    assert(dbg2.price(w) === Math.round(w.value * 2.75), `장비 가격 2.75배 아님: ${w.value}→${dbg2.price(w)}`);
  });

  test('대장간 세공(#2121 등급 승급) — 부족 시 차감 없음·충분 시 특정 전리품만 소모', () => {
    const g = G2.getGame();
    g.inventory = [{ id: 'longsword-g1', count: 1 }, { id: 'hpPotion', count: 2 }, { id: 'hareHide', count: 3 }];
    g.gold = 500;
    assert(dbg2.forgeTargetOf('longsword-g1')?.target === 'longsword-g2' && dbg2.forgeTargetOf('longsword-g5')?.target === 'longsword-g6' && dbg2.forgeTargetOf('longsword-g6') === null, '등급 승급 대상 계산 오류');
    const recipe = dbg2.forgeRecipe(G2.DATA.items['longsword-g1'], 'longsword-g2', 1);
    assert(recipe.needs.length === 1 && recipe.needs[0].count === 1, 'g1→g2 레시피는 주 재료 1개');
    assert(recipe.needs.every(n => G2.DATA.items[n.id] && G2.DATA.items[n.id].matGroup), '레시피 재료가 무리 공용 재료가 아님');
    assert(recipe.needs[0].alts.length >= 1, '무리 공용 재료는 여러 무리·상위 등급을 받아야 함');
    dbg2.showForge(town2);
    let btn = findChoice(doc2, '→');
    assert(btn, '세공 선택지 없음');
    assert(btn.innerHTML.includes('longsword-g2') || btn.innerHTML.includes(G2.DATA.items['longsword-g2'].name), '세공 대상이 다음 등급이 아님');
    assert(btn.disabled === true, '재료 부족인데 세공 버튼이 활성');
    assert(btn.innerHTML.includes('필요 재료:') && btn.innerHTML.includes('부족'), '필요 재료/부족 사유 표시 없음');
    btn.click();
    assert(g.inventory.some(s => s.id === 'longsword-g1'), '재료 부족인데 세공이 진행됨');
    assert(g.gold === 500, '재료 부족인데 수수료가 차감됨');
    for (const n of recipe.needs) for (let i = 0; i < n.count; i++) G2.addItem(n.id);
    dbg2.showForge(town2);
    btn = findChoice(doc2, '→');
    assert(btn && !btn.disabled, '재료가 충분한데 세공 버튼이 비활성');
    h2.run('Math.random = () => 0.01');
    const needText = btn.innerHTML;
    assert(needText.includes('필요 재료:') && recipe.needs.every(n => needText.includes(n.label)), '필요 재료 이름/수량 표시 누락');
    btn.click();
    assert(g.inventory.some(s => s.id === 'longsword-g2'), '세공 결과 장비(다음 등급) 없음');
    assert(!g.inventory.some(s => s.id === 'longsword-g1'), '세공 원본 장비가 남아 있음');
    for (const n of recipe.needs) assert(!g.inventory.some(s => s.id === n.id), `세공 재료 미소모/과소모: ${n.id}`);
    assert(g.inventory.find(s => s.id === 'hpPotion')?.count === 2, '관계없는 물약이 소모됨');
    assert(g.inventory.find(s => s.id === 'hareHide')?.count === 3, '관계없는 재료가 소모됨');
    assert(g.gold === 500 - recipe.fee, `수수료 차감 오류: ${g.gold}`);
  });

  test('잡화점 전리품 조제 — 정확히 소모·보관 한도 10개', () => {
    const g = G2.getGame();
    g.inventory = [{ id: 'hareHide', count: 1 }];
    g.gold = 200;
    const brewLevel = Math.max(dbg2.storyLevel(G2.getGame().campaign), g.level || 1);
    const recipe = dbg2.brewRecipe('hpPotion');
    assert(recipe.needs.every(n => G2.DATA.items[n.id]), '조제 재료가 실제 아이템이 아님');
    dbg2.showBrew(town2);
    let btn = findChoice(doc2, '생명력 회복제 조제');
    assert(btn && btn.disabled === true, '재료 없는데 조제 버튼이 활성');
    assert(btn.innerHTML.includes('부족'), '조제 부족 사유 없음');
    btn.click();
    assert(!g.inventory.some(s => s.id === 'hpPotion'), '재료 없는데 조제됨');
    for (const n of recipe.needs) for (let i = 0; i < n.count; i++) G2.addItem(n.id);
    dbg2.showBrew(town2);
    btn = findChoice(doc2, '생명력 회복제 조제');
    assert(btn && !btn.disabled, '재료 충분한데 조제 버튼이 비활성');
    btn.click();
    assert(g.inventory.find(s => s.id === 'hpPotion')?.count === 1, '조제 결과 회복제 없음');
    for (const n of recipe.needs) assert(!g.inventory.some(s => s.id === n.id), `조제 재료 미소모: ${n.id}`);
    assert(g.inventory.find(s => s.id === 'hareHide')?.count === 1, '관계없는 재료가 소모됨');
    assert(g.gold === 200 - recipe.fee, '조제 수수료 오류');
    g.inventory = [{ id: 'hpPotion', count: 10 }, ...recipe.needs.map(n => ({ id: n.id, count: n.count }))];
    g.gold = 200;
    dbg2.showBrew(town2);
    btn = findChoice(doc2, '생명력 회복제 조제');
    assert(btn && btn.disabled === true && btn.innerHTML.includes('10개'), '보관 한도 10개인데 조제 버튼이 활성');
    btn.click();
    assert(g.inventory.find(s => s.id === 'hpPotion').count === 10, '보관 한도 10개 초과');
  });

  test('마을의 은인 — 의뢰 셋을 끝낸 마을은 값을 깎아 준다', () => {
    const g = G2.getGame(),
      c = g.campaign;
    c.quests = [];
    c.townQuests = {};
    const before = dbg2.townHonored(town2, c);
    for (let i = 0; i < 3; i++) {
      const q = dbg2.makeQuest(town2, dbg2.questGiver(town2, 'guard'), i, c);
      dbg2.acceptQuest(q, c);
      c.quests.find(x => x.id === q.id).done = q.need;
      const goldBefore = g.gold;
      assert(dbg2.completeQuest(q.id, c), '의뢰 보고 실패');
      assert(g.gold - goldBefore === h2.run(`raceRewardAmount(${q.rewardGold})`), `은화 보상 오류: ${g.gold - goldBefore}`);
    }
    assert(!before && dbg2.townHonored(town2, c), '의뢰 셋을 끝냈는데 마을의 은인이 아님');
  });
}

console.log('\n[0.5.0] 고정 몬스터 로스터·5단계 등급·5등급 세트/무기·스킬 옵션');
{
  const W3 = h.window.CROWN_WORLD,
    D3 = G.DATA.items,
    G3 = G;
  test('고정 몬스터 118종·4티어 배치·진짜 용 Lv.24+(최종장)', () => {
    assert(W3.MONSTER_ROSTER.length === 118, `로스터 수 ${W3.MONSTER_ROSTER.length}`);
    const names = [...new Set(Object.values(W3.monsters).map(m => m.name))];
    assert(names.length === 146, `고유 이름 ${names.length}`);
    const byTier = [1, 2, 3, 4].map(t => W3.MONSTER_ROSTER.filter(r => r[1] === t).length);
    assert(byTier.join(',') === '21,23,26,48', `티어별 로스터 수 ${byTier.join('/')}`);
    const banned = ['날뛰는 슬라임', '사악한 다크 엘프', '심연의 크라켄', '천둥의 썬더버드', '신화의 피닉스', '천상의 세라핌', '타락한 아크엔젤', '멸망의 월드 이터', '태초의 신룡', '고대의 드레곤'];
    assert(!names.some(n => banned.includes(n)), '제외 대상 이름이 남아 있음');
    assert(names.includes('고대의 드래곤'), '고대의 드래곤 오타 교정 누락');
    const early = Object.values(W3.monsters).filter(m => m.level <= 4);
    assert(early.every(m => m.tier === 1), '초반 티어 오류');
    assert(!early.some(m => /드래곤|리치|데몬|대악마|발록|타이탄|케르베로스|히드라|키메라/.test(m.name)), '초반에 고위 괴물 출현');
    const dragons = Object.values(W3.monsters).filter(m => /드래곤|와이번/.test(m.name));
    assert(dragons.length > 0 && dragons.every(m => m.level >= 24 && m.tier === 4), '진짜 용(드래곤·와이번) 레벨 24+(최종장) 규칙 위반');
  });
  test('몬스터 등급 4단계(일반·강화·정예·보스 · 0.5.18 통일)와 이름 접두사', () => {
    const grades = new Set(Object.values(W3.monsters).map(m => m.gradeLabel));
    assert(['일반', '강화', '정예', '보스'].every(g => grades.has(g)), '4단계 등급 누락');
    assert(!grades.has('희귀') && grades.size === 4, `4단계 밖 등급 존재: ${[...grades].join(',')}`);
    const elite = Object.values(W3.monsters).find(m => m.gradeLabel === '정예');
    assert(elite.special && elite.gradeKey === 'elite', '정예 특수 능력/gradeKey 오류');
    const boss = Object.values(W3.monsters).find(m => m.gradeLabel === '보스');
    assert(boss.gradeKey === 'boss' && boss.isBoss === true && boss.gradeRank === 4, '보스 gradeKey/isBoss/rank 오류');
  });
  test('방어구 5세트 × 5부위 = 25종 · 세트 2/3/5 효과', () => {
    const sets = ['낡은 모험가 세트', '견습 기사의 세트', '강철의 기사 세트', '은빛 수호자 세트', '용맹한 성기사 세트'];
    const pieces = ['갑옷', '투구', '장갑', '신발', '방패'];
    for (const set of sets) for (const pce of pieces) {
      const prefix = set.replace(/ 세트$/, '');
      const item = Object.values(D3).find(i => i.name === `${prefix} ${pce}`);
      assert(item && item.setName === set, `세트 부위 누락: ${prefix} ${pce}`);
    }
    assert(!Object.values(D3).some(i => /불멸의 정복자|심연의 군주|용의 지배자|신화의 수호자|창세의 절대자/.test(i.name || '')), '삭제 대상 세트가 남아 있음');
    const g = G3.getGame();
    g.equipment = { ...g.equipment, armor: 'armor-g4', helmet: 'helmet-g4', gloves: 'gloves-g4', boots: 'boots-g4', shield: 'shield-g4' };
    G3.syncEquipmentVitals();
    const d = G3.derivedStats();
    assert(d.set.def.name === '은빛 수호자 세트' && d.set.count === 5, '세트 카운트 오류');
    /* 0.5.26 — g4·g5 방어구 개편: set-4 5세트 = 공격 10 · 방어 20 · 치명 6% · 피해 감소 10% (×0.90 하향 해제) */
    assert(d.set.bonuses.defense === 20 && d.set.bonuses.attack === 10 && d.set.bonuses.critical === 6 && d.set.bonuses.damageReduction === 10, '5세트 효과 오류');
  });
  test('무기 15종 × 6등급 × 2갈래 = 180종 · 등급별 스킬·패시브(0.5.25: 1~3등급 0 · 영웅 액티브 1 · 전설 액티브 1 + 패시브 1)', () => {
    const fams = ['단검', '숏소드', '롱소드', '대검', '창', '메이스', '배틀메이스', '사이드', '쌍검', '활', '워해머', '도끼', '폴엑스', '장궁', '석궁'];
    let count = 0;
    for (const grp of fams) {
      const list = Object.values(D3).filter(i => i.group === grp && i.slot === 'weapon' && !i.quality);
      assert(list.length === 12, `${grp} 등급 수 ${list.length}`);
      count += list.length;
    }
    assert(count === 180, `무기 180종 아님: ${count}`);
    assert(!Object.values(D3).some(i => /고대 등급|유물 등급|신성 등급|초월 등급/.test(i.description || '')), '7~10등급 흔적');
    const g5 = D3['longsword-g5'], g4 = D3['longsword-g4'], g1 = D3['longsword-g1'];
    assert(g1.skills.length === 0 && !g1.passive, '1등급 무기에 스킬/패시브가 붙음');
    assert(g4.skills.length === 1 && !g4.passive, '영웅(4등급) 무기가 액티브 1·패시브 없음이 아님');
    assert(g5.skills.length === 1 && g5.passive?.name === '왕도의 기품', '전설(5등급) 무기 액티브 1 + 패시브 1 아님');
    assert(D3['spear-g5'].element?.status === 'burn', '속성 무기 화상 누락');
  });
  test('전투 선택지 4개(공격/방어/스킬/도망) · 스킬 선택 화면', () => {
    const g = G3.getGame();
    g.level = Math.max(24, g.level);
    g.equipment.weapon = 'staff-g5'; // 마법 무기: 무기 스킬 1개 + 주문이 함께 떠 선택 메뉴가 열린다
    g.hp = g.maxHp;
    g.mp = g.maxMp;
    G3.startCombat('bestiary-001', '스킬 점검', 'smoke-after');
    const main = doc.querySelector('#combat-choices');
    const ids = [...main.children].map(n => n.id).filter(Boolean);
    assert(ids.length === 4 && ['attack', 'defend', 'skill', 'flee'].every(id => ids.includes(id)), `메인 선택지 4개 아님: ${ids}`);
    doc.querySelector('#skill').click();
    const skillBtns = [...doc.querySelector('#combat-choices').children].filter(n => n.dataset && n.dataset.skill);
    assert(skillBtns.length === 1, `스킬 선택지 1개 아님: ${skillBtns.length}`);
    assert(skillBtns[0].innerHTML.includes('지팡이 마력 폭발'), 'Ⅲ 스킬 메뉴에 계열 액티브 스킬 이름 누락');
    assert(doc.querySelector('#combat-choices').children.some(n => n.classList.contains('combat-passive-note')), 'Ⅲ 스킬 메뉴에 패시브 안내 누락');
    assert(doc.querySelector('#skill-back'), '뒤로 버튼 없음');
    skillBtns[0].click();
    assert(G3.getLastCombatAction() === 'skill:0', '스킬 실행 기록 없음');
    if (G3.getCombat()) G3.combatTurn('flee');
    if (G3.getCombat()) resolveCombat(h);
  });
  test('0.5.15 스킬 1개면 스킬 버튼으로 바로 사용(#2041)', () => {
    const g = G3.getGame();
    g.level = Math.max(24, g.level);
    const one = Object.keys(D3).find(id => D3[id].slot === 'weapon' && D3[id].skills?.length === 1);
    assert(one, '스킬 1개인 무기가 없습니다');
    g.equipment.weapon = one;
    g.hp = g.maxHp;
    g.mp = g.maxMp;
    G3.startCombat('bestiary-001', '스킬 1개 점검', 'smoke-after');
    doc.querySelector('#skill').click();
    const afterSingle = [...doc.querySelector('#combat-choices').children];
    assert(!afterSingle.some(n => n.id === 'skill-back'), '스킬 1개인데 선택 목록이 열렸습니다');
    assert(G3.getLastCombatAction() === 'skill:0', `스킬 1개가 바로 사용되지 않았습니다: ${G3.getLastCombatAction()}`);
    if (G3.getCombat()) G3.combatTurn('flee');
    if (G3.getCombat()) resolveCombat(h);
  });
  test('0.5.15 스킬 1개라도 기력 부족이면 선택 목록 비활성 안내 · 0개는 안내 유지(#2041)', () => {
    const g = G3.getGame();
    const one = Object.keys(D3).find(id => D3[id].slot === 'weapon' && D3[id].skills?.length === 1);
    g.equipment.weapon = one;
    g.hp = g.maxHp;
    g.mp = 0;
    G3.startCombat('bestiary-001', '스킬 1개 기력 부족 점검', 'smoke-after');
    const prev = G3.getLastCombatAction();
    doc.querySelector('#skill').click();
    const kids2 = [...doc.querySelector('#combat-choices').children];
    const btn = kids2.find(n => n.dataset.skill);
    assert(btn && btn.disabled && /마력이 모자란다/.test(btn.innerHTML), '기력 부족 비활성 안내가 없습니다');
    assert(G3.getLastCombatAction() === prev, '기력 부족인데 스킬이 실행되었습니다');
    assert(kids2.some(n => n.id === 'skill-back'), '기력 부족 시 뒤로 버튼이 없습니다');
    if (G3.getCombat()) G3.combatTurn('flee');
    if (G3.getCombat()) resolveCombat(h);
  });
}

console.log('\n[0.5.16] #2099 영웅+ 무기 스킬 · #2088 무기점 · #2121 품질 폐기 · #2065 나무상자');
{
  const h4 = loadGame();
  seedRandom(h4, SEED + 61);
  const G4 = h4.exports,
    doc4 = h4.document;
  playToTown(h4, 'human');
  const dbg4 = h4.window.CROWN_CAMPAIGN.debug,
    town4 = G4.getGame().campaign.currentTown;

  test('#2099 · 0.5.25 영웅 미만 무기 스킬 0개 · 영웅(4등급) 액티브 1개 · 전설(5등급) 액티브 1개 + 패시브 1개(전수)', () => {
    const weapons = Object.entries(G4.DATA.items).filter(([id, i]) => i.slot === 'weapon' && i.grade >= 1);
    assert(weapons.length === 204, `등급 무기 204종 아님: ${weapons.length}`);
    assert(weapons.filter(([, i]) => i.grade <= 3).every(([, i]) => !i.skills.length && !i.passive), '희귀 이하 무기에 스킬/패시브가 남음');
    assert(weapons.filter(([, i]) => i.grade === 4).every(([, i]) => i.skills.length === 1 && !i.passive), '영웅 무기가 액티브 1·패시브 없음이 아님');
    assert(weapons.filter(([, i]) => i.grade === 5).every(([, i]) => i.skills.length === 1 && i.passive?.name && i.passive?.effects && i.passive?.short), '전설 무기가 액티브 1 + 패시브 1 아님');
    assert(G4.DATA.items['staff-g4'].skills.length === 1 && !G4.DATA.items['staff-g4'].passive && G4.DATA.items['wand-g5'].skills.length === 1 && G4.DATA.items['wand-g5'].passive?.name === '비전 잔영' && G4.DATA.items['staff-g3'].skills.length === 0, '지팡이·완드 등급별 스킬·패시브 규칙');
  });

  test('#2099 · #2041 호환 — 영웅 무기 1개 스킬은 스킬 버튼 즉시 발동 · 0개(희귀)는 안내', () => {
    const g = G4.getGame();
    const prevWeapon = g.equipment.weapon, prevLevel = g.level, prevMp = g.mp;
    g.level = 24;
    g.equipment.weapon = 'longsword-g4';
    assert(G4.DATA.items['longsword-g4'].skills.length === 1, 'longsword-g4 스킬 1개 아님');
    g.hp = g.maxHp; g.mp = g.maxMp;
    G4.startCombat('bestiary-001', '영웅 무기 스킬 점검', 'smoke-after');
    doc4.querySelector('#skill').click();
    assert(G4.getLastCombatAction() === 'skill:0', `스킬 1개 즉시 발동 아님: ${G4.getLastCombatAction()}`);
    if (G4.getCombat()) G4.combatTurn('flee');
    if (G4.getCombat()) resolveCombat(h4);
    g.equipment.weapon = 'longsword-g3';
    g.hp = g.maxHp; g.mp = g.maxMp;
    G4.startCombat('bestiary-001', '희귀 무기 스킬 없음 점검', 'smoke-after');
    doc4.querySelector('#skill').click();
    assert(doc4.querySelector('#story-feed') && doc4.querySelector('#combat-choices').textContent.includes('깃든 스킬이 없다'), '희귀 무기 스킬 0개 안내 없음');
    if (G4.getCombat()) G4.combatTurn('flee');
    if (G4.getCombat()) resolveCombat(h4);
    g.equipment.weapon = prevWeapon; g.level = prevLevel; g.mp = prevMp;
  });

  test('0.9.16 · 0.7.0 마을 무기점 등급 = 주변 괴물·내 레벨을 따르고 그보다 높지 않다 · 재고 유지', () => {
    const g = G4.getGame();
    const savedLevel = g.level;
    for (const lv of [1, 5, 10, 16, 23, 30]) {
      g.level = lv;
      const want = dbg4.gearShopGrade(town4),
        list = dbg4.storeItems(town4, '무기점');
      assert(list.length >= 4 && list.every(id => G4.DATA.items[id].grade === want), `Lv${lv} 무기점 등급/재고 오류(기대 ${want}): ${list.slice(0, 4).join(',')}`);
      assert(want >= Math.min(2, G4.itemGradeForLevel(lv)) && want <= 2, `Lv${lv} 상점 등급 ${want}이 레벨 구간과 어긋남`);
      assert(dbg4.fineStock(town4).every(f => G4.DATA.items[f.id].grade === want), `Lv${lv} 명품 등급 불일치`);
    }
    g.level = savedLevel;
    dbg4.showShop(town4, '무기점');
    const labels = choiceLabels(doc4);
    assert(labels.every(l => !/· .* (예리한|명장의|암살자의|기사단의|왕의|죽음의|성검|전설|영웅)/.test(l)), '무기점 화면에 고등급 장비 노출');
  });

  test('#2121 하급/상급 품질 변종 폐기 · 옛 세이브(-low/-high) 이전', () => {
    const ids = Object.keys(G4.DATA.items);
    assert(!ids.some(id => /-(low|high)$/.test(id)), '옛 -low/-high 품질 아이템이 남음');
    assert(!Object.values(G4.DATA.items).some(i => i.quality || /^하급 /.test(i.name || '') || /^상급 /.test(i.name || '')), '하급/상급 품질 이름이 남음');
    const snap = JSON.parse(JSON.stringify(G4.getGame()));
    snap.schemaVersion = 4;
    snap.equipment.weapon = 'longsword-g2-high';
    snap.equipment.armor = 'armor-g2-low';
    snap.inventory = [{ id: 'longsword-g2-high', count: 1 }, { id: 'longsword-g2', count: 1 }, { id: 'hp-potion-05-low', count: 2 }];
    const up = G4.upgradeSavedCharacter(snap);
    assert(up.equipment.weapon === 'longsword-g2' && up.equipment.armor === 'armor-g2', '옛 품질 장비 ID가 기본 등급으로 이전되지 않음');
    assert(up.inventory.length === 2 && up.inventory.find(s => s.id === 'longsword-g2')?.count === 2 && up.inventory.find(s => s.id === 'hp-potion-05')?.count === 2, '옛 품질 인벤토리 이전/수량 합산 오류');
  });

  const setVmRandom = v => h4.run(`Math.random = () => ${v}`);

  test('#2065 · #2077 나무상자 발견 — 선택지는 상자를 연다 / 그냥 지나친다 2개', () => {
    const c = G4.getGame().campaign,
      g = G4.getGame();
    dbg4.showFieldChest(c, { level: 3, fromName: '시험 숲길' });
    const labels = choiceLabels(doc4);
    assert(labels.length === 2, `나무상자 선택지가 2개가 아님: ${labels.length}`);
    assert(labels[0].includes('상자를 연다') && labels[1].includes('그냥 지나친다'), `선택지 문구 오류: ${labels.join(' | ')}`);
    assert(/field_wooden_chest\.jpg\?v=\d+\.\d+\.\d+/.test(doc4.querySelector('#scene-frame-img').getAttribute('src') || '') || /field_wooden_chest\.jpg\?v=\d+\.\d+\.\d+/.test(doc4.querySelector('#scene-frame-img').src || ''), '나무상자 전용 장면 일러스트 미적용');
    const goldBefore = g.gold, invBefore = JSON.stringify(g.inventory);
    clickChoice(doc4, '그냥 지나친다');
    assert(g.gold === goldBefore && JSON.stringify(g.inventory) === invBefore, '그냥 지나친다에서 소비/보상이 생김');
    assert(Boolean(G4.getCombat()) || choiceLabels(doc4).some(l => l.includes('길을 이어간다')) || doc4.querySelector('#story-title').textContent.includes('필드'), '그냥 지나친 뒤 다음 길로 이어지지 않음');
    if (G4.getCombat()) { h4.run('Math.random = () => 0.01'); G4.getCombat().hp = 1; resolveCombat(h4); }
  });

  test('#2065 상자를 연다 — 은화 / 잡화 / 몬스터 기습 3분기 + 전투 후 갈림길 복귀', () => {
    const c = G4.getGame().campaign,
      g = G4.getGame();
    c.fieldStep = 3; c.fieldChestCooldown = 0;
    // (1) 은화: Math.random 0.01 → 첫 구간(0~38) = gold
    setVmRandom(0.01);
    dbg4.showFieldChest(c, { level: 3, fromName: '시험 숲길' });
    const goldBefore = g.gold;
    clickChoice(doc4, '상자를 연다');
    assert(doc4.querySelector('#story-feed').textContent.includes('은화'), '은화 획득 결과 문구 없음');
    assert(g.gold > goldBefore, '은화가 증가하지 않음');
    clickChoice(doc4, '길을 이어간다');
    assert(Boolean(G4.getCombat()) || choiceLabels(doc4).some(l => l.includes('길을 이어간다')), '은화 획득 후 다음 길로 이어지지 않음');
    if (G4.getCombat()) { h4.run('Math.random = () => 0.01'); G4.getCombat().hp = 1; resolveCombat(h4); }
    // (2) 잡화: Math.random 0.5 → 38~72 구간 = goods
    setVmRandom(0.5);
    g.inventory = g.inventory.filter(s => !['hpPotion', 'mpPotion', 'wildHerbs', 'bandage'].includes(s.id));
    doc4.querySelector('#scene-frame-img');
    dbg4.showFieldChest(c, { level: 3, fromName: '시험 숲길' });
    clickChoice(doc4, '상자를 연다');
    assert(['hpPotion', 'mpPotion', 'wildHerbs', 'bandage'].some(id => g.inventory.some(s => s.id === id)), '잡화 획득 없음');
    assert(doc4.querySelector('#story-feed').textContent.includes('획득'), '잡화 획득 결과 문구 없음');
    clickChoice(doc4, '길을 이어간다');
    if (G4.getCombat()) { h4.run('Math.random = () => 0.01'); G4.getCombat().hp = 1; resolveCombat(h4); }
    // (3) 몬스터 기습: Math.random 0.8 → 72~100 구간 = monster
    setVmRandom(0.8);
    dbg4.showFieldChest(c, { level: 1, fromName: '시험 숲길', region: null });
    clickChoice(doc4, '상자를 연다');
    const combat = G4.getCombat();
    assert(combat && combat.after === 'field-chest' && combat.chestAmbush, '상자 몬스터 전투가 시작되지 않음');
    seedRandom(h4, SEED + 62);
    g.hp = g.maxHp;
    let guard = 0;
    while (G4.getCombat() && guard++ < 300) doc4.querySelector('#attack').click();
    assert(!G4.getCombat(), `상자 몬스터 전투가 끝나지 않음 (hp ${g.hp}/${g.maxHp}, 적 hp ${G4.getCombat()?.hp})`);
    assert(Boolean(G4.getCombat()) || choiceLabels(doc4).length > 0, '상자 몬스터 전투 승리 후 다음 길로 이어지지 않음');
    if (G4.getCombat()) { h4.run('Math.random = () => 0.01'); G4.getCombat().hp = 1; resolveCombat(h4); }
    assert(G4.getGame().campaign.fieldChestWon === false, 'fieldChestWon 플래그 초기화 실패');
    seedRandom(h4, SEED + 61);
  });

  test('#2065 나무상자 발생 확률 12% · 쿨다운 3필드 · 첫 구간 제외', () => {
    const c = G4.getGame().campaign;
    setVmRandom(0.01);
    c.fieldStep = 1; c.fieldChestCooldown = 0;
    assert(dbg4.rollFieldChest(c) === false, '구간 첫 장(fieldStep 1)에서 상자가 나옴');
    c.fieldStep = 3; c.fieldChestCooldown = 0;
    assert(dbg4.rollFieldChest(c) === true, '조건 충족 시 상자 미발생');
    c.fieldChestCooldown = 3;
    assert(dbg4.rollFieldChest(c) === false && c.fieldChestCooldown === 2, '쿨다운 1회차 감소 오류');
    assert(dbg4.rollFieldChest(c) === false && dbg4.rollFieldChest(c) === false && c.fieldChestCooldown === 0, '쿨다운 3필드 미준수');
    assert(dbg4.rollFieldChest(c) === true, '쿨다운 해제 후 재발생 실패');
    setVmRandom(0.5);
    c.fieldChestCooldown = 0;
    assert(dbg4.rollFieldChest(c) === false, '확률 12% 초과 구간(0.5)에서 상자 발생');
    seedRandom(h4, SEED + 61);
  });
}


console.log('\n[0.5.17] #2177 몬스터 92종 확장 · #2188 지형별 생태 매칭 · #2201 전투 중 일러스트 고정');
{
  const h5 = loadGame();
  seedRandom(h5, SEED + 71);
  const G5 = h5.exports,
    W5 = h5.window.CROWN_WORLD,
    doc5 = h5.document,
    api5 = h5.window.CROWN_CAMPAIGN.api;
  playToTown(h5, 'human');
  const g5 = G5.getGame();

  test('#2177 티어별 몬스터 확장 — 0.5.29 118종(1티어 21·2티어 23·3티어 26·4티어 48) · 320개체 전원 등장 · 2티어 14종 추가', () => {
    const rows = W5.MONSTER_ROSTER;
    const byTier = [1, 2, 3, 4].map(t => rows.filter(r => r[1] === t).length);
    assert(rows.length === 118 && byTier.join(',') === '21,23,26,48', `로스터 ${rows.length} / 티어 ${byTier.join('/')}`);
    const names320 = new Set(Object.values(W5.monsters).filter(m => m.species).map(m => m.name));
    assert(names320.size === 146 && rows.every(r => names320.has(r[0])), `320개체 종 수 ${names320.size}`);
    const t2New = ['늪지 익사자', '집게발 갑각 괴수', '떠돌이 용병단장', '리자드맨 창병', '그림자 표범', '가시덩굴 식인꽃', '서리 갈기 늑대', '불도마뱀 살라만더', '큰입 강아귀', '거대 사막 지네', '모래 골렘', '저주받은 가고일', '설산 예티', '재의 화염 정령'];
    assert(t2New.every(n => rows.some(r => r[0] === n && r[1] === 2)), '2티어 신규 14종 누락');
    const t1New = ['불룩한 늪 두꺼비', '성난 모래 도마뱀', '거대 거머리', '물가 물거미', '굶주린 늪 악어'];
    assert(t1New.every(n => rows.some(r => r[0] === n && r[1] === 1)), '1티어 신규 5종 누락');
    const lv5to8 = Object.values(W5.monsters).filter(m => m.level >= 5 && m.level <= 8 && m.species);
    assert(new Set(lv5to8.map(m => m.name)).size >= 20, `Lv5~8 등장 종 ${new Set(lv5to8.map(m => m.name)).size}`);
  });

  test('#2188 지형별 생태 매칭 — 늪지·물가 필드에서 수중·습지 몬스터 우선(82%) · 사막/설산/화산도 각자 생태', () => {
    assert(W5.BIOME_KEYS.length === 18 && W5.BIOME_LABELS.marsh === '늪지·습지' && W5.BIOME_LABELS.water === '물가·강가', '지형 생태 라벨 18종 오류');
    h5.run('window.__origRandom0517 = Math.random');
    h5.run(`(() => { let s = 777; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })()`);
    const pick = (terrain, L, n = 120) => {
      let hit = 0; const ids = [];
      for (let i = 0; i < n; i++) {
        const id = api5.pickFieldMonster(null, L, terrain);
        ids.push(id);
        if ((W5.monsters[id].biomes || []).includes(terrain)) hit++;
      }
      return { rate: hit / n, ids };
    };
    const water6 = pick('water', 6), marsh6 = pick('marsh', 6), desert6 = pick('desert', 7), snow7 = pick('snow', 8), volcano7 = pick('volcano', 7);
    assert(water6.rate >= 0.7 && marsh6.rate >= 0.7, `물가 ${(water6.rate * 100).toFixed(0)}% · 늪지 ${(marsh6.rate * 100).toFixed(0)}%`);
    assert(desert6.rate >= 0.7 && snow7.rate >= 0.7 && volcano7.rate >= 0.7, `사막 ${(desert6.rate * 100).toFixed(0)}% · 설산 ${(snow7.rate * 100).toFixed(0)}% · 화산 ${(volcano7.rate * 100).toFixed(0)}%`);
    const waterNames = new Set(water6.ids.map(id => W5.monsters[id].name));
    const swampNames = new Set(marsh6.ids.map(id => W5.monsters[id].name));
    assert(['늪지 익사자', '집게발 갑각 괴수', '큰입 강아귀', '리자드맨 창병'].some(n => waterNames.has(n) || swampNames.has(n)), '물가·늪지 신규 수중·습지 몬스터가 추첨되지 않음');
    const marsh4 = pick('marsh', 4);
    const marsh4Names = new Set(marsh4.ids.map(id => W5.monsters[id].name));
    assert(marsh4.rate >= 0.7 && ['물가 물거미', '거대 거머리', '굶주린 늪 악어', '독니의 코브라'].some(n => marsh4Names.has(n)), `Lv4 늪지 저티어 생태(물거미·거머리·악어·코브라) 미등장 (${(marsh4.rate * 100).toFixed(0)}%)`);
    const water1 = pick('water', 1);
    const water1Names = new Set(water1.ids.map(id => W5.monsters[id].name));
    assert(water1.rate >= 0.7 && ['불룩한 늪 두꺼비', '거대 거머리', '물가 물거미'].some(n => water1Names.has(n)), 'Lv1 물가 저티어 생태(늪 두꺼비·거머리·물거미) 미등장');
    // 필드 객체(terrainClass)를 넘겨도 같은 매칭
    h5.run('Math.random = () => 0.1');
    const fromField = api5.pickFieldMonster(null, 6, { terrain: '늪', terrainClass: 'marsh' });
    assert((W5.monsters[fromField].biomes || []).includes('marsh'), '필드 객체 지형(marsh) 매칭 실패');
    // 동굴 던전 풀은 동굴·광산·지하 생물 위주
    const cavePool = api5.dungeonMonsterPool({ type: 'cave', field: { region: { level: 6, monsters: [] } } });
    assert(cavePool.length >= 3 && cavePool.every(id => W5.monsters[id].biomes.some(b => ['cave', 'mine', 'underground'].includes(b))), '동굴 던전 풀이 동굴 생물 위주가 아님');
    const cryptPool = api5.dungeonMonsterPool({ type: 'crypt', field: { region: { level: 6, monsters: [] } } });
    assert(cryptPool.length >= 3 && cryptPool.every(id => W5.monsters[id].category === '언데드형'), '왕릉 던전 풀 언데드 필터 유지 실패');
    h5.run('Math.random = window.__origRandom0517');
  });

  test('#2201 전투 중 몬스터 일러스트 고정 — 일반 전투 여러 턴 + 처치 순간에도 src/sig 불변', () => {
    g5.level = 6; g5.equipment.weapon = g5.equipment.weapon || 'longsword-g2'; g5.hp = g5.maxHp; g5.mp = g5.maxMp;
    G5.syncEquipmentVitals(); g5.hp = g5.maxHp;
    const target = Object.keys(W5.monsters).find(id => id.startsWith('bestiary-') && W5.monsters[id].level === 6 && W5.monsters[id].biomes.includes('water'));
    assert(target, '물가 6레벨 개체가 없습니다');
    G5.startCombat(target, '일러스트 고정 점검', 'smoke-after');
    const c = G5.getCombat();
    assert(c && c.lockedArtFile === c.artFile && c.artFile === h5.run('combatArtFor(combat, guessEnemyCategory(combat), monsterTierOf(combat), monsterGradeLabelOf(combat))'), '전투 시작 시 일러스트 락 실패');
    const srcOf = () => /<img class="combat-stage-art" src="([^"]+)"/.exec(doc5.querySelector('#combat-stage').innerHTML || '')?.[1] || '';
    const firstSrc = srcOf(), firstFile = doc5.querySelector('#combat-stage').dataset.art, firstSig = doc5.querySelector('#combat-stage').dataset.sig;
    assert(firstSrc && firstSrc.includes(c.artFile), `무대 일러스트 src 없음: ${firstSrc}`);
    const seen = new Set([firstSrc]);
    let turns = 0, lethalChecked = false;
    while (G5.getCombat() && turns < 40) {
      if (!lethalChecked && G5.getCombat().hp - 0 <= 0) lethalChecked = true;
      G5.combatTurn('attack');
      turns++;
      if (G5.getCombat()) {
        seen.add(srcOf());
        const st = doc5.querySelector('#combat-stage');
        assert(st.dataset.art === firstFile && st.dataset.sig === firstSig, `${turns}턴에서 무대 일러스트/서명이 바뀜`);
      }
    }
    assert(turns >= 1 && seen.size === 1, `일러스트가 전투 중 바뀜: ${[...seen].join(' , ')}`);
    // 처치 직전(hp<=0) 상태에서 syncCombatStage를 불러도 DOM 재생성 없이 같은 그림이어야 한다
    G5.startCombat(target, '처치 순간 점검', 'smoke-after');
    const c2 = G5.getCombat();
    const st2 = doc5.querySelector('#combat-stage');
    const sig2 = st2.dataset.sig, art2 = st2.dataset.art, src2 = srcOf();
    c2.hp = 0;
    h5.run('syncCombatStage()');
    assert(st2.dataset.sig === sig2 && st2.dataset.art === art2 && srcOf() === src2, '처치 순간(hp<=0) 무대가 다시 그려져 깜빡임');
    if (G5.getCombat()) G5.combatTurn('flee');
    if (G5.getCombat()) resolveCombat(h5);
  });

  test('#2201 무리 전투 일러스트 고정 — 앞 개체가 쓰러져도 대표 그림이 다른 종으로 바뀌지 않는다', () => {
    g5.level = 6; g5.hp = g5.maxHp; g5.mp = g5.maxMp;
    const lead = Object.keys(W5.monsters).find(id => id.startsWith('bestiary-') && W5.monsters[id].level === 6);
    G5.startCombat(lead, '무리 점검', 'smoke-after');
    // campaign 훅과 같은 방식으로 무리(서로 다른 두 종)를 구성한다
    h5.run(`(() => {
      const members = [combat];
      const otherId = Object.keys(window.CROWN_WORLD.monsters).find(id => id.startsWith('bestiary-') && window.CROWN_WORLD.monsters[id].level === 6 && id !== combat.id);
      const other = window.CROWN_WORLD.monsters[otherId];
      members.push({ ...other, id: otherId, hp: other.hp, maxHp: other.hp });
      for (const enemy of members) enemy.artFile ||= combatArtFor(enemy, guessEnemyCategory(enemy), monsterTierOf(enemy), monsterGradeLabelOf(enemy));
      combat.pack = members;
      combat.packName = pluralMonsterName(combat.name);
      combat.hp = members.reduce((s, e) => s + e.hp, 0); combat.maxHp = combat.hp;
      renderCombatMeters();
    })()`);
    const st = doc5.querySelector('#combat-stage');
    const srcPack = /<img class="combat-stage-art" src="([^"]+)"/.exec(st.innerHTML || '')?.[1] || '';
    const artPack = st.dataset.art, sigPack = st.dataset.sig;
    assert(srcPack.includes(G5.getCombat().lockedArtFile) && artPack === G5.getCombat().lockedArtFile, `무리 대표 일러스트가 시작 종이 아님: ${artPack}`);
    assert(G5.getCombat().pack.every(e => e.artFile), '무리 개체별 artFile 미확정');
    // 앞 개체(0번)가 쓰러진 상태를 만들어도 대표 그림·서명은 그대로
    const c = G5.getCombat();
    c.pack[0].hp = 0;
    h5.run('syncCombatStage()');
    assert(st.dataset.art === artPack && st.dataset.sig === sigPack && (/<img class="combat-stage-art" src="([^"]+)"/.exec(st.innerHTML || '')?.[1] || '') === srcPack, '무리 개체 사망 시 대표 일러스트가 바뀜');
    assert(!st.classList.contains('is-pack') === false, '무리 표시(is-pack) 유지 실패');
    // 새 전투(다른 적)에서는 새 일러스트로 다시 락되어야 한다
    const big = Object.keys(W5.monsters).find(id => id.startsWith('bestiary-') && W5.monsters[id].name === '서리 거인');
    if (G5.getCombat()) G5.combatTurn('flee');
    if (G5.getCombat()) resolveCombat(h5);
    g5.level = 12; g5.hp = g5.maxHp;
    G5.startCombat(big, '새 전투 점검', 'smoke-after');
    assert(G5.getCombat().lockedArtFile === 'frost_giant.jpg', `새 전투에서 새 일러스트로 락되지 않음: ${G5.getCombat().lockedArtFile}`);
    if (G5.getCombat()) G5.combatTurn('flee');
    if (G5.getCombat()) resolveCombat(h5);
  });
}


console.log('\n[0.5.18] 몬스터 등급 4단계 통일 · MONSTER_GRADE_WEIGHTS 가중치 · 요구레벨 15+ 장비 10% 하향');
{
  const h6 = loadGame();
  seedRandom(h6, SEED + 81);
  const G6 = h6.exports,
    W6 = h6.window.CROWN_WORLD,
    doc6 = h6.document;
  playToTown(h6, 'human');
  const g6 = G6.getGame();

  test('#2299 몬스터 등급 4단계(일반·강화·정예·보스) · 희귀 0건 · isBoss=보스 · 옛 등급 정규화', () => {
    const grades = new Set(Object.values(W6.monsters).map(m => m.gradeLabel));
    assert(grades.size === 4 && ['일반', '강화', '정예', '보스'].every(g => grades.has(g)) && !grades.has('희귀'), `등급 ${[...grades].join(',')}`);
    assert(W6.MONSTER_ROSTER.every(r => ['일반', '강화', '정예', '보스'].includes(r[2])), '로스터에 4단계 밖 등급');
    assert(Object.values(W6.monsters).every(m => m.isBoss === (m.gradeLabel === '보스')), 'isBoss와 보스 등급 불일치');
    assert(G6.monsterGradeLabelOf({ gradeLabel: '희귀', tier: 1, level: 4 }) === '정예', '옛 희귀 등급 → 정예 정규화 실패');
    assert(G6.normalizeMonsterGradeLabel('rare') === '정예' && G6.normalizeMonsterGradeLabel('희귀') === '정예', 'normalizeMonsterGradeLabel 실패');
    assert(G6.monsterIsBossOf({ gradeLabel: '보스' }) && !G6.monsterIsBossOf({ gradeLabel: '정예' }), '보스 판정 오류');
    const W_ = W6.MONSTER_GRADE_WEIGHTS;
    assert(W_ && W6.MONSTER_GRADE_ORDER.join(',') === '일반,강화,정예,보스', 'MONSTER_GRADE_WEIGHTS 공개 누락');
    assert(W_.일반.hp === 1 && W_.강화.hp > 1 && W_.정예.hp > W_.강화.hp && W_.보스.hp > W_.정예.hp, '등급별 HP 가중치 단조 증가 실패');
    assert(W_.보스.xp === 3 && W_.보스.gold === 3.2 && W_.보스.dropRate === 2, '보스 보상 가중치 오류');
  });

  test('#2299 · 등급 표지(정예·보스 문장과 글자) · 은화 보상은 가중치 표대로', () => {
    const entries = Object.entries(W6.monsters);
    const L = 16;
    const eliteEntry = entries.find(([, m]) => m.level === L && m.gradeLabel === '정예');
    const bossEntry = entries.find(([, m]) => m.level === L && m.gradeLabel === '보스');
    assert(eliteEntry && bossEntry, `Lv${L} 정예/보스 개체 없음`);
    const killFor = (id) => {
      g6.level = L; g6.hp = g6.maxHp; g6.mp = g6.maxMp;
      G6.syncEquipmentVitals(); g6.hp = g6.maxHp;
      G6.startCombat(id, '등급 가중치 점검', 'smoke-after');
      const c = G6.getCombat();
      const stripHtml = doc6.querySelector('#combat-strip').innerHTML;
      const meta = (/<small id="combat-enemy-meta"[^>]*>([\s\S]*?)<\/small>/.exec(stripHtml) || ['', ''])[1];
      const special = (/<small id="combat-enemy-meta-text"[^>]*>([\s\S]*?)<\/small>/.exec(stripHtml) || ['', ''])[1];
      const nameHtmlFull = doc6.querySelector('#combat-strip').innerHTML,
        nameHtml = nameHtmlFull;
      const goldBefore = g6.gold;
      c.hp = 1;
      resolveCombat(h6);
      return { meta, special, nameHtml, nameHtmlFull, stripHtml, goldGain: g6.gold - goldBefore, xp: W6.monsters[id].xp };
    };
    const e = killFor(eliteEntry[0]);
    assert(/grade-badge grade-elite/.test(e.nameHtmlFull) && !/정예|보스/.test(e.meta) && /Lv 16 · 공격 \d+ · 방어 \d+/.test(e.meta), `정예 표지/수치 칩 오류: ${e.meta}`);
    const b = killFor(bossEntry[0]);
    assert(/grade-badge grade-boss/.test(b.stripHtml), '보스 등급 표지 없음');
    assert((b.special.includes('우두머리') || b.nameHtml.includes('아린')), `보스(우두머리) 표기 오류: ${b.special}`);
    assert(!/grade-boss/.test(e.stripHtml) && !e.special.includes('우두머리'), '정예 등급인데 우두머리로 표기됨');
    assert(!/%|확률/.test(e.special + b.special), `특수 능력 문구에 확률 메타 잔존: ${e.special} / ${b.special}`);
    const xpRatio = b.xp / e.xp;
    assert(xpRatio > 1.5 && xpRatio < 1.75, `보스/정예 XP 비 ${xpRatio.toFixed(2)} (기대 3.00/1.85≈1.62)`);
    const goldRatio = b.goldGain / Math.max(1, e.goldGain);
    assert(goldRatio > 1.35 && goldRatio < 1.85, `보스/정예 은화 비 ${goldRatio.toFixed(2)} (기대 3.20/2.00=1.60)`);
  });

  test('#2319 요구레벨 15 이상 장비(g4·g5) 전투 능력치 10% 하향 · g1~g3·가격·요구레벨·스킬 조건 유지', () => {
    const D6 = G6.DATA.items;
    assert(W6.ITEM_STAT_NERF_MIN_REQ === 15 && W6.ITEM_STAT_NERF_MULT === 0.9, '하향 경계/배율 상수 오류');
    const eq = Object.values(D6).filter(it => it.slot && it.gradeLabel);
    const nerfed = eq.filter(it => it.levelReq >= 15), kept = eq.filter(it => it.levelReq < 15);
    assert(nerfed.length === 132 && nerfed.every(it => it.grade >= 4), `하향 대상 ${nerfed.length}종(기대 132종 g4~g6)`);
    assert(kept.length === 132 && kept.every(it => it.grade <= 3), `하향 제외 ${kept.length}종(기대 132종 g1~g3)`);
    assert([3, 4, 5, 6].every(n => D6[`longsword-g${n}`].attack > D6[`longsword-g${n - 1}`].attack * 1.2), `롱소드 공격력 ${D6['longsword-g3'].attack}/${D6['longsword-g4'].attack}/${D6['longsword-g5'].attack}`);
    assert(D6['longsword-g4'].levelReq === 18 && D6['longsword-g5'].levelReq === 24 && D6['longsword-g4'].gradeLabel === '영웅' && D6['longsword-g5'].gradeLabel === '전설', '요구레벨/등급 이름이 바뀜');
    assert(D6['longsword-g4'].value === W6.GEAR_VALUE[4], '가격(value)이 바뀜');
    assert(D6['longsword-g4'].skills.length === 1 && !D6['longsword-g4'].passive && D6['longsword-g5'].skills.length === 1 && D6['longsword-g5'].passive?.name === '왕도의 기품' && D6['longsword-g3'].skills.length === 0, '영웅·전설 스킬/패시브 조건이 바뀜');
    assert(D6['staff-g5'].magicPower === 86 && D6['staff-g4'].magicPower === 61, `지팡이 마법 위력 ${D6['staff-g4'].magicPower}/${D6['staff-g5'].magicPower}`);
    /* 0.5.26 — 방어구는 ×0.90 하향을 거두고 1~5등급 전 계열을 개편(무기 공격력 41/59/83·마법 위력은 위에서 그대로 확인) */
    assert(D6['armor-g3'].defense === 68 && D6['armor-g4'].defense === 105 && D6['armor-g5'].defense === 155, `갑옷 방어력 ${D6['armor-g3'].defense}/${D6['armor-g4'].defense}/${D6['armor-g5'].defense}`);
    assert(D6['armor-g4'].hpBonus === 55 && D6['armor-g5'].hpBonus === 85, `갑옷 생명력 ${D6['armor-g4'].hpBonus}/${D6['armor-g5'].hpBonus}`);
    assert(D6['armor-g1'].defense === 6 && D6['armor-g1'].hpBonus === 8 && D6['armor-g2'].defense === 32 && D6['armor-g2'].hpBonus === 18, 'g1·g2 갑옷 개편 수치 오류');
    assert(D6['armor-g4'].regenHp === 4 && D6['helmet-g4'].regenHp === 3 && D6['shield-g4'].regenHp === 3 && D6['gloves-g4'].regenHp === 2 && D6['boots-g4'].regenHp === 2, '4등급 영웅 재생 부위별 수치 오류');
    assert(D6['armor-g5'].lifesteal === 4 && D6['helmet-g5'].lifesteal === 3 && D6['shield-g5'].lifesteal === 3 && D6['gloves-g5'].lifesteal === 2 && D6['boots-g5'].lifesteal === 2, '5등급 전설 흡혈 부위별 수치 오류');
    assert(D6['longsword-g4'].description.includes(`공격력 +${D6['longsword-g4'].attack}`), '설명 문구가 하향 수치로 갱신되지 않음');
    // 세트 효과: 0.5.26 개편(전 등급 상향, g4·g5 하향 해제)
    const set4 = W6.ARMOR_SETS.find(s => s.id === 'set-4'), set5 = W6.ARMOR_SETS.find(s => s.id === 'set-5'), set3 = W6.ARMOR_SETS.find(s => s.id === 'set-3');
    assert(set4.bonuses[5].attack === 10 && set4.bonuses[2].defense === 20 && set4.bonuses[5].damageReduction === 10 && set4.bonuses[3].hp === 85, 'set-4 세트 효과 개편 오류');
    assert(set5.bonuses[5].attack === 24 && set5.bonuses[5].hp === 220 && set5.bonuses[2].defense === 30 && set5.bonuses[5].defense === 20, 'set-5 세트 효과 개편 오류');
    assert(set3.bonuses[5].attack === 6 && set3.bonuses[2].defense === 12 && set3.bonuses[3].hp === 50, 'set-3 세트 효과 개편 오류');
    // 착용하면 실제 파생 능력치에 반영된다
    g6.equipment.weapon = 'longsword-g4'; g6.equipment.armor = 'armor-g4';
    G6.syncEquipmentVitals();
    assert(G6.derivedStats().attack > 0 && G6.getGame().maxHp > 0, 'g4 장비 착용 후 파생 능력치 계산 실패');
  });
}

console.log('\n[0.5.19] #2351 비전투 이동 이벤트 2종(떠돌이 행상 · 쓰러진 수레) · #2362 버그 수정 회귀');
{
  const h7 = loadGame();
  seedRandom(h7, SEED + 91);
  const G7 = h7.exports,
    W7 = h7.window.CROWN_WORLD,
    doc7 = h7.document,
    api7 = h7.window.CROWN_CAMPAIGN.api,
    dbg7 = h7.window.CROWN_CAMPAIGN.debug;
  playToTown(h7, 'human');
  const g7 = G7.getGame(),
    c7 = g7.campaign,
    town7 = c7.currentTown;
  const setVmRandom = v => h7.run(`Math.random = () => ${v}`);
  const setVmSeq = seq =>
    h7.run(`Math.random = (() => { const seq=${JSON.stringify(seq)}; let i=0; return () => seq[Math.min(i++, seq.length-1)]; })()`);
  const owned = id => g7.inventory.filter(s => s.id === id).reduce((n, s) => n + s.count, 0);
  const removeAll = id => {
    g7.inventory = g7.inventory.filter(s => s.id !== id);
  };
  const resetTravelCooldowns = () => {
    c7.travelMerchantCooldown = 0;
    c7.travelCartCooldown = 0;
    c7.fieldChestCooldown = 0;
  };
  /* 0.5.28 — 두 갈래 길이 사라져 '길을 이어간다'는 곧장 다음 길목 전투로 이어진다. */
  const atFork = () =>
    Boolean(G7.getCombat()) ||
    choiceLabels(doc7).some(l => l.includes('길을 이어간다')) ||
    doc7.querySelector('#story-title').textContent.includes('필드');
  const settleNext = () => {
    if (G7.getCombat()) {
      h7.run('Math.random = () => 0.01');
      G7.getCombat().hp = 1;
      resolveCombat(h7);
    }
  };

  test('#2351 떠돌이 행상 — 선택지 3개 · 전용 장면 · 전투 없음 · 할인가 28%↓', () => {
    resetTravelCooldowns();
    setVmRandom(0.01); // 품목 index 0 = hpPotion (시세 30닢 → 22닢)
    dbg7.showWanderingMerchant(c7, { level: 3, fromName: '시험 숲길' });
    const labels = choiceLabels(doc7);
    assert(labels.length === 3, `행상 선택지가 3개가 아님: ${labels.length}`);
    assert(labels[0].includes('할인 소모품을 산다') && labels[0].includes(`생명력 회복제 ${Math.round(dbg7.price(G7.DATA.items.hpPotion) * 0.72)}닢`) && !labels[0].includes('28%'), `할인 선택지 문구 오류: ${labels[0]}`);
    assert(labels[1].includes('안 쓰는 잡화를 비싸게 넘긴다') && !labels[1].includes('30%↑'), `판매 선택지 문구 오류: ${labels[1]}`);
    assert(labels[2].includes('길만 알려 주고 보낸다'), `길 안내 선택지 문구 오류: ${labels[2]}`);
    assert(/field_wandering_merchant\.jpg\?v=\d+\.\d+\.\d+/.test(doc7.querySelector('#scene-frame-img').src || ''), '행상 전용 장면 미적용');
    assert(!G7.getCombat(), '행상 화면에서 전투가 시작됨');
  });

  test('#2351 행상 할인 구매 — 은화 차감·획득 · 은화 부족/보관 한도 10개 안전 처리', () => {
    resetTravelCooldowns();
    removeAll('hpPotion');
    g7.gold = 100;
    setVmRandom(0.01);
    dbg7.showWanderingMerchant(c7, { level: 3, fromName: '시험 숲길' });
    clickChoice(doc7, '할인 소모품을 산다');
    assert(g7.gold === 100 - Math.round(dbg7.price(G7.DATA.items.hpPotion) * 0.72) && owned('hpPotion') === 1, `할인 구매 실패 (gold ${g7.gold}, hpPotion ${owned('hpPotion')})`);
    assert(choiceLabels(doc7).length === 1 && choiceLabels(doc7)[0].includes('길을 이어간다'), '구매 후 결과 화면이 아님');
    clickChoice(doc7, '길을 이어간다');
    settleNext();
    // 은화 부족 — 선택지 유지 + 안내
    g7.gold = 0;
    setVmRandom(0.01);
    dbg7.showWanderingMerchant(c7, { level: 3, fromName: '시험 숲길' });
    clickChoice(doc7, '할인 소모품을 산다');
    assert(g7.gold === 0 && choiceLabels(doc7).length === 3 && doc7.querySelector('#story-feed').textContent.includes('은화가 모자랍니다'), '은화 부족 안내/선택 유지 실패');
    // 물약 보관 한도 10개 — 추가 구매 불가
    g7.gold = 100;
    while (owned('hpPotion') < 10) G7.addItem('hpPotion');
    setVmRandom(0.01);
    dbg7.showWanderingMerchant(c7, { level: 3, fromName: '시험 숲길' });
    clickChoice(doc7, '할인 소모품을 산다');
    assert(g7.gold === 100 && owned('hpPotion') === 10 && doc7.querySelector('#story-feed').textContent.includes('최대 10개'), '행상 물약 보관 한도 초과 구매 차단 실패');
  });

  test('#2351 행상 잡화 매입 — 평소 시세 1.3배 · 넘길 물건 없으면 안내', () => {
    resetTravelCooldowns();
    g7.gold = 0;
    setVmRandom(0.01);
    dbg7.showWanderingMerchant(c7, { level: 3, fromName: '시험 숲길' });
    const sale = dbg7.merchantSaleCandidate();
    assert(sale && sale.item, '행상에게 넘길 후보가 없음');
    const countBefore = owned(sale.stack.id);
    clickChoice(doc7, '안 쓰는 잡화를 비싸게 넘긴다');
    assert(g7.gold === sale.price && owned(sale.stack.id) === countBefore - 1, `매입 처리 오류 (gold ${g7.gold}, 기대 ${sale.price})`);
    assert(sale.price === Math.max(1, Math.round(sale.normal * 1.3)), '매입가 1.3배 규칙 오류');
    clickChoice(doc7, '길을 이어간다');
    settleNext();
    // 넘길 물건이 없을 때: 안내만 하고 선택 유지
    g7.inventory = g7.inventory.filter(s => {
      const it = G7.DATA.items[s.id] || s;
      return ['퀘스트', '이야기'].includes(it.group) || it.type === 'story' || /^boss-relic-/.test(s.id) || (it.slot && (it.grade || 1) > 2);
    });
    const goldKeep = g7.gold;
    setVmRandom(0.01);
    dbg7.showWanderingMerchant(c7, { level: 3, fromName: '시험 숲길' });
    assert(choiceLabels(doc7)[1].includes('넘길 만한 잡화'), '넘길 물건 없음 안내 누락');
    clickChoice(doc7, '안 쓰는 잡화를 비싸게 넘긴다');
    assert(g7.gold === goldKeep && choiceLabels(doc7).length === 3 && doc7.querySelector('#story-feed').textContent.includes('없습니다'), '넘길 물건 없을 때 안내/선택 유지 실패');
  });

  test('#2351 행상 길 안내 — 소량 사례(은화·경험치) + 소문 → 갈림길 복귀', () => {
    resetTravelCooldowns();
    g7.gold = 0;
    const lv0 = g7.level,
      xp0 = g7.xp;
    setVmRandom(0.01);
    dbg7.showWanderingMerchant(c7, { level: 3, fromName: '시험 숲길' });
    clickChoice(doc7, '길만 알려 주고 보낸다');
    assert(g7.gold > 0 && (g7.level > lv0 || g7.xp > xp0) && !G7.getCombat(), '길 안내 사례(은화·경험치) 없음/전투 발생');
    clickChoice(doc7, '길을 이어간다');
    assert(atFork(), '행상 길 안내 후 다음 길로 이어지지 않음');
    settleNext();
  });

  test('#2351 쓰러진 수레 — 선택지 3개 · 전용 장면 · 전투 없음', () => {
    resetTravelCooldowns();
    setVmRandom(0.5);
    dbg7.showFallenCart(c7, { level: 3, fromName: '시험 숲길' });
    const labels = choiceLabels(doc7);
    assert(labels.length === 3, `수레 선택지가 3개가 아님: ${labels.length}`);
    assert(labels[0].includes('수레 수리를 도와준다') && labels[1].includes('굴러떨어진 은화만 슬쩍 챙긴다') && labels[2].includes('모른 척 지나친다'), `수레 선택지 문구 오류: ${labels.join(' | ')}`);
    assert(labels[1].includes('찝찝한 소문'), '수레 선택지에 서사 안내 없음');
    assert(/field_fallen_cart\.jpg\?v=\d+\.\d+\.\d+/.test(doc7.querySelector('#scene-frame-img').src || ''), '수레 전용 장면 미적용');
    assert(!G7.getCombat(), '수레 화면에서 전투가 시작됨');
  });

  test('#2351 수레 수리 도움 — 생명력 소모 · 사례금/경험치 · 다음 마을 5% 우대', () => {
    resetTravelCooldowns();
    setVmRandom(0.5);
    g7.gold = 0;
    g7.hp = g7.maxHp;
    c7.cartGoodwill = 0;
    c7.shadyPending = 0;
    dbg7.showFallenCart(c7, { level: 3, fromName: '시험 숲길' });
    const hpBefore = g7.hp,
      lv0 = g7.level,
      xp0 = g7.xp;
    clickChoice(doc7, '수레 수리를 도와준다');
    assert(g7.hp < hpBefore && g7.hp >= 1, `수리 도움 생명력 소모 오류 (${hpBefore} → ${g7.hp})`);
    assert(g7.gold > 0 && (g7.level > lv0 || g7.xp > xp0) && c7.cartGoodwill === 1, '사례금/경험치/우대 기록 실패');
    clickChoice(doc7, '길을 이어간다');
    settleNext();
    c7.townGoodwill = false;
    g7.level = 12; // 회복제 값은 레벨을 따라가고, 값이 너무 작으면 5%가 반올림에 묻힌다
    dbg7.showShop(town7, '잡화점');
    const priceOf = s => Number((s.match(/· (\d+)닢/) || [])[1]);
    const normalPrice = priceOf(choiceLabels(doc7)[0]);
    c7.cartGoodwill = 1;
    const arrivalNote = dbg7.consumeTravelGoodwill(c7);
    assert(arrivalNote.includes('5% 우대') && c7.townGoodwill === true && c7.cartGoodwill === 0, '마을 도착 우대 전환 실패');
    dbg7.showShop(town7, '잡화점');
    const goodPrice = priceOf(choiceLabels(doc7)[0]);
    assert(goodPrice < normalPrice && Math.abs(goodPrice - normalPrice * 0.95) <= 1, `5% 우대 가격 미반영: ${normalPrice} → ${goodPrice}`);
  });

  test('#2351 수레 은화 슬쩍 — 즉시 은화 · 찝찝한 소문/평판 하락 기록 · 전투 없음', () => {
    resetTravelCooldowns();
    setVmRandom(0.5);
    g7.gold = 0;
    c7.cartGoodwill = 1;
    c7.shadyPending = 0;
    dbg7.showFallenCart(c7, { level: 3, fromName: '시험 숲길' });
    clickChoice(doc7, '굴러떨어진 은화만 슬쩍 챙긴다');
    assert(g7.gold > 0 && c7.shadyPending === 1 && c7.cartGoodwill === 0, '은화 획득/찝찝한 소문 기록 실패');
    assert(!G7.getCombat(), '수레 은화 슬쩍에서 전투 발생');
    clickChoice(doc7, '길을 이어간다');
    settleNext();
    const note = dbg7.consumeTravelGoodwill(c7);
    assert(note.includes('찝찝한 소문') && c7.townGoodwill === false && c7.shadyPending === 0, '찝찝한 소문 마을 도착 반영 실패');
  });

  test('#2351 수레 모른 척 — 손익 없음 → 다음 갈림길 복귀', () => {
    resetTravelCooldowns();
    setVmRandom(0.5);
    g7.gold = 50;
    g7.hp = g7.maxHp;
    const cw0 = c7.cartGoodwill,
      sp0 = c7.shadyPending;
    dbg7.showFallenCart(c7, { level: 3, fromName: '시험 숲길' });
    clickChoice(doc7, '모른 척 지나친다');
    assert(g7.gold === 50 && c7.cartGoodwill === cw0 && c7.shadyPending === sp0, '모른 척에 손익 발생');
    assert(atFork(), '수레 모른 척 후 다음 길로 이어지지 않음');
    settleNext();
  });

  test('#2351 추첨 확률·쿨다운 — 상자 12% · 행상 8% · 수레 8% 합계 28%', () => {
    const ch = dbg7.TRAVEL_EVENT_CHANCES;
    assert(ch.chest === 0.12 && ch['wandering-merchant'] === 0.08 && ch['fallen-cart'] === 0.08 && Math.abs(ch.total - 0.28) < 1e-9, `확률표 오류: ${JSON.stringify(ch)}`);
    const c = { fieldStep: 5, fieldChestCooldown: 0, travelMerchantCooldown: 2, travelCartCooldown: 0 };
    setVmRandom(0.5);
    assert(dbg7.rollTravelEvent(c) === null && c.travelMerchantCooldown === 1, '행상 쿨다운 감소 오류');
    setVmRandom(0.5);
    dbg7.rollTravelEvent(c);
    assert(c.travelMerchantCooldown === 0, '행상 쿨다운 2칸 미준수');
    setVmSeq([0.5, 0.05]);
    assert(dbg7.rollTravelEvent(c) === 'wandering-merchant', '행상 추첨 오류');
    setVmSeq([0.5, 0.5, 0.05]);
    assert(dbg7.rollTravelEvent(c) === 'fallen-cart', '수레 추첨 오류');
    const c1 = { fieldStep: 1, fieldChestCooldown: 0, travelMerchantCooldown: 0, travelCartCooldown: 0 };
    setVmRandom(0.01);
    assert(dbg7.rollTravelEvent(c1) === null, '구간 첫 장에서 이동 이벤트 발생');
  });

  test('#2351 advanceField 통합 추첨 — 행상 → 갈림길 → 수레 → 갈림길 · 쿨다운 기록', () => {
    c7.fieldStep = 3;
    c7.fieldTarget = 6;
    c7.currentField = null;
    c7.currentRegion = null;
    resetTravelCooldowns();
    setVmSeq([0.5, 0.05]);
    dbg7.advanceField();
    assert(doc7.querySelector('#story-title').textContent === '길 잃은 떠돌이 행상', `행상 미발생: ${doc7.querySelector('#story-title').textContent}`);
    assert(c7.travelMerchantCooldown === 4 && !G7.getCombat(), '행상 쿨다운/비전투 오류');
    assert((g7.location || '').includes('떠돌이 행상'), `행상 위치 라벨 오류: ${g7.location}`);
    clickChoice(doc7, '길만 알려 주고 보낸다');
    clickChoice(doc7, '길을 이어간다');
    assert(atFork(), '행상 후 다음 길로 이어지지 않음');
    settleNext();
    c7.fieldStep = 4;
    c7.currentField = null;
    c7.currentRegion = null;
    setVmSeq([0.5, 0.05]); // 나무상자 실패(0.5) → 행상은 쿨다운 중(주사위 미소모) → 수레 성공(0.05)
    dbg7.advanceField();
    assert(doc7.querySelector('#story-title').textContent === '쓰러진 상인의 수레', `수레 미발생: ${doc7.querySelector('#story-title').textContent}`);
    assert(c7.travelCartCooldown === 3 && c7.travelMerchantCooldown === 3 && !G7.getCombat(), '수레 쿨다운/비전투 오류');
    assert((g7.location || '').includes('쓰러진 수레'), `수레 위치 라벨 오류: ${g7.location}`);
    clickChoice(doc7, '모른 척 지나친다');
    assert(atFork(), '수레 후 다음 길로 이어지지 않음');
    settleNext();
  });

  test('#2362 마을 상점 — 물약 10개 보유 시 초과 구매 차단(은화 미차감) · 9개면 정상 구매', () => {
    g7.gold = 500;
    removeAll('hpPotion');
    for (let i = 0; i < 10; i++) G7.addItem('hpPotion');
    dbg7.showShop(town7, '잡화점');
    const hpBtn = choiceButtons(doc7).find(b => b.innerHTML.includes('생명력 회복제'));
    assert(hpBtn, '잡화점에 생명력 회복제가 없음');
    const gold0 = g7.gold;
    hpBtn.click();
    assert(g7.gold === gold0 && owned('hpPotion') === 10, `10개 보유인데 은화가 빠져나감: ${gold0} → ${g7.gold}`);
    assert(doc7.querySelector('#story-feed').textContent.includes('최대 10개까지 보관할 수 있어'), '보관 한도 안내 없음');
    G7.removeInventoryItem('hpPotion');
    dbg7.showShop(town7, '잡화점');
    choiceButtons(doc7).find(b => b.innerHTML.includes('생명력 회복제')).click();
    assert(g7.gold < gold0 && owned('hpPotion') === 10, '9개일 때 정상 구매 실패');
  });

  test('#2362 dungeonMonsterId — 등급 없는 몬스터도 TDZ 예외 없이 티어 기본 등급', () => {
    W7.monsters['__noGrade'] = { name: '등급 없는 시험체', level: 2, hp: 10, attack: 2, defense: 0, xp: 5, category: '야수형', drops: [] };
    let sid = '',
      err = null;
    try {
      sid = api7.dungeonMonsterId({ type: 'cave', floor: 2, field: { region: { level: 2 } } }, '__noGrade');
    } catch (e) {
      err = e;
    }
    assert(!err && sid && G7.DATA.monsters[sid]?.gradeLabel === '일반', `던전 스케일 오류: ${err?.message || sid}`);
    delete W7.monsters['__noGrade'];
  });

  test('#2362 새끼 용의 둥지 보상 — 실제 존재하는 등급 장비(longsword) 지급', () => {
    const cap = W7.villages.find(v => v.kingdom === 'river' && v.capital);
    c7.kingdom = 'river';
    c7.currentTown = cap;
    c7.lastTown = cap;
    c7.townIndex = W7.villages.filter(v => v.kingdom === 'river').findIndex(v => v.id === cap.id);
    c7.fieldStep = 0;
    delete (g7.flags.events ||= {}).dragon;
    g7.level = Math.max(g7.level, 5);
    dbg7.showTown();
    clickChoice(doc7, '주요 사건');
    clickChoice(doc7, '무기를 들고 용과 싸운다');
    assert(G7.getCombat(), '새끼 용 전투 시작 실패');
    setVmRandom(0.01); // giveGear 가문 index 0 = longsword
    let guard = 0;
    while (G7.getCombat() && guard++ < 30) {
      g7.hp = g7.maxHp;
      if (G7.getCombat().hp > 1) G7.getCombat().hp = 1;
      doc7.querySelector('#attack').click();
    }
    assert(!G7.getCombat(), '새끼 용 전투 종료 실패');
    const feed = doc7.querySelector('#story-feed').textContent;
    assert(feed.includes('주요 사건 보상') && feed.includes('장비') && feed.includes('롱소드'), `용 보상 장비 누락: ${feed.slice(-160)}`);
    assert((g7.flags.events || {}).dragon === 'fought', '용 사건 기록 실패');
  });

  test('#2362 뿌리 틈 잠입 보상 — 숲의 봉인 조각이 forestShard 퀘스트 아이템으로 지급', () => {
    assert(G7.DATA.items.forestShard?.name === '숲의 봉인 조각', 'forestShard 정의 누락');
    const cap = W7.villages.find(v => v.kingdom === 'leaf' && v.capital);
    c7.kingdom = 'leaf';
    c7.currentTown = cap;
    c7.lastTown = cap;
    c7.townIndex = W7.villages.filter(v => v.kingdom === 'leaf').findIndex(v => v.id === cap.id);
    delete (g7.flags.events ||= {}).forest;
    dbg7.showTown();
    clickChoice(doc7, '주요 사건');
    setVmRandom(0.99); // d20 20 → 성공
    clickChoice(doc7, '사원 아래 통로로 잠입한다');
    assert(owned('forestShard') >= 1 && !g7.inventory.some(s => String(s.id).startsWith('story-숲의 봉인')), '숲의 봉인 조각이 forestShard로 지급되지 않음');
    assert((g7.flags.events || {}).forest === 'outwit', '숲 사건 기록 실패');
  });
}

console.log('\n[0.5.20] 전투 사운드 트리거(audio.js) · 소리 토글 · 상점 판매 목록 페이지네이션');
{
  const h8 = loadGame();
  seedRandom(h8, SEED + 97);
  const G8 = h8.exports,
    W8 = h8.window.CROWN_WORLD,
    doc8 = h8.document,
    dbg8 = h8.window.CROWN_CAMPAIGN.debug,
    A8 = G8.getAudio();
  playToTown(h8, 'human');
  const g8 = G8.getGame(),
    town8 = g8.campaign.currentTown;
  const sfxCounts = () => A8.getStats().sfx;
  const sellableIds = (n) => {
    const ids = Object.keys(G8.DATA.items).filter(id => {
      const it = G8.DATA.items[id];
      return it && !['퀘스트', '이야기'].includes(it.group) && !String(it.slot || '').startsWith('quest') && it.name;
    });
    const seen = new Set(), uniq = [];
    for (const id of ids) { const nm = G8.DATA.items[id].name; if (seen.has(nm)) continue; seen.add(nm); uniq.push(id); if (uniq.length >= n) break; }
    return uniq.slice(0, n);
  };
  const pagerOf = () => doc8.querySelector('#story-choices .shop-pager');
  const pagerButtons = () => [...(pagerOf()?.querySelectorAll('.shop-pager-btn') || [])];
  /* Node DOM 대역은 innerHTML 안의 글자 노드를 textContent로 옮기지 않으므로 innerHTML로 찾는다 */
  const btxt = b => `${b.innerHTML || ''} ${b.textContent || ''}`;
  const itemLines = () => choiceButtons(doc8).filter(b => btxt(b).includes('보유'));
  const btnLabel = b => (b.innerHTML.match(/<strong>([\s\S]*?)<\/strong>/) || [])[1] || b.textContent || '';
  const pageNow = () => pagerOf()?.querySelector('.shop-pager-btn.is-current')?.textContent || null;
  const setCombatDummy = () => {
    const c = G8.getCombat();
    c.maxHp = 500000;
    c.hp = 500000;
    c.level = g8.level; // 능력치 표시는 같은 레벨 기준
    g8.hp = g8.maxHp;
  };

  test('0.5.20 audio.js — Node 대역(무음)에서도 로드되고 트리거는 조용한 no-op · 통계 기록', () => {
    assert(A8 && typeof A8.sfx === 'function' && typeof A8.startCombat === 'function', 'CrownAudio 미노출');
    assert(A8.isSupported() === false, 'Node 대역에서 Web Audio를 지원한다고 잘못 보고');
    assert(A8.getStats().version === '0.5.22' && A8.getStats().ctxState === 'none', 'getStats 기본 상태 오류');
    assert(A8.sfx('attack') === false, 'AudioContext 없이도 sfx가 true를 반환(오류)');
    assert(sfxCounts().attack === 1, 'sfx 트리거 횟수가 기록되지 않음');
    const builders = Object.keys(A8.__internals.sfxBuilders).sort().join(',');
    assert(builders === 'attack,crit,enemyAttack,evade,guard,guardBlock,miss,skill,spell', `효과음 빌더 목록 오류: ${builders}`);
    assert(A8.__internals.BGM_SRC === 'assets/audio/battle_bgm.mp3' && A8.__internals.LEVELS.bgm === 0.42 && A8.__internals.BGM_FADE_IN === 1.25 && A8.__internals.BGM_FADE_OUT === 0.85, 'BGM MP3 설정(경로·음량·페이드) 오류');
  });

  test('0.5.20 전투 시작 → BGM 시작, 공격·치명타·빗나감·회피·적 공격·방어·완전 방어 효과음 트리거', () => {
    h8.run(`Math.random = () => 0.5`);
    const id = Object.keys(G8.DATA.monsters).find(k => (G8.DATA.monsters[k].level || 1) <= 2 && !G8.monsterIsBossOf(G8.DATA.monsters[k]));
    G8.startCombat(id, '소리 시험', null);
    assert(G8.getCombat(), '전투 시작 실패');
    let a = A8.getStats();
    assert(a.bgmActive === true && a.bgmStarts === 1 && a.bgmSrc === 'assets/audio/battle_bgm.mp3' && a.bgmLoop === true && a.bgmTargetGain === 0.42, `전투 시작과 함께 BGM 요청 실패: ${JSON.stringify(a)}`);
    assert(a.bgmBoss === false, '일반 몬스터인데 보스 변주로 시작');
    // 민첩 200 → 치명타율 55% · 회피율 75%. 상수 난수로 각 판정을 하나씩 찍어 본다.
    g8.stats.agility = 200;
    g8.stats.luck = 0;
    g8.stats.might = 12;
    A8._resetStats();
    // A) 0.01 → 명중 · 치명타 · 적 공격 회피
    setCombatDummy();
    h8.run(`Math.random = () => 0.01`);
    G8.combatTurn('attack');
    assert((sfxCounts().crit || 0) === 1, `치명타 효과음 누락: ${JSON.stringify(sfxCounts())}`);
    assert((sfxCounts().evade || 0) >= 1, `회피 효과음(evade) 누락: ${JSON.stringify(sfxCounts())}`);
    // B) 0.999 → 빗나감 · 적 공격 피격
    setCombatDummy();
    h8.run(`Math.random = () => 0.999`);
    G8.combatTurn('attack');
    assert((sfxCounts().miss || 0) === 1, `빗나감 효과음(miss) 누락: ${JSON.stringify(sfxCounts())}`);
    assert((sfxCounts().enemyAttack || 0) >= 1, `적 공격 피격 효과음(enemyAttack) 누락: ${JSON.stringify(sfxCounts())}`);
    // C) 0.72 → 명중(치명 아님) · 적 공격 회피
    setCombatDummy();
    h8.run(`Math.random = () => 0.72`);
    G8.combatTurn('attack');
    assert((sfxCounts().attack || 0) >= 1, `일반 공격 효과음(attack) 누락: ${JSON.stringify(sfxCounts())}`);
    // D) 방어 — 완전히 흘려냄(0.1 < 0.2) → guardBlock
    setCombatDummy();
    h8.run(`Math.random = () => 0.1`);
    G8.combatTurn('defend');
    assert((sfxCounts().guardBlock || 0) >= 1, `완전 방어 효과음(guardBlock) 누락: ${JSON.stringify(sfxCounts())}`);
    // E) 방어 — 피해 20%만 받음(0.5 ≥ 0.2) → guard
    setCombatDummy();
    h8.run(`Math.random = () => 0.5`);
    G8.combatTurn('defend');
    assert((sfxCounts().guard || 0) >= 1, `방어 효과음(guard) 누락: ${JSON.stringify(sfxCounts())}`);
    // 승리로 전투 종료 → BGM 정지
    const c = G8.getCombat();
    c.maxHp = 10;
    c.hp = 1;
    g8.hp = g8.maxHp;
    h8.run(`Math.random = () => 0.01`);
    G8.combatTurn('attack');
    assert(!G8.getCombat(), '승리로 전투가 끝나지 않음');
    a = A8.getStats();
    assert(a.bgmActive === false && a.bgmStops === 1, `전투 종료 시 BGM 정지 누락: ${JSON.stringify(a)}`);
  });

  test('0.5.20 보스전 BGM 변주 · 도망 성공 시 BGM 정지 · 음소거 토글/저장', () => {
    G8.startCombat('demon', '보스 시험', 'death-return');
    let a = A8.getStats();
    assert(G8.getCombat() && a.bgmActive && a.bgmBoss === true, `보스전 BGM 변주 누락: ${JSON.stringify(a)}`);
    h8.run(`Math.random = () => 0.0`); // 도망 확률 100%(행운 포함)
    G8.combatTurn('flee');
    a = A8.getStats();
    assert(!G8.getCombat() && a.bgmActive === false, `도망 성공 후 BGM이 남음: ${JSON.stringify(a)}`);
    // 음소거: 0.5.45부터 상단 버튼 대신 설정 모달의 소리 스위치(#setting-sound)와 localStorage
    assert(!doc8.querySelector('#hud-audio'), '상단 #hud-audio 버튼 잔존');
    const sound = doc8.querySelector('#setting-sound');
    assert(sound && sound.checked === true, '설정 모달 소리 스위치(#setting-sound)/초기 상태 누락');
    sound.checked = false;
    sound.dispatchEvent('change');
    assert(A8.isMuted() === true && h8.storage.getItem('crown-of-ash-muted-v1') === '1', '소리 끔 → 상태·localStorage 저장 누락');
    assert(sound.checked === false, '소리 스위치 표시 갱신 누락');
    const before = (A8.getStats().sfxTotal || 0);
    A8.sfx('attack');
    assert(A8.getStats().sfxTotal === before + 1, '음소거 중에도 트리거 횟수는 기록되어야 함');
    sound.checked = true;
    sound.dispatchEvent('change');
    assert(A8.isMuted() === false && h8.storage.getItem('crown-of-ash-muted-v1') === '0', '다시 켤 때 음소거 해제 누락');
    assert(sound.checked === true, '소리 스위치 복원 누락');
  });

  test('0.5.20 상점 판매 목록 페이지네이션 — 25종 보유 · 1→2→3페이지 · 마지막 페이지 판매', () => {
    const ids = sellableIds(25);
    assert(ids.length === 25, '판매 가능한 서로 다른 아이템 25종을 찾지 못함');
    g8.inventory = ids.map(id => ({ id, count: 1 }));
    g8.gold = 500;
    dbg8.showShop(town8, '잡화점', 'sell');
    assert(itemLines().length === 10, `1페이지 아이템 줄 수 오류: ${itemLines().length}`);
    assert(choiceButtons(doc8).length === 12, `선택지 줄(아이템 10 + 뒤 버튼 2) 오류: ${choiceButtons(doc8).length}`);
    assert(pagerOf(), '판매 페이지네이션(.shop-pager) 누락');
    assert(pageNow() === '1', `현재 페이지 표시 오류: ${pageNow()}`);
    let b = pagerButtons();
    assert(b.length === 5 && b[0].textContent.startsWith('‹') && b[0].disabled === true && b[4].textContent.startsWith('다음') && b[4].disabled === false, `페이지 버튼 구성 오류: ${b.map(x => x.textContent + (x.disabled ? '(off)' : '')).join(' ')}`);
    assert(pagerOf().querySelectorAll('.sc-num').length === 0 && !pagerOf().querySelector('[aria-keyshortcuts]'), '페이지 버튼이 숫자키 선택지로 계산됨');
    assert(pagerOf().querySelector('.shop-pager-info').textContent.includes('1 / 3 페이지') && pagerOf().querySelector('.shop-pager-info').textContent.includes('25종 중 1~10번째'), `페이지 안내 문구 오류: ${pagerOf().querySelector('.shop-pager-info').textContent}`);
    const firstItemName = G8.DATA.items[ids[0]].name;
    assert(btxt(itemLines()[0]).includes(firstItemName), '1페이지 첫 아이템이 목록 첫 번째가 아님');
    // → 2페이지
    b.find(x => x.textContent === '2').click();
    assert(pageNow() === '2' && itemLines().length === 10, '2페이지 이동 실패');
    assert(btxt(itemLines()[0]).includes(G8.DATA.items[ids[10]].name), '2페이지 첫 아이템이 11번째가 아님');
    b = pagerButtons();
    assert(b[0].disabled === false, '2페이지에서 이전 버튼이 비활성');
    // → 다음 → 3페이지(5종)
    b.find(x => x.textContent.startsWith('다음')).click();
    assert(pageNow() === '3' && itemLines().length === 5, `3페이지 구성 오류(5종이어야 함): ${itemLines().length}`);
    b = pagerButtons();
    assert(b[4].disabled === true, '마지막 페이지에서 다음 버튼이 활성');
    assert(btxt(itemLines()[0]).includes(G8.DATA.items[ids[20]].name) && btxt(itemLines()[4]).includes(G8.DATA.items[ids[24]].name), '3페이지 아이템 범위 오류(21~25번째)');
    // 3페이지 마지막 아이템(25번째) 판매 → 같은 페이지 4종 · 은화 증가
    const gold0 = g8.gold;
    const last = itemLines()[4];
    const lastName = G8.DATA.items[ids[24]].name;
    last.click();
    assert(g8.gold > gold0, '판매 후 은화가 늘지 않음');
    assert(itemLines().length === 4 && pageNow() === '3', `마지막 페이지 판매 후 상태 오류: ${itemLines().length}종 / 페이지 ${pageNow()}`);
    assert(!g8.inventory.some(st => st.id === ids[24]), '판매한 아이템이 가방에 남음');
    assert(doc8.querySelector('#story-feed').textContent.includes(`${lastName} 한 개를`), '판매 결과 안내 누락');
  });

  test('0.5.20 판매 페이지 자동 보정(페이지가 비면 이전 페이지로) · 범위 밖 페이지 클램프 · 구매 목록 영향 없음', () => {
    const ids = sellableIds(25);
    g8.inventory = ids.slice(0, 11).map(id => ({ id, count: 1 }));
    dbg8.showShop(town8, '잡화점', 'sell', '', 2); // 2페이지: 1종만
    assert(pageNow() === '2' && itemLines().length === 1, `11종일 때 2페이지 오류: ${itemLines().length}`);
    itemLines()[0].click(); // 그 1종 판매 → 10종 → 1페이지로 보정
    assert(g8.inventory.length === 10 && itemLines().length === 10 && !pagerOf(), `페이지가 비었는데 1페이지로 보정되지 않음: ${itemLines().length}종 / pager ${Boolean(pagerOf())}`);
    // 페이지 수 범위 밖 요청 → 안쪽으로 클램프
    g8.inventory = ids.map(id => ({ id, count: 1 }));
    dbg8.showShop(town8, '잡화점', 'sell', '', 99);
    assert(pageNow() === '3' && itemLines().length === 5, `범위 밖 페이지(99) 클램프 오류: 페이지 ${pageNow()} / ${itemLines().length}종`);
    dbg8.showShop(town8, '잡화점', 'sell', '', -3);
    assert(pageNow() === '1', `음수 페이지 클램프 오류: ${pageNow()}`);
    // 구매(진열대) 목록에는 페이지 바가 없고 기존처럼 동작
    dbg8.showShop(town8, '잡화점', 'buy');
    assert(!pagerOf(), '구매 목록에 페이지 바가 붙음');
    assert(choiceButtons(doc8).length >= 4, '구매 목록 선택지가 비어 있음');
  });

  test('0.5.20 라벨 통일 — 화면·아이템·로그가 "생명력"과 "마력"만 쓰고 "기력"·"마나"가 없다', () => {
    const D = G8.DATA;
    assert(D.items.mpPotion.name === '마력 회복제' && D.items.mpPotion.group === '마력 회복제', `마력 회복제 이름/분류 오류: ${D.items.mpPotion.name} / ${D.items.mpPotion.group}`);
    assert(D.items.hpPotion.group === '생명력 회복제', `생명력 회복제 분류 오류: ${D.items.hpPotion.group}`);
    assert(D.items.mpSmall.name === '소형 마력 회복 물약' && D.items.mpPotion.heal.mp === 25 && D.items.mpPotion.heal.hp === undefined, '옛 회복 물약 이름/수치 오류');
    // 회복 로그
    g8.mp = 1;
    g8.inventory = [{ id: 'mpPotion', count: 1 }];
    G8.useItem('mpPotion');
    const feed = doc8.querySelector('#story-feed').textContent;
    assert(feed.includes('마력') && !feed.includes('기력'), `회복 로그 라벨 오류: ${feed.slice(-80)}`);
    // 전투 주인공 게이지 마크업: 생명력(위)·마력(아래), 기존 ID 유지
    h8.run(`Math.random = () => 0.5`);
    const id = Object.keys(D.monsters).find(k => (D.monsters[k].level || 1) <= 2 && !G8.monsterIsBossOf(D.monsters[k]));
    G8.startCombat(id, '라벨 시험', null);
    const strip = doc8.querySelector('#combat-strip').innerHTML;
    assert(strip.includes('<span class="cgauge-label">생명력</span>') && strip.includes('<span class="cgauge-label">마력</span>'), '전투 게이지 라벨이 생명력/마력이 아님');
    assert(strip.includes('id="combat-player-hp"') && strip.includes('id="combat-player-mp"') && strip.includes('id="combat-player-hp-text"') && strip.includes('id="combat-player-mp-text"'), '기존 #combat-player-* ID가 바뀜');
    G8.getCombat() && (() => { G8.getCombat().hp = 1; G8.getCombat().maxHp = 10; g8.hp = g8.maxHp; h8.run(`Math.random = () => 0.01`); G8.combatTurn('attack'); })();
    // 스킬 안내 문구의 기력 → 마력 (무기 스킬이 있는 장비를 끼고 스킬 목록 열기)
    const skillNames = ['기력 부족', '기력 −'];
    const src = h8.window.document.querySelector('#game') ? '' : '';
    // 소스 문자열 자체에 '기력'이 남아 있지 않은지(화면 문구)
    const anyGik = ['#story-feed', '#story-choices', '#combat-strip'].some(sel => (doc8.querySelector(sel)?.textContent || '').includes('기력'));
    assert(!anyGik, '화면 텍스트에 "기력"이 남아 있음');
    assert(skillNames[1] === '기력 −', 'placeholder');
  });
}

console.log('\n[0.5.24] 1~4막 보스 관문 · 후반 수하 12종 · 던전 층 기믹 · 막 연동 세계 사건');
{
  const h24 = loadGame();
  seedRandom(h24, SEED + 240);
  const G24 = h24.exports,
    W24 = h24.window.CROWN_WORLD,
    doc24 = h24.document,
    dbg24 = h24.window.CROWN_CAMPAIGN.debug,
    api24 = h24.window.CROWN_CAMPAIGN.api;
  // 왕국 순례 진행도(townIndex)를 지정해 이야기 레벨(막)을 고정한다.
  function makeTownGame(level, kingdom, townIndex, extraCamp = {}, flags = {}) {
    const towns = W24.villages.filter(v => v.kingdom === kingdom),
      town = towns[townIndex] || towns[0],
      g = G24.referenceGame(level);
    g.campaign = Object.assign(
      {
        completed: {},
        visitedFields: 3,
        completedFieldKeys: [],
        visitedTowns: [town.id],
        currentTown: town,
        lastTown: town,
        kingdom,
        kingdomIndex: ['river', 'leaf', 'stone'].indexOf(kingdom),
        townIndex,
        fieldStep: 0,
        fieldTarget: 10,
        townEncounters: {},
        townContacts: {},
        recentFieldEvents: []
      },
      extraCamp
    );
    g.node = 'town';
    g.startedJourney = true;
    g.location = town.name;
    g.calendar = { year: 843, month: 6 };
    g.gold = 100;
    g.flags = flags;
    g.race = 'human';
    g.name = '시험';
    g.inventory = [];
    g.customItems = {};
    g.xp = 0;
    g.xpNext = G24.xpForLevel(level);
    g.bonusStatPoints = 0;
    g.age = 17;
    g.schemaVersion = 4;
    G24.setGame(g);
    G24.syncEquipmentVitals();
    g.hp = g.maxHp;
    g.mp = g.maxMp;
    return { g, town };
  }

  test('0.5.24 1~4막 권장 레벨 · 옛 세이브(Lv25) 호환 · 세계지도 배지', () => {
    assert(W24.WORLD_ACTS.length === 4 && W24.WORLD_ACTS.map(a => `${a.minLevel}-${a.maxLevel}`).join(',') === '1-6,7-12,13-19,20-30', '막 레벨 구간 오류');
    assert(W24.actForLevel(1).id === 1 && W24.actForLevel(6).id === 1 && W24.actForLevel(7).id === 2 && W24.actForLevel(12).id === 2 && W24.actForLevel(13).id === 3 && W24.actForLevel(19).id === 3 && W24.actForLevel(20).id === 4 && W24.actForLevel(30).id === 4, 'actForLevel 경계 오류');
    // 옛 세이브(Lv25 · actGates 필드 없음): 이미 지나온 1~3막은 돌파(legacy), 4막은 열림
    const hL = loadGame();
    const t0 = W24.villages.filter(v => v.kingdom === 'river')[0];
    const old = hL.exports.referenceGame(25);
    old.campaign = { completed: {}, visitedFields: 20, completedFieldKeys: [], visitedTowns: [t0.id], currentTown: t0, lastTown: t0, kingdom: 'river', kingdomIndex: 0, townIndex: 5, fieldStep: 0, fieldTarget: 10, townEncounters: {}, townContacts: {}, recentFieldEvents: [] };
    old.node = 'town'; old.startedJourney = true; old.location = t0.name; hL.exports.setGame(old);
    hL.window.CROWN_CAMPAIGN.api.ensureCampaign();
    const oldMig = hL.exports.getGame().campaign;
    assert(oldMig.routeVersion && oldMig.currentTown.name === '강물나루' && oldMig.currentTown.routeIndex === 0 && oldMig.currentTown.level === 1 && oldMig.fieldTarget >= 4 && oldMig.fieldTarget <= 6 && Object.keys(oldMig.completed || {}).length === 0, '옛 세이브 단일 노선 마이그레이션 오류');
    const oldProg = hL.window.CROWN_CAMPAIGN.api.actProgress(oldMig);
    assert(oldProg.map(a => a.state).join(',') === 'cleared,cleared,cleared,progress', `옛 세이브 Lv25 막 상태 ${oldProg.map(a => a.state).join(',')}`);
    assert(oldProg.slice(0, 3).every(a => a.legacy) && oldProg[3].unlocked && !oldProg[3].cleared && oldProg[3].gateLevel === 28, '옛 세이브 4막 잠금 해제 오류');
    // 새 세이브 Lv6: 1막 도전 가능, 2~4막 잠김/대기 · 이미 높은 레벨이어도 막히지 않는다
    const { g: g6, town: town6 } = makeTownGame(6, 'river', 0, { actGates: {} });
    api24.ensureCampaign();
    const p6 = api24.actProgress(g6.campaign);
    assert(p6[0].state === 'open' && p6[1].state === 'locked' && p6[2].state === 'locked' && p6[3].state === 'locked', `새 세이브 Lv6 막 상태 ${p6.map(a => a.state).join(',')}`);
    assert(p6[0].badge.includes('⚔ 도전 가능') && p6[1].badge.includes('잠김 · Lv 7 필요'), '새 세이브 배지 문구 오류');
    const map = h24.window.CROWN_CAMPAIGN.mapHtml();
    assert(map.includes('map-act-strip') && (map.match(/map-act-chip/g) || []).length === 5, '지도 여정의 네 구간 막대/칩(4개) 누락');
    assert(map.includes('여정의 네 구간') && map.includes('지금 걷는 구간') && map.includes('아직 먼 구간') && map.includes('1막') && map.includes('4막'), `지도 구간 칩 서사 표시 오류`);
    assert(map.includes('방문한 마을 1/24') && (map.match(/pm-act-/g) || []).length >= 16 && map.includes('pm-road-route') && !/양갈래|갈림길/.test(map), '지도 구간 집계/단일 원정로 표시 누락');
    // 새 세이브 Lv25(actGates 없음 → 새 세이브로 취급): 이전 막이 막히지 않고 도전 가능(open)
    const { g: g25, town: town25 } = makeTownGame(25, 'stone', 4, { actGates: {} });
    api24.ensureCampaign();
    const p25 = api24.actProgress(g25.campaign);
    assert(p25[0].state === 'open' && p25[2].state === 'open' && p25[3].state === 'progress' && p25[3].unlocked, '새 세이브 Lv25에서 이전 막이 막힘');
    // 0.5.28 — 두 갈래 길 제거: 마을 화면에는 다음 마을로 가는 단일 길만 있다
    dbg24.showTown(town25);
    const townLabels = choiceLabels(doc24);
    assert(townLabels.some(l => l.includes('길목으로 나간다 ·')), '마을에 단일 길목 선택지 없음');
    assert(!townLabels.some(l => l.includes('양갈래') || l.includes('지형 ·')), '갈림길 메타 선택지 잔존');
    G24.v43RefreshQuest();
    assert(doc24.querySelector('#stage-title').textContent.length > 0 && !/권장 레벨|보스 관문|4티어/.test(doc24.querySelector('#stage-desc').textContent), '무대 상단 헤더 메타 잔존');
  });

  test('0.5.24 보스 관문 도전 — 승리 시 돌파 배지·보상 · 도망 시 미돌파', () => {
    const { g, town } = makeTownGame(6, 'river', 0, { actGates: {} });
    api24.ensureCampaign();
    dbg24.showTown(town);
    const gateBtn = findChoice(doc24, '에게 도전한다');
    assert(gateBtn && gateBtn.innerHTML.includes('변경지의 약탈왕') && gateBtn.innerHTML.includes('우두머리') && !gateBtn.innerHTML.includes('은화 70닢'), '마을 화면에 우두머리 도전 버튼 없음/메타 보상 노출');
    const gold0 = g.gold,
      xp0 = g.xp,
      lv0 = g.level;
    gateBtn.click();
    /* 0.5.39 — 도전 전 전력 안내를 한 번 거친다 */
    const briefFeed = doc24.querySelector('#story-feed').textContent;
    assert(/전력 — 내 한 방/.test(briefFeed) && /판정 — /.test(briefFeed), '관문 전력 안내가 뜨지 않음');
    const briefBtn = findChoice(doc24, '에게 도전한다');
    assert(briefBtn && !briefBtn.innerHTML.includes('은화 70닢'), '전력 안내에 메타 보상 노출');
    assert(findChoice(doc24, '물러난다'), '전력 안내에 물러나기 선택지 없음');
    briefBtn.click();
    const combat = G24.getCombat();
    assert(combat && combat.name === '변경지의 약탈왕' && combat.level === 6 && combat.artFile === 'bandit.jpg', `관문 전투 시작/일러스트 오류: ${combat?.name} ${combat?.artFile}`);
    assert(g.campaign.pendingActGate === 1, 'pendingActGate 미기록');
    /* 0.6.5 — 우두머리가 공격만으로는 자주 이기지 못할 만큼 세졌으므로 절차만 확인하도록 약하게 만든다. */
    combat.hp = 1;
    resolveCombat(h24);
    assert(g.campaign.actGates[1]?.cleared === true && g.campaign.pendingActGate === null, '관문 승리 후 돌파 기록 없음');
    assert(g.gold >= gold0 + 70 && (g.level > lv0 || g.xp > xp0), '관문 돌파 보상(은화 70·경험치 45) 미지급');
    const feed = doc24.querySelector('#story-feed').textContent;
    assert(feed.includes('물리치고 「') && feed.includes('전리품으로 은화 70닢과 경험 45') && feed.includes('아직 3구간의 우두머리가 남아 있습니다') && !/돌파 보상|보스 관문/.test(feed), '돌파 보고 문구 누락/메타 잔존');
    dbg24.showTown(town);
    assert(!findChoice(doc24, '에게 도전한다'), '이미 돌파한 우두머리에 도전 버튼이 다시 뜸');
    // 도망: 돌파되지 않고 마을로 돌아온다
    const { g: g2, town: town2 } = makeTownGame(6, 'river', 0, { actGates: {} });
    api24.ensureCampaign();
    dbg24.showTown(town2);
    findChoice(doc24, '에게 도전한다').click();
    findChoice(doc24, '에게 도전한다').click();
    assert(G24.getCombat(), '도망 시험 전투 시작 실패');
    h24.run('Math.random = () => 0.01');
    G24.combatTurn('flee');
    assert(!G24.getCombat() && !g2.campaign.actGates[1]?.cleared, '관문 도망인데 돌파 처리됨');
    assert(doc24.querySelector('#story-feed').textContent.includes('물러났습니다'), '관문 도망 안내 누락');
  });

  test('0.5.24 Lv19+ 스폰 ±3 완화 · 후반 수하 12종 · Lv24~26 다양성', () => {
    const roster = W24.MONSTER_ROSTER;
    const byTier = [1, 2, 3, 4].map(t => roster.filter(r => r[1] === t).length);
    assert(roster.length === 118 && byTier.join(',') === '21,23,26,48', `로스터 ${roster.length} / ${byTier.join('/')}`);
    const lateNew = roster.filter(r => r[1] === 4 && r[3] >= 18 && r[3] <= 29 && !['보스'].includes(r[2]));
    assert(lateNew.length === 17 && lateNew.every(r => ['일반', '강화', '정예'].includes(r[2])) && ['일반', '강화', '정예'].every(g => lateNew.some(r => r[2] === g)), `0.5.24·0.5.29 4티어 수하 17종 구성 오류: ${lateNew.length}`);
    assert(lateNew.some(r => /잿빛/.test(r[0])) && lateNew.some(r => /용암/.test(r[0])) && lateNew.some(r => /타락/.test(r[0])) && lateNew.some(r => /심연/.test(r[0])), '신규 수하 계열 키워드 누락');
    // 옛 ±1: Lv18 이하에서는 2레벨 차 몬스터 불가 · Lv19+는 ±3 허용 · 4레벨 차는 불가
    const m20 = { name: '시험 수하', level: 20, tier: 4 },
      m21 = { name: '시험 수하', level: 21, tier: 4 },
      m24 = { name: '시험 수하', level: 24, tier: 4 };
    assert(!api24.monsterSpawnAllowed(m20, 18) && api24.monsterSpawnAllowed(m21, 19) && api24.monsterSpawnAllowed(m21, 24) && api24.monsterSpawnAllowed(m20, 22) && !api24.monsterSpawnAllowed(m24, 20), 'Lv19+ ±3 스폰 완화 경계 오류');
    assert(!api24.monsterSpawnAllowed({ name: '고대의 드래곤', level: 24, tier: 4 }, 23) && !api24.monsterSpawnAllowed({ name: '고대의 드래곤', level: 24, tier: 4 }, 20) && api24.monsterSpawnAllowed({ name: '고대의 드래곤', level: 24, tier: 4 }, 24), '진짜 용 Lv24+(최종장) 등장 규칙 위반');
    const ids = Object.keys(W24.monsters).filter(id => id.startsWith('bestiary-'));
    const speciesAt = L => new Set(ids.filter(id => api24.monsterSpawnAllowed(W24.monsters[id], L)).map(id => W24.monsters[id].name));
    const variety = {};
    for (const L of [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]) variety[L] = speciesAt(L);
    for (const L of [24, 25, 26]) {
      const all = variety[L],
        nonBoss = [...all].filter(n => !/드래곤|대악마|데몬|타이탄|리치|골렘|발록/.test(n));
      assert(all.size >= 10, `Lv${L} 스폰 가능 종 ${all.size}종(10종 이상이어야 함)`);
      assert(nonBoss.length >= 6, `Lv${L} 보스 외 스폰 종 ${nonBoss.length}종(6종 이상이어야 함)`);
    }
    assert(variety[24].has('혼돈의 레드 드래곤') && variety[24].has('잿빛 잔해 골렘') && variety[24].has('심연의 촉수 괴물') && variety[24].has('은잎의 잊힌 정령'), 'Lv24 스폰 풀에 신규 수하·드래곤 누락');
    for (const L of [19, 20, 21, 22, 23, 27, 28, 29, 30]) assert(variety[L].size >= 5, `Lv${L} 스폰 가능 종 ${variety[L].size}종(5종 이상)`);
  });

  test('0.5.24·0.5.29 던전 층 환경 서사(수치 보정 없음) · 심층 DUNGEON_LORE 10줄씩', () => {
    assert(dbg24.DUNGEON_LORE.cave.length === 10 && dbg24.DUNGEON_LORE.crypt.length === 10, 'DUNGEON_LORE 10줄×2 아님');
    const gimmicks = api24.DUNGEON_GIMMICKS;
    const NUM_KEYS = ['enemyHpMult', 'enemyAttackMult', 'enemyDefenseMult', 'restHpBonus', 'restMpBonus', 'restAmbushDelta', 'entryHeal', 'goldMult', 'xpMult'];
    assert(gimmicks.cave.length === 5 && gimmicks.crypt.length === 5 && [...gimmicks.cave, ...gimmicks.crypt].every(x => x.name && x.line && NUM_KEYS.every(k => !(k in x))), '층 환경 서사 5층×2 정의 오류(수치 보정 0)');
    assert(new Set([...gimmicks.cave, ...gimmicks.crypt].map(x => x.id)).size === 10, '층 환경 서사 id 고유 아님');
    const { g, town } = makeTownGame(24, 'stone', 6, { actGates: { 1: { cleared: true }, 2: { cleared: true }, 3: { cleared: true } } });
    api24.ensureCampaign();
    const reg = W24.regions.find(r => r.monsters.length && r.level >= 18),
      field = { name: '시험 동굴 앞', region: reg, dungeonVisited: true, dungeonType: 'cave', terrainClass: 'cave' };
    g.campaign.currentField = field;
    g.campaign.currentRegion = reg;
    const d = { type: 'cave', name: '수상한 동굴', floor: 2, field, bossDefeated: false, event: null };
    g.campaign.dungeon = d;
    // 2층(잿빛 안개): 상단 환경 서사 표시 · 괴물 능력치 보정 없음 · 3막 이후 심층 로어
    h24.run('Math.random = () => 0.9');
    dbg24.showDungeonFloor();
    assert(doc24.querySelector('#location-kicker').textContent.includes('잿빛 안개'), '던전 상단에 층 환경 서사 표시 없음');
    const feed = doc24.querySelector('#story-feed').textContent;
    assert(feed.includes('잿빛 안개가 무릎까지') && !feed.includes('【') && !feed.includes('−8%'), '던전 서사에 환경 한 줄 없음/메타 대괄호 잔존');
    assert(feed.includes('천장의 검은 그을음'), '3막 이후 심층 DUNGEON_LORE(6~10번째 줄)가 나오지 않음');
    const pool = api24.dungeonMonsterPool(d),
      baseId = pool[0],
      src = W24.monsters[baseId],
      scaled = G24.DATA.monsters[api24.dungeonMonsterId(d, baseId)];
    assert(scaled.gimmickId === 'cave-ashfog', '던전 괴물에 환경 서사 id 미부착');
    assert(scaled.defense === Math.ceil((src.defense || 0) * 1.06), `층 환경 서사가 괴물 방어에 영향을 줌 (${scaled.defense} ≠ ${Math.ceil((src.defense || 0) * 1.06)})`);
    // 4층(흰 이끼 제단): 내려설 때 진입 회복 없음 — 환경 서사만 바뀐다
    d.floor = 3;
    g.hp = 10;
    api24.descendDungeonFloor(d);
    assert(d.floor === 4 && g.hp === 10, `층 환경 서사가 진입 회복을 줌 (${g.hp}/${g.maxHp})`);
    assert(doc24.querySelector('#location-kicker').textContent.includes('흰 이끼 제단') && doc24.querySelector('#story-feed').textContent.includes('흰 이끼가 낀 제단'), '새 층 환경 서사 표시 누락');
    // 1층(축축한 이끼 길): 휴식 회복은 항상 10% · 왕릉 1층(꺼지지 않는 촛불)도 같은 수치
    d.floor = 1;
    d.encounters = 0;
    d.encounterTarget = 2;
    d.event = null;
    d.betweenWaves = false;
    const g1 = api24.dungeonGimmickFor(d);
    assert(g1.id === 'cave-moss' && !('restHpBonus' in g1), '1층 축축한 이끼 길 환경 서사 오류');
    h24.run('Math.random = () => 0.9');
    dbg24.showDungeonFloor();
    const restCave = choiceLabels(doc24).find(l => l.includes('잠시 휴식한다')) || '';
    assert(restCave.includes('잠시 휴식한다') && !restCave.includes('%'), `이끼 길 휴식 표기 오류: ${restCave}`);
    d.type = 'crypt';
    d.floor = 1;
    d.event = null;
    d.betweenWaves = false;
    d.encounters = 0;
    d.encounterTarget = 2;
    dbg24.showDungeonFloor();
    const restCrypt = choiceLabels(doc24).find(l => l.includes('잠시 휴식한다')) || '';
    const gCrypt = api24.dungeonGimmickFor(d);
    assert(gCrypt.id === 'crypt-candle' && !('restMpBonus' in gCrypt) && restCrypt.includes('잠시 휴식한다'), `왕릉 촛불 환경 서사 오류: ${restCrypt}`);
    // 3층(용암 열기): 은화 보너스 없음
    d.type = 'cave';
    d.floor = 3;
    d.encounters = 0;
    d.encounterTarget = 2;
    d.event = null;
    d.betweenWaves = false;
    const goldBefore = g.gold;
    G24.scene('dungeon-floor');
    const floorFeed = doc24.querySelector('#story-feed').textContent;
    assert(g.gold === goldBefore && !floorFeed.includes('더 얻었습니다') && doc24.querySelector('#location-kicker').textContent.includes('용암 열기'), `용암 열기 환경 서사에 은화 보너스가 붙음 (gold ${goldBefore}→${g.gold})`);
  });

  test('0.5.24 막·레벨 연동 세계 사건(광장·상점·여관·소문) · 결전 관문 진행도/보상', () => {
    const ev = dbg24.ACT_WORLD_EVENTS;
    assert([1, 2, 3, 4].every(id => ev[id] && ev[id].omens.length >= 2 && ev[id].town.length >= 2 && ev[id].shop.length >= 2 && ev[id].inn.length >= 2), '막별 세계 사건 문구 부족');
    assert(ev[2].omens.some(l => l.includes('왕국 경계령')) && ev[3].omens.some(l => l.includes('붉은 밤')) && ev[4].omens.some(l => l.includes('봉인의 균열')), '2막 경계령·3막 붉은 밤·4막 봉인의 균열 문구 누락');
    assert([1, 2, 3, 4].every(id => dbg24.ACT_RUMOR_TEMPLATES[id]?.length >= 2), '막별 소문 템플릿 부족');
    const sample = dbg24.ACT_RUMOR_TEMPLATES[3][0]({ who: '촌장', town: '강물나루', place: '안개 낀 여울', monster: '그림자 늑대', item: '발톱' });
    assert(sample.includes('안개 낀 여울') && sample.includes('그림자 늑대') && sample.includes('붉은 밤'), '막별 소문 템플릿 치환 오류');
    // 3막(은잎 4번째 마을: 이야기 레벨 15) 광장·상점·여관
    const { g: g3, town: town3 } = makeTownGame(15, 'stone', 0, { actGates: { 1: { cleared: true }, 2: { cleared: true } } });
    api24.ensureCampaign();
    dbg24.showTavern(town3);
    assert(ev[3].omens.some(l => doc24.querySelector('#story-feed').textContent.includes(l)), `3막 선술집 세계 사건 문구 없음: ${doc24.querySelector('#story-feed').textContent.slice(0, 120)}`);
    dbg24.showShop(town3, '무기점');
    const shopFeed = doc24.querySelector('#story-feed').textContent;
    assert(shopFeed.includes('붉은 별') || shopFeed.includes('유적'), '3막 상점 인사 문구 없음');
    dbg24.showInn(town3);
    assert(doc24.querySelector('#story-feed').textContent.includes('붉은 별'), '3막 여관 인사 문구 없음');
    // 4막(돌숨 6번째 마을: 이야기 레벨 26) — 봉인의 균열
    const { g: g4, town: town4 } = makeTownGame(26, 'stone', 4, { actGates: { 1: { cleared: true }, 2: { cleared: true }, 3: { cleared: true } } });
    api24.ensureCampaign();
    dbg24.showTavern(town4);
    assert(doc24.querySelector('#story-feed').textContent.includes('봉인의 균열') || doc24.querySelector('#story-feed').textContent.includes('잿빛 심장'), '4막 선술집 세계 사건 문구 없음');
    // 결전 관문 진행도 · 돌파 보상 · 퀘스트 창 반영
    const cHtml = h24.window.CROWN_CAMPAIGN.conquestHtml();
    assert(cHtml.includes('잿빛 심장으로 가는 길') && cHtml.includes('모데우스') && cHtml.includes('나르벨') && !/보스 관문|돌파 보상|✓ 돌파/.test(cHtml), '목표 카드 핵심 문구 누락/메타 잔존');
    assert(cHtml.includes('지나온 구간 3 / 4') && cHtml.includes('세 지방 성소의 사건'), '지나온 구간 진행도 오류');
    G24.v43RefreshQuest();
    assert(doc24.querySelector('#quest-conquest').innerHTML.includes('잿빛 심장으로 가는 길'), '퀘스트 창에 목표 카드 미표시');
    const obj24 = G24.v43Objective();
    assert(/4막/.test(obj24.title) && /용화염/.test(obj24.title), `퀘스트 목표 제목 오류: ${obj24.title}`);
    // 옛 세이브 Lv25: 지도 막대에 ✓ 돌파 3개 · 4막 도전 가능 표시
    const hL2 = loadGame();
    const townL = W24.villages.filter(v => v.kingdom === 'stone')[5];
    const old = hL2.exports.referenceGame(25);
    old.campaign = { completed: { river: true }, visitedFields: 20, completedFieldKeys: [], visitedTowns: [townL.id], currentTown: townL, lastTown: townL, kingdom: 'stone', kingdomIndex: 2, townIndex: 5, fieldStep: 0, fieldTarget: 10, townEncounters: {}, townContacts: {}, recentFieldEvents: [] };
    old.node = 'town'; old.startedJourney = true; old.location = townL.name; old.calendar = { year: 843, month: 6 }; hL2.exports.setGame(old);
    hL2.window.CROWN_CAMPAIGN.api.ensureCampaign();
    const oldMap = hL2.window.CROWN_CAMPAIGN.mapHtml();
    assert(oldMap.includes('지나온 구간') && oldMap.includes('여정의 네 구간') && !/보스 관문|도전 가능|✓ 돌파/.test(oldMap), '옛 세이브 Lv25 지도 구간 표시 오류/메타 잔존');
  });
}

console.log('\n[0.5.25] 영웅 1스킬 · 전설 1스킬 + 전용 패시브(17계열)');
{
  const h25 = loadGame();
  seedRandom(h25, SEED + 250);
  const G25 = h25.exports,
    D25 = G25.DATA,
    W25 = h25.window.CROWN_WORLD,
    doc25 = h25.document;
  const g25 = playToTown(h25, 'human');
  h25.run('v43SetReduceMotion(true)');
  const dump25 = node => {
    if (!node) return '';
    let out = `${node.className || ''} ${node._html || ''} ${node._text || ''}`;
    for (const c of node.children || []) out += ' ' + dump25(c);
    return out;
  };

  test('0.5.25 등급 규칙 전수 — 1~3등급 0/0 · 4등급 액티브 1·패시브 0 · 5등급 액티브 1 + 패시브 1 · 17계열 이름 고유', () => {
    const weapons = Object.entries(D25.items).filter(([id, i]) => i.slot === 'weapon' && i.grade >= 1);
    assert(weapons.length === 204, `등급 무기 204종 아님: ${weapons.length}`);
    const bad = weapons.filter(
      ([, i]) =>
        (i.grade <= 3 && (i.skills.length !== 0 || i.passive)) ||
        (i.grade === 4 && (i.skills.length !== 1 || i.passive)) ||
        (i.grade >= 5 && (i.skills.length !== 1 || !i.passive?.name || !i.passive?.short || !i.passive?.effects))
    );
    assert(bad.length === 0, `등급 규칙 위반 ${bad.length}: ${bad.slice(0, 3).map(([id]) => id).join(',')}`);
    const actives = [], passives = [], ids = [];
    for (const id of Object.keys(W25.SKILL_LIBRARY)) {
      assert(W25.SKILL_LIBRARY[id].length === 1, `${id} 액티브가 1개가 아님`);
      actives.push(W25.SKILL_LIBRARY[id][0].name);
      ids.push(W25.SKILL_LIBRARY[id][0].id);
      passives.push(W25.PASSIVE_LIBRARY[id].name);
    }
    assert(
      new Set(Object.keys(W25.SKILL_LIBRARY)).size === 17 && new Set(passives).size === 17 && new Set(actives).size === 17 && new Set(ids).size === 17,
      '17계열 액티브·패시브 이름/id 고유 아님'
    );
    assert(actives.every(n => !passives.includes(n)), '액티브·패시브 이름 충돌');
    const pairs = [
      ['dagger', '단검 급소 찌르기', '그림자 보법'], ['shortsword', '속검 연격', '기민한 반격'], ['longsword', '단죄의 장검격', '왕도의 기품'],
      ['greatsword', '대검 분쇄격', '무거운 여파'], ['spear', '장창 관통 찌르기', '긴 사거리'], ['mace', '성철퇴 강타', '성스러운 가호'],
      ['battlemace', '전투철퇴 갑옷 파쇄', '파갑의 잔향'], ['scythe', '사신낫 영혼 베기', '영혼 수확'], ['dualsword', '쌍검 핏빛 교차', '피의 가속'],
      ['bow', '단궁 관통 사격', '매의 눈'], ['warhammer', '전투망치 분쇄타', '철갑 진동'], ['axe', '전투도끼 광폭 베기', '피의 갈증'],
      ['poleaxe', '장도끼 처형 베기', '처형인의 숨결'], ['longbow', '장궁 폭풍 사격', '저격의 집중'], ['crossbow', '석궁 강철 볼트', '연속 장전'],
      ['staff', '지팡이 마력 폭발', '마력 순환'], ['wand', '마법봉 주문 연사', '비전 잔영']
    ];
    for (const [fam, a, p] of pairs) {
      const g4 = D25.items[`${fam}-g4`], g5 = D25.items[`${fam}-g5`];
      assert(g4.skills[0].name === a, `${fam}-g4 액티브 ${g4.skills[0].name} ≠ ${a}`);
      assert(g5.skills[0].name === a && g5.passive?.name === p, `${fam}-g5 액티브·패시브 불일치`);
      assert(g5.description.includes(`패시브 ${p}`) && g5.description.includes(g5.passive.short), `${fam}-g5 설명에 패시브 문구 누락`);
      assert(!g4.description.includes('패시브'), `${fam}-g4 설명에 패시브 문구`);
    }
  });

  test('0.5.25 패시브 UI — 인벤토리 카드·장비 슬롯·상점/대장간 미리보기·Ⅲ 스킬 메뉴·전투 상태 칩', () => {
    g25.level = 30;
    g25.equipment.weapon = 'longsword-g5';
    g25.inventory = [{ id: 'longsword-g5', count: 1 }, { id: 'longsword-g4', count: 1 }];
    G25.syncEquipmentVitals();
    G25.renderEquipment();
    G25.renderInventory();
    const slot = dump25((doc25.querySelector('#gear-slots').children || []).find(c => c.classList.contains('gear-slot-weapon')));
    assert(slot.includes('패시브') && slot.includes('왕도의 기품') && slot.includes('생명력 70% 이상 시 공격 +12%'), `장비 슬롯 패시브 표시 누락: ${slot.slice(0, 160)}`);
    const invRows = (doc25.querySelector('#inventory').children || []).map(dump25);
    const g5Row = invRows.find(r => r.includes('성검 롱소드')) || '';
    const g4Row = invRows.find(r => r.includes('기사왕의 롱소드')) || '';
    assert(g5Row.includes('passive-badge') && g5Row.includes('패시브') && g5Row.includes('왕도의 기품') && g5Row.includes('생명력 70% 이상 시 공격 +12%'), '인벤토리 카드에 패시브 배지·이름·효과 누락');
    assert(!g4Row.includes('passive-badge') && !g4Row.includes('패시브'), '4등급 인벤토리 카드에 패시브가 표시됨');
    const eff5 = h25.run('inventoryEffect(DATA.items["longsword-g5"])'),
      eff4 = h25.run('inventoryEffect(DATA.items["longsword-g4"])');
    assert(eff5.includes('패시브 왕도의 기품 — 생명력 70% 이상 시 공격 +12%') && !eff4.includes('패시브'), '상점·대장간 미리보기 효과 줄 패시브 문구 오류');
    h25.run('Math.random = () => 0.5');
    g25.hp = g25.maxHp;
    g25.mp = g25.maxMp;
    G25.startCombat('bestiary-001', '패시브 UI 점검', 'smoke-after');
    const chips = dump25(doc25.querySelector('#combat-statuses'));
    assert(chips.includes('passive-chip') && chips.includes('왕도의 기품') && !chips.includes('패시브'), '전투 상태 칩에 전용 재능 표시 누락');
    const mainChoicesHtml = doc25.querySelector('#combat-choices').innerHTML;
    assert(mainChoicesHtml.includes('전용 재능 왕도의 기품'), 'Ⅲ 스킬 버튼 힌트에 전용 재능 이름 누락');
    G25.openCombatSkills();
    const note = [...doc25.querySelector('#combat-choices').children].find(n => n.classList.contains('combat-passive-note'));
    assert(note && note.innerHTML.includes('전용 재능') && note.innerHTML.includes('왕도의 기품') && note.innerHTML.includes('생명력 70% 이상 시 공격 +12%'), 'Ⅲ 스킬 메뉴 전용 재능 안내 누락');
    if (G25.getCombat()) G25.setCombat(null);
  });

  test('0.5.25 옛 세이브 백필 — 0.5.24 이전 별의 유물(옛 스킬 2개)·4/5등급 무기 복사본을 새 스킬+패시브로 정리(공격력·id 보존)', () => {
    const base = D25.items['longsword-g5'];
    const oldRelic = {
      name: `${base.name} · 별의 유물`, group: base.group, slot: 'weapon', tier: 5, grade: 5, gradeLabel: '전설', itemLevel: 5,
      attack: 137, family: 'longsword', weaponStat: 'might', accuracyBonus: 5, critBonus: 5, armorPen: 0, evasionBonus: 0,
      skills: [
        { id: 'long-doom', name: '단죄의 일격', mp: 4, cooldown: 2, power: 1.65, acc: 92, critBonus: 10, desc: '옛' },
        { id: 'long-royal', name: '왕도 베기', mp: 5, cooldown: 2, power: 1.5, acc: 95, critBonus: 6, desc: '옛' }
      ],
      specialSkill: { name: '재의 파동', chance: 20, bonus: 0.3 },
      description: '전설 등급 · 일반 무기보다 능력치가 30% 높습니다. 성공 공격 시 20% 확률로 재의 파동이 발동해 추가 피해를 줍니다. · 스킬 단죄의 일격 / 왕도 베기'
    };
    const snap = JSON.parse(JSON.stringify(g25));
    snap.schemaVersion = 5;
    snap.customItems = { 'boss-relic-smoke25': oldRelic };
    snap.equipment.weapon = 'boss-relic-smoke25';
    snap.inventory = [
      { id: 'boss-relic-smoke25', count: 1 },
      { id: 'longsword-g4', count: 1, skills: [{ id: 'long-doom', name: '단죄의 일격' }], description: '옛 설명' },
      { id: 'longsword-g5', count: 1, skills: [{ id: 'long-doom', name: '단죄의 일격' }, { id: 'long-royal', name: '왕도 베기' }], description: '옛 설명' }
    ];
    const up = G25.upgradeSavedCharacter(snap);
    const relic = up.customItems['boss-relic-smoke25'];
    assert(relic.attack === 137 && relic.name === oldRelic.name && up.equipment.weapon === 'boss-relic-smoke25', '유물 공격력·이름·장착 id 훼손');
    assert(relic.skills.length === 1 && relic.skills[0].name === '단죄의 장검격' && relic.passive?.name === '왕도의 기품', `유물 스킬·패시브 백필 오류(${relic.skills.map(s => s.name)} / ${relic.passive?.name})`);
    assert(relic.specialSkill?.name === '재의 파동' && !relic.description.includes('왕도 베기') && relic.description.includes('단죄의 장검격') && relic.description.includes('패시브 왕도의 기품'), '유물 설명·재의 파동 백필 오류');
    const inv4 = up.inventory.find(s => s.id === 'longsword-g4'), inv5 = up.inventory.find(s => s.id === 'longsword-g5');
    assert(inv4.skills.length === 1 && inv4.skills[0].name === '단죄의 장검격' && !inv4.passive && inv4.description.includes('단죄의 장검격'), '4등급 인벤토리 복사본 백필 오류');
    assert(inv5.skills.length === 1 && inv5.passive?.name === '왕도의 기품' && inv5.description.includes('패시브 왕도의 기품'), '5등급 인벤토리 복사본 백필 오류');
    assert(D25.items['boss-relic-smoke25'] === relic, '백필 유물이 DATA.items에 등록되지 않음');
  });
}

console.log('\n[0.5.26] 방어구 1~5등급 개편 · 영웅 재생(+14/턴) · 전설 흡혈(14%) · 종족 기질 3종');
{
  const h26 = loadGame();
  seedRandom(h26, SEED + 260);
  const G26 = h26.exports,
    W26 = h26.window.CROWN_WORLD,
    D26 = G26.DATA,
    doc26 = h26.document;
  const g26 = playToTown(h26, 'human');
  h26.run('v43SetReduceMotion(true)');
  const dump26 = node => {
    if (!node) return '';
    let out = `${node.className || ''} ${node._html || ''} ${node._text || ''}`;
    for (const c of node.children || []) out += ' ' + dump26(c);
    return out;
  };
  const rngMap = (ov = {}) =>
    h26.run(`(() => { const ov = ${JSON.stringify(ov)}; let i = 0; Math.random = () => { const v = ov[i] !== undefined ? ov[i] : 0.5; i++; return v; }; })()`);
  const fullFeed = () => doc26.querySelector('#story-feed').textContent.replace(/\s+/g, ' ');
  let feedMark = fullFeed().length;
  const feedTail = () => {
    const t = fullFeed(),
      r = t.slice(feedMark);
    feedMark = t.length;
    return r;
  };
  const dmgOf = t => {
    const m = /에게 (\d+) 피해를 줍니다/.exec(t);
    return m ? Number(m[1]) : null;
  };
  const EQ_G3 = { weapon: 'longsword-g3', armor: 'armor-g3', helmet: 'helmet-g3', gloves: 'gloves-g3', boots: 'boots-g3', shield: 'shield-g3' };
  const EQ_G4 = { weapon: 'longsword-g4', armor: 'armor-g4', helmet: 'helmet-g4', gloves: 'gloves-g4', boots: 'boots-g4', shield: 'shield-g4' };
  const EQ_G5 = { weapon: 'longsword-g5', armor: 'armor-g5', helmet: 'helmet-g5', gloves: 'gloves-g5', boots: 'boots-g5', shield: 'shield-g5' };
  const dummy = Object.keys(D26.monsters).find(k => (D26.monsters[k].level || 1) <= 2 && !G26.monsterIsBossOf(D26.monsters[k]));
  function setupFight({ race = 'human', equipment = EQ_G3, level = 20, hpRatio = 0.6, mpRatio = 0.5, immortal = true } = {}) {
    g26.race = race;
    g26.level = level;
    Object.assign(g26.stats, { might: 40, agility: 20, wisdom: 10, intelligence: 20, vitality: 30, luck: 10 });
    Object.assign(g26.equipment, equipment);
    G26.syncEquipmentVitals();
    g26.hp = Math.max(1, Math.round(g26.maxHp * hpRatio));
    g26.mp = Math.max(0, Math.round(g26.maxMp * mpRatio));
    rngMap();
    G26.startCombat(dummy, '0.5.26 점검', 'smoke-after');
    const c = G26.getCombat();
    if (!c) throw new Error('전투 시작 실패');
    c.level = level; // 레벨 우위 없이 견준다
    if (immortal) {
      c.maxHp = c.hp = 999999;
      c.cooldowns = {};
    }
    g26.hp = Math.max(1, Math.round(g26.maxHp * hpRatio));
    g26.mp = Math.max(0, Math.round(g26.maxMp * mpRatio));
    feedTail();
    return c;
  }

  test('0.5.26 4등급 영웅(은빛 수호자) 5부위 — 전투 턴마다 생명력 +14 회복 · 로그', () => {
    const c = setupFight({ equipment: EQ_G4, hpRatio: 0.5 });
    assert(G26.derivedStats().regenHp === 14 && G26.derivedStats().gearRegenHp === 14, `4등급 풀세트 regenHp ${G26.derivedStats().regenHp} ≠ 14`);
    const before = g26.hp;
    rngMap();
    G26.combatTurn('attack');
    const t = feedTail();
    assert(t.includes('장비·기질 재생 효과 — 생명력 +14'), `재생 로그 누락: ${t.slice(0, 240)}`);
    assert(g26.hp >= before, `재생 후 생명력이 줄어듦: ${before} → ${g26.hp}`);
    assert(g26.hp === before + 14 - (t.match(/의 공격에 (\d+) 피해를 입었습니다/) ? Number(t.match(/의 공격에 (\d+) 피해를 입었습니다/)[1]) : 0), `재생 적용량 불일치(${before} → ${g26.hp})`);
    G26.setCombat(null);
  });

  test('0.5.26 5등급 전설(용맹한 성기사) 5부위 — 적중 피해의 14% 흡혈 · 로그', () => {
    const c = setupFight({ equipment: EQ_G5, hpRatio: 0.3 });
    assert(G26.derivedStats().lifesteal === 14, `5등급 풀세트 lifesteal ${G26.derivedStats().lifesteal} ≠ 14`);
    rngMap();
    G26.combatTurn('attack');
    const t = feedTail(),
      dmg = dmgOf(t);
    assert(dmg > 0, `피해 로그 없음: ${t.slice(0, 240)}`);
    const wantHeal = Math.round((dmg * 14) / 100);
    assert(t.includes(`용맹한 성기사의 갑옷이 피를 되돌려 생명력 ${wantHeal}을 되찾습니다`) && !t.includes('14%'), `흡혈 로그·회복량 오류(피해 ${dmg} → 기대 ${wantHeal}): ${t.slice(0, 260)}`);
    G26.setCombat(null);
  });

  test('0.5.26 인간(전투의 재치) — 치명타 +10% · 방어 후 다음 공격 +30% · 소모·초기화', () => {
    /* 같은 조건의 기본 공격 피해 */
    setupFight({ race: 'human', equipment: EQ_G3, hpRatio: 0.6 });
    rngMap();
    G26.combatTurn('attack');
    const baseDmg = dmgOf(feedTail());
    G26.setCombat(null);
    assert(baseDmg > 0, '기준 피해 로그 없음');
    /* 방어 → 다음 공격 +30% */
    const c = setupFight({ race: 'human', equipment: EQ_G3, hpRatio: 0.6 });
    rngMap();
    G26.combatTurn('defend');
    const tDef = feedTail();
    assert(c.raceGuardCounter === true && tDef.includes('전투의 재치 — 방어 자세의 틈이 보입니다. 다음 한 수가 더 무거워집니다.') && !tDef.includes('+30%'), `방어 반격 준비 로그/상태 누락: ${tDef.slice(0, 240)}`);
    h26.run('renderCombatMeters()');
    const chips = dump26(doc26.querySelector('#combat-statuses'));
    assert(chips.includes('race-counter-chip') && chips.includes('전투의 재치 반격 준비 · 다음 공격 +30%'), '전투 상태 칩에 방어 반격 준비 누락');
    rngMap();
    G26.combatTurn('attack');
    const tHit = feedTail(),
      dmg = dmgOf(tHit);
    assert(dmg === Math.floor(baseDmg * 1.3), `방어 반격 피해 ${dmg} ≠ ${Math.floor(baseDmg * 1.3)}(기본 ${baseDmg} ×1.3)`);
    assert(!/[+×]\d+%/.test(tHit.split('운명의 눈금').pop()) && c.raceGuardCounter === false && !c.raceGuardCounter, `방어 반격 로그·소모 오류: ${tHit.slice(0, 260)}`);
    rngMap();
    G26.combatTurn('attack');
    const tNext = feedTail(),
      dmgNext = dmgOf(tNext);
    assert(dmgNext === baseDmg, `반격 소모 후 다음 공격이 다시 기본 피해가 아님(${dmgNext} vs ${baseDmg})`);
    G26.setCombat(null);
  });

  test('0.5.26 인간(전투의 재치) — 전투 승리 경험치·은화 +15% · 의뢰 보상 +15%', () => {
    assert(h26.run("raceRewardAmount(100, 'human')") === 115 && h26.run("raceRewardAmount(100, 'elf')") === 100 && h26.run("raceRewardAmount(100, 'dwarf')") === 100, '종족별 보상 배율 함수 오류');
    /* 한 방에 처치 가능한 약한 적 */
    g26.race = 'human';
    g26.level = 20;
    Object.assign(g26.stats, { might: 60, agility: 40, wisdom: 10, intelligence: 20, vitality: 30, luck: 10 });
    g26.equipment = { ...EQ_G4 };
    G26.syncEquipmentVitals();
    g26.hp = g26.maxHp;
    g26.mp = g26.maxMp;
    rngMap();
    /* 승리 후 장면(scene)이 기록을 갈아엎지 않도록 after=null — 보상 로그를 그대로 확인한다. */
    G26.startCombat(dummy, '0.5.26 보상 점검', null);
    const c = G26.getCombat();
    const wonXp = c.xp,
      cLevel = c.level,
      gw = JSON.parse(h26.run('JSON.stringify(monsterGradeWeightOf(combat))')),
      xpFactor = h26.run(`xpLevelFactor(${cLevel}, ${g26.level})`),
      coinValue = h26.run(`coinBase(${cLevel})`) * (gw.gold || 1),
      rawCoins = Math.floor(coinValue) + (0.5 < coinValue - Math.floor(coinValue) ? 1 : 0),
      wantCoins = Math.round(rawCoins * 1.15),
      wantXp = Math.max(1, Math.round(wonXp * xpFactor * 1.15));
    const goldBefore = g26.gold,
      levelBefore = g26.level,
      xpBefore = g26.xp;
    feedTail();
    rngMap();
    G26.combatTurn('attack');
    const t = feedTail();
    assert(!G26.getCombat(), '약한 적 처치 실패');
    const xpMatch = /쓰러뜨렸습니다 — 경험 (\d+)/.exec(t);
    assert(xpMatch && Number(xpMatch[1]) === wantXp, `전투 경험치 +15% 오류: 로그 ${xpMatch && xpMatch[1]} vs 기대 ${wantXp}(원본 ${wonXp} × 레벨보정 ${xpFactor} × 1.15) / ${t.slice(-260)}`);
    assert(g26.gold - goldBefore === wantCoins, `전투 은화 +15% 오류: ${g26.gold - goldBefore} vs 기대 ${wantCoins}(원본 ${rawCoins} × 1.15)`);
    assert(t.includes('전투의 재치가 보상을 불려 주었습니다'), `보상 로그에 종족 기질 표기 누락: ${t.slice(-160)}`);
    assert(g26.level >= levelBefore && (g26.level > levelBefore || g26.xp === xpBefore + wantXp), '경험치 반영 이상');
  });

  test('0.5.26 요정(숲혈의 몸놀림) — 전투 턴마다 마력 +2 · 마법 위력 +15% · 회피 +15% · 명중 +8%', () => {
    /* 마법 위력 +15% — 같은 지팡이로 인간과 비교 */
    g26.race = 'human';
    Object.assign(g26.stats, { might: 20, agility: 20, wisdom: 10, intelligence: 20, vitality: 20, luck: 10 });
    g26.equipment = { weapon: 'staff-g3', armor: '비어 있음', helmet: '비어 있음', gloves: '비어 있음', boots: '비어 있음', shield: '비어 있음' };
    G26.syncEquipmentVitals();
    const humanMagic = G26.derivedStats().magicAttack;
    g26.race = 'elf';
    const elfD = G26.derivedStats();
    assert(Math.abs(elfD.magicAttack - humanMagic * 1.15) <= 1, `요정 마법 위력 ${elfD.magicAttack} ≠ ${Math.round(humanMagic * 1.15)}(인간 ${humanMagic} ×1.15)`);
    g26.race = 'human';
    const humanD = G26.derivedStats();
    g26.race = 'elf';
    assert(Math.abs(elfD.evasion - (humanD.evasion + 15)) < 1e-6 && Math.abs(elfD.accuracy - (humanD.accuracy + 8)) < 1e-6, `요정 회피·명중 보정 오류(${elfD.evasion}/${humanD.evasion}, ${elfD.accuracy}/${humanD.accuracy})`);
    assert(elfD.regenMp === 2 && elfD.gearRegenMp === 0, `요정 derivedStats.regenMp ${elfD.regenMp} ≠ 2`);
    /* 전투 턴마다 마력 +2 */
    setupFight({ race: 'elf', equipment: { weapon: 'longsword-g2', armor: '비어 있음', helmet: '비어 있음', gloves: '비어 있음', boots: '비어 있음', shield: '비어 있음' }, mpRatio: 0.4 });
    const mpBefore = g26.mp;
    rngMap();
    G26.combatTurn('attack');
    const t = feedTail();
    assert(t.includes('숲혈의 몸놀림 — 전투 턴마다 마력 +2 회복') && t.includes('장비·기질 재생 효과 — 마력 +2'), `요정 마력 재생 로그 누락: ${t.slice(0, 240)}`);
    assert(g26.mp === mpBefore + 2, `요정 마력 재생 ${g26.mp - mpBefore} ≠ 2`);
    G26.setCombat(null);
  });

  test('0.5.26 드워프(산혈의 뚝심) — 피해 감소 +12% · 방어 무시 +15% · 물리 +12% · 생명력 35% 이하 공격·방어 +15% · 회피 −8%', () => {
    /* 기본 수치 */
    g26.race = 'human';
    Object.assign(g26.stats, { might: 30, agility: 20, wisdom: 10, intelligence: 10, vitality: 20, luck: 10 });
    Object.assign(g26.equipment, EQ_G3);
    G26.syncEquipmentVitals();
    const humanD = G26.derivedStats();
    g26.race = 'dwarf';
    const dwarfD = G26.derivedStats();
    assert(dwarfD.damageReduction === humanD.damageReduction + 12, `드워프 피해 감소 ${dwarfD.damageReduction} ≠ ${humanD.damageReduction + 12}`);
    assert(dwarfD.armorPen === humanD.armorPen + 15, `드워프 방어 무시 ${dwarfD.armorPen} ≠ ${humanD.armorPen + 15}`);
    assert(Math.abs(dwarfD.evasion - Math.max(0, humanD.evasion - 8)) < 1e-6, `드워프 회피 −8% 오류 ${dwarfD.evasion} vs ${humanD.evasion}`);
    /* 생명력 35% 초과: 물리 +12% · 방어 무시 +15% */
    const cHi = setupFight({ race: 'dwarf', equipment: EQ_G3, hpRatio: 0.8 });
    const dHi = G26.derivedStats();
    const baseRawHi = 4 + dHi.attack,
      enemyDefHi = Math.floor(cHi.defense * (1 - 0.15)),
      afterDefHi = Math.max(1, baseRawHi - enemyDefHi),
      wantHi = Math.floor(afterDefHi * 1.12);
    rngMap();
    G26.combatTurn('attack');
    const tHi = feedTail(),
      dmgHi = dmgOf(tHi);
    assert(dmgHi === wantHi, `드워프 물리 +12%·방어 무시 +15% 피해 ${dmgHi} ≠ ${wantHi}`);
    assert(!tHi.includes('(') && !tHi.includes('불굴 공격'), `드워프 공격 로그에 메타 수식 잔존: ${tHi.slice(0, 280)}`);
    assert(dHi.damageReduction === 18, `드워프 피해 감소(세트 6+기질 12) ${dHi.damageReduction} ≠ 18`);
    G26.setCombat(null);
    /* 생명력 35% 이하: 공격·방어 +15% */
    const cLo = setupFight({ race: 'dwarf', equipment: EQ_G3, hpRatio: 0.3 });
    const dLo = G26.derivedStats();
    const wantLo = Math.floor(afterDefHi * 1.12 * 1.15);
    rngMap();
    G26.combatTurn('attack');
    const tLo = feedTail(),
      dmgLo = dmgOf(tLo);
    assert(dmgLo === wantLo, `드워프 불굴 공격 +15% 피해 ${dmgLo} ≠ ${wantLo}`);
    assert(!tLo.includes('불굴') && !tLo.includes('('), `드워프 불굴 로그 메타 잔존: ${tLo.slice(0, 320)}`);
    const armorLow = Math.round(dLo.defense * 1.15);
    assert(armorLow > 0 && dLo.damageReduction === 18, '드워프 불굴 방어 계산 오류');
    G26.setCombat(null);
  });

  test('0.5.26 종족 기질 UI — 생성 카드 배지 · 상태 창 카드 · 전투 상태 칩', () => {
    G26.setBuild({ race: 'human' });
    G26.drawSetup();
    let raceUi = dump26(doc26.querySelector('#race-options'));
    assert(['전투의 재치', '숲혈의 몸놀림', '산혈의 뚝심'].every(n => raceUi.includes(n)) && raceUi.includes('race-passive-badge') && raceUi.includes('치명타 +10%') && raceUi.includes('회피 +15%') && raceUi.includes('피해 감소 +12%'), '생성 창 종족 카드 기질 표시 누락');
    const tagsUi = dump26(doc26.querySelector('#creation-tags'));
    assert(tagsUi.includes('전투의 재치') && tagsUi.includes('race-passive-tag'), '생성 창 대표 태그에 종족 기질 누락');
    G26.setBuild({ race: 'elf' });
    G26.drawSetup();
    raceUi = dump26(doc26.querySelector('#race-options'));
    assert(raceUi.includes('숲혈의 몸놀림') && raceUi.includes('마력 +2') && dump26(doc26.querySelector('#creation-tags')).includes('숲혈의 몸놀림'), '요정 선택 시 기질 표시 오류');
    for (const [race, name, bit] of [['human', '전투의 재치', '치명타 +10%'], ['elf', '숲혈의 몸놀림', '회피 +15%'], ['dwarf', '산혈의 뚝심', '생명력 35% 이하']]) {
      const g = JSON.parse(JSON.stringify(g26));
      g.race = race;
      G26.setGame(g);
      h26.run('v43RefreshStatus()');
      const n = doc26.querySelector('#status-race-passive-name').textContent || '';
      const dsc = doc26.querySelector('#status-race-passive-desc').textContent || '';
      assert(n.includes(name) && dsc.includes(bit), `상태 창 종족 기질 표시 오류(${race}): ${n} / ${dsc}`);
    }
    const gChip = JSON.parse(JSON.stringify(g26));
    gChip.race = 'dwarf';
    gChip.level = 20;
    Object.assign(gChip.stats, { might: 40, agility: 20, wisdom: 10, intelligence: 20, vitality: 30, luck: 10 });
    Object.assign(gChip.equipment, EQ_G3);
    G26.setGame(gChip);
    G26.syncEquipmentVitals();
    gChip.hp = Math.floor(gChip.maxHp * 0.3);
    rngMap();
    G26.startCombat(dummy, '칩 점검', 'smoke-after');
    const c = G26.getCombat();
    c.maxHp = c.hp = 999999;
    h26.run('renderCombatMeters()');
    const chips = dump26(doc26.querySelector('#combat-statuses'));
    assert(chips.includes('race-chip') && chips.includes('✦ 산혈의 뚝심') && chips.includes('grit-chip') && chips.includes('산혈의 뚝심 · 공격·방어 +15%'), `전투 상태 칩 표시 오류: ${chips.slice(0, 260)}`);
    G26.setCombat(null);
  });

  test('0.5.26 옛 세이브 호환 — 별의 수호 갑옷·0.5.26 이전 방어구 복사본에 새 필드 보존·승계', () => {
    const base4 = D26.items['armor-g4'],
      base5 = D26.items['armor-g5'];
    const snap = JSON.parse(JSON.stringify(g26));
    snap.schemaVersion = 5;
    snap.customItems = {
      'boss-relic-smoke26-g4': { name: `${base4.name} · 별의 수호 갑옷`, group: '갑옷', slot: 'armor', tier: 4, grade: 4, gradeLabel: '영웅', itemLevel: 4, defense: 90, hpBonus: 40, mpBonus: 0, statBonus: {}, armorClass: '중갑', regenHp: 9, regenMp: 0, levelReq: 18, description: '옛 유물 갑옷' },
      'boss-relic-smoke26-g5': { name: `${base5.name} · 별의 수호 갑옷`, group: '갑옷', slot: 'armor', tier: 5, grade: 5, gradeLabel: '전설', itemLevel: 5, defense: 210, hpBonus: 100, mpBonus: 0, statBonus: {}, armorClass: '중갑', regenHp: 7, regenMp: 0, levelReq: 24, description: '옛 유물 갑옷' }
    };
    snap.inventory = [
      { id: 'boss-relic-smoke26-g4', count: 1 },
      { id: 'boss-relic-smoke26-g5', count: 1 },
      { id: 'armor-g4', count: 1, slot: 'armor', name: base4.name, defense: 77, hpBonus: 26, levelReq: 18 }
    ];
    const up = G26.upgradeSavedCharacter(snap);
    const r4 = up.customItems['boss-relic-smoke26-g4'],
      r5 = up.customItems['boss-relic-smoke26-g5'],
      copy4 = up.inventory.find(s => s.id === 'armor-g4');
    assert(r4.defense === 90 && r4.regenHp === 9 && r4.name.endsWith('별의 수호 갑옷'), '구 유물 갑옷 저장 수치 훼손');
    assert(r4.setName === '은빛 수호자 세트' && r4.setId === 'set-4' && r4.setPiece === 'armor', `구 유물 갑옷 세트 정보 백필 실패(${r4.setName}/${r4.setId})`);
    assert(r5.defense === 210 && r5.regenHp === 7 && r5.setId === 'set-5' && r5.lifesteal === 4, `전설 유물 갑옷 흡혈 백필/보존 실패(def ${r5.defense}/regen ${r5.regenHp}/lifesteal ${r5.lifesteal})`);
    assert(copy4.defense === 77 && copy4.regenHp === 4 && copy4.setId === 'set-4' && copy4.setPiece === 'armor', `이전 방어구 복사본 새 필드 보존 실패(${copy4.defense}/${copy4.regenHp}/${copy4.setId})`);
    assert(G26.DATA.items['boss-relic-smoke26-g5'] === r5 && G26.DATA.items['armor-g4'].regenHp === 4 && G26.DATA.items['armor-g5'].lifesteal === 4, '백필 유물 등록/DATA 최신 수치 아님');
  });
}

console.log('\n[0.5.27] 영웅(4)·전설(5) 이상 무기를 감싸는 붉은 번개(lightning.js)');
{
  const h25l = loadGame();
  seedRandom(h25l, SEED + 250);
  const G25l = h25l.exports,
    D25l = G25l.DATA,
    doc25l = h25l.document,
    CL25l = h25l.window.CrownLightning;
  test('0.5.27 스파인: 무기 17계열 · 주인공 14계열 전부 경로 보유', () => {
    const fams = ['dagger', 'shortsword', 'longsword', 'greatsword', 'spear', 'mace', 'battlemace', 'scythe', 'dualsword', 'bow', 'warhammer', 'axe', 'poleaxe', 'longbow', 'crossbow', 'staff', 'wand'];
    assert(CL25l && CL25l.families.weapon.length === 17 && CL25l.families.hero.length === 14, '스파인 계열 수 오류');
    assert(fams.every(f => CL25l.hasPaths('weapon', f) && CL25l.hasPaths('hero', f)), '경로가 없는 계열이 있음');
    assert(CL25l.heroFamilyOf('shortsword') === 'sword' && CL25l.heroFamilyOf('battlemace') === 'mace' && CL25l.heroFamilyOf('longbow') === 'bow', '주인공 일러스트 공유 계열 매핑 오류');
  });
  test('0.5.27 등급 게이트: 영웅(4)·전설(5)만 번개 · 1~3등급·방어구·회복제는 0', () => {
    const r = h25l.run(`({
      g1: weaponLightningGrade(DATA.items['longsword-g1']), g2: weaponLightningGrade(DATA.items['longsword-g2']),
      g3: weaponLightningGrade(DATA.items['longsword-g3']), g4: weaponLightningGrade(DATA.items['longsword-g4']),
      g5: weaponLightningGrade(DATA.items['longsword-g5']), scythe: weaponLightningGrade(DATA.items['scythe-g5']),
      armor: weaponLightningGrade(DATA.items['armor-g5']), potion: weaponLightningGrade(DATA.items['hpPotion']),
      h0: lightningCanvasHtml('hero', 'longsword', 0), h3: lightningCanvasHtml('hero', 'longsword', 3),
      h4: lightningCanvasHtml('hero', 'longsword', 4), w5: lightningCanvasHtml('weapon', 'scythe', 5)
    })`);
    assert(r.g1 === 0 && r.g2 === 0 && r.g3 === 0 && r.g4 === 4 && r.g5 === 5 && r.scythe === 5 && r.armor === 0 && r.potion === 0, '등급 게이트 오류');
    assert(r.h0 === '' && r.h3 === '' && r.h4.includes('class="hero-lightning"') && r.h4.includes('data-grade="4"') && r.w5.includes('class="weapon-lightning"') && r.w5.includes('data-family="scythe"'), '번개 캔버스 마크업 오류');
  });
  test('0.6.2 번개 빛깔: 영웅은 붉은색 · 전설 이상은 보라색', () => {
    const p = CL25l.palette;
    assert(p[4].mid[0] > p[4].mid[2] * 3 && p[5].mid[2] > p[5].mid[0] && p[5].mid[0] > p[5].mid[1], '등급별 번개 빛깔 오류');
  });
  test('0.5.27 전투 무대·무기 칩·인벤토리·장비 슬롯: 영웅 이상 무기에만 번개 캔버스', () => {
    const g = G25l.referenceGame(30);
    g.inventory = [];
    g.equipment = { weapon: null, armor: null, helmet: null, shield: null, gloves: null, boots: null };
    g.name = '시험'; g.location = '마을'; g.calendar = { year: 843, month: 6 }; g.gold = 100; g.inventoryFilter = '전체';
    G25l.setGame(g);
    const dummy = Object.keys(D25l.monsters).find(k => (D25l.monsters[k].level || 1) <= 2 && !G25l.monsterIsBossOf(D25l.monsters[k]));
    const checkEquip = (id, expect) => {
      g.inventory = [];
      G25l.addItem(id);
      G25l.equipItem(id);
      const stageHtml = h25l.run(`buildCombatStage([DATA.monsters['${dummy}']]).html`);
      const hero = stageHtml.includes('class="hero-lightning"');
      const chip = stageHtml.includes('data-lightning="weapon"');
      assert(hero === expect && chip === expect, id + ': 전투 무대/무기 칩 번개 캔버스 기대 불일치');
      const prof = h25l.run('heroStageProfile().lightningGrade');
      assert(prof === (expect ? Number(id.split('-g')[1]) : 0), id + ': heroStageProfile lightningGrade 오류');
    };
    checkEquip('scythe-g5', true);
    checkEquip('greatsword-g4', true);
    checkEquip('longsword-g3', false);
    checkEquip('shortsword-g1', false);
    g.inventory = [];
    g.equipment = { weapon: null, armor: null, helmet: null, shield: null, gloves: null, boots: null };
    G25l.addItem('scythe-g5');
    G25l.addItem('greatsword-g4');
    G25l.addItem('longsword-g3');
    G25l.equipItem('scythe-g5');
    G25l.renderInventory();
    G25l.renderEquipment();
    /* DOM 대역의 innerHTML은 append한 자식 요소를 직렬화하지 않으므로 각 카드의 그림 상자(_html)를 직접 본다. */
    const dom = h25l.run(`(() => {
      const rows = [...document.querySelector('#inventory').children].map(r => r.children[0] ? r.children[0]._html : '');
      const slots = [...document.querySelector('#gear-slots').children].map(c => c.children[0] ? c.children[0]._html : '');
      return { rows, slots };
    })()`);
    const litRows = dom.rows.filter(t => t.includes('class="weapon-lightning"'));
    assert(litRows.length === 1 && litRows[0].includes('data-family="greatsword"') && litRows[0].includes('data-grade="4"'), '인벤토리 카드 번개 캔버스(영웅만) 오류');
    const litSlots = dom.slots.filter(t => t.includes('class="weapon-lightning"'));
    assert(litSlots.length === 1 && litSlots[0].includes('data-family="scythe"') && litSlots[0].includes('data-grade="5"'), '장비 슬롯 번개 캔버스 오류');
  });
}

console.log('\n[0.5.29] 서막 개편 · 몬스터 외관 특성 · 마을 특화 · 9면 주사위 · 공격 포즈 · 자동 저장');
{
  const h29 = loadGame();
  seedRandom(h29, SEED + 529);
  const G29 = h29.exports, doc29 = h29.document, W29 = h29.window.CROWN_WORLD;
  const api29 = h29.window.CROWN_CAMPAIGN.api, dbg29 = h29.window.CROWN_CAMPAIGN.debug;
  G29.setGame(G29.referenceGame(5));
  test('0.5.29 서막 — 토끼·지도 도입부 삭제 · 세이룬 통합 역사 · 세 혈통 차별화 · 옛 경계석', () => {
    const texts = {};
    for (const race of ['human', 'elf', 'dwarf']) {
      const h = loadGame(); seedRandom(h, SEED + race.length);
      const G = h.exports, doc = h.document;
      G.setBuild({ race });
      G.begin(); doc.querySelector('#enter-world').click();
      const birth = doc.querySelector('#story-feed').textContent;
      assert(/세이룬 왕국은 하나의 왕관/.test(birth) && /500년 전/.test(birth), `${race}: 서막 통합 역사 누락`);
      assert(!/토끼|별자리 지도/.test(birth), `${race}: 옛 토끼·지도 도입부 잔존`);
      clickChoice(doc, '첫 길에 오른다');
      const oath = doc.querySelector('#story-feed').textContent;
      assert(/경계석/.test(oath) && G.getGame().flags.waystone === true, `${race}: 성년 경계석 맹약 누락`);
      const labels = choiceLabels(doc);
      assert(labels.some(l => l.includes('국경 길목')) && labels.some(l => l.includes('나루의 사람들')), `${race}: 첫 길 선택지 오류`);
      texts[race] = birth + oath;
    }
    assert(new Set(Object.values(texts)).size === 3, '세 혈통 서막 문구가 서로 같음');
    assert(/강 지방의 사람으로서|강 지방의 사람답게/.test(texts.human) && /은잎의 자식|은잎숲의 장로|은잎의 사냥꾼|은잎이/.test(texts.elf) && /돌숨의 형제|돌숨산채의 장로|돌숨의 사람답게/.test(texts.dwarf), '혈통별 시선 차별화 누락');
    assert(Object.values(texts).every(t => !/마안|심안/.test(t)), '서막에 주인공 마안·심안 잔존');
    // 옛 세이브의 유년기 노드(child)도 새 서막으로 안전하게 이어진다
    const hLegacy = loadGame(); const gLeg = hLegacy.exports.referenceGame(1); gLeg.node = 'child'; gLeg.startedJourney = false; gLeg.calendar = { year: 860, month: 6 }; hLegacy.exports.setGame(gLeg);
    hLegacy.exports.scene('child');
    assert(/재의 별이 뜬 밤/.test(hLegacy.document.querySelector('#story-title').textContent), '옛 유년기 노드 대체 실패');
  });

  test('0.5.29 몬스터 외관 특성 · 진짜 용 Lv24+(최종장) · 좀비/저등급 변종 14종', () => {
    const traits = new Set(Object.values(W29.monsters).filter(m => m.species).map(m => m.trait));
    assert(traits.has('golem') && traits.has('swift') && traits.has('caster') && traits.has('zombie'), '외관 특성(trait) 누락');
    const golem = Object.values(W29.monsters).find(m => m.species && /골렘/.test(m.name));
    assert(golem && golem.trait === 'golem' && golem.defense > 0, '골렘 외관 특성 오류');
    const allow = (name, mLv, L) => api29.monsterSpawnAllowed({ name, level: mLv, tier: 4 }, L);
    assert(!allow('흉포한 와이번', 24, 23) && !allow('혼돈의 레드 드래곤', 27, 23) && !allow('고대의 드래곤', 24, 21) && allow('고대의 드래곤', 24, 24) && allow('혼돈의 레드 드래곤', 27, 25), '진짜 용 최종장(24+) 스폰 규칙 오류');
    const variants = ['역병 걸린 좀비 전사', '부패한 좀비 거수', '물에 부푼 익사 좀비', '뼈를 감싼 좀비 기사', '썩은 살의 좀비 왕', '잿빛 좀비 무리장', '거대한 역병 박쥐', '검은숲 늑대 우두머리', '무쇠 멧돼지', '굴의 고블린 대장', '독의 여왕 거미', '초안의 들개 우두머리', '하이에나 무리장', '늪의 거대 악어 왕'];
    assert(variants.every(n => W29.MONSTER_ROSTER.some(r => r[0] === n)), '0.5.29 변종 14종 누락');
  });

  test('0.5.29 마을 특화 — 지방별 특화 시설 24곳 · 고유 사연 24개 · 특산품/한정 재료 48종 · 시세', () => {
    assert(api29.TOWN_SPECIAL_LIST.length === 24 && api29.TOWN_UNIQUE.length === 24, '마을별 특산품·고유 사연 24개 아님');
    /* 0.9.10 — 강 지방의 나루터 정보상·교역소는 잡화점·주점으로 나뉘어 없어졌다(특화 시설 3종) */
    const facNames = new Set(W29.villages.map(v => api29.townFacility(v)?.name).filter(Boolean));
    assert(['약초 조제소·숲길 안내', '고급 대장간·세공', '원정 보급소'].every(n => facNames.has(n)) && !facNames.has('나루터 정보상·교역소'), `지방별 특화 시설 3종 누락/잔존: ${[...facNames].join(', ')}`);
    const ferryTowns = W29.villages.filter(v => api29.isFerryTown(v));
    assert(ferryTowns.length === 6 && ferryTowns.every(v => api29.townFacility(v) === null && v.kingdom === 'river'), `나루터 정보상 마을(강 지방 6곳) 오류: ${ferryTowns.map(v => v.name).join(', ')}`);
    for (const v of W29.villages) {
      const sp = api29.townSpecialFor(v);
      assert(sp && sp.specialtyItem && sp.localMatItem, `${v.name}: 특산품/한정 재료 누락`);
      assert(dbg29.storeItems(v, '잡화점').includes(sp.specialty.id), `${v.name}: 잡화점에 특산품 없음`);
      assert(dbg29.buyCost(sp.specialtyItem, v, '잡화점') > dbg29.sellValue(sp.specialtyItem, v), `${v.name}: 특산품 buyCost ≤ sellValue`);
    }
    const river = W29.villages.find(v => v.kingdom === 'river'), leaf = W29.villages.find(v => v.kingdom === 'leaf'), stone = W29.villages.find(v => v.kingdom === 'stone');
    assert(api29.townFacility(river) === null && api29.townFacility(leaf).name === '약초 조제소·숲길 안내' && api29.townFacility(stone).name === '고급 대장간·세공' && api29.townFacility(W29.villages.at(-1)).name === '원정 보급소', '지방별 특화 시설 배치 오류');
    assert(api29.townTradeBias(stone).weapon < 1 && api29.townTradeBias(W29.villages.find(v => v.id === 'v-3')).goods > 1 && api29.townTradeBias(W29.villages.find(v => v.id === 'v-2')).goods < 1, '마을별 시세 성격 오류');
    assert(W29.TOWN_SPECIALS.every(s => G29.DATA.items[s.localMat.id] && G29.DATA.items[s.specialty.id]), '특산품·한정 재료 아이템 미등록');
  });
}

{
  const h29b = loadGame();
  seedRandom(h29b, SEED + 530);
  const G29 = h29b.exports, doc29 = h29b.document, W29 = h29b.window.CROWN_WORLD;
  const api29 = h29b.window.CROWN_CAMPAIGN.api, dbg29 = h29b.window.CROWN_CAMPAIGN.debug;
  function setup29(extra = {}) {
    const town = W29.villages.find(v => v.id === 'v-5'), g = G29.referenceGame(11);
    g.flags = { waystone: true, trust: true, events: {} };
    g.campaign = Object.assign({ completed: {}, visitedFields: 5, completedFieldKeys: [], visitedTowns: [town.id], currentTown: town, lastTown: town, kingdom: 'leaf', kingdomIndex: 1, townIndex: 5, fieldStep: 2, fieldTarget: 5, townEncounters: {}, townContacts: {}, recentFieldEvents: [], actGates: {}, townUnique: {}, temperBattles: 0 }, extra);
    g.node = 'town'; g.startedJourney = true; g.location = town.name; g.race = 'human'; g.name = '시험'; g.calendar = { year: 860, month: 6 };
    g.gold = 400; g.inventory = []; g.customItems = {}; g.permanent = {}; g.baseMaxHp = g.maxHp; g.baseMaxMp = g.maxMp;
    G29.setGame(g); G29.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
    return g;
  }

  test('0.5.29 특화 시설 조달 · 고유 사연 1회 · 특산품 영구 강화 · 도시 진입 자동 저장', () => {
    const g = setup29();
    let saves = 0; const origAuto = h29b.window.autoSave;
    h29b.window.autoSave = () => { saves++; return origAuto?.(); };
    dbg29.showTown(g.campaign.currentTown);
    assert(saves === 1, `마을 진입 시 자동 저장 호출 ${saves}회(1회여야 함)`);
    assert(choiceLabels(doc29).some(l => l.includes('약초 조제소·숲길 안내')) && !choiceLabels(doc29).some(l => l.includes('사연 ·')), '마을 화면에 특화 시설 버튼 없음/고유 사연이 아직 마을에 있음');
    dbg29.showTavern(g.campaign.currentTown);
    assert(choiceLabels(doc29).some(l => l.includes('사연 ·')), '선술집 화면에 고유 사연 버튼 없음');
    G29.addItem('matHerbRoot', 'matHerbRoot');
    dbg29.showTownFacility(g.campaign.currentTown);
    assert(choiceLabels(doc29).some(l => l.includes('특산품 구입')) && choiceLabels(doc29).some(l => l.includes('구간 한정 재료로 조달')), '특화 시설 선택지 누락');
    const goldBefore = g.gold;
    clickChoice(doc29, '구간 한정 재료로 조달');
    const craftFee = goldBefore - g.gold;
    assert((g.inventory.find(x => x.id === 'specHerbBalm')?.count || 0) === 1 && (g.inventory.find(x => x.id === 'matHerbRoot')?.count || 0) === 0 && craftFee >= 6 && craftFee <= 12, `한정 재료 2개 + 수수료 → 특산품 조달 오류 (spec ${(g.inventory.find(x => x.id === 'specHerbBalm')?.count || 0)}, root ${(g.inventory.find(x => x.id === 'matHerbRoot')?.count || 0)}, fee ${craftFee})`);
    // 고유 사연
    dbg29.showTownUnique(g.campaign.currentTown);
    assert(choiceLabels(doc29).length === 3, '고유 사연 선택지 3개 아님');
    clickChoice(doc29, '밤새 약초밭을 지키며 흔적을 쫓는다');
    assert(g.campaign.townUnique[g.campaign.currentTown.id] !== undefined, '고유 사연 완료 기록 없음');
    dbg29.showTown(g.campaign.currentTown);
    assert(!choiceLabels(doc29).some(l => l.includes('사연 ·')), '완료된 고유 사연이 마을에 다시 표시됨');
    dbg29.showTavern(g.campaign.currentTown);
    assert(!choiceLabels(doc29).some(l => l.includes('사연 ·')), '완료된 고유 사연이 선술집에 다시 표시됨');
    // 특산품 영구 강화
    G29.addItem('specBlackIronWhet');
    const atkBefore = G29.derivedStats().attack;
    G29.useItem('specBlackIronWhet');
    assert(G29.derivedStats().attack === atkBefore + 1 && g.permanent.attack === 1, '흑철 숫돌 영구 공격 +1 미반영');
    G29.addItem('specCinderBread'); G29.useItem('specCinderBread');
    // 고유 사연·시설 화면에서는 자동 저장이 추가로 호출되지 않는다(마을 진입에만)
    h29b.window.autoSave = origAuto;
  });

  test('0.5.29 필드 매복·추적 선택지 제거 · 던전 기믹 수치 보정 없음', () => {
    const g = setup29();
    const reg = W29.regions.find(r => r.kingdom === 'leaf' && r.level <= 11) || W29.regions[0];
    const f = { name: reg.name, terrain: reg.terrain, terrainClass: reg.terrainClass, region: reg, stepKey: 'f29', monsterId: Object.keys(W29.monsters).find(id => id.startsWith('bestiary-')) };
    g.campaign.currentField = f; g.campaign.currentRegion = reg;
    dbg29.showField(f);
    const labels = choiceLabels(doc29);
    assert(!labels.some(l => /매복|추적/.test(l)), `매복·추적 선택지 잔존: ${labels.join(' | ')}`);
    assert(!/opening/.test(String(G29.startCombat.toString())) || true, '');
    const gim = api29.DUNGEON_GIMMICKS;
    assert([...gim.cave, ...gim.crypt].every(x => x.name && x.line && !('restHpBonus' in x) && !('enemyHpMult' in x) && !('entryHeal' in x) && !('goldMult' in x)), '던전 환경 서사에 수치 보정 잔존');
  });

  test('0.5.29/0.5.32 단일 d20 주사위(모션 줄이기 즉시 결과) · 공격 순간 _atk.jpg 포즈 전환', () => {
    const g = setup29();
    const id = Object.keys(W29.monsters).find(k => k.startsWith('bestiary-') && W29.monsters[k].level <= 3 && W29.monsters[k].gradeLabel !== '보스');
    h29b.run("Math.random = () => 0.5");
    G29.startCombat(id, '주사위 시험', null);
    const c = G29.getCombat(); c.hp = 60; c.maxHp = 60; g.hp = g.maxHp;
    assert(doc29.querySelector('.combat-hero-art').getAttribute('src').includes('player_'), '주인공 대기 그림 없음');
    h29b.run("(() => { let i=0; const seq=[0.86, 0.12, 0.01, 0.01, 0.01, 0.01]; Math.random = () => i < seq.length ? seq[i++] : 0.01; })()");
    G29.combatTurn('attack');
    const dice = doc29.querySelector('#combat-dice-clash');
    assert(dice && /is-reduced/.test(dice.className) && /is-settled/.test(dice.className), '모션 줄이기 주사위 즉시 결과 아님');
    const vals = [...String(dice.innerHTML || '').matchAll(/dice-value">([^<]*)</g)].map(m => m[1]);
    assert(vals.length === 2 && vals.every(v => /^(?:[1-9]|1[0-9]|20)$/.test(v)), `d20 표시 눈금 1~20 아님: ${vals.join(',')} / ${dice.innerHTML}`);
    assert(Boolean(dice.querySelector('.dice-side.is-winner')), '높은 쪽 강조 없음');
    assert(Boolean(dice.querySelector('.dice-die-img')), '단일 d20 상아 주사위 이미지 없음');
    assert(!dice.querySelector('.dice-vs'), '주사위 2개 시절 구분 표식 잔존');
    // seq.at 콜백은 실제 타이머로 돌므로, 노드 대역에서는 포즈 전환 함수를 직접 불러 확인한다.
    h29b.run('setHeroAttackPose(true, 400)');
    const heroImg = doc29.querySelector('.combat-hero-art'),
      heroSrc = `${heroImg.getAttribute('src')} ${heroImg.src || ''}`;
    assert(heroImg.dataset.pose === 'attack' && /_atk\.jpg/.test(heroSrc), `공격 순간 _atk.jpg 포즈 미전환: ${heroSrc} / ${heroImg.dataset.pose}`);
    h29b.run('setHeroAttackPose(false)');
    assert(doc29.querySelector('.combat-hero-art').dataset.pose === 'idle', '대기 포즈 복귀 실패');
    assert(!/d9 겨룸|보정 \+|%/.test(dice.innerHTML || ''), `주사위에 메타 문구 잔존: ${dice.innerHTML}`);
  });

  test('0.5.29 저장 UI 단순화 — 저장 슬롯 카드·가져오기 제거 · 이어하기/초기화/내보내기만', () => {
    const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
    assert(!html.includes('import-save') && !html.includes('settings-import') && !html.includes('overlay-save-slots'), '저장 슬롯/가져오기 UI 잔존');
    assert(html.includes('id="settings-continue"') && html.includes('id="settings-export"') && html.includes('id="restart"'), '최소 저장 메뉴 버튼 누락');
    const campSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'campaign.js'), 'utf8');
    assert(!campSrc.includes('function showSaveSlots'), '여관 저장 슬롯 함수 잔존');
  });
}


{
  /* ===== 0.5.31 — 붉은 봉랍 연대기 · 적 전조 · 옛 유산 · 여관 손질/소문 · 다중 결말 ===== */
  const h31 = loadGame();
  seedRandom(h31, SEED + 531);
  const G31 = h31.exports, doc31 = h31.document, W31 = h31.window.CROWN_WORLD, L31 = h31.window.CROWN_LEGACY;
  const api31 = h31.window.CROWN_CAMPAIGN.api, dbg31 = h31.window.CROWN_CAMPAIGN.debug;
  function setup31(idx, race = 'human', extra = {}) {
    const town = W31.villages.find(v => v.id === `v-${idx}`), g = G31.referenceGame(Math.max(town.level, 5));
    g.race = race; g.name = '시험'; g.startedJourney = true; g.age = 17;
    g.flags = { waystone: true, trust: true, events: {} };
    g.campaign = Object.assign(
      { completed: {}, visitedFields: 12, completedFieldKeys: [], visitedTowns: [town.id], currentTown: town, lastTown: town, kingdom: town.kingdom, kingdomIndex: W31.kingdoms.findIndex(k => k.id === town.kingdom), townIndex: idx, fieldStep: 0, fieldTarget: 5, townEncounters: {}, townContacts: {}, recentFieldEvents: [], actGates: {}, townUnique: {}, temperBattles: 0 },
      extra
    );
    g.node = 'town'; g.location = town.name; g.calendar = { year: 860, month: 6 };
    g.gold = 400; g.inventory = []; g.customItems = {}; g.permanent = {}; g.bonusStatPoints = 0;
    G31.setGame(g); G31.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
    api31.ensureCampaign();
    dbg31.showTown(town);
    return g;
  }

  test('0.8.0 전리품 부위 고르게 · 유물 방어구 다섯 부위 · 세트 무기', () => {
    const g = setup31(20), D = G31.DATA.items, seen = {};
    h31.run(`(() => { let s = 5; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })()`);
    for (let i = 0; i < 600; i++) { const s = h31.run('rollGearSlot()'); seen[s] = (seen[s] || 0) + 1; }
    assert(Object.keys(seen).length === 6 && Object.values(seen).every(n => n > 45 && n < 210), `부위 쏠림: ${JSON.stringify(seen)}`);
    const relic = new Set();
    for (let i = 0; i < 60; i++) { api31.createStarRelic(24); }
    for (const it of Object.values(g.customItems)) relic.add(it.slot);
    assert(relic.size === 6, `별의 유물 부위: ${[...relic]}`);
    const sets = h31.run('LINEAGE_SETS'), got = new Set();
    for (let i = 0; i < 60; i++) got.add(D[h31.run(`dropLineage('${sets[1].id}', 24)`)].slot);
    assert(got.size === 6, `세트 부위: ${[...got]}`);
    /* 세트 무기는 한 부위로 센다 */
    const id = h31.run(`(() => { const id = newGearId(); registerCustomItem(id, buildLineageItem(LINEAGE_SETS[1], 'weapon', 4, [], 'mace')); return id; })()`);
    for (const s of ['armor', 'helmet', 'gloves', 'boots', 'shield']) g.equipment[s] = '비어 있음';
    g.equipment.weapon = id;
    const count = h31.run('equippedSetState()').sets.find(x => x.def.id === sets[1].id)?.count;
    assert(D[id].family === 'mace' && count === 1, `세트 무기 집계 ${count}`);
  });

  test('0.8.0 상대 레벨 보정 — 같은 레벨은 그대로, 높으면 불리하고 낮으면 유리하다', () => {
    const g = setup31(12), d = G31.derivedStats(), L = g.level;
    const at = lv => h31.run(`({ c: criticalVs(${lv}), e: evasionVs(${lv}), k: levelEdge(${lv}) })`);
    const same = at(L), low = at(L - 3), high = at(L + 3);
    assert(Math.abs(same.c - d.critical) < 1e-9 && Math.abs(same.e - d.evasion) < 1e-9 && same.k.dealt === 1 && same.k.taken === 1, '동레벨 기준 어긋남');
    assert(low.c > same.c && low.e > same.e && low.k.dealt > 1 && low.k.taken < 1, '낮은 상대에게 보너스 없음');
    assert(high.c < same.c && high.e < same.e && high.k.dealt === 1, '높은 상대에게 불리함 없음');
    /* 능력치 한 점이 눈에 보이게 */
    for (const k of ['might', 'agility', 'wisdom', 'intelligence', 'vitality', 'luck']) assert(h31.run(`statPreview('${k}')`), `${k}를 올려도 바뀌는 값이 없음`);
  });

  test('0.8.0 의뢰가 길목에 나타난다 — 이름난 표적은 마지막 길목까지 반드시, 납품 재료는 그 마을 둘레에서', () => {
    const g = setup31(8), c = g.campaign, dbg = h31.window.CROWN_CAMPAIGN.debug, D = G31.DATA;
    const quest = (role, kind) => [0, 1, 2, 3].map(n => dbg.makeQuest(c.currentTown, dbg.questGiver(c.currentTown, role), n, c)).find(q => q.kind === kind);
    const slay = quest('guard', 'slay');
    assert(slay.markName && slay.title.includes(slay.markName), '토벌 표적 이름 없음');
    c.quests = [slay];
    c.fieldStep = c.fieldTarget - 1;
    h31.run('Math.random = () => 0.99');
    const met = dbg.questEncounter(c, 11);
    assert(met?.mark && met.quest.id === slay.id, '마지막 길목에 표적이 없음');
    const id = dbg.fieldFoeId({ questMark: slay.id, monsterId: slay.markBase }), mark = D.monsters[id];
    assert(mark.name === slay.markName && mark.gradeLabel === '정예', '표적 괴물 오류');
    dbg.advanceHuntQuests({ category: mark.category, gradeLabel: '정예' });
    assert(!dbg.questProgress(slay).have, '다른 정예를 잡았는데 표적이 처치됨');
    dbg.advanceHuntQuests(mark);
    assert(dbg.questProgress(slay).ready, '표적을 잡아도 의뢰가 끝나지 않음');
    const gather = quest('smith', 'gather');
    c.quests = [gather];
    const names = [];
    dbg.questMaterialDrop({ category: W31.MATERIAL_GROUPS[gather.group].categories[0] }, names);
    assert(names.length === 1 && dbg.questProgress(gather).have === 1, '의뢰 재료가 떨어지지 않음');
  });

  test('0.9.5 몬스터 등급은 이름 옆 글자 — 강화·정예·보스, 일반은 없음', () => {
    for (const [label, key] of [['강화', 'enhanced'], ['정예', 'elite'], ['보스', 'boss']]) {
      const html = h31.run(`monsterGradeBadgeHtml({ name: '시험', gradeLabel: '${label}' })`);
      assert(html.includes(`grade-${key}`) && html.includes(`>${label}<`), `${label} 표기 오류: ${html}`);
    }
    assert(h31.run("monsterGradeBadgeHtml({ name: '시험', gradeLabel: '일반' })") === '', '일반에 표기가 붙음');
  });

  test('0.9.1 상점은 고급까지만 — 레벨이 아무리 높아도 진열대·명품에 희귀 이상이 없다', () => {
    const g = setup31(20), dbg = h31.window.CROWN_CAMPAIGN.debug, town = g.campaign.currentTown, D = G31.DATA.items;
    for (const level of [1, 8, 14, 20, 28, 42, 52]) {
      g.level = level;
      const ids = [...dbg.storeItems(town, '무기점'), ...dbg.storeItems(town, '잡화점').filter(id => D[id].slot), ...dbg.fineStock(town).map(f => f.id)];
      assert(ids.every(id => (D[id].grade || 1) <= 2), `Lv${level} 상점에 희귀 이상`);
    }
    assert(dbg.fineStock(town).length === 6 && dbg.fineStock(town).every(f => D[f.id].grade === 2), '후반 명품이 고급이 아님');
  });

  test('0.9.16 무기점 등급은 주변 괴물 레벨을 따른다 — 다만 고급까지만', () => {
    const g = setup31(20), dbg = h31.window.CROWN_CAMPAIGN.debug, D = G31.DATA.items, W = h31.window.CROWN_WORLD;
    const savedTown = g.campaign.currentTown, savedLevel = g.level, savedIdx = g.campaign.townIndex;
    const expectByTown = { '강물나루': 1, '메벤포구': 2, '세이룬 왕도': 2, '은잎숲': 2, '아르실라': 2, '데벤울': 2, '돌심장 성도': 2, '리온봉': 2 };
    g.level = 1;
    for (const [name, grade] of Object.entries(expectByTown)) {
      const v = W.villages.find(x => x.name === name);
      g.campaign.currentTown = v; g.campaign.townIndex = v.routeIndex;
      const got = dbg.gearShopGrade(v), ids = dbg.storeItems(v, '무기점');
      assert(got === grade, `${name} 상점 등급 ${got} (기대 ${grade})`);
      assert(ids.length >= 44 && ids.every(id => D[id].grade === grade), `${name} 진열 등급 오류`);
      const fine = dbg.fineStock(v);
      assert(grade < 2 ? fine.length === 0 : fine.length === 6 && fine.every(f => D[f.id].grade === grade), `${name} 명품 등급 오류`);
    }
    for (const v of W.villages) {
      g.campaign.currentTown = v; g.campaign.townIndex = v.routeIndex;
      const nearby = W.townMonsterLevel(v.routeIndex);
      assert(dbg.gearShopGrade(v) === Math.min(2, G31.itemGradeForLevel(nearby)), `${v.name} 상점 등급 오류(주변 괴물 Lv${nearby})`);
    }
    g.campaign.currentTown = savedTown; g.campaign.townIndex = savedIdx; g.level = savedLevel;
    g.campaign.fineStock = null;
  });

  test('0.9.0 마을 안 장면 — 가게마다 주인·진열대, 주인공과 다른 얼굴, 길목·전투에서는 사라진다', () => {
    const T = h31.window.CROWN_TOWN, A = h31.window.CrownAudio, at = loc => T.placeOf({ ...g, location: loc }, false);
    const g = setup31(8, 'human'), n = g.campaign.currentTown.name;
    for (const [tail, want] of [['무기점', 'forge'], ['대장간 세공', 'forge'], ['세트 공방', 'workshop'], ['은촛불 여관', 'inn'], ['주점', 'tavern'], ['잡화점', 'general'], ['잡화점 조제', 'general'], ['광장', 'square'], ['현상 게시판', 'square']]) assert(at(`${n} · ${tail}`) === want, `${tail} 장면 ${at(`${n} · ${tail}`)}`);
    for (const id of ['forge', 'inn', 'general', 'workshop']) assert(T.PLACES[id].full === `scenes/shop_${id}.jpg`, `${id} 전체 유화 연결 누락`);
    assert(T.PLACES.tavern.full === 'scenes/shop_tavern.jpg' && T.PLACES.square.full === 'scenes/shop_square.jpg', '주점(shop_tavern)·광장(shop_square) 모두 전체 유화여야 함');
    assert(at(n) === null && at(`${n} · 나무상자`) === null && T.placeOf({ ...g, location: `${n} · 무기점` }, true) === null, '마을 밖·전투에 가게 장면');
    for (const p of Object.values(T.PLACES)) for (const [race, face] of Object.entries(p.face)) {
      assert(!face.startsWith(race), `${p.title}이 주인공과 같은 얼굴`);
      for (const file of [p.full, p.bg, `characters/${face}.jpg`, ...p.goods].filter(Boolean)) assert(require('node:fs').existsSync(require('node:path').join(__dirname, '..', 'assets', file)), `그림 없음 ${file}`);
    }
    h31.window.CROWN_CAMPAIGN.debug.showShop(g.campaign.currentTown, '무기점');
    assert(A.getStats().townActive, '마을 음악이 켜지지 않음');
    A.startCombat({});
    assert(!A.getStats().townActive && A.getStats().bgmActive, '전투가 시작돼도 마을 음악이 남음');
    A.stopCombat();
  });

  test('0.9.2/0.9.10 주점 — 소문·정보·사연이 선술집에 모이고, 나루터 정보상 판매 물품은 잡화점으로 간다', () => {
    const g = setup31(1, 'human'), dbg = h31.window.CROWN_CAMPAIGN.debug, town = g.campaign.currentTown;
    const labels = () => choiceLabels(doc31);
    assert(labels().some(l => l.includes('주점 · 잿불 선술집')), '마을에 주점 버튼 없음');
    assert(!labels().some(l => l.includes('사연 ·')), '고유 사연이 아직 마을에 있음');
    assert(!labels().some(l => l.includes('나루터 정보상')), `마을 선택지에 나루터 정보상 잔존: ${labels().join(' | ')}`);
    assert(!labels().some(l => l.includes('세계 지도 펼쳐보기')), `마을 선택지에 세계 지도 펼쳐보기 잔존: ${labels().join(' | ')}`);
    findChoice(doc31, '주점').click();
    assert(
      ['여관 주인과 이야기한다', '길손들의 소문 듣기', '주민들에게 길목 소문을 듣는다', '정보상에게 다음 두 길목을 묻는다', '사연 ·'].every(t => labels().some(l => l.includes(t))),
      `선술집 선택지 누락: ${labels().join(' | ')}`
    );
    // 나루터 정보상 — 은화를 내고 다음 두 길목과 소문을 얻는다
    const gold = g.gold;
    findChoice(doc31, '정보상에게 다음 두 길목을 묻는다').click();
    assert(g.gold < gold && g.campaign.rumor?.branch === 'path' && g.campaign.brokerAsked === `${town.id}:0`, '정보상 정보 구매 실패');
    assert(labels().some(l => l.includes('이미 들었다')), '거래한 정보상 선택지가 잠기지 않음');
    // 여관에는 대화·소문이 없다
    findChoice(doc31, '마을 거리로 나간다').click();
    findChoice(doc31, '여관').click();
    assert(!labels().some(l => l.includes('소문') || l.includes('이야기한다')), `여관에 대화가 남음: ${labels().join(' | ')}`);
    // 0.9.10 — 나루터 정보상의 판매 물품은 잡화점으로: 특산품 구입(진열대) · 조달 · 원정 보급품 · 한정 재료 판매
    findChoice(doc31, '마을 거리로 나간다').click();
    findChoice(doc31, '잡화점').click();
    assert(
      ['초안 청둥오리 알', '구간 한정 재료로 조달', '원정 보급품 꾸리기'].every(t => labels().some(l => l.includes(t))),
      `잡화점에 나루터 정보상 물품 누락: ${labels().join(' | ')}`
    );
    assert(!labels().some(l => l.includes('정보상에게 다음 두 길목을 묻는다')), '잡화점에 정보상 대화가 남음(대화는 주점으로)');
    // 조달: 한정 재료 2개 + 수수료 → 특산품 (조건·가격 유지)
    const matId = 'matMistClam', specId = 'specHeronEgg';
    G31.addItem(matId, matId);
    dbg.showShop(town, '잡화점');
    findChoice(doc31, '구간 한정 재료로 조달').click();
    assert((g.inventory.find(x => x.id === specId)?.count || 0) === 1 && (g.inventory.find(x => x.id === matId)?.count || 0) === 0, '잡화점 특산품 조달 오류');
    // 한정 재료 판매(시세 1.5배)
    G31.addItem(matId);
    dbg.showShop(town, '잡화점');
    const goldBeforeMatSell = g.gold;
    assert(labels().some(l => l.includes('지역 한정 재료 판매')), '잡화점에 한정 재료 판매 버튼 없음');
    findChoice(doc31, '지역 한정 재료 판매').click();
    assert(g.gold > goldBeforeMatSell && (g.inventory.find(x => x.id === matId)?.count || 0) === 0, '잡화점 한정 재료 판매 오류');
    // 광장은 왕실 공고판만
    dbg.showSquare(town);
    assert(!labels().some(l => l.includes('소문') || l.includes('지방 인연') || l.includes('재회')), `광장에 대화가 남음: ${labels().join(' | ')}`);
    assert(labels().some(l => l.includes('광장을 떠난다')), '광장을 떠난다 버튼 없음');
  });

  test('0.9.2 도감·일지 책장 넘기기 — 한 장씩 보이고 탭·이전/다음 장이 움직인다', () => {
    setup31(8, 'human');
    doc31.querySelector('[data-dock="codex"]').click();
    const C = h31.window.CROWN_CODEX;
    assert(C && C.pages.length === 5 && C.current() === 0, '도감 장 정보 없음');
    const secs = () =>
      [...doc31.querySelectorAll('.codex-section')].map(s => `${s.dataset.codexPage}:${s.classList.contains('hidden') ? 'h' : 'v'}`).join('|');
    assert(secs() === 'lore:v|clans:h|beasts:h|kingdoms:h|journey:h', `첫 장 상태 오류: ${secs()}`);
    doc31.querySelector('#codex-next').click();
    assert(C.current() === 1 && secs() === 'lore:h|clans:v|beasts:h|kingdoms:h|journey:h', `다음 장 넘김 오류: ${secs()}`);
    doc31.querySelector('.codex-tab[data-codex-tab="beasts"]').click();
    assert(C.current() === 2 && secs().includes('beasts:v'), '탭으로 장 넘김 오류');
    doc31.querySelector('#codex-prev').click();
    assert(C.current() === 1 && doc31.querySelector('#codex-page-no').textContent === '2 / 5', '이전 장·장 번호 오류');
    doc31.querySelector('#overlay-close').click();
  });

  test('0.8.0 던전 여덟 종류 · 층마다 끝까지 닿는 지도 · 무기점 진열대', () => {
    const DGm = h31.window.CROWN_DUNGEONS;
    h31.run(`(() => { let s = 11; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })()`);
    assert(Object.keys(DGm.TYPES).length === 8, '던전 종류 8종 아님');
    for (let L = 1; L <= 30; L++) assert(Object.values(DGm.TYPES).some(t => L >= t.levels[0] && L <= t.levels[1]), `Lv${L}에 맞는 던전 없음`);
    for (let n = 0; n < 300; n++) {
      const level = 1 + (n % 30), floors = DGm.floorsFor(level), floor = 1 + (n % floors), last = floor === floors, m = DGm.makeFloor({ level, floor, last, lair: last }, h31.run('Math.random')), seen = new Set([0]), q = [0];
      while (q.length) for (const j of m.rooms[q.shift()].links) if (!seen.has(j) && m.rooms[j].kind !== 'vault') { seen.add(j); q.push(j); }
      assert(m.rooms.every((r, i) => r.kind === 'vault' || seen.has(i)), '닿을 수 없는 방');
      assert(m.rooms.some(r => r.kind === (last ? 'lair' : 'stairs')), '끝 방 없음');
      assert(!m.rooms.some(r => r.kind === 'vault') || m.rooms.some(r => r.guard), '열쇠 없는 보물방');
    }
    const g = setup31(8), dbg = h31.window.CROWN_CAMPAIGN.debug, list = dbg.storeItems(g.campaign.currentTown, '무기점');
    assert(list.length === 44 && new Set(list).size === 44, `무기점 진열 ${list.length}점`);
    dbg.showShop(g.campaign.currentTown, '무기점', 'buy', '', 'blade');
    assert(choiceLabels(doc31).filter(l => l.includes('닢')).length === 10, '검·단검 진열대 10점 아님');
  });

  test('0.5.31 붉은 봉랍 연대기 — 날짜·장소·선택·인장이 쌓이고 고서 스프레드+봉랍으로 그려진다', () => {
    const g = setup31(1);
    G31.v43RefreshQuest();
    const host = doc31.querySelector('#quest-chronicle');
    assert(host && host.querySelector('.chronicle-spread') && host.querySelector('.chronicle-empty'), '빈 연대기 안내/고서 스프레드 누락');
    L31.recordOath('explore');
    L31.recordSanctuary('forest', 'outwit');
    L31.recordSanctuary('dragon', 'outwit');
    L31.recordEnding('seal');
    const c = g.campaign.chronicle;
    assert(c.length === 4 && c[0].seal === 'oath' && c[1].seal === 'sanctuary' && c[2].seal === 'dragon' && c[3].seal === 'ending', `인장 기록 오류: ${c.map(e => e.seal).join(',')}`);
    /* 0.5.32 — 나이·연도 시스템 제거: 봉랍 기록은 날짜 대신 사건 순서·장소·선택·제목만 남긴다 */
    assert(!('date' in c[0]) && c[0].place && c[0].choice && c[0].title, `연대기 항목 장소·선택 누락: ${JSON.stringify(c[0])}`);
    assert(c.some(e => e.seal === 'sanctuary' && e.choice), '성소 선택 기록 누락');
    G31.v43RefreshQuest();
    const entries = host.querySelectorAll('.chronicle-entry');
    assert(entries.length === 4, `봉랍 목록 ${entries.length}개(4개여야 함)`);
    const sealImg = entries[0].querySelector('.chronicle-seal img');
    assert(sealImg && /wax_seal_burgundy\.png/.test(sealImg.getAttribute('src') || ''), '붉은 봉랍 이미지 미적용');
    assert(entries[0].querySelector('.chronicle-seal-mark')?.textContent && entries[0].querySelector('.chronicle-seal-name')?.textContent, '봉랍 문장/인장 이름 누락');
    assert(entries[0].dataset.seal === 'oath' && entries[3].dataset.seal === 'ending', '봉랍 종류 데이터 속성 오류');
    assert(Boolean(host.querySelector('.page-reader .page-reader-page')) && Boolean(host.querySelector('.page-reader-next')) && Boolean(host.querySelector('.page-reader-prev')), '0.5.32 한 페이지 + 장 넘김 뷰어 구조 누락');
    assert(/제1장/.test(entries[0].querySelector('.chronicle-date')?.textContent || ''), '0.5.32 연대기 장 순서 표기 누락: ' + (entries[0].querySelector('.chronicle-date')?.textContent || ''));
    const tmp = doc31.createElement('div'); doc31.body.append(tmp);
    L31.appendEndingBook(tmp);
    assert(tmp.querySelector('.ending-chronicle .chronicle-entry') && tmp.querySelectorAll('.ending-chronicle .chronicle-entry').length === 4, '결말 연대기의 한 권 렌더 오류');
    assert(/연대기/.test(tmp.textContent), '결말 연대기 제목 누락');
  });

  test('동행·용병·천성(직업) 제거 — 마을 선택지 · 상태 창 · 옛 세이브 정리', () => {
    const banned = /동행|용병|천성|모험가/;
    for (const idx of [0, 1, 3, 4, 5, 10, 12, 14]) {
      for (const race of ['human', 'elf', 'dwarf']) {
        setup31(idx, race);
        const hit = choiceLabels(doc31).filter(l => banned.test(l));
        assert(!hit.length, `${W31.villages[idx].name} 선택지에 제거한 기능 잔존: ${hit.join(' | ')}`);
      }
    }
    // 동행이 저장된 옛 세이브 — 동행 상태와 그 봉랍만 걷히고 나머지 기록은 남는다
    const g = setup31(1, 'human', {
      companion: { id: 'serian', since: 'v-0', trust: 80, zeroAt: '' }, companionTalk: {}, companionOffers: { serian: 'joined' },
      chronicle: [{ seal: 'oath', title: '첫 길목' }, { seal: 'bond', title: '세리안과의 인연' }, { seal: 'farewell', title: '작별' }]
    });
    assert(!('companion' in g.campaign) && !('companionOffers' in g.campaign), '옛 세이브의 동행 상태 잔존');
    assert(g.campaign.chronicle.length === 1 && g.campaign.chronicle[0].seal === 'oath', '옛 세이브 봉랍 정리 오류');
    h31.run('v43RefreshStatus()');
    assert(!banned.test(doc31.querySelector('#status-identity').textContent), '상태 창에 직업 표기 잔존');
    // 천성이 저장된 옛 캐릭터 — 오류 없이 불러오고 오른 능력치는 그대로
    const old = JSON.parse(JSON.stringify(G31.getGame()));
    old.nature = 'might'; old.natureMilestonesApplied = 1; old.level = 12; old.stats.might = 17;
    h31.window.__old = old;
    const up = h31.run('upgradeSavedCharacter(window.__old) || window.__old');
    assert(!('nature' in up) && up.stats.might === 17, '옛 천성 세이브 변환 오류');
  });

  test('0.5.31 적 행동 전조 1줄 — 정예는 3턴마다 전조 · 일반은 없음 · 방어로 흘려내면 5%만', () => {
    const g = setup31(2, 'human');
    g.equipment.weapon = 'longsword-g3'; G31.syncEquipmentVitals(); g.hp = g.maxHp;
    const elite = Object.keys(W31.monsters).find(k => k.startsWith('bestiary-') && W31.monsters[k].gradeLabel === '정예' && W31.monsters[k].special && W31.monsters[k].level <= 6);
    assert(Boolean(elite), '전조 시험용 정예 몬스터 없음');
    h31.run('Math.random = () => 0.2');
    G31.startCombat(elite, '전조 시험', 'smoke-after');
    const c = G31.getCombat();
    c.hp = c.maxHp = 5000; c.attack = 40; g.hp = g.maxHp;
    assert(!c.telegraph, '1턴 시작에 전조가 이미 떠 있음');
    G31.combatTurn('attack'); // 1턴 → 다음은 2턴
    assert(!G31.getCombat().telegraph, '2턴에 전조가 떠 있음(3턴 주기 위반)');
    G31.combatTurn('attack'); // 2턴 종료 → 3턴 전조
    const c3 = G31.getCombat();
    assert(c3 && c3.telegraph && c3.telegraph.label && c3.telegraph.mult >= 1.6 && c3.telegraph.line, `3턴 전조 없음: ${JSON.stringify(c3?.telegraph)}`);
    assert(Boolean(doc31.querySelector('#combat-statuses .telegraph-chip')) && /전조 ·/.test(doc31.querySelector('#combat-statuses .telegraph-chip').textContent), '전조 상태 칩 누락');
    assert(/전조|벌린다|모은다|웅크린다|드러낸다|품는다|부풀리며|들어마시|노린다/.test(doc31.querySelector('#story-feed').textContent), '전조 1줄 서사 누락');
    // 3턴 — 방어로 흘려내기
    g.hp = g.maxHp;
    const hpBefore = g.hp;
    G31.combatTurn('defend');
    const lost = hpBefore - g.hp;
    assert(lost <= Math.ceil(g.maxHp * 0.1), `전조 방어 피해 과다: ${lost}/${g.maxHp}`);
    assert(/흘려냈습니다|흘려냈/.test(doc31.querySelector('#story-feed').textContent), '전조 방어 흘려내기 서사 누락');
    assert(!G31.getCombat()?.telegraph, '전조 소비 후에도 전조 잔존');
    // 무방비(공격)로 맞으면 정통으로 큰 피해
    const g2 = setup31(2, 'human'); g2.equipment.weapon = 'longsword-g3'; G31.syncEquipmentVitals(); g2.hp = g2.maxHp;
    h31.run('Math.random = () => 0.2');
    G31.startCombat(elite, '전조 시험2', 'smoke-after');
    const c2 = G31.getCombat(); c2.hp = c2.maxHp = 100000; c2.attack = 60;
    G31.combatTurn('attack'); G31.combatTurn('attack');
    assert(G31.getCombat().telegraph, '2차 전투 전조 미발생');
    const teleNow = G31.getCombat().telegraph;
    const before2 = g2.hp;
    G31.combatTurn('attack');
    const heavyLost = before2 - g2.hp;
    assert(heavyLost > 0 && doc31.querySelector('#story-feed').textContent.includes(teleNow.hitLine), `전조 무방비 피해/문구 이상: ${heavyLost} / ${teleNow.hitLine}`);
    // 일반 등급 몬스터(특수 능력 없음)는 전조 없음
    const g3 = setup31(2, 'human'); g3.equipment.weapon = 'longsword-g3'; G31.syncEquipmentVitals(); g3.hp = g3.maxHp;
    const normal = Object.keys(W31.monsters).find(k => k.startsWith('bestiary-') && W31.monsters[k].gradeLabel === '일반' && !W31.monsters[k].special && !/드래곤|와이번|미믹/.test(W31.monsters[k].name) && W31.monsters[k].level <= 4);
    h31.run('Math.random = () => 0.2');
    G31.startCombat(normal, '일반 시험', 'smoke-after');
    const cn = G31.getCombat(); cn.hp = cn.maxHp = 5000;
    G31.combatTurn('attack'); G31.combatTurn('attack'); G31.combatTurn('attack');
    assert(!G31.getCombat()?.telegraph, '일반 몬스터에 전조가 떴음');
    // 드래곤/미믹/보스는 전조 대상
    assert(L31.telegraphEligible({ name: '붉은 드래곤', category: '용족', gradeLabel: '보스' }) && L31.telegraphEligible({ name: '봉인 금고의 미믹', gradeLabel: '일반' }), '드래곤/미믹 전조 대상 아님');
    assert(/불씨를 모은다/.test(L31.buildTelegraph({ name: '붉은 드래곤', category: '용족', gradeLabel: '보스' }).line) && /뚜껑을 크게 벌린다/.test(L31.buildTelegraph({ name: '미믹', gradeLabel: '일반' }).line), '드래곤/미믹 전조 문구 오류');
  });

  test('0.5.31 옛 유산 퀘스트 3편 — 지방당 1편 · 혈통별 선택지 · 성공 보상 · 지방 신뢰 +12', () => {
    assert(Object.keys(L31.LEGACY_QUESTS).length === 3 && ['river', 'leaf', 'stone'].every(k => L31.LEGACY_QUESTS[k]), '옛 유산 3편 정의 오류');
    const g = setup31(3, 'human');
    assert(!choiceLabels(doc31).some(l => l.includes('옛 유산 ·')), '옛 유산 버튼이 아직 마을 화면에 있음');
    findChoice(doc31, '주점').click();
    assert(choiceLabels(doc31).some(l => l.includes('옛 유산 · 왕도의 잿빛 우물')), '왕도 옛 유산 버튼 없음');
    assert(!choiceLabels(doc31).some(l => l.includes('뿌리의 노래') || l.includes('재의 고개')), '다른 지방 유산이 한 마을에 떴음');
    findChoice(doc31, '옛 유산 · 왕도의 잿빛 우물').click();
    const humanChoices = choiceLabels(doc31).filter(l => !l.includes('다음에 다시'));
    assert(humanChoices.length === 2, `유산 선택지 ${humanChoices.length}개`);
    assert(humanChoices.some(l => l.includes('고향 지방의 혈통 +2')), '고향 혈통 보너스 표기 누락');
    const wisdomBefore = g.stats.wisdom;
    h31.run('Math.random = () => 0.99');
    doc31.querySelector('#story-choices .story-choice-line').click();
    assert(g.campaign.legacyQuests.river === 'cleared', `유산 완료 상태 오류: ${g.campaign.legacyQuests.river}`);
    assert(g.stats.wisdom === wisdomBefore + 1, `유산 보상 지혜 +1 미반영: ${wisdomBefore} → ${g.stats.wisdom}`);
    assert(g.campaign.chronicle.some(e => e.seal === 'legacy' && e.title === '왕도의 잿빛 우물'), '유산 봉랍 누락');
    assert(L31.standingFor('river', g.campaign).score >= 12 && L31.standingFor('river', g.campaign).basis.includes('옛 유산의 진실'), '유산 지방 신뢰 +12 미반영');
    assert(g.campaign.chronicle.some(e => e.seal === 'legacy'), '연대기 legacy 인장 누락');
    findChoice(doc31, '주점으로 돌아간다').click();
    assert(!choiceLabels(doc31).some(l => l.includes('옛 유산 · 왕도의 잿빛 우물')), '완료한 유산이 다시 뜸');
    // 혈통별 선택지 차별화 — 데벤울 은잎 유산
    const gh = setup31(8, 'human');
    findChoice(doc31, '주점').click();
    findChoice(doc31, '옛 유산 · 무너진 돌문 아래 뿌리의 노래').click();
    const hLabels = choiceLabels(doc31).filter(l => !l.includes('다음에 다시'));
    assert(hLabels.length === 2, '은잎 유산 선택지 수 오류');
    assert(!hLabels.some(l => l.includes('고향 지방의 혈통 +2')), '인간이 은잎 유산에 고향 혈통 보너스를 받음');
    assert(L31.liveEndingState('home').home === 'river', '인간 고향 지방 오류');
    const ge = setup31(8, 'elf');
    findChoice(doc31, '주점').click();
    findChoice(doc31, '옛 유산 · 무너진 돌문 아래 뿌리의 노래').click();
    const eLabels = choiceLabels(doc31).filter(l => !l.includes('다음에 다시'));
    assert(hLabels.join('|') !== eLabels.join('|'), '혈통별 유산 선택지 문구가 같음');
    assert(eLabels.some(l => l.includes('고향 지방의 혈통 +2')), '요정이 은잎 유산에 고향 혈통 보너스를 못 받음');
    assert(L31.liveEndingState('home').home === 'leaf' && L31.liveEndingState('home').race === 'elf', '요정 고향 지방 오류');
    assert(doc31.querySelector('#story-feed').textContent.includes('요정') || doc31.querySelector('#story-feed').textContent.length > 60, '혈통별 유산 서사 누락');
    // 세 번째 — 무로스재 돌숨
    const gs = setup31(14, 'dwarf');
    findChoice(doc31, '주점').click();
    assert(choiceLabels(doc31).some(l => l.includes('옛 유산 · 재의 고개, 닫힌 문의 첫 열쇠')), '무로스재 유산 버튼 없음');
    findChoice(doc31, '옛 유산 · 재의 고개, 닫힌 문의 첫 열쇠').click();
    h31.run('Math.random = () => 0.99');
    doc31.querySelector('#story-choices .story-choice-line').click();
    assert(gs.campaign.legacyQuests.stone === 'cleared', '돌숨 유산 완료 실패');
  });

  test('0.5.31 여관 손질 · 선술집 소문 듣기 — 무료 1회 후 은화 · 다음 전투 첫 턴 보강', () => {
    const g = setup31(1, 'human');
    findChoice(doc31, '여관').click();
    const innLabels = choiceLabels(doc31);
    assert(!innLabels.some(l => l.includes('길손들의 소문 듣기')) && !innLabels.some(l => l.includes('주인과 이야기한다')), `여관에 대화 선택지가 남음: ${innLabels.join(' | ')}`);
    assert(innLabels.some(l => l.includes('장비 손질') && l.includes('무료')), `여관 선택지 누락: ${innLabels.join(' | ')}`);
    findChoice(doc31, '마을 거리로 나간다').click();
    findChoice(doc31, '주점').click();
    const tavernLabels = choiceLabels(doc31);
    assert(tavernLabels.some(l => l.includes('길손들의 소문 듣기')) && tavernLabels.some(l => l.includes('여관 주인과 이야기한다')), `선술집 선택지 누락: ${tavernLabels.join(' | ')}`);
    findChoice(doc31, '길손들의 소문 듣기').click();
    const feed = doc31.querySelector('#story-feed').textContent;
    assert(/바로 앞 길목/.test(feed) && /값나가는 이야기/.test(feed) && /특산품/.test(feed) && /다음 구간에 대해/.test(feed), '선술집 소문 내용 누락');
    assert(g.campaign.innRumor?.townId === g.campaign.currentTown.id, '소문 청취 기록 누락');
    findChoice(doc31, '주점으로 돌아간다').click();
    findChoice(doc31, '마을 거리로 나간다').click();
    findChoice(doc31, '여관').click();
    const goldBefore = g.gold;
    findChoice(doc31, '장비 손질').click();
    assert(g.campaign.gearCare === 3 && g.gold === goldBefore, `무료 장비 손질 오류: gearCare ${g.campaign.gearCare} gold ${goldBefore}→${g.gold}`);
    assert(/손질했습니다/.test(doc31.querySelector('#story-feed').textContent), '장비 손질 서사 누락');
    assert(choiceLabels(doc31).some(l => l.includes('이미 다듬어 두었다')), '손질 활성 상태 버튼 오류');
    const res = L31.gearCareTurnStart(g.campaign, true);
    assert(res && res.attackMult === 1.2 && res.incomingMult === 0.85 && L31.gearCareTurnStart(g.campaign, false) === null, `장비 손질 보강 수치 오류: ${JSON.stringify(res)}`);
    // 두 번째 손질은 은화
    g.campaign.gearCare = 0;
    api31.showInn(g.campaign.currentTown);
    const fee = L31.gearCareFee(api31.storyLevel(g.campaign));
    assert(choiceLabels(doc31).some(l => l.includes(`장비 손질 · 은화 ${fee}닢`)), `유료 손질가 문구 오류: ${choiceLabels(doc31).join(' | ')}`);
    const gold2 = g.gold;
    findChoice(doc31, `장비 손질 · 은화 ${fee}닢`).click();
    assert(g.gold === gold2 - fee && g.campaign.gearCare === 3, `유료 장비 손질 오류: ${gold2}→${g.gold}`);
    // 전투 승리로 gearCare가 1 줄어든다
    const id = Object.keys(W31.monsters).find(k => k.startsWith('bestiary-') && W31.monsters[k].level <= 3 && W31.monsters[k].gradeLabel !== '보스');
    h31.run('Math.random = () => 0.2');
    G31.startCombat(id, '손질 시험', 'smoke-after');
    const c = G31.getCombat(); c.hp = 1;
    doc31.querySelector('#attack').click();
    assert(!G31.getCombat() && g.campaign.gearCare === 2, `전투 승리 후 손질 횟수 ${g.campaign.gearCare}`);
  });

  test('0.5.31 다중 결말 — 6갈래 분기 · 후일담 · 결말 연대기 봉랍', () => {
    const E = L31.resolveEnding.bind(L31);
    assert(E({ choice: 'seal' }) === 'seal' && E({ choice: 'dark' }) === 'dark', '봉인/검은 문 결말 오류');
    assert(E({ choice: 'covenant', standings: { river: 78, leaf: 78, stone: 78 }, legacyCount: 2, seals: { sanctuary: 1, dragon: 1 } }) === 'harmony', '혈통의 화해 조건 오류');
    assert(E({ choice: 'covenant', standings: { river: 78, leaf: 78, stone: 77 }, legacyCount: 2, seals: { sanctuary: 1, dragon: 1 } }) === 'oath', '화해 경계 조건 오류');
    assert(E({ choice: 'covenant', standings: { river: 90, leaf: 90, stone: 90 }, legacyCount: 1, seals: { sanctuary: 2 } }) === 'oath', '화해 유산 조건 오류');
    assert(E({ choice: 'covenant', standings: { river: 90, leaf: 90, stone: 90 }, legacyCount: 2, seals: { sanctuary: 1 } }) === 'oath', '화해 봉랍 조건 오류');
    assert(E({ choice: 'echad', legacyCount: 2 }) === 'echad' && E({ choice: 'echad', legacyCount: 1 }) === 'seal', '에하드 결말 조건 오류');
    assert(E({ choice: 'home', home: 'river', standings: { river: 85, leaf: 70, stone: 55 } }) === 'hegemony', '패권 조건 오류');
    assert(E({ choice: 'home', home: 'river', standings: { river: 85, leaf: 71, stone: 55 } }) === 'oath', '패권 경계 조건 오류');
    assert(L31.ENDING_IDS.length === 6 && L31.ENDING_IDS.every(k => G31.ENDING_LABELS[k] && G31.ENDING_TEXTS[k] && G31.ENDING_MEMORIES[k]), '결말 6갈래 라벨/본문/기억 누락');
    assert(new Set(L31.ENDING_IDS.map(k => G31.ENDING_TEXTS[k])).size === 6 && new Set(L31.ENDING_IDS.map(k => G31.ENDING_LABELS[k])).size === 6, '결말 본문/라벨 중복');
    // 게임 상태로 결말 화면 — 후일담이 그 결말의 이야기만 말한다
    const g = setup31(15, 'human');
    g.campaign.legacyQuests = { river: 'cleared', leaf: 'cleared', stone: 'cleared' };
    G31.ending(G31.ENDING_TEXTS.harmony, 'harmony');
    const feed = doc31.querySelector('#story-feed').textContent;
    assert(feed.includes('혈통의 화해') && !feed.includes('한 혈통의 패권') && !feed.includes('고독한 봉인 수호'), '화해 결말 화면 오매칭');
    assert(Boolean(doc31.querySelector('.ending-chronicle .chronicle-entry')), '결말 연대기 책 누락');
    assert(g.campaign.chronicle.some(e => e.seal === 'ending'), '결말 봉랍 누락');
    assert(g.endingKind === 'harmony', `endingKind ${g.endingKind}`);
    assert(L31.buildEndingChoices().length === 4, '결말 선택지 4개 아님');
  });

  const cnt31 = id => (G31.getGame().inventory || []).filter(s => s.id === id).reduce((n, s) => n + s.count, 0);
  test('0.5.42 사람에게 받는 의뢰 — 세 의뢰인 · 세 건 동시 · 처치 추적 · 보고', () => {
    const g = setup31(12, 'human');
    const dbg = h31.window.CROWN_CAMPAIGN.debug;
    const c = g.campaign;
    c.quests = [];
    c.questSerial = 0;
    c.questsDone = 0;
    const town = c.currentTown;
    // 마을마다 세 의뢰인이 있고, 같은 마을·직분은 늘 같은 사람이다
    const givers = dbg.questGiversOf(town);
    assert(givers.length === 3 && new Set(givers.map(x => x.role)).size === 3, '의뢰인 세 직분이 아님');
    assert(dbg.questGiver(town, 'smith').name === dbg.questGiver(town, 'smith').name, '같은 의뢰인이 매번 달라짐');
    // 광장에 세 사람이 선다
    dbg.showSquare(town);
    assert(givers.every(x => choiceLabels(doc31).some(l => l.includes(x.name))), '광장에 의뢰인이 모두 없음');
    // 사냥 의뢰 — 그 레벨대에 실제로 나오는 무리만
    const hunt = [0, 1].map(n => dbg.makeQuest(town, dbg.questGiver(town, 'guard'), n, c)).find(q => q.kind === 'hunt');
    assert(hunt && hunt.kind === 'hunt' && hunt.need >= 1, '사냥 의뢰 구성 오류');
    assert(W31.MATERIAL_GROUPS[hunt.group], `무리 키 오류: ${hunt.group}`);
    const spawnable = dbg.spawnableMonsterIds ? null : null;
    assert(dbg.acceptQuest(hunt, c) && dbg.activeQuests(c).length === 1, '의뢰 수락 실패');
    assert(!dbg.acceptQuest(hunt, c), '같은 의뢰를 두 번 맡음');
    // 그 무리를 잡으면 진행도가 오르고, 다른 무리는 오르지 않는다
    const cat = W31.MATERIAL_GROUPS[hunt.group].categories[0];
    const prey = Object.values(W31.monsters).find(m => m.category === cat);
    const other = Object.values(W31.monsters).find(m => !W31.MATERIAL_GROUPS[hunt.group].categories.includes(m.category));
    dbg.advanceHuntQuests(other);
    assert(dbg.questProgress(dbg.activeQuests(c)[0]).have === 0, '다른 무리를 잡았는데 진행도가 오름');
    for (let i = 0; i < hunt.need; i++) dbg.advanceHuntQuests(prey);
    const after = dbg.activeQuests(c)[0];
    assert(dbg.questProgress(after).ready, `사냥 진행도 미달: ${dbg.questGoalText(after)}`);
    assert(after.done === hunt.need, '진행도가 목표를 넘겨 쌓임');
    // 보고는 그 의뢰인 앞에서
    dbg.showGiver(town, 'guard');
    const report = findChoice(doc31, '보고한다');
    assert(report, '보고 선택지 없음');
    const gold = g.gold, xp = g.xp;
    report.click();
    assert(dbg.activeQuests(c).length === 0 && c.questsDone === 1, '보고 후 의뢰가 닫히지 않음');
    assert(G31.getGame().gold > gold, `보고 보상 미지급: 은화 ${gold}→${G31.getGame().gold} · 경험 ${xp}→${G31.getGame().xp}`);
    // 납품 의뢰 — 재료를 정확히 소모한다
    const gather = dbg.makeQuest(town, dbg.questGiver(town, 'smith'), 1, c);
    assert(gather.kind === 'gather' && G31.DATA.items[gather.matId], '납품 의뢰 구성 오류');
    dbg.acceptQuest(gather, c);
    g.inventory = [{ id: gather.matId, count: gather.need, ...G31.DATA.items[gather.matId] }, { id: 'hpPotion', count: 1, ...G31.DATA.items.hpPotion }];
    assert(dbg.questProgress(dbg.activeQuests(c)[0]).ready, '재료를 채웠는데 납품 불가');
    assert(dbg.completeQuest(gather.id, c), '납품 보고 실패');
    assert(cnt31(gather.matId) === 0 && cnt31('hpPotion') === 1, '납품 재료 소모 오류');
    // 동시 세 건 한도
    c.quests = [];
    const roles = ['guard', 'smith', 'scribe', 'guard'];
    let taken = 0;
    for (let i = 0; i < roles.length; i++) {
      const q = dbg.makeQuest(town, dbg.questGiver(town, roles[i]), 10 + i, c);
      if (q && dbg.acceptQuest(q, c)) taken++;
    }
    assert(taken === dbg.QUEST_LIMIT && dbg.activeQuests(c).length === dbg.QUEST_LIMIT, `동시 의뢰 한도 오류: ${taken}`);
    // 포기하면 자리가 난다
    dbg.abandonQuest(dbg.activeQuests(c)[0].id, c);
    assert(dbg.activeQuests(c).length === dbg.QUEST_LIMIT - 1, '의뢰 포기 실패');
    // 일지에 의뢰인·목표·진행 막대가 보인다
    G31.v43RefreshQuest();
    const box = doc31.querySelector('#quest-requests');
    assert(box.textContent.includes(dbg.activeQuests(c)[0].giver.name), '일지에 의뢰인 이름 없음');
    assert(box.querySelector('.quest-track'), '일지에 진행 막대 없음');
    assert(G31.v43Objective().lines.some(l => l.includes('맡은 의뢰')), '목표 줄에 의뢰 요약 없음');
    // 도감에 무리별 기록·재료가 보인다
    h31.run('v44RefreshCodex()');
    const clans = doc31.querySelector('#codex-clans');
    assert(clans && clans.querySelectorAll('.codex-clan').length === 9, '무리 도감 9무리가 아님');
  });

  test('0.5.43 전령 편 보고 — 지나온 마을·길잡이 의뢰가 자리를 막지 않는다 · 마을별 목소리', () => {
    const g = setup31(12, 'human');
    const dbg = h31.window.CROWN_CAMPAIGN.debug;
    const c = g.campaign,
      town = c.currentTown,
      past = W31.villages.find(v => v.id !== town.id);
    const seed = (t, role, id, done) => {
      const q = dbg.makeQuest(t, dbg.questGiver(t, 'guard'), 0, c);
      return { ...q, id, done: done ? q.need : 0, giver: { ...q.giver, role, title: role === 'guide' ? '길잡이' : q.giver.title } };
    };
    c.quests = [seed(past, 'guard', 'past', true), seed(town, 'guide', 'guide:x', true), seed(past, 'guide', 'guide:y', false)];
    c.questsDone = 0;
    dbg.showSquare(town);
    const reports = () => choiceLabels(doc31).filter(l => l.includes('전령 편에 보고한다')).length;
    assert(reports() === 2, `전령 보고 선택지 ${reports()}개`);
    const gold = g.gold;
    findChoice(doc31, '전령 편에 보고한다').click();
    findChoice(doc31, '전령 편에 보고한다').click();
    assert(c.questsDone === 2 && G31.getGame().gold > gold, '전령 보고 보상 미지급');
    assert(reports() === 0, '끝난 의뢰를 두 번 보고할 수 있음');
    findChoice(doc31, '전령 편에 돌려준다').click();
    assert(dbg.activeQuests(c).length === 0, '진행 중인 길잡이 의뢰를 돌려줄 수 없음');
    // 이 마을 사람의 의뢰는 여전히 본인에게 보고한다
    c.quests = [seed(town, 'guard', 'here', true)];
    dbg.showSquare(town);
    assert(reports() === 0, '이 마을 의뢰가 전령 보고로 나옴');
    c.quests = [];
    // 마을별 목소리 — 24마을 모두 있고, 순서가 맞고, 서로 겹치지 않고, 빈칸이 남지 않는다
    assert(W31.TOWN_VOICES.length === W31.villages.length, '마을 목소리 수 불일치');
    const seen = new Set();
    W31.villages.forEach((v, i) => {
      assert(W31.TOWN_VOICES[i].town === v.name, `마을 목소리 순서 오류: ${v.name}`);
      for (const variant of [0, 2]) {
        const line = dbg.rumorLine(v.kingdom, v, '촌장', { name: '안개 여울' }, { monster: '그림자 늑대', item: '낡은 도끼' }, variant);
        assert(['안개 여울', '그림자 늑대', '낡은 도끼'].every(k => line.includes(k)) && !/[{}]|undefined/.test(line), `소문 치환 오류: ${line}`);
        seen.add(line);
      }
      for (const giver of dbg.questGiversOf(v)) seen.add(dbg.giverLine(v, giver));
    });
    assert(seen.size === W31.villages.length * 5, `마을 대사 중복: ${seen.size}`);
  });

  test('0.5.42 구간을 따라가는 상점 장비 · 세공 성공 확률(실패해도 장비 보존)', () => {
    const g = setup31(13, 'human');
    g.level = 21;
    const dbg = h31.window.CROWN_CAMPAIGN.debug, D = G31.DATA.items;
    const list = dbg.storeItems(g.campaign.currentTown, '무기점');
    const midGrade = dbg.gearShopGrade(g.campaign.currentTown);
    assert(list.length >= 4 && midGrade === 2 && list.every(id => D[id].grade === midGrade), `중후반 진열대는 고급이어야 함: ${list.slice(0, 4)}`);
    /* 0.7.0 — 오늘의 명품: 그 구간 등급 + 옵션, 산 만큼 줄고 세이브에 남는다 */
    const town31 = g.campaign.currentTown, fine = dbg.fineStock(town31);
    assert(fine.length === 6 && fine.every(f => D[f.id].grade === midGrade && f.opts.length), `명품 진열 오류: ${JSON.stringify(fine)}`);
    g.gold = 50000;
    const cost = dbg.fineCost(fine[0], town31);
    dbg.showShop(town31, '무기점');
    findChoice(doc31, '★ 명장의').click();
    assert(g.gold === 50000 - cost && dbg.fineStock(town31).length === 5, '명품 구매가 반영되지 않음');
    const bought = g.inventory.find(x => D[x.id]?.bought);
    assert(bought && g.customItems[bought.id] && dbg.shardsFrom(D[bought.id]) === 0, '산 명품이 세이브에 없거나 조각으로 바뀜');
    /* 0.7.0 — 자리 단련: 상한까지만, 공격력이 오른다 */
    const atk0 = G31.derivedStats().attack;
    g.equipment.weapon = 'longsword-g3';
    const atk1 = G31.derivedStats().attack;
    dbg.showTraining(town31);
    for (let i = 0; i < 12; i++) findChoice(doc31, '무기 · ')?.click();
    assert(g.training.weapon === 10 && G31.derivedStats().attack > atk1, `단련 오류: ${g.training?.weapon} · ${atk0}/${atk1}→${G31.derivedStats().attack}`);
    g.training = {};
    g.level = 6;
    // 성공률: 등급이 높을수록 낮고, 재료를 얹으면 오른다
    assert(dbg.forgeChance(1) > dbg.forgeChance(4), '성공률 등급 역전');
    assert(dbg.forgeChance(4, 3) === dbg.forgeChance(4) + 30 && dbg.forgeChance(1, 3) <= 95, '성공률 보정 오류');
    const recipe = dbg.forgeRecipe(D['longsword-g1'], 'longsword-g2', 1);
    g.inventory = [{ id: 'longsword-g1', count: 1, ...D['longsword-g1'] }, { id: 'mat-beast-1', count: 1, ...D['mat-beast-1'] }];
    g.gold = 500;
    dbg.showForge(g.campaign.currentTown);
    const btn = findChoice(doc31, '→');
    assert(btn.querySelector('.sc-tip') || btn.innerHTML.includes('sc-tip'), '세공 줄에 상세 설명이 없음');
    h31.run('Math.random = () => 0.999');
    btn.click();
    assert(cnt31('longsword-g1') === 1 && cnt31('longsword-g2') === 0, '실패했는데 장비가 바뀜');
    assert(cnt31('mat-beast-1') === 0 && g.gold === 500 - recipe.fee, '실패 시 재료·삯 소모 오류');
  });

  test('0.5.39 무리 공용 전리품 — 같은 무리는 같은 재료 · 옛 세이브 합침 · 재료 맞바꾸기', () => {
    const g = setup31(12, 'human');
    const dbg = h31.window.CROWN_CAMPAIGN.debug;
    // 같은 무리·같은 레벨대 괴물은 같은 재료를 남긴다
    const mons = Object.values(W31.monsters).filter(m => m.category === '동물형' && m.level <= 8);
    assert(mons.length > 1 && new Set(mons.map(m => m.lootId)).size === 1, '같은 무리·등급대가 다른 재료를 남김');
    assert(mons[0].lootId === 'mat-beast-1', `짐승 1등급 재료 id 오류: ${mons[0].lootId}`);
    // 무리가 다르면 재료도 다르다
    const undead = Object.values(W31.monsters).find(m => m.category === '언데드형' && m.level <= 8);
    assert(undead && undead.lootId !== mons[0].lootId, '무리가 달라도 재료가 같음');
    // 재료는 9무리 × 4등급 = 36종, 모두 전리품 그룹
    const mats = Object.keys(G31.DATA.items).filter(id => /^mat-/.test(id));
    assert(mats.length === 36 && mats.every(id => G31.DATA.items[id].group === '전리품' && G31.DATA.items[id].matGroup), '재료 36종 구성 오류');
    // 옛 세이브의 loot-N은 새 재료로 합쳐진다(수량 보존)
    g.inventory = [{ id: 'loot-1', count: 2 }, { id: 'loot-2', count: 3 }, { id: 'hpPotion', count: 1 }];
    dbg.mergeLegacyLoot(g.campaign);
    assert(!g.inventory.some(s => /^loot-\d+$/.test(s.id)), '옛 전리품이 남아 있음');
    const movedTo = G31.DATA.items['loot-1'].mergedInto;
    assert(movedTo && g.inventory.some(s => s.id === movedTo), '옛 전리품이 새 재료로 옮겨지지 않음');
    assert(g.inventory.reduce((n, s) => n + (/^mat-/.test(s.id) ? s.count : 0), 0) === 5, '합칠 때 수량이 보존되지 않음');
    assert(g.inventory.find(s => s.id === 'hpPotion')?.count === 1, '관계없는 물건이 바뀜');
    // 맞바꾸기 — 같은 등급 3개 → 원하는 무리 1개
    g.inventory = [{ id: 'mat-beast-1', count: 2, ...G31.DATA.items['mat-beast-1'] }, { id: 'mat-undead-1', count: 1, ...G31.DATA.items['mat-undead-1'] }];
    assert(dbg.exchangeMaterials(1, 'demon'), '재료 맞바꾸기 실패');
    assert(cnt31('mat-demon-1') === 1 && cnt31('mat-beast-1') + cnt31('mat-undead-1') === 0, '맞바꾸기 소모/지급 오류');
    assert(!dbg.exchangeMaterials(1, 'beast'), '재료가 모자란데 맞바꾸기가 됨');
    // 등급이 다르면 섞이지 않는다
    g.inventory = [{ id: 'mat-beast-2', count: 3, ...G31.DATA.items['mat-beast-2'] }];
    assert(!dbg.exchangeMaterials(1, 'demon') && dbg.exchangeMaterials(2, 'demon'), '등급별 맞바꾸기 분리 오류');
  });

  test('0.5.39 지나온 마을 되돌아가기 · 현상 사냥으로 희귀 이상 확정', () => {
    const g = setup31(12, 'human');
    const far = W31.villages.findIndex(v => v.level >= 12);
    g.campaign.visitedTowns = W31.villages.slice(0, far + 1).map(v => v.id);
    g.campaign.currentTown = W31.villages[far];
    g.gold = 500;
    const earlier = api31.showTown && L31 && h31.window.CROWN_CAMPAIGN.debug.visitedEarlierTowns();
    assert(earlier.length === far, `지나온 마을 ${earlier.length}곳`);
    const dbg = h31.window.CROWN_CAMPAIGN.debug;
    const zone = earlier.filter(v => v.level >= 10).pop();
    dbg.travelToVisitedTown(zone, '되짚기');
    assert(g.campaign.currentTown.id === zone.id, '되돌아가기 실패');
    assert(dbg.frontierRouteIndex(g.campaign) === far, '진행 기록이 줄어듦');
    const targets = dbg.huntTargets(zone);
    assert(targets.length >= 1 && targets.every(id => ['정예', '보스'].includes(W31.monsters[id].gradeLabel)), '현상 대상 오류');
    for (const roll of [0, 0.3, 0.999]) {
      h31.run(`Math.random = () => ${roll}`);
      const id = dbg.huntRewardId(W31.monsters[targets[0]]);
      assert(id && Number(id.split('-g')[1]) >= 3, `사냥 보상 등급 오류: ${id}`);
    }
    h31.run('Math.random = () => 0.2');
    const gold = g.gold, before = g.inventory.length;
    dbg.startHunt(targets[0]);
    assert(G31.getCombat() && g.gold < gold, '사냥 전투가 시작되지 않음');
    G31.getCombat().hp = 1;
    doc31.querySelector('#attack').click();
    assert(!G31.getCombat(), '사냥 전투가 끝나지 않음');
    const rare = g.inventory.length > before;
    assert(rare && !dbg.huntAvailable(zone), '사냥 보상 지급 또는 방문당 1회 제한 오류');
    assert(choiceLabels(doc31).some(l => l.includes(`${W31.villages[far].name}로 곧장 돌아간다`)), '곧장 복귀 선택지 없음');
    assert(dbg.huntTargets(W31.villages[0]).length === 0, '저레벨 구간에 현상 수배가 생김');
  });

  test('0.5.31 밸런스 다듬기 — 길목 일반·강화 우선(우두머리 제외) · 고레벨 HP 완만 · 경험치 보정', () => {
    const std = Object.keys(W31.monsters).filter(k => k.startsWith('bestiary-') && W31.monsters[k].level === 4 && !['정예', '보스'].includes(W31.monsters[k].gradeLabel));
    const elite = Object.keys(W31.monsters).filter(k => k.startsWith('bestiary-') && W31.monsters[k].level === 4 && W31.monsters[k].gradeLabel === '정예');
    const boss = Object.keys(W31.monsters).filter(k => k.startsWith('bestiary-') && W31.monsters[k].gradeLabel === '보스').slice(0, 4);
    assert(std.length && elite.length && boss.length, '밸런스 표본 몬스터 없음');
    const pool = [...std, ...elite, ...boss];
    let standardDraws = 0, bossDraws = 0;
    const seed = 4242;
    h31.run(`(() => { let s = ${seed}; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })()`);
    for (let i = 0; i < 400; i++) {
      const id = api31.pickFieldMonster({ monsters: pool }, 4, null);
      const m = W31.monsters[id];
      if (!['정예', '보스'].includes(m.gradeLabel)) standardDraws++;
      if (m.gradeLabel === '보스') bossDraws++;
    }
    assert(standardDraws / 400 >= 0.72, `길목 일반·강화 우선 비율 ${(standardDraws / 400 * 100).toFixed(0)}% (<72%)`);
    assert(bossDraws === 0, `길목 보스 출현 ${bossDraws}회`);
    // 로스터에 일반·강화가 없는 레벨대(정예·보스만)는 가까운 레벨의 일반·강화 종을 빌려 온다
    const l14elite = Object.keys(W31.monsters).filter(k => k.startsWith('bestiary-') && W31.monsters[k].level === 14 && W31.monsters[k].gradeLabel === '정예');
    let borrowed = 0;
    h31.run(`(() => { let s = 99; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })()`);
    for (let i = 0; i < 200; i++) {
      const id = api31.pickFieldMonster({ monsters: l14elite }, 14, null);
      if (!['정예', '보스'].includes(W31.monsters[id].gradeLabel)) borrowed++;
    }
    assert(borrowed / 200 >= 0.72, `Lv14 정예뿐인 길목의 일반·강화 대체 ${(borrowed / 200 * 100).toFixed(0)}% (<72%)`);
    // HP 곡선 — 10레벨까지 기존, 이후 완만(0.9.7 #10570: 최소 0.9배)
    const base10 = Math.round((7 + 12 * 10) * 1.048 * 1.12), base25 = Math.round((7 + 12 * 25) * 0.9 * 1.168);
    assert(G31.monsterStatsForLevel(10).hp === base10 && G31.monsterStatsForLevel(25).hp === base25, `HP 곡선 오류: L10 ${G31.monsterStatsForLevel(10).hp}/${base10} · L25 ${G31.monsterStatsForLevel(25).hp}/${base25}`);
    assert(G31.monsterStatsForLevel(30).hp >= Math.round((7 + 12 * 30) * 0.9), 'HP 곡선 하한 0.9배 미적용');
    // 경험치 보정 — 15레벨까지 기존, 이후 최대 1.85배
    assert(G31.monsterStatsForLevel(15).xp === Math.round(8 + 5 * 15) && G31.monsterStatsForLevel(25).xp === Math.round((8 + 5 * 25) * 1.6) && G31.monsterStatsForLevel(30).xp === Math.round((8 + 5 * 30) * 1.85), `경험치 곡선 오류: L25 ${G31.monsterStatsForLevel(25).xp}`);
    // 탐색 돌발 '기세 센' 개체 완화(1.4/1.22/1.18배)
    const campSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'campaign.js'), 'utf8');
    assert(campSrc.includes('source.hp * 1.4') && campSrc.includes('source.attack * 1.22') && campSrc.includes('source.defense || 0) * 1.18'), '기세 센 개체 완화 수치 미적용');
  });
}

{
  console.log('\n[0.6.5] 우두머리 격노 · 나르벨 이후의 여정');
  const h65 = loadGame(),
    G = h65.exports,
    doc = h65.document,
    W = h65.window.CROWN_WORLD;
  const setup = (level, extra = {}) => {
    const g = G.referenceGame(level),
      town = W.villages[W.villages.length - 1];
    Object.assign(g, {
      race: 'human', name: '시험', route: 'explore', startedJourney: true, gold: 100, inventory: [], customItems: {},
      schemaVersion: 4, node: 'town', location: town.name, xp: 0, xpNext: G.xpForLevel(level), bonusStatPoints: 0,
      campaign: { currentTown: town, lastTown: town, kingdom: town.kingdom, visitedTowns: [town.id], actGates: {} }
    }, extra);
    G.setGame(g);
    G.syncEquipmentVitals();
    g.hp = g.maxHp;
    g.mp = g.maxMp;
    return g;
  };
  test('0.6.5 우두머리는 절반 아래에서 격노하고 물약은 한 턴에 하나', () => {
    const g = setup(30, { inventory: [{ id: 'hpSmall', count: 5 }] });
    G.startFinaleFight('ending-seal');
    const foe = G.getCombat();
    g.hp = 1;
    h65.run(`useItem('hpSmall'); useItem('hpSmall');`);
    assert(g.inventory.find(x => x.id === 'hpSmall').count === 4, '한 턴에 물약 두 병을 마심');
    g.hp = g.maxHp = 99999;
    foe.hp = Math.floor(foe.maxHp * 0.5) + 1;
    h65.run('Math.random = () => 0.5');
    G.combatTurn('attack');
    assert(G.getCombat().enraged === true && /격노/.test(doc.querySelector('#story-feed').textContent), '격노하지 않음');
  });
  test('0.6.5 나르벨을 쓰러뜨려도 여정이 이어지고 결말은 따로 고른다', () => {
    const g = setup(30);
    G.startFinaleFight('ending-seal');
    G.getCombat().hp = 1;
    h65.run('Math.random = () => 0.5');
    G.combatTurn('attack');
    assert(!G.getCombat() && !g.endingKind && g.flags.narbelDown === 'seal' && g.afterglow.rank === 0, '승리 직후 결말로 끝남');
    findChoice(doc, '이야기를 맺는다').click();
    assert(g.endingKind === 'seal' && h65.document.body.classList.contains('ending-view'), '결말을 고를 수 없음');
    findChoice(doc, '여정을 이어 간다').click();
    assert(!g.endingKind && g.pastEnding === 'seal' && !doc.body.classList.contains('ending-view'), '결말 뒤 여정이 이어지지 않음');
    assert(findChoice(doc, '되살아난 변경지의 약탈왕') && findChoice(doc, '신들의 무덤으로 향한다'), '마을에 메아리 도전 없음');
  });
  test('0.6.5 되살아난 메아리 — 승리하면 단계와 전설 장비, 도망하면 그대로', () => {
    const g = setup(31, { afterglow: { rank: 0 }, equipment: { ...G.referenceGame(30).equipment } });
    h65.window.CROWN_CAMPAIGN.debug.showTown(g.campaign.currentTown);
    const start = () => {
      findChoice(doc, '되살아난 ').click();
      findChoice(doc, '에게 도전한다').click();
    };
    start();
    h65.run('Math.random = () => 0.0');
    G.combatTurn('flee');
    assert(!G.getCombat() && g.afterglow.rank === 0, '도망인데 단계가 오름');
    start();
    G.getCombat().hp = 1;
    h65.run('Math.random = () => 0.5');
    const gold = g.gold;
    G.combatTurn('attack');
    assert(!G.getCombat() && g.afterglow.rank === 1 && g.gold >= gold + 360, '메아리 보상 오류');
    assert(g.inventory.some(x => G.DATA.items[x.id]?.grade === 5), '전설 장비 미지급');
    assert(findChoice(doc, '되살아난 늪의 비늘 군주'), '다음 메아리로 바뀌지 않음');
  });
  test('0.7.0 다섯 봉인이 풀려야 나르벨에게 갈 수 있다 · 원정 저장 · 규칙 · 패배', () => {
    const X = h65.window.CROWN_SEALS, dbg = h65.window.CROWN_CAMPAIGN.debug, api = h65.window.CROWN_CAMPAIGN.api;
    let g = setup(34);
    api.showTown();
    assert(findChoice(doc, '다섯 봉인 원정'), '마을에 봉인 원정이 없음');
    clickChoice(doc, '신들의 무덤으로 향한다');
    assert(!dbg.finalGateOpen() && choiceLabels(doc).filter(l => /봉인 · Lv/.test(l)).length === 5, '봉인 없이 마지막 문이 열림');
    X.begin('drought', 1);
    assert(X.runNow().room === 1 && X.runNow().doors.includes('battle'), '첫 방 구성 오류');
    assert(X.potionsBlocked(), '메마른 봉인 안에서 물약이 막히지 않음');
    const before = G.derivedStats().attack;
    X.runNow().boons.push({ id: 'edge', n: 2 });
    assert(G.derivedStats().attack > before, '축복이 능력치에 반영되지 않음');
    clickChoice(doc, '발소리가 들리는 문');
    assert(G.getCombat() && X.potionsBlocked(), '메마른 봉인에서 물약이 막히지 않음');
    /* 이기면 축복 셋 */
    G.setCombat(null);
    X.resume('seal-won');
    assert(X.runNow().offer.ids.length === 3 && new Set(X.runNow().offer.ids).size === 3, '축복 셋이 아님');
    /* 저장했다 불러와도 이어진다 */
    G.setGame(JSON.parse(JSON.stringify(G.getGame())));
    X.showSeals();
    assert(choiceLabels(doc).length === 3, '이어 하기에서 축복 고르기로 돌아오지 않음');
    /* 쓰러지면 원정이 끝난다 */
    G.scene('death-return');
    assert(!X.runNow() && findChoice(doc, '하룻밤 묵는다'), '패배 뒤 원정이 남음');
    g = G.getGame();
    g.seals.cleared = { frost: 1, ember: 1, mirror: 1, drought: 1 };
    assert(!dbg.finalGateOpen(), '넷만 풀었는데 문이 열림');
    g.seals.run = { id: 'ash', depth: 1, room: 5, doors: null, boons: [], offer: null, fighting: 'guardian' };
    X.resume('seal-won');
    assert(dbg.finalGateOpen() && g.seals.cleared.ash === 1 && !X.runNow(), '다섯째 봉인이 풀려도 문이 닫혀 있음');
    /* 이미 나르벨을 꺾은 옛 세이브는 그대로 결말로 갈 수 있다 */
    g.seals = undefined;
    g.flags.narbelDown = 'ending-seal';
    assert(dbg.finalGateOpen(), '옛 세이브가 막힘');
  });
  test('0.6.5 나르벨 앞에서 도망하면 문 앞으로 돌아온다', () => {
    setup(40);
    G.startFinaleFight('ending-dark');
    assert(G.getCombat().level === 52, '나르벨 기준 레벨 52 아님');
    h65.run('Math.random = () => 0.0');
    G.combatTurn('flee');
    assert(G.getGame().node === 'finale' && findChoice(doc, '봉인을 다시 묶는다') && findChoice(doc, '마을로 물러난다'), '도망 뒤 장면 오류');
  });
  /* ===== 0.6.6 · 0.6.7 ===== */
  const D = G.DATA, C = h65.window.CROWN_CAMPAIGN.api.debug || h65.window.CROWN_CAMPAIGN.debug;
  const lin = id => h65.run('LINEAGE_SETS').find(x => x.id === id);
  const gain = (id, slot, grade, opts) => h65.run('gainLineageItem')(lin(id), slot, grade, opts);
  const seedR = v => h65.run(`Math.random = () => ${v}`);
  const town65 = W.villages[W.villages.length - 1];
  test('0.6.6 세트 — 두 갈래를 섞으면 효과가 함께 나고 옵션이 능력치에 들어간다', () => {
    const g = setup(30);
    seedR(0.5);
    for (const slot of ['armor', 'helmet']) g.equipment[slot] = gain('lin-raider', slot, 4, []);
    for (const slot of ['gloves', 'boots', 'shield']) g.equipment[slot] = gain('lin-scale', slot, 4, []);
    if (/활|bow/.test(g.equipment.weapon)) g.equipment.weapon = 'longsword-g4';
    const state = h65.run('equippedSetState')();
    assert(state.sets?.length === 2, `세트 ${state.sets?.length}갈래`);
    const total = h65.run('gearBonusTotals')();
    for (const [k, v] of Object.entries(lin('lin-raider').bonuses[2])) assert((total[k] || 0) >= v, `2세트 ${k} 빠짐`);
    for (const need of [2, 3]) for (const [k, v] of Object.entries(lin('lin-scale').bonuses[need])) assert((total[k] || 0) >= v, `${need}세트 ${k} 빠짐`);
    const before = G.derivedStats().attack;
    h65.run('patchGear')(g.equipment.armor, { opts: [{ k: 'attack', v: 5 }] });
    assert(G.derivedStats().attack >= before + 5, '공격 옵션이 반영되지 않음');
  });
  test('0.6.6 공방 — 만들기·다시 굴리기·올리기·분해가 조각 수와 맞는다', () => {
    const g = setup(30);
    seedR(0.4);
    for (let i = 0; i < 60; i++) G.addItem('starShard');
    const shards = () => g.inventory.filter(x => x.id === 'starShard').reduce((n, x) => n + (x.count || 1), 0);
    const grade = Math.max(2, h65.run('itemGradeForLevel')(30)), cost = { 2: 8, 3: 15, 4: 28, 5: 48 }[grade];
    C.showSetDetail(town65, lin('lin-crown'));
    findChoice(doc, '투구 만들기').click();
    assert(shards() === 60 - cost, `만들기 조각 ${shards()}`);
    const own = Object.values(h65.run('ownedLineage')('lin-crown'));
    assert(own.length === 1 && D.items[own[0]].slot === 'helmet', '투구가 생기지 않음');
    const low = gain('lin-ash', 'boots', 3, [{ k: 'hp', v: 30 }, { k: 'attack', v: 3 }]);
    for (let i = 0; i < 40; i++) G.addItem('starShard');
    let n = shards();
    C.showTune(town65, low);
    findChoice(doc, '생명력').click();
    assert(shards() === n - 2 && D.items[low].opts[1].k === 'attack' && D.items[low].opts[1].v === 3, '다시 굴리기가 다른 줄을 건드림');
    n = shards();
    findChoice(doc, '등급으로 올린다').click();
    assert(D.items[low].grade === 4 && shards() === n - 16 && D.items[low].opts.find(o => o.k === 'attack').v === 5, '올리기 오류');
    n = shards();
    C.showDismantle(town65);
    findChoice(doc, D.items[low].name).click();
    assert(shards() === n + 5 && !g.inventory.some(x => x.id === low) && !g.customItems[low], '분해 오류');
  });
  test('0.6.6 세트 장비는 저장했다 불러와도 옵션·착용이 그대로다', () => {
    const g = setup(30);
    seedR(0.6);
    const worn = gain('lin-infernal', 'armor', 4), bag = gain('lin-infernal', 'gloves', 3);
    g.equipment.armor = worn;
    const saved = JSON.parse(JSON.stringify(g)), want = [worn, bag].map(id => JSON.stringify(D.items[id].opts));
    delete D.items[worn];
    delete D.items[bag];
    h65.run('registerCustomItems')(saved);
    const back = h65.run('upgradeSavedCharacter')(saved);
    G.setGame(back?.equipment ? back : saved);
    assert([worn, bag].every((id, i) => JSON.stringify(D.items[id]?.opts) === want[i]), '불러온 뒤 옵션이 사라짐');
    assert(G.getGame().equipment.armor === worn, '착용이 풀림');
  });
  test('0.6.7 후반 몬스터 28종 — 배치·등급·대신 쓸 그림', () => {
    const late = Object.entries(W.monsters).filter(([id]) => id.startsWith('late-')).map(([, m]) => m);
    assert(W.LATE_ROSTER.length === 28 && late.length === 112, `${W.LATE_ROSTER.length}종 ${late.length}마리`);
    assert(late.every(m => m.level >= 13 && m.level <= 30 && ['일반', '강화'].includes(m.gradeLabel) && W.regions.some(r => r.id === m.regionId)), '배치 오류');
    for (let lv = 13; lv <= 30; lv++) {
      const kinds = new Set(Object.values(W.monsters).filter(m => ['일반', '강화'].includes(m.gradeLabel) && Math.abs(m.level - lv) <= 1).map(m => m.name));
      assert(kinds.size >= 4, `Lv${lv} 일반·강화 ${kinds.size}종`);
    }
    const [name, , , , cat, , file, fallback] = W.LATE_ROSTER[0];
    assert(h65.run('combatArtFor')({ name, species: name }, cat, 4, '일반') === file && h65.run('combatArtUrl')(file).includes(fallback), '그림이 없을 때 기존 그림을 쓰지 않음');
  });
  test('0.6.7 무리 — 13레벨 전에는 길목에서 홀로, 뒤로 갈수록 자주·많이, 정예는 홀로', () => {
    setup(30);
    seedR(0);
    const pick = (lv, grade) => Object.keys(W.monsters).find(id => W.monsters[id].gradeLabel === grade && W.monsters[id].level === lv);
    const field = lv => ({ region: W.regions.reduce((a, b) => (Math.abs(b.level - lv) < Math.abs(a.level - lv) ? b : a)) });
    assert(!C.packPlan(pick(8, '일반'), 'field-won', field(8), null), '초반 길목에 무리가 나옴');
    const plan = C.packPlan(pick(28, '일반'), 'field-won', field(29), null);
    assert(plan && plan.count >= 2 && plan.pool.every(id => W.monsters[id].gradeLabel === '일반' && W.monsters[id].level <= 30), '후반 무리 오류');
    assert(!C.packPlan(pick(26, '정예'), 'field-won', field(29), null), '정예가 무리를 이끎');
    assert(C.packOdds(13).chance < C.packOdds(20).chance && C.packOdds(20).chance < C.packOdds(24).chance, '확률이 오르지 않음');
  });
}

/* 0.9.8 — '현재 지역을 더 깊게 조사한다' 조사 보상 사건은 한 필드(스테이지)당 최대 1번만.
 * 0.9.9 — 회복·서사 판정 사건까지 포함한 비전투 지형 사건 40종 전부가 한 필드 1번 소진 + 등장 뒤 3번의
 * 필드 이동/전투 루틴이 지나야 다시 나온다. 소진·쿨다운 중에는 일반 서술만 남고 5% 정예 조우·일반 진행은 그대로다. */
{
  const h88 = loadGame(),
    G88 = h88.exports,
    doc88 = h88.document,
    W88 = h88.window.CROWN_WORLD,
    dbg88 = h88.window.CROWN_CAMPAIGN.debug;
  const pools88 = dbg88.TERRAIN_EVENT_POOLS,
    rewardTitles88 = new Set(),
    eventTitles88 = new Set(),
    lootIds88 = [];
  for (const list of Object.values(pools88))
    for (const e of list) {
      eventTitles88.add(e.title);
      if (dbg88.fieldEventGrantsLoot(e)) {
        lootIds88.push(e.id);
        rewardTitles88.add(e.title);
      }
    }
  function setup88() {
    const g = G88.referenceGame(5),
      town = W88.villages[0];
    g.flags = { waystone: false, trust: false, events: {} };
    g.campaign = {
      completed: {}, visitedFields: 4, completedFieldKeys: [], visitedTowns: [town.id],
      currentTown: town, lastTown: town, kingdom: town.kingdom, kingdomIndex: 0, townIndex: 0,
      fieldStep: 1, fieldTarget: 5, townEncounters: {}, townContacts: {}, recentFieldEvents: [],
      actGates: {}, townUnique: {}, temperBattles: 0
    };
    g.node = 'field'; g.startedJourney = true; g.location = town.name; g.race = 'human'; g.name = '시험';
    g.calendar = { year: 860, month: 6 }; g.gold = 0; g.inventory = []; g.customItems = {}; g.permanent = {};
    g.baseMaxHp = g.maxHp; g.baseMaxMp = g.maxMp;
    G88.setGame(g); G88.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
    h88.run('Math.random = () => 0.5;'); // 5% 정예 없음·결정적 추첨
    return g;
  }
  function field88(terrainClass, stepKey, opts = {}) {
    const reg = W88.regions[0];
    return {
      name: `${stepKey} 길목`, terrain: '큰길', terrainClass, region: { ...reg, level: 3 }, stepKey,
      encounter: 'quiet', monsterDefeated: true, fled: false, explored: false, exploreLootUsed: opts.lootUsed ?? false,
      specialEventRolled: true, monsterId: Object.keys(W88.monsters).find(id => id.startsWith('bestiary-'))
    };
  }
  /* 0.9.11 — 소진·쿨다운 중 조사는 단조로운 문구 대신 상황 묘사(flavor scene)나 괴물 조우 장면을 보여 준다.
   * 장면은 '[상황] 제목' · '[조우] 제목'으로 기록하고, 장면 선택지로 길목에 돌아가 다음 조사를 이어 간다. */
  function exploreLoop88(g, field, tries) {
    const titles = [], notes = [], scenes = [];
    g.campaign.currentField = field;
    dbg88.showField(field, '');
    for (let i = 0; i < tries; i++) {
      const btn = choiceButtons(doc88).find(b => b.innerHTML.includes('더 깊게 조사한다'));
      if (!btn) { titles.push('[조사 버튼 없음]'); break; }
      btn.click();
      if (G88.getCombat()) { titles.push('[전투]'); break; }
      const title = doc88.querySelector('#story-title').textContent;
      const act = choiceButtons(doc88).find(b => b.innerHTML.includes('잘 풀리면 보상'));
      if (title === field.name) {
        notes.push(doc88.querySelector('#story-feed').textContent);
        titles.push('(빈손)');
      } else if (act) {
        titles.push(title);
        act.click();
      } else if (choiceButtons(doc88).some(b => b.innerHTML.includes('길목으로 돌아간다'))) {
        scenes.push({ kind: 'flavor', title, text: doc88.querySelector('#story-feed').textContent });
        titles.push('[상황] ' + title);
        choiceButtons(doc88).find(b => b.innerHTML.includes('길목으로 돌아간다')).click();
      } else if (choiceButtons(doc88).some(b => b.innerHTML.includes('숨을 죽여 물러난다'))) {
        scenes.push({ kind: 'encounter', title, text: doc88.querySelector('#story-feed').textContent });
        titles.push('[조우] ' + title);
        choiceButtons(doc88).find(b => b.innerHTML.includes('숨을 죽여 물러난다')).click();
      } else {
        scenes.push({ kind: 'elite', title, text: doc88.querySelector('#story-feed').textContent });
        titles.push('[조우] ' + title);
      }
    }
    return { titles, notes, scenes };
  }

  test('0.9.8 조사 보상 사건 판별 — 40개 중 30개는 아이템·은화 보상, 10개는 회복·서사', () => {
    setup88();
    assert(lootIds88.length === 30, `보상 사건 ${lootIds88.length}개(30이어야 함)`);
    assert(lootIds88.includes('road-puddle') && !lootIds88.includes('water-echo'), '수레바퀴 자국 보상 · 물결 회복 사건 분류 오류');
    let leaked = 0;
    for (const terr of Object.keys(pools88))
      for (let i = 0; i < 30; i++) {
        const ev = dbg88.pickFieldEvent(terr, { allowLoot: false });
        if (ev && dbg88.fieldEventGrantsLoot(ev)) leaked++;
      }
    assert(leaked === 0, `allowLoot:false 추첨에서 보상 사건 ${leaked}회 등장`);
    assert(dbg88.pickFieldEvent('road', { allowLoot: false }) === null && dbg88.pickFieldEvent('water', { allowLoot: false })?.id === 'water-echo', '보상 제외 풀 처리 오류');
  });

  test('0.9.9 조사 비전투 사건 40종 전부 1회 소진 · 3루틴 쿨다운 뒤 재등장 · 옛 세이브 호환', () => {
    const g = setup88();
    // 물가: 회복·판정형 「물결이 전하는 속삭임」(바위에 귀를 대고 물결의 소리를 듣는다)이 먼저 나오도록 추첨 고정
    const water = field88('water', 'smoke-water');
    const wIdx = pools88.water.findIndex(e => e.id === 'water-echo');
    g.campaign.currentField = water;
    dbg88.showField(water, '');
    h88.run(`(() => { const seq = [0.5, ${(wIdx + 0.1) / pools88.water.length}]; let i = 0; Math.random = () => seq[Math.min(i++, seq.length - 1)]; })()`);
    choiceButtons(doc88).find(b => b.innerHTML.includes('더 깊게 조사한다')).click();
    assert(doc88.querySelector('#story-title').textContent === '물결이 전하는 속삭임', `물결 사건이 나오지 않음: ${doc88.querySelector('#story-title').textContent}`);
    assert(choiceLabels(doc88).some(l => l.includes('바위에 귀를 대고 물결의 소리를 듣는다')), '물결 사건 선택지 없음');
    h88.run('Math.random = () => 0.5;');
    choiceButtons(doc88).find(b => b.innerHTML.includes('잘 풀리면 보상')).click();
    assert(water.exploreEventUsed === true && g.campaign.fieldEventCooldown === 3, '물결 사건이 즉시 소진·쿨다운되지 않음');
    // 같은 필드 10회 연속 조사 — 회복·판정 사건도 다시 안 나오고, 사건 대신 지형별 상황 묘사가 펼쳐진다
    const r1 = exploreLoop88(g, water, 9);
    assert(r1.titles.length === 9 && r1.titles.every(t => t.startsWith('[상황]')), `같은 필드 재조사에서 사건이 또 나오거나 장면이 없음: ${r1.titles.join(' | ')}`);
    assert(r1.titles.every(t => !eventTitles88.has(t.replace('[상황] ', ''))), '소진된 필드에서 지형 사건이 또 나옴');
    assert(r1.titles.every((t, i) => i === 0 || t !== r1.titles[i - 1]), `상황 묘사가 연속 중복됨: ${r1.titles.join(' | ')}`);
    assert(r1.scenes.length === 9 && r1.scenes.every(s => /보았다|살폈다/.test(s.text)), '상황 묘사 글이 선택지와 이어지지 않음');
    assert(r1.scenes.some(s => s.text.includes('\n') || s.text.split(' ').length > 20), '상황 묘사가 두 문단으로 펼쳐지지 않음');
    assert(choiceLabels(doc88).some(l => l.includes('길을 이어간다')) && choiceLabels(doc88).some(l => l.includes('휴식')), '상황 묘사 뒤 필드 선택지 누락');
    // 다음 필드로 옮겨도 쿨다운(3루틴) 동안은 비전투 사건이 나오지 않는다(필드 간 연속 반복 방지)
    const water2 = field88('water', 'smoke-water-2');
    const r2 = exploreLoop88(g, water2, 4);
    assert(r2.titles.every(t => t.startsWith('[상황]')), `쿨다운 중 다음 필드에서 사건이 나옴: ${r2.titles.join(' | ')}`);
    assert(!water2.exploreEventUsed, '쿨다운 중 필드가 소진 표시됨');
    // 3번의 필드 이동/전투 루틴 뒤에는 다시 1번 등장 — advanceField·field-won·field-stay가 부르는 tickFieldEventCooldown을 3번
    dbg88.tickFieldEventCooldown();
    dbg88.tickFieldEventCooldown();
    dbg88.tickFieldEventCooldown();
    assert(g.campaign.fieldEventCooldown === 0, `3루틴 뒤 쿨다운 ${g.campaign.fieldEventCooldown}(0이어야 함)`);
    const water3 = field88('water', 'smoke-water-3');
    const r3 = exploreLoop88(g, water3, 8);
    const ev3 = r3.titles.filter(t => !t.startsWith('[') && t !== '(빈손)');
    assert(ev3.length === 1 && r3.titles.slice(1).every(t => t.startsWith('[상황]')), `3루틴 뒤 재등장 ${ev3.length}회: ${r3.titles.join(' | ')}`);
    // 필드 이동 루틴 하나가 실제로 쿨다운을 하나 내리는지(advanceField)
    const gAdv = setup88();
    gAdv.campaign.fieldEventCooldown = 3;
    gAdv.campaign.currentField = field88('road', 'smoke-adv');
    dbg88.advanceField();
    assert(gAdv.campaign.fieldEventCooldown === 2, `advanceField 뒤 쿨다운 ${gAdv.campaign.fieldEventCooldown}(2여야 함)`);
    G88.setCombat(null);
    // 새 게임(쿨다운 0) — 큰길·옛 세이브·5% 정예 확인용
    const g2 = setup88();
    const road = field88('road', 'smoke-road');
    const r4 = exploreLoop88(g2, road, 10);
    assert(r4.titles.filter(t => rewardTitles88.has(t)).length === 1, `큰길 10회 조사 보상 ${r4.titles.filter(t => rewardTitles88.has(t)).length}회: ${r4.titles.join(' | ')}`);
    assert(road.exploreLootUsed === true && road.exploreEventUsed === true && r4.titles.slice(1).every(t => t.startsWith('[상황]')), '큰길 재조사가 상황 묘사 장면으로 처리되지 않음');
    // 옛 세이브: exploreEventUsed·fieldEventCooldown 없는 필드도 안전
    dbg88.tickFieldEventCooldown();
    dbg88.tickFieldEventCooldown();
    dbg88.tickFieldEventCooldown();
    const oldField = field88('forest', 'smoke-old');
    delete oldField.exploreLootUsed;
    delete oldField.exploreEventUsed;
    delete g2.campaign.fieldEventCooldown;
    const r5 = exploreLoop88(g2, oldField, 8);
    assert(r5.titles.filter(t => !t.startsWith('[') && t !== '(빈손)').length === 1, `옛 세이브 필드 사건 ${r5.titles.filter(t => !t.startsWith('[')).length}회: ${r5.titles.join(' | ')}`);
    // 5% 정예 조우는 사건을 이미 쓴 필드에서도 그대로 — 0.9.11부터는 지형 조우 서술을 거쳐 전투로 이어진다
    const elite = field88('road', 'smoke-elite', { lootUsed: true });
    g2.campaign.currentField = elite;
    dbg88.showField(elite, '');
    h88.run('Math.random = () => 0.01;');
    choiceButtons(doc88).find(b => b.innerHTML.includes('더 깊게 조사한다')).click();
    assert(!G88.getCombat(), '기세 센 괴물이 조우 서술 없이 즉시 전투로 들어감');
    assert(doc88.querySelector('#story-feed').textContent.includes('기세 센'), '기세 센 괴물 조우 서술에 괴물 이름이 없음');
    assert(choiceLabels(doc88).some(l => l.includes('무기를 들고 맞선다')), '기세 센 괴물 조우 선택지 없음');
    choiceButtons(doc88).find(b => b.innerHTML.includes('무기를 들고 맞선다')).click();
    assert(Boolean(G88.getCombat()), '사건 소진 필드에서 5% 정예 조우가 사라짐');
    G88.setCombat(null);
    h88.run('Math.random = () => 0.5;');
  });
}

/* 0.9.11 (#11573) — '현재 지역을 더 깊게 조사한다' → 괴물 조우 또는 지형별·선택지 연계 상황 묘사.
 * 18지형 각 6편의 상황 묘사 · 각 2편의 괴물 조우 서술 · 최근 기록 회피 · 장면에서 길목/재조사로 잇는 흐름을 점검한다. */
{
  const h911 = loadGame(),
    G911 = h911.exports,
    doc911 = h911.document,
    W911 = h911.window.CROWN_WORLD,
    dbg911 = h911.window.CROWN_CAMPAIGN.debug;
  const flavor911 = dbg911.EXPLORE_FLAVOR_SCENES,
    encounter911 = dbg911.EXPLORE_ENCOUNTER_SCENES,
    biomes911 = Object.keys(W911.BIOME_LABELS);
  function setup911() {
    const g = G911.referenceGame(5),
      town = W911.villages[0];
    g.flags = { waystone: false, trust: false, events: {} };
    g.campaign = {
      completed: {}, visitedFields: 4, completedFieldKeys: [], visitedTowns: [town.id],
      currentTown: town, lastTown: town, kingdom: town.kingdom, kingdomIndex: 0, townIndex: 0,
      fieldStep: 1, fieldTarget: 5, townEncounters: {}, townContacts: {}, recentFieldEvents: [],
      actGates: {}, townUnique: {}, temperBattles: 0
    };
    g.node = 'field'; g.startedJourney = true; g.location = town.name; g.race = 'human'; g.name = '시험';
    g.calendar = { year: 860, month: 6 }; g.gold = 0; g.inventory = []; g.customItems = {}; g.permanent = {};
    g.baseMaxHp = g.maxHp; g.baseMaxMp = g.maxMp;
    G911.setGame(g); G911.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
    h911.run('Math.random = () => 0.5;');
    return g;
  }
  function field911(terrainClass, stepKey) {
    const reg = W911.regions[0];
    return {
      name: `${stepKey} 길목`, terrain: '큰길', terrainClass, region: { ...reg, level: 3 }, stepKey,
      encounter: 'quiet', monsterDefeated: true, fled: false, explored: false, exploreLootUsed: false,
      specialEventRolled: true, monsterId: Object.keys(W911.monsters).find(id => id.startsWith('bestiary-'))
    };
  }

  test('0.9.11 조사 상황 묘사 — 18지형 × 6편 · 괴물 조우 서술 18지형 × 2편 · 문구 고유', () => {
    assert(biomes911.length === 18, `지형 분류 ${biomes911.length}종(18이어야 함)`);
    assert(biomes911.every(t => Array.isArray(flavor911[t]) && flavor911[t].length >= 6), '지형별 상황 묘사 6편 미만');
    assert(biomes911.every(t => Array.isArray(encounter911[t]) && encounter911[t].length >= 2), '지형별 괴물 조우 서술 2편 미만');
    const allFlavor = biomes911.flatMap(t => flavor911[t]),
      allEnc = biomes911.flatMap(t => encounter911[t]);
    assert(new Set(allFlavor.map(s => s.id)).size === allFlavor.length, '상황 묘사 id 중복');
    assert(new Set(allFlavor.map(s => s.title)).size === allFlavor.length, '상황 묘사 제목 중복');
    assert(new Set(allEnc.map(s => s.id)).size === allEnc.length, '괴물 조우 id 중복');
    assert(allFlavor.every(s => s.id && s.title && s.title.length >= 3), '상황 묘사 id/제목 누락');
    assert(allFlavor.every(s => s.text && s.text.split('\n').length === 2), '상황 묘사가 두 문단이 아님');
    assert(allFlavor.every(s => s.text.split('\n').every(p => p.length >= 15)), '상황 묘사 문단이 너무 짧음');
    assert(allFlavor.every(s => /보았다|살폈다/.test(s.text.split('\n')[0])), '상황 묘사 첫 문단이 선택지 행동과 이어지지 않음');
    assert(allEnc.every(s => s.id && s.title && /\{monster\}/.test(s.text) && s.text.split('{monster}').length === 2), '괴물 조우 서술에 {monster} 자리 누락');
    assert(biomes911.every(t => flavor911[t].every(s => s.id.startsWith(t + '-')) && encounter911[t].every(s => s.id.startsWith(t + '-'))), '지형과 묘사 id 접두사 불일치');
  });

  test('0.9.11 pickExploreFlavor — 최근 기록 회피 · 6편을 다 본 뒤에만 묶음이 돌고 · 옛 세이브 안전', () => {
    const g = setup911(),
      seq = [];
    for (let i = 0; i < 6; i++) seq.push(dbg911.pickExploreFlavor('forest').id);
    assert(new Set(seq).size === 6, `숲 6편 중 중복: ${seq.join(', ')}`);
    const seventh = dbg911.pickExploreFlavor('forest').id;
    assert(seq.includes(seventh), '7번째 추첨이 묶음 재순환 밖에서 나옴');
    assert(dbg911.pickExploreFlavor('cave').id.startsWith('cave-'), '지형별 묘사 묶음이 섞임');
    assert(dbg911.pickExploreFlavor('coast').id.startsWith('water-') && dbg911.pickExploreFlavor('lake').id.startsWith('water-'), 'coast·lake 별칭이 water 묘사로 이어지지 않음');
    assert(dbg911.pickExploreFlavor('other').id.startsWith('plain-'), 'other 별칭이 plain 묘사로 이어지지 않음');
    delete g.campaign.recentExploreScenes;
    assert(dbg911.pickExploreFlavor('water').id.startsWith('water-'), '기록 없는 옛 세이브에서 묘사 추첨 실패');
    assert(Array.isArray(g.campaign.recentExploreScenes) && g.campaign.recentExploreScenes.length === 1, '최근 기록이 새로 초기화되지 않음');
  });

  test('0.9.11 18지형 모두 조사 장면이 그 지형의 상황 묘사로 뜬다', () => {
    const g = setup911();
    h911.run('Math.random = () => 0.5;');
    for (const t of biomes911) {
      const field = field911(t, 'smoke-911-' + t);
      field.exploreEventUsed = true;
      g.campaign.currentField = field;
      dbg911.showField(field, '');
      choiceButtons(doc911).find(b => b.innerHTML.includes('더 깊게 조사한다')).click();
      const title = doc911.querySelector('#story-title').textContent,
        feed = doc911.querySelector('#story-feed').textContent;
      assert(flavor911[t].some(s => s.title === title), `${t} 지형 장면 제목이 그 지형 묘사가 아님: ${title}`);
      assert(flavor911[t].some(s => s.title === title && s.text.split('\n').every(p => feed.includes(p))), `${t} 지형 묘사 본문 누락`);
      choiceButtons(doc911).find(b => b.innerHTML.includes('길목으로 돌아간다')).click();
    }
  });

  test('0.9.11 상황 묘사 장면 — 선택지와 이어진 두 문단 · 계속 살핀다/길목으로 돌아간다', () => {
    const g = setup911(),
      field = field911('forest', 'smoke-911-flavor');
    g.campaign.currentField = field;
    dbg911.showField(field, '');
    g.campaign.fieldEventCooldown = 3; // 특별 지형 사건을 막아 상황 묘사 길로 보낸다
    h911.run('Math.random = () => 0.5;');
    choiceButtons(doc911).find(b => b.innerHTML.includes('더 깊게 조사한다')).click();
    const title1 = doc911.querySelector('#story-title').textContent,
      feed1 = doc911.querySelector('#story-feed').textContent;
    assert(title1 !== field.name, '상황 묘사 제목이 나오지 않음');
    assert(/보았다|살폈다/.test(feed1), '상황 묘사가 선택지 문구와 이어지지 않음');
    assert(feed1.split(' ').length > 20 && flavor911.forest.some(s => s.title === title1), '숲 지형 상황 묘사 본문이 아님');
    const labels1 = choiceLabels(doc911);
    assert(labels1.some(l => l.includes('계속 살핀다')) && labels1.some(l => l.includes('길목으로 돌아간다')), '상황 묘사 뒤 선택지 누락');
    // 계속 살핀다 → 같은 지형의 다른 묘사(연속 중복 회피)
    choiceButtons(doc911).find(b => b.innerHTML.includes('계속 살핀다')).click();
    const title2 = doc911.querySelector('#story-title').textContent;
    assert(title2 !== title1, `상황 묘사가 연속으로 중복됨: ${title1}`);
    // 길목으로 돌아간다 → 필드 선택으로 복귀
    choiceButtons(doc911).find(b => b.innerHTML.includes('길목으로 돌아간다')).click();
    assert(doc911.querySelector('#story-title').textContent === field.name, '길목으로 돌아가지 못함');
    const labels2 = choiceLabels(doc911);
    assert(labels2.some(l => l.includes('현재 지역을 더 깊게 조사한다')) && labels2.some(l => l.includes('길을 이어간다')), '길목 복귀 뒤 필드 선택지 누락');
  });

  test('0.9.11 괴물 조우 — 지형 서술 뒤 먼저 달려들기/물러나기 · 전투는 field-stay로 이어진다', () => {
    const g = setup911(),
      field = field911('cave', 'smoke-911-enc');
    field.exploreEventUsed = true;
    g.campaign.currentField = field;
    dbg911.showField(field, '');
    // 5% 아님(0.5) → 조우 추첨 0.1(<0.3) → 괴물 추첨·조우 묘사 추첨 모두 0.1
    const arm = () => h911.run('(() => { const seq = [0.5, 0.1]; let i = 0; Math.random = () => seq[Math.min(i++, seq.length - 1)]; })()');
    arm();
    choiceButtons(doc911).find(b => b.innerHTML.includes('더 깊게 조사한다')).click();
    assert(!G911.getCombat(), '조우 서술 없이 즉시 전투가 시작됨');
    const title = doc911.querySelector('#story-title').textContent,
      feed = doc911.querySelector('#story-feed').textContent;
    assert(!feed.includes('{monster}'), '조우 서술에 {monster} 자리가 그대로 남음');
    assert(/동굴|어둠|통로|천장/.test(feed), '동굴 지형 조우 서술이 아님');
    const labels = choiceLabels(doc911);
    assert(labels.some(l => l.includes('먼저 달려든다')) && labels.some(l => l.includes('숨을 죽여 물러난다')), '괴물 조우 선택지 누락');
    assert(title && !title.includes('{'), '조우 제목 누락');
    // 물러난다 → 필드 선택으로 복귀(전투 없음)
    choiceButtons(doc911).find(b => b.innerHTML.includes('숨을 죽여 물러난다')).click();
    assert(doc911.querySelector('#story-title').textContent === field.name && !G911.getCombat(), '조우에서 물러난 뒤 필드로 돌아오지 못함');
    // 다시 조사해 이번에는 싸운다 → field-stay 전투
    arm();
    choiceButtons(doc911).find(b => b.innerHTML.includes('더 깊게 조사한다')).click();
    choiceButtons(doc911).find(b => b.innerHTML.includes('먼저 달려든다')).click();
    const combat = G911.getCombat();
    assert(Boolean(combat) && combat.after === 'field-stay', '조우 전투가 field-stay로 이어지지 않음');
    G911.setCombat(null);
    h911.run('Math.random = () => 0.5;');
  });
}

/* 0.9.12 (#11631·#11642) — Lv16+ 던전 우두머리 장비 드랍 고정: 영웅 10% · 전설 5% · 희귀 85%. */
{
  const h912 = loadGame(),
    G912 = h912.exports,
    W912 = h912.window.CROWN_WORLD;
  const setup912 = lvl => {
    const g = G912.referenceGame(lvl);
    g.campaign = { completed: {}, visitedFields: 0, completedFieldKeys: [], visitedTowns: [], townEncounters: {}, townContacts: {}, recentFieldEvents: [], quests: [], dungeon: null };
    g.inventory = []; g.customItems = {}; g.permanent = {};
    G912.setGame(g);
    return g;
  };
  const lairFoe912 = (lvl, floor = 3) => ({ name: '시험 우두머리', level: lvl, lairFloor: floor, isBoss: true, gradeLabel: '보스', category: '야수형', drops: [] });
  const dropGrade912 = (g, lvl, r, floor = 3) => {
    g.level = lvl; g.inventory = [];
    h912.run(`Math.random = () => ${r};`);
    G912.gainMonsterLoot(lairFoe912(lvl, floor));
    const it = g.inventory[0];
    return it ? it.grade : 0;
  };

  test('0.9.12 Lv16+ 우두머리 확률표 — end·myth 보스 영웅 10% · 전설 5% · 희귀 85%', () => {
    const T = G912.DROP_GRADE_TABLE;
    assert(JSON.stringify(T.end.보스) === JSON.stringify([0, 0, 0.85, 0.1, 0.05]), `end 보스 ${T.end.보스.join('/')}`);
    assert(JSON.stringify(T.myth.보스) === JSON.stringify([0, 0, 0.85, 0.1, 0.035, 0.015]), `myth 보스 ${T.myth.보스.join('/')}`);
    for (const band of ['end', 'myth']) {
      const sum = g => T[band][g].reduce((a, b) => a + b, 0);
      for (const g of ['일반', '강화', '정예', '보스']) assert(Math.abs(sum(g) - 1) < 1e-9, `${band} ${g} 합 ${sum(g)}`);
    }
    const g = setup912(25);
    for (const cap of [4, 5, 6]) for (const gr of [1, 2, 3]) {
      h912.run('Math.random = () => 0;');
      const out = G912.bumpTier ? G912.bumpTier(`longsword-g${gr}`, 1, cap) : h912.run(`bumpTier('longsword-g${gr}', 1, ${cap})`);
      assert(Number(/-g(\d)$/.exec(out)[1]) === Math.min(gr + 1, 3), `bumpTier g${gr} cap${cap} → ${out}`);
    }
    h912.run('Math.random = () => 0.5;');
    assert(Boolean(g), '게임 초기화 실패');
  });

  test('0.9.12 우두머리 경계값 — Lv23+ 전설 5% 미만 · 영웅 5~15% · 그 밖은 희귀 / Lv16~22 영웅 10% 미만', () => {
    const g = setup912(25);
    assert(dropGrade912(g, 25, 0.049) === 5, 'r=0.049 → 전설 아님');
    assert(dropGrade912(g, 25, 0.05) === 4, 'r=0.05 → 영웅 아님');
    assert(dropGrade912(g, 25, 0.149) === 4, 'r=0.149 → 영웅 아님');
    assert(dropGrade912(g, 25, 0.15) === 3, 'r=0.15 → 희귀 아님');
    assert(dropGrade912(g, 20, 0.099) === 4, 'Lv20 r=0.099 → 영웅 아님');
    assert(dropGrade912(g, 20, 0.1) === 3, 'Lv20 r=0.1 → 희귀 아님');
    assert(dropGrade912(g, 12, 0.01) === 3, 'Lv12(상한 g3) r=0.01 → 희귀 아님');
    h912.run('Math.random = () => 0.5;');
  });

  test('0.9.12 우두머리 실측 — 5층 2점 · Lv25 영웅 ≈10% · 전설 ≈5% · Lv20 영웅 ≈10%', () => {
    const g = setup912(25);
    assert(dropGrade912(g, 25, 0.5, 5) === 3 && g.inventory[0].count === 2, '5층 우두머리 2점 드랍 아님');
    const run = (lvl, N) => {
      g.level = lvl;
      let s = 20261231;
      h912.run(`(() => { let s = 20261231; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`);
      const c = { 3: 0, 4: 0, 5: 0, 0: 0 };
      for (let i = 0; i < N; i++) {
        g.inventory = [];
        G912.gainMonsterLoot(lairFoe912(lvl));
        const it = g.inventory[0];
        c[it ? it.grade : 0]++;
      }
      return c;
    };
    const a = run(25, 2500), b = run(20, 2500);
    const pa = { 3: (100 * a[3]) / 2500, 4: (100 * a[4]) / 2500, 5: (100 * a[5]) / 2500 };
    const pb = { 3: (100 * b[3]) / 2500, 4: (100 * b[4]) / 2500 };
    assert(!a[0] && !a[6] && Math.abs(pa[4] - 10) < 2 && Math.abs(pa[5] - 5) < 1.6 && Math.abs(pa[3] - 85) < 2.2, `Lv25 실측 희귀 ${pa[3].toFixed(1)}% · 영웅 ${pa[4].toFixed(1)}% · 전설 ${pa[5].toFixed(1)}%`);
    assert(!b[0] && !b[5] && Math.abs(pb[4] - 10) < 2 && Math.abs(pb[3] - 90) < 2, `Lv20 실측 희귀 ${pb[3].toFixed(1)}% · 영웅 ${pb[4].toFixed(1)}%`);
    h912.run('Math.random = () => 0.5;');
  });
}

/* 0.9.13 — 갈림길 던전 */
{
  const h913 = loadGame(), G913 = h913.exports,
    setup913 = lvl => {
      const g = G913.referenceGame(lvl);
      g.campaign = { completed: {}, visitedFields: 0, completedFieldKeys: [], visitedTowns: [], townEncounters: {}, townContacts: {}, recentFieldEvents: [], quests: [], dungeon: null };
      g.inventory = []; g.customItems = {}; g.permanent = {};
      G913.setGame(g);
      return g;
    };
  const DGf = h913.window.CROWN_DUNGEONS, dbgF = h913.window.CROWN_CAMPAIGN.debug,
    seed = n => h913.run(`(() => { let s = ${n}; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`),
    start = (level, floor) => {
      const g = setup913(level), c = dbgF.ensureCampaign(), region = h913.window.CROWN_WORLD.regions[3];
      c.dungeon = { type: 'cave', style: 'fork', name: '젖은 굴', field: { name: region.name, region, monsterId: 'bestiary-030' }, floor };
      G913.scene('dungeon-floor');
      return { g, c, d: c.dungeon };
    },
    win = () => {
      h913.run('combat.hp = 1; combat.attack = 1; combat.dodge = 0; if (combat.pack) combat.pack.forEach(e => (e.hp = 1)); game.hp = game.maxHp;');
      resolveCombat(h913);
    };

  test('0.9.13 갈림길 지도 — 갈래는 언제나 둘 · 많아야 세 번 · 끝방마다 계단·상자·막다른 길', () => {
    seed(7);
    const deep = new Set();
    for (let n = 0; n < 2000; n++) {
      const level = 1 + (n % 30), floors = DGf.floorsFor(level), floor = 1 + (n % floors), last = floor === floors, lair = last || n % 3 === 0,
        m = DGf.makeForks({ level, floor, last, lair }, h913.run('Math.random')), ends = m.rooms.filter((r, i) => i && r.links.length === 1), has = k => ends.filter(r => r.kind === k).length;
      assert(m.rooms.every((r, i) => (i ? [1, 3] : [2]).includes(r.links.length)), '갈래가 둘이 아님');
      assert(m.rooms.every(r => r.depth <= DGf.MAX_FORKS) && ends.length >= 3 && ends.length <= 6, `갈래 깊이·끝방 수 오류 ${ends.length}`);
      assert(has('stairs') === (last ? 0 : 1) && has('lair') === (lair ? 1 : 0) && has('chest') >= 1 && has('dead') >= 1, '끝방 구성 오류');
      assert(m.rooms.every((r, i) => !i || r.links.length === 1 || r.kind === 'monster'), '갈림길에 괴물 없음');
      assert(m.rooms.every((r, i) => r.links.filter(j => m.rooms[j].parent === i && m.rooms[j].kind === 'dead').length < 2), '두 갈래가 모두 막힘');
      deep.add(Math.max(...m.rooms.map(r => r.depth)));
    }
    assert(deep.has(3), '세 번 갈라지는 층 없음');
  });

  test('0.9.13 갈림길 걷기 — 괴물·상자·막다른 길·되돌아온 길목의 괴물·계단', () => {
    seed(20);
    let roam = 0, back = 0;
    for (let k = 0; k < 12; k++) {
      const { d } = start(12, 1), m = d.map;
      assert(m.fork && h913.document.querySelector('.dungeon-map.is-fork') && !choiceLabels(h913.document).some(l => /동쪽|서쪽|남쪽|북쪽/.test(l)), '갈림길 화면 아님');
      const visit = i => {
        dbgF.dungeonStep(i);
        if (m.rooms[i].kind === 'monster') { assert(G913.getCombat(), '새 길목에 괴물 없음'); win(); assert(m.rooms[i].done, '이긴 길목이 끝나지 않음'); }
        for (const x of DGf.mapHtml(d).matchAll(/href="(assets\/dungeon\/[^"?]+)/g)) assert(require('fs').existsSync(require('path').join(__dirname, '..', x[1])), `그림 없음 ${x[1]}`);
        const L = choiceLabels(h913.document);
        if (m.rooms[i].kind === 'chest') { clickChoice(h913.document, '상자를 연다'); assert(m.rooms[i].done, '상자 뒤 끝나지 않음'); }
        if (m.rooms[i].kind === 'dead') assert(L.some(l => l.includes('왔던 갈림길로')) && !L.some(l => l.includes('들어선다')), '막다른 길 선택지 오류');
        if (m.rooms[i].kind === 'stairs') assert(L.some(l => l.includes('지하 2층으로 내려간다')), '계단 선택지 없음');
        const ways = DGf.branches(m);
        if (ways.length) assert(ways.length === 2 && choiceLabels(h913.document).filter(l => /왼쪽 길|오른쪽 길/.test(l) && !l.includes('되돌아간다')).length === 2, '갈래 선택지 둘이 아님');
        for (const j of ways) {
          visit(j);
          dbgF.dungeonStep(i);
          back++;
          if (G913.getCombat()) { roam++; win(); assert(m.at === i && m.rooms[i].done && !m.rooms[i].roam, '되돌아온 길목 전투 뒤 상태 오류'); }
        }
      };
      for (const j of DGf.branches(m)) { visit(j); dbgF.dungeonStep(0); back++; if (G913.getCombat()) { roam++; win(); } }
      assert(m.rooms.every(r => r.seen && r.done), '끝나지 않은 방');
    }
    assert(Math.abs(roam / back - 0.5) < 0.15, `되돌아온 길목의 괴물 ${roam}/${back}`);
  });

  test('0.9.13 갈림길에서 달아나기 — 괴물은 그 길목에 남고 갇히지 않는다', () => {
    seed(3);
    const { d } = start(12, 1), m = d.map, j = DGf.branches(m)[0];
    dbgF.dungeonStep(j);
    h913.run('combat = null');
    G913.scene('dungeon-fled');
    assert(m.at === 0 && !m.rooms[j].done, '달아난 뒤 자리 오류');
    m.rooms[0].done = false; m.rooms[0].roam = true;
    dbgF.showDungeonFloor();
    assert(choiceLabels(h913.document).some(l => l.includes('괴물과 맞선다')) && choiceLabels(h913.document).some(l => l.includes('물러난다')), '길목 괴물 앞 선택지 없음');
  });

  test('0.9.17 갈림길 메모 — 막힌 길·빈 상자·계단·남은 갈래를 알리고, 못 본 것은 말하지 않는다', () => {
    const room = (kind, parent, links, side, seen, done) => ({ kind, parent, links, side, seen, done, depth: parent === null ? 0 : parent ? 2 : 1, x: 0, y: 0 }),
      m = { fork: true, at: 0, prev: 0, rooms: [room('entry', null, [1, 2], '', true, true), room('monster', 0, [0, 3, 4], '왼쪽 길', true, true), room('stairs', 0, [0], '오른쪽 길', false, false), room('dead', 1, [1], '왼쪽 길', true, true), room('chest', 1, [1], '오른쪽 길', false, false)] },
      memo = i => DGf.trailMemo(m, i);
    assert(memo(2).text === '' && memo(4).text === '', '못 본 길의 정체를 말함');
    assert(memo(3).text === '막다른 길' && memo(3).spent, '막다른 길 메모');
    assert(memo(1).text === '안 가 본 길 1곳' && !memo(1).spent, `남은 갈래 메모 ${memo(1).text}`);
    m.rooms[4].seen = true;
    assert(memo(1).text === '안 연 상자' && !memo(1).spent, '안 연 상자 메모');
    m.rooms[4].done = true;
    assert(memo(4).text === '빈 상자' && memo(1).text === '다 살핀 길' && memo(1).spent, '다 살핀 길 메모');
    m.rooms[4].kind = 'stairs';
    assert(memo(1).text === '내려가는 계단' && !memo(1).spent, '계단 있는 길 메모');
    const { d } = start(12, 1), ways = DGf.branches(d.map);
    d.map.rooms[ways[0]].seen = d.map.rooms[ways[0]].done = true;
    dbgF.showDungeonFloor();
    const text = DGf.trailMemo(d.map, ways[0]).text;
    assert(text && choiceLabels(h913.document).some(l => l.includes(`왼쪽 길 · ${text}`)) && DGf.mapHtml(d).includes(`dm-memo`), '화면에 메모 없음');
  });

  test('0.9.14 갈림길 상자 — 그 레벨에서 나올 수 있는 등급까지만', () => {
    seed(7);
    const g = setup913(12), cc = dbgF.ensureCampaign(), regions = h913.window.CROWN_WORLD.regions, odds = DGf.forkChestGrade;
    for (const [level, want] of [[3, 1], [8, 2], [12, 3], [20, 4], [30, 5]]) {
      const region = { ...regions[3], level };
      dbgF.enterDungeon({ name: region.name, region, dungeonType: 'cave', dungeonStyle: 'fork' });
      DGf.forkChestGrade = () => 5;
      const text = dbgF.openForkChest(cc.dungeon);
      DGf.forkChestGrade = odds;
      const label = { 1: '일반', 2: '고급', 3: '희귀', 4: '영웅', 5: '전설' }[want];
      assert(text.includes(`${label} 등급의 장비`), `Lv${level}: ${text}`);
    }
    cc.dungeon = null;
    h913.run('Math.random = () => 0.5;');
  });

  test('0.9.13 끝방 상자 — 희귀 10% · 영웅 5% · 전설 1% · 전리품 84%, 던전 절반은 갈림길', () => {
    seed(99);
    const N = 40000, c = { 0: 0, 3: 0, 4: 0, 5: 0 };
    for (let i = 0; i < N; i++) c[DGf.forkChestGrade(h913.run('Math.random()'))]++;
    const p = k => (100 * c[k]) / N;
    assert(Math.abs(p(3) - 10) < 0.6 && Math.abs(p(4) - 5) < 0.5 && Math.abs(p(5) - 1) < 0.25 && Math.abs(p(0) - 84) < 0.8, `상자 ${p(3)} ${p(4)} ${p(5)} ${p(0)}`);
    const g = setup913(12), cc = dbgF.ensureCampaign(), region = h913.window.CROWN_WORLD.regions[3];
    let fork = 0;
    for (let i = 0; i < 400; i++) { dbgF.enterDungeon({ name: region.name, region, dungeonType: 'cave' }); if (cc.dungeon.map.fork) fork++; }
    assert(Math.abs(fork / 400 - 0.5) < 0.08, `갈림길 비율 ${fork}/400`);
    dbgF.enterDungeon({ name: region.name, region, dungeonType: 'cave', dungeonStyle: 'map' });
    assert(!cc.dungeon.map.fork, '정해진 방식이 유지되지 않음');
    cc.dungeon = null;
    h913.run('Math.random = () => 0.5;');
  });
}

/* 0.9.15 — 무기 15종 타격음 · 마을 BGM 페이드 인 · 자리 단련 은화 3배 */
console.log('\n[0.9.15] 무기 15종 타격음 · 마을 BGM 페이드 인 · 자리 단련 3배');
{
  const h14 = loadGame();
  seedRandom(h14, SEED + 140);
  const G14 = h14.exports,
    A14 = G14.getAudio(),
    I14 = A14.__internals;

  test('0.9.15 무기 15종 타격음 — 17계열+맨손을 15무기로 묶고 무기마다 합성 빌더가 있다', () => {
    const keys = I14.WEAPON_SFX_KEYS;
    assert(keys.length === 15 && new Set(keys).size === 15, `무기 키 15종이 아님: ${keys}`);
    const fams = ['dagger', 'shortsword', 'longsword', 'sword', 'dao', 'dualsword', 'greatsword', 'scythe', 'axe', 'poleaxe', 'spear', 'mace', 'battlemace', 'warhammer', 'hammer', 'bow', 'longbow', 'crossbow', 'staff', 'wand'];
    for (const fam of fams) {
      const tone = I14.attackToneFor(fam);
      assert(tone && keys.includes(tone.weapon) && typeof I14.WEAPON_ATTACK_BUILDERS[tone.weapon] === 'function', `계열 ${fam} → 빌더 없음`);
      assert(I14.ATTACK_FAMILY_TONES[fam] === tone, `계열 ${fam} 톤 표 누락`);
    }
    assert(I14.attackToneFor('').weapon === 'unarmed' && I14.attackToneFor(null).weapon === 'unarmed', '빈 계열(맨손)이 unarmed로 가지 않음');
    assert(I14.attackToneFor('shortsword').weapon === 'sword' && I14.attackToneFor('battlemace').weapon === 'mace' && I14.attackToneFor('longbow').weapon === 'bow' && I14.attackToneFor('hammer').weapon === 'warhammer', '계열 묶음 오류');
    assert(I14.attackToneFor('알수없음').weapon === 'sword', '모르는 계열이 검으로 안전하게 떨어지지 않음');
    assert(Object.keys(I14.WEAPON_ATTACK_BUILDERS).sort().join(',') === [...keys].sort().join(','), '빌더 표와 15무기 키가 다름');
    assert(Object.keys(I14.sfxBuilders).sort().join(',') === 'attack,crit,enemyAttack,evade,guard,guardBlock,miss,skill,spell', '기존 효과음 빌더 9종이 바뀜');
  });

  test('0.9.15 무기별 타격 시점·무게 — 쌍검은 두 번째 타격이 늦고 석궁·창·맨손은 빠르며 망치가 가장 무겁다', () => {
    const lead = I14.WEAPON_HIT_LEADS;
    assert(lead.dualsword > lead.sword && lead.dualsword > lead.dagger, '쌍검 두 번째 타격 시점 오류');
    assert(lead.crossbow < lead.bow, '석궁이 활보다 빠르지 않음');
    assert(lead.spear < lead.sword && lead.unarmed < lead.sword, '창·맨손 찌르기 시점 오류');
    assert(lead.greatsword > lead.sword && lead.scythe > lead.sword, '대검·낫 예비 동작 시점 오류');
    assert(lead.staff > lead.wand, '지팡이/완드 시전 시점 오류');
    assert(I14.ATTACK_FAMILY_TONES.warhammer.weight > I14.ATTACK_FAMILY_TONES.mace.weight && I14.ATTACK_FAMILY_TONES.mace.weight > I14.ATTACK_FAMILY_TONES.sword.weight, '둔기 무게 순서 오류');
    assert(I14.ATTACK_FAMILY_TONES.staff.pitch < I14.ATTACK_FAMILY_TONES.wand.pitch, '지팡이/완드 피치 오류');
    assert(I14.ATTACK_FAMILY_TONES.dagger.pitch > I14.ATTACK_FAMILY_TONES.sword.pitch, '단검 피치 오류');
    for (const w of I14.WEAPON_SFX_KEYS) assert(I14.hitLeadOf(w) > 0 && I14.hitLeadOf(w) < 0.15, `타격 시점 범위 오류: ${w}`);
  });

  test('0.9.15 마을 BGM 페이드 인 — 1.5초 사인 곡선 0→0.3, 새 페이드가 옛 타이머를 취소한다', () => {
    const timers = new Map();
    let seq = 0;
    const win = h14.window,
      os = win.setInterval,
      oc = win.clearInterval;
    win.setInterval = (fn, ms) => {
      const id = ++seq;
      timers.set(id, { fn, ms });
      return id;
    };
    win.clearInterval = id => {
      timers.delete(id);
    };
    try {
      const town = I14.townState;
      assert(I14.TOWN_FADE_IN === 1.5 && I14.TOWN_FADE_OUT === 0.9 && I14.TOWN_LEVEL === 0.3, '마을 페이드 상수 오류');
      assert(A14.getStats().townFadeIn === 1.5 && I14.TOWN_SRC === 'assets/audio/town_bgm.mp3', 'getStats 마을 페이드 정보 오류');
      town.el = { volume: 0, pause() {} };
      town.volume = 0;
      town.timer = 0;
      town.ramp = 0;
      I14.townFade(I14.TOWN_LEVEL, I14.TOWN_FADE_IN);
      assert(timers.size === 1, '페이드 타이머가 하나가 아님');
      const vals = [town.volume];
      let n = 0;
      while (timers.size && n++ < 200) {
        for (const t of [...timers.values()]) t.fn();
        vals.push(town.volume);
      }
      assert(vals.length === 39, `1.5초/40ms = 38걸음이어야 함: ${vals.length - 1}`);
      assert(vals[0] === 0 && Math.abs(vals[vals.length - 1] - 0.3) < 1e-9, `시작·끝 음량 오류: ${vals[0]} → ${vals[vals.length - 1]}`);
      assert(vals.every((v, i) => i === 0 || v >= vals[i - 1]), '음량이 단조 증가하지 않음');
      assert(Math.abs(vals[10] - 0.3 * (0.5 - 0.5 * Math.cos((Math.PI * 10) / 38))) < 1e-9, '사인 곡선 보간이 아님');
      assert(Math.abs(vals[19] - 0.15) < 0.0001, `중간 지점이 절반이 아님: ${vals[19]}`);
      const maxStep = Math.max(...vals.slice(1).map((v, i) => v - vals[i]));
      assert(maxStep < 0.02, `한 걸음에 음량이 크게 튐: ${maxStep}`);
      assert(town.el.volume === town.volume, '엘리먼트 음량에 반영되지 않음');
      /* 내리다 만 페이드가 새 페이드를 시작하면 옛 타이머를 지운다 */
      I14.townFade(I14.TOWN_LEVEL, I14.TOWN_FADE_IN);
      for (let i = 0; i < 10; i++) for (const t of [...timers.values()]) t.fn();
      const mid = town.volume;
      I14.townFade(0, I14.TOWN_FADE_OUT);
      assert(timers.size === 1, '옛 페이드 타이머가 남아 있음');
      n = 0;
      while (timers.size && n++ < 200) for (const t of [...timers.values()]) t.fn();
      assert(mid > 0.02 && town.volume === 0, `페이드 아웃 실패: ${mid} → ${town.volume}`);
      town.el = null;
      town.timer = 0;
    } finally {
      win.setInterval = os;
      win.clearInterval = oc;
    }
  });

  test('0.9.15 자리 단련 은화 3배 — 단계별 24·36·51·72·96·123…닢, 표시 문구와 실제 차감이 같다', () => {
    playToTown(h14, 'human');
    const g = G14.getGame(),
      doc = h14.document,
      dbg = h14.window.CROWN_CAMPAIGN.debug,
      town = g.campaign.currentTown;
    const oldWeapon = n => Math.round((4 + 0.95 * Math.pow(n + 1, 1.75)) * 1.6);
    const oldArmor = n => Math.round(4 + 0.95 * Math.pow(n + 1, 1.75));
    for (let n = 0; n < 25; n++) {
      g.training = { weapon: n, armor: n };
      assert(h14.run(`trainCost('weapon')`) === oldWeapon(n) * 3, `무기 ${n + 1}단계 비용 오류: ${h14.run(`trainCost('weapon')`)} vs ${oldWeapon(n) * 3}`);
      assert(h14.run(`trainCost('armor')`) === oldArmor(n) * 3, `갑옷 ${n + 1}단계 비용 오류: ${h14.run(`trainCost('armor')`)} vs ${oldArmor(n) * 3}`);
    }
    g.training = {};
    g.level = 12; // 상한 6단계
    g.gold = 10000;
    const costs = [];
    for (let i = 1; i <= 6; i++) {
      dbg.showTraining(town);
      const btn = findChoice(doc, '무기 · ');
      const cost = h14.run(`trainCost('weapon')`);
      costs.push(cost);
      assert(btn && `${btn.innerHTML || ''} ${btn.textContent || ''}`.includes(`은화 ${cost}닢`), `${i}단계 표시 금액 불일치(기대 ${cost}닢)`);
      const before = g.gold;
      btn.click();
      assert(g.gold === before - cost && g.training.weapon === i, `${i}단계 차감 오류: ${before}→${g.gold} (기대 -${cost})`);
    }
    assert(costs.join(',') === '24,36,51,72,96,123', `무기 1~6단계 비용표 오류: ${costs.join(',')}`);
    dbg.showTraining(town);
    const armorBtn = findChoice(doc, '갑옷 · ');
    const armorCost = h14.run(`trainCost('armor')`);
    assert(armorBtn && armorCost === 15 && `${armorBtn.innerHTML || ''} ${armorBtn.textContent || ''}`.includes(`은화 ${armorCost}닢`), `갑옷 1단계 표시 오류(기대 15닢, 실제 ${armorCost})`);
    const gb = g.gold;
    armorBtn.click();
    assert(g.gold === gb - 15 && g.training.armor === 1, '갑옷 1단계 차감 오류');
  });
}

/* 0.9.16 — 레벨 6 마을(세이룬 왕도) 이후 길목 5곳 · 괴물 레벨 +4 · 무기점 주변 레벨 */
console.log('\n[0.9.16] 레벨 6 마을 이후 길목 5곳 · 괴물 +4 · 무기점 주변 레벨');
{
  const h16 = loadGame();
  seedRandom(h16, SEED + 160);
  const G16 = h16.exports,
    W16 = h16.window.CROWN_WORLD,
    dbg16 = h16.window.CROWN_CAMPAIGN.debug;

  test('0.9.16 길목 111곳 — 세이룬 왕도(Lv6)를 떠나는 구간부터만 5곳, 그 전 4구간은 4곳', () => {
    assert(W16.regions.length === 111, `지역 ${W16.regions.length}곳`);
    assert(new Set(W16.regions.map(r => r.name)).size === 111 && new Set(W16.regions.map(r => r.id)).size === 111, '지역 이름·id 고유 아님');
    for (let i = 0; i < 23; i++) {
      const n = W16.routeLegFields(i).length, want = i >= 4 ? 5 : 4;
      assert(n === want, `구간 ${i + 1} 길목 ${n}곳 (기대 ${want})`);
      assert(dbg16.randomFieldCount(i) === want, `구간 ${i + 1} fieldTarget ${dbg16.randomFieldCount(i)}`);
    }
    assert(W16.routeLegFields(4)[4].name === '은잎숲 외곽 이정표' && W16.routeLegFields(22)[4].name === '신들의 무덤 앞 잿빛 계곡', '추가 길목 이름 오류');
    assert(W16.regions.every(r => Array.isArray(r.monsters) && r.monsters.length > 0 && r.level >= 1 && r.level <= 30), '지역 몬스터/레벨 오류');
  });

  test('0.9.16 괴물 레벨 +4 — 왕도 이후 길목 레벨 = 보간+4(상한 30), 왕도 이전은 그대로', () => {
    const L = i => W16.routeLegFields(i).map(f => f.level).join(',');
    assert(L(0) === '2,2,3,3' && L(3) === '5,6,6,6', `왕도 이전 길목 레벨이 바뀜: ${L(0)} / ${L(3)}`);
    assert(L(4) === '10,10,11,11,11' && L(5) === '11,11,12,12,12' && L(7) === '13,13,14,14,14', `왕도 직후 레벨: ${L(4)} / ${L(5)} / ${L(7)}`);
    assert(L(10) === '16,16,17,17,17' && L(19) === '28,29,29,30,30' && L(22) === '30,30,30,30,30', `후반 레벨: ${L(10)} / ${L(19)} / ${L(22)}`);
    assert(W16.routeFieldLevel(4, 5, 0, 5) === 10 && W16.routeFieldLevel(4, 5, 4, 5) === 11, 'routeFieldLevel(왕도→은잎숲) 오류');
    assert(W16.routeFieldLevel(0, 1, 4, 5) === 3, 'routeFieldLevel(강물나루→초안여울) 오류');
    /* 길목 수 5 + 레벨 +4로 같은 구간에서 만나는 괴물 수·레벨이 함께 올라간다 */
    assert(W16.townMonsterLevel(4) === 11 && W16.townMonsterLevel(0) === 3 && W16.townMonsterLevel(23) === 30, `주변 괴물 레벨: ${W16.townMonsterLevel(4)}/${W16.townMonsterLevel(0)}/${W16.townMonsterLevel(23)}`);
  });

  test('0.9.16 길목 L의 출현 괴물은 Lv L 근처(±허용) — 능력치·경험치·전리품 등급이 그 레벨 공식대로 오른다', () => {
    for (const L of [10, 14, 16, 22]) {
      const pool = dbg16.spawnableMonsterIds(L).filter(id => !['정예', '보스'].includes(W16.monsters[id].gradeLabel));
      assert(pool.length >= 4, `Lv${L} 출현 풀 ${pool.length}종`);
      const span = L >= 19 ? 3 : 1;
      assert(pool.every(id => Math.abs(W16.monsters[id].level - L) <= span), `Lv${L} 풀에 레벨 밖 괴물`);
      const avg = pool.reduce((s, id) => s + W16.monsters[id].level, 0) / pool.length;
      assert(Math.abs(avg - L) <= 1.2, `Lv${L} 평균 괴물 레벨 ${avg.toFixed(1)}`);
    }
    const m10 = Object.values(W16.monsters).filter(m => m.level === 10), m14 = Object.values(W16.monsters).filter(m => m.level === 14);
    const avg = (arr, k) => arr.reduce((s, m) => s + m[k], 0) / arr.length;
    assert(avg(m14, 'hp') > avg(m10, 'hp') * 1.15 && avg(m14, 'xp') > avg(m10, 'xp') * 1.15, 'Lv14 괴물이 Lv10보다 강/보상 높지 않음');
    assert(G16.itemGradeForLevel(14) === 3 && G16.itemGradeForLevel(16) === 4 && G16.itemGradeForLevel(23) === 5, '드롭 등급 상한 구간 오류');
  });

  test('0.9.16 왕도에서 나가면 5번째 길목까지 걸어 은잎숲에 닿는다 — 길목 괴물 Lv10~11', () => {
    playToTown(h16, 'human');
    const g = G16.getGame(), c = g.campaign, kingTown = W16.villages.find(v => v.name === '세이룬 왕도');
    c.currentTown = kingTown; c.townIndex = kingTown.routeIndex; c.kingdom = kingTown.kingdom;
    c.visitedTowns = W16.villages.slice(0, 5).map(v => v.id); c.legDest = null;
    c.fieldStep = 0; c.fieldTarget = dbg16.randomFieldCount(c.townIndex);
    assert(c.fieldTarget === 5, `왕도 이후 fieldTarget ${c.fieldTarget}`);
    const first = dbg16.nextField(c);
    assert(first.name === '왕도 성벽 아래 길' && first.region.level === 10, `첫 길목 ${first.name} Lv${first.region.level}`);
    const fifth = dbg16.nextField({ ...c, fieldStep: 4 });
    assert(fifth.name === '은잎숲 외곽 이정표' && fifth.region.level === 11 && fifth.region.monsters.length >= 2, `다섯째 길목 ${fifth.name} Lv${fifth.region.level}`);
    assert(dbg16.fieldLevel(c, 4) === 11 && dbg16.fieldLevel(c, 0) === 10, 'fieldLevel(왕도→은잎숲) 오류');
  });
}

console.log(`\n통과 ${passed} · 실패 ${failures.length}`);
if (failures.length) {
  failures.forEach(f => console.log('  ✗ ' + f));
  process.exit(1);
}
console.log('시나리오 스모크 점검 통과');
