/* 0.7.0 — 다섯 봉인 원정 (Lv 30 → 50+)
 * 마지막 관문 마을에서 열린다. 잿빛 심장의 문은 다섯 봉인이 풀려야 열리고, 봉인마다 싸움의 규칙이 다르다.
 *   · 원정은 다섯 방이다. 네 번째 방까지는 갈 문을 고르고(싸움·정예·샘·시험·보물), 다섯 번째 방에서 봉인지기를 만난다.
 *   · 싸움에서 이길 때마다 축복 셋 가운데 하나를 고른다. 축복은 쌓이고 원정이 끝나면 사라진다.
 *   · 봉인마다 '겉'과 '속'이 있다. 겉 다섯을 풀면 나르벨에게 갈 수 있고, 속을 하나 풀 때마다 나르벨이 4%씩 약해진다.
 * 상태: game.seals = { cleared: { frost: 0~2, … }, wins, run: null | { id, depth, room, doors, boons, offer, note } } */
(() => {
  const { clear, button, showTown, ensureCampaign, createStarRelic } = window.CROWN_CAMPAIGN.api,
    W = window.CROWN_WORLD,
    $ = s => document.querySelector(s),
    ROOMS = 5,
    DEEP_WEAKEN = 0.04;

  /* bonus는 세트 효과와 같은 이름을 쓴다. turn은 내 차례가 시작될 때, foe는 적이 나타날 때 불린다. */
  const SEALS = [
    {
      id: 'frost', name: '얼음 맺힌 봉인', level: 32, setId: 'lin-raider',
      rule: '턴마다 마력이 2씩 얼어붙는다. 대신 얼어붙은 적의 방어가 30% 낮다.',
      scene: '숨이 하얗게 맺혀 바닥으로 떨어집니다. 벽마다 갇힌 이들의 마지막 표정이 얼음 너머로 비칩니다.',
      foes: ['서리 수하 정령', '눈보라 속의 순례자', '서릿발 창기병', '뼈날개 가고일'],
      elite: '타락한 가면 심문관',
      boss: { name: '얼음 왕관의 리치', from: '심연의 고대 리치' },
      foe: e => (e.defense = Math.round(e.defense * 0.7)),
      turn: () => {
        if (game.mp > 0) game.mp = Math.max(0, game.mp - 2);
      }
    },
    {
      id: 'ember', name: '불타는 봉인', level: 36, setId: 'lin-infernal',
      rule: '턴마다 나와 적이 함께 최대 생명력의 3%씩 타오른다. 오래 끌수록 위험하다.',
      scene: '돌이 붉게 숨을 쉽니다. 서 있기만 해도 갑옷 끈이 그을립니다.',
      foes: ['속박된 화염 하인', '재먼지 도깨비불', '용암굴 리자드 전사', '유황 날개 마귀'],
      elite: '잿빛 용암 거인',
      boss: { name: '꺼지지 않는 붉은 용', from: '혼돈의 레드 드래곤' },
      turn: c => {
        game.hp = Math.max(1, game.hp - Math.round(game.maxHp * 0.03));
        for (const e of c.pack || [c]) {
          const cut = Math.min(Math.max(0, e.hp - 1), Math.round(e.maxHp * 0.03));
          e.hp -= cut;
          if (c.pack) c.hp -= cut;
        }
      }
    },
    {
      id: 'mirror', name: '거울의 봉인', level: 40, setId: 'lin-scale',
      rule: '적의 방어가 두 배로 단단하다. 대신 스킬과 주문의 피해가 45% 늘어난다.',
      scene: '은빛 벽마다 당신이 서 있습니다. 그중 몇은 당신보다 한 박자 먼저 움직입니다.',
      foes: ['속박된 화염 하인', '용교단 방패병', '심연의 눈알 괴물', '신들의 무덤 파수꾼'],
      elite: '봉인의 마족 후예',
      boss: { name: '거울 속의 타이탄', from: '영겁의 타이탄' },
      bonus: { skillPct: 45 },
      foe: e => (e.defense = Math.round(e.defense * 2))
    },
    {
      id: 'drought', name: '메마른 봉인', level: 44, setId: 'lin-crown',
      rule: '회복제를 쓸 수 없다. 대신 공격력이 15%, 피를 되찾는 힘이 4% 오른다.',
      scene: '물병을 열자마자 물이 모래로 변합니다. 이곳에서는 적의 피만이 젖어 있습니다.',
      foes: ['검은모래 전갈병', '잿빛 좀비 무리장', '녹슨 갑옷의 망령', '재가 된 기사단'],
      elite: '용교단의 암살자',
      boss: { name: '메마른 땅의 시체 왕', from: '썩은 살의 좀비 왕' },
      bonus: { attackPct: 15, lifesteal: 4 },
      noPotion: true
    },
    {
      id: 'ash', name: '잿빛 심장의 봉인', level: 48, setId: 'lin-ash',
      rule: '모든 적이 생명력 절반 아래에서 광폭해진다. 대신 은화와 장비가 더 많이 나온다.',
      scene: '바닥 아래에서 심장이 뜁니다. 그 박자에 맞춰 어둠이 한 걸음씩 다가옵니다.',
      foes: ['나르벨의 사도', '신들의 무덤 파수꾼', '잿빛 심장 숭배자', '용이빨 병사'],
      elite: '봉인의 마족 후예',
      boss: { name: '잿빛 심장의 데몬 로드', from: '파멸의 데몬 로드' },
      foe: e => (e.special = '광폭'),
      rich: true
    }
  ];
  const BOONS = [
    { id: 'edge', name: '날 선 불씨', bonus: { attackPct: 12 }, line: '공격력 +12%' },
    { id: 'hawk', name: '매의 그림자', bonus: { critical: 9, critDamage: 15 }, line: '치명타 +9% · 치명 피해 +15%' },
    { id: 'stone', name: '돌의 살갗', bonus: { defensePct: 20 }, line: '방어력 +20%' },
    { id: 'vein', name: '굵은 핏줄', bonus: { hpPct: 15 }, line: '최대 생명력 +15%' },
    { id: 'blood', name: '피의 물길', bonus: { lifesteal: 5 }, line: '흡혈 +5%' },
    { id: 'dew', name: '새벽 이슬', bonus: { regenPct: 2 }, line: '턴마다 생명력 2% 회복' },
    { id: 'rune', name: '룬의 메아리', bonus: { skillPct: 22 }, line: '스킬·주문 피해 +22%' },
    { id: 'wind', name: '바람 걸음', bonus: { evasion: 8 }, line: '회피 +8%' },
    { id: 'giant', name: '거인 사냥꾼', bonus: { bossPct: 18 }, line: '봉인지기에게 주는 피해 +18%' },
    { id: 'shield', name: '되받는 방패', bonus: { guardPct: 60, damageReduction: 4 }, line: '방어 뒤 첫 공격 +60% · 받는 피해 -4%' }
  ];
  const DOORS = {
    battle: { name: '발소리가 들리는 문', sub: '싸움 · 이기면 축복 하나를 고른다' },
    elite: { name: '핏자국이 이어진 문', sub: '흉포한 놈과의 싸움 · 이기면 두 배로 짙은 축복과 장비' },
    spring: { name: '물소리가 나는 문', sub: '생명력 35%와 마력 절반을 되찾는다' },
    trial: { name: '글자가 새겨진 문', sub: '시험 · 통과하면 축복, 실패하면 생명력 15%를 잃는다' },
    cache: { name: '반쯤 열린 문', sub: '누군가 두고 간 짐이 보인다' }
  };

  const state = () => {
    if (!game.seals || typeof game.seals !== 'object') game.seals = {};
    game.seals.cleared ||= {};
    return game.seals;
  };
  const sealOf = id => SEALS.find(s => s.id === id);
  const runNow = () => game?.seals?.run || null;
  const clearedOf = id => Number(game?.seals?.cleared?.[id]) || 0;
  const openCount = () => SEALS.filter(s => clearedOf(s.id) >= 1).length;
  const deepCount = () => SEALS.filter(s => clearedOf(s.id) >= 2).length;
  const allOpen = () => openCount() === SEALS.length;
  /* 속 깊은 곳은 세 레벨 높다. 다 푼 봉인에 다시 들어가면 내 레벨을 따라온다. */
  const levelFor = (seal, depth) => {
    const base = seal.level + (depth > 1 ? 3 : 0);
    return clearedOf(seal.id) >= 2 ? Math.max(base, Math.min(60, game.level)) : base;
  };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const monsterByName = name => Object.values(W.monsters).find(m => m.name === name);
  const boonOf = b => BOONS.find(x => x.id === b.id);

  /* ---------- 전투에 끼어드는 곳(game.js·campaign.js가 부른다) ---------- */
  function bonus() {
    const run = runNow();
    if (!run) return null;
    const sum = { ...(sealOf(run.id).bonus || {}) };
    for (const b of run.boons) for (const [k, v] of Object.entries(boonOf(b).bonus)) sum[k] = (sum[k] || 0) + v * b.n;
    return sum;
  }
  function turnStart(c) {
    const run = runNow();
    if (run && String(c.after).startsWith('seal-')) sealOf(run.id).turn?.(c);
  }
  const potionsBlocked = () => Boolean(runNow() && sealOf(runNow().id).noPotion);

  function makeFoe(key, source, level, grade, seal) {
    const w = MONSTER_GRADE_WEIGHTS[grade],
      late = W.lateMonsterMult(level, grade),
      stats = monsterStatsForLevel(level, { hp: w.hp * late.hp, attack: w.attack * late.attack, defense: w.defense, xp: w.xp * late.xp }),
      foe = { ...source, ...stats, level, tier: 4, gradeLabel: grade, isBoss: false, drops: [] };
    seal.foe?.(foe);
    DATA.monsters[key] = foe;
    return key;
  }
  function fight(kind) {
    const run = runNow(),
      seal = sealOf(run.id),
      level = levelFor(seal, run.depth) - (run.room < 3 ? 1 : 0);
    run.fighting = kind;
    if (kind === 'elite') {
      startCombat(makeFoe('sealElite', monsterByName(seal.elite), level, '정예', seal), seal.name, 'seal-won');
    } else {
      seal.foes.forEach((name, i) => makeFoe(`sealFoe${i}`, monsterByName(name), level, i === 0 ? '강화' : '일반', seal));
      startCombat(`sealFoe${Math.floor(Math.random() * seal.foes.length)}`, seal.name, 'seal-won');
    }
  }
  /* 봉인 안의 싸움은 넷 중 셋이 무리다. */
  function packPlan(id, after) {
    if (after !== 'seal-won' || !/^sealFoe/.test(id) || Math.random() < 0.25) return null;
    return { inDungeon: false, pool: ['sealFoe1', 'sealFoe2', 'sealFoe3'], count: pick([2, 2, 3, 3, 4]) };
  }
  function guardianStats(seal, depth) {
    const stats = bossStatsFor('seal', levelFor(seal, depth), depth > 1 ? 1.08 : 1),
      foe = { ...stats };
    seal.foe?.(foe);
    return foe;
  }
  function fightGuardian() {
    const run = runNow(),
      seal = sealOf(run.id),
      source = monsterByName(seal.boss.from);
    run.fighting = 'guardian';
    DATA.monsters.sealBoss = {
      ...source,
      special: seal.id === 'ash' ? '광폭' : W.monsterSpecialFor(seal.boss.from),
      ...guardianStats(seal, run.depth),
      name: guardianName(seal, run.depth),
      species: seal.boss.from,
      level: levelFor(seal, run.depth),
      tier: 4,
      gradeLabel: '보스',
      isBoss: true,
      drops: []
    };
    startCombat('sealBoss', seal.name, 'seal-won');
    if (combat) combat.artFile = combat.lockedArtFile = combatArtFor(source, source.category, 4, '보스');
  }
  const guardianName = (seal, depth) => (depth > 1 ? `깨어난 ${seal.boss.name}` : seal.boss.name);

  /* ---------- 화면 ---------- */
  function head(title, kicker) {
    clear();
    $('#story-title').textContent = title;
    $('#location-kicker').textContent = kicker;
  }
  function verdictFor(seal, depth) {
    const gap = levelFor(seal, depth) - game.level;
    return gap <= 0 ? '해볼 만하다' : gap <= 2 ? '빠듯하다' : gap <= 5 ? '위험하다' : '아직 이르다';
  }
  function showSeals(note = '') {
    if (runNow()) return showRoom(note);
    ensureCampaign();
    game.location = '용화염 문 · 다섯 봉인의 방';
    head('다섯 봉인', `풀린 봉인 ${openCount()}/5 · 깊은 곳 ${deepCount()}/5 · 내 레벨 ${game.level}`);
    render();
    if (note) log(note, 'system');
    log('용화염 문 앞에 다섯 갈래 계단이 땅 밑으로 뻗어 있습니다. 잿빛 심장으로 가는 문에는 자물쇠가 없습니다. 다섯 봉인이 모두 풀려야 스스로 열립니다.');
    log('원정은 다섯 방입니다. 어느 문으로 들어갈지 고르고, 싸움에서 이길 때마다 축복을 하나씩 쌓아 봉인지기에게 맞섭니다. 쓰러지거나 물러나면 처음부터 다시 시작하지만 얻은 경험과 물건은 남습니다.', 'system');
    for (const seal of SEALS) {
      const done = clearedOf(seal.id),
        depth = done >= 1 ? 2 : 1,
        lv = levelFor(seal, depth);
      button(
        `${done >= 2 ? '✦' : done ? '◆' : '◇'} ${seal.name}${depth > 1 ? ' · 깊은 곳' : ''} · Lv ${lv}`,
        `${done >= 2 ? '다시 들어간다' : verdictFor(seal, depth)} · ${seal.rule}`,
        () => begin(seal.id, depth)
      );
    }
    button('마을로 돌아간다', '준비를 더 갖춘다', () => showTown());
  }
  function begin(id, depth) {
    state().run = { id, depth, room: 0, doors: null, boons: [], offer: null, last: '' };
    enterRoom(sealOf(id).scene);
  }
  function enterRoom(note = '') {
    const run = runNow();
    run.room += 1;
    run.fighting = null;
    run.offer = null;
    /* 싸움으로 가는 문이 언제나 하나는 있고, 같은 쉬는 방이 잇달아 나오지 않는다. */
    const calm = ['spring', 'trial', 'cache'].filter(k => k !== run.last);
    run.doors = run.room >= ROOMS ? null : ['battle', ...[pick(calm), 'elite'].sort(() => Math.random() - 0.5).slice(0, run.room === 1 ? 1 : 2)];
    window.autoSave?.();
    showRoom(note);
  }
  function boonLine(run) {
    return run.boons.length ? run.boons.map(b => `${boonOf(b).name}${b.n > 1 ? ` ×${b.n}` : ''}`).join(' · ') : '아직 없음';
  }
  function showRoom(note = '') {
    const run = runNow(),
      seal = sealOf(run.id);
    if (run.offer) return showOffer(note);
    game.location = `${seal.name} · ${run.room}번째 방`;
    head(seal.name, `${run.depth > 1 ? '깊은 곳 · ' : ''}방 ${run.room}/${ROOMS} · 축복 ${run.boons.reduce((n, b) => n + b.n, 0)}개`);
    syncEquipmentVitals();
    render();
    if (note) log(note);
    log(`봉인의 규칙 — ${seal.rule}`, 'system');
    log(`쌓은 축복 — ${boonLine(run)}`, 'system');
    if (run.room >= ROOMS) {
      const foe = guardianStats(seal, run.depth),
        level = levelFor(seal, run.depth),
        o = window.CROWN_CAMPAIGN.debug.bossOutlook({ name: guardianName(seal, run.depth), category: '', species: seal.boss.from, level }, level, foe);
      log(`${josa(guardianName(seal, run.depth), '이/가')} 봉인 앞에서 몸을 일으킵니다.`);
      log(`전력 — 쓰러뜨리기까지 약 ${o.turnsToKill}턴, 버틸 수 있는 턴 약 ${o.turnsToDie}턴.`, 'system');
      button(`${guardianName(seal, run.depth)}에게 맞선다`, `Lv ${level} · 이기면 봉인이 풀린다`, fightGuardian);
    } else for (const kind of run.doors) button(DOORS[kind].name, DOORS[kind].sub, () => openDoor(kind));
    if (!seal.noPotion && game.inventory.some(s => s.id === 'hpPotion') && game.hp < game.maxHp)
      button('생명력 회복제를 마신다', `생명력 ${game.hp}/${game.maxHp} · 남은 병 ${game.inventory.filter(s => s.id === 'hpPotion').reduce((n, s) => n + s.count, 0)}개`, () => {
        useItem('hpPotion');
        showRoom();
      });
    button('원정을 멈추고 돌아간다', '축복은 사라지고 얻은 물건은 남는다', () => end('봉인에서 물러나 마을로 돌아왔습니다.'));
  }
  function openDoor(kind) {
    const run = runNow(),
      seal = sealOf(run.id),
      level = levelFor(seal, run.depth);
    run.last = kind;
    if (kind === 'battle' || kind === 'elite') return fight(kind);
    if (kind === 'spring') {
      const hp = Math.min(game.maxHp - game.hp, Math.round(game.maxHp * 0.35)),
        mp = Math.min(game.maxMp - game.mp, Math.round(game.maxMp * 0.5));
      game.hp += hp;
      game.mp += mp;
      return enterRoom(`돌 틈에서 솟는 물은 아직 봉인에 물들지 않았습니다. 생명력 ${hp}, 마력 ${josa(String(mp), '을/를')} 되찾았습니다.`);
    }
    if (kind === 'trial') {
      const key = pick(['might', 'agility', 'intelligence', 'vitality', 'wisdom', 'luck']),
        r = roll(key, 8 + Math.floor(level / 8));
      if (r.success) return offerBoons(1, `벽의 글자가 ${DATA.stats[key]}을 시험합니다. 당신은 한 획도 틀리지 않았습니다.`);
      const loss = Math.min(game.hp - 1, Math.round(game.maxHp * 0.15));
      game.hp -= loss;
      return enterRoom(`벽의 글자가 ${DATA.stats[key]}을 시험합니다. 마지막 획에서 손끝이 튕겨 나가며 생명력 ${josa(String(loss), '을/를')} 잃었습니다.`);
    }
    if (Math.random() < 0.25) {
      log('짐 꾸러미가 스르르 일어섭니다. 함정입니다!', 'system');
      return fight('battle');
    }
    const gold = Math.round(level * (3 + Math.random() * 2) * (seal.rich ? 1.6 : 1));
    game.gold += gold;
    const id = Math.random() < 0.5 ? rollEquipDropId({ level, gradeLabel: '강화' }) : null;
    if (id) addItem(id);
    enterRoom(`먼저 온 원정대가 남긴 짐입니다. 은화 ${gold}닢${id ? `과 ${josa(DATA.items[id].name, '을/를')}` : '을'} 챙겼습니다.`);
  }
  function offerBoons(n, note) {
    const run = runNow(),
      pool = BOONS.slice();
    run.offer = { n, ids: [0, 1, 2].map(() => pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id) };
    window.autoSave?.();
    showOffer(note);
  }
  function showOffer(note = '') {
    const run = runNow(),
      seal = sealOf(run.id);
    game.location = `${seal.name} · ${run.room}번째 방`;
    head(run.offer.n > 1 ? '짙은 축복' : '축복을 고른다', `${seal.name} · 방 ${run.room}/${ROOMS}`);
    render();
    if (note) log(note);
    log(`쌓은 축복 — ${boonLine(run)}. 같은 축복을 다시 고르면 효과가 더해집니다.`, 'system');
    for (const id of run.offer.ids) {
      const b = BOONS.find(x => x.id === id),
        have = run.boons.find(x => x.id === id)?.n || 0;
      button(`${b.name}${run.offer.n > 1 ? ' ×2' : ''}`, `${b.line}${run.offer.n > 1 ? ' (두 배)' : ''}${have ? ` · 이미 ${have}개` : ''}`, () => {
        const own = run.boons.find(x => x.id === id),
          before = game.maxHp;
        if (own) own.n += run.offer.n;
        else run.boons.push({ id, n: run.offer.n });
        syncEquipmentVitals();
        game.hp += Math.max(0, game.maxHp - before);
        enterRoom(`${josa(b.name, '이/가')} 몸에 스며듭니다. 다음 방으로 걸음을 옮깁니다.`);
      });
    }
  }
  /* 전투가 끝나면 scene('seal-won' | 'seal-fled')으로 돌아온다. */
  function resume(id) {
    const run = runNow();
    if (!run) return showTown();
    if (id === 'seal-fled') return end('싸움에서 몸을 빼 봉인 밖으로 달아났습니다. 원정은 처음부터 다시 시작해야 합니다.');
    const seal = sealOf(run.id),
      level = levelFor(seal, run.depth);
    if (run.fighting === 'guardian') return conquer();
    if (run.fighting === 'elite') {
      const gear = rollEquipDropId({ level, gradeLabel: '정예' });
      if (gear) addItem(gear);
      return offerBoons(2, `흉포한 놈이 쓰러진 자리에서 짙은 빛이 피어오릅니다.${gear ? ` ${josa(DATA.items[gear].name, '을/를')} 얻었습니다.` : ''}`);
    }
    offerBoons(1, '쓰러진 적에게서 작은 빛들이 떠올라 당신 앞에 멈춥니다.');
  }
  function conquer() {
    const run = runNow(),
      seal = sealOf(run.id),
      depth = run.depth,
      s = state(),
      first = clearedOf(seal.id) < depth,
      level = levelFor(seal, depth),
      gold = Math.round(level * (first ? 16 : 8) * (seal.rich ? 1.4 : 1)),
      got = [];
    if (first) s.cleared[seal.id] = depth;
    s.wins = (s.wins || 0) + 1;
    s.run = null;
    game.gold += gold;
    got.push(`은화 ${gold}닢`);
    const piece = DATA.items[dropLineage(seal.setId, level)];
    got.push(`${piece.name}(${piece.gradeLabel} · ${gearOptionsText(piece)})`);
    if (seal.rich || depth > 1) got.push(createStarRelic(level));
    for (let i = 0; i < 4; i++) addItem('starShard');
    got.push('별의 조각 4개');
    syncEquipmentVitals();
    if (first) gainXp(Math.round(xpForLevel(level) * 1.7));
    window.autoSave?.();
    showSeals(
      `${josa(guardianName(seal, depth), '이/가')} 무너지며 ${depth > 1 ? '봉인의 뿌리가 끊어집니다' : '봉인이 풀립니다'}. ${got.join(' · ')}.` +
        (first && allOpen() && depth === 1 && openCount() === 5 && !s.told
          ? ((s.told = true), ' 다섯 봉인이 모두 풀려 잿빛 심장으로 가는 문이 열렸습니다. 깊은 곳을 하나 풀 때마다 나르벨이 약해집니다.')
          : '')
    );
  }
  function end(note) {
    if (game.seals) game.seals.run = null;
    syncEquipmentVitals();
    showTown(note);
  }
  /* 쓰러져 여관에서 깨어날 때 */
  function collapse() {
    if (!runNow()) return;
    game.seals.run = null;
    syncEquipmentVitals();
  }

  window.CROWN_SEALS = {
    SEALS, BOONS, ROOMS, DEEP_WEAKEN,
    bonus, turnStart, potionsBlocked, packPlan, resume, collapse, showSeals, begin, guardianStats,
    openCount, deepCount, allOpen, runNow, levelFor
  };
})();
