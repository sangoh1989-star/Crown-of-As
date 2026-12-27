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

  // ===== 지명 생성기 =====
  // 한 번 쓴 이름은 다시 쓰지 않는다. 결정적 의사난수로 어휘를 섞어 같은 세계는 늘 같은 이름을 갖는다.
  const rng = (() => {
    let seed = 20240601;
    return () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
  const shuffle = list => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const usedNames = new Set();
  const unique = name => {
    if (usedNames.has(name)) return false;
    usedNames.add(name);
    return true;
  };
  // 고유 이름의 어근(2~3음절). 실제 지명·욕설로 읽힐 수 있는 조합은 걸러 낸다.
  const stemFirst =
    '에엘오이아우카케코타테토파페포하헤호라레로마메모나네노다데도가게고사세소바베보자제조차체초미리니디시비지피히키티수루누두무부푸구후'.split(
      ''
    );
  const stemSecond = [
    '란',
    '렌',
    '론',
    '벨',
    '델',
    '셀',
    '넬',
    '엔',
    '르',
    '리',
    '라',
    '로',
    '탄',
    '단',
    '칸',
    '반',
    '슨',
    '딘',
    '린',
    '민',
    '빈',
    '신',
    '안',
    '온',
    '미아',
    '카스',
    '로스',
    '이안',
    '리스',
    '네온',
    '도르',
    '벤'
  ];
  const BLOCKED = [
    '시신',
    '호로',
    '바보',
    '구린',
    '이란',
    '미신',
    '두린',
    '조로',
    '자린',
    '오리',
    '시린',
    '카단'
  ];
  const stemPool = shuffle(
    stemFirst.flatMap(a => stemSecond.map(b => a + b)).filter(s => !BLOCKED.includes(s))
  );
  const takeStem = () => stemPool.pop();

  // 수식어는 지형 성격에 어울리는 것끼리 묶는다(“완만한 방앗간” 같은 어색한 조합을 막는다).
  const adjUniversal = [
    '잿빛',
    '안개 낀',
    '속삭이는',
    '붉은',
    '고요한',
    '검은',
    '달빛 어린',
    '잠든',
    '이름 없는',
    '옛',
    '외로운',
    '쓸쓸한',
    '한적한',
    '잊힌',
    '저주받은',
    '축복받은',
    '은밀한',
    '숨은',
    '금빛',
    '푸른',
    '새벽의',
    '황혼의',
    '저무는',
    '길 잃은',
    '어두운',
    '신성한',
    '늙은',
    '서리 낀',
    '눈 덮인',
    '노래하는',
    '별 헤는',
    '번개 맞은',
    '떠도는',
    '거친',
    '말없는',
    '밝은'
  ];
  const adjByClass = {
    water: ['맑은', '빗물 고인', '흐르는', '젖은', '얼어붙은', '반짝이는', '잔잔한', '물안개 낀'],
    marsh: ['탁한', '눅눅한', '자욱한', '질척이는', '가라앉은', '썩은 냄새 나는', '개구리 우는', '이끼 낀'],
    forest: [
      '울창한',
      '빽빽한',
      '꽃 핀',
      '향긋한',
      '이끼 낀',
      '열매 맺은',
      '시든',
      '되살아난',
      '덩굴진',
      '바람 부는'
    ],
    plain: ['드넓은', '바람 부는', '메마른', '풀 죽은', '꽃 핀', '황량한', '끝없는', '볕 좋은'],
    hill: ['완만한', '구불구불한', '바람 부는', '풀 덮인', '양떼 흩어진', '볕 좋은', '가파른', '메마른'],
    mountain: ['가파른', '험한', '높은', '메마른', '울부짖는', '뜨거운', '깎아지른', '불어닥치는'],
    ravine: ['깊은', '좁은', '가파른', '울부짖는', '메아리치는', '그늘진', '구불구불한', '험한'],
    road: [
      '구불구불한',
      '먼지 낀',
      '쓸쓸한',
      '오래 걷는',
      '바퀴 자국 깊은',
      '돌 깔린',
      '나그네 많은',
      '한적한'
    ],
    ruin: [
      '부서진',
      '무너진',
      '버려진',
      '불탄',
      '잊힌',
      '오래된',
      '저주받은',
      '텅 빈',
      '녹슨',
      '이끼 낀',
      '낡은',
      '금 간',
      '그을린',
      '주인 없는',
      '비바람 맞은',
      '허물어진'
    ],
    // 0.5.3 — 새 필드 지형 분류(사막·돌산·설산·화산·동굴·광산·지하·왕릉·공동묘지)
    desert: ['드넓은', '메마른', '모래 바람 부는', '타는 듯한', '황량한', '끝없는', '붉은', '마른'],
    rock: ['가파른', '험한', '깎아지른', '바위투성이', '메마른', '높은', '거친', '울부짖는'],
    snow: ['서리 내린', '눈 덮인', '얼어붙은', '눈보라 치는', '하얗게 덮인', '차가운', '눈사태 내린', '고요한'],
    volcano: ['불타는', '그을린', '재가 내리는', '뜨거운', '용암이 흐르는', '연기 서린', '검게 탄', '숨 막히는'],
    cave: ['깊은', '어두운', '이끼 낀', '바람 소리 나는', '젖은', '숨은', '잊힌', '울리는'],
    mine: ['버려진', '무너진', '녹슨', '오래된', '광맥이 드러난', '먼지 쌓인', '잊힌', '험한'],
    underground: ['깊은', '어두운', '젖은', '메아리치는', '숨은', '오래된', '차가운', '잊힌'],
    crypt: ['오래된', '잊힌', '저주받은', '텅 빈', '무너진', '낡은', '차가운', '봉인된'],
    graveyard: ['버려진', '안개 낀', '이끼 낀', '낡은', '잊힌', '외로운', '저주받은', '고요한']
  };
  const landmarks = [
    '두 그루 느티나무',
    '부러진 창',
    '검은 종탑',
    '잠든 거인',
    '빈 마차',
    '푸른 등불',
    '깨진 맷돌',
    '세 갈래 돌탑',
    '말라붙은 우물',
    '녹슨 투구',
    '외눈 허수아비',
    '이끼 낀 비석',
    '불 꺼진 봉화대',
    '쓰러진 이정표',
    '늙은 뽕나무',
    '금 간 종',
    '물 빠진 분수',
    '허물어진 성벽',
    '여섯 기둥',
    '빛바랜 깃발',
    '돌 사자',
    '낡은 풍향계',
    '외다리 까마귀',
    '사슬 감긴 문',
    '속 빈 참나무',
    '은빛 돌',
    '붉은 매듭',
    '얼음 장미',
    '불타는 나무',
    '노래하는 바위',
    '울지 않는 샘',
    '가시 왕관',
    '부러진 닻',
    '눈먼 파수꾼',
    '마른 연못',
    '말 없는 종',
    '새벽 제단',
    '잿더미 탑',
    '별 모양 우물',
    '늑대 머리 바위',
    '뱀 무늬 기둥',
    '웃는 가면',
    '잃어버린 방패',
    '거북 등 바위',
    '세 개의 촛대',
    '황금 낟알',
    '깨진 거울',
    '하얀 천막',
    '구리 종',
    '까마귀 둥지',
    '안개 등대',
    '쌍둥이 바위',
    '돌 문지기',
    '서리 왕좌',
    '맹세의 나무',
    '마지막 이정표'
  ];
  const ruinSites = [
    '수도원 터',
    '감시탑',
    '성채 자리',
    '우물가',
    '제단',
    '공동묘지',
    '대장간',
    '방앗간',
    '종탑',
    '관문',
    '여관 터',
    '약방 터',
    '성문',
    '망루',
    '도서관 터',
    '사당',
    '창고',
    '선술집 터',
    '등대',
    '화약고',
    '마구간',
    '교회 터',
    '시장 터',
    '교수대',
    '석공소',
    '온실 터',
    '곡물 창고',
    '세관',
    '병영 터',
    '왕실 별장 터',
    '목욕탕 터',
    '극장 터',
    '관측소',
    '봉화대',
    '요새 자리',
    '순례자 쉼터'
  ];
  // 왕국별 지형어(지형 분류: 능력 판정에 쓰인다)
  const features = {
    river: [
      ['나루', 'water'],
      ['여울', 'water'],
      ['늪', 'marsh'],
      ['들', 'plain'],
      ['둑길', 'road'],
      ['모래톱', 'water'],
      ['방죽', 'water'],
      ['폭포', 'water'],
      ['호반', 'water'],
      ['갯벌', 'marsh'],
      ['포구', 'water'],
      ['수로', 'water'],
      ['습지', 'marsh'],
      ['갈대밭', 'marsh'],
      ['풍차 언덕', 'hill'],
      ['버드나무 길', 'forest'],
      ['개울가', 'water'],
      ['삼거리', 'road'],
      ['장터길', 'road'],
      ['돌다리', 'road'],
      ['저수지', 'water'],
      ['강어귀', 'water'],
      ['보리밭', 'plain'],
      ['물레길', 'road'],
      ['삼각주', 'marsh'],
      ['배다리', 'road'],
      ['둔치', 'plain'],
      ['소택지', 'marsh'],
      ['여울목', 'water'],
      ['제방', 'hill'],
      ['억새밭', 'plain'],
      ['조약돌 해변', 'water'],
      ['마른 강바닥', 'desert'],
      ['모래언덕', 'desert'],
      ['동굴 어귀', 'cave']
    ],
    leaf: [
      ['숲', 'forest'],
      ['수림', 'forest'],
      ['공터', 'plain'],
      ['샘', 'water'],
      ['오솔길', 'forest'],
      ['고목', 'forest'],
      ['덤불', 'forest'],
      ['둥지', 'forest'],
      ['이끼 골', 'ravine'],
      ['자작숲', 'forest'],
      ['약초밭', 'plain'],
      ['달빛 연못', 'water'],
      ['뿌리 터', 'forest'],
      ['능선', 'hill'],
      ['안개 숲길', 'forest'],
      ['잎새 터널', 'forest'],
      ['버섯 언덕', 'hill'],
      ['이슬 풀밭', 'plain'],
      ['덩굴 협곡', 'ravine'],
      ['반딧불 습지', 'marsh'],
      ['큰키나무 군락', 'forest'],
      ['야생화 비탈', 'hill'],
      ['솔숲', 'forest'],
      ['낙엽 길', 'forest'],
      ['개암나무 숲', 'forest'],
      ['사슴 목초지', 'plain'],
      ['뿌리 계곡', 'ravine'],
      ['달맞이 언덕', 'hill'],
      ['늪가 오솔길', 'marsh'],
      ['가시덤불', 'forest'],
      ['송진 숲길', 'forest'],
      ['이끼 바위', 'hill'],
      ['이끼 동굴', 'cave'],
      ['뿌리 동굴', 'cave'],
      ['숲속 지하 수로', 'underground']
    ],
    stone: [
      ['고개', 'mountain'],
      ['능선', 'mountain'],
      ['협곡', 'ravine'],
      ['봉우리', 'mountain'],
      ['암벽', 'mountain'],
      ['분화구', 'mountain'],
      ['채석장', 'mountain'],
      ['화산재 평원', 'plain'],
      ['철맥 골', 'ravine'],
      ['낭떠러지', 'mountain'],
      ['바위벌', 'plain'],
      ['서리 고개', 'mountain'],
      ['용암 둑', 'mountain'],
      ['흑요석 절벽', 'mountain'],
      ['잿길', 'road'],
      ['광석 비탈', 'hill'],
      ['온천 골짜기', 'ravine'],
      ['돌무더기 길', 'road'],
      ['굴뚝 바위', 'mountain'],
      ['화덕 비탈', 'hill'],
      ['얼음 협곡', 'ravine'],
      ['검은 평원', 'plain'],
      ['자갈 비탈', 'hill'],
      ['석회 동굴 어귀', 'mountain'],
      ['돌계단 길', 'road'],
      ['화강암 능선', 'mountain'],
      ['증기 골짜기', 'ravine'],
      ['철광 평지', 'plain'],
      ['눈사태 비탈', 'mountain'],
      ['바람 고개', 'mountain'],
      ['용광로 둑', 'hill'],
      ['바위 숲', 'forest'],
      ['사막', 'desert'],
      ['모래벌', 'desert'],
      ['붉은 모래평원', 'desert'],
      ['오아시스', 'desert'],
      ['돌산', 'rock'],
      ['바위산', 'rock'],
      ['암산', 'rock'],
      ['돌봉우리', 'rock'],
      ['설산', 'snow'],
      ['만년설 고개', 'snow'],
      ['설원', 'snow'],
      ['화산', 'volcano'],
      ['용암 대지', 'volcano'],
      ['동굴', 'cave'],
      ['동굴 어귀', 'cave'],
      ['폐광', 'mine'],
      ['광산', 'mine'],
      ['지하도', 'underground'],
      ['지하 수로', 'underground'],
      ['납골당', 'crypt'],
      ['왕릉', 'crypt'],
      ['공동묘지', 'graveyard']
    ]
  };
  const townSuffix = {
    river: ['나루', '여울', '포구', '들', '울', '방죽', '나루터', '마을', '개', '섬', '어귀', '벌'],
    leaf: ['숲', '샘', '골', '공터', '터', '마을', '우듬지', '잎터', '울', '못', '그늘', '뜰'],
    stone: ['산채', '고개', '성채', '터', '화덕', '마을', '광산촌', '재', '바위', '봉', '굴뚝', '울']
  };
  // 필드 이름 목록: 왕국마다 360개. 패턴을 번갈아 쓰고, 같은 지형어나 수식어가 가까이 반복되지 않게 한다.
  function buildPlaceNames(kingdomId, count) {
    const list = [],
      pool = features[kingdomId],
      marks = shuffle(landmarks),
      sites = shuffle(ruinSites),
      featureCycle = [],
      adjQueues = {};
    let markIndex = 0,
      siteIndex = 0,
      previous = '',
      turn = 0;
    const nextFeature = () => {
      if (!featureCycle.length) featureCycle.push(...shuffle(pool));
      let f = featureCycle.shift();
      if (f[0] === previous && featureCycle.length) {
        const g = featureCycle.shift();
        featureCycle.push(f);
        f = g;
      }
      previous = f[0];
      return f;
    };
    // 지형 분류에 어울리는 수식어(공용 + 분류 전용)를 번갈아 꺼낸다
    const nextAdj = cls => {
      const key = turn++ % 2 === 0 ? 'universal' : cls,
        source = key === 'universal' ? adjUniversal : adjByClass[cls];
      if (!adjQueues[key] || !adjQueues[key].length) adjQueues[key] = shuffle(source);
      return adjQueues[key].shift();
    };
    let safety = 0;
    while (list.length < count && safety++ < count * 30) {
      const n = list.length,
        pattern = n % 4;
      let name, feature;
      if (pattern === 0) {
        feature = nextFeature();
        name = `${nextAdj(feature[1])} ${feature[0]}`;
      } else if (pattern === 1) {
        feature = nextFeature();
        name = `${takeStem()}의 ${feature[0]}`;
      } else if (pattern === 2) {
        feature = nextFeature();
        name = `${marks[markIndex++ % marks.length]} ${feature[0]}`;
        if (name.length > 12) continue;
      } else {
        feature = [sites[siteIndex++ % sites.length], 'ruin'];
        name = `${nextAdj('ruin')} ${feature[0]}`;
      }
      if (unique(name)) list.push({ name, terrain: feature[0], terrainClass: feature[1] });
    }
    return list;
  }
  // ===== 0.5.28 — 16마을 단일 직선 노선 (4막 × 4곳, 15구간, 구간당 4~6필드) =====
  //   village.level 은 이 표 하나가 유일한 근거다. 지도 툴팁·도착 마을 레벨·필드 레벨(fieldLevel)이
  //   모두 이 표에서 파생되어 서로 100% 일치한다(옛 왕국마다 1→30으로 리셋되던 모순 해소).
  const ROUTE_TOWNS = [
    { name: '강물나루', province: 'river', kind: '변경 마을', frontier: true, level: 1, description: '세이룬 왕국 강 지방의 나루. 낯선 순례자가 이 나루터에서 첫 발을 떼고, 뱃사공들이 강 너머 소문을 실어 나른다.' },
    { name: '초안여울', province: 'river', kind: '마을', level: 3, description: '강 지방 초입의 여울가 마을. 물살이 잦아드는 자리에 집들이 모여 섰다.' },
    { name: '메벤포구', province: 'river', kind: '마을', level: 5, description: '강 지방의 큰 포구. 왕도로 실려 가는 곡식과 소금이 이곳에 먼저 내린다.' },
    { name: '세이룬 왕도', province: 'river', capital: true, kind: '왕도', level: 6, description: '엘데란 3세의 왕관이 자리한 세이룬 왕국의 수도. 세 지방의 길이 모두 이 왕도 앞에서 시작된다.' },
    { name: '은잎숲', province: 'leaf', kind: '마을', level: 7, description: '은잎 숲지방의 첫 마을. 달빛이 스며든 나무들이 지붕처럼 길을 덮는다.' },
    { name: '마로스잎터', province: 'leaf', kind: '마을', level: 9, description: '은잎 숲지방 깊은 곳의 잎터 마을. 사냥꾼과 약초지기가 오가는 작은 쉼터다.' },
    { name: '아르실라', province: 'leaf', capital: true, kind: '지방 성소', level: 11, description: '은잎 숲지방의 지방 성소. 사원 아래 뿌리 깊은 곳에 옛 봉인의 흔적이 잠들어 있다.' },
    { name: '카칸뜰', province: 'leaf', kind: '마을', level: 12, description: '은잎 숲지방이 끝나는 뜰 마을. 늪지의 안개가 숲의 끝자락에 걸려든다.' },
    { name: '데벤울', province: 'leaf', kind: '마을', level: 13, description: '옛 유적을 등에 진 숲지방의 마을. 울타리 너머로 무너진 돌문이 보인다.' },
    { name: '옛 왕도 드라고니아', province: 'river', kind: '폐허', level: 16, ruin: true, description: '칼루소스의 옛 왕도가 폐허로 남은 땅. 지방의 경계가 맞닿는 자리에 무너진 성벽이 길을 가른다.' },
    { name: '돌심장 성도', province: 'stone', capital: true, kind: '지방 성소', level: 18, description: '돌숨 산지방의 지방 성소. 화덕의 불이 꺼지지 않는 성도이며, 지방 대표 브로간의 자리가 있다.' },
    { name: '포탄굴뚝', province: 'stone', kind: '마을', level: 19, description: '돌숨 산지방의 굴뚝 마을. 화덕 연기가 골짜기마다 길잡이처럼 떠 있다.' },
    { name: '부빈광산촌', province: 'stone', kind: '마을', level: 21, description: '산맥 깊은 곳의 광산촌. 광부들의 등불이 갱도 입구에서 깜박인다.' },
    { name: '리온봉', province: 'stone', kind: '마을', level: 24, description: '바람이 거센 돌숨 산지방의 봉우리 마을. 용암의 열기가 바람에 섞여 불어온다.' },
    { name: '무로스재', province: 'stone', kind: '마을', level: 27, description: '신들의 무덤으로 넘어가는 마지막 고개 마을. 재의 냄새가 옷깃에 배어 든다.' },
    { name: '용화염 문·신들의 무덤 관문', province: 'stone', kind: '관문', level: 30, gate: true, description: '용화염 문과 신들의 무덤으로 이어지는 마지막 관문. 태초의 산 정상에서 잿빛 심장의 고동이 들려온다.' }
  ];
  const villages = ROUTE_TOWNS.map((t, i) => {
    const p = kingdoms.find(k => k.id === t.province) || kingdoms[0];
    unique(t.name);
    return {
      id: `v-${i}`,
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
  const ROUTE_LEVELS = villages.map(v => v.level);
  function routeTownLevel(i) {
    const idx = Math.max(0, Math.min(ROUTE_LEVELS.length - 1, Math.round(Number(i) || 0)));
    return ROUTE_LEVELS[idx];
  }
  // 노선의 두 마을 사이(구간)에서 필드 단계별 권장 레벨 — 마을 레벨 사이를 선형 보간한다(끝 필드 = 도착 마을 레벨).
  function routeFieldLevel(fromIdx, toIdx, stage = 0, fieldTarget = 5) {
    const a = routeTownLevel(fromIdx),
      b = routeTownLevel(toIdx),
      ratio = Math.max(0, Math.min(1, ((Number(stage) || 0) + 1) / Math.max(1, Number(fieldTarget) || 1)));
    return Math.max(1, Math.min(30, Math.round(a + (b - a) * ratio)));
  }
  const regions = [];
  const caveKinds = [
    '동굴',
    '지하묘',
    '광산',
    '뿌리굴',
    '룬굴',
    '용혈',
    '봉인굴',
    '수몰전당',
    '화산굴',
    '왕릉'
  ];
  for (let i = 0; i < 80; i++) {
    // 0.5.28 — 지방별 권장 레벨 띠: 강 지방 1~7 · 은잎 숲지방 7~16 · 돌숨 산지방 16~30
    const ki = i < 27 ? 0 : i < 54 ? 1 : 2,
      k = kingdoms[ki],
      isCave = i % 4 === 3,
      pool = features[k.id],
      kind = isCave ? caveKinds[(i * 7) % 10] : pool[(i * 3) % pool.length][0];
    let name;
    do name = `${takeStem()}의 ${kind}`;
    while (!unique(name));
    const bandLevel =
      ki === 0 ? 1 + Math.round(((i % 27) / 26) * 6) : ki === 1 ? 7 + Math.round(((i - 27) / 26) * 9) : 16 + Math.round(((i - 54) / 25) * 14);
    regions.push({
      id: `r-${i}`,
      name,
      kingdom: k.id,
      kingdomName: k.name,
      kind: isCave ? '동굴·유적' : '필드',
      biome: k.biome,
      level: bandLevel,
      description: `${josa(name, '은/는')} ${k.name}의 오래된 변경. 재의 별이 밝아진 뒤 괴물과 봉인의 기운이 번져 왔다.`
    });
  }
  const placeNames = Object.fromEntries(kingdoms.map(k => [k.id, buildPlaceNames(k.id, 360)]));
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
  //   티어(레벨 구간): 1티어 Lv.1~4 / 2티어 Lv.5~8 / 3티어 Lv.9~12 / 4티어 Lv.13~30 (드래곤 계열은 Lv.19+)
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
      stageLabel: '후반 · 용화염 문·신들의 무덤 (드래곤은 Lv.19+)'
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
    ['흉포한 와이번', 3, '강화', 12, '용족', ['mountain', 'volcano', 'ravine']],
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
    ['고대의 드래곤', 4, '보스', 19, '용족', ['mountain', 'volcano', 'ruin']],
    ['파멸의 데몬 로드', 4, '보스', 19, '악마형', ['ruin', 'crypt', 'volcano']],
    ['영겁의 타이탄', 4, '보스', 20, '거인형', ['mountain', 'rock', 'ruin']],
    ['종말의 블랙 드래곤', 4, '보스', 21, '용족', ['mountain', 'volcano', 'crypt']],
    ['심연의 고대 리치', 4, '보스', 21, '언데드형', ['crypt', 'graveyard', 'underground', 'ruin']],
    ['심판의 화이트 드래곤', 4, '보스', 23, '용족', ['snow', 'mountain']],
    ['혼돈의 레드 드래곤', 4, '보스', 25, '용족', ['volcano', 'mountain']],
    ['절망의 데스 드래곤', 4, '보스', 27, '용족', ['graveyard', 'crypt', 'mountain']],
    ['태초의 골드 드래곤', 4, '보스', 29, '용족', ['mountain', 'ruin', 'plain']],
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
    ['봉인의 마족 후예', 4, '정예', 29, '악마형', ['crypt', 'underground', 'ruin', 'volcano']]
  ];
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
  const WEAPON_FAMILY_IDS = ['dagger', 'shortsword', 'longsword', 'greatsword', 'spear', 'mace', 'battlemace', 'scythe', 'dualsword', 'bow', 'warhammer', 'axe', 'poleaxe', 'longbow', 'crossbow'];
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
  const TIER_STATS = {
    1: { hp: 0.95, attack: 0.96, xp: 0.95 },
    2: { hp: 1.0, attack: 1.0, defense: 1.0, xp: 1.0 },
    3: { hp: 1.06, attack: 1.05, defense: 1.08, xp: 1.08 },
    4: { hp: 1.12, attack: 1.1, defense: 1.15, xp: 1.16 }
  };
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
  for (let i = 0; i < 320; i++) {
    const level = 1 + Math.floor((i * 29) / 319),
      tier = monsterTierForLevel(level),
      tierInfo = MONSTER_TIERS[tier],
      tierRoster = rosterByTier[tier],
      isDragon = s => /드래곤/.test(s.name),
      near = tierRoster.filter(s => Math.abs(s.level - level) <= 1 && (level >= 19 || !isDragon(s))),
      pool = near.length ? near : tierRoster.filter(s => level >= 19 || !isDragon(s)),
      /* 0.5.17 — 티어 로스터를 공평한 라운드로빈으로 순회하되 이 레벨 근처(±1) 종만 고른다.
       * 0.5.16까지는 'near 풀' 안에서만 커서를 돌려 종에 따라 320개체에서 아예 빠지거나 특정 레벨대에 몰리는 일이 있었다.
       * 이제 커서는 티어 전체 로스터를 순서대로 지나가므로 92종 전원이 고르게 등장하고 지형 생태 분포도 안정된다. */
      nearSet = new Set(near),
      pickNear = () => {
        for (let tries = 0; tries < tierRoster.length; tries++) {
          const cand = tierRoster[rosterCursor[tier]++ % tierRoster.length];
          if (!nearSet.size || nearSet.has(cand)) return cand;
        }
        return null;
      },
      sp = pickNear() || pool[0],
      gradeInfo = MONSTER_GRADE_INFO[sp.grade] || MONSTER_GRADE_INFO['일반'],
      category = sp.category,
      name = sp.name,
      region = regions[Math.min(79, Math.floor((i * 80) / 320))],
      itemBand = Math.min(49, Math.floor(((level - 1) * 49) / 30)),
      slots = ['sword', 'dao', 'spear', 'axe', 'greatsword', 'bow', 'dagger', 'staff', 'wand', 'helmet', 'armor', 'gloves', 'boots', 'shield'],
      parts = LOOT_PARTS[category] || LOOT_PARTS.인간형,
      dropGrade = expectedDropGrade(level, sp.grade),
      dropWeapon = `${WEAPON_FAMILY_IDS[(i * 5 + 3) % WEAPON_FAMILY_IDS.length]}-g${dropGrade}`,
      dropArmor = `${ARMOR_PIECE_IDS[(i * 3 + 1) % ARMOR_PIECE_IDS.length]}-g${dropGrade}`,
      drops = [dropWeapon, dropArmor, level < 8 ? 'hpSmall' : level < 16 ? 'hpMedium' : level < 24 ? 'hpLarge' : 'hpHuge', level < 8 ? 'mpSmall' : level < 16 ? 'mpMedium' : level < 24 ? 'mpLarge' : 'mpHuge'];
    usedMonsterNames.add(name);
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
      ...monsterStatsForLevel(level, combineMonsterMult(CATEGORY_STATS[category] || {}, TIER_STATS[tier], gradeInfo.mult)),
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
      species: name,
      regionId: region.id,
      description: `${region.name} 부근 ${region.kingdomName}의 ${region.biome} 지대에 깃든 ${name}. ${TIER_DESCRIPTIONS[tier]}`
    };
  }

  // ===== 장비·물약 체계 (0.5.0 — 1~5등급 세트·무기 75종) =====
  //   아이템 등급 1~5: 일반 · 고급 · 희귀 · 영웅 · 전설  (6~10등급 신화/고대/유물/신성/초월은 사용하지 않는다)
  //   방어구: 5세트 × 5부위(갑옷·투구·장갑·신발·방패) = 25종, 같은 세트 2/3/5개 착용 시 세트 효과
  //   무기: 15종(단검·숏소드·롱소드·대검·창·메이스·배틀메이스·사이드·쌍검·활·워해머·도끼·폴엑스·장궁·석궁) × 5등급 = 75종
  //   + 기존 마법 무기 호환: 지팡이·완드 5등급(마법 등급·마법 위력 유지, 75종 체계와 별도)
  const ITEM_GRADE_LABELS = { 1: '일반', 2: '고급', 3: '희귀', 4: '영웅', 5: '전설' };
  const ITEM_GRADE_ANCHOR = { 1: 1, 2: 9, 3: 20, 4: 32, 5: 46 }; // 등급별 기준 아이템 레벨
  const ITEM_GRADE_REQ = { 1: 1, 2: 6, 3: 12, 4: 18, 5: 24 };
  // 0.5.1 — 15종 무기군별 특성: 공격력(scale)·명중(acc)·치명타(crit)·방어 무시(pen)·회피(eva)·특성어(trait)
  //   단검=낮은 공격/높은 명중·치명, 대검=매우 높은 공격/낮은 명중, 워해머·석궁=방어 무시 등
  const WEAPON_TYPES = [
    { id: 'dagger', group: '단검', stat: 'agility', scale: 0.76, acc: 12, crit: 14, art: 'dagger', trait: '빠른 급소 타격', names: ['낡은 단검', '날카로운 단검', '예리한 단검', '암살자의 단검', '죽음의 단검'] },
    { id: 'shortsword', group: '숏소드', stat: 'might', scale: 0.86, acc: 7, crit: 4, art: 'sword', trait: '균형 잡힌 기본검', names: ['견습자의 숏소드', '강철의 숏소드', '예리한 숏소드', '기사단의 숏소드', '왕의 숏소드'] },
    { id: 'longsword', group: '롱소드', stat: 'might', scale: 0.98, acc: 5, crit: 5, art: 'sword', trait: '기사의 정석', names: ['무딘 롱소드', '강철의 롱소드', '명장의 롱소드', '기사왕의 롱소드', '성검 롱소드'] },
    { id: 'greatsword', group: '대검', stat: 'might', scale: 1.28, acc: -10, crit: 2, art: 'sword', trait: '묵직한 일격', names: ['무거운 대검', '파괴의 대검', '잔혹한 대검', '학살자의 대검', '멸망의 대검'] },
    { id: 'spear', group: '창', stat: 'might', scale: 1.05, acc: 8, crit: 2, pen: 0.1, art: 'spear', trait: '긴 리치 찌르기', names: ['사냥꾼의 창', '관통의 창', '꿰뚫는 창', '용기사의 창', '용살자의 창'] },
    { id: 'mace', group: '메이스', stat: 'might', scale: 1.08, acc: 0, crit: 2, pen: 0.15, art: 'axe', trait: '균형 둔기', names: ['무거운 메이스', '강타의 메이스', '파괴의 메이스', '심판의 메이스', '신벌의 메이스'] },
    { id: 'battlemace', group: '배틀메이스', stat: 'might', scale: 1.18, acc: -3, crit: 2, pen: 0.25, art: 'axe', trait: '전투 강타', names: ['전투의 배틀메이스', '강철의 배틀메이스', '파쇄의 배틀메이스', '정복자의 배틀메이스', '파멸의 배틀메이스'] },
    { id: 'scythe', group: '사이드', stat: 'might', scale: 1.12, acc: -3, crit: 12, pen: 0.05, art: 'axe', trait: '수확의 치명타', names: ['낡은 사이드', '망령의 사이드', '죽음의 사이드', '사신의 사이드', '영혼 수확자의 사이드'] },
    { id: 'dualsword', group: '쌍검', stat: 'agility', scale: 0.94, acc: 9, crit: 9, eva: 4, art: 'dagger', trait: '연타 · 회피', names: ['투사의 쌍검', '날카로운 쌍검', '피바람의 쌍검', '광전사의 쌍검', '학살자의 쌍검'] },
    { id: 'bow', group: '활', stat: 'agility', scale: 0.88, acc: 10, crit: 6, art: 'bow', trait: '안정적 원거리', names: ['사냥꾼의 활', '정교한 활', '명중의 활', '명궁의 활', '천공의 활'] },
    { id: 'warhammer', group: '워해머', stat: 'might', scale: 1.24, acc: -7, crit: 0, pen: 0.3, art: 'axe', trait: '갑옷 분쇄', names: ['무거운 워해머', '강철의 워해머', '분쇄의 워해머', '거인의 워해머', '천벌의 워해머'] },
    { id: 'axe', group: '도끼', stat: 'might', scale: 1.16, acc: -4, crit: 8, pen: 0.05, art: 'axe', trait: '강타 · 출혈', names: ['벌목꾼의 도끼', '날카로운 도끼', '절단의 도끼', '광전사의 도끼', '파괴신의 도끼'] },
    { id: 'poleaxe', group: '폴엑스', stat: 'might', scale: 1.1, acc: -3, crit: 3, pen: 0.25, art: 'spear', trait: '중장갑 파쇄', names: ['병사의 폴엑스', '강철의 폴엑스', '관통의 폴엑스', '처형자의 폴엑스', '참살의 폴엑스'] },
    { id: 'longbow', group: '장궁', stat: 'agility', scale: 1.04, acc: -2, crit: 10, pen: 0.05, art: 'bow', trait: '묵직한 장궁', names: ['사냥꾼의 장궁', '정교한 장궁', '관통의 장궁', '폭풍의 장궁', '천상의 장궁'] },
    { id: 'crossbow', group: '석궁', stat: 'agility', scale: 1.05, acc: 4, crit: 3, pen: 0.22, art: 'bow', trait: '장갑 관통', names: ['수렵용 석궁', '강화 석궁', '관통의 석궁', '파괴자의 석궁', '심판의 석궁'] }
  ];
  const CASTER_WEAPONS = [
    { id: 'staff', group: '지팡이', stat: 'intelligence', scale: 0.82, acc: 5, crit: 0, pen: 0.08, art: 'staff', magic: true, trait: '마력 구현', names: ['마른가지 지팡이', '견습 마법사의 지팡이', '룬새김 지팡이', '별빛 지팡이', '현자의 지팡이'] },
    { id: 'wand', group: '완드', stat: 'intelligence', scale: 0.72, acc: 10, crit: 2, pen: 0.05, art: 'staff', magic: true, trait: '빠른 주문', names: ['자작나무 완드', '견습 마법사의 완드', '수정 완드', '별무리 완드', '심안의 완드'] }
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
    mace: { id: 'passive-mace', name: '성스러운 가호', short: '매 턴 생명력 4% 회복', effects: { regenHpPct: 0.04 } },
    battlemace: { id: 'passive-battlemace', name: '파갑의 잔향', short: '치명 시 방어 무시 +25%', effects: { critPierce: 0.25 } },
    scythe: { id: 'passive-scythe', name: '영혼 수확', short: '적중 피해 8% 흡혈', effects: { lifestealPct: 0.08 } },
    dualsword: { id: 'passive-dualsword', name: '피의 가속', short: '20% 확률 추가 타격', effects: { extraHitChance: 0.2, extraHitMult: 0.6 } },
    bow: { id: 'passive-bow', name: '매의 눈', short: '명중 +10% · 치명 피해 +20%', effects: { accuracy: 10, critDamage: 0.2 } },
    warhammer: { id: 'passive-warhammer', name: '철갑 진동', short: '적 공격력 10% 감소 · 1턴', effects: { hitAttackDown: 0.1, hitAttackDownTurns: 1 } },
    axe: { id: 'passive-axe', name: '피의 갈증', short: '생명력 50% 이하 시 공격 +18%', effects: { lowHpThreshold: 0.5, lowHpBonus: 0.18 } },
    poleaxe: { id: 'passive-poleaxe', name: '처형인의 숨결', short: '적 생명력 25% 이하 시 피해 +20%', effects: { executeThreshold: 0.25, executeBonus: 0.2 } },
    longbow: { id: 'passive-longbow', name: '저격의 집중', short: '첫 공격 피해 +35%', effects: { firstAttackBonus: 0.35 } },
    crossbow: { id: 'passive-crossbow', name: '연속 장전', short: '스킬 재사용 -1턴 · 25% 확률로 다음 턴 즉시 재사용', effects: { cooldownReduce: 1, instantReuseChance: 0.25 } },
    staff: { id: 'passive-staff', name: '마력 순환', short: '매 턴 생명력 3% · 마력 1~2 회복', effects: { regenHpPct: 0.03, regenMpMin: 1, regenMpMax: 2 } },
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
    return [{ ...lib[0] }];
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
    5: { defense: 155, hp: 85 }
  };
  const ARMOR_HERO_REGEN = { armor: 4, shield: 3, helmet: 3, gloves: 2, boots: 2 };
  const ARMOR_LEGEND_LIFESTEAL = { armor: 4, shield: 3, helmet: 3, gloves: 2, boots: 2 };
  const ARMOR_SETS = [
    { id: 'set-1', grade: 1, name: '낡은 모험가 세트', levelReq: 1, ilvl: 1, bonuses: { 2: { hp: 12 }, 3: { defense: 4 }, 5: { hp: 20, damageReduction: 3 } } },
    { id: 'set-2', grade: 2, name: '견습 기사의 세트', levelReq: 6, ilvl: 9, bonuses: { 2: { defense: 6 }, 3: { hp: 28 }, 5: { attack: 4, hp: 40 } } },
    { id: 'set-3', grade: 3, name: '강철의 기사 세트', levelReq: 12, ilvl: 20, bonuses: { 2: { defense: 12 }, 3: { hp: 50 }, 5: { attack: 6, damageReduction: 6 } } },
    { id: 'set-4', grade: 4, name: '은빛 수호자 세트', levelReq: 18, ilvl: 32, bonuses: { 2: { defense: 20 }, 3: { hp: 85, mp: 18 }, 5: { attack: 10, critical: 6, damageReduction: 10 } } },
    { id: 'set-5', grade: 5, name: '용맹한 성기사 세트', levelReq: 24, ilvl: 46, bonuses: { 2: { defense: 30, hp: 100 }, 3: { attack: 14, critical: 8 }, 5: { attack: 24, defense: 20, damageReduction: 16, hp: 220, mp: 40 } } }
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
  const generatedBases = [];
  const elementText = el => `${el.name} 속성 — ${el.statusName}(${el.turns}턴) ${el.chance}%`;
  function buildWeapon(def, g) {
    const ilvl = ITEM_GRADE_ANCHOR[g],
      id = `${def.id}-g${g}`,
      name = def.names[g - 1],
      /* 0.5.18(#2319) — 요구 레벨 15 이상(g4·g5)은 공격력·마법 위력·능력치 보너스를 ×0.90 한다(가격·요구 레벨·스킬은 그대로). */
      nerfScale = itemNerfScaleForReq(ITEM_GRADE_REQ[g]),
      attack = Math.max(1, Math.round(Math.round((2 + 2 * ilvl) * def.scale) * nerfScale)),
      rawStatBonus = Math.max(0, Math.floor(ilvl / 15)),
      statBonus = { [def.stat]: rawStatBonus > 0 ? Math.max(1, Math.round(rawStatBonus * nerfScale)) : 0 },
      magicTier = def.magic ? (ilvl >= 32 ? 3 : ilvl >= 20 ? 2 : 1) : undefined,
      magicPower = def.magic ? Math.round(Math.round(4 + ilvl * (def.id === 'wand' ? 1.5 : 2)) * nerfScale) : undefined,
      element = WEAPON_ELEMENTS[id] || undefined,
      value = Math.max(3, Math.round(3 * ilvl * def.scale)),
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
      accuracyBonus: def.acc,
      critBonus: def.crit || 0,
      armorPen: def.pen || 0,
      evasionBonus: def.eva || 0,
      weaponTrait: def.trait || '',
      magicTier,
      magicPower,
      element,
      skills,
      passive,
      artFamily: def.art,
      value,
      description: `${ITEM_GRADE_LABELS[g]} 등급 · ${def.trait ? def.trait + ' · ' : ''}공격력 +${attack}${def.acc ? ` · 명중 ${def.acc > 0 ? '+' : ''}${def.acc}%` : ''}${def.crit ? ` · 치명 +${def.crit}%` : ''}${def.pen ? ` · 방어 무시 ${Math.round(def.pen * 100)}%` : ''}${def.eva ? ` · 회피 +${def.eva}%` : ''}${statBonus[def.stat] ? ` · ${def.stat === 'might' ? '힘' : def.stat === 'agility' ? '민첩' : '지력'} +${statBonus[def.stat]}` : ''}${def.magic ? ` · 마법 등급 ${magicTier} · 마법 위력 +${magicPower}` : ''}${element ? ` · ${elementText(element)}` : ''} · 스킬 ${skills.length ? skills.map(x => x.name).join(' / ') : '없음'}${passive ? ` · 패시브 ${passive.name} — ${passive.short}` : ''} · 요구 레벨 ${ITEM_GRADE_REQ[g]}`
    };
    generatedBases.push(id);
  }
  for (const def of [...WEAPON_TYPES, ...CASTER_WEAPONS]) for (let g = 1; g <= 5; g++) buildWeapon(def, g);
  function buildArmor(set, piece) {
    const g = set.grade,
      ilvl = set.ilvl,
      id = `${piece.id}-g${g}`,
      setPrefix = set.name.replace(/ 세트$/, ''),
      name = `${setPrefix} ${piece.noun}`,
      anchor = ARMOR_CHEST_ANCHOR[g],
      /* 갑옷(중갑 · 무게 1.6) 기준 비율: 방어력은 무게 × 분류 배율(중갑 1.1 / 경갑 0.9),
       * 생명력은 중갑은 무게 비율, 경갑은 그 0.7배로 완만하게 오른다. */
      defRatio = (piece.weight * (piece.armorClass === '중갑' ? 1.1 : 0.9)) / (1.6 * 1.1),
      hpRatio = (piece.weight / 1.6) * (piece.armorClass === '중갑' ? 1 : 0.7),
      /* 부동소수점 오차로 4.5가 4.4999…가 되지 않도록 +1e-9 후 반올림(반올림 규칙 고정) */
      power = Math.max(1, Math.round(anchor.defense * defRatio + 1e-9)),
      hpBonus = Math.max(1, Math.round(anchor.hp * hpRatio + 1e-9)),
      statBonus =
        piece.armorClass === '중갑'
          ? {}
          : { agility: Math.max(1, Math.round(piece.weight * (0.5 + ilvl / 20))) },
      regenHp = g === 4 ? ARMOR_HERO_REGEN[piece.id] || 0 : 0,
      lifesteal = g === 5 ? ARMOR_LEGEND_LIFESTEAL[piece.id] || 0 : 0,
      value = Math.max(3, Math.round(3 * ilvl * piece.weight)),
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
    kingdom,
    kingdoms,
    provinces: kingdoms,
    ROUTE_LEVELS,
    routeTownLevel,
    routeFieldLevel,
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
    expectedDropGrade,
    monsterSpecialFor,
    ITEM_GRADE_LABELS,
    ITEM_GRADE_ANCHOR,
    ITEM_GRADE_REQ,
    ITEM_STAT_NERF_MIN_REQ,
    ITEM_STAT_NERF_MULT,
    ARMOR_CHEST_ANCHOR,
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
