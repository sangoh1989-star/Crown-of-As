/* 재의 별 — 데이터 중심 플레이 가능한 MVP */
const V43_APP_VERSION = '0.9.18';
const DATA = {
  races: {
    human: {
      name: '인간',
      village: '강물나루',
      desc: '강 지방의 혈통 — 하나의 왕관을 짊어진 강가의 사람들',
      hpGrowth: 5,
      mpGrowth: 2,
      stats: { might: 1, agility: 2, intelligence: 0, vitality: 0 },
      weapon: 'ironSword',
      item: '낡은 나침반',
      /* 0.5.26 — 종족 고유 기질(패시브) */
      passive: {
        id: 'human-wit',
        name: '전투의 재치',
        short: '치명타 +10% · 방어 후 다음 공격 +30% · 전투·의뢰 경험치·은화 +15%',
        desc: '싸움의 흐름을 읽는 재치 — 치명타 확률 +10%, 방어 후 다음 공격·스킬 피해 +30%, 전투·의뢰 경험치와 은화 +15%.'
      }
    },
    elf: {
      name: '요정',
      village: '은잎숲',
      desc: '은잎 숲지방의 혈통 — 잃어버린 노래를 기억하는 숲의 사람들',
      stats: { might: 0, agility: 3, intelligence: 1, vitality: -1 },
      hpGrowth: 4,
      mpGrowth: 4,
      weapon: 'elfBow',
      item: '은잎 활',
      passive: {
        id: 'elf-grace',
        name: '숲혈의 몸놀림',
        short: '회피 +15% · 명중 +8% · 마법 위력 +15% · 전투 턴마다 마력 +2',
        desc: '숲의 감각이 몸을 인도한다 — 회피 +15%, 명중 +8%, 마법 위력 +15%, 전투 턴마다 마력 +2.'
      }
    },
    dwarf: {
      name: '드워프',
      village: '돌숨산채',
      desc: '돌숨 산지방의 혈통 — 닫힌 문의 맹세를 지키는 산의 사람들',
      stats: { might: 2, agility: -1, intelligence: 0, vitality: 2 },
      hpGrowth: 7,
      mpGrowth: 2,
      weapon: 'runeHammer',
      item: '룬 망치',
      passive: {
        id: 'dwarf-grit',
        name: '산혈의 뚝심',
        short: '피해 감소 +12% · 방어 무시 +15% · 물리 공격 +12% · 생명력 35% 이하 시 공격·방어 +15% · 회피 −8%',
        desc: '산의 사람은 쓰러지지 않는다 — 피해 감소 +12%, 방어 무시 +15%, 물리 공격 +12%, 생명력 35% 이하일 때 공격·방어 +15%, 회피 −8%.'
      }
    }
  },
  items: {
    leatherCap: { name: '여행자의 두건', group: '투구', slot: 'helmet' },
    ironCoif: { name: '철테 가죽 투구', group: '투구', slot: 'helmet' },
    rangerHood: { name: '숲길 추적자의 후드', group: '투구', slot: 'helmet' },
    runeHelm: { name: '룬 새김 산악 투구', group: '투구', slot: 'helmet' },
    leatherArmor: { name: '여행자의 가죽 갑옷', group: '갑옷', slot: 'armor' },
    ringMail: { name: '고리 사슬 갑옷', group: '갑옷', slot: 'armor' },
    rangerCoat: { name: '잎그늘 사냥꾼 외투', group: '갑옷', slot: 'armor' },
    dwarvenPlate: { name: '돌숨산채 판금 흉갑', group: '갑옷', slot: 'armor' },
    leatherGloves: { name: '가죽 손장갑', group: '장갑', slot: 'gloves' },
    rangerGloves: { name: '매사냥꾼 손등 장갑', group: '장갑', slot: 'gloves' },
    ironGauntlets: { name: '철편 건틀릿', group: '장갑', slot: 'gloves' },
    shortBow: { name: '사냥용 단궁', group: '무기', slot: 'weapon' },
    ironSword: { name: '낡은 철검', group: '무기', slot: 'weapon' },
    twinDaggers: { name: '쌍날 비수', group: '무기', slot: 'weapon' },
    ashStaff: { name: '마디진 지팡이', group: '무기', slot: 'weapon' },
    pilgrimMace: { name: '순례자의 철퇴', group: '무기', slot: 'weapon' },
    orcAxe: { name: '오크 쪼개기 도끼', group: '무기', slot: 'weapon' },
    starStaff: { name: '별무늬 월장석 지팡이', group: '무기', slot: 'weapon' },
    silverBow: { name: '은월 장궁', group: '무기', slot: 'weapon' },
    oakShield: { name: '떡갈나무 방패', group: '방패', slot: 'shield' },
    roundShield: { name: '철테 원형 방패', group: '방패', slot: 'shield' },
    runeShield: { name: '산맥 룬 방패', group: '방패', slot: 'shield' },
    // 0.4.9 — 상점이 파는 단일 회복제 2종(총 생명력·총 마력의 25%씩). 옛 등급 물약 정의는 세이브 호환을 위해 남긴다.
    hpPotion: {
      name: '생명력 회복제',
      group: '생명력 회복제',
      heal: { hp: 25 },
      value: 30,
      description: '총 생명력의 25%를 회복합니다.'
    },
    mpPotion: {
      name: '마력 회복제',
      group: '마력 회복제',
      heal: { mp: 25 },
      value: 30,
      description: '총 마력의 25%를 회복합니다.'
    },
    hpSmall: { name: '소형 생명력 회복 물약', group: '생명력 회복제', heal: { hp: 20 } },
    hpMedium: { name: '중형 생명력 회복 물약', group: '생명력 회복제', heal: { hp: 35 } },
    hpLarge: { name: '대형 생명력 회복 물약', group: '생명력 회복제', heal: { hp: 55 } },
    hpHuge: { name: '초대형 생명력 회복 물약', group: '생명력 회복제', heal: { hp: 80 } },
    mpSmall: { name: '소형 마력 회복 물약', group: '마력 회복제', heal: { mp: 20 } },
    mpMedium: { name: '중형 마력 회복 물약', group: '마력 회복제', heal: { mp: 35 } },
    mpLarge: { name: '대형 마력 회복 물약', group: '마력 회복제', heal: { mp: 55 } },
    mpHuge: { name: '초대형 마력 회복 물약', group: '마력 회복제', heal: { mp: 80 } },
    hareHide: { name: '뿔토끼 가죽', group: '재료' },
    wolfFang: { name: '늑대 송곳니', group: '재료' },
    goblinPouch: { name: '검댕 동전 주머니', group: '재료' },
    orcShoulder: { name: '금 간 흑철 어깨갑', group: '재료' },
    dragonScale: { name: '용비늘 파편', group: '재료' },
    demonShard: { name: '봉인된 별의 파편', group: '퀘스트' },
    compass: { name: '낡은 나침반', group: '탐험품' },
    elfBow: { name: '은잎 활', group: '무기', slot: 'weapon' },
    runeHammer: { name: '룬 망치', group: '무기', slot: 'weapon' },
    bandage: { name: '아마포 붕대', group: '재료' },
    starShard: { name: '별의 조각', group: '재료', artKey: 'starFragment', value: 6, description: '장비를 분해해 얻는 조각 · 세트 공방에서 부위를 만들고 옵션을 다듬는 데 쓴다' },
    boots: { name: '기워 신은 장화', group: '신발', slot: 'boots' },
    wildHerbs: { name: '마른 약초', group: '재료' },
    starFragment: { name: '별자리 조각', group: '퀘스트' },
    starScribble: { name: '별의 낙서', group: '퀘스트' },
    goblinMark: { name: '고블린 표식', group: '퀘스트' },
    villageCharm: { name: '마을의 부적', group: '퀘스트' },
    healingDraught: { name: '회복 물약', group: '생명력 회복제', heal: { hp: 30 } },
    starPact: { name: '재비늘 용의 맹세', group: '퀘스트' },
    sealedRune: { name: '산의 봉인 룬', group: '퀘스트' },
    brokenRune: { name: '깨진 봉인 룬', group: '퀘스트' },
    /* 0.5.19(#2362) 버그 수정 — 숲 성소 사건 보상 '숲의 봉인 조각'만 아이템 정의가 없어
     * addItem이 임시 '이야기' 아이템(story-…)으로 만들었다. 산의 봉인 룬(sealedRune)과 짝을 이루도록 정의를 넣는다. */
    forestShard: { name: '숲의 봉인 조각', group: '퀘스트' }
  },
  stats: {
    might: '힘',
    agility: '민첩',
    wisdom: '지혜',
    intelligence: '지력',
    vitality: '체력',
    luck: '행운'
  },
  spells: [
    // 주문 등급이 오를수록 한 방 위력(scale)이 커지지만 마력 효율은 낮아진다.
    // 1등급은 값싼 견제기, 2·3등급은 마력이 넉넉할 때 쓰는 결정타로 쓰이도록 조정했다.
    { id: 'ember', name: '불씨 탄환', tier: 1, cost: 3, power: 4, scale: 1 },
    { id: 'frost', name: '서리창', tier: 2, cost: 6, power: 10, scale: 1.15 },
    { id: 'starfall', name: '별빛 낙하', tier: 3, cost: 9, power: 20, scale: 1.3 }
  ],
  monsters: {
    hare: { name: '뿔토끼', hp: 8, attack: 7, xp: 10, loot: '뿔토끼 가죽', drops: ['hpSmall', 'wildHerbs'] },
    wolf: {
      name: '회색늑대',
      hp: 14,
      attack: 9,
      xp: 15,
      loot: '늑대 송곳니',
      drops: ['hpSmall', 'leatherGloves', 'rangerGloves', 'shortBow']
    },
    goblin: {
      name: '갈퀴고블린',
      hp: 18,
      attack: 10,
      xp: 22,
      loot: '검댕 동전 주머니',
      drops: ['mpSmall', 'ironCoif', 'twinDaggers', 'roundShield']
    },
    orc: {
      name: '흑철 오크 정찰병',
      hp: 26,
      attack: 12,
      xp: 30,
      loot: '금 간 흑철 어깨갑',
      drops: ['hpMedium', 'orcAxe', 'ringMail', 'oakShield']
    },
    dragon: {
      name: '재비늘 용의 새끼',
      hp: 40,
      attack: 14,
      xp: 45,
      loot: '용비늘 파편',
      drops: ['hpLarge', 'mpLarge', 'silverBow', 'dwarvenPlate']
    },
    demon: {
      name: '문지기 마족 나르벨',
      hp: 52,
      attack: 16,
      xp: 60,
      loot: '봉인된 별의 파편',
      drops: ['hpHuge', 'mpHuge', 'hpHuge', 'mpHuge', 'starStaff', 'runeHelm', 'runeShield']
    }
  }
};
/* ===== 전투·성장 밸런스 공식 =====
 * 몬스터·경험치·방어 감쇠 수치는 이 구간의 함수에서만 정한다.
 * tools/simulate-combat.js가 실제 전투 코드를 굴려 이 수치를 검증한다. */
const HARDER = { hp: 0.12, attack: 0.3 };
function monsterStatsForLevel(level, mult = {}) {
  const L = Math.max(1, level);
  /* 0.5.31 — 10레벨을 넘으면 기초 체력 증가를 완만하게.
   * 0.9.7 (#10570) — 최대 −25%까지 깎던 것을 최대 −10%로 완화해 중반(14~20레벨) 몬스터가 너무 물렁해지지 않게 한다. */
  /* 0.8.0 — 능력치 숙련이 공격에 실린 만큼 생명력을 레벨당 0.8%씩(최대 30%) 더한다. */
  const growCurve = 1 + Math.min(0.3, Math.max(0, L - 4) * 0.008);
  const hpCurve = L <= 10 ? 1 : Math.max(0.9, 1 - 0.01 * (L - 10));
  /* 0.5.31 — 15레벨을 넘으면 경험치를 조금 더 준다(최대 ×1.85): 4막 후반 권장 레벨이 한 길목에 +3씩 오르는데
   * 메인 길만 걸으면 5~6레벨 뒤처지던 것을 줄인다. */
  const xpCurve = L <= 15 ? 1 : Math.min(1.85, 1 + 0.06 * (L - 15));
  /* 0.5.34 — 후반 방어구(영웅·전설)와 턴당 재생이 몬스터 공격력을 앞질러 사실상 죽지 않던 문제:
   * 16레벨부터 공격력을 레벨당 +5%(최대 ×1.7) 더 올린다. 15레벨까지는 그대로. */
  const atkCurve = L <= 15 ? 1 : Math.min(1.7, 1 + 0.05 * (L - 15));
  /* 0.9.2 — 난이도: 너무 쉽던 초·중반만 올린다. 3레벨부터 매워져 7~13레벨에서 가장 높다.
   * 0.9.7 (#10570) — 13레벨 정점(+30% 공격 · +12% 생명력) 뒤 14~21레벨에서 곧바로 0으로 떨어지던 것을
   * 7~16레벨까지 유지하고 17~24레벨에 걸쳐 완만하게 줄이도록 바꿔, 다음 마을로 넘어갈수록 몬스터가
   * 약하게 느껴지던 14~21레벨 구간을 메운다(24레벨부터는 예전처럼 가산 없음). */
  const harder = Math.min(1, Math.max(0, L - 2) / 5) * Math.min(1, Math.max(0, 24 - L) / 8),
    share = mult.harder ?? 1,
    hardHp = 1 + HARDER.hp * harder * share,
    hardAtk = 1 + HARDER.attack * harder * share;
  return {
    hp: Math.round((7 + 12 * L) * hpCurve * growCurve * hardHp * (mult.hp || 1)),
    attack: Math.max(1, Math.round((3 + 0.9 * L) * atkCurve * hardAtk * (mult.attack || 1))),
    defense: Math.max(1, Math.ceil(L * 0.5 * (mult.defense || 1))),
    xp: Math.round((8 + 5 * L) * xpCurve * (mult.xp || 1))
  };
}
/* ===== 0.6.5 — 우두머리 난이도 =====
 * 막 관문·던전 우두머리·나르벨·되살아난 메아리의 능력치 배율을 이 표 하나로 정한다(tools/simulate-boss.js도 이 표를 읽는다).
 *   reach        : 내 레벨이 권장 레벨을 넘으면 우두머리도 이만큼까지 따라 오른다
 *   enrageAt     : 생명력이 이 비율 아래로 떨어지면 격노한다(공격 × enrageAttack, 전조가 2턴마다) */
const BOSS_TUNING = {
  gate: { hp: 3.2, attack: 2.05, defense: 1.25, xp: 4 },
  lair: { hp: 2.6, attack: 1.5, late: 0.05, defense: 1.25, xp: 3.2 },
  lairDeep: { hp: 2.8, attack: 1.6, late: 0.04, defense: 1.25, xp: 5 },
  seal: { hp: 5.2, attack: 2.6, defense: 1.25, xp: 4.5 },
  guardian: { hp: 5.2, attack: 3, defense: 1.3, xp: 8 },
  echo: { hp: 4.2, attack: 2.0, defense: 1.3, xp: 4 },
  gateReach: 4,
  guardianReach: 8,
  enrageAt: 0.5,
  enrageAttack: 1.25,
  enrageTelegraphEvery: 2
};
/* late가 있는 던전 우두머리는 중반 장비의 방어·재생에 뒤지지 않도록 8레벨부터 레벨당 그만큼(최대 45%) 공격이 더 오른다.
 * 영웅 장비가 맞춰지는 14~22레벨에서는 재생과 방어가 앞서므로 모든 우두머리의 공격을 28% 더한다. */
/* 능력치 숙련이 더해진 만큼 우두머리의 생명력도 레벨을 따라 조금 두꺼워진다. */
function bossStatsFor(kind, level, grow = 1) {
  const t = BOSS_TUNING[kind],
    late = (1 + Math.min(0.45, Math.max(0, level - 8) * (t.late || 0))) * (level >= 14 && level <= 22 ? (kind === 'gate' ? 1.24 : 1.34) : level > 22 && level <= 30 && kind !== 'lair' ? 1.15 : 1);
  /* 우두머리는 이미 읽고 싸워야 이기는 수준이라 0.9.2의 상승폭을 조금만 받는다 */
  return monsterStatsForLevel(level, { ...t, harder: 0.2, hp: t.hp * grow * (1 + Math.min(0.17, level * 0.0032)), attack: t.attack * late * grow * (level > 26 ? 1.11 : 1) });
}
function bossLevelFor(base, reach) {
  const lv = Math.max(1, Math.round(Number(game?.level) || 1));
  return Math.min(base + reach, Math.max(base, lv));
}
/* ===== 몬스터 4단계 등급(티어) =====
 * 1티어 일반(Lv.1~4) · 2티어 정예(Lv.4~8) · 3티어 위험(Lv.8~13) · 4티어 재앙(Lv.12+)
 * 경계 레벨은 인접 티어와 겹치며, 생성·스폰 시에는 1–4 / 5–8 / 9–12 / 13–30으로 나눈다.
 * 보스(던전 보스·나르벨·성소 사건 우두머리)는 등급 배지가 '보스'로 표시된다. */
function monsterTierForLevel(level) {
  const L = Math.max(1, Math.round(Number(level) || 1));
  return L <= 4 ? 1 : L <= 8 ? 2 : L <= 12 ? 3 : 4;
}
/* ===== 몬스터 등급 4단계 가중치 (0.5.18) =====
 * 0.5.0~0.5.17의 5단계(일반·강화·정예·희귀·보스)를 사용자 요청(#2299)대로 일반·강화·정예·보스 4단계로 통일하고,
 * 능력치와 보상 가중치를 이 단일 상수 표 하나로 모았다. 모든 값은 일반 = 1.00 기준 배율이다(보스 보상만 절대 확률 bump).
 *   hp·attack·defense : monsterStatsForLevel()에 곱하는 능력치 배율
 *   xp                : 경험치 배율(monsterStatsForLevel의 xp)
 *   gold              : 은화 보상 배율(전투 승리 시 기본 은화 × gold)
 *   dropRate          : 전리품·장비·필드 추가 장비 드랍 확률 배율(MONSTER_GRADE_DROP = 기본 확률 × dropRate, 상한 DROP_CHANCE_CAP)
 *   bump              : 드랍된 장비를 한 등급 올릴 확률(아이템 등급 가중치, dropGradeCap 상한 유지)
 * 단조 증가(일반 < 강화 < 정예 < 보스)와 dropGradeCap 준수는 tools/audit-data.js가 전수 검사한다. */
const MONSTER_GRADE_WEIGHTS = {
  일반: { key: 'normal', rank: 1, hp: 1.0, attack: 1.0, defense: 1.0, xp: 1.0, gold: 1.0, dropRate: 1.0, bump: 0.1, special: false, desc: '기본 개체' },
  강화: { key: 'enhanced', rank: 2, hp: 1.3, attack: 1.14, defense: 1.12, xp: 1.35, gold: 1.4, dropRate: 1.25, bump: 0.16, special: false, desc: '능력치가 오른 개체' },
  정예: { key: 'elite', rank: 3, hp: 1.75, attack: 1.3, defense: 1.24, xp: 1.85, gold: 2.0, dropRate: 1.55, bump: 0.24, special: true, desc: '특수 능력을 지닌 개체' },
  보스: { key: 'boss', rank: 4, hp: 2.5, attack: 1.45, defense: 1.44, xp: 3.0, gold: 3.2, dropRate: 2.0, bump: 0.34, special: true, bossReward: true, desc: '높은 능력치와 고유 보상을 지닌 개체' }
};
const MONSTER_GRADE_ORDER = Object.keys(MONSTER_GRADE_WEIGHTS);
/* 0.5.18 — 4단계 등급(이름 접두사 기반): 일반 · 강화 · 정예 · 보스
 * 티어(1~4, 레벨 구간)와 등급(4단계)은 서로 다른 축이다. 예) 1티어 정예 '저주받은 유령', 3티어 정예 '잔혹한 그리핀', 4티어 보스 '고대의 드래곤'. */
const MONSTER_GRADE_LABELS = { 1: '일반', 2: '강화', 3: '정예', 4: '보스' };
const MONSTER_GRADE_KEYS = {
  일반: 'normal',
  강화: 'enhanced',
  정예: 'elite',
  보스: 'boss'
};
/* 0.5.18 — 옛 세이브·도감에 남은 폐지 등급('희귀' 및 내부 키 'rare')은 정예로 매핑한다. */
const LEGACY_MONSTER_GRADE_MAP = { 희귀: '정예', rare: '정예', normal: '일반', enhanced: '강화', elite: '정예', boss: '보스' };
function normalizeMonsterGradeLabel(label) {
  if (!label) return '';
  if (MONSTER_GRADE_KEYS[label]) return label;
  return LEGACY_MONSTER_GRADE_MAP[label] || '';
}
const MONSTER_TIER_DEFAULT_GRADE = { 1: '일반', 2: '강화', 3: '정예', 4: '보스' };
const MONSTER_SPECIAL_TEXT = {
  광폭: '생명력이 절반 아래로 떨어지면 공격력 +30%',
  맹독: '30% 확률로 맹독을 묻혀 추가 피해',
  화염: '30% 확률로 불길을 붙여 추가 피해',
  냉기: '30% 확률로 냉기를 스며들게 해 추가 피해',
  흡혈: '입힌 피해의 30%를 생명력으로 회복'
};
function monsterTierInfo(tier) {
  return (
    window.CROWN_WORLD?.MONSTER_TIERS?.[tier] ||
    {
      1: { tier: 1, title: '1티어 · 초반', minLevel: 1, maxLevel: 4, stage: 'early', stageLabel: '초반 · 변경지와 첫 번째 왕국 초입' },
      2: { tier: 2, title: '2티어 · 중반', minLevel: 5, maxLevel: 8, stage: 'mid', stageLabel: '중반 · 깊은 숲·늪·산맥·마을 외곽' },
      3: { tier: 3, title: '3티어 · 중후반', minLevel: 9, maxLevel: 12, stage: 'late', stageLabel: '중후반 · 고대 유적·왕릉·성소 사건 주변' },
      4: { tier: 4, title: '4티어 · 재앙', minLevel: 13, maxLevel: 30, stage: 'endgame', stageLabel: '후반 · 용화염 문·신들의 무덤 (드래곤은 Lv.24+)' }
    }[tier] || {
      tier,
      title: tier + '티어',
      minLevel: 1,
      maxLevel: 30,
      stage: 'early',
      stageLabel: '변경지'
    }
  );
}
function monsterTierOf(enemy) {
  const t = Number(enemy?.tier);
  if (t >= 1 && t <= 4) return t;
  const source = enemy?.id ? window.CROWN_WORLD?.monsters?.[enemy.id] : null;
  if (source?.tier) return source.tier;
  return monsterTierForLevel(enemy?.level || 1);
}
function monsterGradeLabelOf(enemy) {
  /* 0.5.18 — 보스 판정(isBoss)과 등급 '보스'를 항상 일치시킨다. 옛 '희귀' 등급 문자열은 정예로 정규화한다. */
  if (enemy?.isBoss) return '보스';
  const normalized = normalizeMonsterGradeLabel(enemy?.gradeLabel);
  if (normalized) return normalized;
  return MONSTER_TIER_DEFAULT_GRADE[monsterTierOf(enemy)] || '일반';
}
function monsterGradeKeyOf(enemy) {
  return MONSTER_GRADE_KEYS[monsterGradeLabelOf(enemy)] || 'normal';
}
function monsterGradeWeightOf(enemy) {
  return MONSTER_GRADE_WEIGHTS[monsterGradeLabelOf(enemy)] || MONSTER_GRADE_WEIGHTS['일반'];
}
function monsterIsBossOf(enemy) {
  return monsterGradeLabelOf(enemy) === '보스';
}
/* 0.5.3 — 몬스터가 여러 마리(무리)면 이름을 '~ 무리'로 표기한다. 이미 '무리'로 끝나면 그대로 둔다.
 * '무리'는 받침이 없어 조사(가/를/와)가 자연스럽게 붙는다(예: 사나운 늑대 무리가, 고블린 무리를). */
function pluralMonsterName(name) {
  const clean = String(name || '').trim();
  if (!clean) return '괴물 무리';
  return /무리$/.test(clean) ? clean : `${clean} 무리`;
}
/* 등급 글자 — 이름 앞에 강화(초록) · 정예(파랑) · 보스(주황)를 적는다. 일반은 적지 않는다. */
const GRADE_WORDS = { enhanced: '강화', elite: '정예', boss: '보스' };
function monsterGradeBadgeHtml(enemy) {
  const key = monsterGradeKeyOf(enemy);
  return GRADE_WORDS[key] ? `<span class="grade-badge grade-${key}">${GRADE_WORDS[key]}</span>` : '';
}
function xpForLevel(level) {
  return Math.round(15 * Math.pow(Math.max(1, level), 1.5) + 15);
}
/* ===== 적응형 난이도 =====
 * 몬스터의 기본 스탯은 지역 진행도(레벨)로 정해진다. 여기에 플레이어의 실제 전투력
 * (공격력·방어력·생명력·명중·회피를 합친 값)이 그 레벨의 기준 전투력보다 높을수록 몬스터 스탯이 함께 오른다.
 * 오른 배율(scale)만큼 경험치·은화·드롭 확률도 비례해 늘어난다. 기준 이하의 플레이어에게는 배율 1.0(상향 없음). */
function withGame(temp, fn) {
  const saved = game;
  game = temp;
  try {
    return fn();
  } finally {
    game = saved;
  }
}
// 전투력 = √(기대 피해 × 유효 생명력), 상대는 같은 레벨의 몬스터
function combatPower(enemyLevel) {
  const d = derivedStats(),
    enemyDefense = Math.ceil(Math.max(1, enemyLevel) * 0.5),
    hit = accuracyVs(enemyLevel) / 100,
    damage = Math.max(1, 3.5 + d.attack - enemyDefense) * hit * (1 + (d.critical / 100) * 0.5),
    ehp = game.maxHp / ((1 - armorMitigation(d.defense, enemyLevel)) * (1 - d.evasion / 100) * (1 - (d.damageReduction || 0) / 100));
  return Math.sqrt(damage * ehp);
}
// 기준 플레이어: 인간, 보너스 포인트를 힘 40% / 민첩 30% / 체력 30%로 배분, 해당 레벨 상점 등급 장비를 갖춘 상태
function referenceGame(level, trained = 0.6) {
  const L = Math.max(1, Math.round(level)),
    race = DATA.races.human,
    points = L - 1,
    asMight = Math.round(points * 0.4),
    asAgility = Math.round(points * 0.3),
    g = itemGradeForLevel(L),
    /* 0.7.0 — 떨어진 것과 산 것만으로 걸어 보면 방어구는 한 등급 아래, 무기는 새 등급이 열리고 두 레벨쯤 뒤에 갖춘다. */
    fresh = itemGradeForLevel(Math.max(1, L - 2)) < g,
    /* 고급(2등급)까지는 진열대에서 바로 살 수 있다 */
    behind = g > 2 ? 1 : 0,
    id = (family, d = 0) => `${family}-g${Math.max(1, g - d)}`;
  /* 0.7.0 — 기준 플레이어는 그 레벨에서 할 수 있는 단련의 6할을 마친 것으로 본다. */
  const training = Object.fromEntries(['weapon', 'armor', 'helmet', 'shield', 'gloves', 'boots'].map(slot => [slot, Math.floor(Math.min(25, Math.floor(L / 2)) * trained)]));
  return {
    level: L,
    training,
    flags: {},
    stats: {
      might: 5 + race.stats.might + asMight + Math.floor(L / 10),
      agility: 5 + race.stats.agility + asAgility,
      wisdom: 5,
      intelligence: 5 + race.stats.intelligence,
      vitality: 5 + race.stats.vitality + (points - asMight - asAgility),
      luck: 5
    },
    equipment: {
      weapon: id('longsword', fresh ? behind : 0),
      armor: id('armor', behind),
      helmet: id('helmet', behind),
      shield: id('shield', behind),
      gloves: id('gloves', 1),
      boots: id('boots', 1)
    },
    baseMaxHp: 24 + race.hpGrowth * 2 + race.hpGrowth * (L - 1),
    baseMaxMp: 10 + race.mpGrowth * 2 + race.mpGrowth * (L - 1),
    hp: 1,
    mp: 1
  };
}
const REFERENCE_POWER = {};
function referencePower(level) {
  const L = Math.max(1, Math.round(level));
  if (!REFERENCE_POWER[L])
    REFERENCE_POWER[L] = withGame(referenceGame(L), () => {
      syncEquipmentVitals();
      return combatPower(L);
    });
  return REFERENCE_POWER[L];
}
/* 0.5.29 — 적응형 강화(×2.00) 배율 로직 제거. 아래 combatPower·referencePower는 밸런스 시뮬레이션 기준선 계산용으로만 남긴다. */
function tierForLevel(level) {
  return Math.max(0, Math.min(49, Math.floor(((level - 1) * 49) / 29)));
}
/* ===== 아이템 등급(1~5: 일반/고급/희귀/영웅/전설) · 등급별 분포 =====
 * 레벨 구간: Lv.1~4 초반 · 5~9 중반 · 10~15 중후반 · 16+ 후반~최종장
 * 상점·드롭·보상 모두 이 등급표와 레벨 구간으로만 정해진다. */
function itemGradeForLevel(level) {
  const L = Math.max(1, Math.round(Number(level) || 1));
  return L <= 4 ? 1 : L <= 9 ? 2 : L <= 15 ? 3 : L <= 22 ? 4 : L <= 37 ? 5 : 6;
}
function progressBandForLevel(level) {
  const L = Math.max(1, Math.round(Number(level) || 1));
  return L <= 4 ? 'early' : L <= 9 ? 'mid' : L <= 15 ? 'late' : L <= 37 ? 'end' : 'myth';
}
/* 몬스터 등급(4단계) × 레벨 구간별 장비 드롭 등급 확률표([1등급..5등급]) — 드랍 아이템 등급 가중치(0.5.18).
 * 각 행의 합은 1이고, 등급이 높을수록 기대 드롭 등급이 계단식으로 올라간다.
 * late(Lv10~15)는 상한 g3까지, end(Lv16~37)는 g4·g5까지의 분포다. 실제 드랍은 rollDropGrade가 dropGradeCap(level)로 한 번 더 자른다.
 * 0.9.12 (#11631·#11642) — end·myth 구간 보스(최상위)는 희귀 85% · 영웅 10% · 전설(+신화) 5%로 고정하고,
 * 일반 < 강화 < 정예 < 보스 기대 등급의 단조 증가를 지키도록 아래 행들을 정렬했다. */
const DROP_GRADE_TABLE = {
  early: {
    일반: [0.88, 0.12, 0, 0, 0],
    강화: [0.68, 0.32, 0, 0, 0],
    정예: [0.45, 0.55, 0, 0, 0],
    보스: [0.12, 0.88, 0, 0, 0]
  },
  mid: {
    일반: [0.3, 0.65, 0.05, 0, 0],
    강화: [0.18, 0.72, 0.1, 0, 0],
    정예: [0.04, 0.6, 0.36, 0, 0],
    보스: [0, 0.35, 0.65, 0, 0]
  },
  late: {
    일반: [0, 0.45, 0.55, 0, 0],
    강화: [0, 0.3, 0.7, 0, 0],
    정예: [0, 0.12, 0.88, 0, 0],
    보스: [0, 0.02, 0.98, 0, 0]
  },
  end: {
    일반: [0, 0, 0.96, 0.03, 0.01],
    강화: [0, 0, 0.93, 0.05, 0.02],
    정예: [0, 0, 0.89, 0.08, 0.03],
    보스: [0, 0, 0.85, 0.1, 0.05]
  },
  /* 0.7.0 — 다섯 봉인 원정(Lv38~)에서는 신화가 섞여 나온다. 0.9.12 — 보스는 영웅 10% · 전설+신화 5% 고정. */
  myth: {
    일반: [0, 0, 0.96, 0.03, 0.008, 0.002],
    강화: [0, 0, 0.93, 0.05, 0.015, 0.005],
    정예: [0, 0, 0.89, 0.08, 0.022, 0.008],
    보스: [0, 0, 0.85, 0.1, 0.035, 0.015]
  }
};
/* 0.5.18 — 등급별 드랍 확률(절대 수치는 낮게 유지)과 '장비 등급 한 단계 상승' 확률.
 * MONSTER_GRADE_WEIGHTS의 dropRate·bump에서 파생한다(기본 확률 × dropRate).
 * loot: 전리품, equip: 장비 드랍, fieldEquip: 필드 추가 장비 드랍, bump: 드랍된 장비를 한 등급 위로 올릴 확률. */
const MONSTER_DROP_BASE = { loot: 0.3, equip: 0.065, fieldEquip: 0.035 };
const roundDropRate = v => Math.round(v * 1e5) / 1e5;
const MONSTER_GRADE_DROP = Object.fromEntries(
  MONSTER_GRADE_ORDER.map(label => {
    const w = MONSTER_GRADE_WEIGHTS[label];
    return [
      label,
      {
        loot: roundDropRate(MONSTER_DROP_BASE.loot * w.dropRate),
        equip: roundDropRate(MONSTER_DROP_BASE.equip * w.dropRate),
        fieldEquip: roundDropRate(MONSTER_DROP_BASE.fieldEquip * w.dropRate),
        bump: w.bump
      }
    ];
  })
);
/* 드랍 확률 상한 — 등급·보정이 겹쳐도 지나치게 쏟아지지 않게 보수적으로 제한한다. */
const DROP_CHANCE_CAP = { loot: 0.75, equip: 0.28, fieldEquip: 0.2 };
function monsterGradeDropOf(monster) {
  return MONSTER_GRADE_DROP[monsterGradeLabelOf(monster)] || MONSTER_GRADE_DROP.일반;
}
function monsterDropContextMultiplier(monster) {
  return (monster?.isRare ? 2 : monster?.isDungeon ? 1.5 : 1) * (monster?.trackBonus ? 1.25 : 1) * (monster?.scale || 1);
}
function monsterDropChance(monster, kind = 'equip') {
  const table = monsterGradeDropOf(monster),
    base = table[kind] ?? table.equip;
  return Math.min(DROP_CHANCE_CAP[kind] ?? DROP_CHANCE_CAP.equip, base * monsterDropContextMultiplier(monster));
}
/* 0.5.16(#2110) — 몬스터 레벨에 맞는 등급 상한. 난이도보다 높은 레벨의 아이템이 드랍되지 않게
 * itemGradeForLevel(레벨)을 넘지 못한다(예: Lv1~4 g1 · 5~9 g2 · 10~15 g3 · 16~22 g4 · 23+ g5). */
function dropGradeCap(level) {
  return itemGradeForLevel(Math.max(1, Math.round(Number(level) || 1)));
}
function rollDropGrade(monster, levelOverride) {
  const level = Math.max(1, Number(levelOverride || monster?.level || 1)),
    band = progressBandForLevel(level),
    grade = monsterGradeLabelOf(monster),
    row = DROP_GRADE_TABLE[band]?.[grade] || DROP_GRADE_TABLE[band].일반,
    roll = Math.random();
  let acc = 0,
    rolled = 1;
  for (let i = 0; i < row.length; i++) {
    acc += row[i];
    if (roll < acc) {
      rolled = i + 1;
      break;
    }
  }
  return Math.min(rolled, dropGradeCap(level));
}
const DROP_GEAR_FAMILIES = ['dagger', 'shortsword', 'longsword', 'greatsword', 'spear', 'mace', 'battlemace', 'scythe', 'dualsword', 'bow', 'warhammer', 'axe', 'poleaxe', 'longbow', 'crossbow', 'staff', 'wand', 'armor', 'helmet', 'gloves', 'boots', 'shield'];
const DROP_WEAPON_FAMILIES = ['dagger', 'shortsword', 'longsword', 'greatsword', 'spear', 'mace', 'battlemace', 'scythe', 'dualsword', 'bow', 'warhammer', 'axe', 'poleaxe', 'longbow', 'crossbow', 'staff', 'wand'];
const DROP_ARMOR_FAMILIES = ['armor', 'helmet', 'gloves', 'boots', 'shield'];
/* 떨어지는 장비의 부위 — 부위를 먼저 고르고, 최근에 나온 부위는 잘 나오지 않게 해 갑옷만 거듭 나오는 일을 막는다. */
const GEAR_SLOT_ODDS = { weapon: 30, armor: 14, helmet: 14, gloves: 14, boots: 14, shield: 14 };
function rollGearSlot(slots = Object.keys(GEAR_SLOT_ODDS)) {
  const recent = game ? (game.recentGearSlots ||= []) : [],
    weight = s => GEAR_SLOT_ODDS[s] * (recent[recent.length - 1] === s ? 0.15 : recent.includes(s) ? 0.45 : 1);
  let roll = Math.random() * slots.reduce((n, s) => n + weight(s), 0);
  const slot = slots.find(s => (roll -= weight(s)) < 0) || slots[slots.length - 1];
  if (game) game.recentGearSlots = [...recent, slot].slice(-3);
  return slot;
}
function rollEquipDropId(monster, gradeOverride) {
  const slot = rollGearSlot(),
    family = slot === 'weapon' ? DROP_WEAPON_FAMILIES[Math.floor(Math.random() * DROP_WEAPON_FAMILIES.length)] : slot,
    grade = gradeOverride || rollDropGrade(monster),
    /* 두 갈래가 반반으로 나온다 */
    id = `${family}${Math.random() < 0.5 ? 'b' : ''}-g${grade}`;
  return DATA.items[id] ? id : null;
}
/* ===== 방어구 세트 효과 (같은 세트 2 / 3 / 5개 착용) ===== */
const SET_STAGE_LABELS = {
  hp: '생명력', mp: '마력', attack: '공격력', defense: '방어력', critical: '치명타', evasion: '회피', damageReduction: '피해 감소',
  attackPct: '공격력', defensePct: '방어력', hpPct: '생명력', critDamage: '치명 피해', lifesteal: '흡혈', regenHp: '턴마다 생명력',
  regenPct: '턴마다 생명력', skillPct: '스킬 피해', bossPct: '우두머리에게 주는 피해', guardPct: '방어 뒤 첫 공격'
};
const PERCENT_BONUS_KEYS = new Set(['critical', 'evasion', 'damageReduction', 'attackPct', 'defensePct', 'hpPct', 'critDamage', 'lifesteal', 'regenPct', 'skillPct', 'bossPct', 'guardPct']);
/* ===== 0.6.6 — 우두머리 세트 =====
 * 등급마다 하나뿐이던 세트에 더해, 우두머리마다 싸우는 방식이 다른 세트를 남긴다.
 * 2~6등급이 있고 등급이 달라도 같은 세트로 친다. 서로 다른 세트를 두 부위·세 부위로 섞어도 효과가 함께 난다. */
const LINEAGE_SETS = [
  { id: 'lin-raider', name: '약탈왕의 발톱 세트', prefix: '약탈왕의 발톱', act: 1, style: '급소를 노리는 사냥꾼', source: '1막 던전 우두머리 · 되살아난 약탈왕', bonuses: { 2: { attackPct: 12 }, 3: { critical: 12 }, 5: { critDamage: 60 } } },
  { id: 'lin-scale', name: '비늘 군주의 허물 세트', prefix: '비늘 군주의 허물', act: 2, style: '피를 되찾으며 버티는 전사', source: '2막 던전 우두머리 · 되살아난 비늘 군주', bonuses: { 2: { hpPct: 12 }, 3: { regenPct: 2 }, 5: { lifesteal: 8, defensePct: 10 } } },
  { id: 'lin-infernal', name: '타락한 심장 세트', prefix: '타락한 심장', act: 3, style: '스킬과 마법을 몰아치는 술사', source: '3막 던전 우두머리 · 되살아난 대악마', bonuses: { 2: { skillPct: 12 }, 3: { mp: 20, attackPct: 8 }, 5: { skillPct: 30 } } },
  { id: 'lin-crown', name: '잔영의 왕관 세트', prefix: '잔영의 왕관', act: 4, style: '막아 내고 되받아치는 수호자', source: '4막 던전 우두머리 · 되살아난 모데우스의 잔영', bonuses: { 2: { defensePct: 12 }, 3: { damageReduction: 8 }, 5: { guardPct: 80 } } },
  { id: 'lin-ash', name: '문지기의 재 세트', prefix: '문지기의 재', act: 5, style: '우두머리를 쓰러뜨리는 도전자', source: '나르벨 · 되살아난 나르벨', bonuses: { 2: { bossPct: 8 }, 3: { attackPct: 10 }, 5: { bossPct: 25 } } }
];
const LINEAGE_NOUNS = { armor: '갑옷', helmet: '투구', gloves: '장갑', boots: '신발', shield: '방패' };
/* 옵션 — 우두머리 세트와 별의 유물 무기에 붙는다. max는 [2등급, 3등급, 4등급, 5등급]의 최고치이며 70~100% 사이에서 굴린다. */
const GEAR_OPTIONS = {
  attack: [1, 3, 5, 8, 12], defense: [3, 7, 12, 18, 27], hp: [15, 30, 55, 85, 130], critical: [2, 3, 4, 5, 6], critDamage: [6, 9, 12, 16, 21],
  evasion: [1, 2, 3, 4, 5], lifesteal: [1, 1, 2, 3, 4], regenHp: [1, 2, 3, 5, 8], skillPct: [4, 6, 8, 11, 14], bossPct: [3, 5, 7, 9, 12],
  might: [1, 2, 3, 4, 6], agility: [1, 2, 3, 4, 6], intelligence: [1, 2, 3, 4, 6], vitality: [1, 2, 3, 4, 6]
};
const GEAR_OPTION_COUNT = { 2: 1, 3: 2, 4: 2, 5: 3, 6: 3 };
function gearOptionMax(key, grade) {
  return GEAR_OPTIONS[key]?.[Math.max(2, Math.min(6, grade)) - 2] || 0;
}
/* 한 장비에 같은 옵션은 두 번 붙지 않는다. */
function rollGearOption(grade, taken = []) {
  const keys = Object.keys(GEAR_OPTIONS).filter(k => !taken.includes(k)),
    k = keys[Math.floor(Math.random() * keys.length)],
    max = gearOptionMax(k, grade);
  return { k, v: Math.max(1, Math.round(max * (0.7 + Math.random() * 0.3))) };
}
function rollGearOptions(grade) {
  const out = [];
  while (out.length < (GEAR_OPTION_COUNT[grade] || 0)) out.push(rollGearOption(grade, out.map(o => o.k)));
  return out;
}
function gearOptionText(opt, grade) {
  const label = SET_STAGE_LABELS[opt.k] || DATA.stats[opt.k] || opt.k;
  return `${label} +${opt.v}${PERCENT_BONUS_KEYS.has(opt.k) ? '%' : ''}${opt.v >= gearOptionMax(opt.k, grade) ? '★' : ''}`;
}
function gearOptionsText(item) {
  return item?.opts?.length ? item.opts.map(o => gearOptionText(o, item.grade)).join(' · ') : '';
}
function newGearId() {
  let id;
  do id = `gear-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  while (DATA.items[id]);
  return id;
}
/* 세트마다 어울리는 무기 계열이 따로 있다. 무기도 세트 한 부위로 친다. */
const LINEAGE_WEAPONS = {
  'lin-raider': ['dagger', 'dualsword', 'axe', 'bow'],
  'lin-scale': ['longsword', 'mace', 'scythe', 'spear'],
  'lin-infernal': ['staff', 'wand', 'longbow', 'crossbow'],
  'lin-crown': ['longsword', 'shortsword', 'mace', 'spear'],
  'lin-ash': ['greatsword', 'warhammer', 'poleaxe', 'battlemace']
};
function buildLineageItem(set, slot, grade, opts = rollGearOptions(grade), family = '') {
  const kinds = LINEAGE_WEAPONS[set.id] || DROP_WEAPON_FAMILIES,
    kind = slot === 'weapon' ? family || kinds[Math.floor(Math.random() * kinds.length)] : slot,
    base = DATA.items[`${kind}-g${grade}`];
  return {
    ...base,
    statBonus: { ...(base.statBonus || {}) },
    name: `${set.prefix} ${slot === 'weapon' ? WEAPON_FAMILY_LABELS[kind] : LINEAGE_NOUNS[slot]}`,
    ...(slot === 'weapon' ? { family: kind } : {}),
    setId: set.id,
    setName: set.name,
    lineage: true,
    opts,
    description: `${set.name} · ${set.style}`
  };
}
function gainLineageItem(set, slot, grade, opts) {
  const id = newGearId();
  registerCustomItem(id, buildLineageItem(set, slot, grade, opts));
  addItem(id);
  return id;
}
/* 가진 물건의 속성을 바꾼다 — 등록된 정의와 가방 속 사본을 함께 고친다. */
function patchGear(id, next) {
  Object.assign(DATA.items[id], next);
  if (game.customItems?.[id]) game.customItems[id] = DATA.items[id];
  const stack = game.inventory.find(x => x.id === id);
  if (stack) Object.assign(stack, next);
  syncEquipmentVitals();
}
function ownedGearIds() {
  return [...Object.values(game.equipment || {}), ...game.inventory.map(x => x.id)].filter(id => DATA.items[id]?.slot);
}
function ownedLineage(setId) {
  const best = {};
  for (const id of ownedGearIds()) {
    const it = DATA.items[id];
    if (it.setId === setId && it.lineage && (!best[it.slot] || it.grade > DATA.items[best[it.slot]].grade)) best[it.slot] = id;
  }
  return best;
}
/* 우두머리가 남기는 세트 부위 — 아직 없거나 등급이 낮은 부위가 더 잘 나온다. */
function dropLineage(setId, level) {
  const set = LINEAGE_SETS.find(s => s.id === setId),
    grade = Math.max(2, itemGradeForLevel(level)),
    owned = ownedLineage(setId),
    slots = ['weapon', ...Object.keys(LINEAGE_NOUNS)],
    want = slots.filter(s => !owned[s] || DATA.items[owned[s]].grade < grade),
    pool = want.length && Math.random() < 0.7 ? want : slots,
    slot = rollGearSlot(pool);
  return gainLineageItem(set, slot, grade);
}
/* 두 손으로 쓰는 무기 — 활 계열과 양손 무기를 들면 방패를 낄 수 없다. */
const TWO_HANDED_FAMILIES = ['bow', 'longbow', 'crossbow', 'greatsword', 'scythe', 'warhammer', 'battlemace', 'poleaxe', 'dualsword', 'staff'];
function isTwoHanded(item) {
  return Boolean(item && item.slot === 'weapon' && TWO_HANDED_FAMILIES.includes(weaponFamilyOf(item)));
}
/* 양손 무기를 든 장비 묶음에서는 방패 칸을 비운다(비교·저장 데이터 공용). */
function withoutBlockedShield(equipment) {
  if (!isTwoHanded(resolveItem(equipment?.weapon)) || !resolveItem(equipment?.shield)) return equipment;
  return { ...equipment, shield: '비어 있음' };
}
function equippedSetState() {
  const defs = [...(window.CROWN_WORLD?.ARMOR_SETS || []), ...LINEAGE_SETS],
    counts = {};
  for (const slot of ['armor', 'helmet', 'gloves', 'boots', 'shield']) {
    const item = equippedItem(slot);
    if (item?.setId) counts[item.setId] = (counts[item.setId] || 0) + 1;
  }
  const armorOnly = { ...counts },
    setWeapon = equippedItem('weapon');
  if (setWeapon?.lineage && setWeapon.setId) counts[setWeapon.setId] = (counts[setWeapon.setId] || 0) + 1;
  const bonuses = {},
    twoHanded = isTwoHanded(equippedItem('weapon')),
    sets = [];
  for (const [setId, total] of Object.entries(counts)) {
    const count = Math.min(5, total);
    const def = defs.find(s => s.id === setId);
    if (!def) continue;
    /* 양손 무기는 방패 칸을 쓸 수 없으므로 나머지 네 부위를 모두 갖추면 5세트로 친다. */
    const worth = armorOnly[setId] === 4 && twoHanded ? 5 : count,
      stages = [2, 3, 5].map(need => {
        const active = worth >= need,
          bonus = def.bonuses?.[need] || {};
        if (active) for (const [key, value] of Object.entries(bonus)) bonuses[key] = (bonuses[key] || 0) + value;
        return { need, active, bonus };
      });
    sets.push({ def, count, stages });
  }
  sets.sort((x, y) => y.count - x.count);
  /* 0.6.6 — 서로 다른 세트의 효과가 함께 난다. def·count·stages는 가장 많이 갖춘 세트다. */
  return { count: sets[0]?.count || 0, def: sets[0]?.def || null, bonuses, stages: sets[0]?.stages || [], sets };
}
/* 세트 효과와 장비 옵션을 합친 값 */
function gearBonusTotals(set = equippedSetState()) {
  const sum = { ...set.bonuses };
  /* 0.7.0 — 오기: 같은 길목에서 쓰러질 때마다 쌓이고 다음 마을에 닿으면 사라진다. 우두머리와 봉인 원정에는 듣지 않는다. */
  const grit = game.campaign?.grit || 0;
  if (grit && !game.seals?.run && !(combat && monsterIsBossOf(combat)))
    for (const [k, v] of [['attackPct', 8], ['damageReduction', 6]]) sum[k] = (sum[k] || 0) + v * grit;
  /* 0.7.0 — 봉인 원정에서 쌓은 축복 */
  for (const [k, v] of Object.entries(window.CROWN_SEALS?.bonus?.() || {})) sum[k] = (sum[k] || 0) + v;
  for (const ref of Object.values(game.equipment || {}))
    for (const o of resolveItem(ref)?.opts || []) if (!STAT_KEYS.includes(o.k)) sum[o.k] = (sum[o.k] || 0) + o.v;
  return sum;
}
function setBonusLabel(bonus) {
  return Object.entries(bonus)
    .map(([key, value]) => `${SET_STAGE_LABELS[key] || key} +${value}${PERCENT_BONUS_KEYS.has(key) ? '%' : ''}`)
    .join(' · ');
}
/* 레벨 차에 따른 경험치 배율.
 * 약한 적: 한두 레벨 차는 거의 그대로, 그 뒤로 차근차근 줄어 10레벨 넘게 차이 나면 5%만 남는다.
 * 센 적: 한 레벨마다 +10%, 최대 150%. */
const XP_LOW_LEVEL_STEPS = [1, 0.95, 0.88, 0.78, 0.66, 0.53, 0.4, 0.28, 0.18, 0.1, 0.05];
function xpLevelFactor(enemyLevel, playerLevel) {
  const gap = Math.round(playerLevel - enemyLevel);
  if (gap <= 0) return Math.min(1.5, 1 - 0.1 * gap);
  return XP_LOW_LEVEL_STEPS[Math.min(gap, XP_LOW_LEVEL_STEPS.length - 1)];
}
/* ===== 한국어 조사: 이름 뒤에 받침 유무에 따라 와/과, 을/를 등을 붙인다 ===== */
/* 숫자로 끝나는 말은 한글로 읽은 소리로 조사를 고른다(0 영 · 1 일 · 3 삼 · 6 육 · 7 칠 · 8 팔은 받침 소리). */
const DIGIT_SOUNDS = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
function lastSoundCode(word) {
  const ch = String(word).trim().slice(-1);
  return (DIGIT_SOUNDS[ch] || ch).charCodeAt(0) - 0xac00;
}
function hasBatchim(word) {
  const code = lastSoundCode(word);
  return code >= 0 && code <= 11171 && code % 28 !== 0;
}
function josa(word, pair) {
  // 짝은 '받침 있을 때/없을 때' 순서. 와/과만 관용상 반대로 적으므로 뒤집어 받는다.
  const [withBatchim, without] = (pair === '와/과' ? '과/와' : pair).split('/'),
    code = lastSoundCode(word),
    rieul = code >= 0 && code <= 11171 && code % 28 === 8,
    useFirst = pair === '으로/로' ? hasBatchim(word) && !rieul : hasBatchim(word);
  return word + (useFirst ? withBatchim : without);
}
function armorMitigation(armor, enemyLevel) {
  return Math.max(0, armor) / (Math.max(0, armor) + 10 + 12 * Math.max(1, enemyLevel));
}
function mitigatedDamage(rawDamage, armor, enemyLevel) {
  return Math.max(1, Math.round(rawDamage * (1 - armorMitigation(armor, enemyLevel))));
}
for (const [id, level, mult, category, species] of [
  ['hare', 1, {}, '동물형', '뿔토끼'],
  ['wolf', 2, {}, '동물형', '늑대'],
  ['goblin', 3, {}, '고블린형', '고블린'],
  ['orc', 3, { hp: 1.1 }, '오크형', '오크'],
  ['dragon', 12, { hp: 1.4, attack: 1.1 }, '용족', '화염룡'],
  ['demon', 30, null, '악마형', '상급 마족']
]) {
  const tier = id === 'demon' ? 4 : monsterTierForLevel(level),
    info = monsterTierInfo(tier),
    gradeLabel = id === 'demon' ? '보스' : id === 'dragon' ? '정예' : id === 'orc' ? '강화' : '일반';
  Object.assign(
    DATA.monsters[id],
    {
      level,
      adaptive: false,
      tier,
      gradeLabel,
      isBoss: gradeLabel === '보스',
      tierName: info.title,
      minLevel: info.minLevel,
      maxLevel: info.maxLevel,
      stage: info.stage,
      stageLabel: info.stageLabel,
      category,
      species
    },
    mult ? monsterStatsForLevel(level, mult) : bossStatsFor('guardian', level)
  );
}
/* ===== 명시적 훅 =====
 * campaign.js가 scene · startCombat · gainMonsterLoot의 기본 구현을 감싸 확장할 수 있게 한다.
 * 기존 전역 함수(scene(), startCombat(), gainMonsterLoot())는 그대로 호출할 수 있으며,
 * 훅이 등록되지 않았으면 아래 기본 구현이 곧바로 실행된다. */
const GAME_HOOKS = (window.GAME_HOOKS ||= {});
const $ = s => document.querySelector(s),
  el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt) n.textContent = txt;
    return n;
  };
const legacyWeaponProfiles = {
  ironSword: { attack: 5, accuracyBonus: 4, weaponStat: 'might', critBonus: 5, weaponTrait: '기사의 정석' },
  twinDaggers: { attack: 4, accuracyBonus: 11, weaponStat: 'agility', critBonus: 12, evasionBonus: 2, weaponTrait: '빠른 급소 타격' },
  ashStaff: {
    attack: 4,
    accuracyBonus: 6,
    weaponStat: 'intelligence',
    magicTier: 1,
    armorPen: 0.08,
    weaponTrait: '마력 구현'
  },
  pilgrimMace: { attack: 7, accuracyBonus: 0, weaponStat: 'might', critBonus: 2, armorPen: 0.15, weaponTrait: '균형 둔기' },
  orcAxe: { attack: 9, accuracyBonus: -6, weaponStat: 'might', critBonus: 8, armorPen: 0.05, weaponTrait: '강타 · 출혈' },
  starStaff: {
    attack: 8,
    accuracyBonus: 5,
    weaponStat: 'intelligence',
    magicTier: 2,
    armorPen: 0.08,
    weaponTrait: '마력 구현'
  },
  silverBow: { attack: 7, accuracyBonus: 8, weaponStat: 'agility', critBonus: 6, weaponTrait: '안정적 원거리' },
  elfBow: { attack: 4, accuracyBonus: 10, weaponStat: 'agility', critBonus: 6, weaponTrait: '안정적 원거리' },
  runeHammer: { attack: 8, accuracyBonus: -5, weaponStat: 'might', armorPen: 0.3, weaponTrait: '갑옷 분쇄' }
};
const legacyArmorProfiles = {
  leatherCap: { armorClass: '경갑', defense: 2, agility: 1 },
  rangerHood: { armorClass: '경갑', defense: 2, agility: 2 },
  leatherArmor: { armorClass: '경갑', defense: 4, agility: 2 },
  rangerCoat: { armorClass: '경갑', defense: 4, agility: 2 },
  leatherGloves: { armorClass: '경갑', defense: 1, agility: 1 },
  rangerGloves: { armorClass: '경갑', defense: 2, agility: 2 },
  ironCoif: { armorClass: '중갑', defense: 3, hpBonus: 4 },
  runeHelm: { armorClass: '중갑', defense: 5, hpBonus: 8 },
  ringMail: { armorClass: '중갑', defense: 7, hpBonus: 14 },
  dwarvenPlate: { armorClass: '중갑', defense: 10, hpBonus: 20 },
  ironGauntlets: { armorClass: '중갑', defense: 4, hpBonus: 6 },
  oakShield: { armorClass: '중갑', defense: 3, hpBonus: 3 },
  roundShield: { armorClass: '중갑', defense: 5, hpBonus: 5 },
  runeShield: { armorClass: '중갑', defense: 8, hpBonus: 8 }
};
for (const [id, item] of Object.entries(DATA.items)) {
  if (item.slot === 'weapon') {
    const profile = legacyWeaponProfiles[id] || {};
    Object.assign(item, profile);
    item.weaponStat =
      item.weaponStat ||
      (['shortBow', 'elfBow', 'silverBow', 'twinDaggers'].includes(id)
        ? 'agility'
        : ['ashStaff', 'starStaff'].includes(id)
          ? 'intelligence'
          : 'might');
    if (['ashStaff', 'starStaff'].includes(id))
      item.magicTier = item.magicTier || (id === 'ashStaff' ? 1 : 2);
    if (item.magicTier) item.magicPower = (item.attack || 2) + 4;
  } else if (legacyArmorProfiles[id]) {
    const profile = legacyArmorProfiles[id];
    item.armorClass = profile.armorClass;
    item.defense = profile.defense;
    item.hpBonus = profile.hpBonus || 0;
    item.statBonus = { ...(item.statBonus || {}), ...(profile.agility ? { agility: profile.agility } : {}) };
  }
}
if (DATA.items.boots)
  Object.assign(DATA.items.boots, { statBonus: { agility: 1 }, defense: 1, armorClass: '경갑', hpBonus: 0 });
const ITEM_LIST = Object.entries(DATA.items).map(([id, item]) => ({ id, ...item })),
  ITEM_BY_NAME = Object.fromEntries(ITEM_LIST.map(item => [item.name, item]));
let build = { race: 'human' },
  game = null,
  combat = null,
  toastTimer;
function raceDepartureLine(route = 'explore') {
  const race = raceIdOf(game?.race);
  const lines = {
    human: {
      explore: '강 지방의 사람답게, 당신은 검보다 먼저 길을 읽으며 국경으로 걸어 들어갑니다.',
      guard: '강 지방의 사람답게, 당신은 등을 보이지 않고 나루의 사람들 앞에 섰습니다.'
    },
    elf: {
      explore: '은잎의 사냥꾼답게, 당신은 발소리를 지우고 국경의 숲으로 몸을 낮춥니다.',
      guard: '은잎의 사냥꾼답게, 당신은 바람을 읽으며 나루 사람들의 뒤를 지켰습니다.'
    },
    dwarf: {
      explore: '돌숨의 사람답게, 당신은 돌 위에 남은 흔적을 무겁게 밟으며 국경으로 나섰습니다.',
      guard: '돌숨의 사람답게, 당신은 방벽처럼 나루 입구를 막아섰습니다.'
    }
  };
  return (lines[race] || lines.human)[route === 'guard' ? 'guard' : 'explore'];
}
const PROLOGUES = {
  human: {
    title: '강물나루, 하나의 왕관 아래',
    mark: '✦',
    copy: [
      '세이룬 왕국. 500년 전 ‘붉은 밤’에 에하드의 유물을 두고 등을 돌렸던 강 지방·은잎 숲지방·돌숨 산지방은 오랜 재앙과 협약 끝에 엘데란 3세의 왕관 아래 하나로 모였습니다. 왕도가 있는 강 지방의 사람들은 하나의 왕국을 묶어야 하는 책임을 알면서도, 은잎의 활과 돌숨의 망치를 아직 곁눈질합니다. 땅을 깊이 판 자들이 먼저 유물을 탐했다는 옛 노래가 강가의 저녁 불가에 남아 있기 때문입니다.',
      '당신은 강물나루의 뱃사공 집에서 자랐습니다. 재의 별이 다시 타오른 밤, 손목에 은빛 고리가 떠올랐고 어머니는 그것을 조용히 덮어 두며 말했습니다. “강은 모든 물을 받아 낸다. 사람도 그러해야 한다.” 이제 당신은 하나의 왕관이 부른 첫 길목에 섭니다. 오해를 풀 수 있는 것은 검만이 아니라는 것을 몸으로 겪으러 갑니다.'
    ]
  },
  elf: {
    title: '은잎숲, 뿌리 아래 남은 노래',
    mark: '❋',
    copy: [
      '세이룬 왕국은 하나의 왕관이지만, 은잎 숲지방의 요정들은 그 왕관을 아직 낯설게 봅니다. 500년 전 ‘붉은 밤’에 인간의 국왕이 유물을 왕도로 옮기려 했고 돌숨의 망치가 먼저 들렸다고, 은잎의 <잃어버린 뿌리의 노래>는 부릅니다. 그래도 마지막 구절만큼은 세 지방의 기록이 모두 같습니다 — 그 밤 유물은 어느 왕국의 손에도 남지 않았다고요.',
      '당신은 은잎숲의 잎터에서 자랐습니다. 재의 별이 뜬 밤, 별샘이 은빛으로 번졌고 손목에 고리가 새겨졌습니다. 장로는 사슴 뼈 부적을 쥐여 주며 말했습니다. “인간은 빠르고 드워프는 무겁다. 숲은 그 둘 사이에서 오래 숨을 참아 왔다. 이제 네가 그 숨을 풀어라.” 이제 당신은 숲의 첫 길목에 섭니다.'
    ]
  },
  dwarf: {
    title: '돌숨산채, 닫힌 문의 맹세',
    mark: '⬟',
    copy: [
      '세이룬 왕국은 하나의 왕관이지만, 돌숨 산지방의 드워프들은 그 왕관을 조상의 맹세 위에 올려놓은 것으로 여깁니다. 500년 전 ‘붉은 밤’에 인간과 요정이 유물을 미끼로 우리를 다시 땅속에 가두려 했다고 <닫힌 문의 맹세>는 적습니다. 인간은 드워프가 먼저라 하고, 요정은 인간이 그랬다 하니, 어느 쪽 말도 온전히 믿기는 어렵습니다.',
      '당신은 돌숨산채의 깊은 화덕 곁에서 자랐습니다. 재의 별이 뜬 밤, 꺼져 있던 룬 하나가 다시 붉게 타올랐고 손목에 작은 은빛 고리가 감겼습니다. 장로는 조상의 망치를 건네며 말했습니다. “화덕은 불을 지키고, 망치는 약속을 지킨다. 인간과 요정이 무엇을 기억하든, 네가 옛 맹세를 직접 확인해 보아라.” 이제 당신은 하나의 왕국이 부른 첫 길목에 섭니다.'
    ]
  }
};
/* 인물 생성 대표 일러스트 — 종족마다 한 장 */
const CHARACTER_ART = { human: 'human_hero.jpg', elf: 'elf_hero.jpg', dwarf: 'dwarf_hero.jpg' };
const CHARACTER_ART_DIR = 'assets/characters/';
function characterArtFile(race) {
  return CHARACTER_ART[race] || CHARACTER_ART.human;
}
function characterArtSrc(race) {
  return `${CHARACTER_ART_DIR}${characterArtFile(race)}?v=${V43_APP_VERSION}`;
}
function characterArtFiles() {
  return Object.keys(DATA.races).map(characterArtFile);
}
function preloadCharacterArt() {
  if (typeof Image === 'undefined') return;
  for (const file of characterArtFiles()) {
    const img = new Image();
    img.decoding = 'async';
    img.src = `${CHARACTER_ART_DIR}${file}?v=${V43_APP_VERSION}`;
  }
}
function drawSetup() {
  document.body.dataset.race = build.race;
  const races = $('#race-options');
  if (races) {
    races.replaceChildren();
    for (const [id, r] of Object.entries(DATA.races)) {
      const chosen = build.race === id;
      const b = el('button', 'choice-card' + (chosen ? ' selected' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(chosen));
      const passive = r.passive || {};
      /* 0.5.26 — 종족 선택 카드에 고유 기질 이름 · 한 줄 요약을 표시 */
      b.innerHTML = `<strong>${r.name}</strong><small>${r.village} · ${r.desc}</small>${
        passive.name
          ? `<em class="race-passive-badge">✦ ${passive.name}</em><small class="race-passive-short">${passive.short}</small>`
          : ''
      }`;
      b.onclick = () => {
        if (build.race === id) return;
        build.race = id;
        drawSetup();
      };
      races.append(b);
    }
  }
  updateCreationShowcase();
  $('#compat-note')?.remove();
}
function updateCreationShowcase() {
  const raceId = DATA.races[build.race] ? build.race : 'human';
  const race = DATA.races[raceId],
    weapon = DATA.items[race.weapon] || {};
  const src = characterArtSrc(raceId);
  const portrait = $('#creation-portrait');
  if (portrait) {
    const current = portrait.getAttribute('src') || '';
    if (current !== src && current !== `./${src}`) {
      portrait.setAttribute('src', src);
      portrait.src = src;
      portrait.classList?.remove('is-swapping');
      void portrait.offsetWidth;
      portrait.classList?.add('is-swapping');
    }
    portrait.alt = `${race.name} 대표 인물 일러스트`;
  }
  const title = $('#creation-hero-title');
  if (title) title.textContent = race.name;
  const village = $('#creation-village');
  if (village) village.textContent = `${race.village} · ${weapon.name || '여행자의 무기'}`;
  const desc = $('#creation-desc');
  if (desc) desc.textContent = `${race.desc}. ${race.passive ? race.passive.desc : ''}`;
  const tags = $('#creation-tags');
  if (tags) {
    tags.replaceChildren();
    const hp = 24 + race.hpGrowth * 2,
      mp = 10 + race.mpGrowth * 2;
    for (const text of [
      `혈통의 고향 ${race.village}`,
      `시작 무기 ${weapon.name || '낡은 철검'}`,
      `생명력 ${hp} · 마력 ${mp}`,
      ...(race.passive ? [`✦ ${race.passive.name} — ${race.passive.short}`] : [])
    ]) {
      tags.append(el('span', 'creation-tag' + (text.startsWith('✦') ? ' race-passive-tag' : ''), text));
    }
  }
  const statsHost = $('#creation-stats');
  if (statsHost) {
    statsHost.replaceChildren();
    for (const key of STAT_KEYS) {
      const base = 5 + (race.stats[key] || 0);
      const chip = el('span', 'creation-stat');
      chip.innerHTML = `<small>${DATA.stats[key] || key}</small><b>${base}</b>`;
      statsHost.append(chip);
    }
  }
}
function raceIcon(race) {
  return race === 'elf' ? '🏹 ➶' : race === 'dwarf' ? '🪓 🛡️' : '⚔️ 🛡️';
}
/* 0.5.26 — 종족 고유 기질(패시브) 수치. game.race만 보고 자동으로 적용되므로 기존 세이브에도 즉시 반영된다.
 *   인간: 치명타 +10% · 방어 후 다음 공격 +30% · 전투 승리/의뢰 보상 경험치·은화 +15%
 *   요정: 회피 +15% · 명중 +8% · 마법 위력 +15% · 전투 턴마다 마력 +2
 *   드워프: 피해 감소 +12% · 방어 무시 +15% · 물리 공격 피해 +12% · 생명력 35% 이하 시 공격·방어 +15% · 회피 −8% */
const RACE_PASSIVE = {
  human: { critical: 10, guardCounter: 0.3, rewardMult: 0.15 },
  elf: { evasion: 15, accuracy: 8, magicPower: 0.15, regenMp: 2 },
  dwarf: { damageReduction: 12, armorPen: 15, physicalDamage: 0.12, gritThreshold: 0.35, gritBonus: 0.15, evasion: -8 }
};
function raceIdOf(race = game?.race) {
  return DATA.races[race] ? race : 'human';
}
function racePassive(race = game?.race) {
  const id = raceIdOf(race);
  return { id, ...(DATA.races[id]?.passive || {}), effects: RACE_PASSIVE[id] || {} };
}
function racePassiveEffects(race = game?.race) {
  return RACE_PASSIVE[raceIdOf(race)] || {};
}
function raceRewardMult(race = game?.race) {
  return 1 + (racePassiveEffects(race).rewardMult || 0);
}
function raceRewardAmount(amount, race = game?.race) {
  return Math.max(0, Math.round((Number(amount) || 0) * raceRewardMult(race)));
}
const STAT_KEYS = ['might', 'agility', 'wisdom', 'intelligence', 'vitality', 'luck'];
function resolveItem(ref) {
  if (!ref || ref === '비어 있음') return null;
  return DATA.items[ref] || ITEM_BY_NAME[ref] || null;
}
function equippedItem(slot) {
  return resolveItem(game?.equipment?.[slot]);
}
/* 0.5.14 — 레벨 차이 명중 보정
 * 명중률 = clamp(70 + 능력치 × 0.9 + 무기 명중 보정 − 적 회피 + 레벨 차이 보정, 55, 98)
 * 레벨 차이 = 플레이어 레벨 − 적 레벨. 동레벨(0)이면 보정 0이라 기존 균형 그대로이고,
 * 플레이어가 높을수록 레벨당 +3%(최대 +25%), 적이 높을수록 레벨당 −2%(최대 −20%). */
const ACCURACY_MIN = 55,
  ACCURACY_MAX = 98,
  ACCURACY_LEVEL_BONUS_PER = 3,
  ACCURACY_LEVEL_BONUS_CAP = 25,
  ACCURACY_LEVEL_PENALTY_PER = 2,
  ACCURACY_LEVEL_PENALTY_CAP = 20;
function accuracyLevelBonus(diff) {
  const d = Math.trunc(Number(diff) || 0);
  if (d > 0) return Math.min(ACCURACY_LEVEL_BONUS_CAP, d * ACCURACY_LEVEL_BONUS_PER);
  if (d < 0) return -Math.min(ACCURACY_LEVEL_PENALTY_CAP, -d * ACCURACY_LEVEL_PENALTY_PER);
  return 0;
}
function accuracyLevelDiff(enemyLevel) {
  return (
    Math.max(1, Math.round(Number(game?.level) || 1)) - Math.max(1, Math.round(Number(enemyLevel) || 1))
  );
}
/* 레벨 우위 — 화면의 회피율·치명타율·명중률은 모두 같은 레벨의 적을 기준으로 적고,
 * 싸울 때는 상대 레벨에 따라 더하거나 뺀다. 내 레벨이 앞서면 주는 피해가 늘고 받는 피해가 준다. */
function levelEdge(enemyLevel) {
  const d = accuracyLevelDiff(enemyLevel),
    up = Math.max(0, d),
    down = Math.max(0, -d);
  return {
    diff: d,
    critical: up ? Math.min(20, up * 2) : -Math.min(10, down),
    evasion: up ? Math.min(15, up * 1.5) : -Math.min(10, down),
    dealt: 1 + Math.min(0.3, up * 0.03),
    taken: 1 - Math.min(0.2, up * 0.02)
  };
}
function criticalVs(enemyLevel, base = derivedStats().critical) {
  return Math.min(75, Math.max(1, base + levelEdge(enemyLevel).critical));
}
function evasionVs(enemyLevel, base = derivedStats().evasion) {
  return Math.min(75, Math.max(0, base + levelEdge(enemyLevel).evasion));
}
/* 능력치 숙련 — 여덟을 넘겨 올린 만큼 전투 수치가 비율로도 자란다. 한 점만 올려도 숫자가 움직이게 한다. */
function statGrowth(key) {
  return Math.max(0, Math.min(99, Number(game?.stats?.[key]) || 0) - 8);
}
/* 민첩은 명중·회피·치명까지 올리므로 공격력에는 조금 덜 보탠다. */
function attackGrowth(key) {
  return statGrowth(key) * (key === 'agility' ? 0.8 : 1);
}
function accuracyVs(enemyLevel, stat = 'agility') {
  const weapon = equippedItem('weapon') || {};
  /* 0.5.25 — 전설 무기 패시브 매의 눈(명중 +10%) · 긴 사거리(첫 턴 명중 +10%) */
  const pe = weaponPassiveOf(weapon)?.effects || {},
    passiveAcc = (pe.accuracy || 0) + ((combat && (combat.turn || 1) === 1) ? pe.firstTurnAccuracy || 0 : 0),
    /* 0.5.26 — 요정 기질(명중 +8%) */
    raceAcc = racePassiveEffects().accuracy || 0;
  /* 0.5.29 — 외관 기반 회피: 날렵한 짐승·도적은 잘 피하고, 중갑·거대 괴물은 둔하다. */
  const enemyEvasion = Math.max(0, Number(combat?.evasionBonus) || 0);
  const raw =
    70 +
    totalStat(stat) * 0.9 +
    (weapon.accuracyBonus || 0) +
    passiveAcc +
    raceAcc +
    enemyEvasion -
    evasionForLevel(enemyLevel) +
    accuracyLevelBonus(accuracyLevelDiff(enemyLevel));
  return Math.min(ACCURACY_MAX, Math.max(ACCURACY_MIN, raw));
}
function equipmentBonuses() {
  return Object.values(game.equipment || {}).reduce(
    (sum, name) => {
      const item = resolveItem(name) || {};
      for (const key of STAT_KEYS) sum[key] += item.statBonus?.[key] || item[key + 'Bonus'] || 0;
      for (const o of item.opts || []) if (o.k in sum) sum[o.k] += o.v;
      return sum;
    },
    Object.fromEntries(STAT_KEYS.map(key => [key, 0]))
  );
}
function totalStat(key) {
  return Math.min(99, (game.stats[key] || 0) + equipmentBonuses()[key]);
}
function luckChanceBonus() {
  return Math.min(0.25, Math.max(0, totalStat('luck') * 0.005));
}
function evasionForLevel(level) {
  return Math.min(75, Math.max(0, 5 + (5 + Math.max(1, level) * 2) * 0.35));
}
function derivedStats() {
  const gear = equipmentBonuses(),
    stat = key => Math.min(99, (game.stats[key] || 0) + (gear[key] || 0)),
    set = equippedSetState(),
    setBonus = gearBonusTotals(set),
    armor =
      Object.entries(game.equipment || {}).reduce((n, [slot, ref]) => n + (resolveItem(ref)?.defense || 0) * trainMult(slot), 0) +
      (setBonus.defense || 0),
    defense = Math.round(armor * (1 + (setBonus.defensePct || 0) / 100)) + Math.floor(stat('vitality') / 5),
    weapon = equippedItem('weapon') || {},
    /* 0.5.25 — 전설 무기 패시브: 그림자 보법(회피 +8%) · 매의 눈(명중 +10%)을 파생 능력치에 반영 */
    weaponPassiveFx = weaponPassiveOf(weapon)?.effects || {},
    /* 0.5.26 — 종족 기질 수치와 방어구 재생·흡혈 합계(0.5.26: 4등급 영웅 세트 regenHp 합 14 · 5등급 전설 세트 lifesteal 합 14%) */
    raceFx = racePassiveEffects(),
    equippedArmors = ['armor', 'helmet', 'gloves', 'boots', 'shield'].map(equippedItem).filter(Boolean),
    gearRegenHp = equippedArmors.reduce((n, it) => n + (it.regenHp || 0), 0) + (setBonus.regenHp || 0) + Math.round((game.maxHp * (setBonus.regenPct || 0)) / 100),
    gearRegenMp = equippedArmors.reduce((n, it) => n + (it.regenMp || 0), 0),
    gearLifesteal = equippedArmors.reduce((n, it) => n + (it.lifesteal || 0), 0) + (setBonus.lifesteal || 0),
    /* 0.5.20 — 무기 설명의 "관련 능력치"(weaponStat: 힘·민첩·지력)를 공격력 계산에도 실제로 반영한다.
     * (0.5.19까지는 설명에만 적히고 공격력은 늘 힘을 썼다.) */
    weaponStatKey = STAT_KEYS.includes(weapon.weaponStat) ? weapon.weaponStat : 'might',
    /* 0.5.29 — 마을 특산품 영구 강화 + 대장간 벼리기(전투 3회 공격 +2) */
    perm = game?.permanent || {},
    temperAtk = (game?.campaign?.temperBattles || 0) > 0 ? 2 : 0;
  return {
    attack: Math.max(1, Math.round((Math.floor(stat(weaponStatKey) / 3) + attackGrowth(weaponStatKey) * 1.1 + (weapon.attack || 2) * trainMult('weapon') + (setBonus.attack || 0) + (perm.attack || 0) + temperAtk) * (1 + (setBonus.attackPct || 0) / 100) * (1 + attackGrowth(weaponStatKey) * 0.011))),
    defense: defense + (perm.defense || 0),
    magicAttack: Math.max(0, Math.round((stat('intelligence') + Math.floor((weapon.magicPower || 0) * trainMult('weapon'))) * (1 + (raceFx.magicPower || 0)) * (1 + statGrowth('intelligence') * 0.011))),
    /* 동레벨 기준 명중률 — 전투 중 실제 명중률은 accuracyVs(적 레벨)에 레벨 차이 보정이 더해진다. */
    accuracy: Math.min(
      ACCURACY_MAX,
      Math.max(
        ACCURACY_MIN,
        70 + stat('agility') * 0.9 + (weapon.accuracyBonus || 0) + (weaponPassiveFx.accuracy || 0) + (raceFx.accuracy || 0) - evasionForLevel(game.level)
      )
    ),
    evasion: Math.min(
      75,
      Math.max(
        0,
        5 + stat('agility') * 0.35 + statGrowth('agility') * 0.2 + (weapon.evasionBonus || 0) + (setBonus.evasion || 0) + (weaponPassiveFx.evasion || 0) + (raceFx.evasion || 0)
      )
    ),
    critical: Math.min(
      75,
      Math.max(
        1,
        5 + stat('agility') * 0.25 + stat('luck') * 0.25 + statGrowth('agility') * 0.2 + statGrowth('luck') * 0.4 + (weapon.critBonus || 0) + (setBonus.critical || 0) + (raceFx.critical || 0) + (perm.critical || 0)
      )
    ),
    armorPen: Math.min(85, Math.max(0, Math.round((weapon.armorPen || 0) * 100) + (raceFx.armorPen || 0))),
    damageReduction: Math.min(60, (setBonus.damageReduction || 0) + (raceFx.damageReduction || 0)),
    regenHp: gearRegenHp,
    regenMp: gearRegenMp + (raceFx.regenMp || 0),
    gearRegenHp,
    gearRegenMp,
    lifesteal: Math.min(100, gearLifesteal),
    critDamage: setBonus.critDamage || 0,
    skillPct: setBonus.skillPct || 0,
    bossPct: setBonus.bossPct || 0,
    guardPct: setBonus.guardPct || 0,
    race: raceFx,
    set,
    gear
  };
}
/* ===== 0.7.0 — 자리 단련 =====
 * 은화로 장비 '자리'를 단련한다. 무기를 바꿔 들어도 그 자리의 단련은 그대로 남는다.
 * 한 단계마다 그 자리 장비의 공격·방어·생명력이 2% 오르고, 두 레벨마다 한 단계씩 더 단련할 수 있다(최대 25). */
const TRAIN_STEP = 0.02,
  TRAIN_MAX = 25;
const trainCap = (level = game?.level || 1) => Math.min(TRAIN_MAX, Math.floor(level / 2));
const trainOf = slot => Math.max(0, Math.min(TRAIN_MAX, Math.floor(Number(game?.training?.[slot]) || 0)));
const trainMult = slot => 1 + TRAIN_STEP * trainOf(slot);
/* 다음 단계의 삯 — 그 단계를 열 수 있는 레벨의 벌이에 맞춰 오른다.
 * 0.9.14 — 무기점 '자리 단련' 각 단계의 소모 은화를 정확히 3배로 올렸다(TRAIN_COST_MULT). 표시 문구·실제 차감 모두 이 함수 하나를 쓴다. */
const TRAIN_COST_MULT = 3;
/* 옛 삯(반올림한 값)에 정확히 3을 곱한다 — 단계마다 표시 금액이 예전의 정확히 3배가 된다. */
const trainCost = slot => Math.round((4 + 0.95 * Math.pow(trainOf(slot) + 1, 1.75)) * (slot === 'weapon' ? 1.6 : 1)) * TRAIN_COST_MULT;
/* ===== 장비 장착 전/후 스탯 비교 =====
 * 인벤토리의 장비에 현재 장착 중인 장비와의 증감(공격력·방어력·마법 공격력·명중률·회피율·치명타·
 * 최대 생명력·최대 마력·능력치)을 표시한다. 실제 파생 공식(derivedStats)을 그대로 임시 게임 상태에 적용해 구한다. */
function equipmentDerivedSnapshot(equipment) {
  const temp = { ...game, equipment, stats: { ...game.stats } };
  return withGame(temp, () => {
    syncEquipmentVitals();
    const d = derivedStats();
    const stats = {};
    for (const key of STAT_KEYS) stats[key] = totalStat(key);
    return {
      attack: d.attack,
      defense: d.defense,
      magicAttack: d.magicAttack,
      accuracy: Math.round(d.accuracy),
      evasion: Math.round(d.evasion),
      critical: Math.round(d.critical),
      armorPen: d.armorPen || 0,
      regenHp: d.gearRegenHp || 0,
      lifesteal: d.lifesteal || 0,
      maxHp: temp.maxHp,
      maxMp: temp.maxMp,
      stats
    };
  });
}
function equipmentComparison(item) {
  if (!item?.slot || item.slot === 'quest' || !game?.equipment) return null;
  const before = equipmentDerivedSnapshot(game.equipment);
  const after = equipmentDerivedSnapshot(withoutBlockedShield({ ...game.equipment, [item.slot]: item.id }));
  const deltas = [];
  const add = (label, a, b, unit = '') => {
    if (b !== a) deltas.push({ label, before: a, after: b, delta: b - a, unit });
  };
  add('공격력', before.attack, after.attack);
  add('방어력', before.defense, after.defense);
  add('마법 공격력', before.magicAttack, after.magicAttack);
  add('명중률', before.accuracy, after.accuracy, '%p');
  add('회피율', before.evasion, after.evasion, '%p');
  add('치명타', before.critical, after.critical, '%p');
  add('방어 무시', before.armorPen, after.armorPen, '%p');
  add('전투 턴당 생명력 회복', before.regenHp, after.regenHp);
  add('흡혈', before.lifesteal, after.lifesteal, '%');
  add('최대 생명력', before.maxHp, after.maxHp);
  add('최대 마력', before.maxMp, after.maxMp);
  for (const key of STAT_KEYS) add(DATA.stats[key], before.stats[key], after.stats[key]);
  return { currentName: resolveItem(game.equipment[item.slot])?.name || null, deltas };
}
function equipmentComparisonHtml(item) {
  if (item?.slot === 'shield' && isTwoHanded(equippedItem('weapon')))
    return `<span class="inventory-compare">양손 무기를 들고 있어 낄 수 없습니다</span>`;
  const cmp = equipmentComparison(item);
  if (!cmp) return '';
  const cur = cmp.currentName || '없음';
  if (!cmp.deltas.length)
    return `<span class="inventory-compare">착용 비교 · 현재 ${cur} — 능력치 변화 없음</span>`;
  const chips = cmp.deltas
    .map(d => {
      const cls = d.delta > 0 ? 'up' : 'down';
      const arrow = d.delta > 0 ? '▲' : '▼';
      const sign = d.delta > 0 ? '+' : '';
      return `<span class="cmp-delta ${cls}">${d.label} ${sign}${d.delta}${d.unit || ''} ${arrow}</span>`;
    })
    .join(' · ');
  return `<span class="inventory-compare">착용 비교 · 현재 ${cur} — ${chips}</span>`;
}
function increaseStat(key) {
  if (!STAT_KEYS.includes(key) || game.bonusStatPoints < 1 || game.stats[key] >= 99) return false;
  game.stats[key]++;
  game.bonusStatPoints--;
  syncEquipmentVitals();
  render();
  return true;
}
/* 한 점 올렸을 때 실제로 바뀌는 값 */
const GROWTH_ROWS = [
  ['attack', '공격력', ''], ['magicAttack', '마법 공격력', ''], ['defense', '방어력', ''], ['maxHp', '생명력', ''], ['maxMp', '마력', ''],
  ['accuracy', '명중률', '%'], ['critical', '치명타율', '%'], ['evasion', '회피율', '%']
];
function growthSnapshot(stats = game.stats) {
  return withGame({ ...game, stats: { ...stats } }, () => {
    syncEquipmentVitals();
    const d = derivedStats(),
      one = v => Math.round(v * 10) / 10;
    return { attack: d.attack, magicAttack: d.magicAttack, defense: d.defense, maxHp: game.maxHp, maxMp: game.maxMp, accuracy: one(d.accuracy), critical: one(d.critical), evasion: one(d.evasion) };
  });
}
function statPreview(key) {
  const a = growthSnapshot(),
    b = growthSnapshot({ ...game.stats, [key]: (game.stats[key] || 0) + 1 }),
    parts = GROWTH_ROWS.filter(([k]) => b[k] > a[k]).map(([k, label, unit]) => `${label} +${Math.round((b[k] - a[k]) * 10) / 10}${unit}`);
  if (key === 'luck') parts.push('전리품 운');
  return parts.join(' · ');
}
/* 레벨이 오른 자리에서 무엇이 얼마나 강해졌는지 보이고, 능력치도 바로 올릴 수 있게 한다. */
let levelUpFrom = null;
function showLevelUpCard(from) {
  if (!document.body?.append) return;
  levelUpFrom ||= from;
  const base = levelUpFrom,
    now = growthSnapshot(),
    card = el('div', 'levelup-veil'),
    sheet = el('section', 'levelup-sheet'),
    list = el('dl', 'levelup-rows'),
    close = () => {
      levelUpFrom = null;
      $('#levelup-card')?.remove();
    };
  $('#levelup-card')?.remove();
  card.id = 'levelup-card';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', '레벨 상승');
  sheet.append(el('small', 'levelup-kicker', `레벨 ${base.level} → ${game.level}`), el('h2', '', '한층 강해졌습니다'));
  for (const [k, label, unit] of GROWTH_ROWS) {
    if (now[k] <= base[k]) continue;
    const row = el('div', '');
    row.append(el('dt', '', label), el('dd', '', `${base[k]}${unit} → `), el('b', '', `${now[k]}${unit}`));
    list.append(row);
  }
  sheet.append(list, el('p', 'levelup-edge', '이미 만난 괴물에게는 한 레벨마다 주는 피해 +3% · 받는 피해 -2% · 치명타 +2%가 더 붙습니다.'));
  if (game.bonusStatPoints > 0) {
    sheet.append(el('strong', 'levelup-points', `올릴 수 있는 능력치 ${game.bonusStatPoints}점`));
    const grid = el('div', 'levelup-stats');
    for (const key of STAT_KEYS) {
      if (game.stats[key] >= 99) continue;
      const b = el('button', 'levelup-stat');
      b.type = 'button';
      b.append(el('strong', '', `${DATA.stats[key]} ${totalStat(key)}`), el('small', '', statPreview(key)));
      b.onclick = () => {
        if (increaseStat(key)) showLevelUpCard(base);
      };
      grid.append(b);
    }
    sheet.append(grid);
  }
  const done = el('button', 'levelup-close', game.bonusStatPoints > 0 ? '나중에 고른다' : '길을 이어간다');
  done.type = 'button';
  done.onclick = close;
  sheet.append(done);
  card.append(sheet);
  document.body.append(card);
}
function progressWeaponUse() {}
function addItem(...entries) {
  let added = 0;
  for (const entry of entries) {
    const data =
      typeof entry === 'string'
        ? DATA.items[entry]
          ? { id: entry, ...DATA.items[entry] }
          : ITEM_BY_NAME[entry] || { id: `story-${entry}`, name: entry, group: '이야기', type: 'story' }
        : DATA.items[entry]
          ? { id: entry, ...DATA.items[entry] }
          : null;
    if (!data) continue;
    const stack = game.inventory.find(x => x.id === data.id);
    if (data.heal && stack && stack.count >= 10) {
      toast('같은 물약은 인벤토리에 최대 10개까지 보관할 수 있습니다.');
      continue;
    }
    if (stack) stack.count++;
    else game.inventory.push({ ...data, count: 1 });
    added++;
  }
  return added;
}
function removeInventoryItem(id) {
  const at = game.inventory.findIndex(x => x.id === id);
  if (at < 0) return false;
  if (game.inventory[at].count > 1) game.inventory[at].count--;
  else game.inventory.splice(at, 1);
  return true;
}
function useItem(id) {
  const item = DATA.items[id];
  if (item?.heal && window.CROWN_SEALS?.potionsBlocked?.()) {
    log('메마른 봉인 안에서는 병 속의 물약이 모래로 변합니다.', 'system');
    return;
  }
  /* 0.5.29 — 마을 특산품(영구 강화): 먹으면 능력치·최대 생명력·마력·공격·방어가 영구히 오른다. */
  if (item?.permanent && removeInventoryItem(id)) {
    const p = item.permanent,
      perm = (game.permanent ||= {}),
      parts = [];
    if (p.attack) {
      perm.attack = (perm.attack || 0) + p.attack;
      parts.push(`공격력 +${p.attack}`);
    }
    if (p.defense) {
      perm.defense = (perm.defense || 0) + p.defense;
      parts.push(`방어력 +${p.defense}`);
    }
    if (p.critical) {
      perm.critical = (perm.critical || 0) + p.critical;
      parts.push(`치명타 +${p.critical}%`);
    }
    if (p.maxHp) {
      game.baseMaxHp = (game.baseMaxHp ?? game.maxHp) + p.maxHp;
      parts.push(`최대 생명력 +${p.maxHp}`);
    }
    if (p.maxMp) {
      game.baseMaxMp = (game.baseMaxMp ?? game.maxMp) + p.maxMp;
      parts.push(`최대 마력 +${p.maxMp}`);
    }
    if (p.stat && DATA.stats[p.stat] && (game.stats[p.stat] || 0) < 99) {
      game.stats[p.stat]++;
      parts.push(`${DATA.stats[p.stat]} +1`);
    }
    syncEquipmentVitals();
    if (p.maxHp) game.hp = Math.min(game.maxHp, game.hp + p.maxHp);
    if (p.maxMp) game.mp = Math.min(game.maxMp, game.mp + p.maxMp);
    log(`${josa(item.name, '을/를')} 사용했습니다 — ${parts.join(' · ')} (영구).`, 'system');
    render();
    return;
  }
  /* 0.6.5 — 우두머리 앞에서는 한 턴에 물약 하나만 마실 수 있다(예전에는 한 턴에 몇 병이든 비울 수 있었다). */
  const bossFight = Boolean(item?.heal && combat && monsterIsBossOf(combat));
  if (bossFight && combat.potionTurn === combat.turn) {
    toast('우두머리가 틈을 주지 않습니다. 물약은 한 턴에 하나만 마실 수 있습니다.');
    return;
  }
  if (!item?.heal || !removeInventoryItem(id)) return;
  const hp = Math.min(Math.ceil((game.maxHp * (item.heal.hp || 0)) / 100), game.maxHp - game.hp),
    mp = Math.min(Math.ceil((game.maxMp * (item.heal.mp || 0)) / 100), game.maxMp - game.mp);
  if (!hp && !mp) {
    addItem(id);
    toast('생명력과 마력이 이미 가득합니다.');
    return;
  }
  if (bossFight) combat.potionTurn = combat.turn;
  game.hp += hp;
  game.mp += mp;
  log(
    `${josa(item.name, '을/를')} 사용해 ${hp ? `생명력 ${hp} (${item.heal.hp}%)` : ''}${hp && mp ? ' · ' : ''}${mp ? `마력 ${mp} (${item.heal.mp}%)` : ''} 회복했습니다.`,
    'system'
  );
  render();
}
function syncEquipmentVitals() {
  if (!game) return;
  const bonus = Object.entries(game.equipment || {}).reduce(
    (sum, [slot, name]) => {
      const item = resolveItem(name);
      return { hp: sum.hp + (item?.hpBonus || 0) * trainMult(slot), mp: sum.mp + (item?.mpBonus || 0) };
    },
    { hp: 0, mp: 0 }
  );
  const setBonus = gearBonusTotals();
  game.maxHp = Math.round(((game.baseMaxHp ?? game.maxHp) + totalStat('vitality') * 5 + bonus.hp + (setBonus.hp || 0)) * (1 + (setBonus.hpPct || 0) / 100) * (1 + statGrowth('vitality') * 0.01));
  game.maxMp = (game.baseMaxMp ?? game.maxMp) + totalStat('wisdom') * 3 + bonus.mp + (setBonus.mp || 0);
  game.hp = Math.min(game.hp, game.maxHp);
  game.mp = Math.min(game.mp, game.maxMp);
}
/* 양손 무기를 들고 있으면 끼고 있던 방패를 가방으로 옮긴다(장착할 때와 옛 세이브를 열 때). */
function stowBlockedShield() {
  const shield = isTwoHanded(equippedItem('weapon')) ? equippedItem('shield') : null;
  if (!shield) return null;
  addItem(itemIdOf(game.equipment.shield, shield));
  game.equipment.shield = '비어 있음';
  return shield;
}
function equipItem(id) {
  const item = DATA.items[id];
  if (!item?.slot) return;
  if (item.levelReq && game.level < item.levelReq) {
    toast(`레벨 ${item.levelReq}부터 착용할 수 있습니다.`);
    return;
  }
  if (item.slot === 'shield' && isTwoHanded(equippedItem('weapon'))) {
    toast(`${josa(equippedItem('weapon').name, '은/는')} 두 손으로 쓰는 무기라 방패를 낄 수 없습니다.`);
    return;
  }
  if (!removeInventoryItem(id)) return;
  const prior = game.equipment[item.slot],
    priorId = resolveItem(prior) ? (DATA.items[prior] ? prior : ITEM_BY_NAME[prior]?.id) : null;
  if (priorId) addItem(priorId);
  game.equipment[item.slot] = id;
  const shield = stowBlockedShield();
  syncEquipmentVitals();
  log(
    `${josa(item.name, '을/를')} 착용했습니다.${shield ? ` 두 손이 필요해 ${josa(shield.name, '은/는')} 가방에 넣었습니다.` : ''}`,
    'system'
  );
  render();
}
/* 0.7.0 — 전투 은화. 예전에는 경험치에서 뽑아 초반에는 2~3닢뿐이고 후반에는 수십 닢이 쌓였다.
 * 이제 레벨에 맞춘 완만한 값에 등급과 무리 크기만 곱한다. */
const coinBase = level => 9 + 2.1 * Math.max(1, level);
/* 0.5.16(#2121) — 하급/상급(-low/-high) 품질 변종을 폐기해 gradeDrop은 더 이상 품질을 고르지 않는다. */
function bumpTier(id, chance = 0.25, maxGrade = 6) {
  // 0.5.0 — 1~5등급 체계: 일정 확률로 등급을 한 단계 올린다. 0.5.3부터 몬스터 등급별 확률을 받는다.
  // 0.5.16(#2110) — maxGrade(몬스터 레벨 상한)를 넘기지 않는다.
  const m = /^([a-z]+)-g(\d)$/.exec(id);
  if (!m || !DATA.items[id]?.slot || Math.random() >= chance) return id;
  const cap = Math.min(6, Math.max(1, Number(maxGrade) || 6)),
    next = Math.min(6, Number(m[2]) + 1);
  /* 0.9.12 (#11631·#11642) — 영웅(4등급) 이상으로는 승급하지 않는다. 영웅 10% · 전설 5% 고정을 넘기지 않게 한다. */
  if (next > cap || next >= 4) return id;
  const bumped = `${m[1]}-g${next}`;
  return DATA.items[bumped] ? bumped : id;
}
function gainMonsterLoot(monster) {
  return (GAME_HOOKS.gainMonsterLoot || gainMonsterLootImpl)(monster);
}
function gainMonsterLootImpl(monster) {
  const names = [],
    drop = monsterGradeDropOf(monster),
    lootChance = monsterDropChance(monster, 'loot'),
    equipChance = monsterDropChance(monster, 'equip');
  if (monster.loot && Math.random() < lootChance) {
    const base = DATA.items[monster.loot] || ITEM_BY_NAME[monster.loot];
    if (base && addItem(monster.loot)) {
      names.push(base.name || monster.loot);
    }
  }
  if (monster.drops?.length && Math.random() < equipChance) {
    // 0.5.0 — 몬스터 등급(일반~보스) × 레벨 구간 확률표로 장비 등급(1~5)을 정한다.
    // 0.5.16(#2110) — 등급 상승(bump)도 몬스터 레벨 상한을 넘지 않는다.
    const id0 = rollEquipDropId(monster);
    if (id0) {
      const id = bumpTier(id0, drop.bump, dropGradeCap(monster.level || 1));
      if (addItem(id)) names.push(DATA.items[id]?.name || id);
    }
  }
  return names;
}
function begin() {
  document.body.classList.remove('ending-view');
  const race = DATA.races[build.race];
  const memory = endingMemorySummary();
  game = {
    name: $('#hero-name').value.trim() || '아린',
    race: build.race,
    level: 1,
    xp: 0,
    xpNext: xpForLevel(1),
    hp: 1,
    mp: 1,
    stats: {
      might: 5 + race.stats.might,
      agility: 5 + race.stats.agility,
      wisdom: 5,
      intelligence: 5 + race.stats.intelligence,
      vitality: 5 + race.stats.vitality,
      luck: 5
    },
    // 이전 회차에서 본 결말이 있으면 작은 보너스 스탯 1점과 기억 문장을 남긴다.
    bonusStatPoints: memory ? 1 : 0,
    recollection: memory
      ? { kinds: memory.kinds, lastKind: ENDING_LABELS[memory.data.lastKind] ? memory.data.lastKind : memory.kinds[0], runs: memory.runs }
      : null,
    gold: 3,
    inventory: [
      { id: 'hpSmall', count: 2 },
      { id: 'mpSmall', count: 1 },
      { id: race.weapon, count: 1 },
      { id: 'compass', count: 1 }
    ],
    inventoryFilter: '전체',
    equipment: {
      helmet: 'leatherCap',
      gloves: 'leatherGloves',
      armor: 'leatherArmor',
      boots: 'boots',
      weapon: race.weapon,
      shield: '비어 있음'
    },
    startedJourney: false,
    flags: {},
    route: null,
    customItems: {},
    schemaVersion: SCHEMA_VERSION,
    node: 'birth',
    location: race.village
  };
  game.baseMaxHp = 24 + race.hpGrowth * 2;
  game.baseMaxMp = 10 + race.mpGrowth * 2;
  syncEquipmentVitals();
  game.hp = game.maxHp;
  game.mp = game.maxMp;
  updateHudPortrait();
  $('#setup').classList.add('hidden');
  applyStoryTheme();
  const prologue = PROLOGUES[game.race];
  $('#prologue-title').textContent = prologue.title;
  $('#prologue-mark').textContent = prologue.mark;
  const artKey = { human: 'village_river', elf: 'kingdom_leaf', dwarf: 'kingdom_stone' }[game.race];
  const art = $('#prologue-art');
  if (art && artKey) {
    art.src = `${V43_SCENES[artKey]}?v=${V43_APP_VERSION}`;
    art.alt = `${race.village} 풍경`;
  }
  $('#prologue-village').textContent = `${race.name} · ${race.village}`;
  $('#prologue-copy').replaceChildren(...prologue.copy.map(p => el('p', '', p)));
  $('#prologue').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function applyStoryTheme() {
  if (!game) return;
  /* 0.5.28 — 막 체계를 WORLD_ACTS 1~4막 하나로 통일했다.
   * (옛 applyStoryTheme의 제1~3막·최후막과 WORLD_ACTS 1~4막이 두 벌로 충돌하던 것을 정리) */
  const raceProvince = { human: 'river', elf: 'leaf', dwarf: 'stone' }[game.race] || 'river';
  const campaign = game.campaign;
  const province = campaign?.currentTown?.kingdom || campaign?.kingdom || raceProvince;
  const W = window.CROWN_WORLD;
  const kingdomName = W?.kingdom?.name || '세이룬 왕국';
  let phase = 'prologue';
  let actLabel = '서막 · 고향의 기억';
  if (game.startedJourney) {
    phase = 'journey';
    const api = window.CROWN_CAMPAIGN?.api;
    const lv = campaign?.currentTown && api?.storyLevel ? api.storyLevel(campaign) : Math.max(1, Math.min(30, game.level || 1));
    const act = W?.actForLevel?.(lv);
    actLabel = act ? `${act.short} · ${String(act.label).replace(/^제\d막\s*·\s*/, '')}` : '세 지방의 여정';
  }
  if (campaign?.currentTown && campaign.dungeon) phase = 'journey';
  if (game.node === 'finale' || game.node === 'narbel-fallen' || String(game.node || '').startsWith('ending')) {
    phase = 'finale';
    actLabel = '최후막 · 잿빛 심장의 문';
  }
  document.body.dataset.kingdom = province;
  document.body.dataset.race = game.race || '';
  document.body.dataset.act = phase;
  document.body.dataset.actLabel = actLabel;
  const chapterEl = $('#chapter-label');
  if (chapterEl) chapterEl.textContent = `${kingdomName} · ${actLabel}`;
}
function inventoryEffect(item) {
  return (item.gradeLabel ? '' : item.itemLevel ? `아이템 Lv.${item.itemLevel} · ` : '') + inventoryEffectCore(item);
}
function inventoryEffectCore(item) {
  if (item.permanent) {
    const p = item.permanent,
      parts = [];
    if (p.attack) parts.push(`공격력 +${p.attack}`);
    if (p.defense) parts.push(`방어력 +${p.defense}`);
    if (p.critical) parts.push(`치명타 +${p.critical}%`);
    if (p.maxHp) parts.push(`최대 생명력 +${p.maxHp}`);
    if (p.maxMp) parts.push(`최대 마력 +${p.maxMp}`);
    if (p.stat && DATA.stats[p.stat]) parts.push(`${DATA.stats[p.stat]} +1`);
    return `사용 시 영구 효과 — ${parts.join(' · ')}`;
  }
  if (item.heal) {
    const parts = [];
    if (item.heal.hp) {
      const gain = Math.min(Math.ceil((game.maxHp * item.heal.hp) / 100), game.maxHp - game.hp);
      parts.push(`생명력 +${gain} (${item.heal.hp}%)`);
    }
    if (item.heal.mp) {
      const gain = Math.min(Math.ceil((game.maxMp * item.heal.mp) / 100), game.maxMp - game.mp);
      parts.push(`마력 +${gain} (${item.heal.mp}%)`);
    }
    return `이번 사용량 · ${parts.join(' · ')}`;
  }
  const gradePrefix = `${item.quality ? item.quality + ' · ' : ''}${item.gradeLabel ? item.gradeLabel + ' 등급 · ' : ''}`,
    elementSuffix = item.element ? ` · ${item.element.name} 속성 — ${item.element.statusName} ${item.element.chance}%` : '',
    skillSuffix = item.skills?.length ? ` · 스킬 ${item.skills.map(s => s.name).join(' / ')}` : '',
    passiveSuffix = item.passive ? ` · 패시브 ${item.passive.name} — ${item.passive.short}` : '';
  if (item.slot === 'weapon')
    return `${gradePrefix}${item.specialSkill ? '유물 · ' : ''}${isTwoHanded(item) ? '양손 · ' : ''}${item.weaponTrait ? item.weaponTrait + ' · ' : ''}공격력 +${item.attack || 2}${item.accuracyBonus ? ` · 명중 ${item.accuracyBonus > 0 ? '+' : ''}${item.accuracyBonus}%` : ''}${item.critBonus ? ` · 치명 +${item.critBonus}%` : ''}${item.armorPen ? ` · 방어 무시 ${Math.round(item.armorPen * 100)}%` : ''}${item.evasionBonus ? ` · 회피 +${item.evasionBonus}%` : ''} · 관련 능력치 ${DATA.stats[item.weaponStat || 'might']}${item.magicTier ? ` · 마법 등급 ${item.magicTier}` : ''}${elementSuffix}${skillSuffix}${passiveSuffix}${item.specialSkill ? ` · ${item.specialSkill.name} ${item.specialSkill.chance}% 발동` : ''}${item.levelReq ? ` · 요구 레벨 ${item.levelReq}` : ''}`;
  if (['helmet', 'armor', 'gloves', 'boots', 'shield'].includes(item.slot))
    return `${gradePrefix}${item.setName ? item.setName + ' · ' : ''}${item.armorClass ? item.armorClass + ' · ' : ''}방어력 +${item.defense || 1}${item.statBonus?.agility ? ` · 민첩 +${item.statBonus.agility}` : ''}${item.hpBonus ? ` · 생명력 +${item.hpBonus}` : ''}${item.mpBonus ? ` · 마력 +${item.mpBonus}` : ''}${item.regenHp ? ` · 전투 턴마다 생명력 +${item.regenHp}` : ''}${item.regenMp ? ` · 전투 턴마다 마력 +${item.regenMp}` : ''}${item.lifesteal ? ` · 흡혈 ${item.lifesteal}%` : ''}${item.levelReq ? ` · 요구 레벨 ${item.levelReq}` : ''}`;
  return item.description || '특별한 능력치 효과 없음';
}
function inventoryCategory(item) {
  const slots = ['helmet', 'armor', 'gloves', 'boots', 'shield'],
    armorGroups = ['투구', '갑옷', '장갑', '신발', '방패'],
    weaponGroups = ['무기', '검', '도', '창', '도끼', '대검', '활', '단검', '지팡이', '완드', '롱소드', '숏소드', '메이스', '배틀메이스', '사이드', '쌍검', '워해머', '폴엑스', '장궁', '석궁'],
    lootGroups = ['전리품', '재료', '퀘스트', '탐험품', '이야기'];
  let category;
  if (item.slot === 'weapon' || weaponGroups.includes(item.group)) category = '무기';
  else if (slots.includes(item.slot) || armorGroups.includes(item.group)) category = '방어구';
  else if (item.heal) category = '잡화';
  else if (lootGroups.includes(item.group) || item.type === 'story') category = '전리품';
  else category = '잡화';
  item.category = category;
  return category;
}
function renderInventory() {
  const filter = $('#inventory-filter'),
    list = $('#inventory'),
    groups = ['전체', '잡화', '무기', '방어구', '전리품'];
  if (!groups.includes(game.inventoryFilter)) game.inventoryFilter = '전체';
  filter.replaceChildren(
    ...groups.map(group => {
      const button = el(
        'button',
        'inventory-filter' + (game.inventoryFilter === group ? ' active' : ''),
        group
      );
      button.onclick = () => {
        game.inventoryFilter = group;
        renderInventory();
      };
      return button;
    })
  );
  list.replaceChildren();
  const visible = game.inventory.filter(
    stack =>
      game.inventoryFilter === '전체' ||
      inventoryCategory(DATA.items[stack.id] || stack) === game.inventoryFilter
  );
  if (!visible.length)
    list.append(
      el(
        'p',
        'inventory-empty',
        game.inventory.length ? '이 분류에는 아이템이 없습니다.' : '아직 보따리에 든 물건이 없습니다.'
      )
    );
  for (const stack of visible) {
    const item = DATA.items[stack.id] || stack,
      row = el('div', 'inventory-item'),
      detail = el('div', 'inventory-detail'),
      actions = el('div', 'inventory-actions'),
      category = inventoryCategory(item),
      subgroup = category + (item.group && item.group !== category ? ' · ' + item.group : '');
    /* 0.5.8 — 아이템 카테고리 아이콘(색상 포인트)은 이 data 속성으로 고른다. */
    row.dataset.category = category;
    if (item.lineage) row.dataset.lineage = item.setId;
    /* 0.5.23 — 모든 아이템(무기·방어구·회복제·전리품·잡화)에 자기 일러스트(인벤토리 카드).
     * 0.5.20의 무기 카드(.inventory-weapon-art)를 .inventory-item-art로 넓혔다. */
    const artUrl = itemArtUrl(item, stack.id);
    if (artUrl) {
      const thumb = el('div', 'inventory-item-art');
      thumb.innerHTML = `<img src="${artUrl}" alt="" aria-hidden="true" draggable="false" decoding="async" />${lightningCanvasHtml('weapon', weaponFamilyOf(item), weaponLightningGrade(item))}`;
      const img = thumb.firstElementChild;
      /* 그림을 불러오지 못하면 깨진 아이콘 대신 카테고리 문양(::before)으로 돌아간다. */
      if (img && img.addEventListener)
        img.addEventListener('error', () => {
          thumb.remove();
          delete row.dataset.hasArt;
        });
      row.dataset.hasArt = '1';
      row.append(thumb);
    }
    detail.append(
      el('span', 'inventory-group', subgroup),
      el('strong', 'inventory-name', item.name),
      el('small', 'inventory-count', '수량 ' + stack.count),
      el('small', 'inventory-effect', inventoryEffect(item))
    );
    if (item.opts?.length) detail.append(el('small', 'inventory-options', `옵션 · ${gearOptionsText(item)}`));
    /* 0.5.25 — 전설(5등급) 무기 전용 패시브를 카드에 이름 · 배지 · 짧은 효과로 보여 준다 */
    if (item.passive) detail.append(passiveCardHtml(item.passive, 'inventory-passive'));
    if (item.slot) {
      const cmp = el('small', 'inventory-compare-wrap');
      cmp.innerHTML = equipmentComparisonHtml({ ...item, id: stack.id });
      if (cmp.innerHTML) detail.append(cmp);
    }
    if (item.slot) {
      const button = el('button', 'item-action', '착용');
      button.onclick = () => equipItem(stack.id);
      actions.append(button);
    } else if (item.heal || item.permanent) {
      const button = el('button', 'item-action', '사용');
      button.onclick = () => useItem(stack.id);
      actions.append(button);
    }
    const discard = el('button', 'item-action discard-action', '버리기');
    discard.onclick = () => {
      removeInventoryItem(stack.id);
      log(item.name + ' 한 개를 버렸습니다.', 'system');
      render();
    };
    actions.append(discard);
    row.append(detail, actions);
    list.append(row);
  }
  crownLightningAttach(list);
}
function renderEquipment() {
  const icons = {
    helmet: '<path d="M5 14a7 7 0 0 1 14 0v3H5z"/><path d="M3 17h18M8 17v2m8-2v2"/>',
    gloves: '<path d="M7 20 5 11q0-2 2-1l2 4V5q0-2 2-2t2 2v6-5q0-2 2-2t2 2v6-3q0-2 2-2t2 2v7q0 5-5 5z"/>',
    armor: '<path d="M8 3 4 6l2 5-1 9h14l-1-9 2-5-4-3-4 3z"/><path d="M12 6v14M7 11h10"/>',
    boots: '<path d="M7 3h7v9l5 3q2 1 2 4v2H4v-4l3-2z"/><path d="M4 18h17"/>',
    weapon: '<path d="m5 19 12-12m-3-3 5 5M4 20l5-2-3-3z"/><path d="m13 8 3 3"/>',
    shield: '<path d="M12 2 20 5v6q0 7-8 11-8-4-8-11V5z"/><path d="M12 4v15"/>'
  };
  const slots = [
    ['helmet', '투구'],
    ['gloves', '장갑'],
    ['armor', '갑옷'],
    ['boots', '신발'],
    ['weapon', '무기'],
    ['shield', '방패']
  ];
  const host = $('#gear-slots');
  host.replaceChildren(
    ...slots.map(([key, label]) => {
      const card = el('div', 'gear-slot');
      card.classList.add('gear-slot-' + key);
      if (equippedItem(key)?.lineage) card.dataset.lineage = equippedItem(key).setId;
      const icon = document.createElement('div');
      icon.className = 'gear-icon';
      icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[key]}</svg>`;
      const item = equippedItem(key),
        blocked = key === 'shield' && !item && isTwoHanded(equippedItem('weapon')),
        name = item?.name || (blocked ? '양손 무기 사용 중' : '비어 있음'),
        effects = [];
      /* 0.5.23 — 여섯 장비 슬롯 모두 아이템 일러스트를 그린다(무기는 종류별, 방어구는 세트 등급·부위별). */
      if (item) {
        const gearArt = itemArtUrl(item, itemIdOf(game?.equipment?.[key], item));
        if (gearArt) {
          icon.className = 'gear-icon gear-icon-art';
          icon.innerHTML = `<img src="${gearArt}" alt="" aria-hidden="true" draggable="false" decoding="async" />${lightningCanvasHtml('weapon', weaponFamilyOf(item), key === 'weapon' ? weaponLightningGrade(item) : 0)}`;
          const gearImg = icon.firstElementChild;
          if (gearImg && gearImg.addEventListener)
            gearImg.addEventListener('error', () => {
              icon.className = 'gear-icon';
              icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[key]}</svg>`;
            });
        }
      }
      if (item) {
        if (item.gradeLabel) effects.push(`${item.gradeLabel} 등급`);
        if (item.setName) effects.push(item.setName);
        if (item.slot === 'weapon') {
          if (isTwoHanded(item)) effects.push('양손');
          if (item.weaponTrait) effects.push(item.weaponTrait);
          effects.push(`공격력 +${item.attack || 2}`);
          if (item.accuracyBonus)
            effects.push(`명중 ${item.accuracyBonus > 0 ? '+' : ''}${item.accuracyBonus}%`);
          if (item.critBonus) effects.push(`치명 +${item.critBonus}%`);
          if (item.armorPen) effects.push(`방어 무시 ${Math.round(item.armorPen * 100)}%`);
          if (item.evasionBonus) effects.push(`회피 +${item.evasionBonus}%`);
          if (item.magicTier)
            effects.push(`마법 등급 ${item.magicTier} · 마법 위력 +${item.magicPower || 0}`);
          if (item.element) effects.push(`${item.element.name}(${item.element.statusName})`);
          if (item.skills?.length) effects.push(`스킬 ${item.skills.map(s => s.name).join(' / ')}`);
          if (item.passive) effects.push(`✦ 패시브 ${item.passive.name} — ${item.passive.short}`);
        }
        if (item.defense) effects.push(`방어력 +${item.defense}`);
        if (item.hpBonus) effects.push(`생명력 +${item.hpBonus}`);
        if (item.mpBonus) effects.push(`마력 +${item.mpBonus}`);
        for (const [stat, value] of Object.entries(item.statBonus || {}))
          if (value) effects.push(`${DATA.stats[stat] || stat} ${value > 0 ? '+' : ''}${value}`);
        if (item.armorClass) effects.push(item.armorClass);
        if (item.regenHp) effects.push(`전투 턴마다 생명력 +${item.regenHp}`);
        if (item.regenMp) effects.push(`전투 턴마다 마력 +${item.regenMp}`);
        if (item.lifesteal) effects.push(`흡혈 ${item.lifesteal}%`);
        if (item.specialSkill) effects.push(`특수 기술 ${item.specialSkill.name}`);
        if (item.opts?.length) effects.push(`옵션 ${gearOptionsText(item)}`);
      }
      card.append(
        icon,
        el('span', 'gear-label', label),
        el('strong', 'gear-item', name),
        el('small', 'gear-stats', effects.join(' · ') || (blocked ? '두 손으로 쓰는 무기라 방패를 낄 수 없습니다' : '능력치 보너스 없음'))
      );
      return card;
    })
  );
  crownLightningAttach(host);
  const bonusHost = $('#gear-set-bonus');
  if (bonusHost) {
    bonusHost.replaceChildren();
    const setState = equippedSetState();
    if (setState.def) {
      for (const set of setState.sets) {
        const next = set.stages.find(s => !s.active);
        bonusHost.append(
          el('strong', 'set-bonus-title', `${set.def.name} · ${set.count}/5`),
          el(
            'span',
            'set-bonus-summary',
            next && set.count < next.need ? `${next.need - set.count}부위를 더 갖추면 ${setBonusLabel(next.bonus)}` : '모든 세트 효과가 깨어났습니다'
          )
        );
        for (const stage of set.stages)
          bonusHost.append(
            el('span', 'set-bonus-stage' + (stage.active ? ' active' : ''), `${stage.active ? '✦' : '○'} ${stage.need}세트 ${setBonusLabel(stage.bonus)}`)
          );
      }
      if (Object.keys(setState.bonuses).length)
        bonusHost.append(el('small', 'set-bonus-total', `적용 중 · ${setBonusLabel(setState.bonuses)}`));
    } else {
      bonusHost.append(el('small', 'set-bonus-empty', '같은 세트 방어구 2 / 3 / 5개를 갖추면 세트 효과가 발동합니다. 양손 무기를 들면 방패를 뺀 네 부위로 5세트가 됩니다.'));
    }
  }
}
function render() {
  applyStoryTheme();
  syncEquipmentVitals();
  const stats = $('#stats'),
    derived = derivedStats();
  stats.replaceChildren();
  for (const key of STAT_KEYS) {
    const base = game.stats[key] || 0,
      bonus = derived.gear[key] || 0,
      total = totalStat(key),
      row = el('div', 'stat stat-progress');
    const label = el('span', '', DATA.stats[key]),
      value = el('b', '', String(total)),
      details = el('small', '', `기본 ${base} · 장비 +${bonus}`);
    row.append(label, value, details);
    if (game.bonusStatPoints > 0 && base < 99) {
      const add = el('button', 'stat-add', `+ 올리기 (${game.bonusStatPoints})`);
      add.setAttribute('aria-label', `${DATA.stats[key]} 능력치 올리기`);
      add.onclick = () => increaseStat(key);
      row.append(el('small', 'stat-next', `올리면 ${statPreview(key) || '변화 없음'}`), add);
    }
    stats.append(row);
  }
  const overview = $('#overview-stats');
  if (overview) {
    overview.replaceChildren();
    const rows = [
      ['공격력', derived.attack],
      ['방어력', derived.defense],
      ['마법 공격력', derived.magicAttack],
      ['명중률 (동레벨 기준)', `${Math.round(derived.accuracy)}%`],
      ['회피율 (동레벨 기준)', `${Math.round(derived.evasion)}%`],
      ['생명력', `${game.hp}/${game.maxHp}`],
      ['체력', totalStat('vitality')],
      ['치명타율 (동레벨 기준)', `${Math.round(derived.critical)}%`],
      ['피해 감소', `${derived.damageReduction || 0}%`],
      ...(derived.gearRegenHp ? [['전투 턴당 생명력 회복', `+${derived.gearRegenHp}`]] : []),
      ...(derived.gearRegenMp || derived.race.regenMp ? [['전투 턴당 마력 회복', `+${derived.regenMp}`]] : []),
      ...(derived.lifesteal ? [['흡혈', `${derived.lifesteal}%`]] : [])
    ];
    for (const [name, value] of rows) {
      const row = el('div', 'status-value');
      row.append(el('span', '', name), el('b', '', String(value)));
      overview.append(row);
    }
    overview.append(el('p', 'overview-note', '상대보다 레벨이 높으면 한 레벨마다 명중 +3% · 치명타 +2% · 회피 +1.5% · 주는 피해 +3% · 받는 피해 -2%가 붙고, 낮으면 명중·치명타·회피가 깎입니다.'));
  }
  $('#bonus-points').textContent = `사용 가능한 보너스 스탯 ${game.bonusStatPoints}개`;
  $('#level-label').textContent = `레벨 ${game.level}`;
  $('#xp-bar').style.width = `${Math.min(100, (game.xp / game.xpNext) * 100)}%`;
  $('#xp-caption').textContent = `경험 ${game.xp} / ${game.xpNext}`;
  $('#hp-bar').style.width = `${Math.max(0, (game.hp / game.maxHp) * 100)}%`;
  $('#hp-text').textContent = `${game.hp}/${game.maxHp}`;
  $('#mp-bar').style.width = `${Math.max(0, (game.mp / game.maxMp) * 100)}%`;
  $('#mp-text').textContent = `${game.mp}/${game.maxMp}`;
  if (v43IsOverlayOpen() && v43Tab === 'inventory') {
    renderInventory();
    renderEquipment();
  }
  $('#gold').textContent = game.gold;
  { const hg = $('#hud-gold-value'); if (hg) hg.textContent = Number(game.gold || 0).toLocaleString('ko-KR'); }
  $('#location-kicker').textContent = game.location;
  applyStoryTheme();
  renderCombatMeters();
}
function log(text, kind = 'story') {
  const feed = $('#story-feed'),
    last = feed.lastElementChild;
  // 연속된 시스템 기록(전투 턴 등)은 한 묶음으로 이어 붙여 로그가 길어지지 않게 한다
  if (kind === 'system' && last?.classList.contains('system-group')) {
    for (const p of text.split('\n')) last.append(el('p', 'system-line', p));
    feed.scrollTop = feed.scrollHeight;
    return;
  }
  const entry = el('article', 'story-entry' + (kind === 'system' ? ' system-group' : ''));
  const meta = el('div', 'entry-meta');
  meta.innerHTML = `<i>✦</i> <span>${kind === 'system' ? '여정의 기록' : game.location}</span> <span>·</span> <span>${game.name}</span>`;
  entry.append(meta);
  for (const p of text.split('\n')) entry.append(el('p', kind === 'system' ? 'system-line' : '', p));
  feed.append(entry);
  feed.scrollTop = feed.scrollHeight;
}
function roll(stat, dc, bonus = 0) {
  const die = Math.floor(Math.random() * 20) + 1,
    total = die + totalStat(stat) + bonus;
  const success = die === 20 || (die !== 1 && total >= dc);
  return { die, total, dc, success, critical: die === 20 || die === 1 };
}
/* 0.5.9 — d9 주사위 겨룸 보정: 눈금 차이 1당 +8% (차이 8 = 최대 +64%), 동점 0%.
 * 플레이어·몬스터 모두 '방어력을 반영한 최종 피해에 보정을 곱하는' 같은 시점으로 통일한다. */
const D9_CLASH_BONUS_PER_DIFF = 0.08;
function rollLuckyD9(luck = 0) {
  const first = 1 + Math.floor(Math.random() * 9);
  if (Math.random() < Math.min(0.45, Math.max(0, luck) * 0.005))
    return Math.max(first, 1 + Math.floor(Math.random() * 9));
  return first;
}
function resultLine(r, label) {
  log(
    `${label} · d20 ${r.die} + 능력 ${r.total - r.die} = ${r.total} / 목표 ${r.dc} · ${r.die === 20 ? '대성공!' : r.die === 1 ? '대실패' : r.success ? '성공' : '실패'}`,
    'system'
  );
}
function gainXp(n) {
  game.xp += n;
  const grown = game.xp >= game.xpNext ? { level: game.level, ...growthSnapshot() } : null;
  let levels = 0,
    totalHp = 0,
    totalMp = 0;
  while (game.xp >= game.xpNext) {
    game.xp -= game.xpNext;
    game.level++;
    game.xpNext = xpForLevel(game.level);
    game.bonusStatPoints = (game.bonusStatPoints || 0) + 1;
    levels++;
    const hpGain = DATA.races[game.race].hpGrowth,
      mpGain = DATA.races[game.race].mpGrowth;
    game.baseMaxHp = (game.baseMaxHp ?? game.maxHp) + hpGain;
    game.baseMaxMp = (game.baseMaxMp ?? game.maxMp) + mpGain;
    totalHp += hpGain;
    totalMp += mpGain;
    syncEquipmentVitals();
    game.hp = game.maxHp;
    game.mp = game.maxMp;
  }
  if (levels)
    log(
      '레벨 ' +
        game.level +
        '에 도달했습니다. 보너스 스탯 ' +
        levels +
        '개를 얻었습니다.' +
        ' 생명력 최대치 +' +
        totalHp +
        ', 마력 최대치 +' +
        totalMp +
        '. 생명력과 마력을 모두 회복했습니다.',
      'system'
    );
  render();
  if (grown) showLevelUpCard(grown);
}
function scene(id) {
  return (GAME_HOOKS.scene || sceneImpl)(id);
}
function sceneImpl(id) {
  game.node = id;
  applyStoryTheme();
  resetCombatAnimState();
  combat = null;
  crownBgm(false); // 0.5.20 — 다른 장면으로 넘어가면 전투 BGM을 부드럽게 페이드 아웃한다
  $('#combat-panel').classList.add('hidden');
  const feed = $('#story-feed');
  feed.replaceChildren();
  const title = $('#story-title');
  const choices = $('#story-choices');
  choices.replaceChildren();
  const add = (label, sub, fn) => {
    const b = storyChoiceButton(label, sub);
    b.onclick = fn;
    choices.append(b);
  };
  const scripts = {
    birth() {
      title.textContent = '재의 별이 뜬 밤';
      /* 0.5.29 — 뜬금없던 유년기 토끼·지도 도입부를 걷어 내고, 하나의 왕국 세이룬의 역사와 세 혈통의 시선을 담은 대장정 서막으로 다시 쓴다. */
      const raceNow = raceIdOf(game.race);
      const birthByRace = {
        human:
          `${josa(game.name, '은/는')} 강 지방 강물나루의 작은 뱃사공 집에서 자랐습니다. 수백 년 동안 빛을 잃었던 북쪽 하늘의 별 하나가 다시 타오른 밤, 현자들은 천 년 전 타락한 왕 모데우스의 봉인이 흔들린 징조라 불렀습니다.\n세이룬 왕국은 하나의 왕관입니다. 500년 전 ‘붉은 밤’에 에하드의 유물을 두고 등을 돌렸던 강 지방·은잎 숲지방·돌숨 산지방은 오랜 재앙과 협약 끝에 엘데란 3세의 왕관 아래 모였습니다. 그러나 강 지방의 저녁 불가에는 아직 ‘땅을 깊이 판 자들이 먼저 유물을 탐했다’는 옛 노래가 남아 있고, 은잎과 돌숨을 보는 눈빛도 곱지만은 않습니다.\n그 밤, 그대의 손목에 희미한 은빛 고리가 떠올랐습니다. 어머니는 그것을 아무에게도 말하지 않고 조용히 덮어 두었습니다.`,
        elf:
          `${josa(game.name, '은/는')} 은잎 숲지방 은잎숲의 잎터에서 자랐습니다. 수백 년 동안 빛을 잃었던 북쪽 하늘의 별 하나가 다시 타오른 밤, 숲의 수호자들은 뿌리 아래서 잠들었던 오래된 노래가 뒤척이는 것을 들었습니다.\n세이룬 왕국은 하나의 왕관이지만, 은잎 숲지방의 요정들은 그 왕관을 아직 낯설게 봅니다. 500년 전 ‘붉은 밤’에 인간의 국왕이 유물을 왕도로 옮기려 했고 돌숨의 망치가 먼저 들렸다고, 은잎의 <잃어버린 뿌리의 노래>는 부릅니다. 다만 노래의 마지막 구절만큼은 세 지방의 기록이 모두 같습니다 — 그 밤 유물은 어느 왕국의 손에도 남지 않았다고요.\n그 밤, 은잎숲의 별샘이 은빛으로 번졌고 그대의 손목에 고리가 새겨졌습니다. 장로들은 그 고리를 오래 바라보다가 아무 말 없이 뿌리 아래의 자장가를 불렀습니다.`,
        dwarf:
          `${josa(game.name, '은/는')} 돌숨 산지방 돌숨산채 깊은 화덕 곁에서 자랐습니다. 수백 년 동안 빛을 잃었던 북쪽 하늘의 별 하나가 다시 타오른 밤, 화덕의 룬 하나가 다시 붉게 타올랐습니다.\n세이룬 왕국은 하나의 왕관이지만, 돌숨 산지방의 드워프들은 그 왕관을 조상의 맹세 위에 올려놓은 것으로 여깁니다. 500년 전 ‘붉은 밤’에 인간과 요정이 유물을 미끼로 우리를 다시 땅속에 가두려 했다고, <닫힌 문의 맹세>는 적고 있습니다. 인간은 드워프가 먼저라 하고, 요정은 인간이 그랬다 하니, 어느 쪽 말도 온전히 믿기는 어렵습니다.\n그 밤, 그대의 손목에 작은 은빛 고리가 감겼습니다. 대장장이들은 그것을 산의 심장이 보낸 표식이라 부르며 숯가루 묻은 손으로 조용히 절했습니다.`
      };
      log(birthByRace[raceNow] || birthByRace.human);
      add('첫 길에 오른다', '하나의 왕관이 부른 첫 길', () => {
        gainXp(10);
        scene('oath');
      });
      const previous = endingMemorySummary();
      if (previous?.data?.lastKind && ENDING_MEMORIES[previous.data.lastKind]) {
        log(`기억의 파편 — ${ENDING_MEMORIES[previous.data.lastKind]}`, 'system');
        log('이전 여정의 기억이 깃들어 보너스 스탯 1점을 가지고 새 이야기를 시작합니다.', 'system');
      }
    },
    oath() {
      title.textContent = '첫 길목';
      game.location = DATA.races[game.race].village;
      game.flags.waystone = true;
      const raceNow = raceIdOf(game.race);
      const oathByRace = {
        human:
          `강물나루의 장로는 당신에게 낡은 등불을 쥐여 주며 말했습니다. “하나의 왕관이 세 지방을 묶었지만, 길 위의 앙금은 왕명으로 지워지지 않는다. 강 지방의 사람으로서 네가 그 길을 직접 걸어 봐라.”\n국경의 옛 경계석에 손을 얹자 돌 위에 새겨진 세 갈래 맹약이 희미하게 울렸습니다. 강·은잎·돌숨이 하나의 왕국이 되기 전부터 이 돌은 그 약속을 기억하고 있었습니다.`,
        elf:
          `은잎숲의 장로는 사슴 뼈로 만든 부적을 건네며 말했습니다. “인간은 빠르고 드워프는 무겁다. 숲은 그 둘 사이에서 오래 숨을 참아 왔다. 이제 네가 그 숨을 풀어라.”\n강 지방으로 향하는 첫 길목에서 오래된 경계석에 손을 얹자, 돌 위의 세 갈래 맹약이 뿌리처럼 손끝에 번졌습니다. 은잎이 잃어버렸다고 노래하던 약속이 아직 이곳에 남아 있었습니다.`,
        dwarf:
          `돌숨산채의 장로는 조상의 망치를 건네며 말했습니다. “화덕은 불을 지키고, 망치는 약속을 지킨다. 인간과 요정이 무엇을 기억하든, 네가 옛 맹세를 직접 확인해 보아라.”\n강물나루로 내려가는 첫 길목에서 오래된 경계석에 손을 얹자, 닫힌 문의 자물쇠와 같은 결의 룬이 손끝에 떠올랐습니다. <닫힌 문의 맹세>가 적지 않은 약속도 그 돌에는 남아 있었습니다.`
      };
      log(oathByRace[raceNow] || oathByRace.human);
      add('국경 길목의 괴물 흔적을 쫓는다', '개척의 길 · 지력 판정으로 국경을 넘은 무리의 약점을 읽는다', () => {
        game.route = 'explore';
        window.CROWN_LEGACY?.recordOath?.('explore');
        const r = roll('intelligence', 9);
        resultLine(r, '괴물 흔적 추적');
        if (r.success) {
          game.flags.goblins = true;
          game.flags.trust = true;
          addItem('고블린 표식');
          log('국경 길목의 진흙에서 고블린 척후의 발자국을 읽었습니다. 놈들은 오른쪽 어깨를 낮게 쓰며 다닙니다. 장로의 신뢰와 표식 하나를 손에 넣었습니다.');
        } else {
          log('발자국이 냇물에서 끊겼습니다. 지름길을 택했지만, 길목을 지키던 고블린 척후와 마주칩니다.');
        }
        game.startedJourney = true;
        gainXp(10);
        log(raceDepartureLine('explore'));
        startCombat('goblin', '국경 길목의 고블린 척후', 'crossroads');
      });
      add('나루의 사람들을 지키며 남쪽 길을 살핀다', '수호의 길 · 체력 판정으로 오크 정찰병에 맞선다', () => {
        game.route = 'guard';
        window.CROWN_LEGACY?.recordOath?.('guard');
        const r = roll('vitality', 9);
        resultLine(r, '사람들을 이끄는 몸');
        if (r.success) {
          game.flags.villagers = true;
          game.flags.trust = true;
          addItem('회복 물약');
          log('나루의 사람들을 방벽 뒤로 이끌고 마지막까지 버텼습니다. 농부 하나가 숨겨 둔 회복 물약을 건넵니다. 장로의 신뢰도 함께 얻었습니다.');
        } else {
          log('사람들을 피신시키는 데 마음을 쓰다 보니, 오크 정찰병이 코앞까지 들어왔습니다.');
        }
        game.startedJourney = true;
        gainXp(10);
        log(raceDepartureLine('guard'));
        startCombat('orc', '나루 외곽의 오크 정찰병', 'crossroads');
      });
    },
    'narbel-fallen'() {
      const kind = game.flags.narbelDown || 'seal';
      game.location = '신들의 무덤 · 잿빛 심장 앞';
      title.textContent = '문지기가 쓰러진 자리';
      log(
        '나르벨의 몸이 재로 흩어지고, 잿빛 심장의 고동이 한 박자 느려집니다. 그러나 재는 바닥에 가라앉지 않고 세 지방 쪽으로 흘러갑니다. 쓰러뜨렸던 우두머리들의 이름이 재 속에서 하나씩 되살아납니다.'
      );
      log('길은 아직 끝나지 않았습니다. 여정을 이어 가며 되살아난 우두머리들과 겨룰 수 있고, 결말은 언제든 이곳으로 돌아와 맺을 수 있습니다.', 'system');
      add('여정을 이어 간다', '마을로 돌아간다 · 되살아난 우두머리의 메아리가 열린다', () => continueAfterEnding());
      add('이야기를 맺는다', '결말을 본다 · 본 뒤에도 여정을 이어 갈 수 있다', () =>
        ending(kind === 'dark' ? ENDING_TEXTS.dark : ENDING_TEXTS.seal, kind)
      );
      window.autoSave?.();
    },
    finale() {
      game.location = '신들의 무덤 · 잿빛 심장 앞';
      if (game.flags.narbelDown) {
        title.textContent = '문지기 없는 문';
        log('나르벨이 지키던 자리에는 식은 재만 남았습니다. 잿빛 심장은 당신의 결정을 기다리며 천천히 고동칩니다.');
        log(`지금까지 모은 인연 — ${endingSummaryLine()}`);
        add('이야기를 맺는다', '여러 갈래 결말 가운데 하나를 고른다', () => addEndingChoice());
        add('마을로 돌아간다', '여정을 이어 간다', () => continueAfterEnding());
        return render();
      }
      title.textContent = '에하드의 문, 잿빛 심장';
      log(
        '세 길에서 모은 단서가 하나로 이어집니다. 태초의 산 정상 ‘신들의 무덤’ 아래 용암 속에서 드래곤의 알 ‘잿빛 심장’이 고동치고, 사슬에 묶인 새끼 용의 명령서와 동굴 벽의 흔적은 모두 같은 곳을 가리킵니다 — 사람의 필체를 흉내 낸 마족의 발톱 자국. 누군가 훔친 금지된 전승 술식의 파편이 가고일과 골렘에게 ‘깨어 있는 눈’을 심어 드워프의 ‘용화염 문’과 신들의 무덤을 노리고 있습니다.\n500년 전 ‘붉은 밤’, 세 지방은 마안의 유물을 두고 서로가 먼저 손을 댔다고 오해해 등을 돌렸습니다. 세이룬의 <붉은 밤의 장>, 은잎의 <잃어버린 뿌리의 노래>, 돌숨의 <닫힌 문의 맹세>는 서로 다른 범인을 지목하지만, “그 밤 유물은 어느 왕국의 손에도 남지 않았다”는 대목만은 똑같이 적고 있습니다. 그날 밤 유물을 나누어 숨긴 것은 마지막 에하드였고, 그 균열을 파고든 것은 문 너머의 나르벨이었습니다. 500년 전의 ‘거울의 속삭임’도, 지금의 가고일과 골렘도 모두 그 하나의 술식에서 시작되었습니다.\n“평범한 마법으로는 드래곤도 잠재우지 못하지. 에하드가 끊어 버린 계승도, 잃어버린 이름도, 문을 열면 모든 것을 돌려주마.”'
      );
      add('봉인을 다시 묶는다', '결전 · 봉인 수호 · 문지기 마족과의 싸움', () => startFinaleFight('ending-seal'));
      add('나르벨의 제안을 듣는다', '지력 판정 · 진실을 묻고 여러 갈래 결말 중 하나를 고른다', () => {
        const r = roll('intelligence', 15);
        resultLine(r, '마족의 거짓 간파');
        if (r.success) {
          log(
            '나르벨은 봉인을 깨는 열쇠가 바로 당신의 손목에 새겨진 은빛 고리 — 선대 에하드가 남긴 유산과 맞물린 징표임을 인정합니다. 500년 전 ‘붉은 밤’에 세 지방이 서로를 배신했다고 믿은 것은 나르벨이 금지된 전승 술식의 첫 파편으로 건 ‘거울의 속삭임’ — 각자의 눈에 다른 두 왕국이 유물을 노리는 환영을 보여 준 술식이었고, 그 밤 유물을 세 조각으로 나누어 숨긴 것은 오해를 견디지 못한 마지막 에하드였습니다. 그가 후계자 없이 사라지면서 에하드의 계승은 끊겼고, 500년 뒤 당신의 손목에서 다시 깨어난 것입니다. 선택할 시간입니다.'
          );
          log(`지금까지 모은 인연 — ${endingSummaryLine()}`);
          const stands = endingStandings();
          if (stands.length)
            log(`세 지방이 쌓은 신뢰 — ${stands.map(s => `${s.name} ${s.score}`).join(' · ')}. 결말에 따라 이 인연이 다르게 쓰입니다.`);
          addEndingChoice();
        } else {
          log('달콤한 약속 뒤로 마을의 불타는 환영이 스칩니다.');
          startFinaleFight('ending-dark');
        }
      });
      add('마을로 물러난다', '마지막 마을에서 준비를 더 갖춘다', () => continueAfterEnding('신들의 무덤 앞에서 물러나 마을로 돌아왔습니다.'));
    }
  };
  /* 0.5.29 — 옛 세이브의 유년기 노드(child·child2·childAfter·stonegate·southroad)는 새 서막으로 안전하게 잇는다. */
  const legacyOpenNodes = { child: 'birth', child2: 'birth', childAfter: 'oath', stonegate: 'oath', southroad: 'oath' };
  (scripts[id] || scripts[legacyOpenNodes[id]] || (game.startedJourney ? scripts.oath : scripts.birth))();
  render();
}
/* 0.6.5 — 나르벨을 쓰러뜨리거나 결말을 보면 '되살아난 메아리'가 열린다. rank는 지금까지 잠재운 단계. */
function openAfterglow() {
  if (!game.afterglow || typeof game.afterglow !== 'object') game.afterglow = { rank: 0 };
  if (!Number.isFinite(game.afterglow.rank)) game.afterglow.rank = 0;
  return game.afterglow;
}
function continueAfterEnding(note = '') {
  if (game.endingKind) game.pastEnding = game.endingKind;
  game.endingKind = '';
  document.body.classList.remove('ending-view');
  window.CROWN_CAMPAIGN?.returnFromFinale?.(
    note ||
      (game.afterglow
        ? '재가 된 이름들이 세 지방에서 다시 깨어납니다. 마을마다 되살아난 우두머리의 소문이 돕니다.'
        : '마을로 돌아왔습니다.')
  );
}
const NARBEL_LEVEL = 52;
function startFinaleFight(after) {
  /* 단련을 거듭한 주인공 앞에서는 나르벨도 더 깊은 힘을 드러낸다(레벨 52~60). 봉인의 깊은 곳을 풀 때마다 4%씩 약해진다. */
  const level = bossLevelFor(NARBEL_LEVEL, BOSS_TUNING.guardianReach),
    deep = window.CROWN_SEALS?.deepCount?.() || 0;
  Object.assign(DATA.monsters.demon, bossStatsFor('guardian', level, 1 - deep * (window.CROWN_SEALS?.DEEP_WEAKEN || 0)), { level });
  startCombat('demon', '문지기 마족 나르벨', after);
  const notes = deep ? [`봉인의 깊은 곳 ${deep}곳이 끊어져 나르벨의 힘이 ${Math.round(deep * window.CROWN_SEALS.DEEP_WEAKEN * 100)}% 줄었습니다.`] : [],
    flags = game.flags;
  if (flags.relic) {
    const cut = Math.ceil(combat.maxHp * 0.1);
    combat.maxHp -= cut;
    combat.hp = combat.maxHp;
    notes.push('순례에서 모은 봉인의 조각이 공명하며 나르벨의 힘을 갉아냅니다. (나르벨 생명력 −10%)');
  }
  if (flags.dragon) {
    combat.freeTurns = 1;
    notes.push('용의 맹세가 검은 불꽃을 막아섭니다. 첫 반격은 용의 날개에 가로막힙니다.');
  }
  if (flags.villagers) {
    addItem('hpLarge', 'mpLarge');
    notes.push('남쪽에서 구한 사람들이 보낸 대형 회복 물약 두 병이 도착해 있습니다.');
  }
  for (const note of notes) log(note, 'system');
  renderCombatMeters();
  render();
}
function addEndingChoice() {
  const c = $('#story-choices');
  c.replaceChildren();
  /* 0.5.31 — 세 지방 신뢰 · 봉랍 기록 · 옛 유산에 따라 여러 갈래 결말이 열린다 */
  if (window.CROWN_LEGACY?.buildEndingChoices) {
    for (const entry of window.CROWN_LEGACY.buildEndingChoices()) {
      const b = storyChoiceButton(entry.label, entry.sub);
      b.onclick = () => {
        const kind = entry.kind || window.CROWN_LEGACY.resolveEndingFor(entry.key) || 'oath';
        ending(ENDING_TEXTS[kind] || ENDING_TEXTS.oath, kind);
      };
      c.append(b);
    }
    return;
  }
  const hint = kind => endingChoiceHint(kind);
  const endings = [
    [
      '봉인 수호 · 고리를 잿빛 심장에 새긴다',
      `봉인 결말 · 만물의 현자처럼 다시 잠재운다${hint('seal') ? ' — ' + hint('seal') : ''}`,
      () => ending(ENDING_TEXTS.seal, 'seal')
    ],
    [
      '500년 만의 서약 · 용화염 문을 연다',
      `연합 결말 · 배신의 오해를 풀고 세 지방이 손을 잡는다${hint('oath') ? ' — ' + hint('oath') : ''}`,
      () => ending(ENDING_TEXTS.oath, 'oath')
    ],
    [
      '에하드의 계승 · 선대의 유지를 이어받는다',
      `계승 결말 · 다음 천 년의 감시자가 된다${hint('echad') ? ' — ' + hint('echad') : ''}`,
      () => ending(ENDING_TEXTS.echad, 'echad')
    ]
  ];
  for (const [label, sub, fn] of endings) {
    const b = storyChoiceButton(label, sub);
    b.onclick = fn;
    c.append(b);
  }
}
function attackPreview() {
  const derived = derivedStats();
  return {
    accuracy: Math.round(accuracyVs(combat.level)),
    critical: Math.round(criticalVs(combat.level, derived.critical)),
    evasion: Math.round(evasionVs(combat.level, derived.evasion)),
    edge: levelEdge(combat.level),
    damage: Math.max(1, Math.floor((3.5 + derived.attack - (combat.defense || 0)) * levelEdge(combat.level).dealt))
  };
}
/* ===== 전투 대치 일러스트 (생성 이미지 + CSS 모션, 로드 실패 시 fallback) =====
 * 몬스터 유형별로 미리 생성한 중세 다크 판타지 일러스트를 보여준다.
 * 이미지는 ./assets/combat/ 의 상대 경로만 사용하므로 file:// 더블클릭과 GitHub Pages에서 그대로 동작한다. */
const COMBAT_ART_DIR = './assets/combat/';
const COMBAT_ART_VER = '0.8.0';
/* 0.5.4 — 일러스트가 몬스터 단독 그림으로 바뀌어 브라우저 캐시를 우회한다.
 * 0.5.10 — 81종 JPEG에서 양피지 테두리를 걷어 내고 다시 저장해 캐시를 갱신한다.
 * 0.5.17 — 신규 33종 일러스트를 더하고(총 114종) 캐시를 갱신한다.
 * 0.6.4 — 0.5.29 신규 몬스터 14종의 전용 일러스트를 더하고(총 128종) 캐시를 갱신한다. */
/* 0.6.7 — 후반 몬스터 전용 그림. 파일이 실제로 있는 것만 쓰고, 없으면 정해 둔 기존 그림을 보여 준다. */
const LATE_ART_READY = new Set();
let lateArtProbed = false;
function lateArtRow(match) {
  return (window.CROWN_WORLD?.LATE_ROSTER || []).find(match);
}
function probeLateArt() {
  if (lateArtProbed) return;
  lateArtProbed = true;
  for (const row of window.CROWN_WORLD?.LATE_ROSTER || []) {
    const img = new Image();
    img.onload = () => LATE_ART_READY.add(row[6]);
    img.src = `${COMBAT_ART_DIR}${row[6]}?v=${COMBAT_ART_VER}`;
  }
}
function combatArtUrl(file) {
  if (/^late_/.test(file) && !LATE_ART_READY.has(file)) file = lateArtRow(r => r[6] === file)?.[7] || 'spirit.jpg';
  return `${COMBAT_ART_DIR}${file}?v=${COMBAT_ART_VER}`;
}
const COMBAT_ART_THEMES = {
  river: '세이룬 강변 평원',
  leaf: '은잎 달빛 수림',
  stone: '돌숨 철맥 산악',
  cave: '수상한 동굴',
  crypt: '잊힌 왕릉 석실'
};
// 일러스트 파일별 장면 설명(alt·fallback용) — 0.4.9에서 18종을 더해 총 32종
const COMBAT_ART_SCENES = {
  'beast.jpg': '달빛 아래 강가 평원에 홀로 선 굶주린 야수',
  'goblin_scout.jpg':
    '해 질 녘 숲길에서 낡은 단검과 가죽 차림의 고블린 정찰병·산적 무리',
  'goblin_orc.jpg': '횃불이 비치는 폐허 돌문 앞에서 고블린 무리와 오크 전사의 습격',
  'orc_gnoll.jpg':
    '무너진 석조 성채 앞에서 쇠도끼와 방패를 든 오크 전사와 놀 사냥꾼',
  'ogre_troll.jpg':
    '황혼의 산길에서 거대한 몽둥이를 든 오우거와 돌 도끼를 든 트롤',
  'gargoyle.jpg':
    '금지된 술식의 룬이 새겨진 폐예배당에서 석조 날개를 펼친 가고일',
  'wyvern_drake.jpg': '화산재가 날리는 협곡을 가르며 날아드는 중형 와이번·비룡',
  'rogue.jpg': '등불이 켜진 중세 골목에서 쌍단검을 든 두건 도적',
  'undead.jpg': '푸른 유령빛이 감도는 왕릉 석실에서 해골 기사',
  'demon_boss.jpg': '금이 간 봉인진 위에서 검은 불꽃의 대검을 든 유각 마족 군주',
  'dragon.jpg': '용암이 흐르는 화산 암봉에서 날개를 펼친 재비늘 고대 드래곤',
  'giant.jpg': '철맥 산길에서 거대한 몽둥이를 든 거인',
  'construct.jpg': '횃불이 흔들리는 동굴에서 금빛 룬 핵이 빛나는 돌 골렘',
  'spirit.jpg': '달빛 스며드는 은잎 숲에서 청록빛 정령',
  // 0.4.9 추가 18종
  'zombie.jpg': '푸른 촛불이 흔들리는 왕릉 석실에서 썩어 가는 살과 너덜한 옷을 걸친 좀비',
  'mummy.jpg': '먼지 쌓인 고대 석실의 부서진 석관에서 붕대를 끌며 걸어 나온 미라',
  'lich_wraith.jpg':
    '푸른 영혼불이 소용돌이치는 폐허 왕릉에서 왕관을 쓴 리치 망령',
  'vampire.jpg': '달빛 드는 고딕 성당에서 박쥐 떼를 거느린 검은 망토의 흡혈귀 귀족',
  'iron_golem.jpg':
    '푸른 횃불이 비치는 룬의 전당에서 금빛 핵과 푸른 룬이 빛나는 철갑 강철 골렘',
  'slime.jpg': '물방울 떨어지는 이끼 동굴에서 뼈를 품은 반투명 슬라임',
  'spider_insect.jpg': '거미줄이 늘어진 고대 동굴에서 이글거리는 눈과 독니를 드러낸 거대 거미',
  'snake_reptile.jpg': '황혼의 안개 늪에서 볏을 세우고 독니를 드러낸 거대 독사·바실리스크',
  'bear_boar.jpg': '안개 낀 검은 숲 공터에서 앞발을 든 거대 곰과 긴 엄니의 멧돼지',
  'bird_harpy.jpg': '해 질 녘 폐허 절벽 위에서 까마귀 떼를 거느리고 날아드는 발톱 달린 하피',
  'plant_monster.jpg': '포자가 감도는 어두운 늪 숲에서 이빨 달린 꽃머리와 덩굴을 휘두르는 식인 식물',
  'mimic.jpg': '금화가 흩어진 지하 금고에서 이빨과 혀를 드러내며 달려드는 미믹 보물상자',
  'tentacle_abyss.jpg': '안개 낀 늪 호수에서 거대 촉수를 솟구치는 심연 문어',
  'minotaur_cyclops.jpg':
    '횃불 드는 폐허 미궁에서 철퇴를 든 외눈 사이클롭스와 도끼를 든 미노타우로스',
  'hydra_chimera.jpg': '연기가 피어오르는 불모지 산길에서 머리 셋의 히드라·키메라',
  'fire_elemental.jpg': '용암이 번지는 화산 동굴에서 불꽃으로 몸을 이룬 불의 정령',
  'frost_elemental.jpg': '눈보라 휘몰아치는 얼음 산길에서 빙결로 몸을 이룬 서리 정령',
  'cultist_knight.jpg':
    '촛불 흔들리는 폐예배당에서 향로와 저주받은 대검을 든 가면의 이단 심문관·광신도 기사',
  // 0.5.0 추가 13종 — 고정 몬스터 로스터에 맞춘 정밀 유화풍 일러스트
  'wolf_hound.jpg': '안개 낀 황혼의 숲길에서 거대한 늑대와 웃는 하이에나 무리',
  'werewolf.jpg': '달빛 드는 숲 공터에서 찢어진 옷과 검은 털을 드러낸 거대 늑대인간',
  'imp.jpg': '횃불 흔들리는 폐허 회랑에서 불씨를 흩날리며 단검을 든 붉은 임프',
  'necromancer.jpg': '안개 낀 묘지 석실에서 푸른 영혼불 지팡이를 든 사제 복의 네크로맨서',
  'storm_elemental.jpg': '폭풍이 몰아치는 산등성이에서 번개로 몸을 이룬 폭풍 정령',
  'cerberus.jpg': '불씨 날리는 검은 협곡에서 사슬을 끊고 달려드는 머리 셋의 지옥견 케르베로스',
  'demon_lord.jpg': '용암이 흐르는 심연 옥좌 앞에서 불꽃 대검을 든 유각 대악마 군주',
  'black_dragon.jpg': '일식이 덮은 폐성 위로 날개를 펼친 흑요석 비늘의 블랙 드래곤',
  'white_dragon.jpg': '눈보라 휘몰아치는 얼어붙은 폐성당에서 서릿발을 뿜는 화이트 드래곤',
  'red_dragon.jpg': '불타는 전장 위로 날개를 펼친 진홍 비늘의 레드 드래곤',
  'gold_dragon.jpg': '잿빛 구름 사이 새벽빛이 드는 산 위 폐허에서 황금 비늘의 골드 드래곤',
  'death_dragon.jpg': '폐허 묘지 위로 영혼불이 타오르는 해골 날개의 데스 드래곤',
  'titan.jpg': '황혼의 산길에 우뚝 선 룬 새김 바위와 쇠의 거대 타이탄을',
  // 0.5.1 추가 36종 — 59종 전수 육안 검토 후 이름과 1:1로 맞춘 전용 일러스트
  'hungry_goblin.jpg': '해 질 녘 안개 숲길에서 헝클어진 누더기 차림의 굶주린 고블린',
  'dire_wolf.jpg': '달빛 내린 소나무 숲에서 이빨을 드러낸 거대한 회색 늑대',
  'wild_boar.jpg': '안개 낀 검은 숲 공터에서 긴 엄니를 세운 거대 멧돼지',
  'giant_bat.jpg': '달빛 드는 폐허 왕릉 회랑에서 떼 지어 내려오는 거대 박쥐 무리',
  'kobold.jpg': '횃불이 흔들리는 갱도 입구에서 창을 든 비늘 피부의 코볼트',
  'feral_dog.jpg': '황혼 안개 낀 시골 길에서 떼 지어 달려드는 사나운 들개 무리',
  'goblin_archer.jpg': '해 질 녘 숲길에서 녹슨 단궁을 당겨 조준하는 고블린 궁수',
  'cobra.jpg': '안개 낀 늪에서 목을 세우고 후드를 활짝 편 거대 코브라',
  'hyena.jpg': '황혼의 메마른 바위 평원에서 웃음소리처럼 이빨을 드러낸 하이에나 무리',
  'ghost.jpg': '푸른 달빛 드는 폐성당에서 창백한 영혼불로 떠도는 두건 쓴 유령',
  'bandit.jpg': '불탄 수레가 타오르는 숲길에서 피 묻은 도끼를 든 산적',
  'scorpion.jpg': '어둠의 바위 동굴에서 독침을 세운 거대 전갈',
  'orc_brute.jpg': '횃불 드는 폐성 문루에서 철퇴를 든 거대 오크 투사',
  'ghoul.jpg': '푸른 달빛 드는 묘지에서 갈고리 발톱을 뻗는 야윈 구울',
  'giant_venom_spider.jpg': '거미줄이 가득한 고대 동굴에서 초록 독을 흘리는 거대 독거미',
  'orc_warrior.jpg': '불타는 폐성 요새의 안뜰에서 뿔 투구와 전투 도끼를 든 오크 전사',
  'ghoul_warrior.jpg': '횃불 드는 왕릉 회랑에서 피 묻은 발톱을 휘두르는 구울 전사',
  'troll.jpg': '안개 낀 산길에서 돌 몽둥이를 든 초록 트롤',
  'ogre.jpg': '황혼의 협곡에서 거대한 나무 몽둥이를 든 살찐 오우거',
  'cyclops.jpg': '횃불 드는 폐허 미궁에서 외눈을 번뜩이는 철퇴 든 사이클롭스',
  'ice_golem.jpg': '눈보라 휘몰아치는 빙하 협곡에서 푸른 얼음 몸체의 아이스 골렘',
  'minotaur.jpg': '결투 도끼를 든 소머리 미노타우로스',
  'hellhound.jpg': '불씨 날리는 검은 협곡에서 사슬을 끊고 불꽃을 뿜는 머리 하나의 헬하운드',
  'basilisk.jpg': '안개 낀 늪에서 볏을 세운 거대 바실리스크',
  'griffin.jpg': '해 질 녘 절벽 폐허에서 날개를 펼친 독수리 머리 사자 몸의 그리핀',
  'banshee.jpg': '푸른 영혼불이 감도는 폐허 왕릉에서 비명을 지르는 밴시',
  'dullahan.jpg': '푸른 달빛 드는 묘지 길에서 검은 망령마를 몰고 머리를 든 듀라한',
  'succubus.jpg': '붉은 마기 드는 폐허 사원에서 박쥐 날개를 펼친 서큐버스',
  'manticore.jpg': '연기가 피어오르는 불모지 산길에서 전갈 꼬리를 세운 맨티코어',
  'doom_demon.jpg': '용암이 흐르는 심연에서 불꽃 대검을 든 거대한 파멸의 데몬',
  'chimera.jpg': '불타는 바위산에서 사자·염소·뱀 머리와 날개를 가진 키메라',
  'hydra.jpg': '안개 낀 늪에서 다섯 개의 목을 세운 거대 히드라',
  'death_knight.jpg': '달빛 드는 폐허 전장에서 흑갑마를 몰고 룬검을 든 데스나이트',
  'archdemon.jpg': '불길 드는 지하 대성당에서 검은 날개를 펼친 대악마',
  'balrog.jpg': '용암 협곡의 무너지는 다리 위에서 불꽃 채찍을 휘두르는 발록',
  'ancient_lich.jpg': '푸른 영혼불 드는 거대한 폐허 옥좌의 전당에서 왕관을 띄운 고대 리치',
  // 0.5.17 추가 33종 — 티어별 신규 몬스터 전용 유화풍 일러스트(몬스터 단독 · 960×540 · 테두리 없음)
  'swamp_toad.jpg': '안개 낀 늪 물가에서 불룩한 몸을 드러낸 이끼 낀 늪 두꺼비',
  'sand_lizard.jpg': '뼈가 반쯤 묻힌 붉은 모래언덕에서 가시 비늘을 세운 성난 모래 도마뱀',
  'giant_leech.jpg': '검은 늪 물속에서 이빨 달린 입을 벌리고 솟아오른 거대 거머리',
  'water_spider.jpg': '안개 낀 강가 갈대밭에서 공기 주머니를 등에 단 물가 물거미',
  'swamp_crocodile.jpg': '안개 낀 늪 수로에서 이빨을 드러내며 몸을 일으킨 굶주린 늪 악어',
  'drowned_ghoul.jpg': '검은 늪에서 물풀을 달고 기어 나오는 물에 불어난 늪지 익사자',
  'swamp_crab.jpg': '안개 낀 늪 가장자리에서 집게발을 치켜든 집게발 갑각 괴수',
  'mercenary.jpg': '연기 오르는 진창 숲길을 막아선 갑옷과 대검의 떠돌이 용병단장',
  'lizardman.jpg': '안개 낀 늪에 무릎까지 잠긴 비늘 피부의 리자드맨 창병',
  'shadow_panther.jpg': '어두운 안개 숲의 이끼 낀 고목 위를 노리는 검은 그림자 표범',
  'thorn_vine.jpg': '어두운 숲에서 가시 덩굴을 뻗으며 입을 벌린 가시덩굴 식인꽃',
  'frost_wolf.jpg': '눈보라 스민 설산 숲을 걷는 서리 서린 거대 늑대',
  'fire_salamander.jpg': '연기 가득한 화산 동굴 바위를 기는 용암 균열의 불도마뱀 살라만더',
  'river_angler.jpg': '안개 낀 강물 위로 이빨 달린 아가리를 벌린 큰입 강아귀',
  'sand_centipede.jpg': '붉은 사막 모래를 헤치고 몸을 감아 올린 거대 사막 지네',
  'sand_golem.jpg': '모래 폭풍 속 사막 유적에서 일어선 룬 빛나는 모래 골렘',
  'cursed_gargoyle.jpg': '달빛 아래 묘지 석실 지붕에 웅크린 저주받은 석조 가고일',
  'yeti.jpg': '눈보라 치는 설산 고개에 우뚝 선 흰 털투성이 설산 예티',
  'ash_spirit.jpg': '용암 균열 위로 불티와 재를 휘몰며 떠오른 재의 화염 정령',
  'bog_monster.jpg': '어두운 늪에서 이끼와 뿌리를 달고 일어서는 이끼 뒤덮인 늪 괴물',
  'rune_guardian.jpg': '횃불 드는 폐허 회랑에 선 푸른 룬 빛의 룬 수호자',
  'rock_giant.jpg': '안개 낀 바위산 고개를 내딛는 바위 덩어리 바위 거인',
  'magma_golem.jpg': '용암 강이 흐르는 화산 동굴의 검은 암석 용암 골렘',
  'frost_giant.jpg': '눈보라 휘몰아치는 얼음 산에서 도끼를 든 거대한 서리 거인',
  'sphinx.jpg': '모래 폭풍 속 부서진 사막 유적에 웅크린 날개 달린 사막의 스핑크스',
  'treant.jpg': '어두운 안개 숲에 우뚝 선 고목 나무정령',
  'fire_giant.jpg': '용암 황무지와 재구름 사이를 걷는 불타는 대검의 불꽃 거인',
  'blight_lord.jpg': '검은 늪에서 솟아오른 곰팡이와 뼈로 뒤덮인 부패한 늪의 군주',
  'storm_giant.jpg': '먹구름 치는 바위 언덕에 선 번개 창의 폭풍 거인',
  'frost_colossus.jpg': '눈보라 속 얼어붙은 산에 우뚝 선 얼음과 돌의 서리 거신',
  'ruin_golem.jpg': '무너진 유적 한가운데 선 사원 돌과 청동의 폐허의 룬 골렘',
  'forest_titan.jpg': '어두운 안개 숲을 내려다보는 거대한 고목의 고대 숲의 나무 거인',
  'scorpion_king.jpg': '황혼의 바위 사막 절벽에 군림하는 뼈 왕관의 모래의 스콜피온 왕',
  // 0.6.4 추가 14종 — 0.5.29 신규 몬스터(좀비·언데드 변종 6종 + 초반 몬스터 중·후반 변종 8종) 전용 유화풍 일러스트(단독 · 960×540 · 테두리 없음)
  'plague_zombie_warrior.jpg': '안개 낀 황혼의 묘지에서 녹슨 사슬 갑옷과 반투구를 걸친 역병 좀비 전사',
  'rotten_zombie_brute.jpg': '무너진 왕릉 석실에서 녹슨 쇠창살 몽둥이를 치켜든 부패한 좀비 거수',
  'drowned_zombie.jpg': '물에 잠긴 지하 석실에서 검은 물을 헤치며 손을 뻗는 물에 부푼 익사 좀비',
  'bone_zombie_knight.jpg': '무너진 왕릉 전당에서 갈비뼈가 갑옷에 얽힌 뿔 투구 좀비 기사가 녹슨 대검을 휘두르는 모습',
  'zombie_king.jpg': '왕좌 앞에서 녹슨 홀을 치켜든 왕관 쓴 썩은 살의 좀비 왕과 좀비 무리',
  'ash_zombie_leader.jpg': '재가 흩날리는 불탄 폐허에서 잿빛 갑옷과 너덜한 망토를 걸친 잿빛 좀비 무리장',
  'giant_plague_bat.jpg': '골격이 널린 어두운 동굴에서 종기 난 거대한 날개를 펼친 역병 박쥐',
  'blackwood_alpha_wolf.jpg': '달빛 드는 어두운 검은 숲에서 이끼 낀 고목 위에 선 검은 털의 늑대 우두머리',
  'iron_boar.jpg': '안개 낀 벌판 숲 가장자리에서 쇠판을 두른 몸으로 돌진하는 무쇠 멧돼지',
  'cavern_goblin_chief.jpg': '횃불 드는 갱도 동굴에서 뼈 목걸이와 철 어깨갑옷을 걸치고 외치는 고블린 대장',
  'venom_queen_spider.jpg': '거미줄과 알집이 가득한 동굴에서 뿔관을 세운 보랏빛 거미 여왕',
  'wild_dog_alpha.jpg': '무너진 돌담 옆 안개 낀 황혼의 길에서 무리를 거느린 들개 우두머리',
  'hyena_pack_leader.jpg': '뼈가 흩어진 황혼의 바위 평원에서 뼈 목걸이를 두른 하이에나 무리장',
  'swamp_croc_king.jpg': '안개 낀 늪 수로에서 뿔관 같은 등 돌기를 세운 거대한 늪 악어 왕'
};
// 몬스터 카테고리별 기본 일러스트(등급 규칙에 해당하지 않을 때)
const COMBAT_ART_BY_CATEGORY = {
  동물형: 'beast.jpg',
  식물형: 'beast.jpg',
  고블린형: 'goblin_orc.jpg',
  오크형: 'goblin_orc.jpg',
  인간형: 'rogue.jpg',
  언데드형: 'undead.jpg',
  악마형: 'demon_boss.jpg',
  용족: 'dragon.jpg',
  거인형: 'giant.jpg',
  구성체: 'construct.jpg',
  정령형: 'spirit.jpg',
  기타: 'spirit.jpg'
};
// 티어(등급) + 카테고리별 전투 일러스트 — 초반과 중후반·후반이 눈으로 확 구분되게 한다.
const COMBAT_ART_BY_TIER = {
  1: {
    동물형: 'beast.jpg',
    식물형: 'beast.jpg',
    고블린형: 'goblin_scout.jpg',
    인간형: 'goblin_scout.jpg',
    오크형: 'goblin_scout.jpg'
  },
  2: {
    동물형: 'beast.jpg',
    식물형: 'beast.jpg',
    고블린형: 'orc_gnoll.jpg',
    오크형: 'orc_gnoll.jpg',
    인간형: 'rogue.jpg',
    언데드형: 'undead.jpg',
    정령형: 'spirit.jpg',
    구성체: 'construct.jpg'
  },
  3: {
    동물형: 'beast.jpg',
    식물형: 'plant_monster.jpg',
    고블린형: 'orc_gnoll.jpg',
    오크형: 'orc_gnoll.jpg',
    인간형: 'rogue.jpg',
    언데드형: 'undead.jpg',
    악마형: 'demon_boss.jpg',
    용족: 'wyvern_drake.jpg',
    거인형: 'ogre_troll.jpg',
    구성체: 'construct.jpg',
    정령형: 'spirit.jpg'
  },
  4: {
    동물형: 'beast.jpg',
    식물형: 'plant_monster.jpg',
    고블린형: 'orc_gnoll.jpg',
    오크형: 'orc_gnoll.jpg',
    인간형: 'rogue.jpg',
    언데드형: 'undead.jpg',
    악마형: 'demon_boss.jpg',
    용족: 'dragon.jpg',
    거인형: 'giant.jpg',
    구성체: 'construct.jpg',
    정령형: 'spirit.jpg'
  }
};
/* 0.4.9 — 몬스터 이름(종) 기반 우선 매칭 규칙.
 * 같은 카테고리·티어라도 이름에 맞는 그림을 먼저 고른다(골렘≠가고일, 좀비≠해골 등).
 * 위에서부터 먼저 걸리는 규칙이 이기므로, 좁은 이름(강철 골렘·박쥐 귀족·악마견)을 넓은 이름보다 앞에 둔다.
 * 값이 함수면 tier를 받아 파일을 돌려준다. */
const COMBAT_ART_NAME_RULES = [
  // 0.6.4 — 0.5.29 신규 14종 전용 일러스트. 넓은 좀비·악어·박쥐·거미·늑대·들개·하이에나·멧돼지·고블린 규칙보다 먼저 걸리도록 맨 위에 둔다.
  [/역병 걸린 좀비 전사/, 'plague_zombie_warrior.jpg'],
  [/부패한 좀비 거수/, 'rotten_zombie_brute.jpg'],
  [/물에 부푼 익사 좀비/, 'drowned_zombie.jpg'],
  [/뼈를 감싼 좀비 기사/, 'bone_zombie_knight.jpg'],
  [/썩은 살의 좀비 왕/, 'zombie_king.jpg'],
  [/잿빛 좀비 무리장/, 'ash_zombie_leader.jpg'],
  [/거대한 역병 박쥐/, 'giant_plague_bat.jpg'],
  [/검은숲 늑대 우두머리/, 'blackwood_alpha_wolf.jpg'],
  [/무쇠 멧돼지/, 'iron_boar.jpg'],
  [/굴의 고블린 대장/, 'cavern_goblin_chief.jpg'],
  [/독의 여왕 거미/, 'venom_queen_spider.jpg'],
  [/초안의 들개 우두머리/, 'wild_dog_alpha.jpg'],
  [/하이에나 무리장/, 'hyena_pack_leader.jpg'],
  [/늪의 거대 악어 왕/, 'swamp_croc_king.jpg'],
  // 0.5.24 — 신규 후반 수하 12종: 로스터가 쓰지 않던 기존 유화풍 전투 일러스트 12장을 1:1로 매핑한다(신규 생성 0장 · 공유 0종).
  //   각 그림의 장면 설명(COMBAT_ART_SCENES)과 몬스터 이름이 맞는 것만 골랐다.
  [/잿빛 날개의 가고일/, 'gargoyle.jpg'],
  [/타락한 가면 심문관/, 'cultist_knight.jpg'],
  [/서리 수하 정령/, 'frost_elemental.jpg'],
  [/봉인 금고의 미믹/, 'mimic.jpg'],
  [/잿빛 잔해 골렘/, 'construct.jpg'],
  [/심연의 촉수 괴물/, 'tentacle_abyss.jpg'],
  [/은잎의 잊힌 정령/, 'spirit.jpg'],
  [/봉인을 삼킨 식인꽃/, 'plant_monster.jpg'],
  [/용교단의 암살자/, 'rogue.jpg'],
  [/잿빛 용암 거인/, 'giant.jpg'],
  [/심연의 그림자 야수/, 'beast.jpg'],
  [/봉인의 마족 후예/, 'demon_boss.jpg'],
  // 0.5.17 — 신규 33종 전용 일러스트. 기존의 넓은 규칙(악어·리자드맨·지네·물거미·늪 괴물·룬 수호자·가고일·거인·스핑크스·표범·늑대·용병·정령 등)보다 먼저 걸리도록 맨 위에 둔다.
  [/불룩한 늪 두꺼비/, 'swamp_toad.jpg'],
  [/성난 모래 도마뱀/, 'sand_lizard.jpg'],
  [/거대 거머리/, 'giant_leech.jpg'],
  [/물가 물거미/, 'water_spider.jpg'],
  [/굶주린 늪 악어/, 'swamp_crocodile.jpg'],
  [/늪지 익사자/, 'drowned_ghoul.jpg'],
  [/집게발 갑각 괴수/, 'swamp_crab.jpg'],
  [/떠돌이 용병단장/, 'mercenary.jpg'],
  [/리자드맨 창병/, 'lizardman.jpg'],
  [/그림자 표범/, 'shadow_panther.jpg'],
  [/가시덩굴 식인꽃/, 'thorn_vine.jpg'],
  [/서리 갈기 늑대/, 'frost_wolf.jpg'],
  [/불도마뱀 살라만더/, 'fire_salamander.jpg'],
  [/큰입 강아귀/, 'river_angler.jpg'],
  [/거대 사막 지네/, 'sand_centipede.jpg'],
  [/모래 골렘/, 'sand_golem.jpg'],
  [/저주받은 가고일/, 'cursed_gargoyle.jpg'],
  [/설산 예티/, 'yeti.jpg'],
  [/재의 화염 정령/, 'ash_spirit.jpg'],
  [/이끼 뒤덮인 늪 괴물/, 'bog_monster.jpg'],
  [/룬 수호자/, 'rune_guardian.jpg'],
  [/바위 거인/, 'rock_giant.jpg'],
  [/용암 골렘/, 'magma_golem.jpg'],
  [/서리 거인/, 'frost_giant.jpg'],
  [/사막의 스핑크스/, 'sphinx.jpg'],
  [/고목 나무정령/, 'treant.jpg'],
  [/불꽃 거인/, 'fire_giant.jpg'],
  [/부패한 늪의 군주/, 'blight_lord.jpg'],
  [/폭풍 거인/, 'storm_giant.jpg'],
  [/서리 거신/, 'frost_colossus.jpg'],
  [/폐허의 룬 골렘/, 'ruin_golem.jpg'],
  [/고대 숲의 나무 거인/, 'forest_titan.jpg'],
  [/모래의 스콜피온 왕/, 'scorpion_king.jpg'],
  // 0.5.1 — 59종 전수 육안 검토: 이름마다 실제 그림이 1:1로 맞도록 전용 일러스트(좁은 이름을 먼저)
  // 드래곤 5색 + 고대 드래곤
  [/데스 드래곤/, 'death_dragon.jpg'],
  [/블랙 드래곤/, 'black_dragon.jpg'],
  [/화이트 드래곤/, 'white_dragon.jpg'],
  [/레드 드래곤/, 'red_dragon.jpg'],
  [/골드 드래곤/, 'gold_dragon.jpg'],
  [/고대의? 드래곤|화염룡/, 'dragon.jpg'],
  // 악마 계열 — 머리 하나 헬하운드와 머리 셋 케르베로스, 발록·대악마·데몬 로드·서큐버스를 각각 구분
  [/케르베로스/, 'cerberus.jpg'],
  [/헬하운드|지옥견/, 'hellhound.jpg'],
  [/데몬 로드/, 'demon_lord.jpg'],
  [/파멸의 데몬/, 'doom_demon.jpg'],
  [/대악마/, 'archdemon.jpg'],
  [/발록/, 'balrog.jpg'],
  [/서큐버스/, 'succubus.jpg'],
  [/임프/, 'imp.jpg'],
  [/악마견|사냥개/, 'beast.jpg'],
  [/악마|마족|지옥 기사/, 'demon_lord.jpg'],
  [/늑대인간/, 'werewolf.jpg'],
  [/네크로맨서/, 'necromancer.jpg'],
  [/스톰 엘리멘탈|폭풍의|폭풍 정령|번개 정령/, 'storm_elemental.jpg'],
  [/파이어 엘리멘탈|불타는|불의 정령/, 'fire_elemental.jpg'],
  [/파멸의 골렘/, 'iron_golem.jpg'],
  [/아이스 골렘|얼음 골렘|얼어붙은/, 'ice_golem.jpg'],
  [/타이탄|영겁의/, 'titan.jpg'],
  // 언데드 — 듀라한·데스나이트·리치·밴시·유령·구울·좀비·미라·흡혈귀·해골을 각각 구분
  [/듀라한/, 'dullahan.jpg'],
  [/데스나이트/, 'death_knight.jpg'],
  [/심연의 고대 리치|고대 리치/, 'ancient_lich.jpg'],
  [/밴시/, 'banshee.jpg'],
  [/리치|망령|리퍼/, 'lich_wraith.jpg'],
  [/유령/, 'ghost.jpg'],
  [/구울 전사/, 'ghoul_warrior.jpg'],
  [/구울/, 'ghoul.jpg'],
  [/좀비|부패한 시체/, 'zombie.jpg'],
  [/미라/, 'mummy.jpg'],
  [/흡혈귀|뱀파이어|박쥐 귀족/, 'vampire.jpg'],
  [/해골|스켈레톤/, 'undead.jpg'],
  // 구성체 — 가고일(석조 날개) / 강철 골렘·룬 수호자(철갑) / 돌·진흙 골렘(construct) / 미믹
  [/가고일/, 'gargoyle.jpg'],
  [/강철 골렘|룬 수호자/, 'iron_golem.jpg'],
  [/골렘/, 'construct.jpg'],
  [/미믹/, 'mimic.jpg'],
  // 동물·벌레·파충류 — 종마다 전용 일러스트
  [/슬라임/, 'slime.jpg'],
  [/맹독의 거대 거미|거대 거미/, 'giant_venom_spider.jpg'],
  [/전갈/, 'scorpion.jpg'],
  [/거미|지네|벌레/, 'spider_insect.jpg'],
  [/코브라/, 'cobra.jpg'],
  [/바실리스크/, 'basilisk.jpg'],
  [/독사|악어|리자드맨/, 'snake_reptile.jpg'],
  [/멧돼지/, 'wild_boar.jpg'],
  [/(?:^|\s)곰(?:\s|$)/, 'bear_boar.jpg'],
  [/박쥐/, 'giant_bat.jpg'],
  [/그리핀/, 'griffin.jpg'],
  [/하피/, 'bird_harpy.jpg'],
  [/큰까마귀|콕카트리스|(?:^|\s)매(?:\s|$)/, 'bird_harpy.jpg'],
  [/만드라고라|식인 식물|들버섯|뿌리 정령/, 'plant_monster.jpg'],
  [/문어|늪 괴물|켈피/, 'tentacle_abyss.jpg'],
  [/사이클롭스/, 'cyclops.jpg'],
  [/미노타우로스/, 'minotaur.jpg'],
  [/히드라/, 'hydra.jpg'],
  [/키메라/, 'chimera.jpg'],
  [/맨티코어/, 'manticore.jpg'],
  [/스핑크스/, 'hydra_chimera.jpg'],
  [/불의 정령/, 'fire_elemental.jpg'],
  [/서리 정령/, 'frost_elemental.jpg'],
  // 인간형 — 광신도·수도사·심문관·용병·저주받은 기사는 가면 기사단
  [/광신도|검은 수도사|이단 심문관|용병|저주받은 기사/, 'cultist_knight.jpg'],
  // 용족
  [/와이번|비룡/, 'wyvern_drake.jpg'],
  // 거인형
  [/트롤/, 'troll.jpg'],
  [/오우거/, 'ogre.jpg'],
  [/거인/, 'giant.jpg'],
  // 고블린·오크 — 고블린 궁수·코볼트·오크 전사를 각각 구분
  [/고블린 궁수/, 'goblin_archer.jpg'],
  [/코볼트/, 'kobold.jpg'],
  [/고블린/, 'hungry_goblin.jpg'],
  [/오크 전사/, 'orc_warrior.jpg'],
  [/오크/, 'orc_brute.jpg'],
  [/놀|도깨비/, 'orc_gnoll.jpg'],
  [/정찰병/, 'goblin_scout.jpg'],
  // 인간형 — 산적·도적
  [/산적/, 'bandit.jpg'],
  [/도적|암살자|밀수꾼|소매치기|사티로스|켄타우로스/, 'rogue.jpg'],
  // 남은 정령·야생동물
  [/그림자정령|번개 정령|대지 정령|폭풍 정령|정령/, 'spirit.jpg'],
  [/들개/, 'feral_dog.jpg'],
  [/하이에나/, 'hyena.jpg'],
  [/늑대/, 'dire_wolf.jpg'],
  [/여우|살쾡이|표범|버그베어|뿔토끼|토끼/, 'beast.jpg']
];
// 모든 전투 일러스트 파일(81종) — 검증·문서용 목록
const COMBAT_ART_FILES = Object.keys(COMBAT_ART_SCENES);
/* 0.5.2 — 처음 화면에서 미리 불러오는 핵심 16종 = 실제 1티어 로스터 16종의 전용 일러스트.
 * 0.5.1까지는 로스터에서 쓰지 않는 구형 카테고리 기본 그림 14종을 프리로드해서, 정작 첫 전투에 나오는
 * 몬스터 그림은 전투가 열릴 때 지연 로드됐다. 나머지 43종은 그대로 전투 화면이 열릴 때 불러와 초기 로딩을 가볍게 둔다. */
const COMBAT_ART_PRELOAD_FILES = [
  'hungry_goblin.jpg',
  'dire_wolf.jpg',
  'wild_boar.jpg',
  'giant_bat.jpg',
  'kobold.jpg',
  'feral_dog.jpg',
  'spider_insect.jpg',
  'imp.jpg',
  'zombie.jpg',
  'goblin_archer.jpg',
  'undead.jpg',
  'cobra.jpg',
  'hyena.jpg',
  'ghost.jpg',
  'bandit.jpg',
  'scorpion.jpg'
];
function combatArtFor(enemy, category, tier, gradeLabel) {
  const text = `${enemy?.species || ''} ${enemy?.name || ''} ${enemy?.label || ''}`;
  // 최종 보스 나르벨은 마족 군주 일러스트
  if (enemy?.id === 'demon') return 'demon_boss.jpg';
  const late = lateArtRow(r => r[0] === enemy?.species || r[0] === enemy?.name);
  if (late) return late[6];
  // 1) 이름 기반 우선 매칭 — 몬스터 이름에 맞는 그림을 먼저 고른다
  for (const [pattern, file] of COMBAT_ART_NAME_RULES) {
    if (!pattern.test(text)) continue;
    return typeof file === 'function' ? file(tier) : file;
  }
  // 2) 이름 규칙에 걸리지 않은 적은 카테고리·티어 기본값으로
  const t = Number(tier) || 1;
  if (category === '악마형') return 'demon_boss.jpg';
  if (category === '용족') return t >= 4 ? 'dragon.jpg' : 'wyvern_drake.jpg';
  if (category === '구성체') return 'construct.jpg';
  if (category === '거인형') return t >= 4 ? 'giant.jpg' : 'ogre_troll.jpg';
  if (category === '언데드형') return 'undead.jpg';
  if (category === '고블린형' || category === '오크형') return t <= 1 ? 'goblin_scout.jpg' : 'orc_gnoll.jpg';
  if (category === '인간형') return t <= 1 ? 'goblin_scout.jpg' : 'rogue.jpg';
  if (category === '식물형') return 'plant_monster.jpg';
  if (category === '동물형') return 'beast.jpg';
  if (category === '정령형') return 'spirit.jpg';
  return COMBAT_ART_BY_CATEGORY[category] || COMBAT_ART_BY_CATEGORY['기타'];
}
/* 0.5.20 — 무기 17계열 표기. 생성 무기의 family(빌더 id)가 그대로 키다. sword·dao·hammer는 옛 이름 판별 호환용. */
const WEAPON_FAMILY_LABELS = {
  dagger: '단검',
  shortsword: '숏소드',
  longsword: '롱소드',
  greatsword: '대검',
  spear: '창',
  mace: '메이스',
  battlemace: '배틀메이스',
  scythe: '사이드',
  dualsword: '쌍검',
  bow: '활',
  warhammer: '워해머',
  axe: '도끼',
  poleaxe: '폴엑스',
  longbow: '장궁',
  crossbow: '석궁',
  staff: '지팡이',
  wand: '완드'
};
const WEAPON_STAGE_LABELS = { ...WEAPON_FAMILY_LABELS, sword: '검', dao: '도', hammer: '망치' };
const COMBAT_STAGE_ANIM_CLASSES = [
  'is-attack',
  'is-skill',
  'is-cast',
  'is-critical',
  'is-hit',
  'is-guard',
  'is-evade',
  'is-missed',
  'is-enemy-turn',
  'is-enemy-hit',
  'is-defeated'
];
let combatStageTimer = null,
  combatArtPreloaded = false,
  lastCombatAction = null,
  combatBusy = false,
  combatSequenceToken = 0,
  combatSequenceTimers = [],
  combatClassTimers = new Map(),
  combatHpHold = null,
  combatDiceTimer = null,
  combatDiceSettleTimer = null,
  combatDiceFlicker = null,
  combatHeroPoseTimer = null,
  combatHeroSheetTimers = [];
function combatEsc(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
  );
}
/* 0.5.20 — 무기 계열 판별: 생성 무기는 family(17계열) 그대로, 옛/특수 무기는 이름·분류 글자로 17계열 중 하나로 맞춘다.
 * (0.5.19까지는 scythe·warhammer·battlemace·poleaxe·dualsword·shortsword·longsword가 '검'으로 떨어져
 *  사이드(낫)를 들어도 전투 주인공 일러스트가 검으로 나오는 문제가 있었다.) */
function weaponFamilyOf(item) {
  if (!item) return 'longsword';
  if (item.family && WEAPON_FAMILY_LABELS[item.family]) return item.family;
  const text = `${item.name || ''} ${item.group || ''}`;
  if (/대검/.test(text)) return 'greatsword';
  if (/숏소드/.test(text)) return 'shortsword';
  if (/배틀메이스/.test(text)) return 'battlemace';
  if (/메이스|철퇴/.test(text)) return 'mace';
  if (/워해머|망치/.test(text)) return 'warhammer';
  if (/폴엑스/.test(text)) return 'poleaxe';
  if (/사이드|낫/.test(text)) return 'scythe';
  if (/쌍검|쌍날/.test(text)) return 'dualsword';
  if (/단검|비수/.test(text)) return 'dagger';
  if (/석궁/.test(text)) return 'crossbow';
  if (/장궁/.test(text)) return 'longbow';
  if (/활|궁/.test(text)) return 'bow';
  if (/도끼/.test(text)) return 'axe';
  if (/창/.test(text)) return 'spear';
  if (/지팡이/.test(text)) return 'staff';
  if (/완드/.test(text)) return 'wand';
  if (/검/.test(text)) return 'longsword';
  return 'longsword';
}
const HERO_WEAPON_ART_DIR = 'assets/combat/player/';
/* 0.9.9 — 3종족(human·elf·dwarf) × 15무기 = 45조합. 종족마다 자기 캐릭터 일러스트와 5프레임 시트를 쓴다.
 * 파일: player_{race}_{weapon}.jpg(대기) · player_{race}_{weapon}_atk.jpg(타격) · sheets/{race}_{weapon}_5f.jpg(5컷). */
const HERO_RACE_IDS = ['human', 'elf', 'dwarf'];
const HERO_WEAPON_ART_KEYS = [
  'sword', 'greatsword', 'spear', 'scythe', 'unarmed',
  'bow', 'crossbow', 'dagger', 'dualsword', 'wand', 'staff',
  'axe', 'poleaxe', 'mace', 'warhammer'
];
/* 0.5.20 — 무기 17계열 전부를 15무기 그림 키에 배정한다(숏소드·롱소드·검·도→sword · 배틀메이스→mace · 장궁→bow · 망치→warhammer). */
const HERO_WEAPON_ART_KEY_BY_FAMILY = {
  dagger: 'dagger',
  shortsword: 'sword',
  longsword: 'sword',
  greatsword: 'greatsword',
  spear: 'spear',
  mace: 'mace',
  battlemace: 'mace',
  scythe: 'scythe',
  dualsword: 'dualsword',
  bow: 'bow',
  warhammer: 'warhammer',
  axe: 'axe',
  poleaxe: 'poleaxe',
  longbow: 'bow',
  crossbow: 'crossbow',
  staff: 'staff',
  wand: 'wand',
  sword: 'sword',
  dao: 'sword',
  hammer: 'warhammer',
  unarmed: 'unarmed'
};
function heroRaceIdOf(race) {
  return DATA.races?.[race] && HERO_RACE_IDS.includes(race) ? race : 'human';
}
function heroWeaponKeyOf(family) {
  return HERO_WEAPON_ART_KEY_BY_FAMILY[family] || 'sword';
}
/* '{race}_{weapon}' 키 — 알 수 없는 종족은 human으로, 모르는 무기는 sword로 안전하게 떨어진다. */
function heroArtKey(race, family) {
  return `${heroRaceIdOf(race)}_${heroWeaponKeyOf(family)}`;
}
/* 0.6.1 — 5프레임 공격 시트: assets/combat/player/sheets/{race}_{weapon}_5f.jpg (가로 5컷, 컷마다 384×384 정사각).
 * 공격·스킬·주문 순간 대기 그림 대신 이 시트를 1→5컷으로 넘겨 재생하고, 시트가 없거나 로드에 실패하면 기존 _atk.jpg로 폴백한다. */
const HERO_WEAPON_SHEET_DIR = 'assets/combat/player/sheets/';
let heroPreloadedRace = '';
/* 컷이 바뀌는 간격(1→2 140ms · 2→3 100ms · 3→4 90ms · 4→5 120ms, 5컷을 180ms 보여 준 뒤 복귀 — 합 630ms) */
const HERO_SHEET_FRAME_MS = [140, 100, 90, 120, 180];
const HERO_SHEET_TOTAL_MS = HERO_SHEET_FRAME_MS.reduce((a, b) => a + b, 0);
const heroSheetStatus = new Map();
const heroSheetLoading = new Map();
function heroSheetUrl(key) {
  return `${HERO_WEAPON_SHEET_DIR}${key}_5f.jpg?v=${V43_APP_VERSION}`;
}
/* 'loaded' | 'loading' | 'error' — 한 번 실패한 시트는 다시 요청하지 않고 _atk.jpg 폴백을 쓴다. */
function ensureHeroSheet(url) {
  if (!url) return 'error';
  const known = heroSheetStatus.get(url);
  if (known === 'loaded' || known === 'error') return known;
  if (!heroSheetLoading.has(url)) {
    heroSheetStatus.set(url, 'loading');
    const img = new Image();
    img.onload = () => heroSheetStatus.set(url, img.naturalWidth > 0 && img.naturalHeight > 0 ? 'loaded' : 'error');
    img.onerror = () => heroSheetStatus.set(url, 'error');
    img.src = url;
    heroSheetLoading.set(url, img);
  }
  return heroSheetStatus.get(url) || 'loading';
}
/* 0.5.20 — 무기 종류별(17계열) 아이템 일러스트: assets/weapons/{계열}.jpg (480×640). */
const WEAPON_ART_DIR = 'assets/weapons/';
const WEAPON_ART_BY_FAMILY = {
  dagger: 'dagger.jpg',
  shortsword: 'shortsword.jpg',
  longsword: 'longsword.jpg',
  greatsword: 'greatsword.jpg',
  spear: 'spear.jpg',
  mace: 'mace.jpg',
  battlemace: 'battlemace.jpg',
  scythe: 'scythe.jpg',
  dualsword: 'dualsword.jpg',
  bow: 'bow.jpg',
  warhammer: 'warhammer.jpg',
  axe: 'axe.jpg',
  poleaxe: 'poleaxe.jpg',
  longbow: 'longbow.jpg',
  crossbow: 'crossbow.jpg',
  staff: 'staff.jpg',
  wand: 'wand.jpg'
};
function weaponArtUrl(item) {
  const family = weaponFamilyOf(item);
  return `${WEAPON_ART_DIR}${WEAPON_ART_BY_FAMILY[family] || 'longsword.jpg'}?v=${V43_APP_VERSION}`;
}
/* ===== 0.5.27 — 영웅(4등급)·전설(5등급) 이상 무기를 감싸는 붉은 번개(lightning.js) =====
 * 무기 등급이 4·5인 무기만 대상이다(1~3등급 무기·방어구·기타 아이템은 캔버스 자체를 만들지 않는다).
 * 실제 자연 분기형 번개 그리기·애니메이션은 lightning.js의 CrownLightning이 맡고, 여기서는 무기별
 * 스파인에 맞는 data 속성(종류·등급)을 단 캔버스 조각만 돌려준다. */
const WEAPON_GRADE_LABEL_NUM = { 일반: 1, 고급: 2, 희귀: 3, 영웅: 4, 전설: 5, 신화: 6 };
function weaponLightningGrade(item) {
  if (!item) return 0;
  const isWeapon = item.slot === 'weapon' || WEAPON_ART_GROUPS.includes(item.group);
  if (!isWeapon) return 0;
  let g = Number(item.grade) || 0;
  if (!g && item.gradeLabel) g = WEAPON_GRADE_LABEL_NUM[item.gradeLabel] || 0;
  return g >= 4 ? Math.min(5, Math.round(g)) : 0;
}
function lightningCanvasHtml(kind, family, grade) {
  if (!(grade >= 4)) return '';
  const cls = kind === 'hero' ? 'hero-lightning' : 'weapon-lightning';
  return `<canvas class="${cls}" data-lightning="${kind}" data-family="${combatEsc(family)}" data-grade="${grade}" aria-hidden="true"></canvas>`;
}
function crownLightningAttach(root) {
  try {
    if (window.CrownLightning && typeof window.CrownLightning.attach === 'function') window.CrownLightning.attach(root);
  } catch (error) {}
}
/* 0.5.23 — 모든 아이템 일러스트 매핑: 무기 17계열(0.5.20)에 이어 방어구·회복제·전리품·잡화·재료·퀘스트·탐험품까지
 * 583종 전부가 자기 그림을 갖는다(방어구 40장 · 회복제 31장 · 전리품 30장 · 잡화/재료/퀘스트 17장 신규, 모두 480×640).
 *  - 방어구 40종: 세트 등급(1~5)이 있으면 assets/armor/{부위}-g{등급}.jpg(5세트×5부위=25장),
 *    옛/특수 방어구 15종은 assets/armor/{id}.jpg.
 *  - 회복제 111종: 등급 띠 5개 단위(hp-potion-00~49 → hp-0~9 · mp-potion-00~49 → mp-0~9, 20장),
 *    기본·크기별 회복제(hpPotion·hpSmall~hpHuge·healingDraught·mpPotion~mpHuge, 11장)는 assets/potions/{id}.jpg.
 *  - 전리품 320종: 이름 끝의 부위(발톱·심장 조각·비늘 등 30종) → assets/loot/{부위키}.jpg.
 *  - 잡화·재료·퀘스트·탐험품 17종: assets/items/{id}.jpg. */
const ARMOR_ART_DIR = 'assets/armor/';
const POTION_ART_DIR = 'assets/potions/';
const LOOT_ART_DIR = 'assets/loot/';
const ITEM_ART_DIR = 'assets/items/';
const ARMOR_ART_SLOTS = ['helmet', 'armor', 'gloves', 'boots', 'shield'];
const ARMOR_ART_IDS = new Set([
  'leatherCap', 'ironCoif', 'rangerHood', 'runeHelm',
  'leatherArmor', 'ringMail', 'rangerCoat', 'dwarvenPlate',
  'leatherGloves', 'rangerGloves', 'ironGauntlets',
  'oakShield', 'roundShield', 'runeShield', 'boots'
]);
const POTION_ART_IDS = new Set([
  'hpPotion', 'hpSmall', 'hpMedium', 'hpLarge', 'hpHuge', 'healingDraught',
  'mpPotion', 'mpSmall', 'mpMedium', 'mpLarge', 'mpHuge'
]);
const ITEM_ART_IDS = new Set([
  'hareHide', 'wolfFang', 'goblinPouch', 'orcShoulder', 'dragonScale', 'bandage', 'wildHerbs',
  'demonShard', 'compass', 'starFragment', 'starScribble', 'goblinMark', 'villageCharm', 'starPact',
  'sealedRune', 'brokenRune', 'forestShard'
]);
/* 전리품 이름 끝의 부위 → 그림 파일 키. 긴 부위 이름부터 검사한다(예: '녹슨 비수 조각'이 '조각'보다 먼저). */
const LOOT_ART_PARTS = [
  ['계약 문서 조각', 'contract_scrap'],
  ['녹슨 비수 조각', 'rusty_dagger'],
  ['전투 문신 천', 'war_tattoo_cloth'],
  ['영혼석 파편', 'soul_stone'],
  ['전리품 주머니', 'loot_pouch'],
  ['심장 조각', 'heart_piece'],
  ['유황 결정', 'sulfur_crystal'],
  ['수의 조각', 'shroud_scrap'],
  ['금속 파편', 'metal_scrap'],
  ['가죽 조각', 'leather_scrap'],
  ['문장 조각', 'crest_scrap'],
  ['관절석', 'joint_stone'],
  ['낡은 주머니', 'old_pouch'],
  ['뼛가루', 'bone_dust'],
  ['송곳니', 'fang'],
  ['어금니', 'molar'],
  ['귀걸이', 'earring'],
  ['소지품', 'belongings'],
  ['가죽', 'hide'],
  ['발톱', 'claw'],
  ['힘줄', 'sinew'],
  ['비늘', 'scale'],
  ['결정', 'crystal'],
  ['정수', 'essence'],
  ['뿌리', 'root'],
  ['포자', 'spore'],
  ['가시', 'thorn'],
  ['핵', 'core'],
  ['뼈', 'bone'],
  ['뿔', 'horn'],
  ['룬 조각', 'rune_shard']
];
const WEAPON_ART_GROUPS = ['무기', '검', '도', '창', '도끼', '대검', '활', '단검', '지팡이', '완드', '롱소드', '숏소드', '메이스', '배틀메이스', '사이드', '쌍검', '워해머', '폴엑스', '장궁', '석궁'];
function armorArtUrl(item, id) {
  const key =
    item && ARMOR_ART_IDS.has(id)
      ? id
      : `${ARMOR_ART_SLOTS.includes(item?.slot) ? item.slot : 'armor'}-g${Math.min(5, Math.max(1, Number(item?.grade) || 1))}`;
  return `${ARMOR_ART_DIR}${key}.jpg?v=${V43_APP_VERSION}`;
}
function potionArtUrl(item, id) {
  const m = /^(hp|mp)-potion-(\d+)$/.exec(String(id || ''));
  if (m) return `${POTION_ART_DIR}${m[1]}-${Math.min(9, Math.floor(Number(m[2]) / 5))}.jpg?v=${V43_APP_VERSION}`;
  const key = POTION_ART_IDS.has(id) ? id : item?.heal?.hp ? 'hpPotion' : 'mpPotion';
  return `${POTION_ART_DIR}${key}.jpg?v=${V43_APP_VERSION}`;
}
function lootArtUrl(item) {
  const name = String(item?.name || '');
  const hit = LOOT_ART_PARTS.find(([part]) => name === part || name.endsWith(' ' + part));
  return `${LOOT_ART_DIR}${hit ? hit[1] : 'fang'}.jpg?v=${V43_APP_VERSION}`;
}
function itemIdOf(ref, item) {
  if (item?.id) return item.id;
  if (typeof ref === 'string' && ref) return DATA.items[ref] ? ref : ITEM_BY_NAME[ref]?.id || '';
  return '';
}
function itemArtUrl(item, id) {
  if (!item) return '';
  const key = itemIdOf(id || item.id, item);
  if (item.slot === 'weapon' || WEAPON_ART_GROUPS.includes(item.group)) return weaponArtUrl(item);
  if (ARMOR_ART_SLOTS.includes(item.slot)) return armorArtUrl(item, key);
  if (item.heal) return potionArtUrl(item, key);
  if (item.group === '전리품' || /^loot-/.test(key)) return lootArtUrl(item);
  /* 0.5.29 — 특산품·구간 한정 재료는 기존 잡화 그림(artKey)을 재사용한다. */
  if (item.artKey && ITEM_ART_IDS.has(item.artKey)) return `${ITEM_ART_DIR}${item.artKey}.jpg?v=${V43_APP_VERSION}`;
  if (ITEM_ART_IDS.has(key)) return `${ITEM_ART_DIR}${key}.jpg?v=${V43_APP_VERSION}`;
  return '';
}
/* 0.5.21 — 영웅 이상 무기의 붉은 전기 아크 표시를 제거했다. */
const COMBAT_HIT_IMAGES = {
  slash: 'assets/fx/hit_slash.webp',
  claw: 'assets/fx/hit_claw.webp',
  magic: 'assets/fx/hit_magic.webp',
  crit: 'assets/fx/hit_crit.webp'
};
function heroStageProfile() {
  const race = heroRaceIdOf(game?.race);
  const weapon = equippedItem('weapon'),
    shield = equippedItem('shield'),
    armor = equippedItem('armor'),
    helmet = equippedItem('helmet'),
    hasWeapon = Boolean(weapon),
    family = hasWeapon ? weaponFamilyOf(weapon) : 'unarmed',
    /* 0.9.9 — 종족+무기 조합 키 {race}_{weapon}. 다른 종족 무기를 들어도 자기 종족 캐릭터가 나온다. */
    artKey = heroArtKey(race, family),
    weaponArtFile = `player_${artKey}.jpg`;
  return {
    race,
    raceName: DATA.races?.[race]?.name || '여행자',
    family,
    weaponLabel: hasWeapon ? WEAPON_STAGE_LABELS[family] || '무기' : '맨손',
    /* 0.5.16(#2132) — 단검 주인공 일러스트(팔 3개 수정) 교체를 라이브에 바로 반영한다. */
    weaponArt: `${HERO_WEAPON_ART_DIR}${weaponArtFile}?v=${V43_APP_VERSION}`,
    weaponArtKey: weaponArtFile.replace('.jpg', ''),
    /* 0.5.29 — 같은 무기·같은 손·같은 방향의 공격 포즈 한 쌍(player_{race}_{weapon}_atk.jpg) */
    attackArt: `${HERO_WEAPON_ART_DIR}${weaponArtFile.replace('.jpg', '_atk.jpg')}?v=${V43_APP_VERSION}`,
    attackArtKey: weaponArtFile.replace('.jpg', '_atk'),
    /* 0.6.1 — 같은 무기의 5프레임 공격 시트(대기 그림과 같은 키) */
    attackSheetKey: artKey,
    attackSheet: heroSheetUrl(artKey),
    /* 0.5.20 — 무기 종류별 아이템 일러스트 (0.5.21 — 붉은 전기 이펙트 제거) */
    weaponIcon: hasWeapon ? weaponArtUrl(weapon) : '',
    /* 0.5.27 — 영웅(4)·전설(5) 이상 무기일 때만 주인공 일러스트·무기 칩에 번개를 두른다. */
    lightningGrade: hasWeapon ? weaponLightningGrade(weapon) : 0,
    shield: !!shield,
    heavyArmor: armor?.armorClass === '중갑',
    heavyHelmet: helmet?.armorClass === '중갑'
  };
}
function guessEnemyCategory(enemy) {
  if (!enemy) return '기타';
  if (enemy.category) return enemy.category;
  if (enemy.ecology) return enemy.ecology;
  const text = `${enemy.id || ''} ${enemy.species || ''} ${enemy.name || ''} ${enemy.label || ''}`;
  if (enemy.id === 'caveBoss') return /망령|왕릉|해골|기사/.test(text) ? '언데드형' : '구성체';
  if (enemy.id === 'demon' || /나르벨|마족|악마|임프|서큐버스|지옥/.test(text)) return '악마형';
  if (enemy.id === 'dragon' || /와이번|드래곤|비룡|그리핀|바실리스크|용(?!병)|룡|히드라|만티코어|키메라|스핑크스/.test(text))
    return '용족';
  if (enemy.id === 'orc' || /오크/.test(text)) return '오크형';
  if (enemy.id === 'goblin' || /고블린|코볼트|놀|도깨비/.test(text)) return '고블린형';
  if (enemy.id === 'hare' || enemy.id === 'wolf' || /토끼|늑대|동물|멧돼지|곰|여우|거미|박쥐|전갈|들개|표범|슬라임|문어/.test(text))
    return '동물형';
  if (/만드라고라|식인 식물|버섯/.test(text)) return '식물형';
  if (/언데드|망령|해골|구울|유령|좀비|리치|미라|듀라한/.test(text)) return '언데드형';
  if (/정령/.test(text)) return '정령형';
  if (/골렘|가고일|구성체|파수자|룬 수호자/.test(text)) return '구성체';
  if (/거인|오우거|트롤|사이클롭스|미노타우로스/.test(text)) return '거인형';
  if (/도적|산적|인간|용병|광신도|소매치기|암살자|밀수꾼/.test(text)) return '인간형';
  return '기타';
}
function enemyStageProfile(enemy) {
  const name = enemy?.name || '괴물',
    label = enemy?.label || '',
    category = guessEnemyCategory(enemy),
    tier = monsterTierOf(enemy),
    gradeLabel = monsterGradeLabelOf(enemy),
    gradeKey = MONSTER_GRADE_KEYS[gradeLabel] || 'normal',
    /* 0.5.18 — 보스 판정은 등급 '보스'와 같은 기준(monsterGradeLabelOf) 하나만 쓴다. */
    isBoss = gradeLabel === '보스',
    isRare = !!enemy?.isRare,
    /* 0.5.17(#2201) — 전투 시작 때 확정해 둔 일러스트(enemy.artFile / combat.lockedArtFile)가 있으면 그것을 그대로 쓴다.
     * 턴이 지나거나 무리 개체가 쓰러져도 그림이 다시 계산되어 바뀌지 않는다. */
    artFile = enemy?.artFile || enemy?.lockedArtFile || combatArtFor(enemy, category, tier, gradeLabel);
  return {
    category,
    name,
    tier,
    gradeLabel,
    gradeKey,
    isBoss,
    isRare,
    art: { file: artFile, scene: COMBAT_ART_SCENES[artFile] || (/^late_/.test(artFile) ? `${enemy?.name || '괴물'}이 앞을 막아선다` : '') || COMBAT_ART_SCENES['spirit.jpg'] }
  };
}
function combatBackdropKey() {
  const dungeon = game?.campaign?.dungeon;
  if (dungeon) return window.CROWN_DUNGEONS.typeInfo(dungeon).base;
  if (combat?.id === 'demon' || game?.node === 'finale' || String(game?.node || '').startsWith('ending'))
    return 'crypt';
  const raceKingdom = { human: 'river', elf: 'leaf', dwarf: 'stone' }[game?.race] || 'river';
  return game?.campaign?.kingdom || raceKingdom;
}
function combatStageSignature(enemies) {
  const hero = heroStageProfile(),
    parts = [combatBackdropKey(), hero.race, hero.family, hero.weaponArt, hero.shield ? 1 : 0, hero.lightningGrade];
  for (const enemy of enemies) {
    const prof = enemyStageProfile(enemy);
    parts.push(
      [
        enemy.id || enemy.name || '',
        prof.category,
        prof.name,
        prof.tier,
        prof.gradeLabel,
        prof.art.file,
        prof.isBoss ? 1 : 0,
        prof.isRare ? 1 : 0
        /* 0.5.17(#2201) — 생존 여부(hp>0)는 서명에서 뺐다. 처치 순간 서명이 바뀌며 무대 DOM을 다시 그리면
         * 같은 그림이라도 <img>가 새로 만들어져 깜빡이므로, 서명은 전투 시작 시점 값으로 고정한다. */
      ].join('~')
    );
  }
  return parts.join('#');
}
function buildCombatStage(enemies) {
  const hero = heroStageProfile(),
    /* 0.5.17(#2201) — 무리 전투에서도 전투 시작 때의 대표 개체(combat.pack[0])를 계속 몬스터 일러스트의 주인으로 쓴다. */
    main = combat?.pack?.length ? combat.pack[0] : enemies[0] || combat,
    prof = enemyStageProfile(main),
    art = prof.art,
    backdropLabel = COMBAT_ART_THEMES[combatBackdropKey()] || COMBAT_ART_THEMES.river,
    heroName = game?.name || '여행자',
    isPack = Boolean(combat?.pack) || enemies.length > 1,
    packTitle = combat?.packName || pluralMonsterName(prof.name),
    enemyTitle = isPack ? packTitle : prof.name,
    heroTag = `${heroName} · ${hero.raceName} · ${hero.weaponLabel}${hero.shield ? ' · 방패' : ''}`,
    /* 0.5.20 — 전투 무기 슬롯: 착용 무기의 종류별 일러스트. */
    heroChip = hero.weaponIcon
      ? `<span class="stage-weapon-chip"><img class="stage-weapon-art" src="${hero.weaponIcon}" alt="" aria-hidden="true" draggable="false" decoding="async" />${lightningCanvasHtml('weapon', hero.family, hero.lightningGrade)}</span>`
      : '',
    /* 0.5.27 — 영웅 이상 무기: 주인공 일러스트를 감싸는 번개 캔버스(무대 기준 --hero-* 좌표에 겹침). */
    heroLightning = lightningCanvasHtml('hero', hero.family, hero.lightningGrade),
    enemyTag = isPack ? `${enemyTitle} · 무리 ${enemies.length}` : enemyTitle,
    alt = `${art.scene}. ${hero.raceName} ${josa(heroName, '이/가')} ${enemyTitle}${isPack ? ' 무리' : ''}와 겨루는 장면. 배경: ${backdropLabel}.`,
    src = combatArtUrl(art.file),
    backdropKey = (() => {
      try {
        return v43SceneForState();
      } catch (error) {
        return 'hero_ruins';
      }
    })(),
    backdropSrc = `${V43_SCENES[backdropKey] || V43_SCENES.hero_ruins}?v=${V43_APP_VERSION}`,
    /* 0.5.28 — 고대 서적·양피지 UI: 주인공 액자와 몬스터 액자는 바깥 크기가 정확히 같다(같은 4:3 상자).
     * 안쪽은 object-fit: contain으로 원래 비율을 지키고, 남는 여백은 같은 그림을 블러 처리한 .fighter-bg로 채운다. */
    html =
      `<div class="combat-stage-backdrop" style="background-image:url('${backdropSrc}')" aria-hidden="true"></div>` +
      `<div class="combat-arena">` +
      `<div class="combat-fighter fighter-hero" data-side="hero">` +
      `<div class="fighter-bg" style="background-image:url('${hero.weaponArt}')" aria-hidden="true"></div>` +
      `<img class="combat-hero-art" src="${hero.weaponArt}" alt="" aria-hidden="true" draggable="false" decoding="async" data-weapon="${combatEsc(hero.weaponArtKey)}" />` +
      `<div class="combat-hero-sheet" aria-hidden="true" data-state="idle" data-frame="0" data-frames="5"><i class="combat-hero-sheet-sprite"></i></div>` +
      heroLightning +
      `<span class="fighter-aura" aria-hidden="true"></span>` +
      `</div>` +
      `<div class="combat-center" aria-hidden="true"><span class="combat-center-crest">⚔</span></div>` +
      `<div class="combat-fighter fighter-enemy danger-${monsterGradeKeyOf(main)}" data-side="enemy">` +
      `<div class="fighter-bg" style="background-image:url('${src}')" aria-hidden="true"></div>` +
      `<img class="combat-stage-art" src="${src}" alt="${combatEsc(alt)}" draggable="false" decoding="async" />` +
      `<span class="fighter-aura" aria-hidden="true"></span>` +
      `</div>` +
      `</div>` +
      `<div class="combat-stage-arrows" aria-hidden="true"></div>` +
      `<div class="combat-stage-fx" aria-hidden="true"><span class="fx-shield"></span><span class="fx-shatter"></span></div>` +
      `<div class="combat-stage-hits" aria-hidden="true"></div>` +
      `<div class="combat-stage-floaters" aria-hidden="true"></div>` +
      `<div class="combat-stage-tags"><span class="stage-tag stage-tag-hero">${heroChip}${combatEsc(heroTag)}</span><span class="stage-tag stage-tag-enemy"><span class="stage-tag-copy">${combatEsc(enemyTag)}</span></span></div>` +
      `<div class="combat-stage-fallback" aria-hidden="true"><span class="fallback-crest">⚔</span><strong>${combatEsc(enemyTitle)}</strong><small>${combatEsc(prof.category)} · ${combatEsc(backdropLabel)}</small></div>`;
  return {
    html,
    file: art.file,
    isBoss: prof.isBoss,
    isRare: prof.isRare,
    tier: prof.tier,
    gradeLabel: prof.gradeLabel,
    ariaLabel: `${josa(heroName, '와/과')} ${enemyTitle}의 전투 장면`,
    alt
  };
}
/* 번개 캔버스를 주인공 그림 전체(카드 밖으로 잘린 부분 포함)에 정확히 겹친다. 넘치는 부분은 액자가 잘라 낸다. */
function placeHeroLightning() {
  const stage = document.querySelector('#combat-stage'),
    img = stage ? stage.querySelector('.combat-hero-art') : null;
  if (!img || !img.offsetWidth || typeof getComputedStyle !== 'function') return;
  /* 그림이 실제로 그려진 네모를 구해 5프레임 시트와 번개를 똑같은 자리·크기로 겹친다. */
  const css = getComputedStyle(img),
    nw = img.naturalWidth || 1,
    nh = img.naturalHeight || 1,
    fit = css.objectFit === 'cover' ? Math.max : Math.min,
    scale = fit(img.offsetWidth / nw, img.offsetHeight / nh),
    at = css.objectPosition.split(' ').map(v => (parseFloat(v) || 0) / 100),
    w = nw * scale,
    h = nh * scale,
    sheet = stage.querySelector('.combat-hero-sheet'),
    box = {
      left: `${(img.offsetLeft + (img.offsetWidth - w) * at[0]).toFixed(1)}px`,
      top: `${(img.offsetTop + (img.offsetHeight - h) * at[1]).toFixed(1)}px`,
      width: `${w.toFixed(1)}px`,
      height: `${h.toFixed(1)}px`
    };
  const sprite = sheet ? sheet.querySelector('.combat-hero-sheet-sprite') : null,
    canvas = stage.querySelector('.hero-lightning');
  if (sprite) Object.assign(sprite.style, box);
  if (!canvas) return;
  Object.assign(canvas.style, box);
  canvas.dataset.pose = stage.classList.contains('is-sheet-play') ? sheet.dataset.frame : img.dataset.pose === 'attack' ? 'attack' : 'idle';
}
function updateCombatStageArtBox() {
  /* object-fit: contain으로 그려지는 실제 그림 영역을 CSS 변수로 넘겨 이펙트·숫자를 그림 안에 맞춘다.
   * 0.5.3 — 주인공(왼쪽 슬롯)과 몬스터(오른쪽 슬롯)의 그림 영역을 따로 계산해 겹치지 않게 배치한다. */
  const stage = $('#combat-stage');
  if (!stage) return;
  const sw = stage.clientWidth,
    sh = stage.clientHeight;
  if (!sw || !sh) return;
  const stageRect = stage.getBoundingClientRect ? stage.getBoundingClientRect() : null;
  const measure = (sel, prefix, fallback, naturalFallback) => {
    const img = stage.querySelector(sel);
    const box = img && img.getBoundingClientRect ? img.getBoundingClientRect() : null;
    let left, top, width, height;
    if (box && box.width > 0 && box.height > 0 && stageRect) {
      left = box.left - stageRect.left;
      top = box.top - stageRect.top;
      width = box.width;
      height = box.height;
    } else {
      left = sw * fallback[0];
      top = sh * fallback[1];
      width = sw * fallback[2];
      height = sh * fallback[3];
    }
    const nw = img?.naturalWidth || naturalFallback[0],
      nh = img?.naturalHeight || naturalFallback[1];
    let dw = width,
      dh = height;
    if (width / height > nw / nh) dw = (height * nw) / nh;
    else dh = (width * nh) / nw;
    const boxLeft = left,
      boxWidth = width;
    left += (width - dw) / 2;
    top += (height - dh) / 2;
    stage.style.setProperty(`--${prefix}-l`, (left / sw).toFixed(4));
    stage.style.setProperty(`--${prefix}-t`, (top / sh).toFixed(4));
    stage.style.setProperty(`--${prefix}-w`, (dw / sw).toFixed(4));
    stage.style.setProperty(`--${prefix}-h`, (dh / sh).toFixed(4));
    return { left: boxLeft, width: boxWidth, dw, dh };
  };
  const artBox = measure('.combat-stage-art', 'art', [0.42, 0, 0.56, 1], [16, 9]);
  const heroBox = measure('.combat-hero-art', 'hero', [0.02, 0, 0.36, 1], [1, 1]);
  placeHeroLightning();
  /* 0.5.33 — 생명력 바는 그림(object-fit 영역)이 아니라 좌우 액자(.combat-fighter)의 바깥 좌우 축·폭에 맞춘다. */
  const frameBox = (sel, fallback) => {
    const el = stage.querySelector(sel);
    const box = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (box && box.width > 0 && stageRect) return { left: box.left - stageRect.left, width: box.width };
    return { left: sw * fallback[0], width: sw * fallback[1] };
  };
  syncEnemyMeterBox(frameBox('.fighter-enemy', [0.58, 0.42]), stageRect);
  syncHeroMeterBox(frameBox('.fighter-hero', [0, 0.42]), stageRect);
}
/* 0.5.12 — 몬스터 생명력 표기(적 이름·수치·체력 바·상태 칩)를 몬스터 일러스트(.combat-stage-art)의
   실제 가로 위치·너비에 맞춘다. 무대(#combat-stage)와 전투 스트립(#combat-strip)은 같은 중앙 컬럼이라
   무대 기준 좌표를 스트립 기준으로 그대로 옮기면 된다. */
function syncEnemyMeterBox(artBox, stageRect) {
  const strip = $('#combat-strip');
  if (!strip) return;
  if (!strip.querySelector('.combat-health-row') || !artBox || !stageRect) {
    strip.style.removeProperty('--enemy-hp-x');
    strip.style.removeProperty('--enemy-hp-w');
    return;
  }
  const stripRect = strip.getBoundingClientRect();
  if (!stripRect.width) return;
  let x = stageRect.left + artBox.left - stripRect.left;
  let w = artBox.width;
  x = Math.max(0, Math.min(x, stripRect.width - 120));
  w = Math.min(w, stripRect.width - x);
  if (w < 120) {
    w = Math.min(120, stripRect.width);
    x = Math.max(0, Math.min(x, stripRect.width - w));
  }
  strip.style.setProperty('--enemy-hp-x', `${x.toFixed(1)}px`);
  strip.style.setProperty('--enemy-hp-w', `${w.toFixed(1)}px`);
}
/* 0.5.13 — 주인공 생명력·마력 게이지 박스도 전투 중에만 #combat-strip 안에서
   주인공 일러스트(.combat-hero-art)의 실제 가로 위치·너비에 맞춘다. 몬스터 체력 표기
   (--enemy-hp-x/--enemy-hp-w)와 같은 행에 나란히 놓이며, 오른쪽 몬스터 박스와 겹치지 않게
   오른쪽 경계를 지킨다. */
function syncHeroMeterBox(heroBox, stageRect) {
  const strip = $('#combat-strip');
  if (!strip) return;
  if (!strip.querySelector('.combat-player-vitals') || !heroBox || !stageRect) {
    strip.style.removeProperty('--hero-hp-x');
    strip.style.removeProperty('--hero-hp-w');
    return;
  }
  const stripRect = strip.getBoundingClientRect();
  if (!stripRect.width) return;
  let x = Math.max(0, stageRect.left + heroBox.left - stripRect.left);
  let w = heroBox.width;
  const minW = Math.min(110, stripRect.width);
  x = Math.min(x, Math.max(0, stripRect.width - minW));
  let limit = stripRect.width;
  const enemyX = parseFloat(strip.style.getPropertyValue('--enemy-hp-x'));
  if (Number.isFinite(enemyX) && enemyX > x + 60) limit = Math.min(limit, enemyX - 8);
  w = Math.min(w, limit - x, stripRect.width - x);
  w = Math.max(0, w);
  if (w < minW) {
    const room = Math.max(0, limit - x);
    w = Math.max(w, Math.min(minW, room));
  }
  strip.style.setProperty('--hero-hp-x', `${x.toFixed(1)}px`);
  strip.style.setProperty('--hero-hp-w', `${w.toFixed(1)}px`);
}
window.addEventListener('resize', () => updateCombatStageArtBox());
/* 0.5.46 — 양피지(parchment_sheet_spread 1440×333) 안전 영역 계산.
   배경은 100% 100%로 창에 늘어나므로 창 높이 비율이 곧 양피지 비율이다(위 크림 시작 18/333 = 5.4%,
   아래 크림 끝 300/333 = 90.1%). 스크롤되는 #story-feed의 클립 경계가 항상 밝은 크림 안쪽에 오도록
   외곽 .story-window의 위아래 패딩을 실제 높이에 비례해 CSS 변수로 넘긴다. */
function syncStoryWindowPadding() {
  const win = document.querySelector('.story-window');
  if (!win) return;
  const h = win.getBoundingClientRect().height;
  if (!h) return;
  /* 0.9.7 (#10499) — 양피지(parchment_sheet_spread 1440×333) 실측: 위 크림은 5.4~6.0%에서 시작하고
     아래 크림은 91.6%에서 끝난다(찢긴 아래 테두리 8.4%). 모서리 덩굴은 좌 12.6% · 우 11.8% 안쪽(좌우 12.5%는 CSS).
     위 8.2% · 아래 14.0%를 창 높이 비율로 잡아, 설명글·선택지 스크롤 클립 경계가 위아래 테두리 문양에서
     충분히 떨어지게 한다(이전 5.8% · 10.5%는 테두리에 붙어 잘려 보였다).
     0.9.18 — 위 8.2%는 모서리 덩굴의 가로 두 줄 선이 끝나는 높이(양피지 1440×333에서 y≈32 = 9.6%)와
     글자 칸 시작(좌우 12.5% = x 180)의 장식 잉크(y≈35 = 10.5%)에 그대로 닿아, 첫 줄 머리말
     (✦ 지명 · 이름)이 테두리 선 위에 겹쳐 보였다. 위를 14.0%로 내려 첫 줄 위로 테두리 선·장식 아래
     여유(약 3.5%p = 720p에서 14px)를 둔다. */
  const top = `${(h * 0.14).toFixed(1)}px`,
    bottom = `${(h * 0.14).toFixed(1)}px`;
  if (win.style.getPropertyValue('--parch-pad-top') !== top) win.style.setProperty('--parch-pad-top', top);
  if (win.style.getPropertyValue('--parch-pad-bottom') !== bottom) win.style.setProperty('--parch-pad-bottom', bottom);
}
/* 패딩을 바꾸면 창 높이가 조금 달라져(모바일 내용 크기 창) ResizeObserver가 다시 불리므로,
   같은 프레임 안에서 반복하지 않도록 다음 프레임에 한 번만 다시 잰다. */
let storyPadRaf = 0;
function scheduleStoryWindowPadding() {
  if (storyPadRaf) return;
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : fn => setTimeout(fn, 0);
  storyPadRaf = raf(() => {
    storyPadRaf = 0;
    syncStoryWindowPadding();
  });
}
/* 0.9.7 (#10570 · #10582) — 도감·일지 두루마리 양피지(codex_scroll.png 1280×700): 픽셀 실측으로
   왼쪽 말림 그림자 끝 14.6% · 오른쪽 13.0%, 위 찢긴 가장자리 그림자 끝 12.8% · 아래 14.2%(아래에서)가
   '깨끗한 평탄 크림'의 경계다. 페이지 높이 비율로 위 12.8% · 아래 14.2%를 잡아 제목 바·스크롤 상자·카드가
   말린 두루마리 그림자와 위아래 찢긴 가장자리 안쪽에만 오게 한다(좌우는 CSS 14.6% · 13%). */
function syncCodexPagePadding() {
  const page = document.querySelector('.codex-page');
  if (!page) return;
  const h = page.getBoundingClientRect().height;
  if (!h) return;
  const top = `${(h * 0.128).toFixed(1)}px`,
    bottom = `${(h * 0.142).toFixed(1)}px`;
  if (page.style.getPropertyValue('--codex-pad-top') !== top) page.style.setProperty('--codex-pad-top', top);
  if (page.style.getPropertyValue('--codex-pad-bottom') !== bottom) page.style.setProperty('--codex-pad-bottom', bottom);
}
let codexPadRaf = 0;
function scheduleCodexPagePadding() {
  if (codexPadRaf) return;
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : fn => setTimeout(fn, 0);
  codexPadRaf = raf(() => {
    codexPadRaf = 0;
    syncCodexPagePadding();
  });
}
function syncCombatStage(force = false) {
  const stage = $('#combat-stage');
  if (!stage || !combat) return;
  /* 0.5.17(#2201) — 생존한 개체만 추리지 않고 전투 편성 전체(고정)로 무대 서명을 만든다.
   * 그래서 개체가 쓰러져도 서명이 그대로라 무대(일러스트 img)가 다시 그려지지 않는다. */
  const all = combat.pack?.length ? combat.pack : [combat],
    enemies = all,
    sig = combatStageSignature(all);
  if (!force && stage.dataset.sig === sig) return;
  stage.dataset.sig = sig;
  const built = buildCombatStage(enemies);
  stage.dataset.art = built.file;
  stage.dataset.tier = String(built.tier);
  stage.dataset.grade = built.gradeLabel;
  stage.classList.toggle('is-boss', built.isBoss);
  stage.classList.toggle('is-rare', built.isRare);
  stage.classList.toggle('is-pack', enemies.length > 1);
  stage.classList.remove('is-fallback');
  for (const cls of COMBAT_STAGE_ANIM_CLASSES) stage.classList.remove(cls);
  for (const id of combatClassTimers.values()) clearTimeout(id);
  combatClassTimers.clear();
  stage.setAttribute('aria-label', built.ariaLabel);
  stage.innerHTML = built.html;
  if (typeof ResizeObserver === 'function' && !stage._artResizeObserver) {
    /* 0.5.6 — 전투 패널이 남은 세로 공간에 맞춰 커지고(스킬 목록·상태 칩 등으로 무대 높이가 변할 때)
       이펙트·숫자 좌표(--art-* / --hero-*)를 실제 그림 영역에 맞춰 다시 잰다. */
    stage._artResizeObserver = new ResizeObserver(() => updateCombatStageArtBox());
    stage._artResizeObserver.observe(stage);
    /* 0.5.12 — 전투 스트립(적 체력 표기) 폭이 바뀌어도 몬스터 일러스트 폭에 다시 맞춘다. */
    const stripEl = $('#combat-strip');
    if (stripEl && !stripEl._meterResizeObserver) {
      stripEl._meterResizeObserver = new ResizeObserver(() => updateCombatStageArtBox());
      stripEl._meterResizeObserver.observe(stripEl);
    }
  }
  const img = stage.querySelector('.combat-stage-art');
  if (img) {
    const fallback = () => stage.classList.add('is-fallback');
    img.addEventListener('error', fallback);
    img.addEventListener('load', updateCombatStageArtBox);
    if (img.complete && img.naturalWidth === 0) fallback();
  }
  const heroImg = stage.querySelector('.combat-hero-art');
  if (heroImg) heroImg.addEventListener('load', updateCombatStageArtBox);
  updateCombatStageArtBox();
  crownLightningAttach(stage);
}
/* ===== 0.5.20 — 전투 사운드(audio.js) 연결 =====
 * audio.js가 없거나(옛 캐시 문서) Web Audio를 못 쓰는 환경에서도 조용히 넘어간다.
 * 소리는 연출일 뿐이므로 어떤 오류도 전투 계산·진행을 막지 않게 try/catch로 감싼다. */
function crownSfx(name, opts) {
  try {
    if (window.CrownAudio && typeof window.CrownAudio.sfx === 'function') window.CrownAudio.sfx(name, opts);
  } catch (error) {}
}
function crownTown(on) {
  try {
    window.CrownAudio?.setTown?.(on);
  } catch (error) {}
}
function crownBgm(on, opts) {
  try {
    if (!window.CrownAudio) return;
    if (on) {
      if (typeof window.CrownAudio.startCombat === 'function') window.CrownAudio.startCombat(opts || {});
    } else if (typeof window.CrownAudio.stopCombat === 'function') window.CrownAudio.stopCombat();
  } catch (error) {}
}
function combatAnimClasses({ action, spell, didHit, didCrit, tookDamage, didEvade, enemyActed }) {
  const classes = [];
  if (action === 'defend') classes.push('is-guard');
  else if (action === 'skill') classes.push('is-skill');
  else if (spell) classes.push('is-cast');
  else classes.push('is-attack');
  if (action !== 'defend' && !didHit) classes.push('is-missed');
  if (didCrit) classes.push('is-critical');
  if (tookDamage) classes.push('is-hit');
  if (didEvade) classes.push('is-evade');
  if (enemyActed) classes.push('is-enemy-turn');
  return classes;
}
/* 0.4.6 — 모션 줄이기(OS 설정 또는 설정 창 토글)이면 시퀀스를 즉시 실행하고 연출을 건너뛴다. */
function combatMotionReduced() {
  return !!(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    document.body.classList.contains('reduce-motion')
  );
}
function setStageAnimClass(cls, duration = 560) {
  const stage = $('#combat-stage');
  if (!stage || !COMBAT_STAGE_ANIM_CLASSES.includes(cls) || combatMotionReduced()) return;
  stage.classList.remove(cls);
  void stage.offsetWidth;
  stage.classList.add(cls);
  const prev = combatClassTimers.get(cls);
  if (prev) clearTimeout(prev);
  combatClassTimers.set(
    cls,
    setTimeout(() => {
      $('#combat-stage')?.classList.remove(cls);
      combatClassTimers.delete(cls);
    }, duration)
  );
}
function clearStageAnimClasses() {
  const stage = $('#combat-stage');
  if (stage) for (const cls of COMBAT_STAGE_ANIM_CLASSES) stage.classList.remove(cls);
  for (const id of combatClassTimers.values()) clearTimeout(id);
  combatClassTimers.clear();
  clearTimeout(combatStageTimer);
}
function playCombatAnimation(classes, duration = 620) {
  const stage = $('#combat-stage');
  if (!stage || !classes?.length || !combat) return;
  if (combatMotionReduced()) return;
  clearTimeout(combatStageTimer);
  for (const cls of COMBAT_STAGE_ANIM_CLASSES) stage.classList.remove(cls);
  void stage.offsetWidth;
  for (const cls of classes) stage.classList.add(cls);
  combatStageTimer = setTimeout(() => {
    for (const cls of classes) stage.classList.remove(cls);
  }, duration);
}
function combatFloatLayer() {
  const stage = $('#combat-stage');
  if (!stage) return null;
  let layer = stage.querySelector('.combat-stage-floaters');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'combat-stage-floaters';
    layer.setAttribute('aria-hidden', 'true');
    stage.append(layer);
  }
  return layer;
}
function spawnCombatFloater(text, opts = {}) {
  if (!text || combatMotionReduced()) return;
  const layer = combatFloatLayer();
  if (!layer) return;
  const node = document.createElement('span');
  const side = opts.side === 'player' ? 'player' : 'enemy';
  node.className = `combat-floater floater-${side} floater-${opts.kind || 'damage'}`;
  node.textContent = text;
  node.style.setProperty('--fx-jitter', `${(Math.random() * 12 - 6).toFixed(1)}px`);
  layer.append(node);
  while (layer.children.length > 6) layer.firstElementChild.remove();
  setTimeout(() => node.remove(), 1050);
}
/* ===== 활·석궁 — 화살이 날아가 꽂힌다 =====
 * 시위를 놓는 순간 주인공 쪽에서 화살이 떠나 타격 순간에 몬스터에게 닿는다. 맞으면 촉이 박힌 채 떨리다 그 전투 동안 남고,
 * 빗나가면 몸을 스쳐 무대 밖으로 사라진다. */
const ARCHERY_FAMILIES = ['bow', 'longbow', 'crossbow'];
const ARROWS_KEPT = 6;
function arrowSvg(bolt) {
  const tail = bolt ? 58 : 8;
  return (
    `<svg viewBox="0 0 200 24" aria-hidden="true">` +
    `<defs><linearGradient id="arrow-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b27a"/><stop offset=".5" stop-color="#8d6234"/><stop offset="1" stop-color="#3d2713"/></linearGradient>` +
    `<linearGradient id="arrow-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".48" stop-color="#9aa3ac"/><stop offset=".52" stop-color="#5a626b"/><stop offset="1" stop-color="#2b3036"/></linearGradient></defs>` +
    `<rect x="${tail}" y="10.4" width="${172 - tail}" height="3.2" rx="1.4" fill="url(#arrow-wood)"/>` +
    `<path d="M${tail + 4} 11 L${tail - 6} 2.5 L${tail + 22} 2.5 L${tail + 34} 11z" fill="#a3987f"/><path d="M${tail + 4} 13 L${tail - 6} 21.5 L${tail + 22} 21.5 L${tail + 34} 13z" fill="#6d6450"/>` +
    `<path d="M${tail + 2} 3.6l8 7M${tail + 9} 3.2l8 7.6M${tail + 16} 3.2l8 7.6M${tail + 2} 20.4l8-7M${tail + 9} 20.8l8-7.6M${tail + 16} 20.8l8-7.6" stroke="#3f392d" stroke-width=".7" fill="none"/>` +
    `<path d="M${tail + 36} 9.6h5v4.8h-5zM160 9.6h6v4.8h-6z" fill="#6e2a1e"/>` +
    `<path class="arrow-head" d="M168 9.4h5l3-4.6L198 12l-22 7.2-3-4.6h-5z" fill="url(#arrow-steel)" stroke="#23272b" stroke-width=".6"/>` +
    `</svg>`
  );
}
function launchArrow({ hit = true, crit = false, bolt = false, flight = 220 } = {}) {
  if (combatMotionReduced()) return;
  const stage = $('#combat-stage'),
    layer = stage?.querySelector('.combat-stage-arrows');
  if (!layer) return;
  const node = document.createElement('span');
  node.className = `combat-arrow${bolt ? ' is-bolt' : ''}${crit ? ' is-crit' : ''}`;
  node.innerHTML = arrowSvg(bolt);
  layer.append(node);
  const w = stage.clientWidth || 0,
    h = stage.clientHeight || 0;
  if (!w || typeof node.animate !== 'function') {
    node.remove();
    return;
  }
  const css = getComputedStyle(stage),
    v = (name, fallback) => {
      const n = parseFloat(css.getPropertyValue(name));
      return Number.isFinite(n) ? n : fallback;
    },
    artL = v('--art-l', 0.5),
    artT = v('--art-t', 0),
    artW = v('--art-w', 0.45),
    artH = v('--art-h', 1),
    from = {
      x: (v('--hero-l', 0.02) + v('--hero-w', 0.36) * 0.72) * w,
      y: (v('--hero-t', 0) + v('--hero-h', 1) * 0.44) * h
    },
    to = hit
      ? { x: (artL + artW * (0.5 + Math.random() * 0.18)) * w, y: (artT + artH * (0.36 + Math.random() * 0.26)) * h }
      : { x: w * 1.12, y: (artT + artH * (0.08 + Math.random() * 0.08)) * h },
    length = Math.max(74, Math.min(210, artW * w * 0.34)) * (crit ? 1.12 : 1),
    lift = Math.min(26, Math.abs(to.x - from.x) * 0.05),
    mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - lift },
    deg = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    /* 화살촉 끝이 좌표에 오도록 오른쪽 끝을 기준점으로 삼는다 */
    at = (p, angle) => `translate(${(p.x - length).toFixed(1)}px, ${(p.y - (length * 0.12) / 2).toFixed(1)}px) rotate(${angle.toFixed(1)}deg)`,
    a0 = deg(from, mid),
    a1 = deg(mid, to);
  node.style.width = `${length.toFixed(0)}px`;
  node.style.transform = at(to, a1);
  node.animate(
    [
      { transform: at(from, a0), opacity: 0.2 },
      { transform: at({ x: from.x + (mid.x - from.x) * 0.2, y: from.y + (mid.y - from.y) * 0.24 }, a0), opacity: 1, offset: 0.12 },
      { transform: at(mid, (a0 + a1) / 2), offset: 0.52 },
      { transform: at(to, a1), opacity: hit ? 1 : 0 }
    ],
    { duration: hit ? flight : flight * 1.5, easing: 'linear', fill: 'both' }
  ).onfinish = () => {
    if (!hit) return node.remove();
    node.classList.add('is-stuck');
    node.animate(
      [0, 3.2, -2.4, 1.5, -0.8, 0].map(d => ({ transform: at(to, a1 + d) })),
      { duration: 380, easing: 'ease-out', fill: 'forwards' }
    );
  };
  while (layer.children.length > ARROWS_KEPT) layer.firstElementChild.remove();
}
function spawnCombatHitImage(kind, opts = {}) {
  if (combatMotionReduced()) return;
  const stage = $('#combat-stage'),
    layer = stage?.querySelector('.combat-stage-hits');
  if (!layer) return;
  const key = COMBAT_HIT_IMAGES[kind] ? kind : 'slash',
    side = opts.side === 'player' ? 'player' : 'enemy';
  const node = document.createElement('img');
  node.className = `combat-hitimg hitimg-${key} side-${side}`;
  node.src = COMBAT_HIT_IMAGES[key];
  node.alt = '';
  node.draggable = false;
  node.setAttribute('aria-hidden', 'true');
  node.style.setProperty('--fx-jitter', `${(Math.random() * 10 - 5).toFixed(1)}px`);
  node.style.setProperty('--hit-rot', `${(Math.random() * 14 - 7).toFixed(1)}deg`);
  layer.append(node);
  while (layer.children.length > 4) layer.firstElementChild.remove();
  setTimeout(() => node.remove(), 700);
}
function pulseCombatHud(selector, cls, duration = 460) {
  const node = $(selector);
  if (!node || combatMotionReduced()) return;
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
  clearTimeout(node['_combatPulseTimer']);
  node['_combatPulseTimer'] = setTimeout(() => node.classList.remove(cls), duration);
}
function setCombatBusy(busy) {
  combatBusy = busy;
  const panel = $('#combat-panel');
  if (!panel) return;
  panel.classList.toggle('is-animating', busy);
  document.querySelectorAll('#combat-choices > .choice-button').forEach(btn => {
    if (busy) {
      if (!btn.disabled) {
        btn.disabled = true;
        btn.dataset.animLocked = '1';
      }
    } else if (btn.dataset.animLocked) {
      btn.disabled = false;
      delete btn.dataset.animLocked;
    }
  });
}
function resetCombatAnimState() {
  combatSequenceToken++;
  for (const id of combatSequenceTimers) clearTimeout(id);
  combatSequenceTimers = [];
  combatHpHold = null;
  clearStageAnimClasses();
  removeCombatDice();
  setHeroAttackPose(false);
  setCombatBusy(false);
}
/* ===== 0.5.32 — 단일 20면체(d20) 상아 각인 주사위 + 눈금 대치 비교 =====
 * 실제 명중·피해 계산은 1~9 눈금(playerDie·monsterDie)을 그대로 쓴다(d9 겨룸 보정도 그대로).
 * 화면에 보이는 주사위 눈금만 1~20으로 매핑하고, 주사위 1개가 무대 중앙에서 크게 굴러 멈춘 뒤
 * 왼쪽 '주인공' 숫자와 오른쪽 '괴물' 숫자가 대치하며 이긴 쪽만 은은하게 빛난다. */
const D20_FACE_MAP = [1, 3, 5, 8, 11, 13, 16, 18, 20];
function d9ToD20Face(value) {
  const n = Math.max(1, Math.min(9, Math.round(Number(value) || 1)));
  return D20_FACE_MAP[n - 1];
}
function removeCombatDice() {
  if (combatDiceFlicker) clearInterval(combatDiceFlicker);
  if (combatDiceSettleTimer) clearTimeout(combatDiceSettleTimer);
  if (combatDiceTimer) clearTimeout(combatDiceTimer);
  combatDiceFlicker = null;
  combatDiceSettleTimer = null;
  combatDiceTimer = null;
  const node = document.querySelector('#combat-dice-clash');
  if (node) node.remove();
}
function showDiceClash(playerDie, monsterDie, { heroWins = false, enemyWins = false } = {}) {
  const stage = $('#combat-stage');
  if (!stage) return 0;
  removeCombatDice();
  const reduced = combatMotionReduced(),
    layer = el('div', 'combat-dice-clash' + (reduced ? ' is-reduced' : ''));
  layer.id = 'combat-dice-clash';
  layer.setAttribute('role', 'status');
  const heroFace = d9ToD20Face(playerDie),
    enemyFace = d9ToD20Face(monsterDie);
  layer.setAttribute('aria-label', `운명의 주사위 — 주인공 ${heroFace}, 괴물 ${enemyFace}`);
  layer.innerHTML =
    `<span class="dice-side dice-hero"><small class="dice-label">주인공</small><b class="dice-value">${reduced ? heroFace : '·'}</b></span>` +
    `<span class="dice-die" aria-hidden="true"><img class="dice-die-img" src="assets/ui/d20_ivory.png?v=${V43_APP_VERSION}" alt="" draggable="false" /></span>` +
    `<span class="dice-side dice-enemy"><small class="dice-label">괴물</small><b class="dice-value">${reduced ? enemyFace : '·'}</b></span>`;
  stage.append(layer);
  const heroSide = layer.querySelector('.dice-hero'),
    enemySide = layer.querySelector('.dice-enemy'),
    heroNum = layer.querySelector('.dice-hero .dice-value'),
    enemyNum = layer.querySelector('.dice-enemy .dice-value'),
    die = layer.querySelector('.dice-die');
  if (reduced) {
    layer.classList.add('is-settled');
    heroSide.classList.toggle('is-winner', Boolean(heroWins));
    enemySide.classList.toggle('is-winner', Boolean(enemyWins));
    if (heroWins) die.classList.add('is-hero-win');
    if (enemyWins) die.classList.add('is-enemy-win');
    combatDiceTimer = setTimeout(removeCombatDice, 500);
    return 0;
  }
  /* 0.5.33 — d20 굴림·정착을 기존의 1/3 시간으로 단축(760ms → 250ms, 깜빡임 55ms → 18ms, 정착 유지 900ms → 300ms). */
  const ROLL_MS = 250;
  layer.classList.add('is-rolling');
  combatDiceFlicker = setInterval(() => {
    heroNum.textContent = String(1 + Math.floor(Math.random() * 20));
    enemyNum.textContent = String(1 + Math.floor(Math.random() * 20));
  }, 18);
  combatDiceSettleTimer = setTimeout(() => {
    if (combatDiceFlicker) clearInterval(combatDiceFlicker);
    combatDiceFlicker = null;
    if (!layer.isConnected) return;
    heroNum.textContent = String(heroFace);
    enemyNum.textContent = String(enemyFace);
    layer.classList.remove('is-rolling');
    layer.classList.add('is-settled');
    heroSide.classList.toggle('is-winner', Boolean(heroWins));
    enemySide.classList.toggle('is-winner', Boolean(enemyWins));
    if (heroWins) die.classList.add('is-hero-win');
    if (enemyWins) die.classList.add('is-enemy-win');
  }, ROLL_MS - 23);
  combatDiceTimer = setTimeout(removeCombatDice, ROLL_MS + 300);
  return ROLL_MS;
}
/* ===== 0.5.29 — 주인공 공격 포즈 전환: 공격·스킬·주문 순간 player_*_atk.jpg로 바꿨다가 되돌린다 =====
 * 0.6.1 — 이제 그 순간 5프레임 공격 시트(sheets/{무기}_5f.jpg)를 1→5컷으로 넘겨 재생한다.
 * 시트가 아직 없거나 로드에 실패하면(또는 모션 줄이기면) 예전처럼 player_*_atk.jpg 정지 컷으로 폴백한다. */
function setHeroAttackPose(on, duration = 440) {
  const stage = document.querySelector('#combat-stage');
  const img = document.querySelector('#combat-stage .combat-hero-art');
  for (const id of combatHeroSheetTimers) clearTimeout(id);
  combatHeroSheetTimers = [];
  if (combatHeroPoseTimer) {
    clearTimeout(combatHeroPoseTimer);
    combatHeroPoseTimer = null;
  }
  const hero = game ? heroStageProfile() : null;
  if (!img || !hero) return;
  const sheetEl = stage ? stage.querySelector('.combat-hero-sheet') : null;
  const sprite = sheetEl ? sheetEl.querySelector('.combat-hero-sheet-sprite') : null;
  const clearSheet = () => {
    for (const id of combatHeroSheetTimers) clearTimeout(id);
    combatHeroSheetTimers = [];
    if (stage) stage.classList.remove('is-sheet-play');
    if (sheetEl) {
      sheetEl.dataset.state = 'idle';
      sheetEl.dataset.frame = '0';
    }
    if (sprite) {
      sprite.dataset.frame = '0';
      sprite.style.backgroundImage = '';
    }
  };
  const restoreIdle = () => {
    clearSheet();
    if (img.dataset.pose === 'attack') {
      img.dataset.pose = 'idle';
      img.src = img.dataset.idleSrc || hero.weaponArt;
    }
    placeHeroLightning();
  };
  if (on) {
    const idle = img.dataset.idleSrc || img.getAttribute('src') || hero.weaponArt;
    img.dataset.idleSrc = idle;
    img.dataset.pose = 'attack';
    const total = Math.max(240, duration);
    const sheetUrl = hero.attackSheet;
    const sheetReady = Boolean(sheetEl && sprite && !combatMotionReduced() && ensureHeroSheet(sheetUrl) === 'loaded');
    if (sheetReady) {
      stage.classList.add('is-sheet-play');
      sheetEl.dataset.state = 'play';
      sheetEl.dataset.sheet = hero.attackSheetKey;
      sheetEl.dataset.frames = '5';
      sprite.style.backgroundImage = `url("${sheetUrl}")`;
      let frame = 1,
        shown = 0;
      const showFrame = n => {
        frame = n;
        sheetEl.dataset.frame = String(n);
        sprite.dataset.frame = String(n);
        /* 가로 5컷 시트를 500% 100%로 깔고 컷 번호만큼 25%씩 민다(0% = 1컷 … 100% = 5컷). */
        sprite.style.backgroundPosition = `${(n - 1) * 25}% 0%`;
        placeHeroLightning();
      };
      showFrame(1);
      /* 630ms짜리 동작을 이번 행동 박자(total)에 맞춰 같은 비율로 늘리거나 줄인다. */
      const scale = total / HERO_SHEET_TOTAL_MS;
      for (let i = 0; i < HERO_SHEET_FRAME_MS.length - 1; i++) {
        shown += HERO_SHEET_FRAME_MS[i] * scale;
        const next = i + 2;
        combatHeroSheetTimers.push(
          setTimeout(() => {
            if (img.dataset.pose === 'attack' && frame < next) showFrame(next);
          }, shown)
        );
      }
      combatHeroPoseTimer = setTimeout(() => {
        combatHeroPoseTimer = null;
        const now = document.querySelector('#combat-stage .combat-hero-art');
        if (now && now.dataset.pose === 'attack') restoreIdle();
        else clearSheet();
      }, total);
    } else {
      img.src = hero.attackArt;
      placeHeroLightning();
      combatHeroPoseTimer = setTimeout(() => {
        combatHeroPoseTimer = null;
        const now = document.querySelector('#combat-stage .combat-hero-art');
        if (now && now.dataset.pose === 'attack') {
          now.dataset.pose = 'idle';
          now.src = now.dataset.idleSrc || hero.weaponArt;
          placeHeroLightning();
        }
      }, Math.max(120, duration));
    }
  } else restoreIdle();
}
/* 한 턴의 연출 순서를 예약한다. 모션 줄이기면 모두 즉시 실행되어 기존처럼 한 번에 끝난다. */
function startCombatSequence(lead = 0) {
  combatSequenceToken++;
  const token = combatSequenceToken;
  for (const id of combatSequenceTimers) clearTimeout(id);
  combatSequenceTimers = [];
  clearStageAnimClasses();
  setCombatBusy(true);
  const reduced = combatMotionReduced();
  const at = (delay, fn) => {
    if (token !== combatSequenceToken) return;
    if (reduced) {
      fn();
      return;
    }
    const id = setTimeout(() => {
      if (token === combatSequenceToken) fn();
    }, Math.max(0, delay + lead));
    combatSequenceTimers.push(id);
  };
  const finish = fn => {
    if (token !== combatSequenceToken) return;
    for (const id of combatSequenceTimers) clearTimeout(id);
    combatSequenceTimers = [];
    clearStageAnimClasses();
    combatHpHold = null;
    setCombatBusy(false);
    fn?.();
  };
  return { at, finish };
}
/* 0.9.9 — 현재 종족의 15세트만 우선 프리로드한다(45장 전부를 한꺼번에 받아 첫 로딩이 무거워지지 않게).
 * 다른 종족은 그 종족으로 시작/불러오기 하거나 무기를 바꿔 전투에 들어갈 때 온디맨드로 받는다. */
function preloadHeroRaceArt(race) {
  const raceId = heroRaceIdOf(race);
  if (heroPreloadedRace === raceId) return;
  heroPreloadedRace = raceId;
  for (const weaponKey of HERO_WEAPON_ART_KEYS) {
    const key = `${raceId}_${weaponKey}`,
      file = `player_${key}.jpg`;
    const img = new Image();
    img.src = `${HERO_WEAPON_ART_DIR}${file}?v=${V43_APP_VERSION}`;
    const atk = new Image();
    atk.src = `${HERO_WEAPON_ART_DIR}${file.replace('.jpg', '_atk.jpg')}?v=${V43_APP_VERSION}`;
    /* 0.6.1 — 5프레임 공격 시트도 함께 미리 받아 둔다. */
    ensureHeroSheet(heroSheetUrl(key));
  }
}
function preloadCombatArt() {
  if (combatArtPreloaded) return;
  combatArtPreloaded = true;
  probeLateArt();
  for (const file of COMBAT_ART_PRELOAD_FILES) {
    const img = new Image();
    img.src = combatArtUrl(file);
  }
  preloadHeroRaceArt(game?.race);
  for (const src of Object.values(COMBAT_HIT_IMAGES)) {
    const img = new Image();
    img.src = src;
  }
}
function startCombat(monsterId, label, after, opening = null) {
  return (GAME_HOOKS.startCombat || startCombatImpl)(monsterId, label, after, opening);
}
function startCombatImpl(monsterId, label, after, opening = null) {
  resetCombatAnimState();
  /* 0.9.9 — 전투에 들어올 때 현재 종족의 15세트(대기·공격·5프레임 시트)를 보장한다. 이미 받은 종족이면 즉시 끝난다. */
  preloadHeroRaceArt(game?.race);
  const m = DATA.monsters[monsterId],
    level = m.level || game.level,
    // 0.5.29 — 적응형 강화(×2.00) 배율 제거: 외관·레벨·특수 능력과 등급 가중치로만 정직하게 승부한다.
    scale = 1,
    scaled = v => Math.max(1, Math.ceil(v * scale));
  combat = {
    ...m,
    id: monsterId,
    level,
    scale,
    attack: Math.max(1, Math.round(m.attack * scale)),
    defense: scaled(m.defense ?? Math.ceil(level * 0.5)),
    xp: Math.round(m.xp * scale),
    hp: scaled(m.hp),
    maxHp: scaled(m.hp),
    label,
    after,
    evasionBonus: Math.max(0, Number(m.evasionBonus) || 0),
    trait: m.trait || null,
    traitLabel: m.traitLabel || ''
  };
  combat.turn = 1; // 0.5.25 — 패시브 '첫 턴·첫 공격' 판정 기준
  if (opening?.damage) {
    const openingDamage = Math.max(1, Math.round(combat.hp * opening.damage));
    combat.hp = Math.max(1, combat.hp - openingDamage);
    log(opening.text || `매복을 성공해 적의 생명력을 ${openingDamage} 깎았습니다.`, 'system');
  }
  /* 0.5.17(#2201) — 전투 시작 시점에 몬스터 일러스트를 확정(락)한다.
   * 이후 턴이 바뀌거나 무리 개체가 쓰러져도 이 그림이 바뀌지 않는다. 서로 다른 적을 만나는 새 전투에서는 새 그림으로 다시 락한다. */
  combat.artFile = combat.lockedArtFile = combatArtFor(
    combat,
    guessEnemyCategory(combat),
    monsterTierOf(combat),
    monsterGradeLabelOf(combat)
  );
  combat.trackBonus = opening?.loot === true;
  const panel = $('#combat-panel');
  panel.classList.remove('hidden');
  /* 0.5.11 CK3 레이아웃: 무대(#combat-panel 안) / 적 정보·체력 막대(#combat-strip) / 선택지(#combat-choices-slot)를 나눠
     위에서부터 무대 → 상황·기록 → 선택지 → 하단 독 순서로 쌓는다. */
  panel.innerHTML = `<div id="combat-stage" class="combat-stage" role="group" aria-label="전투 장면"></div>`;
  const strip = $('#combat-strip');
  const bossCombat = monsterIsBossOf(combat);
  if (strip) {
    /* 0.5.28 — 무대 바로 아래: 왼쪽 주인공 생명력·마력(유리관), 오른쪽 몬스터 체력 — 같은 높이·톤의 대칭 박스.
     * 등급은 이름 앞의 문장과 무대 위 현판으로 드러낸다. */
    const specialProse = {
      광폭: '상처를 입으면 더 거세게 날뛴다',
      맹독: '독기를 품어 이따금 더 아프게 물어뜯는다',
      화염: '불꽃을 뿜어 이따금 더 뜨겁게 태운다',
      냉기: '서리를 더해 이따금 더 차갑게 얼린다',
      흡혈: '입힌 피해의 일부를 생명력으로 되찾는다'
    };
    const specialLine = combat.special
        ? `${bossCombat ? '우두머리 — ' : ''}${specialProse[combat.special] || '알 수 없는 기세를 품고 있다'}`
        : bossCombat
          ? '우두머리 — 이 땅의 길목을 지키는 강적이다'
          : '',
      /* 0.5.29 — 몬스터 설명 1줄을 무대 위 중앙(#stage-desc, 맵 이름 바로 아래 얇은 띠)으로 올린다.
       * 아래 줄의 #combat-enemy-meta-text는 호환용으로 남기되 CSS로 숨긴다. */
      traitProse = {
        golem: '돌과 쇠로 빚어져 단단하고 굼뜨다.',
        armored: '두꺼운 갑옷을 두르고 정면으로 버틴다.',
        giant: '거대한 몸집으로 내리찍는다.',
        caster: '몸은 약하지만 주술로 괴롭힌다.',
        zombie: '썩은 몸을 이끌고 천천히 다가온다.',
        swift: '날래게 움직여 칼끝을 흘린다.',
        brute: '흉포하게 달려들어 물어뜯는다.',
        beast: '경계심 많고 날쌔다.',
        plain: '길목을 지키는 괴물이다.'
      },
      enemyMeta = `Lv ${level} · 공격 ${combat.attack} · 방어 ${combat.defense}`;
    combat.description = specialLine || traitProse[combat.trait] || traitProse.plain;
    strip.innerHTML = `<div class="combat-head"><small id="combat-enemy-meta-text" class="combat-special-line">${combatEsc(specialLine)}</small><div class="combat-head-tools"><button type="button" id="repeat-action" class="combat-log-toggle hidden" title="이전 행동 되풀이">↻ 이전 행동</button></div></div><div class="combat-health-row"><div class="combat-player-vitals"><div class="combat-meter-label hero-meter-label"><span class="meter-name">${combatEsc(game.name || '여행자')}</span><small class="meter-stats combat-player-stats"><span class="cstat cstat-lv"><span class="cstat-label">Lv</span><b id="combat-player-lv"></b></span><span class="cstat-sep cstat-sep-lv" aria-hidden="true">·</span><span class="cstat"><span class="cstat-label">공격</span><b id="combat-player-atk"></b></span><span class="cstat-sep" aria-hidden="true">·</span><span class="cstat"><span class="cstat-label">방어</span><b id="combat-player-def"></b></span></small></div><div class="cgauge hp" title="생명력"><span class="cgauge-label">생명력</span><div class="cgauge-track"><i id="combat-player-hp"></i></div><b id="combat-player-hp-text"></b></div><div class="cgauge mp" title="마력"><span class="cgauge-label">마력</span><div class="cgauge-track"><i id="combat-player-mp"></i></div><b id="combat-player-mp-text"></b></div><span class="frame-clasp clasp-tl" aria-hidden="true"></span><span class="frame-clasp clasp-bl" aria-hidden="true"></span></div><div class="combat-enemy-meter danger-${monsterGradeKeyOf(combat)}"><div class="combat-meter-label enemy-meter-label"><span class="meter-name">${monsterGradeBadgeHtml(combat)}${combatEsc(m.name)}</span><small id="combat-enemy-meta" class="meter-stats">${combatEsc(enemyMeta)}</small></div><div class="cgauge hp" title="적의 생명력"><span class="cgauge-label">생명력</span><div class="cgauge-track"><i id="combat-enemy-hp" style="width:100%"></i></div><b id="combat-enemy-text"></b></div><span class="frame-clasp clasp-tr" aria-hidden="true"></span><span class="frame-clasp clasp-br" aria-hidden="true"></span></div></div><div class="combat-statuses" id="combat-statuses" aria-live="polite"></div>`;
  }
  const slot = $('#combat-choices-slot');
  if (slot) slot.innerHTML = `<div class="choices combat-main-choices" id="combat-choices"></div>`;
  const repeatBtn = $('#repeat-action');
  if (repeatBtn)
    repeatBtn.onclick = () => {
      if (lastCombatAction) combatTurn(lastCombatAction);
    };
  renderCombatMainChoices();
  syncRepeatActionButton();
  syncCombatStage(true);
  renderCombatMeters();
  /* 0.5.20 — 전투 시작과 함께 전투 BGM을 페이드 인한다. 보스전이면 더 빠르고 웅장한 변주. */
  crownBgm(true, { boss: monsterIsBossOf(combat), name: m.name });
  /* 0.5.29 — 전투 시작 즉시 무대 위 머리말(맵 이름 + 몬스터 설명 띠)을 갱신한다. */
  if (typeof refreshV43UI === 'function') refreshV43UI();
}
function availableSpells() {
  const item = equippedItem('weapon'),
    tier = item?.magicTier || 0;
  return DATA.spells.filter(x => tier >= x.tier);
}
/* ===== 0.5.0 — 무기 옵션 스킬(최대 2개) · 전투 선택지 4개(공격/방어/스킬/도망) ===== */
function weaponSkillList() {
  const weapon = equippedItem('weapon');
  return Array.isArray(weapon?.skills) ? weapon.skills : [];
}
/* ===== 0.5.25 — 전설(5등급) 무기 전용 패시브 ===== */
function weaponPassiveOf(weapon) {
  const p = weapon?.passive;
  return p && typeof p === 'object' && p.name ? p : null;
}
function equippedPassive() {
  return weaponPassiveOf(equippedItem('weapon'));
}
function passiveEffectOf(passive, key, fallback = 0) {
  const v = passive?.effects?.[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}
function passiveShortText(passive) {
  return passive ? `${passive.name} — ${passive.short}` : '';
}
/* 전설 패시브의 쿨다운 감소를 반영한 실제 쿨다운(연속 장전 −1턴) */
function effectiveSkillCooldown(skill, passive = equippedPassive()) {
  return Math.max(0, (skill?.cooldown || 0) - passiveEffectOf(passive, 'cooldownReduce'));
}
/* 인벤토리 카드·스킬 메뉴·전투 상태 칩에 쓰는 패시브 표시(배지 + 이름 + 짧은 효과) */
function passiveCardHtml(passive, className = 'inventory-passive') {
  const node = el('span', className);
  node.dataset.passive = passive.id || '';
  node.innerHTML = `<span class="passive-badge"><span class="passive-badge-icon" aria-hidden="true">✦</span>전용 재능</span><strong class="passive-name">${combatEsc(passive.name)}</strong><small class="passive-short">${combatEsc(passive.short)}</small>`;
  return node;
}
function combatCooldownOf(skillId) {
  return (combat?.cooldowns && combat.cooldowns[skillId]) || 0;
}
/* 0.5.25 — 적 디버프(무거운 여파: 방어 ↓ · 철갑 진동: 공격 ↓) 1턴 소모 */
function consumeCombatDebuff(c, key) {
  const d = c?.debuffs?.[key];
  if (!d) return;
  d.turns = (d.turns || 1) - 1;
  if (d.turns <= 0) delete c.debuffs[key];
}
/* 0.5.15 — 사용할 수 있는 스킬(무기 스킬 + 마법 스킬)이 딱 1개면 선택 목록을 건너뛰고 그 스킬을 바로 사용한다.
 * 그 스킬이 지금 쓸 수 없으면(마력 부족·재사용 대기) 기존처럼 선택 목록을 열어 비활성 버튼과 이유를 보여 준다.
 * 0개·2개 이상도 기존과 같다(목록 없음 안내 유지 / 선택 목록 표시). */
function combatSkillEntries() {
  const skills = weaponSkillList().map((sk, i) => ({
      action: 'skill:' + i,
      usable: combatCooldownOf(sk.id) <= 0 && game.mp >= sk.mp
    })),
    spells = availableSpells().map(spell => ({ action: 'spell:' + spell.id, usable: game.mp >= spell.cost }));
  return [...skills, ...spells];
}
function chooseCombatSkill() {
  if (!combat) return;
  const entries = combatSkillEntries();
  if (entries.length === 1 && entries[0].usable) {
    combatTurn(entries[0].action);
    return;
  }
  openCombatSkills();
}
function combatSkillHint(skills = weaponSkillList()) {
  const spells = availableSpells(),
    total = skills.length + spells.length;
  const passive = equippedPassive(),
    passiveHint = passive ? ` · 전용 재능 ${passive.name}` : '';
  const names = skills.length ? skills.map(s => s.name).join(' / ') : spells.map(s => s.name).join(' / ');
  const kind = skills.length ? '무기 스킬' : '마법 스킬';
  if (total === 1) return `${kind} 1개 — ${names}${passiveHint} · 누르면 바로 사용`;
  if (skills.length) return `무기 스킬 ${skills.length}개 — ${names}${passiveHint}`;
  if (spells.length) return `마법 스킬 ${spells.length}개 — ${names}${passiveHint}`;
  return combat.magicTier || equippedItem('weapon')?.magicTier ? '마법 스킬 선택' : '착용한 무기에 부여된 스킬이 없습니다';
}
/* 0.5.32 — 전투 2×2 선택지 입체 구리·황동 메달 PNG 아이콘 4종(검·방패·지팡이·날개 장화) */
const COMBAT_EMBLEM_ART = {
  sword: `<img class="choice-emblem-img" src="assets/ui/icons/ico_attack_sword.png?v=0.5.32" alt="" aria-hidden="true" draggable="false" />`,
  shield: `<img class="choice-emblem-img" src="assets/ui/icons/ico_attack_shield.png?v=0.5.32" alt="" aria-hidden="true" draggable="false" />`,
  staff: `<img class="choice-emblem-img" src="assets/ui/icons/ico_attack_staff.png?v=0.5.32" alt="" aria-hidden="true" draggable="false" />`,
  boot: `<img class="choice-emblem-img" src="assets/ui/icons/ico_attack_boots.png?v=0.5.32" alt="" aria-hidden="true" draggable="false" />`
};
const COMBAT_EMBLEM_SVG = COMBAT_EMBLEM_ART;
function renderCombatMainChoices() {
  const host = $('#combat-choices');
  if (!host || !combat) return;
  const preview = attackPreview(),
    skills = weaponSkillList();
  host.innerHTML = `<button class="choice-button choice-attack" id="attack"><span class="choice-emblem" aria-hidden="true">${COMBAT_EMBLEM_SVG.sword}</span><span class="choice-copy"><strong>공격</strong><small id="attack-preview">명중률 ${preview.accuracy}% · 피해 약 ${preview.damage} · 치명 ${preview.critical}% · 회피 ${preview.evasion}%</small></span><span class="choice-number" aria-hidden="true">I</span></button><button class="choice-button choice-defend" id="defend"><span class="choice-emblem" aria-hidden="true">${COMBAT_EMBLEM_SVG.shield}</span><span class="choice-copy"><strong>방어</strong><small>틈을 노려 막는다 — 대부분 막아 내고, 이따금 완전히 흘려낸다</small></span><span class="choice-number" aria-hidden="true">II</span></button><button class="choice-button choice-skill" id="skill"><span class="choice-emblem" aria-hidden="true">${COMBAT_EMBLEM_SVG.staff}</span><span class="choice-copy"><strong>스킬</strong><small>${combatSkillHint(skills)}</small></span><span class="choice-number" aria-hidden="true">III</span></button><button class="choice-button choice-flee" id="flee"><span class="choice-emblem" aria-hidden="true">${COMBAT_EMBLEM_SVG.boot}</span><span class="choice-copy"><strong>도망</strong><small>적의 기세가 강할수록 발이 떨어지기 어렵다</small></span><span class="choice-number" aria-hidden="true">IV</span></button>`;
  host.querySelector('#attack').onclick = () => combatTurn('attack');
  host.querySelector('#defend').onclick = () => combatTurn('defend');
  host.querySelector('#skill').onclick = () => chooseCombatSkill();
  host.querySelector('#flee').onclick = () => combatTurn('flee');
}
function openCombatSkills() {
  const host = $('#combat-choices');
  if (!host || !combat) return;
  const skills = weaponSkillList(),
    spells = availableSpells(),
    passive = equippedPassive(),
    enemyLevel = combat.level || game.level,
    statusNames = { burn: '화상', shock: '감전', slow: '둔화' };
  host.innerHTML = '';
  const note = el('p', 'combat-skill-note', '');
  if (!skills.length && !spells.length) {
    note.textContent = '이 무기에는 아직 깃든 스킬이 없다.';
    host.append(note);
  } else if (skills.length) {
    note.textContent = `무기에 깃든 스킬 ${skills.length}개 — 하나를 골라 펼친다.`;
    host.append(note);
  }
  /* 0.5.25 — 전설 무기 패시브를 스킬 메뉴에도 이름·배지·효과로 보여 준다 */
  if (passive) host.append(passiveCardHtml(passive, 'combat-skill-note combat-passive-note'));
  skills.forEach((sk, i) => {
    const cd = combatCooldownOf(sk.id),
      noMp = game.mp < sk.mp,
      cdShown = effectiveSkillCooldown(sk, passive),
      b = el('button', 'choice-button');
    b.dataset.skill = sk.id;
    b.disabled = cd > 0 || noMp;
    b.innerHTML = `<span class="choice-emblem" aria-hidden="true">${COMBAT_EMBLEM_SVG.staff}</span><span class="choice-copy"><strong>${combatEsc(sk.name)}</strong><small>${combatEsc(sk.desc)} · 마력 ${sk.mp} 소모${cdShown ? ` · ${cdShown}턴 뒤 다시` : ''}${sk.status ? ` · ${statusNames[sk.status] || sk.status}을 남길 수 있다` : ''}${cd > 0 ? ` · 아직 ${cd}턴을 기다려야 한다` : noMp ? ' · 마력이 모자란다' : ''}</small></span><span class="choice-number" aria-hidden="true" data-len="${toRoman(host.querySelectorAll('.choice-button').length + 1).length}">${toRoman(host.querySelectorAll('.choice-button').length + 1) || '·'}</span>`;
    b.onclick = () => combatTurn('skill:' + i);
    host.append(b);
  });
  if (spells.length) {
    const spellNote = el('p', 'combat-skill-note', '주문 — 지팡이와 완드의 마법 등급만큼 펼칠 수 있다.');
    host.append(spellNote);
    for (const spell of spells) {
      const noMp = game.mp < spell.cost,
        b = el('button', 'choice-button');
      b.dataset.spell = spell.id;
      b.disabled = noMp;
      b.innerHTML = `<span class="choice-emblem" aria-hidden="true">${COMBAT_EMBLEM_SVG.staff}</span><span class="choice-copy"><strong>${combatEsc(spell.name)}</strong><small>명중률 ${Math.round(accuracyVs(enemyLevel, 'intelligence'))}% · 마력 ${spell.cost} 소모${spell.scale > 1 ? ' · 위력이 한층 크다' : ''}${noMp ? ' · 마력이 모자란다' : ''}</small></span><span class="choice-number" aria-hidden="true" data-len="${toRoman(host.querySelectorAll('.choice-button').length + 1).length}">${toRoman(host.querySelectorAll('.choice-button').length + 1) || '·'}</span>`;
      b.onclick = () => combatTurn('spell:' + spell.id);
      host.append(b);
    }
  }
  const back = el('button', 'choice-button combat-skill-back');
  back.id = 'skill-back';
  back.innerHTML = '<span class="choice-emblem" aria-hidden="true">↩</span><span class="choice-copy"><strong>뒤로</strong><small>전투 선택지로 돌아간다</small></span>';
  back.onclick = () => renderCombatMainChoices();
  host.append(back);
}
function renderCombatStatuses() {
  const host = $('#combat-statuses');
  if (!host || !combat) return;
  host.replaceChildren();
  if (combat.special) host.append(el('span', 'status-chip special', `${combat.special}`));
  /* 0.5.25 — 착용한 전설 무기의 패시브를 전투 상태 칩으로 표시 */
  const passiveNow = equippedPassive();
  if (passiveNow) {
    const chip = el('span', 'status-chip passive-chip', `✦ ${passiveNow.name}`);
    chip.title = passiveNow.short;
    chip.dataset.passive = passiveNow.id || '';
    host.append(chip);
  }
  /* 0.5.25 — 적 디버프(무거운 여파 · 철갑 진동) 남은 턴 표시 */
  if (combat.debuffs?.defDown?.turns > 0) host.append(el('span', 'status-chip debuff-chip defdown-chip', `방어 −${Math.round(combat.debuffs.defDown.pct * 100)}% · ${combat.debuffs.defDown.turns}턴`));
  if (combat.debuffs?.atkDown?.turns > 0) host.append(el('span', 'status-chip debuff-chip atkdown-chip', `공격 −${Math.round(combat.debuffs.atkDown.pct * 100)}% · ${combat.debuffs.atkDown.turns}턴`));
  if (combat.passiveCounter) host.append(el('span', 'status-chip counter-chip', `기민한 반격 준비 · 다음 공격 +${Math.round(passiveEffectOf(passiveNow, 'counterAfterGuard', 0.25) * 100)}%`));
  /* 0.5.26 — 종족 기질 칩과 동적 상태(인간 방어 반격 준비 · 드워프 생명력 35% 이하 불굴) */
  const racePassiveNow = racePassive(),
    raceFxNow = racePassiveEffects();
  /* 0.5.31 — 적 행동 전조 칩 */
  if (combat.enraged) {
    const rageChip = el('span', 'status-chip telegraph-chip', '격노');
    rageChip.title = '생명력이 절반 아래로 떨어져 더 거세고 잦게 몰아친다';
    host.append(rageChip);
  }
  if (combat.telegraph) {
    const teleChip = el('span', 'status-chip telegraph-chip', `전조 · ${combat.telegraph.label}`);
    teleChip.title = combat.telegraph.line || '';
    host.append(teleChip);
  }
  if (racePassiveNow.name) {
    const chip = el('span', 'status-chip race-chip', `✦ ${racePassiveNow.name}`);
    chip.title = racePassiveNow.short || '';
    chip.dataset.race = racePassiveNow.id || '';
    host.append(chip);
  }
  if (combat.raceGuardCounter && raceFxNow.guardCounter)
    host.append(el('span', 'status-chip counter-chip race-counter-chip', `${racePassiveNow.name} 반격 준비 · 다음 공격 +${Math.round(raceFxNow.guardCounter * 100)}%`));
  if (raceFxNow.gritThreshold && game && game.maxHp > 0 && game.hp / game.maxHp <= raceFxNow.gritThreshold)
    host.append(el('span', 'status-chip grit-chip', `${racePassiveNow.name} · 공격·방어 +${Math.round((raceFxNow.gritBonus || 0) * 100)}%`));
  if (combat.status) {
    const label = { burn: '화상', shock: '감전', slow: '둔화' }[combat.status.key] || combat.status.key;
    host.append(el('span', `status-chip status-${combat.status.key}`, `${label} ${combat.status.turns}턴`));
  }
}
function applyCombatDamage(amount) {
  if (!combat?.pack) {
    combat.hp -= amount;
    return;
  }
  let remaining = amount;
  for (const enemy of combat.pack) {
    if (enemy.hp <= 0) continue;
    const dealt = Math.min(enemy.hp, remaining);
    enemy.hp -= dealt;
    remaining -= dealt;
    if (remaining <= 0) break;
  }
  combat.hp = Math.max(0, combat.hp - amount);
}
function renderCombatMeters() {
  if (!combat) return;
  const set = (selector, value) => {
      const node = $(selector);
      if (node) node.textContent = value;
    },
    bar = (selector, value) => {
      const node = $(selector);
      if (node) node.style.width = `${Math.max(0, Math.min(100, value))}%`;
    };
  set('#combat-player-hp-text', `${combatHpHold ?? game.hp}/${game.maxHp}`);
  set('#combat-player-mp-text', `${game.mp}/${game.maxMp}`);
  /* 0.5.14 — 주인공 공격력·방어력: 실제 전투 계산(피해·피해 감소)에 쓰는 derivedStats() 값을 그대로 표시한다.
   * 0.5.15 — 몬스터 한 줄 표기(`이름 · Lv N · 공격 N · 방어 N`)처럼 `Lv N · 공격 N · 방어 N` 순서로 레벨도 함께 넣는다. */
  const heroNow = derivedStats();
  set('#combat-player-lv', String(game.level));
  set('#combat-player-atk', String(heroNow.attack));
  set('#combat-player-def', String(heroNow.defense));
  const packLeft = combat.pack ? combat.pack.filter(enemy => enemy.hp > 0).length : 0;
  set('#combat-enemy-text', `${packLeft ? `${packLeft}마리 남음 · ` : ''}${Math.max(0, combat.hp)}/${combat.maxHp}`);
  /* 좁은 화면에서는 이 두 값으로 줄여 보여 준다(style.css 0.6.7). */
  const enemyText = $('#combat-enemy-text');
  if (enemyText?.dataset) enemyText.dataset.short = `${Math.max(0, combat.hp)}/${combat.maxHp}`;
  const enemyMeta = $('#combat-enemy-meta');
  if (enemyMeta?.dataset) {
    if (packLeft) enemyMeta.dataset.short = `${packLeft}마리 남음 · 공격 ${combat.attack}`;
    else delete enemyMeta.dataset.short;
  }
  bar('#combat-player-hp', ((combatHpHold ?? game.hp) / game.maxHp) * 100);
  bar('#combat-player-mp', (game.mp / game.maxMp) * 100);
  bar('#combat-enemy-hp', (combat.hp / combat.maxHp) * 100);
  renderCombatStatuses();
  syncCombatStage();
}
/* ===== 이전 행동 다시 · 간략 로그 =====
 * 0.5.9부터 주인공의 마안·심안 설정과 능동 사용 기능은 없앴다. 마안은 전승 마법사(에하드)의
 * 이야기 배경으로만 남는다. */
function combatActionLabel(action) {
  if (action === 'attack') return '공격';
  if (action === 'defend') return '방어';
  if (action === 'skill') return '스킬';
  if (action?.startsWith('skill:')) {
    const sk = weaponSkillList()[Number(action.slice(6))];
    return sk ? sk.name : '무기 스킬';
  }
  if (action?.startsWith('spell:')) {
    const spell = DATA.spells.find(s => s.id === action.slice(6));
    return spell ? spell.name : '주문';
  }
  return '';
}
function syncRepeatActionButton() {
  const btn = $('#repeat-action');
  if (!btn) return;
  if (!lastCombatAction) {
    btn.classList.add('hidden');
    return;
  }
  btn.classList.remove('hidden');
  const strong = btn.querySelector('strong'),
    label = `이전 행동 다시 · ${combatActionLabel(lastCombatAction)}`;
  /* 0.5.19(#2362) 버그 수정 — 이 버튼에는 <strong>이 없어 라벨 갱신 분기가 늘 건너뛰어졌다. textContent로 직접 바꾼다. */
  if (strong) strong.textContent = label;
  else btn.textContent = `↻ ${combatActionLabel(lastCombatAction)} 다시`;
  btn.title = label;
}
/* 0.5.45 — 간략 로그 토글을 없애고 전투 기록은 항상 전체 로그로 보여 준다. */
function combatTurn(action) {
  if (!combat || combatBusy) return;
  const hpBeforeTurn = game.hp,
    c = combat,
    enemyLevel = c.level || game.level;
  if (action === 'flee') {
    const baseChance =
        enemyLevel <= game.level ? 100 : Math.max(5, Math.floor((game.level / enemyLevel) * 100)),
      luckBonus = Math.round(luckChanceBonus() * 100),
      chance = Math.min(100, baseChance + luckBonus);
    if (Math.random() * 100 < chance) {
      log('전투에서 빠져나왔습니다.');
      resetCombatAnimState();
      combat = null;
      crownBgm(false); // 0.5.20 — 도망 성공: 전투 BGM 페이드 아웃
      $('#combat-panel').classList.add('hidden');
      scene(
        c.after === 'field-won'
          ? 'field-fled'
          : c.after === 'field-rest'
            ? 'field-rest-fled'
            : c.after === 'dungeon-floor' || c.after === 'dungeon-boss'
              ? 'dungeon-fled'
              : c.after === 'hunt-won'
              ? 'hunt-fled'
              : c.after === 'act-gate'
                ? 'act-gate-fled'
              : c.after === 'echo-won'
                ? 'echo-fled'
              : c.after === 'seal-won'
                ? 'seal-fled'
              : String(c.after).startsWith('ending')
                ? 'finale'
                : String(c.after).startsWith('story:')
                  ? c.after.replace(/:[^:]+$/, ':fled')
                  : c.after
      );
      return;
    }
    log('도망치지 못했습니다! 발이 붙잡혀 방어 자세로 돌아섭니다.');
    action = 'defend';
  }
  window.CROWN_SEALS?.turnStart?.(c);
  const passive = equippedPassive(),
    pe = passive?.effects || {},
    raceFxNow = racePassiveEffects(),
    racePassiveNow = racePassive(),
    turnNo = Math.max(1, c.turn || 1),
    isFirstTurn = turnNo === 1,
    isFirstAttack = !c.firstAttackDone,
    firstAttackBonus = isFirstAttack ? passiveEffectOf(passive, 'firstAttackBonus') : 0,
    firstCritBonus = isFirstAttack ? passiveEffectOf(passive, 'firstCrit') : 0,
    hadDefDownAtStart = Boolean(c.debuffs?.defDown && c.debuffs.defDown.turns > 0),
    passiveAccuracy = passiveEffectOf(passive, 'accuracy') + (isFirstTurn ? passiveEffectOf(passive, 'firstTurnAccuracy') : 0),
    /* 0.5.31 — 여관 장비 손질: 다음 전투들의 첫 턴 한 번, 첫 일격이 날카롭고 받는 피해가 줄어든다 */
    careNow = window.CROWN_LEGACY?.gearCareTurnStart?.(game.campaign, isFirstTurn) || null;
  /* 0.5.26 — 재생: 착용한 방어구 전 부위의 regenHp/regenMp 합(4등급 영웅 세트 합 14) + 종족 기질(요정 마력 +2).
   * 0.5.26 이전에는 갑옷 한 부위만 읽어 유물 갑옷 재생만 적용됐다. */
  const regenStats = derivedStats(),
    gearRegenHp = Math.min(regenStats.gearRegenHp || 0, game.maxHp - game.hp),
    gearRegenMp = Math.min(regenStats.gearRegenMp || 0, game.maxMp - game.mp),
    raceRegenMp = Math.min(raceFxNow.regenMp || 0, Math.max(0, game.maxMp - game.mp - gearRegenMp)),
    regenHp = Math.max(0, gearRegenHp),
    regenMp = Math.max(0, gearRegenMp + raceRegenMp);
  if (regenHp || regenMp) {
    game.hp += regenHp;
    game.mp += regenMp;
    const regenParts = [];
    if (regenHp) regenParts.push('생명력 +' + regenHp);
    if (regenMp) regenParts.push('마력 +' + regenMp);
    log('장비·기질 재생 효과 — ' + regenParts.join(' · '), 'system');
  }
  if (raceRegenMp > 0) log(`${racePassiveNow.name} — 전투 턴마다 마력 +${raceRegenMp} 회복`, 'system');
  /* 0.5.25 — 전설 패시브의 턴 시작 회복: 성스러운 가호(매 턴 생명력 4%) · 마력 순환(매 턴 생명력 3% + 마력 1~2) */
  let passiveRegenHp = 0,
    passiveRegenMp = 0;
  if (pe.regenHpPct || pe.regenMpMin) {
    if (pe.regenHpPct) {
      const heal = Math.min(game.maxHp - game.hp, Math.max(1, Math.ceil(game.maxHp * pe.regenHpPct)));
      if (heal > 0) {
        game.hp += heal;
        passiveRegenHp = heal;
      }
    }
    if (pe.regenMpMin && game.mp < game.maxMp) {
      const lo = pe.regenMpMin,
        hi = Math.max(lo, pe.regenMpMax || lo),
        restore = Math.min(game.maxMp - game.mp, lo + Math.floor(Math.random() * (hi - lo + 1)));
      if (restore > 0) {
        game.mp += restore;
        passiveRegenMp = restore;
      }
    }
    if (passiveRegenHp || passiveRegenMp) {
      const parts = [];
      if (passiveRegenHp) parts.push(`생명력 ${passiveRegenHp}`);
      if (passiveRegenMp) parts.push(`마력 ${passiveRegenMp}`);
      log(`${passive.name} — ${parts.join(' · ')} 회복`, 'system');
    }
  }
  // 스킬 쿨다운은 턴마다 1씩 줄어든다.
  if (c.cooldowns) for (const k of Object.keys(c.cooldowns)) c.cooldowns[k] = Math.max(0, c.cooldowns[k] - 1);
  const spellId = action.startsWith('spell:') ? action.slice(6) : null,
    spell = spellId ? DATA.spells.find(x => x.id === spellId) : null;
  const skillIdx = action.startsWith('skill:') ? Number(action.slice(6)) : -1,
    weaponSkill = skillIdx >= 0 ? weaponSkillList()[skillIdx] : null;
  if (skillIdx >= 0 && !weaponSkill) {
    log('착용한 무기에 그 스킬이 없습니다.', 'system');
    renderCombatMainChoices();
    return;
  }
  if (spell) {
    if (game.mp < spell.cost) {
      log('마력이 모자랍니다. (필요 ' + spell.cost + ')', 'system');
      renderCombatMainChoices();
      return;
    }
    game.mp -= spell.cost;
  }
  if (weaponSkill) {
    if (combatCooldownOf(weaponSkill.id) > 0) {
      log(`${josa(weaponSkill.name, '은/는')} 아직 재사용 대기 중입니다. (${combatCooldownOf(weaponSkill.id)}턴)`, 'system');
      renderCombatMainChoices();
      return;
    }
    if (game.mp < weaponSkill.mp) {
      log(`마력이 모자랍니다. ${weaponSkill.name} 필요 마력 ${weaponSkill.mp}.`, 'system');
      renderCombatMainChoices();
      return;
    }
    game.mp -= weaponSkill.mp;
    const reducedCd = effectiveSkillCooldown(weaponSkill, passive),
      instantReuse = passiveEffectOf(passive, 'instantReuseChance') > 0 && Math.random() < passiveEffectOf(passive, 'instantReuseChance');
    (c.cooldowns ||= {})[weaponSkill.id] = instantReuse ? 0 : reducedCd + 1;
    log(`${josa(weaponSkill.name, '을/를')} 펼칩니다. 마력 ${weaponSkill.mp}을 쏟아 넣었습니다.`);
    if (instantReuse) log(`${passive.name} — 다음 턴에도 ${weaponSkill.name}을 바로 펼칠 수 있습니다.`);
  }
  const playerDie = rollLuckyD9(totalStat('luck')),
    monsterDie = 1 + Math.floor(Math.random() * 9),
    gap = Math.abs(playerDie - monsterDie),
    powerBonus = gap * D9_CLASH_BONUS_PER_DIFF,
    playerAdvantage = playerDie > monsterDie,
    derived = derivedStats(),
    // 명중은 한 번만 판정한다. 표시되는 명중률이 곧 실제 확률이다.
    accuracy = weaponSkill
      ? Math.min(
          ACCURACY_MAX,
          Math.max(ACCURACY_MIN, (weaponSkill.acc || 90) + (equippedItem('weapon')?.accuracyBonus || 0) + passiveAccuracy + (raceFxNow.accuracy || 0) + accuracyLevelBonus(accuracyLevelDiff(enemyLevel)))
        )
      : spell
        ? accuracyVs(enemyLevel, 'intelligence')
        : accuracyVs(enemyLevel),
    hit = action !== 'defend' && Math.random() * 100 < accuracy;
  // 마지막으로 실제 실행된 전투 행동을 기억해 '이전 행동 다시' 버튼에 연결한다.
  lastCombatAction = action;
  syncRepeatActionButton();
  /* 0.5.28 — 몰입 개편: 주사위 눈금·보정 수치를 늘어놓던 시스템 줄을 서사 한 줄로 바꿨다.
   * 0.5.29 — 무대 중앙에 9면 주사위(주인공 vs 괴물)가 데구르르 구른 뒤 실제 눈금에서 멈춘다. */
  if (action !== 'defend')
    log(gap === 0 ? '운명의 눈금이 팽팽히 맞섰다.' : playerAdvantage ? '운명의 눈금이 앞서 그대의 손이 빨랐다.' : '운명의 눈금이 괴물 쪽으로 기울었다.', 'system');
  const diceLeadMs = showDiceClash(playerDie, monsterDie, {
    heroWins: action !== 'defend' && playerDie > monsterDie,
    enemyWins: monsterDie > playerDie
  });
  const armor = derived.defense;
    let didHit = false,
    didCrit = false,
    didEvade = false,
    tookDamage = false,
    enemyActed = false,
    dealtDamage = 0;
  if (action !== 'defend' && hit) {
    const weapon = equippedItem('weapon'),
      passiveNow = weaponPassiveOf(weapon),
      critMult = 1.5 + passiveEffectOf(passiveNow, 'critDamage') + derived.critDamage / 100,
      critical = Math.random() * 100 < criticalVs(enemyLevel, derived.critical) + (weaponSkill?.critBonus || 0) + firstCritBonus,
      base = spell
        ? Math.floor((derived.magicAttack + spell.power) * (spell.scale || 1)) +
          Math.floor(Math.random() * 4)
        : 2 + Math.floor(Math.random() * 4) + derived.attack,
      triggered = weapon?.specialSkill && Math.random() * 100 < weapon.specialSkill.chance,
      // 어린 시절·순례에서 남긴 선택이 전투에도 되돌아온다
      goblinEdge = game.flags.goblins && c.category === '고블린형' ? 1.1 : 1,
      dragonEdge = game.flags.dragon && (c.category === '용족' || c.name.includes('용')) ? 1.15 : 1,
      /* 0.5.25 — 전설 패시브 피해 보정: 왕도의 기품 · 피의 갈증 · 처형인의 숨결 · 저격의 집중 · 기민한 반격 */
      hpRatioNow = game.maxHp > 0 ? game.hp / game.maxHp : 1,
      enemyRatioNow = combat.maxHp > 0 ? combat.hp / combat.maxHp : 1,
      highHpAt = passiveEffectOf(passiveNow, 'highHpThreshold'),
      lowHpAt = passiveEffectOf(passiveNow, 'lowHpThreshold'),
      execAt = passiveEffectOf(passiveNow, 'executeThreshold'),
      counterAt = c.passiveCounter ? passiveEffectOf(passiveNow, 'counterAfterGuard') : 0,
      passiveNotes = [],
      raceNotes = [];
    let passiveMult = levelEdge(enemyLevel).dealt,
      raceMult = 1;
    /* 0.6.6 — 세트·옵션: 스킬 피해 · 우두머리 피해 · 방어 뒤 첫 공격 */
    if (derived.skillPct && (weaponSkill || spell)) passiveMult *= 1 + derived.skillPct / 100;
    if (derived.bossPct && monsterIsBossOf(c)) passiveMult *= 1 + derived.bossPct / 100;
    if (derived.guardPct && c.setGuard) {
      passiveMult *= 1 + derived.guardPct / 100;
      log('막아 낸 힘을 그대로 되돌려 줍니다.', 'system');
    }
    if (highHpAt && hpRatioNow >= highHpAt) {
      const b = passiveEffectOf(passiveNow, 'highHpBonus');
      passiveMult *= 1 + b;
      passiveNotes.push(`${passiveNow.name} 공격 +${Math.round(b * 100)}%`);
    }
    if (lowHpAt && hpRatioNow <= lowHpAt) {
      const b = passiveEffectOf(passiveNow, 'lowHpBonus');
      passiveMult *= 1 + b;
      passiveNotes.push(`${passiveNow.name} 공격 +${Math.round(b * 100)}%`);
    }
    if (execAt && enemyRatioNow <= execAt) {
      const b = passiveEffectOf(passiveNow, 'executeBonus');
      passiveMult *= 1 + b;
      passiveNotes.push(`${passiveNow.name} 피해 +${Math.round(b * 100)}%`);
    }
    if (firstAttackBonus) {
      passiveMult *= 1 + firstAttackBonus;
      passiveNotes.push(`${passiveNow.name} 첫 공격 +${Math.round(firstAttackBonus * 100)}%`);
    }
    if (counterAt) {
      passiveMult *= 1 + counterAt;
      passiveNotes.push(`${passiveNow.name} +${Math.round(counterAt * 100)}%`);
    }
    /* 0.5.26 — 종족 기질 피해 보정(인간: 방어 후 반격 +30% · 드워프: 물리 +12% · 생명력 35% 이하 시 +15% · 방어 무시 +15%) */
    if (raceFxNow.guardCounter && c.raceGuardCounter) {
      raceMult *= 1 + raceFxNow.guardCounter;
      raceNotes.push(`${racePassiveNow.name} 방어 반격 +${Math.round(raceFxNow.guardCounter * 100)}%`);
    }
    if (raceFxNow.gritThreshold && hpRatioNow <= raceFxNow.gritThreshold) {
      raceMult *= 1 + raceFxNow.gritBonus;
      raceNotes.push(`${racePassiveNow.name} 불굴 공격 +${Math.round(raceFxNow.gritBonus * 100)}%`);
    }
    if (raceFxNow.physicalDamage && !spell) {
      raceMult *= 1 + raceFxNow.physicalDamage;
      raceNotes.push(`${racePassiveNow.name} 물리 +${Math.round(raceFxNow.physicalDamage * 100)}%`);
    }
    if (raceFxNow.armorPen) raceNotes.push(`${racePassiveNow.name} 방어 무시 +${raceFxNow.armorPen}%`);
    const rawDamage = Math.floor(
        base *
          (critical ? critMult : 1) *
          (triggered ? 1 + weapon.specialSkill.bonus : 1) *
          goblinEdge *
          dragonEdge *
          (careNow ? careNow.attackMult : 1)
      ),
      critPierce = critical ? passiveEffectOf(passiveNow, 'critPierce') : 0,
      pierce = Math.min(0.85, Math.max(weaponSkill?.pierce || 0, weapon?.armorPen || 0) + (raceFxNow.armorPen || 0) / 100 + critPierce),
      defDownPct = c.debuffs?.defDown?.turns > 0 ? c.debuffs.defDown.pct : 0,
      enemyDefenseAfter = Math.floor((combat.defense || 0) * (1 - defDownPct) * (1 - pierce)),
      afterDefense = Math.max(1, rawDamage - enemyDefenseAfter),
      diceMultiplier = playerAdvantage ? 1 + powerBonus : 1,
      skillMult = weaponSkill ? weaponSkill.power : 1,
      // 0.5.9 — 방어력 차감 시점 통일: 플레이어·몬스터 모두 방어력을 반영한 최종 피해에
      // d9 보정을 곱한다(플레이어는 기존 순서 유지, 몬스터를 같은 순서로 맞췄다).
      damage = Math.max(1, Math.floor(afterDefense * diceMultiplier * skillMult * passiveMult * raceMult));
    didHit = true;
    didCrit = critical;
    dealtDamage = damage;
    applyCombatDamage(damage);
    /* 0.5.28 — 괄호 수식 꼬리표 전부 제거: 결과는 서사 문장으로만 남긴다. */
    let dmgLine = critical
      ? `${combat.name}의 급소를 꿰뚫어 ${damage}의 큰 피해를 입혔습니다!`
      : `${combat.name}에게 ${damage} 피해를 줍니다.`;
    if (weaponSkill) dmgLine += ` ${josa(weaponSkill.name, '이/가')} 파고들었습니다.`;
    else if (spell) dmgLine += ` ${josa(spell.name, '이/가')} 터져 나왔습니다.`;
    if (defDownPct) dmgLine += ` ${combat.name}의 방어가 흔들립니다.`;
    if (goblinEdge > 1) dmgLine += ' 고블린 표식이 약점을 가리켰습니다.';
    if (dragonEdge > 1) dmgLine += ' 용의 맹세가 힘을 보탰습니다.';
    if (triggered) dmgLine += ` ${josa(weapon.specialSkill.name, '이/가')} 터져 나옵니다!`;
    if (careNow) dmgLine += ' 손질해 둔 무기가 첫 일격을 날카롭게 받쳐 주었습니다.';
    log(dmgLine);
    if (weaponSkill?.heal) {
      const heal = Math.min(game.maxHp - game.hp, Math.max(1, Math.ceil(damage * weaponSkill.heal)));
      if (heal > 0) {
        game.hp += heal;
        log(`${weaponSkill.name} — 상처가 아물며 생명력 ${heal}을 되찾습니다.`);
      }
    }
    // 속성 상태이상 부여: 무기 속성 또는 스킬 속성
    const statusKey = weaponSkill?.status || weapon?.element?.status || null,
      statusChance = weaponSkill?.status ? weaponSkill.chance || 35 : weapon?.element?.chance || 0,
      statusLabel = { burn: '화상', shock: '감전', slow: '둔화' }[statusKey],
      statusSource = weaponSkill?.status ? weaponSkill.name : weapon?.element?.name || '속성';
    if (statusKey && Math.random() * 100 < statusChance) {
      c.status = { key: statusKey, turns: 2, label: statusLabel };
      log(`${statusSource}의 ${josa(statusLabel, '이/가')} ${combat.name}에게 스며들어, 두 턴 동안 ${statusLabel}으로 신음하게 합니다.`);
    }
    /* ===== 0.5.25 — 전설 무기 패시브의 적중 후 효과 (모두 실제로 발동) ===== */
    if (passiveNow && combat.hp > 0) {
      // 영혼 수확 — 적중 피해 8% 흡혈
      const lifestealPct = passiveEffectOf(passiveNow, 'lifestealPct');
      if (lifestealPct) {
        const heal = Math.min(game.maxHp - game.hp, Math.max(1, Math.round(damage * lifestealPct)));
        if (heal > 0) {
          game.hp += heal;
          log(`${passiveNow.name} — 흘린 피를 되돌려 받아 생명력 ${heal}을 되찾습니다.`);
        }
      }
      // 무거운 여파 — 명중 시 적 방어 15%↓ 1턴
      const defDown = passiveEffectOf(passiveNow, 'hitDefenseDown');
      if (defDown) {
        (c.debuffs ||= {}).defDown = { pct: defDown, turns: Math.max(1, passiveEffectOf(passiveNow, 'hitDefenseDownTurns', 1)), appliedTurn: turnNo };
        log(`${passiveNow.name} — ${combat.name}의 자세가 무너지며 방어가 낮아집니다.`);
      }
      // 철갑 진동 — 적 공격력 10%↓ 1턴
      const atkDown = passiveEffectOf(passiveNow, 'hitAttackDown');
      if (atkDown) {
        (c.debuffs ||= {}).atkDown = { pct: atkDown, turns: Math.max(1, passiveEffectOf(passiveNow, 'hitAttackDownTurns', 1)), appliedTurn: turnNo };
        log(`${passiveNow.name} — 충격에 ${combat.name}의 공세가 꺾입니다.`);
      }
      // 피의 가속 — 20% 확률 추가 타격
      const extraHitChance = passiveEffectOf(passiveNow, 'extraHitChance');
      if (extraHitChance && combat.hp > 0 && Math.random() < extraHitChance) {
        const extra = Math.max(1, Math.floor(damage * passiveEffectOf(passiveNow, 'extraHitMult', 0.6)));
        applyCombatDamage(extra);
        dealtDamage += extra;
        log(`${passiveNow.name} — 이어진 한 수가 더 파고들어 ${combat.name}에게 ${extra} 피해를 줍니다.`);
      }
      // 비전 잔영 — 스킬 사용 시 25% 확률로 1회 추가 발동(마력 추가 소모 없음)
      const extraCastChance = passiveEffectOf(passiveNow, 'extraCastChance');
      if (extraCastChance && (weaponSkill || spell) && combat.hp > 0 && Math.random() < extraCastChance) {
        const extra = Math.max(1, Math.floor(damage * passiveEffectOf(passiveNow, 'extraCastMult', 1)));
        applyCombatDamage(extra);
        dealtDamage += extra;
        log(`${passiveNow.name} — 스킬이 한 번 더 메아리쳐 ${combat.name}에게 ${extra} 피해를 줍니다.`);
      }
    }
    /* 0.5.26 — 5등급 전설(용맹한 성기사) 세트 흡혈: 적중 피해의 lifesteal%만큼 생명력 회복(최대 생명력 상한) */
    const armorLifesteal = derived.lifesteal || 0;
    if (armorLifesteal > 0 && damage > 0 && game.hp < game.maxHp && combat.hp >= 0) {
      const heal = Math.min(game.maxHp - game.hp, Math.max(1, Math.round((damage * armorLifesteal) / 100)));
      if (heal > 0) {
        game.hp += heal;
        log(`용맹한 성기사의 갑옷이 피를 되돌려 생명력 ${heal}을 되찾습니다.`);
      }
    }
  } else if (action !== 'defend')
    log('공격이 빗나갔습니다.');
  /* 0.5.25 — 이번 공격·턴으로 첫 공격 판정·기민한 반격 준비를 소모하고, 적 방어 감소(무거운 여파)를 1턴 마친다 */
  if (hadDefDownAtStart && c.debuffs?.defDown && c.debuffs.defDown.appliedTurn !== turnNo) consumeCombatDebuff(c, 'defDown');
  if (action !== 'defend') {
    c.firstAttackDone = true;
    c.setGuard = false;
    c.passiveCounter = false;
    /* 0.5.26 — 인간 기질 방어 반격은 다음 공격·스킬 1회로 소모된다(빗나가도 소모). */
    if (c.raceGuardCounter) {
      c.raceGuardCounter = false;
      if (!didHit) log(`${racePassiveNow.name} — 노린 틈이 닫혀 버렸습니다.`);
    }
  }
  // 화상 틱 — 적의 반격 전에 피해를 줘 처치(승리) 판정에 포함한다.
  if (c.status?.key === 'burn' && combat.hp > 0) {
    const burnDmg = Math.max(1, Math.round(combat.maxHp * 0.04));
    applyCombatDamage(burnDmg);
    log(`화상이 번져 ${josa(combat.name, '이/가')} ${burnDmg} 피해를 입습니다.`);
  }
  /* ---------- 0.4.6 전투 모션: 계산된 결과를 비트별로 나누어 연출한다 ----------
     플레이어 공격(약 520~620ms) → 적 피격 → 적 공격(약 500ms) → 플레이어 피격 → (승리/패배/해제)
     연출이 도는 동안에는 버튼을 잠가 두 번 눌러도 같은 턴이 두 번 처리되지 않는다. */
  const won = combat.hp <= 0 ? combat : null;
  /* 0.6.5 — 우두머리는 생명력이 절반 아래로 떨어지면 격노한다. */
  if (!won && !c.enraged && !c.pack && monsterIsBossOf(c) && c.hp <= c.maxHp * BOSS_TUNING.enrageAt) {
    c.enraged = true;
    log(`${josa(c.name, '이/가')} 피를 흘리며 격노합니다. 공격이 거세지고 무거운 한 수가 더 자주 옵니다.`, 'system');
  }
  const kind = action === 'defend' ? 'guard' : weaponSkill ? 'skill' : spell ? 'spell' : 'attack';
  /* 0.5.22 — 공격 효과음이 무기 계열(검·둔기·활 등)에 따라 톤을 가볍게 달리하도록 계열을 넘긴다 */
  const sfxFamily = (() => {
    const w = equippedItem('weapon');
    return w ? weaponFamilyOf(w) : '';
  })();
  /* 활·석궁은 화살이 날아가는 만큼 타격이 조금 늦게 닿는다 */
  const archery = ARCHERY_FAMILIES.includes(sfxFamily) && (kind === 'attack' || kind === 'skill'),
    archeryLag = archery ? 130 : 0;
  const impactAt = { attack: 210, skill: 250, spell: 300, guard: 0 }[kind] + archeryLag;
  const playerBeatEnd = { attack: 520, skill: 560, spell: 620, guard: 440 }[kind] + archeryLag;
  const enemyHits = [];
  let noCounter = false;
  if (!won) {
    if (combat.freeTurns > 0) {
      combat.freeTurns--;
      log('용의 맹세 — 이번 턴 ' + combat.name + '의 반격이 용의 날개에 가로막혔습니다.');
      noCounter = true;
    } else {
      const attackers = combat.pack ? combat.pack.filter(enemy => enemy.hp > 0) : [combat],
        atkDownNow = c.debuffs?.atkDown?.turns > 0 ? c.debuffs.atkDown.pct : 0,
        /* 0.5.25 — 전설 패시브: 긴 사거리(첫 턴 회피 +15%)를 이번 턴 회피율에 반영 */
        evasionNow = Math.min(75, evasionVs(enemyLevel, derived.evasion) + (isFirstTurn ? passiveEffectOf(passive, 'firstTurnEvasion') : 0)),
        /* 0.5.31 — 적 행동 전조(다음 수가 무겁다) · 장비 손질 방어 보강 */
        telegraphNow = c.telegraph || null,
        careGuard = careNow ? careNow.incomingMult : 1;
      for (let i = 0; i < attackers.length; i++) {
        const enemy = attackers[i],
          eLevel = enemy.level || enemyLevel,
          // 0.5.9 — 무리 전투에서도 2번째 개체부터 숨은 주사위를 따로 굴리지 않고,
          // 이번 턴에 로그로 보여 준 같은 주사위 결과(monsterDie)를 모든 개체가 공유한다.
          enemyDie = monsterDie,
          enemyHasAdvantage = enemyDie > playerDie,
          enemyBonus = gap * D9_CLASH_BONUS_PER_DIFF;
        let specialMult = 1,
          specialProse = '';
        // 무리 전투에서는 각 구성원의 특수 능력을 쓴다(첫 개체만 보지 않도록).
        const special = enemy.special || combat.special,
          specialHp = combat.pack ? enemy.hp : combat.hp,
          specialMaxHp = combat.pack ? enemy.maxHp : combat.maxHp;
        /* 격노와 광폭은 겹치지 않는다 — 광폭한 우두머리는 1.3배, 나머지는 격노 배율을 쓴다. */
        if (c.enraged && special !== '광폭') specialMult *= BOSS_TUNING.enrageAttack;
        if (special === '광폭' && specialHp < specialMaxHp * 0.5) {
          specialMult *= 1.3;
          specialProse += ' 상처를 입은 괴물이 광폭해져 공세가 거세어집니다.';
        } else if (special === '맹독' && Math.random() < 0.3) {
          specialMult *= 1.2;
          specialProse += ' 맹독이 핏줄을 타고 번집니다.';
        } else if (special === '화염' && Math.random() < 0.3) {
          specialMult *= 1.2;
          specialProse += ' 불꽃이 몸을 감싸 태웁니다.';
        } else if (special === '냉기' && Math.random() < 0.3) {
          specialMult *= 1.2;
          specialProse += ' 서리가 뼈까지 파고듭니다.';
        }
        const statusMult = c.status?.key === 'shock' ? 0.75 : c.status?.key === 'slow' ? 0.85 : 1;
        if (statusMult < 1)
          specialProse += c.status.key === 'shock' ? ' 감전으로 괴물의 움직임이 굳어 있습니다.' : ' 둔화로 괴물의 몸이 무겁습니다.';
        if (atkDownNow) specialProse += ` ${passive?.name || '철갑 진동'}의 충격으로 괴물의 공세가 꺾여 있습니다.`;
        if (i === 0 && telegraphNow) specialProse += ' ' + (action === 'defend' ? telegraphNow.defendLine : telegraphNow.hitLine);
        /* 0.5.26 — 드워프 기질: 생명력 35% 이하일 때 방어 +15%(산혈의 뚝심) */
        const gritDefActive = Boolean(raceFxNow.gritThreshold && game.maxHp > 0 && game.hp / game.maxHp <= raceFxNow.gritThreshold),
          armorNow = Math.round(armor * (gritDefActive ? 1 + (raceFxNow.gritBonus || 0) : 1)),
          incoming = enemy.attack * specialMult * statusMult * (1 - atkDownNow) * (telegraphNow ? telegraphNow.mult : 1),
          enemyDiceMultiplier = enemyHasAdvantage ? 1 + enemyBonus : 1,
          reducedDamage = Math.max(
            1,
            Math.round(
              mitigatedDamage(incoming, armorNow, eLevel) *
                enemyDiceMultiplier *
                (1 - (derived.damageReduction || 0) / 100) *
                levelEdge(eLevel).taken *
                careGuard
            )
          ),
          damage =
            action === 'defend'
              ? telegraphNow
                ? Math.max(0, Math.ceil(reducedDamage * 0.05))
                : Math.random() < 0.2
                  ? 0
                  : Math.max(1, Math.ceil(reducedDamage * 0.2))
              : Math.random() * 100 < evasionNow
                ? 0
                : reducedDamage;
        game.hp -= damage;
        enemyActed = true;
        if (special === '흡혈' && damage > 0) {
          const poolCur = combat.pack ? enemy.hp : combat.hp,
            poolMax = combat.pack ? enemy.maxHp : combat.maxHp,
            drain = Math.min(poolMax - poolCur, Math.ceil(damage * 0.3));
          if (drain > 0) {
            if (combat.pack) {
              enemy.hp += drain;
              combat.hp = Math.min(combat.maxHp, combat.hp + drain);
            } else combat.hp += drain;
            specialProse += ` ${josa(enemy.name, '이/가')} 피를 빨아들여 생명력을 ${drain} 되찾습니다.`;
          }
        }
        enemyHits.push({ name: enemy.name, damage, guarded: action === 'defend' });
        if (damage) tookDamage = true;
        else if (action !== 'defend') didEvade = true;
        if (action === 'defend' && !damage)
          log('틈을 노린 방어가 ' + enemy.name + '의 공격을 완전히 흘려냈습니다.' + specialProse);
        else if (damage) {
          let hitLine =
            action === 'defend'
              ? `${enemy.name}의 공격을 방어로 받아 내고 ${damage} 피해만 입었습니다.`
              : `${enemy.name}의 공격에 ${damage} 피해를 입었습니다.`;
          if (gritDefActive) hitLine += ` ${racePassiveNow.name} — 굳은 몸이 버텨 냈습니다.`;
          hitLine += specialProse;
          log(hitLine);
        } else log(enemy.name + '의 공격을 날렵하게 피했습니다.' + specialProse);
        if (game.hp <= 0) break;
      }
      /* 0.5.25 — 철갑 진동(적 공격력 감소)은 이번 적 공격 1턴을 끝으로 소모된다 */
      if (atkDownNow) consumeCombatDebuff(c, 'atkDown');
      if (c.status) {
        c.status.turns--;
        if (c.status.turns <= 0) {
          log(`${josa(c.status.label || '상태이상', '이/가')} 가라앉았습니다.`, 'system');
          delete c.status;
        }
      }
      /* 0.5.31 — 적의 한 수가 끝나면 전조는 사라지고, 다음 턴의 전조를 이따금 굴린다 */
      if (telegraphNow) c.telegraph = null;
      if (game.hp > 0 && !c.telegraph && window.CROWN_LEGACY?.rollTelegraph) {
        const nextTele = window.CROWN_LEGACY.rollTelegraph(c, turnNo + 1);
        if (nextTele) {
          c.telegraph = nextTele;
          log(nextTele.line, 'system');
        }
      }
    }
  }
  if (!won && action === 'defend' && derived.guardPct) c.setGuard = true;
  /* 0.5.25 — 기민한 반격: 방어하거나 적 공격을 회피한 턴 뒤 다음 공격 피해 +25% */
  if (!won && passiveEffectOf(passive, 'counterAfterGuard') > 0 && (action === 'defend' || didEvade)) {
    c.passiveCounter = true;
    log(`${passive.name} — 방어 자세의 틈이 보입니다. 다음 한 수가 더 무거워집니다.`);
  }
  /* 0.5.26 — 인간 기질: 방어를 고른 턴 뒤 다음 공격·스킬 1회 피해 +30% */
  if (!won && raceFxNow.guardCounter && action === 'defend') {
    c.raceGuardCounter = true;
    log(`${racePassiveNow.name} — 방어 자세의 틈이 보입니다. 다음 한 수가 더 무거워집니다.`);
  }
  c.turn = turnNo + 1;
  const playerDied = !won && game.hp <= 0;
  if (playerDied) {
    game.hp = 1;
    const loss = Math.min(game.gold, Math.max(2, Math.ceil(game.gold * 0.1)));
    log('의식이 흐려집니다. 마지막으로 머물렀던 마을 여관에서 생명력 1로 깨어났습니다. 은화 ' + loss + '닢을 잃었습니다.');
    game.gold -= loss;
  }

  const seq = startCombatSequence(diceLeadMs);
  /* 내 생명력 막대는 적 공격이 적중하는 순간에 줄어들도록, 그 전까지는 턴 시작 시점(회복분 포함)의 값을 보여 준다. */
  combatHpHold = Math.min(game.maxHp, hpBeforeTurn + (regenHp || 0) + (passiveRegenHp || 0));
  const playerActionClass = {
    attack: 'is-attack',
    skill: 'is-skill',
    spell: 'is-cast',
    guard: 'is-guard'
  }[kind];
  const hasRegen = regenHp > 0 || regenMp > 0 || passiveRegenHp > 0 || passiveRegenMp > 0;

  /* 비트 1 — 플레이어 행동 */
  seq.at(0, () => {
    if (hasRegen) {
      renderCombatMeters();
      render();
      spawnCombatFloater(`+${regenHp + passiveRegenHp || regenMp + passiveRegenMp}`, { side: 'player', kind: 'heal' });
    }
    setStageAnimClass(playerActionClass, playerBeatEnd + 40);
    /* 공격·스킬·주문 순간 주인공 포즈를 player_*_atk.jpg로 전환(0.6.1부터는 5프레임 공격 시트를 1→5컷으로 재생, 실패 시 _atk.jpg 폴백).
     * 630ms짜리 5컷 동작이 박자 안에서 약 0.56~0.75초로 재생되도록 최소 560ms를 준다. */
    if (kind !== 'guard') setHeroAttackPose(true, Math.max(560, impactAt + 300));
  });

  if (archery) {
    const shots = kind === 'skill' ? 2 : 1,
      flight = 230;
    for (let i = 0; i < shots; i++)
      seq.at(Math.max(0, impactAt - flight - i * 70), () =>
        launchArrow({ hit: didHit, crit: didCrit, bolt: sfxFamily === 'crossbow', flight })
      );
  }
  if (kind !== 'guard') {
    seq.at(impactAt, () => {
      renderCombatMeters();
      render();
      if (didHit) {
        /* 0.5.20 — 내 공격이 맞는 순간의 소리: 치명타는 강타, 스킬·주문은 각자의 변주. 0.5.22 — 무기 계열별 베기/둔기/활 톤 */
        crownSfx(didCrit ? 'crit' : kind === 'skill' ? 'skill' : kind === 'spell' ? 'spell' : 'attack', { family: sfxFamily });
        const hitKind = didCrit ? 'crit' : kind === 'skill' ? 'skill' : kind === 'spell' ? 'spell' : 'damage',
          // 0.4.7 — 섬광 대신 타격에 어울리는 잉크화 타격 그림을 대상 위에 겹쳐 넣는다.
          impactKind = didCrit ? 'crit' : kind === 'spell' ? 'magic' : 'slash';
        setStageAnimClass('is-enemy-hit', 420);
        if (didCrit) setStageAnimClass('is-critical', 460);
        if (!archery || didCrit) spawnCombatHitImage(impactKind, { side: 'enemy' });
        spawnCombatFloater((didCrit ? '치명타 -' : '-') + dealtDamage, { side: 'enemy', kind: hitKind });
        pulseCombatHud('.combat-enemy-meter', 'is-hurt', 460);
      } else {
        crownSfx('miss'); // 0.5.20 — 빗나감: 허공을 가르는 짧은 휙
        setStageAnimClass('is-missed', 420);
        spawnCombatFloater('빗나감', { side: 'enemy', kind: 'miss' });
      }
    });
  }

  /* 적 처치: 잠깐의 쓰러짐 연출 뒤 보상·장면 전환 */
  if (won) {
    seq.at(impactAt + 200, () => setStageAnimClass('is-defeated', 760));
    seq.at(impactAt + 200 + 640, () =>
      seq.finish(() => {
        const loot = won.pack ? won.pack.flatMap(enemy => gainMonsterLoot(enemy)) : gainMonsterLoot(won),
          /* 0.5.18 — 은화 보상도 MONSTER_GRADE_WEIGHTS의 gold 가중치를 따른다. */
          goldWeight = monsterGradeWeightOf(won),
          wonLevel = won.level || game.level,
          herd = won.pack ? 1 + 0.35 * (won.pack.length - 1) : 1,
          coinValue = coinBase(wonLevel) * herd * (goldWeight.gold || 1),
          /* 0.5.26 — 인간 기질: 전투 승리 경험치·은화 +15% (반올림) */
          rewardMult = raceRewardMult(),
          coins = Math.round((Math.floor(coinValue) + (Math.random() < coinValue - Math.floor(coinValue) ? 1 : 0)) * rewardMult);
        game.gold += coins;
        if ((game.campaign?.temperBattles || 0) > 0) game.campaign.temperBattles -= 1;
        if ((game.campaign?.gearCare || 0) > 0) game.campaign.gearCare -= 1;
        const xpFactor = xpLevelFactor(won.level || game.level, game.level),
          xpGain = Math.max(1, Math.round(won.xp * xpFactor * rewardMult));
        gainXp(xpGain);
        /* 0.5.31 — 우두머리 토벌은 붉은 봉랍 연대기에 남긴다 */
        window.CROWN_LEGACY?.onCombatWin?.(won);
        combat = null;
        crownBgm(false); // 0.5.20 — 승리: 전투 BGM 페이드 아웃
        $('#combat-panel').classList.add('hidden');
        if (won.after?.startsWith('ending')) {
          /* 0.6.5 — 나르벨을 쓰러뜨려도 이야기가 끝나지 않는다. 결말은 원할 때 고른다. */
          game.flags.narbelDown = won.after === 'ending-seal' ? 'seal' : 'dark';
          openAfterglow();
          const first = !game.flags.narbelPiece;
          game.flags.narbelPiece = true;
          if (first) loot.push(DATA.items[dropLineage('lin-ash', NARBEL_LEVEL)].name);
          scene('narbel-fallen');
        }
        else if (won.after) scene(won.after);
        else render();
        log(
          `${josa(won.name, '을/를')} 쓰러뜨렸습니다 — 경험 ${xpGain}` +
            (xpFactor < 0.7 ? `(레벨 차이로 ${Math.round(xpFactor * 100)}%만)` : '') +
            (loot.length ? ` · 전리품: ${loot.join(' · ')}` : '') +
            (coins ? ` · 은화 ${coins}닢` : '') +
            (rewardMult > 1 ? ' · 전투의 재치가 보상을 불려 주었습니다.' : ''),
          'system'
        );
      })
    );
    return;
  }

  /* 막힌 반격: 플레이어 비트만 마치고 끝 */
  if (noCounter) {
    seq.at(playerBeatEnd, () =>
      seq.finish(() => {
        renderCombatMeters();
        renderCombatMainChoices();
        render();
      })
    );
    return;
  }

  /* 비트 2 — 적 공격과 플레이어 피격 */
  const enemyBeatStart = playerBeatEnd;
  const enemyImpactAt = enemyBeatStart + 170;
  seq.at(enemyBeatStart, () => setStageAnimClass('is-enemy-turn', 430));
  enemyHits.forEach((hit, i) => {
    seq.at(enemyImpactAt + i * 90, () => {
      if (i === 0) combatHpHold = null;
      renderCombatMeters();
      render();
      if (hit.damage > 0) {
        /* 0.5.20 — 적의 공격이 닿는 순간: 방어로 받아낸 타격(guard)과 그냥 맞은 타격(enemyAttack)을 구분한다 */
        crownSfx(hit.guarded ? 'guard' : 'enemyAttack');
        setStageAnimClass('is-hit', 470);
        spawnCombatHitImage('claw', { side: 'player' });
        spawnCombatFloater((hit.guarded ? '방어 -' : '-') + hit.damage, {
          side: 'player',
          kind: hit.guarded ? 'guard' : 'damage'
        });
        pulseCombatHud('.combat-player-vitals', 'is-hurt', 480);
      } else if (hit.guarded) {
        crownSfx('guardBlock'); // 0.5.20 — 완전 방어: 방패로 통째로 흘리는 맑은 금속음
        setStageAnimClass('is-guard', 440);
        spawnCombatFloater('완전 방어', { side: 'player', kind: 'guard' });
      } else {
        crownSfx('evade'); // 0.5.20 — 민첩 회피: 공기를 가르며 빠져나가는 휙
        setStageAnimClass('is-evade', 420);
        spawnCombatFloater('회피', { side: 'player', kind: 'miss' });
      }
    });
  });
  const lastImpact = enemyImpactAt + Math.max(0, enemyHits.length - 1) * 90;
  seq.at(lastImpact + 330, () =>
    seq.finish(() => {
      renderCombatMeters();
      renderCombatMainChoices();
      render();
      if (playerDied) {
        combat = null;
        crownBgm(false); // 0.5.20 — 패배: 전투 BGM 페이드 아웃
        $('#combat-panel').classList.add('hidden');
        scene('death-return');
        render();
      }
    })
  );
}

const ENDING_TEXTS = {
  seal: '당신은 은빛 고리를 봉인의 심장 — 잿빛 심장에 바칩니다. ‘만물의 현자’라 불리던 선대 에하드가 그러했듯, 드래곤의 알은 다시 깊은 잠에 듭니다. 별은 다시 빛나고 용화염 문은 굳게 닫혔습니다. 사람들은 당신을 기억하지 못하지만, 살아남은 숲과 산은 매해 첫눈에 당신의 이름을 노래합니다. 500년 전 마지막 에하드가 그러했듯, 당신은 아무에게도 얼굴을 보이지 않은 채 다음 계승의 씨앗을 남깁니다.',
  oath: '당신은 500년 전 ‘붉은 밤’의 오해를 풀고, 재비늘 용의 맹세와 펠쿠노스의 옛 불꽃으로 ‘용화염 문’을 엽니다. 드라고니아 — 페르소스 — 세이룬 왕도로 이어져 온 옛 왕도에 인간·요정·드워프 세 지방의 사절이 다시 모입니다. 세이룬의 <붉은 밤의 장>, 은잎의 <잃어버린 뿌리의 노래>, 돌숨의 <닫힌 문의 맹세>는 서로 다른 대목이 지워지고 “그 밤 유물은 어느 왕국의 손에도 남지 않았다”는 한 줄로 다시 쓰입니다. 세 지방은 에하드의 흔적을 나누어 품고, 잿빛 심장 앞에 어깨를 나란히 섭니다. 500년 만의 서약이 새로운 시대의 첫 장을 열었습니다.',
  echad: '당신은 은빛 고리를 통해 선대 에하드가 남긴 유산을 온전히 이어받습니다. 500년 전 ‘붉은 밤’에 끊겼던 계승이 다시 이어지고, 당신은 다음 천 년의 ‘에하드’로서 잿빛 심장과 신들의 무덤을 지켜보는 감시자가 됩니다. 만물의 꿰뚫는 마안은 선대 현자들만의 유산으로 남고, 아무도 당신의 얼굴을 실제로 본 적이 없다는 전설이 오늘 다시 시작됩니다.',
  /* 0.5.31 — 다중 결말: 혈통의 화해 · 한 혈통의 패권 */
  harmony: '당신은 500년 전 ‘붉은 밤’의 오해를 완전히 걷어 내고, 세 지방이 나눠 지녔던 옛 유산 세 조각을 잿빛 심장 앞에 나란히 놓습니다. 마지막 에하드가 세 조각으로 나누어 숨긴 것은 유물을 감추기 위해서가 아니라, 하나의 왕관이 되었을 때만 잿빛 심장을 다시 잠재울 수 있었기 때문입니다. 강 지방의 봉랍, 은잎의 노래, 돌숨의 룬이 한 장의 서약 위에 겹쳐지자 용화염 문이 스스로 열리고 잿빛 심장은 오래된 잠으로 돌아갑니다. 세 지방의 사절은 드라고니아 — 페르소스 — 세이룬 왕도로 이어진 옛 왕도에 모여 “그 밤 유물은 어느 왕국의 손에도 남지 않았다”는 한 줄 위에 세 개의 붉은 봉랍을 나란히 찍습니다. 혈통의 화해 — 500년 만에 세 지방은 처음으로 같은 문장을 쓰게 되었습니다.',
  hegemony: '당신은 고향의 혈통을 앞세워 잿빛 심장 앞에 서고, 옛 유산의 진실을 무기 삼아 다른 두 지방의 입을 막습니다. 강 지방의 깃발이, 은잎의 활이, 혹은 돌숨의 망치가 세 지방의 왕관 위에 높이 꽂힙니다. 잿빛 심장은 잠들었지만 서약문에는 한 혈통의 이름만이 크게 적혔고, 다른 두 지방의 노래는 조용히 낮아집니다. 500년 전의 오해를 푼 것이 아니라, 오해를 이긴 자의 기록으로 다시 쓴 것입니다. 왕관은 하나가 되었으나, 그 왕관 아래의 마음들은 아직 다른 꿈을 꿉니다.',
  dark: '검은 문 너머의 유혹을 꺾고 세계를 지켜냈습니다. 상처 입은 마을은 살아남았고, 당신의 이름은 세 종족이 함께 부르는 노래가 됩니다. 다만 잿빛 심장은 아직 용암 속에서 고동치고, 500년 전의 오해도 풀리지 않은 채 남아 있습니다.'
};
const ENDING_LABELS = {
  seal: '고독한 봉인 수호',
  oath: '500년 만의 서약',
  echad: '에하드의 계승',
  dark: '검은 문의 유혹을 꺾은 자',
  harmony: '혈통의 화해',
  hegemony: '한 혈통의 패권',
};
const ENDING_MEMORIES = {
  seal: '당신은 어딘가에서 잿빛 심장에 은빛 고리를 새기고 조용히 사라진 이의 꿈을 꾼 적이 있습니다.',
  oath: '당신은 어딘가에서 세 지방의 사절이 용화염 문 앞에 어깨를 나란히 선 노래를 들은 적이 있습니다.',
  echad: '당신은 어딘가에서 은빛 고리를 손에 쥔 이가 오래 잠든 감시의 길을 잇는 꿈을 꾼 적이 있습니다.',
  dark: '당신은 어딘가에서 검은 문 앞에서 이를 악물고 버텨 낸 기억을 간직하고 있습니다.',
  harmony: '당신은 어딘가에서 세 지방의 사절이 같은 붉은 봉랍을 나란히 찍는 꿈을 꾼 적이 있습니다.',
  hegemony: '당신은 어딘가에서 한 혈통의 깃발이 세 지방 위에 높이 꽂히는 풍경을 본 적이 있습니다.',
};
/* ===== 다회차 결말 계승 — 지금까지 본 결말을 기기에 기록한다 =====
 * 저장 슬롯과 별개인 작은 연대기 키(crown-of-ash-endings-v1)에 결말 종류별 횟수와 마지막 결말을 남긴다.
 * 다음 회차 시작 시 기억 문장·보너스 스탯 1점·첫 화면 열람 표시로 이어진다. */
const ENDINGS_KEY = 'crown-of-ash-endings-v1';
function readEndingChronicle() {
  try {
    const raw = JSON.parse(localStorage.getItem(ENDINGS_KEY) || 'null');
    if (raw && raw.seen && typeof raw.seen === 'object') return raw;
  } catch (error) {
    /* 기록을 읽을 수 없으면 빈 기록으로 시작한다 */
  }
  return { seen: {}, runs: 0, lastKind: null };
}
function recordEndingSeen(kind) {
  if (!kind || !ENDING_LABELS[kind]) return null;
  const data = readEndingChronicle();
  const prev = data.seen[kind] || { count: 0, firstAt: null, lastAt: null };
  const now = new Date().toISOString();
  data.seen[kind] = { count: (prev.count || 0) + 1, firstAt: prev.firstAt || now, lastAt: now };
  data.runs = Object.values(data.seen).reduce((n, x) => n + (x.count || 0), 0);
  data.lastKind = kind;
  try {
    localStorage.setItem(ENDINGS_KEY, JSON.stringify(data));
  } catch (error) {
    /* 저장 공간을 쓸 수 없으면 이번 화면에만 반영한다 */
  }
  return data;
}
function endingMemorySummary() {
  const data = readEndingChronicle();
  const kinds = Object.keys(data.seen || {}).filter(k => ENDING_LABELS[k] && data.seen[k]?.count > 0);
  if (!kinds.length) return null;
  return { data, kinds, runs: data.runs || kinds.length };
}
function updateEndingMemoryUI() {
  const host = $('#ending-memory');
  if (!host) return;
  const memory = endingMemorySummary();
  if (!memory) {
    host.classList.add('hidden');
    host.textContent = '';
    return;
  }
  host.classList.remove('hidden');
  const parts = memory.kinds.map(k => ENDING_LABELS[k]);
  const last = ENDING_LABELS[memory.data.lastKind] || '';
  host.innerHTML = `<span class="memory-mark" aria-hidden="true">✦</span> 이전 여정의 기억 — ${parts.join(' · ')}${last ? ` · 마지막 길은 ‘${last}’였다` : ''}`;
}
function endingStandings() {
  const W = window.CROWN_WORLD;
  if (!W?.kingdoms || typeof v43StandingFor !== 'function') return [];
  return W.kingdoms.map(k => {
    const st = v43StandingFor(k.id);
    return {
      name: k.name,
      score: st.score,
      basis: st.basis.length ? st.basis.join(' · ') : '아직 쌓인 인연이 없음'
    };
  });
}
function endingSummaryLine() {
  const f = game.flags || {},
    ev = f.events || {},
    kept = [];
  if (f.trust) kept.push('마을의 신뢰');
  if (f.villagers) kept.push('구해 낸 사람들');
  if (f.relic) kept.push('봉인의 조각');
  if (f.dragon) kept.push('용의 맹세');
  if (f.waystone) kept.push('옛 경계석의 맹약');
  if (f.goblins) kept.push('고블린 표식');
  const evDone = ['forest', 'forge', 'dragon'].filter(k => ev[k]).length;
  if (evDone) kept.push(`세 지방 성소의 사건 ${evDone}곳`);
  /* 0.5.31 — 옛 유산 퀘스트 */
  const campNow = game.campaign || {};
  const legacyDone = ['river', 'leaf', 'stone'].filter(k => campNow.legacyQuests?.[k]).length;
  if (legacyDone) kept.push(`옛 유산 ${legacyDone}편`);
  kept.push(`걸어온 길 ${V43_ROUTE_LABEL[game.route] || '정하지 않음'}`);
  return kept.join(' · ');
}
function endingChoiceHint(kind) {
  if (['harmony', 'hegemony'].includes(kind) && window.CROWN_LEGACY?.endingHint)
    return window.CROWN_LEGACY.endingHint(kind);
  const f = game.flags || {},
    ev = f.events || {},
    evDone = ['forest', 'forge', 'dragon'].filter(k => ev[k]).length;
  if (kind === 'seal') {
    const parts = [];
    if (f.relic) parts.push('봉인의 조각');
    if (f.dragon) parts.push('용의 맹세');
    if (f.villagers) parts.push('구해 낸 사람들');
    if (f.trust) parts.push('마을의 신뢰');
    return parts.length ? `${parts.join(' · ')}가 힘을 보탭니다` : '모은 인연 없이 홀로 심장을 잠재웁니다';
  }
  if (kind === 'oath') {
    const parts = [evDone ? `세 지방 성소의 사건 ${evDone}곳` : '성소의 사건은 아직 풀지 못함'];
    if (f.trust) parts.push('촌장의 신뢰');
    if (f.villagers) parts.push('구해 낸 사람들');
    if (f.relic) parts.push('봉인의 조각');
    if (f.dragon) parts.push('용의 맹세');
    return parts.join(' · ');
  }
  if (kind === 'echad') {
    const parts = [];
    if (f.waystone) parts.push('옛 경계석의 맹약');
    if (f.goblins) parts.push('고블린 표식');
    if (f.relic) parts.push('봉인의 조각');
    if (f.dragon) parts.push('용의 맹세');
    return parts.length ? `${parts.join(' · ')}가 계승의 길을 엽니다` : '쌓아 온 단서 없이 계승의 길을 잇습니다';
  }
  return '';
}
function endingFightText(after) {
  return after === 'ending-seal' ? ENDING_TEXTS.seal : ENDING_TEXTS.dark;
}
function ending(text, kind = '') {
  document.body.classList.add('ending-view');
  openAfterglow();
  game.endingKind = kind;
  if (kind) recordEndingSeen(kind);
  game.location = '새 연대기의 첫 장';
  $('#story-title').textContent = `당신의 결말${ENDING_LABELS[kind] ? ' · ' + ENDING_LABELS[kind] : ''}`;
  $('#story-feed').replaceChildren();
  log(text);
  const echoes = [],
    ev = game.flags.events || {};
  if (game.route === 'explore')
    echoes.push('첫 걸음으로 국경 길목의 괴물 흔적을 쫓은 일은 변경의 순례자들 사이에 오래 회자되었습니다.');
  if (game.route === 'guard')
    echoes.push('첫 걸음으로 나루의 사람들을 지켜 낸 일은 변경 사람들 사이에 오래 회자되었습니다.');
  if (game.flags.waystone)
    echoes.push(
      '첫 길에 오른 날 국경의 옛 경계석에 손을 얹어 읽은 세 갈래 맹약은 세 봉인의 위치를 잇는 첫 기억으로 남았습니다.'
    );
  if (game.flags.trust)
    echoes.push('마을 사람들과 쌓은 신뢰는 전후의 피란민을 돌보는 상호부조의 약속으로 이어졌습니다.');
  if (game.flags.goblins)
    echoes.push(
      '국경에서 읽어 낸 고블린 표식은 남은 무리가 다시 봉인을 파헤치지 못하도록 경계하는 데 쓰였습니다.'
    );
  if (game.flags.villagers)
    echoes.push('나루에서 구한 사람들은 세 지방 사이의 소식을 전하는 길잡이가 되었습니다.');
  if (ev.forest === 'fought')
    echoes.push('아르실라의 사원을 수호자와 함께 지켜 낸 일은 은잎 숲지방의 새벽 노래가 되었습니다.');
  if (ev.forest === 'outwit')
    echoes.push('뿌리 틈으로 봉인 조각을 먼저 빼낸 영리함은 요정 수호자들의 오랜 이야깃거리가 되었습니다.');
  if (ev.forge === 'fought')
    echoes.push('돌심장 성도의 화덕을 오크로부터 지켜 낸 이름은 드워프의 모루에 새겨졌습니다.');
  if (ev.forge === 'outwit')
    echoes.push('장인 라그니와 함께 바로잡은 룬 순서는 산맥의 모든 화덕에 전해졌습니다.');
  if (ev.dragon === 'fought')
    echoes.push('세이룬 왕도 밖에서 용의 새끼를 쓰러뜨린 전투는 왕실 연대기에 한 줄 기록되었습니다.');
  if (game.flags.relic)
    echoes.push('숲과 산에서 모은 봉인의 조각은 에하드의 흔적이 잿빛 심장을 잠재우는 열쇠였음을 증명했습니다.');
  if (game.flags.dragon)
    echoes.push('재비늘 용은 맹세를 지켜 봉인에서 흘러나온 마지막 불꽃을 거두었습니다. 그 불꽃은 펠쿠노스의 옛 피를 이은 용화염 문의 열쇠가 되었습니다.');
  if (kind === 'oath' && game.flags.trust)
    echoes.push('고향에서 쌓은 신뢰의 평판은 500년 만의 서약에 첫 번째 인장을 찍었습니다.');
  if (kind === 'oath' && game.flags.villagers)
    echoes.push('나루에서 구한 사람들은 세 지방의 사절을 잇는 첫 다리가 되었습니다.');
  if (kind === 'oath' && ev.forest && ev.forge && ev.dragon)
    echoes.push('세 지방 성소의 주요 사건을 모두 겪은 순례자로서, 당신은 세 지방의 서명을 직접 이끌어 냈습니다.');
  if (kind === 'seal' && game.flags.relic)
    echoes.push('모은 봉인의 조각은 잿빛 심장에 은빛 고리를 새기는 데 쓰였습니다.');
  if (kind === 'seal' && game.flags.dragon)
    echoes.push('재비늘 용의 맹세가 잿빛 심장의 마지막 불꽃을 거두는 데 힘을 보탰습니다.');
  if (kind === 'echad' && game.flags.waystone)
    echoes.push('첫 길에 오른 날 만진 옛 경계석의 맹약은 계승자가 처음으로 읽어 낸 세 지방의 약속이 되었습니다.');
  if (kind === 'echad' && game.flags.goblins)
    echoes.push('국경에서 익힌 발자국 읽기는 계승의 첫 시험이 되었습니다.');
  if (kind === 'echad' && game.flags.relic)
    echoes.push('숲과 산의 봉인 조각은 은빛 고리와 맞물려 끊겼던 계승을 온전히 이었습니다.');
  if (kind === 'oath')
    echoes.push(
      '500년 전 ‘붉은 밤’을 다르게 기억하던 세 지방은 서로의 기록을 맞대어 마지막 한 줄 — “그 밤 유물은 어느 왕국의 손에도 남지 않았다” — 을 함께 확인했습니다. 그 한 줄이 500년의 오해를 닫는 첫 서명이 되었습니다.'
    );
  if (kind === 'echad')
    echoes.push(
      '500년 전 마지막 에하드가 유물을 나누어 숨기며 끊어 버린 계승이, 당신의 은빛 고리와 선대의 유산이 맞물리며 다시 이어졌습니다.'
    );
  if (kind === 'seal')
    echoes.push(
      '신들의 무덤 용암에 다시 잠든 잿빛 심장 위로, 선대 에하드가 그러했듯 아무도 당신의 이름을 부르지 않는 봉인이 새겨졌습니다.'
    );
  const kindEchoes = {
    seal: [
      '‘만물의 현자’의 길을 따라, 당신은 잿빛 심장을 다시 잠재웠습니다. 천 년 전 에하드가 그러했듯, 세상은 당신의 이름을 모른 채 평화를 누립니다.'
    ],
    oath: [
      '500년 전 에하드의 흔적을 둘러싸고 갈라섰던 세 지방은 용화염 문 앞에서 다시 하나의 서약을 맺었습니다.',
      '드라고니아 — 페르소스 — 세이룬 왕도로 이어진 옛 왕도에 울린 종소리는 세 지방이 함께 부르는 새 노래가 되었습니다.'
    ],
    echad: [
      '은빛 고리가 선대의 유산과 완전히 맞물려, 500년 만에 감시의 계승이 다시 열렸습니다.',
      '온 세상에 하나되어 언제 어디에나 존재하는 자 — 다음 천 년의 에하드는 오늘, 아무도 모르는 채 시작되었습니다.'
    ],
    dark: ['잿빛 심장은 아직 잠들지 않았습니다. 누군가는 다시 용화염 문 앞에 서야 할 것입니다.']
  };
  for (const line of kindEchoes[kind] || []) echoes.push(line);
  /* 0.5.31 — 옛 유산 · 봉랍 기록을 반영한 후일담 */
  const legacyEpilogue = window.CROWN_LEGACY?.endingEpilogue?.(kind) || [];
  for (const line of legacyEpilogue) echoes.push(line);
  // 결말 종류에 따라 신뢰·사람들·봉인·용의 맹세가 어떻게 쓰였는지 더 분명하게 남긴다.
  if (kind === 'dark') {
    if (game.flags.trust)
      echoes.push('마을에서 쌓은 신뢰가 검은 문의 유혹 앞에서 당신을 붙들어 준 마지막 닻이 되었습니다.');
    if (game.flags.villagers)
      echoes.push('나루에서 구해 낸 사람들의 얼굴이 흔들리는 순간에도 손을 놓지 않게 했습니다.');
    if (game.flags.relic)
      echoes.push('봉인의 조각은 나르벨의 검은 불꽃을 잠시 멈추게 했지만, 500년의 오해까지 풀지는 못했습니다.');
    if (game.flags.dragon)
      echoes.push('재비늘 용의 맹세가 마지막 반격을 가로막아 주었습니다.');
    if (ev.forest || ev.forge || ev.dragon)
      echoes.push('세 지방 성소에서 겪은 사건의 기억은 상처 입은 마을을 다시 일으키는 씨앗으로 남았습니다.');
    if (game.flags.waystone && game.flags.goblins)
      echoes.push('옛 경계석의 맹약과 국경에서 읽은 고블린 표식은 잿빛 심장의 위치를 가리키는 마지막 단서가 되었습니다.');
  }
  if (kind === 'seal') {
    if (game.flags.trust)
      echoes.push('마을 사람들과 쌓은 신뢰는 잊혀 가는 이름 대신 사람들이 서로를 돌보는 마을의 약속이 되었습니다.');
    if (game.flags.villagers)
      echoes.push('나루에서 구해 낸 사람들은 세 지방의 피란민을 맞아들인 첫 번째 마을을 세웠습니다.');
    if (ev.forest && ev.forge && ev.dragon)
      echoes.push('세 지방 성소에서 맺은 인연이 봉인의 조각과 용의 맹세를 하나로 이어, 잿빛 심장을 잠재우는 의식이 완성되었습니다.');
  }
  if (kind === 'oath') {
    if (game.flags.relic)
      echoes.push('숲과 산에서 모은 봉인의 조각이 500년 만의 서약문에 박혀 용화염 문 앞에서 빛났습니다.');
    if (game.flags.dragon)
      echoes.push('재비늘 용의 맹세가 용화염 문에 첫 불꽃을 지폈습니다.');
  }
  if (kind === 'echad') {
    if (game.flags.dragon)
      echoes.push('재비늘 용의 맹세가 계승자가 처음으로 들여다본 봉인의 불꽃이 되었습니다.');
    if (game.flags.trust)
      echoes.push('마을 사람들과 쌓은 신뢰는 계승자가 사람의 마음에 닿은 첫 번째 시선이 되었습니다.');
    if (game.flags.villagers)
      echoes.push('나루에서 구해 낸 사람들은 다음 천 년 동안 감시자가 지켜볼 첫 번째 얼굴들이 되었습니다.');
    if (ev.forest && ev.forge && ev.dragon)
      echoes.push('세 지방 성소에서 본 봉인의 흔적이 계승자의 기록에 온전히 새겨져, 세 지방의 오해를 꿰뚫는 단서가 되었습니다.');
  }
  if (echoes.length) {
    log('당신의 선택이 남긴 흔적', 'system');
    for (const echo of echoes) log(echo);
  }
  const standings = endingStandings();
  if (standings.length) {
    log('세 지방의 신뢰 — 여정의 인연');
    for (const s of standings) log(`${s.name}의 신뢰 ${s.score} — ${s.basis}`);
  }
  log(`여정을 돌아보며 — ${endingSummaryLine()}`);
  const memory = endingMemorySummary();
  if (memory)
    log(`지난 여정의 기억 — ${memory.kinds.map(k => ENDING_LABELS[k]).join(' · ')}. 그 기억이 이번 이야기에도 깃들어 있습니다.`);
  log(`지금까지의 여정 — 레벨 ${game.level} · 경험 ${game.xp} · 은화 ${game.gold}닢 · 지닌 물건 ${game.inventory.length}개`);
  /* 0.5.31 — 마지막 장을 붉은 봉랍 연대기에 남기고, 한 권짜리 여정기 책을 결말 화면에 펼친다 */
  window.CROWN_LEGACY?.recordEnding?.(kind);
  window.CROWN_LEGACY?.appendEndingBook?.($('#story-feed'));
  $('#story-choices').replaceChildren();
  const go = storyChoiceButton('여정을 이어 간다', '이 인물 그대로 마을로 돌아가 되살아난 우두머리들과 겨룹니다');
  go.onclick = () => continueAfterEnding();
  $('#story-choices').append(go);
  const b = storyChoiceButton('새로운 인물로 다시 시작', '다른 혈통과 선택으로 이야기를 다시 걷습니다');
  b.onclick = reset;
  $('#story-choices').append(b);
  updateEndingMemoryUI();
  render();
  /* 0.5.32 — 결말 레이아웃·선택지가 자리 잡은 뒤에 한 페이지 뷰어로 나눈다(높이를 정확히 재기 위해 마지막에 마운트) */
  window.CROWN_LEGACY?.mountEndingReader?.($('#story-feed'));
}
/* 0.5.3 — 저장은 슬롯 1개만 쓴다. 자동 저장도 같은 슬롯 1에 통합 저장한다.
 * 옛 단일 저장 키(crown-of-ash-save-v1)와 옛 자동 저장 키(crown-of-ash-autosave-v1)는
 * 슬롯 1이 비어 있거나 옛 키가 더 최근일 때 한 번만 슬롯 1로 옮겨 온다(옛 키·옛 슬롯 2·3 데이터는 지우지 않음). */
const SAVE_KEY = 'crown-of-ash-save-v1',
  LEGACY_AUTOSAVE_KEY = 'crown-of-ash-autosave-v1',
  SAVE_MIGRATED_KEY = 'crown-of-ash-save-slot-migrated-v1',
  SCHEMA_VERSION = 4,
  SLOT_KEYS = { '1': 'crown-of-ash-save-slot-1' },
  MANUAL_SLOTS = ['1'],
  SAVE_SLOT_LABELS = { '1': '저장 슬롯' };
/* 런타임에 만들어지는 아이템(보스 유물 등)은 세이브에 함께 저장하고, 불러올 때 다시 등록한다. */
function registerCustomItem(id, item) {
  DATA.items[id] = item;
  ITEM_BY_NAME[item.name] = { id, ...item };
  if (game) (game.customItems ||= {})[id] = item;
}
/* ===== 0.5.22 — 구버전 세이브의 별의 유물(보스 유물) 자동 복구 =====
 * 0.5.20 이전에 저장한 별의 유물 무기는 skills·weaponTrait·critBonus·armorPen·evasionBonus·element·family·grade가
 * 저장되지 않아 Ⅲ 스킬 메뉴에 스킬이 뜨지 않았다. 이름("… · 별의 유물")으로 원본 장비를 찾아 "빠진 필드만" 채운다.
 * 저장된 공격력·방어력·재생 수치·id·이름·설명(기존 스킬 문구)은 절대 덮어쓰지 않는다. */
const RELIC_WEAPON_SUFFIX = ' · 별의 유물',
  RELIC_ARMOR_SUFFIX = ' · 별의 수호 갑옷', // 옛 세이브의 유물 방어구는 모두 갑옷이었다
  RELIC_LEGACY_FAMILY = { sword: 'longsword', dao: 'longsword', bow: 'longbow' };
function relicBaseItem(item) {
  const name = String(item?.name || '');
  const armor = item?.slot === 'armor' || (!item?.slot && name.endsWith(RELIC_ARMOR_SUFFIX));
  const suffix = armor ? RELIC_ARMOR_SUFFIX : RELIC_WEAPON_SUFFIX;
  if (!name.endsWith(suffix)) return null;
  const baseName = name.slice(0, -suffix.length);
  /* 1) 0.5.0 이후 원본: 현재 등급 장비 이름과 정확히 같으면 그대로 찾는다 */
  for (const it of Object.values(DATA.items)) {
    if (!it || it === item || it.specialSkill) continue;
    if (it.name !== baseName) continue;
    if (armor ? it.slot === 'armor' : it.slot === 'weapon') return it;
  }
  /* 2) 0.4.x 옛 장비 이름: legacyItemNames()의 옛 ID(family-NN)로 계열·등급을 되돌린다 */
  const legacyId = window.CROWN_WORLD?.legacyItemNames ? window.CROWN_WORLD.legacyItemNames()[baseName] : null;
  const m = legacyId && /^([a-z]+)-(\d{2})$/.exec(legacyId);
  if (m) {
    const fam = RELIC_LEGACY_FAMILY[m[1]] || m[1],
      g = Math.max(1, Math.min(5, 1 + Math.floor(Number(m[2]) / 10))),
      base = DATA.items[armor ? `armor-g${g}` : `${fam}-g${g}`];
    if (base) return base;
  }
  return null;
}
function backfillRelicItem(item) {
  if (!item || typeof item !== 'object') return false;
  const name = String(item.name || '');
  const weaponRelic = item.slot === 'weapon' && (name.endsWith(RELIC_WEAPON_SUFFIX) || item.specialSkill?.name === '재의 파동');
  const armorRelic = item.slot === 'armor' && name.endsWith(RELIC_ARMOR_SUFFIX);
  if (!weaponRelic && !armorRelic) return false;
  const base = relicBaseItem(item);
  if (!base) return false;
  let changed = false;
  const fill = (key, value) => {
    if (value === undefined || value === null) return;
    const cur = item[key];
    if (cur !== undefined && cur !== null && !(cur === '' && value !== '') && !(typeof value === 'number' && !Number.isFinite(cur))) return;
    item[key] = value;
    changed = true;
  };
  if (weaponRelic) {
    /* 0.5.25 — 유물 무기의 액티브 스킬·전설 패시브를 원본 등급 규칙(4등급 액티브 1 · 5등급 액티브 1 + 패시브 1)으로 맞춘다.
     * 0.5.20 이전 유물은 스킬이 아예 없고, 0.5.24 이전 유물은 옛 스킬 2개를 들고 있으므로 둘 다 새 스킬·패시브로 교체한다.
     * 공격력·id·이름·재의 파동·강화 수치는 건드리지 않는다(아래 fill()은 비어 있는 필드만 채운다). */
    const wantSkills = (base.skills || []).map(s => ({ ...s })),
      wantPassive = base.passive ? { ...base.passive, effects: { ...(base.passive.effects || {}) } } : null,
      curSkillKey = (item.skills || []).map(s => `${s.id}:${s.name}`).join(','),
      wantSkillKey = wantSkills.map(s => `${s.id}:${s.name}`).join(','),
      curPassiveKey = item.passive ? `${item.passive.id}:${item.passive.name}:${JSON.stringify(item.passive.effects || {})}` : '',
      wantPassiveKey = wantPassive ? `${wantPassive.id}:${wantPassive.name}:${JSON.stringify(wantPassive.effects)}` : '';
    if (curSkillKey !== wantSkillKey || curPassiveKey !== wantPassiveKey) {
      item.skills = wantSkills;
      item.passive = wantPassive;
      changed = true;
    }
    fill('family', base.family);
    fill('artFamily', base.artFamily);
    fill('grade', base.grade);
    fill('gradeLabel', base.gradeLabel);
    fill('itemLevel', base.itemLevel);
    fill('weaponTrait', base.weaponTrait || '');
    fill('weaponStat', base.weaponStat);
    fill('accuracyBonus', base.accuracyBonus || 0);
    fill('critBonus', base.critBonus || 0);
    fill('armorPen', base.armorPen || 0);
    fill('evasionBonus', base.evasionBonus || 0);
    fill('magicTier', base.magicTier);
    fill('magicPower', base.magicPower);
    fill('levelReq', base.levelReq);
    if (item.element === undefined && base.element) {
      item.element = { ...base.element };
      changed = true;
    }
    if (!item.specialSkill) {
      item.specialSkill = { name: '재의 파동', chance: 20, bonus: 0.3 };
      changed = true;
    }
    /* 0.5.25 — 설명 끝의 옛 "스킬 …" 문구를 새 스킬·패시브 문구로 교체한다 */
    if (typeof item.description === 'string') {
      const head = item.description.split(' · 스킬 ')[0].split(' · 패시브 ')[0],
        tail =
          (wantSkills.length ? ` · 스킬 ${wantSkills.map(s => s.name).join(' / ')}` : '') +
          (wantPassive ? ` · 패시브 ${wantPassive.name} — ${wantPassive.short}` : ''),
        nextDescription = head + tail;
      if (item.description !== nextDescription) {
        item.description = nextDescription;
        changed = true;
      }
    }
  } else {
    fill('grade', base.grade);
    fill('gradeLabel', base.gradeLabel);
    fill('itemLevel', base.itemLevel);
    fill('setName', base.setName);
    fill('setId', base.setId);
    fill('setPiece', base.setPiece);
    fill('armorClass', base.armorClass);
    if (item.statBonus === undefined && base.statBonus) {
      item.statBonus = { ...base.statBonus };
      changed = true;
    }
    fill('hpBonus', base.hpBonus || 0);
    fill('mpBonus', base.mpBonus || 0);
    /* 0.5.26 — 새 방어구 고유 필드(4등급 영웅 재생 · 5등급 전설 흡혈)는 비어 있을 때만 원본에서 물려받는다.
     * 저장된 방어력·재생 수치·이름·id·설명은 강제로 덮어쓰지 않는다. */
    fill('regenHp', base.regenHp);
    fill('lifesteal', base.lifesteal);
    fill('levelReq', base.levelReq);
  }
  return changed;
}
function registerCustomItems(saved) {
  const found = { ...(saved.customItems || {}) };
  for (const stack of saved.inventory || []) {
    if (/^boss-relic-/.test(stack.id) && !found[stack.id] && (stack.slot || stack.name)) {
      const { count, ...item } = stack;
      found[stack.id] = item;
    }
  }
  saved.customItems = found;
  for (const [id, item] of Object.entries(found)) {
    if (/^boss-relic-/.test(id) || /별의 (유물|수호 갑옷)$/.test(item?.name || '')) backfillRelicItem(item);
  }
  for (const [id, item] of Object.entries(found)) {
    DATA.items[id] = item;
    ITEM_BY_NAME[item.name] = { id, ...item };
  }
  /* 인벤토리 쪽 복사본(수량 포함)도 복구된 값으로 맞춘다 */
  for (const stack of saved.inventory || []) {
    const item = /^boss-relic-/.test(stack.id) ? found[stack.id] : null;
    if (item && item !== stack) Object.assign(stack, item, { count: stack.count || 1 });
  }
}
/* 0.5.16(#2121) — 폐기한 하급/상급 품질 변종(-low/-high) ID를 기본 등급 장비 ID로 옮긴다. */
function stripQualityItemId(id) {
  if (!id || id === '비어 있음') return id;
  const m = /^(.+)-(low|high)$/.exec(id);
  if (!m) return id;
  return DATA.items[m[1]] ? m[1] : id;
}
function upgradeSavedCharacter(saved) {
  /* 천성(직업) 선택은 없앴다 — 이미 오른 능력치는 그대로 둔다. */
  delete saved.nature;
  delete saved.natureMilestonesApplied;
  // schemaVersion이 없는 세이브: 6능력치 모델이면 v2, 아니면 v1로 판단한다
  let version = saved.schemaVersion;
  if (!version)
    version = saved.stats && 'luck' in saved.stats && Number.isFinite(saved.bonusStatPoints) ? 2 : 1;
  if (version < 2) {
    const oldHpStat = saved.stats?.vitality || 0,
      oldMpStat = 5,
      hadBaseHp = Number.isFinite(saved.baseMaxHp),
      hadBaseMp = Number.isFinite(saved.baseMaxMp);
    saved.stats = {
      might: 5,
      agility: 5,
      vitality: 5,
      intelligence: 5,
      ...saved.stats,
      wisdom: saved.stats?.wisdom ?? 5,
      luck: saved.stats?.luck ?? 5
    };
    saved.baseMaxHp = hadBaseHp ? saved.baseMaxHp - oldHpStat * 5 : saved.maxHp - oldHpStat * 5;
    saved.baseMaxMp = hadBaseMp ? saved.baseMaxMp - oldMpStat * 3 : saved.maxMp - oldMpStat * 3;
    saved.bonusStatPoints = saved.bonusStatPoints ?? Math.max(0, (saved.level || 1) - 1);
  }
  registerCustomItems(saved);
  /* 0.5.25 — 옛 세이브의 4·5등급 무기(영웅 액티브 1 / 전설 액티브 1 + 패시브 1)를 새 스킬·패시브로 맞춘다.
   * 장비 슬롯은 ID만 저장되어 DATA.items에서 새 값을 읽으므로, 인벤토리 복사본의 skills·passive·description을 여기서 갱신한다. */
  if (Array.isArray(saved.inventory)) {
    for (const stack of saved.inventory) {
      const base = stack?.id && DATA.items[stack.id];
      if (!base || base.slot !== 'weapon' || !(base.grade >= 4)) continue;
      stack.skills = (base.skills || []).map(s => ({ ...s }));
      stack.passive = base.passive ? { ...base.passive, effects: { ...(base.passive.effects || {}) } } : null;
      if (base.description) stack.description = base.description;
    }
  }
  /* 0.5.26 — 옛 세이브의 방어구 복사본(인벤토리·유물 갑옷)에 빠진 새 필드(setId/setPiece/regenHp/lifesteal)만 원본에서 채운다.
   * 장비 슬롯은 ID만 저장되므로 DATA.items의 새 수치를 자동으로 읽는다. 저장된 값은 건드리지 않는다. */
  if (Array.isArray(saved.inventory)) {
    for (const stack of saved.inventory) {
      const base = stack?.id && DATA.items[stack.id];
      if (!base || !['helmet', 'armor', 'gloves', 'boots', 'shield'].includes(base.slot)) continue;
      if (stack.slot !== base.slot) continue;
      if (stack.regenHp === undefined && base.regenHp !== undefined) stack.regenHp = base.regenHp;
      if (stack.lifesteal === undefined && base.lifesteal !== undefined) stack.lifesteal = base.lifesteal;
      if (stack.setId === undefined && base.setId) stack.setId = base.setId;
      if (stack.setPiece === undefined && base.setPiece) stack.setPiece = base.setPiece;
    }
  }
  if (version < 3) {
    // 장비는 이름 대신 아이템 ID로 저장한다. 이름으로도 찾지 못하는 장비는 비운다.
    for (const [slot, ref] of Object.entries(saved.equipment || {})) {
      if (!ref || ref === '비어 있음' || DATA.items[ref]) continue;
      // 옛 이름 규칙으로 기록된 생성 장비는 이름 표로 새 ID를 찾는다
      saved.equipment[slot] =
        ITEM_BY_NAME[ref]?.id || window.CROWN_WORLD?.legacyItemNames?.()[ref] || '비어 있음';
    }
    saved.xpNext = xpForLevel(saved.level || 1);
  }
  if (version < 4) {
    // 0.5.0 — 옛 50단계 ilvl 장비 ID(family-NN / -low / -high)를 1~5등급 장비 ID(family-gN)로 옮긴다.
    const legacyMap = { sword: 'longsword', dao: 'longsword', bow: 'longbow' };
    const migrateId = id => {
      if (!id || id === '비어 있음' || DATA.items[id]) return id;
      const m = /^([a-z]+)-(\d{2})(?:-(low|high))?$/.exec(id);
      if (!m) return id;
      const fam = legacyMap[m[1]] || m[1],
        g = Math.max(1, Math.min(5, 1 + Math.floor(Number(m[2]) / 10))),
        base = `${fam}-g${g}`;
      const next = m[3] && DATA.items[`${base}-${m[3]}`] ? `${base}-${m[3]}` : base;
      return DATA.items[next] ? next : id;
    };
    for (const [slot, ref] of Object.entries(saved.equipment || {})) saved.equipment[slot] = migrateId(ref);
    if (Array.isArray(saved.inventory)) {
      const merged = new Map();
      for (const stack of saved.inventory) {
        if (!stack?.id) continue;
        const id = migrateId(stack.id);
        const prev = merged.get(id);
        if (prev) prev.count += stack.count || 1;
        else merged.set(id, { ...stack, id });
      }
      saved.inventory = [...merged.values()];
    }
  }
  // 0.5.16(#2121) — 0.5.0~0.5.15 세이브에 남은 '하급/상급' 품질 장비 ID(-low/-high)도 기본 등급 장비로 정리한다.
  for (const [slot, ref] of Object.entries(saved.equipment || {})) saved.equipment[slot] = stripQualityItemId(ref);
  if (Array.isArray(saved.inventory)) {
    const merged = new Map();
    for (const stack of saved.inventory) {
      if (!stack?.id) continue;
      const id = stripQualityItemId(stack.id),
        prev = merged.get(id);
      if (prev) prev.count += stack.count || 1;
      else merged.set(id, { ...stack, id });
    }
    saved.inventory = [...merged.values()];
  }
  saved.schemaVersion = SCHEMA_VERSION;
  return saved;
}
function validSavePayload(data) {
  return data?.version === 1 && data.game?.name && data.game?.campaign ? data : null;
}
/* 슬롯은 1번 하나뿐이다. 그 밖의 값('2', '3', 'auto' 등)은 null을 돌려 거절한다. */
function keyForSlot(slotId) {
  if (slotId === undefined || slotId === null || slotId === '') return SLOT_KEYS['1'];
  return String(slotId) === '1' ? SLOT_KEYS['1'] : null;
}
function readSave(key) {
  if (!key) return null;
  try {
    return validSavePayload(JSON.parse(localStorage.getItem(key) || 'null'));
  } catch {
    return null;
  }
}
function formatSaveTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function saveSummary(data, slotId = '1') {
  const c = data?.game?.campaign || {};
  return {
    id: '1',
    label: SAVE_SLOT_LABELS['1'],
    auto: false,
    exists: Boolean(data),
    savedAt: data?.savedAt || null,
    name: data?.game?.name || '',
    level: data?.game?.level || 1,
    town: c.currentTown?.name || c.lastTown?.name || data?.game?.location || ''
  };
}
/* 옛 단일 수동 저장 키와 옛 자동 저장 키를 슬롯 1로 한 번만 옮긴다.
 * 슬롯 1이 없거나 옛 키가 더 최근이면 그 내용을 슬롯 1에 쓴다. 옛 키는 지우지 않고 그대로 둔다.
 * 옛 슬롯 2·3 키는 읽지도 지우지도 않고 그대로 둔다. */
function migrateLegacySave() {
  try {
    if (localStorage.getItem(SAVE_MIGRATED_KEY) === '1') return false;
    const current = readSave(SLOT_KEYS['1']);
    const legacy = [readSave(SAVE_KEY), readSave(LEGACY_AUTOSAVE_KEY)].filter(Boolean);
    if (!legacy.length) return false;
    legacy.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
    const newest = legacy[0];
    const write = !current || String(newest.savedAt || '').localeCompare(String(current.savedAt || '')) > 0;
    if (write) localStorage.setItem(SLOT_KEYS['1'], JSON.stringify(newest));
    localStorage.setItem(SAVE_MIGRATED_KEY, '1');
    return write;
  } catch (error) {
    console.warn('Legacy save migration failed', error);
    return false;
  }
}
function listSaves() {
  migrateLegacySave();
  return [saveSummary(readSave(SLOT_KEYS['1']), '1')];
}
function newestSave() {
  migrateLegacySave();
  return readSave(SLOT_KEYS['1']);
}
function updateLoadButton() {
  const button = $('#load-saved');
  if (!button) return;
  /* 0.5.28 — 이어하기는 늘 네 번째 자리에 보이되, 저장된 여정이 없으면 잠긴 모양으로 둔다. */
  const has = Boolean(newestSave());
  button.classList.toggle('is-disabled', !has);
  button.setAttribute('aria-disabled', String(!has));
  updateEndingMemoryUI();
}
function writeSave(key) {
  if (!game?.campaign?.currentTown || !key) return false;
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, savedAt: new Date().toISOString(), game }));
    updateLoadButton();
    return true;
  } catch (error) {
    console.warn('Save failed', error);
    return false;
  }
}
function writeSaveSlot(slotId = '1') {
  const key = keyForSlot(slotId);
  return key ? writeSave(key) : false;
}
function deleteSaveSlot(slotId = '1') {
  const key = keyForSlot(slotId);
  if (!key) return false;
  try {
    localStorage.removeItem(key);
    updateLoadButton();
    return true;
  } catch (error) {
    console.warn('Delete failed', error);
    return false;
  }
}
function saveCurrentGame(slotId = '1') {
  return writeSaveSlot(slotId);
}
/* 마을 도착·갈림길·여관에서 자동 저장. 수동 저장과 같은 슬롯 1에 덮어쓴다.
 * 불러오면 마지막으로 머문 마을 또는 갈림길에서 이어진다. */
function autoSave() {
  return writeSave(SLOT_KEYS['1']);
}
function exportSaveData(data) {
  if (!validSavePayload(data)) return false;
  try {
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' }),
      link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `crown-of-ash-${data.game.name}-Lv${data.game.level}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    return true;
  } catch (error) {
    console.warn('Export failed', error);
    return false;
  }
}
function exportSave(slotId = null) {
  if (slotId !== null && slotId !== undefined && slotId !== '') {
    const key = keyForSlot(slotId);
    if (!key) return false;
    const saved = readSave(key);
    return saved ? exportSaveData(saved) : false;
  }
  if (!game?.campaign?.currentTown) return false;
  return exportSaveData({ version: 1, savedAt: new Date().toISOString(), game });
}
function parseSaveText(text) {
  const data = JSON.parse(text);
  if (!validSavePayload(data)) throw new Error('형식 오류');
  return data;
}
function importSaveText(text) {
  try {
    const data = parseSaveText(text),
      hadSave = Boolean(readSave(SLOT_KEYS['1']));
    localStorage.setItem(SLOT_KEYS['1'], JSON.stringify({ ...data, savedAt: new Date().toISOString() }));
    updateLoadButton();
    toast(`저장 파일을 가져와 저장 슬롯에 ${hadSave ? '덮어썼습니다' : '넣었습니다'}. 불러옵니다.`);
    return loadSavedGame(data);
  } catch (error) {
    toast('저장 파일을 읽을 수 없습니다. 이 게임에서 내보낸 JSON 파일인지 확인해 주세요.');
    return false;
  }
}
function loadSavedGame(payload = null) {
  try {
    const data = payload || newestSave();
    if (!data) throw new Error('저장 자료를 읽을 수 없습니다.');
    // 읽어 온 객체를 직접 고치지 않도록 복제한 뒤 예전 저장 형식을 보정한다.
    game = upgradeSavedCharacter(JSON.parse(JSON.stringify(data.game)));
    stowBlockedShield();
    resetCombatAnimState();
    combat = null;
    crownBgm(false); // 0.5.20 — 불러오기로 전투가 끊기면 BGM도 멈춘다
    $('#hero').classList.add('hidden');
    $('#setup').classList.add('hidden');
    $('#prologue').classList.add('hidden');
    $('#game').classList.remove('hidden');
    $('#combat-panel').classList.add('hidden');
    $('#character-title').textContent = game.name;
    $('#character-sub').textContent =
      (DATA.races[game.race]?.name || '여행자') + ' · ' + (DATA.races[game.race]?.village || '');
    updateHudPortrait();
    render();
    if (window.CROWN_CAMPAIGN?.resumeSaved) window.CROWN_CAMPAIGN.resumeSaved();
    else scene(game.node || 'birth');
    preloadCombatArt();
    preloadHeroRaceArt(game?.race);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  } catch (error) {
    console.warn('Load failed', error);
    toast('저장된 게임을 불러오지 못했습니다.');
    updateLoadButton();
    return false;
  }
}
function loadSlot(slotId = '1') {
  const key = keyForSlot(slotId);
  if (!key) {
    toast('저장 슬롯은 1개만 사용합니다.');
    return false;
  }
  const data = readSave(key);
  if (!data) {
    toast('저장 슬롯에 저장된 게임이 없습니다.');
    return false;
  }
  return loadSavedGame(data);
}
window.saveCurrentGame = saveCurrentGame;
window.autoSave = autoSave;
window.exportSave = exportSave;
window.GAME_HOOKS = Object.assign(window.GAME_HOOKS || {}, {
  base: { scene: sceneImpl, startCombat: startCombatImpl, gainMonsterLoot: gainMonsterLootImpl }
});
window.CROWN_SAVES = {
  slot: '1',
  slotKey: SLOT_KEYS['1'],
  list: listSaves,
  latest: newestSave,
  save: saveCurrentGame,
  writeSlot: writeSaveSlot,
  loadSlot,
  exportSlot: exportSave,
  exportCurrent: () => exportSave(),
  importText: importSaveText,
  formatTime: formatSaveTime,
  migrate: migrateLegacySave
};
function reset() {
  $('#game').classList.add('hidden');
  $('#prologue').classList.add('hidden');
  $('#setup').classList.add('hidden');
  $('#hero').classList.remove('hidden');
  $('#story-feed').replaceChildren();
  document.querySelectorAll('.journal-tab').forEach((tab, i) => tab.classList.toggle('active', i === 0));
  document
    .querySelectorAll('.journal-panel')
    .forEach(panel => panel.classList.toggle('hidden', panel.dataset.view !== 'overview'));
  game = null;
  resetCombatAnimState();
  combat = null;
  crownTown(false);
  crownBgm(false); // 0.5.20 — 첫 화면으로 돌아가면 BGM을 멈춘다
  lastCombatAction = null;
  updateLoadButton();
  updateEndingMemoryUI();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  drawSetup();
}
function toast(s) {
  const t = $('#toast');
  t.textContent = s;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1700);
}
$('#load-saved').onclick = () => {
  if (!newestSave()) {
    toast('이어갈 여정이 아직 없습니다. 새 여정을 시작해 보세요.');
    return;
  }
  loadSavedGame();
};
/* 0.5.29 — JSON 가져오기 메뉴 제거(내보내기만 설정에 조용히 유지). 내부 함수는 호환을 위해 남겨 둔다. */
if ($('#import-save')) $('#import-save').onclick = () => $('#import-file')?.click();
if ($('#import-file'))
  $('#import-file').onchange = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    file.text().then(importSaveText);
    event.target.value = '';
  };
updateLoadButton();
$('#start-adventure').onclick = () => {
  $('#hero').classList.add('hidden');
  $('#setup').classList.remove('hidden');
  preloadCharacterArt();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  $('#hero-name').focus();
};
$('#begin').onclick = begin;
$('#enter-world').onclick = () => {
  $('#prologue').classList.add('hidden');
  $('#game').classList.remove('hidden');
  $('#character-title').textContent = game.name;
  $('#character-sub').textContent = `${DATA.races[game.race].name} · ${DATA.races[game.race].village}`;
  updateHudPortrait();
  render();
  applyStoryTheme();
  scene('birth');
  preloadCombatArt();
  preloadHeroRaceArt(game?.race);
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
$('#restart').onclick = event => {
  if (game) {
    /* 0.9.7 (#10620) — 실수로 눌러도 바로 첫 화면으로 튀지 않게 한 번 확인한다.
       취소하면 현재 여정을 그대로 두고(설정 창도 닫지 않는다) 저장 기록은 건드리지 않는다. */
    const goOn =
      typeof window.confirm === 'function'
        ? window.confirm('새 여정을 시작할까요? 새 캐릭터로 첫 마을에 도착해 저장되기 전까지 이전 여정 기록은 유지됩니다.')
        : true;
    if (!goOn) {
      event?.preventDefault?.();
      return;
    }
    reset();
  } else if (!$('#setup').classList.contains('hidden')) {
    $('#setup').classList.add('hidden');
    $('#hero').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else toast('모험을 시작하고 인물을 만들어 주세요.');
};
$('#scroll-bottom').onclick = () =>
  $('#story-feed').scrollTo({ top: $('#story-feed').scrollHeight, behavior: 'smooth' });
drawSetup();
document.querySelectorAll('.journal-tab').forEach(tab =>
  tab.addEventListener('click', () => {
    document.querySelectorAll('.journal-tab').forEach(x => x.classList.toggle('active', x === tab));
    document
      .querySelectorAll('.journal-panel')
      .forEach(panel => panel.classList.toggle('hidden', panel.dataset.view !== tab.dataset.panel));
  })
);
const v43CloseEquipment = $('#close-equipment');
if (v43CloseEquipment)
  v43CloseEquipment.onclick = () => document.querySelector('.journal-tab[data-panel="overview"]')?.click();

/* 0.5.47 — 선택지 봉랍 인장에 새기는 번호를 로마 숫자로 표기한다(1~39 → I~XXXIX, 그 밖은 아라비아 숫자 폴백).
 * 키보드 단축키·aria-label·로직 번호는 아라비아 숫자 그대로 둔다. */
function toRoman(n) {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v) || v < 1) return String(n ?? '');
  if (v >= 40) return String(v);
  const table = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '', rest = v;
  for (const [val, sym] of table) {
    while (rest >= val) {
      out += sym;
      rest -= val;
    }
  }
  return out;
}
/* ===== 메인 선택지: 서사 창 안 양피지 선택지 줄(#story-choices)이 유일한 선택지 목록이다 =====
 * 0.5.3 — 선택지 아래에 따로 있던 숫자 칸을 없애고, 이 버튼이 곧 선택지가 된다. */
function storyChoiceButton(label, sub, extraClass = '') {
  const b = el('button', 'story-choice-line' + (extraClass ? ' ' + extraClass : ''));
  b.type = 'button';
  b.innerHTML = `<span class="sc-num">✧</span><span class="sc-body"><strong>${label}</strong><small>${sub || ''}</small></span>`;
  return b;
}
/* ===== 키보드 단축키: 숫자 1~9로 선택지 고르기 ===== */
function choiceButtons(root) {
  return root
    ? [...root.children].filter(
        node =>
          node.classList &&
          !node.classList.contains('hidden') &&
          (node.classList.contains('story-choice-line') || node.classList.contains('choice-button'))
      )
    : [];
}
function activeChoiceRoot() {
  /* 0.5.11 — 전투 선택지는 #combat-choices-slot으로 옮겼고, 전투 중 여부는 .combat-active로 판단한다. */
  const gameEl = $('#game');
  return gameEl && gameEl.classList.contains('combat-active') ? $('#combat-choices') : $('#story-choices');
}
function numberChoices() {
  for (const root of [$('#story-choices'), $('#combat-choices')]) {
    const combatRoot = Boolean(root) && root.id !== 'story-choices';
    choiceButtons(root).forEach((button, i) => {
      if (i >= 9) {
        button.querySelector(':scope > .key-hint')?.remove();
        return;
      }
      // 전투 선택지에만 오른쪽 숫자 단축 표시를 붙인다. 메인 선택지는 왼쪽 번호(sc-num)가 같은 역할을 한다.
      if (combatRoot) {
        let hint = button.querySelector(':scope > .key-hint');
        if (!hint) {
          hint = el('span', 'key-hint');
          hint.setAttribute('aria-hidden', 'true');
          button.append(hint);
        }
        if (hint.textContent !== String(i + 1)) hint.textContent = String(i + 1);
      }
      button.setAttribute('aria-keyshortcuts', String(i + 1));
    });
  }
}
new MutationObserver(numberChoices).observe($('#game'), { childList: true, subtree: true });
/* 0.5.11 — 숫자키 선택 단축 하나로 통합.
 *   전투 중: 1~4 → 활성 전투 선택지(공격·방어·스킬·도망, 스킬 목록이 열려 있으면 그 순서).
 *   필드·마을·사건·상점 등 비전투: 1~9 → 보이는 순서의 활성 선택지.
 *   입력 필드·모달 열림·수정 키·반복 입력·비활성 버튼은 무시한다. */
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.repeat) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (!/^[1-9]$/.test(event.key)) return;
  const target = event.target;
  if (
    target &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName || ''))
  )
    return;
  const gameEl = $('#game');
  if (!gameEl || gameEl.classList.contains('hidden')) return;
  if (document.body.classList.contains('overlay-open')) return;
  const num = Number(event.key);
  const combatNow = gameEl.classList.contains('combat-active');
  if (combatNow && (num < 1 || num > 4)) return;
  const root = combatNow ? $('#combat-choices') : $('#story-choices');
  const button = choiceButtons(root)[num - 1];
  if (button && !button.disabled) {
    event.preventDefault();
    button.click();
  }
});

/* ============================================================
   0.4.3 — 풀스크린 중세 RPG 인터페이스
   - 장면 배경 자동 전환 · 좌상단 캐릭터 HUD · 우상단 아이콘 메뉴
   - 상태/능력치 · 인벤토리/장비 · 퀘스트 · 지도 · 설정 통합 오버레이
   - 기존 render()/log()를 감싸 실제 game 상태와 실시간 연동한다
   ============================================================ */
const V43_SCENES = {
  hero_ruins: 'assets/scenes/hero_ruins.jpg',
  village_river: 'assets/scenes/village_river.jpg',
  plains_road: 'assets/scenes/plains_road.jpg',
  forest_deep: 'assets/scenes/forest_deep.jpg',
  ruins_chapel: 'assets/scenes/ruins_chapel.jpg',
  mountain_pass: 'assets/scenes/mountain_pass.jpg',
  marsh_mist: 'assets/scenes/marsh_mist.jpg',
  dungeon_cave: 'assets/scenes/dungeon_cave.jpg',
  dungeon_crypt: 'assets/scenes/dungeon_crypt.jpg',
  capital_human: 'assets/scenes/capital_human.jpg',
  capital_elf: 'assets/scenes/capital_elf.jpg',
  kingdom_leaf: 'assets/scenes/kingdom_leaf.jpg',
  kingdom_stone: 'assets/scenes/kingdom_stone.jpg',
  finale_grave: 'assets/scenes/finale_grave.jpg',
  /* 0.5.3 — 필드 일러스트 17종: 필드 이름 키워드·지형에 맞춰 배치한다. */
  field_desert: 'assets/scenes/field_desert.jpg',
  field_swamp: 'assets/scenes/field_swamp.jpg',
  field_rock_mountain: 'assets/scenes/field_rock_mountain.jpg',
  field_snow_mountain: 'assets/scenes/field_snow_mountain.jpg',
  field_cave: 'assets/scenes/field_cave.jpg',
  field_mine: 'assets/scenes/field_mine.jpg',
  field_underground: 'assets/scenes/field_underground.jpg',
  field_crypt: 'assets/scenes/field_crypt.jpg',
  field_volcano: 'assets/scenes/field_volcano.jpg',
  field_canyon: 'assets/scenes/field_canyon.jpg',
  field_lake: 'assets/scenes/field_lake.jpg',
  field_coast: 'assets/scenes/field_coast.jpg',
  field_hills: 'assets/scenes/field_hills.jpg',
  field_meadow: 'assets/scenes/field_meadow.jpg',
  field_forest_path: 'assets/scenes/field_forest_path.jpg',
  field_ruins_field: 'assets/scenes/field_ruins_field.jpg',
  field_graveyard: 'assets/scenes/field_graveyard.jpg',
  /* 0.5.16 — 필드 이동 중 나무상자 이벤트 전용 장면 */
  field_wooden_chest: 'assets/scenes/field_wooden_chest.jpg',
  /* 0.5.19(#2351) — 비전투 이동 이벤트 2종 전용 장면 */
  field_wandering_merchant: 'assets/scenes/field_wandering_merchant.jpg',
  field_fallen_cart: 'assets/scenes/field_fallen_cart.jpg'
};
const V43_PORTRAITS = {
  human: 'assets/portraits/human.jpg',
  elf: 'assets/portraits/elf.jpg',
  dwarf: 'assets/portraits/dwarf.jpg'
};
const V43_TABS = {
  status: { eyebrow: 'CHARACTER', title: '상태 · 능력치' },
  inventory: { eyebrow: 'EQUIPMENT & INVENTORY', title: '장비 · 인벤토리' },
  quest: { eyebrow: 'QUEST JOURNAL', title: '퀘스트 · 일지' },
  map: { eyebrow: 'WORLD MAP', title: '세이룬 대륙도' },
  codex: { eyebrow: 'CODEX & JOURNAL', title: '도감 · 일지' },
  settings: { eyebrow: 'SETTINGS', title: '설정 · 여정 기록' }
};
const V43_KINGDOM_BY_RACE = { human: 'river', elf: 'leaf', dwarf: 'stone' };
const V43_EVENT_BY_KINGDOM = { river: 'dragon', leaf: 'forest', stone: 'forge' };
const V43_EVENT_TITLES = { forest: '잎새 아래의 문', forge: '산의 심장', dragon: '새끼 용의 둥지' };
const V43_EVENT_PLACES = {
  forest: '은잎 숲지방 · 아르실라',
  forge: '돌숨 산지방 · 돌심장 성도',
  dragon: '세이룬 왕국 · 세이룬 왕도'
};
const V43_EVENT_RESULT = { outwit: '지혜로 풀었다', fought: '힘으로 막았다', failed: '끝내 풀지 못했다' };
const V43_FLAGS = [
  ['waystone', '옛 경계석의 맹약', '첫 길에 오른 날 국경의 경계석에 손을 얹어 세 갈래 옛 맹약을 기억한다'],
  ['trust', '장로의 신뢰', '첫 판정에서 장로의 믿음을 얻었다 — 상인들의 호의가 따른다'],
  ['goblins', '고블린 표식', '국경 길목의 발자국을 추적해 고블린의 약점을 알게 되었다'],
  ['villagers', '구해 낸 사람들', '나루의 사람들을 지켜 냈다 — 결전에 회복 물약이 도착한다'],
  ['relic', '봉인의 조각', '숲과 산에서 모은 봉인 조각 — 나르벨의 힘을 갉아낸다'],
  ['dragon', '재비늘 용의 맹세', '용의 사슬을 풀어 주었다 — 결전의 첫 반격을 막아 준다']
];
const V43_ROUTE_LABEL = { explore: '개척의 길 · 국경 길목', guard: '수호의 길 · 나루 사람들' };
let v43SceneKey = '';
let v43ActiveLayer = 0;
let v43Tab = 'status';
let v43Log = [];
let v43ReduceMotion = false;

function updateHudPortrait() {
  const race = game?.race && DATA.races[game.race] ? game.race : build.race;
  const src = V43_PORTRAITS[race] || V43_PORTRAITS.human;
  const name = DATA.races[race]?.name || '여행자';
  for (const sel of ['#avatar', '#status-portrait']) {
    const img = $(sel);
    if (!img) continue;
    if (img.tagName === 'IMG') {
      if (img.getAttribute('src') !== src) img.src = src;
      img.alt = `${name} 주인공 초상화`;
    }
  }
}

/* ---------- 장면 배경: 지역·지형·수도·던전·막에 따른 매칭 ---------- */
const FIELD_TERRAIN_CLASSES = [
  'water',
  'marsh',
  'forest',
  'plain',
  'hill',
  'mountain',
  'ravine',
  'road',
  'ruin',
  'desert',
  'rock',
  'snow',
  'volcano',
  'cave',
  'mine',
  'underground',
  'crypt',
  'graveyard',
  'coast',
  'lake'
];
function v44TerrainClassOf(field) {
  if (!field) return '';
  if (FIELD_TERRAIN_CLASSES.includes(field.terrainClass)) return field.terrainClass;
  const t = `${field.terrain || ''} ${field.name || ''}`;
  if (/사막|모래벌|모래언덕|오아시스|마른 강바닥/.test(t)) return 'desert';
  if (/설산|설원|만년설|빙하|눈사태|얼음 협곡|눈 덮인/.test(t)) return 'snow';
  if (/화산|용암|분화구|화덕 비탈/.test(t)) return 'volcano';
  if (/광산|폐광|채석장/.test(t)) return 'mine';
  if (/왕릉|납골당|지하묘|수몰전당/.test(t)) return 'crypt';
  if (/공동묘지|묘지/.test(t)) return 'graveyard';
  if (/지하/.test(t)) return 'underground';
  if (/동굴|뿌리굴|룬굴|용혈|봉인굴|화산굴/.test(t)) return 'cave';
  if (/돌산|바위산|암산|화강암|암벽|바위|채석|돌봉/.test(t)) return 'rock';
  if (/숲|수림|고목|덤불|낙엽|솔숲/.test(t)) return 'forest';
  if (/늪|습지|소택|갈대|삼각주|갯벌|연못|반딧불/.test(t)) return 'marsh';
  if (/골|협곡|계곡|골짜기/.test(t)) return 'ravine';
  if (/산|봉|고개|능선|비탈|낭떠러지/.test(t)) return 'mountain';
  if (/언덕|둑|제방/.test(t)) return 'hill';
  if (/길|다리|삼거리|장터/.test(t)) return 'road';
  if (/들|평원|평지|밭|벌|둔치|목초지/.test(t)) return 'plain';
  if (/물|여울|호반|개울|폭포|저수지|포구|수로|샘|못|나루|해변|어귀|방죽|모래톱/.test(t)) return 'water';
  if (/유적|폐허|수도원|예배당|성채|감시탑|제단|사당|교회|관문|성문|종탑|탑|터(?:\s|$)/.test(t)) return 'ruin';
  return '';
}
function v44SceneForTerrain(cls, kingdom = 'river') {
  if (cls === 'forest') return 'forest_deep';
  if (cls === 'marsh' || cls === 'water') return 'marsh_mist';
  if (cls === 'mountain' || cls === 'ravine') return 'mountain_pass';
  if (cls === 'ruin') return 'ruins_chapel';
  if (cls === 'plain' || cls === 'hill' || cls === 'road') return 'plains_road';
  return kingdom === 'leaf' ? 'forest_deep' : kingdom === 'stone' ? 'mountain_pass' : 'plains_road';
}
/* 0.5.3 — 필드 이름 키워드를 먼저 보고, 없으면 지형 분류(terrainClass)로 장면을 고른다. */
const FIELD_SCENE_RULES = [
  [/사막|모래벌|모래언덕|모래 평원|붉은 모래|오아시스|마른 강바닥|황무지|불모지/, 'field_desert'],
  [/설산|설원|만년설|빙하|눈사태|얼음 협곡|서리 고개|눈 덮인/, 'field_snow_mountain'],
  [/화산|용암|분화구|화덕 비탈|잿빛 평원/, 'field_volcano'],
  [/광산|폐광|채석장|광석 비탈/, 'field_mine'],
  [/왕릉|납골당|지하묘|수몰전당/, 'field_crypt'],
  [/공동묘지|묘지/, 'field_graveyard'],
  [/지하/, 'field_underground'],
  [/동굴|뿌리굴|룬굴|용혈|봉인굴|화산굴/, 'field_cave'],
  [/돌산|바위산|암산|돌봉|바위 봉|화강암|암벽|절벽|바위|돌무더기|돌계단|석회|자갈 비탈/, 'field_rock_mountain'],
  [/산|봉우리|고개|능선|비탈|낭떠러지|굴뚝/, 'mountain_pass'],
  [/협곡|계곡|골짜기|이끼 골|철맥 골|증기 골|온천 골| 골(?:\s|$)/, 'field_canyon'],
  [/늪|습지|소택|갯벌|삼각주|갈대밭|반딧불/, 'field_swamp'],
  [/호수|호반|폭포|저수지|연못|달빛 연못|샘|개울|방죽|수로|못/, 'field_lake'],
  [/나루|포구|여울|모래톱|강어귀|해변|물레길|배다리|해안/, 'field_coast'],
  [/수도원|예배당|교회|제단|사당|성문|관문|종탑|감시탑|요새|봉화대|망루|등대|성채/, 'ruins_chapel'],
  [/유적|폐허|성벽|터(?:\s|$)|탑|창고|시장|병영|선술집|여관|약방|대장간|방앗간|마구간|석공소|온실|곡물|세관|목욕|극장|관측소|순례자|우물가/, 'field_ruins_field'],
  [/오솔길|고목|수림|안개 숲|잎새 터널|덤불|낙엽|송진|뿌리 터|버섯/, 'field_forest_path'],
  [/길|삼거리|장터|다리/, 'plains_road'],
  [/숲|자작숲|솔숲|큰키나무|나무/, 'forest_deep'],
  [/언덕|둑|제방/, 'field_hills'],
  [/들(?:\s|$)|평원|평지|밭|벌|목초지|초원/, 'field_meadow']
];
const FIELD_SCENE_BY_CLASS = {
  water: 'field_lake',
  marsh: 'field_swamp',
  forest: 'forest_deep',
  plain: 'field_meadow',
  hill: 'field_hills',
  mountain: 'mountain_pass',
  ravine: 'field_canyon',
  road: 'plains_road',
  ruin: 'field_ruins_field',
  desert: 'field_desert',
  rock: 'field_rock_mountain',
  snow: 'field_snow_mountain',
  volcano: 'field_volcano',
  cave: 'field_cave',
  mine: 'field_mine',
  underground: 'field_underground',
  crypt: 'field_crypt',
  graveyard: 'field_graveyard',
  coast: 'field_coast',
  lake: 'field_lake'
};
function v44FieldScene(field, kingdom = 'river') {
  const text = `${field?.name || ''} ${field?.terrain || ''}`.trim();
  for (const [pattern, key] of FIELD_SCENE_RULES) if (pattern.test(text)) return key;
  const cls = v44TerrainClassOf(field);
  return FIELD_SCENE_BY_CLASS[cls] || v44SceneForTerrain(cls, kingdom);
}
/* 0.5.41 — 마을마다 제 땅의 그림을 건다. 전에는 강 지방 마을이 모두 같은 그림이었다. */
const TOWN_SCENES = {
  강물나루: 'village_river',
  초안여울: 'plains_road',
  풍차마루: 'field_hills',
  메벤포구: 'field_coast',
  '세이룬 왕도': 'capital_human',
  은잎숲: 'capital_elf',
  이슬골: 'field_lake',
  마로스잎터: 'kingdom_leaf',
  옹이마루: 'field_forest_path',
  아르실라: 'ruins_chapel',
  카칸뜰: 'field_meadow',
  데벤울: 'forest_deep',
  묵은종터: 'field_graveyard',
  '옛 왕도 드라고니아': 'hero_ruins',
  '돌심장 성도': 'kingdom_stone',
  포탄굴뚝: 'field_rock_mountain',
  무쇠다리: 'field_canyon',
  부빈광산촌: 'field_mine',
  서리목: 'field_snow_mountain',
  리온봉: 'field_volcano',
  검은모래터: 'field_desert',
  무로스재: 'mountain_pass',
  등불터: 'field_ruins_field',
  '용화염 문·신들의 무덤 관문': 'finale_grave'
};
function v44TownScene(kingdom = 'river', capital = false, townName = '') {
  if (TOWN_SCENES[townName]) return TOWN_SCENES[townName];
  if (capital)
    return kingdom === 'river' ? 'capital_human' : kingdom === 'leaf' ? 'capital_elf' : 'kingdom_stone';
  if (kingdom === 'river') return 'village_river';
  if (kingdom === 'leaf') return 'kingdom_leaf';
  return 'kingdom_stone';
}
function v43SceneForState() {
  if (!game) return 'hero_ruins';
  const c = game.campaign || {};
  const node = String(game.node || '');
  const loc = String(game.location || '');
  const act = document.body.dataset.act || '';
  const raceKingdom = V43_KINGDOM_BY_RACE[game.race] || 'river';
  const kingdom = c.kingdom || raceKingdom;
  // 0.7.0 — 다섯 봉인 원정
  const sealScene = { frost: 'field_snow_mountain', ember: 'field_volcano', mirror: 'ruins_chapel', drought: 'field_desert', ash: 'finale_grave' }[game.seals?.run?.id];
  if (sealScene && /봉인 · \d번째 방/.test(loc)) return sealScene;
  if (/다섯 봉인의 방/.test(loc)) return 'dungeon_crypt';
  // 최후막 · 결말
  if (
    act === 'finale' ||
    node === 'finale' ||
    node.startsWith('ending') ||
    game.endingKind ||
    /신들의 무덤|잿빛 심장/.test(loc)
  )
    return 'finale_grave';
  // 던전 (수상한 동굴 / 잊힌 왕릉)
  if (c.dungeon && (/지하/.test(loc) || node.startsWith('dungeon')))
    return window.CROWN_DUNGEONS.typeInfo(c.dungeon).scene;
  // 0.5.16 — 필드 이동 중 나무상자 이벤트
  if (/나무 ?상자/.test(loc)) return 'field_wooden_chest';
  // 0.5.19(#2351) — 필드 이동 중 비전투 이벤트 2종
  if (/떠돌이 행상/.test(loc)) return 'field_wandering_merchant';
  if (/쓰러진 (?:상인의 )?수레/.test(loc)) return 'field_fallen_cart';
  // 세 지방 성소 주요 사건
  if (node.startsWith('story:')) {
    const key = node.split(':')[1];
    if (key === 'forest') return 'ruins_chapel';
    if (key === 'forge') return 'kingdom_stone';
    if (key === 'dragon') return 'mountain_pass';
  }
  if (/아르실라 사원|속삭임의 숲/.test(loc)) return 'ruins_chapel';
  if (/돌심장 성도|돌숨산맥/.test(loc)) return 'kingdom_stone';
  if (/세이룬 왕도 북쪽|검은비탈/.test(loc)) return 'mountain_pass';
  // 마을 · 수도
  const town = c.currentTown;
  if (town && (loc === town.name || loc.startsWith(town.name + ' ·'))) {
    return v44TownScene(town.kingdom || kingdom, Boolean(town.capital), town.name);
  }
  // 현재 필드의 지형
  const field = c.currentField;
  if (field && (loc === field.name || loc.startsWith(field.name + ' ·'))) {
    return v44FieldScene(field, field.region?.kingdom || kingdom);
  }
  // 왕국 순례 완료 · 지도 · 국경
  if (/세이룬 왕국/.test(loc)) return 'capital_human';
  if (/은잎 숲지방/.test(loc)) return 'capital_elf';
  if (/돌숨 산지방/.test(loc)) return 'kingdom_stone';
  if (/세이룬 대륙도|세 지방의 경계/.test(loc)) return 'hero_ruins';
  // 유년기 · 서막: 고향 마을
  if (!game.startedJourney) return v44TownScene(raceKingdom, false);
  // 초기 이야기 장소 · 고향 마을 이름
  if (/강물나루/.test(loc)) return 'village_river';
  if (/은잎숲/.test(loc)) return 'kingdom_leaf';
  if (/돌숨산채/.test(loc)) return 'kingdom_stone';
  if (/돌문/.test(loc)) return 'ruins_chapel';
  if (/잿길/.test(loc)) return 'plains_road';
  // 갈림길 · 이동 중인 길: 왕국 기본 풍경
  return v44SceneForTerrain('', kingdom);
}
function v43SetScene(key) {
  if (key === v43SceneKey) return;
  const first = !v43SceneKey;
  v43SceneKey = key;
  /* 0.5.7 — 장면 일러스트 캐시 버스팅: 앱 버전을 ?v= 로 붙여 예전 화면 캐시를 무효화한다. */
  const sceneUrl = `${V43_SCENES[key]}?v=${V43_APP_VERSION}`;
  const layers = [...document.querySelectorAll('#game .scene-layer')];
  if (layers.length) {
    v43ActiveLayer = first ? 0 : 1 - v43ActiveLayer;
    layers.forEach((layer, i) => {
      if (i === v43ActiveLayer) layer.style.backgroundImage = `url("${sceneUrl}")`;
      layer.classList.toggle('is-active', i === v43ActiveLayer);
    });
  }
  const frame = $('#scene-frame-img');
  if (frame && frame.getAttribute('src') !== sceneUrl) frame.src = sceneUrl;
}

/* ---------- 손목 은빛 고리 ----------
 * 0.5.9 — 주인공의 마안·심안 설정을 없앴다. 마안은 전승 마법사(에하드)의 이야기 배경으로만 남고,
 * 은빛 고리는 선대 에하드의 유산과 공명하는 계승의 표식으로 남긴다. */
function v43RelicStates() {
  const flags = game.flags || {};
  const ending = game.endingKind || game.pastEnding || '';
  let ringTitle, ringDesc;
  if (ending === 'echad') {
    ringTitle = '완전히 맞물린 은빛 고리';
    ringDesc = '선대 에하드의 유산과 완전히 맞물렸습니다. 다음 천 년의 에하드를 잇는 징표입니다.';
  } else if (ending === 'seal') {
    ringTitle = '잿빛 심장에 새긴 고리';
    ringDesc = '은빛 고리를 잿빛 심장에 바쳐 드래곤의 알을 다시 깊은 잠에 들였습니다.';
  } else if (ending === 'oath') {
    ringTitle = '서약을 이은 고리';
    ringDesc = '500년 전의 오해를 풀고 세 지방의 서약을 잇는 열쇠가 되었습니다.';
  } else if (ending === 'harmony') {
    ringTitle = '세 지방을 묶은 고리';
    ringDesc = '혈통의 화해 — 세 지방의 붉은 봉랍과 함께 잿빛 심장을 다시 잠재운 고리입니다.';
  } else if (ending === 'hegemony') {
    ringTitle = '한 혈통의 왕관을 받든 고리';
    ringDesc = '고향의 혈통이 세 지방의 왕관을 거머쥐는 순간을 지켜본 고리입니다.';
  } else if (flags.relic) {
    ringTitle = '봉인의 조각에 공명하는 고리';
    ringDesc = '숲과 산에서 모은 봉인의 조각이 가까이 오면 미지근하게 빛납니다.';
  } else if (game.startedJourney) {
    ringTitle = '미지근해진 은빛 고리';
    ringDesc = '첫 길에 들어서자 고리가 미지근해졌습니다. 선대 에하드의 유산이 당신을 부르는 듯합니다.';
  } else {
    ringTitle = '희미한 은빛 고리';
    ringDesc = '태어날 때부터 손목에 남은 고리. 새벽이면 사라지고 아무도 모릅니다.';
  }
  return { ringTitle, ringDesc };
}

/* ---------- 세 지방의 신뢰 (실제 진행·사건·플래그에서 계산) ---------- */
function v43StandingFor(id) {
  const c = game.campaign || {};
  const flags = game.flags || {};
  const ev = flags.events || {};
  const home = V43_KINGDOM_BY_RACE[game.race];
  let score = 0;
  const basis = [];
  if (window.CROWN_CAMPAIGN?.api?.provinceCleared?.(id, c)) {
    score += 55;
    basis.push('지방 여정을 끝까지 걸었다');
  } else if (c.kingdom === id) {
    score += 22;
    basis.push('지금 걷는 지방');
  }
  const evv = ev[V43_EVENT_BY_KINGDOM[id]];
  if (evv === 'outwit') {
    score += 30;
    basis.push(V43_EVENT_RESULT[evv]);
  } else if (evv === 'fought') {
    score += 22;
    basis.push(V43_EVENT_RESULT[evv]);
  } else if (evv === 'failed') {
    score += 8;
    basis.push(V43_EVENT_RESULT[evv]);
  }
  if (id === home) {
    score += 8;
    basis.push('고향의 혈통');
    if (flags.trust) {
      score += 6;
      basis.push('촌장의 신뢰');
    }
    if (game.route === 'guard') {
      score += 5;
      basis.push('남쪽 농가를 지킴');
    } else if (game.route === 'explore') {
      score += 5;
      basis.push('북쪽 돌문을 탐험');
    }
  }
  if (id === 'river' && flags.dragon) {
    score += 8;
    basis.push('재비늘 용의 맹세');
  }
  // 0.4.9 — 마을 전리품 납품 의뢰 해결은 그 지방의 신뢰를 건당 +2(최대 +12) 올린다.
  const deliveries = c.deliveries?.[id] || 0;
  if (deliveries > 0) {
    score += Math.min(12, deliveries * 2);
    basis.push(`전리품 납품 의뢰 ${deliveries}건`);
  }
  /* 0.5.31 — 옛 유산의 진실도 그 지방의 신뢰에 더해진다 */
  const legacyStanding = window.CROWN_LEGACY?.standingFor?.(id, c);
  if (legacyStanding?.score) {
    score += legacyStanding.score;
    for (const b of legacyStanding.basis || []) basis.push(b);
  }
  return { score: Math.min(100, score), basis };
}

/* ---------- 퀘스트 / 일지 ---------- */
function v43Objective() {
  const c = game.campaign || {};
  const W = window.CROWN_WORLD;
  const ev = game.flags?.events || {};
  const lines = [];
  let title = '';
  const dest = c.currentTown ? window.CROWN_CAMPAIGN?.api?.getLegDestinations?.(c) : null;
  if (game.endingKind || String(game.node || '').startsWith('ending')) {
    title = `결말 · ${ENDING_LABELS[game.endingKind] || '연대기의 끝'}`;
    lines.push('여정을 이어 가거나, 새로운 인물로 다른 선택의 연대기를 쓸 수 있습니다.');
  } else if (game.node === 'finale' || document.body.dataset.act === 'finale') {
    title = '최후막 · 잿빛 심장의 문';
    lines.push('태초의 산 정상 ‘신들의 무덤’ 아래에서 잿빛 심장이 고동칩니다.');
    lines.push('문지기 마족 나르벨과 맞서 봉인 수호 · 혈통의 화해 · 한 혈통의 패권 · 에하드의 계승 중 하나를 고릅니다.');
  } else if (game.startedJourney && c.currentTown) {
    const town = c.currentTown,
      act = W?.actForLevel?.(town.level);
    title = act ? `${act.short} · ${String(act.label).replace(/^제\d막\s*·\s*/, '')}` : '세 지방의 여정';
    if (game.afterglow)
      lines.push(`되살아난 메아리 ${game.afterglow.rank}단계를 잠재웠다 — 마을에서 다음 우두머리에게 도전할 수 있습니다.`);
    const left = Math.max(0, (c.fieldTarget || W.FIELDS_PER_LEG) - (c.fieldStep || 0));
    if (c.dungeon) lines.push(`${c.dungeon.name} 지하 ${c.dungeon.floor}층을 살피는 중 — 깊은 층에는 우두머리가 깃들어 있습니다.`);
    else if (c.currentField) lines.push(`『${c.currentField.name}』을 지나는 중 · ${dest ? dest.name + '까지 ' + left + '곳 남음' : '여정의 끝이 가까워졌습니다'}`);
    else if (dest) lines.push(`『${town.name}』에서 여관 · 상점 · 광장을 이용하고, ${dest.name}까지 ${left}곳의 필드를 지나야 합니다.`);
    else lines.push(`『${town.name}』 앞에서 마지막 문이 기다립니다. 신들의 무덤으로 향할 준비를 하십시오.`);
    const evDone = ['forest', 'forge', 'dragon'].filter(k => ev[k]).length;
    lines.push(`세 지방 성소의 사건 ${evDone}곳을 풀었습니다.`);
    const api = window.CROWN_CAMPAIGN?.debug,
      quests = api?.activeQuests ? api.activeQuests(c) : [];
    if (quests.length) {
      const ready = quests.filter(q => api.questProgress(q).ready);
      lines.push(
        `맡은 의뢰 ${quests.length}건` +
          (ready.length
            ? ` — ${ready.map(q => `${q.giver.townName}의 ${q.giver.name}에게 보고 (${q.title})`).join(' · ')}`
            : ` — ${quests.map(q => api.questGoalText(q)).join(' · ')}`)
      );
    }
  } else if (game.startedJourney) {
    title = '세 지방의 여정';
    lines.push('첫 길을 지나 세이룬 왕국 강 지방의 나루 마을 강물나루로 향합니다.');
    lines.push(`지금까지 걸어온 필드 ${c.visitedFields || 0}곳`);
  } else {
    title = game.node === 'birth' ? '서막 · 재의 별이 뜬 밤' : '첫 길목';
    const goalByNode = {
      birth: '세이룬 왕국의 역사와 혈통의 시선을 새기고 첫 길에 오릅니다.',
      oath: '국경의 옛 경계석 앞에서 개척의 길 또는 수호의 길을 고릅니다.'
    };
    lines.push(
      goalByNode[game.node] || '하나의 왕관이 부른 첫 길목에 섭니다.'
    );
    lines.push(`쌓인 경험 ${game.xp} / ${game.xpNext} · 은화 ${game.gold}`);
  }
  return { title, lines };
}

/* ---------- 지표 갱신 ---------- */
function v43SetText(sel, text) {
  const node = $(sel);
  if (node && node.textContent !== String(text)) node.textContent = text;
}
function v43RefreshStatus() {
  if (!game) return;
  const race = DATA.races[game.race] || {};
  v43SetText('#status-name', game.name);
  v43SetText('#status-identity', `${race.name || '여행자'} · ${race.village || ''}`);
  v43SetText('#status-gold', String(game.gold));
  const hpBar = $('#status-hp-bar'),
    mpBar = $('#status-mp-bar');
  if (hpBar) hpBar.style.width = `${Math.max(0, Math.min(100, (game.hp / game.maxHp) * 100))}%`;
  if (mpBar) mpBar.style.width = `${Math.max(0, Math.min(100, (game.mp / game.maxMp) * 100))}%`;
  v43SetText('#status-hp-text', `${game.hp} / ${game.maxHp}`);
  v43SetText('#status-mp-text', `${game.mp} / ${game.maxMp}`);
  v43SetText('#status-location', game.location || race.village || '');
  v43SetText('#status-act', document.body.dataset.actLabel || '');
  v43SetText('#character-race', race.name || '여행자');
  v43SetText('#hud-level', `Lv. ${game.level}`);
  v43SetText('#character-sub', race.name || '여행자');
  /* 0.5.26 — 상태 창에 종족 고유 기질 이름 · 한 줄 요약 표시 */
  const racePassiveNow = racePassive();
  v43SetText('#status-race-passive-name', racePassiveNow.name ? `✦ ${racePassiveNow.name}` : '');
  v43SetText('#status-race-passive-desc', racePassiveNow.short || '');
  const hxp = $('#hud-xp-bar');
  if (hxp) hxp.style.width = `${Math.max(0, Math.min(100, (game.xp / game.xpNext) * 100))}%`;
  v43SetText('#hud-xp-text', `${game.xp} / ${game.xpNext} 경험`);
  const xpBox = $('.hud-xp');
  if (xpBox) {
    xpBox.setAttribute('aria-valuemin', '0');
    xpBox.setAttribute('aria-valuemax', String(game.xpNext));
    xpBox.setAttribute('aria-valuenow', String(game.xp));
  }
  v43SetText('#scene-location', game.location || race.village || '세이룬 대륙');
}
function v43RefreshRelics() {
  const { ringTitle, ringDesc } = v43RelicStates();
  v43SetText('#ring-title', ringTitle);
  v43SetText('#ring-desc', ringDesc);
  v43SetText('#inv-ring-title', ringTitle);
  v43SetText('#inv-ring-desc', ringDesc);
}
function v43RefreshStandings() {
  const host = $('#kingdom-standings');
  if (!host || !window.CROWN_WORLD) return;
  host.replaceChildren();
  for (const kingdom of window.CROWN_WORLD.kingdoms) {
    const st = v43StandingFor(kingdom.id);
    const card = el('div', 'standing-card');
    const head = el('div', 'standing-head');
    head.append(el('strong', '', kingdom.name), el('b', '', `우호도 ${st.score}`));
    const track = el('div', 'standing-track');
    const fill = el('i');
    fill.style.width = `${st.score}%`;
    track.append(fill);
    card.append(
      head,
      track,
      el('small', 'standing-basis', st.basis.length ? st.basis.join(' · ') : '아직 쌓인 인연이 없습니다')
    );
    host.append(card);
  }
}
function v43RefreshCharms() {
  const host = $('#charm-list');
  if (!host) return;
  const groups = ['퀘스트', '탐험품', '이야기'];
  const items = game.inventory.filter(stack => groups.includes((DATA.items[stack.id] || stack).group));
  host.replaceChildren();
  if (!items.length) {
    host.append(el('p', 'inventory-empty', '아직 지닌 상징품이 없습니다. 퀘스트 품목을 얻으면 여기에 표시됩니다.'));
    return;
  }
  for (const stack of items) {
    const item = DATA.items[stack.id] || stack;
    const chip = el('div', 'charm-chip');
    chip.append(el('strong', '', item.name), el('small', '', `${item.group || '상징품'} · 수량 ${stack.count}`));
    host.append(chip);
  }
}
function v43RefreshQuest() {
  if (!game) return;
  const obj = v43Objective();
  const objHost = $('#quest-objective');
  if (objHost) {
    objHost.replaceChildren();
    objHost.append(el('strong', 'quest-objective-title', obj.title));
    for (const line of obj.lines) objHost.append(el('p', '', line));
  }
  const evHost = $('#quest-events');
  if (evHost) {
    const ev = game.flags?.events || {};
    evHost.replaceChildren();
    for (const key of ['forest', 'forge', 'dragon']) {
      const card = el('article', 'event-card' + (ev[key] ? ' done' : ''));
      card.append(
        el('span', 'event-state', V43_EVENT_RESULT[ev[key]] || '미완료'),
        el('strong', '', V43_EVENT_TITLES[key]),
        el('small', '', V43_EVENT_PLACES[key])
      );
      evHost.append(card);
    }
  }
  // 0.5.24 — 결전 관문 진행도 · 1~4막 보스 관문 배지 · 돌파 보상
  const conquestHost = $('#quest-conquest');
  if (conquestHost) {
    const html = window.CROWN_CAMPAIGN?.conquestHtml?.() || '';
    if (conquestHost.dataset.html !== html) {
      conquestHost.dataset.html = html;
      conquestHost.innerHTML = html;
    }
  }
  /* 0.5.40 — 맡은 의뢰: 누구에게 받았고, 무엇이 남았고, 어디로 보고하는지 한 장에 보인다. */
  const reqHost = $('#quest-requests');
  if (reqHost) {
    reqHost.replaceChildren();
    const c = game.campaign || {},
      api = window.CROWN_CAMPAIGN?.debug,
      quests = api?.activeQuests ? api.activeQuests(c) : [],
      limit = api?.QUEST_LIMIT || 3;
    if (!quests.length)
      reqHost.append(
        el('p', 'inventory-empty', '맡은 의뢰가 없습니다. 마을 광장에서 사람들에게 일을 받으세요.')
      );
    for (const q of quests) {
      const p = api.questProgress(q),
        card = el('article', 'quest-card delivery-card' + (p.ready ? ' done' : ''));
      card.append(el('strong', 'quest-objective-title', q.title));
      card.append(el('p', '', `${q.giver.title} ${q.giver.name} · ${q.giver.townName}`));
      card.append(el('p', '', api.questGoalText(q)));
      const track = el('div', 'quest-track');
      const fill = el('i');
      fill.style.width = `${Math.round((Math.min(p.have, p.need) / p.need) * 100)}%`;
      track.append(fill);
      card.append(track);
      card.append(
        el(
          'small',
          '',
          p.ready
            ? `끝났습니다 — ${q.giver.townName}의 ${q.giver.name}에게 보고하세요. 다른 마을 광장에서 전령 편에 전해도 됩니다.`
            : `보상: ${[`은화 ${q.rewardGold}닢`, `경험 ${q.rewardXp}`].join(' · ')}`
        )
      );
      reqHost.append(card);
    }
    if (quests.length)
      reqHost.append(el('p', 'pane-note', `맡은 일 ${quests.length} / ${limit}건 · 끝낸 일 ${c.questsDone || 0}건`));
  }
  const flagHost = $('#quest-flags');
  if (flagHost) {    flagHost.replaceChildren();
    for (const [key, label, hint] of V43_FLAGS) {
      const on = Boolean(game.flags?.[key]);
      const chip = el('div', 'flag-chip' + (on ? ' on' : ''));
      chip.append(el('strong', '', `${on ? '◈' : '◇'} ${label}`), el('small', '', hint));
      flagHost.append(chip);
    }
    const routeChip = el('div', 'flag-chip' + (game.route ? ' on' : ''));
    routeChip.append(
      el('strong', '', `${game.route ? '◈' : '◇'} 루트: ${V43_ROUTE_LABEL[game.route] || '미선택'}`),
      el('small', '', '첫 선택 — 결말의 후일담에 남는다')
    );
    flagHost.append(routeChip);
    const seenEnding = game.endingKind || game.pastEnding;
    if (seenEnding) {
      const eChip = el('div', 'flag-chip on');
      eChip.append(
        el('strong', '', `◈ 결말: ${ENDING_LABELS[seenEnding] || seenEnding}`),
        el('small', '', '한 갈래 결말이 남았다')
      );
      flagHost.append(eChip);
    }
    if (ENDING_LABELS[game.recollection?.lastKind]) {
      const rChip = el('div', 'flag-chip on');
      rChip.append(
        el('strong', '', `◈ 이전 회차의 기억: ${ENDING_LABELS[game.recollection.lastKind] || game.recollection.lastKind}`),
        el('small', '', '지난 여정의 기억이 새 이야기에 깃들어 있다')
      );
      flagHost.append(rChip);
    }
  }
  const logHost = $('#quest-log');
  if (logHost) {
    logHost.replaceChildren();
    const entries = v43Log.slice(-40);
    if (!entries.length) logHost.append(el('li', 'quest-log-empty', '아직 기록이 없습니다.'));
    for (const entry of entries)
      logHost.append(el('li', 'quest-log-line' + (entry.kind === 'system' ? ' system' : ''), entry.text));
    logHost.scrollTop = logHost.scrollHeight;
  }
  /* 0.5.31 — 퀘스트·일지 탭의 붉은 봉랍 연대기(한 권짜리 여정기) */
  const chronHost = $('#quest-chronicle');
  if (chronHost) window.CROWN_LEGACY?.renderChronicle?.(chronHost);
}
/* ---------- 도감 · 일지 ---------- */
const V44_CODEX_KEY = 'crown-of-ash-codex-v1';
let v44Codex = { beasts: [] };
let v44CodexLoaded = false;
function v44LoadCodex() {
  if (v44CodexLoaded) return;
  v44CodexLoaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(V44_CODEX_KEY) || 'null');
    if (saved && Array.isArray(saved.beasts))
      v44Codex.beasts = saved.beasts
        .filter(b => b && b.name)
        .slice(0, 400)
        /* 0.5.18 — 옛 도감에 남은 폐지 등급('희귀')은 정예로 정규화한다(세이브 호환). */
        .map(b => ({ ...b, gradeLabel: b.boss ? '보스' : normalizeMonsterGradeLabel(b.gradeLabel) || '일반' }));
  } catch (error) {
    v44Codex = { beasts: [] };
  }
}
function v44SaveCodex() {
  try {
    localStorage.setItem(V44_CODEX_KEY, JSON.stringify(v44Codex));
  } catch (error) {
    /* 저장 공간을 쓸 수 없으면 이번 화면에만 남긴다 */
  }
}
let v44RecordedCombat = null;
function v44RecordBeast() {
  // 같은 전투 객체는 한 번만 기록한다(전투 로그·렌더마다 조우 횟수가 부풀지 않게).
  if (!combat?.name || v44RecordedCombat === combat) return;
  v44RecordedCombat = combat;
  v44LoadCodex();
  const tier = monsterTierOf(combat),
    gradeLabel = monsterGradeLabelOf(combat);
  const entry = {
    name: combat.name,
    category: combat.category || '기타',
    boss: gradeLabel === '보스',
    level: combat.level || game?.level || 1,
    tier,
    gradeLabel
  };
  const existing = v44Codex.beasts.find(b => b.name === entry.name);
  if (existing) {
    existing.seen = (existing.seen || 1) + 1;
    existing.level = Math.max(existing.level || 1, entry.level);
    existing.boss = existing.boss || entry.boss;
    existing.category = entry.category || existing.category;
    existing.tier = Math.max(existing.tier || 1, tier);
    existing.gradeLabel = existing.boss ? '보스' : gradeLabel || normalizeMonsterGradeLabel(existing.gradeLabel) || '일반';
  } else {
    v44Codex.beasts.push({ ...entry, seen: 1 });
  }
  v44SaveCodex();
}
const V44_LORE = [
  {
    title: '재의 별',
    body: '수백 년 동안 빛을 잃었던 북쪽 하늘의 별. 다시 타오른 그날 밤, 손목에 은빛 고리가 나타났고, 태초의 산 용암 속 잿빛 심장의 봉인이 흔들리기 시작했습니다.',
    unlocked: () => true
  },
  {
    title: '은빛 고리 — 500년 만의 계승 표식',
    body: '어릴 적부터 손목에 남은 고리. 새벽이면 사라지고, 선대 에하드가 남긴 유산과 공명하는 계승의 표식입니다. 500년 전 마지막 에하드가 자취를 감춘 뒤 잠들었던 고리가 재의 별과 함께 다시 깨어났습니다.',
    unlocked: () => true
  },
  {
    title: '에하드와 마안(심안)',
    body: '천 년 전 ‘만물의 현자’ 에하드가 선대의 마안을 이어받아 드래곤을 잠재웠습니다. 마안은 만물을 꿰뚫는 제3의 눈이며, 에하드는 대대로 정신·지식과 마안을 후계자에게 넘기고 스스로 생을 마치는 비밀 계승자입니다. 아무도 그 얼굴을 실제로 본 적이 없습니다. 마안은 사라진 전승 마법사들의 유산으로만 전해지며, 오늘날의 계승자는 마안 없이 그 유산을 잇습니다.',
    unlocked: g =>
      Boolean(g.flags?.map || g.route === 'explore' || g.flags?.relic || g.flags?.events?.forest)
  },
  {
    title: '선대 에하드와 끊긴 계승',
    body: '500년 전 ‘붉은 밤’, 마지막 에하드가 마안의 유물을 세 조각으로 나누어 숨기고 후계자 없이 사라지면서 에하드의 계승이 끊겼습니다. 그 뒤 500년 동안 새 에하드가 나오지 않았고, 재의 별이 되살아나자 선대 에하드가 남긴 유산이 비로소 다음 후계자를 찾아 손목의 은빛 고리를 깨웠습니다.',
    unlocked: g => Boolean(g.startedJourney || g.flags?.map || g.flags?.relic || g.flags?.events?.forest)
  },
  {
    title: '칼루소스 핸드릭의 213년',
    body: '최초의 인간 칼루소스 핸드릭은 신의 축복으로 213년을 살며 어린 드래곤 펠쿠노스를 인간 최초이자 마지막으로 길들였고, 그가 세운 왕도를 드라고니아라 불렀습니다. 그가 죽자 펠쿠노스는 하늘로 사라졌습니다.',
    unlocked: g => Boolean(g.startedJourney)
  },
  {
    title: '드라고니아 → 페르소스 → 세이룬 왕도',
    body: '칼루소스의 후손들은 ‘드래곤의 그늘’이라는 옛 이름을 거두고 왕도를 ‘스스로의 얼굴’이라는 뜻의 페르소스로 고쳤습니다. 천 년 전 모데우스의 화염으로 페르소스가 폐허가 된 뒤, 대파괴를 지나 그 땅에 다시 세워진 왕도가 지금의 세이룬 왕도입니다.',
    unlocked: g => Boolean(g.startedJourney)
  },
  {
    title: '모데우스와 잿빛 심장',
    body: '타락한 왕 모데우스 핸드릭이 드래곤 둥지의 알을 훔쳐 광기를 부리자, 드래곤의 화염이 그의 오른팔과 몸 절반, 그리고 왕도 페르소스를 태웠습니다. 모데우스는 태초의 산 정상 ‘신들의 무덤’ 용암에 그 알을 던졌고, 그 알은 ‘잿빛 심장’이라 불리며 다시 고동칩니다.',
    unlocked: g => Boolean(g.startedJourney)
  },
  {
    title: '대파괴와 용화염 문',
    body: '세이룬력 원년 무렵의 ‘대파괴’ 때 인간과 요정은 땅을 깊이 판 드워프를 땅속으로 몰아냈고, 드워프는 지하에 왕국을 세우고 오직 드래곤의 화염만이 녹일 수 있는 ‘용화염 문’을 걸어 잠갔습니다. 세이룬력은 그 폐허 위에 세 지방이 다시 서고 강·숲·산의 세 봉인을 나눠 맡은 해를 원년으로 삼습니다.',
    unlocked: g =>
      Boolean(
        g.campaign?.kingdom === 'stone' ||
          g.campaign?.completed?.stone ||
          g.flags?.events?.forge ||
          g.startedJourney ||
          /돌심장|돌숨|용화염/.test(g.location || '')
      )
  },
  {
    title: '500년 전 붉은 밤 — 세 지방의 엇갈린 기억',
    body: '세이룬력 343년 ‘검은 조수’를 함께 막아 낸 세 지방은 마안의 유물을 함께 봉인하기로 했습니다. 그러나 봉인 전야, 세 지방은 서로가 먼저 유물을 노렸다고 믿고 등을 돌렸습니다. 세이룬의 <붉은 밤의 장>은 은잎과 돌숨이, 은잎의 <잃어버린 뿌리의 노래>는 인간과 돌숨이, 돌숨의 <닫힌 문의 맹세>는 인간과 요정이 먼저 손을 댔다고 각각 다르게 기억합니다. 세 기록 모두 “그 밤 유물은 어느 왕국의 손에도 남지 않았다”는 대목만은 같습니다.',
    unlocked: g =>
      Boolean(Object.keys(g.flags?.events || {}).length || Object.keys(g.campaign?.completed || {}).length || g.startedJourney)
  },
  {
    title: '금지된 전승 술식과 문지기 나르벨',
    body: '에하드의 전승 술식 가운데 돌·흙·쇠로 빚은 구성체에 ‘깨어 있는 눈’을 심는 편은 금지되어 봉인되었습니다. 500년 전 나르벨이 이 술식의 첫 파편으로 ‘거울의 속삭임’을 걸어 세 지방의 오해를 만들었고, 지금 그의 수하들이 나머지 파편을 훔쳐 가고일과 골렘을 깨워 용화염 문과 신들의 무덤을 노립니다. 그들의 명령서에는 사람의 필체를 흉내 낸 마족의 발톱 자국이 남아 있습니다.',
    unlocked: g =>
      Boolean(
        g.flags?.events?.forge ||
          g.flags?.events?.dragon ||
          g.flags?.events?.forest ||
          g.level >= 10 ||
          g.endingKind ||
          g.pastEnding
      )
  },
  {
    title: '세이룬력 통합 연대기',
    body: '약 SR -1,400 드라고니아 건국(칼루소스) → 약 SR -1,190 페르소스 개명 → 약 SR -160 천 년 전 모데우스의 타락과 만물의 현자 → 약 SR -40~원년 대파괴·용화염 문·세 지방과 세 봉인 → SR 343~346 붉은 밤(500년 전) → 재의 별이 다시 타오르고 손목의 은빛 고리가 깨어나 첫 길에 오른다.',
    unlocked: g => Boolean(g.startedJourney)
  },
  {
    title: '세 갈래 결말',
    body: '봉인 수호 · 500년 만의 서약 · 에하드의 계승. 잿빛 심장 앞에서 내린 선택이 새로운 시대의 첫 장을 씁니다.',
    unlocked: g => Boolean(g.endingKind || g.pastEnding)
  }
];
function v44RefreshCodex() {
  if (!game) return;
  v44LoadCodex();
  const loreHost = $('#codex-lore');
  if (loreHost) {
    loreHost.replaceChildren();
    for (const entry of V44_LORE) {
      const open = Boolean(entry.unlocked(game));
      const card = el('article', 'codex-card' + (open ? '' : ' locked'));
      card.append(el('strong', 'codex-card-title', open ? entry.title : '？？？'));
      card.append(
        el('p', 'codex-card-body', open ? entry.body : '아직 밝혀지지 않은 기록입니다. 여정을 이어가면 드러납니다.')
      );
      loreHost.append(card);
    }
  }
  /* 0.5.40 — 무리 도감: 아홉 무리마다 마주친 종 수와 지금 지닌 재료를 함께 보여 준다. */
  const clanHost = $('#codex-clans');
  if (clanHost && window.CROWN_WORLD?.MATERIAL_GROUPS) {
    clanHost.replaceChildren();
    const W = window.CROWN_WORLD,
      seenByCat = {};
    for (const beast of v44Codex.beasts) seenByCat[beast.category] = (seenByCat[beast.category] || 0) + 1;
    for (const [key, def] of Object.entries(W.MATERIAL_GROUPS)) {
      const seen = def.categories.reduce((n, cat) => n + (seenByCat[cat] || 0), 0),
        held = W.MATERIAL_TIERS.map(t => ({
          tier: t.tier,
          name: DATA.items[`mat-${key}-${t.tier}`]?.name || '',
          n: (game.inventory || []).filter(s => s.id === `mat-${key}-${t.tier}`).reduce((x, s) => x + s.count, 0)
        })),
        total = held.reduce((n, h) => n + h.n, 0),
        card = el('article', 'codex-clan' + (seen ? '' : ' locked'));
      const head = el('div', 'codex-clan-head');
      head.append(el('strong', '', `${def.name} 무리`), el('b', '', seen ? `${seen}종 기록` : '미기록'));
      card.append(head);
      card.append(el('p', '', `${def.categories.join(' · ')} — 남기는 재료: ${def.part}`));
      const bar = el('div', 'codex-clan-mats');
      for (const h of held) {
        const chip = el('span', 'clan-mat' + (h.n ? ' on' : ''));
        chip.append(el('b', '', `${h.tier}등급`), el('i', '', String(h.n)));
        chip.title = h.name;
        bar.append(chip);
      }
      card.append(bar);
      card.append(el('small', '', total ? `지닌 재료 ${total}개 — 대장간 제련 · 조제 · 납품에 쓴다` : '아직 지닌 재료가 없습니다'));
      clanHost.append(card);
    }
  }
  const beastHost = $('#codex-beasts');
  if (beastHost) {
    beastHost.replaceChildren();
    const beasts = [...v44Codex.beasts].sort(
      (a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0) || a.name.localeCompare(b.name, 'ko')
    );
    if (!beasts.length)
      beastHost.append(el('p', 'pane-note', '아직 마주친 괴물이 없습니다. 전투를 치르면 도감에 기록됩니다.'));
    else {
      const grid = el('div', 'codex-beast-grid');
      for (const beast of beasts) {
        const tier = beast.tier >= 1 && beast.tier <= 4 ? beast.tier : monsterTierForLevel(beast.level || 1),
          chip = el('div', 'codex-beast' + (beast.boss ? ' boss' : '') + ` tier-${tier}`),
          head = el('div', 'codex-beast-head');
        head.append(el('strong', '', beast.name));
        head.insertAdjacentHTML('beforeend', monsterGradeBadgeHtml(beast.boss ? { ...beast, gradeLabel: '보스' } : beast));
        chip.append(
          head,
          el('small', '', `${beast.category || '기타'} · Lv ${beast.level || 1} 무렵 · ${beast.seen || 1}번 마주침`)
        );
        grid.append(chip);
      }
      beastHost.append(grid);
    }
  }
  const kingdomHost = $('#codex-kingdoms');
  if (kingdomHost && window.CROWN_WORLD) {
    kingdomHost.replaceChildren();
    const c = game.campaign || {};
    for (const k of window.CROWN_WORLD.kingdoms) {
      const cleared = window.CROWN_CAMPAIGN?.api?.provinceCleared?.(k.id, c),
        state = cleared ? '길을 다 걸었다' : c.kingdom === k.id ? '걷는 중' : '아직 먼 지방';
      const card = el('article', 'codex-kingdom' + (cleared ? ' done' : c.kingdom === k.id ? ' current' : ''));
      const head = el('div', 'codex-kingdom-head');
      head.append(el('strong', '', k.name), el('b', '', state));
      card.append(head, el('p', '', `이끄는 이 ${k.ruler} · ${k.capitalKind} ${k.capital} · ${k.biome}`));
      kingdomHost.append(card);
    }
  }
  const statsHost = $('#codex-stats');
  if (statsHost) {
    statsHost.replaceChildren();
    const c = game.campaign || {};
    const rows = [
      ['이름', `${game.name || '여행자'} · ${DATA.races[game.race]?.name || ''}`],
      ['레벨 · 경험', `Lv. ${game.level} · 경험 ${game.xp} / ${game.xpNext}`],
      ['은화', `${game.gold}닢`],
      ['걸어온 필드', `${c.visitedFields || 0}곳`],
      ['걸어온 마을', `${(c.visitedTowns || []).length} / ${window.CROWN_WORLD?.villages?.length || 16}`],
      ['도감에 남긴 괴물', `${v44Codex.beasts.length}종`],
      ['끝낸 의뢰', `${(game.campaign || {}).questsDone || 0}건`],
      ['현재 위치', game.location || '—'],
      ['연대기', document.body.dataset.actLabel || '—']
    ];
    for (const [label, value] of rows) {
      const row = el('div', 'codex-stat');
      row.append(el('span', '', label), el('b', '', value));
      statsHost.append(row);
    }
  }
  v44ShowCodexPage(v44CodexPage);
}
/* 0.9.3 — 도감·일지: 고서 책장 넘기기. 한 장(섹터)씩 보여 주고, 길면 그 장 안에서만 굴린다. */
const V44_CODEX_PAGES = ['lore', 'clans', 'beasts', 'kingdoms', 'journey'];
let v44CodexPage = 0;
function v44ShowCodexPage(index = v44CodexPage) {
  const n = V44_CODEX_PAGES.length;
  v44CodexPage = Math.max(0, Math.min(n - 1, Number(index) || 0));
  const key = V44_CODEX_PAGES[v44CodexPage];
  document.querySelectorAll('.codex-section').forEach(sec => sec.classList.toggle('hidden', sec.dataset.codexPage !== key));
  document.querySelectorAll('.codex-tab').forEach(tab => {
    const on = tab.dataset.codexTab === key;
    tab.classList.toggle('is-active', on);
    tab.setAttribute('aria-selected', String(on));
  });
  const no = $('#codex-page-no');
  if (no) no.textContent = `${v44CodexPage + 1} / ${n}`;
  const prev = $('#codex-prev'),
    next = $('#codex-next'),
    scroll = $('#codex-page-scroll');
  if (prev) prev.disabled = v44CodexPage <= 0;
  if (next) next.disabled = v44CodexPage >= n - 1;
  if (scroll) scroll.scrollTop = 0;
  syncCodexPagePadding();
}
window.CROWN_CODEX = { pages: V44_CODEX_PAGES, show: v44ShowCodexPage, current: () => v44CodexPage };

function v43RefreshMap() {
  const host = $('#overlay-map');
  if (!host) return;
  const html = window.CROWN_CAMPAIGN?.mapHtml?.();
  host.innerHTML = html || '<p class="inventory-empty">세계지도를 불러올 수 없습니다.</p>';
  // 0.5.16(#2152) — 확대한 지도에서 현재 위치 마을이 보이게 스크롤을 맞춘다.
  window.CROWN_CAMPAIGN?.focusMap?.(host);
  v43SetText(
    '#map-current',
    game
      ? `현재 위치 · ${game.location || '세이룬 대륙'}${
          game.campaign?.currentTown ? ` (${game.campaign.currentTown.name})` : ''
        }`
      : ''
  );
}

/* ---------- 설정 · 저장 슬롯 ---------- */
function v43SetReduceMotion(on, silent = false) {
  v43ReduceMotion = Boolean(on);
  document.body.classList.toggle('reduce-motion', v43ReduceMotion);
  if (!silent) {
    try {
      localStorage.setItem('crown-of-ash-reduce-motion', v43ReduceMotion ? '1' : '0');
    } catch (error) {
      /* 저장 공간을 쓸 수 없으면 이번 화면에만 적용한다 */
    }
  }
  const toggle = $('#setting-reduce-motion');
  if (toggle) toggle.checked = v43ReduceMotion;
}
/* ===== 0.5.20 → 0.5.45 — 소리 켜기/끄기는 상단 버튼 대신 설정 모달(#setting-sound) 안에서 =====
 * 음소거 상태는 audio.js가 localStorage('crown-of-ash-muted-v1')에 기억하고, 체크박스는 여기서 맞춘다. */
function v43RefreshAudioToggle() {
  const muted = Boolean(window.CrownAudio && typeof window.CrownAudio.isMuted === 'function' && window.CrownAudio.isMuted());
  const soundToggle = $('#setting-sound');
  if (soundToggle) soundToggle.checked = !muted;
}
function v43RefreshSettings() {
  /* 0.5.29 — 설정 모달은 최소한의 이어하기 · 초기화 · 내보내기만 조용히 유지한다(저장 슬롯 카드·가져오기 메뉴 제거). */
  const cont = $('#settings-continue');
  if (cont) cont.disabled = !newestSave();
  v43SetText('#settings-version', `크라운 오브 애쉬 ${V43_APP_VERSION}`);
  const toggle = $('#setting-reduce-motion');
  if (toggle) toggle.checked = v43ReduceMotion;
  v43RefreshAudioToggle();
}

/* ---------- 통합 오버레이 ---------- */
function v43IsOverlayOpen() {
  const overlay = $('#overlay');
  return Boolean(overlay) && !overlay.hidden;
}
/* 0.9.10 — 메인 화면 우상단 지도 단축 아이콘(메달). 지도 오버레이가 열려 있을 때만 불이 들어온다. */
function v43SyncMapShortcut() {
  const btn = $('#hud-map-shortcut') || document.querySelector('.bottom-nav-btn[data-dock="map"]');
  const on = v43IsOverlayOpen() && v43Tab === 'map';
  if (btn) {
    btn.classList.toggle('is-map-open', on);
    btn.setAttribute('aria-pressed', String(on));
  }
  /* 지도가 열려 있는 동안에는 상단 HUD를 지도 위에 그대로 둔다(같은 아이콘을 다시 누르면 닫힌다). */
  document.body.classList.toggle('map-open', on);
  if (on) {
    const hud = document.querySelector('.game-layout .game-hud');
    const h = hud ? Math.max(0, Math.round(hud.getBoundingClientRect().bottom)) : 0;
    document.documentElement.style.setProperty('--map-hud-h', `${h}px`);
  }
}
function v43ApplyTab() {
  const meta = V43_TABS[v43Tab] || V43_TABS.status;
  v43SyncMapShortcut();
  v43SetText('#overlay-title', meta.title);
  v43SetText('#overlay-eyebrow', meta.eyebrow);
  document.querySelectorAll('.overlay-tab').forEach(tab => {
    const on = tab.dataset.tab === v43Tab;
    tab.classList.toggle('is-active', on);
    tab.setAttribute('aria-selected', String(on));
  });
  document.querySelectorAll('.overlay-pane').forEach(pane => {
    pane.classList.toggle('hidden', pane.dataset.pane !== v43Tab);
  });
  if (v43Tab === 'quest') v43RefreshQuest();
  else if (v43Tab === 'map') v43RefreshMap();
  else if (v43Tab === 'codex') v44RefreshCodex();
  else if (v43Tab === 'settings') v43RefreshSettings();
  else if (v43Tab === 'inventory') {
    renderInventory();
    renderEquipment();
  }
}
function v43OpenOverlay(tab = 'status') {
  const overlay = $('#overlay');
  if (!overlay) return;
  if (!game) tab = 'settings'; // 첫 화면에서는 설정만 연다
  v43Tab = V43_TABS[tab] ? tab : 'status';
  overlay.classList.toggle('overlay--title', !game);
  overlay.hidden = false;
  document.body.classList.add('overlay-open');
  requestAnimationFrame(() => overlay.classList.add('is-open'));
  v43ApplyTab();
  if (game) {
    v43RefreshStatus();
    v43RefreshRelics();
    v43RefreshStandings();
    v43RefreshCharms();
  }
  const closeBtn = $('#overlay-close');
  if (closeBtn) closeBtn.focus({ preventScroll: true });
}
function v43CloseOverlay() {
  const overlay = $('#overlay');
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  overlay.classList.remove('is-open');
  document.body.classList.remove('overlay-open');
  v43SyncMapShortcut();
}

/* ---------- 선택지 강조 ---------- */
function v43SetHotChoice(button) {
  const root = button?.parentElement;
  if (!root) return;
  for (const child of root.children) if (child.classList) child.classList.toggle('is-hot', child === button);
}
function v43InitChoices(root) {
  if (!root) return;
  const buttons = [...root.children].filter(
    node => node.classList?.contains('story-choice-line') || node.classList?.contains('choice-button')
  );
  if (root.id === 'story-choices') {
    buttons.forEach((btn, i) => {
      const num = btn.querySelector('.sc-num');
      if (num) {
        /* 0.5.47 — 봉랍 인장 안 번호는 로마 숫자(점 없이). 글자 수(data-len)에 따라 CSS가 자간을 맞춘다. */
        const roman = toRoman(i + 1);
        num.textContent = roman;
        num.dataset.len = String(roman.length);
      }
      const title = btn.querySelector('.sc-body strong')?.textContent?.trim() || '';
      const sub = btn.querySelector('.sc-body small')?.textContent?.trim() || '';
      btn.setAttribute('aria-label', `${i + 1}. ${title}${sub ? ' — ' + sub : ''}`);
      /* 0.5.40 — 상세 설명 카드가 있는 줄은 브라우저 기본 말풍선을 겹쳐 띄우지 않는다. */
      btn.title = btn.classList.contains('has-tip') ? '' : `${title}${sub ? '\n' + sub : ''}`;
    });
    root.classList.toggle('is-empty', !buttons.length);
    root.classList.toggle('is-many', buttons.length >= 5);
    /* 0.5.42 — 선택지가 새로 그려지면 스크롤을 맨 위로 돌린다. */
    if (root.v43FirstChoice !== buttons[0]) {
      root.v43FirstChoice = buttons[0];
      root.scrollTop = 0;
    }
  }
  if (!root.querySelector('.is-hot')) v43SetHotChoice(buttons.find(node => !node.disabled) || null);
}

/* ---------- 전체 갱신 ---------- */
/* 0.5.28 — 무대 상단 헤더: 맵 이름 + 몬스터 설명(세계관 문구만, 메타 태그 없음) */
function updateStageHeader() {
  if (!game) return;
  const titleEl = $('#stage-title'),
    descEl = $('#stage-desc'),
    W = window.CROWN_WORLD,
    c = game.campaign || {},
    town = c.currentTown;
  if (titleEl) titleEl.textContent = game.location || W?.kingdom?.name || '세이룬 왕국';
  let desc = '';
  if (combat) {
    desc = combat.description || '';
    if (combat.pack?.length) desc = `${combat.packName || combat.name} — ${desc}`;
  } else if (c.currentField && game.location === c.currentField.name) {
    const o = c.currentField;
    desc = `${o.region?.kingdomName || W?.kingdom?.name || '세이룬 왕국'} ${o.region?.name || ''} — ${o.terrain || '길'} 지형이 이어지는 길`;
  } else if (town && game.location === town.name) {
    /* 0.5.45 — 명판 아래 1줄 부제는 군더더기 없이 왕국 · 지방 · 마을 종류만 (지명·지방 중복 제거) */
    const p = W?.kingdoms?.find(k => k.id === town.kingdom),
      kingdomName = W?.kingdom?.name || '세이룬 왕국';
    desc = [kingdomName, p?.name, town.kind].filter(Boolean).join(' · ');
  } else {
    /* 0.9.4 — 상점·여관 등 마을 안 장소: 명판 부제 옆에 지금 왕국·막을 함께 적는다 (세이룬 왕국 · 2막 · 세 지방의 여정) */
    const actShort = String(document.body.dataset.actLabel || '').split(' · ')[0];
    desc = [W?.kingdom?.name || '세이룬 왕국', /막$/.test(actShort) ? actShort : '', '세 지방의 여정'].filter(Boolean).join(' · ');
  }
  if (descEl) {
    descEl.textContent = desc;
    descEl.classList.toggle('is-combat-lore', Boolean(combat));
  }
  /* 0.9.6 (#10413) — 상단 중앙 명판(hud-center)이 지역 이름을 보여 주므로 마을·상점·길목·던전·사건
     어느 화면에서든 일러스트 아래 중복 제목·메타 줄(story-top)은 감춘다. 확보된 세로 공간은 양피지 창이 흡수한다.
     (DOM은 그대로 두어 마을 장면 제목 판정 등 기존 로직은 유지) */
  const storyTopEl = document.querySelector('.story-top');
  if (storyTopEl) storyTopEl.classList.add('is-dup-loc');
}
function refreshV43UI() {
  if (!game) return;
  updateHudPortrait();
  v43SetScene(v43SceneForState());
  /* 0.9.0 — 마을 안 장면(주인·진열대)과 마을 음악 */
  if (window.CROWN_TOWN) {
    window.CROWN_TOWN.update(game, Boolean(combat));
    crownTown(window.CROWN_TOWN.inTown(game, Boolean(combat)));
  }
  v43RefreshStatus();
  updateStageHeader();
  v44RecordBeast();
  if (v43IsOverlayOpen()) {
    v43RefreshRelics();
    v43RefreshStandings();
    v43RefreshCharms();
    if (v43Tab === 'quest') v43RefreshQuest();
    else if (v43Tab === 'map') v43RefreshMap();
    else if (v43Tab === 'codex') v44RefreshCodex();
    else if (v43Tab === 'settings') v43RefreshSettings();
    else if (v43Tab === 'inventory') {
      renderInventory();
      renderEquipment();
    }
  }
}
let v43UiRefreshQueued = false;
function scheduleRefreshV43UI() {
  if (v43UiRefreshQueued) return;
  v43UiRefreshQueued = true;
  requestAnimationFrame(() => {
    v43UiRefreshQueued = false;
    refreshV43UI();
  });
}

const v43BaseRender = render;
render = function () {
  v43BaseRender();
  refreshV43UI();
};
const v43BaseLog = log;
log = function (text, kind = 'story') {
  const out = text;
  if (!out) return;
  for (const line of String(out).split('\n')) v43Log.push({ kind, text: line });
  if (v43Log.length > 120) v43Log.splice(0, v43Log.length - 120);
  v43BaseLog(out, kind);
  scheduleRefreshV43UI();
};

(function initV43UI() {
  const overlay = $('#overlay');
  const gameEl = $('#game');
  const combatPanel = $('#combat-panel');
  const choicesRoot = $('#story-choices');
  $('#hud-portrait')?.addEventListener('click', () => v43OpenOverlay('status'));
  document.querySelectorAll('[data-overlay]').forEach(btn =>
    btn.addEventListener('click', () => {
      /* 0.9.10 — 우상단 지도 단축 아이콘은 누를 때마다 지도를 열고 닫는다(토글). */
      if (btn.dataset.dock === 'map' && v43IsOverlayOpen() && v43Tab === 'map') {
        v43CloseOverlay();
        return;
      }
      v43OpenOverlay(btn.dataset.overlay);
    })
  );
  document.querySelectorAll('.overlay-tab').forEach(tab =>
    tab.addEventListener('click', () => {
      v43Tab = V43_TABS[tab.dataset.tab] ? tab.dataset.tab : 'status';
      v43ApplyTab();
      v43RefreshStatus();
    })
  );
  /* 0.9.3 — 도감·일지 책장 탭·이전 장/다음 장 */
  document.querySelectorAll('.codex-tab').forEach(tab =>
    tab.addEventListener('click', () => {
      const i = V44_CODEX_PAGES.indexOf(tab.dataset.codexTab);
      if (i >= 0) v44ShowCodexPage(i);
    })
  );
  $('#codex-prev')?.addEventListener('click', () => v44ShowCodexPage(v44CodexPage - 1));
  $('#codex-next')?.addEventListener('click', () => v44ShowCodexPage(v44CodexPage + 1));
  $('#overlay-close')?.addEventListener('click', v43CloseOverlay);
  overlay?.addEventListener('click', event => {
    if (event.target.closest?.('[data-close-overlay]')) v43CloseOverlay();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && v43IsOverlayOpen()) {
      event.preventDefault();
      v43CloseOverlay();
    }
  });
  /* 0.9.10 — 지도를 연 채 창 크기가 바뀌면 HUD 높이를 다시 재어 지도 자리를 맞춘다. */
  window.addEventListener('resize', () => {
    if (document.body.classList.contains('map-open')) v43SyncMapShortcut();
  });
  $('#settings-continue')?.addEventListener('click', () => {
    if (!newestSave()) {
      toast('이어갈 여정이 아직 없습니다. 마을에 들어서면 자동으로 기록됩니다.');
      return;
    }
    v43CloseOverlay();
    loadSlot('1');
  });
  $('#settings-export')?.addEventListener('click', () => {
    const ok = exportSave();
    toast(
      ok ? '현재 여정을 JSON 파일로 내보냈습니다.' : '내보낼 수 있는 여정이 없습니다. 마을에 도착한 뒤 저장해 주세요.'
    );
  });
  $('#settings-import')?.addEventListener('click', () => $('#import-file')?.click());
  $('#setting-reduce-motion')?.addEventListener('change', event => {
    v43SetReduceMotion(event.target.checked);
    v43RefreshSettings();
  });
  $('#restart')?.addEventListener('click', event => { if (!event.defaultPrevented) v43CloseOverlay(); });
  const soundSetting = $('#setting-sound');
  if (soundSetting)
    soundSetting.addEventListener('change', event => {
      const wantSound = Boolean(event.target.checked);
      const muted = window.CrownAudio && typeof window.CrownAudio.setMuted === 'function' ? window.CrownAudio.setMuted(!wantSound) : !wantSound;
      v43RefreshAudioToggle();
      toast(muted ? '소리를 껐습니다. (전투 BGM · 효과음)' : '소리를 켰습니다. (전투 BGM · 효과음)');
    });
  v43RefreshAudioToggle();
  /* 0.5.28 — 첫 화면: 세계 설정(고서 안내) · 설정(오버레이) 열기 */
  const guide = $('#world-guide');
  const setGuide = open => {
    if (!guide) return;
    guide.hidden = !open;
    document.body.classList.toggle('guide-open', Boolean(open));
    requestAnimationFrame(() => guide.classList.toggle('is-open', Boolean(open)));
  };
  $('#world-guide-open')?.addEventListener('click', () => setGuide(true));
  guide?.addEventListener('click', event => {
    if (event.target.closest?.('[data-close-guide]')) setGuide(false);
  });
  $('#title-settings')?.addEventListener('click', () => v43OpenOverlay('settings'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && guide && !guide.hidden) {
      event.preventDefault();
      setGuide(false);
    }
  });

  const savedMotion = localStorage.getItem('crown-of-ash-reduce-motion');
  if (savedMotion !== null) v43SetReduceMotion(savedMotion === '1', true);
  else if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) v43SetReduceMotion(true, true);

  if (choicesRoot)
    new MutationObserver(() => v43InitChoices(choicesRoot)).observe(choicesRoot, { childList: true });
  if (combatPanel) {
    new MutationObserver(() => {
      const active = !combatPanel.classList.contains('hidden');
      gameEl.classList.toggle('combat-active', active);
      const root = $('#combat-choices');
      if (root) v43InitChoices(root);
      if (active) numberChoices();
    }).observe(combatPanel, { childList: true, attributes: true, attributeFilter: ['class'] });
  }
  const combatSlot = $('#combat-choices-slot');
  if (combatSlot) {
    new MutationObserver(() => {
      const root = $('#combat-choices');
      if (root) {
        v43InitChoices(root);
        numberChoices();
      }
    }).observe(combatSlot, { childList: true, subtree: true });
  }
  new MutationObserver(() => {
    const playing = !gameEl.classList.contains('hidden');
    document.body.classList.toggle('is-playing', playing);
    if (!playing) {
      gameEl.classList.remove('combat-active');
      v43CloseOverlay();
    }
  }).observe(gameEl, { attributes: true, attributeFilter: ['class'] });

  const hotTarget = event =>
    event.target?.closest?.('#story-choices > .story-choice-line, #combat-choices > .choice-button');
  document.addEventListener('mouseover', event => {
    const btn = hotTarget(event);
    if (btn) v43SetHotChoice(btn);
  });
  document.addEventListener('focusin', event => {
    const btn = hotTarget(event);
    if (btn) v43SetHotChoice(btn);
  });

  document.body.classList.toggle('is-playing', !gameEl.classList.contains('hidden'));
  v43InitChoices(choicesRoot);
  /* 0.5.46 — 양피지 로그 창 높이가 바뀔 때마다(전투 전환·창 크기 변경·선택지 변화) 안전 패딩을 다시 계산한다. */
  const storyWindowEl = document.querySelector('.story-window');
  if (storyWindowEl) {
    syncStoryWindowPadding();
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => scheduleStoryWindowPadding()).observe(storyWindowEl, { box: 'border-box' });
    else window.addEventListener('resize', () => scheduleStoryWindowPadding());
  }
  /* 0.9.6 — 도감 양피지 책장 높이가 바뀔 때마다(장 전환·창 크기 변경) 안쪽 여백을 다시 잡는다. */
  const codexPageEl = document.querySelector('.codex-page');
  if (codexPageEl) {
    syncCodexPagePadding();
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => scheduleCodexPagePadding()).observe(codexPageEl, { box: 'border-box' });
    else window.addEventListener('resize', () => scheduleCodexPagePadding());
  }
})();
