/* Kingdom roads, village services, rumors, and level-scaled encounters. */
(() => {
  const W = window.CROWN_WORLD,
    HOOKS = (window.GAME_HOOKS ||= {}),
    baseScene = HOOKS.base?.scene || scene,
    baseStartCombat = HOOKS.base?.startCombat || startCombat,
    baseLoot = HOOKS.base?.gainMonsterLoot || gainMonsterLoot;
  const DG = window.CROWN_DUNGEONS,
    dungeonTypes = DG.TYPES;
  // 0.5.5 — 던전 층별 세계관 문구(벽화·비문·유해·봉인 파편)로 모데우스·칼루소스·펠쿠노스·나르벨의 복선을 쌓는다.
  // 0.5.24 — 동굴·왕릉 각 5줄 → 10줄 확장. 1~2막은 앞 5줄(층 1~5), 3~4막은 뒤 5줄(심층 단서)을 읽어 후반에도 새 단서가 나온다.
  const DUNGEON_LORE = {
    cave: [
      '젖은 벽에는 드라고니아 시대 석공이 새긴 용 비늘 문양과 ‘페르소스의 길을 잇다’라는 옛 글씨가 남아 있습니다.',
      '바닥의 돌 조각들이 꺾인 채 흩어져 있습니다. 돌을 깎아 만든 가고일의 발자국과 발톱 자국이 안쪽으로 이어집니다.',
      '동굴 깊은 곳의 벽면에는 사람 필체를 흉내 낸, 발톱으로 그은 듯한 명령서 자국이 있습니다. “문을 열어라. 눈을 심어라.” — 문지기 나르벨의 수하들이 이 길을 지나갔습니다.',
      '석벽에 금지된 전승 술식의 룬이 반쯤 지워진 채 남아 있습니다. ‘깨어 있는 것에 눈을 심는 편(篇)’ — 구성체의 손톱이 룬을 긁어낸 흔적도 함께 있습니다.',
      '가장 깊은 곳의 제단에는 용화염 문과 같은 자물쇠 룬, 그리고 페르소스 시대의 봉인 조각 하나가 박혀 있습니다.',
      '동굴 안쪽의 물소리가 멎은 곳에 드라고니아 시대의 피난 흔적이 남아 있습니다. 돌무더기 사이로 낡은 왕국 문장과 ‘모데우스의 불이 오기 전에’라는 긁힌 글씨가 보입니다.',
      '천장의 검은 그을음이 한 방향으로 길게 뻗어 있습니다. 누군가 이곳에서 용의 불꽃을 피해 몸을 낮추고 기어 갔다는 표시입니다.',
      '바닥에 흩어진 룬 조각들이 ‘깨어 있는 눈’을 심는 편의 반대편 — 눈을 감기는 편의 일부를 담고 있습니다. 누군가 이 술식을 막으려 한 흔적입니다.',
      '수정 같은 결정이 박힌 벽에 금지된 전승 술식의 가장자리 문장이 새겨져 있습니다. “문지기는 잠들지 않는다. 다만 문의 안쪽에서 기다린다.”',
      '가장 깊은 틈은 바깥의 용화염 문 아래로 이어져 있습니다. 봉인의 파편 하나가 그 틈을 막고 있으며, 틈 너머에서 붉은 빛이 숨 쉬듯 밝아졌다 어두워집니다.'
    ],
    crypt: [
      '왕릉 입구의 비문에는 칼루소스 핸드릭의 213년과 펠쿠노스의 이름이 새겨져 있습니다.',
      '관 옆 부조에는 타락한 왕 모데우스가 드래곤의 알을 ‘신들의 무덤’ 용암에 던지는 장면이 새겨져 있습니다.',
      '무덤의 벽화에는 500년 전 ‘붉은 밤’ 세 지방이 마안의 유물 앞에서 서로 검을 겨누는 모습과, 그 위를 가로지르는 거울 같은 룬이 함께 그려져 있습니다.',
      '봉인 파편의 무늬는 에하드의 마안을 닮았습니다. 부서진 봉인의 조각 하나가 이곳에 잠들어 있습니다.',
      '가장 깊은 석실의 빈 관 위에 마족의 발톱으로 새긴 글씨가 남아 있습니다 — “문지기는 잠들지 않는다.”',
      '석실 벽의 부조에는 모데우스가 왕관을 내려놓고 용의 알 앞에 무릎을 꿇는 장면이 있습니다. 조각은 반쯤 긁혀 지워져 있습니다.',
      '관 뚜껑 안쪽에 에하드의 마안을 닮은 문양과 함께 ‘500년 뒤 재의 별이 다시 뜨면’이라는 문장이 남아 있습니다.',
      '무덤 회랑의 촛불은 그림자를 서로 다른 방향으로 드리웁니다. ‘거울의 속삭임’이 남긴 자국이라 불리는 흔적이 벽면에 둥글게 새겨져 있습니다.',
      '봉인 파편이 박힌 제단 아래에는 ‘문지기 나르벨 — 문 너머에서 500년을 기다린 자’라는 마족 글씨가 있습니다.',
      '가장 깊은 석실 너머로 왕도 지하로 이어지는 듯한 바람이 붑니다. 붉은 밤의 봉인이 다시 갈라지며 잿빛 심장의 고동이 이곳까지 울려 옵니다.'
    ]
  };
  /* ===== 0.5.29 — 던전 층 환경 서사(수치 보정 없음) =====
   * 0.5.24의 랜덤 층 기믹 10종(능력치·휴식·회복·은화 수치 보정)을 걷어 내고,
   * 동굴·왕릉 두 핵심 던전의 5층마다 분위기만 살리는 환경 서사 한 줄을 남긴다. 전투 수치에는 어떤 영향도 주지 않는다. */
  const DUNGEON_GIMMICKS = {
    cave: [
      { id: 'cave-moss', name: '축축한 이끼 길', line: '천장에서 떨어진 물방울이 이끼 낀 바닥을 적십니다. 축축한 공기 속에 오래된 돌 냄새가 배어 있습니다.' },
      { id: 'cave-ashfog', name: '잿빛 안개', line: '잿빛 안개가 무릎까지 끼어 있습니다. 발밑이 흐릿하지만, 안개 너머로 물소리가 낮게 이어집니다.' },
      { id: 'cave-heat', name: '용암 열기', line: '바닥 틈으로 용암의 열기가 올라옵니다. 숨이 뜨거워지고, 벽의 룬이 붉게 달아오릅니다.' },
      { id: 'cave-blessing', name: '흰 이끼 제단', line: '흰 이끼가 낀 제단에서 은은한 빛이 배어 나옵니다. 누군가 오래전에 이곳에서 기도를 올린 듯합니다.' },
      { id: 'cave-seal', name: '봉인의 압력', line: '봉인의 압력이 공기를 짓누릅니다. 숨은 무겁고, 발걸음 소리가 돌벽에 길게 울립니다.' }
    ],
    crypt: [
      { id: 'crypt-candle', name: '꺼지지 않는 촛불', line: '꺼지지 않는 푸른 촛불이 석실을 지킵니다. 촛농은 오백 년을 흘러내린 듯 굳어 있습니다.' },
      { id: 'crypt-chill', name: '무덤의 한기', line: '무덤의 한기가 뼈까지 스밉니다. 석관 뚜껑에 성에 같은 결정이 내려앉았습니다.' },
      { id: 'crypt-whisper', name: '망자의 속삭임', line: '벽 너머의 속삭임이 낮게 흐릅니다. 무슨 말인지는 들리지 않지만, 오래된 이름 하나가 스쳐 갑니다.' },
      { id: 'crypt-grace', name: '무너진 관 앞의 빛', line: '무너진 관 앞에 놓인 호구에서 따뜻한 빛이 번집니다. 고대 왕의 가호가 남은 자리입니다.' },
      { id: 'crypt-rift', name: '봉인의 균열', line: '봉인의 틈으로 붉은 빛이 스며듭니다. 석실 벽의 부조가 고통스러운 듯 일그러져 있습니다.' }
    ]
  };
  /* ===== 0.5.37 던전 사건 풀 =====
   * 지금까지 던전 안에서 전투가 아닌 일은 '쓰러진 사람' 하나뿐이었다. 층과 종류를 가리지 않고
   * 같은 글이 되풀이돼 아래로 내려갈수록 지루해졌다. 필드의 지형 사건과 같은 구조로
   * 동굴 6종 · 왕릉 6종을 두고, 최근 겪은 사건은 피해서 뽑는다.
   * 보상 기준 레벨은 층이 깊을수록 올라간다(dungeonEventField). */
  const DUNGEON_EVENT_POOLS = {
    cave: [
      {
        id: 'cave-vein',
        title: '무너진 갱도의 광맥',
        stat: 'intelligence',
        checkLabel: '광맥 읽기',
        action: '벽을 더듬어 광맥의 결을 읽는다',
        text: '무너진 갱도 안쪽 벽에 검푸른 광맥이 비스듬히 지나갑니다. 돌숨의 광부들이 쓰던 쐐기 자국이 아직 남아 있지만, 함부로 때리면 천장이 무너질 자리입니다.',
        success: {
          text: '결을 따라 쐐기를 박자 광석 덩이가 깔끔하게 떨어져 나왔습니다. 버려진 연장 틈에서 마른 약초도 함께 나왔습니다.',
          xp: level => 9 + level * 2,
          gold: level => 3 + Math.floor(level / 2),
          item: 'wildHerbs'
        },
        failure: {
          text: '엉뚱한 자리를 때리자 돌가루가 쏟아지며 어깨를 때렸습니다. 광맥은 벽 안쪽으로 물러나 버렸습니다.',
          xp: level => 3 + Math.floor(level / 2),
          hpLoss: 0.05
        }
      },
      {
        id: 'cave-shaft',
        title: '깊은 수직굴',
        stat: 'agility',
        checkLabel: '수직굴 내려가기',
        action: '낡은 밧줄을 타고 수직굴로 내려간다',
        text: '바닥이 뚝 끊기고 아래로 수직굴이 뚫려 있습니다. 누군가 매어 둔 밧줄이 아직 걸려 있고, 그 끝에 작은 꾸러미가 매달려 흔들립니다.',
        success: {
          text: '밧줄을 두 손으로 번갈아 쥐며 내려가 꾸러미를 끌어올렸습니다. 안에는 물약 한 병이 깨지지 않고 들어 있었습니다.',
          xp: level => 10 + level * 2,
          item: () => (Math.random() < 0.5 ? 'hpSmall' : 'mpSmall')
        },
        failure: {
          text: '밧줄이 삭아 끊어지며 몇 걸음 아래 턱으로 떨어졌습니다. 꾸러미는 어둠 속으로 사라졌습니다.',
          xp: level => 3 + Math.floor(level / 2),
          hpLoss: 0.06
        }
      },
      {
        id: 'cave-water',
        title: '지하수 웅덩이',
        stat: 'wisdom',
        checkLabel: '물 읽기',
        action: '물빛과 이끼를 살펴 마실 수 있는지 가린다',
        text: '넓은 웅덩이에 지하수가 고여 있습니다. 물낯이 거울처럼 고요하지만, 가장자리 이끼의 빛깔이 자리마다 다릅니다.',
        success: {
          text: '흰 이끼가 낀 쪽 물이 맑다는 것을 알아보고 물통을 채웠습니다. 찬물로 얼굴을 씻자 숨이 트입니다.',
          xp: level => 8 + level * 2,
          healHp: 0.12,
          healMp: 0.08
        },
        failure: {
          text: '별 생각 없이 뜬 물에서 쇠 맛이 났습니다. 몇 모금 삼킨 뒤에야 뱉었지만 속이 메슥거립니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.04
        }
      },
      {
        id: 'cave-runes',
        title: '벽에 새겨진 옛 각인',
        stat: 'intelligence',
        checkLabel: '각인 해독',
        action: '횃불을 가까이 대고 각인을 읽는다',
        text: '벽 한 면에 드라고니아 시대의 각인이 줄지어 있습니다. 한참을 지나야 이어지는 글귀가 끊겼다 다시 나타나는데, 중간쯤에서 누군가 끌로 긁어 지운 자리가 보입니다.',
        success: {
          text: '지워진 자리의 앞뒤를 맞춰 보니 봉인을 지키던 이들의 이름이었습니다. 한 이름만은 끝내 읽히지 않았습니다.',
          xp: level => 12 + level * 3
        },
        failure: {
          text: '글자를 따라가다 머리가 지끈거려 횃불을 내렸습니다. 뜻은 잡히지 않고 마력만 흩어졌습니다.',
          xp: level => 3 + Math.floor(level / 2),
          mpLoss: 0.08
        }
      },
      {
        id: 'cave-prop',
        title: '내려앉는 천장',
        stat: 'might',
        checkLabel: '버팀목 세우기',
        action: '부러진 갱목을 받쳐 천장을 버틴다',
        text: '천장의 돌이 조금씩 내려앉으며 흙가루가 떨어집니다. 길은 이쪽 하나뿐이고, 바닥에 부러진 갱목 몇 개가 굴러다닙니다.',
        success: {
          text: '갱목을 어깨로 받쳐 세우고 돌 틈에 쐐기를 박아 넣었습니다. 천장이 멎자 그 아래로 몸을 낮춰 지났습니다.',
          xp: level => 11 + level * 2,
          gold: level => 2 + Math.floor(level / 3)
        },
        failure: {
          text: '갱목이 미끄러지며 돌 몇 덩이가 등으로 쏟아졌습니다. 겨우 빠져나왔지만 숨이 가쁩니다.',
          xp: level => 3 + Math.floor(level / 2),
          hpLoss: 0.07
        }
      },
      {
        id: 'cave-survivor',
        title: '쓰러진 사람',
        stat: 'luck',
        checkLabel: '소지품 살피기',
        action: '쓰러진 사람의 소지품을 살핀다',
        text: '바위 곁에 쓰러진 사람이 있습니다. 손에는 페르소스 시대의 동전 한 닢과 ‘문을 열어라’고 적힌 마족 필체의 쪽지 조각이 쥐어져 있고, 곁에는 작은 소지품 꾸러미가 떨어져 있습니다.',
        success: {
          text: '꾸러미 안쪽 기름 먹인 천에 싸인 것들이 젖지 않고 남아 있었습니다. 쪽지는 품에 넣어 두었습니다.',
          xp: level => 8 + level * 2,
          item: () => ['hpSmall', 'mpSmall', 'wildHerbs', 'bandage', 'goblinPouch'][Math.floor(Math.random() * 5)]
        },
        failure: {
          text: '꾸러미는 젖어 눅눅했고 쓸 만한 것이 없었습니다. 사람을 벽 쪽 마른자리로 옮겨 두고 돌아섰습니다.',
          xp: level => 3 + Math.floor(level / 2)
        }
      }
    ],
    crypt: [
      {
        id: 'crypt-seal',
        title: '깨진 봉인석',
        stat: 'wisdom',
        checkLabel: '봉인석 읽기',
        action: '깨진 봉인석의 결을 더듬어 본다',
        text: '통로를 막고 있던 봉인석이 두 쪽으로 갈라져 있습니다. 깨진 면이 안쪽을 향하는 것을 보면, 바깥에서 부순 것이 아니라 안에서 밀어낸 자국입니다.',
        success: {
          text: '갈라진 결을 따라가 보니 봉인은 다섯 겹이었고 그중 하나만 풀려 있었습니다. 조각 하나를 챙겼습니다.',
          xp: level => 12 + level * 3,
          item: 'brokenRune'
        },
        failure: {
          text: '손을 대자 돌이 차갑게 식으며 손끝이 저렸습니다. 결은 끝내 읽히지 않았습니다.',
          xp: level => 3 + Math.floor(level / 2),
          mpLoss: 0.07
        }
      },
      {
        id: 'crypt-offering',
        title: '공물 단지',
        stat: 'luck',
        checkLabel: '공물 가리기',
        action: '줄지어 놓인 단지 중 하나를 연다',
        text: '석실 벽을 따라 공물 단지가 줄지어 있습니다. 대부분은 오래전에 비었지만, 몇은 아직 봉랍이 온전합니다. 어느 것이 비었는지는 열어 봐야 압니다.',
        success: {
          text: '봉랍이 성한 단지에서 은화 몇 닢과 마른 향초가 나왔습니다. 향초에서는 아직 냄새가 났습니다.',
          xp: level => 9 + level * 2,
          gold: level => 5 + level
        },
        failure: {
          text: '연 단지에서 삭은 재만 쏟아졌습니다. 재를 뒤집어쓴 채 한참 기침했습니다.',
          xp: level => 3 + Math.floor(level / 2),
          hpLoss: 0.03
        }
      },
      {
        id: 'crypt-lid',
        title: '열린 석관',
        stat: 'might',
        checkLabel: '석관 뚜껑 덮기',
        action: '밀려난 석관 뚜껑을 다시 덮는다',
        text: '석관 하나의 뚜껑이 한 뼘쯤 밀려나 있습니다. 안쪽은 비어 있고, 밀린 방향은 역시 안에서 바깥입니다. 덮어 두지 않으면 뒤가 켕깁니다.',
        success: {
          text: '허리를 낮추고 밀어 뚜껑을 제자리에 맞췄습니다. 돌이 맞물리는 소리가 석실에 길게 울렸습니다.',
          xp: level => 11 + level * 2,
          healMp: 0.06
        },
        failure: {
          text: '뚜껑이 손에서 미끄러져 모서리가 발등을 쳤습니다. 결국 반쯤 덮은 채로 물러났습니다.',
          xp: level => 3 + Math.floor(level / 2),
          hpLoss: 0.06
        }
      },
      {
        id: 'crypt-mural',
        title: '붉은 밤의 벽화',
        stat: 'intelligence',
        checkLabel: '벽화 읽기',
        action: '벽화의 순서를 따라 읽는다',
        text: '석실 네 벽에 붉은 밤의 장면이 이어집니다. 세 왕국의 깃발이 한 자리에 모였다가, 다음 벽에서는 저마다 다른 방향으로 흩어집니다. 가운데 자리에 있었을 무언가는 지워져 있습니다.',
        success: {
          text: '깃발이 기운 각도로 순서를 맞추자 지워진 자리에 놓였던 것이 왕관이 아니라 궤짝이었음을 알아봤습니다.',
          xp: level => 13 + level * 3
        },
        failure: {
          text: '벽마다 다른 이야기를 하는 통에 순서가 엉켰습니다. 횃불 그을음만 벽에 더했습니다.',
          xp: level => 3 + Math.floor(level / 2)
        }
      },
      {
        id: 'crypt-ghostlight',
        title: '혼불',
        stat: 'wisdom',
        checkLabel: '혼불 따라가기',
        action: '혼불이 이끄는 쪽으로 따라간다',
        text: '푸른 혼불 하나가 통로 끝에 떠 있습니다. 다가가면 물러나고, 돌아서면 다시 다가옵니다. 망자가 길을 이르는 것인지, 끌어들이는 것인지는 알 수 없습니다.',
        success: {
          text: '혼불은 무너진 벽 틈 앞에서 멎었습니다. 틈 너머에 마른 보따리가 놓여 있었습니다.',
          xp: level => 10 + level * 2,
          item: () => (Math.random() < 0.5 ? 'hpSmall' : 'bandage')
        },
        failure: {
          text: '혼불을 쫓다 길을 잃고 같은 석실을 세 번 돌았습니다. 제자리로 돌아왔을 때는 숨이 가빴습니다.',
          xp: level => 3 + Math.floor(level / 2),
          mpLoss: 0.06
        }
      },
      {
        id: 'crypt-pilgrim',
        title: '순례자의 유해',
        stat: 'luck',
        checkLabel: '유해 곁 살피기',
        action: '유해 곁에 놓인 것들을 살핀다',
        text: '벽에 등을 기댄 채 숨을 거둔 순례자가 있습니다. 무릎 위에 펼쳐진 수첩은 마지막 장이 찢겨 나갔고, 곁에 지팡이와 보따리가 가지런히 놓여 있습니다.',
        success: {
          text: '보따리 안쪽은 마른 채였습니다. 수첩의 남은 장에는 들어온 길이 적혀 있어, 돌아갈 길이 한결 또렷해졌습니다.',
          xp: level => 9 + level * 2,
          item: () => ['hpSmall', 'mpSmall', 'wildHerbs', 'bandage'][Math.floor(Math.random() * 4)]
        },
        failure: {
          text: '보따리는 이미 누군가 뒤진 뒤였습니다. 수첩만 품에 넣고, 유해 앞에 잠시 고개를 숙였습니다.',
          xp: level => 3 + Math.floor(level / 2)
        }
      }
    ]
  };
  function dungeonEventPool(d) {
    const own = DG.EVENTS[d?.type] || [];
    return [...own, ...DUNGEON_EVENT_POOLS[DG.typeInfo(d).base]];
  }
  function pickDungeonEvent(d) {
    const c = ensureCampaign(),
      pool = dungeonEventPool(d),
      recent = c.recentDungeonEvents || [];
    let available = pool.filter(e => !recent.includes(e.id));
    if (!available.length) {
      c.recentDungeonEvents = recent.filter(id => !pool.some(e => e.id === id));
      available = pool;
    }
    const next = available[Math.floor(Math.random() * available.length)];
    c.recentDungeonEvents = [...(c.recentDungeonEvents || []).filter(id => id !== next.id), next.id].slice(-4);
    return next;
  }
  /* 사건 보상의 기준 레벨은 층이 깊을수록 올라간다 — 더 내려갈 이유가 된다. */
  function dungeonEventField(d) {
    const base = d.field?.region?.level || 1;
    return { ...d.field, region: { ...(d.field?.region || {}), level: base + (d.floor - 1) } };
  }
  function dungeonGimmickFor(d) {
    const floor = Math.max(1, Math.min(5, d?.floor || 1)),
      own = DG.FLOORS[d?.type]?.[floor - 1];
    if (own) return { id: `${d.type}-${floor}`, name: own[0], line: own[1] };
    return DUNGEON_GIMMICKS[DG.typeInfo(d).base][floor - 1];
  }
  function dungeonGimmickSummary(d) {
    const g = dungeonGimmickFor(d);
    return g ? `${g.name} — ${g.line}` : '';
  }
  // ===== 몬스터 등급·구간 스폰 규칙 =====
  // 0.5.24 — Lv 19 이상 후반부는 허용 레벨 차이를 ±3으로 넓힌다(그 아래는 기존 ±1). 티어는 현재 레벨의 티어를 넘지 못한다.
  // → Lv.1~4에는 1티어(일반)만, Lv.5~8에는 2티어(정예)까지, Lv.9~12에는 3티어(위험)까지, Lv.13+에는 4티어(재앙)까지.
  //   0.5.24 전에는 Lv 24~26에서 드래곤 보스 1~2종만 반복됐으나, ±3과 신규 수하 12종으로 여러 종이 고루 나온다.
  //   계산 전 레벨·몬스터 레벨을 1~30으로 클램프해 경계값도 안전하다.
  function monsterSpawnAllowed(m, level) {
    if (!m) return false;
    const L = Math.max(1, Math.min(30, Math.round(Number(level) || 1)));
    // 0.5.29 — 진짜 용 외관(드래곤·와이번)은 최종장(4막 후반, Lv 24~30)에서만 출현한다.
    if (/드래곤|와이번/.test(m.name || '') && L < 24) return false;
    const lv = Math.max(1, Math.min(30, m.level || 1)),
      tier = m.tier || monsterTierForLevel(lv),
      cap = monsterTierForLevel(L),
      span = L >= 19 ? 3 : 1;
    return Math.abs(lv - L) <= span && tier <= cap;
  }
  function filterSpawnableMonsters(ids, level) {
    return (ids || []).filter(id => monsterSpawnAllowed(W.monsters[id], level));
  }
  function spawnableMonsterIds(level) {
    return Object.keys(W.monsters).filter(id => monsterSpawnAllowed(W.monsters[id], level));
  }
  /* 0.5.17(#2188) — 지형별 생태 매칭.
   * 필드의 지형 분류(terrainClass: water·marsh·forest·… 18종)를 받아, 그 지형에 서식하는(biomes) 몬스터를
   * 82% 확률로 우선 추첨한다. 나머지 18%는 기존처럼 전체 풀에서 고르므로 가끔은 낯선 괴물도 나타난다.
   * 지형 매칭 풀이 비어 있는 레벨(후반 드래곤 구간 등)은 기존 전체 풀 추첨으로 자연스럽게 넘어간다. */
  const BIOME_FIELD_MATCH_CHANCE = 0.82;
  function normalizeTerrainClass(terrain) {
    if (!terrain) return '';
    if (typeof terrain === 'object') {
      const cls = terrainClassOf(terrain);
      return W.BIOME_LABELS?.[cls] ? cls : '';
    }
    return W.BIOME_LABELS?.[terrain] ? terrain : '';
  }
  function monsterFitsBiome(monster, terrainClass) {
    return Boolean(terrainClass && monster?.biomes?.includes(terrainClass));
  }
  function filterBiomeMonsters(ids, terrainClass) {
    return (ids || []).filter(id => monsterFitsBiome(W.monsters[id], terrainClass));
  }
  /* 0.5.31 — 길목의 정규 괴물은 일반·강화 등급을 우선한다(85%).
   * 0.5.29 고정 길목 풀에는 정예·보스가 섞여 있어 낮은 레벨 구간(초안여울~)에서 정예가 길을 막아
   * 반복 전멸하는 밸런스 튐이 있었다. 정예·보스는 15%의 '이따금 강적'으로 남기고,
   * 탐색 5% 기세 센 개체·던전·보스 관문·성소 사건에서는 그대로 등장한다. */
  const FIELD_STANDARD_GRADE_BIAS = 0.85;
  function standardGradeIds(ids) {
    return (ids || []).filter(id => !['정예', '보스'].includes(W.monsters[id]?.gradeLabel));
  }
  function preferStandardMonster(list) {
    if (!list?.length) return list;
    /* 우두머리(보스)는 길목 정규 괴물로 나오지 않는다 — 보스 관문·던전·최후막·성소 사건에서 만난다. */
    const nonBoss = list.filter(id => W.monsters[id]?.gradeLabel !== '보스');
    const candidates = nonBoss.length ? nonBoss : list;
    const standard = standardGradeIds(candidates);
    if (!standard.length || Math.random() >= FIELD_STANDARD_GRADE_BIAS) return candidates;
    return standard;
  }
  /* 0.5.31 — 로스터에 일반·강화 종이 없는 레벨대(Lv13~16 등 정예·보스만 있는 구간)에서는
   * 길목의 정규 괴물이 전부 정예·보스가 되어 전투가 12~16턴으로 길어졌다.
   * 그럴 때만 가까운 레벨대(±3)의 일반·강화 종을 빌려와 길목 굴러다니는 상대로 쓴다. */
  function nearestStandardMonsterIds(level) {
    const L = Math.max(1, Math.min(30, Math.round(Number(level) || 1)));
    const all = Object.keys(W.monsters).filter(id => {
      const m = W.monsters[id];
      return m && !['정예', '보스'].includes(m.gradeLabel) && !/드래곤|와이번/.test(m.name || '') && Math.abs((m.level || 1) - L) <= 3;
    });
    if (!all.length) return [];
    const sorted = all.sort((a, b) => Math.abs(W.monsters[a].level - L) - Math.abs(W.monsters[b].level - L));
    const ids = [];
    for (const id of sorted) {
      if (ids.length >= 8) break;
      ids.push(id);
    }
    return ids;
  }
  function pickFieldMonster(region, level, terrainClass) {
    const pool = filterSpawnableMonsters(region?.monsters, level);
    let base = pool.length ? pool : spawnableMonsterIds(level);
    /* 0.6.7 — 13레벨부터는 그 길목에 배치된 몇 마리만 되풀이되지 않게, 레벨이 맞는 종 전체를 함께 후보로 둔다(지형 우선은 아래에서 그대로). */
    if (region && level >= 13) base = [...new Set([...base, ...spawnableMonsterIds(level)])].filter(id => (W.monsters[id].level || 1) <= level + 1);
    if (region) {
      if (!standardGradeIds(base).length) {
        const near = nearestStandardMonsterIds(level);
        if (near.length) base = near;
      }
      base = preferStandardMonster(base);
    }
    const list = base;
    if (!list.length) return null;
    const cls = normalizeTerrainClass(terrainClass);
    if (cls) {
      const matched = filterBiomeMonsters(list, cls);
      if (matched.length && Math.random() < BIOME_FIELD_MATCH_CHANCE)
        return matched[Math.floor(Math.random() * matched.length)];
    }
    return list[Math.floor(Math.random() * list.length)];
  }
  /* ===== 0.5.24 — 1~4막 진행 · 보스 관문 · 돌파 배지 =====
   * 막은 지역 권장 레벨대로 나뉜다(W.WORLD_ACTS): 1막 변경지 Lv1~6 → 2막 숲/늪 7~12 → 3막 유적/왕릉 13~19 → 4막 용화염 문/신들의 무덤 20~30.
   * 관문은 진행을 막지 않는다. 자기 레벨이 막 입장 레벨(minLevel) 이상이면 열리고, 관문 수호자 레벨(gate.level)에 닿으면 도전할 수 있다.
   * 돌파하면 막 배지가 ✓로 바뀌고 은화·경험치 보상을 준다. 4개를 모두 돌파하면 결전 보상이 한 번 더 주어진다. */
  function actProgress(c = ensureCampaign()) {
    const lv = Math.max(1, Math.min(30, Math.round(Number(game.level) || 1))),
      gates = c.actGates || {};
    return (W.WORLD_ACTS || []).map(act => {
      const cleared = Boolean(gates[act.id]?.cleared),
        legacy = Boolean(gates[act.id]?.legacy),
        unlocked = lv >= act.minLevel,
        challengeAvailable = unlocked && !cleared && lv >= act.gate.level,
        remaining = Math.max(0, act.gate.level - lv),
        state = cleared ? 'cleared' : !unlocked ? 'locked' : challengeAvailable ? 'open' : 'progress',
        badge = cleared ? '✓ 돌파' : !unlocked ? `잠김 · Lv ${act.minLevel} 필요` : challengeAvailable ? '⚔ 도전 가능' : `Lv ${act.gate.level}에 도전 가능`;
      return { ...act, cleared, legacy, unlocked, challengeAvailable, remaining, state, badge, gateLevel: act.gate.level };
    });
  }
  function actClearedCount(c) {
    return actProgress(c).filter(a => a.cleared).length;
  }
  function actForStory(c = ensureCampaign()) {
    // 왕국 선택 전·왕국 완료 직후처럼 c.kingdom이 없을 때는 이야기 레벨이 30으로 튀므로 지금 내 레벨을 쓴다.
    const lv = c?.kingdom && c?.currentTown ? storyLevel(c) : Math.max(1, Math.min(30, Math.round(Number(game.level) || 1)));
    return W.actForLevel(lv);
  }
  /* 0.6.5 — 권장 레벨을 넘겨 찾아가면 우두머리도 네 레벨까지 따라 오른다. */
  function gateLevelFor(gate) {
    return bossLevelFor(gate.level, BOSS_TUNING.gateReach);
  }
  function actGateMonster(act) {
    const level = gateLevelFor(act.gate),
      tier = monsterTierForLevel(level),
      info = monsterTierInfo(tier);
    DATA.monsters[act.gate.id] = {
      name: act.gate.name,
      ...bossStatsFor('gate', level),
      drops: [],
      level,
      tier,
      gradeLabel: '보스',
      tierName: info.title,
      minLevel: info.minLevel,
      maxLevel: info.maxLevel,
      stage: info.stage,
      stageLabel: info.stageLabel,
      category: act.gate.category,
      species: act.gate.species,
      special: W.monsterSpecialFor(`${act.gate.species} ${act.gate.name}`),
      isBoss: true
    };
    return act.gate.id;
  }
  /* ===== 0.5.36 — 장비 노후 판정 =====
   * 레벨에 맞는 등급(itemGradeForLevel)보다 낮은 장비를 차고 있으면 알려 준다.
   * 1막 관문(Lv6)은 한 등급 뒤처진 장비로는 승률 0%인데(tools/simulate-boss.js) 그동안 아무 신호도 없었다. */
  const GEAR_SLOT_LABELS = {
    weapon: '무기',
    armor: '갑옷',
    helmet: '투구',
    shield: '방패',
    gloves: '장갑',
    boots: '신발'
  };
  function gearAgeReport(level = game.level) {
    const want = itemGradeForLevel(level),
      behind = [];
    for (const [slot, label] of Object.entries(GEAR_SLOT_LABELS)) {
      const item = resolveItem(game.equipment?.[slot]);
      if (!item) {
        behind.push({ slot, label, grade: 0, gap: want });
        continue;
      }
      const g = Number(item.grade || item.tier || 1);
      if (g < want) behind.push({ slot, label, grade: g, gap: want - g });
    }
    return { want, behind, worst: behind.reduce((n, x) => Math.max(n, x.gap), 0) };
  }
  function gearAgeLine(level = game.level) {
    const r = gearAgeReport(level);
    if (!r.behind.length) return '';
    const names = r.behind.map(x => `${x.label}(${x.grade ? x.grade + '등급' : '없음'})`).join(' · ');
    return `지금 레벨에 맞는 장비는 ${r.want}등급입니다. 뒤처진 자리 — ${names}. ${r.want >= 3 ? '현상 사냥이나 대장간 세공으로 끌어올리는' : '무기점에서 손보는'} 편이 안전합니다.`;
  }
  /* ===== 0.5.36 — 관문 전력 안내 =====
   * 선택 전투인 보스 관문에 아무 정보 없이 뛰어들던 것을 고친다.
   * 내 한 턴 피해와 보스의 한 턴 피해로 버티는 턴을 견주어 판정을 보여 준다. */
  function actGateOutlook(act) {
    const level = gateLevelFor(act.gate);
    return bossOutlook(act.gate, level, bossStatsFor('gate', level));
  }
  function bossOutlook(gate, level, stats) {
    const enrage = 1 + (BOSS_TUNING.enrageAttack - 1) * BOSS_TUNING.enrageAt,
      d = derivedStats(),
      hitRate = Math.max(5, Math.min(100, accuracyVs(level))) / 100,
      myHit = Math.max(1, Math.floor(3.5 + d.attack - (stats.defense || 0))),
      myDps = Math.max(0.5, myHit * hitRate),
      foeDps = Math.max(
        1,
        mitigatedDamage(stats.attack * enrage, d.defense, level) * (1 - (d.evasion || 0) / 100)
      ),
      turnsToKill = stats.hp / myDps,
      turnsToDie = game.maxHp / foeDps,
      margin = turnsToDie / Math.max(0.5, turnsToKill),
      verdict = margin >= 1.8 ? 'ready' : margin >= 0.8 ? 'tight' : margin >= 0.2 ? 'risky' : 'hopeless';
    return {
      gate,
      level,
      stats,
      myHit,
      hitPct: Math.round(hitRate * 100),
      foeHit: Math.round(foeDps),
      turnsToKill: Math.max(1, Math.round(turnsToKill)),
      turnsToDie: Math.max(1, Math.round(turnsToDie)),
      margin,
      verdict
    };
  }
  const ACT_GATE_VERDICT = {
    ready: { label: '해 볼 만하다', line: '지금 전력이면 충분히 맞설 수 있습니다.' },
    tight: { label: '빠듯하다', line: '아슬아슬합니다. 회복제를 넉넉히 챙기는 편이 좋습니다.' },
    risky: {
      label: '위험하다',
      line: '힘으로만 맞서면 집니다. 전조를 읽어 방어하고 물약을 갖춰야 승산이 있습니다.'
    },
    hopeless: {
      label: '무모하다',
      line: '지금 전력으로는 이기기 어렵습니다. 장비를 손보거나 더 단련한 뒤 오십시오.'
    }
  };
  const BOSS_ADVICE =
    '우두머리는 세 턴마다 무거운 한 수를 준비하고, 생명력이 절반 아래로 떨어지면 격노해 더 거세고 잦게 몰아칩니다. 전조가 보이면 방어로 흘려내십시오. 물약은 한 턴에 하나만 마실 수 있습니다.';
  /* 0.5.36 — 도전 전 전력 안내 화면 */
  function showActGateBriefing(actId) {
    const c = ensureCampaign(),
      act = actProgress(c).find(a => a.id === Number(actId));
    if (!act) return showTown('');
    if (act.cleared)
      return showTown(`${act.short} ${act.label}의 우두머리는 이미 쓰러졌습니다. 다음 구간의 우두머리를 찾아보십시오.`);
    if (!act.challengeAvailable) {
      const msg = !act.unlocked
        ? `${act.short} ${act.label}의 길은 아직 열리지 않았습니다. 먼저 몸을 충분히 단련해야 합니다.`
        : `${act.gate.name}의 기세가 아직 이르지 않습니다. 조금 더 강해진 뒤(현재 레벨 ${game.level}) 다시 도전하십시오.`;
      return showTown(msg);
    }
    const o = actGateOutlook(act),
      v = ACT_GATE_VERDICT[o.verdict];
    game.location = `${c.currentTown?.name || ''} · ${act.gate.name}`;
    clear();
    $('#story-title').textContent = act.gate.name;
    $('#location-kicker').textContent = `${act.short} ${act.label} · 권장 레벨 ${act.gate.level}`;
    render();
    log(`${act.gate.blurb}. ${act.gate.name}${josa(act.gate.name, '은/는').slice(act.gate.name.length)} 권장 레벨 ${act.gate.level}의 우두머리입니다.`);
    log(
      `전력 — 내 한 방 약 ${o.myHit}(명중 ${o.hitPct}%) · 상대 생명력 ${o.stats.hp} → 쓰러뜨리기까지 약 ${o.turnsToKill}턴. ` +
        `상대 한 방 약 ${o.foeHit} · 내 생명력 ${game.maxHp} → 버티는 턴 약 ${o.turnsToDie}턴.`,
      'system'
    );
    log(`판정 — ${v.label}. ${v.line}`, 'system');
    const gearLine = gearAgeLine();
    if (gearLine) log(gearLine, 'system');
    log(BOSS_ADVICE, 'system');
    log(
      `관문은 선택입니다. 이기지 못할 것 같으면 전투 중 ${'도망'}을 골라 물러날 수 있고, 권장 레벨 이상이면 도망은 반드시 성공합니다.`,
      'system'
    );
    button(
      `${act.gate.name}에게 도전한다`,
      `${v.label} — ${v.line}`,
      () => startActGate(act.id)
    );
    button('장비를 먼저 손본다', '무기점 진열대를 본다', () => showShop(c.currentTown, '무기점'));
    button('물러난다', '마을 선택지로 돌아간다', () => showTown());
  }
  function startActGate(actId) {
    const c = ensureCampaign(),
      act = actProgress(c).find(a => a.id === Number(actId));
    if (!act) return showTown('');
    if (act.cleared) return showTown(`${act.short} ${act.label}의 우두머리는 이미 쓰러졌습니다. 다음 구간의 우두머리를 찾아보십시오.`);
    if (!act.challengeAvailable) {
      const msg = !act.unlocked
        ? `${act.short} ${act.label}의 길은 아직 열리지 않았습니다. 먼저 몸을 충분히 단련해야 합니다.`
        : `${act.gate.name}의 기세가 아직 이르지 않습니다. 조금 더 강해진 뒤(현재 레벨 ${game.level}) 다시 도전하십시오.`;
      return showTown(msg);
    }
    c.pendingActGate = act.id;
    const id = actGateMonster(act);
    startCombat(id, `${act.gate.name}`, 'act-gate');
  }
  function finishActGate(actId, won = true) {
    const c = ensureCampaign(),
      act = (W.WORLD_ACTS || []).find(a => a.id === Number(actId));
    c.pendingActGate = null;
    if (!act) return showTown();
    if (!won) return showTown(`${act.gate.name} 앞에서 물러났습니다. 숨을 고른 뒤 다시 도전할 수 있습니다.`);
    c.actGates ||= {};
    const first = !c.actGates[act.id]?.cleared;
    c.actGates[act.id] = { cleared: true, legacy: false, clearedAt: game.level };
    let note = `${josa(act.gate.name, '을/를')} 물리치고 「${act.label}」의 고개를 넘었습니다.`;
    if (first) {
      const r = act.reward || { gold: 0, xp: 0 };
      if (r.gold) game.gold += r.gold;
      if (r.xp) gainXp(r.xp);
      const piece = DATA.items[dropLineage(LINEAGE_SETS[act.id - 1].id, act.gate.level)];
      note += ` ${josa(piece.name, '을/를')} 손에 넣었습니다(${gearOptionsText(piece)}).`;
      note += ` 전리품으로 은화 ${r.gold}닢과 경험 ${r.xp}을 얻었습니다.`;
      const total = (W.WORLD_ACTS || []).length,
        clearedCount = actClearedCount(c);
      if (clearedCount >= total && !c.actFinalRewardClaimed) {
        c.actFinalRewardClaimed = true;
        const fr = W.ACT_FINAL_REWARD || { gold: 0, xp: 0 };
        if (fr.gold) game.gold += fr.gold;
        if (fr.xp) gainXp(fr.xp);
        note += ` 네 구간의 우두머리를 모두 쓰러뜨렸습니다 — 은화 ${fr.gold}닢과 경험 ${fr.xp}을 받았습니다. 이제 「신들의 무덤」 아래 문지기 나르벨이 기다리는 왕도 지하로 향할 수 있습니다.`;
      } else if (clearedCount < total) note += ` 아직 ${total - clearedCount}구간의 우두머리가 남아 있습니다.`;
    }
    render();
    showTown(note);
  }
  /* ===== 0.6.5 — 되살아난 메아리 =====
   * 나르벨을 쓰러뜨리거나 결말을 본 뒤에 이어지는 도전. 쓰러뜨린 우두머리들이 차례로 되살아나며,
   * 두 단계마다 레벨이 하나씩 오르고 단계마다 조금씩 단단해진다. 끝은 없다. */
  function echoFoe(rank) {
    const pool = [
        ...(W.WORLD_ACTS || []).map(a => a.gate),
        { name: '문지기 마족 나르벨', species: '상급 마족', category: '악마형', blurb: '재 속에서 다시 일어선 신들의 무덤의 문지기' }
      ],
      gate = pool[(rank - 1) % pool.length],
      level = bossLevelFor(Math.max(30, Math.min(52, game.level)) + Math.floor(rank / 2), 3),
      grow = 1 + 0.01 * (rank - 1);
    return {
      gate: { ...gate, name: `되살아난 ${gate.name}`, level },
      level,
      stats: bossStatsFor('echo', level, grow)
    };
  }
  function echoReward(rank) {
    return { gold: 260 + 20 * rank, relic: rank % 3 === 0 };
  }
  function showEchoBriefing() {
    const c = ensureCampaign(),
      rank = openAfterglow().rank + 1,
      foe = echoFoe(rank),
      o = bossOutlook(foe.gate, foe.level, foe.stats),
      v = ACT_GATE_VERDICT[o.verdict],
      r = echoReward(rank);
    game.location = `${c.currentTown?.name || ''} · 되살아난 메아리`;
    clear();
    $('#story-title').textContent = foe.gate.name;
    $('#location-kicker').textContent = `되살아난 메아리 ${rank}단계 · 레벨 ${foe.level}`;
    render();
    log(`${foe.gate.blurb}. 재가 된 이름이 다시 몸을 얻어 길목에 섰습니다. 단계가 오를수록 더 강한 모습으로 돌아옵니다.`);
    log(
      `전력 — 내 한 방 약 ${o.myHit}(명중 ${o.hitPct}%) · 상대 생명력 ${o.stats.hp} → 쓰러뜨리기까지 약 ${o.turnsToKill}턴. ` +
        `상대 한 방 약 ${o.foeHit} · 내 생명력 ${game.maxHp} → 버티는 턴 약 ${o.turnsToDie}턴.`,
      'system'
    );
    log(`판정 — ${v.label}. ${v.line}`, 'system');
    log(`이기면 은화 ${r.gold}닢, 별의 조각 4개, 「${LINEAGE_SETS[(rank - 1) % LINEAGE_SETS.length].prefix}」 전설 부위 하나${r.relic ? ', 별의 유물 하나' : ''}를 얻습니다. 져도 단계는 줄지 않습니다.`, 'system');
    log(BOSS_ADVICE, 'system');
    button(`${foe.gate.name}에게 도전한다`, `${v.label} — ${v.line}`, () => {
      const tier = monsterTierForLevel(foe.level),
        info = monsterTierInfo(tier);
      DATA.monsters.echoBoss = {
        name: foe.gate.name,
        ...foe.stats,
        drops: [],
        level: foe.level,
        tier,
        gradeLabel: '보스',
        tierName: info.title,
        minLevel: info.minLevel,
        maxLevel: info.maxLevel,
        stage: info.stage,
        stageLabel: info.stageLabel,
        category: foe.gate.category,
        species: foe.gate.species,
        special: W.monsterSpecialFor(`${foe.gate.species} ${foe.gate.name}`),
        isBoss: true
      };
      startCombat('echoBoss', `되살아난 메아리 ${rank}단계`, 'echo-won');
    });
    button('물러난다', '마을 선택지로 돌아간다', () => showTown());
  }
  function finishEcho() {
    const glow = openAfterglow(),
      rank = glow.rank + 1,
      r = echoReward(rank),
      foe = echoFoe(rank),
      got = [];
    glow.rank = rank;
    game.gold += r.gold;
    const piece = DATA.items[dropLineage(LINEAGE_SETS[(rank - 1) % LINEAGE_SETS.length].id, foe.level)];
    got.push(`${piece.name}(${gearOptionsText(piece)})`);
    gainShards(4);
    if (r.relic) got.push(createStarRelic(foe.level));
    render();
    showTown(
      `되살아난 메아리 ${rank}단계를 잠재웠습니다. 은화 ${r.gold}닢 · 별의 조각 4개 · ${got.join(' · ')}. 다음에는 ${josa(echoFoe(rank + 1).gate.name, '이/가')} 기다립니다.`
    );
  }
  function actStripHtml(c = ensureCampaign()) {
    const acts = actProgress(c),
      current = actForStory(c);
    const chips = acts
      .map(a => {
        const isCurrent = a.id === current.id,
          stateText = a.cleared ? '지나온 구간' : isCurrent ? '지금 걷는 구간' : '아직 먼 구간';
        return `<div class="map-act-chip act-${a.id} is-${a.state}${isCurrent ? ' is-current' : ''}" data-act="${a.id}" title="${a.name} — ${stateText}"><span class="act-no">${a.short}</span><strong class="act-name">${a.label}</strong><span class="act-badge">${stateText}</span></div>`;
      })
      .join('');
    return `<div class="map-act-strip" aria-label="여정의 네 구간"><div class="map-act-head"><strong>여정의 네 구간</strong><span>${current.name}</span></div><div class="map-act-chips">${chips}</div></div>`;
  }
  function conquestHtml() {
    const c = ensureCampaign(),
      acts = actProgress(c),
      cleared = acts.filter(a => a.cleared).length,
      ev = ['forest', 'forge', 'dragon'].filter(k => game.flags?.events?.[k]).length,
      clues = ['relic', 'dragon'].filter(k => game.flags?.[k]).length;
    const actRows = acts
      .map(
        a =>
          `<li class="conquest-act is-${a.state}"><b>${a.short} ${a.label}</b><em>${a.cleared ? '지나왔다' : a.challengeAvailable ? '우두머리가 기다린다' : a.unlocked ? '길 위에 있다' : '아직 멀다'}</em></li>`
      )
      .join('');
    return `<article class="quest-card conquest-card"><strong class="quest-objective-title">잿빛 심장으로 가는 길</strong><p>세이룬 왕국의 네 구간을 지나 용화염 문과 신들의 무덤 앞에 서면, 문지기 마족 나르벨과 모데우스의 잔영이 마지막 길을 막아설 것입니다.</p><p class="conquest-count">지나온 구간 ${cleared} / ${acts.length} · 세 지방 성소의 사건 ${ev} / 3 · 봉인의 단서 ${clues} / 2</p><ul class="conquest-acts">${actRows}</ul><small class="conquest-hint">구간의 끝에는 그 땅을 지키는 우두머리가 있습니다. 마을에서 그에게 도전할 수 있으며, 도전하지 않아도 길은 이어집니다.</small></article>`;
  }
  const $ = s => document.querySelector(s),
    el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
  // 0.5.28 — 단일 직선 노선: 혈통과 무관하게 세이룬 왕국 강 지방의 나루 마을 강물나루에서 여정이 시작된다.
  const starts = { river: '강물나루', leaf: '강물나루', stone: '강물나루' };
  const START_TOWN = '강물나루';
  const npcNames = [
    '하넬',
    '오르반',
    '미렌',
    '라그나',
    '벨로',
    '세리안',
    '도브',
    '이셀',
    '카르모',
    '네리아',
    '브란',
    '엘모'
  ];
  const GEAR_FAMILIES = [
    'dagger',
    'shortsword',
    'longsword',
    'greatsword',
    'spear',
    'mace',
    'battlemace',
    'scythe',
    'dualsword',
    'bow',
    'warhammer',
    'axe',
    'poleaxe',
    'longbow',
    'crossbow',
    'staff',
    'wand',
    'armor',
    'helmet',
    'gloves',
    'boots',
    'shield'
  ];
  // 0.5.0 — 1~5등급 장비 ID(family-g1..g5)
  const gearId = (family, grade) => `${family}-g${Math.max(1, Math.min(6, Number(grade) || 1))}`;
  const ROUTE_VERSION = 3; // 0.9.16 — 레벨 6 마을 이후 구간 길목 4 → 5곳(옛 세이브는 마을에서 길이를 새로 맞춘다)
  function randomFieldCount(legIdx = 0) {
    // 구간마다 길목 수가 고정돼 있어, 같은 여정은 늘 같은 길을 걷는다.
    // 0.9.16 — 레벨 6 마을(왕도) 이후 구간은 5곳, 그 전은 4곳.
    return W.routeLegFieldCount ? W.routeLegFieldCount(legIdx) : W.FIELDS_PER_LEG;
  }
  /* 0.5.39 — 옛 세이브의 괴물별 전리품(loot-N)을 무리 공용 재료로 바꿔 합친다. */
  function mergeLegacyLoot(c) {
    const merged = id => DATA.items[id]?.mergedInto;
    if (c.request && merged(c.request.itemId)) c.request.itemId = merged(c.request.itemId);
    if (!(game.inventory || []).some(s => merged(s.id))) return;
    const out = [];
    for (const stack of game.inventory) {
      const id = merged(stack.id) || stack.id,
        same = out.find(x => x.id === id);
      if (same && merged(stack.id)) same.count += stack.count;
      else if (merged(stack.id)) out.push({ id, ...DATA.items[id], count: stack.count });
      else if (same && id.startsWith('mat-')) same.count += stack.count;
      else out.push(stack);
    }
    game.inventory = out;
  }
  function ensureCampaign() {
    if (!game.campaign) game.campaign = { completed: {}, visitedFields: 0, completedFieldKeys: [] };
    if (!game.campaign.completed) game.campaign.completed = {};
    if (!Number.isFinite(game.campaign.visitedFields)) game.campaign.visitedFields = 0;
    if (!Array.isArray(game.campaign.completedFieldKeys)) game.campaign.completedFieldKeys = [];
    // 최근 겹친 필드 사건 ID(중복 방지). 옛 세이브에는 없으므로 불러올 때 채워 준다.
    if (!Array.isArray(game.campaign.recentFieldEvents)) game.campaign.recentFieldEvents = [];
    // 0.9.9 — 비전투 지형 사건(조사) 쿨다운(남은 필드 이동/전투 루틴 수). 옛 세이브에는 없으므로 0으로 채운다.
    if (!Number.isFinite(game.campaign.fieldEventCooldown)) game.campaign.fieldEventCooldown = 0;
    // 0.9.11 — 최근에 본 조사 상황 묘사·괴물 조우 서술 ID(연속 중복 방지). 옛 세이브에는 없으므로 빈 배열로 채운다.
    if (!Array.isArray(game.campaign.recentExploreScenes)) game.campaign.recentExploreScenes = [];
    // 마을 광장에서 완료한 재회 사건(마을 id -> 사건 id).
    if (!game.campaign.townEncounters || typeof game.campaign.townEncounters !== 'object')
      game.campaign.townEncounters = {};
    // 방문한 마을(세계지도 표시)과 왕국 인연 NPC를 만난 마을 기록.
    if (!Array.isArray(game.campaign.visitedTowns)) game.campaign.visitedTowns = [];
    if (!game.campaign.townContacts || typeof game.campaign.townContacts !== 'object')
      game.campaign.townContacts = {};
    // 지방별로 끝낸 의뢰 수.
    if (!game.campaign.deliveries || typeof game.campaign.deliveries !== 'object')
      game.campaign.deliveries = {};
    /* 0.5.40 — 사람에게 받는 의뢰. */
    if (!Array.isArray(game.campaign.quests)) game.campaign.quests = [];
    if (!Number.isFinite(game.campaign.questSerial)) game.campaign.questSerial = 0;
    if (!Number.isFinite(game.campaign.questsDone)) game.campaign.questsDone = game.campaign.deliveries
      ? Object.values(game.campaign.deliveries).reduce((n, v) => n + (Number(v) || 0), 0)
      : 0;
    if (!game.campaign.questsByGiver || typeof game.campaign.questsByGiver !== 'object')
      game.campaign.questsByGiver = {};
    // 0.5.16(#2065) — 필드 이동 중 나무상자 이벤트 쿨다운(남은 필드 이동 수). 옛 세이브에는 없으므로 0으로 채운다.
    if (!Number.isFinite(game.campaign.fieldChestCooldown)) game.campaign.fieldChestCooldown = 0;
    if (typeof game.campaign.fieldChestWon !== 'boolean') game.campaign.fieldChestWon = false;
    // 0.5.19(#2351) — 비전투 이동 이벤트(떠돌이 행상 · 쓰러진 상인의 수레) 쿨다운과 평판 기록. 옛 세이브에는 없으므로 기본값을 채운다.
    if (!Number.isFinite(game.campaign.travelMerchantCooldown)) game.campaign.travelMerchantCooldown = 0;
    if (!Number.isFinite(game.campaign.travelCartCooldown)) game.campaign.travelCartCooldown = 0;
    if (!Number.isFinite(game.campaign.cartGoodwill)) game.campaign.cartGoodwill = 0;
    if (!Number.isFinite(game.campaign.shadyPending)) game.campaign.shadyPending = 0;
    if (typeof game.campaign.townGoodwill !== 'boolean') game.campaign.townGoodwill = false;
    // 0.5.24 — 1~4막 관문 돌파 기록. 옛 세이브(필드 없음)는 현재 레벨보다 낮은 막을 이미 지나온 막(돌파)으로 간주해 호환한다.
    if (!game.campaign.actGates || typeof game.campaign.actGates !== 'object') {
      const gates = {},
        legacyLevel = Math.max(1, Math.min(30, Math.round(Number(game.level) || 1)));
      for (const act of W.WORLD_ACTS || []) {
        if (legacyLevel > act.maxLevel) gates[act.id] = { cleared: true, legacy: true };
      }
      game.campaign.actGates = gates;
    }
    if (typeof game.campaign.actFinalRewardClaimed !== 'boolean') game.campaign.actFinalRewardClaimed = false;
    // 0.5.29 — 마을별 고유 사연 완료 기록 · 대장간 벼리기(남은 전투 수)
    if (!game.campaign.townUnique || typeof game.campaign.townUnique !== 'object') game.campaign.townUnique = {};
    if (!Number.isFinite(game.campaign.temperBattles)) game.campaign.temperBattles = 0;
    const c = game.campaign;
    mergeLegacyLoot(c);
    if ('request' in c || 'requestOffer' in c) convertOldRequest(c);
    /* 0.5.28 — 단일 왕국·16마을 직선 노선 이관: 옛 세이브(왕국 3곳·마을 32곳)의 현재/마지막 마을을 새 노선의 같은 이름 마을로 옮긴다.
     * 이름이 없으면 옛 레벨과 가장 가까운 새 마을로 보낸다. 길 위에서 저장된 옛 세이브는 마을 앞으로 돌려세운다. */
    const fixTown = t => {
      if (!t) return null;
      /* 이름을 먼저 본다 — 마을 32곳 시절의 옛 세이브는 같은 id가 다른 마을을 가리킨다. */
      const byName = W.villages.find(v => v.name === t.name);
      if (byName) return byName;
      const byId = W.villages.find(v => v.id === t.id);
      if (byId) return byId;
      const lv = Math.max(1, Math.min(30, Number(t.level) || 1));
      return W.villages.slice().sort((a, b) => Math.abs(a.level - lv) - Math.abs(b.level - lv))[0] || W.villages[0];
    };
    if (c.currentTown) {
      const t = fixTown(c.currentTown);
      c.currentTown = t;
      c.kingdom = t.kingdom;
      c.kingdomIndex = W.kingdoms.findIndex(k => k.id === t.kingdom);
      c.townIndex = t.routeIndex;
    }
    if (c.lastTown) c.lastTown = fixTown(c.lastTown);
    if (Array.isArray(c.visitedTowns))
      c.visitedTowns = [...new Set(c.visitedTowns.map(id => W.villages.find(v => v.id === id)?.id || null).filter(Boolean))];
    if (c.routeVersion === 1) {
      /* 마을 16곳 → 24곳. 길목 열쇠에 적힌 마을 순번을 새 순번으로 옮기고, 걷던 구간의 길이를 새 길이에 맞춘다. */
      c.routeVersion = ROUTE_VERSION;
      c.completedFieldKeys = [
        ...new Set(
          c.completedFieldKeys.map(key =>
            String(key).replace(/-(\d+)-(\d+)$/, (all, idx, step) => {
              const to = W.villages.findIndex(v => v.id === `v-${idx}`);
              return to < 0 ? all : `-${to}-${step}`;
            })
          )
        )
      ];
      c.fieldTarget = randomFieldCount(c.townIndex);
      c.fieldStep = Math.max(0, Math.min(c.fieldTarget - 1, Number(c.fieldStep) || 0));
    }
    if (c.routeVersion !== ROUTE_VERSION) {
      c.routeVersion = ROUTE_VERSION;
      if (c.currentTown) {
        c.fieldStep = 0;
        c.fieldTarget = randomFieldCount(c.townIndex);
        c.currentField = null;
        c.currentRegion = null;
        c.dungeon = null;
        c.rumor = null;
      }
      // 옛 '완료한 왕국' 기록은 세 지방 신뢰 계산을 노선 진행도로 바꿨으므로 비운다
      c.completed = {};
    }
    // 0.5.31 — 연대기(붉은 봉랍) · 옛 유산 · 여관 손질/소문 상태 기본값
    if (window.CROWN_LEGACY?.ensure) window.CROWN_LEGACY.ensure(c);
    return c;
  }
  function clear() {
    $('#story-feed').replaceChildren();
    $('#story-choices').replaceChildren();
  }
  /* 이미 가득 찼을 때는 쉬어도 얻는 것이 없으므로, 값을 치르거나 습격을 겪지 않게 선택지를 잠근다. */
  const RESTED_TEXT = '생명력과 마력이 이미 가득하다';
  function isRested() {
    return game.hp >= game.maxHp && game.mp >= game.maxMp;
  }
  function button(label, sub, fn, opts = {}) {
    const b = el('button', 'story-choice-line' + (opts.disabled ? ' is-disabled' : ''));
    b.type = 'button';
    /* 0.5.20 — 무기 진열/판매 줄에는 무기 종류별 일러스트를 붙인다. (0.5.21 — 붉은 전기 아크 제거)
     * 0.5.27 — 영웅 이상 무기(opts.lightningGrade 4·5)에는 무기를 감싸는 번개 캔버스를 얹는다. */
    const lit = opts.lightningGrade >= 4 && opts.lightningFamily
      ? lightningCanvasHtml('weapon', opts.lightningFamily, opts.lightningGrade)
      : '';
    const art = opts.art
      ? `<span class="sc-art"><img src="${opts.art}" alt="" aria-hidden="true" draggable="false" decoding="async" />${lit}</span>`
      : '';
    const tip = opts.tip
      ? `<span class="sc-tip" role="note">${opts.tip}</span>`
      : '';
    b.innerHTML = `<span class="sc-num">✧</span>${art}<span class="sc-body"><strong>${label}</strong><small>${sub || ''}</small></span>${tip}`;
    if (tip) b.classList.add('has-tip');
    if (lit) crownLightningAttach(b);
    if (opts.disabled) {
      b.disabled = true;
      b.setAttribute('aria-disabled', 'true');
      b.onclick = () => {};
    } else b.onclick = fn;
    $('#story-choices').append(b);
  }
  function npcFor(town, offset) {
    const i = Math.max(
      0,
      W.villages.findIndex(v => v.id === town.id)
    );
    return npcNames[(i + offset) % npcNames.length];
  }
  /* ===== 0.5.29 — 마을 특화: 지방별 특화 시설 · 마을 고유 사연 · 특산품/한정 재료 · 마을별 시세 ===== */
  const TOWN_SPECIAL_LIST = W.TOWN_SPECIALS || [];
  const TOWN_TRADE_BIAS = [
    { weapon: 1.0, goods: 0.92, sell: 1.0 },   // 강물나루
    { weapon: 1.0, goods: 0.95, sell: 1.0 },   // 초안여울
    { weapon: 1.0, goods: 0.9, sell: 1.02 },   // 풍차마루
    { weapon: 0.96, goods: 0.88, sell: 1.05 }, // 메벤포구 — 포구 교역
    { weapon: 1.08, goods: 1.08, sell: 1.05 }, // 세이룬 왕도 — 왕도 물가
    { weapon: 1.0, goods: 0.9, sell: 1.03 },   // 은잎숲
    { weapon: 1.02, goods: 0.88, sell: 1.03 }, // 이슬골
    { weapon: 1.0, goods: 0.86, sell: 1.05 },  // 마로스잎터 — 약초 산지
    { weapon: 0.97, goods: 0.93, sell: 1.04 }, // 옹이마루
    { weapon: 1.02, goods: 0.9, sell: 1.03 },  // 아르실라
    { weapon: 1.0, goods: 0.92, sell: 1.02 },  // 카칸뜰
    { weapon: 1.0, goods: 0.96, sell: 1.04 },  // 데벤울
    { weapon: 1.02, goods: 0.98, sell: 1.05 }, // 묵은종터
    { weapon: 1.02, goods: 1.04, sell: 1.06 }, // 옛 왕도 드라고니아 — 유물 상
    { weapon: 0.86, goods: 1.0, sell: 1.05 },  // 돌심장 성도 — 대장간
    { weapon: 0.9, goods: 0.98, sell: 1.04 },  // 포탄굴뚝
    { weapon: 0.9, goods: 1.02, sell: 1.06 },  // 무쇠다리
    { weapon: 0.92, goods: 1.02, sell: 1.05 }, // 부빈광산촌
    { weapon: 0.96, goods: 1.04, sell: 1.05 }, // 서리목
    { weapon: 0.96, goods: 1.06, sell: 1.04 }, // 리온봉
    { weapon: 0.98, goods: 1.08, sell: 1.05 }, // 검은모래터
    { weapon: 1.02, goods: 1.12, sell: 1.06 }, // 무로스재
    { weapon: 1.02, goods: 1.06, sell: 1.08 }, // 등불터
    { weapon: 1.04, goods: 1.14, sell: 1.08 }  // 용화염 문·신들의 무덤 관문
  ];
  function townIndexFor(town) {
    const i = town?.routeIndex ?? W.villages.findIndex(v => v.id === town?.id);
    return Math.max(0, Math.min(TOWN_SPECIAL_LIST.length - 1, Number(i) || 0));
  }
  function townSpecialFor(town) {
    const i = townIndexFor(town),
      sp = TOWN_SPECIAL_LIST[i] || TOWN_SPECIAL_LIST[0];
    return sp ? { ...sp, specialtyItem: DATA.items[sp.specialty.id], localMatItem: DATA.items[sp.localMat.id] } : null;
  }
  function townTradeBias(town) {
    const bias = TOWN_TRADE_BIAS[townIndexFor(town)] || { weapon: 1, goods: 1, sell: 1 };
    return townHonored(town) ? { ...bias, weapon: bias.weapon * 0.92, goods: bias.goods * 0.92 } : bias;
  }
  /* ===== 0.5.36 — 마을의 하루 =====
   * 마을이 방문할 때마다 똑같던 것을 고친다. 마을에 들어설 때 하루의 사정을 뽑아
   * 상점가·숙박비·의뢰 보상에 실제로 반영하고, 광장과 여관의 말에도 묻어난다.
   * 평온한 날이 가장 흔하고(35%), 나머지 넷이 나눠 가진다. */
  const TOWN_MOODS = [
    {
      id: 'calm',
      weight: 35,
      name: '평온한 날',
      line: '별다른 일 없는 하루입니다. 장이 느슨하게 서고 사람들은 제 일을 봅니다.',
      buy: 1,
      sell: 1,
      inn: 1,
      request: 1
    },
    {
      id: 'market',
      weight: 20,
      name: '장날',
      line: '장날입니다. 좌판이 길게 늘어서고 흥정 소리가 담을 넘습니다 — 물건이 싸고, 들고 온 짐도 값을 더 받습니다.',
      buy: 0.88,
      sell: 1.12,
      inn: 1,
      request: 1
    },
    {
      id: 'festival',
      weight: 15,
      name: '축일',
      line: '마을의 축일입니다. 광장에 등이 걸리고, 여관 주인이 길손에게도 방 하나를 거저 내줍니다.',
      buy: 1,
      sell: 1,
      inn: 0,
      request: 1
    },
    {
      id: 'levy',
      weight: 15,
      name: '징발령',
      line: '왕실 징발령이 붙었습니다. 쇠붙이가 모두 끌려가 무기값이 올랐지만, 사람이 모자라 의뢰 삯은 후합니다.',
      buy: 1.18,
      sell: 1.05,
      inn: 1,
      request: 1.3
    },
    {
      id: 'blight',
      weight: 15,
      name: '돌림병 기운',
      line: '돌림병 기운이 돕니다. 약재가 동나 회복제값이 뛰었고, 여관은 방값을 올려 받습니다.',
      buy: 1.25,
      sell: 0.95,
      inn: 1.6,
      request: 1.15
    }
  ];
  function townMoodById(id) {
    return TOWN_MOODS.find(m => m.id === id) || TOWN_MOODS[0];
  }
  /* 마을 방문 순서에서 바로 뽑는다(Math.random 미사용).
   * 전역 난수를 건드리지 않아 저장·재현이 어긋나지 않고, 같은 방문은 늘 같은 하루가 된다. */
  function moodFraction(c, town) {
    const key = `${town?.id || c.currentTown?.id || ''}#${c.moodSerial || 0}`;
    let hsh = 2166136261;
    for (let i = 0; i < key.length; i++) {
      hsh ^= key.charCodeAt(i);
      hsh = Math.imul(hsh, 16777619);
    }
    /* FNV만으로는 연속한 방문 번호가 뭉쳐 두세 가지 하루만 나왔다(스모크 점검에서 잡힘).
     * 마지막에 한 번 더 섞어 고르게 흩뜨린다. */
    hsh ^= hsh >>> 15;
    hsh = Math.imul(hsh, 2246822507);
    hsh ^= hsh >>> 13;
    hsh = Math.imul(hsh, 3266489909);
    hsh ^= hsh >>> 16;
    return (hsh >>> 0) / 4294967296;
  }
  function rollTownMood(c = ensureCampaign(), town = c.currentTown) {
    c.moodSerial = (c.moodSerial || 0) + 1;
    const total = TOWN_MOODS.reduce((n, m) => n + m.weight, 0);
    let r = moodFraction(c, town) * total;
    for (const m of TOWN_MOODS) {
      r -= m.weight;
      if (r < 0) {
        c.townMood = m.id;
        return m;
      }
    }
    c.townMood = TOWN_MOODS[0].id;
    return TOWN_MOODS[0];
  }
  function currentTownMood(c = ensureCampaign()) {
    return townMoodById(c.townMood);
  }
  function marketBuyMult(town, shop) {
    const b = townTradeBias(town),
      mood = currentTownMood();
    /* 돌림병은 약재(잡화점)만, 징발은 쇠붙이(무기점)만 크게 흔든다. */
    const moodMult =
      mood.id === 'blight' ? (shop === '잡화점' ? mood.buy : 1.05) : mood.id === 'levy' ? (shop === '무기점' ? mood.buy : 1.05) : mood.buy;
    return (shop === '무기점' ? b.weapon : b.goods) * moodMult;
  }
  function marketSellMult(town) {
    return townTradeBias(town).sell * currentTownMood().sell;
  }
  /* 지방·지역별 특화 시설: 은잎(약초 조제소·숲길 안내) · 돌숨(고급 대장간·세공) · 화산/변경(원정 보급소).
   * 0.9.10 — 강 지방의 나루터 정보상·교역소는 마을 선택지에서 없앴다(마을에 장소가 너무 많다).
   * 판매 물품(특산품 구입·구간 한정 재료로 조달·원정 보급품·한정 재료 판매)은 잡화점으로,
   * 대화·다음 길목 정보는 주점으로 옮겼다. 그래서 강 지방 마을에는 특화 시설 버튼이 따로 없다. */
  function townFacilityId(town) {
    const i = townIndexFor(town),
      k = town?.kingdom || W.villages[i]?.kingdom;
    if ((W.villages[i]?.level || 1) >= 21) return 'expedition';
    if (k === 'leaf') return 'herbal';
    if (k === 'stone') return 'forge';
    return 'ferry';
  }
  const isFerryTown = town => townFacilityId(town) === 'ferry';
  function townFacility(town) {
    const id = townFacilityId(town);
    if (id === 'expedition')
      return { id, name: '원정 보급소', short: '보급소', subtitle: '화산·변경 원정대의 물자를 꾸리고 다음 길목을 정찰한다' };
    if (id === 'herbal')
      return { id, name: '약초 조제소·숲길 안내', short: '조제소', subtitle: '약초와 구간 한정 재료로 특산품을 빚고 숲길을 안내받는다' };
    if (id === 'forge')
      return { id, name: '고급 대장간·세공', short: '대장간', subtitle: '구간 한정 재료로 특산품을 단련하고 무기를 벼린다' };
    return null;
  }
  /* 마을별 고유 의뢰/괴담 — 대표 마을마다 짧은 선택과 서사 보상이 있는 고유 사건 1개(24마을 전부). */
  const TOWN_UNIQUE = [
    { title: '나루의 첫 뱃삯', lead: '강물나루의 늙은 뱃사공이 나룻배 밧줄을 잡아 주며 말합니다. “왕도로 가는 첫 배에 오른 순례자는 삯 대신 나루의 옛 이야기를 하나 남겨야 하오.”',
      options: [
        { label: '나루의 옛 이야기를 직접 지어 들려준다', sub: '지혜 판정 · 나루 사람들의 기억에 남는다', stat: 'wisdom', dcMod: 0, success: { text: '뱃사공은 이야기를 듣고 껄껄 웃더니, 은화 두어 닢과 함께 강 건너 길목의 소문을 얹어 줍니다.', xp: l => 8 + l * 2, gold: l => 2 + Math.floor(l / 3) }, failure: { text: '이야기가 중간에 끊겼지만, 뱃사공은 괜찮다며 나루의 물길만 일러 줍니다.', xp: l => 3 + Math.floor(l / 2) } },
        { label: '배를 직접 젓고 뱃삯을 번다', sub: '힘 판정 · 허리와 팔이 아프지만 확실한 수입', stat: 'might', dcMod: 1, success: { text: '노를 젓는 법을 금세 익혀 뱃삯을 두둑이 받았습니다. 뱃사공은 엄지를 치켜세웁니다.', xp: l => 7 + l * 2, gold: l => 4 + Math.floor(l / 2) }, failure: { text: '노가 물살에 밀려 배가 한참을 맴돌았습니다. 뱃삯은 동전 한 닢뿐이었습니다.', xp: l => 3 + Math.floor(l / 2), gold: () => 1 } }
      ] },
    { title: '갈대밭의 잃어버린 그물', lead: '초안여울의 어부가 갈대밭 사이에 걸린 그물을 찾으러 갑니다. “물살이 세니 그물을 끌어올리면 내 그물이 다 망가지고 말 거요.”',
      options: [
        { label: '민첩하게 갈대 사이로 들어가 그물을 건진다', sub: '민첩 판정 · 부러진 갈대에 베이지 않게 조심한다', stat: 'agility', dcMod: 0, success: { text: '가지를 헤치고 그물을 건져 올리자 어부가 약초 한 꾸러미를 답례로 건넵니다.', xp: l => 8 + l * 2, item: 'wildHerbs', gold: l => 1 + Math.floor(l / 4) }, failure: { text: '그물을 건졌지만 팔뚝이 갈대에 긁혔습니다. 어부가 붕대를 감아 줍니다.', xp: l => 3 + Math.floor(l / 2), item: 'bandage', hpLoss: 0.04 } },
        { label: '어부에게 물살 흐름을 읽는 법을 알려준다', sub: '지력 판정 · 그물을 다른 곳에 던지게 한다', stat: 'intelligence', dcMod: 0, success: { text: '물살의 흐름을 짚어 주자 어부가 다른 자리에서 그물을 던져 고기를 잡았습니다.', xp: l => 8 + l * 2, item: 'bandage' }, failure: { text: '조언이 맞지 않았습니다. 어부는 고개를 갸웃하며 그물을 다시 던집니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '거꾸로 도는 풍차', lead: '풍차마루의 방앗간지기가 하늘을 가리킵니다. “바람은 동쪽에서 부는데 날개는 서쪽으로 돌지 뭐요. 안에서 무언가 축을 붙들고 있는 모양이오.”',
      options: [
        { label: '멈춘 축에 매달려 힘으로 되돌린다', sub: '힘 판정 · 사람 셋 몫의 무게를 버틴다', stat: 'might', dcMod: 0, success: { text: '축이 우지끈 돌아서자 틈에 끼어 있던 옛 경계석 조각이 굴러 나왔습니다. 방앗간지기는 갓 구운 빵을 품에 안겨 줍니다.', xp: l => 9 + l * 2, item: 'specMillBread', gold: l => 3 + Math.floor(l / 3) }, failure: { text: '축은 꿈쩍도 하지 않았고 손바닥만 벗겨졌습니다. 이튿날 바람이 바뀌자 날개는 저절로 제 길을 찾았습니다.', xp: l => 3 + Math.floor(l / 2), hpLoss: 0.04 } },
        { label: '날개 끝에 올라 바람의 결을 살핀다', sub: '민첩 판정 · 도는 날개를 타고 꼭대기까지 오른다', stat: 'agility', dcMod: 1, success: { text: '꼭대기에서 보니 날개 천에 재의 별을 닮은 문양이 그려져 있었습니다. 천을 뜯어내자 풍차가 숨을 돌렸고, 문양을 그린 자의 발자국은 왕도 쪽으로 나 있었습니다.', xp: l => 10 + l * 2, item: 'matStoneFlour', gold: l => 4 + Math.floor(l / 3) }, failure: { text: '바람에 떠밀려 밀가루 더미에 처박혔습니다. 온 마을이 웃었고, 당신도 결국 따라 웃었습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '메벤포구의 소금 장부', lead: '메벤포구 교역소의 장부가 맞지 않습니다. “소금 자루가 열 자루나 어긋났소. 창고지기가 옮기다 실수한 것인지, 누가 슬쩍한 것인지 모르겠군.”',
      options: [
        { label: '장부와 창고를 직접 대조한다', sub: '지력 판정 · 자루 수와 장부를 하나씩 맞춘다', stat: 'intelligence', dcMod: 0, success: { text: '숨겨진 소금 자루 열 닢을 찾아냈습니다! 교역소 주인이 사례금과 포구 소문을 내줍니다.', xp: l => 9 + l * 2, gold: l => 5 + Math.floor(l / 2) }, failure: { text: '장부는 더 엉켰고 사례금은 없었습니다. 다만 소금 냄새를 실컷 맡았습니다.', xp: l => 3 + Math.floor(l / 2) } },
        { label: '창고지기를 따라가 소금 자루를 나른다', sub: '체력 판정 · 묵직한 자루를 창고로 옮긴다', stat: 'vitality', dcMod: 0, success: { text: '자루를 나르다 버려진 소금 더미를 발견했습니다. 포구 사람들이 은화를 나눠 줍니다.', xp: l => 8 + l * 2, gold: l => 4 + Math.floor(l / 3), item: 'matPortSalt' }, failure: { text: '자루가 무거워 몇 번이나 내려놓았지만, 창고지기가 물 한 병을 건넵니다.', xp: l => 3 + Math.floor(l / 2), item: 'mpSmall' } }
      ] },
    { title: '왕도 성문의 봉랍', lead: '세이룬 왕도 성문 앞, 왕실 서기가 부러진 봉랍을 들고 한숨을 쉽니다. “오늘 붙일 왕명에 쓸 봉랍이 부족하오. 폐가 망가진 봉랍 조각이라도 좋으니 모아 오시오.”',
      options: [
        { label: '성 밖 폐장터에서 봉랍 조각을 모아 온다', sub: '민첩 판정 · 폐허 사이를 뒤진다', stat: 'agility', dcMod: 0, success: { text: '폐장터에서 쓸 만한 봉랍 조각을 찾았습니다. 서기가 은화와 함께 왕실 연대기의 소문을 들려줍니다.', xp: l => 9 + l * 2, gold: l => 5 + Math.floor(l / 2) }, failure: { text: '조각은 흙투성이여서 다시 녹여야 했습니다. 서기는 고맙다는 인사만 남겼습니다.', xp: l => 3 + Math.floor(l / 2) } },
        { label: '서기를 도와 왕명을 직접 옮겨 적는다', sub: '지혜 판정 · 한 글자 한 글자 정성껏 쓴다', stat: 'wisdom', dcMod: 0, success: { text: '왕명을 깔끔히 옮겨 적자 서기가 크게 기뻐하며 수고비를 건넵니다.', xp: l => 8 + l * 2, gold: l => 4 + Math.floor(l / 3), item: 'matSealWax' }, failure: { text: '한 줄을 잘못 적어 다시 써야 했지만, 서기는 고맙다며 차 한 잔을 내줍니다.', xp: l => 3 + Math.floor(l / 2), item: 'mpSmall' } }
      ] },
    { title: '은잎숲의 잠든 나무', lead: '은잎숲의 사냥꾼이 잎 끝을 눌러 보며 말합니다. “요즘 큰키나무 하나가 잎을 펴지 않소. 뿌리에 무언가 걸린 모양인데, 다가가기가 겁나서요.”',
      options: [
        { label: '나무 뿌리를 살펴 걸린 것을 풀어 준다', sub: '민첩 판정 · 가시덩굴 사이로 손을 넣는다', stat: 'agility', dcMod: 0, success: { text: '뿌리에 박힌 쇠못을 뽑아내자 나무가 잎을 폈습니다. 사냥꾼이 은잎 이슬 한 병을 건넵니다.', xp: l => 9 + l * 2, item: 'specLeafDew' }, failure: { text: '가시덩굴에 손등이 베였지만, 나무의 잎이 조금씩 피어났습니다.', xp: l => 3 + Math.floor(l / 2), hpLoss: 0.04 } },
        { label: '나무의 옛 노래로 달랜다', sub: '지혜 판정 · 뿌리 아래 전해지는 노래를 부른다', stat: 'wisdom', dcMod: 0, success: { text: '옛 노래를 낮게 부르자 나무가 잎을 도로 폈습니다. 사냥꾼이 고개를 숙이며 약초를 건넵니다.', xp: l => 9 + l * 2, item: 'wildHerbs', gold: l => 2 + Math.floor(l / 3) }, failure: { text: '노래가 어색했는지 나무는 잎을 편 채로 가만히 있었습니다. 사냥꾼은 격려의 말을 건넵니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '이슬 한 병의 값', lead: '이슬골의 아이가 빈 병을 내밉니다. “할머니가 이슬을 마셔야 하는데, 올해는 이슬이 잿빛이에요. 맑은 이슬은 어디에 있어요?”',
      options: [
        { label: '동트기 전 골짜기 끝까지 걸어가 받아 온다', sub: '체력 판정 · 추위와 졸음을 견딘다', stat: 'vitality', dcMod: 0, success: { text: '골짜기 끝 은잎 한 그루에만 맑은 이슬이 맺혀 있었습니다. 할머니는 병을 반만 비우고 나머지를 당신 손에 돌려줍니다.', xp: l => 10 + l * 2, item: 'specDewVial' }, failure: { text: '해가 먼저 떴습니다. 이슬은 사라졌지만, 아이는 밤새 걸어 준 사람을 잊지 않겠다고 했습니다.', xp: l => 3 + Math.floor(l / 2), healMp: 0.05 } },
        { label: '잿빛이 된 까닭을 물길에서 찾는다', sub: '지력 판정 · 이슬의 앙금을 거꾸로 짚어 간다', stat: 'intelligence', dcMod: 0, success: { text: '앙금은 샘 위쪽 돌문 자국에서 흘러나온 재였습니다. 물길을 돌려놓자 다음 날 병마다 맑은 이슬이 찼습니다.', xp: l => 10 + l * 2, item: 'matSpiderSilk', gold: l => 3 + Math.floor(l / 3) }, failure: { text: '앙금의 냄새는 낯익었지만 어디서 왔는지는 끝내 가려내지 못했습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '마로스잎터의 약초 도둑', lead: '마로스잎터의 약초밭에서 밤마다 약초가 뽑혀 나갑니다. “발자국이 작고 가볍소. 괴물인지 짐승인지 모르겠군.”',
      options: [
        { label: '밤새 약초밭을 지키며 흔적을 쫓는다', sub: '민첩 판정 · 발소리를 죽이고 기다린다', stat: 'agility', dcMod: 0, success: { text: '들고양이 한 마리가 약초를 물고 달아나는 것을 놓치지 않았습니다. 약초지기가 은화와 약초를 나눠 줍니다.', xp: l => 9 + l * 2, gold: l => 3 + Math.floor(l / 3), item: 'wildHerbs' }, failure: { text: '밤새 기다렸지만 범인은 보이지 않았습니다. 약초지기는 따뜻한 차를 내줍니다.', xp: l => 4 + Math.floor(l / 2), healMp: 0.06 } },
        { label: '약초밭 둘레에 덫을 놓는다', sub: '지력 판정 · 발자국을 읽어 덫을 배치한다', stat: 'intelligence', dcMod: 0, success: { text: '덫에 들고양이가 걸려 발목을 잡혔습니다. 풀어 주자 약초밭은 다시 조용해졌습니다.', xp: l => 8 + l * 2, item: 'matHerbRoot' }, failure: { text: '덫이 잘못 놓여 약초 몇 포기가 밟혔습니다. 약초지기는 웃으며 괜찮다고 했습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '베지 못한 나무', lead: '옹이마루의 목각장이 둘이 고목 한 그루를 두고 다툽니다. “죽은 나무이니 베자.” “아직 숨을 쉬는데 어찌 베나.” 둘은 당신에게 물어보기로 합니다.',
      options: [
        { label: '나무에 귀를 대고 숨을 헤아린다', sub: '지혜 판정 · 옹이 속 소리를 오래 듣는다', stat: 'wisdom', dcMod: 0, success: { text: '아주 느린 숨이 들렸습니다. 도끼를 든 이가 먼저 무릎을 꿇었고, 떨어진 옹이 하나를 깎아 부적으로 건넸습니다.', xp: l => 10 + l * 2, item: 'specKnotCharm' }, failure: { text: '바람 소리인지 숨소리인지 끝내 알 수 없었습니다. 두 사람은 한 해만 더 기다려 보기로 했습니다.', xp: l => 3 + Math.floor(l / 2) } },
        { label: '썩은 가지만 골라 내려 준다', sub: '민첩 판정 · 꼭대기까지 올라 죽은 가지를 가린다', stat: 'agility', dcMod: 0, success: { text: '가지를 덜어 내자 고목이 삐걱이며 몸을 폈습니다. 상처에서 흐른 송진이 호박빛으로 굳어 당신 몫이 되었습니다.', xp: l => 9 + l * 2, item: 'matAmberResin', gold: l => 4 + Math.floor(l / 3) }, failure: { text: '가지째 떨어졌지만 이끼가 받아 주었습니다. 목각장이가 부러진 가지로 지팡이를 깎아 주겠다며 웃습니다.', xp: l => 3 + Math.floor(l / 2), hpLoss: 0.04 } }
      ] },
    { title: '아르실라의 달빛 샘', lead: '아르실라 성소의 샘물이 흐려졌습니다. 수호자가 물동이를 들고 서 있습니다. “샘 바닥에 검은 이끼가 끼었소. 정화하지 않으면 성소의 물이 상할 것이오.”',
      options: [
        { label: '샘물 속으로 들어가 이끼를 걷어 낸다', sub: '체력 판정 · 차가운 샘물을 견딘다', stat: 'vitality', dcMod: 0, success: { text: '샘물을 헤치고 이끼를 걷어 내자 물이 다시 맑아졌습니다. 수호자가 달빛 샘물을 건넵니다.', xp: l => 9 + l * 2, item: 'specMoonWater' }, failure: { text: '물이 너무 차서 몸이 굳었지만, 수호자가 곁에서 이끼를 대신 걷어 냈습니다.', xp: l => 3 + Math.floor(l / 2), hpLoss: 0.04 } },
        { label: '성소의 옛 기도로 이끼를 잠재운다', sub: '지혜 판정 · 뿌리 아래 기도를 읊는다', stat: 'wisdom', dcMod: 0, success: { text: '고요한 기도가 샘물에 번지자 검은 이끼가 스스로 가라앉았습니다. 수호자가 은잎 이슬을 건넵니다.', xp: l => 9 + l * 2, item: 'matSanctuaryMoss', gold: l => 3 + Math.floor(l / 3) }, failure: { text: '이끼는 그대로 남았습니다. 수호자는 기도를 기억해 두겠다고 말합니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '카칸뜰의 늪꽃 벌집', lead: '카칸뜰의 농부가 늪가를 걱정스레 바라봅니다. “늪꽃에 벌집이 생겼는데, 꿀이 아까워도 손을 못 대겠소. 벌들이 요즘 사납소.”',
      options: [
        { label: '연기를 피워 꿀을 모은다', sub: '지력 판정 · 젖은 이끼로 연기를 만든다', stat: 'intelligence', dcMod: 0, success: { text: '연기에 벌들이 가라앉자 꿀을 한 되 떴습니다. 농부가 늪꽃 꿀을 나눠 줍니다.', xp: l => 9 + l * 2, item: 'specMarshHoney' }, failure: { text: '벌들이 달려들어 도망치느라 꿀은 포기했습니다. 농부가 붕대를 건넵니다.', xp: l => 3 + Math.floor(l / 2), item: 'bandage', hpLoss: 0.04 } },
        { label: '벌집을 건드리지 않고 늪꽃을 가꿔 준다', sub: '체력 판정 · 늪의 풀을 베어 길을 낸다', stat: 'vitality', dcMod: 0, success: { text: '늪풀을 정리해 길을 내자 벌들이 잔잔해졌습니다. 농부가 꽃잎과 꿀을 조금 나눠 줍니다.', xp: l => 8 + l * 2, item: 'matMarshFlower' }, failure: { text: '진흙에 발이 빠져 고생했지만, 농부가 웃으며 손을 잡아 뺐습니다.', xp: l => 3 + Math.floor(l / 2), hpLoss: 0.03 } }
      ] },
    { title: '데벤울의 무너진 돌문', lead: '데벤울 아이들이 무너진 돌문 안에서 이상한 먹물을 주웠다며 가져옵니다. “이거 만지면 손이 검게 물들어요!”',
      options: [
        { label: '먹물의 성분을 살펴 안전한지 확인한다', sub: '지력 판정 · 유적 벽먹의 기록을 읽는다', stat: 'intelligence', dcMod: 0, success: { text: '유적 벽먹으로 갈아 만든 귀한 먹물이었습니다. 아이들에게 작은 은화를 주고 먹물을 받았습니다.', xp: l => 9 + l * 2, item: 'specRuinInk' }, failure: { text: '먹물이 손에 번져 지워지지 않았습니다. 그래도 아이들은 신기해하며 웃었습니다.', xp: l => 3 + Math.floor(l / 2) } },
        { label: '아이들과 함께 돌문 안을 살핀다', sub: '민첩 판정 · 무너진 돌 틈을 조심히 살핀다', stat: 'agility', dcMod: 0, success: { text: '돌문 안에서 룬 파편을 찾았습니다. 아이들이 환호하며 마을 장로에게 자랑하러 갑니다.', xp: l => 8 + l * 2, item: 'matRuinShard' }, failure: { text: '돌문 안은 어두웠고 아무것도 찾지 못했습니다. 아이들과 돌아와 장로에게 알렸습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '떨어진 종의 이름', lead: '묵은종터의 늙은 종지기가 땅에 누운 종을 쓰다듬습니다. “종에는 부어 만든 이의 이름이 있소. 그런데 이 종은 이름이 긁혀 있다오. 500년 전 그 밤에 말이오.”',
      options: [
        { label: '긁힌 자국 아래 글자를 되살린다', sub: '지력 판정 · 숯으로 결을 떠 본다', stat: 'intelligence', dcMod: 0, success: { text: '떠낸 결에는 세 지방의 장인 이름이 나란히 있었습니다. 종은 처음부터 셋이 함께 만든 것이었습니다. 종지기가 아껴 둔 약술을 따라 줍니다.', xp: l => 11 + l * 2, item: 'specBellWine' }, failure: { text: '숯이 번져 글자는 더 흐려졌습니다. 다만 이름이 하나가 아니라는 것만은 알 수 있었습니다.', xp: l => 3 + Math.floor(l / 2) } },
        { label: '종을 일으켜 세워 한 번 울려 본다', sub: '힘 판정 · 청동의 무게를 어깨로 받친다', stat: 'might', dcMod: 1, success: { text: '낮고 긴 소리가 폐허를 건넜습니다. 문을 닫던 사람들이 오늘만은 문을 열고 나왔습니다. 종지기는 떨어진 조각을 당신에게 맡깁니다.', xp: l => 11 + l * 2, item: 'matBellShard', gold: l => 5 + Math.floor(l / 3) }, failure: { text: '종은 반쯤 일어서다 다시 누웠습니다. 짧은 울림 하나로도 종지기는 눈시울을 붉혔습니다.', xp: l => 3 + Math.floor(l / 2), hpLoss: 0.04 } }
      ] },
    { title: '옛 왕도 드라고니아의 발굴꾼', lead: '폐허의 발굴꾼이 흙먼지를 털며 말합니다. “지하 석실에 숙성주가 묻혀 있다는 소문이 있소. 함께 들어가 주겠소? 돌은 무거워서 혼자서는 못 들어가겠소.”',
      options: [
        { label: '발굴꾼과 함께 무거운 돌을 들어 올린다', sub: '힘 판정 · 무너진 석실 입구를 연다', stat: 'might', dcMod: 0, success: { text: '돌문을 들어 올리자 숙성주 한 병이 고스란히 남아 있었습니다. 발굴꾼이 병을 당신에게 건넵니다.', xp: l => 10 + l * 2, item: 'specOldCrownWine' }, failure: { text: '돌이 미끄러져 입구가 더 무너졌습니다. 발굴꾼은 다음에 다시 오자며 은화를 나눠 줍니다.', xp: l => 4 + Math.floor(l / 2), gold: l => 2 + Math.floor(l / 3) } },
        { label: '지하 석실의 구조를 살펴 안전한 길을 찾는다', sub: '지력 판정 · 무너짐을 피할 길을 짚는다', stat: 'intelligence', dcMod: 0, success: { text: '석실 구조를 읽고 안전한 길을 열었습니다. 발굴꾼이 검은 유리 조각을 건넵니다.', xp: l => 9 + l * 2, item: 'matDragonGlass' }, failure: { text: '길은 쉽게 열리지 않았습니다. 발굴꾼은 수고했다며 물 한 병을 건넵니다.', xp: l => 3 + Math.floor(l / 2), item: 'mpSmall' } }
      ] },
    { title: '돌심장 성도의 멈춘 화덕', lead: '돌심장 성도의 화덕 하나가 불을 받지 않습니다. 대장장이 라그니가 망치를 든 채 고개를 저읍니다. “숯이 통째로 젖었소. 화덕의 불을 다시 살려야 하는데.”',
      options: [
        { label: '젖은 숯을 말려 화덕을 다시 지핀다', sub: '지력 판정 · 화덕의 룬 배열을 맞춘다', stat: 'intelligence', dcMod: 0, success: { text: '룬의 순서를 맞추자 화덕에 푸른 불이 살아났습니다. 라그니가 흑철 숫돌을 건넵니다.', xp: l => 10 + l * 2, item: 'specBlackIronWhet' }, failure: { text: '불은 살아나지 않았지만, 라그니가 다른 화덕의 숯을 나눠 줍니다.', xp: l => 3 + Math.floor(l / 2), item: 'matForgeCinder' } },
        { label: '옆 화덕에서 숯을 옮겨 불을 지킨다', sub: '체력 판정 · 무거운 숯 자루를 나른다', stat: 'vitality', dcMod: 0, success: { text: '숯 자루를 옮겨 불을 지켰습니다. 라그니가 수고비와 화덕 숯검정을 줍니다.', xp: l => 9 + l * 2, gold: l => 4 + Math.floor(l / 3), item: 'matForgeCinder' }, failure: { text: '숯이 무거워 몇 번 쉬었지만, 화덕의 불은 꺼지지 않았습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '포탄굴뚝의 사라진 굴뚝 연기', lead: '포탄굴뚝의 한 집 굴뚝에서 연기가 나오지 않습니다. 집주인이 굴뚝을 올려다보며 걱정합니다. “굴뚝이 막혔는지 불이 안 들어요.”',
      options: [
        { label: '굴뚝에 올라 막힌 것을 치운다', sub: '민첩 판정 · 가파른 지붕을 조심히 오른다', stat: 'agility', dcMod: 0, success: { text: '굴뚝에 낀 재와 수리혈을 치워 내자 연기가 다시 피어올랐습니다. 집주인이 화덕 빵을 건넵니다.', xp: l => 9 + l * 2, item: 'specCinderBread' }, failure: { text: '지붕에서 미끄러질 뻔해 굴뚝을 다 치우지 못했습니다. 집주인이 붕대를 건넵니다.', xp: l => 3 + Math.floor(l / 2), item: 'bandage', hpLoss: 0.04 } },
        { label: '집주인과 함께 아궁이 불을 다시 땐다', sub: '체력 판정 · 젖은 장작을 말려 불을 붙인다', stat: 'vitality', dcMod: 0, success: { text: '마른 장작으로 불을 다시 피우자 집 안에 온기가 돌았습니다. 집주인이 굴뚝 재가루를 나눠 줍니다.', xp: l => 8 + l * 2, item: 'matChimneyAsh' }, failure: { text: '연기가 집 안에 차서 눈물이 났지만, 불은 결국 붙었습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '다리지기의 장부', lead: '무쇠다리의 다리지기가 통행 장부를 펼칩니다. “어젯밤 다리를 건넌 발소리는 아홉인데, 장부에는 여덟뿐이오. 아홉째가 아직 다리 위에 있을지도 모르오.”',
      options: [
        { label: '다리 밑 들보를 타고 아홉째를 찾는다', sub: '민첩 판정 · 협곡 위 들보를 건넌다', stat: 'agility', dcMod: 0, success: { text: '들보 틈에 겁먹은 광부 소년이 숨어 있었습니다. 소년은 갱도에서 본 붉은 눈 이야기를 털어놓고, 다리지기는 솥째로 스튜를 내옵니다.', xp: l => 11 + l * 2, item: 'specIronRation', gold: l => 4 + Math.floor(l / 3) }, failure: { text: '바람이 거세 끝까지 가지 못했습니다. 새벽녘, 소년 하나가 제 발로 걸어 나왔습니다.', xp: l => 3 + Math.floor(l / 2), hpLoss: 0.04 } },
        { label: '다리 끝에 앉아 밤새 발소리를 센다', sub: '체력 판정 · 협곡 바람 속에서 졸지 않는다', stat: 'vitality', dcMod: 0, success: { text: '새벽 직전 아홉째 발소리가 멎은 곳에서 헐거워진 대갈못을 찾았습니다. 조금만 늦었어도 다리가 내려앉을 뻔했습니다.', xp: l => 11 + l * 2, item: 'matBridgeRivet', gold: l => 5 + Math.floor(l / 3) }, failure: { text: '일곱까지 세다 잠들었습니다. 다리지기는 여덟까지 센 사람도 드물다며 모포를 덮어 주었습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '부빈광산촌의 무너진 갱도', lead: '부빈광산촌의 광부가 갱도 입구를 가리킵니다. “갱도가 일부 무너져 동료 하나가 안에 갇혔소. 등불이 꺼져 가고 있어.”',
      options: [
        { label: '무너진 돌을 치우고 동료를 구한다', sub: '힘 판정 · 버티는 돌을 밀어낸다', stat: 'might', dcMod: 0, success: { text: '돌을 밀어내자 광부가 기어 나왔습니다. 감사한 광부들이 갱도 수정과 은화를 건넵니다.', xp: l => 10 + l * 2, item: 'matMineCrystal', gold: l => 3 + Math.floor(l / 3) }, failure: { text: '돌이 무거워 직접 들어갈 수 없었지만, 다른 광부들과 힘을 합쳐 길을 열었습니다.', xp: l => 4 + Math.floor(l / 2) } },
        { label: '갱도 구조를 살펴 안전한 통로를 찾는다', sub: '지력 판정 · 무너진 방향을 읽는다', stat: 'intelligence', dcMod: 0, success: { text: '옆 갱도로 이어지는 통로를 찾아 광부를 구해 냈습니다. 광부들이 심맥 광석을 나눠 줍니다.', xp: l => 10 + l * 2, item: 'specDeepVeinOre' }, failure: { text: '통로를 찾지 못해 다른 광부들의 도움을 불러 왔습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '눈 속의 덫', lead: '서리목의 늙은 사냥꾼이 빈 덫을 들고 옵니다. “사흘째 덫이 풀려 있소. 짐승이 푼 게 아니오. 매듭을 아는 손이오.”',
      options: [
        { label: '덫 곁에 숨어 매듭을 푸는 자를 기다린다', sub: '체력 판정 · 눈 속에 몸을 묻고 버틴다', stat: 'vitality', dcMod: 0, success: { text: '나타난 것은 설산에 숨어 살던 탈영병이었습니다. 당신이 불 곁에 앉히자 사냥꾼은 말없이 털안감 두 벌을 꺼냈습니다.', xp: l => 12 + l * 2, item: 'specFrostFur' }, failure: { text: '몸이 먼저 얼었습니다. 정신을 차렸을 때는 누군가 덮어 준 가죽 한 장이 곁에 있었습니다.', xp: l => 3 + Math.floor(l / 2), hpLoss: 0.05 } },
        { label: '눈 위의 자국을 거꾸로 따라간다', sub: '지혜 판정 · 바람이 지운 발자국을 읽는다', stat: 'wisdom', dcMod: 0, success: { text: '자국은 작은 움막으로 이어졌고, 그 안에는 풀려난 새끼 여우들이 자고 있었습니다. 사냥꾼은 봄까지 덫을 걷기로 했습니다.', xp: l => 12 + l * 2, item: 'matFrostPelt', gold: l => 5 + Math.floor(l / 3) }, failure: { text: '눈보라가 자국을 덮었습니다. 덫은 이튿날에도 얌전히 풀려 있었습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '리온봉의 화산 고추밭', lead: '리온봉의 농부가 밭을 가리키며 말합니다. “화산 고추가 잘 익었는데, 밤마다 멧돼지가 밭을 뒤집고 가요.”',
      options: [
        { label: '밭둑을 지키며 멧돼지를 쫓는다', sub: '힘 판정 · 횃불을 들고 밭을 지킨다', stat: 'might', dcMod: 0, success: { text: '횃불을 흔들자 멧돼지가 달아났습니다. 농부가 화산 고추를 한 뭉치 건넵니다.', xp: l => 9 + l * 2, item: 'specVolcanoPepper' }, failure: { text: '멧돼지가 기세 좋게 달려들어 밭 몇 이랑을 밟았습니다. 농부가 붕대를 건넵니다.', xp: l => 3 + Math.floor(l / 2), item: 'bandage', hpLoss: 0.04 } },
        { label: '멧돼지가 싫어하는 냄새로 밭을 감싼다', sub: '지력 판정 · 용암 유황과 약초를 섞는다', stat: 'intelligence', dcMod: 0, success: { text: '유황 섞은 연기가 밭을 감싸자 멧돼지가 코를 막고 달아났습니다. 농부가 고추를 건넵니다.', xp: l => 9 + l * 2, item: 'matLavaSulfur', gold: l => 2 + Math.floor(l / 3) }, failure: { text: '냄새가 너무 독해 농부와 당신이 함께 기침했습니다. 고추 한 개를 받았습니다.', xp: l => 3 + Math.floor(l / 2), item: 'specVolcanoPepper' } }
      ] },
    { title: '모래가 비춘 얼굴', lead: '검은모래터의 유리장이가 갓 식은 유리판을 내밉니다. “이 판에는 보는 사람이 아니라 다른 얼굴이 비치오. 깨야 할지, 팔아야 할지 모르겠소.”',
      options: [
        { label: '비친 얼굴에게 말을 건다', sub: '지혜 판정 · 거울의 속삭임에 휘둘리지 않는다', stat: 'wisdom', dcMod: 1, success: { text: '얼굴은 500년 전의 순례자였습니다. “거울은 거짓을 보이고, 모래는 본 것을 간직한다.” 말이 끝나자 유리는 맑은 렌즈가 되었습니다.', xp: l => 13 + l * 2, item: 'specBlackGlass' }, failure: { text: '얼굴은 당신의 가장 두려운 표정을 흉내 냈습니다. 유리장이가 천으로 판을 덮고 물 한 잔을 건넵니다.', xp: l => 3 + Math.floor(l / 2), mpLoss: 0.05 } },
        { label: '판을 가마에 다시 넣어 녹인다', sub: '힘 판정 · 풀무를 쉬지 않고 밟는다', stat: 'might', dcMod: 0, success: { text: '유리가 녹으며 긴 한숨 같은 소리가 났습니다. 가마 바닥에는 곱게 걸러진 모래만 남았고, 유리장이는 값을 톡톡히 치렀습니다.', xp: l => 12 + l * 2, item: 'matBlackSand', gold: l => 7 + Math.floor(l / 2) }, failure: { text: '불이 모자라 판은 반만 녹았습니다. 반쪽 얼굴은 이제 눈을 감고 있습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '무로스재의 재꽃', lead: '무로스재의 순례자가 설산 사면을 바라봅니다. “재꽃이 피면 길이 열린다고 하오. 그런데 요즘 재가 너무 짙게 내려 꽃이 잘 보이지 않소.”',
      options: [
        { label: '설산 사면에서 재꽃을 찾아 꺾어 온다', sub: '민첩 판정 · 재 속에서 꽃을 가려낸다', stat: 'agility', dcMod: 0, success: { text: '재 속에서 하얀 재꽃을 찾았습니다. 순례자가 재내음 차를 건넵니다.', xp: l => 10 + l * 2, item: 'specAshTea' }, failure: { text: '재가 너무 짙어 길을 잃었고, 얼굴이 재투성이가 되었습니다.', xp: l => 3 + Math.floor(l / 2), hpLoss: 0.04 } },
        { label: '재의 방향을 읽어 꽃 필 자리를 짚는다', sub: '지력 판정 · 바람과 재의 결을 살핀다', stat: 'intelligence', dcMod: 0, success: { text: '바람이 스치는 바위 그늘에서 재꽃을 찾았습니다. 순례자가 감탄하며 꽃잎을 나눠 줍니다.', xp: l => 10 + l * 2, item: 'matAshBlossom' }, failure: { text: '짚은 자리는 비어 있었습니다. 순례자는 다음 날 다시 찾아보자고 했습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '이름 없는 등불', lead: '등불터의 불지기가 꺼지지 않는 등불 하나를 가리킵니다. “다른 등불에는 모두 이름이 있는데 저것만 없소. 누구의 것인지 알아야 끄든 지키든 할 것 아니오.”',
      options: [
        { label: '등불의 그을음에서 적힌 것을 읽는다', sub: '지력 판정 · 등피 안쪽의 글씨를 비춰 본다', stat: 'intelligence', dcMod: 0, success: { text: '그을음 아래에는 이름 대신 “다음에 올 이에게”라고 적혀 있었습니다. 불지기는 등불을 끄지 않기로 하고, 기름 한 병을 당신에게 나눠 줍니다.', xp: l => 13 + l * 2, item: 'specPilgrimOil', gold: l => 4 + Math.floor(l / 3) }, failure: { text: '글씨는 너무 오래되어 읽을 수 없었습니다. 불지기는 심지만 새로 갈아 두었습니다.', xp: l => 3 + Math.floor(l / 2) } },
        { label: '밤새 등불 곁을 지키며 누가 오는지 본다', sub: '체력 판정 · 재바람 속에서 불을 지킨다', stat: 'vitality', dcMod: 0, success: { text: '새벽에 온 것은 바람뿐이었습니다. 그런데 바람이 지나간 자리마다 꺼졌던 등불이 하나씩 다시 켜졌습니다. 불지기가 오래된 심지를 건넵니다.', xp: l => 13 + l * 2, item: 'matLampWick', gold: l => 6 + Math.floor(l / 3) }, failure: { text: '깜빡 졸았지만 불은 꺼지지 않았습니다. 누군가 당신의 어깨에 망토를 덮어 두었습니다.', xp: l => 3 + Math.floor(l / 2) } }
      ] },
    { title: '관문의 마지막 횃불', lead: '용화염 문·신들의 무덤 관문의 횃불이 바람에 꺼져 가고 있습니다. 관문지기가 성벽 위에서 소리칩니다. “마지막 원정대가 오기 전에 횃불을 지켜야 하오!”',
      options: [
        { label: '성벽에 올라 횃불을 다시 지핀다', sub: '체력 판정 · 거센 바람을 맞으며 불을 지킨다', stat: 'vitality', dcMod: 0, success: { text: '바람을 등지고 횃불을 지폈습니다. 관문지기가 관문 성물을 꺼내 건넵니다.', xp: l => 12 + l * 2, item: 'specGraveRelic' }, failure: { text: '바람에 불이 자꾸 꺼졌지만, 관문지기와 함께 끝내 불을 지켜 냈습니다.', xp: l => 4 + Math.floor(l / 2), item: 'matGraveEmber' } },
        { label: '관문의 봉인틀을 살펴 약한 곳을 보강한다', sub: '지력 판정 · 무너진 봉인 석을 살핀다', stat: 'intelligence', dcMod: 0, success: { text: '금 간 봉인 석을 다시 맞물리게 하자 횃불이 흔들리지 않았습니다. 관문지기가 무덤 불씨를 건넵니다.', xp: l => 11 + l * 2, item: 'matGraveEmber', gold: l => 3 + Math.floor(l / 3) }, failure: { text: '봉인 석은 쉽게 잠기지 않았습니다. 관문지기는 수고했다며 물 한 병을 건넵니다.', xp: l => 4 + Math.floor(l / 2), item: 'mpSmall' } }
      ] }
  ];
  function showTownUnique(town, note = '') {
    const c = ensureCampaign(),
      i = townIndexFor(town),
      u = TOWN_UNIQUE[i];
    if (!u) return showTavern(town, note);
    game.location = town.name + ' · 주점';
    clear();
    $('#story-title').textContent = u.title;
    $('#location-kicker').textContent = `${town.name} · 선술집의 사연`;
    render();
    log(u.lead);
    if (note) log(note, 'system');
    const level = Math.max(1, storyLevel(c) || 1),
      raceBonus = town.kingdom === homeKingdom() ? 1 : 0;
    u.options.forEach((opt, idx) => {
      const dc = Math.max(7, 9 + Math.floor(level * 0.5) + (opt.dcMod || 0));
      button(
        opt.label,
        opt.sub + (raceBonus ? ' · 고향 지방의 혈통 +1' : ''),
        () => {
          const r = roll(opt.stat, dc, raceBonus);
          c.townUnique[town.id] = idx;
          const outcome = r.success ? opt.success : opt.failure,
            gained = applyFieldOutcome(outcome, { region: { level } });
          render();
          clear();
          $('#story-title').textContent = u.title;
          $('#location-kicker').textContent = `${town.name} · 선술집의 사연`;
          log(outcome.text);
          log(`${rollOutcomeLine(r, u.title)}${gained ? ' · ' + gained : ''}`, 'system');
          button('주점으로 돌아간다', '선술집으로', () => showTavern(town));
        }
      );
    });
    button('다음에 들르기로 한다', '주점으로 돌아간다', () => showTavern(town));
  }
  /* 특산품 조달 비용: 시설에서 구간 한정 재료 2개 + 은화로 특산품 1개를 만든다. */
  function specialtyCraftFee(level) {
    return Math.max(6, 4 + Math.round((Number(level) || 1) * 0.8));
  }
  /* 특화 시설의 숲길 안내와 주점의 정보상이 함께 쓰는 다음 두 길목 안내 */
  function nextFieldsInfo(c) {
    const idx = legIndexNow(c),
      fields = W.routeLegFields?.(idx) || [],
      start = Math.max(0, Math.min(fields.length - 1, Number(c.fieldStep) || 0));
    return fields.slice(start, start + 2).map((f, k) => {
      const lv = fieldLevel(c, start + k),
        ids = filterSpawnableMonsters(f.monsters || [], lv),
        mon = ids.length ? DATA.monsters[ids[0]]?.name : null;
      return `『${f.name}』(${f.terrain}${mon ? ' — ' + mon + ' 출몰' : ''})`;
    });
  }
  /* 0.9.10 — 나루터 정보상·교역소가 팔던 물자(특산품 조달·원정 보급품·한정 재료 판매)를
   * 강 지방 마을 잡화점 진열대에 얹는다. 특산품 구입은 잡화점 진열대에 이미 있다(storeItems).
   * 정보상의 대화(다음 두 길목 소문)는 주점(showTavern)에 그대로 남는다. */
  function offerFerryGoods(town, note = '') {
    const c = ensureCampaign(),
      spo = townSpecialFor(town),
      level = Math.max(1, storyLevel(c) || 1);
    if (!spo) return;
    const spec = spo.specialtyItem,
      mat = spo.localMatItem,
      craftFee = specialtyCraftFee(level),
      matHave = ownedCount(spo.localMat.id),
      matSell = Math.max(1, Math.round(sellValue(mat, town) * 1.5));
    if (!note)
      log(
        `나루터 정보상이 맡겨 둔 물자도 이 진열대에서 거래합니다 — 특산품 ${spec.name}: ${spec.description} · 한정 재료 ${mat.name} 보유 ${matHave}개. 다음 길목의 정보는 선술집에서 정보상에게 묻습니다.`,
        'system'
      );
    button(
      `구간 한정 재료로 조달 · ${mat.name} 2개 + ${craftFee}닢 → ${spec.name}`,
      `보유 ${matHave}개${matHave < 2 ? ' · 재료 부족' : ''}${game.gold < craftFee ? ` · 은화 부족(필요 ${craftFee}닢)` : ''} — 이 구간 필드·던전에서만 나오는 재료`,
      () => {
        if (ownedCount(spo.localMat.id) < 2)
          return showShop(town, '잡화점', 'buy', `${josa(mat.name, '이/가')} 부족합니다. 이 마을 구간의 필드와 던전에서 모아 오세요.`);
        if (game.gold < craftFee) return showShop(town, '잡화점', 'buy', '은화가 부족합니다.');
        if (spec.heal && ownedCount(spo.specialty.id) >= 10)
          return showShop(town, '잡화점', 'buy', `${josa(spec.name, '은/는')} 최대 10개까지만 보관할 수 있습니다.`);
        for (let i = 0; i < 2; i++) removeInventoryItem(spo.localMat.id);
        game.gold -= craftFee;
        addItem(spo.specialty.id);
        render();
        showShop(town, '잡화점', 'buy', `${mat.name} 2개와 은화 ${craftFee}닢으로 ${josa(spec.name, '을/를')} 얻었습니다.`);
      },
      { disabled: matHave < 2 || game.gold < craftFee, art: itemArtUrl(mat, spo.localMat.id) }
    );
    const supplyCost = Math.max(1, Math.round((price(DATA.items.hpPotion) + price(DATA.items.mpPotion)) * 0.8 * marketBuyMult(town, '잡화점')));
    button('원정 보급품 꾸리기', `은화 ${supplyCost}닢 · 생명력 회복제 + 마력 회복제 + 생명력·마력 10% 회복`, () => {
      if (game.gold < supplyCost) return showShop(town, '잡화점', 'buy', '은화가 부족합니다.');
      if (ownedCount('hpPotion') >= 10 || ownedCount('mpPotion') >= 10)
        return showShop(town, '잡화점', 'buy', '회복제는 종류마다 최대 10개까지만 보관할 수 있습니다.');
      game.gold -= supplyCost;
      addItem('hpPotion', 'mpPotion');
      const hp = Math.min(Math.ceil(game.maxHp * 0.1), game.maxHp - game.hp),
        mp = Math.min(Math.ceil(game.maxMp * 0.1), game.maxMp - game.mp);
      game.hp += hp;
      game.mp += mp;
      render();
      showShop(town, '잡화점', 'buy', `나루터 정보상이 챙겨 둔 회복제 두 병을 받고, 몸을 추스르며 생명력 ${hp}·마력 ${josa(mp, '을/를')} 회복했습니다.`);
    });
    if (matHave > 0)
      button(`지역 한정 재료 판매 · ${mat.name} 한 개 ${matSell}닢`, `보유 ${matHave}개 · 이 마을에서만 시세를 쳐 준다`, () => {
        removeInventoryItem(spo.localMat.id);
        game.gold += matSell;
        render();
        showShop(town, '잡화점', 'buy', `${josa(mat.name, '을/를')} ${matSell}닢에 팔았습니다.`);
      }, shopArtOpts(mat, spo.localMat.id));
  }
  function showTownFacility(town, note = '') {
    const c = ensureCampaign(),
      fac = townFacility(town),
      spo = townSpecialFor(town),
      level = Math.max(1, storyLevel(c) || 1);
    if (!fac || !spo) return showTown(note);
    const spec = spo.specialtyItem,
      mat = spo.localMatItem,
      craftFee = specialtyCraftFee(level),
      matHave = ownedCount(spo.localMat.id),
      specCost = buyCost(spec, town, '잡화점'),
      matSell = Math.max(1, Math.round(sellValue(mat, town) * 1.5));
    game.location = `${town.name} · ${fac.name}`;
    clear();
    $('#story-title').textContent = fac.name;
    $('#location-kicker').textContent = `${town.name} · 특화 시설 · 보유 은화 ${game.gold}닢`;
    render();
    const facilityIntro = {
      herbal: `약초 조제소의 약초지기가 절구를 두드립니다. “이 구간에서만 나는 ${mat.name} 2개와 은화 ${craftFee}닢을 가져오시면 ${josa(spec.name, '을/를')} 빚어 드리죠. 숲길 안내도 해 드립니다.”`,
      forge: `고급 대장간의 명장이 모루를 가리킵니다. “${mat.name} 2개와 은화 ${craftFee}닢이면 이 마을 특산품 ${josa(spec.name, '을/를')} 단련해 드리지요. 무기를 벼려 다음 세 전투를 나서게도 할 수 있소.”`,
      expedition: `원정 보급소의 관리자가 화산재 묻은 장부를 폅니다. “관문 너머로 가는 원정대라면 준비를 아끼면 안 되지요. ${mat.name} 2개와 은화 ${craftFee}닢으로 ${josa(spec.name, '을/를')} 확보해 드립니다.”`
    }[fac.id];
    log(facilityIntro);
    if (note) log(note, 'system');
    log(`이 마을 특산품 — ${spec.name}: ${spec.description} · 한정 재료 ${mat.name} 보유 ${matHave}개`, 'system');
    // 1) 특산품 구입
    button(`특산품 구입 · ${spec.name} ${specCost}닢`, `${spec.description} · 보유 ${ownedCount(spo.specialty.id)}개`, () => {
      if (game.gold < specCost) return showTownFacility(town, '은화가 부족합니다.');
      if (spec.heal && ownedCount(spo.specialty.id) >= 10)
        return showTownFacility(town, `${josa(spec.name, '은/는')} 최대 10개까지만 보관할 수 있습니다.`);
      game.gold -= specCost;
      addItem(spo.specialty.id);
      render();
      showTownFacility(town, `${josa(spec.name, '을/를')} ${specCost}닢에 샀습니다.`);
    }, shopArtOpts(spec, spo.specialty.id));
    // 2) 한정 재료 2개 + 수수료 → 특산품
    button(
      `구간 한정 재료로 조달 · ${mat.name} 2개 + ${craftFee}닢 → ${spec.name}`,
      `보유 ${matHave}개${matHave < 2 ? ' · 재료 부족' : ''}${game.gold < craftFee ? ` · 은화 부족(필요 ${craftFee}닢)` : ''} — 이 구간 필드·던전에서만 나오는 재료`,
      () => {
        if (ownedCount(spo.localMat.id) < 2) return showTownFacility(town, `${josa(mat.name, '이/가')} 부족합니다. 이 마을 구간의 필드와 던전에서 모아 오세요.`);
        if (game.gold < craftFee) return showTownFacility(town, '은화가 부족합니다.');
        if (spec.heal && ownedCount(spo.specialty.id) >= 10)
          return showTownFacility(town, `${josa(spec.name, '은/는')} 최대 10개까지만 보관할 수 있습니다.`);
        for (let i = 0; i < 2; i++) removeInventoryItem(spo.localMat.id);
        game.gold -= craftFee;
        addItem(spo.specialty.id);
        render();
        showTownFacility(town, `${mat.name} 2개와 은화 ${craftFee}닢으로 ${josa(spec.name, '을/를')} 얻었습니다.`);
      },
      { disabled: matHave < 2 || game.gold < craftFee, art: itemArtUrl(mat, spo.localMat.id) }
    );
    // 3) 시설 고유 서비스 (다음 길목의 정보와 소문은 선술집의 정보상이 맡는다)
    if (fac.id === 'herbal') {
      const fee = 5 + Math.floor(level / 3);
      button('숲길 안내를 받는다', `은화 ${fee}닢 · 다음 두 길목을 안내받고 생명력·마력 15% 회복`, () => {
        if (game.gold < fee) return showTownFacility(town, '은화가 부족합니다.');
        game.gold -= fee;
        const info = nextFieldsInfo(c),
          hp = Math.min(Math.ceil(game.maxHp * 0.15), game.maxHp - game.hp),
          mp = Math.min(Math.ceil(game.maxMp * 0.15), game.maxMp - game.mp);
        game.hp += hp;
        game.mp += mp;
        const o = previewNextField(c);
        c.rumor = { ...rumorFor(o), branch: 'path' };
        render();
        showTownFacility(town, `숲길 안내자가 앞장섭니다 — ${info.join(' · ')}. 안내를 받으며 생명력 ${hp}, 마력 ${josa(mp, '을/를')} 회복했습니다.`);
      });
    } else if (fac.id === 'forge') {
      const fee = 8 + Math.floor(level / 2);
      button('무기를 벼린다 — 다음 3전투 공격 +2', `은화 ${fee}닢 · ${c.temperBattles > 0 ? `벼리기 ${c.temperBattles}전투 남음` : '대장간의 명장이 무기를 벼려 준다'}`, () => {
        if (game.gold < fee) return showTownFacility(town, '은화가 부족합니다.');
        game.gold -= fee;
        c.temperBattles = 3;
        render();
        showTownFacility(town, `명장이 모루 위에서 무기를 벼려 냈습니다. 다음 3전투 동안 공격력이 2 오릅니다.`);
      }, { disabled: c.temperBattles >= 3 });
    } else {
      const cost = Math.max(1, Math.round((price(DATA.items.hpPotion) + price(DATA.items.mpPotion)) * 0.8 * marketBuyMult(town, '잡화점')));
      button('원정 보급품 꾸리기', `은화 ${cost}닢 · 생명력 회복제 + 마력 회복제 + 생명력·마력 10% 회복`, () => {
        if (game.gold < cost) return showTownFacility(town, '은화가 부족합니다.');
        if (ownedCount('hpPotion') >= 10 || ownedCount('mpPotion') >= 10)
          return showTownFacility(town, '회복제는 종류마다 최대 10개까지만 보관할 수 있습니다.');
        game.gold -= cost;
        addItem('hpPotion', 'mpPotion');
        const hp = Math.min(Math.ceil(game.maxHp * 0.1), game.maxHp - game.hp),
          mp = Math.min(Math.ceil(game.maxMp * 0.1), game.maxMp - game.mp);
        game.hp += hp;
        game.mp += mp;
        render();
        showTownFacility(town, `원정 보급소에서 회복제 두 병을 챙기고, 몸을 추스르며 생명력 ${hp}·마력 ${josa(mp, '을/를')} 회복했습니다.`);
      });
    }
    // 4) 한정 재료 판매
    if (matHave > 0)
      button(`지역 한정 재료 판매 · ${mat.name} 한 개 ${matSell}닢`, `보유 ${matHave}개 · 이 마을에서만 시세를 쳐 준다`, () => {
        removeInventoryItem(spo.localMat.id);
        game.gold += matSell;
        render();
        showTownFacility(town, `${josa(mat.name, '을/를')} ${matSell}닢에 팔았습니다.`);
      }, shopArtOpts(mat, spo.localMat.id));
    button('마을 선택지로 돌아간다', '여관·주점·상점·광장 보기', () => showTown());
  }
  function openCampaign() {
    const c = ensureCampaign();
    clear();
    game.location = '세이룬 대륙도';
    $('#story-title').textContent = '세이룬 왕국과 세 지방';
    $('#location-kicker').textContent = '세 지방의 여정';
    log(
      '세이룬 왕국은 하나의 왕관입니다. 500년 전 ‘붉은 밤’에 에하드의 유물을 두고 등을 돌렸던 강 지방·은잎 숲지방·돌숨 산지방은 오랜 재앙과 협약 끝에 엘데란 3세의 왕관 아래 모였습니다. 그러나 세 지방의 옛 노래는 아직 서로 다른 범인을 지목하며 앙금을 남기고, 사람들은 하나의 왕관 아래 다시 이어질 새 시대를 기대합니다. 여정은 강 지방의 작은 나루 마을 강물나루에서 시작해, 스물네 마을을 차례로 지나 용화염 문과 신들의 무덤 앞에 닿습니다.'
    );
    const card = el('div', '');
    card.innerHTML = buildWorldMap();
    $('#story-feed').append(card.firstElementChild);
    focusWorldMap($('#story-feed'));
    if (c.kingdom && c.currentTown)
      button(
        `현재 여정 재개 · ${c.currentTown.name}`,
        `다음 마을까지 필드 ${Math.max(0, (c.fieldTarget || W.FIELDS_PER_LEG) - c.fieldStep)}곳 남음`,
        () => showTown()
      );
    else
      button(
        `강물나루에서 여정을 시작한다`,
        `세이룬 왕국 강 지방 · 세이룬 왕도로 이어지는 첫 길`,
        () => beginRoute()
      );
    button('지도를 접는다', '현재 여정 화면으로 돌아간다', () =>
      c.currentField ? showField(c.currentField) : c.currentTown ? showTown() : openCampaign()
    );
  }
  function beginRoute() {
    const c = ensureCampaign();
    const town = W.villages[0];
    c.kingdom = town.kingdom;
    c.kingdomIndex = W.kingdoms.findIndex(k => k.id === town.kingdom);
    c.townIndex = 0;
    c.fieldStep = 0;
    c.fieldTarget = randomFieldCount(0);
    c.currentTown = town;
    c.routeVersion = ROUTE_VERSION;
    c.rumor = null;
    c.currentField = null;
    c.currentRegion = null;
    c.dungeon = null;
    showTown();
  }
  const beginKingdom = beginRoute; // 옛 이름 호환(자동 점검 도구)
  function townRouteIndex(c) {
    const t = c?.currentTown,
      i = t ? W.villages.findIndex(v => v.id === t.id) : -1;
    return i >= 0 ? i : 0;
  }
  const routeGroupOf = i => Math.max(0, W.ROUTE_GROUPS.findIndex(g => g.includes(i)));
  /* 지금 마을에서 나설 수 있는 마을들. 같은 묶음에 아직 못 들른 마을이 있으면 그곳부터, 다 들렀으면 다음 묶음의 마을이다. */
  function legChoices(c) {
    const idx = townRouteIndex(c),
      gi = routeGroupOf(idx),
      seen = new Set(c?.visitedTowns || []),
      fresh = list => list.filter(i => i !== idx && !seen.has(W.villages[i].id)),
      here = fresh(W.ROUTE_GROUPS[gi]),
      next = W.ROUTE_GROUPS[gi + 1] || [],
      ahead = fresh(next);
    return (here.length ? here : ahead.length ? ahead : next).map(i => W.villages[i]);
  }
  function getLegDestinations(c) {
    const list = legChoices(c);
    return list.find(v => v.id === c?.legDest) || list[0] || null;
  }
  /* 지금 걷는 구간의 번호 — 닿을 마을의 바로 앞 구간이다. */
  function legIndexNow(c) {
    const dest = getLegDestinations(c);
    return dest ? dest.routeIndex - 1 : townRouteIndex(c);
  }
  function chooseLeg(c, dest) {
    if (getLegDestinations(c)?.id !== dest.id) c.rumor = null;
    c.legDest = dest.id;
  }
  /* 0.5.38 — 지금까지 가장 멀리 간 마을. 앞 구간으로 되돌아가도 진행 기록은 줄지 않는다. */
  function frontierRouteIndex(c) {
    return (c.visitedTowns || []).reduce(
      (max, id) => Math.max(max, W.villages.findIndex(v => v.id === id)),
      townRouteIndex(c)
    );
  }
  function provinceCleared(id, c = ensureCampaign()) {
    const towns = W.villages.filter(v => v.kingdom === id);
    if (!towns.length || !c.currentTown) return false;
    const lastIdx = Math.max(...towns.map(v => v.routeIndex)),
      far = frontierRouteIndex(c),
      seen = new Set([...(c.visitedTowns || []), c.currentTown.id]),
      tail = towns.filter(v => routeGroupOf(v.routeIndex) === routeGroupOf(lastIdx));
    return far >= lastIdx && (routeGroupOf(far) > routeGroupOf(lastIdx) || tail.every(v => seen.has(v.id)));
  }
  /* 0.5.29 — 세 혈통이 다른 두 지방을 바라보는 시선: 마을에 처음 들어설 때 지방·혈통별 반응 한 줄. */
  function raceTownReaction(town) {
    const race = game.race || 'human',
      home = homeKingdom(),
      same = town.kingdom === home,
      lines = {
        human: {
          river: `${town.name}의 사람들은 강 지방의 젊은 순례자를 반갑게 맞습니다. 뱃사공들이 나루의 밧줄을 잡아 주며 강 건너 소식을 일러 줍니다.`,
          leaf: `${town.name}의 요정들은 강 지방에서 온 순례자를 조용히 살핍니다. 500년 전 국왕이 유물을 왕도로 옮기려 했다는 옛 노래가 그들의 입가에 맴돌지만, 하나의 왕관 아래 온 길손에게 문을 닫지는 않습니다.`,
          stone: `${town.name}의 드워프들은 당신의 손목 고리를 힐끗 보고는 망치질을 이어 갑니다. ‘땅을 깊이 판 자들이 먼저였다’는 옛 맹세 탓에 말수는 적지만, 하나의 왕관 아래 온 길손을 내치지는 않습니다.`
        },
        elf: {
          leaf: `${town.name}의 잎사귀들이 낯익은 은잎 문양을 알아보고 바람처럼 흔들립니다. 숲의 자식이 지나가는 길에는 이끼가 길을 비켜 줍니다.`,
          river: `${town.name}의 사람들은 은잎에서 온 순례자를 반기면서도, 500년 전 사냥꾼들이 먼저 유물을 실어 갔다는 옛 노래를 지우지 못합니다. 그래도 하나의 왕관 아래 온 길손에게 나루는 활짝 열려 있습니다.`,
          stone: `${town.name}의 드워프들은 요정을 ‘먼저 망치를 들었다’는 노래 속의 얼굴로 기억합니다. 은잎에서 온 당신을 오래 들여다보더니, 하나의 왕관 아래 온 길손이라며 자리를 내줍니다.`
        },
        dwarf: {
          stone: `${town.name}의 화덕들이 낯익은 돌숨의 숨결을 알아보고 불꽃을 한 번 크게 피웁니다. 대장장이들이 망치를 들어 인사를 대신합니다.`,
          river: `${town.name}의 사람들은 드워프를 ‘땅을 깊이 판 자들’이라 부르던 옛 노래를 아직 기억합니다. 돌숨에서 온 당신을 경계하지만, 왕관의 인장 앞에서는 길을 비켜 줍니다.`,
          leaf: `${town.name}의 요정들은 500년 전 먼저 망치를 들었다고 부르는 노래 속의 드워프를 눈앞에서 만납니다. 잎사귀 뒤로 숨은 시선이 낯설지만, 하나의 왕국이 된 뒤로 숲길은 당신에게도 열려 있습니다.`
        }
      };
    const set = lines[race] || lines.human;
    return set[town.kingdom] || set[same ? home : 'river'] || '';
  }
  function showTown(note = '') {
    if (typeof note !== 'string') note = '';
    const c = ensureCampaign(),
      town = c.currentTown,
      k = W.kingdoms.find(x => x.id === c.kingdom) || W.kingdoms[0],
      roads = legChoices(c),
      dest = getLegDestinations(c);
    c.lastTown = town;
    const firstVisit = !c.visitedTowns.includes(town.id);
    if (firstVisit) c.visitedTowns.push(town.id);
    if (c.grit && c.gritTown !== town.id) c.grit = 0; // 오기는 다음 마을에 닿으면 가라앉는다
    window.autoSave?.();
    game.location = town.name;
    clear();
    $('#story-title').textContent = town.name;
    $('#location-kicker').textContent = `${W.kingdom.name} · ${k.name} · ${town.kind}`;
    render();
    log(
      `${town.description} 여관과 주점, 무기점, 잡화점, 광장${townFacility(town) ? '과 ' + townFacility(town).name : ''}${josa(townFacility(town)?.name || '광장', '을/를').slice((townFacility(town)?.name || '광장').length)} 오갈 수 있습니다.${
        roads.length > 1 ? ` 여기서 길이 ${roads.length === 2 ? '두' : '세'} 갈래로 나뉩니다 — ${roads.map(v => v.name).join(', ')}. 어느 쪽부터 들러도 좋습니다.` : dest ? ` 다음 마을 ${dest.name}까지는 ${c.fieldTarget}곳의 필드를 지나야 합니다.` : ' 이곳은 여정의 마지막 관문입니다.'
      }`
    );
    if (firstVisit) {
      const reaction = raceTownReaction(town);
      if (reaction) log(reaction, 'system');
    }
    /* 0.5.36 — 오늘 이 마을의 사정 */
    if (!c.townMood) rollTownMood(c);
    const mood = currentTownMood(c);
    log(`${town.name}의 오늘 — ${mood.name}. ${mood.line}`, 'system');
    /* 0.5.36 — 레벨에 견줘 장비가 뒤처졌으면 알려 준다 */
    const townGearLine = gearAgeLine();
    if (townGearLine) log(townGearLine, 'system');
    const townAct = actForStory(c),
      townActEvent = actEvent(c);
    if (!note && townActEvent?.town?.length) log(actAtmosphere(c, 'town', townOrder(town)), 'system');
    if (note) log(note, 'system');
    window.CROWN_STORY?.offer(town);
    if (!dest)
      button(
        CROWN_SEALS.runNow() ? '✦ 멈춘 봉인 원정을 잇는다' : `✦ 다섯 봉인 원정 · ${CROWN_SEALS.openCount()}/5`,
        CROWN_SEALS.runNow() ? '쌓은 축복이 아직 남아 있다' : `방마다 갈 문을 고르고 축복을 쌓아 봉인지기에게 맞선다 · Lv 32~50`,
        () => CROWN_SEALS.showSeals()
      );
    button(
      '여관 · 은촛불 여관',
      `주인 ${npcFor(town, 0)} · 숙박 ${innCost() === 0 ? '무료(축일)' : `은화 ${innCost()}닢`} · 생명력·마력 회복`,
      () => showInn(town)
    );
    button(
      '주점 · 잿불 선술집',
      [
        `선술집 주인 ${npcFor(town, 4)} · 길손들의 소문과 마을 사람들의 이야기`,
        availableTownEncounter(town) ? '낯익은 얼굴이 기다린다' : '',
        kingdomContactFor(town, c) ? `${KINGDOM_CONTACTS[town.kingdom].name}` : ''
      ]
        .filter(Boolean)
        .join(' · '),
      () => showTavern(town)
    );
    button('무기점 · 모루와 별', `대장장이 ${npcFor(town, 3)} · 무기와 갑옷 구입·판매`, () =>
      showShop(town, '무기점')
    );
    button('세트 공방 · 별의 모루', `우두머리 세트 맞추기 · 옵션 다듬기 · 별의 조각 ${shardCount()}개`, () => showSetWorkshop(town));
    button('잡화점 · 길손의 보따리', `약제사 ${npcFor(town, 5)} · ${isFerryTown(town) ? '물약·특산품·한정 재료 거래' : '물약·재료 구입·판매'}`, () =>
      showShop(town, '잡화점')
    );
    const fac = townFacility(town);
    if (fac)
      button(`${fac.name}`, `${fac.subtitle}`, () => showTownFacility(town));
    button(
      '광장 · 왕실 공고판',
      activeQuests(c).some(q => questProgress(q).ready)
        ? '보고할 의뢰가 있다'
        : '토벌·납품 의뢰를 맡고 보고한다',
      () =>
      showSquare(town, '', Math.random() < 0.05)
    );
    /* 0.9.10 — 선택지의 '세계 지도 펼쳐보기'는 메인 화면 우상단 지도 단축 아이콘(열기·닫기)으로 옮겼다 */
    /* 0.5.38 — 장비가 뒤처졌을 때 앞 구간으로 돌아가 세공 재료를 모을 수 있다 */
    const earlierTowns = visitedEarlierTowns(c);
    if (earlierTowns.length)
      button(
        '지나온 마을로 돌아간다',
        `앞 구간 ${earlierTowns.length}곳 · 낮은 레벨 구간에서 세공 재료를 모은다`,
        () => showPastTowns(town)
      );
    const lair = knownDungeon(town, c);
    if (lair)
      button(
        `던전으로 되돌아간다 · ${lair.name}의 ${dungeonTypes[DG.typeOf(lair.dungeonType)].name}`,
        '우두머리는 다시 자리를 잡는다 · 쓰러뜨릴 때마다 장비를 반드시 남긴다',
        () => revisitDungeon(town)
      );
    if (huntAvailable(town, c))
      button('현상 게시판을 살핀다', `이름난 괴물 사냥 · 희귀 이상 장비 확정 · 추적비 ${huntFee(town)}닢`, () => showHunt(town));
    const frontier = W.villages[frontierRouteIndex(c)];
    if (frontier && routeGroupOf(town.routeIndex) < routeGroupOf(frontier.routeIndex))
      button(
        `${frontier.name}로 곧장 돌아간다`,
        '가장 멀리 갔던 마을 · 이미 아는 길이라 바로 닿는다',
        () => travelToVisitedTown(frontier, `아는 길을 따라 ${frontier.name}에 돌아왔습니다.`)
      );
    const nextActGate = actProgress(c).find(a => a.challengeAvailable);
    if (nextActGate)
      button(
        `⚔ ${nextActGate.gate.name}에게 도전한다`,
        `${nextActGate.short} ${nextActGate.label}의 길목을 막아선 우두머리`,
        () => showActGateBriefing(nextActGate.id)
      );
    if (game.afterglow)
      button(
        `⚔ ${echoFoe(openAfterglow().rank + 1).gate.name}`,
        `되살아난 메아리 ${game.afterglow.rank + 1}단계 · 전설 세트 부위 확정`,
        () => showEchoBriefing()
      );
    if (dest)
      for (const road of roads)
        button(
          `길목으로 나간다 · ${road.name} 방면`,
          roads.length > 1
            ? `${road.kind} · 권장 레벨 ${road.level}${road.level - game.level >= 2 ? ' · 지금은 험한 길' : ''} · 필드 ${c.fieldTarget}곳`
            : `마을 사이 ${c.fieldTarget}곳 안팎의 필드를 지나 다음 마을로`,
          () => {
            chooseLeg(c, road);
            continueJourney();
          }
        );
    else
      button(
        '신들의 무덤으로 향한다',
        game.flags?.narbelDown
          ? '문지기 없는 문 앞에서 결말을 고른다'
          : finalGateOpen()
            ? `잿빛 심장으로 가는 문이 열렸다 · 나르벨 Lv ${NARBEL_LEVEL}`
            : `문이 닫혀 있다 · 풀린 봉인 ${CROWN_SEALS.openCount()}/5`,
        () => (game.flags?.narbelDown ? baseScene('finale') : completeKingdom(k))
      );
  }
  function townIndexLabel(i) {
    return (
      ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째'][i - 1] ||
      `${i}번째`
    );
  }
  function mapPoint(x, y, r, angle) {
    const a = (angle * Math.PI) / 180;
    return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
  }
  /* 0.4.7 — 양피지 세계지도
   * assets/scenes/world_map_parchment.jpg (1280×720, 16:9) 위에 세 지방의 성소·마을(숫자)·
   * 주요 지형지물(신들의 무덤 · 옛 왕도 드라고니아 · 용화염 문)·현재 위치를 실제 지형에 맞는 자리에 겹쳐 그린다.
   * 좌표는 지도 너비/높이에 대한 백분율([x%, y%])이다. */
  /* 24마을을 잇는 갈래길. 마을 좌표는 ROUTE_TOWNS와 같은 순서이며,
   * 지도 너비/높이에 대한 백분율([x%, y%])이다. */
  const WORLD_MAP_LAYOUT = {
    center: [50.0, 50.5],
    grave: [55.5, 12.5],
    towns: [
      [8.5, 59.0],
      [20.5, 71.0],
      [17.5, 48.0],
      [36.4, 70.0],
      [27.0, 39.0],
      [38.5, 24.0],
      [51.0, 31.0],
      [60.0, 38.5],
      [68.0, 29.0],
      [80.0, 31.0],
      [90.5, 38.0],
      [77.0, 46.5],
      [64.0, 53.0],
      [50.0, 50.5],
      [55.0, 69.0],
      [73.0, 62.0],
      [66.0, 78.0],
      [74.0, 88.0],
      [83.5, 91.0],
      [79.0, 75.5],
      [90.0, 80.5],
      [95.0, 67.5],
      [93.0, 53.0],
      [86.5, 64.0]
    ],
    provinces: {
      river: { nameAnchor: [12.5, 26.0] },
      leaf: { nameAnchor: [85.0, 14.0] },
      stone: { nameAnchor: [53.0, 86.0] }
    },
    borders: [
      [
        [33.0, 8.0],
        [34.0, 22.0],
        [41.0, 38.0],
        [44.0, 48.0],
        [47.0, 56.0]
      ],
      [
        [95.0, 46.0],
        [76.0, 52.5],
        [58.0, 58.0]
      ],
      [
        [47.0, 56.0],
        [48.0, 68.0],
        [46.5, 86.0]
      ]
    ]
  };
  /* ===== 0.5.32 — 세계지도 마을·지형 아이콘: 손그림 세피아·황동 미니어처 PNG 7종 =====
   * 새파란 원형 배지·까만 남색 네모 라벨을 걷어 내고 고지도 펜화에 녹아드는 미니어처(assets/ui/map/pm_icon_*.png)로 통일했다. */
  const PM_ICON_SRC = {
    village: 'assets/ui/map/pm_icon_village.png',
    frontier: 'assets/ui/map/pm_icon_frontier.png',
    capital: 'assets/ui/map/pm_icon_capital.png',
    sanctuary: 'assets/ui/map/pm_icon_sanctuary.png',
    ruin: 'assets/ui/map/pm_icon_ruin.png',
    gate: 'assets/ui/map/pm_icon_gate.png',
    grave: 'assets/ui/map/pm_icon_grave.png'
  };
  function pmIconImg(kind) {
    const key = PM_ICON_SRC[kind] ? kind : 'village';
    return `<img class="pm-icon-img pm-icon-${key}" src="${PM_ICON_SRC[key]}?v=0.5.32" alt="" aria-hidden="true" draggable="false" decoding="async" />`;
  }
  const PM_ICON_SVG = {
    village: pmIconImg('village'),
    frontier: pmIconImg('frontier'),
    capital: pmIconImg('capital'),
    sanctuary: pmIconImg('sanctuary'),
    ruin: pmIconImg('ruin'),
    gate: pmIconImg('gate'),
    grave: pmIconImg('grave')
  };
  function mapTownCurrentId() {
    const c = game.campaign || {},
      cur = c.currentTown?.id || c.lastTown?.id;
    if (cur && W.villages.some(v => v.id === cur)) return cur;
    const byLoc = W.villages.find(v => v.name === game.location);
    if (byLoc) return byLoc.id;
    if (!c.kingdom) return W.villages[0]?.id || null;
    return null;
  }
  function buildWorldMap() {
    const curId = mapTownCurrentId(),
      camp = game.campaign || {},
      ev = game.flags?.events || {},
      eventKeyByKingdom = { river: 'dragon', leaf: 'forest', stone: 'forge' },
      visited = new Set(camp.visitedTowns || []);
    if (camp.currentTown) visited.add(camp.currentTown.id);
    const toSvg = p => `${(p[0] * 10).toFixed(1)},${(p[1] * 5.625).toFixed(1)}`,
      layoutFor = t => WORLD_MAP_LAYOUT.towns[t.routeIndex ?? t.mapIndex] || WORLD_MAP_LAYOUT.center,
      borderLines = WORLD_MAP_LAYOUT.borders
        .map(pts => `<polyline class="pm-border" points="${pts.map(toSvg).join(' ')}"/>`)
        .join(''),
      /* 갈 수 있는 길은 모두 옅은 점선으로, 실제로 걸어온 길은 굵은 줄로 그린다. */
      roadLine = (a, b, cls) => {
        const p = layoutFor(W.villages[a]),
          q = layoutFor(W.villages[b]),
          bend = ((a * 7 + b * 3) % 5) - 2;
        return `<path class="${cls}" d="M${toSvg(p)} Q${toSvg([(p[0] + q[0]) / 2 + bend, (p[1] + q[1]) / 2 - bend])} ${toSvg(q)}"/>`;
      },
      roadPairs = W.ROUTE_GROUPS.flatMap((g, gi) => [
        ...g.flatMap((a, i) => g.slice(i + 1).map(b => [a, b])),
        ...g.flatMap(a => (W.ROUTE_GROUPS[gi + 1] || []).map(b => [a, b]))
      ]),
      walked = (camp.visitedTowns || []).map(id => W.villages.findIndex(v => v.id === id)).filter(i => i >= 0),
      road =
        roadPairs.map(([a, b]) => roadLine(a, b, 'pm-road pm-road-route')).join('') +
        walked.slice(1).map((b, i) => roadLine(walked[i], b, 'pm-road pm-road-walked')).join(''),
      graveRoad = `<polyline class="pm-connector" points="${[layoutFor(W.villages[W.villages.length - 1]), [83.0, 53.0], [71.0, 37.0], [60.0, 22.0], WORLD_MAP_LAYOUT.grave]
        .map(toSvg)
        .join(' ')}"/>`,
      towns = W.villages
        .map(t => {
          const pt = layoutFor(t),
            tAct = W.actForLevel(t.level),
            isCurrent = t.id === curId,
            active = camp.currentTown?.id === t.id,
            isVisited = visited.has(t.id),
            eventKey = eventKeyByKingdom[t.kingdom],
            eventStatus = ev[eventKey],
            eventDone = Boolean(t.sanctuary && eventStatus),
            eventLabel = eventStatus === 'outwit' ? '지혜로' : eventStatus === 'fought' ? '힘으로' : '미처 못 하여',
            kindLabel = t.sanctuary ? '지방 성소' : t.capital ? '왕도' : t.frontier ? '변경 마을' : t.kind,
            cls = [
              'pm-town',
              `pm-${t.kingdom}`,
              t.kind === '관문' ? 'pm-gate-town' : t.ruin ? 'pm-ruin-town' : t.sanctuary ? 'pm-sanctuary' : t.capital ? 'pm-capital' : 'pm-village',
              t.frontier ? 'pm-frontier' : '',
              isCurrent ? 'is-current' : '',
              active ? 'is-active' : '',
              isVisited ? 'is-visited' : '',
              eventDone ? 'is-event-done' : ''
            ]
              .filter(Boolean)
              .join(' '),
            tip = `${t.name} · ${kindLabel}${isCurrent ? ' · 현재 위치' : ''}${isVisited ? ' · 방문함' : ' · 아직 가지 않은 곳'}${
              t.sanctuary ? (eventDone ? ` · 성소의 사건을 ${eventLabel} 풀었다` : ' · 성소의 사건이 기다린다') : ''
            } (Lv.${t.level} · ${tAct.short} ${tAct.label})`,
            nameTag = `<span class="pm-name${t.name.length > 7 ? ' pm-name-long' : ''}">${t.name}</span>`,
            iconSvg =
              t.kind === '관문'
                ? PM_ICON_SVG.gate
                : t.ruin
                  ? PM_ICON_SVG.ruin
                  : t.sanctuary
                    ? PM_ICON_SVG.sanctuary
                    : t.capital
                      ? PM_ICON_SVG.capital
                      : t.frontier
                        ? PM_ICON_SVG.frontier
                        : PM_ICON_SVG.village,
            visitedRing = isVisited ? `<span class="map-visited-ring" aria-hidden="true"></span>` : '',
            tick = isVisited ? `<span class="map-visited-tick" aria-hidden="true">✓</span>` : '',
            eventMark = eventDone ? `<span class="map-event-mark" aria-hidden="true">✦</span>` : '';
          return `<span class="${cls} pm-act-${tAct.id}" data-act="${tAct.id}" data-level="${t.level}" style="--x:${pt[0]};--y:${pt[1]}" title="${tip}"><span class="pm-dot">${iconSvg}</span>${visitedRing}${tick}${eventMark}${nameTag}</span>`;
        })
        .join(''),
      landmarks = [
        {
          cls: 'grave',
          icon: PM_ICON_SVG.grave,
          x: WORLD_MAP_LAYOUT.grave[0],
          y: WORLD_MAP_LAYOUT.grave[1],
          name: '신들의 무덤',
          sub: '잿빛 심장이 잠든 태초의 산'
        }
      ]
        .map(
          m =>
            `<div class="pm-landmark pm-landmark-${m.cls}" style="--x:${m.x};--y:${m.y}" title="${m.name} · ${m.sub}"><span class="pm-landmark-mark" aria-hidden="true">${m.icon}</span><span class="pm-landmark-name">${m.name}</span><small>${m.sub}</small></div>`
        )
        .join(''),
      kingdomLabels = W.kingdoms
        .map(k => {
          const anchor = WORLD_MAP_LAYOUT.provinces[k.id]?.nameAnchor || [50, 20];
          return `<div class="pm-kingdom pm-kingdom-${k.id}" style="--x:${anchor[0]};--y:${anchor[1]}"><strong>${k.name}</strong><small>${k.biome} · ${k.capitalKind} ${k.capital}</small></div>`;
        })
        .join(''),
      nextStop = (() => {
        if (!(camp.currentTown && getLegDestinations(camp))) return '';
        const a = layoutFor(camp.currentTown),
          roads = camp.fieldStep > 0 || camp.currentField ? [getLegDestinations(camp)] : legChoices(camp);
        return roads
          .map(dest => {
            const b = layoutFor(dest),
              mx = a[0] * 0.5 + b[0] * 0.5,
              my = a[1] * 0.5 + b[1] * 0.5;
            return `<div class="pm-next-fork map-next-fork" style="--x:${mx.toFixed(1)};--y:${my.toFixed(1)}" title="다음 목적지 — ${dest.name}"><span class="pm-next-fork-mark" aria-hidden="true">◆</span><span class="pm-next-fork-name">다음 목적지 · ${dest.name}</span></div>`;
          })
          .join('');
      })(),
      visitedCount = visited.size,
      evDone = ['forest', 'forge', 'dragon'].filter(k => ev[k]).length,
      actStrip = actStripHtml(camp),
      statusLine = `<div class="map-status" aria-label="지도 상태"><span class="map-status-item"><i class="ms-dot" aria-hidden="true">●</i>방문한 마을 ${visitedCount}/${W.villages.length}</span><span class="map-status-item"><i class="ms-star" aria-hidden="true">✦</i>성소의 사건 ${evDone}/3</span><span class="map-status-item"><i class="ms-diamond" aria-hidden="true">◆</i>다음 목적지</span></div>`,
      ariaLabel = `세이룬 대륙 양피지 지도. ${W.kingdoms
        .map(k => `${k.name} ${W.villages.filter(v => v.kingdom === k.id).length}개 마을`)
        .join(', ')}을 거쳐 신들의 무덤까지 이어지는 갈래길이 표시되어 있습니다.`;
    return `<div class="world-map-card parchment-card"><div class="world-map-heading"><strong>세이룬 대륙도</strong><span>강 지방의 나루에서 은잎 숲지방을 지나 돌숨 산지방 끝, 신들의 무덤까지 갈라졌다 다시 만나는 길</span></div>${actStrip}${statusLine}<div class="parchment-map" role="group" aria-label="${ariaLabel}" tabindex="0"><div class="parchment-map-canvas"><img class="parchment-map-bg" src="assets/scenes/world_map_parchment.jpg?v=0.5.7" alt="" draggable="false" decoding="async" /><div class="parchment-map-shade" aria-hidden="true"></div><svg class="parchment-map-lines" viewBox="0 0 1000 562.5" preserveAspectRatio="none" aria-hidden="true">${borderLines}${road}${graveRoad}</svg><div class="pm-layer" aria-hidden="true">${towns}${landmarks}${kingdomLabels}${nextStop}</div></div></div><div class="map-caption">집 아이콘은 마을, 성채는 왕도, 뾰족한 지붕은 지방 성소, 무너진 기둥은 옛 왕도 드라고니아, 성문은 용화염 문 관문입니다. 점선 고리와 ✓는 지나온 마을, ✦는 성소의 사건을 푼 성소, ◆는 다음 목적지이며 밝은 고리는 현재 위치입니다. 마을 이름은 각 아이콘 아래에 표시되며, 지도를 끌거나 스크롤해 둘러볼 수 있습니다.</div></div>`;
  }
  function focusWorldMap(rootEl) {
    const host = rootEl || document,
      view = host.querySelector?.('.parchment-map');
    if (!view || typeof view.getBoundingClientRect !== 'function') return false;
    const cur = view.querySelector('.pm-town.is-current') || view.querySelector('.pm-town');
    if (!cur || typeof cur.getBoundingClientRect !== 'function') return false;
    const vr = view.getBoundingClientRect(),
      cr = cur.getBoundingClientRect();
    if (!vr || (!vr.width && !vr.height)) return false;
    const x = cr.left - vr.left + view.scrollLeft + cr.width / 2 - view.clientWidth / 2,
      y = cr.top - vr.top + view.scrollTop + cr.height / 2 - view.clientHeight / 2;
    view.scrollLeft = Math.max(0, Math.min(Math.max(0, view.scrollWidth - view.clientWidth), x));
    view.scrollTop = Math.max(0, Math.min(Math.max(0, view.scrollHeight - view.clientHeight), y));
    return true;
  }
  /* 0.5.16(#2152) — 데스크톱에서 지도를 마우스로 끌어 옮길 수 있게 한다(터치는 기본 스크롤 사용). */
  let pmDragState = null;
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || (e.button !== undefined && e.button > 0)) return;
      const view = e.target?.closest?.('.parchment-map');
      if (!view) return;
      pmDragState = { view, x: e.clientX, y: e.clientY, left: view.scrollLeft, top: view.scrollTop };
    });
    document.addEventListener('pointermove', e => {
      if (!pmDragState) return;
      const dx = e.clientX - pmDragState.x,
        dy = e.clientY - pmDragState.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) pmDragState.view.classList.add('is-dragging');
      pmDragState.view.scrollLeft = pmDragState.left - dx;
      pmDragState.view.scrollTop = pmDragState.top - dy;
      if (Math.abs(dx) + Math.abs(dy) > 3 && e.preventDefault) e.preventDefault();
    });
    const endPmDrag = () => {
      if (!pmDragState) return;
      pmDragState.view.classList.remove('is-dragging');
      pmDragState = null;
    };
    document.addEventListener('pointerup', endPmDrag);
    document.addEventListener('pointercancel', endPmDrag);
  }

  function homeKingdom() {
    return game.race === 'elf' ? 'leaf' : game.race === 'dwarf' ? 'stone' : 'river';
  }
  function showWorldMap() {
    /* 0.5.16(#2152) — 넓힌 지도(2000×1125)를 지도 오버레이 모달로 크게 보여 준다.
     * 오버레이가 없는 환경(도구 대역 등)에서는 기존처럼 서사 창에 지도 카드를 넣는다. */
    if (typeof v43OpenOverlay === 'function' && $('#overlay')) {
      v43OpenOverlay('map');
      return;
    }
    const c = ensureCampaign();
    clear();
    game.location = '세이룬 대륙도';
    $('#story-title').textContent = '세이룬 왕국과 스물네 마을';
    $('#location-kicker').textContent = '세 지방을 잇는 갈래길';
    log(
      '강 지방의 나루 마을 강물나루에서 길이 시작됩니다. 길은 마을마다 갈라졌다 다시 만나고, 구간마다 서로 다른 필드와 동굴 네댓 곳을 지나며, 은잎 숲지방과 옛 왕도, 돌숨 산지방의 마을을 모두 들러야 신들의 무덤 관문이 열립니다.'
    );
    const card = el('div', '');
    card.innerHTML = buildWorldMap();
    $('#story-feed').append(card.firstElementChild);
    focusWorldMap($('#story-feed'));
    if (c.currentField)
      button(`현재 필드로 돌아간다 · ${c.currentField.name}`, '탐색 중인 필드에서 계속한다', () =>
        showField(c.currentField)
      );
    else if (c.currentTown)
      button(`현재 마을로 돌아간다 · ${c.currentTown.name}`, '여관과 상점, 광장으로', () => showTown());
    else button('강물나루에서 여정을 시작한다', '세이룬 왕국 강 지방 · 첫 길을 떠난다', () => beginRoute());
  }
  function showInn(town, note = '') {
    const innkeeper = npcFor(town, 0);
    game.location = `${town.name} · 은촛불 여관`;
    clear();
    $('#story-title').textContent = '은촛불 여관';
    $('#location-kicker').textContent = `${town.name} · 여관`;
    log(
      `여관 주인 ${josa(innkeeper, '이/가')} 난롯가 자리를 권합니다. “먼 길을 떠나는 분이라면 하룻밤 쉬어 가세요. 상처와 마력을 모두 추스를 수 있답니다. 길손들의 소문이 궁금하시면 선술집으로 오시고요.”`
    );
    if (note) log(note, 'system');
    // 0.5.24 — 막에 따른 여관 인사 1줄
    if (!note) {
      const innLine = actAtmosphere(ensureCampaign(), 'inn', townOrder(town));
      if (innLine) log(`${innkeeper}: “${innLine}”`);
      const own = townVoice(town)?.givers?.innkeep;
      if (own) log(`${innkeeper}: “${own}”`);
    }
    const fee = innCost();
    button('하룻밤 묵는다', isRested() ? RESTED_TEXT : `은화 ${fee}닢 · 생명력과 마력을 모두 회복`, () => {
      if (game.gold < fee) {
        log('은화가 모자라 방값을 치르지 못했습니다.', 'system');
        return;
      }
      game.gold -= fee;
      game.hp = game.maxHp;
      game.mp = game.maxMp;
      render();
      showInn(town, `숙박비 ${fee}닢을 내고 생명력 ${game.maxHp}, 마력 ${game.maxMp}까지 회복했습니다.`);
    }, { disabled: isRested() });
    /* 0.7.0 — 빈털터리로 쓰러지면 회복할 길이 없어 같은 자리에서 계속 지던 함정을 없앤다. */
    if (game.gold < fee && game.hp < Math.round(game.maxHp * 0.8))
      button('마구간 짚더미에서 잔다', '방값이 모자랄 때 · 생명력 80%까지 회복', () => {
        game.hp = Math.max(game.hp, Math.round(game.maxHp * 0.8));
        game.mp = Math.max(game.mp, Math.round(game.maxMp * 0.8));
        render();
        showInn(town, '말들의 숨소리를 들으며 눈을 붙였습니다. 몸이 다 낫지는 않았지만 다시 걸을 수 있습니다.');
      });
    /* 0.5.31 — 여관의 장비 손질 (소문은 0.9.3부터 선술집에서 듣는다) */
    window.CROWN_LEGACY?.offerInn?.(town);
    button('마을 거리로 나간다', '상점·주점·광장 보기', showTown);
  }
  /* ===== 0.9.3 — 주점 · 잿불 선술집 =====
   * 사람들과의 대화·소문·길목 소식·개인 사연을 한곳에 모은다.
   * 여관은 숙박과 장비 손질, 광장은 왕실 공고판(의뢰 수주·보고)만 맡는다.
   * 0.9.10 — 나루터 정보상·교역소가 없어져 판매 물품은 잡화점으로, 그 정보상의 대화는 이 선술집으로 모였다. */
  function showTavern(town, note = '') {
    const c = ensureCampaign(),
      keeper = npcFor(town, 4),
      innkeeper = npcFor(town, 0),
      ferry = isFerryTown(town),
      level = Math.max(1, storyLevel(c) || 1);
    game.location = `${town.name} · 주점`;
    clear();
    $('#story-title').textContent = '잿불 선술집';
    $('#location-kicker').textContent = `${town.name} · 주점 · 보유 은화 ${game.gold}닢`;
    render();
    log(
      `잿불 선술집의 주인 ${josa(keeper, '이/가')} 잔을 닦으며 난롯가 자리를 권합니다. “길손들은 술 한 잔에 제 이야기를 다 풉니다. 앉아서 들으시지요.”`
    );
    if (!note) {
      const omenIndex =
        (Math.max(0, W.villages.findIndex(v => v.id === town.id)) + Math.floor(storyLevel(c) / 5)) %
        WORLD_OMENS.length;
      log(WORLD_OMENS[omenIndex], 'system');
      // 막·레벨 연동 세계 사건 1줄(1막 변경지 → 2막 왕국 경계령 → 3막 붉은 밤의 전조 → 4막 봉인의 균열)
      const actOmen = actAtmosphere(c, 'omens', townOrder(town));
      if (actOmen) log(actOmen, 'system');
    }
    if (note) log(note, 'system');
    /* 1) 여관 주인이 전하는 최근 길손들의 소식 */
    button('여관 주인과 이야기한다', '최근 길을 오간 손님들의 소식', () => {
      const [field, monster] = showRumorPreview();
      log(`${innkeeper}: “${field} 쪽에서 ${monster} 흔적을 보았다는 사냥꾼이 있었어요.”`);
    });
    /* 2) 길손들의 소문 듣기 — legacy.js의 offerTavern */
    window.CROWN_LEGACY?.offerTavern?.(town);
    /* 3) 주민들에게 길목 소문을 듣는다 */
    const options = routeOptions(),
      people = [npcFor(town, 6), npcFor(town, 1), npcFor(town, 2)];
    if (options.length) {
      const heard = c.rumor?.fieldStep === c.fieldStep;
      button(
        '주민들에게 길목 소문을 듣는다',
        heard ? `들은 소문 — ${c.rumor.monster} · ${c.rumor.item}` : `${options[0].name} 쪽에 무엇이 나오는지 묻는다`,
        () => {
          const o = options[0],
            rumor = { ...rumorFor(o), branch: 'path' },
            voice = Math.floor(Math.random() * people.length);
          c.rumor = rumor;
          showTavern(town, rumorLine(town.kingdom, town, people[voice], o, rumor, voice));
        },
        { disabled: heard }
      );
    }
    /* 4) 나루터 마을의 정보상 — 다음 두 길목의 이름·출몰 괴물·전리품 소문. 정보상은 이 선술집 구석에 앉아 있다 */
    if (ferry) {
      const fee = 4 + Math.floor(level / 2);
      const askedKey = `${town.id}:${Number(c.fieldStep) || 0}`,
        asked = c.brokerAsked === askedKey;
      if (!note)
        log(`나루터 정보상이 선술집 구석 자리에 지도를 펴 두고 앉아 있습니다. “다음 두 길목이 궁금하면 은화를 내고 물어보게. 소문은 덤으로 얹어 주지.”`, 'system');
      button('정보상에게 다음 두 길목을 묻는다', asked ? '이 길목들의 소식은 이미 들었다' : `은화 ${fee}닢 · 다음 길목 이름과 출몰 괴물, 전리품 소문을 얻는다`, () => {
        if (game.gold < fee) return showTavern(town, '은화가 부족합니다.');
        game.gold -= fee;
        const info = nextFieldsInfo(c);
        const o = previewNextField(c);
        c.rumor = { ...rumorFor(o), branch: 'path' };
        c.brokerAsked = askedKey;
        gainXp(2 + level);
        render();
        showTavern(town, `정보상이 지도를 두드리며 일러 줍니다 — ${info.join(' · ')}. 다음 길 소문도 함께 얻었습니다.`);
      }, { disabled: asked });
    }
    /* 5) 마을에서 만난 낯익은 얼굴 — 재회 사건 */
    const tavernEncounter = availableTownEncounter(town);
    if (tavernEncounter)
      button(
        `✦ 선술집의 재회 · ${tavernEncounter.title}`,
        tavernEncounter.subtitle || '낯익은 얼굴을 찾아간다',
        () => showTownEncounter(town)
      );
    /* 6) 세 지방의 인연 — 오늘 옛 기록을 풀어 놓는 사람 */
    const kingdomContact = kingdomContactFor(town, c);
    if (kingdomContact)
      button(
        `✦ 지방 인연 · ${kingdomContact.name}`,
        kingdomContact.subtitle || '세 지방의 인연이 선술집에서 다시 얼굴을 비춘다',
        () => showKingdomContact(town)
      );
    /* 7) 이 마을에만 전해지는 사연 */
    const uniqueStory = TOWN_UNIQUE[townIndexFor(town)],
      uniqueDone = c.townUnique?.[town.id] !== undefined;
    if (uniqueStory && !uniqueDone)
      button(`◆ ${town.name}의 사연 · ${uniqueStory.title}`, '이 마을에만 전해지는 짧은 선택과 서사 보상', () => showTownUnique(town));
    /* 8) 500년 전 전설을 캐는 옛 유산 — legacy.js의 offerTown */
    window.CROWN_LEGACY?.offerTown?.(town);
    button('마을 거리로 나간다', '여관·상점·광장 보기', showTown);
  }
  function innCost() {
    /* 0.5.36 — 마을의 하루(축일 무료 · 돌림병 1.6배)가 숙박비에 반영된다. */
    const base = 3 + Math.floor(game.level * 0.7 + game.level * game.level * 0.035),
      mult = currentTownMood().inn * (townHonored(game.campaign?.currentTown) ? 0.5 : 1);
    return mult === 0 ? 0 : Math.max(1, Math.round(base * mult));
  }
  function storyChapter(c) {
    // 지금 마을의 순번. 레벨은 마을 표(village.level)가 유일한 근거다.
    return townRouteIndex(c);
  }
  function storyLevel(c) {
    return W.routeTownLevel(storyChapter(c));
  }
  function shopTier(town) {
    const c = ensureCampaign(),
      progress = Math.max(storyLevel(c), game.level);
    // 0.5.0 — 상점 등급은 진행도(스토리 챕터·레벨)로만 정한다: 초반 1등급 → 중반 2등급 → 중후반 3등급 → 후반 4~5등급.
    return itemGradeForLevel(progress);
  }
  /* ===== 0.7.0 — 상점 =====
   *   진열대: 그 구간 등급 — 다만 고급까지만. 뒤처진 자리를 싸게 메운다.
   *   오늘의 명품: 옵션이 붙은 고급 장비 여섯(무기 셋 · 방어구 셋) — 보통 고급 장비보다 낫다.
   *     마을에 닿을 때마다 새로 들어오고, 한 점씩만 판다. */
  /* 0.9.16 — 무기점(방어구 포함) 진열 등급은 그 마을을 둘러싼 길목의 괴물 레벨(townMonsterLevel)을 따른다.
   *   0.9.1의 '고급(2등급)까지만' 상한은 폐지 — 주변 괴물이 Lv11~15면 희귀(3등급), Lv16~22면 영웅(4등급), Lv23+면 전설(5등급)까지 진열한다.
   *   기준 레벨 = 주변 괴물 레벨 · 스토리 챕터 레벨 · 내 레벨 중 가장 높은 값. */
  const SHOP_GRADE_MAX = 5; // 장비 등급은 5등급(전설)까지 — 6등급 신화(요구 레벨 38+)는 상점에 걸지 않는다
  function gearShopGrade(town) {
    const c = ensureCampaign(),
      nearby = W.townMonsterLevel ? W.townMonsterLevel(town.routeIndex) : storyLevel(c),
      progress = Math.max(storyLevel(c), game.level, Number(nearby) || 0);
    return Math.min(SHOP_GRADE_MAX, itemGradeForLevel(progress));
  }
  const FINE_COUNT = 6,
    FINE_PRICE = 2.3;
  function fineStock(town) {
    const c = ensureCampaign(),
      grade = gearShopGrade(town);
    if (grade < 2) return [];
    if (c.fineStock?.town !== town.id || c.fineStock.grade !== grade) {
      const families = GEAR_FAMILIES.slice(),
        weapons = families.filter(f => !['armor', 'helmet', 'gloves', 'boots', 'shield'].includes(f)),
        armors = families.filter(f => !weapons.includes(f)),
        pickOne = list => list.splice(Math.floor(Math.random() * list.length), 1)[0],
        mine = weaponFamilyOf(DATA.items[itemIdOf(game.equipment?.weapon)] || {}),
        /* 무기 하나는 절반의 확률로 지금 쓰는 종류가 나온다 */
        first = Math.random() < 0.5 && weapons.includes(mine) ? weapons.splice(weapons.indexOf(mine), 1)[0] : pickOne(weapons);
      c.fineStock = {
        town: town.id,
        grade,
        items: [first, pickOne(armors), pickOne(weapons), pickOne(armors), pickOne(weapons), pickOne(armors)].slice(0, FINE_COUNT).map(f => ({
          id: gearId(f + (Math.random() < 0.5 ? 'b' : ''), grade),
          opts: rollGearOptions(grade)
        }))
      };
    }
    return c.fineStock.items;
  }
  const fineItem = f => ({ ...DATA.items[f.id], name: `명장의 ${DATA.items[f.id].name.replace(/^명장의 /, '')}`, opts: f.opts });
  const fineCost = (f, town) => Math.round(buyCost(DATA.items[f.id], town, '무기점') * FINE_PRICE);
  /* 무기점 진열대 — 열일곱 가지 무기와 다섯 부위 방어구를 두 계열씩 모두 걸어 둔다. */
  const SHOP_SHELVES = [
    { id: 'blade', name: '검·단검', families: ['dagger', 'shortsword', 'longsword', 'dualsword', 'greatsword'] },
    { id: 'pole', name: '도끼·창', families: ['axe', 'poleaxe', 'spear', 'scythe'] },
    { id: 'blunt', name: '둔기', families: ['mace', 'battlemace', 'warhammer'] },
    { id: 'ranged', name: '활·지팡이', families: ['bow', 'longbow', 'crossbow', 'staff', 'wand'] },
    { id: 'armor', name: '방어구', families: ['armor', 'helmet', 'gloves', 'shield', 'boots'] }
  ];
  const shelfOf = id => SHOP_SHELVES.find(shelf => shelf.families.some(f => id.startsWith(`${f}-g`) || id.startsWith(`${f}b-g`)));
  function shelfTabs(town, shop, open) {
    const bar = el('div', 'shop-pager shop-shelves');
    bar.setAttribute('role', 'navigation');
    bar.setAttribute('aria-label', '진열대');
    for (const tab of [{ id: 'today', name: '오늘의 물건' }, ...SHOP_SHELVES]) {
      const b = el('button', 'shop-pager-btn' + (tab.id === open ? ' is-current' : ''), tab.name);
      b.type = 'button';
      if (tab.id === open) b.setAttribute('aria-current', 'true');
      b.onclick = () => showShop(town, shop, 'buy', '', tab.id);
      bar.append(b);
    }
    $('#story-choices').append(bar);
  }
  function storeItems(town, shop) {
    const g = shopTier(town);
    if (shop === '무기점') {
      const shopGrade = gearShopGrade(town),
        ids = SHOP_SHELVES.flatMap(shelf => shelf.families.flatMap(f => [gearId(f, shopGrade), gearId(f + 'b', shopGrade)]));
      return ids.filter(id => DATA.items[id]);
    }
    const mats = [
      'hareHide',
      'wildHerbs',
      'wolfFang',
      'goblinPouch',
      'orcShoulder',
      'dragonScale',
      'bandage'
    ];
    // 잡화점은 생명력 회복제(생명력 25%)·마력 회복제(마력 25%) 단일 제품 2종 + 현재 구간 재료 + 이 마을 전용 특산품.
    const sp = townSpecialFor(town);
    return [
      'hpPotion',
      'mpPotion',
      mats[Math.min(mats.length - 1, Math.max(0, g - 1))],
      ...(sp ? [sp.specialty.id] : [])
    ];
  }
  function cindex(town) {
    return Math.floor(W.villages.findIndex(x => x.id === town.id) / 3) % 3;
  }
  /* 0.4.9 — 상점 가격 현실화
   *  · 단일 회복제(생명력·마력 회복제)는 고정 기본가 30닢(value=30), 옛 등급 물약(세이브 호환)은 회복률 ×0.18
   *  · 장비·재료는 원래 기준가(item.value 또는 tier×3)의 2.75배로 올린다.
   *  · 판매가는 기준가의 55%(신뢰 60%) 그대로 두어 사고팔기 차익이 생기지 않게 한다(sellValue < buyCost). */
  const SHOP_PRICE_MULT = 2.75;
  const rawValue = item =>
    item.heal
      ? item.value || Math.max(2, Math.ceil((item.heal.hp || item.heal.mp) * 0.18))
      : item.value || Math.max(3, (item.tier || item.levelReq || 1) * 3);
  function price(item) {
    /* 0.5.29 — 특산품은 지정 가격(price)을 그대로 쓴다. */
    if (Number.isFinite(item?.price)) return item.price;
    /* 0.7.0 — 회복제 값은 벌이를 따라간다: 초반에는 싸고 후반에는 비싸다. */
    if (item === DATA.items.hpPotion || item === DATA.items.mpPotion) return Math.round(9 + 1.2 * (game?.level || 1));
    if (item.heal) return rawValue(item);
    return Math.max(1, Math.round(rawValue(item) * SHOP_PRICE_MULT));
  }
  /* 0.5.19(#2351) — 쓰러진 상인의 수레를 도와준 사례(cartGoodwill)가 다음 마을에 닿으면 그 마을 상점 구매가 5% 우대된다. */
  const buyCost = (item, town = null, shop = '잡화점') =>
      Math.max(
        1,
        Math.round(
          price(item) *
            (game.flags.trust ? 0.9 : 1) *
            (game.campaign?.townGoodwill ? 0.95 : 1) *
            (town ? marketBuyMult(town, shop) : 1)
        )
      ),
    sellValue = (item, town = null) =>
      Math.max(1, Math.floor((item.heal ? Math.min(rawValue(item), price(item)) : rawValue(item)) * (game.flags.trust ? 0.6 : 0.55) * (town ? marketSellMult(town) : 1)));
  const ownedCount = id => game.inventory.filter(s => s.id === id).reduce((n, s) => n + s.count, 0);
  const lootStacks = () =>
    game.inventory.filter(stack => ['전리품', '재료'].includes((DATA.items[stack.id] || stack).group));
  const lootTotal = () => lootStacks().reduce((n, stack) => n + stack.count, 0);
  /* ===== 대장간 세공 =====
   * 0.5.39 — 괴물 하나의 고유 전리품이 아니라 '무리 공용 재료'를 받는다.
   * 부위마다 주 재료·보조 재료로 받는 무리가 정해져 있고, 필요한 등급 이상이면 어느 것이든 된다. */
  const FORGE_MATERIALS = {
    weapon: [['beast', 'scale', 'raider'], ['construct', 'spirit', 'demon']],
    armor: [['beast', 'scale', 'raider'], ['undead', 'giant', 'construct']],
    magic: [['spirit', 'demon', 'construct'], ['plant', 'undead']]
  };
  const FORGE_GROUP_LABELS = { weapon: '무기', armor: '방어구', magic: '마법 장비' };
  /* 받는 재료 목록(낮은 등급부터 — 귀한 것은 아껴 쓴다)과 화면에 보일 이름 */
  function materialNeed(groups, minTier, count) {
    const ids = [];
    for (let tier = minTier; tier <= 4; tier++) for (const g of groups) ids.push(`mat-${g}-${tier}`);
    const names = groups.map(g => W.MATERIAL_GROUPS[g].name).join('·');
    return { id: ids[0], alts: ids.slice(1), count, label: `${names}${minTier > 1 ? ` ${minTier}등급↑` : ''}` };
  }
  function forgeGroup(item) {
    if (item.family === 'staff' || item.family === 'wand') return 'magic';
    return ['helmet', 'armor', 'gloves', 'boots', 'shield'].includes(item.slot) ? 'armor' : 'weapon';
  }
  /* 0.5.16(#2121) — 하급/상급 품질 폐기로 대장간 세공을 1~5등급 승급으로 통일한다.
   * stage = 현재 등급(1~4): g1→g2(고급), g2→g3(희귀), g3→g4(영웅), g4→g5(전설) */
  function forgeTargetOf(id) {
    const item = DATA.items[id],
      m = /^(.+)-g(\d)$/.exec(id || '');
    if (!item?.slot || !m) return null;
    const grade = Number(m[2]);
    if (grade < 1 || grade >= 6) return null;
    const target = `${m[1]}-g${grade + 1}`;
    return DATA.items[target]?.slot ? { target, stage: grade } : null;
  }
  const FORGE_PRIMARY_COUNT = [0, 1, 3, 4, 6, 8];
  const FORGE_SECONDARY_COUNT = [0, 0, 1, 2, 3, 4];
  const FORGE_FEE_MULT = [0, 0.2, 0.25, 0.3, 0.35, 0.4];
  function forgeRecipe(item, targetId, stage) {
    const group = forgeGroup(item),
      [primaryGroups, secondaryGroups] = FORGE_MATERIALS[group],
      st = Math.max(1, Math.min(5, Number(stage) || 1)),
      tier = Math.min(4, st),
      needs = [materialNeed(primaryGroups, tier, FORGE_PRIMARY_COUNT[st])];
    if (FORGE_SECONDARY_COUNT[st]) needs.push(materialNeed(secondaryGroups, tier, FORGE_SECONDARY_COUNT[st]));
    return {
      group,
      needs,
      fee: Math.max(1, Math.ceil(price(DATA.items[targetId]) * FORGE_FEE_MULT[st]))
    };
  }
  function recipeStatus(recipe) {
    return recipe.needs.map(n => {
      /* 기준 재료가 모자라면 상위 재료로 채운다(낮은 것부터 쓴다). */
      const ids = [n.id, ...(n.alts || [])],
        have = ids.reduce((sum, id) => sum + ownedCount(id), 0),
        altHave = (n.alts || []).reduce((sum, id) => sum + ownedCount(id), 0);
      return {
        id: n.id,
        ids,
        count: n.count,
        have,
        altHave,
        name: n.label || DATA.items[n.id]?.name || n.id,
        ok: have >= n.count
      };
    });
  }
  function recipeText(recipe) {
    return recipeStatus(recipe)
      .map(n => `${n.name} ${n.have}/${n.count}`)
      .join(' · ');
  }
  function spendRecipe(recipe) {
    const status = recipeStatus(recipe);
    if (status.some(n => !n.ok)) return false;
    for (const n of status) {
      let left = n.count;
      for (const id of n.ids) {
        while (left > 0 && ownedCount(id) > 0) {
          if (!removeInventoryItem(id)) return false;
          left--;
        }
        if (!left) break;
      }
      if (left > 0) return false;
    }
    return true;
  }
  /* ===== 0.5.40 — 세공은 확률이 붙은 도박이 되었다 =====
   * 그전에는 줄 하나에 재료·수수료·능력치를 모두 적어 글자가 넘쳐 읽기 어려웠다.
   * 이제 줄에는 '무엇이 무엇이 되는가 · 재료 · 성공률'만 적고, 마우스를 올리면 능력치 변동을 펼쳐 보인다.
   * 등급이 높아질수록 성공률이 낮아지고, 재료를 더 얹어 성공률을 올릴 수 있다. */
  const FORGE_BASE_CHANCE = [0, 95, 80, 65, 50, 40];
  const FORGE_BOOST_STEP = 10;
  const FORGE_BOOST_MAX = 3;
  const FORGE_CHANCE_CAP = 95;
  function forgeChance(stage, boost = 0) {
    const st = Math.max(1, Math.min(5, Number(stage) || 1));
    return Math.min(FORGE_CHANCE_CAP, FORGE_BASE_CHANCE[st] + Math.max(0, Math.min(FORGE_BOOST_MAX, boost)) * FORGE_BOOST_STEP);
  }
  /* 성공률을 올리려고 얹는 재료는 주 재료와 같은 무리에서 한 단계씩 더 받는다. */
  function boostedRecipe(recipe, boost = 0) {
    if (!boost) return recipe;
    const needs = recipe.needs.map((n, i) => (i === 0 ? { ...n, count: n.count + boost } : { ...n }));
    return { ...recipe, needs };
  }
  /* 등급이 오르며 실제로 달라지는 수치만 모아 보여 준다. */
  const FORGE_STAT_ROWS = [
    ['attack', '공격력'],
    ['defense', '방어력'],
    ['hpBonus', '생명력'],
    ['mpBonus', '마력'],
    ['magicPower', '마력 위력'],
    ['accuracyBonus', '명중', '%'],
    ['critBonus', '치명', '%'],
    ['armorPen', '방어 관통'],
    ['evasionBonus', '회피', '%']
  ];
  function forgeDeltaTip(from, to) {
    const rows = [];
    for (const [key, label, unit = ''] of FORGE_STAT_ROWS) {
      const a = Number(from?.[key]) || 0,
        b = Number(to?.[key]) || 0;
      if (a === b) continue;
      const diff = b - a;
      rows.push(`${label} ${a}${unit} → ${b}${unit} (${diff > 0 ? '+' : ''}${diff}${unit})`);
    }
    for (const [key, label] of Object.entries(DATA.stats || {})) {
      const a = Number(from?.statBonus?.[key]) || 0,
        bb = Number(to?.statBonus?.[key]) || 0;
      if (a !== bb) rows.push(`${label} ${a} → ${bb} (${bb - a > 0 ? '+' : ''}${bb - a})`);
    }
    if ((to?.levelReq || 0) !== (from?.levelReq || 0))
      rows.push(`요구 레벨 ${from?.levelReq || 1} → ${to?.levelReq || 1}`);
    if (to?.setName && to.setName !== from?.setName) rows.push(`세트 ${from?.setName || '없음'} → ${to.setName}`);
    if ((to?.skills || []).length !== (from?.skills || []).length)
      rows.push(`스킬 ${(from?.skills || []).length}개 → ${(to.skills || []).length}개`);
    if (to?.passive && !from?.passive) rows.push(`패시브 ${to.passive.name}`);
    const head = `<b>${from?.name || ''} → ${to?.name || ''}</b>`;
    return `${head}${rows.length ? rows.map(r => `<i>${r}</i>`).join('') : '<i>능력치 변동 없음</i>'}`;
  }
  /* ===== 0.6.6 — 세트 공방 =====
   * 쓰지 않는 장비를 별의 조각으로 바꾸고, 그 조각으로 원하는 세트 부위를 만들거나 옵션을 다시 굴리고 등급을 올린다.
   * 떨어지기만 기다리지 않아도 원하는 짝을 끝까지 맞출 수 있게 한다. */
  const SHARD = 'starShard',
    SHARD_FROM = { 2: 2, 3: 3, 4: 5, 5: 9, 6: 15 },
    CRAFT_COST = { 2: 8, 3: 15, 4: 28, 5: 48, 6: 80 },
    RAISE_COST = { 2: 9, 3: 16, 4: 26, 5: 40 },
    REROLL_COST = { 2: 1, 3: 2, 4: 3, 5: 5, 6: 8 };
  const shardCount = () => ownedCount(SHARD);
  function gainShards(n) {
    for (let i = 0; i < n; i++) addItem(SHARD);
  }
  function spendShards(n) {
    if (shardCount() < n) return false;
    for (let i = 0; i < n; i++) removeInventoryItem(SHARD);
    return true;
  }
  /* 명품으로 산 장비와 1·2등급 보통 장비는 분해할 수 없다 — 비싼 명품이 조각 벌이가 되지 않게 한다. */
  function shardsFrom(item) {
    if (!item?.slot || item.bought || (!item.lineage && (item.grade || 1) < 3)) return 0;
    return SHARD_FROM[item.grade] || 0;
  }
  function workshopHead(town, title, note) {
    game.location = `${town.name} · 세트 공방`;
    clear();
    $('#story-title').textContent = title;
    $('#location-kicker').textContent = `${town.name} · 별의 조각 ${shardCount()}개`;
    render();
    if (note) log(note, 'system');
  }
  function showSetWorkshop(town, note = '') {
    workshopHead(town, '별의 모루 세트 공방', note);
    log('우두머리가 남긴 다섯 갈래의 세트를 맞추는 곳입니다. 등급이 달라도 같은 세트로 치고, 두 세트를 섞으면 두 효과가 함께 납니다.');
    log('남는 장비를 분해해 별의 조각을 모으면 원하는 부위를 직접 만들고, 마음에 들지 않는 옵션만 골라 다시 굴릴 수 있습니다.', 'system');
    for (const set of LINEAGE_SETS) {
      const owned = ownedLineage(set.id),
        have = Math.min(5, Object.keys(owned).length);
      button(
        `${set.prefix} · ${have}/5${have === 5 ? ' ✦' : ''}`,
        `${set.style} · ${Object.entries(LINEAGE_NOUNS).map(([slot, noun]) => `${owned[slot] ? '◆' : '◇'}${noun}`).join(' ')} ${owned.weapon ? '◆' : '◇'}무기`,
        () => showSetDetail(town, set)
      );
    }
    const tunable = ownedGearIds().filter(id => DATA.items[id].opts?.length).length;
    if (tunable) button('옵션을 다듬는다', `옵션이 붙은 장비 ${tunable}점 · 원하는 줄만 다시 굴린다`, () => showTuneList(town));
    button('장비를 분해한다', '희귀 이상 장비와 세트 부위를 별의 조각으로 바꾼다', () => showDismantle(town));
    button('공방을 나선다', '마을 선택지로 돌아간다', () => showTown());
  }
  function showSetDetail(town, set, note = '') {
    const owned = ownedLineage(set.id),
      grade = Math.max(2, itemGradeForLevel(game.level)),
      cost = CRAFT_COST[grade];
    workshopHead(town, set.name, note);
    log(`${set.style}의 세트입니다. 얻는 곳 — ${set.source}.`);
    for (const need of [2, 3, 5]) log(`${need}세트 — ${setBonusLabel(set.bonuses[need])}`, 'system');
    for (const [slot, noun] of Object.entries(LINEAGE_NOUNS)) {
      const id = owned[slot],
        item = id && DATA.items[id];
      if (item)
        button(`${noun} · ${item.gradeLabel}`, gearOptionsText(item) || '옵션 없음', () => showTune(town, id), { art: itemArtUrl(item, id) });
      else
        button(`${noun} 만들기`, `별의 조각 ${cost}개 · ${DATA.items[`${slot}-g${grade}`].gradeLabel} 등급 · 옵션은 무작위`, () => {
          if (!spendShards(cost)) return showSetDetail(town, set, `별의 조각이 모자랍니다. ${shardCount()}/${cost}개`);
          const made = DATA.items[gainLineageItem(set, slot, grade)];
          window.autoSave?.();
          showSetDetail(town, set, `${josa(made.name, '을/를')} 만들었습니다 — ${gearOptionsText(made)}`);
        }, { disabled: shardCount() < cost, art: itemArtUrl({ slot, grade }, '') });
    }
    if (owned.weapon) {
      const w = DATA.items[owned.weapon];
      button(`${w.name} · ${w.gradeLabel}`, `세트 한 부위로 친다 · ${gearOptionsText(w) || '옵션 없음'}`, () => showTune(town, owned.weapon), { art: itemArtUrl(w, owned.weapon) });
    } else log('이 세트의 무기는 우두머리에게서만 얻을 수 있습니다.', 'system');
    button('다른 세트를 본다', '공방으로 돌아간다', () => showSetWorkshop(town));
  }
  function showTuneList(town) {
    workshopHead(town, '옵션을 다듬는다');
    const seen = new Set();
    for (const id of ownedGearIds()) {
      const item = DATA.items[id];
      if (!item.opts?.length || seen.has(id)) continue;
      seen.add(id);
      button(`${item.name} · ${item.gradeLabel}${Object.values(game.equipment).includes(id) ? ' · 착용 중' : ''}`, gearOptionsText(item), () => showTune(town, id), {
        art: itemArtUrl(item, id)
      });
    }
    button('공방으로 돌아간다', '세트 목록을 본다', () => showSetWorkshop(town));
  }
  function showTune(town, id, note = '') {
    const item = DATA.items[id],
      grade = item.grade,
      cost = REROLL_COST[grade],
      raise = item.lineage && grade < 6 ? RAISE_COST[grade] : 0;
    workshopHead(town, `${item.name} · ${item.gradeLabel}`, note);
    log(`한 줄을 다시 굴리면 옵션의 종류와 수치가 함께 바뀌고 나머지 줄은 그대로 남습니다. ★은 이 등급에서 나올 수 있는 최고치입니다.`);
    item.opts.forEach((opt, i) =>
      button(`${gearOptionText(opt, grade)} — 다시 굴린다`, `별의 조각 ${cost}개 · 이 옵션의 최고치 ${gearOptionMax(opt.k, grade)}`, () => {
        if (!spendShards(cost)) return showTune(town, id, '별의 조각이 모자랍니다.');
        const opts = item.opts.slice();
        opts[i] = rollGearOption(grade, opts.map(o => o.k));
        patchGear(id, { opts });
        window.autoSave?.();
        showTune(town, id, `${gearOptionText(opt, grade)} → ${gearOptionText(opts[i], grade)}`);
      }, { disabled: shardCount() < cost })
    );
    if (raise) {
      const next = DATA.items[`${item.slot === 'weapon' ? item.family : item.slot}-g${grade + 1}`],
        early = game.level < next.levelReq;
      button(`${next.gradeLabel} 등급으로 올린다`, early ? `레벨 ${next.levelReq}부터 올릴 수 있다` : `별의 조각 ${raise}개 · ${item.slot === 'weapon' ? `공격력 ${item.attack} → ${next.attack}` : `방어력 ${item.defense} → ${next.defense}`} · 옵션도 함께 자란다`, () => {
        if (!spendShards(raise)) return showTune(town, id, '별의 조각이 모자랍니다.');
        const g = grade + 1,
          opts = item.opts.map(o => ({ k: o.k, v: Math.max(1, Math.round((gearOptionMax(o.k, g) * o.v) / gearOptionMax(o.k, grade))) }));
        while (opts.length < GEAR_OPTION_COUNT[g]) opts.push(rollGearOption(g, opts.map(o => o.k)));
        patchGear(id, { regenHp: 0, lifesteal: 0, ...buildLineageItem(LINEAGE_SETS.find(s => s.id === item.setId), item.slot, g, opts, item.family) });
        window.autoSave?.();
        showTune(town, id, `${next.gradeLabel} 등급으로 올렸습니다.`);
      }, { disabled: early || shardCount() < raise });
    }
    button('다른 장비를 고른다', '옵션이 붙은 장비 목록', () => showTuneList(town));
    button('공방으로 돌아간다', '세트 목록을 본다', () => showSetWorkshop(town));
  }
  function showDismantle(town, note = '', page = 0) {
    workshopHead(town, '장비를 분해한다', note);
    const list = game.inventory.filter(s => shardsFrom(DATA.items[s.id]) > 0),
      size = 8,
      last = Math.max(0, Math.ceil(list.length / size) - 1),
      at = Math.min(page, last);
    log(list.length ? '가방에 든 장비만 나옵니다. 분해한 장비는 되돌릴 수 없습니다.' : '분해할 장비가 가방에 없습니다. 희귀 이상 장비나 세트 부위만 분해할 수 있습니다.');
    for (const stack of list.slice(at * size, (at + 1) * size)) {
      const item = DATA.items[stack.id],
        n = shardsFrom(item);
      button(`${item.name} · ${item.gradeLabel}${stack.count > 1 ? ` (${stack.count})` : ''}`, `별의 조각 ${n}개${item.opts?.length ? ` · ${gearOptionsText(item)}` : ''}`, () => {
        if (!removeInventoryItem(stack.id)) return showDismantle(town, '', at);
        /* 하나뿐인 장비는 저장 자료에서도 지운다. */
        if (game.customItems?.[stack.id]) delete game.customItems[stack.id];
        gainShards(n);
        window.autoSave?.();
        showDismantle(town, `${josa(item.name, '을/를')} 분해해 별의 조각 ${n}개를 얻었습니다.`, at);
      }, { art: itemArtUrl(item, stack.id) });
    }
    if (last) button('다른 장비를 더 본다', `${at + 1}/${last + 1}쪽`, () => showDismantle(town, '', at >= last ? 0 : at + 1));
    button('공방으로 돌아간다', '세트 목록을 본다', () => showSetWorkshop(town));
  }
  /* ===== 0.7.0 — 자리 단련 =====
   * 은화를 꾸준히 쓸 곳. 장비가 아니라 '자리'에 남으므로 새 장비를 얻어도 헛되지 않다. */
  function showTraining(town, note = '') {
    game.location = `${town.name} · 자리 단련`;
    clear();
    $('#story-title').textContent = '자리 단련';
    $('#location-kicker').textContent = `${town.name} · 상한 ${trainCap()}단계 · 보유 은화 ${game.gold}닢`;
    render();
    log('대장장이가 자루의 무게와 끈의 길이를 당신 몸에 맞춰 줍니다. 한 단계마다 그 자리에 찬 장비의 공격·방어·생명력이 2%씩 오르고, 다른 장비로 바꿔도 단련은 그대로 남습니다.');
    if (note) log(note, 'system');
    for (const [slot, label] of Object.entries(GEAR_SLOT_LABELS)) {
      const n = trainOf(slot),
        cost = trainCost(slot),
        full = n >= trainCap(),
        item = DATA.items[itemIdOf(game.equipment?.[slot])];
      button(`${label} · ${n}단계 (+${Math.round(n * TRAIN_STEP * 100)}%)`, full ? (n >= TRAIN_MAX ? '끝까지 단련했다' : `레벨 ${(n + 1) * 2}부터 더 단련할 수 있다`) : `은화 ${cost}닢 · 다음 +${Math.round((n + 1) * TRAIN_STEP * 100)}%`, () => {
        if (game.gold < cost) return showTraining(town, '은화가 모자랍니다.');
        game.gold -= cost;
        (game.training ||= {})[slot] = n + 1;
        syncEquipmentVitals();
        window.autoSave?.();
        showTraining(town, `${label} 자리를 ${n + 1}단계로 단련했습니다.`);
      }, { disabled: full || game.gold < cost, ...(item ? { art: itemArtUrl(item, itemIdOf(game.equipment[slot])) } : {}) });
    }
    button('무기점으로 돌아간다', '진열대를 다시 본다', () => showShop(town, '무기점'));
  }
  function showForge(town, note = '', boost = 0) {
    const bst = Math.max(0, Math.min(FORGE_BOOST_MAX, Number(boost) || 0));
    game.location = `${town.name} · 대장간 세공`;
    clear();
    $('#story-title').textContent = '대장장이의 세공대';
    $('#location-kicker').textContent = `${town.name} · 세공 · 보유 은화 ${game.gold}닢`;
    log(
      `대장장이 ${josa(npcFor(town, 3), '이/가')} 숫돌을 돌리며 말합니다. “등급을 올리는 건 불과 운에 맡기는 일이오. 재료를 더 얹으면 그만큼 손이 덜 떨리지요. 실패하면 재료와 삯은 사라지지만, 물건은 그대로 돌려드리리다.”`
    );
    log(
      `지금 얹는 재료: 기본${bst ? ` + ${bst}개` : ''} · 성공률 보정 ${bst ? `+${bst * FORGE_BOOST_STEP}%` : '없음'} · 줄에 마우스를 올리면 능력치 변동이 보입니다.`,
      'system'
    );
    if (note) log(note, 'system');
    const options = [];
    for (const stack of game.inventory) {
      const item = DATA.items[stack.id],
        f = forgeTargetOf(stack.id);
      if (f) options.push({ stack, item, target: f.target, stage: f.stage });
    }
    if (!options.length) log('세공할 수 있는 장비가 없습니다. 가방에 신화 미만 등급 장비를 넣어 오세요.');
    for (const o of options.slice(0, 10)) {
      const result = DATA.items[o.target],
        recipe = boostedRecipe(forgeRecipe(o.item, o.target, o.stage), bst),
        status = recipeStatus(recipe),
        missing = status.filter(n => !n.ok),
        affordable = game.gold >= recipe.fee,
        ready = !missing.length && affordable,
        chance = forgeChance(o.stage, bst);
      button(
        `${o.item.name} → ${result.name}`,
        `필요 재료: ${recipeText(recipe)} · 성공 ${chance}%${ready ? '' : missing.length ? ' · 부족' : ' · 은화 부족'}`,
        () => {
          if (game.gold < recipe.fee) return showForge(town, '은화가 모자랍니다.', bst);
          if (recipeStatus(recipe).some(n => !n.ok)) return showForge(town, '세공 재료가 부족합니다.', bst);
          if (!spendRecipe(recipe)) return showForge(town, '세공에 실패했습니다.', bst);
          game.gold -= recipe.fee;
          /* 실패해도 물건은 돌려준다 — 사라지는 것은 재료와 삯뿐이다. */
          if (Math.random() * 100 >= chance) {
            render();
            return showForge(
              town,
              `불이 고르지 못했습니다. ${josa(o.item.name, '은/는')} 그대로지만 재료와 은화 ${recipe.fee}닢을 잃었습니다. (성공률 ${chance}%)`,
              bst
            );
          }
          if (!removeInventoryItem(o.stack.id)) return showForge(town, '세공에 실패했습니다.', bst);
          addItem(o.target);
          render();
          showForge(town, `${josa(result.name, '으로/로')} 세공했습니다. (성공률 ${chance}%)`, bst);
        },
        {
          disabled: !ready,
          art: itemArtUrl(o.item, o.stack.id),
          tip: `${forgeDeltaTip(o.item, result)}<i>필요 재료 ${status.map(n => `${n.name} ${n.have}/${n.count}`).join(' · ')}</i><i>수수료 은화 ${recipe.fee}닢 · 성공률 ${chance}%</i>`,
          ...lightningOpts(o.item)
        }
      );
    }
    if (options.length) {
      if (bst < FORGE_BOOST_MAX)
        button(
          '재료를 더 얹는다',
          `주 재료 +1개마다 성공률 +${FORGE_BOOST_STEP}% · 지금 +${bst}개 (최대 +${FORGE_BOOST_MAX}개 · 상한 ${FORGE_CHANCE_CAP}%)`,
          () => showForge(town, '', bst + 1)
        );
      if (bst > 0) button('얹은 재료를 덜어낸다', `지금 +${bst}개`, () => showForge(town, '', bst - 1));
    }
    button('무기점으로 돌아간다', '진열대를 다시 본다', () => showShop(town, '무기점'));
    button('마을 선택지로 돌아간다', '여관·무기점·잡화점·광장 선택지 보기', () => showTown());
  }
  /* ===== 잡화점 조제(연금) =====
   * 약초·붕대와 무리 공용 재료 2개 + 소액 은화로 회복제를 조제한다. 회복제는 종류마다 최대 10개. */
  const BREW_FEE = 6;
  const BREW_RECIPES = {
    hpPotion: { baseNeeds: [{ id: 'wildHerbs', count: 2 }], groups: ['beast', 'plant', 'giant', 'raider'] },
    mpPotion: { baseNeeds: [{ id: 'bandage', count: 1 }], groups: ['spirit', 'undead', 'demon', 'construct'] }
  };
  function brewRecipe(resultId) {
    const def = BREW_RECIPES[resultId];
    if (!def) return null;
    const needs = def.baseNeeds.map(n => ({ ...n }));
    needs.push(materialNeed(def.groups, 1, 2));
    return { result: resultId, needs, fee: BREW_FEE };
  }
  /* 0.5.39 — 재료 맞바꾸기: 같은 등급 재료 아무것이나 3개 → 원하는 무리의 같은 등급 재료 1개.
   * 남아도는 재료가 그냥 쌓이지 않고 필요한 재료가 된다. */
  const EXCHANGE_RATE = 3;
  function materialStock(tier, except) {
    return Object.keys(W.MATERIAL_GROUPS)
      .filter(g => g !== except)
      .map(g => ({ id: `mat-${g}-${tier}`, n: ownedCount(`mat-${g}-${tier}`) }))
      .filter(x => x.n > 0)
      .sort((a, b) => b.n - a.n);
  }
  function exchangeMaterials(tier, group) {
    const stock = materialStock(tier, group);
    if (stock.reduce((n, x) => n + x.n, 0) < EXCHANGE_RATE) return false;
    let left = EXCHANGE_RATE;
    for (const x of stock)
      while (left > 0 && ownedCount(x.id) > 0) {
        if (!removeInventoryItem(x.id)) return false;
        left--;
      }
    addItem(`mat-${group}-${tier}`);
    return true;
  }
  function showExchange(town, tier = 0, note = '') {
    game.location = `${town.name} · 재료 맞바꾸기`;
    clear();
    $('#story-title').textContent = '재료 맞바꾸기';
    $('#location-kicker').textContent = `${town.name} · 잡화점`;
    log(`수집상이 저울을 내려놓습니다. “같은 등급 재료 ${EXCHANGE_RATE}개를 주시면 원하는 것 하나로 바꿔 드리지요.”`);
    if (note) log(note, 'system');
    const tiers = W.MATERIAL_TIERS.map(t => t.tier).filter(
      t => materialStock(t).reduce((n, x) => n + x.n, 0) >= EXCHANGE_RATE
    );
    if (!tiers.includes(tier)) tier = tiers[0] || 0;
    if (!tier) log(`같은 등급의 재료가 ${EXCHANGE_RATE}개 이상 있어야 바꿀 수 있습니다.`);
    else {
      log(
        `${tier}등급 재료 보유: ` +
          materialStock(tier)
            .map(x => `${DATA.items[x.id].name} ${x.n}`)
            .join(' · '),
        'system'
      );
      for (const t of tiers.filter(t => t !== tier))
        button(`${t}등급 재료 보기`, '다른 등급으로 바꿔 본다', () => showExchange(town, t));
      for (const g of Object.keys(W.MATERIAL_GROUPS)) {
        const item = DATA.items[`mat-${g}-${tier}`],
          can = materialStock(tier, g).reduce((n, x) => n + x.n, 0) >= EXCHANGE_RATE;
        button(
          `${item.name} 1개를 받는다`,
          `다른 ${tier}등급 재료 ${EXCHANGE_RATE}개(많이 가진 것부터) · 보유 ${ownedCount(`mat-${g}-${tier}`)}`,
          () =>
            showExchange(
              town,
              tier,
              exchangeMaterials(tier, g) ? `${josa(item.name, '을/를')} 받았습니다.` : '재료가 모자랍니다.'
            ),
          { disabled: !can, art: itemArtUrl(item, `mat-${g}-${tier}`) }
        );
      }
    }
    button('조제대로 돌아간다', '약제사 앞으로', () => showBrew(town));
  }
  function showBrew(town, note = '') {
    game.location = `${town.name} · 잡화점 조제`;
    clear();
    $('#story-title').textContent = '약제사의 조제대';
    $('#location-kicker').textContent = `${town.name} · 잡화점 조제 · 보유 은화 ${game.gold}닢`;
    log(
      `약제사 ${josa(npcFor(town, 5), '이/가')} 절구를 두드리며 말합니다. “약초와 전리품, 그리고 은화 ${BREW_FEE}닢을 가져오시면 생명력 회복제나 마력 회복제로 조제해 드리죠. 회복제는 종류마다 10개까지만 보관할 수 있소.”`
    );
    if (note) log(note, 'system');
    for (const resultId of ['hpPotion', 'mpPotion']) {
      const item = DATA.items[resultId],
        recipe = brewRecipe(resultId),
        status = recipeStatus(recipe),
        missing = status.filter(n => !n.ok),
        have = ownedCount(resultId),
        full = have >= 10,
        affordable = game.gold >= recipe.fee,
        ready = !full && !missing.length && affordable;
      const reason = full
        ? '보관 한도 10개 도달'
        : missing.length
          ? '부족: ' + missing.map(n => `${n.name} ${n.count - n.have}개`).join(', ')
          : affordable
            ? ''
            : `은화 부족(필요 ${recipe.fee}닢)`;
      button(
        `${item.name} 조제`,
        `필요 재료: ${recipeText(recipe)} · 은화 ${recipe.fee}닢 · 보유 ${have}/10${ready ? '' : ' · ' + reason}`,
        () => {
          if (ownedCount(resultId) >= 10) return showBrew(town, '회복제는 종류마다 최대 10개까지 보관할 수 있습니다.');
          if (game.gold < recipe.fee) return showBrew(town, '은화가 모자랍니다.');
          const lack = recipeStatus(recipe).filter(n => !n.ok);
          if (lack.length)
            return showBrew(
              town,
              `조제 재료가 부족합니다: ${lack.map(n => `${n.name} ${n.have}/${n.count}`).join(', ')}`
            );
          if (!spendRecipe(recipe)) return showBrew(town, '조제에 실패했습니다.');
          game.gold -= recipe.fee;
          addItem(resultId);
          render();
          showBrew(
            town,
            `${item.name} 1개를 조제했습니다. ${status.map(n => `${n.name} ${n.count}개`).join(', ')}와 은화 ${recipe.fee}닢을 썼습니다.`
          );
        },
        { disabled: !ready, art: itemArtUrl(item, resultId), ...lightningOpts(item) }
      );
    }
    button('재료를 맞바꾼다', '같은 등급 재료 3개 → 원하는 무리의 재료 1개', () => showExchange(town));
    button('진열대로 돌아간다', '회복제와 재료를 다시 본다', () => showShop(town, '잡화점'));
    button('마을 선택지로 돌아간다', '여관·무기점·잡화점·광장 선택지 보기', () => showTown());
  }
  /* 0.5.20 — 상점 판매 목록 한 페이지 크기(2열 × 5행 = 10종). 페이지 바 한 줄이 더 늘어도 1280×720에서
   * 선택지 영역이 내부 스크롤·하단 독 겹침 없이 들어오도록 예전 12줄(6행) 대신 5행으로 잡았다. */
  const SHOP_SELL_PAGE_SIZE = 10;
  function lightningOpts(item) {
    /* 0.5.27 — 영웅(4)·전설(5) 이상 무기 줄에만 번개 캔버스를 단다(그 외 0). */
    const grade = typeof weaponLightningGrade === 'function' ? weaponLightningGrade(item) : 0;
    return grade ? { lightningGrade: grade, lightningFamily: weaponFamilyOf(item) } : {};
  }
  function shopArtOpts(item, id) {
    /* 0.5.23 — 상점 구매·판매 줄에도 모든 아이템(무기·방어구·회복제·전리품·잡화) 일러스트를 붙인다. */
    const art = itemArtUrl(item, id);
    return art ? { art, ...lightningOpts(item) } : {};
  }
  function showShop(town, shop, mode = 'buy', note = '', page = 1) {
    game.location = `${town.name} · ${shop}`;
    clear();
    $('#story-title').textContent = shop === '무기점' ? '모루와 별 무기점' : '길손의 보따리 잡화점';
    $('#location-kicker').textContent = `${town.name} · ${shop} · 보유 은화 ${game.gold}닢`;
    const seller = shop === '무기점' ? `대장장이 ${npcFor(town, 3)}` : `약제사 ${npcFor(town, 5)}`;
    log(
      `${josa(seller, '이/가')} ${mode === 'buy' ? '진열대의 물건을' : '가방의 물건을'} 살펴봅니다. ${shop === '무기점' ? '열일곱 가지 무기와 다섯 부위 방어구를 갖춘다.' : '생명력·마력 회복제와 모험 재료를 거래한다.'}`
    );
    if (note) log(note, 'system');
    // 0.5.24 — 막에 따른 상점 인사 1줄
    if (!note) {
      const shopLine = actAtmosphere(ensureCampaign(), 'shop', townOrder(town) + (shop === '무기점' ? 0 : 1));
      const own = shop === '무기점' ? '' : townVoice(town)?.givers?.herbalist;
      if (own || shopLine) log(`${seller}: “${own || shopLine}”`);
    }
    const biasNow = townTradeBias(town);
    if (!note) {
      const biasLine = [
        biasNow.weapon < 1 ? `무기점 시세 −${Math.round((1 - biasNow.weapon) * 100)}%` : biasNow.weapon > 1 ? `무기점 시세 +${Math.round((biasNow.weapon - 1) * 100)}%` : '',
        biasNow.goods < 1 ? `잡화 시세 −${Math.round((1 - biasNow.goods) * 100)}%` : biasNow.goods > 1 ? `잡화 시세 +${Math.round((biasNow.goods - 1) * 100)}%` : '',
        biasNow.sell > 1 ? `판매 시세 +${Math.round((biasNow.sell - 1) * 100)}%` : ''
      ].filter(Boolean);
      log(`${town.name} 시세 — ${biasLine.length ? biasLine.join(' · ') : '평시'}.`, 'system');
    }
    if (game.flags.trust && !note)
      log('마을 사람들과 쌓은 신뢰가 상인에게도 전해져, 물건을 조금 더 싸게 사고 조금 더 비싸게 팔 수 있습니다.', 'system');
    if (game.campaign?.townGoodwill && !note)
      log('수레를 도와준 상인의 사례 소문 덕에 이 마을 상점 구매가 5% 추가 우대입니다.', 'system');
    if (mode === 'buy') {
      const shelf = shop !== '무기점' ? '' : SHOP_SHELVES.some(x => x.id === page) ? page : 'today';
      if (shelf) shelfTabs(town, shop, shelf);
      if (shelf === 'today') {
        fineStock(town).forEach((f, i) => {
          const item = fineItem(f),
            cost = fineCost(f, town),
            early = game.level < (item.levelReq || 1);
          button(`★ ${item.name} · ${cost}닢`, `오늘의 명품 · ${item.gradeLabel} · ${[item.attack && `공격력 +${item.attack}`, item.magicPower && `마법 위력 +${item.magicPower}`, item.defense && `방어력 +${item.defense}`, item.hpBonus && `생명력 +${item.hpBonus}`].filter(Boolean).join(' · ')} · ${gearOptionsText(item)}${early ? ` · 레벨 ${item.levelReq}부터` : ''}`, () => {
            if (game.gold < cost) return log('은화가 부족합니다.', 'system');
            const id = newGearId();
            game.gold -= cost;
            registerCustomItem(id, { ...item, statBonus: { ...(item.statBonus || {}) }, bought: true });
            addItem(id);
            game.campaign.fineStock.items.splice(i, 1);
            window.autoSave?.();
            render();
            showShop(town, shop, 'buy', `${josa(item.name, '을/를')} ${cost}닢에 샀습니다.`);
          }, shopArtOpts(item, f.id));
        });
      }
      /* 첫 화면에는 무기·방어구를 두루 섞어 보여 준다. 고르는 자리는 마을마다 다르다. */
      const stock = storeItems(town, shop),
        villageAt = Math.max(0, townOrder(town)),
        weaponsHere = stock.filter(id => shelfOf(id) !== SHOP_SHELVES[4]),
        armorsHere = stock.filter(id => shelfOf(id) === SHOP_SHELVES[4]),
        onShelf =
          shelf === 'today'
            ? [0, 1, 2, 3].map(n => weaponsHere[(villageAt * 5 + n * 9) % weaponsHere.length]).concat([0, 1].map(n => armorsHere[(villageAt * 3 + n * 5) % armorsHere.length]))
            : shelf
              ? stock.filter(id => shelfOf(id)?.id === shelf)
              : stock;
      for (const id of onShelf) {
        const item = DATA.items[id],
          cost = buyCost(item, town, shop);
        button(`${item.name} · ${cost}닢`, inventoryEffect(item), () => {
          if (game.gold < cost) {
            log('은화가 부족합니다.', 'system');
            return;
          }
          /* 0.5.19(#2362) 버그 수정 — 물약 보관 한도(10개)가 꽉 찼는데 은화만 빠져나가던 문제.
           * addItem이 한도 초과로 거절하기 전에 미리 막는다. */
          if (item.heal && ownedCount(id) >= 10) {
            log(`${josa(item.name, '은/는')} 최대 10개까지 보관할 수 있어 더는 살 수 없습니다.`, 'system');
            return;
          }
          game.gold -= cost;
          addItem(id);
          render();
          showShop(town, shop, 'buy', `${josa(item.name, '을/를')} ${cost}닢에 샀습니다.`, shelf || 1);
        }, shopArtOpts(item, id));
      }
      if (shop === '무기점' && shelf === 'today')
        button('자리 단련 · 은화로 장비 자리를 강하게', `단련 상한 ${trainCap()}단계 · 무기를 바꿔도 단련은 남는다`, () => showTraining(town));
      if (shelf === 'today')
        button('대장장이 세공 · 등급 승급', '부위에 맞는 전리품과 은화로 장비를 한 등급씩 올린다', () =>
          showForge(town)
        );
      else if (!shelf)
        button('약제사에게 회복제 조제를 부탁한다', '약초·전리품·은화로 생명력 회복제(생명력 25%)·마력 회복제(마력 25%)를 만든다', () =>
          showBrew(town)
        );
      /* 0.9.10 — 강 지방 마을 잡화점: 나루터 정보상·교역소가 팔던 특산품 조달·원정 보급품·한정 재료 거래 */
      if (shop === '잡화점' && isFerryTown(town)) offerFerryGoods(town, note);
      button('가진 물건을 판매한다', '장비·물약·재료를 상점에 판다', () => showShop(town, shop, 'sell'));
    } else {
      const sellable = game.inventory.filter(stack => {
        const item = DATA.items[stack.id] || stack;
        return !['퀘스트', '이야기'].includes(item.group) && !item.slot?.startsWith('quest');
      });
      if (!sellable.length) log('팔 수 있는 장비나 물품이 없습니다.');
      /* 0.5.20 — 판매 목록 페이지네이션.
       * 예전에는 sellable.slice(0, 12)로 뒤쪽 물건이 아예 목록에 나오지 않았다. 이제 12개씩 페이지로 나누고,
       * 페이지 번호가 범위를 벗어나면(예: 마지막 페이지의 물건을 다 팔아 페이지가 비면) 안쪽으로 갉아 맞춘다. */
      const sellPageCount = Math.max(1, Math.ceil(sellable.length / SHOP_SELL_PAGE_SIZE));
      const sellPage = Math.min(Math.max(1, Math.floor(Number(page) || 1)), sellPageCount);
      const pageStart = (sellPage - 1) * SHOP_SELL_PAGE_SIZE;
      const pageItems = sellable.slice(pageStart, pageStart + SHOP_SELL_PAGE_SIZE);
      for (const stack of pageItems) {
        const item = DATA.items[stack.id] || stack,
          cost = sellValue(item, town);
        button(`${item.name} · 한 개 ${cost}닢 (보유 ${stack.count})`, inventoryEffect(item), () => {
          removeInventoryItem(stack.id);
          game.gold += cost;
          render();
          /* 판매 뒤 같은 페이지를 다시 그린다. 이 페이지가 비면 안쪽으로 맞춰져 이전 페이지로 자동 이동한다. */
          showShop(town, shop, 'sell', `${item.name} 한 개를 ${cost}닢에 팔았습니다.`, sellPage);
        }, shopArtOpts(item, stack.id));
      }
      if (sellPageCount > 1) {
        const pager = el('div', 'shop-pager');
        pager.setAttribute('role', 'navigation');
        pager.setAttribute('aria-label', `판매 목록 페이지 (${sellPage} / ${sellPageCount})`);
        pager.append(
          el(
            'span',
            'shop-pager-info',
            `${sellPage} / ${sellPageCount} 페이지 · ${sellable.length}종 중 ${pageStart + 1}~${pageStart + pageItems.length}번째`
          )
        );
        const pageBtn = (label, target, opts = {}) => {
          const b = el(
            'button',
            'shop-pager-btn' + (opts.current ? ' is-current' : '') + (opts.disabled ? ' is-disabled' : ''),
            label
          );
          b.type = 'button';
          if (opts.aria) b.setAttribute('aria-label', opts.aria);
          if (opts.current) b.setAttribute('aria-current', 'page');
          if (opts.disabled) {
            b.disabled = true;
            b.setAttribute('aria-disabled', 'true');
          } else
            b.onclick = () => {
              /* 숫자키 선택지(1~9)는 .story-choice-line만 고르므로 이 페이지 버튼은 번호를 쓰지 않는다. */
              showShop(town, shop, 'sell', '', target);
            };
          return b;
        };
        pager.append(pageBtn('‹ 이전', sellPage - 1, { disabled: sellPage <= 1, aria: '이전 페이지' }));
        for (let p = 1; p <= sellPageCount; p++)
          pager.append(pageBtn(String(p), p, { current: p === sellPage, aria: `${p} 페이지` }));
        pager.append(pageBtn('다음 ›', sellPage + 1, { disabled: sellPage >= sellPageCount, aria: '다음 페이지' }));
        $('#story-choices').append(pager);
      }
      button('물건을 산다', '상점 진열대로 돌아간다', () => showShop(town, shop, 'buy'));
    }
    button('마을 선택지로 돌아간다', '여관·무기점·잡화점·광장 선택지 보기', () => showTown());
  }
  // 0.5.28 — 필드 권장 레벨: 현재 마을 레벨 → 다음 마을 레벨 사이를 필드 단계에 따라 선형 보간한다.
  //   마지막 필드를 지나면 도착 마을 레벨과 정확히 같아져, 지도 툴팁(village.level)과 필드 레벨이 100% 일치한다.
  function fieldLevel(c, stage = c.fieldStep) {
    const idx = legIndexNow(c),
      destIdx = Math.min(W.villages.length - 1, idx + 1);
    return W.routeFieldLevel(idx, destIdx, stage, c.fieldTarget || W.FIELDS_PER_LEG);
  }
  function nextRegion(c, stage = c.fieldStep) {
    // 0.5.29 — 고정 길목: 현재 마을 구간(15구간×5곳)의 해당 단계 길목을 그대로 쓴다.
    const idx = legIndexNow(c),
      fields = W.routeLegFields?.(idx) || [],
      st = Math.max(0, Math.min(Math.max(0, fields.length - 1), Math.round(Number(stage) || 0))),
      fixed = fields[st],
      level = fieldLevel(c, stage),
      spawnAll = spawnableMonsterIds(level),
      local = fixed ? filterSpawnableMonsters(fixed.monsters || [], level) : [],
      monsters = local.length >= 2 ? local : spawnAll.slice(0, 8);
    const selected = fixed
      ? { ...fixed, monsters }
      : {
          id: 'road-' + c.kingdom + '-' + stage,
          name: '왕도 옛길',
          terrain: '길',
          terrainClass: 'road',
          kingdom: c.kingdom,
          kingdomName: W.kingdoms.find(k => k.id === c.kingdom)?.name,
          biome: '평원',
          level,
          monsters
        };
    return {
      ...selected,
      level,
      monsters: selected.monsters?.length ? selected.monsters : spawnAll.slice(0, 8)
    };
  }
  // 0.5.29 — 고정 길목 이름: 현재 마을 구간에서 지금 걸을 길목 하나를 그대로 돌려준다.
  function takePlace(c) {
    const idx = legIndexNow(c),
      fields = W.routeLegFields?.(idx) || [],
      st = Math.max(0, Math.min(Math.max(0, fields.length - 1), Math.round(Number(c.fieldStep) || 0))),
      f = fields[st];
    if (!f) return { name: '왕도 옛길', terrain: '길', terrainClass: 'road' };
    return { name: f.name, terrain: f.terrain, terrainClass: f.terrainClass };
  }
  // 지방마다 360개의 고유 지명이 있고, 한 번 지나친 이름은 같은 여정에서 다시 나오지 않는다.
  /* 0.5.28 — 두 갈래 길 제거: 스텝마다 명확한 단일 전진.
   *   nextField(c)는 지금 걸을 한 곳(지명 + 지형 + 지역)만 돌려준다.
   *   continueJourney(note)는 그 길로 바로 들어서고, 마지막 필드를 마쳤으면 다음 마을에 닿는다. */
  function nextField(c = ensureCampaign()) {
    const place = takePlace(c),
      region = nextRegion(c),
      level = fieldLevel(c);
    return {
      id: 'path',
      name: place.name,
      baseName: place.name,
      terrain: place.terrain,
      terrainClass: place.terrainClass,
      region: { ...region, level }
    };
  }
  function previewNextField(c = ensureCampaign()) {
    const region = nextRegion(c),
      level = fieldLevel(c);
    return { id: 'path', name: region.name, terrain: region.terrain || '길', terrainClass: region.terrainClass || '', region: { ...region, level } };
  }
  function arriveTown(dest) {
    const c = ensureCampaign();
    c.currentTown = dest;
    c.legDest = null;
    c.kingdom = dest.kingdom;
    c.kingdomIndex = W.kingdoms.findIndex(k => k.id === dest.kingdom);
    c.townIndex = dest.routeIndex;
    c.fieldStep = 0;
    c.fieldTarget = randomFieldCount(dest.routeIndex);
    c.rumor = null;
    c.currentField = null;
    c.currentRegion = null;
    c.dungeon = null;
    rollTownMood(c); // 0.5.36 — 마을에 들어설 때 그날의 사정을 뽑는다
    const arrivalGoodwill = consumeTravelGoodwill(c);
    showTown(`${arrivalGoodwill ? arrivalGoodwill + ' ' : ''}${dest.name}에 도착했습니다.`);
  }
  function continueJourney(note = '') {
    const c = ensureCampaign(),
      dest = getLegDestinations(c);
    if (!dest) {
      completeKingdom(W.kingdoms.find(k => k.id === c.kingdom));
      return;
    }
    if (c.fieldStep >= (c.fieldTarget || W.FIELDS_PER_LEG)) {
      arriveTown(dest);
      return;
    }
    /* 0.5.29 — 저장은 마을에 들어설 때만 조용히 자동 저장한다(길 위 임시 저장 없음). */
    if (note) log(note, 'system');
    enterField(nextField(c));
  }
  const routeOptions = () => [previewNextField()];
  const showFork = continueJourney; // 옛 이름 호환(자동 점검 도구)
  function rumorFor(o) {
    const list = o.region.monsters.map(id => W.monsters[id]).filter(Boolean);
    const mon = list[Math.floor(Math.random() * list.length)] || Object.values(W.monsters)[0];
    const itemId = mon.drops.find(id => DATA.items[id]?.slot) || mon.drops[0];
    return {
      fieldStep: ensureCampaign().fieldStep,
      branch: o.id,
      fieldName: o.name,
      monsterId: Object.keys(W.monsters).find(id => W.monsters[id] === mon),
      monster: mon.name,
      itemId,
      item: DATA.items[itemId]?.name || itemId
    };
  }
  // ===== 세계관 복선 =====
  // 광장과 필드에 세계관의 전조를 드문드문 흘려, 성소 사건과 최종 결전의 단서가 미리 보이게 한다.
  // 밸런스에 영향은 없고 서사·분위기 문구만 더한다.
  const WORLD_OMENS = [
    '광장 어귀의 전령이 소리칩니다. “태초의 산 정상, ‘신들의 무덤’ 용암 속에서 ‘잿빛 심장’이 고동친다는 소문이오! 오크와 놀, 오우거와 트롤이 잇달아 남쪽으로 내려오고 있소.”',
    '늙은 이야기꾼이 수군거립니다. “천 년 전 ‘만물의 현자’ 에하드가 마안으로 드래곤을 잠재웠다지. 그 마안은 사라진 전승 마법사들만이 지녔던 제3의 눈이라더군. 아무도 그 얼굴을 실제로 본 적은 없어.”',
    '성벽의 순찰대가 경계를 늦추지 않습니다. “가고일과 골렘이 눈에 띄게 늘었어. 누군가 금지된 전승 술식의 파편을 훔쳐 구성체들에게 ‘깨어 있는 눈’을 심은 모양이야.”',
    '사제가 오래된 부조 앞에서 말합니다. “500년 전 세 지방은 에하드의 흔적 — 마안의 유물을 두고 서로 배신했다고 오해했지. 그 오해가 아직 우리 사이에 남아 있소.”',
    '대장장이가 불을 고르며 중얼거립니다. “돌심장 성도 아래 ‘용화염 문’은 오직 드래곤의 화염만이 녹인다고 전해지지. 요즘 가고일들이 그 문을 노리고 있다는 소문이 돌고 있어.”',
    '길손이 낮은 목소리로 전합니다. “옛 왕도 드라고니아가 페르소스로 이름을 바꾼 뒤, 타락한 왕 모데우스가 드래곤의 알을 훔쳐 ‘신들의 무덤’에 던졌다더군. 그 알이 ‘잿빛 심장’이 되어 돌아오고 있다는 얘기가 있어.”',
    '음유시인이 지나가는 아이들에게 노래를 가르칩니다. “최초의 인간 칼루소스 핸드릭은 신의 축복으로 213년을 살았고, 어린 드래곤 펠쿠노스를 길들여 왕도 드라고니아를 세웠다네. 그가 눈을 감자 펠쿠노스는 하늘로 사라졌고.”',
    '늙은 서기가 두루마리를 고쳐 쥡니다. “드라고니아 — 페르소스 — 세이룬 왕도라. 칼루소스의 후손들이 ‘드래곤의 그늘’을 거두고 페르소스로 고쳤고, 모데우스의 화염으로 왕도가 폐허가 된 뒤 대파괴를 지나 다시 세워진 땅이 지금의 왕도라네.”',
    '왕실 연대기를 옮겨 적던 서생이 입을 다물지 못합니다. “세이룬의 <붉은 밤의 장>에는 500년 전 은잎의 사냥꾼들과 돌숨의 광부들이 유물을 먼저 실어 갔다고 적혀 있소. 그런데 숲의 노래는 또 다르게 부른다니.”',
    '숲에서 온 순례자가 낮게 노래합니다. “은잎의 <잃어버린 뿌리의 노래>는 500년 전 인간의 국왕이 유물을 자기 왕도로 옮기려 했고 돌숨의 망치가 먼저 들렸다고 부르지요. 그래도 마지막 구절은 같아요 — 그 밤 유물은 어느 왕국의 손에도 남지 않았다고요.”',
    '광부가 흙묻은 손을 털며 말합니다. “드워프의 <닫힌 문의 맹세>를 들어 봤소? 500년 전 인간과 요정이 유물을 미끼로 우리를 다시 땅속에 가두려 했다고 적혀 있지. 인간은 우리가 먼저 손댔다 하고, 요정은 인간이 그랬다 하고, 우리는 둘 다 그랬다 하니.”',
    '수도사가 손목의 고리를 내려다보듯 중얼거립니다. “500년 전 ‘붉은 밤’에 마지막 에하드가 유물을 세 조각으로 나누어 숨기고 자취를 감췄다지. 그 뒤로 새 에하드가 나오지 않았어. 그런데 올해 843년, 재의 별이 다시 타올랐다.”',
    '사냥꾼이 괴물의 소지품을 보여 줍니다. “동굴에서 주운 명령서인데, 사람 필체를 흉내 냈지만 획이 발톱으로 그은 듯하오. 가고일과 골렘을 깨워 용화염 문으로 몰고 있었소.”',
    '밤 순찰자가 성벽 아래에서 목소리를 낮춥니다. “문 너머의 ‘문지기’ 나르벨을 아시오? 500년 전 세 지방 사이에 ‘거울의 속삭임’을 걸었다는 마족이오. 500년 전이나 지금이나, 녀석이 노리는 건 봉인이 아니라 문 그 자체라더군.”',
    '역사가가 서가에서 시선을 떼지 못한 채 말합니다. “세이룬력 343년 ‘검은 조수’ 때 세 지방이 처음으로 힘을 합쳐 신들의 무덤 앞에서 대악을 막아 냈소. 그 승리의 증표가 마안의 유물이었지. 그런데 봉인 전야에 모두가 서로를 의심하기 시작했소.”',
    // 0.5.24 — 막 진행에 맞춰 돌아가는 세계 사건 전조(경계령 · 붉은 밤 · 봉인의 균열)
    '전령이 마을 경계석에 새 왕명을 붙입니다. “은잎의 숲길과 돌숨의 산길에 왕국 경계령이 내렸소! 밤 사이 괴물들이 국경을 넘어 남하하고 있소.”',
    '마을의 종지기가 밤하늘을 가리킵니다. “저 붉은 별의 궤적을 보시오. 500년 전 ‘붉은 밤’의 전조와 똑같다고 늙은이들이 수군거리더군요.”',
    '성문 파수꾼이 성벽의 금 간 봉인석을 가리킵니다. “봉인의 균열이 눈으로 보이기 시작했소. 신들의 무덤 쪽에서 잿빛 심장의 고동이 세어 나온다는 소리가 들려요.”',
    '성직자가 무너진 제단 앞에서 기도합니다. “문지기는 잠들지 않는다고 했지요. 그 수하들이 이제 동굴이든 왕릉이든 어디에나 나타나고 있어요.”'
  ];
  /* ===== 0.5.24 — 막·레벨 연동 세계 사건(World Events) =====
   * 1막 변경지 → 2막 왕국 경계령 → 3막 붉은 밤의 전조 → 4막 봉인의 균열.
   * 막이 올라가면 마을 분위기(town) · 광장·월드 이벤트(omens) · 상점 인사(shop) · 여관 인사(inn) · 소문(ACT_RUMOR_TEMPLATES)이 바뀐다. */
  const ACT_WORLD_EVENTS = {
    1: {
      title: '제1막 · 잿빛 변경지',
      slogan: '변경지의 길에 불안한 기운이 맴돕니다.',
      town: [
        '변경지의 아침은 안개가 짙습니다. 마을 입구의 경계초가 흔들리고, 사냥꾼들이 밤새 들개와 고블린 흔적을 쫓았습니다.',
        '마을 사람들이 길가에 나와 다음 마을로 가는 길을 살핍니다. 누군가 국경 돌탑에 새 부적을 걸어 두었습니다.'
      ],
      omens: [
        '광장 어귀의 경계초에 바람이 붙어 있습니다. “변경지 너머 길목에 괴물 떼가 풀렸소. 사냥꾼들이 밤새 횃불을 들고 다녔지요.”',
        '마을의 파수꾼이 길가에 표식을 새깁니다. “이 길을 지나려면 변경지의 풍습대로 발자국을 남겨야 하오. 괴물도 여행자도 같은 길을 쓰니까.”',
        '변경지의 장날이 열렸습니다. 상인들이 말채찍을 끌며 “고블린과 들개 소식은 값이 나가오. 소문 한 줄에 은화 한 닢이지.”라고 웃습니다.'
      ],
      shop: [
        '변경지 길이라 물건이 자주 바뀝니다. 필요한 게 있으면 오늘 챙기시오.',
        '요즘 배달이 뜸하군요. 길목에 괴물이 늘어서 사입도 쉽지 않습니다.',
        '초행이면 열쇠보다 붕대를 먼저 사시오. 변경지에서는 상처가 곧 돈입니다.'
      ],
      inn: [
        '변경지의 밤은 길지요. 난로 자리를 비워 두었습니다.',
        '요즘 길손들은 밤이 오기 전에 여관에 들어옵니다. 듣는 이야기라도 있으면 나눠 주세요.'
      ]
    },
    2: {
      title: '제2막 · 숲과 늪의 경계',
      slogan: '왕국 경계령이 내려진 국경의 숲과 늪을 지납니다.',
      town: [
        '국경의 종탑에서 경계령이 울립니다. 마을 성문에는 은잎과 돌숨의 문장이 나란히 걸리고, 순찰대가 밤마다 숲과 늪을 돕니다.',
        '장터마다 국경을 넘으려는 피난민 소문이 돕니다. 늪 안개 속에서 이름 모를 괴물들이 내려와 길을 막았다 합니다.'
      ],
      omens: [
        '왕국 경계령이 마을 광장에도 붙었습니다. “숲과 늪을 지나는 길손은 어두워지기 전에 마을로 돌아오시오. 국경 너머에서 괴물들이 내려오고 있소.”',
        '국경 순찰대가 마른 횃불을 고치며 말합니다. “늘과 안개 속에서 등불이 스며드는 걸 보았어. 이길 텐데도 자꾸 같은 자리를 맴돌더군.”',
        '마을 사제가 국경의 길손을 위해 기도를 올립니다. “숲의 뿌리와 늪의 물길이 모두 같은 곳으로 향하고 있소. 이번에는 바르게 길을 잡으시오.”'
      ],
      shop: [
        '국경 경계령이 내려서 물건을 더 실어 왔습니다. 늪길 간다면 준비를 아끼지 마시오.',
        '숲길 상인들의 발걸음이 요즘 부쩍 바빠졌어요. 다들 경계령 때문에 챙기는 물건이 다르더군요.',
        '늪 안개에서 돌아온 손님이 많습니다. 해독초와 붕대를 같이 챙기면 좋지요.'
      ],
      inn: [
        '경계령이 내려 밤마다 순찰대가 들리곤 하지요. 난로 불에 얼굴을 녹이고 가세요.',
        '숲과 늪을 지나온 손님은 잠이 얕아요. 문단속은 저희가 하니 푹 쉬어 가세요.'
      ]
    },
    3: {
      title: '제3막 · 유적과 왕릉',
      slogan: '붉은 밤의 전조가 하늘과 유적에 드리웁니다.',
      town: [
        '밤하늘의 별 하나가 붉게 타오릅니다. 마을 사람들이 500년 전 ‘붉은 밤’의 전조라 수군거리고, 승려들이 오래된 유적의 봉인을 살핍니다.',
        '유적과 왕릉 쪽에서 낮에도 한기가 흘러옵니다. 마을 어귀에 봉인 부적이 걸리고, 아이들은 붉은 별을 보며 노래를 부릅니다.'
      ],
      omens: [
        '늙은 사제가 붉은 별을 올려다봅니다. “붉은 밤의 전조라지요. 500년 전 이 밤에도 유적과 왕릉의 봉인이 안쪽에서부터 녹슬고 있었소.”',
        '유적을 살피던 학자가 흙먼지를 털며 말합니다. “왕릉 비문에 ‘붉은 밤이 다시 오면’이라는 문장이 있소. 지금 이대로 걷힐 일은 없게 해야 하지요.”',
        '마을 광장의 종지기가 붉은 달을 바라봅니다. “오늘은 밤을 밝혀 두시오. 유적에서 녹슨 쇠 냄새가 바람에 실려 온다는 말이 있소.”'
      ],
      shop: [
        '붉은 밤의 전조라던가요. 유적에 들어갈 거면 성수를 묻힌 방패를 챙기시오.',
        '밤마다 붉은 별이 커져서 손님들의 안색이 좋지 않군요. 회복제를 조금 더 챙겨 드릴까요?',
        '유적에서 돌아온 사냥꾼들이 등불을 사 갑니다. 이 시기에는 밝은 빛이 곧 생명이지요.'
      ],
      inn: [
        '붉은 별이 뜨는 밤에는 모두들 일찍 방에 듭니다. 창문을 잘 잠그고 쉬세요.',
        '오늘 밤은 유난히 바람이 흡사하지요. 난로 곁에서 한숨 돌리다 가세요.'
      ]
    },
    4: {
      title: '제4막 · 용화염 문과 신들의 무덤',
      slogan: '봉인의 균열이 열리며 잿빛 심장의 고동이 마을까지 울립니다.',
      town: [
        '하늘의 붉은 빛이 낮에도 걷히지 않습니다. 마을 성벽의 봉인석에 금이 가고, 사람들은 신들의 무덤 쪽에서 잿빛 심장의 고동이 들린다고 말합니다.',
        '용화염 문 너머에서 잿빛 연기가 피어오릅니다. 마을 광장에는 세 지방의 사절과 사냥꾼들이 모여 마지막 원정을 준비하고 있습니다.'
      ],
      omens: [
        '성벽의 봉인석이 갈라집니다. “봉인의 균열이 마을 앞까지 번졌소. 신들의 무덤의 잿빛 심장을 잠재우지 못하면 이 길에도 내일은 없소.”',
        '세 지방의 사절이 지도를 펼칩니다. “용화염 문과 신들의 무덤으로 가는 길이 열렸소. 모데우스의 잔영과 문지기 나르벨이 마지막을 기다린다 하오.”',
        '마을의 노파가 길손의 손을 잡습니다. “재의 별이 처음 떴을 때 네가 태어났지요. 이번에는 에하드가 끊어 버린 계승을 다시 잇소서.”'
      ],
      shop: [
        '봉인의 균열이 시작됐어요. 마지막 원정이라면 가진 은화를 아끼지 마시오.',
        '용화염 문 쪽은 열기가 걷잡을 수 없지요. 화염을 막는 장비와 회복제를 더 챙겨 두었습니다.',
        '잿빛 심장의 고동이 들려 오는 밤에는 상점 못을 닫지 않지요. 마지막 길에 필요한 것을 말씀만 하시오.'
      ],
      inn: [
        '봉인이 갈라지면서 밤이 유난히 짧게 느껴집니다. 그래도 잠은 쉬어야 마지막 길을 걷지요.',
        '문지기 나르벨이 기다리는 왕도 지하로 가는 길이오? 그럼 오늘 밤이 마지막이라 생각하고 푹 쉬어 가세요.'
      ]
    }
  };
  const ACT_RUMOR_TEMPLATES = {
    1: [
      a => `${a.who}: “변경지의 길은 밤이 무섭지요. ${a.place} 쪽에 ${josa(a.monster, '이/가')} 자리를 틀었다는 소문이오. ${josa(a.item, '을/를')} 끌고 다닌다더군요.”`,
      a => `${a.who}: “경계초가 흔들리면 변경지에 새 괴물이 왔다는 뜻이지요. ${a.place}에서 ${a.monster} 목격담이 벌써 몇 건이고요.”`
    ],
    2: [
      a => `${a.who}: “왕국 경계령 때문에 숲길 순찰대가 밤마다 돕니다. ${a.place}에서 ${josa(a.monster, '이/가')} 국경을 넘었다고 하오.”`,
      a => `${a.who}: “국경 너머 늪과 숲에서 ${josa(a.monster, '이/가')} 내려와 ${josa(a.place, '을/를')} 막았다더군요. ${josa(a.item, '이/가')} 함께 있었다니 조심하시오.”`
    ],
    3: [
      a => `${a.who}: “붉은 밤의 전조라지요. 유적의 봉인이 녹슬면서 ${a.place}의 ${josa(a.monster, '이/가')} 깨어났다는 소문이오.”`,
      a => `${a.who}: “붉은 별이 뜬 뒤로 왕릉과 유적이 소란하오. ${a.place}의 ${josa(a.monster, '이/가')} ${josa(a.item, '을/를')} 지녔다는 얘기가 있어요.”`
    ],
    4: [
      a => `${a.who}: “봉인의 균열이 열렸소. ${a.place}에서 ${josa(a.monster, '이/가')} 나타났다니, 용화염 문을 노리는 무리일지도 모르지.”`,
      a => `${a.who}: “신들의 무덤의 잿빛 심장이 울리면 괴물들도 함께 설친다더군요. ${a.place}의 ${a.monster}, ${a.item} 부분은 그대로 두시오.”`
    ]
  };
  function actEvent(c = ensureCampaign()) {
    return ACT_WORLD_EVENTS[actForStory(c).id] || ACT_WORLD_EVENTS[1];
  }
  function actAtmosphere(c, kind, seed = 0) {
    const list = actEvent(c)[kind] || [];
    return list.length ? list[Math.abs(Math.floor(seed)) % list.length] : '';
  }
  // ===== 마을별 소문·의뢰 문구 템플릿 =====
  // 같은 소문·의뢰라도 왕국과 마을에 따라 화자와 말투가 달라지도록 번갈아 쓴다.
  const RUMOR_TEMPLATES = {
    river: [
      a => `${a.who}: “${a.place} 쪽 강바람에 ${a.monster} 냄새가 섞여 있소. 놈은 ${josa(a.item, '을/를')} 지녔다더군.”`,
      a => `${a.who}: “뱃사공들이 ${a.place}에서 ${a.monster} 목격담을 전해 왔어요. ${josa(a.item, '이/가')} 그 근처에 있다고 합니다.”`,
      a => `${a.who}: “${a.town} 공고판에도 붙었지요 — ${a.place}의 ${a.monster}, 그리고 ${a.item}. 조심해서 다녀오시오.”`,
      a => `${a.who}: “강물이 부니 ${a.place}의 ${josa(a.monster, '이/가')} 더 가까이 내려왔소. ${josa(a.item, '을/를')} 노린다는 얘기도 있고.”`
    ],
    leaf: [
      a => `${a.who}: “달빛이 기울면 ${a.place}에서 ${josa(a.monster, '이/가')} 나온답니다. 숲이 ${josa(a.item, '을/를')} 품고 있다고 말하더군요.”`,
      a => `${a.who}: “이끼 냄새가 짙어진 곳 — ${a.place} 말이에요. 거기 ${josa(a.monster, '이/가')} 자리를 잡았고 ${a.item} 흔적이 남아 있어요.”`,
      a => `${a.who}: “${a.town}의 오래된 노래에도 나오는 곳이지요, ${a.place}. 그곳의 ${josa(a.monster, '이/가')} ${josa(a.item, '을/를')} 지녔다고 해요.”`,
      a => `${a.who}: “숲길을 걷다 ${a.place}에서 ${josa(a.monster, '을/를')} 보았어요. 발밑에는 ${josa(a.item, '이/가')} 떨어져 있었고요.”`
    ],
    stone: [
      a => `${a.who}: “화덕 냄새가 나는 길 — ${a.place} 말이오. ${josa(a.monster, '이/가')} 자리를 틀었고 ${josa(a.item, '을/를')} 끌고 다닌다더군.”`,
      a => `${a.who}: “광부들이 ${a.place}에서 ${a.monster}에게 쫓겨 돌아왔소. 녀석이 지닌 건 ${josa(a.item, '이라/라')} 하오.”`,
      a => `${a.who}: “${a.town}의 두꺼운 돌벽도 소문까지는 막지 못하는군. ${a.place}의 ${a.monster}, ${a.item} — 들어 봤겠지.”`,
      a => `${a.who}: “산길 ${a.place} 쪽에서 ${a.monster}의 발자국이 발견됐소. ${josa(a.item, '을/를')} 묻어 두었을지도 모르지.”`
    ],
    common: [
      a => `${a.who}: “${a.place}에서 ${josa(a.monster, '이/가')} 나타났소. 놈은 ${josa(a.item, '을/를')} 지녔다고 하니 조심하시오.”`,
      a => `${a.who}: “${a.town}에 들어오는 길손들이 ${a.place}의 ${a.monster} 이야기를 해 주더군요. ${josa(a.item, '이/가')} 함께 있다니 한번 살펴보세요.”`,
      a => `${a.who}: “소문이라면 ${a.place}의 ${josa(a.monster, '이/가')} 최근이지요. ${josa(a.item, '을/를')} 찾는 이들이 벌써 몇 명이라오.”`
    ]
  };
  const townOrder = town => Math.max(0, W.villages.findIndex(v => v.id === town.id));
  /* 0.5.43 — 마을 고유의 목소리. 촌장(0)과 떠돌이 상인(2)은 그 마을만의 소문을, 파수꾼(1)은 지방·막 공용 소문을 전한다. */
  const townVoice = town => (W.TOWN_VOICES || [])[townOrder(town)] || null;
  const fillVoice = (text, values) =>
    text.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, key, pair) =>
      pair ? josa(values[key] || '', pair) : values[key] || ''
    );
  function giverLine(town, def) {
    return townVoice(town)?.givers?.[def.role] || def.line;
  }
  function rumorLine(kingdom, town, who, o, rumor, variant = 0) {
    const own = variant % 2 === 0 ? townVoice(town)?.rumors?.[variant / 2] : null;
    if (own)
      return `${who}: “${fillVoice(own, { place: o.name, monster: rumor.monster, item: rumor.item })}”`;
    const c = ensureCampaign(),
      actId = actForStory(c).id,
      baseList = RUMOR_TEMPLATES[kingdom] || RUMOR_TEMPLATES.common,
      list = [...baseList, ...(ACT_RUMOR_TEMPLATES[actId] || [])],
      index = (townOrder(town) + variant + Math.floor(storyLevel(c) / 4)) % list.length;
    return list[index]({
      who,
      town: town.name,
      place: o.name,
      monster: rumor.monster,
      item: rumor.item
    });
  }
  /* ===== 사람에게 받고 사람에게 보고하는 의뢰 =====
   * 마을마다 세 사람이 저마다 다른 일을 맡긴다 — 경비대장(사냥·토벌), 대장장이(납품), 서기(탐굴·던전 우두머리).
   * 전에는 다섯 사람과 공고판 납품이 같은 일을 이름만 바꿔 되풀이했다. 겹치는 것은 합치고,
   * 남은 의뢰에는 까닭과 뒷이야기를 붙였다. 한 마을의 일을 세 번 해내면 그 마을의 은인이 된다. */
  const QUEST_LIMIT = 3;
  /* 마을의 의뢰인 — 직분마다 맡는 의뢰가 다르다. 이름은 마을 순번에서 정해져 늘 같은 사람이다. */
  const QUEST_GIVERS = [
    { role: 'guard', title: '경비대장', offset: 6, kinds: ['hunt', 'slay'], line: '길목이 시끄럽소. 사람 손이 모자라오.' },
    { role: 'smith', title: '대장장이', offset: 3, kinds: ['gather'], line: '모루에 올릴 것이 떨어졌소.' },
    { role: 'scribe', title: '서기', offset: 1, kinds: ['delve', 'lair'], line: '기록에 남길 일이 있습니다.' }
  ];
  /* 의뢰마다 붙는 사정(ask)과 끝낸 뒤의 이야기(thanks). {group}에는 무리 이름이 들어간다. */
  const QUEST_STORIES = {
    hunt: [
      { ask: '사흘 전 떠난 곡식 수레가 바퀴만 돌아왔소. {group} 짓이오. 다음 수레가 떠나기 전에 수를 줄여야 하오.', thanks: '이튿날 아침 수레 세 대가 나란히 성문을 나섰습니다. 마부들이 당신 쪽으로 모자를 들어 보입니다.' },
      { ask: '밤 순찰을 나간 둘이 말없이 갑옷을 벗고 떠났소. {group} 울음소리를 더는 못 듣겠다더군.', thanks: '떠났던 순찰병 하나가 돌아와 벗어 둔 투구를 다시 썼습니다.' },
      { ask: '아이들이 {group} 흉내를 내며 놀고 있소. 그만큼 가까이 왔다는 뜻이지.', thanks: '아이들의 놀이가 바뀌었습니다. 이제는 모두 당신 역할을 하겠다고 다툽니다.' },
      { ask: '우물길이 막힌 지 이레요. {group} 무리가 물가에 눌러앉았소. 물 없이는 성벽도 소용없소.', thanks: '저녁 무렵 물동이를 인 사람들이 줄을 지어 우물길을 올랐습니다.' }
    ],
    slay: [
      { ask: '잔챙이는 우리도 잡소. 문제는 뒤에서 부리는 놈이오. {group} 무리의 우두머리급을 쓰러뜨려 주시오.', thanks: '우두머리를 잃은 무리는 이틀 만에 흩어졌습니다. 경비대장이 처음으로 투구를 벗고 인사합니다.' },
      { ask: '경비병 넷이 덤볐다가 넷 다 업혀 왔소. {group} 무리에 유난히 큰 놈이 섞여 있소.', thanks: '업혀 왔던 넷이 침상에서 일어나 당신의 잔에 술을 채웁니다.' },
      { ask: '성벽에 발톱 자국이 났소. 사람 키보다 높은 데 말이오. {group} 무리에서도 흉포한 놈이 분명하오.', thanks: '경비대장은 발톱 자국 옆에 당신의 이름을 새겨 두었습니다.' }
    ],
    gather: [
      { ask: '사냥꾼 아들 녀석이 첫 검을 부탁했소. 헐값에 만들어 줄 생각인데, {group} 재료가 모자라는구려.', thanks: '소년은 제 키만 한 검을 안고 온 마을을 한 바퀴 돌았습니다.' },
      { ask: '성문 경첩이 내려앉기 직전이오. {group} 재료를 섞어 벼리면 십 년은 더 버틸 거요.', thanks: '그날 밤 성문은 소리 없이 닫혔습니다. 십 년 만의 일이라고 합니다.' },
      { ask: '죽은 스승의 마지막 도면을 찾았소. 만들려면 {group} 재료가 꼭 있어야 하오.', thanks: '대장장이는 완성한 것을 팔지 않고 스승의 모루 위에 올려 두었습니다.' },
      { ask: '약제사네 절구가 깨졌소. {group} 재료면 돌보다 단단한 걸 만들어 줄 수 있지.', thanks: '약 빻는 소리가 다시 골목을 채웠습니다. 약제사가 연고 한 통을 몰래 쥐여 줍니다.' }
    ],
    delve: [
      { ask: '땅속 비문의 탁본이 셋 가운데 하나만 돌아왔습니다. 뜨러 간 이도 함께요. 아래층까지 길을 열어 주십시오.', thanks: '서기는 탁본 셋을 나란히 펴고 밤새 불을 끄지 않았습니다. 500년 전 그 밤의 문장이 한 줄 더 이어졌습니다.' },
      { ask: '봉인이 무너진 순서를 알아야 합니다. 층마다 무엇이 깃들었는지 보고 와 주십시오.', thanks: '당신이 불러 준 말이 토씨 하나 바뀌지 않고 연대기에 올랐습니다.' },
      { ask: '지난달 도굴꾼 셋이 들어가 신발 한 짝만 나왔습니다. 기록을 닫으려면 끝을 알아야 합니다.', thanks: '서기는 도굴꾼들의 이름을 적고, 그 옆에 처음으로 마침표를 찍었습니다.' }
    ],
    lair: [
      { ask: '던전마다 주인이 있습니다. 주인이 있는 한 괴물은 다시 모입니다. 하나만이라도 이름에 줄을 긋고 싶습니다.', thanks: '서기는 당신이 보는 앞에서 이름 하나에 줄을 그었습니다. 손이 조금 떨렸습니다.' },
      { ask: '우두머리의 궤짝에 왕실의 인장이 찍혀 있었다는 말이 있습니다. 쓰러뜨리고 확인해 주십시오.', thanks: '인장은 진짜였습니다. 서기는 그 이야기를 아직 아무에게도 하지 말아 달라고 부탁합니다.' }
    ]
  };
  function questStory(q) {
    const list = QUEST_STORIES[q?.kind] || QUEST_STORIES.hunt,
      story = list[(Number(q?.serial) || 0) % list.length],
      group = matGroupName(q?.group);
    return { ask: story.ask.replaceAll('{group}', group), thanks: story.thanks };
  }
  /* ----- 마을의 은인 ----- */
  const TOWN_HONOR_NEED = 3;
  function townQuestCount(townId, c = ensureCampaign()) {
    return Object.entries(c.questsByGiver || {}).reduce(
      (n, [key, v]) => n + (key.startsWith(`${townId}:`) ? Number(v) || 0 : 0),
      0
    );
  }
  function townHonored(town, c = game.campaign) {
    return Boolean(town && c && townQuestCount(town.id, c) >= TOWN_HONOR_NEED);
  }
  function questGiver(town, role) {
    const def = QUEST_GIVERS.find(g => g.role === role) || QUEST_GIVERS[0];
    return { role: def.role, title: def.title, name: npcFor(town, def.offset), townId: town.id, townName: town.name };
  }
  function questGiversOf(town) {
    return QUEST_GIVERS.map(def => questGiver(town, def.role));
  }
  const QUEST_KIND_LABELS = { hunt: '사냥', gather: '납품', slay: '토벌', delve: '탐굴', lair: '우두머리' };
  function matGroupName(group) {
    return W.MATERIAL_GROUPS[group]?.name || '무리';
  }
  function matTierOf(level) {
    return (W.MATERIAL_TIERS.find(t => level <= t.maxLevel) || W.MATERIAL_TIERS[3]).tier;
  }
  /* 그 레벨대에 실제로 나오는 무리만 의뢰로 건다 — 잡을 수 없는 것을 시키지 않는다. */
  function huntableGroups(level) {
    const seen = new Set();
    for (const id of spawnableMonsterIds(level)) {
      const m = W.monsters[id],
        g = Object.keys(W.MATERIAL_GROUPS).find(k => W.MATERIAL_GROUPS[k].categories.includes(m.category));
      if (g) seen.add(g);
    }
    return [...seen];
  }
  function questReward(level, weight) {
    return {
      rewardGold: Math.round((20 + level * 6) * weight * currentTownMood().request),
      rewardXp: Math.round((14 + level * 5) * weight)
    };
  }
  /* 토벌 의뢰의 표적 — 무리 가운데 이름이 붙은 한 마리. 의뢰마다 늘 같은 놈이다(난수 소비 없음). */
  const MARK_EPITHETS = ['한쪽 귀가 찢긴', '붉은 갈기의', '성벽을 긁은', '화살 박힌', '이빨 부러진', '밤마다 우는', '우물가의', '세 번 살아 돌아간'];
  function questTargets(group, level) {
    const cats = W.MATERIAL_GROUPS[group]?.categories || [];
    return spawnableMonsterIds(level).filter(id => cats.includes(W.monsters[id].category));
  }
  function questMark(town, serial, group, level) {
    const pool = questTargets(group, level),
      n = serial * 7 + townOrder(town) * 3,
      base = pool[n % pool.length];
    return base ? { markBase: base, markName: `${MARK_EPITHETS[n % MARK_EPITHETS.length]} ${W.monsters[base].name}` } : {};
  }
  /* 표적은 원본보다 크고 세다. 맡은 의뢰에서 언제든 다시 지을 수 있어 세이브에는 이름만 남는다. */
  function markMonsterId(q) {
    const source = W.monsters[q.markBase];
    if (!source) return null;
    const id = `mark-${q.id}`;
    DATA.monsters[id] = {
      ...source,
      id,
      name: q.markName,
      hp: Math.ceil(source.hp * 1.6),
      attack: Math.ceil(source.attack * 1.15),
      xp: Math.ceil(source.xp * 1.8),
      gradeLabel: '정예',
      isBoss: false,
      questMark: q.id
    };
    return id;
  }
  /* 맡은 의뢰의 마을이 이 길의 어느 한쪽 끝이면 그 둘레로 친다. */
  function questNear(q, c = ensureCampaign()) {
    return [c.currentTown?.id, getLegDestinations(c)?.id].includes(q.giver?.townId);
  }
  /* 길목에 의뢰의 표적이나 그 무리가 나타나는가 — 의뢰한 마을 둘레에서는 자주, 먼 길에서는 드물게.
   * 이름난 표적은 그 마을 둘레 마지막 길목까지 못 만났으면 반드시 나타난다. */
  function questEncounter(c, level) {
    const last = (c.fieldStep || 0) >= (c.fieldTarget || W.FIELDS_PER_LEG) - 1;
    for (const q of activeQuests(c)) {
      if (questProgress(q).ready || !q.group) continue;
      const near = questNear(q, c);
      if (q.kind === 'slay' && W.monsters[q.markBase]) {
        if ((near && last) || Math.random() < (near ? 0.4 : 0.15)) return { quest: q, monsterId: q.markBase, mark: true };
      } else if (q.kind === 'hunt' || q.kind === 'gather') {
        const pool = questTargets(q.group, level);
        if (pool.length && Math.random() < (near ? 0.65 : 0.25)) return { quest: q, monsterId: pool[Math.floor(Math.random() * pool.length)], mark: false };
      }
    }
    return null;
  }
  /* 길목에서 실제로 맞설 상대 — 표적이 버티는 길목이면 그 표적 */
  function fieldFoeId(field) {
    const q = field.questMark && questOf(field.questMark);
    return (q && !questProgress(q).ready && markMonsterId(q)) || field.monsterId;
  }
  /* 납품 의뢰의 재료는 의뢰한 마을 둘레에서 그 무리를 잡으면 반드시 나온다. */
  function questMaterialDrop(monster, names) {
    const c = game.campaign;
    if (!c || !monster) return;
    const kills = monster.pack || [monster];
    for (const q of activeQuests(c)) {
      if (q.kind !== 'gather' || questProgress(q).ready || !DATA.items[q.matId] || !questNear(q, c)) continue;
      if (!kills.some(m => W.MATERIAL_GROUPS[q.group].categories.includes(m.category))) continue;
      const count = Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < count; i++) if (addItem(q.matId)) names.push(DATA.items[q.matId].name);
      const p = questProgress(q);
      log(
        p.ready
          ? `의뢰 재료를 모두 모았습니다 — ${q.title}. ${q.giver.townName}의 ${q.giver.title} ${q.giver.name}에게 가져가십시오.`
          : `의뢰 진행 — ${q.title} ${p.have}/${p.need}`,
        'system'
      );
    }
  }
  /* 의뢰 한 건을 짓는다. serial·마을 순번에서 정해지므로 같은 상황이면 같은 의뢰가 걸린다(난수 소비 없음). */
  function makeQuest(town, giver, serial, c = ensureCampaign()) {
    const level = Math.max(1, Math.min(30, storyLevel(c) || 1)),
      def = QUEST_GIVERS.find(g => g.role === giver.role) || QUEST_GIVERS[0],
      groups = huntableGroups(level);
    if (!groups.length) return null;
    const kind = def.kinds[(serial + townOrder(town)) % def.kinds.length],
      group = groups[(serial * 3 + townOrder(town) + def.offset) % groups.length],
      tier = matTierOf(level),
      base = {
        id: `${town.id}:${giver.role}:${serial}`,
        kind,
        giver,
        level,
        serial,
        group,
        done: 0,
        rewardId: gearId(GEAR_FAMILIES[(townOrder(town) + serial + def.offset) % GEAR_FAMILIES.length], itemGradeForLevel(level))
      };
    if (kind === 'hunt')
      return { ...base, need: 4 + (serial % 3), ...questReward(level, 1), title: `${matGroupName(group)} 무리 사냥` };
    if (kind === 'gather')
      return {
        ...base,
        matId: `mat-${group}-${tier}`,
        matTier: tier,
        need: 2 + (serial % 3),
        ...questReward(level, 1.1),
        title: `${matGroupName(group)} 재료 납품`
      };
    if (kind === 'slay') {
      const mark = questMark(town, serial, group, level);
      return { ...base, ...mark, need: 1, ...questReward(level, 1.6), title: mark.markName ? `${mark.markName} 토벌` : `${matGroupName(group)} 우두머리 토벌` };
    }
    if (kind === 'lair') return { ...base, need: 1, ...questReward(level, 1.8), title: '던전 우두머리 처단' };
    return { ...base, need: 3, ...questReward(level, 1.35), title: '지하 세 층 탐굴' };
  }
  /* 진행도 — 납품은 가방을 세고, 나머지는 쌓아 둔 횟수를 쓴다. */
  function questProgress(q) {
    if (!q) return { have: 0, need: 1, ready: false };
    const need = Math.max(1, q.need || 1);
    if (q.kind === 'gather') {
      const ids = [];
      for (let t = q.matTier || 1; t <= 4; t++) ids.push(`mat-${q.group}-${t}`);
      return { have: ids.reduce((n, id) => n + ownedCount(id), 0), need, ready: ids.reduce((n, id) => n + ownedCount(id), 0) >= need, ids };
    }
    return { have: Math.min(need, q.done || 0), need, ready: (q.done || 0) >= need };
  }
  function questGoalText(q) {
    const p = questProgress(q);
    const where = q.giver?.townName ? ` · ${q.giver.townName} 둘레 길목에 자주 나타난다` : '';
    if (q.kind === 'hunt') return `${matGroupName(q.group)} 무리 ${p.have}/${p.need}마리 처치${where}`;
    if (q.kind === 'gather') return `${DATA.items[q.matId]?.name || '재료'} ${p.have}/${p.need}개 (상위 등급도 가능)${q.giver?.townName ? ` · ${q.giver.townName} 둘레 길목의 ${matGroupName(q.group)} 무리가 떨어뜨린다` : ''}`;
    if (q.kind === 'slay' && q.markName) return `${q.markName} ${p.have ? '처치' : '추적 중'} · ${q.giver.townName} 둘레 길목에 나타난다`;
    if (q.kind === 'slay') return `${matGroupName(q.group)} 무리에서 흉포한 놈 ${p.have}/${p.need}마리 처치`;
    if (q.kind === 'lair') return `던전 우두머리 ${p.have}/${p.need}마리 처치`;
    return `던전 ${p.have}/${p.need}층 정리`;
  }
  function questRewardText(q) {
    const parts = [`은화 ${q.rewardGold}닢`, `경험 ${q.rewardXp}`];
    if (q.rewardId && DATA.items[q.rewardId]) parts.push(DATA.items[q.rewardId].name);
    parts.push('지방의 신뢰');
    return parts.join(' · ');
  }
  function activeQuests(c = ensureCampaign()) {
    return (c.quests || []).filter(Boolean);
  }
  function questOf(id, c = ensureCampaign()) {
    return activeQuests(c).find(q => q.id === id) || null;
  }
  /* 괴물을 쓰러뜨릴 때 사냥·토벌 의뢰의 진행도를 올린다(승리 시에만 불린다). */
  function advanceHuntQuests(monster) {
    const c = game.campaign;
    if (!c || !monster) return;
    const group = Object.keys(W.MATERIAL_GROUPS).find(k =>
      W.MATERIAL_GROUPS[k].categories.includes(monster.category)
    );
    if (!group) return;
    const elite = ['정예', '보스'].includes(monsterGradeLabelOf(monster));
    for (const q of activeQuests(c)) {
      if (q.group !== group) continue;
      /* 이름난 표적이 있는 토벌은 그 표적을 잡아야 한다. */
      if (q.kind === 'hunt' || (q.kind === 'slay' && (q.markName ? monster.questMark === q.id : elite))) {
        if ((q.done || 0) >= q.need) continue;
        q.done = (q.done || 0) + 1;
        const p = questProgress(q);
        log(
          p.ready
            ? `의뢰를 마쳤습니다 — ${q.title}. ${q.giver.townName}의 ${q.giver.title} ${q.giver.name}에게 보고하십시오.`
            : `의뢰 진행 — ${q.title} ${p.have}/${p.need}`,
          'system'
        );
      }
    }
  }
  function advanceDelveQuests(kind = 'delve') {
    const c = game.campaign;
    if (!c) return;
    for (const q of activeQuests(c)) {
      if (q.kind !== kind || (q.done || 0) >= q.need) continue;
      q.done = (q.done || 0) + 1;
      const p = questProgress(q);
      log(
        p.ready
          ? `의뢰를 마쳤습니다 — ${q.title}. ${q.giver.townName}의 ${q.giver.title} ${q.giver.name}에게 보고하십시오.`
          : `의뢰 진행 — ${q.title} ${p.have}/${p.need}`,
        'system'
      );
    }
  }
  function acceptQuest(quest, c = ensureCampaign()) {
    if (!quest) return false;
    c.quests = activeQuests(c);
    if (c.quests.length >= QUEST_LIMIT || c.quests.some(q => q.id === quest.id)) return false;
    c.quests.push(quest);
    return true;
  }
  function abandonQuest(id, c = ensureCampaign()) {
    c.quests = activeQuests(c).filter(q => q.id !== id);
    c.questSerial = (c.questSerial || 0) + 1;
  }
  /* 보고 — 그 의뢰를 준 사람 앞에서만 받는다. */
  /* 0.5.43 — 지금 이 마을에 서 있지 않은 사람(지나온 마을의 의뢰인 · 길잡이)의 의뢰.
   * 지나온 마을로는 되돌아갈 수 없으므로, 어느 마을 광장에서든 전령 편에 보고하거나 돌려줄 수 있다. */
  function isRemoteQuest(q, town) {
    return q.giver.townId !== town.id || !QUEST_GIVERS.some(g => g.role === q.giver.role);
  }
  function completeQuest(id, c = ensureCampaign(), viaCourier = false) {
    const q = questOf(id, c),
      p = questProgress(q);
    if (!q || !p.ready) return null;
    if (q.kind === 'gather') {
      let left = p.need;
      for (const matId of p.ids)
        while (left > 0 && ownedCount(matId) > 0) {
          if (!removeInventoryItem(matId)) return null;
          left--;
        }
      if (left > 0) return null;
    }
    c.quests = activeQuests(c).filter(x => x.id !== id);
    c.questSerial = (c.questSerial || 0) + 1;
    c.questsDone = (c.questsDone || 0) + 1;
    c.questsByGiver = c.questsByGiver || {};
    const key = `${q.giver.townId}:${q.giver.role}`;
    c.questsByGiver[key] = (c.questsByGiver[key] || 0) + 1;
    const town = W.villages.find(v => v.id === q.giver.townId),
      becameHonored = town && townQuestCount(town.id, c) === TOWN_HONOR_NEED;
    if (town) {
      c.deliveries = c.deliveries || {};
      c.deliveries[town.kingdom] = (c.deliveries[town.kingdom] || 0) + 1;
    }
    const gold = raceRewardAmount(q.rewardGold || 0),
      xp = raceRewardAmount(q.rewardXp || 0),
      parts = [];
    if (gold) {
      game.gold += gold;
      parts.push(`은화 ${gold}닢`);
    }
    if (xp) {
      gainXp(xp);
      parts.push(`경험 ${xp}`);
    }
    if (q.rewardId && DATA.items[q.rewardId] && addItem(q.rewardId)) parts.push(DATA.items[q.rewardId].name);
    parts.push('지방의 신뢰 +2');
    let honorLine = '';
    if (becameHonored) {
      const gift = townSpecialFor(town)?.specialty?.id,
        got = gift && addItem(gift);
      honorLine = ` ${town.name} 사람들이 당신을 마을의 은인으로 부르기 시작했습니다 — 이 마을에서는 물건값이 8% 싸지고 방값은 절반만 받습니다.${got ? ` 감사의 뜻으로 ${josa(DATA.items[gift].name, '을/를')} 건넸습니다.` : ''}`;
    }
    render();
    const thanks = viaCourier
      ? `전령이 ${q.giver.title} ${q.giver.name}의 답례를 전합니다`
      : `${q.giver.title} ${josa(q.giver.name, '이/가')} 고개를 숙입니다`;
    return `${thanks} — ${q.title}. ${questStory(q).thanks} 보상 · ${parts.join(' · ')}.${honorLine}`;
  }
  /* 의뢰인 한 사람 앞 화면 — 받기 · 진행 확인 · 보고 · 포기 */
  function showGiver(town, role, note = '') {
    const c = ensureCampaign(),
      giver = questGiver(town, role),
      def = QUEST_GIVERS.find(g => g.role === role) || QUEST_GIVERS[0],
      mine = activeQuests(c).filter(q => q.giver.townId === town.id && q.giver.role === role),
      done = c.questsByGiver?.[`${town.id}:${role}`] || 0;
    game.location = `${town.name} · ${giver.title}`;
    clear();
    $('#story-title').textContent = `${giver.title} ${giver.name}`;
    $('#location-kicker').textContent = `${town.name} · 맡긴 일 ${mine.length}건 · 끝낸 일 ${done}건`;
    render();
    log(`${giver.title} ${josa(giver.name, '이/가')} 말합니다. “${giverLine(town, def)}”`);
    if (note) log(note, 'system');
    for (const q of mine) {
      const p = questProgress(q);
      log(`“${questStory(q).ask}”`);
      log(`${QUEST_KIND_LABELS[q.kind]} · ${q.title} — ${questGoalText(q)}`, 'system');
      if (p.ready)
        button(`보고한다 · ${q.title}`, `보상 ${questRewardText(q)}`, () => {
          const msg = completeQuest(q.id, c);
          showGiver(town, role, msg || '아직 조건을 채우지 못했습니다.');
        });
      else
        button(`의뢰를 돌려준다 · ${q.title}`, `${questGoalText(q)} · 포기하면 다른 의뢰를 받을 수 있다`, () => {
          abandonQuest(q.id, c);
          showGiver(town, role, '맡은 일을 돌려주었습니다.');
        });
    }
    const serial = (c.questSerial || 0) + mine.length,
      offer = mine.length ? null : makeQuest(town, giver, serial, c);
    if (offer && !activeQuests(c).some(q => q.id === offer.id)) {
      const full = activeQuests(c).length >= QUEST_LIMIT;
      if (!note) log(`“${questStory(offer).ask}”`);
      button(
        `일을 맡는다 · ${offer.title}`,
        `${QUEST_KIND_LABELS[offer.kind]} · ${questGoalText(offer)} · 보상 ${questRewardText(offer)}${full ? ` · 이미 ${QUEST_LIMIT}건을 맡고 있다` : ''}`,
        () => {
          showGiver(
            town,
            role,
            acceptQuest(offer, c)
              ? `${offer.title} — 일을 맡았습니다. ${questGoalText(offer)}`
              : '더 맡을 수 없습니다.'
          );
        },
        { disabled: full }
      );
    }
    button('물러난다', `${town.name} 광장으로`, () => showSquare(town));
  }
  /* 광장의 의뢰인 — 한 번에 누가 무슨 일을 맡기는지 보이도록 광장 화면에 바로 늘어놓는다. */
  function listQuestGivers(town) {
    const c = ensureCampaign(),
      honor = townQuestCount(town.id, c);
    log(
      honor >= TOWN_HONOR_NEED
        ? `이 마을은 당신을 은인으로 기억합니다 — 물건값 8% 할인 · 방값 절반.`
        : `이 마을의 신망 ${honor}/${TOWN_HONOR_NEED} — 다 채우면 마을의 은인이 되어 물건값과 방값을 덜 냅니다.`,
      'system'
    );
    for (const giver of questGiversOf(town)) {
      const mine = activeQuests(c).filter(q => q.giver.townId === town.id && q.giver.role === giver.role),
        ready = mine.some(q => questProgress(q).ready),
        offer = mine.length ? null : makeQuest(town, giver, c.questSerial || 0, c);
      button(
        `${giver.title} ${giver.name}${ready ? ' · 보고할 일이 있다' : mine.length ? ' · 맡은 일 진행 중' : ''}`,
        mine.length
          ? mine.map(q => questGoalText(q)).join(' · ')
          : offer
            ? `${QUEST_KIND_LABELS[offer.kind]} · ${offer.title}`
            : '맡길 일이 있는지 물어본다',
        () => showGiver(town, giver.role)
      );
    }
    const away = activeQuests(c).filter(q => isRemoteQuest(q, town));
    for (const q of away) {
      const p = questProgress(q);
      log(
        `${q.giver.townName}의 ${q.giver.title} ${q.giver.name}에게 맡은 일 — ${questGoalText(q)}${p.ready ? ' · 전령 편에 보고할 수 있다' : ''}`,
        'system'
      );
      if (p.ready)
        button(`전령 편에 보고한다 · ${q.title}`, `보상 은화 ${q.rewardGold}닢 · 경험 ${q.rewardXp} · 장비`, () =>
          showSquare(town, completeQuest(q.id, c, true) || '아직 조건을 채우지 못했습니다.')
        );
      else
        button(`전령 편에 돌려준다 · ${q.title}`, '포기하고 자리를 비운다', () => {
          abandonQuest(q.id, c);
          showSquare(town, '전령 편에 맡은 일을 돌려주었습니다.');
        });
    }
  }
  /* 옛 세이브의 공고판 납품 의뢰는 대장장이의 납품 의뢰로 옮긴다. */
  function convertOldRequest(c) {
    const r = c.request;
    delete c.request;
    delete c.requestOffer;
    delete c.deliverySerial;
    const m = /^mat-(\w+)-(\d)$/.exec(r?.itemId || '');
    if (!m) return;
    const town = W.villages.find(v => v.id === r.townId) || c.currentTown || W.villages[0];
    c.quests.push({
      id: `${town.id}:smith:old`,
      kind: 'gather',
      giver: questGiver(town, 'smith'),
      level: r.level || town.level,
      serial: 0,
      group: m[1],
      done: 0,
      matId: r.itemId,
      matTier: Number(m[2]),
      need: Math.max(1, r.count || 1),
      rewardGold: r.rewardGold || 0,
      rewardXp: r.rewardXp || 0,
      rewardId: r.rewardId,
      title: `${matGroupName(m[1])} 재료 납품`
    });
  }
  // ===== 왕국별 핵심 NPC 재등장 =====
  // 기존 세 지방 인물·설정(엘데란 3세, 지방 대표 아엘리온, 지방 대표 브로간, 성소 사건)을 이어 주는 인연 대사.
  const KINGDOM_CONTACTS = {
    river: {
      id: 'contact-river',
      name: '왕실 서기관 세리안',
      subtitle: '엘데란 3세의 서기관 — 옛 왕도 드라고니아의 기록을 찾아 순례길을 오간다',
      lines: town => {
        const ev = game.flags?.events || {},
          out = [];
        out.push(
          `${town.name} 선술집의 구석 자리, 왕실 문장이 새겨진 외투를 입은 사내가 고개를 숙입니다. “세이룬 왕실 서기관 세리안이라고 합니다. 엘데란 3세 폐하께서는 변경의 소식을 직접 기록에 남기라 하셨지요.”`
        );
        out.push(
          {
            human: '세리안은 당신의 등에 멘 낡은 등불을 알아보고 고개를 끄덕입니다. “강 지방의 사람이 직접 왕도의 길을 걷고 계시니 든든합니다. 하나의 왕관을 지탱하는 것은 결국 강가의 손이니까요.”',
            elf: '세리안은 잠시 말을 고릅니다. “은잎에서 오셨군요. 솔직히 말씀드리면 500년 전 기록에는 강과 숲 사이의 오해가 아직 남아 있습니다. 폐하께서는 그 대목을 지우지 말고 함께 적으라 하셨습니다.”',
            dwarf: '세리안은 당신의 어깨에 걸린 망치를 힐끗 봅니다. “돌숨의 사람이 오셨군요. <닫힌 문의 맹세>의 그늘을 왕실 연대기에 어떻게 적을지, 당신과 함께 생각해 보고 싶습니다.”'
          }[game.race] || ''
        );
        if (ev.dragon === 'outwit')
          out.push(
            '“세이룬 왕도에서 재비늘 용의 사슬을 풀어 주셨다지요. 폐하께서 그 일을 옛 왕도 드라고니아의 전승과 함께 연대기에 적어 두라 하셨습니다.”'
          );
        else if (ev.dragon === 'fought')
          out.push(
            '“왕도 북쪽에서 용의 새끼와 맞섰다는 기록이 올라왔습니다. 엘데란 3세께서는 그 용기를 높이 사셨습니다.”'
          );
        else
          out.push(
            '“왕도에는 ‘새끼 용의 둥지’라 불리는 사건이 남아 있습니다. 펠쿠노스의 옛 불꽃이 아직 잠들지 않았다고들 하지요.”'
          );
        if (game.flags.waystone)
          out.push(
            '“첫 길에 오른 날 국경의 옛 경계석에 손을 얹으셨다지요? 왕실 서고의 옛 맹약 장과 겹쳐 보겠습니다 — 세 지방이 하나의 왕관이 되기 전, 드라고니아가 페르소스로 이름을 바꾸기 전의 기록입니다.”'
          );
        if (game.flags.dragon)
          out.push(
            '“재비늘 용의 맹세를 지닌 순례자라니. 500년 전 세 지방이 에하드의 흔적을 두고 갈라섰던 이유를, 폐하께서도 다시 묻고 계십니다.”'
          );
        if (game.flags.goblins)
          out.push(
            '“국경 길목에서 읽어 낸 고블린 표식의 기록도 남겨 두셨군요. 왕실 지도에 그만큼 정확한 표시는 드뭅니다.”'
          );
        out.push(
          '“드라고니아 — 페르소스 — 세이룬 왕도로 이어진 이름의 역사를 폐하께서 직접 정리하라 하셨습니다. 칼루소스 핸드릭의 213년, 그가 길들인 펠쿠노스, 그리고 모데우스의 타락까지 한 권에 담기게 됩니다.”'
        );
        out.push(
          '“왕실 연대기 <붉은 밤의 장>은 500년 전 은잎의 사냥꾼들과 돌숨의 광부들이 마안의 유물을 먼저 실어 갔다고 적습니다. 그러나 폐하께서는 그 기록의 끝장 — ‘그 밤 유물은 어느 왕국의 손에도 남지 않았다’ — 을 더 믿으십니다. 숲과 산의 노래도 그 한 줄만은 똑같다고 하니 말입니다.”'
        );
        if (game.flags.relic)
          out.push(
            '“500년 전 마지막 에하드가 유물을 세 조각으로 나누어 숨기고 자취를 감췄다는 기록도 있습니다. 그 뒤 새 에하드가 나오지 않았지요. 500년 만에 계승이 이어진다면, 그분은 왕실 연대기의 마지막 장을 직접 쓰게 될 것입니다.”'
          );
        out.push(
          `“${town.name}에서의 발자취도 현장에 남겨 두겠습니다. 폐하의 인장은 늘 당신 편이라는 말씀을 전해 드립니다.”`
        );
        return out;
      }
    },
    leaf: {
      id: 'contact-leaf',
      name: '잎사귀 수호자 아를렌',
      subtitle: '아르실라 사원의 수호자 — 지방 대표 아엘리온의 뜻을 안고 숲길로 나왔다',
      lines: town => {
        const ev = game.flags?.events || {},
          out = [];
        out.push(
          `${town.name} 선술집 창가에 앉아 있던 잎사귀로 얼굴을 가린 인물이 일어섭니다. “아르실라 사원의 수호자 아를렌입니다. 지방 대표 아엘리온께서 사원 뿌리의 일을 숲 너머 마을에도 전하라 하셨지요.”`
        );
        out.push(
          {
            human: '아를렌은 잎사귀 뒤의 눈을 가늘게 뜹니다. “강 지방에서 오셨군요. 500년 전 국왕이 유물을 왕도로 옮기려 했다는 노래를 아직 우리는 부릅니다. 그래도 하나의 왕관 아래 온 길손에게 숲은 적대하지 않습니다.”',
            elf: '아를렌은 당신의 은잎 문양을 보고 반갑게 눈을 굽힙니다. “은잎의 자식이군요. 뿌리 아래의 노래가 오늘은 조금 더 맑게 들리는 것 같습니다.”',
            dwarf: '아를렌은 조용히 고개를 숙입니다. “돌숨에서 오셨군요. 500년 전 먼저 망치를 들었다고 우리 노래는 부르지만, 하나의 왕국이 된 뒤로 숲은 그 노래를 다시 쓰고 있습니다.”'
          }[game.race] || ''
        );
        if (ev.forest === 'outwit')
          out.push(
            '“아르실라 사원 아래 통로로 봉인 조각을 먼저 빼냈다지요. 여왕께서는 그 영리함을 은잎의 노래로 남기라 하셨습니다.”'
          );
        else if (ev.forest === 'fought')
          out.push(
            '“잎새 아래의 문에서 굴착대를 몰아냈다는 소식이 숲 전체에 울렸습니다. 지방 대표 아엘리온님도 안심하셨지요.”'
          );
        else
          out.push(
            '“아르실라에는 ‘잎새 아래의 문’이라 불리는 사건이 기다리고 있습니다. 숲이 500년의 오해를 아직 기억하고 있지요.”'
          );
        if (game.flags.relic)
          out.push('“봉인의 조각을 모으고 계시군요. 숲의 조각이 은빛 고리와 공명하는 것이 느껴집니다.”');
        if (game.flags.goblins)
          out.push(
            '“고블린 표식을 지닌 순례자라니, 굴착대의 약점을 꿰뚫고 있겠군요. 숲의 사냥꾼들이 당신의 이름을 기억할 것입니다.”'
          );
        if (game.flags.waystone)
          out.push(
            '“국경의 옛 경계석에 손을 얹어 세 갈래 맹약을 읽으셨군요 — 숲의 옛 기록에도 같은 결이 남아 있습니다. ‘에하드의 눈’이라 불렀지요.”'
          );
        out.push(
          '“은잎의 <잃어버린 뿌리의 노래>는 500년 전 인간의 국왕이 유물을 왕도로 옮기려 했고, 돌숨의 망치가 먼저 들렸다고 부릅니다. 세이룬의 <붉은 밤의 장>과는 두 대목이 정반대이지요. 그런데 마지막 구절만은 똑같습니다 — 그 밤 유물은 어느 왕국의 손에도 남지 않았다고요.”'
        );
        out.push(
          '“사원 부조의 옛 주석에는 500년 전 ‘거울의 속삭임’이라는 술식이 각 왕국에 서로 다른 환영을 보여 주었다고 적혀 있습니다. 숲의 자장가에는 천 년 전 에하드가 드래곤을 잠재운 뒤 남긴 구절과, 칼루소스가 펠쿠노스를 길들이던 시절의 노랫조각이 섞여 있지요.”'
        );
        out.push(`“${town.name}의 숲길에도 여왕님의 달빛이 비치고 있습니다. 길을 잃지 마세요.”`);
        return out;
      }
    },
    stone: {
      id: 'contact-stone',
      name: '장인 라그니',
      subtitle: '돌심장 성도의 화덕 장인 — 지방 대표 브로간의 산맥을 오가며 룬을 살핀다',
      lines: town => {
        const ev = game.flags?.events || {},
          out = [];
        out.push(
          `${town.name} 선술집 난롯가, 그을린 앞치마를 두른 드워프가 맥주잔을 내려놓습니다. “돌심장 성도의 라그니요. 지방 대표 브로간께서 산맥의 화덕마다 소식을 옮기라 하셨지요.”`
        );
        out.push(
          {
            human: '라그니는 망치를 내려놓고 팔짱을 낍니다. “인간이 오셨군요. ‘땅을 깊이 판 자들이 먼저였다’는 인간의 노래는 알고 있소. 그래도 하나의 왕관 아래 온 길손이면 화덕 곁 자리는 내어 드리지.”',
            elf: '라그니는 당신을 한참 살핍니다. “요정이 오셨군요. 먼저 망치를 들었다는 <닫힌 문의 맹세>의 한 구절이 아직 우리를 찌르오. 그래도 왕관이 하나인 이상, 숲의 길손에게 문을 걸지는 않소.”',
            dwarf: '라그니는 당신의 망치를 보고 호탕하게 웃습니다. “돌숨의 형제가 먼 길을 왔군. 화덕 곁에 앉아 숯 냄새나 좀 쐬고 가시오.”'
          }[game.race] || ''
        );
        if (ev.forge === 'outwit')
          out.push(
            '“산의 심장에서 룬의 순서를 바로잡았다지요. 그 순서는 용화염 문의 자물쇠와 같은 결이었소. 지방 대표 브로간께서도 놀라셨습니다.”'
          );
        else if (ev.forge === 'fought')
          out.push(
            '“성도의 화덕을 오크에게서 지켜 냈다는 이야기는 모든 모루에 새겨졌소. 지방 대표 브로간께서 호탕하게 웃으시더군.”'
          );
        else
          out.push(
            '“성도에는 ‘산의 심장’이라 불리는 사건이 남아 있소. 용화염 문과 가고일 소문이 수군거려지고 있지.”'
          );
        if (game.flags.trust)
          out.push(
            '“촌장이 남긴 신뢰의 평판이 이 먼 산채까지 도착했소. 지방 대표 브로간께서도 그 평판은 값을 매길 수 없다 하시더군.”'
          );
        if (game.route === 'guard')
          out.push('“남쪽 농가를 지켜 낸 자의 팔은 믿을 만하지. 화덕지기들은 당신 같은 이를 형제라 부르오.”');
        else if (game.route === 'explore')
          out.push('“북쪽 돌문 아래에서 별의 기록을 읽어 냈다지? 돌멩이 하나하나에도 룬이 깃든 법이니.”');
        if (game.flags.relic)
          out.push('“산의 봉인 룬을 지니고 있군. 라그니의 눈이 틀리지 않았다면 그건 용화염 문의 열쇠 조각일세.”');
        out.push(
          '“드워프의 <닫힌 문의 맹세>는 500년 전 인간과 요정이 유물을 미끼로 우리를 다시 땅속에 가두려 했다고 적고 있소. 인간은 우리가 먼저라 하고, 요정은 인간이 그랬다 하니, 누구 말이 맞는지 모르겠지. 그래도 세 기록 모두 그 밤 유물이 어느 왕국에도 남지 않았다는 대목은 똑같소.”'
        );
        out.push(
          '“대파괴 때 우리 조상들이 땅속으로 몰려가 용화염 문을 걸어 잠근 일이 <닫힌 문의 맹세> 첫 장에 적혀 있소. 그 아래에 세이룬력 원년이 새겨져 있지. 왜 세이룬력이 그 해부터 시작하는지 알겠소?”'
        );
        out.push(
          '“동굴에서 나온 가고일·골렘의 명령서를 봤소? 사람 필체를 흉내 냈지만 획이 발톱으로 그은 듯하오. 보통 룬이 아니라 에하드의 금지된 전승 술식 — 돌·흙·쇠에 ‘깨어 있는 눈’을 심는 편이라더군. 500년 전 ‘거울의 속삭임’을 건 그 문지기와 같은 결이오.”'
        );
        out.push(`“${town.name}의 화덕에도 불이 살아 있소. 산의 인장이 당신의 길을 지켜 줄 것이오.”`);
        return out;
      }
    }
  };
  /* 지방마다 한 번만 만난다. 전에는 마을마다 같은 긴 이야기를 되풀이했다. */
  const CONTACT_GIFTS = { river: 'specRoyalElixir', leaf: 'specMoonWater', stone: 'specBlackIronWhet' };
  function kingdomContactFor(town, c = ensureCampaign()) {
    const contact = KINGDOM_CONTACTS[town.kingdom];
    if (!contact || Object.values(c.townContacts || {}).includes(contact.id)) return null;
    return contact;
  }
  function showKingdomContact(town) {
    const c = ensureCampaign(),
      contact = KINGDOM_CONTACTS[town.kingdom];
    if (!contact) return showTavern(town);
    const k = W.kingdoms.find(x => x.id === town.kingdom),
      first = kingdomContactFor(town, c) !== null,
      lines = contact.lines(town).filter(Boolean),
      half = Math.min(4, Math.ceil(lines.length / 2));
    game.location = `${town.name} · 주점`;
    clear();
    $('#story-title').textContent = contact.name;
    $('#location-kicker').textContent = `${town.name} · ${k?.name || ''}의 인연`;
    log(lines.slice(0, half).join('\n'));
    c.townContacts[town.id] = contact.id;
    if (first) {
      const xp = 14 + storyLevel(c) * 4,
        gift = CONTACT_GIFTS[town.kingdom];
      gainXp(xp);
      c.deliveries[town.kingdom] = (c.deliveries[town.kingdom] || 0) + 1;
      const got = gift && addItem(gift);
      log(`${contact.name}의 인연 — 경험 ${xp} · 지방의 신뢰 +2${got ? ` · ${DATA.items[gift].name}` : ''}`, 'system');
    }
    render();
    let told = false;
    button('500년 전 기록에 대해 더 묻는다', '세 지방이 저마다 다르게 적은 그 밤의 이야기', () => {
      if (told) return;
      told = true;
      log(lines.slice(half).join('\n'));
    });
    button('주점으로 돌아간다', '선술집의 이야기로 돌아간다', () => showTavern(town));
  }

  // ===== 마을 광장의 재회 사건 =====
  // 첫 길의 출발·성소 사건에서 남긴 선택(flags·route)이 중간 마을 광장에서 NPC 재등장으로 되돌아온다.
  // 사건마다 한 번씩만 겪으며, 완료한 마을은 game.campaign.townEncounters에 기록된다(옛 세이브 호환).
  const TOWN_ENCOUNTERS = [
    {
      id: 'encounter-waystone',
      title: '옛 경계석의 서약',
      subtitle: '첫 길에 오른 날 만졌던 국경의 경계석을 기억하는 순례자가 찾아온다',
      requires: flags => Boolean(flags.waystone),
      stat: 'wisdom',
      checkLabel: '옛 경계석의 맹약 풀어 보기',
      action: '순례자와 함께 경계석의 옛 맹약을 되새긴다',
      text: town =>
        `${town.name} 선술집 문가에서 낡은 지팡이를 짚은 순례자가 당신의 손목 고리를 보고 멈춰 섭니다. “첫 길에 오른 날 국경의 옛 경계석에 손을 얹었다지요? 세 지방이 하나의 왕관 아래 모이기 전, 그 돌에는 강·은잎·돌숨의 세 갈래 맹약이 새겨져 있었습니다. 하나의 왕국이 된 지금도 그 서약을 기억하는 이는 드뭅니다.”`,
      bonus: flags => (flags.waystone ? 2 : 0),
      success: {
        text: '순례자와 함께 맹약의 구절을 맞춰 보니 다음 길의 윤곽이 또렷해졌습니다. 순례자는 붕대를 건네고 웃으며 돌아갑니다.',
        xp: level => 9 + level * 2,
        item: 'bandage',
        rumor: true
      },
      failure: {
        text: '순례자의 기억도 흐릿해 맹약의 구절이 잘 맞지 않았습니다. 그래도 옛 서약을 함께 되새긴 시간이 작은 위로가 됩니다.',
        xp: level => 3 + Math.floor(level / 2)
      }
    },
    {
      id: 'encounter-trust',
      title: '촌장의 편지',
      subtitle: '신뢰를 쌓았던 마을의 소식이 먼 마을 여관까지 닿았다',
      requires: flags => Boolean(flags.trust),
      stat: 'wisdom',
      checkLabel: '촌장의 편지 읽기',
      action: '촌장의 편이 전한 부탁을 들어준다',
      text: town =>
        `${town.name} 선술집 한쪽 자리에서 촌장이 봉한 편지를 꺼내 보입니다. “자네 고향 촌장의 서찰이 먼 길을 돌아 여기까지 왔소. 자네가 마을 사람들과 신뢰를 쌓았다는 소문은 이미 이 길목까지 퍼졌지.”`,
      bonus: flags => (flags.trust ? 2 : 0),
      success: {
        text: '편지에 적힌 부탁을 처리해 주자 마을 사람들이 정성껏 대접합니다. 여관에 전해 둔 따뜻한 식사와 은화를 받았습니다.',
        xp: level => 8 + level * 2,
        gold: level => 2 + Math.floor(level / 3),
        healHp: 0.1,
        healMp: 0.1
      },
      failure: {
        text: '편지의 부탁은 여러 사람이 나눠 맡기로 했습니다. 기대했던 대접은 없었지만, 마음은 놓았습니다.',
        xp: level => 3 + Math.floor(level / 2)
      }
    },
    {
      id: 'encounter-goblins',
      title: '피란민의 증언',
      subtitle: '남쪽에서 올라온 피란민이 품에 찬 고블린 표식을 알아본다',
      requires: flags => Boolean(flags.goblins),
      stat: 'intelligence',
      checkLabel: '증언 살펴보기',
      action: '피란민의 증언에서 길의 단서를 캐낸다',
      text: town =>
        `${town.name} 선술집 구석, 남쪽에서 올라온 피란민이 당신을 가리키며 소리칩니다. “그 표식! 고블린 무리가 길목에 남긴 표식입니다.” 피란민은 떨리는 목소리로 그들이 숨은 곳을 일러 줍니다.`,
      bonus: flags => (flags.goblins ? 2 : 0),
      success: {
        text: '피란민의 증언을 발자국과 맞춰 보니 다음 길의 고블린 흔적이 정확히 짚였습니다. 감사의 뜻으로 붕대를 받았습니다.',
        xp: level => 9 + level * 2,
        item: 'bandage',
        rumor: true
      },
      failure: {
        text: '피란민의 기억은 흐릿했고, 당신도 단서를 완성하지 못했습니다. 고맙다는 인사만 주고받았습니다.',
        xp: level => 3 + Math.floor(level / 2)
      }
    },
    {
      id: 'encounter-villagers',
      title: '나루의 정찰꾼',
      subtitle: '나루의 사람들을 지켜 냈던 정찰꾼이 이 마을에서 다시 만난다',
      requires: flags => Boolean(flags.villagers),
      stat: 'agility',
      checkLabel: '정찰꾼과 지형 익히기',
      action: '정찰꾼과 함께 주변 지형을 익힌다',
      text: town =>
        `${town.name} 선술집에서 낯익은 얼굴이 손을 흔듭니다. 나루에서 함께 사람들을 대피시켰던 정찰꾼입니다. “그때 받은 부적 덕에 마을이 살았습니다. 이 길목 지형은 제가 잘 알아요.” 정찰꾼은 보급품 가방을 엽니다.`,
      bonus: flags => (flags.villagers ? 2 : 0),
      success: {
        text: '정찰꾼과 지형을 익히고 보급품을 나눠 받았습니다. 다음 길의 소문도 귀띔받았습니다.',
        xp: level => 9 + level * 2,
        items: ['hpSmall', 'mpSmall'],
        rumor: true
      },
      failure: {
        text: '정찰꾼의 설명이 빨라 다 따라가지 못했지만, 물 한 병을 건네받았습니다.',
        xp: level => 3 + Math.floor(level / 2),
        item: 'mpSmall'
      }
    },
    {
      id: 'encounter-relic',
      title: '순례의 장인',
      subtitle: '봉인의 조각을 모았다는 소문을 들은 장인이 손을 내민다',
      requires: flags => Boolean(flags.relic),
      stat: 'intelligence',
      checkLabel: '봉인의 조각 감정하기',
      action: '장인에게 봉인의 조각을 보여준다',
      text: town =>
        `${town.name} 선술집에 들른 장인 하나가 당신을 불러 세웁니다. “봉인의 조각을 모은 순례자가 있다는 소문을 들었습니다. 제 눈으로 한번 보고 싶군요.” 장인의 손에 든 것은 손때 묻은 돋보기입니다. “이건… 에하드가 남긴 마안의 흔적과 같은 결이군요. 이를 모으면 500년 전 세 지방의 오해도 풀릴지 모르지요.”`,
      bonus: flags => (flags.relic ? 2 : 0),
      success: {
        text: '장인은 조각의 문양을 오래 살피더니 순례자에게 답례라며 다듬어 둔 물약을 건넵니다.',
        xp: level => 9 + level * 2,
        item: () => (Math.random() < 0.5 ? 'hpMedium' : 'mpMedium')
      },
      failure: {
        text: '장인도 문양을 다 읽지는 못했습니다. 대신 여행에 쓸 약초를 챙겨 주었습니다.',
        xp: level => 3 + Math.floor(level / 2),
        item: 'wildHerbs'
      }
    },
    {
      id: 'encounter-dragon',
      title: '용의 맹세를 기리는 노래',
      subtitle: '재비늘 용의 맹세를 전해 들은 음유시인이 당신을 찾는다',
      requires: flags => Boolean(flags.dragon),
      stat: 'wisdom',
      checkLabel: '맹세의 노래 듣기',
      action: '음유시인의 노래에 화답한다',
      text: town =>
        `${town.name} 선술집에서 음유시인이 노래를 멈추고 당신을 향해 고개를 숙입니다. “용의 맹세를 세상에 남긴 순례자가 이 길을 지난다고 들었습니다. 오늘은 그 맹세를 노래하고 싶군요. 옛 왕도 드라고니아와 어린 드래곤 펠쿠노스의 전설도 함께 부르지요.”`,
      bonus: flags => (flags.dragon ? 2 : 0),
      success: {
        text: '노래가 끝나자 선술집의 사람들이 은화를 던졌습니다. 음유시인은 그 절반을 당신의 손에 쥐여 주며 다음 길의 노랫말을 귀띔합니다.',
        xp: level => 8 + level * 2,
        gold: level => 2 + Math.floor(level / 3),
        healMp: 0.06,
        rumor: true
      },
      failure: {
        text: '노래는 흥이 나지 않았지만, 음유시인은 그래도 고개를 숙였습니다.',
        xp: level => 3 + Math.floor(level / 2)
      }
    },
    {
      id: 'encounter-route-explore',
      title: '국경의 옛 벗',
      subtitle: '국경 길목에서 함께 고블린 흔적을 쫓았던 사냥꾼이 기다린다',
      requires: (flags, route) => route === 'explore',
      stat: 'intelligence',
      checkLabel: '국경의 흔적 나누기',
      action: '국경에서 읽어 낸 괴물의 흔적을 풀어 놓는다',
      text: town =>
        `${town.name} 선술집에서 낯선 사냥꾼이 말을 겁니다. “국경 길목에서 고블린 척후의 흔적을 읽고 나온 순례자가 있다더군요. 그 흔적을 조금만 나눠 주시겠습니까?”`,
      bonus: () => 2,
      success: {
        text: '사냥꾼은 흔적의 한 구절을 해석해 주고, 답례로 약초와 붕대를 건넵니다. 다음 길의 소문도 함께 들었습니다.',
        xp: level => 8 + level * 2,
        items: ['wildHerbs', 'bandage'],
        rumor: true
      },
      failure: {
        text: '사냥꾼은 고개를 갸웃하며 흔적을 되돌려 주었습니다. 기억을 더듬느라 마력이 조금 빠졌습니다.',
        xp: level => 3 + Math.floor(level / 2),
        mpLoss: 0.04
      }
    },
    {
      id: 'encounter-route-guard',
      title: '나루 사람들의 부름',
      subtitle: '나루의 사람들을 지켜 냈던 기억이 이 마을에서도 통한다',
      requires: (flags, route) => route === 'guard',
      stat: 'might',
      checkLabel: '짐 나르기',
      action: '마을의 무거운 짐을 함께 나른다',
      text: town =>
        `${town.name} 선술집에서 농부 하나가 당신을 알아보고 반갑게 맞습니다. “나루에서 사람들을 지켜 냈다는 이야기는 여기까지 닿았소. 오늘은 우리가 보답할 차례이지요.”`,
      bonus: () => 2,
      success: {
        text: '농부들의 보따리를 옮겨 주자, 고맙다며 회복 물약과 은화를 건넵니다.',
        xp: level => 8 + level * 2,
        gold: level => 2 + Math.floor(level / 3),
        items: ['hpSmall', 'mpSmall']
      },
      failure: {
        text: '보따리가 무거워 도중에 내려놓았지만, 농부들은 괜찮다며 물 한 병만 건넸습니다.',
        xp: level => 3 + Math.floor(level / 2),
        item: 'mpSmall'
      }
    }
  ];
  function encounterEligible(encounter) {
    try {
      return Boolean(encounter.requires(game.flags || {}, game.route));
    } catch {
      return false;
    }
  }
  function availableTownEncounter(town) {
    const c = ensureCampaign();
    if (c.townEncounters[town.id]) return null;
    /* 같은 사람을 마을마다 다시 만나지 않는다 — 사건 하나는 여정에 한 번, 세 마을에 한 번꼴로 찾아온다. */
    if (townOrder(town) % 3 !== 1) return null;
    const met = new Set(Object.values(c.townEncounters));
    return TOWN_ENCOUNTERS.find(e => !met.has(e.id) && encounterEligible(e)) || null;
  }
  function applyTownOutcome(outcome, town, level, c) {
    const parts = [];
    const gained = applyFieldOutcome(outcome, { region: { level } });
    if (gained) parts.push(gained);
    if (outcome.rumor) {
      const o = previewNextField(c);
      c.rumor = { ...rumorFor(o), branch: 'path' };
      parts.push(`다음 길 소문을 들었습니다 (${o.name})`);
    }
    return parts.join(' · ');
  }
  function showTownEncounter(town, note = '') {
    const c = ensureCampaign(),
      encounter = availableTownEncounter(town);
    if (!encounter) return showTavern(town, note);
    const level = storyLevel(c),
      dc = Math.max(7, 9 + Math.floor(level * 0.5) + (encounter.dcMod || 0)),
      bonus = encounter.bonus ? encounter.bonus(game.flags || {}, game.route) : 0,
      statLabel = DATA.stats[encounter.stat];
    game.location = town.name + ' · 주점';
    clear();
    $('#story-title').textContent = encounter.title;
    $('#location-kicker').textContent = `${town.name} · 선술집의 재회`;
    render();
    log(typeof encounter.text === 'function' ? encounter.text(town, level) : encounter.text);
    if (note) log(note, 'system');
    button(encounter.action, `${statLabel}으로 겪어 본다`, () => {
      const r = roll(encounter.stat, dc, bonus);
      c.townEncounters[town.id] = encounter.id;
      const outcome = r.success ? encounter.success : encounter.failure,
        gained = applyTownOutcome(outcome, town, level, c);
      render();
      showTavern(town, `${rollOutcomeLine(r, encounter.checkLabel || encounter.title)}${gained ? ' · ' + gained : ''}`);
      log(outcome.text);
    });
    button('다음에 들르기로 한다', '선술집으로 돌아간다', () => showTavern(town));
  }
  /* 0.9.3 — 광장은 왕실 공고판(의뢰 수주·보고)과 거리에서 벌어지는 일만 맡는다.
   * 사람들과의 대화·소문·재회·인연·사연·옛 유산은 선술집(showTavern)으로 모았다. */
  function showSquare(town, note = '', special = false) {
    const c = ensureCampaign();
    game.location = town.name + ' · 광장';
    clear();
    $('#story-title').textContent = town.name + ' 광장';
    $('#location-kicker').textContent = town.name + ' · 왕실 공고판과 의뢰';
    log('광장 어귀의 왕실 공고판 앞에 마을 사람들이 드문드문 서 있습니다. 마을을 위한 공적인 일은 여기서 맡고, 길손들의 이야기와 소문은 선술집에서 들을 수 있습니다.');
    if (note) log(note, 'system');
    if (special) {
      const type = ['thief-girl', 'lost-child', 'dropped-purse'][Math.floor(Math.random() * 3)];
      if (type === 'thief-girl') {
        const level = storyLevel(c);
        log('소녀가 소리칩니다. “제 주머니를 훔친 도적을 잡아 주세요!” 골목 끝에서 도적이 달아나려 합니다.');
        button('소녀를 도와 도적을 쫓는다', '전투 · 승리하면 진행도에 맞는 은화 보상', () => {
          DATA.monsters.plazaThief = {
            name: '골목의 소매치기',
            ...monsterStatsForLevel(level, { hp: 0.8, attack: 0.9, xp: 0.6 }),
            drops: [],
            level,
            tier: Math.min(2, monsterTierForLevel(level)),
            gradeLabel: MONSTER_GRADE_LABELS[Math.min(2, monsterTierForLevel(level))],
            category: '인간형',
            species: '도적'
          };
          startCombat('plazaThief', '소녀의 주머니를 되찾는다', 'town-thief-won');
        });
        button('위험에 끼어들지 않는다', '소녀에게 경비병을 부르라고 알린다', () =>
          showSquare(town, '경비병을 부르라고 소녀에게 알려 주었습니다.')
        );
      } else if (type === 'lost-child') {
        log('광장 가장자리에서 길을 잃은 아이가 울고 있습니다. 집은 시장 건너편이라고만 기억합니다.');
        button('아이를 집까지 데려다준다', '주변을 물어 길을 찾아본다', () => {
          const r = roll('intelligence', 8 + Math.floor(storyLevel(c) * 0.3));
          resultLine(r, '아이의 집 찾기');
          if (r.success) {
            gainXp(4 + storyLevel(c));
            const id = Math.random() < 0.5 ? 'hpSmall' : 'mpSmall';
            addItem(id);
            showSquare(town, '아이를 가족에게 데려다주었습니다. 경험과 감사의 선물을 받았습니다.');
          } else showSquare(town, '아이의 가족을 바로 찾지는 못했지만, 경비병에게 인계했습니다.');
        });
        button('경비병에게 아이를 맡긴다', '안전한 곳에서 가족을 찾도록 한다', () =>
          showSquare(town, '경비병에게 아이를 맡겼습니다.')
        );
      } else {
        log('장터 바닥에 은화 주머니가 떨어져 있습니다. 주인이 급히 사람들 사이를 살핍니다.');
        button('주머니를 주인에게 돌려준다', '정직한 선택 · 작은 답례를 받을 수도 있다', () => {
          if (Math.random() < 0.5) {
            game.gold += 2 + Math.floor(Math.random() * 5);
            showSquare(town, '주인이 고마워하며 은화를 건넸습니다.');
          } else {
            gainXp(3);
            showSquare(town, '주인은 고맙다는 인사를 건넸습니다. 좋은 일을 했다는 경험을 얻었습니다.');
          }
        });
        button('주인을 찾아 주머니를 건넨다', '주인 확인을 도와준다', () =>
          showSquare(town, '주머니를 주인에게 돌려주었습니다.')
        );
      }
      return;
    }
    listQuestGivers(town);
    button('광장을 떠난다', '여관·주점·무기점·잡화점으로', showTown);
  }
  /* 던전은 길목마다 35% — 한 구간을 다 걷도록 하나도 없었으면 마지막 길목에는 반드시 있다. */
  const DUNGEON_CHANCE = 0.35;
  function dungeonAppears(c) {
    const leg = `${legIndexNow(c)}`,
      last = (c.fieldStep || 0) >= (c.fieldTarget || W.FIELDS_PER_LEG) - 1,
      found = Math.random() < DUNGEON_CHANCE || (last && c.dungeonLeg !== leg);
    if (found) c.dungeonLeg = leg;
    return found;
  }
  function enterField(o) {
    const c = ensureCampaign(),
      dest = getLegDestinations(c),
      level = fieldLevel(c),
      rumor = c.rumor?.fieldStep === c.fieldStep && c.rumor.branch === o.id ? c.rumor : null,
      rumorMonster = rumor?.monsterId ? W.monsters[rumor.monsterId] : null,
      wanted = questEncounter(c, level),
      field = {
        ...o,
        stepKey: c.kingdom + '-' + c.townIndex + '-' + c.fieldStep,
        rumor,
        explored: false,
        /* 0.9.8 — 이 필드(스테이지)에서 조사 보상 사건(아이템·은화)을 이미 한 번 겪었는지. 새 필드가 열리면 false로 돌아간다. */
        exploreLootUsed: false,
        /* 0.9.9 — 이 필드에서 비전투 지형 사건(회복·판정 포함 40종 전부)을 이미 겪었는지. */
        exploreEventUsed: false,
        monsterDefeated: false,
        questMark: wanted?.mark ? wanted.quest.id : null,
        questId: wanted?.quest.id || null,
        monsterId: wanted
          ? wanted.monsterId
          : rumorMonster && monsterSpawnAllowed(rumorMonster, level)
            ? rumor.monsterId
            : pickFieldMonster(o.region, level, o.terrainClass || o),
        dungeonAvailable: dungeonAppears(c),
        dungeonType: DG.pickType(level, o.terrainClass || o.region?.terrainClass),
        dungeonVisited: false
      };
    /* 0.5.35 — 길목마다 무조건 전투가 시작되던 단조로움을 깬다.
     * guard  — 괴물이 길목을 막아선다(즉시 전투). 마을을 나서는 첫 길목은 항상 이쪽이다.
     * tracks — 흔적만 남아 있다(쫓아 사냥할지, 피해 갈지 고른다. 쫓으면 보상이 더 크다).
     * quiet  — 조용한 길목(전투 없음. 지형 조사·휴식·던전·이동을 바로 고른다). */
    const encRoll = Math.random();
    field.encounter =
      (c.fieldStep || 0) === 0 || !field.monsterId || field.questMark
        ? 'guard'
        : encRoll < 0.55
          ? 'guard'
          : encRoll < 0.8
            ? 'tracks'
            : 'quiet';
    if (field.encounter === 'quiet' && wanted) field.encounter = 'tracks';
    if (field.encounter === 'quiet') field.monsterDefeated = true;
    c.currentField = field;
    c.currentRegion = o.region;
    const arrivalNote =
      field.encounter === 'guard'
        ? '이 길은 다음 마을 ' + dest.name + ' 방향으로 이어집니다.'
        : field.encounter === 'tracks'
          ? '이 길은 다음 마을 ' +
            dest.name +
            ' 방향으로 이어집니다. 길섶에 ' +
            josa(DATA.monsters[field.monsterId]?.name || '괴물', '의/의') +
            ' 발자국이 선명하게 남아 있습니다.'
          : '이 길은 다음 마을 ' + dest.name + ' 방향으로 이어집니다. 드물게도 괴물의 기척이 없습니다.';
    showField(field, arrivalNote);
    if (field.encounter === 'quiet')
      awardPassageXp(field, 0.55, '기척 없는 길을 지나며 지형과 물길을 눈에 익혔습니다.');
    if (wanted)
      log(
        wanted.mark
          ? `${wanted.quest.giver.title} ${josa(wanted.quest.giver.name, '이/가')} 말한 그놈입니다. ${josa(wanted.quest.markName, '이/가')} 길 한가운데 버티고 서 있습니다.`
          : `${wanted.quest.giver.townName}의 의뢰에 적힌 ${matGroupName(wanted.quest.group)} 무리입니다.`,
        'system'
      );
    if (field.encounter !== 'guard') return;
    const id = fieldFoeId(field);
    startCombat(id, DATA.monsters[id].name, 'field-won');
  }

  const dungeonDepth = d => d.floors || 5;
  function resetDungeonFloor(d) {
    const last = d.floor >= dungeonDepth(d);
    d.event = null;
    d.questCounted = false;
    d.lairLoot = null;
    d.lair = last || Math.random() < (LAIR_CHANCE[d.floor || 1] ?? 1);
    d.map = (d.style === 'fork' ? DG.makeForks : DG.makeFloor)({ level: d.field?.region?.level || 1, floor: d.floor, last, lair: d.lair });
  }
  /* 우두머리가 깃든 층일 확률. 지하 2층부터 나오고 맨 아래층에는 반드시 있다. */
  const LAIR_CHANCE = { 1: 0, 2: 0.35, 3: 0.45, 4: 0.6, 5: 1 };
  /* 0.5.29 — 다음 층으로 내려가기: 수치 보정 없이 환경 서사만 새 층과 함께 보여 준다. */
  function descendDungeonFloor(d) {
    d.floor = Math.max(1, Math.min(dungeonDepth(d), (d.floor || 1) + 1));
    resetDungeonFloor(d);
    showDungeonFloor();
  }
  function dungeonMonsterPool(d) {
    const local = filterSpawnableMonsters(d.field.region.monsters, d.field.region.level || 1),
      level = d.field.region.level || 1,
      all = spawnableMonsterIds(level),
      kind = DG.typeInfo(d);
    /* 종류마다 사는 것이 다르다 — 균열은 악마, 왕릉은 언데드, 나머지는 그 땅의 생물 */
    if (!['cave', 'crypt'].includes(DG.typeOf(d.type))) {
      const fit = all.filter(id => (kind.category ? W.monsters[id].category === kind.category : kind.biomes.some(b => monsterFitsBiome(W.monsters[id], b))));
      if (fit.length >= 3) return fit;
    }
    if (kind.base === 'crypt') {
      const undead = all.filter(id => W.monsters[id].category === '언데드형');
      if (undead.length >= 3) return undead;
      const localUndead = local.filter(id => W.monsters[id].category === '언데드형');
      if (localUndead.length >= 1) return localUndead;
    }
    // 0.5.17(#2188) — 동굴 던전은 동굴·광산·지하에 사는 몬스터 위주로 나온다.
    const caveDwellers = all.filter(id => ['cave', 'mine', 'underground'].some(b => monsterFitsBiome(W.monsters[id], b)));
    if (caveDwellers.length >= 3) return caveDwellers;
    return all.length >= 5 ? all : local.length ? local : all;
  }
  function dungeonMonsterId(d, id) {
    const source = W.monsters[id];
    if (!source) return id;
    const floor = d.floor,
      scale = 1 + (floor - 1) * 0.1,
      scaledId = DG.typeOf(d.type) + '-floor-' + floor + '-' + id,
      scaledLevel = (source.level || 1) + floor - 1,
      /* 0.5.18 — 보스 판정과 등급 '보스'를 일치시킨다. 층이 내려가도 원본 종의 등급(일반/강화/정예/보스)을 그대로 잇는다
       * (이전엔 tierInfo에 없는 gradeLabel을 읽어 4티어 층 몬스터가 전부 보스로 보이는 버그가 있었다).
       * 0.5.19(#2362) 버그 수정 — scaledGrade 초기식이 아직 선언 전인 scaledTier를 읽던 TDZ(ReferenceError)를 바로잡는다:
       * 등급이 비어 있는 몬스터가 던전에 나오면 scaledTier 접근 순간 예외가 났다. 정규화 → scaledTier → scaledGrade 순으로 계산한다. */
      normalizedGrade = normalizeMonsterGradeLabel(source.gradeLabel),
      scaledTier = normalizedGrade === '보스' ? source.tier || monsterTierForLevel(scaledLevel) : monsterTierForLevel(scaledLevel),
      scaledGrade = normalizedGrade || MONSTER_TIER_DEFAULT_GRADE[scaledTier] || '일반',
      tierInfo = monsterTierInfo(scaledTier),
      gimmick = dungeonGimmickFor(d); // 환경 서사(수치 보정 없음)
    DATA.monsters[scaledId] = {
      ...source,
      hp: Math.ceil(source.hp * scale),
      attack: Math.ceil(source.attack * (1 + (floor - 1) * 0.06)),
      defense: Math.ceil((source.defense || 0) * (1 + (floor - 1) * 0.06)),
      xp: Math.ceil(source.xp * (1 + (floor - 1) * 0.15)),
      level: scaledLevel,
      tier: scaledTier,
      gradeLabel: scaledGrade,
      isBoss: scaledGrade === '보스',
      tierName: tierInfo.title,
      minLevel: tierInfo.minLevel,
      maxLevel: tierInfo.maxLevel,
      stage: tierInfo.stage,
      stageLabel: tierInfo.stageLabel,
      isRare: false,
      isDungeon: true,
      gimmickId: gimmick?.id || null
    };
    return scaledId;
  }
  /* 한 번 찾아낸 던전은 그 구간의 마을에서 다시 들어갈 수 있다 — 우두머리를 거듭 노려 장비를 모은다. */
  function rememberDungeon(c, field) {
    const leg = field.region?.legIndex,
      town = Number.isInteger(leg) ? c.currentTown || W.villages[leg] : null;
    if (!town) return;
    c.knownDungeons = c.knownDungeons || {};
    c.knownDungeons[town.id] = { leg, stage: field.region.stage || 0, type: DG.typeOf(field.dungeonType), style: field.dungeonStyle };
  }
  function knownDungeon(town, c = ensureCampaign()) {
    const known = c.knownDungeons?.[town?.id],
      region = known && W.routeLegFields(known.leg ?? town.routeIndex)[known.stage];
    if (!region) return null;
    return {
      ...region,
      region,
      dungeonAvailable: true,
      dungeonType: known.type,
      dungeonStyle: known.style,
      monsterDefeated: true,
      explored: true
    };
  }
  function revisitDungeon(town) {
    const c = ensureCampaign(),
      field = knownDungeon(town, c);
    if (!field) return showTown();
    c.currentRegion = field.region;
    enterDungeon(field);
    c.dungeon.fromTown = true;
  }
  /* 던전을 떠난다 — 마을에서 들어온 길이면 마을로, 길목에서 들어왔으면 그 길목으로. */
  function leaveDungeon(note, onward = false) {
    const c = ensureCampaign(),
      d = c.dungeon;
    c.dungeon = null;
    if (d.fromTown) {
      c.currentField = null;
      c.currentRegion = null;
      return showTown(`${josa(d.name, '을/를')} 나와 마을로 돌아왔습니다.`);
    }
    return onward ? advanceField() : showField(d.field, note);
  }
  function enterDungeon(field) {
    const c = ensureCampaign();
    field.dungeonVisited = true;
    /* 0.9.13 — 던전의 절반은 지도로, 절반은 갈림길로 이어진다. 한 번 정해진 방식은 그 던전에 그대로 남는다. */
    field.dungeonStyle = field.dungeonStyle || (Math.random() < 0.5 ? 'fork' : 'map');
    rememberDungeon(c, field);
    const type = field.dungeonType || 'cave',
      meta = dungeonTypes[type] || dungeonTypes.cave;
    c.dungeon = { type, style: field.dungeonStyle, name: meta.name, floor: 1, floors: DG.floorsFor(field.region?.level || 1), field, bossDefeated: false };
    resetDungeonFloor(c.dungeon);
    showDungeonFloor();
  }
  function showDungeonFloor(note = '') {
    const c = ensureCampaign(),
      d = c.dungeon;
    if (!d) return showField(c.currentField);
    d.name = d.name || '수상한 동굴';
    d.floor = Math.max(1, Math.min(dungeonDepth(d), d.floor || 1));
    /* 지도가 없는 옛 세이브의 던전은 지금 층의 지도를 새로 그린다. */
    if (!d.map?.rooms?.length) resetDungeonFloor(d);
    const n = d.floor,
      last = n >= dungeonDepth(d),
      map = d.map,
      room = DG.roomNow(map),
      gimmick = dungeonGimmickFor(d),
      loreLines = DUNGEON_LORE[DG.typeInfo(d).base],
      // 0.5.24 — 1~2막은 기본 5줄(층 1~5), 3~4막은 심층 단서 5줄(6~10번째)을 읽어 후반에도 새 단서가 나온다.
      loreShift = actForStory(c).id >= 3 ? 5 : 0,
      loreLine = loreLines[(n - 1 + loreShift) % loreLines.length];
    game.location = d.name + ' · 지하 ' + n + '층';
    clear();
    $('#story-title').textContent = `${d.field.name}의 ${d.name}`;
    $('#location-kicker').textContent =
      d.field.name + ' · 지하 ' + n + '층' + (gimmick ? ' · ' + gimmick.name : '');
    showDungeonMap(d);
    if (note) log(note);
    else {
      log(`지하 ${n}층에 들어섭니다. ${map.fork ? '외길을 따라 걷자 앞이 두 갈래로 나뉩니다.' : '갈라진 길 끝마다 방이 있습니다.'}${last ? ' 더 내려가는 길은 없습니다.' : ''}`);
      log(loreLine);
      if (gimmick) log(`${gimmick.line}`);
      if (d.lair) log('이 층 안쪽에서 무거운 숨소리가 울립니다. 우두머리가 깃들어 있습니다.', 'system');
    }
    const done = text => {
      room.done = true;
      d.event = null;
      render();
      showDungeonFloor(text);
    };
    const back = () => {
      if (!map.fork) return button('왔던 방으로 물러난다', '이 방은 나중에 다시 들를 수 있다', () => dungeonStep(map.prev, '문을 닫고 왔던 방으로 돌아왔습니다.'));
      const to = map.prev !== map.at && room.links.includes(map.prev) ? map.prev : room.links[0];
      button('왔던 길로 물러난다', '그 길목에 다른 괴물이 와 있을 수 있다', () => dungeonStep(to));
    };
    if (!room.done) {
      if (room.roam) {
        log('되돌아온 길목을 다른 괴물이 막고 있습니다.');
        button('괴물과 맞선다', '쓰러뜨려야 길목을 지날 수 있다', () => fightDungeonRoom(d));
        return back();
      }
      if (room.kind === 'monster') {
        log(room.guard ? '허리에 쇠열쇠를 찬 열쇠지기가 문 앞을 지키고 있습니다.' : '방 안의 괴물이 아직 이쪽을 노려보고 있습니다.');
        button(room.guard ? '열쇠지기와 맞선다' : '괴물과 맞선다', room.guard ? '쓰러뜨리면 보물방 열쇠를 얻는다' : '쓰러뜨려야 방을 지날 수 있다', () => fightDungeonRoom(d));
        return back();
      }
      if (room.kind === 'incident') return showDungeonIncident(d, room, done);
      if (room.kind === 'chest' && map.fork) {
        log('길 끝 벽감에 쇠테를 두른 상자가 놓여 있습니다. 먼지 위에 사람 손자국은 없습니다.');
        button('상자를 연다', dropGradeCap(dungeonEventField(d).region.level) >= 3 ? '전리품이나 희귀 등급 이상의 장비를 얻는다' : '전리품이나 쓸 만한 장비를 얻는다', () => done(openForkChest(d)));
        return back();
      }
      if (room.kind === 'chest') {
        log('먼지 쌓인 상자 하나가 벽감에 놓여 있습니다. 자물쇠는 이미 삭았습니다.');
        button('상자를 연다', '은화와 쓸 만한 물건을 찾는다', () => {
          const field = dungeonEventField(d),
            roll100 = Math.random(),
            item = roll100 < 0.12 ? rollEquipDropId({ level: field.region.level, gradeLabel: '강화' }) : roll100 < 0.75 ? ['hpSmall', 'mpSmall', 'wildHerbs'][Math.floor(Math.random() * 3)] : '',
            got = applyFieldOutcome({ gold: l => 5 + l * 1.5, item }, field);
          done(`상자를 열었습니다. ${got}`);
        });
        return button('손대지 않는다', '이 방을 그냥 지난다', () => done('상자를 그대로 두고 지나갑니다.'));
      }
      if (room.kind === 'trap') {
        log('방 가운데 바닥 돌이 엇갈려 놓여 있습니다. 벽의 구멍마다 녹슨 화살촉이 보입니다.');
        const dc = Math.max(6, 9 + Math.floor(dungeonEventField(d).region.level * 0.5)),
          attempt = (stat, label, sub) =>
            button(label, sub, () => {
              const r = roll(stat, dc),
                got = applyFieldOutcome(r.success ? { xp: l => 8 + l * 2 } : { hpLoss: 0.09, xp: l => 2 + Math.floor(l / 2) }, dungeonEventField(d));
              done(`${rollOutcomeLine(r, '함정 넘기')} ${r.success ? '돌 하나 울리지 않고 건넜습니다.' : '화살이 어깨를 스쳤지만 함정은 멎었습니다.'}${got ? ' · ' + got : ''}`);
            });
        attempt('agility', '발끝으로 건너간다', `${DATA.stats.agility}으로 넘는다 — 어긋나면 화살을 맞는다`);
        attempt('intelligence', '장치를 멈춘다', `${DATA.stats.intelligence}으로 푼다 — 어긋나면 화살을 맞는다`);
        return back();
      }
      if (room.kind === 'spring') {
        log('바위틈에서 맑은 샘이 솟아 돌그릇에 고입니다. 바닥에 동전 몇 닢이 가라앉아 있습니다.');
        button('샘물을 마신다', '생명력과 마력을 되찾는다 · 한 번뿐', () => {
          const got = applyFieldOutcome({ healHp: 0.3, healMp: 0.25 }, d.field);
          done(`찬물이 몸속까지 스밉니다.${got ? ' ' + got : ''}`);
        });
        button('아껴 두고 지나간다', '돌아와서 마실 수 있다', () => dungeonStep(map.prev, '샘을 뒤로하고 왔던 방으로 돌아왔습니다.'));
        return;
      }
      if (room.kind === 'vault') {
        log('쇠문 안쪽에 드라고니아의 봉인이 찍힌 궤짝이 놓여 있습니다.');
        button('보물 궤짝을 연다', '장비를 반드시 얻는다', () => {
          const field = dungeonEventField(d),
            cap = dropGradeCap(field.region.level),
            item = rollEquipDropId({ level: field.region.level, gradeLabel: '정예' }, Math.max(1, Math.random() < 0.35 ? cap : cap - 1));
          done(`봉인을 뜯고 궤짝을 열었습니다. ${applyFieldOutcome({ gold: l => 12 + l * 3, item }, field)}`);
        });
        return;
      }
      if (room.kind === 'lair') {
        log('무거운 돌문이 반쯤 열려 있습니다. 숨을 고르고 들어갈 수 있습니다.');
        button('우두머리에게 맞선다', `지하 ${n}층의 주인 · 쓰러뜨리면 장비를 반드시 남긴다`, () => fightDungeonBoss(d));
        return back();
      }
    }
    if (room.kind === 'stairs') {
      room.done = true;
      if (!d.questCounted) {
        d.questCounted = true;
        advanceDelveQuests();
      }
      button('지하 ' + (n + 1) + '층으로 내려간다', '아래는 더 위험하고 얻는 것도 크다', () => descendDungeonFloor(d));
    }
    if (room.kind === 'lair' && last && !d.fromTown)
      button('우두머리를 물리치고 다음 길로 건너간다', '전리품을 챙겨 여정을 계속한다', () => leaveDungeon('', true));
    if (map.fork) {
      const ways = DG.branches(map);
      if (ways.length && (note || room.depth)) log(`길이 다시 왼쪽과 오른쪽으로 나뉩니다. (${['첫', '두', '세'][room.depth]} 번째 갈림길)`);
      for (const i of ways) {
        const next = map.rooms[i],
          memo = DG.trailMemo(map, i);
        button(
          next.seen ? `${next.side} · ${memo.text}` : `${next.side}로 들어선다`,
          next.seen ? (memo.spent ? '가 본 길 — 더 볼 것이 없다' : '가 본 길 — 아직 남은 것이 있다') : '어둠에 잠겨 끝이 보이지 않는다',
          () => dungeonStep(i)
        );
      }
      if (room.parent !== null) {
        const other = map.rooms[room.parent].links.find(i => i !== map.at && map.rooms[i].parent === room.parent);
        button('왔던 갈림길로 되돌아간다', `${other === undefined ? '' : `${map.rooms[other].side}: ${DG.trailMemo(map, other).text || '안 가 본 길'} · `}다른 괴물이 와 있을 수 있다`, () => dungeonStep(room.parent));
      }
    }
    /* 이어진 방으로 가는 길 */
    for (const i of map.fork ? [] : room.links) {
      const next = map.rooms[i],
        locked = next.kind === 'vault' && !next.seen && !map.key;
      button(
        `${DG.dirTo(map, i)} ${next.seen ? `${josa(DG.nameOf(next), '으로/로')} 돌아간다` : '문으로 간다'}`,
        locked ? '잠겨 있다 — 이 층의 열쇠지기가 열쇠를 지녔다' : next.seen ? (next.done ? '이미 살핀 곳' : '아직 끝나지 않은 곳') : DG.hintOf(next),
        () => dungeonStep(i),
        { disabled: locked }
      );
    }
    const restHpRate = 0.1,
      restMpRate = 0.05,
      ambushRate = 0.4;
    button('잠시 휴식한다', isRested() ? RESTED_TEXT : '숨을 돌린다 — 들키면 괴물의 습격을 받을 수 있다', () => {
      if (Math.random() < ambushRate) {
        const pool = dungeonMonsterPool(d),
          id = pool[Math.floor(Math.random() * pool.length)];
        d.event = 'ambush';
        log(
          '휴식 중 ' + josa(W.monsters[id].name, '이/가') + ' 습격했습니다. 회복하지 못한 채 전투가 시작됩니다.',
          'system'
        );
        startCombat(dungeonMonsterId(d, id), d.name + ' 지하 ' + d.floor + '층', 'dungeon-floor');
        return;
      }
      const hp = Math.min(Math.ceil(game.maxHp * restHpRate), game.maxHp - game.hp),
        mp = Math.min(Math.ceil(game.maxMp * restMpRate), game.maxMp - game.mp);
      game.hp += hp;
      game.mp += mp;
      render();
      showDungeonFloor(
        '괴물을 만나지 않고 휴식했습니다. 생명력 ' + hp + ', 마력 ' + josa(mp, '을/를') + ' 회복했습니다.'
      );
    }, { disabled: isRested() });
    button('던전 밖으로 물러난다', d.fromTown ? '발길을 돌려 마을로 나간다' : '발길을 돌려 필드로 나간다', () => {
      d.field.dungeonVisited = Boolean(d.bossDefeated);
      leaveDungeon(d.name + '에서 필드로 돌아왔습니다.');
    });
  }
  /* 지도를 이야기 위에 붙인다. 이웃한 방은 지도에서 눌러도 갈 수 있다. */
  function showDungeonMap(d) {
    const feed = $('#story-feed');
    if (!feed?.append) return;
    const card = document.createElement('div');
    card.className = 'dungeon-map-card';
    card.innerHTML = DG.mapHtml(d);
    feed.append(card);
    const go = e => {
      if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      const i = Number(e.target?.closest?.('.dm-room.is-near')?.dataset?.room);
      const here = DG.roomNow(d.map);
      if (!Number.isInteger(i) || game.campaign?.dungeon !== d || !here.links.includes(i)) return;
      e.preventDefault?.();
      if (!here.done && i !== d.map.prev) return showDungeonFloor(d.map.fork ? '이곳의 일을 마쳐야 더 나아갈 수 있습니다.' : '이 방의 일을 마쳐야 더 나아갈 수 있습니다.');
      if (d.map.rooms[i].kind === 'vault' && !d.map.rooms[i].seen && !d.map.key) return showDungeonFloor('쇠문은 잠겨 있습니다. 이 층의 열쇠지기가 열쇠를 지녔습니다.');
      dungeonStep(i);
    };
    card.addEventListener?.('click', go);
    card.addEventListener?.('keydown', go);
  }
  function dungeonStep(i, note = '') {
    const d = ensureCampaign().dungeon,
      map = d.map,
      room = map.rooms[i];
    if (!room) return showDungeonFloor(note);
    map.prev = map.at;
    map.at = i;
    const first = !room.seen;
    room.seen = true;
    d.event = null;
    if (map.fork) {
      /* 갈림길 — 되돌아온 길목에는 다시 괴물이 나타나기도 한다. 계단·상자·막다른 길에는 오지 않는다. */
      if (!first && room.done && ['entry', 'monster'].includes(room.kind) && Math.random() < DG.FORK_ROAM) {
        room.done = false;
        room.roam = true;
      }
      if (room.roam || (room.kind === 'monster' && !room.done)) {
        clear();
        log(room.roam ? '되돌아온 길목에 다른 괴물이 들어와 있습니다.' : first ? `${josa(room.side, '으로/로')} 들어서자 어둠 속에서 괴물이 길을 막아섭니다.` : '아까 달아났던 길목에 괴물이 그대로 버티고 있습니다.');
        return fightDungeonRoom(d);
      }
      if (first && room.kind === 'dead') {
        room.done = true;
        note = FORK_DEAD_ENDS[Math.floor(Math.random() * FORK_DEAD_ENDS.length)];
      }
      if (!note && room.done && room.kind !== 'stairs') note = map.at ? `${josa(DG.nameOf(room), '으로/로')} 돌아왔습니다.` : '들어온 길목으로 돌아왔습니다.';
      return showDungeonFloor(note || (room.kind === 'stairs' ? '길 끝에서 아래로 이어지는 계단을 찾았습니다.' : '조심스레 길 끝으로 다가갑니다.'));
    }
    if (first && room.kind === 'monster') return fightDungeonRoom(d);
    showDungeonFloor(note || (room.kind === 'stairs' ? '아래로 이어지는 계단을 찾았습니다.' : room.done ? `${josa(DG.nameOf(room), '으로/로')} 돌아왔습니다.` : '조심스레 문을 밀고 들어섭니다.'));
  }
  const FORK_DEAD_ENDS = [
    '무너진 돌무더기가 길을 막고 있습니다. 막다른 길입니다. 되돌아가는 수밖에 없습니다.',
    '길이 점점 좁아지더니 맨벽으로 끝납니다. 벽에는 먼저 온 이가 손톱으로 그은 자국뿐입니다.',
    '발밑이 끊기고 바닥 없는 틈이 입을 벌립니다. 건널 길이 없습니다. 막다른 길입니다.'
  ];
  /* 갈림길 끝의 상자 — 희귀 10% · 영웅 5% · 전설 1%, 나머지는 은화와 잡화. */
  function openForkChest(d) {
    const field = dungeonEventField(d),
      rolled = DG.forkChestGrade(),
      /* 다른 드랍과 같이 그 레벨에서 나올 수 있는 등급까지만 — 넘치면 그 레벨에 맞는 등급으로 준다 */
      grade = Math.min(rolled, dropGradeCap(field.region.level));
    let id = null;
    for (let i = 0; grade && !id && i < 20; i++) id = rollEquipDropId({ level: field.region.level }, grade);
    if (id) return `상자 안에서 ${itemGradeName(grade)} 등급의 장비가 빛을 냅니다! ${applyFieldOutcome({ gold: l => 5 + l * 1.5, item: id }, field)}`;
    const goods = FIELD_CHEST_GOODS[Math.floor(Math.random() * FIELD_CHEST_GOODS.length)];
    return `상자 안에 전리품이 들어 있습니다. ${applyFieldOutcome({ gold: l => 8 + l * 2.5, item: goods }, field)}`;
  }
  const itemGradeName = grade => ({ 1: '일반', 2: '고급', 3: '희귀', 4: '영웅', 5: '전설' })[grade];
  function fightDungeonRoom(d) {
    const room = DG.roomNow(d.map),
      pool = dungeonMonsterPool(d),
      strong = room.guard ? pool.filter(id => ['강화', '정예'].includes(normalizeMonsterGradeLabel(W.monsters[id].gradeLabel))) : [],
      list = strong.length ? strong : pool;
    d.event = 'monster';
    startCombat(dungeonMonsterId(d, list[Math.floor(Math.random() * list.length)]), d.name + ' 지하 ' + d.floor + '층', 'dungeon-floor');
  }
  function showDungeonIncident(d, room, done) {
    const evAll = dungeonEventPool(d),
      ev = evAll.find(e => e.id === room.eventId) || pickDungeonEvent(d),
      evField = dungeonEventField(d),
      evLevel = evField.region.level || 1,
      evDc = Math.max(6, 9 + Math.floor(evLevel * 0.5) + (ev.dcMod || 0)),
      evStatLabel = DATA.stats[ev.stat] || ev.stat;
    room.eventId = ev.id;
    d.event = 'incident';
    log(ev.text);
    log(
      `${ev.title} — ${evStatLabel} 솜씨가 통하면 보상을, 통하지 않으면 작은 대가를 치릅니다. 깊은 층일수록 얻는 것도 큽니다.`,
      'system'
    );
    button(ev.action, `${evStatLabel}으로 맞선다 — 잘 풀리면 보상, 어긋나면 작은 대가`, () => {
      const r = roll(ev.stat, evDc),
        outcome = r.success ? ev.success : ev.failure,
        gained = applyFieldOutcome(outcome, evField);
      done(`${rollOutcomeLine(r, ev.checkLabel || ev.title)}${gained ? ' · ' + gained : ''}`);
      log(outcome.text);
    });
    button('건드리지 않고 지나친다', '이 자리를 그대로 두고 탐험을 이어간다', () => done('그대로 두고 방을 지나갑니다.'));
  }
  function fightDungeonBoss(d) {
    const n = d.floor,
      last = n >= dungeonDepth(d);
    d.event = 'boss';
    const deep = n >= 5,
      /* 앞 구간으로 되돌아가 약한 우두머리만 거듭 잡지 못하도록, 레벨은 구간과 내 레벨 가운데 높은 쪽을 따르되
       * 구간보다 네 레벨까지만 오른다. 떨어지는 장비의 등급도 이 레벨을 따른다. */
      level = Math.min(d.field.region.level + 4, Math.max(d.field.region.level, game.level)) + (deep ? 2 : n >= 4 || last ? 1 : 0),
      // 0.5.16(#2110) — 보스 레벨에 맞는 등급 상한(이전: +1로 한 등급 높은 장비를 줌)
      bossGrade = itemGradeForLevel(level),
      bossTier = Math.max(2, monsterTierForLevel(level)),
      bossInfo = monsterTierInfo(bossTier),
      caveBossTable = {
        cave: {
          2: { name: '동굴의 산적 두목', category: '인간형', species: '산적' },
          3: { name: '석조 파수자', category: '구성체', species: '골렘' },
          4: { name: '고대 파수자', category: '구성체', species: '골렘' }
        },
        crypt: {
          2: { name: '무덤의 구울 대장', category: '언데드형', species: '구울' },
          3: { name: '왕릉의 망령 기사', category: '언데드형', species: '망령 기사' },
          4: { name: '왕릉의 리치 군주', category: '언데드형', species: '리치' }
        }
      },
      own = DG.TYPES[d.type]?.boss,
      bossDef = ['cave', 'crypt'].includes(DG.typeOf(d.type))
        ? caveBossTable[DG.typeOf(d.type)][bossTier] || caveBossTable.cave[3]
        : { name: own[0], category: own[1], species: own[2] };
    DATA.items['cave-boss-cache'] = {
      name: d.field.name + ' 우두머리의 봉인 궤짝',
      group: '전리품',
      value: Math.max(60, level * 20),
      description: '평범한 전리품보다 훨씬 값진 우두머리의 봉인 궤짝'
    };
    DATA.monsters.caveBoss = {
      name: d.field.name + '의 ' + bossDef.name,
      ...bossStatsFor(deep ? 'lairDeep' : 'lair', level),
      loot: 'cave-boss-cache',
      drops: ['longsword', 'greatsword', 'axe', 'staff', 'armor', 'shield'].map(type =>
        gearId(type, bossGrade)
      ),
      level,
      tier: bossTier,
      gradeLabel: '보스',
      tierName: bossInfo.title,
      minLevel: bossInfo.minLevel,
      maxLevel: bossInfo.maxLevel,
      stage: bossInfo.stage,
      stageLabel: bossInfo.stageLabel,
      category: bossDef.category,
      species: bossDef.species,
      isBoss: true,
      lairFloor: n
    };
    startCombat('caveBoss', d.name + ' 지하 ' + n + '층 · ' + DATA.monsters.caveBoss.name, 'dungeon-boss');
  }
  function returnToLastInn(fromSeal = false) {
    const c = ensureCampaign(),
      town = c.lastTown || c.currentTown;
    if (!town) {
      openCampaign();
      return;
    }
    c.currentTown = town;
    c.kingdom = town.kingdom;
    c.kingdomIndex = W.kingdoms.findIndex(k => k.id === town.kingdom);
    c.townIndex = Math.max(0, Number.isFinite(town.routeIndex) ? town.routeIndex : 0);
    c.fieldStep = 0;
    c.fieldTarget = randomFieldCount(c.townIndex);
    c.currentField = null;
    c.currentRegion = null;
    c.dungeon = null;
    c.rumor = null;
    game.hp = 1;
    if (!fromSeal) {
      c.grit = Math.min(5, (c.grit || 0) + 1);
      c.gritTown = town.id;
    }
    showInn(
      town,
      `쓰러진 당신은 마지막으로 머문 마을 여관에서 깨어났습니다. 생명력은 1입니다.${fromSeal ? '' : ` 이를 악물자 오기가 솟습니다 — 다음 마을에 닿을 때까지 공격력 +${c.grit * 8}% · 받는 피해 -${c.grit * 6}%.`}`
    );
    render();
  }
  /* 0.5.35 — 싸우지 않고 지나간 길목도 경험을 남긴다.
   * 전투를 피할 수 있게 되면서 레벨이 뒤처져 후반 전투가 길어지던 것을 메운다.
   * 전리품·은화는 주지 않으므로 싸워서 얻는 쪽이 여전히 낫다. */
  function awardPassageXp(field, ratio, line) {
    const lv = Math.max(1, field?.region?.level || fieldLevel() || 1),
      xp = Math.max(1, Math.round((8 + 5 * lv) * ratio));
    gainXp(xp);
    log(`${line} 경험 ${xp}을 얻었습니다.`, 'system');
    render();
  }
  /* 0.5.35 — 길 위에서 출발했던 마을로 되돌아간다. 구간 진행만 초기화한다(다음 마을 호의는 남겨 둔다). */
  /* ===== 0.5.38 — 지나온 마을로 되돌아가기 =====
   * 원정로는 앞으로만 나아갈 수 있었다. 그런데 상점은 고급(2등급)까지만 팔고,
   * 희귀(3등급) 이상은 사냥과 세공으로만 얻는다. 한 구간에서 재료를 못 모은 채 다음 구간으로 넘어가면
   * 괴물은 세지고 장비는 그대로라 되돌릴 길이 없었다.
   * 이제 이미 들렀던 앞 구간 마을로 돌아가 그 구간을 다시 걸을 수 있다. */
  function visitedEarlierTowns(c = ensureCampaign()) {
    const cur = townRouteIndex(c),
      far = routeGroupOf(cur);
    return (c.visitedTowns || [])
      .map(id => W.villages.find(v => v.id === id))
      .filter(v => v && v.routeIndex !== cur && routeGroupOf(v.routeIndex) <= far)
      .sort((a, b) => W.villages.findIndex(x => x.id === a.id) - W.villages.findIndex(x => x.id === b.id));
  }
  function travelToVisitedTown(dest, note) {
    const c = ensureCampaign();
    if (!dest) return showTown();
    c.currentTown = dest;
    c.legDest = null;
    c.kingdom = dest.kingdom;
    c.kingdomIndex = W.kingdoms.findIndex(k => k.id === dest.kingdom);
    c.townIndex = dest.routeIndex;
    c.fieldStep = 0;
    c.fieldTarget = randomFieldCount(dest.routeIndex);
    c.rumor = null;
    c.currentField = null;
    c.currentRegion = null;
    c.dungeon = null;
    rollTownMood(c, dest);
    showTown(note);
  }
  /* ===== 0.5.38 — 이름난 괴물 사냥 =====
   * 길목에는 우두머리가 나오지 않고 관문 수호자는 한 번뿐이라, 희귀 이상 장비를 노릴 길이 없었다.
   * 희귀(3등급) 장비가 나올 수 있는 구간(권장 Lv10+)의 마을에서는 정예·우두머리를 골라 쫓을 수 있다.
   * 쓰러뜨리면 희귀 이상 장비 하나가 반드시 나온다. 등급 상한은 그 구간 레벨을 따른다.
   * 마을 방문마다 한 번, 추적비가 든다. */
  const HUNT_MIN_GRADE = 3;
  function huntFee(town) {
    return 10 + (town?.level || 1) * 3;
  }
  function huntTargets(town) {
    if (!town || dropGradeCap(town.level) < HUNT_MIN_GRADE) return [];
    const pool = spawnableMonsterIds(town.level).filter(id => ['정예', '보스'].includes(W.monsters[id]?.gradeLabel));
    if (!pool.length) return [];
    const serial = ensureCampaign().moodSerial || 0;
    const pick = list => (list.length ? list[(serial + town.routeIndex) % list.length] : null);
    return [
      pick(pool.filter(id => W.monsters[id].gradeLabel === '정예')),
      pick(pool.filter(id => W.monsters[id].gradeLabel === '보스'))
    ].filter(Boolean);
  }
  function huntKey(c, town) {
    return `${town.id}:${c.moodSerial || 0}`;
  }
  function huntAvailable(town, c = ensureCampaign()) {
    return c.lastHunt !== huntKey(c, town) && huntTargets(town).length > 0;
  }
  function huntRewardId(monster) {
    const cap = dropGradeCap(monster.level || 1),
      grade = Math.min(cap, Math.max(HUNT_MIN_GRADE, rollDropGrade(monster)));
    return rollEquipDropId(monster, grade);
  }
  function startHunt(id) {
    const c = ensureCampaign(),
      town = c.currentTown,
      fee = huntFee(town);
    if (!huntAvailable(town, c)) return showTown('이 마을의 현상 수배는 이번에는 더 없습니다.');
    if (game.gold < fee) return showHunt(town, `추적비 ${fee}닢이 모자랍니다.`);
    game.gold -= fee;
    c.lastHunt = huntKey(c, town);
    c.currentRegion = null;
    log(`길잡이에게 은화 ${fee}닢을 쥐여 주고 ${W.monsters[id].name}의 자취를 따라갑니다.`, 'system');
    render();
    startCombat(id, `현상 사냥 · ${W.monsters[id].name}`, 'hunt-won');
  }
  function showHunt(town, note = '') {
    const targets = huntTargets(town);
    if (!targets.length) return showTown(note);
    game.location = `${town.name} · 현상 게시판`;
    clear();
    $('#story-title').textContent = '이름난 괴물 사냥';
    $('#location-kicker').textContent = `${town.name} · 권장 레벨 ${town.level}`;
    render();
    if (note) log(note, 'system');
    log('게시판에 못 박힌 양피지마다 이름난 괴물의 생김새가 적혀 있습니다. 평범한 길짐승이 아닙니다.');
    log(
      `쓰러뜨리면 희귀 등급 이상 장비 하나를 반드시 얻습니다. 추적비 ${huntFee(town)}닢 · 마을을 한 번 들를 때마다 한 번.`,
      'system'
    );
    for (const id of targets) {
      const m = W.monsters[id],
        boss = m.gradeLabel === '보스';
      button(
        `${boss ? '우두머리' : '흉포한 놈'} · ${josa(m.name, '을/를')} 쫓는다`,
        `Lv ${m.level} · ${boss ? '몹시 위험 · 더 높은 등급이 잘 나온다' : '위험'} · 추적비 ${huntFee(town)}닢`,
        () => startHunt(id)
      );
    }
    button('게시판 앞을 떠난다', `${town.name}에 머문다`, () => showTown());
  }
  function showPastTowns(town) {
    const c = ensureCampaign(),
      earlier = visitedEarlierTowns(c);
    game.location = `${town.name} · 왔던 길`;
    clear();
    $('#story-title').textContent = '왔던 길을 되짚는다';
    $('#location-kicker').textContent = `${town.name} · 지나온 마을 ${earlier.length}곳`;
    render();
    log(
      '지나온 마을로 돌아가 그 구간을 다시 걸을 수 있습니다. 괴물의 레벨이 낮아 전투는 수월하지만, 떨어지는 장비의 등급도 그 구간에 묶입니다.'
    );
    log(
      '되돌아가는 값은 세공 재료입니다 — 앞 구간의 전리품으로 지금 장비를 한 등급 올릴 수 있습니다. 대장간은 적힌 재료보다 좋은 전리품도 받습니다.',
      'system'
    );
    for (const v of earlier)
      button(
        `${v.name}로 돌아간다`,
        `${v.kind} · 권장 레벨 ${v.level} 안팎 · 여기서부터 길을 다시 걷는다`,
        () => travelToVisitedTown(v, `왔던 길을 되짚어 ${v.name}에 돌아왔습니다. 이 구간을 다시 걷습니다.`)
      );
    button('생각을 접는다', `${town.name}에 머문다`, () => showTown());
  }
  function returnToPreviousTown() {
    const c = ensureCampaign(),
      town = c.currentTown;
    if (!town) return;
    c.fieldStep = 0;
    c.fieldTarget = randomFieldCount(c.townIndex);
    c.rumor = null;
    c.currentField = null;
    c.currentRegion = null;
    c.dungeon = null;
    rollTownMood(c);
    showTown(`왔던 길을 되짚어 ${town.name}에 돌아왔습니다.`);
  }
  function showField(field, note = '') {
    const c = ensureCampaign(),
      dest = getLegDestinations(c),
      o = field;
    game.location = o.name;
    clear();
    $('#story-title').textContent = o.name;
    $('#location-kicker').textContent =
      `${o.region.kingdomName} ${o.region.name}` +
      (dest ? ` · ${dest.name}까지 ${c.fieldStep + 1}/${c.fieldTarget}` : '');
    render();
    const npc = npcNames[(c.visitedFields + c.townIndex) % npcNames.length];
    log(
      o.region.kingdomName +
        '의 ' +
        o.region.biome +
        ' 변경지에서 ' +
        o.name +
        '에 이르렀습니다. ' +
        o.terrain +
        ' 지형이 길을 좁힙니다. 길잡이 ' +
        josa(npc, '이/가') +
        ' 주변 발자국을 살핍니다.' +
        (field.rumor
          ? ' 광장 소문대로 ' +
            field.rumor.monster +
            ' 흔적과 ' +
            josa(field.rumor.item, '이/가') +
            ' 이 근처에 있습니다.'
          : '')
    );
    if (note) log(note, 'system');
    /* 0.5.40 — 길 위의 길잡이도 일을 맡긴다. 그가 선 자리에서 받고, 가까운 마을에서 보고한다. */
    {
      const guideTown = c.currentTown || W.villages[0],
        guide = { role: 'guide', title: '길잡이', name: npc, townId: guideTown.id, townName: guideTown.name },
        mine = activeQuests(c).filter(q => q.giver.role === 'guide'),
        offer = mine.length
          ? null
          : makeQuest(guideTown, guide, (c.questSerial || 0) + c.visitedFields, c);
      for (const q of mine) {
        const p = questProgress(q);
        log(`길잡이에게 맡은 일 — ${questGoalText(q)}${p.ready ? ' · 마을 광장에서 전령 편에 보고하면 된다' : ''}`, 'system');
      }
      if (offer) {
        const full = activeQuests(c).length >= QUEST_LIMIT;
        button(
          `길잡이의 부탁을 듣는다 · ${offer.title}`,
          `${QUEST_KIND_LABELS[offer.kind]} · ${questGoalText(offer)} · 보상 ${questRewardText(offer)}${full ? ` · 이미 ${QUEST_LIMIT}건을 맡고 있다` : ''}`,
          () => {
            const ok = acceptQuest({ ...offer, giver: guide, id: `guide:${offer.id}` }, c);
            showField(field, ok ? `길잡이의 부탁을 맡았습니다. ${questGoalText(offer)}` : '더 맡을 수 없습니다.');
          },
          { disabled: full }
        );
      }
    }
    if (field.monsterDefeated && !field.specialEventRolled) {
      field.specialEventRolled = true;
      if (Math.random() < 0.05)
        field.specialEvent = ['hungry-elder', 'wounded-courier', 'old-shrine'][Math.floor(Math.random() * 3)];
    }
    if (field.specialEvent && !field.specialEventResolved) {
      if (field.specialEvent === 'hungry-elder') {
        log('길가에 굶주린 노인이 쓰러져 있습니다. “여행자여, 가진 은화 조금만 나눠 주겠소?”');
        const elderRewardChance = Math.min(0.85, 0.4 + luckChanceBonus()),
          elderLuck = Math.round(luckChanceBonus() * 100);
        button('은화를 나누어 도와준다', '가진 은화의 일부를 나누어 드린다', () => {
          let gift = 0;
          if (game.gold > 0) {
            gift = Math.min(
              game.gold,
              Math.max(1, Math.floor((game.gold * (1 + Math.floor(Math.random() * 20))) / 100))
            );
            game.gold -= gift;
          }
          let reward = '노인은 고맙다는 말만 남기고 길을 떠났습니다. 보상은 없었습니다.';
          if (Math.random() < elderRewardChance) {
            const id = ['hpSmall', 'mpSmall', 'wildHerbs'][Math.floor(Math.random() * 3)];
            if (addItem(id)) reward = '노인이 답례로 ' + josa(DATA.items[id]?.name || id, '을/를') + ' 건넸습니다.';
            else reward = '노인이 답례를 건넸지만 보따리가 가득 차 챙기지 못했습니다.';
          }
          field.specialEventResolved = true;
          render();
          showField(field, '은화 ' + gift + '닢을 나누었습니다. ' + reward);
        });
        button('정중히 사양하고 길을 간다', '가진 은화를 보존한다', () => {
          field.specialEventResolved = true;
          showField(field, '노인에게 미안하다고 말하고 길을 이어갑니다.');
        });
      } else if (field.specialEvent === 'wounded-courier') {
        log('다친 왕실 전령이 길가에서 도움을 청합니다. 찢어진 가방에는 봉인된 편지가 남아 있습니다.');
        button('전령을 치료하고 편지를 전달한다', '지혜를 짜내 전령을 돕는다', () => {
          const r = roll('intelligence', 9 + Math.floor(o.region.level * 0.4));
          resultLine(r, '전령 돕기');
          field.specialEventResolved = true;
          if (r.success) {
            gainXp(5 + o.region.level);
            const id = Math.random() < 0.5 ? 'hpSmall' : 'mpSmall';
            addItem(id);
            showField(field, '전령이 감사 인사와 ' + josa(DATA.items[id].name, '을/를') + ' 건넸습니다.');
          } else showField(field, '전령을 안전한 곳으로 옮겼지만 편지는 빗물에 젖어 읽을 수 없었습니다.');
        });
        button('위험을 피하고 지나간다', '전령에게 길을 알려주고 떠난다', () => {
          field.specialEventResolved = true;
          showField(field, '전령에게 가까운 초소 방향을 알려주고 길을 이어갑니다.');
        });
      } else {
        log('풀숲 사이로 오래된 별의 제단이 드러났습니다. 희미한 룬이 아직 빛을 품고 있습니다.');
        button('제단의 룬을 살펴본다', '룬의 뜻을 읽어 낸다 — 경험 또는 뜻밖의 위협', () => {
          const r = roll('intelligence', 10 + Math.floor(o.region.level * 0.45));
          resultLine(r, '낡은 제단 조사');
          field.specialEventResolved = true;
          if (r.success) {
            gainXp(7 + o.region.level);
            showField(field, '룬의 뜻을 풀어 경험을 얻었습니다. 제단은 작은 생명력을 북돋았습니다.');
            game.hp = Math.min(game.maxHp, game.hp + Math.ceil(game.maxHp * 0.05));
            render();
          } else {
            showField(field, '룬이 반응해 주변 괴물이 달려듭니다.');
            const id = pickFieldMonster(o.region, o.region.level || fieldLevel(c), o.terrainClass || o);
            if (id) startCombat(id, DATA.monsters[id].name, 'field-rest');
          }
        });
        button('제단을 건드리지 않고 떠난다', '안전을 택한다', () => {
          field.specialEventResolved = true;
          showField(field, '제단을 그대로 두고 길을 이어갑니다.');
        });
      }
      return;
    }
    if (field.encounter === 'tracks' && !field.monsterDefeated && !field.fled) {
      /* 0.5.35 — 흔적만 남은 길목: 쫓아 사냥할지, 피해 갈지 고른다. */
      log('발자국을 따라가면 괴물과 맞붙게 되지만, 조용히 지나가면 싸우지 않고 길을 벌 수 있습니다.');
      button('흔적을 쫓아 괴물을 사냥한다', '먼저 덮치는 만큼 경험과 은화를 더 얻는다', () => {
        field.trackBonus = true;
        fightField(field);
      });
      button(
        '괴물을 피해 길을 서두른다',
        dest ? `싸우지 않고 ${dest.name} 방면 다음 길목으로 나아간다` : '싸우지 않고 여정을 계속한다',
        () => {
          field.avoided = true;
          awardPassageXp(field, 0.6, '발자국의 방향을 읽어 괴물과 마주치지 않고 길을 벌었습니다.');
          advanceField();
        }
      );
      if (c.currentTown)
        button(
          `이전 마을로 돌아간다 · ${c.currentTown.name}`,
          '이번 구간의 진행은 처음부터 다시 걷게 된다',
          returnToPreviousTown
        );
    } else if (!field.monsterDefeated && !field.fled) {
      /* 0.5.29 — 전투 전에만 보이던 죽은 매복·추적 선택지 제거: 괴물과 정면으로 맞선다. */
      button('괴물과 정면으로 맞선다', '이 길목을 지키는 괴물과 맞서 싸운다', () => fightField(field));
    } else {
      const slipped = !field.monsterDefeated;
      log(
        slipped
          ? '괴물은 아직 근처에 있습니다. 숨을 돌리거나 길을 서두를 수 있습니다.'
          : '이 지역을 더 살펴보거나, 잠시 숨을 돌리거나, 다음 길로 이어 갈 수 있습니다.'
      );
      if (slipped) button('괴물에게 다시 맞선다', '따돌린 괴물과 다시 싸운다', () => fightField(field));
      /* 0.9.7 (#10642) — 한 번 조사한 지역도 선택지를 숨기지 않고 몇 번이고 다시 조사할 수 있다. */
      if (!slipped)
        button(
          '현재 지역을 더 깊게 조사한다',
          '이 지역을 다시 더 살핀다 — 예상 못 한 강적이 숨어 있을지 모른다',
          () => exploreField(field)
        );
      button('잠시 휴식한다', isRested() ? RESTED_TEXT : '숨을 돌린다 — 들키면 괴물의 습격을 받을 수 있다', () => {
        const id =
          Math.random() < 0.4
            ? pickFieldMonster(o.region, o.region.level || fieldLevel(c), o.terrainClass || o)
            : null;
        if (id) {
          log(
            '휴식 중 ' +
              DATA.monsters[id].name +
              '에게 습격당했습니다! 회복하지 못한 채 전투가 시작됩니다.',
            'system'
          );
          startCombat(id, '휴식 중 기습', 'field-rest');
          return;
        }
        const hp = Math.min(Math.ceil(game.maxHp * 0.1), game.maxHp - game.hp),
          mp = Math.min(Math.ceil(game.maxMp * 0.05), game.maxMp - game.mp);
        game.hp += hp;
        game.mp += mp;
        render();
        showField(
          field,
          '몬스터를 만나지 않고 휴식했습니다. 생명력 ' + hp + ', 마력 ' + josa(mp, '을/를') + ' 회복했습니다.'
        );
      }, { disabled: isRested() });
      if (!slipped && field.dungeonAvailable && !field.dungeonVisited)
        button(
          dungeonTypes[DG.typeOf(field.dungeonType)].name + ' 입구를 살핀다',
          '필드에서 발견한 던전 — 아래로 갈수록 위험하다',
          () => enterDungeon(field)
        );
      button(
        '길을 이어간다',
        dest ? `${dest.name} 방면 다음 길목으로 나아간다` : '구간을 마치고 여정을 계속한다',
        advanceField
      );
      if (c.currentTown)
        button(
          `이전 마을로 돌아간다 · ${c.currentTown.name}`,
          '이번 구간의 진행은 처음부터 다시 걷게 된다',
          returnToPreviousTown
        );
    }
    /* 0.9.10 — 세계 지도는 메인 화면 우상단 지도 단축 아이콘으로 열고 닫는다 */
  }
  // ===== 지형별 필드 사건 =====
  // 지형 분류 10종마다 4개씩. 모든 사건은 stat(능력치)과 checkLabel(화면 라벨)을 일치시키고
  // 성공·실패 모두 경험치와 함께 서사·보상·비용을 남긴다. 최근 겪은 사건 ID는 game.campaign.recentFieldEvents에 기록된다.
  const TERRAIN_EVENT_POOLS = {
    water: [
      {
        id: 'water-ford',
        title: '무너진 여울길',
        stat: 'agility',
        checkLabel: '여울 건너기',
        action: '디딤돌을 밟아 여울을 건넌다',
        text: '개울이 불어나 디딤돌이 잠겼습니다. 건너편 모래톱에 떠내려온 꾸러미 하나가 걸려 있습니다. 디딤돌 옆 물속에는 페르소스 시대에 주조한 동전 하나가 반짝이지만, 물살이 너무 빨라 손이 닿지 않습니다.',
        success: {
          text: '발을 헛디디지 않고 여울을 건너 꾸러미를 열었습니다. 마른 약초와 붕대가 물에 젖지 않았습니다.',
          xp: level => 8 + level * 2,
          items: ['wildHerbs', 'bandage']
        },
        failure: {
          text: '디딤돌에서 미끄러져 개울에 빠졌습니다. 꾸러미는 물살을 타 사라졌지만, 물길을 읽는 법을 배웠습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.05
        }
      },
      {
        id: 'water-mist',
        title: '물안개 낀 물가',
        stat: 'intelligence',
        checkLabel: '안개 속 형체 읽기',
        action: '안개 속 형체를 살핀다',
        text: '물안개가 자욱한 물가에서 무언가 번뜩입니다. 안개 너머로 옛 뱃사공의 노랫소리가 들리는 듯합니다.',
        success: {
          text: '안개 속에 버려진 그물과 행인이 흘린 은화를 찾았습니다. 물길의 흐름도 눈에 익었습니다.',
          xp: level => 7 + level * 2,
          gold: level => 1 + Math.floor(level / 4)
        },
        failure: {
          text: '안갯속에서 길을 잃어 한참을 헤맸습니다. 정신을 차리자 마력이 쏙 빠져 있었습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.06
        }
      },
      {
        id: 'water-tide',
        title: '물살이 데려가려는 돌조각',
        stat: 'agility',
        checkLabel: '물살 앞의 손놀림',
        action: '재빨리 손을 뻗어 조각을 낚아챈다',
        text: '발밑 자갈 사이로 낯선 문양의 돌조각이 드러났습니다. 페르소스 시대 뱃사공들이 드래곤의 비늘을 새겨 부적으로 지니던 조각입니다. 물살이 조각을 데려가려 합니다.',
        success: {
          text: '물살에 젖기 전에 조각을 낚아챘습니다. 조각은 오래된 뱃부적처럼 미지근했고, 배낭에서 꺼낸 물약으로 젖은 몸을 추슬렀습니다.',
          xp: level => 8 + level * 2,
          item: () => (Math.random() < 0.5 ? 'hpSmall' : 'mpSmall')
        },
        failure: {
          text: '손이 미끄러져 조각이 물살에 휩쓸렸습니다. 허리를 삐끗해 몸이 무겁습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.05
        }
      },
      {
        id: 'water-echo',
        title: '물결이 전하는 속삭임',
        stat: 'wisdom',
        checkLabel: '물결의 소리 듣기',
        action: '바위에 귀를 대고 물결의 소리를 듣는다',
        text: '물가 바위에 귀를 대면 물결 소리 사이로 지나간 이들의 속삭임이 들립니다. 누군가는 최초의 인간 칼루소스가 213년을 다스리던 드라고니아의 뱃노래를, 누군가는 은잎의 <잃어버린 뿌리의 노래>를 흥얼거리는 듯합니다.',
        success: {
          text: '물결의 리듬에 마음을 맞추자 지친 마력이 천천히 되살아났습니다.',
          xp: level => 6 + level,
          healMp: 0.08
        },
        failure: {
          text: '소리가 머리를 울려 집중이 흐트러졌습니다. 마력이 부쩍 줄었습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.07
        }
      }
    ],
    marsh: [
      {
        id: 'marsh-firefly',
        title: '반딧불이 그린 길',
        stat: 'intelligence',
        checkLabel: '반딧불의 길 읽기',
        action: '반딧불의 움직임을 따라간다',
        text: '습지 위로 반딧불이 길을 그립니다. 불빛을 따라가면 안전한 발자국이 보이지만, 젖은 수렁이 곁을 지킵니다.',
        success: {
          text: '반딧불이 가리킨 마른 땅을 따라 습지를 가로질렀습니다. 도중에 귀한 약초를 건졌습니다.',
          xp: level => 8 + level * 2,
          item: 'wildHerbs'
        },
        failure: {
          text: '불빛을 잘못 따라 수렁에 발이 빠졌습니다. 겨우 빠져나왔지만 옷과 마력이 축축해졌습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.06,
          mpLoss: 0.04
        }
      },
      {
        id: 'marsh-trap',
        title: '수렁 위 가짜 디딤돌',
        stat: 'agility',
        checkLabel: '수렁 건너기',
        action: '나뭇조각을 차례로 밟고 건넌다',
        text: '오래된 나뭇조각이 수렁 위를 잇습니다. 한 칸만 잘못 디디면 빠질 것 같습니다.',
        success: {
          text: '나뭇조각의 썩은 곳을 피해 반대편에 섰습니다. 버려진 행인의 꾸러미에서 붕대를 챙겼습니다.',
          xp: level => 8 + level * 2,
          item: 'bandage'
        },
        failure: {
          text: '나뭇조각이 부러지며 무릎까지 빠졌습니다. 간신히 기어 나와 숨을 돌렸습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.07
        }
      },
      {
        id: 'marsh-reed',
        title: '갈대밭의 갈라진 발자국',
        stat: 'intelligence',
        checkLabel: '갈대밭 발자국 읽기',
        action: '발자국의 주인을 헤아려 본다',
        text: '갈대가 무성한 속에서 짐승 발자국과 사람 발자국이 엇갈립니다. 누군가 이 길을 급히 지나갔습니다. 그 사이에는 돌을 깎아 만든 듯한 가고일·골렘의 발자국도 섞여 있습니다 — 500년 전 ‘붉은 밤’ 이후 처음 보는 자국입니다.',
        success: {
          text: '발자국의 깊이와 간격을 읽어 짐승이 지나간 길을 찾았습니다. 발밑에서 돌을 깎은 발자국의 흔적도 확인했습니다 — 금지된 전승 술식으로 ‘깨어 있는 눈’을 얻은 구성체가 이 길을 지났습니다.',
          xp: level => 10 + level * 2,
          item: field => {
            const mon = W.monsters[field.monsterId],
              drops = (mon?.drops || []).filter(id => DATA.items[id] && !DATA.items[id].heal);
            return drops[Math.floor(Math.random() * drops.length)] || 'wildHerbs';
          }
        },
        failure: {
          text: '괴물 발자국을 사람 발자국으로 착각해 한참을 헛돌았습니다. 다리만 지쳤습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.05
        }
      },
      {
        id: 'marsh-bog',
        title: '독안개 낀 물길',
        stat: 'vitality',
        checkLabel: '독안개 버티기',
        action: '숨을 참고 독안개를 가른다',
        text: '썩은 냄새가 짙은 독안개가 습지를 덮었습니다. 잿빛 심장이 고동치기 시작한 뒤로 검은 재가 섞인 안개가 자주 끼는 듯합니다. 숨을 참고 빠져나가는 것이 상책입니다.',
        success: {
          text: '숨을 참고 독안개를 지나왔습니다. 정신이 맑아지며 마력이 조금 솟구쳤습니다.',
          xp: level => 7 + level * 2,
          healMp: 0.05
        },
        failure: {
          text: '독기를 조금 마셨는지 속이 울렁입니다. 서둘러 물길을 벗어났습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.06
        }
      }
    ],
    forest: [
      {
        id: 'forest-track',
        title: '이끼 낀 나무뿌리 틈',
        stat: 'agility',
        checkLabel: '뿌리 틈 통과',
        action: '뿌리 틈을 조심히 기어 들어간다',
        text: '나무뿌리가 만든 좁은 굴이 이어집니다. 은잎의 <잃어버린 뿌리의 노래>가 부르는 ‘뿌리 봉인의 옛 길’과 닮았습니다. 안쪽에서 무언가의 숨소리와 발자국이 보입니다.',
        success: {
          text: '뿌리를 헤치고 안쪽까지 들어갔습니다. 짐승이 버리고 간 전리품 조각을 건졌습니다.',
          xp: level => 8 + level * 2,
          item: field => {
            const mon = W.monsters[field.monsterId],
              drops = (mon?.drops || []).filter(id => DATA.items[id] && !DATA.items[id].heal);
            return drops[Math.floor(Math.random() * drops.length)] || 'wildHerbs';
          }
        },
        failure: {
          text: '굴이 좁아 어깨가 끼었습니다. 간신히 빠져나오느라 생명력이 조금 줄었습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.04
        }
      },
      {
        id: 'forest-herb',
        title: '햇살이 드는 약초밭',
        stat: 'intelligence',
        checkLabel: '약초 가려내기',
        action: '잎맥을 살펴 약초를 고른다',
        text: '햇살이 든 공터에 약초와 닮은 독초가 섞여 자랍니다. 잎맥과 향을 살펴야 합니다.',
        success: {
          text: '독초를 피해 약초만 골라 담았습니다. 뿌리가 단단한 것들이었습니다.',
          xp: level => 7 + level * 2,
          items: ['wildHerbs', 'wildHerbs']
        },
        failure: {
          text: '독초를 잘못 골라 손끝이 저립니다. 고른 것들은 모두 버려야 했습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.03
        }
      },
      {
        id: 'forest-owl',
        title: '고목 위 부엉이의 경고',
        stat: 'wisdom',
        checkLabel: '숲의 징조 읽기',
        action: '부엉이 울음의 뜻을 헤아린다',
        text: '고목 위 부엉이가 낯선 방향을 향해 울음을 옮깁니다. 숲의 어딘가가 술렁입니다. 남쪽에서 오크와 놀의 무리, 오우거와 트롤의 자취가 잇달아 보인다는 이야기가 돌고 있습니다. 옛 노래는 그 방향을 ‘봉인의 뿌리가 잠든 곳’이라 불렀습니다.',
        success: {
          text: '부엉이의 울음이 가리킨 방향에서 숨은 샘을 찾았습니다. 몸이 가볍게 상쾌해집니다.',
          xp: level => 6 + level,
          healHp: 0.05,
          healMp: 0.05
        },
        failure: {
          text: '울음은 그저 메아리였습니다. 귀를 기울이다 발을 헛디뎌 발목이 욱신거립니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.04
        }
      },
      {
        id: 'forest-vine',
        title: '덩굴진 오솔길',
        stat: 'might',
        checkLabel: '덩굴 걷어내기',
        action: '굵은 덩굴을 힘으로 잡아뜯는다',
        text: '굵은 덩굴이 오솔길을 막아섰습니다. 억센 줄기에 페르소스 시대의 봉인 표식이 감겨 있습니다. 줄기를 벗겨 내야 지나갈 수 있습니다.',
        success: {
          text: '덩굴을 걷어내 길을 열었습니다. 덩굴 사이에 걸려 있던 붕대 한 뭉치를 챙겼습니다.',
          xp: level => 8 + level * 2,
          item: 'bandage'
        },
        failure: {
          text: '덩굴이 손등을 갈아 놓고 풀리지 않았습니다. 다른 길로 돌아가야 했습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.04
        }
      }
    ],
    plain: [
      {
        id: 'plain-harvest',
        title: '길가의 밀밭',
        stat: 'intelligence',
        checkLabel: '낟알 자국 읽기',
        action: '낟알이 흩어진 자국을 살핀다',
        text: '바람에 밀 이삭이 물결칩니다. 누군가 급히 지나간 듯 낟알과 발자국이 흩어져 있고, 그 사이에 페르소스 시대의 동전 한 닢이 묻혀 반짝입니다.',
        success: {
          text: '낟알 자국을 따라가자 밭 모퉁이에서 페르소스 시대의 동전이 섞인 은화 주머니를 찾았습니다.',
          xp: level => 7 + level * 2,
          gold: level => 1 + Math.floor(level / 4)
        },
        failure: {
          text: '자국이 밭둑에서 끊겼습니다. 헛걸음에 다리만 지쳤습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.04
        }
      },
      {
        id: 'plain-wind',
        title: '바람 부는 벌판',
        stat: 'vitality',
        checkLabel: '모래바람 버티기',
        action: '바람을 맞으며 버드나무 그늘까지 간다',
        text: '모래바람이 얼굴을 때립니다. 멀지 않은 곳에 버드나무 그늘이 보입니다.',
        success: {
          text: '고개를 숙이고 버텨 그늘에 닿았습니다. 숨을 고르자 몸에 힘이 돌아옵니다.',
          xp: level => 6 + level * 2,
          healHp: 0.05
        },
        failure: {
          text: '모래바람에 눈을 감고 주저앉았습니다. 정신을 차리자 온몸이 뻐근합니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.05
        }
      },
      {
        id: 'plain-horse',
        title: '짐을 잃은 짐말',
        stat: 'wisdom',
        checkLabel: '짐말 달래기',
        action: '겁먹은 짐말을 천천히 진정시킨다',
        text: '짐을 잃은 짐말이 풀밭을 서성입니다. 안장 가죽에는 드라고니아 왕가의 용 문양과 페르소스 시대의 주화가 매달려 있습니다.',
        success: {
          text: '말의 숨을 맞춰 주자 짐말이 고개를 숙였습니다. 자루에서 회복 물약을 꺼냈습니다.',
          xp: level => 7 + level,
          item: 'hpSmall'
        },
        failure: {
          text: '말이 갑자기 앞발을 들며 달아났습니다. 발길에 채여 뒤로 나자빠졌습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.05
        }
      },
      {
        id: 'plain-mirage',
        title: '아지랑이 너머의 우물',
        stat: 'intelligence',
        checkLabel: '아지랑이 판별',
        action: '지형의 결을 살펴 진짜 우물을 찾는다',
        text: '수평선에 우물이 아른거립니다. 마른 우물 돌테에는 ‘페르소스의 길손에게’라고 새긴 옛 글씨가 남아 있습니다. 진짜 우물인지 아지랑이인지 살펴야 합니다.',
        success: {
          text: '아지랑이를 가려내자 마른 우물의 샘물이 아직 남아 있었습니다. 목을 적시고 물을 채웠습니다.',
          xp: level => 7 + level * 2,
          healHp: 0.06,
          healMp: 0.05
        },
        failure: {
          text: '아지랑이를 쫓아 한참을 걸었습니다. 모래 위에 주저앉아 숨을 돌렸습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.06
        }
      }
    ],
    hill: [
      {
        id: 'hill-watch',
        title: '능선의 무너진 봉화대',
        stat: 'intelligence',
        checkLabel: '봉화대에서 지형 읽기',
        action: '봉화대에 올라 주변 지형을 살핀다',
        text: '무너진 봉화대에서 주변을 내려다볼 수 있습니다. 멀리 깃발이 움직이고, 아래 풀숲에 길이 보입니다. 봉화대 자국에는 500년 전 ‘검은 조수’ 때 세 지방이 함께 불을 올려 대악을 막은 흔적이 남아 있습니다.',
        success: {
          text: '봉화대에서 주변을 살핀 덕에 길을 미리 익혔습니다. 버려진 화덕 속에서 은화도 나왔습니다.',
          xp: level => 8 + level * 2,
          gold: level => 1 + Math.floor(level / 3)
        },
        failure: {
          text: '봉화대의 돌이 무너져 내려 다리에 멍이 들었습니다. 멀리까지 보지는 못했습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.04
        }
      },
      {
        id: 'hill-sheep',
        title: '벼랑 끝의 어린 양',
        stat: 'agility',
        checkLabel: '벼랑 끝 양 이끌기',
        action: '조심히 다가가 안전한 곳으로 이끈다',
        text: '양떼에서 떨어진 어린 양이 벼랑 끝에서 풀을 뜯고 있습니다. 발밑이 미끄럽습니다.',
        success: {
          text: '양을 품에 안아 안전한 목초지로 옮겼습니다. 멀리서 지켜보던 목동이 회복 물약을 건넵니다.',
          xp: level => 8 + level,
          item: 'hpSmall'
        },
        failure: {
          text: '양이 놀라 달아나고 당신은 비탈을 굴렀습니다. 양은 무사했지만 몸 곳곳이 쑤십니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.05
        }
      },
      {
        id: 'hill-stone',
        title: '바람에 깎인 돌탑',
        stat: 'might',
        checkLabel: '돌탑 세우기',
        action: '기울어진 돌탑을 힘껏 일으켜 세운다',
        text: '돌탑이 한쪽으로 기울어져 있습니다. 페르소스 시대 순례자들이 세운 이정표 돌탑입니다. 바로 세우면 오래전 순례자가 숨긴 동전 꾸러미가 나올지도 모릅니다.',
        success: {
          text: '돌탑을 바로 세우자 밑에서 낡은 동전 꾸러미가 굴러나왔습니다.',
          xp: level => 7 + level * 2,
          gold: level => 2 + Math.floor(level / 3)
        },
        failure: {
          text: '돌탑이 무너지며 돌 하나가 발등을 내려찍었습니다. 돈은 나오지 않았습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.05
        }
      },
      {
        id: 'hill-cloud',
        title: '구름이 스치는 언덕',
        stat: 'wisdom',
        checkLabel: '바람결 맞추기',
        action: '바람결을 따라 숨을 고른다',
        text: '구름 그림자가 언덕을 빠르게 가로지릅니다. 잠시 숨을 고르기 좋은 곳입니다.',
        success: {
          text: '바람의 흐름에 숨을 맞추자 지친 마력이 조금씩 차오릅니다.',
          xp: level => 6 + level,
          healMp: 0.07,
          healHp: 0.03
        },
        failure: {
          text: '갑자기 몰아친 돌풍에 균형을 잃고 풀밭에 넘어졌습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.03
        }
      }
    ],
    mountain: [
      {
        id: 'mountain-climb',
        title: '가파른 바위 비탈',
        stat: 'might',
        checkLabel: '암벽 오르기',
        action: '바위를 힘껏 붙잡고 오른다',
        text: '손발을 디딜 틈이 드문 암벽이 앞을 막습니다. 위쪽 바위틈에 오래된 꾸러미 같은 것이 보이고, 그 옆에 드라고니아 시대 석공이 새긴 용의 날개 문양이 남아 있습니다.',
        success: {
          text: '암벽을 힘으로 올라 꾸러미를 건졌습니다. 안에는 여행자가 두고 간 붕대가 들어 있었습니다.',
          xp: level => 8 + level * 2,
          item: 'bandage'
        },
        failure: {
          text: '바위가 부서지며 미끄러졌습니다. 겨우 발을 붙였지만 손바닥이 찢어졌습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.06
        }
      },
      {
        id: 'mountain-snow',
        title: '서리 낀 고갯길',
        stat: 'vitality',
        checkLabel: '칼바람 버티기',
        action: '이를 악물고 고갯길을 넘는다',
        text: '칼바람이 불어 신발이 얼어붙습니다. 오래 버티면 체온이 빠집니다. 고갯길 바위에는 칼루소스의 213년을 기린 오래된 비석이 서 있고, 태초의 산 ‘신들의 무덤’을 향하는 옛 순례길이 이어집니다.',
        success: {
          text: '고갯길을 넘고 바위 그늘에서 동상을 피했습니다. 버려진 배낭에서 은화를 찾았습니다.',
          xp: level => 8 + level * 2,
          gold: level => 1 + Math.floor(level / 3)
        },
        failure: {
          text: '칼바람을 견디지 못하고 바위 뒤에 주저앉았습니다. 몸이 얼어붙어 한참 후에야 일어났습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.07
        }
      },
      {
        id: 'mountain-echo',
        title: '룬 바위가 우는 능선',
        stat: 'intelligence',
        checkLabel: '바람 소리 읽기',
        action: '바람 소리의 결을 읽는다',
        text: '바람이 룬이 새겨진 바위를 울립니다. 소리의 방향이 오래된 광맥 어귀를 가리키는 듯합니다. 룬은 금지된 전승 술식이 아니라 ‘만물의 현자’ 에하드가 드래곤을 잠재운 뒤 세운 봉인 룬이며, 울림은 태초의 산 정상 ‘신들의 무덤’ 쪽에서 고동치는 잿빛 심장과 같은 박자로 떨립니다.',
        success: {
          text: '울림의 결을 읽어 숨은 광맥 어귀를 찾았습니다. 안에서 약초가 자라고 있었습니다.',
          xp: level => 10 + level * 2,
          item: 'wildHerbs'
        },
        failure: {
          text: '울림이 머릿속을 맴돌아 정신이 멍해졌습니다. 마력이 흐트러졌습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.07
        }
      },
      {
        id: 'mountain-goat',
        title: '산양의 발자국',
        stat: 'agility',
        checkLabel: '자갈길 발놀림',
        action: '미끄러운 자갈을 피해 발자국을 따른다',
        text: '가느다란 산길에 신선한 산양 발자국이 이어집니다. 길바닥엔 작은 자갈이 잔뜩 깔려 있습니다.',
        success: {
          text: '자갈을 피해 발자국을 따라 내려가자 산양이 버리고 간 전리품 조각을 주웠습니다.',
          xp: level => 8 + level * 2,
          item: field => {
            const mon = W.monsters[field.monsterId],
              drops = (mon?.drops || []).filter(id => DATA.items[id] && !DATA.items[id].heal);
            return drops[Math.floor(Math.random() * drops.length)] || 'wildHerbs';
          }
        },
        failure: {
          text: '자갈에 발을 헛디뎌 산길에 미끄러졌습니다. 발목이 욱신거립니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.05
        }
      }
    ],
    ravine: [
      {
        id: 'ravine-bridge',
        title: '끊어진 나무다리',
        stat: 'agility',
        checkLabel: '협곡 다리 건너기',
        action: '남은 기둥만 밟고 협곡을 건넌다',
        text: '협곡 위로 반쯤 부서진 나무다리가 걸려 있습니다. 맞은편 바위에 누군가 두고 간 꾸러미가 있습니다.',
        success: {
          text: '서 있는 기둥만 골라 밟아 건넜습니다. 꾸러미에는 회복 물약이 들어 있었습니다.',
          xp: level => 8 + level * 2,
          item: 'hpSmall'
        },
        failure: {
          text: '기둥 하나가 꺾이며 다리 사이로 떨어질 뻔했습니다. 간신히 바위를 붙잡았지만 옷이 찢어졌습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.07
        }
      },
      {
        id: 'ravine-runes',
        title: '메아리치는 협곡 벽',
        stat: 'intelligence',
        checkLabel: '협곡 룬 해독',
        action: '벽면의 룬 표식을 해독한다',
        text: '협곡 벽에 낯선 표식이 새겨져 있습니다. 오래된 룬의 조각입니다. 룬의 일부는 드라고니아 시대의 문자로 ‘용화염 문’을 가리키고, 다른 한쪽에는 모데우스가 알을 던진 밤과 ‘만물의 현자’가 드래곤을 잠재운 문장이 나란히 새겨져 있습니다.',
        success: {
          text: '룬의 뜻을 풀어내자 길이 어디로 이어지는지 환히 보였습니다. 모퉁이에서 붕대도 주웠습니다.',
          xp: level => 10 + level * 2,
          item: 'bandage'
        },
        failure: {
          text: '룬이 비틀린 빛을 뿜으며 눈을 찔렀습니다. 한동안 앞이 뿌옇습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.07
        }
      },
      {
        id: 'ravine-nest',
        title: '절벽의 큰 새 둥지',
        stat: 'agility',
        checkLabel: '절벽 둥지 접근',
        action: '새가 없는 틈을 타 둥지 곁을 살핀다',
        text: '절벽 틈에 커다란 새 둥지가 있습니다. 반짝이는 물건이 섞여 있지만 어미 새가 순찰 중입니다.',
        success: {
          text: '어미 새가 자리를 비운 사이 둥지 곁에서 반짝이는 은화와 붕대를 챙겼습니다.',
          xp: level => 8 + level * 2,
          gold: level => 2 + Math.floor(level / 3),
          item: 'bandage'
        },
        failure: {
          text: '어미 새가 날카롭게 쪼아대며 달려들었습니다. 겨우 절벽을 벗어났습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.06
        }
      },
      {
        id: 'ravine-fog',
        title: '안개가 가득 찬 골짜기',
        stat: 'intelligence',
        checkLabel: '안개 속 길 찾기',
        action: '물소리를 따라 골짜기를 벗어난다',
        text: '안개가 계곡을 가득 채워 앞이 보이지 않습니다. 멀리서 물 떨어지는 소리가 들리고, 안개 속 누군가 낮게 속삭입니다 — “문을 열어라.” 문지기 나르벨의 ‘거울의 속삭임’과 같은 결입니다.',
        success: {
          text: '물소리를 따라가자 안개가 걷히며 골짜기 입구가 드러났습니다. 맑은 물을 마시고 마력을 채웠습니다.',
          xp: level => 7 + level * 2,
          healMp: 0.06
        },
        failure: {
          text: '물소리를 잘못 짚어 안개 속을 한참을 헤맸습니다. 숨이 차고 마력이 빠졌습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.06
        }
      }
    ],
    road: [
      {
        id: 'road-caravan',
        title: '멈춰 선 상인 마차',
        stat: 'might',
        checkLabel: '마차 들어올리기',
        action: '바퀴에 걸린 마차를 힘으로 들어 올린다',
        text: '바퀴가 돌에 걸린 상인 마차가 곤란해하고 있습니다. 상인은 드라고니아 — 페르소스 — 세이룬 왕도를 잇던 옛 길을 오가는 이입니다. 상인이 당신을 보며 도움을 청합니다.',
        success: {
          text: '마차를 들어 올려 바퀴를 뺐습니다. 상인이 고맙다며 은화를 쥐여 줍니다.',
          xp: level => 7 + level * 2,
          gold: level => 2 + Math.floor(level / 3)
        },
        failure: {
          text: '마차가 무거워 들어 올리지 못했습니다. 상인은 어깨를 으쓱하고 다른 길을 찾았습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.04
        }
      },
      {
        id: 'road-signpost',
        title: '쓰러진 이정표',
        stat: 'intelligence',
        checkLabel: '이정표 읽기',
        action: '흐릿한 이정표의 글자를 읽어 옮긴다',
        text: '비바람에 쓰러진 이정표가 길을 가리지 못합니다. 글자가 흐릿해진 지 오래입니다. 이정표에는 옛 왕도 드라고니아 — 페르소스로 향하던 길과, 폐허를 지나 세이룬 왕도로 이어지는 길의 흔적이 함께 남아 있습니다.',
        success: {
          text: '이정표를 일으켜 세우고 글자를 읽었습니다. 덤으로 기둥에 매달린 낡은 붕대도 챙겼습니다.',
          xp: level => 8 + level * 2,
          item: 'bandage'
        },
        failure: {
          text: '이정표가 부러져 흙을 한참 파헤쳤습니다. 손이 시리고 마력이 빠졌습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.05
        }
      },
      {
        id: 'road-peddler',
        title: '낯익은 떠돌이 행상',
        stat: 'wisdom',
        checkLabel: '행상의 이야기 듣기',
        action: '행상과 마주 앉아 이야기를 나눈다',
        text: '수레를 끄는 떠돌이 행상이 길가에 앉아 낡은 물건을 정리하고 있습니다. 행상은 값을 매기려다 만 페르소스 동전을 손가락으로 튕기며 칼루소스와 펠쿠노스의 옛 노래를 흥얼거립니다.',
        success: {
          text: '행상은 귀한 정보 대신 값싼 회복 물약을 건넸습니다. 오늘은 장사가 잘 풀렸다며 웃습니다.',
          xp: level => 6 + level,
          item: () => (Math.random() < 0.5 ? 'hpSmall' : 'mpSmall')
        },
        failure: {
          text: '행상은 오늘은 이야기할 기분이 아니라며 등을 돌렸습니다.',
          xp: level => 2 + Math.floor(level / 2)
        }
      },
      {
        id: 'road-puddle',
        title: '빗물 고인 수레바퀴 자국',
        stat: 'luck',
        checkLabel: '행운을 빌어 뒤지기',
        action: '수레바퀴 자국의 고인 물을 뒤져본다',
        text: '수레바퀴 자국에 물이 고여 무언가 반짝입니다. 길 위를 지나간 이들이 흘린 페르소스 시대의 동전 같습니다.',
        success: {
          text: '진흙을 헤치자 귀금속이 반짝이는 은화 주머니가 나왔습니다.',
          xp: level => 6 + level,
          gold: level => 2 + Math.floor(level / 3)
        },
        failure: {
          text: '고인 물만 튀었습니다. 진흙탕이 된 장화를 털며 길을 이어갑니다.',
          xp: level => 2 + Math.floor(level / 2)
        }
      }
    ],
    ruin: [
      {
        id: 'ruin-chapel',
        title: '버려진 예배당 터',
        stat: 'intelligence',
        checkLabel: '기록판 해독',
        action: '제단 아래 기록판의 글을 읽는다',
        text: '무너진 제단 아래 오래된 기록판이 박혀 있습니다. 흙먼지가 쌓여 있지만 글씨는 남아 있습니다. 기록판에는 ‘천 년 전 에하드가 드래곤을 잠재운 자리’라는 옛 문장과, 그 아래 ‘선대의 계승은 아직 끊기지 않았다’는 듯한 마지막 줄이 새겨져 있습니다.',
        success: {
          text: '기록판의 옛 글을 읽어 냈습니다. 제단 틈에서 순례자가 남긴 약초도 나왔습니다.',
          xp: level => 10 + level * 2,
          item: 'wildHerbs'
        },
        failure: {
          text: '먼지가 눈에 들어와 한참을 헤맸습니다. 기록은 읽지 못했습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.05
        }
      },
      {
        id: 'ruin-vault',
        title: '금 간 석문',
        stat: 'might',
        checkLabel: '석문 밀기',
        action: '내려앉은 석문을 힘으로 밀어 연다',
        text: '반쯤 내려앉은 석문 뒤로 오래된 궤짝이 보입니다. 문턱에는 가고일과 골렘이 남긴 듯한 날카로운 긁힌 자국과, 금지된 전승 술식의 ‘깨어 있는 눈’ 룬이 반쯤 지워진 채 남아 있습니다.',
        success: {
          text: '석문을 밀어 열자 궤짝에서 은화와 낡은 잔이 나왔습니다.',
          xp: level => 8 + level * 2,
          gold: level => 3 + Math.floor(level / 2)
        },
        failure: {
          text: '석문이 조금 열리다 돌이 떨어졌습니다. 팔과 어깨가 얼얼합니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.06
        }
      },
      {
        id: 'ruin-ghost',
        title: '주인 없는 묘비',
        stat: 'wisdom',
        checkLabel: '침묵 속의 경청',
        action: '묘비 앞에 조용히 인사를 올린다',
        text: '무너진 묘비 앞에 찬 바람이 머뭅니다. 500년 전 ‘붉은 밤’에 세 지방이 함께 봉인을 지키다 스러진 이름 없는 봉인지기의 무덤입니다. 오래 잠든 이의 목소리가 들리는 듯합니다.',
        success: {
          text: '묘비 앞에 고개를 숙이자 마음이 가라앉았습니다. 지친 마력이 조용히 차오릅니다.',
          xp: level => 6 + level,
          healMp: 0.08
        },
        failure: {
          text: '등골이 오싹해져 발길을 돌렸습니다. 이유 없이 가슴이 두근거립니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.05
        }
      },
      {
        id: 'ruin-trap',
        title: '녹슨 함정 자국',
        stat: 'agility',
        checkLabel: '함정 피하기',
        action: '눈치를 살피며 돌을 피해간다',
        text: '바닥 돌이 반쯤 내려앉아 있습니다. 페르소스 시대 봉인진의 함정 흔적입니다.',
        success: {
          text: '함정의 선을 읽고 안전한 디딤돌만 밟았습니다. 꺼진 함정 속에서 붕대를 건졌습니다.',
          xp: level => 8 + level * 2,
          item: 'bandage'
        },
        failure: {
          text: '함정이 철컥 하고 눌렸습니다. 튀어나온 쇠꼬챙이에 팔을 긁혔습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.07
        }
      }
    ],
    other: [
      {
        id: 'other-puddle',
        title: '이상한 발자국',
        stat: 'intelligence',
        checkLabel: '발자국 읽기',
        action: '발자국의 주인을 헤아린다',
        text: '낯선 지형 한가운데 오래된 발자국이 이어집니다. 주변 괴물의 것과는 모양이 다릅니다. 돌을 깎아 만든 듯한 가고일·골렘의 발자국이 섞여 있으며, 발자국 끝에는 금지된 전승 술식의 룬 가루가 남아 있습니다.',
        success: {
          text: '발자국을 따라가자 누군가 버리고 간 붕대와 약초를 찾았습니다.',
          xp: level => 8 + level * 2,
          items: ['bandage', 'wildHerbs']
        },
        failure: {
          text: '발자국이 흙에 묻혀 흔적을 잃었습니다. 헛걸음에 마력이 빠졌습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.05
        }
      },
      {
        id: 'other-wind',
        title: '낯선 바람이 부는 곳',
        stat: 'vitality',
        checkLabel: '거친 바람 버티기',
        action: '몸을 낮추고 바람을 버틴다',
        text: '낯선 냄새가 섞인 바람이 거세게 붑니다. 잠시 몸을 낮춰야 합니다. 바람에는 오크와 놀, 오우거와 트롤이 남쪽으로 내려온다는 먼 냄새와, 843년 재의 별이 타오른 뒤 잿빛 심장이 다시 고동치기 시작했다는 소문이 실려 있습니다.',
        success: {
          text: '바람을 버텨 내고 숨을 고르자 몸에 힘이 돌아옵니다.',
          xp: level => 6 + level * 2,
          healHp: 0.05
        },
        failure: {
          text: '바람에 밀려 넘어졌습니다. 잠시 정신이 아득했습니다.',
          xp: level => 2 + Math.floor(level / 2),
          hpLoss: 0.04
        }
      },
      {
        id: 'other-cache',
        title: '바위 틈의 작은 꾸러미',
        stat: 'luck',
        checkLabel: '꾸러미 살피기',
        action: '바위 틈에 끼인 꾸러미를 꺼낸다',
        text: '바위 틈에 오래전 여행자가 끼워 둔 듯한 꾸러미가 있습니다. 풀린 천 사이로 페르소스 시대의 동전과 ‘선대 에하드의 기록’이라는 꼬리표가 보입니다. 무엇이 들었을지 모릅니다.',
        success: {
          text: '꾸러미에서 은화와 회복 물약을 찾았습니다.',
          xp: level => 6 + level,
          gold: level => 1 + Math.floor(level / 4),
          item: 'hpSmall'
        },
        failure: {
          text: '꾸러미가 바위 틈 깊숙이 미끄러져 손이 닿지 않았습니다.',
          xp: level => 2 + Math.floor(level / 2)
        }
      },
      {
        id: 'other-echo',
        title: '멀리서 들리는 메아리',
        stat: 'wisdom',
        checkLabel: '메아리의 뜻 읽기',
        action: '메아리에 귀를 기울인다',
        text: '발밑에서 들리는 메아리가 어딘가의 물소리인지 바람인지 헷갈립니다. 메아리 사이로 ‘문을 열어라’는 낮은 속삭임이 섞여 들립니다 — 문지기 나르벨이 500년 전에도 걸었다는 ‘거울의 속삭임’과 같은 울림입니다.',
        success: {
          text: '메아리의 방향을 읽어 안전한 길을 찾았습니다. 마음이 가라앉으며 마력이 돌아옵니다.',
          xp: level => 6 + level,
          healMp: 0.05
        },
        failure: {
          text: '메아리를 따라 걷다 같은 자리를 맴돌았습니다. 마력이 조금 줄었습니다.',
          xp: level => 2 + Math.floor(level / 2),
          mpLoss: 0.04
        }
      }
    ]
  };
  /* ===== 0.9.11 (#11573) — 조사 '상황 묘사'(flavor scene)와 괴물 조우 =====
   * '현재 지역을 더 깊게 조사한다'의 말을 이어받아, 지형에 맞는 짧은 장면을 상황 창에 펼친다.
   * 특별 지형 사건(40종)이 나오지 못한 조사(이미 소진·쿨다운·사건 없음)에서만 고른다.
   * 지형 18종(BIOME_LABELS)마다 6편씩, 괴물 조우 서술은 2편씩({monster}에 괴물 이름이 들어간다). */
  const EXPLORE_FLAVOR_SCENES = {
    water: [
      { id: 'water-s1', title: '갈대가 흔들리는 물가', text: '강변 갈대숲으로 더 깊게 들어가 물가를 살펴보았다.\n바람이 갈대를 쓸어 가자 이삭들이 한꺼번에 고개를 숙였다. 물 아래로 작은 물고기 떼가 흩어지고, 강 건너에서 들려오던 어부의 노랫소리인 듯한 메아리만 멀어졌다.' },
      { id: 'water-s2', title: '잔물결 위의 빗방울', text: '자갈이 깔린 여울가로 발을 옮겨 물결을 들여다보았다.\n잔물결 위에 빗방울이 하나둘 동그라미를 그렸다. 물에 배인 신발 끝이 차가웠지만, 발밑을 지나는 물소리는 이상할 만큼 마음을 가라앉혔다.' },
      { id: 'water-s3', title: '물안개 속 부러진 노', text: '물안개가 낀 포구 쪽으로 더 들어가 둑을 살펴보았다.\n안개 사이로 부러진 노 하나가 물가에 걸려 흔들렸다. 임자를 잃은 지 오래된 듯 나무결이 물에 불어 있었고, 주변에는 아무도 없었다.' },
      { id: 'water-s4', title: '모래톱의 새 발자국', text: '물가 모래톱까지 나가 발자국을 살펴보았다.\n가는 새 발자국이 물가를 따라 점점이 이어져 있었다. 발자국을 따라 고개를 들자 회색 새 한 마리가 날개를 펴고 강 너머로 낮게 날아갔다.' },
      { id: 'water-s5', title: '물에 잠긴 닻줄', text: '강가 돌무더기 사이를 헤치며 물속을 살펴보았다.\n물속에 잠긴 닻줄이 이끼를 뒤집어쓴 채 늘어져 있었다. 누군가 버리고 간 배의 흔적이었다. 잡아당겨 보아도 끌려나올 것은 없었다.' },
      { id: 'water-s6', title: '돌다리 아래의 속삭임', text: '낡은 돌다리 아래 그늘진 물가로 들어가 보았다.\n물이 돌기둥을 훑으며 나지막이 속삭이는 소리가 등 뒤에서 따라오는 듯했다. 돌아보니 물 위에 일렁이는 빛뿐, 아무것도 없었다.' }
    ],
    marsh: [
      { id: 'marsh-s1', title: '거품이 오르는 늪가', text: '갈대가 우거진 늪가로 더 깊게 들어가 발밑을 살펴보았다.\n검은 물 위에 작은 거품이 뽀글뽀글 올랐다가 터졌다. 늪 밑에서 무언가 숨을 쉬는 듯했지만, 수면 아래로 비치는 것은 뒤엉킨 뿌리뿐이었다.' },
      { id: 'marsh-s2', title: '반딧불의 흔적', text: '습지 안쪽으로 들어가 물가 풀숲을 살펴보았다.\n해 질 무렵의 반딧불이 아직 남았는지, 풀 사이로 푸른 빛 몇 점이 느리게 떠다녔다. 손을 뻗자 빛은 이슬처럼 흩어져 사라졌다.' },
      { id: 'marsh-s3', title: '수렁에 빠진 장화', text: '늪 가장자리 수렁을 조심하며 더 안쪽을 살펴보았다.\n진흙에 반쯤 빠진 낡은 장화 한 짝이 덩굴에 걸려 있었다. 임자가 어떻게 되었는지는 알 수 없었지만, 주변에 발자국은 없었다.' },
      { id: 'marsh-s4', title: '개구리 떼의 침묵', text: '물풀이 뜬 늪으로 들어가 소리를 살펴보았다.\n울음이 요란하던 개구리 떼가 발소리에 한꺼번에 입을 다물었다. 잠시 뒤 다시 울음이 터져 나왔고, 습지에는 도리어 더 깊은 적막이 남았다.' },
      { id: 'marsh-s5', title: '썩은 나무다리의 흔적', text: '습지 위로 걸쳐진 오래된 나무다리 흔적을 살펴보았다.\n이끼 뒤덮인 널빤지가 군데군데 부러져 물속에 잠겨 있었다. 건너편 끝에 사람이 서 있던 듯한 자국이 있었지만, 그 너머는 안개뿐이었다.' },
      { id: 'marsh-s6', title: '물 위에 뜬 깃털', text: '늪 안쪽 고인 물가로 들어가 수면을 살펴보았다.\n물 위에 떠다니는 물새의 깃털이 천천히 발밑까지 밀려왔다. 집어 들자 물기가 축축하게 배어 있었고, 늪은 여전히 조용했다.' }
    ],
    forest: [
      { id: 'forest-s1', title: '바스락거리는 덤불', text: '주변 풀숲으로 더 깊게 들어가 살펴보았다.\n바스락 소리가 들려 뒤를 돌아보았으나, 지나가던 작은 동물이었다. 발자국만 남기고 사라진 자리에는 낙엽이 천천히 가라앉았다.' },
      { id: 'forest-s2', title: '이끼 낀 바위의 빗방울', text: '숲 안쪽 이끼 낀 바위틈을 헤치고 들어가 보았다.\n빗방울이 이끼 위에 떨어질 때마다 작고 둥근 소리를 냈다. 바위 틈에 손을 넣어 보았지만 차가운 물기만 손끝에 배었다.' },
      { id: 'forest-s3', title: '까마귀 떼', text: '고목이 늘어선 숲 그늘로 들어가 위를 살펴보았다.\n가지마다 앉아 있던 까마귀 떼가 한꺼번에 날아올라 시커먼 잎처럼 하늘을 덮었다. 울음소리가 멀어지자 숲은 다시 제자리로 돌아왔다.' },
      { id: 'forest-s4', title: '버섯이 핀 나무뿌리', text: '큰키나무 뿌리 사이로 들어가 발밑을 살펴보았다.\n습한 나무뿌리를 따라 붉은 갓의 버섯이 줄지어 피어 있었다. 만져 보니 미지근했고, 이상하게도 숲 냄새가 잠시 사라졌다.' },
      { id: 'forest-s5', title: '사슴이 누웠던 자리', text: '덤불을 따라 숲 더 깊은 곳으로 들어가 보았다.\n풀이 눌린 자리가 둥글게 드러나 있었다. 사슴이 잠시 누웠던 자리인 듯 털 한 가닥이 남아 있었고, 아직 온기가 옅게 배어 있었다.' },
      { id: 'forest-s6', title: '숲 사이로 든 길', text: '숲길 옆의 어두운 수풀을 헤쳐 들어가 보았다.\n짐승이 다닌 듯한 가느다란 길이 앞으로 이어졌다. 몇 걸음 따라가니 다시 덤불에 막혔고, 숲은 아무 일도 없었다는 듯 조용했다.' }
    ],
    plain: [
      { id: 'plain-s1', title: '바람에 흔들리는 풀', text: '들길 옆 풀밭으로 더 들어가 지평선을 살펴보았다.\n허리까지 오는 풀이 바람을 타고 한 방향으로 눕혔다 일어섰다. 풀결 사이로 메뚜기 몇 마리가 튀어 오르고, 멀리 보리밭 너머로 연기가 한 줄기 피어올랐다.' },
      { id: 'plain-s2', title: '수레바퀴 자국', text: '평원 한가운데 난 흙길을 따라가 자국을 살펴보았다.\n오래된 수레바퀴 자국이 풀 사이에 희미하게 이어져 있었다. 자국은 얼마 가지 않아 멈췄고, 그 옆에 녹슨 못 하나가 떨어져 있었다.' },
      { id: 'plain-s3', title: '들새의 그림자', text: '넓은 들판을 가로질러 더 먼 곳을 살펴보았다.\n하늘 높이 들새 한 마리가 원을 그리며 맴돌았다. 그림자가 풀밭 위를 천천히 지나갔고, 풀은 그저 바람에 흔들릴 뿐이었다.' },
      { id: 'plain-s4', title: '식은 모닥불 자리', text: '들길이 갈라지는 목초지 가장자리를 살펴보았다.\n누군가 불을 피웠던 자리에 식은 재만 남아 있었다. 손을 대 보니 완전히 차가웠고, 남은 것은 발자국과 부러진 꼬챙이뿐이었다.' },
      { id: 'plain-s5', title: '풀 위의 안개', text: '이른 아침 평원 쪽으로 발을 옮겨 주변을 살펴보았다.\n낮게 깔린 안개가 풀 끝을 어루만지듯 흘러갔다. 그 안에서 무엇인가 움직인 듯했으나, 안개가 걷히자 빈 들판만 드러났다.' },
      { id: 'plain-s6', title: '메마른 도랑', text: '들 사이로 난 마른 도랑을 따라가 보았다.\n물기가 완전히 마른 도랑 바닥에 조약돌과 마른 나뭇잎이 켜켜이 쌓여 있었다. 발로 밀어 보니 그 밑에서 작은 도마뱀이 빠져나가 풀 속으로 사라졌다.' }
    ],
    hill: [
      { id: 'hill-s1', title: '언덕 위의 바람', text: '구릉 위로 올라가 사방을 둘러보았다.\n능선을 넘는 바람이 옷자락을 밀어붙였다. 아래로 펼쳐진 길들이 구불구불 이어져 있었고, 지나가는 구름 그림자가 언덕을 하나씩 삼켰다.' },
      { id: 'hill-s2', title: '기울어진 돌탑', text: '언덕 중턱에 쌓인 돌무더기를 살펴보았다.\n누군가 세워 둔 돌탑이 한쪽으로 기울어져 있었다. 맨 위의 돌을 내려다보니 밑에 이끼가 낀 채 오래전 누군가 새긴 손자국이 남아 있었다.' },
      { id: 'hill-s3', title: '양 떼의 발자국', text: '구릉 사이 좁은 오솔길을 따라가 보았다.\n흙 위에 작은 발굽 자국이 빼곡히 찍혀 있었다. 양 떼가 지나간 자리였다. 잠시 뒤 멀리서 목동의 휘파람 소리 같은 것이 바람에 섞여 날아왔다.' },
      { id: 'hill-s4', title: '마른 풀숲의 까마귀', text: '언덕 위 마른 풀숲으로 들어가 보았다.\n까마귀 한 마리가 바짝 마른 풀숲에 앉아 이쪽을 노려보다가 날아올랐다. 그 자리에 깃털 한 장이 남아 바람에 굴렀다.' },
      { id: 'hill-s5', title: '구릉 너머의 저녁', text: '언덕의 반대편 비탈로 내려가며 주변을 살펴보았다.\n해가 구릉 뒤로 넘어가며 풀잎마다 붉은빛이 얹혔다. 그림자가 길어지는 동안, 멀리 마을의 불빛이 하나둘 켜지는 것이 보였다.' },
      { id: 'hill-s6', title: '도랑에 남은 빗물', text: '언덕 아래 도랑가로 내려가 물을 살펴보았다.\n도랑에 고인 빗물에 하늘이 동그랗게 비쳐 있었다. 손을 담그자 흙탕물이 번지며 비친 하늘이 일그러졌다.' }
    ],
    mountain: [
      { id: 'mountain-s1', title: '바위틈의 바람', text: '비탈을 오르며 바위틈 사이로 들어가 보았다.\n틈새를 지나는 바람이 피리처럼 울었다. 안쪽 벽에 손을 짚자 축축한 이끼가 묻었고, 깊이도 모를 틈 사이로는 차가운 공기만 숨을 쉬듯 나왔다.' },
      { id: 'mountain-s2', title: '산길의 발자국', text: '산길 가장자리 흙 위를 살펴보았다.\n굽이 깊은 발자국이 바위 사이로 이어져 있었다. 사람의 것이 아니었다. 발자국은 비탈을 오르다가 사라졌고, 그 위로는 구름만 낮게 걸려 있었다.' },
      { id: 'mountain-s3', title: '산양의 그림자', text: '능선 위 바위를 넘어 아래를 내려다보았다.\n절벽 사이를 뛰는 산양의 그림자가 눈에 스쳤다. 돌부스러기가 작게 흘러내리는 소리만 남고, 바위 벽에는 아무것도 없었다.' },
      { id: 'mountain-s4', title: '눈이 남은 그늘', text: '산 그늘진 골을 따라가며 주변을 살폈다.\n해가 들지 않는 바위 밑에 녹지 않은 눈이 쌓여 있었다. 만져 보니 단단하게 얼어붙어 있었고, 오래전 지나간 발자국이 눈 위에 움푹 남아 있었다.' },
      { id: 'mountain-s5', title: '산울림', text: '산 중턱에서 숨을 고르며 사방을 살펴보았다.\n돌멩이 하나가 발밑에서 굴러떨어지자 골짜기가 잠시 뒤 같은 소리를 되돌려주었다. 메아리가 잦아들고 나니, 산은 더 조용해진 듯했다.' },
      { id: 'mountain-s6', title: '바위 사이의 산쑥', text: '바위 사이로 자란 풀숲을 헤치고 들어가 보았다.\n산쑥 냄새가 바람을 타고 짙게 끼쳤다. 풀 사이로 무언가 반짝여 접어 보니, 그저 이슬을 머금은 부서진 그릇 조각이었다.' }
    ],
    ravine: [
      { id: 'ravine-s1', title: '골짜기의 메아리', text: '골짜기 안쪽으로 더 들어가 바위 벽을 살펴보았다.\n발소리가 양쪽 벽에 부딪혀 두 번, 세 번 되돌아왔다. 걸음을 멈추자 메아리도 한 박자 늦게 멈췄고, 골짜기에는 물 떨어지는 소리만 남았다.' },
      { id: 'ravine-s2', title: '계곡물에 젖은 돌', text: '계곡물을 따라 안쪽으로 들어가 보았다.\n물에 젖은 돌들이 미끄럽게 빛났다. 한 발짝 디디자 물결이 퍼지며 발밑의 작은 물고기들이 그림자 속으로 흩어졌다.' },
      { id: 'ravine-s3', title: '바위에 남은 금', text: '협곡 벽의 갈라진 틈을 살펴보았다.\n바위를 가로지른 금에 손가락을 대 보았다. 차가운 틈새에서 희미한 바람이 새어 나왔고, 틈 안쪽은 빛이 닿지 않아 어둠만 남아 있었다.' },
      { id: 'ravine-s4', title: '절벽의 까마귀 둥지', text: '계곡 위쪽 절벽을 올려다보며 주변을 살폈다.\n절벽 틈에 걸린 까마귀 둥지에서 새끼 울음소리가 들렸다. 부리를 내민 새끼들에게 위협을 느꼈는지, 어미가 낮게 울며 머리 위를 한 바퀴 돌았다.' },
      { id: 'ravine-s5', title: '물에 잠긴 나무다리', text: '계곡 깊은 곳, 물가로 내려가 살펴보았다.\n오래전 무너진 나무다리의 기둥이 물속에 반쯤 박혀 있었다. 물이 불어 탄 듯 나무는 검게 삭아 있었고, 건너편으로 이어지던 길은 끊겨 있었다.' },
      { id: 'ravine-s6', title: '낙엽 쌓인 바닥', text: '골짜기 바닥의 낙엽을 헤치며 살펴보았다.\n발이 푹 빠질 만큼 낙엽이 두껍게 쌓여 있었다. 그 밑에서 축축한 흙냄새가 올라왔고, 작은 벌레 한 마리가 낙엽 사이로 급히 숨었다.' }
    ],
    road: [
      { id: 'road-s1', title: '수레바퀴의 옛 자국', text: '길가 흙을 살펴보며 수레바퀴 자국을 따라가 보았다.\n비에 파인 자국이 오래된 것처럼 깊게 골을 만들고 있었다. 자국 사이에 부러진 편자 하나가 박혀 있었고, 그 너머로 길은 아무도 없이 뻗어 있었다.' },
      { id: 'road-s2', title: '까마귀가 앉은 이정표', text: '길가에 선 낡은 이정표 주변을 살펴보았다.\n이정표 위에 까마귀 한 마리가 앉아 이쪽을 잠시 내려다보다 푸드덕 날아갔다. 글씨는 마모되어 읽을 수 없었지만, 손대면 마른 나무가 바스락거렸다.' },
      { id: 'road-s3', title: '풀숲에 걸린 보따리 끈', text: '길옆 풀숲을 헤치며 살펴보았다.\n낡은 보따리 끈이 풀숲에 걸려 있었다. 주인을 기다리던 흔적인지 끈은 오래전 끊어져 있었고, 주변에는 아무도 없었다.' },
      { id: 'road-s4', title: '길가의 식은 모닥불', text: '길가 바위 그늘에 남은 자리를 살펴보았다.\n누군가 눌러앉았던 자리에 모닥불의 재가 회색으로 남아 있었다. 만져 보니 차가웠고, 재 옆에는 먹다 만 빵 껍질이 놓여 있었다.' },
      { id: 'road-s5', title: '빗물 고인 자국', text: '길 한가운데 고인 웅덩이를 들여다보았다.\n웅덩이에 발자국이 몇 개 퍼져 있었다. 고개를 들자 먼 길 위로 안개가 걷히고, 길가 풀들이 일제히 젖은 빛을 냈다.' },
      { id: 'road-s6', title: '작은 돌다리 위', text: '길가의 작은 돌다리 위에 올라가 주변을 살펴보았다.\n난간을 넘어오는 바람에 먼지가 낮게 흘러갔다. 다리 아래로는 말라붙은 도랑이 보였고, 다리 끝에는 먼 길에서 오는 듯한 발소리가 잦아든 듯했다.' }
    ],
    ruin: [
      { id: 'ruin-s1', title: '무너진 담장 너머', text: '무너진 돌담 사이로 들어가 안쪽을 살펴보았다.\n담장 안쪽에는 부러진 기둥이 반쯤 흙에 묻혀 있었다. 그 위에 작은 짐승의 발자국이 지저분하게 남아 있었고, 풀만이 담을 넘어 자라고 있었다.' },
      { id: 'ruin-s2', title: '이끼 낀 조각상', text: '폐허 한가운데 남은 조각상 주변을 살펴보았다.\n얼굴이 깎여 나간 석상이 이끼를 뒤집어쓴 채 서 있었다. 손을 대 보니 손바닥만 한 돌조각이 부스러져 떨어졌다.' },
      { id: 'ruin-s3', title: '바람이 드는 창문', text: '지붕이 사라진 사원 터 안으로 들어가 보았다.\n창 없이 뚫린 벽 사이로 바람이 지나가며 낮게 울었다. 문득 누군가의 숨소리 같았지만, 돌아보니 그저 풀잎이 벽을 긁고 있을 뿐이었다.' },
      { id: 'ruin-s4', title: '깨진 종의 조각', text: '종루 터의 무너진 돌 사이를 살펴보았다.\n흙에 반쯤 묻힌 종 조각이 드러나 있었다. 손끝으로 두드리자 먹먹한 울림이 손목까지 전해졌고, 바람이 옛 종소리를 흉내 내듯 그쳤다.' },
      { id: 'ruin-s5', title: '오래된 불탄 자리', text: '폐허 안쪽 그을린 벽을 살펴보았다.\n벽면에 검은 그을음이 길게 남아 있었다. 오래전 이곳을 삼킨 불의 흔적이었다. 손을 대 보니 재가 묻어났고, 냄새는 오래전에 사라졌다.' },
      { id: 'ruin-s6', title: '돌바닥의 문양', text: '폐허 아래 깔린 돌바닥을 쓸어 내며 살펴보았다.\n흙먼지를 걷어 내자 빛바랜 문양이 드러났다. 손가락으로 따라가 보았지만 뜻은 알 수 없었고, 문양 끝은 이미 깨져 나가 있었다.' }
    ],
    desert: [
      { id: 'desert-s1', title: '모래 위의 뱀 자국', text: '모래언덕 그늘로 들어가 모래 표면을 살펴보았다.\n물결처럼 구불구불한 뱀의 지나간 자국이 이어져 있었다. 자국은 모래에 묻혀 흐려졌고, 바람이 이내 그 위를 덮어 버렸다.' },
      { id: 'desert-s2', title: '모래에 반쯤 묻힌 기둥', text: '황무지 가운데 선 돌기둥 옆을 살펴보았다.\n모래가 반쯤 덮은 기둥에 오래된 글씨가 남아 있었다. 읽을 수는 없었지만, 손끝에 닿는 돌은 낮의 열기를 먹은 듯 뜨거웠다.' },
      { id: 'desert-s3', title: '마른 강바닥의 조개껍데기', text: '마른 강바닥을 따라가며 주변을 살폈다.\n갈라진 흙 사이에 조개껍데기 조각이 박혀 있었다. 아주 오래전 이곳에 물이 흘렀다는 것만 알려 줄 뿐, 주변은 메마르게 조용했다.' },
      { id: 'desert-s4', title: '모래바람의 속삭임', text: '불어오는 모래바람 사이로 더 깊이 들어가 보았다.\n모래가 옷깃을 긁으며 지나갔다. 바람소리 사이로 누군가 부르는 듯한 소리가 섞였으나, 고개를 돌리자 그저 모래 언덕만이 출렁이고 있었다.' },
      { id: 'desert-s5', title: '낙타 뼈의 그늘', text: '백골이 드러난 모래 구릉 아래를 살펴보았다.\n오래전 주인을 잃은 낙타의 뼈가 하얗게 탈색되어 있었다. 등뼈 그늘에 숨은 작은 도마뱀이 사람 발소리에 놀라 모래 속으로 파고들었다.' },
      { id: 'desert-s6', title: '마른 우물터', text: '말라붙은 우물터 주변을 살펴보았다.\n우물 안은 모래에 메워져 있었고, 두레박 줄만 끊어진 채 감겨 있었다. 손을 넣어 보았지만, 바닥에서 올라오는 것은 메마른 바람뿐이었다.' }
    ],
    rock: [
      { id: 'rock-s1', title: '바위틈의 이끼', text: '바위산 사면의 틈새로 들어가 살펴보았다.\n햇볕이 들지 않는 틈에 이끼가 두툼하게 앉아 있었다. 만지자 물기가 손끝에 배었고, 바위 벽에 걸린 물방울이 하나 떨어져 내렸다.' },
      { id: 'rock-s2', title: '돌계단의 흔적', text: '바위에 새겨진 듯한 좁은 돌계단을 따라가 보았다.\n계단은 몇 개 만에 풀에 덮여 끊어졌다. 누군가 오래전 이곳을 다녔던 흔적이었지만, 지금은 바람에 쓸린 흙먼지만 남아 있었다.' },
      { id: 'rock-s3', title: '독수리의 그림자', text: '바위 봉우리 아래 평평한 돌 위에 올라가 주변을 살폈다.\n커다란 새의 그림자가 바위 위를 빠르게 지나갔다. 고개를 들자 날개를 편 독수리가 맑은 하늘을 한 바퀴 돌고 있었다.' },
      { id: 'rock-s4', title: '돌무더기의 발자국', text: '무너진 돌무더기 사이를 헤치며 살펴보았다.\n흙 묻은 돌들 사이에 작은 짐승의 발자국이 찍혀 있었다. 돌무더기 깊은 틈에서 낮은 숨소리 같은 것이 들렸지만, 들여다보아도 어둠뿐이었다.' },
      { id: 'rock-s5', title: '메마른 산쑥', text: '바위 사이로 자란 풀을 살펴보았다.\n거친 바람을 견뎌 낸 산쑥이 바위틈에서 자라 있었다. 잎을 문지르자 냄새가 퍼졌고, 그 냄새에 기대어 잠시 숨을 돌렸다.' },
      { id: 'rock-s6', title: '돌에 남은 옛 손자국', text: '바위 면에 새겨진 흔적을 살펴보았다.\n누군가 돌에 손을 짚었던 듯한 자국이 패어 있었다. 손을 포개 보니 자국은 내 손보다 훨씬 컸고, 바위는 여전히 차가웠다.' }
    ],
    snow: [
      { id: 'snow-s1', title: '눈 위의 발자국', text: '눈 덮인 비탈을 지나며 발자국을 살펴보았다.\n성긴 발자국이 능선 위로 이어져 있었다. 발자국은 바람에 반쯤 메워져 있었고, 따라 올라가자 그 끝은 어느새 하얀 안개 속에 묻혔다.' },
      { id: 'snow-s2', title: '얼어붙은 가지', text: '눈 내린 숲 가장자리로 들어가 보았다.\n가지마다 유리처럼 얼음이 입혀져 있었다. 손으로 건드리자 잘게 부서지는 소리가 나고, 눈가루가 바람에 흩어졌다.' },
      { id: 'snow-s3', title: '고드름 아래의 물방울', text: '바위 처마에 매달린 고드름을 살펴보았다.\n녹기 시작한 고드름 끝에 맺힌 물방울이 천천히 떨어졌다. 눈에 떨어질 때마다 작은 구멍이 하나씩 났고, 산은 여전히 숨을 죽인 듯 조용했다.' },
      { id: 'snow-s4', title: '눈 속의 마른 풀', text: '눈을 헤치고 그 아래를 살펴보았다.\n눈 밑에 파묻힌 마른 풀이 잿빛으로 드러났다. 얼어붙은 줄기를 꺾어 보자 바삭한 소리가 났고, 다시 눈을 덮어 주었다.' },
      { id: 'snow-s5', title: '눈보라가 지난 자리', text: '눈보라가 잦아든 능선 너머를 살펴보았다.\n바람이 쓸고 간 자리에 눈이 물결처럼 매끄럽게 남아 있었다. 그 위에 작은 새의 발자국이 몇 점 찍혀 있었고, 곧 또 눈이 내리기 시작했다.' },
      { id: 'snow-s6', title: '얼어붙은 개울', text: '얼어붙은 개울가로 내려가 살펴보았다.\n두꺼운 얼음 아래로 검은 물이 흐르는 듯한 그림자가 보였다. 귀를 대 보니 아주 작게 물소리가 들렸고, 얼음은 뼈까지 차가웠다.' }
    ],
    volcano: [
      { id: 'volcano-s1', title: '재가 쌓인 길', text: '잿빛 재가 깔린 비탈로 들어가 살펴보았다.\n발소리마다 재가 뽀얗게 일어올랐다. 그 밑에서 아직 온기가 남은 흙이 드러났고, 바람이 재를 실어 멀리까지 날려 보냈다.' },
      { id: 'volcano-s2', title: '굳은 용암의 갈라진 틈', text: '검게 굳은 용암 사이로 들어가 틈을 살펴보았다.\n갈라진 틈 안쪽에서 흐릿한 붉은빛이 숨 쉬듯 어른거렸다. 손을 가까이 대자 열기가 남아 있었지만, 금세 식어 가는 것이 느껴졌다.' },
      { id: 'volcano-s3', title: '재 속의 뼈', text: '재가 두껍게 쌓인 자리를 살펴보았다.\n재 밑에서 짐승의 갈비뼈 같은 것이 반쯤 드러나 있었다. 불에 그을린 흔적이 선명했고, 만지자 부스러져 재가 되었다.' },
      { id: 'volcano-s4', title: '연기 자욱한 골', text: '연기가 낮게 깔린 골짜기로 들어가 보았다.\n숨을 쉴 때마다 목이 칼칼했다. 연기 사이로 붉은 불꽃이 아지랑이처럼 흔들렸지만, 가까이 가 보니 그저 뜨거운 돌 위로 열기가 피어오르는 것이었다.' },
      { id: 'volcano-s5', title: '검은 흙의 발자국', text: '화산 기슭의 검은 흙을 살펴보았다.\n발자국 하나가 검은 흙에 선명하게 남아 있었다. 최근의 것이었지만 주변에는 아무도 없었고, 재가 천천히 그 발자국을 메워 가고 있었다.' },
      { id: 'volcano-s6', title: '불기운이 남은 바위', text: '바위틈으로 피어오르는 열기를 살펴보았다.\n손을 대 보니 바위가 아직 미지근했다. 작은 틈에서 하얀 김만 뽀얗게 올라왔고, 귀를 기울여도 들리는 것은 바람소리뿐이었다.' }
    ],
    cave: [
      { id: 'cave-s1', title: '동굴 입구의 물방울', text: '동굴 입구 안쪽으로 들어가 어둠을 살펴보았다.\n천장에 매달린 물방울이 일정한 간격으로 떨어졌다. 소리가 동굴 안쪽으로 퍼지며 메아리가 되어 돌아왔고, 그 사이로 차가운 바람이 불어왔다.' },
      { id: 'cave-s2', title: '어둠 속의 이끼', text: '동굴 벽을 짚으며 조금 더 안쪽을 살펴보았다.\n손끝에 축축하고 미끄러운 이끼가 묻었다. 벽을 따라가 보니 이끼가 없는 곳을 중심으로 제법 너른 빈 공간이 나왔고, 그 안에서 발자국 같은 것이 희미하게 보였다.' },
      { id: 'cave-s3', title: '석주 사이의 바람', text: '동굴 안쪽 종유석 사이를 지나가며 살펴보았다.\n석주 사이로 바람이 지나가며 낮은 소리를 냈다. 무언가 숨을 쉬는 듯한 소리였지만, 불을 비추자 그저 푸른 돌기둥만 드러났다.' },
      { id: 'cave-s4', title: '박쥐 떼의 날갯짓', text: '동굴 천장 아래로 시선을 올려 살펴보았다.\n천장에 매달려 있던 박쥐 떼가 일제히 날아올라 어둠 속에서 날갯짓 소리가 요란했다. 잠시 뒤 다시 천장에 거꾸로 매달려, 동굴은 조용해졌다.' },
      { id: 'cave-s5', title: '동굴 바닥의 잔해', text: '동굴 바닥의 돌무더기를 살펴보았다.\n오래전 무너져 내린 돌 사이로 부러진 나무 막대기가 박혀 있었다. 누군가 이곳을 지나간 흔적이었지만, 그 너머는 더 짙은 어둠뿐이었다.' },
      { id: 'cave-s6', title: '벽의 좁은 틈', text: '동굴 벽의 좁은 틈을 살펴보았다.\n틈 사이로 희미한 빛이 새어 들어왔다. 바깥 공기의 냄새가 섞여 있었지만, 틈은 사람 하나 겨우 지나갈 정도로 좁아 보였다.' }
    ],
    mine: [
      { id: 'mine-s1', title: '폐광 입구의 레일', text: '폐광 입구로 들어가 녹슨 레일을 살펴보았다.\n레일 위에 작은 광차 바퀴 자국이 반짝였다. 오래된 녹이 손에 묻고, 갱도 안쪽에서 떨어지는 물소리만 규칙적으로 들려왔다.' },
      { id: 'mine-s2', title: '무너진 지지대', text: '갱도 안쪽의 나무 지지대를 살펴보았다.\n기울어진 지지대가 삭아서 부러질 듯 버티고 있었다. 손을 대자 나무가 바스락 소리를 내며 가루를 떨어뜨렸고, 더 안쪽은 돌무더기에 막혀 있었다.' },
      { id: 'mine-s3', title: '광부의 버려진 도구', text: '갱도 구석에 남은 물건들을 살펴보았다.\n자루가 끊어진 곡괭이와 녹슨 양동이가 흙먼지를 뒤집어쓴 채 놓여 있었다. 주인이 돌아오지 않았다는 것만 남아 있었다.' },
      { id: 'mine-s4', title: '갱도 벽의 흠집', text: '갱도 벽면을 손으로 쓸어 보았다.\n곡괭이가 파낸 흠집 사이에 누군가 새긴 듯한 숫자 몇 개가 희미하게 드러났다. 날짜 같은 것이었지만, 정확히 알아볼 수는 없었다.' },
      { id: 'mine-s5', title: '물이 고인 갱도', text: '갱도의 낮은 곳에 고인 물을 살펴보았다.\n발목까지 차는 검은 물 위에 희미한 빛이 일렁였다. 발을 담그자 뼈까지 차가운 기운이 올라왔고, 물속에서 작은 돌멩이 하나가 굴러갔다.' },
      { id: 'mine-s6', title: '폐광 앞의 광차', text: '폐광 앞에 세워진 광차를 살펴보았다.\n바퀴가 반쯤 흙에 묻힌 광차 안에 흙과 돌멩이만 담겨 있었다. 손으로 흔들어 보니 삐걱대는 소리만 났고, 안에서 쓸 만한 것은 나오지 않았다.' }
    ],
    underground: [
      { id: 'underground-s1', title: '지하 수로의 물소리', text: '지하 수로를 따라 안쪽으로 들어가 보았다.\n발목 아래로 찬 물이 발걸음마다 찰랑거렸다. 어둠 속에서 물 흐르는 소리가 점점 가까워졌다가, 벽에 부딪혀 되돌아왔다.' },
      { id: 'underground-s2', title: '벽에 새겨진 표시', text: '수로 벽면을 손으로 더듬으며 살펴보았다.\n손끝에 거친 홈이 걸렸다. 불을 비추자 오래전 누군가 그어 둔 듯한 표시가 드러났지만, 이끼에 덮여 뜻은 읽을 수 없었다.' },
      { id: 'underground-s3', title: '물에 잠긴 통로', text: '수로가 갈라지는 지점을 살펴보았다.\n한쪽 통로는 물에 반쯤 잠겨 있었다. 수면에 비친 불빛이 흔들리며 안쪽으로 이어졌지만, 더 들어가자 물이 무릎까지 차올랐다.' },
      { id: 'underground-s4', title: '천장에서 떨어지는 물', text: '천장이 낮은 수로 구간을 지나며 살펴보았다.\n천장에서 물방울이 뚝뚝 떨어져 물 위에 동그라미를 만들었다. 어둠 속에서 그 소리만 반복되자, 시간이 멈춘 듯한 기분이 들었다.' },
      { id: 'underground-s5', title: '쇠창살의 흔적', text: '수로 옆 벽의 철창 자리를 살펴보았다.\n부식된 쇠창살이 벽에서 떨어져 나갈 듯 매달려 있었다. 안쪽은 막혀 있었지만, 틈 사이로 축축한 바람이 새어 나왔다.' },
      { id: 'underground-s6', title: '물 위에 뜬 이끼', text: '고인 물 위에 뜬 이끼를 살펴보았다.\n초록빛 이끼가 물 위를 덮어 발을 디딜 수 없었다. 장대로 찔러 보니 두께가 제법 있었고, 그 밑에서 검은 물이 고여 있었다.' }
    ],
    crypt: [
      { id: 'crypt-s1', title: '석관 위의 먼지', text: '납골당 안쪽 석관들을 살펴보았다.\n석관 뚜껑에 두껍게 쌓인 먼지를 손으로 쓸어 보았다. 그 아래에는 오래전 누군가 새긴 이름 같은 것이 희미하게 남아 있었지만, 읽을 수는 없었다.' },
      { id: 'crypt-s2', title: '꺼진 촛불의 흔적', text: '왕릉 통로 벽의 촛대를 살펴보았다.\n녹아내린 촛농이 벽을 타고 굳어 있었다. 심지는 오래전에 타 없어졌고, 촛농에는 먼지만 앉아 있었다.' },
      { id: 'crypt-s3', title: '차가운 바람', text: '납골당 깊은 곳으로 들어가 주변을 살폈다.\n발밑에서 올라오는 바람이 유난히 차가웠다. 무덤 칸 사이로 스쳐 지나가는 소리가 나지막한 숨소리처럼 들렸지만, 돌아보니 아무것도 없었다.' },
      { id: 'crypt-s4', title: '돌벽의 금 간 곳', text: '왕릉 돌벽의 갈라진 곳을 살펴보았다.\n벽을 가로지른 금 사이로 어둠이 깊게 패어 있었다. 손을 넣어 보려다 그만두었다. 안쪽에서 흙먼지 냄새만 훅 끼쳐 나왔다.' },
      { id: 'crypt-s5', title: '봉분 위의 풀', text: '왕릉 바깥 봉분의 흙을 살펴보았다.\n돌로 단단히 쌓아 올린 봉분 틈에서 마른 풀 한 포기가 자라고 있었다. 뿌리를 캐 보지는 않았다. 그저 바람에 흔들리는 것만 바라보았다.' },
      { id: 'crypt-s6', title: '무덤 앞의 작은 그릇', text: '석관 앞에 놓인 그릇들을 살펴보았다.\n제사에 쓴 듯한 놋그릇이 먼지를 뒤집어쓴 채 놓여 있었다. 들여다보니 바닥에 마른 물자국만 남아 있었고, 음식은 오래전에 사라졌다.' }
    ],
    graveyard: [
      { id: 'graveyard-s1', title: '비석 사이의 발자국', text: '비석 사이를 지나며 발밑을 살펴보았다.\n흙 위에 누군가 지나간 발자국이 비석을 따라 이어져 있었다. 발자국은 어느 비석 앞에서 멈췄고, 그 비석에는 아무 이름도 새겨져 있지 않았다.' },
      { id: 'graveyard-s2', title: '무너진 비석', text: '기울어진 비석을 살펴보았다.\n비석이 한쪽으로 넘어져 흙에 반쯤 묻혀 있었다. 새겨진 글씨는 오래된 세월에 닳아 읽을 수 없었고, 그 위에 이끼가 초록으로 앉아 있었다.' },
      { id: 'graveyard-s3', title: '까마귀의 울음', text: '공동묘지 안쪽으로 들어가 주변을 살폈다.\n무덤 위에 앉았던 까마귀가 낮게 울며 날아올랐다. 날개 소리가 멀어지고 나니, 묘지에는 바람에 흔들리는 마른 풀소리만 남았다.' },
      { id: 'graveyard-s4', title: '바람에 꺾인 촛불', text: '누군가 세워 둔 촛불 자리를 살펴보았다.\n작은 촛농 덩어리 위에 심지가 꺾여 있었다. 누군가 이곳을 찾아왔던 흔적이었지만, 지금은 차가운 돌 위에 먼지만 남아 있었다.' },
      { id: 'graveyard-s5', title: '무덤 사이의 안개', text: '안개가 낀 묘지 안쪽을 걸으며 살펴보았다.\n발목 높이로 깔린 안개가 무덤 사이를 미끄러지듯 흘렀다. 그 안에서 누군가 서 있는 듯한 그림자가 보였으나, 안개가 걷히자 그 자리에는 작은 돌무더기만 있었다.' },
      { id: 'graveyard-s6', title: '흙이 부풀어 오른 자리', text: '묘지 가장자리 흙이 부풀어 오른 곳을 살펴보았다.\n흙이 새로 덮인 듯 다른 곳보다 색이 짙었다. 하지만 그 위에는 풀 한 포기 나지 않았고, 삽 자국 같은 것도 보이지 않았다.' }
    ]
  };
  /* 괴물 조우 서술 2편씩 — {monster} 자리에 괴물 이름이 들어간다. */
  const EXPLORE_ENCOUNTER_SCENES = {
    water: [
      { id: 'water-e1', title: '물안개 사이의 기척', text: '강변 갈대숲을 헤치고 더 깊이 들어갔을 때였다. 잔물결이 크게 흔들리더니, 물안개가 걷히며 그 모습을 드러낸 것은 {monster}.' },
      { id: 'water-e2', title: '등 뒤의 물소리', text: '젖은 자갈밭을 따라 물가 안쪽을 살폈다. 등 뒤에서 물이 튀는 소리가 나 돌아보니, {monster}의 그림자가 물 위에 길게 드리워져 있었다.' }
    ],
    marsh: [
      { id: 'marsh-e1', title: '수렁 너머의 기척', text: '늪 안쪽 갈대밭으로 들어가 발밑을 살폈다. 검은 물이 출렁이며 무언가를 토해 냈다. 진흙투성이가 된 것은 다름 아닌 {monster}.' },
      { id: 'marsh-e2', title: '검은 물의 실루엣', text: '물풀을 헤치며 습지 안쪽을 살폈다. 발이 빠질 듯한 수렁 너머에 {monster}의 실루엣이 서 있었다.' }
    ],
    forest: [
      { id: 'forest-e1', title: '덤불 속 붉은 눈', text: '덤불을 헤치고 숲 더 깊은 곳으로 들어갔다. 등 뒤에서 낙엽이 바스락거리더니, 나뭇가지 사이로 {monster}의 붉은 눈이 번뜩였다.' },
      { id: 'forest-e2', title: '고목 그늘의 습격자', text: '고목 뒤 그늘을 살피며 발을 옮겼다. 숨을 죽인 풀숲이 갈라지며 {monster} 한 마리가 모습을 드러냈다.' }
    ],
    plain: [
      { id: 'plain-e1', title: '풀결이 갈라지는 자리', text: '들길 옆 풀밭을 헤치고 더 멀리 들어갔다. 바람에 눕던 풀결이 한 곳에서만 거세게 흔들리더니, 그 안에서 {monster} 한 마리가 튀어나왔다.' },
      { id: 'plain-e2', title: '들판의 그림자', text: '넓은 들판을 가로질러 지평선 가까이 다가갔다. 메마른 풀 사이로 낮게 깔린 그림자가 일어서더니, {monster}의 온전한 모습이 드러났다.' }
    ],
    hill: [
      { id: 'hill-e1', title: '능선 너머의 기척', text: '구릉 위 능선을 넘어 반대편 비탈을 살폈다. 바람에 흔들리던 풀숲이 갈라지며 {monster}의 모습이 드러났다.' },
      { id: 'hill-e2', title: '돌무더기의 소리', text: '언덕 중턱 돌무더기 뒤를 돌아 들어갔다. 그늘이 지며 낮게 울리는 소리가 들리더니, 돌 틈에서 {monster} 한 마리가 기어 나왔다.' }
    ],
    mountain: [
      { id: 'mountain-e1', title: '바위틈의 기척', text: '바위 비탈을 오르며 안쪽 골을 살폈다. 바위틈에서 바람이 불어 나오더니, 좁은 틈을 비집고 {monster} 한 마리가 모습을 드러냈다.' },
      { id: 'mountain-e2', title: '산길의 울음', text: '산길 가장자리 돌무더기를 밟고 올라섰다. 돌부스러기가 흘러내리는 소리와 함께 {monster}의 울음 같은 것이 골짜기를 울렸다.' }
    ],
    ravine: [
      { id: 'ravine-e1', title: '계곡의 메아리 사이', text: '계곡 안쪽으로 더 들어가 바위 그늘을 살폈다. 메아리처럼 되돌아오던 발소리 사이로, {monster} 한 마리가 물가에서 고개를 들었다.' },
      { id: 'ravine-e2', title: '협곡 벽의 그림자', text: '협곡 벽을 따라 좁은 길을 걸었다. 등 뒤에서 돌이 굴러떨어지는 소리가 나 돌아보니, {monster}의 그림자가 벽 위에 비쳐 있었다.' }
    ],
    road: [
      { id: 'road-e1', title: '수레바퀴 자국 끝', text: '길가 풀숲을 헤치고 더 안쪽을 살폈다. 수레바퀴 자국을 따라가던 시선 끝에, {monster} 한 마리가 서 있었다.' },
      { id: 'road-e2', title: '이정표 뒤의 기척', text: '낡은 이정표 뒤쪽 그늘을 살폈다. 인기척이 스치더니 {monster}의 모습이 풀숲에서 드러났다.' }
    ],
    ruin: [
      { id: 'ruin-e1', title: '부서진 기둥 뒤', text: '무너진 담장 안쪽으로 들어가 돌무더기 사이를 살폈다. 부서진 기둥 뒤에서 그림자가 움직이더니, {monster} 한 마리가 모습을 드러냈다.' },
      { id: 'ruin-e2', title: '폐허의 그늘', text: '폐허 깊은 곳의 그늘진 방을 들여다보았다. 흙먼지가 일며 그 안에서 {monster}의 실루엣이 일어섰다.' }
    ],
    desert: [
      { id: 'desert-e1', title: '모래가 흘러내린 자리', text: '모래언덕 그늘을 지나 더 깊이 들어갔다. 모래가 사락사락 흘러내리더니, 그 속에서 {monster} 한 마리가 몸을 드러냈다.' },
      { id: 'desert-e2', title: '마른 강바닥의 그림자', text: '마른 강바닥을 따라가며 주변을 살폈다. 바짝 마른 풀숲이 흔들리더니 {monster}의 그림자가 모래 위에 드리웠다.' }
    ],
    rock: [
      { id: 'rock-e1', title: '바위틈의 소리', text: '바위산의 돌무더기 사이를 기어 들어가 살폈다. 바위틈에서 돌이 부딪히는 소리가 나더니, {monster} 한 마리가 모습을 드러냈다.' },
      { id: 'rock-e2', title: '바위 그늘의 눈빛', text: '바위 벽 그늘을 따라 좁은 길을 걸었다. 등 뒤에서 낮은 숨소리가 들려 돌아보니, {monster}의 붉은 눈이 이쪽을 보고 있었다.' }
    ],
    snow: [
      { id: 'snow-e1', title: '눈 위의 그림자', text: '눈 덮인 비탈을 지나 더 깊은 숲으로 들어갔다. 발자국이 찍히지 않던 눈 위에, 갑자기 {monster}의 그림자가 드리워졌다.' },
      { id: 'snow-e2', title: '눈을 털며 나온 것', text: '눈보라가 잠시 잦아든 틈을 타 주변을 살폈다. 하얀 풀숲이 흔들리더니 {monster} 한 마리가 눈을 털며 모습을 드러냈다.' }
    ],
    volcano: [
      { id: 'volcano-e1', title: '연기 속의 실루엣', text: '재가 쌓인 비탈을 지나 검은 바위 사이로 들어갔다. 재가 뽀얗게 일어나더니, 연기 속에서 {monster}의 모습이 드러났다.' },
      { id: 'volcano-e2', title: '재를 밟고 나선 것', text: '화산 기슭의 그늘진 골을 살폈다. 뜨거운 돌 틈에서 열기가 뿜어 나오더니, {monster} 한 마리가 검은 재를 밟고 나섰다.' }
    ],
    cave: [
      { id: 'cave-e1', title: '어둠 속의 눈빛', text: '동굴 안쪽으로 더 깊이 들어가 어둠을 살폈다. 천장에서 떨어지는 물소리가 멎더니, 어둠 속에서 {monster}의 눈이 번뜩였다.' },
      { id: 'cave-e2', title: '통로의 날갯짓', text: '동굴 벽을 짚으며 좁은 통로를 지났다. 등 뒤에서 날갯짓 같은 소리가 스치더니, {monster} 한 마리가 모습을 드러냈다.' }
    ],
    mine: [
      { id: 'mine-e1', title: '갱도의 그림자', text: '폐광 갱도를 따라 안쪽으로 들어갔다. 무너진 지지대 너머 어둠에서 {monster}의 그림자가 일어섰다.' },
      { id: 'mine-e2', title: '레일 위의 기척', text: '갱도 벽을 더듬으며 구석진 곳을 살폈다. 녹슨 레일이 삐걱거리더니, 그 위로 {monster} 한 마리가 기어 올라왔다.' }
    ],
    underground: [
      { id: 'underground-e1', title: '수로의 출렁임', text: '지하 수로를 따라 더 깊이 들어갔다. 발목을 스치던 물이 크게 출렁이더니, 어둠 속에서 {monster}의 모습이 드러났다.' },
      { id: 'underground-e2', title: '갈라진 통로의 기척', text: '물에 젖은 통로를 지나 갈라지는 지점을 살폈다. 등 뒤에서 물보라가 튀더니, {monster} 한 마리가 이쪽을 향해 몸을 돌렸다.' }
    ],
    crypt: [
      { id: 'crypt-e1', title: '석관 사이의 그림자', text: '납골당 안쪽 석관 사이를 지나갔다. 차가운 바람이 스치더니, 어둠 속에서 {monster}의 그림자가 스르르 일어섰다.' },
      { id: 'crypt-e2', title: '꺼진 촛대 옆', text: '왕릉 통로 구석을 살폈다. 꺼진 촛대 옆에서 인기척이 느껴져 돌아보니, {monster} 한 마리가 서 있었다.' }
    ],
    graveyard: [
      { id: 'graveyard-e1', title: '무덤 뒤의 기척', text: '비석 사이를 지나 묘지 안쪽으로 들어갔다. 흙이 파헤쳐지는 소리가 들리더니, 무덤 뒤에서 {monster} 한 마리가 모습을 드러냈다.' },
      { id: 'graveyard-e2', title: '안개 속의 그림자', text: '안개가 깔린 무덤 사이를 걸었다. 희미한 그림자가 돌아서더니, 그 자리에 선 것은 {monster}.' }
    ]
  };
  /* 새 지형 이름(coast·lake 등)과 이름 없는 지형은 가까운 묘사 묶음으로 연다. */
  const EXPLORE_SCENE_ALIAS = { coast: 'water', lake: 'water', other: 'plain' };
  const EXPLORE_SCENE_RECENT_LIMIT = 12;
  /* 0.9.11 — 특별 지형 사건이 없을 때의 조사 결과: 괴물 조우 30%, 나머지는 지형별 상황 묘사. */
  const FIELD_EXPLORE_ENCOUNTER_CHANCE = 0.3;
  function exploreScenePool(table, terrainClass) {
    return table[terrainClass] || table[EXPLORE_SCENE_ALIAS[terrainClass]] || table.plain;
  }
  function pickExploreScene(pool) {
    const c = ensureCampaign(),
      recent = c.recentExploreScenes || [];
    let available = pool.filter(s => !recent.includes(s.id));
    if (!available.length) {
      // 이 묘사 묶음을 다 보았으면 그 묶음 기록만 지워 다시 돌 수 있게 한다.
      c.recentExploreScenes = recent.filter(id => !pool.some(s => s.id === id));
      available = pool;
    }
    const next = available[Math.floor(Math.random() * available.length)];
    c.recentExploreScenes = [...(c.recentExploreScenes || []).filter(id => id !== next.id), next.id].slice(
      -EXPLORE_SCENE_RECENT_LIMIT
    );
    return next;
  }
  function pickExploreFlavor(terrainClass) {
    return pickExploreScene(exploreScenePool(EXPLORE_FLAVOR_SCENES, terrainClass));
  }
  function pickExploreEncounter(terrainClass) {
    return pickExploreScene(exploreScenePool(EXPLORE_ENCOUNTER_SCENES, terrainClass));
  }
  /* 상황 창에 지형별 짧은 장면을 펼친다. 선택지 '현재 지역을 더 깊게 조사한다'의 말을 이어받아
   * 지형에 맞는 행동 → 반응·결과 순으로 두 문단을 보여 주고, 길목으로 돌아가거나 한 번 더 살피게 한다. */
  function showExploreFlavor(field, scene) {
    clear();
    game.location = field.name;
    $('#story-title').textContent = scene.title;
    $('#location-kicker').textContent = `${field.name} · ${field.terrain} 지형 조사`;
    render();
    log(scene.text);
    button('계속 살핀다', '이 지역을 한 번 더 깊게 살핀다 — 또 다른 장면이나 괴물이 기다릴 수 있다', () =>
      exploreField(field)
    );
    button('길목으로 돌아간다', '조사를 마치고 길목 선택으로 돌아간다', () => showField(field, ''));
  }
  /* 괴물 조우 장면. 지형에 맞는 서술로 괴물이 드러나게 하고, 전투(또는 물러나기)로 잇는다. */
  function showExploreEncounter(field, monsterId, opts = {}) {
    const terrainClass = terrainClassOf(field),
      monster = DATA.monsters[monsterId];
    if (!monster) {
      showExploreFlavor(field, pickExploreFlavor(terrainClass));
      return;
    }
    const template = pickExploreEncounter(terrainClass),
      monsterName = opts.displayName || monster.name,
      text = template.text.replace(/\{monster\}/g, monsterName);
    clear();
    game.location = field.name;
    $('#story-title').textContent = template.title;
    $('#location-kicker').textContent = `${field.name} · ${field.terrain} 지형 조사`;
    render();
    log(text);
    log(
      opts.elite
        ? '보통 괴물과는 기세가 다릅니다. 쓰러뜨리면 경험과 전리품을 더 많이 얻지만, 만만히 볼 상대가 아닙니다.'
        : '괴물이 이쪽을 알아챘습니다. 먼저 달려들거나, 숨을 죽여 물러날 수 있습니다.',
      'system'
    );
    button(
      opts.elite ? '무기를 들고 맞선다' : `${monsterName}에게 먼저 달려든다`,
      opts.elite
        ? '기세 센 괴물과 맞선다 — 쓰러뜨리면 경험과 전리품을 더 많이 얻는다'
        : '괴물과 싸운다 — 이기면 경험과 전리품을 얻는다',
      () => {
        field.explored = true;
        startCombat(monsterId, monsterName, 'field-stay');
      }
    );
    if (opts.retreat)
      button('숨을 죽여 물러난다', '괴물의 시야에서 벗어나 길목 선택으로 돌아간다', () => {
        showField(field, '발소리를 죽여 괴물의 시야에서 벗어났습니다. 길목으로 돌아왔습니다.');
      });
  }
  function terrainClassOf(field) {
    const known = [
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
    if (known.includes(field.terrainClass)) return field.terrainClass;
    const t = field.terrain || '';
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
    if (/늪|습지|소택|갈대|삼각주|갯벌/.test(t)) return 'marsh';
    if (/골|협곡|계곡|골짜기/.test(t)) return 'ravine';
    if (/산|봉|고개|능선|비탈|낭떠러지/.test(t)) return 'mountain';
    if (/언덕|둑|제방/.test(t)) return 'hill';
    if (/길|다리|삼거리|장터/.test(t)) return 'road';
    if (/들|평원|평지|밭|벌|둔치/.test(t)) return 'plain';
    if (/물|여울|호반|개울|폭포|저수지|포구|수로|샘|못|연못|나루/.test(t)) return 'water';
    return 'other';
  }
  /* 새 지형 분류(사막·돌산·설산·동굴 등)는 필드 일러스트를 고르는 데 쓰고, 사건은 가장 가까운 기존 사건 묶음으로 연다. */
  const TERRAIN_EVENT_ALIAS = {
    desert: 'plain',
    rock: 'mountain',
    snow: 'mountain',
    volcano: 'mountain',
    cave: 'other',
    mine: 'other',
    underground: 'other',
    crypt: 'ruin',
    graveyard: 'ruin',
    coast: 'water',
    lake: 'water'
  };
  function terrainEventPool(terrainClass) {
    return (
      TERRAIN_EVENT_POOLS[terrainClass] ||
      TERRAIN_EVENT_POOLS[TERRAIN_EVENT_ALIAS[terrainClass]] ||
      TERRAIN_EVENT_POOLS.other
    );
  }
  /* 0.9.8 — 조사 사건이 성공 시 아이템·은화를 주는 '보상 사건'인지 판별한다(물약·붕대·약초·은화 등).
   * 0.9.9 — 조사 사건 40종 전부(아이템·은화·회복·서사 판정)가 한 번 나오면 소진·쿨다운을 갖는다. */
  function fieldEventGrantsLoot(event) {
    const outcome = event?.success;
    if (!outcome) return false;
    if (outcome.item) return true;
    if (Array.isArray(outcome.items) ? outcome.items.length > 0 : Boolean(outcome.items)) return true;
    if (typeof outcome.gold === 'function') return true;
    return Number(outcome.gold) > 0;
  }
  /* 0.9.9 — 비전투 지형 사건(조사) 40종 전부에 쿨다운을 건다.
   *  · 같은 필드(field): 사건이 1번 나온 순간 field.exploreEventUsed = true(회복·판정 사건도 즉시 소진).
   *  · 필드 간 연속 반복 방지: 사건이 나온 뒤 FIELD_EVENT_COOLDOWN(3)번의 필드 이동/전투 루틴이 지나야
   *    다음 비전투 지형 사건이 나온다(fieldEventCooldown을 advanceField·field-won·field-stay에서 하나씩 내린다).
   *  · 소진·쿨다운 중에는 사건 대신 일반 서술만 남기고 필드 선택으로 돌아간다(5% 기세 센 괴물은 그대로). */
  const FIELD_EVENT_COOLDOWN = 3;
  function fieldEventBlocked(field) {
    const c = ensureCampaign();
    /* exploreLootUsed는 0.9.8 세이브 호환 — 이미 사건을 겪은 필드로 본다. */
    return Boolean(field?.exploreEventUsed || field?.exploreLootUsed) || (c.fieldEventCooldown || 0) > 0;
  }
  function tickFieldEventCooldown() {
    const c = ensureCampaign();
    if ((c.fieldEventCooldown || 0) > 0) c.fieldEventCooldown -= 1;
  }
  function pickFieldEvent(terrainClass, options = {}) {
    const c = ensureCampaign(),
      terrainPool = terrainEventPool(terrainClass),
      allowLoot = options.allowLoot !== false,
      pool = allowLoot ? terrainPool : terrainPool.filter(e => !fieldEventGrantsLoot(e));
    /* 보상 사건을 뺀 풀이 비면(산길·큰길처럼 4종 모두 보상 사건인 지형) null — exploreField가 빈손 서술로 처리한다. */
    if (!pool.length) return null;
    const recent = c.recentFieldEvents || [];
    let available = pool.filter(e => !recent.includes(e.id));
    if (!available.length) {
      // 이 지형의 사건을 다 겪었으면 그 지형 기록만 지워 다시 돌 수 있게 한다.
      c.recentFieldEvents = recent.filter(id => !pool.some(e => e.id === id));
      available = pool;
    }
    const next = available[Math.floor(Math.random() * available.length)];
    /* 0.9.9 — 개별 사건 ID도 최근 10개까지 피해 같은 사건이 연달아 겹치지 않게 한다. */
    c.recentFieldEvents = [...(c.recentFieldEvents || []).filter(id => id !== next.id), next.id].slice(-10);
    return next;
  }
  function applyFieldOutcome(outcome, field) {
    const level = field.region?.level || 1,
      parts = [],
      value = v => (typeof v === 'function' ? v(level, field) : v);
    const xp = Math.max(0, Math.round(value(outcome.xp) || 0));
    if (xp > 0) {
      gainXp(xp);
      parts.push(`경험치 ${xp}`);
    }
    const gold = Math.round(value(outcome.gold) || 0);
    if (gold > 0) {
      game.gold += gold;
      parts.push(`은화 ${gold}닢`);
    }
    const goldLoss = Math.min(game.gold, Math.max(0, Math.round(value(outcome.goldLoss) || 0)));
    if (goldLoss > 0) {
      game.gold -= goldLoss;
      parts.push(`은화 ${goldLoss}닢 손실`);
    }
    const items = [];
    if (Array.isArray(outcome.items)) items.push(...outcome.items.map(value));
    if (outcome.item) items.push(value(outcome.item));
    for (const id of items) {
      if (!id) continue;
      if (addItem(id)) parts.push(`${DATA.items[id]?.name || id} 획득`);
    }
    if (outcome.hpLoss) {
      const loss = Math.max(0, Math.min(game.hp - 1, Math.ceil(game.maxHp * outcome.hpLoss)));
      if (loss > 0) {
        game.hp -= loss;
        parts.push(`생명력 ${loss} 손실`);
      }
    }
    if (outcome.mpLoss) {
      const loss = Math.max(0, Math.min(game.mp, Math.ceil(game.maxMp * outcome.mpLoss)));
      if (loss > 0) {
        game.mp -= loss;
        parts.push(`마력 ${loss} 손실`);
      }
    }
    if (outcome.healHp) {
      const gain = Math.min(Math.ceil(game.maxHp * outcome.healHp), game.maxHp - game.hp);
      if (gain > 0) {
        game.hp += gain;
        parts.push(`생명력 ${gain} 회복`);
      }
    }
    if (outcome.healMp) {
      const gain = Math.min(Math.ceil(game.maxMp * outcome.healMp), game.maxMp - game.mp);
      if (gain > 0) {
        game.mp += gain;
        parts.push(`마력 ${gain} 회복`);
      }
    }
    return parts.join(' · ');
  }
  function rollOutcomeLine(r, label) {
    const outcome = r.die === 20 ? '대성공!' : r.die === 1 ? '대실패…' : r.success ? '성공!' : '실패…';
    return `${label} — ${outcome}`;
  }
  function exploreField(field) {
    /* 0.9.7 (#10642) — 조사는 몇 번이고 다시 할 수 있다. field.explored는 '조사한 적 있음' 기록으로만 남기고,
       누를 때마다 지형 사건(또는 5% 기세 센 괴물)을 새로 뽑는다.
     * 0.9.8 — 다만 아이템·은화를 주는 조사 보상 사건은 이 필드(스테이지)에서 최대 1번만 나온다.
     * 0.9.9 — 회복·서사 판정 사건까지 포함한 비전투 지형 사건 40종 전부로 넓힌다. 한 필드에서 1번 나오면
       field.exploreEventUsed = true로 소진되고, 등장 뒤 3번의 필드 이동/전투 루틴이 지나야 다시 나온다
       (fieldEventCooldown).
     * 0.9.11 (#11573) — 사건이 없거나 이미 소진·쿨다운 중이면 단조로운 안내문 대신, 괴물 조우(30%) 또는
       지형별 '상황 묘사'(flavor scene)를 상황 창에 펼친다. 5% 기세 센 괴물 조우도 즉시 전투 대신
       지형에 맞는 조우 서술을 거쳐 전투로 이어 간다. */
    field.exploredCount = (field.exploredCount || 0) + 1;
    const terrainClass = terrainClassOf(field);
    // 5% 확률로 정예 개체가 먼저 모습을 드러낸다(기존 필드 탐험의 위험 요소 유지).
    // 0.5.18 — 5단계 등급 통일로 표시 이름을 '정예 개체'로 바꿨다(등급은 정예, 원본이 보스면 보스).
    if (Math.random() < 0.05) {
      const source = W.monsters[field.monsterId];
      if (source) {
        field.explored = true;
        const rareId = 'rare-' + (field.stepKey || Date.now()), // 내부 ID·isRare(드랍 ×2) 플래그는 옛 세이브 호환을 위해 유지
          eliteLabel = source.gradeLabel === '보스' ? '보스' : '정예';
        DATA.monsters[rareId] = {
          ...source,
          name: '기세 센 ' + source.name,
          /* 0.5.31 — 기세 센 개체 완화(0.5.24: HP ×1.60 · 공격 ×1.30 · 방어 ×1.25 → HP ×1.40 · 공격 ×1.22 · 방어 ×1.18).
           * 탐색 5% 돌발 조우가 20~30턴 장기전·저레벨 즉사의 함정이 되던 것을 줄인다(경험치 ×2·전리품 배지는 유지). */
          hp: Math.ceil(source.hp * 1.4),
          attack: Math.ceil(source.attack * 1.22),
          defense: Math.ceil((source.defense || 0) * 1.18),
          xp: source.xp * 2,
          drops: [...(source.drops || [])],
          gradeLabel: eliteLabel,
          gradeKey: MONSTER_GRADE_KEYS[eliteLabel] || 'elite',
          isBoss: eliteLabel === '보스',
          isRare: true,
          description:
            '이 지역의 괴물 중 유난히 사나운 개체. 쓰러뜨리면 더 많은 경험과 전리품을 얻는다.'
        };
        showExploreEncounter(field, rareId, { elite: true, displayName: '기세 센 ' + source.name });
        return;
      }
    }
    if (!fieldEventBlocked(field)) {
      const event = pickFieldEvent(terrainClass);
      if (event) {
        /* 사건은 '나온 순간' 한 번으로 센다 — 미루고 물러나도 같은 필드에서 다시 뽑히지 않는다.
         * 0.9.9 — 회복·판정 사건도 즉시 소진하고, 등장 뒤 3번의 필드 이동/전투 루틴 동안은 다음 사건을 쉬게 한다. */
        field.exploreEventUsed = true;
        ensureCampaign().fieldEventCooldown = FIELD_EVENT_COOLDOWN;
        if (fieldEventGrantsLoot(event)) field.exploreLootUsed = true;
        const level = field.region.level || 1,
          dc = Math.max(6, 9 + Math.floor(level * 0.5) + (event.dcMod || 0)),
          waystoneBonus = game.flags.waystone ? 2 : 0,
          bonus = waystoneBonus,
          statLabel = DATA.stats[event.stat] || event.stat;
        clear();
        game.location = field.name;
        $('#story-title').textContent = event.title;
        $('#location-kicker').textContent = `${field.name} · ${field.terrain} 지형 조사`;
        render();
        log(event.text);
        log(
          `${event.terrainNote || field.terrain + ' 지형의 사건이 기다립니다.'} ${statLabel} 솜씨가 통하면 보상을, 통하지 않으면 작은 대가를 치릅니다.` +
            (waystoneBonus ? ' 첫 길에 오른 날 경계석에서 읽은 옛 맹약이 길잡이가 됩니다.' : ''),
          'system'
        );
        button(
          event.action,
          `${statLabel}으로 맞선다 — 잘 풀리면 보상, 어긋나면 작은 대가`,
          () => {
            const r = roll(event.stat, dc, bonus);
            field.explored = true;
            const outcome = r.success ? event.success : event.failure,
              gained = applyFieldOutcome(outcome, field);
            render();
            showField(
              field,
              `${rollOutcomeLine(r, event.checkLabel || event.title)}${gained ? ' · ' + gained : ''}`
            );
            log(outcome.text);
          }
        );
        button('조사를 미루고 물러난다', '이 필드의 조사 기회를 남겨 두고 돌아간다', () =>
          showField(field, '발자국을 다시 살피기로 하고 이번 조사는 미뤘습니다.')
        );
        return;
      }
    }
    /* 0.9.11 — 특별 지형 사건이 없거나 이미 소진·쿨다운 중: 괴물 조우 또는 지형별 상황 묘사. */
    if (Math.random() < FIELD_EXPLORE_ENCOUNTER_CHANCE) {
      const id = pickFieldMonster(
        field.region,
        field.region?.level || fieldLevel(ensureCampaign()),
        field.terrainClass || field
      );
      if (id) {
        showExploreEncounter(field, id, { retreat: true });
        return;
      }
    }
    showExploreFlavor(field, pickExploreFlavor(terrainClass));
  }
  function fightField(field) {
    const id = fieldFoeId(field) || field.region.monsters[0];
    if (!id) {
      advanceField();
      return;
    }
    startCombat(id, DATA.monsters[id].name, 'field-won');
  }
  function advanceField() {
    const c = ensureCampaign();
    /* 0.9.9 — 필드 이동 1번을 루틴으로 세어 비전투 지형 사건 쿨다운을 하나 내린다. */
    tickFieldEventCooldown();
    let note = '';
    if (c.currentField?.stepKey && !c.completedFieldKeys.includes(c.currentField.stepKey)) {
      c.completedFieldKeys.push(c.currentField.stepKey);
      c.visitedFields++;
    }
    if (c.currentField?.rumor && !c.currentField.rumorUsed)
      note = `광장 소문에 적힌 ${josa(c.currentField.rumor.item, '은/는')} 이 필드에 남겨 두고 길을 이어갑니다.`;
    c.rumor = null;
    c.fieldStep++;
    const dest = getLegDestinations(c);
    if (c.fieldStep >= (c.fieldTarget || W.FIELDS_PER_LEG)) {
      if (dest) {
        arriveTown(dest);
        return;
      }
      completeKingdom(W.kingdoms.find(k => k.id === c.kingdom));
      return;
    }
    if (note) log(note, 'system');
    const prevField = c.currentField,
      prevRegion = c.currentRegion,
      travelLevel = Math.max(1, Math.min(30, prevRegion?.level || fieldLevel(c) || 1));
    c.currentField = null;
    c.currentRegion = null;
    /* 0.5.19(#2351) — 필드 이동 중 통합 이동 이벤트 추첨(나무상자 · 떠돌이 행상 · 쓰러진 수레).
     * 0.5.28 — 두 갈래 길이 사라지고, 이동 이벤트가 없으면 바로 다음 길목으로 이어진다. */
    const travelEvent = rollTravelEvent(c);
    const travelCtx = {
      level: travelLevel,
      fromName: prevField?.name || '필드',
      region: prevRegion,
      terrainClass: normalizeTerrainClass(prevField)
    };
    if (travelEvent === 'chest') {
      c.fieldChestCooldown = FIELD_CHEST_COOLDOWN;
      showFieldChest(c, travelCtx);
      return;
    }
    if (travelEvent === 'wandering-merchant') {
      c.travelMerchantCooldown = TRAVEL_MERCHANT_COOLDOWN;
      showWanderingMerchant(c, travelCtx);
      return;
    }
    if (travelEvent === 'fallen-cart') {
      c.travelCartCooldown = TRAVEL_CART_COOLDOWN;
      showFallenCart(c, travelCtx);
      return;
    }
    c.townGoodwill = false;
    continueJourney();
  }
  /* ===== 0.5.16(#2065 · #2077) 필드 이동 중 나무상자 이벤트 =====
   * 필드에서 다음 필드로 이동(advanceField)할 때 12% 확률로 길가에 나무상자가 나타난다.
   * 선택지는 '상자를 연다' · '그냥 지나친다' 두 가지다. 열면 금화(은화) 38% · 잡화 34% · 몬스터 기습 28%로 갈린다.
   * 마을·수도·상점 등 안전 구역에서는 나오지 않고, 한 번 나타나면 다음 3번의 필드 이동은 쉬다(쿨다운).
   * 보상 등급은 현재 지역 레벨(itemGradeForLevel 상한)을 넘지 않는다(#2110). */
  const FIELD_CHEST_CHANCE = 0.12,
    FIELD_CHEST_MIN_STEP = 2,
    FIELD_CHEST_COOLDOWN = 3,
    FIELD_CHEST_OUTCOMES = [
      { id: 'gold', weight: 38 },
      { id: 'goods', weight: 34 },
      { id: 'monster', weight: 28 }
    ],
    FIELD_CHEST_GOODS = ['hpPotion', 'mpPotion', 'wildHerbs', 'bandage'];
  function rollFieldChest(c) {
    if ((c.fieldChestCooldown || 0) > 0) {
      c.fieldChestCooldown -= 1;
      return false;
    }
    // 구간을 나선 직후(첫 장)에는 나오지 않게 하고, 쿨다운이 끝났을 때만 추첨한다.
    if ((c.fieldStep || 0) < FIELD_CHEST_MIN_STEP) return false;
    return Math.random() < FIELD_CHEST_CHANCE;
  }
  function fieldChestOutcome() {
    const total = FIELD_CHEST_OUTCOMES.reduce((sum, o) => sum + o.weight, 0);
    let r = Math.random() * total;
    for (const o of FIELD_CHEST_OUTCOMES) {
      if (r < o.weight) return o.id;
      r -= o.weight;
    }
    return 'gold';
  }
  function fieldChestGold(level) {
    return Math.max(3, Math.round(4 + level * 1.5 + Math.random() * (3 + level * 0.5)));
  }
  function showFieldChest(c, { level = 1, fromName = '필드', region = null, terrainClass = '' } = {}) {
    game.location = `${fromName} · 나무상자`;
    clear();
    $('#story-title').textContent = '길가의 나무상자';
    $('#location-kicker').textContent = `${fromName} 너머 · 길가의 나무상자`;
    render();
    log(
      '길을 걷다가 길가 덤불 사이에 놓인 나무상자 하나를 발견했습니다. 쇠테에 이끼가 슬어 오래된 물건 같지만, 뚜껑은 아직 단단히 닫혀 있습니다.'
    );
    log(
      '안에 무엇이 들었을지 알 수 없습니다. 금화나 잡화가 들었을 수도 있지만, 괴물이 숨어 기다리고 있을 수도 있습니다.',
      'system'
    );
    button('상자를 연다', '뚜껑을 연다 — 안에 든 것을 알 수 없다', () =>
      openFieldChest(c, { level, region, terrainClass })
    );
    button('그냥 지나친다', '상자를 건드리지 않고 다음 길로 이동한다', () =>
      continueJourney('나무상자는 건드리지 않고 지나쳤습니다.')
    );
  }
  function showFieldChestResult(text, note = '') {
    clear();
    log(text);
    button('길을 이어간다', '다음 길목으로 이동한다', () => continueJourney(''));
  }
  function openFieldChest(c, { level = 1, region = null, terrainClass = '' } = {}) {
    const outcome = fieldChestOutcome();
    if (outcome === 'gold') {
      const gold = fieldChestGold(level);
      game.gold += gold;
      render();
      showFieldChestResult(
        `상자 안에는 낡은 천에 싸인 은화 주머니가 들었습니다. 은화 ${gold}닢을 챙기고 상자를 덮었습니다.`
      );
      return;
    }
    if (outcome === 'goods') {
      const count = 1 + (Math.random() < 0.45 ? 1 : 0),
        gained = {};
      let substituteGold = 0;
      for (let i = 0; i < count; i++) {
        const id = FIELD_CHEST_GOODS[Math.floor(Math.random() * FIELD_CHEST_GOODS.length)];
        if (addItem(id)) gained[id] = (gained[id] || 0) + 1;
        else {
          // 물약 보관 한도(10개)가 가득 차면 같은 값어치의 은화로 대신 챙긴다.
          substituteGold += Math.max(2, Math.round(6 + level * 2));
        }
      }
      if (substituteGold) game.gold += substituteGold;
      const parts = Object.entries(gained).map(
        ([id, n]) => `${DATA.items[id]?.name || id} ${n}개`
      );
      if (substituteGold) parts.push(`보따리가 가득 차 대신 챙긴 은화 ${substituteGold}닢`);
      const text = parts.length
        ? `상자 안에서 누군가 두고 간 보따리를 찾았습니다. 획득 — ${parts.join(' · ')}`
        : '상자 안의 물건은 모두 보따리가 가득 차 가져오지 못했습니다. 상자를 덮었습니다.';
      render();
      showFieldChestResult(text);
      return;
    }
    // 몬스터 기습 — 현재 지역 레벨·지형에 맞는 몬스터가 상자에서 튀어나와 즉시 전투
    const sourceId = pickFieldMonster(region, level, terrainClass) || pickFieldMonster(null, level, terrainClass);
    if (!sourceId) {
      const gold = fieldChestGold(level);
      game.gold += gold;
      render();
      showFieldChestResult(`상자 안에는 아무것도 없고 은화 ${gold}닢만 남아 있었습니다.`);
      return;
    }
    const source = DATA.monsters[sourceId],
      ambushId = 'chest-ambush-' + sourceId;
    DATA.monsters[ambushId] = { ...source, id: ambushId, chestAmbush: true };
    c.fieldChestWon = false;
    log(`상자를 여는 순간 ${josa(source.name, '이/가')} 안에서 튀어나왔습니다!`, 'system');
    startCombat(ambushId, '나무상자에서 튀어나온 ' + source.name, 'field-chest');
  }
  /* ===== 0.5.19(#2351) 필드 이동 중 비전투 이벤트 2종 =====
   * 사용자가 고른 기획안 1번 '길 잃은 떠돌이 행상' + 3번 '쓰러진 상인의 수레'.
   * "너무 몬스터 만나고 이동하는 반복에서 탈피" 요청대로 두 이벤트 모두 전투 기습이 전혀 없는 순수 비전투 이벤트다.
   * 추첨은 rollTravelEvent() 하나로 묶는다: 나무상자 12%(쿨다운 3칸) → 떠돌이 행상 8%(4칸) → 쓰러진 수레 8%(3칸),
   * 합계 28%로 3~4칸 이동마다 전투 말고 숨 고르는 장면이 끼어든다. 구간 첫 장(fieldStep < 2)과 안전 구역에서는 나오지 않는다. */
  const TRAVEL_MERCHANT_CHANCE = 0.08,
    TRAVEL_MERCHANT_MIN_STEP = 2,
    TRAVEL_MERCHANT_COOLDOWN = 4,
    TRAVEL_MERCHANT_DISCOUNT = 0.28,
    TRAVEL_MERCHANT_SELL_MULT = 1.3,
    TRAVEL_MERCHANT_GOODS = ['hpPotion', 'mpPotion', 'wildHerbs', 'bandage'],
    TRAVEL_CART_CHANCE = 0.08,
    TRAVEL_CART_MIN_STEP = 2,
    TRAVEL_CART_COOLDOWN = 3,
    TRAVEL_CART_HP_RATIO = 0.08;
  const TRAVEL_EVENT_CHANCES = {
    chest: FIELD_CHEST_CHANCE,
    'wandering-merchant': TRAVEL_MERCHANT_CHANCE,
    'fallen-cart': TRAVEL_CART_CHANCE,
    total: FIELD_CHEST_CHANCE + TRAVEL_MERCHANT_CHANCE + TRAVEL_CART_CHANCE
  };
  function rollTravelEventDef(c, cooldownKey, chance, minStep) {
    const cd = Number.isFinite(c[cooldownKey]) ? c[cooldownKey] : 0;
    if (cd > 0) {
      c[cooldownKey] = cd - 1;
      return false;
    }
    if ((c.fieldStep || 0) < minStep) return false;
    return Math.random() < chance;
  }
  function rollTravelEvent(c) {
    if (rollFieldChest(c)) return 'chest';
    if (rollTravelEventDef(c, 'travelMerchantCooldown', TRAVEL_MERCHANT_CHANCE, TRAVEL_MERCHANT_MIN_STEP))
      return 'wandering-merchant';
    if (rollTravelEventDef(c, 'travelCartCooldown', TRAVEL_CART_CHANCE, TRAVEL_CART_MIN_STEP)) return 'fallen-cart';
    return null;
  }
  /* 마을에 닿을 때 쌓아 둔 소문/평판(수레 도움 → 5% 우대, 수레 은화 챙김 → 찝찝한 소문)을 한 번만 반영한다. */
  function consumeTravelGoodwill(c) {
    const notes = [];
    if ((c.shadyPending || 0) > 0) {
      notes.push('수레에서 은화를 챙겼다는 찝찝한 소문이 이 마을까지 퍼졌습니다. 상인들의 시선이 곱지 않습니다.');
      c.shadyPending = 0;
    }
    if ((c.cartGoodwill || 0) > 0) {
      c.cartGoodwill = 0;
      c.townGoodwill = true;
      notes.push('수레를 도와준 상인의 사례가 입소문을 타 이 마을 상점 구매가 5% 우대입니다.');
    } else c.townGoodwill = false;
    return notes.join(' ');
  }
  /* 1) 길 잃은 떠돌이 행상 — 할인 소모품 구매 / 안 쓰는 잡화 비싸게 넘기기 / 길만 알려 주고 보내기 */
  function merchantOffer() {
    const id = TRAVEL_MERCHANT_GOODS[Math.floor(Math.random() * TRAVEL_MERCHANT_GOODS.length)],
      item = DATA.items[id],
      base = price(item),
      cost = Math.max(1, Math.round(base * (1 - TRAVEL_MERCHANT_DISCOUNT)));
    return { id, item, base, cost };
  }
  /* 넘길 만한 물건: 잡화·소모품·재료·전리품, 또는 1~2등급 잉여 장비(퀘스트·이야기·보스 유물 제외). 가장 비싸게 팔리는 한 개를 고른다. */
  function merchantSaleCandidate() {
    const rows = [];
    for (const stack of game.inventory) {
      const item = DATA.items[stack.id] || stack;
      if (!item || ['퀘스트', '이야기'].includes(item.group) || item.slot?.startsWith('quest') || item.type === 'story')
        continue;
      if (/^boss-relic-/.test(stack.id)) continue;
      if (item.slot && (item.grade || 1) > 2) continue;
      const normal = sellValue(item),
        eventPrice = Math.max(1, Math.round(normal * TRAVEL_MERCHANT_SELL_MULT));
      rows.push({ stack, item, normal, price: eventPrice });
    }
    rows.sort((a, b) => b.price - a.price || String(a.item.name).localeCompare(String(b.item.name)));
    return rows[0] || null;
  }
  function showWanderingMerchant(
    c,
    { level = 1, fromName = '필드', region = null, terrainClass = '', note = '', offer = null } = {}
  ) {
    game.location = `${fromName} · 떠돌이 행상`;
    clear();
    $('#story-title').textContent = '길 잃은 떠돌이 행상';
    $('#location-kicker').textContent = `${fromName} 너머 · 떠돌이 행상`;
    render();
    const ctx = { level, fromName, region, terrainClass },
      deal = offer || merchantOffer(),
      sale = merchantSaleCandidate(),
      state = { ...ctx, offer: deal },
      full = Boolean(deal.item.heal) && ownedCount(deal.id) >= 10;
    log(
      '길을 걷다 갈림길 어귀에서 이정표를 한참 들여다보는 나그네를 만났습니다. 등에는 너덜너덜한 보따리, 옆에는 등불을 단 작은 손수레가 서 있습니다. “길을 잃어 한참 헤매고 있었지요. 마침 반가운 얼굴이군요.”'
    );
    log(
      `수레에는 팔지 못하고 남은 물건이 조금 있습니다. ${josa(deal.item.name, '을/를')} ${deal.cost}닢에 넘기겠다고 합니다.${
        sale
          ? ` 짐을 줄이고 싶다며 ${josa(sale.item.name, '을/를')} ${sale.price}닢에 사겠다고 합니다.`
          : ''
      }`
    );
    if (note) log(note, 'system');
    button(
      '할인 소모품을 산다',
      `${deal.item.name} ${deal.cost}닢${deal.item.heal ? ` · 가진 것 ${ownedCount(deal.id)}개` : ''}${full ? ' · 보따리가 가득 찼다' : ''}${game.gold < deal.cost ? ` · 은화가 모자란다(가진 은화 ${game.gold}닢)` : ''}`,
      () => buyFromWanderingMerchant(c, state, deal)
    );
    button(
      '안 쓰는 잡화를 비싸게 넘긴다',
      sale
        ? `${sale.item.name} 한 개 → ${sale.price}닢 · 가진 것 ${sale.stack.count}개`
        : '넘길 만한 잡화나 남는 장비가 가방에 없다',
      () => sellToWanderingMerchant(c, state, sale)
    );
    button('길만 알려 주고 보낸다', '소소한 사례와 세 지방 소문을 얻고 다음 길로 이동한다', () =>
      guideWanderingMerchant(c, ctx)
    );
  }
  function buyFromWanderingMerchant(c, state, deal) {
    if (game.gold < deal.cost)
      return showWanderingMerchant(c, {
        ...state,
        note: `은화가 모자랍니다. ${josa(deal.item.name, '은/는')} ${deal.cost}닢인데 가진 은화는 ${game.gold}닢뿐입니다.`
      });
    if (deal.item.heal && ownedCount(deal.id) >= 10)
      return showWanderingMerchant(c, {
        ...state,
        note: `${josa(deal.item.name, '은/는')} 최대 10개까지만 보관할 수 있어 더는 살 수 없습니다.`
      });
    game.gold -= deal.cost;
    addItem(deal.id);
    render();
    showFieldChestResult(
      `행상에게서 ${josa(deal.item.name, '을/를')} ${deal.cost}닢에 샀습니다. 남은 은화는 ${game.gold}닢입니다. 행상은 고맙다며 고개를 숙였습니다.`,
      `행상에게서 ${josa(deal.item.name, '을/를')} ${deal.cost}닢에 사고 길을 이어갑니다.`
    );
  }
  function sellToWanderingMerchant(c, state, sale) {
    if (!sale)
      return showWanderingMerchant(c, {
        ...state,
        note: '행상이 사겠다는 물건이 가방에 없습니다. 잡화나 재료, 남는 장비가 있어야 넘길 수 있습니다.'
      });
    removeInventoryItem(sale.stack.id);
    game.gold += sale.price;
    render();
    showFieldChestResult(
      `${josa(sale.item.name, '을/를')} 행상에게 ${sale.price}닢에 넘겼습니다. 은화 ${sale.price}닢을 더해 ${game.gold}닢이 되었습니다.`,
      `${josa(sale.item.name, '을/를')} ${sale.price}닢에 넘기고 길을 이어갑니다.`
    );
  }
  function guideWanderingMerchant(c, ctx) {
    const gold = Math.max(1, Math.round(2 + ctx.level * 0.6 + Math.random() * 2)),
      xp = Math.max(2, Math.round(3 + ctx.level * 0.4)),
      omen = WORLD_OMENS[Math.floor(Math.random() * WORLD_OMENS.length)] || '';
    game.gold += gold;
    gainXp(xp);
    render();
    showFieldChestResult(
      `손짓하며 다음 마을로 가는 길을 일러 주었습니다. 고맙다며 수줍게 건넨 사례금 은화 ${gold}닢과 경험 ${xp}을 받았습니다.`,
      omen || `은화 ${gold}닢과 경험 ${xp}을 사례로 받고 길을 이어갑니다.`
    );
  }
  /* 2) 쓰러진 상인의 수레 — 수리 도움(사례+평판) / 은화만 슬쩍(찝찝한 소문) / 모른 척 지나치기. 전투 없음. */
  function cartHelpReward(level) {
    const low = Math.round(12 + level * 2.4),
      high = Math.round(12 + level * 2.4 + 4 + level * 0.8);
    return { low, high, xp: 8 + Math.round(level * 1.8) };
  }
  function cartStealReward(level) {
    const low = Math.round(22 + level * 4),
      high = Math.round(22 + level * 4 + 6 + level * 1.2);
    return { low, high };
  }
  function cartHpLoss() {
    return Math.min(Math.max(1, Math.round(game.maxHp * TRAVEL_CART_HP_RATIO)), Math.max(0, game.hp - 1));
  }
  function showFallenCart(c, { level = 1, fromName = '필드', region = null, terrainClass = '', note = '' } = {}) {
    game.location = `${fromName} · 쓰러진 수레`;
    clear();
    $('#story-title').textContent = '쓰러진 상인의 수레';
    $('#location-kicker').textContent = `${fromName} 너머 · 쓰러진 수레`;
    render();
    const ctx = { level, fromName, region, terrainClass },
      help = cartHelpReward(level),
      steal = cartStealReward(level),
      hpLoss = cartHpLoss();
    log(
      '길가 수풀에 반쯤 기울어진 수레가 쓰러져 있습니다. 짐칸을 덮은 천이 찢어지고 바퀴 하나가 쳇바퀴가 나가 있습니다. 주인은 보이지 않고, 흙길에는 발자국이 멀어져 갔습니다.'
    );
    log(
      '수레 앞에는 은화 몇 닢이 흙에 흩어져 굴러다닙니다. 누군가 먼저 들렀다면 고스란히 남아 있지는 않을 것입니다.',
      'system'
    );
    if (note) log(note, 'system');
    button(
      '수레 수리를 도와준다',
      hpLoss > 0 ? `힘을 쓰면 생명력이 ${hpLoss}만큼 줄지만, 상인의 사례와 다음 마을의 호의를 얻는다` : '수레를 일으켜 세운다 — 상인의 사례와 다음 마을의 호의를 얻는다',
      () => helpFallenCart(c, ctx)
    );
    button(
      '굴러떨어진 은화만 슬쩍 챙긴다',
      '흙에 흩어진 은화를 줍는다 — 나중에 찝찝한 소문이 따라다닌다',
      () => stealFromFallenCart(c, ctx)
    );
    button('모른 척 지나친다', '손익 없이 다음 길로 이동한다', () =>
      continueJourney('쓰러진 수레를 본 체하지 않고 지나쳤습니다.')
    );
  }
  function helpFallenCart(c, ctx) {
    const level = ctx.level,
      hpLoss = cartHpLoss(),
      gold = Math.round(12 + level * 2.4 + Math.random() * (4 + level * 0.8)),
      xp = 8 + Math.round(level * 1.8);
    if (hpLoss > 0) game.hp = Math.max(1, game.hp - hpLoss);
    game.gold += gold;
    gainXp(xp);
    c.cartGoodwill = 1;
    render();
    showFieldChestResult(
      `어깨를 기대어 수레를 일으켜 세우고 빠진 바퀴를 다시 끼워 묶었습니다.${hpLoss > 0 ? ` 숨이 차오르며 생명력이 ${hpLoss}만큼 줄었습니다.` : ''} 멀리서 달려온 상인은 연신 고개를 숙이며 사례금 은화 ${gold}닢과 경험 ${xp}을 건넸습니다. “이 마을 상인들에게도 꼭 이야기하겠소.” 다음 마을 상점에서 호의를 받게 됩니다.`,
      `수레를 고쳐 준 사례와 소문이 다음 마을까지 이어집니다.`
    );
  }
  function stealFromFallenCart(c, ctx) {
    const level = ctx.level,
      gold = Math.round(22 + level * 4 + Math.random() * (6 + level * 1.2));
    game.gold += gold;
    c.cartGoodwill = 0;
    c.shadyPending = 1;
    render();
    showFieldChestResult(
      `수레 곁에 흩어진 은화와 잔돈 상자를 뒤져 은화 ${gold}닢을 챙겼습니다. 주인 없는 짐을 뒤졌다는 찝찝한 기분이 남습니다. 이 소문이 다음 마을에 퍼지면 상인들의 시선이 곱지 않을 것입니다.`,
      `은화 ${gold}닢을 챙기고 수레 곁을 떠났습니다.`
    );
  }
  /* 0.7.0 — 다섯 봉인이 모두 풀려야 나르벨에게 갈 수 있다. */
  function finalGateOpen() {
    return Boolean(game.flags?.narbelDown || game.afterglow || CROWN_SEALS.allOpen());
  }
  function completeKingdom(k) {
    const c = ensureCampaign();
    if (!finalGateOpen())
      return CROWN_SEALS.showSeals('용화염 문은 열려 있지만 그 너머 잿빛 심장으로 가는 문은 꿈쩍도 하지 않습니다. 다섯 봉인을 먼저 풀어야 합니다.');
    game.location = '신들의 무덤 앞';
    clear();
    $('#story-title').textContent = '용화염 문 앞에 서다';
    $('#location-kicker').textContent = `${W.kingdom.name} · 세 지방의 여정`;
    gainXp(25);
    log(
      '갈래마다 흩어진 스물네 마을과 필드의 길을 모두 지나 마침내 용화염 문과 신들의 무덤 앞에 섰습니다. 강 지방의 나루에서 시작한 발자국이 은잎 숲지방의 뿌리와 옛 왕도 드라고니아의 폐허를 지나 돌숨 산지방의 화덕 곁까지 이어졌습니다. 태초의 산 정상에서 잿빛 심장이 고동치고, 문지기 마족 나르벨이 마지막 문 앞에서 기다립니다. 엘데란 3세의 인장과 세 지방의 신뢰가 당신의 등을 밀어 줍니다.'
    );
    c.currentField = null;
    c.currentRegion = null;
    c.dungeon = null;
    render();
    button('신들의 무덤 아래로 향한다', '마지막 봉인을 찾아 왕도 지하로', () => baseScene('finale'));
    button('마을로 돌아간다', '마지막 마을에서 준비를 갖춘다', () => showTown());
  }
  function showRumorPreview() {
    const c = game.campaign;
    if (!c?.currentTown || !getLegDestinations(c)) return ['신들의 무덤', '잿빛 심장의 고동'];
    const o = previewNextField(c),
      r = rumorFor(o);
    return [o.name, r.monster];
  }
  // GAME_HOOKS를 통해 기본 전투 구현을 감싼다. opening(매복 선제 피해 · 추적 전리품 보너스)을 그대로 넘긴다.
  /* ===== 0.6.7 — 무리 =====
   * 예전에는 던전에서만 2~3마리가 함께 나왔다. 3막(13레벨)부터는 길목에서도 무리를 만나고,
   * 20레벨부터 더 자주, 24레벨부터는 네 마리까지 늘어난다. 정예·우두머리가 이끄는 자리는 길목에서는 홀로 나온다. */
  const PACK_SCALE = {
    2: { hp: 0.54, attack: 0.82, xp: 0.65 },
    3: { hp: 0.39, attack: 0.72, xp: 0.5 },
    4: { hp: 0.31, attack: 0.64, xp: 0.42 }
  };
  function packOdds(level, inDungeon) {
    if (level >= 24) return { chance: inDungeon ? 0.7 : 0.6, counts: [2, 2, 3, 3, 4] };
    if (level >= 20) return { chance: inDungeon ? 0.6 : 0.5, counts: [2, 2, 3] };
    if (level >= 13) return { chance: inDungeon ? 0.55 : 0.4, counts: [2, 2, 3] };
    return { chance: inDungeon ? 0.45 : 0, counts: [2, 3] };
  }
  function packPlan(id, after, field, dungeon) {
    if (after === 'seal-won') return CROWN_SEALS.packPlan(id, after);
    const inDungeon = Boolean(dungeon && after === 'dungeon-floor');
    if (!inDungeon && !(field && !dungeon && after === 'field-won')) return null;
    const lead = DATA.monsters[id] || W.monsters[id];
    if (!inDungeon && (!lead || ['정예', '보스'].includes(lead.gradeLabel))) return null;
    const level = (inDungeon ? dungeon.field : field)?.region?.level || lead?.level || 1;
    // 길목 권장 레벨보다 높은 괴물은 그 자체로 버거우므로 홀로 나온다.
    if (!inDungeon && (lead.level || 1) > level) return null;
    const odds = packOdds(level, inDungeon);
    if (Math.random() >= odds.chance) return null;
    let pool;
    if (inDungeon) pool = dungeonMonsterPool(dungeon);
    else {
      /* 강화 등급은 이끄는 한 마리뿐이고, 따르는 쪽은 길목 레벨을 넘지 않는 일반 등급이다.
       * 같은 분류를 먼저 고르고, 없으면 그 길목 지형에 사는 종, 그것도 없으면 레벨이 맞는 일반 종을 쓴다. */
      const cls = normalizeTerrainClass(field.terrainClass || field.region?.terrainClass),
        common = spawnableMonsterIds(level).filter(
          x => W.monsters[x].gradeLabel === '일반' && (W.monsters[x].level || 1) <= level
        ),
        kin = common.filter(x => W.monsters[x].category === lead.category);
      pool = kin.length ? kin : cls && filterBiomeMonsters(common, cls).length ? filterBiomeMonsters(common, cls) : common;
      if (!pool.length) return null;
    }
    return { inDungeon, pool, count: odds.counts[Math.floor(Math.random() * odds.counts.length)] };
  }
  HOOKS.startCombat = function (id, label, after, opening = null) {
    const field = game.campaign?.currentField,
      dungeon = game.campaign?.dungeon,
      m = DATA.monsters[id];
    baseStartCombat(id, label, after, opening);
    if (!combat) return;
    if (field) $('#story-choices').replaceChildren();
    /* 0.5.28 — 몬스터 설명은 무대 상단 헤더(#stage-desc)가 세계관 문구만으로 보여 준다. */
    const pack = packPlan(id, after, field, dungeon);
    if (pack) {
      // 무리 전투: 마릿수가 늘어난 만큼 개체를 약하게 하여 한 번에 감당 못 할 난이도가 되지 않게 한다
      const pool = pack.pool,
        count = pack.count,
        scale = PACK_SCALE[count],
        members = [];
      const shrink = enemy => ({
        ...enemy,
        hp: Math.ceil(enemy.hp * scale.hp),
        maxHp: Math.ceil(enemy.hp * scale.hp),
        attack: Math.max(1, Math.round(enemy.attack * scale.attack)),
        // 길목 무리는 자주 나오므로 경험치를 줄인다. 던전 무리는 예전 그대로 준다.
        xp: pack.inDungeon ? enemy.xp : Math.max(1, Math.round(enemy.xp * scale.xp))
      });
      members.push(shrink({ ...combat }));
      for (let i = 1; i < count; i++) {
        const sourceId = pool[Math.floor(Math.random() * pool.length)],
          scaledId = pack.inDungeon ? dungeonMonsterId(dungeon, sourceId) : sourceId,
          source = DATA.monsters[scaledId],
          level = source.level || 1;
        const k = 1,
          ofScale = v => Math.max(1, Math.ceil(v * k));
        members.push(
          shrink({
            ...source,
            id: scaledId,
            level,
            scale: k,
            hp: ofScale(source.hp),
            attack: Math.max(1, Math.round(source.attack * k)),
            defense: ofScale(source.defense ?? Math.ceil(level * 0.5)),
            xp: Math.round(source.xp * k)
          })
        );
      }
      combat.pack = members;
      /* 0.5.17(#2201) — 무리 구성원 각자의 일러스트도 이 전투의 시작 시점에 확정해 둔다.
       * 대표 일러스트(combat.lockedArtFile)는 0.5.17부터 전투 시작 때 첫 몬스터로 락된 값을 그대로 유지한다. */
      for (const enemy of members)
        enemy.artFile ||= combatArtFor(
          enemy,
          guessEnemyCategory(enemy),
          monsterTierOf(enemy),
          monsterGradeLabelOf(enemy)
        );
      combat.artFile = combat.lockedArtFile = members[0].artFile;
      combat.hp = members.reduce((sum, enemy) => sum + enemy.hp, 0);
      combat.maxHp = combat.hp;
      combat.attack = Math.ceil(members.reduce((sum, enemy) => sum + enemy.attack, 0) / members.length);
      combat.defense = Math.ceil(members.reduce((sum, enemy) => sum + enemy.defense, 0) / members.length);
      combat.xp = members.reduce((sum, enemy) => sum + enemy.xp, 0);
      combat.scale = members.reduce((sum, enemy) => sum + (enemy.scale || 1), 0) / members.length;
      combat.level = Math.max(...members.map(enemy => enemy.level || 1));
      combat.drops = members.flatMap(enemy => enemy.drops || []);
      combat.loot = members[0].loot;
      // 매복 선제 피해·추적 전리품 보너스가 무리 구성원에게도 그대로 이어지게 한다
      for (const enemy of members) enemy.trackBonus = combat.trackBonus;
      // 0.5.3 — 복수형은 '~ 무리'로 표기한다(예: 사나운 늑대 무리). 원본 이름·일러스트 매칭용 name은 그대로 둔다.
      combat.packName = pluralMonsterName(m?.name || combat.name);
      combat.name = combat.packName;
      const enemyNameEl = $('#combat-strip .combat-enemy-meter .meter-name');
      if (enemyNameEl) enemyNameEl.innerHTML = `${combatEsc(combat.packName)}<i class="meter-crown" aria-hidden="true">♛</i>`;
      const metaEl = $('#combat-enemy-meta');
      if (metaEl) metaEl.textContent = `무리 ${count} · Lv ${combat.level} · 공격 ${combat.attack} · 방어 ${combat.defense}`;
      const preview = $('#attack-preview');
      if (preview) {
        const p = attackPreview();
        preview.textContent = `명중률 ${p.accuracy}% · 피해 약 ${p.damage} · 치명 ${p.critical}% · 회피 ${p.evasion}%`;
      }
    }
    renderCombatMeters();
  };
  function createStarRelic(level, { name: sourceName } = {}) {
    // 0.5.16(#2110) — 별의 유물도 레벨에 맞는 등급 상한을 넘지 않는다(이전: +1 등급)
    const grade = itemGradeForLevel(level),
      id = `boss-relic-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
    if (Math.random() < 0.5) {
      const type = ['longsword', 'axe', 'dagger', 'bow', 'staff', 'greatsword', 'spear', 'warhammer', 'scythe'][
          Math.floor(Math.random() * 9)
        ],
        base = DATA.items[gearId(type, grade)],
        name = `${base.name} · 별의 유물`,
        item = {
          name,
          group: base.group,
          /* 0.5.20 — 보스 유물 무기가 원본 무기의 계열·등급·특성·부가 능력치·속성·무기 스킬을 그대로 물려받는다.
           * (0.5.19까지는 공격력×1.3만 복사하고 특성·치명·방어 무시·회피·속성·무기 스킬을 빠뜨려,
           *  영웅 이상 원본에 붙어 있던 스킬이 유물 무기에서는 사라졌다.) */
          family: base.family,
          artFamily: base.artFamily,
          slot: 'weapon',
          tier: base.tier,
          grade: base.grade,
          gradeLabel: base.gradeLabel,
          itemLevel: base.itemLevel,
          attack: Math.max(1, Math.round((base.attack || 1) * 1.3)),
          weaponStat: base.weaponStat,
          weaponTrait: base.weaponTrait || '',
          accuracyBonus: base.accuracyBonus || 0,
          critBonus: base.critBonus || 0,
          armorPen: base.armorPen || 0,
          evasionBonus: base.evasionBonus || 0,
          statBonus: base.statBonus,
          magicTier: base.magicTier,
          magicPower: Math.round((base.magicPower || 0) * 1.3),
          element: base.element,
          skills: (base.skills || []).map(s => ({ ...s })),
          /* 0.5.25 — 전설(5등급) 원본의 전용 패시브도 그대로 물려받는다 */
          passive: base.passive ? { ...base.passive, effects: { ...(base.passive.effects || {}) } } : null,
          levelReq: base.levelReq,
          specialSkill: { name: '재의 파동', chance: 20, bonus: 0.3 },
          opts: rollGearOptions(base.grade),
          description:
            `오래된 별의 유산을 품은 무기. 이따금 재의 파동이 터져 나와 추가 피해를 줍니다.` +
            (base.skills?.length ? ` · 스킬 ${base.skills.map(s => s.name).join(' / ')}` : '') +
            (base.passive ? ` · 패시브 ${base.passive.name} — ${base.passive.short}` : '')
        };
      registerCustomItem(id, item);
      addItem(id);
      return name;
    }
    const slot = rollGearSlot(Object.keys(LINEAGE_NOUNS)),
      base = DATA.items[gearId(slot, grade)],
      name = `${base.name} · 별의 수호 ${LINEAGE_NOUNS[slot]}`,
      regen = Math.max(2, Math.ceil(level / 5)),
      hp = Math.random() < 0.5,
      item = {
        name,
        group: base.group,
        slot,
        tier: base.tier,
        grade: base.grade,
        gradeLabel: base.gradeLabel,
        itemLevel: base.itemLevel,
        defense: Math.max(1, Math.round(base.defense * 1.3)),
        hpBonus: base.hpBonus || 0,
        mpBonus: base.mpBonus || 0,
        statBonus: base.statBonus,
        armorClass: base.armorClass,
        /* 0.5.26 — 유물 갑옷도 세트 식별자와 새 고유 필드(5등급 전설 흡혈)를 원본에서 물려받는다. */
        setId: base.setId,
        setName: base.setName,
        setPiece: base.setPiece,
        regenHp: hp ? regen : 0,
        regenMp: hp ? 0 : regen,
        ...(base.lifesteal ? { lifesteal: base.lifesteal } : {}),
        opts: rollGearOptions(base.grade),
        levelReq: base.levelReq,
        description: `같은 등급 ${LINEAGE_NOUNS[slot]}보다 방어력이 30% 높습니다. 전투 매 턴 ${hp ? '생명력' : '마력'} ${regen} 회복합니다.${base.lifesteal ? ` 흡혈 ${base.lifesteal}%.` : ''}`
      };
    registerCustomItem(id, item);
    addItem(id);
    return name;
  }
  HOOKS.gainMonsterLoot = function (monster) {
    advanceHuntQuests(monster);
    const names = baseLoot(monster);
    questMaterialDrop(monster, names);
    const
      field = game.campaign?.currentField;
    /* 0.5.29 — 그 마을 구간(필드·던전)에서만 나오는 한정 재료: 현재 마을의 구간에서 20% 확률로 떨어진다. */
    const campNow = game.campaign,
      townNow = campNow?.currentTown,
      regionNow = campNow?.currentRegion;
    if (townNow && regionNow && regionNow.legIndex === legIndexNow(campNow)) {
      const spNow = townSpecialFor(townNow);
      if (spNow && Math.random() < 0.2) {
        const matId = spNow.localMat.id,
          matName = DATA.items[matId]?.name || matId;
        if (!names.includes(matName) && addItem(matId)) names.push(matName);
      }
    }
    // 0.5.16(#2065) — 나무상자에서 튀어나온 몬스터를 물리쳤을 때(승리 보상 지급 시에만 불린다)
    if (monster?.chestAmbush && game.campaign) game.campaign.fieldChestWon = true;
    if (field?.rumor && !field.rumorUsed) {
      if (Math.random() < 0.1) {
        addItem(field.rumor.itemId);
        names.push(DATA.items[field.rumor.itemId]?.name || field.rumor.item);
      }
      field.rumorUsed = true;
    }
    const region = game.campaign?.currentRegion;
    if (region && Math.random() < monsterDropChance(monster, 'fieldEquip')) {
      // 0.5.0 — 몬스터 등급 × 레벨 구간 확률표로 장비 등급을 정한다. 0.5.3부터 등급별 확률·상승확률을 쓴다.
      const id0 = rollEquipDropId(monster),
        // 0.5.16(#2110) — 필드 추가 장비 드랍의 등급 상승도 몬스터 레벨 상한을 넘지 않는다.
        cap = dropGradeCap(monster.level || region.level || 1),
        id = id0 ? bumpTier(id0, monsterGradeDropOf(monster).bump, cap) : null;
      if (id && addItem(id)) names.push(DATA.items[id].name);
    }
    /* 던전 우두머리는 빈손으로 보내지 않는다 — 그 레벨에서 나올 수 있는 가장 높은 등급을 노린다.
     * 5층은 두 점, 그 위층은 한 점. 희귀가 나올 수 있는 레벨이면 희귀 아래로는 나오지 않는다.
     * 0.9.12 (#11631·#11642) — Lv16+(상한 g4 이상) 우두머리 장비 드랍은 매 굴림마다
     * 영웅(4등급) 10% · 전설(5등급) 5% · 희귀(3등급) 85%로 고정한다(Lv16~22 상한 g4는 영웅 10% · 희귀 90%).
     * Lv1~15(상한 g3 이하)는 기존 규칙 그대로. */
    if (monster?.lairFloor) {
      const deep = monster.lairFloor >= 5,
        cap = dropGradeCap(monster.level),
        got = [];
      for (let i = 0; i < (deep ? 2 : 1); i++) {
        let grade;
        if (cap >= 4) {
          const r = Math.random();
          if (cap >= 5 && r < 0.05) grade = 5;
          else if (r < 0.15 && cap >= 5) grade = 4;
          else if (cap === 4 && r < 0.1) grade = 4;
          else grade = 3;
        } else {
          const top = Math.random() < (deep ? 0.6 : 0.4);
          grade = Math.max(Math.min(cap, 3), top ? cap : cap - 1);
        }
        const id = rollEquipDropId(monster, Math.max(1, grade));
        if (id && addItem(id)) got.push(DATA.items[id].name);
      }
      if (Math.random() < (deep ? 0.35 : 0.15)) got.push(createStarRelic(monster.level));
      /* 0.6.6 — 막마다 다른 우두머리 세트: 5층은 반드시, 그 위층은 절반 */
      if (deep || Math.random() < 0.5) got.push(DATA.items[dropLineage(LINEAGE_SETS[W.actForLevel(monster.level).id - 1].id, monster.level)].name);
      names.push(...got);
      if (game.campaign?.dungeon) game.campaign.dungeon.lairLoot = got;
      return names;
    }
    if (monster?.after === 'hunt-won') {
      const id = huntRewardId(monster);
      if (id && addItem(id)) {
        names.push(DATA.items[id].name);
        if (monster.isBoss && Math.random() < 0.5) {
          const piece = DATA.items[dropLineage(LINEAGE_SETS[W.actForLevel(monster.level).id - 1].id, monster.level)];
          names.push(piece.name);
        }
        if (game.campaign) game.campaign.huntNote = `현상 사냥을 마쳤습니다. ${josa(DATA.items[id].name, '을/를')} 손에 넣었습니다.`;
      }
    }
    if (monster.isBoss && Math.random() < 0.15)
      names.push(createStarRelic(Math.max(region?.level || 1, monster.level || 1)));
    return names;
  };
  HOOKS.scene = function (id) {
    if (id === 'route-next') {
      advanceField();
      return;
    }
    if (id === 'field-fled') {
      const f = game.campaign.currentField;
      /* 0.5.35 — 도망에 성공하면 다시 싸우지 않아도 휴식·이동·귀환을 고를 수 있다. */
      if (f) {
        f.monsterDefeated = false;
        f.fled = true;
      }
      showField(
        f,
        '전투에서 빠져나왔습니다. 잠시 숨을 돌리거나, 괴물을 피해 다음 길로 가거나, 마을로 돌아갈 수 있습니다.'
      );
      return;
    }
    if (id === 'field-rest-fled') {
      showField(
        game.campaign.currentField,
        '휴식 중 습격에서 벗어나 거리를 벌렸습니다. 이 필드에 남아 있습니다.'
      );
      return;
    }
    if (id === 'dungeon-fled') {
      const d = game.campaign.dungeon;
      if (d) {
        /* 달아나면 그 방의 괴물은 그대로 남고, 왔던 방으로 돌아간다. 쉬다가 습격받은 자리면 그대로 머문다. */
        const ambush = d.event === 'ambush';
        d.event = null;
        if (d.map && !ambush) d.map.at = d.map.prev;
        showDungeonFloor(ambush ? '습격해 온 괴물을 따돌렸습니다.' : `왔던 ${d.map?.fork ? '길로' : '방으로'} 달아났습니다. 괴물은 아직 ${d.map?.fork ? '그 길목' : '그 방'}에 있습니다.`);
      } else openCampaign();
      return;
    }
    if (id === 'field-won' || id === 'field-stay') {
      /* 0.9.9 — 필드 전투 1번(승리·기세 센 괴물 격퇴)도 루틴으로 세어 비전투 지형 사건 쿨다운을 하나 내린다. */
      tickFieldEventCooldown();
      game.campaign.currentField.monsterDefeated = true;
      /* 0.5.35 — 흔적을 먼저 쫓아 덮친 사냥은 경험·은화를 더 준다(길목당 1회). */
      const trackField = game.campaign.currentField;
      if (trackField?.trackBonus) {
        trackField.trackBonus = false;
        const lv = Math.max(1, trackField.region?.level || game.level || 1),
          bonusXp = 4 + lv * 2,
          bonusGold = 2 + Math.floor(lv * 0.8);
        gainXp(bonusXp);
        game.gold += bonusGold;
        log(
          `먼저 덮친 덕에 괴물이 달아날 틈이 없었습니다. 경험 ${bonusXp}과 은화 ${bonusGold}닢을 더 얻었습니다.`,
          'system'
        );
        render();
      }
      showField(
        game.campaign.currentField,
        id === 'field-won'
          ? '전투에서 승리했습니다. 해당 지역을 더 깊게 살피거나 다음 스테이지로 건너갈 수 있습니다.'
          : '전투가 끝났습니다. 해당 지역에 남아 더 살피거나 다음 스테이지로 건너갈 수 있습니다.'
      );
      return;
    }
    if (id === 'town-thief-won') {
      const c = ensureCampaign(),
        level = storyLevel(c),
        reward = 3 + Math.floor(level * (1 + Math.random() * 1.2));
      game.gold += reward;
      render();
      showSquare(
        c.currentTown,
        '도적을 제압해 소녀의 주머니를 되찾았습니다. 현재 여정에 비례한 은화 ' +
          reward +
          '닢을 보상으로 받았습니다.'
      );
      return;
    }
    if (id === 'field-rest') {
      showField(
        game.campaign.currentField,
        '휴식 중 괴물의 습격을 물리쳤습니다. 이 필드에서 여정을 이어갑니다.'
      );
      return;
    }
    if (id === 'field-chest') {
      const c = ensureCampaign(),
        won = Boolean(c.fieldChestWon);
      c.fieldChestWon = false;
      showFork(
        won
          ? '나무상자에서 튀어나온 괴물을 물리쳤습니다. 전리품을 챙기고 다음 길로 나아갑니다.'
          : '괴물을 따돌리고 나무상자 곁을 벗어났습니다. 여정을 이어갑니다.'
      );
      return;
    }
    if (id === 'dungeon-floor') {
      const d = game.campaign.dungeon;
      const room = d.map && DG.roomNow(d.map);
      let note = '괴물을 물리쳤습니다. 방이 조용해졌습니다.';
      if (d.event !== 'ambush' && (room?.kind === 'monster' || room?.roam)) {
        room.done = true;
        if (d.map.fork) {
          room.roam = false;
          note = '괴물을 물리쳤습니다. 길목이 조용해졌습니다.';
        }
        if (room.guard) {
          d.map.key = true;
          note = '열쇠지기가 쓰러지며 쇠열쇠를 떨어뜨렸습니다. 이 층의 잠긴 문을 열 수 있습니다.';
        }
      }
      d.event = null;
      showDungeonFloor(note);
      return;
    }
    if (id === 'dungeon-boss') {
      const d = game.campaign.dungeon;
      if (d.map) DG.roomNow(d.map).done = true;
      d.bossDefeated = true;
      d.event = null;
      if (!d.questCounted) {
        d.questCounted = true;
        advanceDelveQuests();
      }
      advanceDelveQuests('lair');
      showDungeonFloor(
        `지하 ${d.floor}층의 우두머리가 쓰러졌습니다. ${d.lairLoot?.length ? `봉인 궤짝에서 나온 것 — ${d.lairLoot.join(' · ')}.` : '봉인 궤짝을 챙겼습니다.'}`
      );
      return;
    }
    if (id === 'hunt-won') {
      const c = ensureCampaign();
      showTown(c.huntNote || '이름난 괴물을 쓰러뜨리고 마을로 돌아왔습니다.');
      c.huntNote = '';
      return;
    }
    if (id === 'hunt-fled') {
      showTown('괴물을 놓치고 마을로 돌아왔습니다. 추적비는 돌려받지 못합니다.');
      return;
    }
    // 0.5.24 — 1~4막 보스 관문 전투 결과
    if (id === 'act-gate') {
      finishActGate(game.campaign?.pendingActGate, true);
      return;
    }
    if (id === 'act-gate-fled') {
      finishActGate(game.campaign?.pendingActGate, false);
      return;
    }
    // 0.6.5 — 되살아난 메아리
    if (id === 'echo-won') {
      finishEcho();
      return;
    }
    if (id === 'echo-fled') {
      showTown('되살아난 우두머리 앞에서 물러났습니다. 단계는 그대로 남아 있습니다.');
      return;
    }
    /* 0.7.0 — 다섯 봉인 원정 */
    if (id === 'seal-won' || id === 'seal-fled') {
      CROWN_SEALS.resume(id);
      return;
    }
    if (id === 'death-return') {
      const fromSeal = Boolean(CROWN_SEALS.runNow());
      CROWN_SEALS.collapse();
      returnToLastInn(fromSeal);
      return;
    }
    if (id === 'crossroads') {
      openCampaign();
      return;
    }
    if (id.startsWith('story:')) {
      window.CROWN_STORY.resume(id);
      return;
    }
    baseScene(id);
  };
  window.CROWN_CAMPAIGN = {
    open: openCampaign,
    mapHtml: buildWorldMap,
    focusMap: focusWorldMap,
    conquestHtml: conquestHtml,
    actStripHtml: actStripHtml,
    /* 0.6.5 — 최후막·결말 화면에서 같은 인물로 마지막 마을에 돌아온다. */
    returnFromFinale(note = '') {
      const c = ensureCampaign();
      game.node = 'town';
      c.currentTown = c.currentTown || c.lastTown;
      c.currentField = null;
      c.currentRegion = null;
      c.dungeon = null;
      if (c.currentTown) showTown(note);
      else openCampaign();
      applyStoryTheme();
    },
    resumeSaved() {
      /* 결말 화면에서 저장한 기록도 마을에서 이어진다. */
      if (game.endingKind) {
        game.pastEnding = game.endingKind;
        game.endingKind = '';
      }
      document.body.classList.remove('ending-view');
      const c = ensureCampaign(),
        townId = c.currentTown?.id || c.lastTown?.id,
        town = W.villages.find(v => v.id === townId);
      if (town) {
        c.currentTown = town;
        c.lastTown = town;
        c.kingdom = town.kingdom;
        c.kingdomIndex = W.kingdoms.findIndex(k => k.id === town.kingdom);
        c.townIndex = Math.max(
          0,
          W.villages.filter(v => v.kingdom === town.kingdom).findIndex(v => v.id === town.id)
        );
        c.currentField = null;
        c.currentRegion = null;
        c.dungeon = null;
        if (c.fieldStep > 0 && getLegDestinations(c)) {
          // 길 위에서 자동 저장된 경우: 걷던 길의 다음 길목에서 이어 간다
          continueJourney();
          log('저장된 여정을 불러왔습니다. 걷던 길의 다음 길목에서 계속합니다.', 'system');
        } else showTown('저장된 여정을 불러왔습니다. 마지막 마을에서 계속합니다.');
      } else openCampaign();
    },
    // story-events.js가 사용하는 좁은 인터페이스 (0.4.5: 몬스터 등급·구간 스폰 검증용 도우미 포함)
    api: {
      W,
      ensureCampaign,
      npcFor,
      clear,
      button,
      showTown,
      showInn,
      showTavern,
      provinceCleared,
      legIndexNow,
      legChoices,
      getLegDestinations,
      storyLevel,
      npcFor,
      gearId,
      createStarRelic,
      dungeonMonsterId,
      dungeonMonsterPool,
      fieldLevel,
      nextRegion,
      monsterSpawnAllowed,
      filterSpawnableMonsters,
      pickFieldMonster,
      BIOME_FIELD_MATCH_CHANCE,
      normalizeTerrainClass,
      monsterFitsBiome,
      filterBiomeMonsters,
      GEAR_FAMILIES,
      // 0.5.24 — 1~4막 · 보스 관문 · 던전 층 기믹
      actProgress,
      actClearedCount,
      actForStory,
      startActGate,
      finishActGate,
      actGateMonster,
      dungeonGimmickFor,
      dungeonGimmickSummary,
      descendDungeonFloor,
      DUNGEON_GIMMICKS,
      townSpecialFor,
      townFacility,
      townFacilityId,
      isFerryTown,
      townTradeBias,
      showTownFacility,
      showTownUnique,
      TOWN_SPECIAL_LIST,
      TOWN_UNIQUE
    },
    // 자동 점검 도구용 읽기 전용 참조(게임 플레이에는 쓰지 않는다)
    debug: {
      packPlan,
      packOdds,
      PACK_SCALE,
      showSetWorkshop,
      showSetDetail,
      showTune,
      showDismantle,
      echoFoe,
      showEchoBriefing,
      bossOutlook,
      TOWN_ENCOUNTERS,
      TERRAIN_EVENT_POOLS,
      WORLD_OMENS,
      KINGDOM_CONTACTS,
      RUMOR_TEMPLATES,
      rumorLine,
      giverLine,
      // 0.5.24 — 막 연동 세계 사건 · 보스 관문 · 층 기믹
      ACT_WORLD_EVENTS,
      ACT_RUMOR_TEMPLATES,
      DUNGEON_LORE,
      DUNGEON_GIMMICKS,
      TOWN_SPECIAL_LIST,
      townSpecialFor,
      townFacility,
      townFacilityId,
      isFerryTown,
      townTradeBias,
      TOWN_TRADE_BIAS,
      TOWN_UNIQUE,
      showTownFacility,
      showTownUnique,
      specialtyCraftFee,
      actProgress,
      actClearedCount,
      actForStory,
      actStripHtml,
      conquestHtml,
      startActGate,
      finishActGate,
      actGateMonster,
      dungeonGimmickFor,
      DUNGEON_EVENT_POOLS,
      pickDungeonEvent,
      dungeonEventPool,
      dungeonEventField,
      dungeonGimmickSummary,
      descendDungeonFloor,
      showDungeonFloor,
      dungeonStep,
      showDungeonIncident,
      enterDungeon,
      openForkChest,
      showWorldMap,
      rumorLine,
      ensureCampaign,
      beginKingdom,
      beginRoute,
      nextField,
      previewNextField,
      continueJourney,
      arriveTown,
      provinceCleared,
      showTown,
      showTavern,
      showSquare,
      showField,
      returnToPreviousTown,
      visitedEarlierTowns,
      legChoices,
      legIndexNow,
      frontierRouteIndex,
      huntTargets,
      huntAvailable,
      huntRewardId,
      showHunt,
      startHunt,
      travelToVisitedTown,
      showPastTowns,
      mergeLegacyLoot,
      shopTier,
      shardsFrom,
      fineStock,
      fineItem,
      fineCost,
      showTraining,
      finalGateOpen,
      forgeChance,
      boostedRecipe,
      forgeDeltaTip,
      questGiver,
      questGiversOf,
      makeQuest,
      questProgress,
      questGoalText,
      acceptQuest,
      abandonQuest,
      completeQuest,
      activeQuests,
      advanceHuntQuests,
      questEncounter,
      fieldFoeId,
      questMaterialDrop,
      advanceDelveQuests,
      showGiver,
      questStory,
      townHonored,
      kingdomContactFor,
      convertOldRequest,
      QUEST_LIMIT,
      brewRecipe,
      exchangeMaterials,
      showExchange,
      /* 0.5.36 — 마을의 하루 · 장비 노후 · 관문 전력 안내 */
      TOWN_MOODS,
      rollTownMood,
      moodFraction,
      currentTownMood,
      townMoodById,
      innCost,
      gearAgeReport,
      gearAgeLine,
      actGateOutlook,
      showActGateBriefing,
      routeOptions,
      showFork,
      showKingdomContact,
      showInn,
      showTavern,
      showShop,
      showForge,
      showBrew,
      showFieldChest,
      openFieldChest,
      rollFieldChest,
      fieldChestOutcome,
      fieldChestGold,
      FIELD_CHEST_CHANCE,
      FIELD_CHEST_COOLDOWN,
      FIELD_CHEST_OUTCOMES,
      FIELD_CHEST_GOODS,
      /* 0.5.19(#2351) — 비전투 이동 이벤트 2종 점검용 */
      rollTravelEvent,
      consumeTravelGoodwill,
      showWanderingMerchant,
      showFallenCart,
      merchantOffer,
      merchantSaleCandidate,
      helpFallenCart,
      stealFromFallenCart,
      guideWanderingMerchant,
      TRAVEL_MERCHANT_CHANCE,
      TRAVEL_MERCHANT_COOLDOWN,
      TRAVEL_MERCHANT_DISCOUNT,
      TRAVEL_MERCHANT_SELL_MULT,
      TRAVEL_MERCHANT_GOODS,
      TRAVEL_CART_CHANCE,
      TRAVEL_CART_COOLDOWN,
      TRAVEL_CART_HP_RATIO,
      TRAVEL_EVENT_CHANCES,
      PM_ICON_SVG,
      focusWorldMap,
      spawnableMonsterIds,
      forgeRecipe,
      forgeTargetOf,
      forgeGroup,
      recipeStatus,
      spendRecipe,
      brewRecipe,
      price,
      buyCost,
      sellValue,
      ownedCount,
      SHOP_SELL_PAGE_SIZE,
      storeItems,
      gearShopGrade,
      storyLevel,
      nextField,
      continueJourney,
      randomFieldCount,
      enterField,
      pickFieldEvent,
      fieldEventGrantsLoot,
      fieldEventBlocked,
      tickFieldEventCooldown,
      FIELD_EVENT_COOLDOWN,
      /* 0.9.11 — 조사 상황 묘사·괴물 조우 점검용 */
      EXPLORE_FLAVOR_SCENES,
      EXPLORE_ENCOUNTER_SCENES,
      EXPLORE_SCENE_ALIAS,
      EXPLORE_SCENE_RECENT_LIMIT,
      FIELD_EXPLORE_ENCOUNTER_CHANCE,
      terrainClassOf,
      pickExploreFlavor,
      pickExploreEncounter,
      showExploreFlavor,
      showExploreEncounter,
      exploreField,
      advanceField,
      nextRegion,
      fieldLevel
    }
  };
})();
