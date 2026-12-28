/* 주요 사건 — 세 지방의 수도에서 열리는 봉인 사건.
 * 어린 시절과 성년의 출발에서 내린 선택(flags, route)이 판정·전투·보상으로 되돌아오고,
 * 결과는 game.flags.events에 기록되어 결말 후일담에 반영된다.
 * campaign.js가 showTown에서 offer(town)을 부르고, 전투가 끝나면 scene('story:<사건>:<단계>')으로 resume(id)에 돌아온다. */
(() => {
  const { clear, button, showTown, storyLevel, ensureCampaign, gearId } = window.CROWN_CAMPAIGN.api;
  const $ = s => document.querySelector(s);

  const KEY_BY_KINGDOM = { leaf: 'forest', stone: 'forge', river: 'dragon' };
  const TITLES = { forest: '잎새 아래의 문', forge: '산의 심장', dragon: '새끼 용의 둥지' };
  const GEAR = {
    forest: ['bow', 'dagger', 'helmet', 'gloves', 'boots'],
    forge: ['axe', 'greatsword', 'armor', 'shield'],
    /* 0.5.19(#2362) 버그 수정 — 'sword'는 1~5등급 장비 ID(gearId)에 없는 가문 이름이었다(sword-gN 아이템 없음).
     * 그래서 새끼 용의 둥지 보상 장비 4종 중 하나가 뽑힐 때마다 오류 없이 장비가 빠졌다. 'longsword'로 바로잡는다. */
    dragon: ['longsword', 'spear', 'staff', 'wand']
  };
  const FOES = {
    forest: {
      name: '굴착대 우두머리',
      category: '고블린형',
      species: '고블린',
      tier: 2,
      gradeLabel: '보스',
      isBoss: true,
      loot: '검댕 동전 주머니',
      drops: ['hpLarge', 'mpLarge']
    },
    forge: {
      name: '흑철 오크 대장',
      category: '오크형',
      species: '오크',
      tier: 3,
      gradeLabel: '보스',
      isBoss: true,
      loot: '금 간 흑철 어깨갑',
      drops: ['hpLarge', 'mpLarge']
    },
    dragon: {
      name: '재비늘 용의 새끼',
      category: '용족',
      species: '와이번',
      tier: 3,
      gradeLabel: '보스',
      isBoss: true,
      loot: '용비늘 파편',
      drops: ['hpLarge', 'mpLarge']
    }
  };

  /* 0.5.29 — 세 지방 성소에서 각 혈통이 받는 반응: 같은 성소라도 강 지방(인간)·은잎(요정)·돌숨(드워프)의 시선이 다르다. */
  const RACE_SANCTUARY = {
    forest: {
      human: '사원에 들어선 강 지방의 당신을 잎사귀 수호자들이 오래 지켜봅니다. “500년 전 국왕이 유물을 왕도로 옮기려 했다는 노래를 부르는 곳에 인간이 왔군요. 그러나 오늘은 그 노래를 멈추고 당신과 함께 봉인을 지키겠습니다.”',
      elf: '사원 문턱에서 뿌리의 노래가 반가이 울립니다. 수호자는 “은잎의 자식이 돌아왔군요. 잃어버린 뿌리의 노래가 오늘 한 소절을 되찾겠습니다.”라며 당신의 은빛 고리를 내려다봅니다.',
      dwarf: '수호자는 당신의 망치를 보고 잠시 숨을 고릅니다. “먼저 망치를 들었다고 부르는 노래 속의 이가 지금 우리와 같은 편에 서다니. 하나의 왕국이 된 뒤에 처음으로 그 노래가 낯설지 않군요.”'
    },
    forge: {
      human: '화덕지기들은 인간인 당신을 보며 수근거립니다. “땅을 깊이 판 자들이 먼저였다는 노래는 알아도, 하나의 왕관 아래 온 손님이면 화덕 곁은 내어 주지.”',
      elf: '드워프들은 당신의 잎사귀 부적을 보며 “먼저 망치를 들었다고 우리가 적은 것은 요정이었소”라며 낮게 웃습니다. 그래도 룬 망치는 당신에게도 건네집니다. “오늘은 함께 불을 지키시오.”',
      dwarf: '화덕지기들은 돌숨의 형제가 돌아온 것을 보고 망치로 모루를 두드려 인사를 보냅니다. “닫힌 문의 맹세는 오늘 너와 함께 읽는 것이옵니다.”'
    },
    dragon: {
      human: '왕도 북쪽의 바람이 강 지방의 깃발을 흔듭니다. 당신은 하나의 왕관이 선 땅에서 옛 오해의 마지막 줄을 읽으러 왔습니다.',
      elf: '왕도 북쪽의 돌 위에서 은잎의 노래가 아직 서늘하게 맵돕니다. “인간의 국왕이 유물을 옮기려 했다는 노래 — 오늘 그 노래의 끝을 이곳에서 확인하겠습니다.”',
      dwarf: '왕도 북쪽의 바람이 망치를 찬 듯 차갑습니다. “인간과 요정이 우리를 다시 가두려 했다는 맹세 — 오늘 그 문 앞에서 진실을 직접 보겠습니다.”'
    }
  };
  const events = () => (game.flags.events ||= {});
  const level = () => storyLevel(ensureCampaign());

  // 사건 전용 몬스터는 단일 공식(monsterStatsForLevel) 위에 배율만 얹어 만든다
  function fight(key, mult, levelBonus = 1) {
    const id = 'story-' + key,
      lv = level() + levelBonus,
      tier = FOES[key].tier || monsterTierForLevel(lv),
      info = monsterTierInfo(tier);
    DATA.monsters[id] = {
      ...FOES[key],
      level: lv,
      tier,
      gradeLabel: FOES[key].gradeLabel || info.gradeLabel || '보스',
      isBoss: (FOES[key].gradeLabel || info.gradeLabel) === '보스',
      tierName: info.title,
      minLevel: info.minLevel,
      maxLevel: info.maxLevel,
      stage: info.stage,
      stageLabel: info.stageLabel,
      adaptive: false,
      ...monsterStatsForLevel(lv, mult)
    };
    startCombat(id, FOES[key].name, `story:${key}:won`);
  }

  function screen(key, place, text, notes) {
    clear();
    game.location = place;
    $('#story-title').textContent = TITLES[key];
    $('#location-kicker').textContent = `주요 사건 · ${place}`;
    render();
    log(text);
    const raceLine = RACE_SANCTUARY[key]?.[game.race || 'human'];
    if (raceLine) log(raceLine, 'system');
    for (const note of notes.filter(Boolean)) log(note, 'system');
  }

  function giveGear(key) {
    const families = GEAR[key],
      family = families[Math.floor(Math.random() * families.length)],
      // 0.5.16(#2110) — 옛 tierForLevel(0~49)+1은 Lv2~3에서 영웅·전설 장비를 줘 난이도와 어긋났다.
      // 이제 진행도 레벨의 등급(itemGradeForLevel)을 그대로 쓴다. (#2121 품질 변종 제거)
      id = gearId(family, itemGradeForLevel(level()));
    return DATA.items[id] && addItem(id) ? DATA.items[id].name : null;
  }

  // 사건이 끝나면 마을로 돌아가고, 보상과 후일담을 남긴다
  function conclude(key, how, narration) {
    events()[key] = how;
    /* 0.5.31 — 지방 성소 사건(용의 결전 포함)을 붉은 봉랍 연대기에 남긴다 */
    window.CROWN_LEGACY?.recordSanctuary?.(key, how);
    showTown();
    log(narration);
    const xp = Math.round((20 + level() * 6) * (how === 'outwit' ? 1.25 : 1));
    gainXp(xp);
    const gear = how === 'failed' ? null : giveGear(key);
    log(`주요 사건 보상 — 경험치 ${xp}${gear ? ' · 장비 ' + gear : ''}`, 'system');
  }

  const leave = () =>
    button('지금은 지나친다', '마을로 돌아가 준비를 마친 뒤 다시 찾아온다', () => showTown());

  const SCRIPTS = {
    forest(note) {
      const flags = game.flags,
        dc = 10 + Math.ceil(level() * 0.55),
        mult = { hp: flags.goblins ? 1.45 : 1.8, attack: 1.1, xp: 3 };
      screen(
        'forest',
        '속삭임의 숲 · 아르실라 사원',
        '아르실라 외곽, 숲의 사원에는 잎사귀로 얼굴을 가린 수호자가 기다립니다. 고블린 무리가 사원 뿌리를 파헤치고 있습니다. 수호자는 칼을 거두고 함께 봉인을 살리자고 청합니다.\n사원 벽의 낡은 부조에는 500년 전 세 지방이 ‘에하드의 흔적 — 마안의 유물’을 두고 서로의 등을 돌렸다고 새겨져 있습니다. 그 아래에는 은잎의 <잃어버린 뿌리의 노래> 한 구절이 남아 있습니다 — ‘인간의 국왕이 유물을 왕도로 옮기려 했고, 돌숨의 망치가 먼저 들렸다.’ 수호자는 고개를 저읍니다. “그날의 기록은 누군가에 의해 뒤틀렸습니다. 세이룬의 연대기는 은잎과 돌숨이 먼저 손댔다 하고, 돌숨의 맹세는 인간과 요정이 먼저라 하지요. 그래도 세 노래의 마지막 줄만은 같습니다 — 그 밤 유물은 어느 왕국의 손에도 남지 않았다고요.”'
          + '\n굴착대가 버린 명령서 조각에는 사람의 필체를 흉내 낸, 발톱으로 그은 듯한 획이 남아 있습니다.' +
          (flags.goblins
            ? '\n수호자가 당신이 품은 고블린 표식을 알아봅니다. “그 표식을 아는 자라면 놈들의 약한 곳도 알겠지.”'
            : '') +
          (flags.waystone ? '\n사원 문 위의 문양이 성년의 날 국경의 옛 경계석에 새겨진 세 갈래 맹약과 똑같습니다.' : ''),
        [note]
      );
      button(
        '수호자와 함께 사원을 지킨다',
        flags.goblins ? '굴착대 우두머리와 맞선다 — 고블린 표식을 아는 만큼 놈들의 약한 곳이 보인다' : '굴착대 우두머리와 맞선다',
        () => fight('forest', mult)
      );
      button(
        '사원 아래 통로로 잠입한다',
        '뿌리 틈으로 몰래 기어 들어간다 — 자칫하면 괴물과 맞닥뜨린다',
        () => {
          const r = roll('agility', dc, flags.waystone ? 2 : 0);
          resultLine(r, '뿌리 틈 잠입');
          if (r.success) {
            flags.relic = true;
            addItem('forestShard');
            conclude(
              'forest',
              'outwit',
              '뿌리 사이 좁은 통로를 기어 봉인 조각을 먼저 빼냅니다. 고블린들의 주문이 끊기고, 수호자는 당신을 동료로 인정합니다. 수호자는 조각을 당신의 은빛 고리 가까이 대 보며 낮게 말합니다. “역시 선대 에하드의 계승을 이은 자로군요. 500년 전 ‘붉은 밤’에 끊긴 계승이 이제 다시 깨어난 겁니다. 잃어버린 뿌리의 노래가 말한 ‘다시 맞는 고리’가 바로 그것이지요.”'
            );
          } else {
            log('뿌리가 부러지며 고블린들이 통로를 막아섭니다.', 'system');
            fight('forest', { ...mult, hp: 1.8 });
          }
        }
      );
      leave();
    },

    forge(note) {
      const flags = game.flags,
        dc = 11 + Math.ceil(level() * 0.6),
        bonus = (flags.trust ? 2 : 0) + (game.route === 'explore' ? 2 : 0);
      screen(
        'forge',
        '돌숨 산지방 · 돌심장 성도',
        '검은 연기가 피어오르는 화덕에서 드워프 장인 라그니가 금 간 룬을 고치려 애씁니다. 흑철 오크들이 연료 창고를 점령했습니다. 장인은 당신에게 룬 망치를 내밀며 선택을 묻습니다.\n화덕 뒤편, 뿌리처럼 깊은 석문이 숨을 쉬듯 열기를 뿜습니다. 드워프들이 땅속 왕국을 세우고 걸어 잠근 ‘용화염 문’입니다 — 오직 드래곤의 화염만이 그 문을 녹일 수 있다고 합니다. 성도 들어서며 본 석판에는 <닫힌 문의 맹세>의 첫 장이 새겨져 있었습니다. 대파괴 때 드워프가 땅속으로 몰려가 용화염 문을 잠근 일, 500년 전 인간과 요정이 유물을 미끼로 우리를 다시 가두려 했다는 기억 — 그리고 ‘그 밤 유물은 어느 왕국의 손에도 남지 않았다’는 한 줄.\n라그니가 낮은 목소리로 덧붙입니다. “요즘 가고일과 골렘들이 그 문을 노린다는 소문이 돌고 있소. 누군가 금지된 전승 술식의 파편을 훔쳐 놈들에게 ‘깨어 있는 눈’을 심었다는 얘기도 있고. 그 술식은 돌·흙·쇠에 스스로 움직이는 눈을 박는 에하드의 금지된 편(篇)이오. 500년 전 ‘거울의 속삭임’과도 한 뿌리지.”' +
          (flags.trust
            ? '\n촌장이 남긴 신뢰의 평판이 먼저 도착해 있었습니다. 라그니는 처음부터 문을 활짝 열어 줍니다.'
            : '') +
          (game.route === 'guard'
            ? '\n나루의 사람들을 지킨 소문을 들은 화덕지기들이 환호하며 오크의 약점을 알려 줍니다.'
            : '') +
          (game.route === 'explore' ? '\n돌문 아래에서 읽은 별의 기록이 룬의 배열과 닮아 보입니다.' : ''),
        [note]
      );
      button(
        '오크를 물리치고 화덕을 지킨다',
        game.route === 'guard' ? '흑철 오크 대장과 맞선다 — 오크와 맞서 본 경험이 힘을 보탠다' : '흑철 오크 대장과 맞선다',
        () => fight('forge', { hp: game.route === 'guard' ? 1.6 : 1.9, attack: 1.15, xp: 3 })
      );
      button(
        '금 간 룬을 직접 읽는다',
        '룬의 순서를 읽어 바로잡는다 — 실패하면 마력이 역류한다',
        () => {
          const r = roll('intelligence', dc, bonus);
          resultLine(r, '룬 해독');
          if (r.success) {
            flags.relic = true;
            addItem('산의 봉인 룬');
            conclude(
              'forge',
              'outwit',
              '룬의 순서를 바로잡자 화덕이 푸른 불꽃으로 살아납니다. 라그니는 말없이 룬 망치를 당신 어깨에 얹습니다. 그 순서는 용화염 문의 자물쇠와 같은 결이었습니다. 거꾸로 읽어 보니 오크들이 버린 명령서의 발톱 자국과 같은 룬이었고, 라그니는 <닫힌 문의 맹세>의 마지막 줄을 곱씹습니다. “그 밤 유물은 어느 왕국의 손에도 남지 않았다 — 아무도 유물을 훔치지 않았다면, 그날 밤의 범인은 따로 있었던 거요.”'
            );
          } else {
            const loss = Math.max(0, Math.min(game.hp - 1, Math.ceil(game.maxHp * 0.08)));
            game.hp -= loss;
            addItem('깨진 봉인 룬');
            conclude(
              'forge',
              'failed',
              `룬이 손끝에서 터져 생명력 ${loss}을 잃지만, 조각 하나를 챙깁니다. 오크들은 결국 장인들이 몰아냈습니다.`
            );
          }
        }
      );
      leave();
    },

    dragon(note) {
      const flags = game.flags,
        dc = 12 + Math.ceil(level() * 0.6),
        bonus = flags.villagers ? 3 : 0,
        mult = { hp: 2.4, attack: 1.25, defense: 1.2, xp: 5 };
      screen(
        'dragon',
        '검은비탈 · 세이룬 왕도 북쪽',
        '갈라진 바위 사이로 재비늘 용의 새끼가 몸을 웅크리고 있습니다. 한쪽 날개에 사슬이 감겨 있고, 발치에는 사람의 글씨가 적힌 오래된 명령서가 타고 있습니다. 용을 죽일 수도, 사슬을 풀 수도 있습니다.\n세이룬 왕도의 옛 이름은 드라고니아였습니다. 최초의 인간 칼루소스 핸드릭이 어린 드래곤 펠쿠노스를 길들여 213년을 다스렸고, 후손들은 ‘드래곤의 그늘’을 거두고 왕도를 페르소스로 고쳤습니다. 그러나 타락한 왕 모데우스가 드래곤 둥지의 알을 훔쳐 광기를 부린 탓에 드래곤의 화염이 페르소스와 그의 오른팔, 몸 절반을 태웠습니다. 그 알은 태초의 산 ‘신들의 무덤’ 용암에 던져졌고 — 지금 ‘잿빛 심장’이라 불리며 다시 고동치고 있습니다. 폐허가 된 페르소스 땅에 대파괴를 지나 다시 세워진 왕도가 지금의 세이룬 왕도입니다.\n왕실 연대기 <붉은 밤의 장>은 500년 전 은잎과 돌숨이 마안의 유물을 먼저 노렸다고 적고 있습니다. 그러나 은잎의 노래는 인간이 먼저라 하고, 돌숨의 맹세는 인간과 요정이 먼저라 합니다. 세 기록 모두 “그 밤 유물은 어느 왕국의 손에도 남지 않았다”는 대목만은 같습니다.' +
          (flags.villagers
            ? '\n나루에서 구한 노인이 왕도까지 따라와 귀띔합니다. “저 사슬의 문양은 봉인 룬이야. 순서대로 짚어 가면 풀려.”'
            : ''),
        [note]
      );
      button('무기를 들고 용과 싸운다', '재비늘 용의 새끼와 맞선다 — 위험하지만 용비늘을 얻는다', () => fight('dragon', mult, 2));
      button(
        '사슬의 룬을 풀어준다',
        bonus ? '사슬의 룬을 읽어 푼다 — 구해 준 사람들의 조언이 힘을 보탠다' : '사슬의 룬을 읽어 푼다 — 실패하면 전투',
        () => {
          const r = roll('intelligence', dc, bonus);
          resultLine(r, '사슬 룬 해독');
          if (r.success) {
            flags.dragon = true;
            addItem('재비늘 용의 맹세');
            conclude(
              'dragon',
              'outwit',
              '용은 사슬을 끊고 당신에게 한 번의 도움을 약속합니다. 명령서는 사람과 닮은 마족의 필체입니다 — 획이 발톱으로 그은 듯하고, 모서리에는 500년 전 ‘거울의 속삭임’과 같은 룬이 번져 있습니다. 새끼는 잠시 고개를 갸웃하더니, 전설 속 펠쿠노스의 이름처럼 낮게 울었습니다. 세이룬 왕도는 오랫동안 이 운명을 기다렸습니다.'
            );
          } else {
            log('사슬이 불꽃을 튀기며 용이 포효합니다.', 'system');
            fight('dragon', mult, 2);
          }
        }
      );
      leave();
    }
  };

  function start(key, note = '') {
    SCRIPTS[key](note);
  }

  function offer(town) {
    if (!town.capital) return;
    const key = KEY_BY_KINGDOM[town.kingdom];
    if (!key || events()[key]) return;
    button(
      `✦ 주요 사건 · ${TITLES[key]}`,
      `${town.name}에 잠든 봉인 단서 — 어떻게 맞설지 스스로 정한다`,
      () => start(key)
    );
  }

  function resume(id) {
    const [, key, step] = id.split(':');
    if (!SCRIPTS[key]) return showTown();
    if (step === 'fled') return start(key, '전투에서 빠져나와 숨을 고릅니다. 사건은 아직 끝나지 않았습니다.');
    if (step === 'won')
      return conclude(
        key,
        'fought',
        {
          forest: '수호자와 어깨를 맞대고 굴착대를 몰아냅니다. 뿌리 아래 봉인은 아직 숨을 쉬고 있습니다. 굴착대가 버린 명령서의 발톱 자국은 500년 전 ‘붉은 밤’의 환영과 같은 필적이었습니다.',
          forge: '오크들이 화덕에서 쫓겨납니다. 오크 대장이 쥐고 있던 명령서의 필체는 사람을 닮았지만 발톱으로 그은 듯했습니다. 라그니는 그을린 얼굴로 웃으며 룬 망치를 두드립니다.',
          dragon:
            '용의 새끼는 바위틈에서 마지막 불꽃을 뱉고 쓰러집니다. 타다 남은 명령서는 사람의 필체를 흉내 냈지만 획이 발톱으로 그은 듯했습니다 — 500년 전 ‘붉은 밤’의 환영과 같은 필적이었습니다.'
        }[key]
      );
    start(key);
  }

  window.CROWN_STORY = { offer, resume, TITLES };
})();
