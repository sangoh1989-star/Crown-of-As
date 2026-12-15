/* Procedural setting and catalog for Crown of Ash. Generated from stable word banks. */
(() => {
  const kingdoms = [
    {
      id: 'river',
      name: '세이룬 왕국',
      ruler: '엘데란 3세',
      capital: '세이룬 왕도',
      biome: '강·평원',
      root: '강물·왕도·갈대'
    },
    {
      id: 'leaf',
      name: '은잎 왕국',
      ruler: '아엘리온 여왕',
      capital: '아르실라',
      biome: '숲·구릉',
      root: '은잎·달빛·이끼'
    },
    {
      id: 'stone',
      name: '돌숨 왕국',
      ruler: '브로간 2세',
      capital: '돌심장 성도',
      biome: '산·화산',
      root: '돌숨·철맥·화덕'
    }
  ];
  const nameA = [
    '아르',
    '벨',
    '카르',
    '세르',
    '엘',
    '모르',
    '라그',
    '네르',
    '오르',
    '이르',
    '칼',
    '바르',
    '테르',
    '실',
    '도르',
    '루',
    '에스',
    '하르',
    '미르',
    '노르'
  ];
  const nameB = [
    '벤',
    '디아',
    '고른',
    '라스',
    '메른',
    '시아',
    '도른',
    '벨트',
    '리아',
    '카엘',
    '모라',
    '티르',
    '바스',
    '웬',
    '가르',
    '린',
    '세트',
    '오스',
    '하임',
    '나르'
  ];
  const suffix = [
    '나루',
    '들판',
    '숲',
    '고개',
    '여울',
    '산채',
    '성채',
    '재',
    '못',
    '골짜기',
    '바위',
    '샘',
    '협곡',
    '벌판',
    '봉우리',
    '늪',
    '나루터',
    '숲길',
    '성문',
    '화덕'
  ];
  const villages = [],
    regions = [];
  kingdoms.forEach((k, ki) => {
    const townCount = 8 + ((ki * 7 + 4) % 5),
      capitalIndex = Math.floor(townCount / 2);
    k.townCount = townCount;
    for (let i = 0; i < townCount; i++) {
      const generated = `${nameA[(i * 7 + ki * 5) % 20]}${nameB[(i * 11 + ki * 3) % 20]}${suffix[(i + ki * 4) % 20]}`,
        n = i === 0 ? ['강물나루', '은잎숲', '돌숨산채'][ki] : i === capitalIndex ? k.capital : generated,
        capital = i === capitalIndex;
      villages.push({
        id: `v-${ki}-${i}`,
        name: n,
        kingdom: k.id,
        kingdomName: k.name,
        ruler: k.ruler,
        kind: capital ? '수도' : i === 0 ? '변경 마을' : '마을',
        capital,
        frontier: i === 0,
        mapIndex: i,
        level: 1 + Math.floor((i * 29) / Math.max(1, townCount - 1)),
        description: capital
          ? `${k.name}의 중심에 자리한 수도 ${n}. 세 왕국의 경계와 왕도가 만나는 오래된 맹약의 도시다.`
          : i === 0
            ? `${k.name} 국경의 작은 변경 마을 ${n}. 왕국 지도의 가장자리에서 길을 떠나는 여행자들이 마지막으로 보급을 갖춘다.`
            : `${k.name}의 ${k.biome}에 자리한 ${n}. 오래된 별의 봉인과 왕실의 세금길을 함께 지키는 마을이다.`
      });
    }
  });
  const placeKinds = ['숲길', '고갯길', '잿길', '습지', '폐허', '바위벌', '강나루', '협곡', '언덕', '수림'];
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
    const ki = i % 3,
      k = kingdoms[ki],
      isCave = i % 4 === 3,
      kind = isCave ? caveKinds[(i * 7) % 10] : placeKinds[(i * 3) % 10],
      name = `${nameA[(i * 9 + 2) % 20]}${nameB[(i * 13 + 6) % 20]}${kind}`;
    regions.push({
      id: `r-${i}`,
      name,
      kingdom: k.id,
      kingdomName: k.name,
      kind: isCave ? '동굴·유적' : '필드',
      biome: k.biome,
      level: 1 + Math.floor((i * 29) / 79),
      description: `${name}은(는) ${k.name}의 오래된 변경. 재의 별이 밝아진 뒤 괴물과 봉인의 기운이 번져 왔다.`
    });
  }
  const monsterPrefixes = [
    '잿빛',
    '서리송곳니',
    '핏빛',
    '검은뿔',
    '달그늘',
    '룬에 물든',
    '황혼',
    '무덤의',
    '갈퀴',
    '철가죽',
    '독안개',
    '별먹는',
    '뿌리잠복',
    '화산',
    '비명',
    '뼈갑옷',
    '황금눈',
    '재비늘',
    '늪지',
    '밤의'
  ];
  const monsterKinds = [
    '늑대',
    '멧돼지',
    '살쾡이',
    '박쥐떼',
    '거미',
    '뿔토끼',
    '여우',
    '곰',
    '들개',
    '숲표범',
    '독사',
    '악어',
    '전갈',
    '매',
    '큰까마귀',
    '하이에나',
    '고블린',
    '홉고블린',
    '코볼트',
    '오크',
    '오크 광전사',
    '오크 주술사',
    '놀',
    '오우거',
    '트롤',
    '사이클롭스',
    '거인',
    '미노타우로스',
    '켄타우로스',
    '도적',
    '산적',
    '광신도',
    '망령',
    '구울',
    '해골기사',
    '밴시',
    '리치',
    '좀비',
    '흡혈귀',
    '와이번',
    '그리핀',
    '바실리스크',
    '용',
    '히드라',
    '만티코어',
    '임프',
    '악마견',
    '서큐버스',
    '상급 마족',
    '지옥의 사냥개',
    '그림자정령',
    '불의 정령',
    '서리 정령',
    '골렘',
    '가고일',
    '미믹',
    '요정 도깨비',
    '숲 트롤',
    '늪 괴물',
    '문어 괴물',
    '거대 벌레',
    '수정 거미',
    '부패한 시체',
    '해골 궁수',
    '망령 기사',
    '듀라한',
    '미라',
    '리퍼',
    '그림자 늑대',
    '박쥐 귀족',
    '리자드맨',
    '버그베어',
    '사티로스',
    '하피',
    '콕카트리스',
    '키메라',
    '스핑크스',
    '켈피',
    '만드라고라',
    '식인 식물',
    '거대 버섯',
    '뿌리 정령',
    '얼음 거인',
    '화염 거인',
    '돌 거인',
    '룬 수호자',
    '강철 골렘',
    '진흙 골렘',
    '번개 정령',
    '대지 정령',
    '폭풍 정령',
    '유령선 선원',
    '저주받은 기사',
    '검은 수도사',
    '이단 심문관',
    '벌레 군주',
    '거대 지네',
    '바다 트롤',
    '심연 문어',
    '고대 악마',
    '핏빛 망령'
  ];
  const monsterCategory = kind =>
    /오크/.test(kind)
      ? '오크형'
      : /고블린|홉고블린|코볼트|놀/.test(kind)
        ? '고블린형'
        : /악마|마족|임프|서큐버스|지옥/.test(kind)
          ? '악마형'
          : /늑대|멧돼지|살쾡이|박쥐|뿔토끼|여우|곰|들개|표범|독사|악어|전갈|매|까마귀|하이에나|사냥개|벌레|거미/.test(
                kind
              )
            ? '동물형'
            : /망령|구울|해골|밴시|리치|좀비|흡혈귀|시체|미라|리퍼|듀라한|저주받은 기사/.test(kind)
              ? '언데드형'
              : /와이번|그리핀|바실리스크|용|히드라|만티코어|콕카트리스|키메라/.test(kind)
                ? '용족'
                : /정령/.test(kind)
                  ? '정령형'
                  : /골렘|가고일|미믹/.test(kind)
                    ? '구성체'
                    : /거인|오우거|트롤|사이클롭스/.test(kind)
                      ? '거인형'
                      : '인간형';
  const monsterSuffix = [
    '추적자',
    '약탈자',
    '사냥꾼',
    '감시자',
    '파수꾼',
    '어미',
    '광전사',
    '주술사',
    '잠복자',
    '우두머리'
  ];
  const itemName = (part, noun) => {
    const cleaned = part
      .replace('붉은언덕', '붉은 언덕')
      .replace('깊은숲', '깊은 숲')
      .replace('검은별', '검은 별')
      .replace('일곱별', '일곱 별');
    if (cleaned.endsWith('의')) return cleaned + ' ' + noun;
    if (['붉은', '푸른', '휘어진', '봉인된'].includes(cleaned)) return cleaned + ' ' + noun;
    return cleaned + '의 ' + noun;
  };
  const monsters = {};
  // 종류별 성격: 체력/공격/방어 배율만 조금씩 다르게 둔다 (같은 레벨에서 전투 길이가 크게 어긋나지 않는 범위)
  const CATEGORY_STATS = {
    용족: { hp: 1.25, attack: 1.1 },
    거인형: { hp: 1.3, attack: 1.05 },
    구성체: { hp: 1.2, defense: 1.5 },
    동물형: { hp: 0.9, attack: 1.05 },
    정령형: { hp: 0.85, attack: 1.15 },
    언데드형: { hp: 1.05 },
    악마형: { attack: 1.15 },
    오크형: { hp: 1.1 },
    고블린형: { hp: 0.9 }
  };
  for (let i = 0; i < 320; i++) {
    const level = 1 + Math.floor((i * 29) / 319),
      kind = monsterKinds[(i * 7 + Math.floor(i / 10)) % monsterKinds.length],
      name = `${monsterPrefixes[(i * 11 + 3) % monsterPrefixes.length]} ${kind}${monsterSuffix[(i * 3 + Math.floor(i / 5)) % monsterSuffix.length]}`,
      region = regions[Math.min(79, Math.floor((i * 80) / 320))],
      itemBand = Math.min(49, Math.floor(((level - 1) * 49) / 30)),
      slots = [
        'sword',
        'dao',
        'spear',
        'axe',
        'greatsword',
        'bow',
        'dagger',
        'staff',
        'wand',
        'helmet',
        'armor',
        'gloves',
        'boots',
        'shield'
      ],
      drops = [];
    for (let n = 0; n < 3; n++) {
      const family = slots[(i + n * 3) % slots.length],
        itemId = `${family}-${String(itemBand).padStart(2, '0')}`;
      drops.push(itemId);
    }
    drops.push(
      level < 8 ? 'hpSmall' : level < 16 ? 'hpMedium' : level < 24 ? 'hpLarge' : 'hpHuge',
      level < 8 ? 'mpSmall' : level < 16 ? 'mpMedium' : level < 24 ? 'mpLarge' : 'mpHuge'
    );
    const lootId = `loot-${i + 1}`;
    DATA.items[lootId] = {
      name: itemName(name, '전리품'),
      group: '전리품',
      value: 2 + level * 2,
      description: `${name}을(를) 쓰러뜨려 얻은 지역 특산물 · 판매가 ${2 + level * 2}닢`
    };
    monsters[`bestiary-${String(i + 1).padStart(3, '0')}`] = {
      name,
      ...monsterStatsForLevel(level, CATEGORY_STATS[monsterCategory(kind)] || {}),
      loot: lootId,
      lootId,
      drops,
      level,
      ecology: monsterCategory(kind),
      category: monsterCategory(kind),
      species: kind,
      regionId: region.id,
      description: `${region.kingdomName}의 ${region.biome} 변경지에서 목격되는 ${monsterCategory(kind)} ${kind} 계열의 괴물. ${level < 8 ? '사냥감이나 여행자를 노린다.' : level < 18 ? '무리를 이루어 길목을 장악한다.' : '고대 봉인의 마력에 물들어 왕국의 군대도 경계한다.'}`
    };
  }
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
  const families = [
    { id: 'helmet', group: '투구', slot: 'helmet', noun: '투구', stat: 'defense', armor: true },
    { id: 'armor', group: '갑옷', slot: 'armor', noun: '갑옷', stat: 'defense', armor: true },
    { id: 'gloves', group: '장갑', slot: 'gloves', noun: '장갑', stat: 'defense', armor: true },
    {
      id: 'sword',
      group: '검',
      slot: 'weapon',
      noun: '검',
      stat: 'attack',
      weaponStat: 'might',
      attackScale: 0.9,
      accuracyBonus: 5
    },
    {
      id: 'dao',
      group: '도',
      slot: 'weapon',
      noun: '도',
      stat: 'attack',
      weaponStat: 'might',
      attackScale: 0.95,
      accuracyBonus: 3
    },
    {
      id: 'spear',
      group: '창',
      slot: 'weapon',
      noun: '창',
      stat: 'attack',
      weaponStat: 'might',
      attackScale: 1.05,
      accuracyBonus: 0
    },
    {
      id: 'axe',
      group: '도끼',
      slot: 'weapon',
      noun: '도끼',
      stat: 'attack',
      weaponStat: 'might',
      attackScale: 1.18,
      accuracyBonus: -7
    },
    {
      id: 'greatsword',
      group: '대검',
      slot: 'weapon',
      noun: '대검',
      stat: 'attack',
      weaponStat: 'might',
      attackScale: 1.28,
      accuracyBonus: -11
    },
    {
      id: 'bow',
      group: '활',
      slot: 'weapon',
      noun: '활',
      stat: 'attack',
      weaponStat: 'agility',
      attackScale: 0.88,
      accuracyBonus: 8
    },
    {
      id: 'dagger',
      group: '단검',
      slot: 'weapon',
      noun: '단검',
      stat: 'attack',
      weaponStat: 'agility',
      attackScale: 0.76,
      accuracyBonus: 12
    },
    {
      id: 'staff',
      group: '지팡이',
      slot: 'weapon',
      noun: '지팡이',
      stat: 'attack',
      weaponStat: 'intelligence',
      magic: true,
      attackScale: 0.82,
      accuracyBonus: 5
    },
    {
      id: 'wand',
      group: '완드',
      slot: 'weapon',
      noun: '완드',
      stat: 'attack',
      weaponStat: 'intelligence',
      magic: true,
      attackScale: 0.72,
      accuracyBonus: 10
    },
    { id: 'shield', group: '방패', slot: 'shield', noun: '방패', stat: 'defense', armor: true },
    { id: 'boots', group: '신발', slot: 'boots', noun: '장화', stat: 'defense', armor: true, light: true }
  ];
  const generatedBases = [];
  families.forEach(f => {
    for (let i = 0; i < 50; i++) {
      const tier = i + 1,
        part = itemParts[(i * 13 + families.indexOf(f) * 17) % itemParts.length],
        noun = f.noun,
        id = `${f.id}-${String(i).padStart(2, '0')}`,
        armorClass = f.armor
          ? f.light
            ? '경갑'
            : f.id === 'shield' || tier % 2 === 0
              ? '중갑'
              : '경갑'
          : null,
        rawPower = f.stat === 'attack' ? 2 + tier * 2 : 1 + Math.floor(tier * 1.5),
        power =
          f.stat === 'attack'
            ? Math.max(1, Math.round(rawPower * (f.attackScale || 1)))
            : Math.max(
                1,
                Math.round(rawPower * (armorClass === '경갑' ? 0.78 : armorClass === '중갑' ? 1.22 : 1))
              ),
        hpBonus = armorClass === '중갑' ? (f.id === 'armor' ? 8 + tier * 2 : 2 + Math.floor(tier / 6)) : 0,
        accuracyBonus = f.accuracyBonus || 0,
        statBonus =
          armorClass === '경갑'
            ? { agility: Math.max(1, Math.ceil(tier / 20)) }
            : f.weaponStat
              ? { [f.weaponStat]: Math.floor(tier / 10) }
              : {},
        itemNameBase = itemName(part, noun),
        displayName = armorClass ? `${armorClass} ${itemNameBase}` : itemNameBase;
      generatedBases.push(id);
      DATA.items[id] = {
        name: displayName,
        group: f.group,
        slot: f.slot,
        tier,
        levelReq: 1 + Math.floor((i * 29) / 49),
        [f.stat]: power,
        ...(hpBonus ? { hpBonus } : {}),
        statBonus,
        family: f.id,
        armorClass,
        weaponStat: f.weaponStat,
        accuracyBonus,
        magicTier: f.magic ? (tier >= 34 ? 3 : tier >= 17 ? 2 : 1) : undefined,
        magicPower: f.magic ? 4 + tier * 2 : undefined,
        description: `${armorClass ? armorClass + ' · ' : ''}${f.stat === 'attack' ? '공격력' : '방어력'} +${power}${accuracyBonus ? ` · 명중 ${accuracyBonus > 0 ? '+' : ''}${accuracyBonus}%` : ''}${statBonus.agility ? ` · 민첩 +${statBonus.agility}` : ''}${hpBonus ? ` · 생명력 +${hpBonus}` : ''}${f.magic ? ` · 마법 등급 ${tier >= 34 ? 3 : tier >= 17 ? 2 : 1}` : ''} · 권장 레벨 ${1 + Math.floor((i * 29) / 49)}`
      };
    }
  });
  for (let i = 0; i < 50; i++) {
    const tier = i + 1,
      band = Math.min(80, 20 + tier);
    DATA.items[`hp-potion-${String(i).padStart(2, '0')}`] = {
      name: itemName(itemParts[(i * 7) % 50], '생명력 영약'),
      group: 'HP 회복제',
      heal: { hp: band },
      tier,
      levelReq: 1 + Math.floor((i * 29) / 49)
    };
    DATA.items[`mp-potion-${String(i).padStart(2, '0')}`] = {
      name: itemName(itemParts[(i * 11 + 5) % 50], '기력 영약'),
      group: 'MP 회복제',
      heal: { mp: band },
      tier,
      levelReq: 1 + Math.floor((i * 29) / 49)
    };
  }
  for (let i = 0; i < 50; i++) {
    generatedBases.push(`hp-potion-${String(i).padStart(2, '0')}`, `mp-potion-${String(i).padStart(2, '0')}`);
  }
  for (const id of generatedBases) {
    const base = DATA.items[id];
    for (const [suffix, label, mult] of [
      ['low', '하급', 0.9],
      ['high', '상급', 1.1]
    ]) {
      const variant = {
        ...base,
        name: label + ' ' + base.name,
        quality: label,
        description: base.description || ''
      };
      for (const key of ['attack', 'defense', 'hpBonus', 'mpBonus'])
        if (Number.isFinite(base[key])) variant[key] = Math.max(1, Math.round(base[key] * mult));
      variant.statBonus = Object.fromEntries(
        Object.entries(base.statBonus || {}).map(([key, value]) => [
          key,
          Math.max(1, Math.round(value * mult))
        ])
      );
      if (base.heal)
        variant.heal = Object.fromEntries(
          Object.entries(base.heal).map(([key, value]) => [key, Math.max(1, Math.round(value * mult))])
        );
      DATA.items[id + '-' + suffix] = variant;
    }
  }
  Object.assign(
    ITEM_BY_NAME,
    Object.fromEntries(Object.entries(DATA.items).map(([id, item]) => [item.name, { id, ...item }]))
  );
  regions.forEach((r, i) => {
    r.monsters = Object.keys(monsters).filter((id, n) => monsters[id].regionId === r.id);
  });
  window.CROWN_WORLD = { kingdoms, villages, regions, monsters, families };
  Object.assign(DATA.monsters, monsters);
  for (const [id, item] of Object.entries(DATA.items)) ITEM_BY_NAME[item.name] = Object.assign({ id }, item);
})();
