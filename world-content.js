/* 크라운 오브 애쉬의 절차 생성 세계: 지명, 마을, 지역, 몬스터, 장비.
 * 모든 이름과 수치는 안정적인 어휘 목록과 공식에서 결정적으로 만들어진다(같은 코드 = 같은 세계).
 * - 지명: 마을·지역·필드 이름은 서로 겹치지 않는다(생성기가 사용한 이름을 기록한다).
 * - 아이템: 아이템 레벨(1~50) 하나에서 이름의 소재 단계·능력치·요구 레벨·가격이 정해진다. */
(() => {
  // ===== 0.5.28 — 단일 왕국 '세이룬 왕국' 아래 세 지방(province) =====
  //   하나의 왕관(엘데란 3세, 왕도 세이룬 왕도) 아래 세 지방: river(강 지방) · leaf(은잎 숲지방) · stone(돌숨 산지방).
  //   기존 kingdom id 3개를 지방 id로 그대로 재사용해 옛 세이브·CSS(pm-river/leaf/stone)를 안전하게 잇는다.
  const kingdom = { id: 'seirun', name: '세이룬 왕국', ruler: '엘데란 3세', capital: '세이룬 왕도' };
  const kingdoms = [
    {
      id: 'river',
      name: '강 지방',
      kingdomId: 'seirun',
      kingdomName: '세이룬 왕국',
      ruler: '엘데란 3세',
      capital: '세이룬 왕도',
      capitalKind: '왕도',
      biome: '강·평원',
      root: '강물·왕도·갈대'
    },
    {
      id: 'leaf',
      name: '은잎 숲지방',
      kingdomId: 'seirun',
      kingdomName: '세이룬 왕국',
      ruler: '지방 대표 아엘리온',
      capital: '아르실라',
      capitalKind: '지방 성소',
      biome: '숲·구릉',
      root: '은잎·달빛·이끼'
    },
    {
      id: 'stone',
      name: '돌숨 산지방',
      kingdomId: 'seirun',
      kingdomName: '세이룬 왕국',
      ruler: '지방 대표 브로간',
      capital: '돌심장 성도',
      capitalKind: '지방 성소',
      biome: '산·화산',
      root: '돌숨·철맥·화덕'
    }
  ];

  const usedNames = new Set();
  const unique = name => {
    if (usedNames.has(name)) return false;
    usedNames.add(name);
    return true;
  };
  // ===== 24마을 · 23구간 · 구간당 길목 4곳 =====
  //   id 는 옛 세이브가 가리키는 이름표라 순서와 상관없이 바꾸지 않는다(새 마을은 v-16부터). 순서는 이 표의 줄 순서다.
  //   village.level 은 이 표 하나가 유일한 근거다. 지도 툴팁·도착 마을 레벨·필드 레벨(fieldLevel)이
  //   모두 이 표에서 파생되어 서로 100% 일치한다(옛 왕국마다 1→30으로 리셋되던 모순 해소).
  const ROUTE_TOWNS = [
    { id: 'v-0', name: '강물나루', province: 'river', kind: '변경 마을', frontier: true, level: 1, description: '세이룬 왕국 강 지방의 나루. 낯선 순례자가 이 나루터에서 첫 발을 떼고, 뱃사공들이 강 너머 소문을 실어 나른다.' },
    { id: 'v-1', name: '초안여울', province: 'river', kind: '마을', level: 3, description: '강 지방 초입의 여울가 마을. 물살이 잦아드는 자리에 집들이 모여 섰다.' },
    { id: 'v-16', name: '풍차마루', province: 'river', kind: '마을', level: 4, description: '강바람이 쉬지 않는 언덕 마을. 세 지방의 밀이 이곳 풍차에서 가루가 되고, 날개 도는 소리로 날씨를 점친다.' },
    { id: 'v-2', name: '메벤포구', province: 'river', kind: '마을', level: 5, description: '강 지방의 큰 포구. 왕도로 실려 가는 곡식과 소금이 이곳에 먼저 내린다.' },
    { id: 'v-3', name: '세이룬 왕도', province: 'river', capital: true, kind: '왕도', level: 6, description: '엘데란 3세의 왕관이 자리한 세이룬 왕국의 수도. 세 지방의 길이 모두 이 왕도 앞에서 시작된다.' },
    { id: 'v-4', name: '은잎숲', province: 'leaf', kind: '마을', level: 7, description: '은잎 숲지방의 첫 마을. 달빛이 스며든 나무들이 지붕처럼 길을 덮는다.' },
    { id: 'v-17', name: '이슬골', province: 'leaf', kind: '마을', level: 8, description: '새벽마다 잎끝의 이슬을 받아 모으는 골짜기 마을. 유리 병 부딪는 소리가 숲의 아침을 연다.' },
    { id: 'v-5', name: '마로스잎터', province: 'leaf', kind: '마을', level: 9, description: '은잎 숲지방 깊은 곳의 잎터 마을. 사냥꾼과 약초지기가 오가는 작은 쉼터다.' },
    { id: 'v-18', name: '옹이마루', province: 'leaf', kind: '마을', level: 10, description: '천 년 묵은 고목의 옹이마다 집을 들인 마을. 나무를 베지 않고 깎아 쓰는 목각장이들이 산다.' },
    { id: 'v-6', name: '아르실라', province: 'leaf', capital: true, kind: '지방 성소', level: 11, description: '은잎 숲지방의 지방 성소. 사원 아래 뿌리 깊은 곳에 옛 봉인의 흔적이 잠들어 있다.' },
    { id: 'v-7', name: '카칸뜰', province: 'leaf', kind: '마을', level: 12, description: '은잎 숲지방이 끝나는 뜰 마을. 늪지의 안개가 숲의 끝자락에 걸려든다.' },
    { id: 'v-8', name: '데벤울', province: 'leaf', kind: '마을', level: 13, description: '옛 유적을 등에 진 숲지방의 마을. 울타리 너머로 무너진 돌문이 보인다.' },
    { id: 'v-19', name: '묵은종터', province: 'leaf', kind: '마을', level: 15, description: '부서진 수도원의 종탑에 기대어 선 마을. 종은 오래전에 떨어졌지만, 사람들은 아직 종 치던 시각에 맞춰 문을 닫는다.' },
    { id: 'v-9', name: '옛 왕도 드라고니아', province: 'river', kind: '폐허', level: 16, ruin: true, description: '칼루소스의 옛 왕도가 폐허로 남은 땅. 지방의 경계가 맞닿는 자리에 무너진 성벽이 길을 가른다.' },
    { id: 'v-10', name: '돌심장 성도', province: 'stone', capital: true, kind: '지방 성소', level: 18, description: '돌숨 산지방의 지방 성소. 화덕의 불이 꺼지지 않는 성도이며, 지방 대표 브로간의 자리가 있다.' },
    { id: 'v-11', name: '포탄굴뚝', province: 'stone', kind: '마을', level: 19, description: '돌숨 산지방의 굴뚝 마을. 화덕 연기가 골짜기마다 길잡이처럼 떠 있다.' },
    { id: 'v-20', name: '무쇠다리', province: 'stone', kind: '마을', level: 20, description: '불구덩이 협곡에 걸린 무쇠 다리 양 끝에 선 마을. 다리지기가 통행세 대신 쇠붙이를 받는다.' },
    { id: 'v-12', name: '부빈광산촌', province: 'stone', kind: '마을', level: 21, description: '산맥 깊은 곳의 광산촌. 광부들의 등불이 갱도 입구에서 깜박인다.' },
    { id: 'v-21', name: '서리목', province: 'stone', kind: '마을', level: 22, description: '화산재와 첫눈이 함께 내리는 길목 마을. 처마마다 말린 가죽과 고드름이 나란히 걸려 있다.' },
    { id: 'v-13', name: '리온봉', province: 'stone', kind: '마을', level: 24, description: '바람이 거센 돌숨 산지방의 봉우리 마을. 용암의 열기가 바람에 섞여 불어온다.' },
    { id: 'v-22', name: '검은모래터', province: 'stone', kind: '마을', level: 26, description: '용암이 식어 부서진 검은 모래밭의 마을. 모래를 녹여 유리를 굽는 가마가 밤새 붉다.' },
    { id: 'v-14', name: '무로스재', province: 'stone', kind: '마을', level: 27, description: '신들의 무덤으로 넘어가는 마지막 고개 마을. 재의 냄새가 옷깃에 배어 든다.' },
    { id: 'v-23', name: '등불터', province: 'stone', kind: '마을', level: 28, description: '신들의 무덤을 지켜보는 순례자들의 야영지에서 자라난 마을. 돌아오지 않은 이의 등불도 끄지 않는다.' },
    { id: 'v-15', name: '용화염 문·신들의 무덤 관문', province: 'stone', kind: '관문', level: 30, gate: true, description: '용화염 문과 신들의 무덤으로 이어지는 마지막 관문. 태초의 산 정상에서 잿빛 심장의 고동이 들려온다.' }
  ];
  const villages = ROUTE_TOWNS.map((t, i) => {
    const p = kingdoms.find(k => k.id === t.province) || kingdoms[0];
    unique(t.name);
    return {
      id: t.id,
      name: t.name,
      kingdom: p.id,
      kingdomName: p.name,
      kingdomFull: p.kingdomName,
      ruler: p.ruler,
      kind: t.kind,
      capital: Boolean(t.capital),
      capitalKind: t.capital ? p.capitalKind : null,
      sanctuary: t.capital ? p.capitalKind === '지방 성소' : false,
      frontier: Boolean(t.frontier),
      ruin: Boolean(t.ruin),
      gate: Boolean(t.gate),
      routeIndex: i,
      mapIndex: i,
      level: t.level,
      description: t.description
    };
  });
  /* ===== 갈래길 =====
   * 마을은 이웃한 것끼리 묶여 있고, 묶음 안에서는 어느 마을부터 들를지 길손이 고른다.
   * 한 묶음의 마을을 모두 들러야 다음 묶음으로 넘어가므로, 마지막 관문에 서기 전에 스물네 마을을 빠짐없이 거친다.
   * 숫자는 ROUTE_TOWNS의 줄 순서다. 어느 순서로 가든 i번 마을로 가는 길목은 ROUTE_LEGS[i - 1]을 쓴다. */
  const ROUTE_GROUPS = [[0], [1, 2], [3, 4], [5, 6, 7], [8, 9], [10, 11, 12], [13], [14, 15], [16, 17, 18], [19, 20], [21, 22], [23]];
  const ROUTE_LEVELS = villages.map(v => v.level);
  function routeTownLevel(i) {
    const idx = Math.max(0, Math.min(ROUTE_LEVELS.length - 1, Math.round(Number(i) || 0)));
    return ROUTE_LEVELS[idx];
  }
  /* 0.9.16 — 레벨 6 마을(세이룬 왕도) 이후 구간: 마을 사이 길목을 4곳 → 5곳으로 늘리고 괴물 레벨을 +4 올린다.
   *   · 레벨 6 마을을 떠나는 구간(leg 4 = 왕도 → 은잎숲)부터 길목 5곳.
   *   · 그 뒤 구간의 길목 레벨 = 마을 레벨 보간값 + 4 (30 상한). 마을 레벨 표(routeTownLevel)는 그대로다. */
  const FIELD_LEVEL_SHIFT = 4;
  const FIELD_SHIFT_FROM_LEG = 4;
  const LATE_FIELDS_PER_LEG = 5;
  function routeLegFieldCount(legIdx) {
    const i = Math.max(0, Math.min(ROUTE_LEGS.length - 1, Math.round(Number(legIdx) || 0)));
    return i >= FIELD_SHIFT_FROM_LEG ? LATE_FIELDS_PER_LEG : FIELDS_PER_LEG;
  }
  // 노선의 두 마을 사이(구간)에서 필드 단계별 권장 레벨 — 마을 레벨 사이를 선형 보간한다(끝 필드 = 도착 마을 레벨).
  function routeFieldLevel(fromIdx, toIdx, stage = 0, fieldTarget = null) {
    const a = routeTownLevel(fromIdx),
      b = routeTownLevel(toIdx),
      target = Math.max(1, Number(fieldTarget) || routeLegFieldCount(fromIdx)),
      ratio = Math.max(0, Math.min(1, ((Number(stage) || 0) + 1) / target));
    let level = Math.round(a + (b - a) * ratio);
    if (Math.round(Number(fromIdx) || 0) >= FIELD_SHIFT_FROM_LEG) level += FIELD_LEVEL_SHIFT;
    return Math.max(1, Math.min(30, level));
  }
  // ===== 24마을·23구간·92개 고정 테마 길목 =====
  //   마을과 마을 사이 23구간마다 4곳씩 고정된 길목을 둔다.
  //   각 길목은 [이름, 지형, 지형분류]이며, 4막(강 지방 → 은잎 숲지방 → 유적·왕릉 → 돌숨 산지방·용화염 문)의
  //   테마와 권장 레벨이 땅에 붙어 있다. 같은 여정이면 누구나 같은 길을 걸는다.
  const ROUTE_LEGS = [
    // 1막 · 잿빛 변경지 (강 지방) — 강물나루(1) → 초안여울(3)
    [['강물나루 어귀', '나루', 'water'], ['안개 낀 갈대밭', '갈대밭', 'water'], ['바람 부는 보리밭', '보리밭', 'plain'], ['돌다리 여울', '여울', 'water']],
    // 초안여울(3) → 풍차마루(4)
    [['버드나무 나루터', '나루터', 'water'], ['초안의 들길', '들길', 'plain'], ['메마른 자작숲', '자작숲', 'forest'], ['풍차 언덕 길', '언덕', 'hill']],
    // 풍차마루(4) → 메벤포구(5)
    [['빈 수레길', '수레길', 'road'], ['무너진 방앗간 터', '방앗간 터', 'ruin'], ['까마귀 앉은 허수아비 밭', '밭', 'plain'], ['은빛 물안개 강가', '물가', 'water']],
    // 메벤포구(5) → 세이룬 왕도(6)
    [['소금 창고 앞 포구길', '포구', 'water'], ['황금 밀밭 평원', '평원', 'plain'], ['낡은 석교', '석교', 'water'], ['왕도 외곽 장터터', '장터 터', 'ruin']],
    // 세이룬 왕도(6) → 은잎숲(7)
    [['왕도 성벽 아래 길', '성벽길', 'road'], ['녹음이 스며드는 숲길', '숲길', 'forest'], ['이끼 낀 구릉', '구릉', 'hill'], ['은잎숲 입구', '숲 입구', 'forest'], ['은잎숲 외곽 이정표', '숲길', 'forest']],
    // 2막 · 숲과 늪의 경계 (은잎 숲지방) — 은잎숲(7) → 이슬골(8)
    [['큰키나무 군락', '큰키나무 군락', 'forest'], ['달빛 연못', '연못', 'water'], ['잎새 터널', '잎새 터널', 'forest'], ['새벽 이슬 숲길', '숲길', 'forest'], ['이슬 맺힌 버들숲', '숲', 'forest']],
    // 이슬골(8) → 마로스잎터(9)
    [['거미줄 걸린 덤불길', '덤불길', 'forest'], ['숲 가장자리 갈림길', '갈림길', 'forest'], ['사슴 뿔 언덕', '언덕', 'hill'], ['마로스 늪가 숲', '늪가 숲', 'marsh'], ['안개 낀 늪가 오솔길', '오솔길', 'marsh']],
    // 마로스잎터(9) → 옹이마루(10)
    [['안개 늪', '늪', 'marsh'], ['뿌리 얽힌 고목길', '고목길', 'forest'], ['쓰러진 거목 다리', '계곡', 'ravine'], ['속 빈 나무 굴', '나무 굴', 'cave'], ['이끼 덮인 늪 나무다리', '나무다리', 'marsh']],
    // 옹이마루(10) → 아르실라(11)
    [['숨겨진 샘터', '샘터', 'water'], ['속삭이는 숲', '숲', 'forest'], ['돌이 된 나무 군락', '돌숲', 'rock'], ['아르실라 옛 사원터', '사원 터', 'ruin'], ['사원 뒤편 돌계단 길', '돌계단', 'ruin']],
    // 아르실라(11) → 카칸뜰(12)
    [['사원 아래 뿌리굴 입구', '뿌리굴', 'cave'], ['버섯 구름 숲', '숲', 'forest'], ['카칸 못', '못', 'water'], ['끝자락 안개 늪', '늪', 'marsh'], ['뿌리 위로 난 숲그늘', '숲', 'forest']],
    // 카칸뜰(12) → 데벤울(13)
    [['수몰된 논길', '논길', 'marsh'], ['버려진 봉분 터', '봉분 터', 'graveyard'], ['무너진 돌문 숲', '숲', 'forest'], ['잊힌 돌길', '돌길', 'ruin'], ['안개 낀 논두렁 길', '논두렁', 'marsh']],
    // 3막 · 유적과 왕릉 — 데벤울(13) → 묵은종터(15)
    [['데벤 늪지 갈대', '갈대밭', 'marsh'], ['이름 지워진 비석길', '비석길', 'graveyard'], ['떨어진 종이 누운 골짜기', '골짜기', 'ravine'], ['부서진 수도원 터', '수도원 터', 'ruin'], ['종소리 그친 언덕길', '언덕', 'hill']],
    // 묵은종터(15) → 옛 왕도 드라고니아(16)
    [['허물어진 시장 터', '시장 터', 'ruin'], ['드라고니아 성벽 밖', '성벽길', 'road'], ['옛 왕도 공동묘지', '공동묘지', 'graveyard'], ['잿빛 돌산 길', '돌산', 'rock'], ['옛 왕도 외곽 성벽터', '성벽 터', 'ruin']],
    // 옛 왕도 드라고니아(16) → 돌심장 성도(18)
    [['왕릉 입구', '왕릉', 'crypt'], ['납골당 회랑', '납골당', 'crypt'], ['돌숨 산길 초입', '산길', 'mountain'], ['철맥 바위 고개', '바위 고개', 'rock'], ['왕릉 앞 잿빛 계단', '계단', 'crypt']],
    // 돌심장 성도(18) → 포탄굴뚝(19)
    [['화덕 골짜기', '골짜기', 'hill'], ['포탄 광산 폐갱', '광산', 'mine'], ['검은 돌산 능선', '돌산', 'rock'], ['불티 나는 화덕길', '화덕길', 'road'], ['화덕 연기 오르는 고개', '고개', 'rock']],
    // 포탄굴뚝(19) → 무쇠다리(20)
    [['식은 쇳물 도랑', '도랑', 'ravine'], ['버려진 망루 터', '망루 터', 'ruin'], ['지하 수로 입구', '지하 수로', 'underground'], ['불구덩이 협곡', '협곡', 'ravine'], ['쇳물 식은 바위 협곡', '협곡', 'ravine']],
    // 무쇠다리(20) → 부빈광산촌(21)
    [['용암 대지 가장자리', '용암 지대', 'volcano'], ['붉은 바위산', '돌산', 'rock'], ['재 내리는 산길', '산길', 'mountain'], ['부빈 광산 갱도 앞', '광산', 'mine'], ['용암 열기 어린 절벽길', '절벽길', 'volcano']],
    // 4막 · 용화염 문과 신들의 무덤 (돌숨 산지방) — 부빈광산촌(21) → 서리목(22)
    [['잿빛 안개 광산', '광산', 'mine'], ['화산재 협곡', '협곡', 'ravine'], ['얼음 맺힌 돌계단', '산길', 'mountain'], ['첫눈 내린 설산 길', '설산', 'snow'], ['안개 낀 얼음 호수', '호수', 'snow']],
    // 서리목(22) → 리온봉(24)
    [['얼어붙은 폭포', '설산', 'snow'], ['눈 덮인 사냥꾼 묘지', '공동묘지', 'graveyard'], ['김 오르는 온천 골짜기', '골짜기', 'ravine'], ['리온 화산 능선', '화산', 'volcano'], ['화산재 덮인 참나무 숲', '숲', 'volcano']],
    // 리온봉(24) → 검은모래터(26)
    [['눈보라 설산 고개', '설산', 'snow'], ['바람 부는 돌산 정상', '돌산', 'rock'], ['용암 동굴 입구', '동굴', 'cave'], ['식은 용암 벌판', '용암 지대', 'volcano'], ['설산 능선 바람 고개', '고개', 'snow']],
    // 검은모래터(26) → 무로스재(27)
    [['잿빛 사막 황무지', '사막', 'desert'], ['모래에 묻힌 석상길', '석상길', 'desert'], ['무너진 고대 유적', '유적', 'ruin'], ['재바람 부는 고개', '고개', 'mountain'], ['재빛 모래 언덕', '모래 언덕', 'desert']],
    // 무로스재(27) → 등불터(28)
    [['재의 사원 터', '사원 터', 'ruin'], ['봉인 동굴', '동굴', 'cave'], ['순례자의 돌무덤 길', '돌무덤', 'graveyard'], ['꺼진 등불의 비탈', '비탈', 'mountain'], ['등불 꺼진 순례길', '순례길', 'graveyard']],
    // 등불터(28) → 용화염 문·신들의 무덤 관문(30)
    [['용화염 문 앞 화산길', '화산', 'volcano'], ['용의 뼈 골짜기', '골짜기', 'ravine'], ['신들의 무덤 설산 잔도', '설산', 'snow'], ['잿빛 심장 앞 용암 틈', '화산', 'volcano'], ['신들의 무덤 앞 잿빛 계곡', '계곡', 'volcano']]
  ];
  const FIELDS_PER_LEG = 4;
  const FIELD_BIOME_BY_CLASS = {
    water: '강·물가', marsh: '늪·습지', forest: '숲·구릉', plain: '평원·들판', hill: '언덕·구릉', mountain: '산·고개',
    ravine: '협곡·계곡', road: '길·도로', ruin: '유적·폐허', desert: '황무지·모래', rock: '돌산·바위산', snow: '설산·한랭',
    volcano: '화산·재의 땅', cave: '동굴', mine: '광산·폐광', underground: '지하·수로', crypt: '왕릉·납골당', graveyard: '공동묘지'
  };
  const regions = [];
  const placeNames = { river: [], leaf: [], stone: [] };
  const REGION_BASE = [];
  {
    let seq = 0;
    ROUTE_LEGS.forEach((leg, legIdx) => {
      REGION_BASE[legIdx] = seq;
      seq += leg.length;
    });
  }
  ROUTE_LEGS.forEach((leg, legIdx) => {
    const from = ROUTE_TOWNS[legIdx],
      to = ROUTE_TOWNS[Math.min(ROUTE_TOWNS.length - 1, legIdx + 1)],
      k = kingdoms.find(x => x.id === from.province) || kingdoms[0];
    leg.forEach(([name, terrain, terrainClass], stage) => {
      const count = leg.length,
        idx = REGION_BASE[legIdx] + stage,
        level = routeFieldLevel(legIdx, Math.min(ROUTE_TOWNS.length - 1, legIdx + 1), stage, count);
      unique(name);
      regions.push({
        id: `r-${idx}`,
        name,
        terrain,
        terrainClass,
        kingdom: k.id,
        kingdomName: k.name,
        kind: '필드',
        biome: FIELD_BIOME_BY_CLASS[terrainClass] || k.biome,
        level,
        legIndex: legIdx,
        stage,
        fromTown: from.name,
        toTown: to.name,
        description: `${josa(name, '은/는')} ${from.name}에서 ${to.name}으로 이어지는 ${k.name}의 길목. ${FIELD_BIOME_BY_CLASS[terrainClass] || k.biome} 지대가 이어진다.`
      });
      placeNames[k.id].push({ name, terrain, terrainClass });
    });
  });
  function routeLegFields(townIndex) {
    const legIdx = Math.max(0, Math.min(ROUTE_LEGS.length - 1, Math.round(Number(townIndex) || 0))),
      leg = ROUTE_LEGS[legIdx];
    return leg.map(([name, terrain, terrainClass], stage) => {
      const idx = REGION_BASE[legIdx] + stage,
        level = routeFieldLevel(legIdx, Math.min(ROUTE_TOWNS.length - 1, legIdx + 1), stage, leg.length);
      return { ...regions[idx], stage, legIndex: legIdx, level, terrain, terrainClass };
    });
  }
  /* 0.9.16 — 그 마을을 둘러싼 길목(들어오는 길·떠나는 길)의 괴물 레벨 중 가장 높은 값.
   * 무기점 진열 등급이 '주변 괴물 레벨'을 따르도록 하는 기준이다. */
  function townMonsterLevel(townIndex) {
    const i = Math.max(0, Math.min(villages.length - 1, Math.round(Number(townIndex) || 0))),
      levels = [];
    if (i < ROUTE_LEGS.length) levels.push(...routeLegFields(i).map(f => f.level));
    if (i > 0) levels.push(...routeLegFields(i - 1).map(f => f.level));
    return levels.length ? Math.max(...levels) : villages[i].level;
  }
  // ===== 0.5.24 — 1~4막(지역 막) 권장 레벨 · 보스 관문 · 돌파 보상 =====
  //   막은 지역·필드의 권장 레벨대로 나눈다: 1막 변경지 Lv1~6 → 2막 숲/늪 Lv7~12 → 3막 유적/왕릉 Lv13~19 → 4막 용화염 문/신들의 무덤 Lv20~30.
  //   각 막의 '보스 관문'은 막 상한 레벨의 수호자이며, 돌파하면 배지(✓)와 보상(은화·경험치)을 준다.
  //   4개 관문을 모두 돌파하면 결전 보상이 한 번 더 주어진다. (관문은 진행을 막지 않는다 — 도전은 선택)
  const WORLD_ACTS = [
    {
      id: 1,
      short: '1막',
      name: '제1막 · 잿빛 변경지',
      label: '변경지',
      minLevel: 1,
      maxLevel: 6,
      levelLabel: 'Lv 1~6',
      biomesLabel: '변경지 · 길 · 평원',
      gate: { id: 'actGate1', level: 6, name: '변경지의 약탈왕', species: '광폭한 산적', category: '인간형', blurb: '변경지 길목을 장악한 산적 무리의 우두머리' },
      reward: { gold: 70, xp: 45 }
    },
    {
      id: 2,
      short: '2막',
      name: '제2막 · 숲과 늪의 경계',
      label: '숲·늪',
      minLevel: 7,
      maxLevel: 12,
      levelLabel: 'Lv 7~12',
      biomesLabel: '숲 · 늪 · 물가',
      gate: { id: 'actGate2', level: 12, name: '늪의 비늘 군주', species: '고대의 바실리스크', category: '용족', blurb: '안개 늪의 주인으로 군림하는 비늘의 고룡' },
      reward: { gold: 150, xp: 110 }
    },
    {
      id: 3,
      short: '3막',
      name: '제3막 · 유적과 왕릉',
      label: '유적·왕릉',
      minLevel: 13,
      maxLevel: 19,
      levelLabel: 'Lv 13~19',
      biomesLabel: '유적 · 왕릉 · 묘지',
      gate: { id: 'actGate3', level: 19, name: '왕릉의 타락 대악마', species: '타락한 대악마', category: '악마형', blurb: '봉인의 틈을 따라 왕릉 깊은 곳까지 기어 든 대악마' },
      reward: { gold: 300, xp: 240 }
    },
    {
      id: 4,
      short: '4막',
      name: '제4막 · 용화염 문과 신들의 무덤',
      label: '용화염 문·신들의 무덤',
      minLevel: 20,
      maxLevel: 30,
      levelLabel: 'Lv 20~30',
      biomesLabel: '화산 · 설산 · 고대 유적',
      gate: { id: 'actGate4', level: 28, name: '모데우스의 잔영', species: '고대의 드래곤', category: '용족', blurb: '타락한 왕 모데우스의 뒤틀린 잔영이 용화염 문 앞에 서 있다' },
      reward: { gold: 600, xp: 450 }
    }
  ];
  const ACT_FINAL_REWARD = { gold: 500, xp: 300 };
  function actForLevel(level) {
    const L = Math.max(1, Math.min(30, Math.round(Number(level) || 1)));
    return WORLD_ACTS.find(a => L >= a.minLevel && L <= a.maxLevel) || WORLD_ACTS[WORLD_ACTS.length - 1];
  }
  // ===== 몬스터 4단계 티어 · 4단계 등급(일반/강화/정예/보스) =====
  // 0.5.0 — 사용자가 직접 정리한 고정 이름 59종을 티어별로 배치한다. (0.4.7까지의 [접두사]+[종] 절차 조합은 없앤다.)
  //   티어(레벨 구간): 1티어 Lv.1~4 / 2티어 Lv.5~8 / 3티어 Lv.9~12 / 4티어 Lv.13~30 (진짜 용 외관은 Lv.24+ 최종장)
  //   등급(이름 접두사 기반 4단계, 0.5.18): 일반 · 강화 · 정예 · 보스 — 능력치·보상 가중치는 game.js의 MONSTER_GRADE_WEIGHTS 하나로 정한다.
  //   → 320개 개체(bestiary-001~320)는 이 104종을 레벨·지역에 맞춰 배치한 것이며, 같은 종이 여러 지역에 출현한다.
  const MONSTER_TIERS = {
    1: {
      tier: 1,
      title: '1티어 · 초반',
      minLevel: 1,
      maxLevel: 4,
      stage: 'early',
      stageLabel: '초반 · 변경지와 강 지방 초입'
    },
    2: {
      tier: 2,
      title: '2티어 · 중반',
      minLevel: 5,
      maxLevel: 8,
      stage: 'mid',
      stageLabel: '중반 · 깊은 숲·늪·산맥·마을 외곽'
    },
    3: {
      tier: 3,
      title: '3티어 · 중후반',
      minLevel: 9,
      maxLevel: 12,
      stage: 'late',
      stageLabel: '중후반 · 고대 유적·왕릉·지방 성소 주변'
    },
    4: {
      tier: 4,
      title: '4티어 · 재앙',
      minLevel: 13,
      maxLevel: 30,
      stage: 'endgame',
      stageLabel: '후반 · 용화염 문·신들의 무덤 (드래곤은 Lv.24+)'
    }
  };
  // 0.5.18 — 몬스터 등급을 일반·강화·정예·보스 4단계로 통일했다. 능력치·보상 가중치는 game.js의 단일 상수 표
  //   MONSTER_GRADE_WEIGHTS에서만 정하고, 여기 MONSTER_GRADE_INFO는 그 표를 등급별로 펼친 파생 표다.
  const MONSTER_GRADE_INFO = Object.fromEntries(
    MONSTER_GRADE_ORDER.map(label => {
      const w = MONSTER_GRADE_WEIGHTS[label];
      return [
        label,
        {
          key: w.key,
          rank: w.rank,
          mult: { hp: w.hp, attack: w.attack, defense: w.defense, xp: w.xp, gold: w.gold },
          dropRate: w.dropRate,
          bump: w.bump,
          special: Boolean(w.special),
          bossReward: Boolean(w.bossReward),
          desc: w.desc
        }
      ];
    })
  );
  // 0.5.17 — 지형별 몬스터 생태(biome) 태그: 필드 지형 분류(terrainClass)·던전에 따라 어울리는 몬스터를 우선 추첨한다.
  //   지형 분류 18종: water 물가·강가 / marsh 늪지·습지 / forest 숲·산림 / plain 평원·초원 / hill 언덕·구릉
  //   mountain 산·고산 / ravine 협곡·계곡 / road 길·도로 / ruin 유적·폐허 / desert 사막·황무지 / rock 돌산·바위산
  //   snow 설산·한랭 / volcano 화산·재의 땅 / cave 동굴 / mine 광산·폐광 / underground 지하·수로 / crypt 왕릉·납골당 / graveyard 공동묘지
  const BIOME_LABELS = {
    water: '물가·강가',
    marsh: '늪지·습지',
    forest: '숲·산림',
    plain: '평원·초원',
    hill: '언덕·구릉',
    mountain: '산·고산',
    ravine: '협곡·계곡',
    road: '길·도로',
    ruin: '유적·폐허',
    desert: '사막·황무지',
    rock: '돌산·바위산',
    snow: '설산·한랭',
    volcano: '화산·재의 땅',
    cave: '동굴',
    mine: '광산·폐광',
    underground: '지하·수로',
    crypt: '왕릉·납골당',
    graveyard: '공동묘지'
  };
  const BIOME_KEYS = Object.keys(BIOME_LABELS);
  // 고정 몬스터 로스터 104종(0.5.0 사용자 정리 59종 + 0.5.17 신규 33종 + 0.5.24 신규 12종): [이름, 티어, 등급, 레벨, 분류, [서식 지형(biomes)]]
  //   티어별: 1티어 21종 · 2티어 22종 · 3티어 25종 · 4티어 36종
  const MONSTER_ROSTER = [
    // 1티어 · 초반 (Lv.1~4) — 기존 16종 + 0.5.17 신규 5종(물가·늪·사막 저티어 생태)
    ['굶주린 고블린', 1, '일반', 1, '고블린형', ['forest', 'road', 'ruin', 'hill', 'plain']],
    ['사나운 늑대', 1, '일반', 1, '동물형', ['forest', 'snow', 'hill', 'mountain', 'plain', 'ravine']],
    ['야생 멧돼지', 1, '일반', 1, '동물형', ['forest', 'marsh', 'plain', 'hill']],
    ['사나운 박쥐', 1, '일반', 1, '동물형', ['cave', 'mine', 'underground', 'crypt', 'graveyard', 'ruin']],
    ['난폭한 코볼트', 1, '강화', 2, '고블린형', ['cave', 'mine', 'underground', 'rock', 'mountain']],
    ['흉포한 들개', 1, '강화', 2, '동물형', ['road', 'plain', 'ruin', 'forest', 'hill', 'graveyard']],
    ['독을 품은 거미', 1, '일반', 2, '동물형', ['forest', 'cave', 'marsh', 'ruin', 'underground']],
    ['사악한 임프', 1, '강화', 2, '악마형', ['ruin', 'crypt', 'volcano', 'graveyard', 'underground']],
    ['굶주린 좀비', 1, '일반', 3, '언데드형', ['graveyard', 'crypt', 'ruin', 'marsh', 'road']],
    ['교활한 고블린 궁수', 1, '강화', 3, '고블린형', ['forest', 'hill', 'ruin', 'road', 'rock']],
    ['흉포한 스켈레톤', 1, '강화', 3, '언데드형', ['crypt', 'graveyard', 'underground', 'ruin', 'cave']],
    ['독니의 코브라', 1, '일반', 3, '동물형', ['marsh', 'water', 'forest']],
    ['사나운 하이에나', 1, '일반', 4, '동물형', ['desert', 'plain', 'rock', 'road']],
    ['저주받은 유령', 1, '정예', 4, '언데드형', ['graveyard', 'crypt', 'ruin', 'marsh', 'underground', 'snow']],
    ['광폭한 산적', 1, '정예', 4, '인간형', ['road', 'forest', 'ruin', 'hill', 'plain', 'mountain', 'ravine']],
    ['독을 품은 전갈', 1, '일반', 4, '동물형', ['desert', 'rock', 'cave', 'ruin', 'volcano']],
    // --- 0.5.17 신규 ---
    ['불룩한 늪 두꺼비', 1, '일반', 1, '동물형', ['marsh', 'water', 'forest']],
    ['성난 모래 도마뱀', 1, '일반', 1, '동물형', ['desert', 'rock']],
    ['거대 거머리', 1, '강화', 2, '동물형', ['marsh', 'water']],
    ['물가 물거미', 1, '강화', 2, '동물형', ['water', 'marsh']],
    ['굶주린 늪 악어', 1, '정예', 4, '동물형', ['water', 'marsh']],
    // 2티어 · 중반 (Lv.5~8) — 기존 8종 + 0.5.17 신규 14종(중반 단조로움 해소 · 늪/물가/사막/설산/화산/동굴 생태)
    ['난폭한 오크', 2, '강화', 5, '오크형', ['mountain', 'hill', 'ruin', 'forest', 'rock']],
    ['사악한 구울', 2, '강화', 5, '언데드형', ['graveyard', 'crypt', 'ruin', 'underground', 'marsh']],
    ['날카로운 하피', 2, '강화', 6, '인간형', ['mountain', 'rock', 'ruin', 'hill']],
    ['광폭한 늑대인간', 2, '정예', 6, '동물형', ['forest', 'mountain', 'ravine', 'hill', 'marsh']],
    ['저주받은 미라', 2, '정예', 7, '언데드형', ['crypt', 'graveyard', 'ruin', 'underground', 'desert']],
    ['맹독의 거대 거미', 2, '정예', 7, '동물형', ['cave', 'forest', 'underground', 'ruin', 'mine']],
    ['흉포한 오크 전사', 2, '강화', 8, '오크형', ['mountain', 'hill', 'ruin', 'road', 'plain']],
    ['피에 굶주린 구울 전사', 2, '정예', 8, '언데드형', ['graveyard', 'crypt', 'underground', 'ruin', 'road']],
    // --- 0.5.17 신규 ---
    ['늪지 익사자', 2, '강화', 5, '언데드형', ['marsh', 'water']],
    ['집게발 갑각 괴수', 2, '정예', 5, '동물형', ['water', 'marsh']],
    ['떠돌이 용병단장', 2, '강화', 5, '인간형', ['road', 'plain', 'hill', 'ruin']],
    ['리자드맨 창병', 2, '강화', 6, '용족', ['marsh', 'water', 'cave']],
    ['그림자 표범', 2, '강화', 6, '동물형', ['forest', 'mountain', 'hill', 'ravine']],
    ['가시덩굴 식인꽃', 2, '강화', 6, '식물형', ['forest', 'marsh']],
    ['서리 갈기 늑대', 2, '정예', 6, '동물형', ['snow', 'mountain', 'forest']],
    ['불도마뱀 살라만더', 2, '강화', 6, '동물형', ['volcano', 'cave']],
    ['큰입 강아귀', 2, '강화', 7, '동물형', ['water', 'marsh']],
    ['거대 사막 지네', 2, '정예', 7, '동물형', ['desert', 'rock', 'cave']],
    ['모래 골렘', 2, '정예', 7, '구성체', ['desert', 'rock', 'ruin']],
    ['저주받은 가고일', 2, '정예', 8, '구성체', ['ruin', 'crypt', 'graveyard', 'mountain']],
    ['설산 예티', 2, '정예', 8, '거인형', ['snow', 'mountain']],
    ['재의 화염 정령', 2, '정예', 8, '정령형', ['volcano', 'ruin', 'cave']],
    // 3티어 · 중후반 (Lv.9~12) — 기존 18종 + 0.5.17 신규 7종
    ['굶주린 트롤', 3, '강화', 9, '거인형', ['forest', 'mountain', 'cave', 'ravine']],
    ['흉포한 오우거', 3, '강화', 9, '거인형', ['hill', 'mountain', 'road', 'ravine', 'plain']],
    ['광기의 사이클롭스', 3, '정예', 9, '거인형', ['mountain', 'rock', 'ravine', 'ruin']],
    ['얼어붙은 아이스 골렘', 3, '정예', 9, '구성체', ['snow', 'mountain']],
    ['사악한 네크로맨서', 3, '정예', 9, '인간형', ['crypt', 'graveyard', 'ruin', 'underground']],
    ['불타는 파이어 엘리멘탈', 3, '정예', 10, '정령형', ['volcano', 'cave', 'ruin']],
    ['폭풍의 스톰 엘리멘탈', 3, '정예', 10, '정령형', ['mountain', 'plain', 'hill']],
    ['피의 뱀파이어', 3, '정예', 10, '언데드형', ['crypt', 'ruin', 'graveyard']],
    ['흉포한 미노타우로스', 3, '강화', 10, '거인형', ['ruin', 'underground', 'rock', 'mine']],
    ['지옥의 헬하운드', 3, '강화', 10, '악마형', ['volcano', 'crypt', 'underground', 'road']],
    ['고대의 바실리스크', 3, '정예', 11, '용족', ['marsh', 'rock', 'ruin', 'cave']],
    ['잔혹한 그리핀', 3, '정예', 11, '용족', ['mountain', 'rock', 'hill', 'plain']],
    ['저주의 밴시', 3, '정예', 11, '언데드형', ['graveyard', 'crypt', 'ruin', 'marsh']],
    ['광기의 리치', 3, '정예', 11, '언데드형', ['crypt', 'ruin', 'underground', 'graveyard']],
    ['피의 듀라한', 3, '정예', 11, '언데드형', ['graveyard', 'road', 'ruin']],
    ['심연의 서큐버스', 3, '정예', 12, '악마형', ['ruin', 'crypt', 'underground']],
    ['흉포한 와이번', 4, '정예', 24, '용족', ['mountain', 'volcano', 'ravine']],
    ['맹독의 맨티코어', 3, '정예', 12, '용족', ['desert', 'rock', 'ruin']],
    // --- 0.5.17 신규 ---
    ['이끼 뒤덮인 늪 괴물', 3, '정예', 10, '식물형', ['marsh', 'water', 'forest']],
    ['룬 수호자', 3, '정예', 9, '구성체', ['ruin', 'crypt', 'underground', 'mine']],
    ['바위 거인', 3, '강화', 10, '거인형', ['rock', 'mountain', 'ravine']],
    ['용암 골렘', 3, '정예', 11, '구성체', ['volcano', 'cave', 'mine']],
    ['서리 거인', 3, '정예', 12, '거인형', ['snow', 'mountain']],
    ['사막의 스핑크스', 3, '정예', 12, '용족', ['desert', 'ruin']],
    ['고목 나무정령', 3, '정예', 12, '식물형', ['forest', 'marsh', 'water']],
    // 4티어 · 재앙 (Lv.13~30, 드래곤은 Lv.19+) — 기존 17종 + 0.5.17 신규 7종(Lv.13~16 초입 보강)
    ['파멸의 데몬', 4, '보스', 13, '악마형', ['ruin', 'volcano', 'crypt']],
    ['고대의 키메라', 4, '정예', 14, '용족', ['mountain', 'rock', 'ruin', 'desert']],
    ['지옥의 케르베로스', 4, '정예', 15, '악마형', ['volcano', 'crypt', 'graveyard', 'road', 'plain', 'hill']],
    ['잔혹한 히드라', 4, '정예', 15, '용족', ['marsh', 'water', 'cave']],
    ['피의 데스나이트', 4, '정예', 16, '언데드형', ['graveyard', 'crypt', 'ruin', 'road']],
    ['타락한 대악마', 4, '보스', 17, '악마형', ['ruin', 'crypt', 'underground', 'volcano']],
    ['심연의 발록', 4, '보스', 18, '악마형', ['volcano', 'underground', 'cave', 'ravine']],
    ['파멸의 골렘', 4, '보스', 18, '구성체', ['ruin', 'mountain', 'rock', 'underground', 'mine', 'plain', 'hill']],
    ['고대의 드래곤', 4, '보스', 24, '용족', ['mountain', 'volcano', 'ruin']],
    ['파멸의 데몬 로드', 4, '보스', 19, '악마형', ['ruin', 'crypt', 'volcano']],
    ['영겁의 타이탄', 4, '보스', 20, '거인형', ['mountain', 'rock', 'ruin']],
    ['종말의 블랙 드래곤', 4, '보스', 25, '용족', ['mountain', 'volcano', 'crypt']],
    ['심연의 고대 리치', 4, '보스', 21, '언데드형', ['crypt', 'graveyard', 'underground', 'ruin']],
    ['심판의 화이트 드래곤', 4, '보스', 26, '용족', ['snow', 'mountain']],
    ['혼돈의 레드 드래곤', 4, '보스', 27, '용족', ['volcano', 'mountain']],
    ['절망의 데스 드래곤', 4, '보스', 28, '용족', ['graveyard', 'crypt', 'mountain']],
    ['태초의 골드 드래곤', 4, '보스', 30, '용족', ['mountain', 'ruin', 'plain']],
    // --- 0.5.17 신규 ---
    ['불꽃 거인', 4, '정예', 13, '거인형', ['volcano', 'rock', 'mountain']],
    ['부패한 늪의 군주', 4, '정예', 14, '식물형', ['marsh', 'water', 'forest']],
    ['폭풍 거인', 4, '정예', 14, '거인형', ['mountain', 'hill', 'plain', 'ravine']],
    ['서리 거신', 4, '정예', 15, '거인형', ['snow', 'mountain']],
    ['폐허의 룬 골렘', 4, '정예', 16, '구성체', ['ruin', 'crypt', 'underground', 'mine']],
    ['고대 숲의 나무 거인', 4, '정예', 16, '식물형', ['forest', 'marsh', 'water', 'ravine']],
    ['모래의 스콜피온 왕', 4, '정예', 17, '동물형', ['desert', 'rock']],
    // --- 0.5.24 신규 12종 — Lv 18~30 후반 공백 보강(잿빛·용암·타락·심연·고룡 수하) ---
    //   기존 4티어는 Lv 18~30에 보스 드래곤·대악마뿐이라 Lv 24~26에서 사실상 드래곤 1종만 반복됐다.
    //   일반·강화·정예 등급의 수하 12종을 Lv 18~29 사이에 고르게 채운다.
    //   전투 일러스트는 0.5.1·0.5.17 유화풍 중 로스터가 쓰지 않던 12장을 1:1로 매핑한다(신규 생성 0장).
    ['잿빛 날개의 가고일', 4, '정예', 18, '구성체', ['ruin', 'crypt', 'volcano', 'mountain']],
    ['타락한 가면 심문관', 4, '정예', 19, '인간형', ['ruin', 'crypt', 'underground', 'graveyard']],
    ['서리 수하 정령', 4, '일반', 20, '정령형', ['snow', 'mountain', 'crypt']],
    ['봉인 금고의 미믹', 4, '정예', 21, '동물형', ['underground', 'crypt', 'ruin', 'cave']],
    ['잿빛 잔해 골렘', 4, '정예', 22, '구성체', ['ruin', 'mountain', 'rock', 'volcano']],
    ['심연의 촉수 괴물', 4, '일반', 23, '동물형', ['water', 'marsh', 'cave', 'underground']],
    ['은잎의 잊힌 정령', 4, '일반', 24, '정령형', ['forest', 'marsh', 'ruin']],
    ['봉인을 삼킨 식인꽃', 4, '강화', 25, '식물형', ['forest', 'marsh', 'ruin']],
    ['용교단의 암살자', 4, '정예', 26, '인간형', ['ruin', 'crypt', 'road', 'underground']],
    ['잿빛 용암 거인', 4, '정예', 27, '거인형', ['volcano', 'mountain', 'rock']],
    ['심연의 그림자 야수', 4, '일반', 28, '동물형', ['desert', 'rock', 'cave', 'graveyard']],
    ['봉인의 마족 후예', 4, '정예', 29, '악마형', ['crypt', 'underground', 'ruin', 'volcano']],
    // --- 0.5.29 신규 14종 — 좀비·언데드 베리에이션 6종 + 초반 저등급 몬스터의 중·후반 변종 8종 ---
    //   외관·서사로 구분되는 변종이며, 0.6.4부터 14종 모두 전용 전투 일러스트(960×540 유화풍)를 1:1로 쓴다.
    ['역병 걸린 좀비 전사', 2, '강화', 6, '언데드형', ['graveyard', 'crypt', 'ruin', 'marsh', 'road']],
    ['부패한 좀비 거수', 3, '정예', 10, '언데드형', ['graveyard', 'crypt', 'ruin', 'marsh']],
    ['물에 부푼 익사 좀비', 3, '강화', 11, '언데드형', ['water', 'marsh', 'underground', 'cave']],
    ['뼈를 감싼 좀비 기사', 4, '정예', 16, '언데드형', ['crypt', 'graveyard', 'ruin', 'underground']],
    ['썩은 살의 좀비 왕', 4, '보스', 22, '언데드형', ['graveyard', 'crypt', 'ruin', 'underground']],
    ['잿빛 좀비 무리장', 4, '강화', 26, '언데드형', ['ruin', 'crypt', 'volcano', 'graveyard']],
    ['거대한 역병 박쥐', 4, '정예', 13, '동물형', ['cave', 'crypt', 'underground', 'ruin']],
    ['검은숲 늑대 우두머리', 4, '정예', 14, '동물형', ['forest', 'mountain', 'hill', 'ravine']],
    ['무쇠 멧돼지', 4, '정예', 15, '동물형', ['forest', 'marsh', 'plain', 'hill']],
    ['굴의 고블린 대장', 4, '정예', 15, '고블린형', ['cave', 'mine', 'underground', 'ruin']],
    ['독의 여왕 거미', 4, '정예', 17, '동물형', ['cave', 'forest', 'underground', 'ruin']],
    ['초안의 들개 우두머리', 4, '강화', 18, '동물형', ['road', 'plain', 'ruin', 'hill']],
    ['하이에나 무리장', 4, '정예', 19, '동물형', ['desert', 'plain', 'rock', 'road']],
    ['늪의 거대 악어 왕', 4, '정예', 20, '동물형', ['water', 'marsh', 'plain']]
  ];
  /* ===== 0.6.7 — 후반(3·4막) 몬스터 28종 =====
   * [이름, 티어, 등급, 레벨, 분류, 서식 지형, 전용 그림 파일, 그림이 없을 때 쓰는 기존 그림]
   * 전용 그림은 assets/combat/ 아래에 적힌 이름(960×540 JPG)으로 넣으면 다음 실행부터 저절로 쓰인다.
   * 13레벨부터는 일반·강화 종이 거의 없어 정예만 되풀이되던 구간을 메운다. */
  const LATE_ROSTER = [
    ['무덤지기 해골 창병', 4, '일반', 13, '언데드형', ['graveyard', 'crypt', 'ruin', 'road'], 'late_skeleton_spearman.jpg', 'undead.jpg'],
    ['잿빛 들늑대', 4, '일반', 13, '동물형', ['forest', 'hill', 'plain', 'ravine'], 'late_ashen_wolf.jpg', 'wolf_hound.jpg'],
    ['도굴꾼 패거리', 4, '일반', 14, '인간형', ['ruin', 'underground', 'mine', 'road'], 'late_tomb_raiders.jpg', 'rogue.jpg'],
    ['돌이 된 파수병', 4, '강화', 14, '구성체', ['ruin', 'rock', 'mountain'], 'late_stone_sentinel.jpg', 'construct.jpg'],
    ['피에 젖은 까마귀 떼', 4, '일반', 15, '동물형', ['graveyard', 'plain', 'road', 'hill'], 'late_blood_crows.jpg', 'bird_harpy.jpg'],
    ['왕릉의 미라 근위병', 4, '강화', 15, '언데드형', ['crypt', 'ruin', 'desert'], 'late_royal_mummy.jpg', 'mummy.jpg'],
    ['붉은 봉랍의 광신도', 4, '일반', 16, '인간형', ['crypt', 'ruin', 'road'], 'late_seal_cultist.jpg', 'cultist_knight.jpg'],
    ['늪그늘 마녀', 4, '강화', 16, '인간형', ['marsh', 'forest', 'water'], 'late_marsh_witch.jpg', 'necromancer.jpg'],
    ['뿔 달린 유황견', 4, '일반', 17, '악마형', ['volcano', 'crypt', 'underground'], 'late_horned_hound.jpg', 'hellhound.jpg'],
    ['녹슨 갑옷의 망령', 4, '강화', 18, '언데드형', ['crypt', 'graveyard', 'road'], 'late_rusted_revenant.jpg', 'lich_wraith.jpg'],
    ['동굴 포식충', 4, '일반', 18, '동물형', ['cave', 'mine', 'underground'], 'late_cave_devourer.jpg', 'spider_insect.jpg'],
    ['심문관의 추적견', 4, '강화', 19, '동물형', ['road', 'ruin', 'plain'], 'late_inquisitor_hound.jpg', 'beast.jpg'],
    ['재먼지 도깨비불', 4, '일반', 20, '정령형', ['volcano', 'graveyard', 'marsh'], 'late_ash_wisp.jpg', 'ash_spirit.jpg'],
    ['용암굴 리자드 전사', 4, '강화', 20, '용족', ['volcano', 'cave', 'rock'], 'late_lava_lizardman.jpg', 'lizardman.jpg'],
    ['검은모래 전갈병', 4, '일반', 21, '동물형', ['desert', 'rock'], 'late_blacksand_scorpion.jpg', 'scorpion.jpg'],
    ['서릿발 창기병', 4, '강화', 21, '인간형', ['snow', 'mountain', 'road'], 'late_frost_lancer.jpg', 'mercenary.jpg'],
    ['속박된 화염 하인', 4, '일반', 22, '정령형', ['volcano', 'ruin'], 'late_bound_flame.jpg', 'fire_elemental.jpg'],
    ['무너진 성벽의 거인', 4, '강화', 22, '거인형', ['ruin', 'mountain', 'hill'], 'late_wall_giant.jpg', 'giant.jpg'],
    ['잿빛 심장 숭배자', 4, '일반', 23, '인간형', ['ruin', 'crypt', 'underground', 'road'], 'late_ashheart_cultist.jpg', 'cultist_knight.jpg'],
    ['눈보라 속의 순례자', 4, '일반', 24, '언데드형', ['snow', 'mountain', 'road'], 'late_frozen_pilgrim.jpg', 'zombie.jpg'],
    ['용교단 방패병', 4, '강화', 24, '인간형', ['road', 'ruin', 'volcano'], 'late_dragoncult_guard.jpg', 'bandit.jpg'],
    ['뼈날개 가고일', 4, '강화', 25, '구성체', ['ruin', 'crypt', 'mountain'], 'late_bonewing_gargoyle.jpg', 'gargoyle.jpg'],
    ['심연의 눈알 괴물', 4, '일반', 26, '악마형', ['cave', 'underground', 'crypt'], 'late_abyss_eye.jpg', 'tentacle_abyss.jpg'],
    ['용이빨 병사', 4, '강화', 27, '언데드형', ['volcano', 'ruin', 'plain'], 'late_dragonfang_soldier.jpg', 'ghoul_warrior.jpg'],
    ['유황 날개 마귀', 4, '일반', 28, '악마형', ['volcano', 'mountain', 'ravine'], 'late_sulfur_fiend.jpg', 'imp.jpg'],
    ['재가 된 기사단', 4, '강화', 28, '언데드형', ['ruin', 'graveyard', 'road', 'volcano'], 'late_ashen_knights.jpg', 'death_knight.jpg'],
    ['신들의 무덤 파수꾼', 4, '강화', 29, '구성체', ['crypt', 'ruin', 'mountain'], 'late_godgrave_warden.jpg', 'rune_guardian.jpg'],
    ['나르벨의 사도', 4, '강화', 30, '악마형', ['crypt', 'ruin', 'underground', 'volcano'], 'late_narbel_apostle.jpg', 'demon_lord.jpg']
  ];
  const LATE_PER_SPECIES = 4;
  // 사용자 목록에서 제외한 몬스터(중복 정리·세계관/톤 불일치) — 문서·검증용 기록
  const MONSTER_EXCLUDED = [
    { name: '날뛰는 슬라임', reason: '캐주얼 RPG 인상, 중세 다크 판타지 생태와 겉돎' },
    { name: '사악한 다크 엘프', reason: '요정은 은잎 왕국 하나의 종족으로 설정되어 타락 엘프 세력이 없음' },
    { name: '독기의 스웜', reason: '어색한 외래어(스웜)와 벌레떼 — 고정 종족 이름으로 부적합' },
    { name: '심연의 크라켄', reason: '해상 전용 괴수 — 내륙 왕국·던전 배경과 어울리지 않음' },
    { name: '천둥의 썬더버드', reason: '아메리카 원주민 신화 — 서양 중세 다크 판타지 세계관과 이질적' },
    { name: '신화의 피닉스', reason: '불사의 성수 계열 — 세계관의 드래곤·언데드 계보와 겹치지 않는 천사/성수 톤' },
    { name: '천상의 세라핌', reason: '천사계 존재 — 세계관에 천상 군단 설정이 없음' },
    { name: '타락한 아크엔젤', reason: '천사계 존재 — 세계관에 천상 군단 설정이 없음' },
    { name: '종말의 디바인 비스트', reason: '천사/성수 계열 — 세계관과 이질적' },
    { name: '혼돈의 카오스 비스트', reason: '카오스(혼돈) 추상 존재 — 중세 다크 판타지 종족 계보와 이질적' },
    { name: '혼돈의 아포칼립스', reason: '종말 그 자체를 가리키는 우주적·추상적 존재' },
    { name: '태초의 공허 괴수', reason: '공허(코즈믹) 괴수 — 우주적 코즈믹 호러 톤' },
    { name: '멸망의 월드 이터', reason: '월드 이터 — 우주/포식자 SF 톤, 세계관과 이질적' },
    { name: '절대자의 다크 로드', reason: '절대자·다크 로드 — 외래어 과잉 작명, 악마 재앙 계보와 역할 중복' },
    { name: '지옥의 아크데몬', reason: '아크데몬 = 대악마(타락한 대악마)와 같은 존재의 외래어 중복' },
    { name: '불멸의 에인션트 트롤', reason: '에인션트(고대) 외래어 표기 + 굶주린 트롤의 상위 중복' },
    { name: '심판의 카오스 드래곤', reason: '카오스 외래 톤 + 드래곤 계열 과잉 중복' },
    { name: '종말의 아포칼립스 드래곤', reason: '아포칼립스 외래 톤 + 종말의 블랙 드래곤과 중복' },
    { name: '태초의 신룡', reason: '동양 신룡 — 서양 드래곤 중심인 이 세계의 용 계보와 이질적' },
    // 같은 몬스터 중복(한쪽만 채택)
    { name: '광폭한 와이번', reason: '흉포한 와이번(51)과 중복' },
    { name: '맹독의 히드라', reason: '잔혹한 히드라(53)와 중복' },
    { name: '암흑의 골렘', reason: '파멸의 골렘(63)과 중복' },
    { name: '사악한 바실리스크', reason: '고대의 바실리스크(41)와 중복' },
    { name: '광폭한 그리핀', reason: '잔혹한 그리핀(42)과 중복' },
    { name: '저주받은 키메라', reason: '고대의 키메라(49)와 중복' },
    { name: '고대의 미노타우로스', reason: '흉포한 미노타우로스(36)와 중복' },
    { name: '불멸의 리치', reason: '광기의 리치(45)·심연의 고대 리치(82)와 중복' },
    { name: '저주받은 데스나이트', reason: '피의 데스나이트(59)와 중복' },
    { name: '지옥의 케르베로스(61)', reason: '지옥의 케르베로스(50)와 완전 동일 중복' },
    { name: '저주의 밴시(64)', reason: '저주의 밴시(43)와 완전 동일 중복' },
    { name: '광기의 듀라한', reason: '피의 듀라한(46)과 중복' },
    { name: '피에 굶주린 흡혈귀', reason: '피의 뱀파이어(35)와 중복(뱀파이어=흡혈귀)' },
    { name: '암흑의 데몬', reason: '파멸의 데몬(48)과 중복' },
    { name: '불멸의 고대 드래곤', reason: '고대의 드래곤(68)과 중복 — 드래곤은 Lv.19+ 배치' }
  ];
  function monsterSpecialFor(name) {
    if (/맹독|독|전갈|거미|코브라|스콜피온|지네/.test(name)) return '맹독';
    if (/화염|불타는|파이어|지옥|발록|헬하운드|케르베로스|대악마|데몬|불꽃|용암|마그마|화산/.test(name)) return '화염';
    if (/얼어|아이스|서리|스톰|폭풍|번개/.test(name)) return '냉기';
    if (/흡혈|뱀파이어|구울|듀라한|리치|밴시|유령|네크로맨서/.test(name)) return '흡혈';
    return '광폭';
  }
  const WEAPON_FAMILY_IDS = ['dagger', 'shortsword', 'longsword', 'greatsword', 'spear', 'mace', 'battlemace', 'scythe', 'dualsword', 'bow', 'warhammer', 'axe', 'poleaxe', 'longbow', 'crossbow', 'staff', 'wand'];
  const ARMOR_PIECE_IDS = ['armor', 'helmet', 'gloves', 'boots', 'shield'];
  // 몬스터 등급(일반~보스)과 레벨 구간으로 기대 드롭 등급(1~5)을 정한다(드롭·소문·검증 공용).
  // 0.5.16(#2110) — 몬스터 레벨로 정해지는 등급 상한(itemGradeForLevel: Lv1~4 g1 · 5~9 g2 · 10~15 g3 · 16~22 g4 · 23+ g5)을 넘지 않게 한다.
  const maxGradeForLevel = level => itemGradeForLevel(Math.max(1, Math.min(30, Math.round(Number(level) || 1))));
  function expectedDropGrade(level, gradeLabel) {
    const L = Math.max(1, Math.min(30, level || 1)),
      base = Math.min(4, 1 + Math.floor((L - 1) / 8)); // Lv1~8 1, 9~16 2, 17~24 3, 25~30 4
    // 0.5.18 — 4단계 등급 가중치(rank 1~4)에서 상승 칸을 파생한다: 일반·강화 0 · 정예 +1 · 보스 +2.
    const rank = MONSTER_GRADE_WEIGHTS[gradeLabel]?.rank ?? 1,
      shift = Math.max(0, rank - 2);
    // 0.5.3부터 실제 드랍 등급은 game.js DROP_GRADE_TABLE(등급×구간)이 정하며, 이 값은 생성 시 기본 장비 ID용이다.
    return Math.max(1, Math.min(5, base + shift, maxGradeForLevel(L)));
  }
  const monsters = {};
  // 0.5.1 — 종족형 차이는 ±5% 이내의 개성으로 다듬어, 등급(강화·정예·희귀·보스) 상승이 항상 HP·공격 순위를 앞서게 한다.
  const CATEGORY_STATS = {
    용족: { hp: 1.05, attack: 1.04 },
    거인형: { hp: 1.05, attack: 1.0 },
    구성체: { hp: 1.02, defense: 1.15 },
    동물형: { hp: 0.96, attack: 1.03 },
    식물형: { hp: 0.97, attack: 0.97 },
    정령형: { hp: 0.95, attack: 1.05 },
    언데드형: { hp: 1.02 },
    악마형: { attack: 1.05 },
    오크형: { hp: 1.03 },
    고블린형: { hp: 0.95 },
    인간형: { hp: 0.98 }
  };
  // 0.5.29 — 외관 기반 능력치: 같은 분류·티어라도 생김새(중갑·거대 / 날렵 / 마법·유령 / 좀비 등)에 따라
  //   체력·공격·방어·회피를 뚜렷하게 갈라 놓는다. 등급(일반→보스) 가중치는 그대로 곱해진다.
  const MONSTER_TRAIT_RULES = [
    { id: 'golem', label: '중갑·거대 골렘', re: /골렘|가고일|타이탄|거신|석조|미믹|파수자|룬 수호자/, stats: { hp: 1.18, defense: 1.38, attack: 0.96 }, evasionBonus: -8 },
    { id: 'armored', label: '중갑 기사', re: /기사|데스나이트|듀라한|심문관|수호자|오크 전사|전사$/, stats: { hp: 1.12, defense: 1.3, attack: 1.0 }, evasionBonus: -5 },
    { id: 'giant', label: '거대 거인', re: /거인|오우거|트롤|사이클롭스|미노타우로스|예티/, stats: { hp: 1.16, attack: 1.12, defense: 1.05 }, evasionBonus: -6 },
    { id: 'caster', label: '마법·유령', re: /유령|밴시|리치|네크로맨서|망령|정령|엘리멘탈|서큐버스|임프|스핑크스|나무정령|식인꽃|늪 괴물|거머리|문어|촉수|식물|덩굴|포자/, stats: { hp: 0.86, attack: 1.18, defense: 0.76 }, evasionBonus: 4 },
    { id: 'zombie', label: '좀비·언데드', re: /좀비|구울|스켈레톤|해골|미라|익사자|시체|듀라한/, stats: { hp: 1.1, attack: 0.96, defense: 1.02 }, evasionBonus: -4 },
    { id: 'swift', label: '날렵한 짐승·도적', re: /늑대|들개|박쥐|하피|표범|도적|산적|암살자|소매치기|용병|궁수|코볼트|전갈|뱀|코브라|지네|사냥개|강아귀|그리핀|키메라|맨티코어|바실리스크|리자드맨|살라만더|도마뱀|거미/, stats: { hp: 0.88, attack: 1.06, defense: 0.8 }, evasionBonus: 12 },
    { id: 'brute', label: '흉포한 야수', re: /오크|멧돼지|곰|악어|하이에나|히드라|와이번|드래곤|고블린/, stats: { hp: 1.08, attack: 1.1, defense: 1.04 }, evasionBonus: -3 },
    { id: 'beast', label: '야생 짐승', re: /두꺼비|물거미|거머리|박쥐|늑대|들개|멧돼지|전갈|거미|뱀|도마뱀|하이에나/, stats: { hp: 0.95, attack: 1.05, defense: 0.92 }, evasionBonus: 6 }
  ];
  function monsterTraitFor(name, category = '') {
    const text = `${name || ''} ${category || ''}`;
    for (const rule of MONSTER_TRAIT_RULES) if (rule.re.test(text)) return rule;
    return { id: 'plain', label: '보통', stats: { hp: 1, attack: 1, defense: 1 }, evasionBonus: 0 };
  }
  const TIER_STATS = {
    1: { hp: 0.95, attack: 0.96, xp: 0.95 },
    2: { hp: 1.0, attack: 1.0, defense: 1.0, xp: 1.0 },
    3: { hp: 1.06, attack: 1.05, defense: 1.08, xp: 1.08 },
    4: { hp: 1.12, attack: 1.1, defense: 1.15, xp: 1.16 }
  };
  /* 0.6.7 — 후반 난이도: 후반 장비의 방어·재생이 앞질러 길목 전투에서 생명력을 거의 잃지 않던 것을 바로잡는다.
   * 공격 상승은 [레벨, 상승폭] 표를 따른다. */
  const LATE_ATTACK_STEPS = [[10, 0], [13, 0.1], [15, 0], [18, 0], [21, 0.2], [23, 0.25], [25, 0.45], [30, 0.5], [38, 1], [44, 1.4], [52, 1.8]];
  /* 0.7.0 — 장비 등급이 오르는 순간(10·16·23·38레벨)마다 전투가 갑자기 쉬워지던 골을 메운다. 생명력 상승폭도 같은 방식의 표로 정한다. */
  const LATE_HP_STEPS = [[8, -0.05], [10, -0.25], [12, -0.15], [14, -0.05], [18, 0], [22, 0.15], [24, 0.35], [30, 0.4], [38, 1], [44, 1.4], [52, 1.7]];
  function riseAt(steps, level) {
    for (let i = 1; i < steps.length; i++) {
      const [l0, v0] = steps[i - 1],
        [l1, v1] = steps[i];
      if (level <= l1) return level <= l0 ? v0 : v0 + ((v1 - v0) * (level - l0)) / (l1 - l0);
    }
    return steps[steps.length - 1][1];
  }
  function lateMonsterMult(level, grade) {
    const over = Math.max(0, level - 12),
      // 정예·보스 등급은 이미 배율이 높고 홀로 나오므로 생명력은 60%, 공격은 70%만 올린다.
      elite = grade === '정예' || grade === '보스',
      attack = riseAt(LATE_ATTACK_STEPS, level);
    return {
      hp: 1 + riseAt(LATE_HP_STEPS, level) * (elite ? 0.6 : 1),
      attack: 1 + attack * (elite ? 0.7 : 1),
      xp: 1 + Math.min(0.15, over * 0.01)
    };
  }
  function combineMonsterMult(...parts) {
    const out = {};
    for (const part of parts)
      for (const [key, value] of Object.entries(part || {})) out[key] = (out[key] ?? 1) * value;
    return out;
  }
  const LOOT_PARTS = {
    동물형: ['가죽', '송곳니', '발톱', '힘줄'],
    고블린형: ['귀걸이', '녹슨 비수 조각', '전리품 주머니'],
    오크형: ['뿔', '어금니', '전투 문신 천'],
    언데드형: ['뼛가루', '수의 조각', '영혼석 파편'],
    악마형: ['뿔', '유황 결정', '계약 문서 조각'],
    용족: ['비늘', '발톱', '심장 조각'],
    정령형: ['정수', '결정', '핵'],
    구성체: ['핵', '금속 파편', '룬 조각'],
    거인형: ['가죽 조각', '뼈', '관절석'],
    식물형: ['뿌리', '포자', '가시'],
    인간형: ['소지품', '문장 조각', '낡은 주머니']
  };
  const TIER_DESCRIPTIONS = {
    1: '사냥감이나 여행자를 노리는 영악한 괴물이다.',
    2: '무리를 지어 길목을 장악하는 위험한 괴물이다.',
    3: '고대 유적과 금지된 술식의 기운에 물든 강적이다.',
    4: '왕국의 군대도 감히 맞서지 못하는 재앙의 괴물이다.'
  };
  const rosterByTier = {};
  for (const row of MONSTER_ROSTER) {
    const [name, tier, grade, level, category, biomes = []] = row;
    (rosterByTier[tier] ||= []).push({ name, tier, grade, level, category, biomes });
  }
  const rosterCursor = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const usedMonsterNames = new Set();
  const speciesCount = {};
  for (let i = 0; i < 320; i++) {
    const level = 1 + Math.floor((i * 29) / 319),
      tier = monsterTierForLevel(level),
      tierInfo = MONSTER_TIERS[tier],
      tierRoster = rosterByTier[tier],
      isDragon = s => /드래곤|와이번/.test(s.name),
      near = tierRoster.filter(s => Math.abs(s.level - level) <= 1 && (level >= 24 || !isDragon(s))),
      pool = near.length ? near : tierRoster.filter(s => level >= 24 || !isDragon(s)),
      /* 0.5.17 — 티어 로스터를 공평한 라운드로빈으로 순회하되 이 레벨 근처(±1) 종만 고른다.
       * 0.5.16까지는 'near 풀' 안에서만 커서를 돌려 종에 따라 320개체에서 아예 빠지거나 특정 레벨대에 몰리는 일이 있었다.
       * 이제 커서는 티어 전체 로스터를 순서대로 지나가므로 92종 전원이 고르게 등장하고 지형 생태 분포도 안정된다. */
      nearSet = new Set(near),
      /* 0.5.29 — 118종 전원이 320개체에 최소 한 번은 나오도록, 아직 안 뽑힌 종을 먼저 고른다. */
      pickFresh = () => {
        const fresh = near.filter(s => !speciesCount[s.name]);
        if (!fresh.length) return null;
        for (let tries = 0; tries < tierRoster.length; tries++) {
          const cand = tierRoster[rosterCursor[tier]++ % tierRoster.length];
          if (fresh.includes(cand)) return cand;
        }
        return fresh[0];
      },
      pickNear = () => {
        for (let tries = 0; tries < tierRoster.length; tries++) {
          const cand = tierRoster[rosterCursor[tier]++ % tierRoster.length];
          if (!nearSet.size || nearSet.has(cand)) return cand;
        }
        return null;
      },
      sp = pickFresh() || pickNear() || pool[0],
      gradeInfo = MONSTER_GRADE_INFO[sp.grade] || MONSTER_GRADE_INFO['일반'],
      category = sp.category,
      name = sp.name,
      region = regions[Math.min(regions.length - 1, Math.floor((i * regions.length) / 320))],
      itemBand = Math.min(49, Math.floor(((level - 1) * 49) / 30)),
      slots = ['sword', 'dao', 'spear', 'axe', 'greatsword', 'bow', 'dagger', 'staff', 'wand', 'helmet', 'armor', 'gloves', 'boots', 'shield'],
      parts = LOOT_PARTS[category] || LOOT_PARTS.인간형,
      dropGrade = expectedDropGrade(level, sp.grade),
      dropWeapon = `${WEAPON_FAMILY_IDS[(i * 5 + 3) % WEAPON_FAMILY_IDS.length]}-g${dropGrade}`,
      dropArmor = `${ARMOR_PIECE_IDS[(i * 3 + 1) % ARMOR_PIECE_IDS.length]}-g${dropGrade}`,
      drops = [dropWeapon, dropArmor, level < 8 ? 'hpSmall' : level < 16 ? 'hpMedium' : level < 24 ? 'hpLarge' : 'hpHuge', level < 8 ? 'mpSmall' : level < 16 ? 'mpMedium' : level < 24 ? 'mpLarge' : 'mpHuge'];
    usedMonsterNames.add(name);
    speciesCount[name] = (speciesCount[name] || 0) + 1;
    const lootId = `loot-${i + 1}`,
      lootValue = 2 + level * 2 + (tier - 1) * 4 + (gradeInfo.rank - 1) * 3;
    DATA.items[lootId] = {
      name: `${name}의 ${parts[i % parts.length]}`,
      group: '전리품',
      value: lootValue,
      itemLevel: level,
      description: `${josa(name, '을/를')} 쓰러뜨려 얻은 ${parts[i % parts.length]}`
    };
    monsters[`bestiary-${String(i + 1).padStart(3, '0')}`] = {
      name,
      ...monsterStatsForLevel(level, combineMonsterMult(CATEGORY_STATS[category] || {}, TIER_STATS[tier], gradeInfo.mult, monsterTraitFor(name, category).stats, lateMonsterMult(level, sp.grade))),
      loot: lootId,
      lootId,
      drops,
      level,
      tier,
      gradeLabel: sp.grade,
      gradeKey: gradeInfo.key,
      gradeRank: gradeInfo.rank,
      /* 0.5.18 — 보스 판정과 등급 '보스'를 일치시킨다. 보스 등급 개체는 모두 isBoss다. */
      isBoss: sp.grade === '보스',
      special: gradeInfo.special ? monsterSpecialFor(name) : null,
      tierName: tierInfo.title,
      minLevel: tierInfo.minLevel,
      maxLevel: tierInfo.maxLevel,
      stage: tierInfo.stage,
      stageLabel: tierInfo.stageLabel,
      ecology: category,
      category,
      biomes: sp.biomes,
      biomeKey: sp.biomes[0] || null,
      trait: monsterTraitFor(name, category).id,
      traitLabel: monsterTraitFor(name, category).label,
      evasionBonus: monsterTraitFor(name, category).evasionBonus || 0,
      species: name,
      regionId: region.id,
      description: `${region.name} 부근 ${region.kingdomName}의 ${region.biome} 지대에 깃든 ${name}. ${TIER_DESCRIPTIONS[tier]}`
    };
  }

  /* ===== 0.5.39 — 무리 공용 전리품 =====
   * 괴물마다 제 이름이 붙은 전리품(320종)은 가방만 채우고 쓸 곳이 거의 없었다.
   * 이제 같은 무리의 괴물은 같은 재료를 남긴다: 무리 9 × 재료 등급 4.
   * 재료 등급은 괴물 레벨(1~8 · 9~14 · 15~21 · 22~30)을 따르고, 대장간 승급 단계와 맞물린다.
   * 옛 loot-N 정의는 세이브 호환을 위해 남기고 mergedInto로 새 재료를 가리킨다. */
  const MATERIAL_GROUPS = {
    beast: { name: '짐승', part: '송곳니', categories: ['동물형'] },
    scale: { name: '용족', part: '비늘', categories: ['용족'] },
    raider: { name: '약탈자', part: '전리품 주머니', categories: ['고블린형', '오크형', '인간형'] },
    undead: { name: '망자', part: '뼛가루', categories: ['언데드형'] },
    demon: { name: '마족', part: '유황 결정', categories: ['악마형'] },
    spirit: { name: '정령', part: '정수', categories: ['정령형'] },
    construct: { name: '석상', part: '핵', categories: ['구성체'] },
    giant: { name: '거인', part: '관절석', categories: ['거인형'] },
    plant: { name: '수목', part: '뿌리', categories: ['식물형'] }
  };
  const MATERIAL_TIERS = [
    { tier: 1, maxLevel: 8, word: '거친', value: 5 },
    { tier: 2, maxLevel: 14, word: '단단한', value: 10 },
    { tier: 3, maxLevel: 21, word: '검게 절은', value: 18 },
    { tier: 4, maxLevel: 30, word: '태고의', value: 30 }
  ];
  for (const [group, def] of Object.entries(MATERIAL_GROUPS))
    for (const t of MATERIAL_TIERS)
      DATA.items[`mat-${group}-${t.tier}`] = {
        name: `${t.word} ${def.name} ${def.part}`,
        group: '전리품',
        value: t.value,
        itemLevel: t.maxLevel,
        matGroup: group,
        matTier: t.tier,
        description: `${def.name} 무리가 남기는 ${t.tier}등급 재료. 대장간 제련 · 잡화점 조제 · 의뢰 납품에 쓴다.`
      };
  function materialIdFor(category, level) {
    const group =
        Object.keys(MATERIAL_GROUPS).find(g => MATERIAL_GROUPS[g].categories.includes(category)) || 'raider',
      tier = (MATERIAL_TIERS.find(t => level <= t.maxLevel) || MATERIAL_TIERS[3]).tier;
    return `mat-${group}-${tier}`;
  }
  for (const monster of Object.values(monsters)) {
    if (!/^loot-\d+$/.test(monster.lootId || '')) continue;
    const matId = materialIdFor(monster.category, monster.level);
    DATA.items[monster.lootId].mergedInto = matId;
    monster.loot = monster.lootId = matId;
  }

  /* 0.6.7 — 후반 28종을 종마다 네 마리씩(제 레벨에서 +0~+2) 지형과 레벨이 맞는 길목에 배치한다. */
  LATE_ROSTER.forEach(([name, tier, grade, baseLevel, category, biomes], s) => {
    const gradeInfo = MONSTER_GRADE_INFO[grade],
      trait = monsterTraitFor(name, category),
      homes = regions
        .filter(r => r.level >= 13)
        .map(r => ({ r, d: Math.abs(r.level - baseLevel) + (biomes.includes(r.terrainClass) ? 0 : 4) }))
        .sort((a, b) => a.d - b.d);
    for (let n = 0; n < LATE_PER_SPECIES; n++) {
      const level = Math.min(30, baseLevel + (n % 3)),
        tierInfo = MONSTER_TIERS[tier],
        region = homes[Math.min(homes.length - 1, n)].r,
        i = s * LATE_PER_SPECIES + n,
        dropGrade = expectedDropGrade(level, grade),
        lootId = materialIdFor(category, level),
        size = level < 16 ? 'Medium' : level < 24 ? 'Large' : 'Huge';
      monsters[`late-${String(i + 1).padStart(3, '0')}`] = {
        name,
        ...monsterStatsForLevel(level, combineMonsterMult({ ...(CATEGORY_STATS[category] || {}), defense: 1 }, TIER_STATS[tier], gradeInfo.mult, trait.stats, lateMonsterMult(level, grade))),
        loot: lootId,
        lootId,
        drops: [
          `${WEAPON_FAMILY_IDS[(i * 5 + 1) % WEAPON_FAMILY_IDS.length]}-g${dropGrade}`,
          `${ARMOR_PIECE_IDS[(i * 3 + 2) % ARMOR_PIECE_IDS.length]}-g${dropGrade}`,
          `hp${size}`,
          `mp${size}`
        ],
        level,
        tier,
        gradeLabel: grade,
        gradeKey: gradeInfo.key,
        gradeRank: gradeInfo.rank,
        isBoss: false,
        special: null,
        tierName: tierInfo.title,
        minLevel: tierInfo.minLevel,
        maxLevel: tierInfo.maxLevel,
        stage: tierInfo.stage,
        stageLabel: tierInfo.stageLabel,
        ecology: category,
        category,
        biomes,
        biomeKey: biomes[0],
        trait: trait.id,
        traitLabel: trait.label,
        evasionBonus: trait.evasionBonus || 0,
        species: name,
        regionId: region.id,
        description: `${region.name} 부근 ${region.kingdomName}의 ${region.biome} 지대에 깃든 ${name}. ${TIER_DESCRIPTIONS[tier]}`
      };
    }
  });

  // ===== 0.5.29 — 마을별 전용 특산품 24종 + 그 마을 구간 한정 재료 24종 =====
  //   특산품은 그 마을에서만 살 수 있고, 구간 한정 재료는 그 마을에서 다음 마을로 가는 필드·던전에서만 나온다.
  //   힐 특산품은 회복제 그림을, 영구 강화·재료는 기존 잡화 그림(artKey)을 재사용한다(새 그림 파일 0장).
  const TOWN_SPECIALS = [
    { routeIndex: 0, town: '강물나루', specialty: { id: 'specSaltFish', name: '소금 절임 건어', heal: { hp: 28 }, value: 24, price: 26, description: '강물나루 나루터에서 소금에 절여 말린 건어. 사용하면 생명력을 28% 회복한다.' }, localMat: { id: 'matReedShell', name: '강나루 갈대조개', value: 10, artKey: 'wildHerbs', description: '강물나루 앞 여울에서만 잡히는 갈대조개. 강물나루 구간 필드와 던전에서만 나온다.' } },
    { routeIndex: 1, town: '초안여울', specialty: { id: 'specHeronEgg', name: '초안 청둥오리 알', heal: { hp: 22 }, value: 18, price: 20, description: '초안여울 갈대밭에서 주운 청둥오리 알. 사용하면 생명력을 22% 회복한다.' }, localMat: { id: 'matMistClam', name: '안갯길 여울조개', value: 11, artKey: 'bandage', description: '초안여울 구간의 물가에서만 캐는 여울조개.' } },
    { routeIndex: 2, town: '풍차마루', specialty: { id: 'specMillBread', name: '풍차마루 통밀빵', heal: { hp: 30 }, value: 26, price: 28, description: '풍차마루에서 갓 빻은 밀로 구운 빵. 사용하면 생명력을 30% 회복한다.' }, localMat: { id: 'matStoneFlour', name: '맷돌 밀가루', value: 11, artKey: 'goblinPouch', description: '풍차마루 구간의 언덕과 밀밭에서만 구하는 고운 밀가루.' } },
    { routeIndex: 3, town: '메벤포구', specialty: { id: 'specSaltPork', name: '메벤 소금 절임 돈육', heal: { hp: 34 }, value: 30, price: 32, description: '메벤포구 교역소의 명물 소금 절임 돈육. 사용하면 생명력을 34% 회복한다.' }, localMat: { id: 'matPortSalt', name: '포구 굵은 소금', value: 12, artKey: 'bandage', description: '메벤포구 구간 소금밭에서만 걷히는 굵은 소금.' } },
    { routeIndex: 4, town: '세이룬 왕도', specialty: { id: 'specRoyalElixir', name: '왕실 비약', heal: { hp: 40, mp: 20 }, value: 54, price: 58, description: '세이룬 왕도 왕실 약방의 비약. 사용하면 생명력을 40%, 마력을 20% 회복한다.' }, localMat: { id: 'matSealWax', name: '왕도 봉랍 조각', value: 14, artKey: 'starPact', description: '세이룬 왕도 구간의 폐장터에서만 주워지는 왕실 봉랍 조각.' } },
    { routeIndex: 5, town: '은잎숲', specialty: { id: 'specLeafDew', name: '은잎 이슬', heal: { mp: 30 }, value: 26, price: 28, description: '은잎숲 새벽 잎끝에 맺힌 이슬. 사용하면 마력을 30% 회복한다.' }, localMat: { id: 'matSilverLeaf', name: '은빛 잎사귀', value: 12, artKey: 'wildHerbs', description: '은잎숲 구간의 숲길에서만 떨어지는 은빛 잎사귀.' } },
    { routeIndex: 6, town: '이슬골', specialty: { id: 'specDewVial', name: '이슬골 유리병 이슬', heal: { hp: 16, mp: 22 }, value: 28, price: 30, description: '이슬골 사람들이 새벽마다 받아 모은 이슬 한 병. 사용하면 생명력을 16%, 마력을 22% 회복한다.' }, localMat: { id: 'matSpiderSilk', name: '이슬 맺힌 거미줄', value: 13, artKey: 'bandage', description: '이슬골 구간의 덤불에서만 걷히는 질긴 거미줄.' } },
    { routeIndex: 7, town: '마로스잎터', specialty: { id: 'specHerbBalm', name: '마로스 약초 연고', heal: { hp: 24, mp: 12 }, value: 28, price: 30, description: '마로스잎터 약초지기의 연고. 사용하면 생명력을 24%, 마력을 12% 회복한다.' }, localMat: { id: 'matHerbRoot', name: '이끼 약초 뿌리', value: 13, artKey: 'hareHide', description: '마로스잎터 구간의 고목길에서만 캐지는 약초 뿌리.' } },
    { routeIndex: 8, town: '옹이마루', specialty: { id: 'specKnotCharm', name: '옹이 목각 부적', permanent: { maxHp: 5 }, value: 42, price: 46, artKey: 'villageCharm', description: '옹이마루 목각장이가 고목의 옹이로 깎은 부적. 한 번 지니면 최대 생명력이 영구히 5 오른다.' }, localMat: { id: 'matAmberResin', name: '고목 송진', value: 14, artKey: 'starFragment', description: '옹이마루 구간의 고목에서만 흐르는 호박빛 송진.' } },
    { routeIndex: 9, town: '아르실라', specialty: { id: 'specMoonWater', name: '아르실라 달빛 샘물', heal: { mp: 36 }, value: 32, price: 34, description: '아르실라 성소의 달빛 샘에서 떠 올린 물. 사용하면 마력을 36% 회복한다.' }, localMat: { id: 'matSanctuaryMoss', name: '성소 이끼', value: 14, artKey: 'wildHerbs', description: '아르실라 구간의 사원 터와 늪가에서만 자라는 이끼.' } },
    { routeIndex: 10, town: '카칸뜰', specialty: { id: 'specMarshHoney', name: '카칸 늪꽃 꿀', permanent: { maxMp: 6 }, value: 44, price: 48, artKey: 'villageCharm', description: '카칸뜰 늪꽃에서 딴 진한 꿀. 한 번 먹으면 최대 마력이 영구히 6 오른다.' }, localMat: { id: 'matMarshFlower', name: '늪꽃 꽃잎', value: 14, artKey: 'wildHerbs', description: '카칸뜰 구간의 늪지에서만 피는 늪꽃 꽃잎.' } },
    { routeIndex: 11, town: '데벤울', specialty: { id: 'specRuinInk', name: '데벤 유적 먹물', permanent: { stat: 'intelligence' }, value: 50, price: 56, artKey: 'starScribble', description: '데벤울 유적의 벽먹으로 갈아 만든 먹물. 한 번 마시면 지력이 영구히 1 오른다.' }, localMat: { id: 'matRuinShard', name: '유적 룬 파편', value: 16, artKey: 'sealedRune', description: '데벤울 구간의 유적에서만 주워지는 룬 파편.' } },
    { routeIndex: 12, town: '묵은종터', specialty: { id: 'specBellWine', name: '종지기의 약술', heal: { hp: 26, mp: 18 }, value: 42, price: 44, description: '묵은종터 수도원의 약초 술. 사용하면 생명력을 26%, 마력을 18% 회복한다.' }, localMat: { id: 'matBellShard', name: '떨어진 종 조각', value: 17, artKey: 'sealedRune', description: '묵은종터 구간의 수도원 터에서만 나오는 청동 조각.' } },
    { routeIndex: 13, town: '옛 왕도 드라고니아', specialty: { id: 'specOldCrownWine', name: '옛 왕도 숙성주', heal: { hp: 30, mp: 15 }, value: 44, price: 46, description: '드라고니아 폐허 지하에서 발굴된 숙성주. 사용하면 생명력을 30%, 마력을 15% 회복한다.' }, localMat: { id: 'matDragonGlass', name: '옛 왕도 검은 유리', value: 18, artKey: 'dragonScale', description: '옛 왕도 드라고니아 구간의 왕릉·폐허에서만 나오는 검은 유리.' } },
    { routeIndex: 14, town: '돌심장 성도', specialty: { id: 'specBlackIronWhet', name: '돌심장 흑철 숫돌', permanent: { attack: 1 }, value: 60, price: 66, artKey: 'sealedRune', description: '돌심장 성도 명장이 벼린 흑철 숫돌. 한 번 갈면 공격력이 영구히 1 오른다.' }, localMat: { id: 'matForgeCinder', name: '화덕 숯검정', value: 16, artKey: 'goblinPouch', description: '돌심장 성도 구간의 화덕과 광산에서만 나오는 숯검정.' } },
    { routeIndex: 15, town: '포탄굴뚝', specialty: { id: 'specCinderBread', name: '포탄 화덕 빵', permanent: { maxHp: 7 }, value: 46, price: 50, artKey: 'villageCharm', description: '포탄굴뚝 화덕에서 구워 낸 검은 빵. 한 덩이 먹으면 최대 생명력이 영구히 7 오른다.' }, localMat: { id: 'matChimneyAsh', name: '굴뚝 재가루', value: 16, artKey: 'goblinPouch', description: '포탄굴뚝 구간의 굴뚝과 협곡에서만 걷히는 재가루.' } },
    { routeIndex: 16, town: '무쇠다리', specialty: { id: 'specIronRation', name: '다리지기의 쇠솥 스튜', heal: { hp: 36 }, value: 36, price: 38, description: '무쇠다리 다리지기가 온종일 끓인 스튜. 사용하면 생명력을 36% 회복한다.' }, localMat: { id: 'matBridgeRivet', name: '무쇠 대갈못', value: 17, artKey: 'goblinPouch', description: '무쇠다리 구간의 협곡과 돌산에서만 줍는 묵직한 대갈못.' } },
    { routeIndex: 17, town: '부빈광산촌', specialty: { id: 'specDeepVeinOre', name: '부빈 심맥 광석', permanent: { defense: 1 }, value: 58, price: 64, artKey: 'starFragment', description: '부빈광산촌 깊은 갱도의 심맥 광석. 한 번 벼리면 방어력이 영구히 1 오른다.' }, localMat: { id: 'matMineCrystal', name: '갱도 수정', value: 18, artKey: 'starFragment', description: '부빈광산촌 구간의 광산·지하 수로에서만 빛나는 수정.' } },
    { routeIndex: 18, town: '서리목', specialty: { id: 'specFrostFur', name: '서리목 털안감', permanent: { maxHp: 6 }, value: 56, price: 62, artKey: 'hareHide', description: '서리목 사냥꾼이 갑옷 안에 덧대는 털가죽. 한 번 대면 최대 생명력이 영구히 6 오른다.' }, localMat: { id: 'matFrostPelt', name: '서리 맺힌 털가죽', value: 18, artKey: 'hareHide', description: '서리목 구간의 설산에서만 얻는 두툼한 털가죽.' } },
    { routeIndex: 19, town: '리온봉', specialty: { id: 'specVolcanoPepper', name: '리온 화산 고추', heal: { hp: 38 }, value: 34, price: 36, description: '리온봉 화산흙에서 자란 매운 고추. 사용하면 생명력을 38% 회복한다.' }, localMat: { id: 'matLavaSulfur', name: '용암 유황', value: 18, artKey: 'dragonScale', description: '리온봉 구간의 화산 능선과 설산에서만 나오는 유황.' } },
    { routeIndex: 20, town: '검은모래터', specialty: { id: 'specBlackGlass', name: '검은모래 유리 렌즈', permanent: { stat: 'wisdom' }, value: 62, price: 70, artKey: 'starFragment', description: '검은모래터 가마에서 구운 맑은 렌즈. 한 번 들여다보면 지혜가 영구히 1 오른다.' }, localMat: { id: 'matBlackSand', name: '용암 모래', value: 19, artKey: 'dragonScale', description: '검은모래터 구간의 식은 용암 벌판에서만 거르는 검은 모래.' } },
    { routeIndex: 21, town: '무로스재', specialty: { id: 'specAshTea', name: '무로스 재내음 차', heal: { hp: 12, mp: 34 }, value: 38, price: 40, description: '무로스재의 재향이 스민 차. 사용하면 생명력을 12%, 마력을 34% 회복한다.' }, localMat: { id: 'matAshBlossom', name: '재꽃', value: 20, artKey: 'wildHerbs', description: '무로스재 구간의 설산·사막 황무지에서만 피는 재꽃.' } },
    { routeIndex: 22, town: '등불터', specialty: { id: 'specPilgrimOil', name: '순례자의 등불 기름', heal: { hp: 28, mp: 28 }, value: 52, price: 56, description: '등불터에서 나누는 향 짙은 기름. 상처에 바르고 향을 들이마시면 생명력을 28%, 마력을 28% 회복한다.' }, localMat: { id: 'matLampWick', name: '꺼지지 않는 심지', value: 21, artKey: 'demonShard', description: '등불터 구간의 돌무덤 길에서만 줍는 오래된 심지.' } },
    { routeIndex: 23, town: '용화염 문·신들의 무덤 관문', specialty: { id: 'specGraveRelic', name: '관문 성물', permanent: { maxHp: 6, defense: 1 }, value: 88, price: 96, artKey: 'demonShard', description: '용화염 문 관문에 남은 성물. 한 번 지니면 최대 생명력 6, 방어력 1이 영구히 오른다.' }, localMat: { id: 'matGraveEmber', name: '무덤 불씨', value: 24, artKey: 'dragonScale', description: '관문 구간의 봉인 동굴과 용암 틈에서만 피어오르는 불씨.' } }
  ];
  // ===== 0.5.43 — 마을의 목소리: 마을마다 다른 소문 2종(촌장 · 떠돌이 상인)과 다섯 의뢰인의 말 =====
  //   순서는 ROUTE_TOWNS와 같다. {place}·{monster}·{item} 자리에 이름이 들어가고, {item:을/를}처럼 적으면 조사를 맞춘다.
  const TOWN_VOICES = [
    {
      town: '강물나루',
      rumors: [
        '{place} 쪽 나루터에 {monster:이/가} 어슬렁댄다오. {item:을/를} 물고 있더라는 뱃사공도 있었소.',
        '첫 길이라면 새겨들으시오. {place}에서 {monster:을/를} 만난 장사치가 {item} 얘기만 하고 짐은 다 버리고 왔더군.'
      ],
      givers: {
        guard: '나루에 배가 닿을 때마다 놀란 얼굴이 먼저 내리오. 길부터 틔워야겠소.',
        smith: '닻고리를 벼리려는데 쓸 만한 재료가 없소. 강바람에 쇠가 먼저 녹슬 판이오.',
        herbalist: '물일 하는 분들은 상처가 잘 덧나요. 약에 넣을 것을 좀 구해 주시겠어요?',
        innkeep: '첫 배를 기다리는 손님들이 밤길이 무섭다며 방에서 나오질 않아요.',
        scribe: '나루의 출입 장부에 돌아오지 않은 이름이 늘었습니다. 까닭을 확인해 주십시오.'
      }
    },
    {
      town: '초안여울',
      rumors: [
        '물살이 잦아드는 밤이면 {place}에서 {monster}의 울음이 들린다오. 그 자리에 {item:이/가} 남아 있었다지.',
        '갈대밭을 돌아 {place:을/를} 지나왔소. {monster:이/가} 버티고 있어 {item:은/는} 구경만 하고 왔지.'
      ],
      givers: {
        guard: '갈대가 바람 없이 흔들리면 그건 괴물이오. 요즘은 온종일 흔들리는구려.',
        smith: '여울 징검다리에 박을 쐐기가 모자라오. 단단한 재료라면 가리지 않겠소.',
        herbalist: '안개 낀 날이면 기침하는 아이가 늘어요. 약재가 벌써 바닥을 보입니다.',
        innkeep: '여울 건너던 손님이 신발 한 짝만 신고 뛰어왔어요. 저 길 좀 어떻게 해 주세요.',
        scribe: '여울이 흐려진 날과 괴물이 나온 날이 겹칩니다. 기록을 맞춰 볼 증거가 필요합니다.'
      }
    },
    {
      town: '풍차마루',
      rumors: [
        '풍차 날개가 거꾸로 돈 밤에 {place} 쪽에서 {monster:이/가} 울었소. {item:을/를} 떨어뜨리고 갔다더군.',
        '밀 싣고 {place:을/를} 넘다가 {monster:을/를} 봤지. {item:이/가} 탐났지만 밀가루값이 먼저였소.'
      ],
      givers: {
        guard: '풍차가 멈추면 온 강 지방이 굶소. 언덕길의 괴물부터 치워 주시오.',
        smith: '맷돌 축이 닳아 헛돌고 있소. 단단한 재료를 구해 오면 값을 치르리다.',
        herbalist: '밀가루 먼지에 목이 상한 이들이 많아요. 약에 넣을 것을 구해 주세요.',
        innkeep: '방앗간 일꾼들이 해 지기 전에 방을 다 채워요. 밤길이 무섭다면서요.',
        scribe: '가루로 빻아 낸 자루보다 사라진 자루가 많습니다. 까닭을 적어야 합니다.'
      }
    },
    {
      town: '메벤포구',
      rumors: [
        '곡식 수레가 {place}에서 멈춰 섰소. {monster:이/가} 길을 막고 {item:을/를} 끌고 다닌다는구려.',
        '소금값이 오른 까닭을 아시오? {place}의 {monster} 때문이오. {item:이/가} 거기 있다고들 하더군.'
      ],
      givers: {
        guard: '왕도로 갈 곡식이 부두에 쌓여만 가오. 호위할 사람이 모자라오.',
        smith: '소금기 때문에 연장이 한 철을 못 버티오. 새로 벼릴 재료를 구해 주시오.',
        herbalist: '뱃사람들 손이 소금에 다 갈라졌어요. 연고에 넣을 재료를 부탁드려요.',
        innkeep: '짐꾼들이 외상만 늘리고 길을 못 떠나요. 길이 열려야 저도 셈을 하지요.',
        scribe: '하역 장부와 도착 장부의 수가 맞지 않습니다. 사라진 짐의 행방을 찾아야 합니다.'
      }
    },
    {
      town: '세이룬 왕도',
      rumors: [
        '왕도 성벽 밖이라고 안심할 수는 없소. {place}에 {monster:이/가} 나타났고 {item:이/가} 목격됐다는 보고요.',
        '왕도 장터에서는 {item} 이야기가 한창이오. {place}의 {monster:을/를} 넘어야 손에 쥔다지만.'
      ],
      givers: {
        guard: '왕명으로 순찰을 늘렸으나 사람이 모자라오. 성문 밖을 맡아 주시겠소?',
        smith: '근위대 갑주를 손볼 차례인데 재료 창고가 비었소. 품삯은 왕도답게 치르겠소.',
        herbalist: '왕실 약방에서 약재를 거둬 가 버려 백성에게 쓸 것이 남지 않았어요.',
        innkeep: '세 지방 손님이 다 모이는 집인데, 요즘은 다들 창가에서 길만 내다봐요.',
        scribe: '엘데란 3세 폐하께 올릴 변경 보고서입니다. 풍문이 아니라 확인한 일만 적어야 합니다.'
      }
    },
    {
      town: '은잎숲',
      rumors: [
        '달빛이 닿지 않는 {place}에 {monster:이/가} 들었다네. 은잎 사이로 {item:이/가} 비쳤다고 하지.',
        '나무들이 길을 감추더군요. {place}에서 {monster:을/를} 피하느라 {item:을/를} 눈앞에 두고 왔어요.'
      ],
      givers: {
        guard: '숲은 넓고 파수꾼은 적소. 뿌리를 짓밟는 놈들을 물려 주시오.',
        smith: '은잎 가지는 함부로 베지 않소. 대신 괴물에게서 나온 재료로 연장을 만들지.',
        herbalist: '달빛 아래서만 듣는 약이 있어요. 오늘 밤이 가기 전에 재료가 필요해요.',
        innkeep: '손님들이 숲길에서 노랫소리를 들었대요. 따라간 분은 아직 안 돌아왔고요.',
        scribe: '오래된 나무 이름을 적던 중 발톱 자국을 찾았습니다. 임자를 밝혀 주십시오.'
      }
    },
    {
      town: '이슬골',
      rumors: [
        '이슬 받으러 간 아이가 {place}에서 {monster:을/를} 보고 병을 다 깨고 왔소. {item:이/가} 반짝였다더군.',
        '{place}의 덤불에 {item:이/가} 걸려 있소. 다만 {monster:이/가} 그 아래서 잠을 자오.'
      ],
      givers: {
        guard: '이슬 받는 새벽길이 가장 위험하오. 해 뜨기 전 길목을 비워 주시오.',
        smith: '유리 가마에 넣을 재료가 떨어졌소. 병이 없으면 이슬도 못 받지.',
        herbalist: '이슬이 탁해진 날에는 약효가 반이에요. 대신 쓸 재료를 부탁드려요.',
        innkeep: '손님들이 새벽 산책을 나갔다 헐레벌떡 돌아와요. 방값도 잊고 떠난다니까요.',
        scribe: '이슬의 양과 괴물의 발자국을 나란히 적어 왔습니다. 빈칸 하나만 채워 주십시오.'
      }
    },
    {
      town: '마로스잎터',
      rumors: [
        '약초꾼들이 {place}에 가기를 꺼린다네. {monster:이/가} {item:을/를} 지키고 앉았다는구먼.',
        '사냥꾼 셋이 {place}에서 {monster} 발자국을 쫓았소. 가져온 건 {item} 소문뿐이었지.'
      ],
      givers: {
        guard: '사냥꾼이 쫓기는 신세가 됐소. 길목의 무리를 줄여 주시오.',
        smith: '덫의 이가 다 나갔소. 다시 세울 재료만 있으면 이 마을 솜씨를 보여 주지.',
        herbalist: '이끼 약초만으로는 독이 빠지지 않아요. 괴물에게서 얻는 재료가 꼭 있어야 합니다.',
        innkeep: '약초꾼 손님들이 빈 바구니로 돌아와요. 저녁상도 덩달아 허전하네요.',
        scribe: '약초지기의 채집 일지가 어느 날 뚝 끊겼습니다. 그 뒤를 이어 적어야 합니다.'
      }
    },
    {
      town: '옹이마루',
      rumors: [
        '나무가 {place}에서 신음하오. {monster:이/가} 껍질을 벗기고 {item:을/를} 박아 두었다지.',
        '옹이 속에 숨어 {monster:이/가} 지나가길 기다렸소. {place}에 {item:을/를} 흘리고 가더군.'
      ],
      givers: {
        guard: '나무 위에서는 다 보이지. 오늘은 아래가 괴물로 까맣소. 내려가 주시겠소?',
        smith: '우리는 산 나무를 베지 않소. 대신 괴물의 뼈와 가죽을 깎지. 좀 구해 오시오.',
        herbalist: '고목의 상처에도 약을 발라요. 사람 몫까지 하려면 재료가 늘 모자라죠.',
        innkeep: '사다리를 걷어 올려야 잠이 온다는 손님이 늘었어요. 걷지 않아도 되는 밤이 그리워요.',
        scribe: '나이테에 새겨진 옛일을 옮겨 적고 있습니다. 땅속 기록까지 있으면 맞춰 볼 수 있겠습니다.'
      }
    },
    {
      town: '아르실라',
      rumors: [
        '사원 뿌리 아래 봉인이 뒤척이는 밤이면 {place}에 {monster:이/가} 나온다네. {item}도 그때 모습을 드러낸다지.',
        '순례자들이 {place:을/를} 돌아서 가더군요. {monster}도 무섭지만 {item}에 얽힌 옛말이 더 무섭다나요.'
      ],
      givers: {
        guard: '성소 앞에서 칼을 뽑고 싶진 않소. 놈들이 닿기 전에 길에서 막아 주시오.',
        smith: '성소의 등잔을 고쳐야 하오. 불에 견디는 재료라면 무엇이든 보겠소.',
        herbalist: '달빛 샘물에 섞을 재료가 떨어졌어요. 순례자들이 기다리고 있습니다.',
        innkeep: '기도하러 온 분들이 기도보다 한숨을 더 쉬어요. 길이 험하다고요.',
        scribe: '아엘리온 님께서 뿌리 아래의 일을 숨김없이 적으라 하셨습니다. 직접 본 사람이 필요합니다.'
      }
    },
    {
      town: '카칸뜰',
      rumors: [
        '늪 안개가 {place}까지 올라왔네. 안개 속에 {monster:이/가} 있고 {item:이/가} 반짝였다더군.',
        '{place}에서 발이 빠졌는데 {monster:이/가} 바로 옆을 지나갔소. {item}? 목숨값으로 두고 왔지.'
      ],
      givers: {
        guard: '안개가 걷히길 기다리다간 늦소. 숨은 놈들을 먼저 찾아 주시오.',
        smith: '늪물에 쇠가 삭소. 이 마을 못은 괴물 재료를 섞어야 오래 버티오.',
        herbalist: '늪 벌레에 물린 자리가 가라앉질 않아요. 해독에 쓸 재료를 모아 주세요.',
        innkeep: '안개 낀 날은 손님보다 비명이 먼저 들어와요. 문 두드리는 소리가 겁나요.',
        scribe: '늪에 잠긴 길을 지도에서 지우는 중입니다. 정말 사라진 길인지 확인해 주십시오.'
      }
    },
    {
      town: '데벤울',
      rumors: [
        '울타리 너머 돌문이 또 울었소. {place}에는 {monster:이/가} 섰고, 문틈에서 {item:이/가} 나왔다는구려.',
        '유적 물건을 사겠다는 이가 많소. {item}도 그중 하나인데, {place}의 {monster:이/가} 문제요.'
      ],
      givers: {
        guard: '무너진 돌문에서 나오는 놈들을 막고 있소. 교대할 사람이 없구려.',
        smith: '유적의 쇠는 지금 쇠와 결이 다르오. 견줘 볼 재료를 가져다주시오.',
        herbalist: '유적의 먼지를 마신 사람은 잠을 못 자요. 진정제에 넣을 재료가 모자랍니다.',
        innkeep: '벽 너머에서 긁는 소리가 난다고 손님들이 방을 바꿔 달래요. 남은 방이 없는데요.',
        scribe: '돌문 안쪽 글귀를 절반만 베꼈습니다. 나머지 절반 앞에 무언가 서 있습니다.'
      }
    },
    {
      town: '묵은종터',
      rumors: [
        '치지 않은 종이 {place}에서 울렸소. 가 보니 {monster:이/가} {item:을/를} 쥐고 서 있더라는구려.',
        '{place}에 수도사의 유품이 남았다오. {item}인데, {monster:이/가} 제 것인 양 지키더군.'
      ],
      givers: {
        guard: '종이 울리면 문을 닫는 게 규칙이오. 요즘은 종 없이도 닫고 있소. 나가서 봐 주시오.',
        smith: '떨어진 종을 다시 걸 쇠고리가 없소. 재료만 있으면 하룻밤이면 되오.',
        herbalist: '수도원 약초밭이 묘지가 됐어요. 들어갈 수가 없으니 대신 구해 주세요.',
        innkeep: '손님들이 종소리를 들었다며 새벽에 짐을 싸요. 우리 종은 땅에 누워 있는데요.',
        scribe: '수도원 지하의 장서 목록이 있습니다. 책이 아직 남아 있는지 확인이 필요합니다.'
      }
    },
    {
      town: '옛 왕도 드라고니아',
      rumors: [
        '무너진 왕도에도 사람은 산다오. {place}의 {monster:은/는} 옛 근위병처럼 {item:을/를} 지키고 있지.',
        '폐허에서 주운 물건엔 임자가 있는 법이오. {place}의 {item}, 그 임자가 {monster}라더군.'
      ],
      givers: {
        guard: '성벽은 무너졌어도 지킬 사람은 남았소. 폐허에 둥지 튼 놈들을 몰아내 주시오.',
        smith: '옛 왕도의 화덕을 다시 살렸소. 이제 그 불에 넣을 재료가 필요하오.',
        herbalist: '폐허의 우물은 아직 쓸 수 없어요. 물을 맑힐 재료를 구해 주세요.',
        innkeep: '지붕 있는 방이 셋뿐인데 밤마다 괴물이 그 지붕을 밟고 다녀요.',
        scribe: '칼루소스의 왕도가 어떤 곳이었는지, 돌무더기 아래의 기록부터 되찾아야 합니다.'
      }
    },
    {
      town: '돌심장 성도',
      rumors: [
        '화덕 불빛이 닿지 않는 {place}에 {monster:이/가} 자리 잡았소. {item:을/를} 품고 있다 하오.',
        '성도 명장들도 {item:을/를} 탐내더군. {place}의 {monster:이/가} 순순히 내줄 리는 없지만.'
      ],
      givers: {
        guard: '브로간 님의 명이오. 용화염 문으로 향하는 무리를 길에서 끊으시오.',
        smith: '성도의 화덕은 꺼진 적이 없소. 다만 모루에 올릴 재료가 끊기게 생겼소.',
        herbalist: '화덕 곁에서 일하는 분들은 덴 자리가 마를 날이 없어요. 연고 재료가 급합니다.',
        innkeep: '광부 손님들이 맥주잔을 놓고도 갱도 쪽만 봐요. 무엇을 본 건지 말도 안 하고요.',
        scribe: '<닫힌 문의 맹세>에 덧붙일 새 기록이 필요합니다. 땅 아래의 일을 확인해 주십시오.'
      }
    },
    {
      town: '포탄굴뚝',
      rumors: [
        '굴뚝 연기가 {place} 쪽으로 눕더니 {monster:이/가} 따라왔소. 재 속에 {item:이/가} 묻혔다 하오.',
        '연기를 길잡이 삼아 오다 {place}에서 {monster:을/를} 만났소. {item} 주우려던 내 욕심이 문제였지.'
      ],
      givers: {
        guard: '연기에 가려 망루가 제구실을 못 하오. 가까이 온 놈들부터 치워 주시오.',
        smith: '굴뚝에 금이 갔소. 열을 견딜 재료를 못 구하면 마을 화덕이 다 식소.',
        herbalist: '재를 들이마신 목에는 꿀만으로 부족해요. 괴물에게서 얻는 재료를 섞어야 합니다.',
        innkeep: '굴뚝 위에서 뭔가 내려다본다고 손님들이 창을 다 닫았어요. 연기가 안 빠져요.',
        scribe: '굴뚝마다 연기가 끊긴 시각을 적었더니 한 줄로 이어졌습니다. 무엇이 지나간 걸까요.'
      }
    },
    {
      town: '무쇠다리',
      rumors: [
        '다리 한가운데서 {place:을/를} 내려다보니 {monster:이/가} {item:을/를} 끌고 가더이다.',
        '통행세로 {item:을/를} 내겠다던 자가 {place}에서 {monster:을/를} 만나 빈손으로 왔소.'
      ],
      givers: {
        guard: '다리는 하나뿐이오. 여기가 막히면 산 전체가 갇히오. 건너편을 치워 주시오.',
        smith: '대갈못 하나 빠질 때마다 다리가 한 뼘씩 우는 것 같소. 재료를 가져오시오.',
        herbalist: '협곡 김에 데인 사람이 줄을 섰어요. 식히는 약에 넣을 것이 필요해요.',
        innkeep: '다리를 건너온 손님은 술부터 찾아요. 아래서 뭘 봤는지는 말을 안 하고요.',
        scribe: '다리를 건넌 이와 돌아온 이의 수를 적습니다. 두 수가 달라진 까닭을 찾아 주십시오.'
      }
    },
    {
      town: '부빈광산촌',
      rumors: [
        '갱도 등불이 {place} 앞에서 꺼진다오. {monster:이/가} 있고, 캐다 만 {item}도 그대로라 하오.',
        '광부들은 {place} 이야기에 입을 닫소. {monster:이/가} {item:을/를} 깔고 앉았다는 말만 겨우 들었지.'
      ],
      givers: {
        guard: '갱도 입구는 하나인데 나오는 놈은 끝이 없소. 손을 빌려주시오.',
        smith: '곡괭이 날이 하루를 못 가오. 심맥에 닿으려면 더 독한 재료가 있어야겠소.',
        herbalist: '갱도의 나쁜 공기를 마신 분들이 누워 있어요. 숨길을 틔울 재료를 찾아 주세요.',
        innkeep: '교대 시간이 지나도 빈 잔이 그대로예요. 돌아올 사람들 길을 좀 살펴 주세요.',
        scribe: '갱도 지도에 없는 굴이 하나 생겼습니다. 사람이 판 것은 아닌 듯합니다.'
      }
    },
    {
      town: '서리목',
      rumors: [
        '눈 위의 발자국이 {place}에서 끊겼소. {monster:이/가} 덮친 게요. {item:이/가} 떨어져 있었고.',
        '{place}에서 불을 피우지 마시오. {monster:이/가} 불빛을 보고 오오. {item} 값은 했지만.'
      ],
      givers: {
        guard: '눈이 발자국을 지워 주니 괴물 좋은 일만 하는 셈이오. 오늘 안에 쫓아야 하오.',
        smith: '쇠가 얼면 유리처럼 깨지지. 추위를 견디는 재료를 찾아 주시오.',
        herbalist: '동상 약이 벌써 바닥이에요. 기름기 있는 재료라면 뭐든 좋아요.',
        innkeep: '난로 곁자리를 두고 손님들이 다퉈요. 길이 열려야 자리도 비죠.',
        scribe: '눈 녹은 자리에서 옛 표석이 나왔습니다. 땅속까지 이어지는지 확인해 주십시오.'
      }
    },
    {
      town: '리온봉',
      rumors: [
        '봉우리 바람이 {place}의 {monster} 냄새를 실어 왔소. {item:이/가} 용암빛에 번쩍였다는구려.',
        '바람에 짐을 날리고 {place}까지 쫓아갔더니 {monster:이/가} 있더군. {item:은/는} 그 발밑에 있었소.'
      ],
      givers: {
        guard: '이 바람에는 화살이 휘오. 칼을 들고 가까이 붙을 사람이 필요하오.',
        smith: '용암의 열로 벼린 쇠는 재료를 가리오. 약한 것은 녹아 버리니 잘 골라 오시오.',
        herbalist: '뜨거운 바람과 찬 바람에 번갈아 상한 살은 잘 낫지 않아요. 좋은 재료가 필요해요.',
        innkeep: '바람 소리인 줄 알았는데 문고리가 돌아갔어요. 그 뒤로 아무도 혼자 안 자요.',
        scribe: '산이 울린 날을 적고 있습니다. 용암보다 먼저 움직인 놈이 있습니다.'
      }
    },
    {
      town: '검은모래터',
      rumors: [
        '{place}의 모래가 스스로 움직이오. 그 밑에 {monster:이/가} 있소. {item}도 함께 묻혔고.',
        '가마 불빛에 비친 게 {monster}였소. {place}에서 {item:을/를} 물고 이쪽을 보고 있더군.'
      ],
      givers: {
        guard: '모래밭에서는 소리가 안 나오. 등 뒤를 봐 줄 사람이 필요하오.',
        smith: '가마가 식기 전에 재료를 넣어야 하오. 오늘 밤을 넘기면 벽돌부터 갈라지오.',
        herbalist: '모래 바람에 눈이 상한 이들이 많아요. 씻어 낼 약을 만들어야 해요.',
        innkeep: '침상마다 모래가 버석거린다고들 해요. 그래도 바깥보다는 낫다며 안 나가요.',
        scribe: '모래에 묻힌 석상의 수가 해마다 줄어듭니다. 걸어 나간 것이 아니기를 바랍니다.'
      }
    },
    {
      town: '무로스재',
      rumors: [
        '마지막 고개라 숨길 것도 없소. {place}에 {monster:이/가} 있고, {item:을/를} 가지러 간 이는 못 돌아왔소.',
        '이 고개를 넘는 장사치는 이제 나뿐이오. {place}의 {monster}, 그리고 {item} — 들은 값은 안 받겠소.'
      ],
      givers: {
        guard: '여기를 넘기면 막을 곳이 관문뿐이오. 한 놈이라도 줄여 주시오.',
        smith: '재가 쇠에 스며 날이 푸석하오. 결을 잡아 줄 재료가 있어야겠소.',
        herbalist: '재 냄새가 배면 상처가 검게 변해요. 그걸 막을 재료가 거의 떨어졌습니다.',
        innkeep: '고개를 넘겠다던 손님들이 숙박을 하루씩 늘려요. 벌써 열흘째예요.',
        scribe: '고개를 넘은 이들의 이름을 적습니다. 돌아온 이름을 적는 쪽은 아직 비어 있습니다.'
      }
    },
    {
      town: '등불터',
      rumors: [
        '등불 하나가 {place}에서 꺼졌소. 옆에는 {monster}의 발자국과 {item:이/가} 있었고.',
        '{place:을/를} 지나온 이는 드물지. {monster:이/가} {item:을/를} 품고 길을 막고 있으니.'
      ],
      givers: {
        guard: '떠난 이들의 등불을 지키는 게 우리 일이오. 등불까지 꺼뜨리는 놈들을 맡아 주시오.',
        smith: '등잔을 고칠 쇠도 모자라오. 좋은 재료라면 그대 무기도 손봐 드리리다.',
        herbalist: '여기 오는 분들은 아프다는 말을 안 해요. 그래서 약을 미리 만들어 둬야 해요.',
        innkeep: '돌아오면 마시겠다고 술을 맡긴 손님이 많아요. 선반이 가득 찼어요.',
        scribe: '등불마다 이름이 있습니다. 무덤 아래에서 이름표를 찾으면 알려 주십시오.'
      }
    },
    {
      town: '용화염 문·신들의 무덤 관문',
      rumors: [
        '잿빛 심장이 뛸 때마다 {place}의 {monster:이/가} 고개를 든다오. {item}도 그 고동에 떨린다지.',
        '이곳까지 와서 {item} 값을 묻겠소? {place}에 {monster:이/가} 있소. 살아서 가져오면 그게 값이오.'
      ],
      givers: {
        guard: '문을 지키는 게 우리 일이오. 문밖에서 등을 노리는 놈들을 맡아 주시오.',
        smith: '마지막으로 벼리는 날일지도 모르오. 그러니 재료만큼은 좋은 것을 쓰고 싶소.',
        herbalist: '여기서는 약 한 병이 한 사람 몫의 내일이에요. 재료를 부탁드립니다.',
        innkeep: '마지막 여관이라 다들 편지를 맡기고 가요. 찾으러 올 길은 열어 둬야지요.',
        scribe: '문지기에 관한 기록은 모두 끝이 찢겨 있습니다. 이번에는 끝까지 적고 싶습니다.'
      }
    }
  ];
  for (const sp of TOWN_SPECIALS) {
    const sItem = { ...sp.specialty };
    delete sItem.id;
    DATA.items[sp.specialty.id] = sItem;
    const mItem = { ...sp.localMat, group: '재료' };
    delete mItem.id;
    DATA.items[sp.localMat.id] = mItem;
  }
  // ===== 장비·물약 체계 (0.5.0 — 1~5등급 세트·무기 75종) =====
  //   아이템 등급 1~5: 일반 · 고급 · 희귀 · 영웅 · 전설  (6~10등급 신화/고대/유물/신성/초월은 사용하지 않는다)
  //   방어구: 5세트 × 5부위(갑옷·투구·장갑·신발·방패) = 25종, 같은 세트 2/3/5개 착용 시 세트 효과
  //   무기: 15종(단검·숏소드·롱소드·대검·창·메이스·배틀메이스·사이드·쌍검·활·워해머·도끼·폴엑스·장궁·석궁) × 5등급 = 75종
  //   + 기존 마법 무기 호환: 지팡이·완드 5등급(마법 등급·마법 위력 유지, 75종 체계와 별도)
  const ITEM_GRADE_LABELS = { 1: '일반', 2: '고급', 3: '희귀', 4: '영웅', 5: '전설', 6: '신화' };
  const ITEM_GRADE_ANCHOR = { 1: 1, 2: 9, 3: 20, 4: 32, 5: 46, 6: 64 }; // 등급별 기준 아이템 레벨
  const ITEM_GRADE_REQ = { 1: 1, 2: 6, 3: 12, 4: 18, 5: 24, 6: 38 };
  // 0.5.1 — 15종 무기군별 특성: 공격력(scale)·명중(acc)·치명타(crit)·방어 무시(pen)·회피(eva)·특성어(trait)
  //   단검=낮은 공격/높은 명중·치명, 대검=매우 높은 공격/낮은 명중, 워해머·석궁=방어 무시 등
  const WEAPON_TYPES = [
    { id: 'dagger', group: '단검', stat: 'agility', scale: 0.76, acc: 12, crit: 14, art: 'dagger', trait: '빠른 급소 타격', names: ['낡은 단검', '날카로운 단검', '예리한 단검', '암살자의 단검', '죽음의 단검', '밤을 삼킨 단검'] },
    { id: 'shortsword', group: '숏소드', stat: 'might', scale: 0.86, acc: 7, crit: 4, art: 'sword', trait: '균형 잡힌 기본검', names: ['견습자의 숏소드', '강철의 숏소드', '예리한 숏소드', '기사단의 숏소드', '왕의 숏소드', '첫 왕의 숏소드'] },
    { id: 'longsword', group: '롱소드', stat: 'might', scale: 0.98, acc: 5, crit: 5, art: 'sword', trait: '기사의 정석', names: ['무딘 롱소드', '강철의 롱소드', '명장의 롱소드', '기사왕의 롱소드', '성검 롱소드', '여명의 롱소드'] },
    { id: 'greatsword', group: '대검', stat: 'might', scale: 1.28, acc: -10, crit: 2, art: 'sword', trait: '묵직한 일격', names: ['무거운 대검', '파괴의 대검', '잔혹한 대검', '학살자의 대검', '멸망의 대검', '산을 가른 대검'] },
    { id: 'spear', group: '창', stat: 'might', scale: 1.05, acc: 8, crit: 2, pen: 0.1, art: 'spear', trait: '긴 리치 찌르기', names: ['사냥꾼의 창', '관통의 창', '꿰뚫는 창', '용기사의 창', '용살자의 창', '별을 꿴 창'] },
    { id: 'mace', group: '메이스', stat: 'might', scale: 1.08, acc: 0, crit: 2, pen: 0.15, art: 'axe', trait: '균형 둔기', names: ['무거운 메이스', '강타의 메이스', '파괴의 메이스', '심판의 메이스', '신벌의 메이스', '태초의 메이스'] },
    { id: 'battlemace', group: '배틀메이스', stat: 'might', scale: 1.18, acc: -3, crit: 2, pen: 0.25, art: 'axe', trait: '전투 강타', names: ['전투의 배틀메이스', '강철의 배틀메이스', '파쇄의 배틀메이스', '정복자의 배틀메이스', '파멸의 배틀메이스', '땅울림의 배틀메이스'] },
    { id: 'scythe', group: '사이드', stat: 'might', scale: 1.12, acc: -3, crit: 12, pen: 0.05, art: 'axe', trait: '수확의 치명타', names: ['낡은 사이드', '망령의 사이드', '죽음의 사이드', '사신의 사이드', '영혼 수확자의 사이드', '마지막 수확의 사이드'] },
    { id: 'dualsword', group: '쌍검', stat: 'agility', scale: 0.94, acc: 9, crit: 9, eva: 4, art: 'dagger', trait: '연타 · 회피', names: ['투사의 쌍검', '날카로운 쌍검', '피바람의 쌍검', '광전사의 쌍검', '학살자의 쌍검', '해와 달의 쌍검'] },
    { id: 'bow', group: '활', stat: 'agility', scale: 0.88, acc: 10, crit: 6, art: 'bow', trait: '안정적 원거리', names: ['사냥꾼의 활', '정교한 활', '명중의 활', '명궁의 활', '천공의 활', '바람신의 활'] },
    { id: 'warhammer', group: '워해머', stat: 'might', scale: 1.24, acc: -7, crit: 0, pen: 0.3, art: 'axe', trait: '갑옷 분쇄', names: ['무거운 워해머', '강철의 워해머', '분쇄의 워해머', '거인의 워해머', '천벌의 워해머', '천둥신의 워해머'] },
    { id: 'axe', group: '도끼', stat: 'might', scale: 1.16, acc: -4, crit: 8, pen: 0.05, art: 'axe', trait: '강타 · 출혈', names: ['벌목꾼의 도끼', '날카로운 도끼', '절단의 도끼', '광전사의 도끼', '파괴신의 도끼', '세계수의 도끼'] },
    { id: 'poleaxe', group: '폴엑스', stat: 'might', scale: 1.1, acc: -3, crit: 3, pen: 0.25, art: 'spear', trait: '중장갑 파쇄', names: ['병사의 폴엑스', '강철의 폴엑스', '관통의 폴엑스', '처형자의 폴엑스', '참살의 폴엑스', '용왕의 폴엑스'] },
    { id: 'longbow', group: '장궁', stat: 'agility', scale: 1.04, acc: -2, crit: 10, pen: 0.05, art: 'bow', trait: '묵직한 장궁', names: ['사냥꾼의 장궁', '정교한 장궁', '관통의 장궁', '폭풍의 장궁', '천상의 장궁', '혜성의 장궁'] },
    { id: 'crossbow', group: '석궁', stat: 'agility', scale: 1.05, acc: 4, crit: 3, pen: 0.22, art: 'bow', trait: '장갑 관통', names: ['수렵용 석궁', '강화 석궁', '관통의 석궁', '파괴자의 석궁', '심판의 석궁', '멸악의 석궁'] }
  ];
  const CASTER_WEAPONS = [
    { id: 'staff', group: '지팡이', stat: 'intelligence', scale: 0.82, acc: 5, crit: 0, pen: 0.08, art: 'staff', magic: true, trait: '마력 구현', names: ['마른가지 지팡이', '견습 마법사의 지팡이', '룬새김 지팡이', '별빛 지팡이', '현자의 지팡이', '태초의 지팡이'] },
    { id: 'wand', group: '완드', stat: 'intelligence', scale: 0.72, acc: 10, crit: 2, pen: 0.05, art: 'staff', magic: true, trait: '빠른 주문', names: ['자작나무 완드', '견습 마법사의 완드', '수정 완드', '별무리 완드', '심안의 완드', '별의 심장 완드'] }
  ];
  const ELEMENT_FIRE = { id: 'fire', name: '화염', status: 'burn', statusName: '화상', chance: 35, turns: 2, text: '불길이 스며 화상을 입힙니다.' };
  const ELEMENT_SHOCK = { id: 'shock', name: '번개', status: 'shock', statusName: '감전', chance: 35, turns: 2, text: '전류가 퍼져 감전시킵니다.' };
  const ELEMENT_FROST = { id: 'frost', name: '서리', status: 'slow', statusName: '둔화', chance: 35, turns: 2, text: '서리가 몸을 덮쳐 둔화시킵니다.' };
  // 속성 무기: 이름에 어울리는 4·5등급 무기에 화염(화상)·번개(감전)·서리(둔화)를 부여한다.
  const WEAPON_ELEMENTS = {
    'greatsword-g5': ELEMENT_FIRE,
    'spear-g5': ELEMENT_FIRE,
    'axe-g5': ELEMENT_FIRE,
    'mace-g4': ELEMENT_FIRE,
    'warhammer-g5': ELEMENT_SHOCK,
    'mace-g5': ELEMENT_SHOCK,
    'bow-g5': ELEMENT_SHOCK,
    'crossbow-g5': ELEMENT_SHOCK,
    'longbow-g5': ELEMENT_FROST,
    'scythe-g5': ELEMENT_FROST,
    'dagger-g5': ELEMENT_FROST
  };
  /* ===== 0.5.25 — 영웅(4등급) 액티브 스킬 1개 · 전설(5등급) 액티브 1개 + 전용 패시브 1개 (17계열) =====
   * 규칙: 1~3등급(일반·고급·희귀) = 스킬 0 · 패시브 0 / 영웅(4등급) = 액티브 1개 확정 · 패시브 없음 /
   *       전설(5등급) = 액티브 1개 + 그 계열 전용 전투 패시브 1개 확정.
   * 0.5.0~0.5.24의 계열별 2번째 스킬(예: 그림자 연격·왕도 베기)은 폐지했다. 무기군마다 액티브 1개씩, 총 17개. */
  /* ===== 0.7.0 — 갈래 =====
   * 무기 17종과 방어구 5부위가 모두 '6등급 × 2갈래 = 12개'로 개수가 같다.
   * 첫째 갈래는 묵직하고, 둘째 갈래(id 끝에 b)는 위력이 조금 낮은 대신 더 정확하고 날카롭고 날래다. */
  const LINE_B = {
    prefix: ['길손의', '바람결', '달그림자', '서릿발', '새벽별', '하늘 가르는'],
    weapon: { attack: 0.92, acc: 4, crit: 6, eva: 3 },
    armor: { defense: 0.9, hp: 1.2 }
  };
  const ELEMENT_NEXT = { fire: ELEMENT_FROST, frost: ELEMENT_SHOCK, shock: ELEMENT_FIRE };
  /* 갈래 무기의 5·6등급 속성: 첫째 갈래와 다른 속성이 붙는다. */
  function elementFor(def, g) {
    const own = WEAPON_ELEMENTS[`${def.id}-g${Math.min(5, g)}`];
    return def.line ? own && g >= 5 && ELEMENT_NEXT[own.id] : own;
  }
  /* 무기 위력 보정 [1~6등급] — tools/simulate-weapons.js로 실제 전투를 굴려, 어느 무기를 들어도
   * 같은 등급 평균의 ±15% 안에 들도록 맞춘 값이다. 스킬과 손맛은 그대로 두고 기본 위력만 조절한다. */
  const WEAPON_TUNE = {
    axe: [1.12, 0.9, 0.96, 0.9, 0.95, 0.87],
    axeb: [1.12, 0.84, 0.9, 0.92, 1.0, 0.99],
    battlemace: [1.16, 1.11, 1.09, 1.01, 1.16, 1.21],
    battlemaceb: [1.15, 1.14, 1.08, 0.99, 1.17, 1.24],
    bow: [0.83, 1.03, 0.96, 1.08, 1.04, 0.95],
    bowb: [0.71, 1.02, 0.95, 1.08, 1.07, 0.98],
    crossbow: [0.8, 0.93, 0.86, 0.89, 0.86, 0.78],
    crossbowb: [0.66, 0.89, 0.83, 0.92, 0.84, 0.83],
    dagger: [0.8, 0.86, 0.94, 1.05, 0.91, 0.81],
    daggerb: [0.83, 0.91, 0.98, 1.03, 0.86, 0.82],
    dualsword: [0.68, 0.91, 0.8, 0.87, 0.9, 0.87],
    dualswordb: [0.72, 0.94, 0.83, 0.87, 0.92, 0.85],
    greatsword: [1.51, 1.21, 1.09, 1.02, 1.36, 1.16],
    greatswordb: [1.44, 1.18, 1.16, 1.04, 1.22, 1.34],
    longbow: [0.72, 0.97, 0.94, 1.01, 0.95, 0.97],
    longbowb: [0.82, 0.98, 0.95, 0.99, 0.95, 0.93],
    longsword: [1.15, 0.92, 1.04, 1.09, 1.03, 1.04],
    longswordb: [1.16, 0.99, 1.01, 1.02, 0.99, 1.06],
    mace: [1.0, 0.94, 0.95, 0.9, 0.67, 0.79],
    maceb: [1.04, 0.88, 0.99, 1.1, 0.67, 0.85],
    poleaxe: [1.09, 1.19, 1.14, 1.06, 1.36, 1.47],
    poleaxeb: [1.22, 1.22, 1.03, 0.99, 1.27, 1.42],
    scythe: [1.19, 1.09, 1.08, 0.97, 0.97, 0.88],
    scytheb: [1.11, 1.06, 1.01, 1.03, 0.98, 0.94],
    shortsword: [1.28, 0.97, 1.11, 1.23, 1.37, 1.35],
    shortswordb: [1.31, 0.97, 1.17, 1.22, 1.31, 1.3],
    spear: [0.79, 0.76, 0.9, 0.91, 0.82, 0.83],
    spearb: [0.92, 0.77, 0.81, 0.87, 0.92, 0.86],
    staff: [1.2, 1.43, 1.31, 1.36, 1.38, 1.48],
    staffb: [1.21, 1.4, 1.36, 1.44, 1.32, 1.46],
    wand: [1.16, 1.08, 1.23, 1.29, 1.21, 1.2],
    wandb: [1.08, 1.14, 1.28, 1.31, 1.31, 1.26],
    warhammer: [1.15, 1.13, 1.08, 0.95, 1.11, 1.24],
    warhammerb: [1.22, 1.06, 1.09, 0.99, 1.02, 1.1]
  };
  const SKILL_STATUS = { burn: '화상', shock: '감전', slow: '둔화' };
  const SKILL_LIBRARY = {
    dagger: [
      { id: 'dagger-vitals', name: '단검 급소 찌르기', mp: 3, cooldown: 1, power: 1.55, acc: 95, pierce: 0.5, desc: '방어력 절반만 적용하는 급소 일격' }
    ],
    shortsword: [
      { id: 'short-flurry', name: '속검 연격', mp: 3, cooldown: 1, power: 1.45, acc: 95, desc: '빠르게 두 번 그어 내는 속검 연격' }
    ],
    longsword: [
      { id: 'long-doom', name: '단죄의 장검격', mp: 4, cooldown: 2, power: 1.65, acc: 92, critBonus: 10, desc: '죄를 묻듯 내리치는 단죄의 장검격' }
    ],
    greatsword: [
      { id: 'great-crush', name: '대검 분쇄격', mp: 5, cooldown: 2, power: 1.95, acc: 85, desc: '무게를 실어 내리치는 대검 분쇄격' }
    ],
    spear: [
      { id: 'spear-pierce', name: '장창 관통 찌르기', mp: 3, cooldown: 1, power: 1.6, acc: 92, pierce: 0.4, desc: '방어를 뚫고 곧게 찌르는 장창 관통' }
    ],
    mace: [
      { id: 'mace-holy', name: '성철퇴 강타', mp: 4, cooldown: 2, power: 1.55, acc: 92, status: 'shock', chance: 30, desc: '성스러운 빛을 실어 감전을 남기는 강타' }
    ],
    battlemace: [
      { id: 'battle-crush', name: '전투철퇴 갑옷 파쇄', mp: 3, cooldown: 1, power: 1.65, acc: 90, pierce: 0.35, desc: '강철 갑옷째 부수는 갑옷 파쇄' }
    ],
    scythe: [
      { id: 'scythe-ghost', name: '사신낫 영혼 베기', mp: 4, cooldown: 2, power: 1.65, acc: 92, heal: 0.2, desc: '혼령을 베어 생명력을 20% 되찾는다' }
    ],
    dualsword: [
      { id: 'dual-blood', name: '쌍검 핏빛 교차', mp: 4, cooldown: 1, power: 1.85, acc: 92, desc: '두 자루가 엇갈려 피어나는 핏빛 교차' }
    ],
    bow: [
      { id: 'bow-pierce', name: '단궁 관통 사격', mp: 3, cooldown: 1, power: 1.5, acc: 95, pierce: 0.3, desc: '화살이 갑옷을 꿰뚫는 관통 사격' }
    ],
    warhammer: [
      { id: 'hammer-crush', name: '전투망치 분쇄타', mp: 5, cooldown: 2, power: 1.95, acc: 85, desc: '워해머를 전신으로 내리찍는 분쇄타' }
    ],
    axe: [
      { id: 'axe-fury', name: '전투도끼 광폭 베기', mp: 3, cooldown: 1, power: 1.75, acc: 90, desc: '힘껏 가로지르는 광폭한 베기' }
    ],
    poleaxe: [
      { id: 'pole-execute', name: '장도끼 처형 베기', mp: 4, cooldown: 2, power: 1.75, acc: 90, critBonus: 8, desc: '처형대의 도끼처럼 내려찍는 처형 베기' }
    ],
    longbow: [
      { id: 'longbow-storm', name: '장궁 폭풍 사격', mp: 5, cooldown: 2, power: 1.7, acc: 92, desc: '폭풍을 실어 먼 곳을 꿰뚫는 폭풍 사격' }
    ],
    crossbow: [
      { id: 'cross-steel', name: '석궁 강철 볼트', mp: 4, cooldown: 2, power: 1.8, acc: 92, desc: '강철 볼트를 기계음과 함께 내지른다' }
    ],
    /* 마법 무기(지팡이·완드)도 영웅·전설 등급에는 무기 스킬이 붙는다(0.5.16 #2099). */
    staff: [
      { id: 'staff-burst', name: '지팡이 마력 폭발', mp: 5, cooldown: 2, power: 1.75, acc: 90, desc: '지팡이 끝에 모은 마력을 터뜨리는 일격' }
    ],
    wand: [
      { id: 'wand-flurry', name: '마법봉 주문 연사', mp: 4, cooldown: 1, power: 1.6, acc: 93, desc: '완드를 휘둘러 짧은 주문을 잇달아 터뜨린다' }
    ]
  };
  /* 0.5.25 — 전설(5등급) 무기 전용 패시브 17종. effects의 수치를 game.js 전투 훅이 그대로 읽어 실제로 발동한다. */
  const PASSIVE_LIBRARY = {
    dagger: { id: 'passive-dagger', name: '그림자 보법', short: '회피 +8% · 첫 공격 치명 +15%', effects: { evasion: 8, firstCrit: 15 } },
    shortsword: { id: 'passive-shortsword', name: '기민한 반격', short: '방어·회피 후 다음 공격 +25%', effects: { counterAfterGuard: 0.25 } },
    longsword: { id: 'passive-longsword', name: '왕도의 기품', short: '생명력 70% 이상 시 공격 +12%', effects: { highHpThreshold: 0.7, highHpBonus: 0.12 } },
    greatsword: { id: 'passive-greatsword', name: '무거운 여파', short: '명중 시 적 방어 15% 감소 · 1턴', effects: { hitDefenseDown: 0.15, hitDefenseDownTurns: 1 } },
    spear: { id: 'passive-spear', name: '긴 사거리', short: '첫 턴 회피 +15% · 명중 +10%', effects: { firstTurnEvasion: 15, firstTurnAccuracy: 10 } },
    mace: { id: 'passive-mace', name: '성스러운 가호', short: '매 턴 생명력 2% 회복', effects: { regenHpPct: 0.02 } },
    battlemace: { id: 'passive-battlemace', name: '파갑의 잔향', short: '치명 시 방어 무시 +25%', effects: { critPierce: 0.25 } },
    scythe: { id: 'passive-scythe', name: '영혼 수확', short: '적중 피해 8% 흡혈', effects: { lifestealPct: 0.08 } },
    dualsword: { id: 'passive-dualsword', name: '피의 가속', short: '20% 확률 추가 타격', effects: { extraHitChance: 0.2, extraHitMult: 0.6 } },
    bow: { id: 'passive-bow', name: '매의 눈', short: '명중 +10% · 치명 피해 +20%', effects: { accuracy: 10, critDamage: 0.2 } },
    warhammer: { id: 'passive-warhammer', name: '철갑 진동', short: '적 공격력 10% 감소 · 1턴', effects: { hitAttackDown: 0.1, hitAttackDownTurns: 1 } },
    axe: { id: 'passive-axe', name: '피의 갈증', short: '생명력 50% 이하 시 공격 +18%', effects: { lowHpThreshold: 0.5, lowHpBonus: 0.18 } },
    poleaxe: { id: 'passive-poleaxe', name: '처형인의 숨결', short: '적 생명력 25% 이하 시 피해 +20%', effects: { executeThreshold: 0.25, executeBonus: 0.2 } },
    longbow: { id: 'passive-longbow', name: '저격의 집중', short: '첫 공격 피해 +35%', effects: { firstAttackBonus: 0.35 } },
    crossbow: { id: 'passive-crossbow', name: '연속 장전', short: '스킬 재사용 -1턴 · 25% 확률로 다음 턴 즉시 재사용', effects: { cooldownReduce: 1, instantReuseChance: 0.25 } },
    staff: { id: 'passive-staff', name: '마력 순환', short: '매 턴 생명력 2% · 마력 1~2 회복', effects: { regenHpPct: 0.02, regenMpMin: 1, regenMpMax: 2 } },
    wand: { id: 'passive-wand', name: '비전 잔영', short: '스킬 사용 시 25% 확률로 1회 추가 발동 (마력 추가 소모 없음)', effects: { extraCastChance: 0.25, extraCastMult: 1 } }
  };
  function hash01(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967296;
  }
  /* 0.5.25 — 등급별 무기 스킬/패시브 규칙 (전수 확정, 확률 없음)
   *   1~3등급: 액티브 0 · 패시브 0 / 4등급 영웅: 해당 계열 액티브 1개 / 5등급 전설: 액티브 1개 + 해당 계열 전용 패시브 1개 */
  function rollWeaponSkills(familyId, grade) {
    const lib = SKILL_LIBRARY[familyId];
    if (!lib || !lib.length || grade <= 3) return [];
    /* 신화(6등급)는 같은 스킬이 한층 세다. */
    return [grade >= 6 ? { ...lib[0], power: Math.round(lib[0].power * 115) / 100 } : { ...lib[0] }];
  }
  function rollWeaponPassive(familyId, grade) {
    const p = PASSIVE_LIBRARY[familyId];
    if (!p || grade < 5) return null;
    return { ...p, effects: { ...p.effects } };
  }
  /* 0.5.18(#2319) — 요구 레벨 15 이상 장비(실제로는 g4 levelReq 18 · g5 levelReq 24)의 전투 능력치를 일부 10% 하향한다.
   * 사용자 요청 "요구레벨 10중반 20초반 정도부터 … 능력치들을 하단 10% 하향조정". 경계는 levelReq >= 15로 두었고,
   * 현재 요구 레벨 분포(1·6·12·18·24)상 g1~g3(1/6/12)는 그대로, g4(18)·g5(24)의 공격력·방어력·마법 위력·생명력·마력 보너스·능력치 보너스·세트 효과에 ×0.90(반올림, 최소 1)을 적용한다. */
  const ITEM_STAT_NERF_MIN_REQ = 15;
  const ITEM_STAT_NERF_MULT = 0.9;
  const nerfItemStat = v => (typeof v === 'number' && v > 0 ? Math.max(1, Math.round(v * ITEM_STAT_NERF_MULT)) : v);
  const itemNerfScaleForReq = req => ((Number(req) || 1) >= ITEM_STAT_NERF_MIN_REQ ? ITEM_STAT_NERF_MULT : 1);
  /* 0.5.26 — 방어구 1~5등급 개편. 0.5.18의 g4·g5 ×0.90 하향을 방어구에서는 거두고(무기 하향은 유지),
   * 갑옷(무게 1.6 · 중갑) 기준 등급별 목표 방어력·생명력을 고정한 뒤 다른 부위는 무게·분류 비율로 파생한다.
   *   갑옷 기준: g1 6/8 · g2 32/18 · g3 68/32 · g4 105/55 · g5 155/85
   * 4등급 영웅(은빛 수호자)은 부위별 전투 턴 생명력 재생(regenHp): 갑옷 4 · 방패/투구 3 · 장갑/신발 2 (합 14).
   * 5등급 전설(용맹한 성기사)은 부위별 흡혈(lifesteal %): 갑옷 4 · 방패/투구 3 · 장갑/신발 2 (합 14%).
   * 경갑(장갑·신발)에도 등급별 생명력 보너스를 더하되(갑옷 대비 0.7배), 민첩 보너스는 유지한다. */
  const ARMOR_CHEST_ANCHOR = {
    1: { defense: 6, hp: 8 },
    2: { defense: 32, hp: 18 },
    3: { defense: 68, hp: 32 },
    4: { defense: 105, hp: 55 },
    5: { defense: 155, hp: 85 },
    6: { defense: 235, hp: 140 }
  };
  const ARMOR_HERO_REGEN = { armor: 4, shield: 3, helmet: 3, gloves: 2, boots: 2 };
  const ARMOR_LEGEND_LIFESTEAL = { armor: 4, shield: 3, helmet: 3, gloves: 2, boots: 2 };
  const ARMOR_SETS = [
    { id: 'set-1', grade: 1, name: '낡은 모험가 세트', levelReq: 1, ilvl: 1, bonuses: { 2: { hp: 12 }, 3: { defense: 4 }, 5: { hp: 20, damageReduction: 3 } } },
    { id: 'set-2', grade: 2, name: '견습 기사의 세트', levelReq: 6, ilvl: 9, bonuses: { 2: { defense: 6 }, 3: { hp: 28 }, 5: { attack: 4, hp: 40 } } },
    { id: 'set-3', grade: 3, name: '강철의 기사 세트', levelReq: 12, ilvl: 20, bonuses: { 2: { defense: 12 }, 3: { hp: 50 }, 5: { attack: 6, damageReduction: 6 } } },
    { id: 'set-4', grade: 4, name: '은빛 수호자 세트', levelReq: 18, ilvl: 32, bonuses: { 2: { defense: 20 }, 3: { hp: 85, mp: 18 }, 5: { attack: 10, critical: 6, damageReduction: 10 } } },
    { id: 'set-5', grade: 5, name: '용맹한 성기사 세트', levelReq: 24, ilvl: 46, bonuses: { 2: { defense: 30, hp: 100 }, 3: { attack: 14, critical: 8 }, 5: { attack: 24, defense: 20, damageReduction: 16, hp: 220, mp: 40 } } },
    { id: 'set-6', grade: 6, name: '신들의 파수꾼 세트', levelReq: 38, ilvl: 64, bonuses: { 2: { defense: 46, hp: 150 }, 3: { attack: 20, critical: 9 }, 5: { attack: 32, defense: 34, damageReduction: 18, hp: 320, mp: 50 } } },
    /* 0.7.0 — 둘째 갈래: 막아 내기보다 피하고 찌르는 세트 */
    { id: 'set-1b', line: 'b', grade: 1, name: '떠돌이 길잡이 세트', levelReq: 1, ilvl: 1, bonuses: { 2: { evasion: 2 }, 3: { critical: 3 }, 5: { attack: 1, evasion: 4 } } },
    { id: 'set-2b', line: 'b', grade: 2, name: '바람결 척후병 세트', levelReq: 6, ilvl: 9, bonuses: { 2: { evasion: 3 }, 3: { critical: 4, hp: 12 }, 5: { attack: 5, evasion: 5 } } },
    { id: 'set-3b', line: 'b', grade: 3, name: '달그림자 추적자 세트', levelReq: 12, ilvl: 20, bonuses: { 2: { evasion: 4 }, 3: { critical: 6, hp: 24 }, 5: { attack: 9, evasion: 7 } } },
    { id: 'set-4b', line: 'b', grade: 4, name: '서릿발 순찰대 세트', levelReq: 18, ilvl: 32, bonuses: { 2: { evasion: 5 }, 3: { critical: 8, hp: 45, mp: 18 }, 5: { attack: 15, evasion: 9, critDamage: 15 } } },
    { id: 'set-5b', line: 'b', grade: 5, name: '새벽별 방랑자 세트', levelReq: 24, ilvl: 46, bonuses: { 2: { evasion: 6, hp: 60 }, 3: { attack: 18, critical: 10 }, 5: { attack: 30, evasion: 10, critDamage: 25, hp: 120, mp: 40 } } },
    { id: 'set-6b', line: 'b', grade: 6, name: '하늘길 유랑자 세트', levelReq: 38, ilvl: 64, bonuses: { 2: { evasion: 7, hp: 90 }, 3: { attack: 26, critical: 11 }, 5: { attack: 42, evasion: 12, critDamage: 35, hp: 180, mp: 50 } } }
  ];
  const ARMOR_PIECES = [
    { id: 'armor', group: '갑옷', noun: '갑옷', weight: 1.6, armorClass: '중갑' },
    { id: 'helmet', group: '투구', noun: '투구', weight: 0.9, armorClass: '중갑' },
    { id: 'gloves', group: '장갑', noun: '장갑', weight: 0.65, armorClass: '경갑' },
    { id: 'boots', group: '신발', noun: '신발', weight: 0.65, armorClass: '경갑' },
    { id: 'shield', group: '방패', noun: '방패', weight: 1.2, armorClass: '중갑' }
  ];
  const POTION_GRADES = ['미약한', '순한', '맑은', '진한', '농축된', '정제된', '영험한', '신비한', '성스러운', '별빛'];
  const ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'];
  /* 0.7.0 — 등급별 장비 기준가. 그 등급을 쓰는 구간에서 마을 하나를 지나며 버는 은화에 맞춘다(상점가는 이 값의 2.75배). */
  const GEAR_VALUE = { 1: 5, 2: 20, 3: 62, 4: 140, 5: 300, 6: 640 };
  const generatedBases = [];
  const elementText = el => `${el.name} 속성 — ${el.statusName}(${el.turns}턴) ${el.chance}%`;
  function buildWeapon(def, g) {
    const ilvl = ITEM_GRADE_ANCHOR[g],
      line = def.line ? LINE_B.weapon : { attack: 1, acc: 0, crit: 0, eva: 0 },
      key = def.id + (def.line || ''),
      id = `${key}-g${g}`,
      name = def.line ? `${LINE_B.prefix[g - 1]} ${def.group}` : def.names[g - 1],
      tune = (WEAPON_TUNE[key]?.[g - 1] || 1) * line.attack,
      acc = def.acc + line.acc,
      crit = (def.crit || 0) + line.crit,
      eva = (def.eva || 0) + line.eva,
      /* 0.5.18(#2319) — 요구 레벨 15 이상(g4·g5)은 공격력·마법 위력·능력치 보너스를 ×0.90 한다(가격·요구 레벨·스킬은 그대로). */
      nerfScale = itemNerfScaleForReq(ITEM_GRADE_REQ[g]),
      attack = Math.max(1, Math.round(Math.round((2 + 2 * ilvl) * def.scale * tune) * nerfScale)),
      rawStatBonus = Math.max(0, Math.floor(ilvl / 15)),
      statBonus = { [def.stat]: rawStatBonus > 0 ? Math.max(1, Math.round(rawStatBonus * nerfScale)) : 0 },
      magicTier = def.magic ? (ilvl >= 32 ? 3 : ilvl >= 20 ? 2 : 1) : undefined,
      magicPower = def.magic ? Math.round(Math.round(4 + ilvl * (def.id === 'wand' ? 1.5 : 2)) * nerfScale * line.attack) : undefined,
      element = elementFor(def, g) || undefined,
      value = GEAR_VALUE[g],
      skills = rollWeaponSkills(def.id, g),
      passive = rollWeaponPassive(def.id, g);
    DATA.items[id] = {
      name,
      group: def.group,
      slot: 'weapon',
      tier: g,
      grade: g,
      gradeLabel: ITEM_GRADE_LABELS[g],
      itemLevel: g,
      levelReq: ITEM_GRADE_REQ[g],
      attack,
      statBonus,
      family: def.id,
      weaponStat: def.stat,
      accuracyBonus: acc,
      critBonus: crit,
      armorPen: def.pen || 0,
      evasionBonus: eva,
      weaponTrait: def.trait || '',
      magicTier,
      magicPower,
      element,
      skills,
      passive,
      artFamily: def.art,
      value,
      description: `${ITEM_GRADE_LABELS[g]} 등급 · ${def.trait ? def.trait + ' · ' : ''}공격력 +${attack}${acc ? ` · 명중 ${acc > 0 ? '+' : ''}${acc}%` : ''}${crit ? ` · 치명 +${crit}%` : ''}${def.pen ? ` · 방어 무시 ${Math.round(def.pen * 100)}%` : ''}${def.eva ? ` · 회피 +${def.eva}%` : ''}${statBonus[def.stat] ? ` · ${def.stat === 'might' ? '힘' : def.stat === 'agility' ? '민첩' : '지력'} +${statBonus[def.stat]}` : ''}${def.magic ? ` · 마법 등급 ${magicTier} · 마법 위력 +${magicPower}` : ''}${element ? ` · ${elementText(element)}` : ''} · 스킬 ${skills.length ? skills.map(x => x.name).join(' / ') : '없음'}${passive ? ` · 패시브 ${passive.name} — ${passive.short}` : ''} · 요구 레벨 ${ITEM_GRADE_REQ[g]}`
    };
    generatedBases.push(id);
  }
  for (const def of [...WEAPON_TYPES, ...CASTER_WEAPONS])
    for (let g = 1; g <= 6; g++) {
      buildWeapon(def, g);
      buildWeapon({ ...def, line: 'b' }, g);
    }
  function buildArmor(set, piece) {
    const g = set.grade,
      ilvl = set.ilvl,
      line = set.line ? LINE_B.armor : { defense: 1, hp: 1 },
      id = `${piece.id}${set.line || ''}-g${g}`,
      setPrefix = set.name.replace(/ 세트$/, ''),
      name = `${setPrefix} ${piece.noun}`,
      anchor = ARMOR_CHEST_ANCHOR[g],
      /* 갑옷(중갑 · 무게 1.6) 기준 비율: 방어력은 무게 × 분류 배율(중갑 1.1 / 경갑 0.9),
       * 생명력은 중갑은 무게 비율, 경갑은 그 0.7배로 완만하게 오른다. */
      defRatio = (piece.weight * (piece.armorClass === '중갑' ? 1.1 : 0.9)) / (1.6 * 1.1),
      hpRatio = (piece.weight / 1.6) * (piece.armorClass === '중갑' ? 1 : 0.7),
      /* 부동소수점 오차로 4.5가 4.4999…가 되지 않도록 +1e-9 후 반올림(반올림 규칙 고정) */
      power = Math.max(1, Math.round(anchor.defense * defRatio * line.defense + 1e-9)),
      hpBonus = Math.max(1, Math.round(anchor.hp * hpRatio * line.hp + 1e-9)),
      statBonus =
        piece.armorClass === '중갑'
          ? {}
          : { agility: Math.max(1, Math.round(piece.weight * (0.5 + ilvl / 20))) },
      regenHp = g === 4 ? ARMOR_HERO_REGEN[piece.id] || 0 : 0,
      lifesteal = g >= 5 ? ARMOR_LEGEND_LIFESTEAL[piece.id] || 0 : 0,
      value = Math.max(2, Math.round((GEAR_VALUE[g] * (piece.weight + 0.4)) / 2)),
      extraText = `${regenHp ? ` · 전투 턴마다 생명력 +${regenHp}` : ''}${lifesteal ? ` · 흡혈 ${lifesteal}%` : ''}`;
    DATA.items[id] = {
      name,
      group: piece.group,
      slot: piece.id,
      tier: g,
      grade: g,
      gradeLabel: ITEM_GRADE_LABELS[g],
      itemLevel: g,
      levelReq: set.levelReq,
      defense: power,
      ...(hpBonus ? { hpBonus } : {}),
      ...(regenHp ? { regenHp } : {}),
      ...(lifesteal ? { lifesteal } : {}),
      statBonus,
      family: piece.id,
      armorClass: piece.armorClass,
      setId: set.id,
      setName: set.name,
      setPiece: piece.id,
      value,
      description: `${set.name} · ${ITEM_GRADE_LABELS[g]} 등급 · ${piece.armorClass} · 방어력 +${power}${statBonus.agility ? ` · 민첩 +${statBonus.agility}` : ''}${hpBonus ? ` · 생명력 +${hpBonus}` : ''}${extraText} · 요구 레벨 ${set.levelReq}`
    };
    generatedBases.push(id);
  }
  for (const set of ARMOR_SETS) for (const piece of ARMOR_PIECES) buildArmor(set, piece);
  for (let i = 0; i < 50; i++) {
    const ilvl = i + 1,
      band = Math.floor(i / 5),
      step = i % 5,
      heal = Math.min(80, 20 + ilvl),
      common = { tier: ilvl, itemLevel: ilvl, levelReq: 1 + Math.floor((i * 29) / 49) },
      nn = String(i).padStart(2, '0');
    DATA.items[`hp-potion-${nn}`] = {
      name: `${POTION_GRADES[band]} 생명력 영약 ${ROMAN[step]}`,
      group: '생명력 회복제',
      heal: { hp: heal },
      ...common
    };
    DATA.items[`mp-potion-${nn}`] = {
      name: `${POTION_GRADES[band]} 마력 영약 ${ROMAN[step]}`,
      group: '마력 회복제',
      heal: { mp: heal },
      ...common
    };
    generatedBases.push(`hp-potion-${nn}`, `mp-potion-${nn}`);
  }
  /* 0.5.16(#2121) — 옛 하급/상급(-low/-high) 품질 변종을 폐기했다. 아이템은 1~5등급(일반·고급·희귀·영웅·전설)
   * 단일 기준만 쓴다. 옛 세이브의 품질 장비 ID는 upgradeSavedCharacter()가 기본 등급 장비로 옮긴다. */

  // 옛 세이브(이름으로 장비를 기록하던 시절)를 새 ID로 옮기기 위한 이름 표. 옛 이름 규칙을 그대로 재현한다.
  const itemParts = [
    '잿바람',
    '은월',
    '검은별',
    '서리',
    '붉은언덕',
    '왕실',
    '고대룬',
    '새벽',
    '황혼',
    '용심장',
    '철맥',
    '달그늘',
    '별무리',
    '폭풍',
    '망각',
    '수호자의',
    '재의',
    '깊은숲',
    '핏빛',
    '왕관',
    '불씨',
    '갈대',
    '유령',
    '천둥',
    '뿌리',
    '서약',
    '수몰',
    '바위',
    '휘어진',
    '비취',
    '순례자의',
    '봉인된',
    '백은',
    '황금',
    '그림자',
    '화산',
    '겨울',
    '푸른',
    '붉은',
    '무명',
    '일곱별',
    '사냥꾼의',
    '대장장이의',
    '추방자의',
    '용사냥꾼의',
    '달빛',
    '성자의',
    '나그네의',
    '왕비의',
    '장막'
  ];

  const legacyItemNames = (() => {
    let cache = null;
    return () => {
      if (cache) return cache;
      const part = p =>
        p
          .replace('붉은언덕', '붉은 언덕')
          .replace('깊은숲', '깊은 숲')
          .replace('검은별', '검은 별')
          .replace('일곱별', '일곱 별');
      const nm = (p, noun) => {
        const c = part(p);
        if (c.endsWith('의')) return c + ' ' + noun;
        if (['붉은', '푸른', '휘어진', '봉인된'].includes(c)) return c + ' ' + noun;
        return c + '의 ' + noun;
      };
      const oldFamilies = [
        ['helmet', '투구', true],
        ['armor', '갑옷', true],
        ['gloves', '장갑', true],
        ['sword', '검', false],
        ['dao', '도', false],
        ['spear', '창', false],
        ['axe', '도끼', false],
        ['greatsword', '대검', false],
        ['bow', '활', false],
        ['dagger', '단검', false],
        ['staff', '지팡이', false],
        ['wand', '완드', false],
        ['shield', '방패', true]
      ];
      cache = {};
      oldFamilies.forEach(([fid, noun, armor], fi) => {
        for (let i = 0; i < 50; i++) {
          const tier = i + 1,
            cls = armor ? (fid === 'shield' || tier % 2 === 0 ? '중갑' : '경갑') : null,
            base = nm(itemParts[(i * 13 + fi * 17) % itemParts.length], noun),
            full = cls ? `${cls} ${base}` : base,
            id = `${fid}-${String(i).padStart(2, '0')}`;
          cache[full] = id;
          // 0.5.16(#2121) — 옛 '하급/상급' 이름도 기본 장비로 옮긴다(품질 변종 폐기).
          cache['하급 ' + full] = id;
          cache['상급 ' + full] = id;
        }
      });
      for (let i = 0; i < 50; i++) {
        const hp = nm(itemParts[(i * 7) % 50], '생명력 영약'),
          mp = nm(itemParts[(i * 11 + 5) % 50], '마력 영약');
        cache[hp] = `hp-potion-${String(i).padStart(2, '0')}`;
        cache[mp] = `mp-potion-${String(i).padStart(2, '0')}`;
        cache['하급 ' + hp] = cache[hp];
        cache['상급 ' + hp] = cache[hp];
        cache['하급 ' + mp] = cache[mp];
        cache['상급 ' + mp] = cache[mp];
      }
      return cache;
    };
  })();

  Object.assign(
    ITEM_BY_NAME,
    Object.fromEntries(Object.entries(DATA.items).map(([id, item]) => [item.name, { id, ...item }]))
  );
  regions.forEach(r => {
    r.monsters = Object.keys(monsters).filter(id => monsters[id].regionId === r.id);
    r.tier = monsterTierForLevel(r.level);
    r.gradeLabel = MONSTER_TIERS[r.tier].title;
  });
  const TIER_MONSTER_KINDS = Object.fromEntries(
    Object.entries(rosterByTier).map(([t, list]) => [t, list.map(s => s.name)])
  );
  // 0.5.17 — 종 이름 → 서식 지형 태그(로스터 원본 기준)
  const BIOME_BY_MONSTER = Object.fromEntries(MONSTER_ROSTER.map(([name, , , , , biomes = []]) => [name, biomes]));
  // 0.5.17 — 지형 분류별로 그 지형에 서식하는 종 이름 목록(지형×티어 감사·문서용)
  const MONSTERS_BY_BIOME = Object.fromEntries(
    BIOME_KEYS.map(b => [b, MONSTER_ROSTER.filter(row => (row[5] || []).includes(b)).map(row => row[0])])
  );
  window.CROWN_WORLD = {
    MATERIAL_GROUPS,
    MATERIAL_TIERS,
    materialIdFor,
    kingdom,
    kingdoms,
    provinces: kingdoms,
    ROUTE_LEVELS,
    ROUTE_GROUPS,
    routeTownLevel,
    routeFieldLevel,
    ROUTE_LEGS,
    FIELDS_PER_LEG,
    FIELD_LEVEL_SHIFT,
    FIELD_SHIFT_FROM_LEG,
    LATE_FIELDS_PER_LEG,
    routeLegFieldCount,
    routeLegFields,
    townMonsterLevel,
    FIELD_BIOME_BY_CLASS,
    TOWN_SPECIALS,
    TOWN_VOICES,
    villages,
    regions,
    monsters,
    families: [...WEAPON_TYPES, ...CASTER_WEAPONS, ...ARMOR_PIECES],
    placeNames,
    legacyItemNames,
    MONSTER_TIERS,
    MONSTER_GRADE_WEIGHTS,
    MONSTER_GRADE_ORDER,
    MONSTER_GRADE_INFO,
    MONSTER_ROSTER,
    LATE_ROSTER,
    MONSTER_EXCLUDED,
    WORLD_ACTS,
    ACT_FINAL_REWARD,
    actForLevel,
    TIER_MONSTER_KINDS,
    BIOME_LABELS,
    BIOME_KEYS,
    BIOME_BY_MONSTER,
    MONSTERS_BY_BIOME,
    monsterTierForLevel,
    MONSTER_TRAIT_RULES,
    monsterTraitFor,
    expectedDropGrade,
    monsterSpecialFor,
    ITEM_GRADE_LABELS,
    ITEM_GRADE_ANCHOR,
    ITEM_GRADE_REQ,
    ITEM_STAT_NERF_MIN_REQ,
    ITEM_STAT_NERF_MULT,
    ARMOR_CHEST_ANCHOR,
    GEAR_VALUE,
    WEAPON_TUNE,
    lateMonsterMult,
    LINE_B,
    ARMOR_HERO_REGEN,
    ARMOR_LEGEND_LIFESTEAL,
    WEAPON_TYPES,
    CASTER_WEAPONS,
    WEAPON_ELEMENTS,
    ARMOR_SETS,
    ARMOR_PIECES,
    SKILL_LIBRARY,
    PASSIVE_LIBRARY,
    SKILL_STATUS,
    rollWeaponSkills,
    rollWeaponPassive
  };
  Object.assign(DATA.monsters, monsters);
  for (const [id, item] of Object.entries(DATA.items)) ITEM_BY_NAME[item.name] = Object.assign({ id }, item);
})();
