/* 던전 지도 — 던전의 종류와 층 지도를 짓는다.
 *   · 던전은 땅의 깊이(권장 레벨)에 따라 여덟 가지다. 깊은 땅일수록 층이 많고 방이 넓다.
 *   · 한 층은 이어진 방들이다. 가 본 방과 그 옆방만 지도에 그려지고, 문틈의 기척으로 안을 짐작한다.
 *   · 잠긴 보물방은 그 층의 열쇠지기를 쓰러뜨려야 열린다. 이 파일은 지도만 다루고 전투와 보상은 campaign.js가 맡는다. */
(() => {
  const COLS = 4,
    ROWS = 3;
  const TYPES = {
    cave: {
      name: '수상한 동굴', base: 'cave', levels: [1, 11], terrains: ['forest', 'hill', 'rock', 'mountain', 'cave'], scene: 'dungeon_cave', shape: 'blob', ink: '#5a4630', wall: '굴',
      biomes: ['cave', 'mine', 'underground'], boss: ['동굴의 산적 두목', '인간형', '산적']
    },
    sewer: {
      name: '물에 잠긴 수로', base: 'cave', levels: [2, 13], terrains: ['water', 'marsh', 'road', 'plain'], scene: 'field_underground', shape: 'arch', ink: '#2f5560', wall: '수로',
      biomes: ['water', 'marsh', 'underground'], boss: ['수로를 막은 거대 악어', '동물형', '악어']
    },
    roots: {
      name: '뿌리 미궁', base: 'cave', levels: [7, 17], terrains: ['forest', 'marsh', 'hill'], scene: 'field_cave', shape: 'blob', ink: '#3f5a2e', wall: '뿌리굴',
      biomes: ['forest', 'marsh'], boss: ['뿌리를 삼킨 나무 거인', '식물형', '나무 거인']
    },
    crypt: {
      name: '잊힌 왕릉', base: 'crypt', levels: [6, 24], terrains: ['ruin', 'graveyard', 'crypt', 'road', 'plain'], scene: 'dungeon_crypt', shape: 'hall', ink: '#4a4152', wall: '석실',
      category: '언데드형', boss: ['왕릉의 망령 기사', '언데드형', '망령 기사']
    },
    mine: {
      name: '무너진 폐광', base: 'cave', levels: [14, 25], terrains: ['mine', 'rock', 'mountain', 'ravine'], scene: 'field_mine', shape: 'hall', ink: '#6a4a22', wall: '갱도',
      biomes: ['mine', 'rock', 'cave', 'mountain'], boss: ['갱도를 무너뜨린 골렘', '구성체', '골렘']
    },
    chapel: {
      name: '가라앉은 예배당', base: 'crypt', levels: [13, 26], terrains: ['ruin', 'forest', 'marsh', 'water'], scene: 'ruins_chapel', shape: 'arch', ink: '#5c2f33', wall: '회랑',
      biomes: ['ruin', 'crypt', 'graveyard'], boss: ['가라앉은 예배당의 리치', '언데드형', '리치']
    },
    ember: {
      name: '용화염 지하 화덕', base: 'cave', levels: [20, 30], terrains: ['volcano', 'rock', 'mountain', 'desert', 'ravine'], scene: 'field_volcano', shape: 'blob', ink: '#8a2f16', wall: '용암굴',
      biomes: ['volcano', 'cave', 'rock'], boss: ['화덕을 지키는 화염 거인', '거인형', '화염 거인']
    },
    rift: {
      name: '마족의 균열', base: 'crypt', levels: [25, 30], terrains: ['ruin', 'crypt', 'road', 'volcano', 'graveyard'], scene: 'finale_grave', shape: 'hall', ink: '#5a1330', wall: '틈새',
      category: '악마형', boss: ['균열을 연 대악마', '악마형', '대악마']
    }
  };
  /* 층 이름과 들어설 때의 한 줄(동굴과 왕릉은 campaign.js의 원래 글을 쓴다). */
  const FLOORS = {
    sewer: [
      ['얕은 물길', '발목까지 찬 물이 벽을 따라 천천히 흐릅니다. 위쪽 마을의 우물과 이어진 길이라고 합니다.'],
      ['부서진 수문', '녹슨 수문이 반쯤 열린 채 멎어 있습니다. 누군가 손잡이를 안쪽에서 꺾어 놓았습니다.'],
      ['가라앉은 창고', '물속에 곡식 자루와 술통이 그대로 잠겨 있습니다. 드라고니아 때의 군량 창고입니다.'],
      ['검은 물웅덩이', '물이 먹처럼 검습니다. 횃불을 비추면 수면 아래에서 무언가 천천히 방향을 바꿉니다.'],
      ['물의 심장', '모든 물길이 한곳으로 모여 소용돌이칩니다. 돌벽에 새겨진 봉인이 물살에 닳아 거의 지워졌습니다.']
    ],
    roots: [
      ['굽은 뿌리길', '굵은 뿌리가 기둥처럼 천장을 받치고 있습니다. 발밑의 흙이 숨 쉬듯 오르내립니다.'],
      ['포자 안개', '희뿌연 포자가 허리춤까지 떠다닙니다. 뿌리마다 작은 버섯이 등불처럼 빛납니다.'],
      ['삼켜진 오두막', '통째로 땅에 삼켜진 오두막이 뿌리에 감겨 있습니다. 식탁 위 접시 셋은 아직 가지런합니다.'],
      ['수액의 못', '호박빛 수액이 고인 못에 짐승과 사람이 함께 굳어 있습니다. 마지막 표정까지 남아 있습니다.'],
      ['묵은 심지', '숲에서 가장 오래된 나무의 뿌리 끝입니다. 심지는 돌처럼 굳었고, 그 속에서 느린 맥박이 울립니다.']
    ],
    mine: [
      ['버려진 갱도', '갱차가 레일 위에 멈춘 채 녹슬었습니다. 벽에는 광부들이 하루를 세던 금이 끝없이 이어집니다.'],
      ['무너진 버팀목', '부러진 갱목 사이로 흙이 쏟아져 있습니다. 아래에서 곡괭이 소리가 들렸다가 멎습니다.'],
      ['흑철 광맥', '벽을 가로지르는 흑철 광맥이 횃불을 삼킵니다. 캐다 만 자리에 망치가 박혀 있습니다.'],
      ['끊긴 승강기', '승강기 줄이 끊겨 어둠 속으로 늘어져 있습니다. 줄 끝이 이따금 저 혼자 흔들립니다.'],
      ['너무 깊은 곳', '광부들이 마지막으로 뚫은 벽입니다. 그 너머의 돌은 사람이 깎은 것이 아닙니다.']
    ],
    chapel: [
      ['기운 회랑', '땅속으로 가라앉은 회랑이 비스듬히 기울어 있습니다. 색유리 조각이 발밑에서 바스락거립니다.'],
      ['고해소', '문이 닫힌 고해소가 줄지어 있습니다. 가까이 가면 안쪽에서 낮은 목소리가 이름을 묻습니다.'],
      ['침묵의 성가대', '돌의자에 앉은 이들이 모두 같은 쪽을 보고 있습니다. 노래책은 붉은 밤의 날짜에서 펼쳐져 있습니다.'],
      ['뒤집힌 종', '커다란 종이 뒤집힌 채 바닥에 박혀 있습니다. 안쪽에 고인 물에 하늘의 별이 비칩니다.'],
      ['가라앉은 제단', '제단 위의 왕관 자국만 먼지가 앉지 않았습니다. 세 지방의 문장이 모두 이곳을 향해 엎드려 있습니다.']
    ],
    ember: [
      ['식은 용암길', '굳은 용암이 물결 모양 그대로 길이 되었습니다. 신발 밑창이 천천히 무릅니다.'],
      ['바람구멍', '벽의 구멍마다 뜨거운 바람이 들고 납니다. 산이 숨을 쉬는 소리입니다.'],
      ['용의 모루', '집채만 한 모루에 발톱 자국이 깊습니다. 용의 비늘을 두드려 펴던 자리라고 전해집니다.'],
      ['불의 강', '붉은 강이 다리 아래로 흐릅니다. 다리를 받친 돌거인의 눈에 아직 불씨가 있습니다.'],
      ['첫 화덕', '돌숨 산지방의 모든 불이 처음 옮겨 온 화덕입니다. 꺼진 적이 없고, 오늘은 유난히 높이 탑니다.']
    ],
    rift: [
      ['갈라진 문턱', '공기가 유리처럼 금이 가 있습니다. 금 너머의 발소리가 이쪽보다 반 박자 빠릅니다.'],
      ['거꾸로 선 방', '촛불이 아래로 타고 재가 위로 쌓입니다. 천장에 찍힌 발자국은 방금 난 것입니다.'],
      ['이름 없는 감옥', '감방마다 빈 사슬이 팽팽합니다. 명패에는 아직 태어나지 않은 이들의 이름이 적혀 있습니다.'],
      ['붉은 눈의 벽', '벽에 박힌 눈들이 하나씩 떠집니다. 나르벨이 이 길로 바깥을 내다보았다고 합니다.'],
      ['심장의 고동', '잿빛 심장의 고동이 돌을 통해 손바닥에 닿습니다. 틈이 그 박자에 맞춰 넓어졌다 좁아집니다.']
    ]
  };
  const ev = (id, title, stat, checkLabel, action, text, win, lose) => ({
    id, title, stat, checkLabel, action, text,
    success: { text: win[0], xp: l => 10 + l * 2, ...win[1] },
    failure: { text: lose[0], xp: l => 3 + Math.floor(l / 2), ...lose[1] }
  });
  /* 종류마다 그곳에서만 겪는 일. 바탕이 되는 동굴·왕릉 사건에 더해 뽑는다. */
  const EVENTS = {
    sewer: [
      ev('sewer-wheel', '멈춘 물레', 'might', '물레 돌리기', '녹슨 물레를 힘껏 돌린다', '벽에 커다란 물레가 달려 있습니다. 돌리면 이 방의 물이 빠질 것 같지만, 손잡이가 녹으로 굳었습니다.', ['물이 빠지자 바닥에서 은화 주머니가 드러났습니다.', { gold: l => 6 + l }], ['손잡이가 부러지며 찬물을 뒤집어썼습니다.', { hpLoss: 0.05 }]),
      ev('sewer-float', '떠내려온 상자', 'agility', '상자 건지기', '물살을 읽어 상자를 낚아챈다', '물길을 따라 작은 상자가 떠내려옵니다. 몇 걸음 뒤면 쇠창살 너머로 사라집니다.', ['창살에 닿기 직전 상자를 끌어냈습니다. 안쪽은 마른 채였습니다.', { item: () => (Math.random() < 0.5 ? 'hpSmall' : 'mpSmall') }], ['미끄러져 물속에 처박혔고 상자는 그대로 흘러갔습니다.', { hpLoss: 0.04 }])
    ],
    roots: [
      ev('roots-song', '속삭이는 뿌리', 'wisdom', '뿌리의 말 듣기', '뿌리에 귀를 대고 듣는다', '굵은 뿌리에서 낮은 속삭임이 들립니다. 길을 일러 주는 말인지, 돌아가라는 말인지 분명하지 않습니다.', ['뿌리는 비를 기다린 햇수를 세고 있었습니다. 이마가 맑아졌습니다.', { healMp: 0.12 }], ['듣는 동안 잔뿌리가 발목을 감았습니다. 끊고 나오느라 진이 빠졌습니다.', { mpLoss: 0.06 }]),
      ev('roots-amber', '호박 속의 것', 'might', '수액 깨기', '굳은 수액을 깨뜨린다', '벽에 맺힌 커다란 호박 안에 꾸러미 하나가 갇혀 있습니다.', ['금을 따라 치자 호박이 갈라졌습니다. 꾸러미의 약초는 어제 딴 것 같습니다.', { item: 'wildHerbs', healHp: 0.05 }], ['튄 조각에 팔을 베였습니다.', { hpLoss: 0.05 }])
    ],
    mine: [
      ev('mine-cart', '멈춘 갱차', 'might', '갱차 밀기', '갱차를 밀어 레일 위에 올린다', '탈선한 갱차가 길을 막고 있습니다. 적재함에는 광석이 그대로 실려 있습니다.', ['갱차가 제자리를 찾았고, 쏟아진 광석 틈에서 은이 섞인 돌을 골라냈습니다.', { gold: l => 8 + l }], ['갱차가 기울며 어깨를 짓눌렀습니다.', { hpLoss: 0.07 }]),
      ev('mine-gas', '갱도의 가스', 'wisdom', '공기 읽기', '불꽃의 빛깔을 살피며 지난다', '횃불 끝이 푸르게 늘어납니다. 앞쪽 공기에 가스가 섞여 있습니다.', ['몸을 낮추고 바람이 드는 쪽을 찾아 지났습니다. 광부들의 표시가 옳았습니다.', { xp: l => 13 + l * 3 }], ['불꽃이 한 번 크게 일었습니다. 눈썹이 그을렸습니다.', { hpLoss: 0.06 }])
    ],
    chapel: [
      ev('chapel-confess', '묻는 목소리', 'intelligence', '고해에 답하기', '문 너머의 물음에 답한다', '닫힌 고해소 안쪽에서 목소리가 묻습니다. “그날 밤, 문을 연 것은 누구였습니까.”', ['책에서 읽은 세 이름을 모두 말하자 목소리가 잠잠해졌습니다. 문 아래로 봉투 하나가 나왔습니다.', { gold: l => 7 + l }], ['대답을 고르는 사이 목소리가 귓속으로 옮겨 왔습니다.', { mpLoss: 0.08 }]),
      ev('chapel-glass', '색유리 조각', 'luck', '조각 맞추기', '흩어진 색유리를 제자리에 놓아 본다', '깨진 창의 그림이 바닥에 흩어져 있습니다. 세 사람이 하나의 왕관을 든 그림 같습니다.', ['마지막 조각을 놓자 빛이 들지 않는 땅속에서 창이 한 번 밝아졌습니다.', { healHp: 0.1, healMp: 0.06 }], ['손을 베였습니다. 그림 속 얼굴 하나는 끝내 찾지 못했습니다.', { hpLoss: 0.03 }])
    ],
    ember: [
      ev('ember-bridge', '달아오른 다리', 'agility', '다리 건너기', '식은 돌만 골라 디딘다', '불의 강 위로 돌다리가 놓여 있습니다. 돌마다 달아오른 빛깔이 다릅니다.', ['검은 돌만 골라 디뎌 건너편의 쇠상자에 닿았습니다.', { gold: l => 9 + l }], ['한 걸음이 어긋나 신발이 눌어붙었습니다.', { hpLoss: 0.08 }]),
      ev('ember-anvil', '식지 않은 모루', 'might', '모루 두드리기', '모루를 세 번 두드린다', '모루 위에 벼리다 만 쇠가 아직 붉습니다. 망치는 어른 둘이 들 크기입니다.', ['셋째 망치질에 쇠가 맑게 울렸습니다. 팔에 더운 기운이 남았습니다.', { healHp: 0.12 }], ['망치가 손에서 튀어 발치를 찍었습니다.', { hpLoss: 0.06 }])
    ],
    rift: [
      ev('rift-mirror', '반 박자 빠른 나', 'wisdom', '거울 마주 보기', '금 너머의 나와 눈을 맞춘다', '갈라진 공기 너머에 내가 서 있습니다. 저쪽의 내가 먼저 손을 듭니다.', ['눈을 피하지 않자 저쪽의 내가 고개를 끄덕이고 물러났습니다.', { healMp: 0.15 }], ['먼저 눈을 돌린 것은 이쪽이었습니다. 무언가 조금 가벼워졌습니다.', { mpLoss: 0.1 }]),
      ev('rift-chain', '팽팽한 사슬', 'might', '사슬 끊기', '빈 사슬을 잡아당긴다', '아무것도 묶이지 않은 사슬이 팽팽하게 떨립니다. 반대쪽에서 누군가 당기고 있습니다.', ['사슬이 끊어지며 저쪽에서 비명이 났습니다. 끊긴 고리에서 은이 흘러나왔습니다.', { gold: l => 10 + l }], ['사슬이 손바닥을 태우고 틈 속으로 사라졌습니다.', { hpLoss: 0.07 }])
    ]
  };
  const typeOf = t => (TYPES[t] ? t : 'cave'),
    typeInfo = d => TYPES[typeOf(d?.type)];
  /* 그 레벨과 지형에 어울리는 던전 — 지형이 맞는 것을 먼저 고른다. */
  function pickType(level, terrain, rnd = Math.random) {
    const L = Math.max(1, Math.min(30, level || 1)),
      fit = Object.keys(TYPES).filter(k => L >= TYPES[k].levels[0] && L <= TYPES[k].levels[1]),
      near = fit.filter(k => TYPES[k].terrains.includes(terrain)),
      pool = near.length && rnd() < 0.7 ? near : fit;
    return pool[Math.floor(rnd() * pool.length)] || 'cave';
  }
  const floorsFor = level => (level < 7 ? 3 : level < 16 ? 4 : 5),
    roomsFor = (level, floor) => Math.min(11, (level < 7 ? 6 : level < 16 ? 7 : 8) + Math.floor((floor - 1) / 2));
  const DIRS = [[1, 0, '동쪽'], [0, 1, '남쪽'], [-1, 0, '서쪽'], [0, -1, '북쪽']];
  /* 한 층의 지도. lair면 우두머리의 방이, last가 아니면 내려가는 계단이 놓인다. */
  function makeFloor({ level = 1, floor = 1, last = false, lair = last }, rnd = Math.random) {
    const want = roomsFor(level, floor),
      pick = list => list[Math.floor(rnd() * list.length)],
      at = (x, y) => rooms.findIndex(r => r.x === x && r.y === y),
      rooms = [{ x: 0, y: Math.floor(rnd() * ROWS), links: [] }];
    /* 빈 칸으로 한 방씩 뻗는다. 막다른 길이 생기도록 이미 이웃이 많은 칸은 덜 고른다. */
    while (rooms.length < want) {
      const open = [];
      rooms.forEach((r, i) =>
        DIRS.forEach(([dx, dy]) => {
          const x = r.x + dx,
            y = r.y + dy;
          if (x < 0 || y < 0 || x >= COLS || y >= ROWS || at(x, y) >= 0) return;
          const crowd = DIRS.filter(([ax, ay]) => at(x + ax, y + ay) >= 0).length;
          for (let n = 0; n < (r.links.length < 3 ? 2 : 1) * (crowd === 1 ? 3 : 1); n++) open.push([i, x, y]);
        })
      );
      const [from, x, y] = pick(open),
        id = rooms.push({ x, y, links: [from] }) - 1;
      rooms[from].links.push(id);
    }
    /* 고리 하나 — 온 길을 되밟지 않아도 되는 곁길 */
    const loops = [];
    rooms.forEach((a, i) => rooms.forEach((b, j) => i < j && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1 && !a.links.includes(j) && loops.push([i, j])));
    if (loops.length && rnd() < 0.7) {
      const [i, j] = pick(loops);
      rooms[i].links.push(j);
      rooms[j].links.push(i);
    }
    const dist = rooms.map(() => Infinity);
    dist[0] = 0;
    for (const queue = [0]; queue.length; ) {
      const i = queue.shift();
      for (const j of rooms[i].links) if (dist[j] === Infinity) (dist[j] = dist[i] + 1), queue.push(j);
    }
    const rest = rooms.map((_, i) => i).slice(1).sort((a, b) => dist[b] - dist[a] || rooms[a].links.length - rooms[b].links.length);
    rooms[0].kind = 'entry';
    if (lair) rooms[rest.shift()].kind = 'lair';
    if (!last) rooms[rest.shift()].kind = 'stairs';
    /* 보물방은 막다른 방에만 — 잠겨 있으면 열쇠지기가 함께 놓인다. */
    const dead = rest.filter(i => rooms[i].links.length === 1 && dist[i] > 1);
    if (dead.length && floor > 1 && rnd() < 0.65) {
      const v = pick(dead);
      rooms[v].kind = 'vault';
      rest.splice(rest.indexOf(v), 1);
      const g = pick(rest);
      rooms[g].kind = 'monster';
      rooms[g].guard = true;
      rest.splice(rest.indexOf(g), 1);
    }
    const deck = ['monster', 'incident', rnd() < 0.45 ? 'spring' : 'chest', 'monster', 'trap', 'incident', 'chest', 'monster', 'incident'];
    while (rest.length) {
      const i = pick(rest);
      rest.splice(rest.indexOf(i), 1);
      rooms[i].kind = deck.shift() || 'incident';
    }
    rooms.forEach(r => ((r.seen = false), (r.done = false)));
    rooms[0].seen = rooms[0].done = true;
    return { cols: COLS, rows: ROWS, rooms, at: 0, prev: 0, key: false };
  }
  const roomNow = map => map.rooms[map.at],
    dirTo = (map, i) => {
      const a = roomNow(map),
        b = map.rooms[i];
      return DIRS.find(([dx, dy]) => a.x + dx === b.x && a.y + dy === b.y)?.[2] || '곁길';
    };
  const HINTS = {
    monster: '거친 숨소리와 발톱 긁는 소리가 난다', guard: '쇠붙이가 부딪는 소리와 함께 무거운 발소리가 오간다', incident: '희미한 빛이 문틈으로 새어 나온다', chest: '바닥에 끌린 상자 자국이 남아 있다',
    trap: '문턱의 돌이 유난히 반들거린다', spring: '맑은 물 떨어지는 소리가 들린다', vault: '자물쇠가 걸린 쇠문이다', stairs: '아래에서 찬 바람이 올라온다', lair: '돌문 너머에서 땅이 울린다'
  };
  const ROOM_NAMES = {
    entry: '들어온 곳', monster: '비워 낸 방', incident: '살펴본 방', chest: '빈 상자의 방', trap: '함정의 방', spring: '샘이 솟는 방', vault: '보물방', stairs: '내려가는 계단', lair: '우두머리의 방'
  };
  const hintOf = r => HINTS[r.guard ? 'guard' : r.kind] || '조용하다',
    nameOf = r => (r.kind === 'monster' && !r.done ? '괴물이 버티는 방' : ROOM_NAMES[r.kind] || '빈 방');
  /* ----- 양피지에 그린 지도 ----- */
  const CW = 100,
    CH = 72,
    wob = (i, k) => (((i * 37 + k * 17) % 11) - 5) * 0.7;
  function roomPath(shape, cx, cy, i) {
    const w = 29,
      h = 20;
    if (shape === 'blob') {
      const pts = Array.from({ length: 9 }, (_, k) => {
        const a = (k / 9) * Math.PI * 2;
        return [cx + Math.cos(a) * (w + wob(i, k) * 1.3), cy + Math.sin(a) * (h + wob(i, k + 3))];
      });
      return (
        pts.map((p, k) => {
          const q = pts[(k + 1) % 9];
          return `${k ? '' : `M${((pts[8][0] + p[0]) / 2).toFixed(1)} ${((pts[8][1] + p[1]) / 2).toFixed(1)}`}Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`;
        }).join('') + 'Z'
      );
    }
    const a = wob(i, 1) * 0.5,
      b = wob(i, 2) * 0.5;
    if (shape === 'arch') return `M${cx - w} ${cy + h + a}L${cx - w + b} ${cy - h * 0.35}Q${cx} ${cy - h * 1.7} ${cx + w} ${cy - h * 0.35 + a}L${cx + w + b} ${cy + h}Z`;
    return `M${cx - w + 5} ${cy - h + a}L${cx + w - 5} ${cy - h + b}L${cx + w} ${cy - h + 6}L${cx + w + b} ${cy + h - 6}L${cx + w - 6} ${cy + h + a}L${cx - w + 6} ${cy + h}L${cx - w + a} ${cy + h - 5}L${cx - w} ${cy - h + 5}Z`;
  }
  const ICONS = {
    entry: '<path d="M-8 9V-3a8 8 0 0 1 16 0V9M-3 9v-9h6v9"/>',
    monster: '<path d="M-9-7l4 5M9-7l-4 5M-7 1q7 7 14 0M-4 3l1.5 5M4 3L2.5 8"/>',
    guard: '<path d="M-10-8L6 8M10-8L-6 8M-9 5l5 5M9 5l-5 5"/>',
    incident: '<path d="M-4-5q0-5 4.5-5T5-5.500Q5-2 .5 0v3"/><circle cx=".5" cy="8" r="1.4" fill="currentColor"/>',
    chest: '<path d="M-10-2h20V8h-20zM-10-2q0-6 6-6h8q6 0 6 6M-1.500 0h3v4h-3z"/>',
    trap: '<path d="M-10 8L-6-6l4 14L2-6l4 14 4-14"/>',
    spring: '<path d="M0-10Q7 0 7 3.500A7 7 0 0 1-7 3.500Q-7 0 0-10z"/>',
    vault: '<path d="M-7-1H7V9H-7zM-4-1v-4a4 4 0 0 1 8 0v4M0 3v3"/>',
    stairs: '<path d="M-10-7h5v5h5v5h5v5h5"/>',
    lair: '<path d="M-8 0Q-9-10 0-10T8 0l-3 3v5h-10V3z"/><circle cx="-3.200" cy="-1.500" r="1.700"/><circle cx="3.200" cy="-1.500" r="1.700"/>',
    unknown: '<path d="M-4-5q0-5 4.500-5T5-5.500Q5-2 .5 0v3"/><circle cx=".5" cy="8" r="1.200" fill="currentColor"/>'
  };
  function mapHtml(d) {
    const map = d.map,
      t = typeInfo(d),
      near = new Set(roomNow(map).links),
      known = i => map.rooms[i].seen || map.rooms[i].links.some(j => map.rooms[j].seen),
      c = r => [r.x * CW + CW / 2, r.y * CH + CH / 2 + 2],
      halls = [],
      rooms = [];
    map.rooms.forEach((r, i) => {
      const [x, y] = c(r);
      for (const j of r.links) {
        if (j < i || !(map.rooms[i].seen || map.rooms[j].seen)) continue;
        const [x2, y2] = c(map.rooms[j]),
          bend = wob(i + j, 4) * 1.6;
        halls.push(`M${x} ${y}Q${(x + x2) / 2 + (y === y2 ? 0 : bend)} ${(y + y2) / 2 + (y === y2 ? bend : 0)} ${x2} ${y2}`);
      }
      if (!known(i)) return;
      const here = i === map.at,
        kind = r.seen ? (r.guard && !r.done ? 'guard' : r.kind) : r.kind === 'vault' || r.kind === 'lair' ? r.kind : 'unknown',
        label = r.seen ? nameOf(r) : r.kind === 'vault' ? '잠긴 방' : r.kind === 'lair' ? '돌문' : '아직 모르는 방';
      rooms.push(
        `<g class="dm-room${r.seen ? ' is-seen' : ''}${here ? ' is-here' : ''}${near.has(i) ? ' is-near' : ''}${r.done ? ' is-done' : ''}" data-room="${i}"${near.has(i) ? ' role="button" tabindex="0"' : ''}><title>${label}</title><path class="dm-shape" d="${roomPath(t.shape, x, y, i)}"/><g class="dm-icon" transform="translate(${x} ${y - 1})">${ICONS[kind] || ''}</g>${here ? `<path class="dm-me" d="M${x} ${y - 21}l-7-12a8 8 0 1 1 14 0z"/>` : ''}</g>`
      );
    });
    return `<div class="dungeon-map" style="--dm-ink:${t.ink}" data-type="${typeOf(d.type)}"><div class="dungeon-map-head"><strong>${t.name} · 지하 ${d.floor}층</strong><span>가 본 방 ${map.rooms.filter(r => r.seen).length} / ${map.rooms.length}${map.key ? ' · 열쇠를 지녔다' : ''}</span></div><svg viewBox="0 0 ${COLS * CW} ${ROWS * CH + 4}" role="img" aria-label="${t.name} 지하 ${d.floor}층 지도"><g class="dm-halls"><path class="dm-hall-ink" d="${halls.join('')}"/><path class="dm-hall-floor" d="${halls.join('')}"/></g>${rooms.join('')}</svg></div>`;
  }
  window.CROWN_DUNGEONS = { TYPES, FLOORS, EVENTS, DIRS, typeOf, typeInfo, pickType, floorsFor, roomsFor, makeFloor, roomNow, dirTo, hintOf, nameOf, mapHtml };
})();
