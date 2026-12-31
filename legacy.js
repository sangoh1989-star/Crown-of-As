/* ===== 0.5.31 — 연대기(붉은 봉랍) · 적 행동 전조 · 옛 유산 퀘스트 · 여관 손질/소문 · 다중 결말 =====
 * game.js · world-content.js · campaign.js · story-events.js 뒤에 불려, 그 파일들이 내주는 훅과
 * 전역(game · DATA · log · render · roll · addItem …)만 써서 확장한다.
 * 저장은 game.campaign 아래(c.chronicle · c.legacyQuests · c.gearCare …)에 쌓이며,
 * ensure()가 옛 세이브에도 기본값을 채워 넣는다. */
(() => {
  const W = window.CROWN_WORLD;
  const api = window.CROWN_CAMPAIGN.api;
  const button = (...args) => api.button(...args);
  const $ = s => document.querySelector(s);

  /* ---------- 붉은 봉랍(연대기 인장) ---------- */
  const SEALS = {
    oath: { name: '첫 길의 서약', mark: '⚜' },
    sanctuary: { name: '성소의 봉인', mark: '✦' },
    dragon: { name: '용의 결전', mark: '♛' },
    slay: { name: '우두머리 토벌', mark: '⚔' },
    legacy: { name: '옛 유산의 진실', mark: '◈' },
    ending: { name: '마지막 장', mark: '✶' }
  };
  const SEAL_ORDER = ['oath', 'sanctuary', 'dragon', 'slay', 'legacy', 'ending'];

  /* ---------- 3개 지방 옛 유산 퀘스트 ---------- */
  const LEGACY_QUESTS = {
    river: {
      id: 'river', kingdom: 'river', townId: 'v-3', stat: 'wisdom', boon: { stat: 'wisdom' },
      title: '왕도의 잿빛 우물',
      sealTitle: '통합 왕관의 첫 조각',
      place: '세이룬 왕도 · 남쪽 성벽 아래',
      lead:
        '세이룬 왕도 남쪽 성벽 아래, 오래 봉인된 우물에서 잿빛 물비린내가 올라옵니다. 사람들은 500년 전 ‘붉은 밤’의 재가 이 우물에 가라앉았다고 말하지만, 우물 뚜껑에 새겨진 문장은 하나뿐입니다 — “하나의 왕관은 세 조각 위에 놓인다.”\n우물 아래 돌계단을 내려가자, 벽에 걸린 녹슨 왕관 고리 조각 하나가 재 속에서 희미하게 빛납니다. 왕실 연대기 <붉은 밤의 장>이 ‘은잎과 돌숨이 먼저 유물을 노렸다’고 적은 그 밤, 우물 곁에 있던 서기의 이름이 연대기에서 지워져 있습니다. 그날 밤 이곳에 남은 것은 진실의 첫 조각 — 통합 왕관이 세 지방의 봉인 조각을 한데 감싸기 위해 다시 주조되었다는 사실입니다.',
      raceLine: {
        human: '강 지방의 혈통인 당신을 보며 우물가의 늙은 서기가 목소리를 낮춥니다. “왕실 연대기는 이긴 자가 쓴 것이라 하지요. 그 밤 이 우물 곁에 있던 선조의 이름이 지워진 데에도 이유가 있을 겁니다.”',
        elf: '당신의 은빛 고리가 우물가에서 낮게 울립니다. 우물 아래에서 잃어버린 뿌리의 노래 한 소절이 떠올라, “세 조각이 하나의 왕관이 될 때 봉인은 다시 잠든다”고 읊조립니다.',
        dwarf: '우물 돌계단의 룬이 당신의 손끝에서 미지근해집니다. 돌숨의 맹세에는 적히지 않은 문장이 떠오릅니다 — “통합의 왕관은 유물을 가둔 자물쇠요, 세 지방이 함께 지켜야 하는 약속이었다.”'
      },
      choices: [
        {
          stat: 'intelligence', dcMod: 0, checkLabel: '우물의 봉랍 읽기',
          byRace: {
            human: { label: '연대기에서 지워진 서기의 이름을 추적한다', sub: '지력 판정 · 500년 전 우물 곁에 있던 자의 흔적을 읽는다' },
            elf: { label: '우물 아래의 노래를 이어 불러 본다', sub: '지력 판정 · 잃어버린 뿌리의 노래를 따라 봉인의 문장을 푼다' },
            dwarf: { label: '우물 돌계단의 룬을 손끝으로 읽는다', sub: '지력 판정 · 돌숨의 룬 배열에서 봉인의 뜻을 캐낸다' }
          },
          success:
            '재 속에서 왕관 고리 조각을 꺼내자 우물 물이 맑게 가라앉습니다. 서기의 이름은 마족의 발톱에 긁혀 있었고, 그 옆에 ‘거울이 먼저 보고하게 하였다’는 흔적이 남아 있습니다. 500년 전 그 밤 세 지방이 서로 검을 겨눈 것은 배신이 아니라, 누군가가 보여 준 거짓 환영 때문이었습니다. 통합 왕관의 첫 조각이 당신의 손에 얹힙니다.',
          failure:
            '재가 우물 아래로 무너져 내리며 고리 조각이 다시 봉인 속으로 가라앉습니다. 다만 벽에 남은 지워진 이름과 발톱 자국만큼은 당신의 눈에 새겨졌습니다.'
        },
        {
          stat: 'wisdom', dcMod: 1, checkLabel: '우물 뚜껑의 문양 맞추기',
          byRace: {
            human: { label: '우물 곁의 서기를 추궁한다', sub: '지혜 판정 · 말끝을 다투지 않고 오래 들여다본다' },
            elf: { label: '잿빛 재를 노래로 달랜다', sub: '지혜 판정 · 재 아래 잠든 노래를 고요히 깨운다' },
            dwarf: { label: '우물 뚜껑의 자물쇠를 맞춰 본다', sub: '지혜 판정 · 왕관 조각과 뚜껑의 문양을 맞물린다' }
          },
          success:
            '우물 뚜껑의 문양과 고리 조각이 맞물리자, 재가 스스로 걷히며 안쪽 벽의 문장이 드러납니다 — “하나의 왕관은 세 조각 위에 놓인다. 세 조각이 하나로 돌아올 때, 잿빛 심장은 다시 잠든다.” 500년 전 통합 왕관은 유물을 가두는 자물쇠로 다시 주조되었고, 그 사실을 아는 이들은 그 밤의 거짓 환영에 함께 흩어졌습니다.',
          failure:
            '문양이 어긋나 우물이 다시 닫힙니다. 그래도 조각에 남은 온기와 뚜껑의 첫 글자만은 기억해 둘 수 있었습니다.'
        }
      ]
    },
    leaf: {
      id: 'leaf', kingdom: 'leaf', townId: 'v-8', stat: 'agility', boon: { stat: 'agility' },
      title: '무너진 돌문 아래 뿌리의 노래',
      sealTitle: '잃어버린 노래의 한 소절',
      place: '데벤울 · 무너진 돌문 아래',
      lead:
        '데벤울 아이들이 주워 온 유적의 벽먹에는 잿빛 재가 섞여 있습니다. 마을 뒤편 무너진 돌문 아래로 내려가자, 뿌리가 돌을 뚫고 자라난 석실이 나옵니다. 중앙의 제단에는 반으로 갈라진 종 하나가 매달려 있고, 종의 표면에는 은잎의 <잃어버린 뿌리의 노래>에는 없는 한 소절이 새겨져 있습니다 — “셋째 손이 먼저 방울을 울렸다.”\n500년 전 그 밤, 은잎의 사냥꾼들이 유물을 먼저 실어 갔다는 노래는 이 종소리에서 시작된 것입니다. 그러나 종을 울린 것은 사냥꾼의 손이 아니라, 사람의 필체를 흉내 낸 마족의 발톱이었습니다.',
      raceLine: {
        human: '은잎의 아이들은 당신의 손목 고리를 보더니 돌문 안으로 길을 비켜 줍니다. “인간이 먼저 유물을 옮기려 했다고 배웠어요. 그런데 이 종은…… 다른 소리를 내요.”',
        elf: '당신이 종 곁에 서자 뿌리들이 잎끝처럼 떨립니다. 잃어버린 뿌리의 노래가 빠진 마디를 한 소절씩 따라 불러, “셋째 손이 먼저 방울을 울렸다”는 구절이 숨을 쉬듯 이어집니다.',
        dwarf: '드워프인 당신에게 숲의 아이들은 여전히 낯섭니다. 그래도 뿌리가 감싼 종 앞에서는 망치를 낮추게 됩니다. 종의 밑면에는 돌숨의 룬과 같은 결이 새겨져 있어, 그날 밤 은잎과 돌숨이 서로를 의심하기 전에 누군가 이 종을 먼저 울렸음을 보여 줍니다.'
      },
      choices: [
        {
          stat: 'agility', dcMod: 0, checkLabel: '뿌리 사이 종에 다가가기',
          byRace: {
            human: { label: '뿌리 사이로 손을 넣어 종을 붙잡는다', sub: '민첩 판정 · 갈라진 종의 안쪽 문장을 읽는다' },
            elf: { label: '나뭇가지처럼 몸을 낮춰 종 곁으로 기어간다', sub: '민첩 판정 · 갈라진 종의 안쪽 문장을 읽는다' },
            dwarf: { label: '묵직한 몸을 낮춰 뿌리 틈을 비집는다', sub: '민첩 판정 · 갈라진 종의 안쪽 문장을 읽는다' }
          },
          success:
            '손끝이 종의 갈라진 안쪽에 닿자, 숨겨진 문장이 천천히 드러납니다 — “거울이 방울을 울렸고, 세 지방은 서로의 손을 보았다.” 은잎의 노래가 ‘인간의 국왕’을 지목한 것은 거짓 환영이 보여 준 손이었습니다. 종 조각을 품에 넣자 뿌리 아래 숲이 한 번 길게 숨을 내쉽니다.',
          failure:
            '뿌리가 조여 종이 다시 흔들리며 안쪽 문장이 가려집니다. 다만 갈라진 종에서 “셋째 손”이라는 구절만은 또렷하게 남았습니다.'
        },
        {
          stat: 'intelligence', dcMod: 1, checkLabel: '종소리의 주인 밝히기',
          byRace: {
            human: { label: '벽먹과 종의 문장을 대조한다', sub: '지력 판정 · 500년 전 종소리의 주인을 밝힌다' },
            elf: { label: '빠진 노래 소절을 이어 불러 본다', sub: '지력 판정 · 500년 전 종소리의 주인을 밝힌다' },
            dwarf: { label: '종의 룬 결을 돌숨의 맹세와 견준다', sub: '지력 판정 · 500년 전 종소리의 주인을 밝힌다' }
          },
          success:
            '벽먹의 획은 끝마다 발톱처럼 갈라져 있습니다. 사람의 필체를 흉내 낸 마족의 글씨입니다. 종을 울린 것이 누구인지 밝혀지자, 드워프와 요정이 서로를 의심한 첫 소절이 노래에서 지워질 수 있게 되었습니다.',
          failure:
            '글씨의 주인을 완전히 가려내지는 못했습니다. 그래도 발톱 자국이 사람의 획이 아님은 분명해졌습니다.'
        }
      ]
    },
    stone: {
      id: 'stone', kingdom: 'stone', townId: 'v-14', stat: 'vitality', boon: { stat: 'vitality' },
      title: '재의 고개, 닫힌 문의 첫 열쇠',
      sealTitle: '통합 왕관의 자물쇠',
      place: '무로스재 · 재가 쏠리는 고개',
      lead:
        '무로스재 고개 너머, 신들의 무덤으로 넘어가는 바람에 잿빛 재가 한 방향으로만 쏠립니다. 재 아래 묻혀 있던 작은 석문은 용화염 문의 축소판 — 세 개의 열쇠 구멍이 나란히 뚫려 있습니다. 돌숨의 <닫힌 문의 맹세>는 인간과 요정이 유물을 미끼로 드워프를 다시 가두려 했다고 적었지만, 석문에 남은 문장은 다릅니다 — “문을 잠근 것은 우리가 아니었다. 문 밖에 선 거울이 우리를 서로의 적으로 보이게 했다.”\n석문 안에서 꺼낸 재 묻은 열쇠 조각은 500년 전 마지막 에하드가 세 유물 조각을 감싸 봉인한 ‘통합 왕관의 자물쇠’의 일부입니다. 통합 왕관은 유물을 한데 묶어 잿빛 심장을 잠재우는 봉인의 틀이었습니다.',
      raceLine: {
        human: '고개 바람에 인간인 당신의 깃발이 먼저 흔들립니다. 석문 곁의 늙은 순례자가 말합니다. “드워프는 우리가 문을 잠갔다고 노래하지만, 이 문은 밖에서 잠긴 적이 없소. 안에서 스스로 닫혔을 뿐.”',
        elf: '은잎의 노래가 재 위에 잔잔히 깔립니다. 석문에서 돌아오는 메아리는 500년 전 ‘거울의 속삭임’이 얼마나 쉽게 세 지방의 눈을 가렸는지 조용히 증언합니다.',
        dwarf: '돌숨의 피가 흐르는 당신 앞에서 석문의 룬이 무겁게 울립니다. 망치를 문에 대자, ‘닫힌 문의 맹세’가 감춘 한 줄이 드러납니다. “우리를 가둔 것은 인간과 요정이 아니라, 우리가 본 거짓 풍경이다.”'
      },
      choices: [
        {
          stat: 'might', dcMod: 0, checkLabel: '묻힌 석문 열기',
          byRace: {
            human: { label: '묻힌 석문을 손으로 밀어 연다', sub: '힘 판정 · 재에 묻힌 석문을 비집어 연다' },
            elf: { label: '바위 틈 뿌리를 당겨 석문을 연다', sub: '힘 판정 · 재에 묻힌 석문을 비집어 연다' },
            dwarf: { label: '돌숨의 망치로 잠긴 석문을 두드려 연다', sub: '힘 판정 · 재에 묻힌 석문을 비집어 연다' }
          },
          success:
            '석문이 무겁게 열리며 안쪽의 열쇠 조각이 모습을 드러냅니다. 세 갈래 열쇠 구멍 중 첫째 홈에 맞는 크기입니다. 조각에는 “세 조각이 모이면 통합 왕관이 잿빛 심장을 다시 잠재운다”는 문장이 새겨져 있었습니다.',
          failure:
            '석문이 조금 열리다 재에 다시 무너져 내립니다. 그래도 틈 사이로 열쇠 조각의 반짝임이 보입니다.'
        },
        {
          stat: 'wisdom', dcMod: 1, checkLabel: '거짓 풍경의 실체 헤아리기',
          byRace: {
            human: { label: '닫힌 문의 맹세와 석문의 문장을 맞댄다', sub: '지혜 판정 · 500년 전 거짓 풍경의 실체를 헤아린다' },
            elf: { label: '재 너머의 메아리에 귀를 기울인다', sub: '지혜 판정 · 500년 전 거짓 풍경의 실체를 헤아린다' },
            dwarf: { label: '석문의 룬에 손을 얹고 옛 맹세를 읊는다', sub: '지혜 판정 · 500년 전 거짓 풍경의 실체를 헤아린다' }
          },
          success:
            '문장과 맹세를 맞대자, 석문 안쪽의 거울 조각이 스스로 금이 갑니다. 그 안에 비친 것은 세 지방이 서로 검을 겨눈 모습 — 나르벨의 첫 ‘거울의 속삭임’이 남긴 거짓 풍경이었습니다. 거울이 부서지자 재가 고개 아래로 쓸려 내려가고 열쇠 조각이 온전히 드러납니다.',
          failure:
            '거울 조각에 비친 풍경에 마음이 흔들려 문장을 끝까지 읽지 못했습니다. 그래도 이 문이 밖에서 잠긴 것이 아님은 알게 되었습니다.'
        }
      ]
    }
  };
  const LEGACY_ORDER = ['river', 'leaf', 'stone'];

  /* ---------- 결말 정의 ---------- */
  const ENDINGS = {
    harmony: { label: '혈통의 화해', short: '세 지방이 유산의 진실 위에서 하나의 서약을 맺는다' },
    oath: { label: '500년 만의 서약', short: '세 지방이 손을 잡되, 오래된 응어리는 남는다' },
    hegemony: { label: '한 혈통의 패권', short: '고향의 혈통이 왕관을 거머쥐고 다른 지방은 조용히 물러선다' },
    seal: { label: '고독한 봉인 수호', short: '홀로 잿빛 심장을 잠재우고 아무에게도 기억되지 않는다' },
    echad: { label: '에하드의 계승', short: '유산의 진실을 이어받아 다음 천 년의 감시자가 된다' },
    dark: { label: '검은 문의 유혹을 꺾은 자', short: '검은 문의 유혹을 꺾었으나 봉인은 남아 있다' }
  };
  const ENDING_IDS = ['harmony', 'oath', 'hegemony', 'seal', 'echad', 'dark'];

  /* ---------- 상태 기본값 ---------- */
  function ensure(c) {
    const camp = c || game?.campaign;
    if (!camp) return camp;
    if (!Array.isArray(camp.chronicle)) camp.chronicle = [];
    /* 동행·용병은 없앴다 — 옛 세이브에 남은 동행 상태와 봉랍 기록을 걷어 낸다. */
    if ('companion' in camp || 'companionOffers' in camp || 'companionTalk' in camp) {
      delete camp.companion;
      delete camp.companionOffers;
      delete camp.companionTalk;
      camp.chronicle = camp.chronicle.filter(e => e && SEALS[e.seal]);
    }
    if (!camp.legacyQuests || typeof camp.legacyQuests !== 'object') camp.legacyQuests = {};
    if (!Number.isFinite(camp.gearCare)) camp.gearCare = 0;
    if (!camp.innCareFree || typeof camp.innCareFree !== 'object') camp.innCareFree = {};
    if (!camp.legacyLogs || typeof camp.legacyLogs !== 'object') camp.legacyLogs = {};
    return camp;
  }
  const camp = () => ensure(api.ensureCampaign());

  /* ---------- 연대기 기록 ---------- */
  function record(seal, { title = '', choice = '', place = '' } = {}) {
    const c = camp();
    if (!c) return null;
    const key = SEALS[seal] ? seal : 'oath';
    /* 0.5.32 — 나이·연도 시스템 제거: 봉랍 기록은 사건 순서와 장소만 남긴다. */
    const entry = {
      seal: key,
      title,
      choice,
      place: place || game?.location || c.currentTown?.name || '세이룬 왕국'
    };
    c.chronicle.push(entry);
    if (c.chronicle.length > 60) c.chronicle.splice(0, c.chronicle.length - 60);
    return entry;
  }
  function sealCounts(c = camp()) {
    const counts = Object.fromEntries(SEAL_ORDER.map(k => [k, 0]));
    for (const e of c?.chronicle || []) if (counts[e.seal] !== undefined) counts[e.seal] += 1;
    return counts;
  }
  function recordOath(route) {
    const c = camp();
    const choice =
      route === 'guard'
        ? '나루의 사람들을 지키며 수호의 길로 나섰다'
        : '국경 길목의 괴물 흔적을 쫓아 개척의 길로 나섰다';
    return record('oath', { title: '첫 길목', choice, place: c.currentTown?.name || game.location });
  }
  function recordSanctuary(key, how) {
    const titles = window.V43_EVENT_TITLES || { forest: '잎새 아래의 문', forge: '산의 심장', dragon: '새끼 용의 둥지' };
    const places = window.V43_EVENT_PLACES || { forest: '아르실라 사원', forge: '돌심장 성도', dragon: '세이룬 왕도 북쪽' };
    const results = window.V43_EVENT_RESULT || { outwit: '지혜로 풀었다', fought: '힘으로 막았다', failed: '끝내 풀지 못했다' };
    const seal = key === 'dragon' ? 'dragon' : 'sanctuary';
    return record(seal, {
      title: titles[key] || '성소의 사건',
      choice: results[how] || '사건을 마주했다',
      place: places[key] || game.location
    });
  }

  /* 주인공 혈통의 고향 지방 — game.js의 V43_KINGDOM_BY_RACE와 같은 표(전역 const는 window에 붙지 않아 window 조회가 늘 river를 돌려주던 버그를 고침) */
  const HOME_KINGDOM_BY_RACE = { human: 'river', elf: 'leaf', dwarf: 'stone' };
  function playerHome() {
    return HOME_KINGDOM_BY_RACE[game?.race] || 'river';
  }
  /* ---------- 마을 화면: 유산 퀘스트 버튼 ---------- */
  function offerTown(town) {
    const c = camp();
    if (!town) return;
    for (const key of LEGACY_ORDER) {
      const q = LEGACY_QUESTS[key];
      if (q.townId !== town.id || c.legacyQuests[key]) continue;
      button(`◈ 옛 유산 · ${q.title}`, '500년 전 잿빛 재와 통합 왕관의 진실 한 조각 — 이 지방에 남은 이야기', () =>
        showLegacyQuest(q, town)
      );
    }
  }

  /* ---------- 옛 유산 퀘스트 화면 ---------- */
  function showLegacyQuest(quest, town, note = '') {
    const c = camp();
    const race = game.race || 'human';
    const byRace = quest.raceLine[race] || quest.raceLine.human;
    game.location = `${quest.place}`;
    api.clear();
    $('#story-title').textContent = quest.title;
    $('#location-kicker').textContent = `${town.name} · 옛 유산 퀘스트`;
    render();
    log(quest.lead);
    log(byRace, 'system');
    if (note) log(note, 'system');
    const level = Math.max(1, api.storyLevel(c) || 1);
    quest.choices.forEach((ch, idx) => {
      const label = (ch.byRace?.[race] || ch.byRace?.human || ch.byRace?.elf || ch.byRace?.dwarf);
      const dc = Math.max(8, 10 + Math.floor(level * 0.5) + (ch.dcMod || 0));
      const bloodlineBonus = quest.kingdom === playerHome() ? 2 : 0;
      button(
        label?.label || ch.checkLabel,
        `${label?.sub || ch.checkLabel}${bloodlineBonus ? ' · 고향 지방의 혈통 +2' : ''}`,
        () => {
          const r = roll(ch.stat, dc, bloodlineBonus);
          const success = r.success;
          api.clear();
          $('#story-title').textContent = quest.title;
          $('#location-kicker').textContent = `${town.name} · 옛 유산 퀘스트`;
          log(success ? ch.success : ch.failure);
          log(
            `${ch.checkLabel} · d20 ${r.die} + 능력 ${r.total - r.die} = ${r.total} / 목표 ${r.dc} · ${success ? '성공' : '실패'}`,
            'system'
          );
          c.legacyQuests[quest.id] = success ? 'cleared' : 'partial';
          const xp = Math.round((28 + level * 5) * (success ? 1 : 0.6));
          gainXp(xp);
          if (success && quest.boon?.stat && (game.stats[quest.boon.stat] || 0) < 99) {
            game.stats[quest.boon.stat]++;
            log(`${quest.sealTitle} — ${DATA.stats[quest.boon.stat]} +1 (영구) · 경험 ${xp}`, 'system');
          } else log(`옛 유산의 한 조각을 새겼습니다 — 경험 ${xp}`, 'system');
          record('legacy', {
            title: quest.title,
            choice: success
              ? `${quest.sealTitle} — 유산의 진실을 온전히 읽어 냈다`
              : `${quest.sealTitle} — 진실의 일부만 읽어 냈다`,
            place: quest.place
          });
          render();
          button('주점으로 돌아간다', '선술집으로', () => api.showTavern(town));
        }
      );
    });
    button('다음에 다시 찾아온다', '주점으로 돌아간다', () => api.showTavern(town));
  }

  /* ---------- 주점: 소문 듣기 · 여관: 장비 손질 ---------- */
  function nextFieldHints(c) {
    const idx = api.legIndexNow(c);
    const fields = W.routeLegFields?.(idx) || [];
    const step = Math.max(0, Math.min(Math.max(0, fields.length - 1), Number(c.fieldStep) || 0));
    const out = [];
    for (let k = 0; k < 2; k++) {
      const f = fields[step + k];
      if (!f) continue;
      const lv = api.fieldLevel(c, step + k);
      const ids = api.filterSpawnableMonsters(f.monsters || [], lv);
      const mons = ids.slice(0, 3).map(id => W.monsters[id]).filter(Boolean);
      out.push({
        name: f.name,
        terrain: f.terrain || '길',
        monsters: mons.map(m => `${m.name}(${m.traitLabel || '기질 미상'})`).join(' · ')
      });
    }
    return out;
  }
  function showInnRumor(town, note = '') {
    const c = camp();
    const keeper = api.npcFor(town, 4);
    const hints = nextFieldHints(c);
    const spo = api.townSpecialFor(town);
    const level = Math.max(1, api.storyLevel(c) || 1);
    game.location = `${town.name} · 주점`;
    api.clear();
    $('#story-title').textContent = '선술집의 소문';
    $('#location-kicker').textContent = `${town.name} · 잿불 선술집 · 길손들의 수다`;
    render();
    log(`선술집 주인 ${josa(keeper, '이/가')} 난롯가 자리를 가리키며 말합니다. “길 떠나기 전에 귀를 기울이시오. 난롯가의 소문은 값이 없지만, 목숨은 지켜 주지요.”`);
    if (note) log(note, 'system');
    if (hints.length)
      for (const [i, h] of hints.entries())
        log(
          `${i === 0 ? '바로 앞' : '그다음'} 길목 『${h.name}』(${h.terrain}) — ${h.monsters || '기척이 잡히지 않습니다'}. 이 길목의 괴물들은 저마다 고유한 기질을 지녔으니, 미리 눈여겨 두시오.`,
          'system'
        );
    else log('앞길의 기척이 흐릿합니다. 이 마을 너머의 길은 아직 아무도 걸어 보지 않았습니다.', 'system');
    if (spo) {
      log(`값나가는 이야기 — 이 마을의 특산품 ${spo.specialty.name}: ${spo.specialty.description}`, 'system');
      log(`이 구간에서만 나는 ${spo.localMat.name}: ${spo.localMat.description} ${api.isFerryTown?.(town) ? '잡화점' : '특화 시설'}에서 ${josa(spo.specialty.name, '을/를')} 빚거나 단련할 수 있습니다.`, 'system');
    }
    log(`난롯가의 길손들이 다음 구간에 대해 수군거립니다 — ${roamHint(level)}`, 'system');
    c.innRumor = { townId: town.id, at: game.location || town.name };
    render();
    button('주점으로 돌아간다', '소문과 이야기', () => api.showTavern(town));
  }
  function roamHint(level) {
    if (level <= 6) return '변경지의 괴물들은 아직 날래지만, 방어 자세만 취하면 큰 타격은 흘려낼 수 있다더군요.';
    if (level <= 12) return '숲과 늪의 강적들은 크게 웅크리기 전에 반드시 기척을 보입니다. 그 한 수만 방어로 받아 내면 쉽지요.';
    if (level <= 20) return '왕릉과 성소의 흉포한 놈들은 한 번씩 크게 숨을 들이마십니다. 그때는 방어가 답이오. 돌진하면 정통으로 맞습니다.';
    return '화산 너머의 우두머리들은 불꽃을 품고 목구멍을 울립니다. 전조가 보이면 방어로 흘려내고, 틈이 열리면 단숨에 밀어붙이시오.';
  }
  function gearCareFee(level) {
    return Math.max(2, 3 + Math.floor((Number(level) || 1) / 4));
  }
  function offerInn(town) {
    const c = camp();
    const level = Math.max(1, api.storyLevel(c) || 1);
    const free = !c.innCareFree[town.id];
    const fee = gearCareFee(level);
    const active = (c.gearCare || 0) > 0;
    button(
      active ? '장비 손질 · 이미 다듬어 두었다' : `장비 손질 · ${free ? '여관 뒤 모루에서 무료로' : `은화 ${fee}닢`}`,
      active
        ? '손질해 둔 무기와 갑옷이 아직 단단하다 — 다음 전투들의 첫 일격과 방어가 받쳐 준다'
        : '무기와 갑옷을 다듬는다 — 다음 전투들의 첫 일격이 날카로워지고 첫 공격을 단단히 받아 낸다',
      () => doGearCare(town),
      { disabled: active }
    );
  }
  /* 0.9.3 — 선술집에서 길손들의 소문 듣기 (여관에서는 뺐다) */
  function offerTavern(town) {
    button('길손들의 소문 듣기', '다음 두 길목의 괴물 기질과 이 마을 특산품·한정 재료의 힌트를 듣는다', () => showInnRumor(town));
  }
  function doGearCare(town) {
    const c = camp();
    const level = Math.max(1, api.storyLevel(c) || 1);
    if ((c.gearCare || 0) > 0)
      return api.showInn(town, '손질해 둔 장비가 아직 단단합니다. 몇 전투를 더 지나면 다시 손질할 수 있습니다.');
    const free = !c.innCareFree[town.id];
    const fee = gearCareFee(level);
    if (!free) {
      if ((game.gold || 0) < fee) return api.showInn(town, `은화가 모자라 장비를 손질하지 못했습니다. (필요 ${fee}닢)`);
      game.gold -= fee;
    }
    c.innCareFree[town.id] = true;
    c.gearCare = 3;
    render();
    api.showInn(
      town,
      free
        ? '여관 뒤편의 작은 모루에서 무기와 갑옷을 손질했습니다. 다음 몇 전투 동안 첫 일격이 날카롭고, 첫 공격을 단단히 받아 낼 것입니다.'
        : `은화 ${fee}닢을 내고 무기와 갑옷을 손질했습니다. 다음 몇 전투 동안 첫 일격과 방어가 받쳐 줍니다.`
    );
  }
  function gearCareTurnStart(c, isFirstTurn) {
    const cc = c || game?.campaign;
    if (!cc || !isFirstTurn || (cc.gearCare || 0) <= 0) return null;
    return { attackMult: 1.2, incomingMult: 0.85 };
  }

  /* ---------- 적 행동 전조(긴장감 리듬) ---------- */
  function telegraphEligible(c) {
    if (!c) return false;
    const grade = c.gradeLabel;
    const isBoss = Boolean(c.isBoss) || grade === '보스';
    const isElite = grade === '정예';
    const isDragon = c.category === '용족' || /드래곤|와이번/.test(c.name || '');
    const isMimic = /미믹/.test(c.name || '');
    return isBoss || isElite || isDragon || isMimic || Boolean(c.special);
  }
  function buildTelegraph(c, turnHint = 3) {
    const name = c.name || '괴물';
    const nm = josa(name, '이/가');
    const spec = c.special;
    const isDragon = c.category === '용족' || /드래곤|와이번/.test(name);
    if (/미믹/.test(name))
      return {
        key: 'mimic-crush', label: '강타', mult: 1.7,
        line: `${josa(name, '이/가')} 뚜껑을 크게 벌린다 — 이번 수는 무겁다.`,
        hitLine: '뚜껑이 내리꽂혀 정통으로 꽂힙니다.',
        defendLine: '뚜껑이 방패에 부딪혀 크게 튕겨 나갑니다 — 강타를 흘려냈습니다.'
      };
    if (isDragon)
      return {
        key: 'breath', label: '화염 브레스', mult: 1.85,
        line: `${nm} 목구멍에 불씨를 모은다 — 다음 숨결은 뜨겁다.`,
        hitLine: '뜨거운 숨결이 몸을 휩쓸고 지나갑니다.',
        defendLine: '불길이 방패 양옆으로 갈라져 흩어집니다 — 화염을 흘려냈습니다.'
      };
    if (spec === '광폭')
      return {
        key: 'frenzy', label: '광폭', mult: 1.75, line: `${nm} 어깨를 부풀리며 광폭한다 — 다음 한 수가 거세다.`,
        hitLine: '광폭한 일격이 정통으로 꽂힙니다.', defendLine: '광폭한 일격을 방패로 받아 내고 흘려냈습니다.'
      };
    if (spec === '화염')
      return {
        key: 'flame', label: '화염', mult: 1.7, line: `${nm} 불꽃을 품는다 — 다음 수가 뜨겁다.`,
        hitLine: '불꽃이 몸을 감싸 태웁니다.', defendLine: '불꽃이 방패 위로 흩어집니다 — 화염을 흘려냈습니다.'
      };
    if (spec === '맹독')
      return {
        key: 'venom', label: '맹독', mult: 1.65, line: `${nm} 독니를 드러낸다 — 다음 수에 독이 묻는다.`,
        hitLine: '독기가 핏줄을 타고 번집니다.', defendLine: '독니가 방패에 걸려 헛돕니다 — 맹독을 흘려냈습니다.'
      };
    if (spec === '냉기')
      return {
        key: 'frost', label: '냉기', mult: 1.65, line: `${nm} 서리를 모은다 — 다음 수가 차갑다.`,
        hitLine: '서리가 뼈까지 파고듭니다.', defendLine: '서리 바람이 방패 옆으로 갈라집니다 — 냉기를 흘려냈습니다.'
      };
    if (spec === '흡혈')
      return {
        key: 'drain', label: '흡혈', mult: 1.65, line: `${nm} 송곳니를 벌린다 — 다음 수에 피를 빨아들인다.`,
        hitLine: '송곳니가 파고들어 피를 빨아들입니다.', defendLine: '송곳니가 방패에 부딪혀 튕겨 나갑니다 — 흡혈을 흘려냈습니다.'
      };
    const generic = [
      `${nm} 숨을 크게 들이마시고 어깨를 낮춘다 — 무거운 강타가 온다.`,
      `${nm} 앞발을 단단히 디디고 몸을 웅크린다 — 다음 수가 무겁다.`,
      `${nm} 눈이 번뜩이며 정면을 노린다 — 큰 한 수가 기다린다.`
    ];
    /* 난수 대신 턴에 따라 문장을 고른다 — 다른 전투 판정의 난수 순서를 건드리지 않는다 */
    const pick = generic[Math.floor(Math.max(0, turnHint) / 3) % generic.length];
    return {
      key: 'heavy', label: '강타', mult: c.isBoss || c.gradeLabel === '보스' ? 1.8 : 1.65,
      line: pick, hitLine: '무거운 한 수가 정통으로 꽂힙니다.',
      defendLine: '무거운 한 수를 방패로 받아 내고 흘려냈습니다 — 틈이 보입니다.'
    };
  }
  /* 적의 한 턴이 끝난 뒤 다음 턴의 전조를 굴린다(이미 전조가 있으면 그대로 둔다).
   * 0.5.31 — 난수를 쓰지 않는 3턴 주기: 정예·우두머리·드래곤·특수 능력 적은 3턴마다 한 번씩
   * 크게 휘두를 준비한다(3·6·9…턴). 읽고 방어하면 큰 피해를 흘려낼 수 있다. */
  function rollTelegraph(c, nextTurn) {
    if (!c || c.telegraph || !telegraphEligible(c)) return null;
    /* 0.6.5 — 격노한 우두머리는 두 턴마다 무거운 한 수를 준비한다. */
    const every = c.enraged ? BOSS_TUNING.enrageTelegraphEvery : 3;
    if (nextTurn < 3 || nextTurn % every !== 0) return null;
    return buildTelegraph(c, nextTurn);
  }

  /* ---------- 전투 승리 · 연대기 ---------- */
  function onCombatWin(won) {
    const c = camp();
    if (!c) return;
    if (won && (won.isBoss || (typeof monsterGradeLabelOf === 'function' && monsterGradeLabelOf(won) === '보스'))) {
      record('slay', {
        title: `${won.name} 토벌`,
        choice: '길목을 막아선 우두머리를 쓰러뜨렸다',
        place: game.location
      });
    }
  }

  /* ---------- 지방 신뢰 연동 ---------- */
  function standingFor(id, c) {
    const cc = ensure(c || game?.campaign);
    let score = 0;
    const basis = [];
    if (cc?.legacyQuests?.[id]) {
      score += 12;
      basis.push('옛 유산의 진실');
    }
    return { score, basis };
  }

  /* ---------- 결말 분기 ---------- */
  function resolveEnding(state = {}) {
    const choice = state.choice || 'covenant';
    const st = state.standings || {};
    const vals = LEGACY_ORDER.map(k => Number(st[k]) || 0);
    const legacy = Math.max(0, Number(state.legacyCount) || 0);
    const seals = state.seals || {};
    const sanctuarySeals = (Number(seals.sanctuary) || 0) + (Number(seals.dragon) || 0);
    const home = state.home || 'river';
    if (choice === 'seal') return 'seal';
    if (choice === 'dark') return 'dark';
    if (choice === 'covenant') {
      const min = Math.min(...vals);
      return min >= 78 && legacy >= 2 && sanctuarySeals >= 2 ? 'harmony' : 'oath';
    }
    if (choice === 'echad') return legacy >= 2 ? 'echad' : 'seal';
    if (choice === 'home') {
      const others = LEGACY_ORDER.filter(k => k !== home).map(k => Number(st[k]) || 0);
      return (Number(st[home]) || 0) >= 85 && Math.max(0, ...others) <= 70 ? 'hegemony' : 'oath';
    }
    return 'oath';
  }
  function liveEndingState(choice) {
    const c = camp();
    const standings = {};
    for (const k of LEGACY_ORDER) standings[k] = (typeof v43StandingFor === 'function' ? v43StandingFor(k).score : 0);
    const legacyCount = LEGACY_ORDER.filter(k => c.legacyQuests?.[k]).length;
    const seals = sealCounts(c);
    return {
      choice,
      home: playerHome(),
      race: game.race || 'human',
      standings,
      legacyCount,
      seals
    };
  }
  function resolveEndingFor(choice) {
    return resolveEnding(liveEndingState(choice));
  }
  function endingTextFor(kind) {
    const texts = window.ENDING_TEXTS || ENDING_TEXTS || {};
    if (texts[kind]) return texts[kind];
    return texts.oath || '';
  }
  function endingHint(kind) {
    const s = liveEndingState('covenant');
    const st = s.standings;
    const names = { river: '강 지방', leaf: '은잎 숲지방', stone: '돌숨 산지방' };
    if (kind === 'harmony')
      return `세 지방의 신뢰가 모두 깊고(강 ${st.river} · 은잎 ${st.leaf} · 돌숨 ${st.stone}), 옛 유산 ${s.legacyCount}/3과 봉랍의 기록이 받쳐 줄 때 열립니다`;
    if (kind === 'hegemony')
      return `고향 지방의 신뢰가 가장 높고 다른 두 지방의 마음이 덜 열려 있을 때 성립합니다 (고향 ${st[s.home]} · 다른 지방 ${LEGACY_ORDER.filter(k => k !== s.home).map(k => `${names[k].split(' ')[0]} ${st[k]}`).join(' · ')})`;
    if (kind === 'echad')
      return s.legacyCount >= 2 ? `옛 유산의 진실 ${s.legacyCount}/3이 계승의 길을 받쳐 줍니다` : `옛 유산의 진실 ${s.legacyCount}/3 — 두 조각 이상이 모여야 계승이 이어집니다`;
    if (kind === 'seal') return '홀로 잿빛 심장에 고리를 새깁니다';
    if (kind === 'oath') return '세 지방이 손을 잡되, 깊은 화해에는 아직 이르지 못했습니다';
    return '';
  }
  function buildEndingChoices() {
    const c = camp();
    const race = game.race || 'human';
    const raceName = DATA.races[race]?.name || '인간';
    const out = [];
    out.push({
      key: 'seal',
      label: '봉인 수호 · 고리를 잿빛 심장에 새긴다',
      sub: `고독한 봉인 수호 — 홀로 봉인을 다시 잠재운다`,
      kind: 'seal'
    });
    const covKind = resolveEndingFor('covenant');
    out.push({
      key: 'covenant',
      label: covKind === 'harmony' ? '혈통의 화해 · 세 지방이 유산의 진실 앞에 선다' : '500년 만의 서약 · 용화염 문을 연다',
      sub:
        covKind === 'harmony'
          ? '혈통의 화해 — 세 지방의 신뢰와 옛 유산의 진실이 하나의 봉랍으로 묶인다'
          : `500년 만의 서약 — ${endingHint('harmony')}`,
      kind: covKind
    });
    const echadKind = resolveEndingFor('echad');
    out.push({
      key: 'echad',
      label: '에하드의 계승 · 선대의 유지를 이어받는다',
      sub: `에하드의 계승 — ${endingHint('echad')}`,
      kind: echadKind
    });
    const homeKind = resolveEndingFor('home');
    out.push({
      key: 'home',
      label: `${raceName}의 혈통을 세운다 · 한 혈통의 패권`,
      sub: homeKind === 'hegemony' ? `한 혈통의 패권 — ${raceName}의 깃발이 세 지방 위에 선다` : `한 혈통의 패권 — ${endingHint('hegemony')}`,
      kind: homeKind
    });
    return out;
  }

  /* ---------- 결말 후일담(상태 반영) ---------- */
  function endingEpilogue(kind) {
    const c = camp();
    const race = game.race || 'human';
    const raceName = DATA.races[race]?.name || '인간';
    const legacyDone = LEGACY_ORDER.filter(k => c.legacyQuests?.[k]);
    const seals = sealCounts(c);
    const lines = [];
    if (kind === 'harmony') {
      lines.push('세 지방의 신뢰가 하나로 모여, 강·은잎·돌숨의 사절이 잿빛 심장 앞에서 같은 붉은 봉랍을 찍었습니다. 혈통의 화해는 오해를 지워 낸 자들만이 열 수 있는 문이었습니다.');
      if (legacyDone.length >= 3)
        lines.push('세 편의 옛 유산이 밝혀 낸 진실 — 500년 전 ‘붉은 밤’의 오해를 만든 것은 세 지방이 아니라 마족의 거울이었다 — 이 새 서약문의 첫 장에 적혔습니다.');
      else lines.push(`옛 유산 ${legacyDone.length}편의 진실이 새 서약문의 첫 장을 받쳐 주었습니다.`);
      lines.push('홀로 선 자리에서도 세 지방은 서로의 손을 맞잡았습니다.');
    } else if (kind === 'hegemony') {
      lines.push(`${raceName}의 혈통이 세운 깃발이 잿빛 심장 앞에 높이 섰습니다. 한 혈통의 패권 아래 세 지방은 고개를 숙였고, 500년의 오해는 승자의 기록으로 다시 쓰였습니다.`);
      if (legacyDone.length) lines.push('옛 유산의 진실은 승자의 서고에 잠들었고, 다른 두 지방의 노래는 조용히 낮아졌습니다.');
    } else if (kind === 'seal') {
      lines.push('당신은 홀로 잿빛 심장에 은빛 고리를 새겼습니다. 고독한 봉인 수호의 이름은 아무도 기억하지 못하지만, 봉인은 다시 깊은 잠에 들었습니다.');
      if (legacyDone.length) lines.push(`옛 유산 ${legacyDone.length}편이 밝혀 준 진실은 봉인의 문장과 함께 잿빛 심장에 묻혔습니다.`);
      lines.push('홀로 걷는 길의 끝에서도 당신의 그림자는 길게 남았습니다.');
    } else if (kind === 'oath') {
      lines.push('세 지방의 사절이 용화염 문 앞에서 500년 만의 서약을 맺었습니다. 다만 오래된 응어리까지 모두 녹아내린 것은 아니어서, 서약의 문장 곳곳에 조심스러운 물음표가 남았습니다.');
      if (legacyDone.length) lines.push(`옛 유산 ${legacyDone.length}편의 진실이 서약문의 각주로 남아, 다음 세대가 다시 읽을 몫이 되었습니다.`);
    } else if (kind === 'echad') {
      lines.push('옛 유산의 진실을 이어받은 당신은 다음 천 년의 에하드로서 잿빛 심장과 신들의 무덤을 지켜보는 감시자가 되었습니다. 에하드의 계승은 끊기지 않았습니다.');
    } else if (kind === 'dark') {
      lines.push('검은 문의 유혹을 꺾어 낸 당신은 상처 입은 세계를 다시 일으켰습니다. 다만 잿빛 심장은 아직 고동치고 있어, 봉인의 의문은 다음 여정의 몫으로 남았습니다.');
      if (legacyDone.length) lines.push(`옛 유산 ${legacyDone.length}편의 진실이 상처 입은 마을을 다시 일으키는 씨앗이 되었습니다.`);
    }
    const sealTotal = c.chronicle.length;
    if (sealTotal && kind !== 'dark')
      lines.push(`연대기에는 붉은 봉랍 ${sealTotal}개가 찍혀 있습니다 — 그중 성소의 봉인 ${seals.sanctuary + seals.dragon}개, 옛 유산 ${seals.legacy}개.`);
    return lines;
  }
  function endingLabel(kind) {
    const labels = window.ENDING_LABELS || ENDING_LABELS || {};
    return labels[kind] || ENDINGS[kind]?.label || '';
  }

  /* ---------- 연대기 UI ---------- */
  function chronicleEntryNode(e, index) {
    const sealDef = SEALS[e.seal] || SEALS.oath;
    const li = document.createElement('li');
    li.className = 'chronicle-entry';
    li.dataset.seal = e.seal;
    const seal = document.createElement('span');
    seal.className = 'chronicle-seal';
    seal.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.setAttribute('src', 'assets/ui/wax_seal_burgundy.png');
    img.alt = '';
    img.setAttribute('draggable', 'false');
    seal.append(img);
    const mark = document.createElement('i');
    mark.className = 'chronicle-seal-mark';
    mark.textContent = sealDef.mark;
    seal.append(mark);
    const copy = document.createElement('div');
    copy.className = 'chronicle-copy';
    const date = document.createElement('small');
    date.className = 'chronicle-date';
    date.textContent = `${index != null ? `제${index + 1}장` : '기록'}${e.place ? ` · ${e.place}` : ''}`;
    const title = document.createElement('strong');
    title.className = 'chronicle-title';
    title.textContent = e.title || '이름 없는 기록';
    const choice = document.createElement('span');
    choice.className = 'chronicle-choice';
    choice.textContent = e.choice || '';
    const sealName = document.createElement('em');
    sealName.className = 'chronicle-seal-name';
    sealName.textContent = `봉랍 · ${sealDef.name}`;
    copy.append(date, title, choice, sealName);
    li.append(seal, copy);
    return li;
  }
  /* ---------- 0.5.32 — 큰 한 페이지 + 장 넘김(◀ 이전 장 / 다음 장 ▶) 뷰어 ----------
   * 가운데 접힘선 없는 한 장짜리 양피지(parchment_sheet_spread)에 한 장씩 크게 담고,
   * 페이지 높이를 실제로 재어(측정 불가 환경·높이 0이면 한 장에 모두) 블록을 장으로 나눈다. */
  let pageReaderCleanup = [];
  function clearPageReaders() {
    pageReaderCleanup.forEach(fn => {
      try {
        fn();
      } catch (error) {
        /* 정리 실패는 무시 */
      }
    });
    pageReaderCleanup = [];
  }
  function paginateBlocks(blocks, pageEl) {
    const cs = typeof getComputedStyle === 'function' ? getComputedStyle(pageEl) : null;
    const px = v => (v && v !== 'auto' ? parseFloat(v) || 0 : 0);
    const padX = cs ? px(cs.paddingLeft) + px(cs.paddingRight) : 0;
    const padY = cs ? px(cs.paddingTop) + px(cs.paddingBottom) : 0;
    const w = (pageEl.clientWidth || 0) - padX;
    const h = (pageEl.clientHeight || 0) - padY;
    if (!(w > 80) || !(h > 60)) return [blocks.slice()];
    const probe = document.createElement('div');
    probe.className = 'page-reader-probe';
    probe.style.cssText = `position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none;width:${w}px;`;
    pageEl.append(probe);
    const pages = [];
    let cur = [],
      used = 0;
    const gap = 6;
    for (const b of blocks) {
      const clone = b.cloneNode(true);
      probe.append(clone);
      const bh = clone.getBoundingClientRect().height || 0;
      clone.remove();
      if (cur.length && used + bh + gap > h - 6) {
        pages.push(cur);
        cur = [];
        used = 0;
      }
      cur.push(b);
      used += bh + gap;
    }
    if (cur.length) pages.push(cur);
    probe.remove();
    /* 장 머리말만 페이지 끝에 홀로 남으면 다음 장 첫머리로 넘긴다. */
    for (let i = 0; i < pages.length - 1; i++) {
      while (pages[i].length > 1) {
        const last = pages[i][pages[i].length - 1];
        if (last.classList && (last.classList.contains('page-reader-chapter') || last.classList.contains('chronicle-heading'))) {
          pages[i].pop();
          pages[i + 1].unshift(last);
        } else break;
      }
    }
    return pages.length ? pages : [blocks.slice()];
  }
  function buildPageReader(host, { blocks = [], heading = '', emptyText = '', mode = 'quest' } = {}) {
    host.replaceChildren();
    if (!blocks.length) {
      const spread = document.createElement('div');
      spread.className = 'chronicle-spread';
      spread.setAttribute('aria-hidden', 'true');
      host.append(spread);
      const empty = document.createElement('p');
      empty.className = 'chronicle-empty';
      empty.textContent = emptyText || '아직 기록이 없습니다.';
      host.append(empty);
      return null;
    }
    const reader = document.createElement('div');
    reader.className = `page-reader page-reader-${mode}`;
    if (heading) {
      const h = document.createElement('h3');
      h.className = 'page-reader-heading chronicle-heading';
      h.textContent = heading;
      reader.append(h);
    }
    const spread = document.createElement('div');
    spread.className = 'chronicle-spread';
    spread.setAttribute('aria-hidden', 'true');
    reader.append(spread);
    const page = document.createElement('div');
    page.className = 'page-reader-page';
    page.tabIndex = 0;
    reader.append(page);
    const nav = document.createElement('div');
    nav.className = 'page-reader-nav';
    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'page-reader-btn page-reader-prev';
    prev.textContent = '◀ 이전 장';
    const ind = document.createElement('span');
    ind.className = 'page-reader-indicator';
    ind.setAttribute('aria-live', 'polite');
    ind.textContent = '1 / 1';
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'page-reader-btn page-reader-next';
    next.textContent = '다음 장 ▶';
    nav.append(prev, ind, next);
    reader.append(nav);
    host.append(reader);

    let pageList = null,
      idx = 0;
    function renderPage() {
      pageList = paginateBlocks(blocks, page);
      if (idx > pageList.length - 1) idx = pageList.length - 1;
      if (idx < 0) idx = 0;
      const pageBlock = pageList[idx];
      page.replaceChildren();
      if (mode === 'ending') {
        /* 결말: 봉랍 기록은 한 권(.ending-chronicle > .chronicle-list) 안에 담고, 후일담 글은 그대로 페이지에 얹는다. */
        let ol = null;
        for (const b of pageBlock) {
          if (b.classList && b.classList.contains('chronicle-entry')) {
            if (!ol) {
              const sec = document.createElement('section');
              sec.className = 'chronicle-book ending-chronicle';
              ol = document.createElement('ol');
              ol.className = 'chronicle-list';
              sec.append(ol);
              page.append(sec);
            }
            ol.append(b);
          } else {
            ol = null;
            page.append(b);
          }
        }
      } else {
        const ol = document.createElement('ol');
        ol.className = 'chronicle-list';
        for (const b of pageBlock) ol.append(b);
        page.append(ol);
      }
      ind.textContent = `${idx + 1} / ${pageList.length}`;
      prev.disabled = idx === 0;
      next.disabled = idx >= pageList.length - 1;
      page.scrollTop = 0;
    }
    prev.addEventListener('click', () => {
      if (idx > 0) {
        idx -= 1;
        renderPage();
      }
    });
    next.addEventListener('click', () => {
      if (pageList && idx < pageList.length - 1) {
        idx += 1;
        renderPage();
      }
    });
    renderPage();
    let resizeTimer = null;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(renderPage, 140);
    };
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('resize', onResize);
      pageReaderCleanup.push(() => window.removeEventListener('resize', onResize));
      pageReaderCleanup.push(() => clearTimeout(resizeTimer));
    }
    return reader;
  }
  function renderChronicle(host) {
    if (!host) return;
    clearPageReaders();
    const c = camp();
    const blocks = (c?.chronicle || []).map((e, i) => chronicleEntryNode(e, i));
    buildPageReader(host, {
      blocks,
      mode: 'quest',
      emptyText: '아직 붉은 봉랍이 찍힐 만한 일이 없습니다. 첫 길을 나서고 성소와 유산을 지나면 이 책에 한 장씩 쌓입니다.'
    });
  }
  function appendEndingBook(host) {
    if (!host) return;
    const c = camp();
    const sec = document.createElement('section');
    sec.className = 'chronicle-book ending-chronicle';
    const heading = document.createElement('h3');
    heading.className = 'chronicle-heading';
    heading.textContent = '나의 연대기 — 붉은 봉랍의 기록';
    const spread = document.createElement('div');
    spread.className = 'chronicle-spread';
    spread.setAttribute('aria-hidden', 'true');
    sec.append(heading, spread);
    const list = document.createElement('ol');
    list.className = 'chronicle-list';
    (c.chronicle || []).forEach((e, i) => list.append(chronicleEntryNode(e, i)));
    if (!c.chronicle.length) {
      const empty = document.createElement('p');
      empty.className = 'chronicle-empty';
      empty.textContent = '남은 봉랍이 없습니다.';
      sec.append(empty);
    } else sec.append(list);
    host.append(sec);
  }
  /* 결말 화면: 지금까지 쌓인 후일담 글과 붉은 봉랍 연대기를 한 페이지씩 넘겨 보는 뷰어로 바꾼다. */
  function mountEndingReader(host) {
    if (!host) return;
    clearPageReaders();
    const blocks = [];
    for (const node of Array.from(host.children)) {
      if (node.classList && node.classList.contains('ending-chronicle')) {
        const heading = node.querySelector('.chronicle-heading');
        if (heading) {
          const title = document.createElement('h3');
          title.className = 'page-reader-chapter chronicle-heading';
          title.textContent = heading.textContent;
          blocks.push(title);
        }
        node.querySelectorAll('.chronicle-entry').forEach(li => blocks.push(li));
        if (node.querySelector('.chronicle-empty')) {
          const empty = document.createElement('p');
          empty.className = 'chronicle-empty';
          empty.textContent = '남은 봉랍이 없습니다.';
          blocks.push(empty);
        }
      } else {
        blocks.push(node);
      }
    }
    buildPageReader(host, { blocks, mode: 'ending' });
  }
  window.CROWN_LEGACY = {
    SEALS,
    LEGACY_QUESTS,
    LEGACY_ORDER,
    ENDINGS,
    ENDING_IDS,
    ensure,
    record,
    sealCounts,
    recordOath,
    recordSanctuary,
    recordEnding(kind) {
      return record('ending', {
        title: `결말 · ${endingLabel(kind) || kind}`,
        choice: ENDINGS[kind]?.short || '여정의 마지막 장을 넘겼다',
        place: '새 연대기의 첫 장'
      });
    },
    recordLegacy: (id, outcome) =>
      record('legacy', {
        title: LEGACY_QUESTS[id]?.title || '옛 유산',
        choice: outcome || '유산의 진실을 읽었다',
        place: LEGACY_QUESTS[id]?.place || game.location
      }),
    offerTown,
    offerInn,
    offerTavern,
    showLegacyQuest,
    showInnRumor,
    doGearCare,
    gearCareFee,
    gearCareTurnStart,
    onCombatWin,
    telegraphEligible,
    buildTelegraph,
    rollTelegraph,
    standingFor,
    resolveEnding,
    liveEndingState,
    resolveEndingFor,
    buildEndingChoices,
    endingEpilogue,
    endingHint,
    endingLabel,
    renderChronicle,
    appendEndingBook,
    mountEndingReader,
    nextFieldHints
  };
})();
