/* ===== 0.5.31 — 연대기(붉은 봉랍) · 동행 인연/용병 · 적 행동 전조 · 옛 유산 퀘스트 · 여관 손질/소문 · 다중 결말 =====
 * game.js · world-content.js · campaign.js · story-events.js 뒤에 불려, 그 파일들이 내주는 훅과
 * 전역(game · DATA · log · render · roll · addItem …)만 써서 확장한다.
 * 저장은 game.campaign 아래(c.chronicle · c.companion · c.legacyQuests · c.gearCare …)에 쌓이며,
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
    bond: { name: '동행의 인연', mark: '❖' },
    legacy: { name: '옛 유산의 진실', mark: '◈' },
    farewell: { name: '작별', mark: '✧' },
    ending: { name: '마지막 장', mark: '✶' }
  };
  const SEAL_ORDER = ['oath', 'sanctuary', 'dragon', 'slay', 'bond', 'legacy', 'farewell', 'ending'];

  /* ---------- 동행 인연 3명 + 용병 4종 ---------- */
  const ROLE_LINES = {
    shield: '전투에서 방패를 나란히 세워 공격을 나눠 받아 냅니다. 방어 자세를 취하면 큰 타격도 함께 흘려냅니다.',
    archer: '전투에서 뒤에서 활시위를 놓아 협공합니다. 신뢰가 깊을수록 화살이 자주, 깊이 꽂힙니다.',
    berserker: '전투에서 무거운 무기로 협공합니다. 적의 기세가 꺾이면 한 방이 더 무겁게 떨어집니다.',
    herbalist: '전투 턴마다 약초를 지어 상처를 덮어 주어 생명력과 마력을 되찾아 줍니다.'
  };
  const ROLE_SHORT = { shield: '방어 보조', archer: '협공', berserker: '협공', herbalist: '치유' };

  const COMPANIONS = [
    /* --- 스토리로 합류하는 지방별 동행 인연 3명 --- */
    {
      id: 'serian', name: '세리안', title: '초안여울의 방패지기', role: 'shield', kingdom: 'river',
      kind: 'bond', hubIndex: 1, startTrust: 55, hook: '초안여울 여울가에서 뱃길을 지키던 방패지기',
      intro:
        '초안여울의 여울가, 낡은 나룻배 밧줄을 감던 방패지기 세리안이 고개를 듭니다. “강물나루에서 나루를 지켰다는 말은 들었습니다. 요즘 이 길목에는 괴물이 너무 많아요. 제 방패가 짐이 되지 않는다면, 왕도까지 함께 강을 따라가겠습니다.”',
      crossLine:
        '강 지방 사람인 세리안에게 다른 혈통의 당신은 낯선 길손입니다. 그래도 그는 먼저 방패를 내밀며 말합니다. “혈통이 무엇이든, 이 길에서 곁을 지키는 데는 이유가 필요 없습니다.”',
      attitude: {
        high: '세리안은 말보다 방패로 먼저 앞장섭니다. 당신이 뒤처지면 반드시 걸음을 멈추고 기다립니다.',
        mid: '세리안은 한 걸음 뒤에서 묵묵히 강가의 소리를 살핍니다. 함께 걷는 걸음이 제법 익었습니다.',
        low: '세리안은 대답이 짧아졌습니다. 방패를 손질하는 손이 가끔 멈춥니다.',
        drift: '세리안은 요즘 밤마다 강 건너를 오래 바라봅니다. 함께 걷는 걸음이 서로 어긋나기 시작했습니다.'
      },
      talks: [
        { label: '강 지방의 옛 노래를 청한다', sub: '뱃사공의 노래를 한 소절 나눈다', delta: 7,
          reply: '세리안은 낮게 강가의 노래를 부릅니다. “나루의 사람들은 강을 건너는 자를 절대 먼저 보내지 않았지요.” 노래 끝에 그는 당신을 조금 더 오래 바라봅니다.' },
        { label: '오늘 걸어온 길을 함께 되짚는다', sub: '서로의 발자국 이야기를 나눈다', delta: 5,
          reply: '세리안은 오늘 지나온 길목마다 괴물의 버릇을 하나씩 짚어 줍니다. 다음에는 그가 말하지 않아도 당신이 먼저 알아볼 수 있을 것 같습니다.' },
        { label: '혼자 걷는 편이 편하다고 말한다', sub: '거리를 두겠다는 말은 그를 조용히 굳게 만든다', delta: -6,
          reply: '세리안은 잠시 입을 다물더니 방패를 고쳐 잡습니다. “……그렇다면 제가 너무 앞서 걸었군요.” 그 뒤로 그는 한 걸음 더 뒤에서 걷습니다.' }
      ],
      farewell:
        '세리안은 마을 어귀에서 방패를 내려놓고 담담히 말합니다. “강물은 원래 제자리로 돌아가게 되어 있습니다. 그동안 고마웠습니다. 이제는 저를 기다리는 나루로 돌아가겠습니다.” 그는 뒤도 돌아보지 않고 강가로 걸어갑니다.'
    },
    {
      id: 'arlen', name: '아를렌', title: '은잎숲의 잠복꾼', role: 'archer', kingdom: 'leaf',
      kind: 'bond', hubIndex: 4, startTrust: 55, hook: '은잎숲 잎 그늘 아래에서 활을 손보던 사냥꾼',
      intro:
        '은잎숲의 잎 그늘 아래에서 사냥꾼 아를렌이 활을 내립니다. “숲의 노래가 오늘 낯선 발소리를 따라가랍니다. 강 지방에서 온 길손, 당신이지요? 숲길은 혼자 걷기엔 위험합니다. 제 활이 길을 열어 드리지요.”',
      crossLine:
        '은잎의 요정 아를렌에게 당신의 혈통은 오래된 노래 속 낯선 얼굴입니다. 그녀는 활을 매만지며 웃습니다. “500년 전 노래는 노래일 뿐이에요. 지금 이 길을 함께 걷는 건 우리 둘이니까요.”',
      attitude: {
        high: '아를렌은 나뭇가지 위에 올랐다가 내려와, 당신의 어깨 높이에 맞춰 걸음을 고릅니다. 숲이 그녀의 웃음소리를 흉내 냅니다.',
        mid: '아를렌은 잎사귀 소리를 읽으며 앞장섭니다. 함께 걷는 사이가 제법 숲의 리듬에 맞습니다.',
        low: '아를렌은 활시위를 만지작거리며 먼 곳만 봅니다. 숲의 노래가 그녀를 조용히 부르고 있습니다.',
        drift: '아를렌은 가끔 발걸음을 멈추고 숲 쪽으로 귀를 기울입니다. 그녀의 활이 당신이 아닌 다른 길을 향하고 있습니다.'
      },
      talks: [
        { label: '숲의 노래 한 구절을 청한다', sub: '잃어버린 뿌리의 노래를 조용히 듣는다', delta: 7,
          reply: '아를렌은 잎끝처럼 떨리는 목소리로 노래를 부릅니다. “뿌리는 기억하고, 잎은 잊지 않는다.” 그녀는 노래가 끝나자 당신의 손목 고리를 힐끗 봅니다.' },
        { label: '활을 어떻게 다루는지 묻는다', sub: '사냥꾼의 손놀림을 배워 본다', delta: 5,
          reply: '아를렌은 시위를 당기는 손가락에 힘을 빼는 법을 가르쳐 줍니다. “숲에서는 급한 손이 먼저 화살을 놓치게 되지요.”' },
        { label: '숲의 일은 숲에 맡기라고 말한다', sub: '거리를 두겠다는 말에 그녀의 눈빛이 식는다', delta: -6,
          reply: '아를렌은 활시위를 놓고 당신을 잠시 바라봅니다. “……숲은 제게 당신을 맡기라고 했는데요.” 그녀의 발걸음이 반 걸음 멀어집니다.' }
      ],
      farewell:
        '아를렌은 큰 나무 그림자 아래에서 활을 등에 메고 말합니다. “숲이 다시 저를 부르네요. 잎은 떨어질 때가 되면 알아서 떨어지는 법이지요. 당신의 길에 그늘이 지지 않기를.” 그녀는 잎사귀 사이로 스르륵 사라집니다.'
    },
    {
      id: 'ragni', name: '라그니', title: '돌심장의 망치장이', role: 'berserker', kingdom: 'stone',
      kind: 'bond', hubIndex: 10, startTrust: 55, hook: '돌심장 성도 화덕 곁에서 망치를 들고 있던 장인',
      intro:
        '돌심장 성도의 화덕 곁, 장인 라그니가 그을린 앞치마를 벗으며 말합니다. “화덕은 불을 지키고, 망치는 약속을 지킨다더군. 성소의 룬은 내가 다시 새겨 두었으니, 이제 이 망치로 당신의 길을 함께 두드려 보지요.”',
      crossLine:
        '돌숨의 드워프 라그니에게 다른 혈통의 당신은 500년 전 맹세 속의 얼굴입니다. 그는 망치 자루를 톡톡 두드리며 말합니다. “맹세는 읽는 자마다 다르다지만, 같이 불을 지켜 본 자는 다르지. 가세.”',
      attitude: {
        high: '라그니는 묵직한 걸음으로 나란히 섭니다. 불을 지켜 본 자끼리 나누는 짧은 농담이 오갑니다.',
        mid: '라그니는 망치를 어깨에 걸고 한 걸음씩 땅을 울리며 걷습니다. 함께 걷는 걸음이 제법 무게가 실렸습니다.',
        low: '라그니는 대답 대신 망치 자루만 만지작거립니다. 화덕에 두고 온 불이 생각나는 눈빛입니다.',
        drift: '라그니는 가끔 고개를 돌려 돌심장 성도 쪽 하늘을 봅니다. 화덕의 불이 식기 전에 돌아가야 한다는 듯이.'
      },
      talks: [
        { label: '화덕의 옛 이야기를 청한다', sub: '불 앞에서 나누던 드워프의 이야기를 듣는다', delta: 7,
          reply: '라그니는 망치로 모루를 한 번 톡 치고 웃습니다. “쇠는 차게 식어도 다시 불에 넣으면 뜨거워진다. 사람도 그렇지요.” 그가 당신의 빈 잔을 채워 줍니다.' },
        { label: '무기 손질을 부탁한다', sub: '그의 손끝에서 쇠가 다시 살아난다', delta: 5,
          reply: '라그니는 낡은 날을 몇 번 두드리더니 금세 예리하게 고쳐 놓습니다. “도끼든 검든, 손이 정성을 알면 쇠도 대답하는 법이오.”' },
        { label: '시간이 없다며 재촉한다', sub: '서두르는 말에 그의 미간이 굳는다', delta: -6,
          reply: '라그니는 망치를 천천히 내려놓습니다. “서두르면 쇠가 부러지고, 사람이 상하지요. ……길은 내가 알아서 따르겠소.”' }
      ],
      farewell:
        '라그니는 모루에 망치를 걸어 두고 말합니다. “쇠는 두드릴 때만 뜨거운 법이오. 화덕이 식기 전에 돌아가 봐야겠소. 함께 두드려 준 것, 잊지 않겠소.” 그는 화덕 쪽으로 무겁게 걸어갑니다.'
    },
    /* --- 중반 이후 거점 마을에서 은화로 계약하는 혈통별 용병 4종 --- */
    {
      id: 'orvan', name: '오르반', title: '강 방패병', role: 'shield', kingdom: 'river',
      kind: 'mercenary', hubIndex: 3, startTrust: 40, costBase: 26, hook: '세이룬 왕도 성문 곁 용병 접수처의 방패병',
      intro:
        '세이룬 왕도 성문 곁, 용병 접수처의 오르반이 낡은 방패를 어깨에 걸고 있습니다. “강 지방의 방패병 오르반이오. 왕도의 길은 겉보기보다 험하지요. 은화만 준비되면, 다음 마을까지 당신의 앞을 막아서는 화살은 제가 먼저 받겠소.”',
      crossLine:
        '강 지방의 용병 오르반은 다른 혈통의 고용주를 보며 방패를 한 번 돌려 보입니다. “혈통 값은 받지 않소. 약속한 은화와, 약속한 자리만 지키면 되지.”',
      attitude: {
        high: '오르반은 계약 이상의 것을 지키고 있습니다. 방패가 당신 쪽으로 반 걸음 더 기울어 있습니다.',
        mid: '오르반은 계약대로 한 걸음 뒤에서 방패를 들고 섭니다. 쓸데없는 말은 하지 않습니다.',
        low: '오르반은 계약의 문구를 되씹듯 눈을 가늘게 뜹니다. 은화 이야기가 나올 때마다 대답이 느려집니다.',
        drift: '오르반은 성문 쪽을 자주 돌아봅니다. 이 계약을 다시 계산하고 있는 눈빛입니다.'
      },
      talks: [
        { label: '계약의 조건을 함께 다잡는다', sub: '다음 길목의 몫을 분명히 나눈다', delta: 6,
          reply: '오르반은 고개를 끄덕이며 방패에 새긴 문장을 짚습니다. “약속이 분명할수록 방패도 단단한 법이오.”' },
        { label: '용병 생활의 이야기를 듣는다', sub: '왕도 성문에서 겪은 일을 나눈다', delta: 4,
          reply: '오르반은 성문 앞에서 도적 떼를 막아선 이야기를 담담히 풉니다. “요새는 용병 값이 오르는 게 문제지요. ……당신은 그 값을 치를 만한 고용주요.”' },
        { label: '은화 이야기를 꺼낸다', sub: '값을 깎으려 들면 그의 표정이 굳는다', delta: -5,
          reply: '오르반은 방패를 고쳐 메고 잠깐 입을 다뭅니다. “……값을 깎는 고용주 밑에서는 방패가 얇아지게 되어 있소.”' }
      ],
      farewell:
        '오르반은 방패를 고쳐 메고 담담히 말합니다. “계약은 계약이오. 여기까지가 우리가 약속한 길이라면, 뒤는 제가 알아서 가겠소.” 그는 성문 쪽으로 곧게 걸어갑니다.'
    },
    {
      id: 'isel', name: '이셀', title: '은잎 궁수', role: 'archer', kingdom: 'leaf',
      kind: 'mercenary', hubIndex: 6, startTrust: 40, costBase: 30, hook: '아르실라 사원 외곽의 은잎 궁수',
      intro:
        '아르실라 사원 외곽의 잔디 위에서 이셀이 활시위를 고르고 있습니다. “은잎의 궁수 이셀이에요. 사원의 성소가 아니라면 이런 거친 길은 걷지 않았겠지만……. 은화를 준비하셨다면, 숲길에서 기척을 먼저 살피는 건 제 몫으로 하지요.”',
      crossLine:
        '은잎의 궁수 이셀은 다른 혈통의 고용주를 보며 고개를 갸웃합니다. “숲의 노래는 혈통을 따지지 않아요. 다만 활은 함께 겨눈 적을 따지지요.”',
      attitude: {
        high: '이셀은 나뭇가지 위에서 내려와 웃으며 당신의 옆에 섭니다. 활시위를 느슨하게 내릴 만큼 마음을 놓고 있습니다.',
        mid: '이셀은 반 걸음 앞서 기척을 살핍니다. 계약대로 묵묵히 김을 지키는 궁수입니다.',
        low: '이셀은 활시위를 감았다 풀었다 하며 먼 곳을 봅니다. 숲의 노래가 조용히 그녀를 부르고 있습니다.',
        drift: '이셀은 사원의 종소리가 들릴 때마다 고개를 돌립니다. 계약을 접을지를 재고 있는 눈빛입니다.'
      },
      talks: [
        { label: '숲길의 기척 읽는 법을 묻는다', sub: '바람과 잎사귀 소리의 차이를 배운다', delta: 6,
          reply: '이셀은 두 손가락으로 바람의 방향을 짚어 줍니다. “발소리는 잎이 먼저 알아요. 잎이 멈추면 당신도 멈추세요.”' },
        { label: '사원에서 자란 이야기를 듣는다', sub: '아르실라의 달빛 아래 나던 일을 나눈다', delta: 4,
          reply: '이셀은 달빛 샘물을 길으며 어린 시절을 떠올립니다. “그때는 활보다 나뭇가지 오르기가 먼저였지요.”' },
        { label: '용병 값이 비싸다고 말한다', sub: '값을 흥정하려 들면 그녀의 활이 느슨해진다', delta: -5,
          reply: '이셀은 활시위를 팽팽하게 다시 감습니다. “……화살도 값이 있답니다. 은화만큼만 쏠게요.”' }
      ],
      farewell:
        '이셀은 활을 등에 메고 잎사귀가 흔들리는 쪽을 가리킵니다. “계약은 여기까지네요. 숲의 노래가 부르는 곳으로 돌아가겠습니다. 화살이 빗나가지 않기를.”'
    },
    {
      id: 'dov', name: '도브', title: '돌숨 광전사', role: 'berserker', kingdom: 'stone',
      kind: 'mercenary', hubIndex: 10, startTrust: 40, costBase: 36, hook: '돌심장 성도 대장간 앞의 광전사',
      intro:
        '돌심장 성도 대장간 앞, 도브가 양손 도끼를 어깨에 얹고 서 있습니다. “돌숨의 광전사 도브요. 화덕 앞에서 쇠만 두드리다 지겨웠지. 은화가 좋다면, 광산 아래 괴물들의 숨통부터 끊어 드리지요.”',
      crossLine:
        '돌숨의 광전사 도브는 다른 혈통의 고용주를 보며 양손 도끼를 가볍게 돌립니다. “맹세는 맹세고, 일은 일이오. 전장에서는 등 뒤만 맡기면 되지.”',
      attitude: {
        high: '도브는 양손 도끼를 어깨에 얹고 호탕하게 웃습니다. 등 뒤를 맡겨도 좋을 만큼 든든한 동료입니다.',
        mid: '도브는 묵묵히 무게를 앞에 두고 걷습니다. 계약대로 전장에서만 앞장서는 광전사입니다.',
        low: '도브는 도끼 자루를 톡톡 두드리며 입을 다물고 있습니다. 계약의 값을 다시 재는 눈빛입니다.',
        drift: '도브는 화덕 쪽 불빛을 자주 돌아봅니다. 전장보다 화덕이 그리워진 모양입니다.'
      },
      talks: [
        { label: '광산의 이야기를 청한다', sub: '갱도 깊은 곳에서 겪은 일을 나눈다', delta: 6,
          reply: '도브는 갱도에 갇혔던 밤 이야기를 검은 웃음으로 풉니다. “어둠은 무섭지 않소. 그 안에서 누가 옆에 있느냐가 무섭지.”' },
        { label: '도끼를 한번 들어 본다', sub: '무게를 몸으로 익힌다', delta: 4,
          reply: '도브는 손을 잡아 자세를 고쳐 줍니다. “등으로 들면 무겁고, 허리로 들면 가볍지.”' },
        { label: '싸움만 앞세우지 말라고 타일러 본다', sub: '그의 고집이 오히려 등을 돌립니다', delta: -5,
          reply: '도브는 도끼를 내려놓고 냉정하게 말합니다. “싸움을 앞세우지 않았다면, 이 길에 나를 고용할 이유도 없었겠지요.”' }
      ],
      farewell:
        '도브는 양손 도끼를 등에 걸고 말합니다. “계약은 여기까지요. 화덕 불이 나를 부르니 돌아가 봐야지. 등 뒤를 맡겨 줘서 고마웠소.”'
    },
    {
      id: 'miren', name: '미렌', title: '왕실 약초사', role: 'herbalist', kingdom: 'river',
      kind: 'mercenary', hubIndex: 12, startTrust: 40, costBase: 40, hook: '부빈광산촌 원정대 천막 앞의 왕실 약초사',
      intro:
        '부빈광산촌 원정대 천막 앞, 왕실 약초사 미렌이 말린 약초 꾸러미를 정리하고 있습니다. “왕실 약방이 광산촌까지 내려온 건 처음이라더군요. 광산 아래는 공기가 나빠 상처가 잘 아물지 않아요. 제 약초가 필요하다면, 은화를 준비하시면 함께하겠습니다.”',
      crossLine:
        '왕실 약초사 미렌은 다른 혈통의 고용주를 보며 약초 꾸러미를 하나 더 챙깁니다. “왕실 약방은 혈통을 가리지 않아요. 다만 상처는 빨리 덮어 줄수록 좋지요.”',
      attitude: {
        high: '미렌은 당신의 지친 얼굴만 봐도 약초 한 줌을 먼저 꺼냅니다. 이제는 말을 나누지 않아도 서로의 상태를 압니다.',
        mid: '미렌은 약초 꾸러미를 고쳐 메고 조용히 옆을 지킵니다. 언제 올지 모를 상처에 대비하는 차분한 걸음입니다.',
        low: '미렌은 약초 향에 코를 묻은 채 짧게 대답합니다. 계약의 값을 다시 헤아리는 눈빛입니다.',
        drift: '미렌은 광산 입구 쪽을 자주 봅니다. 약방으로 돌아갈 때가 되지 않았는지 재고 있는 듯합니다.'
      },
      talks: [
        { label: '상처에 좋은 약초를 배운다', sub: '광산의 나쁜 공기에 견디는 법을 묻는다', delta: 6,
          reply: '미렌은 작은 잎을 하나 씹어 보이며 알려 줍니다. “광산에서는 숨을 길게 쉬어야 해요. 화가 나면 더 빨리 숨이 차지요.”' },
        { label: '왕실 약방의 이야기를 듣는다', sub: '왕도 약방에서 배운 비법을 나눈다', delta: 4,
          reply: '미렌은 왕실 약방의 오래된 약첩을 떠올립니다. “약첩 첫 장에는 늘 ‘먼저 물 한 그릇’이라고 적혀 있지요.”' },
        { label: '약초 값을 깎으려 든다', sub: '값을 흥정하려 들면 미렌의 손이 멈춘다', delta: -5,
          reply: '미렌은 약초 꾸러미를 다시 묶으며 말합니다. “약초는 값이 싸지 않아요. 살려 낸 목숨이 더 비싸지요.”' }
      ],
      farewell:
        '미렌은 약초 꾸러미를 고쳐 메고 고개를 숙입니다. “제 약이 닿지 않는 곳까지 가셔야 한다면, 이제는 혼자 힘으로 상처를 덮어야 해요. 부디 다치지 마세요.”'
    }
  ];
  /* 모든 동행에게 역할 설명(roleLine)을 붙인다 — 화면·서사·칩이 같은 문구를 쓴다 */
  for (const d of COMPANIONS) d.roleLine = ROLE_LINES[d.role] || '';
  const COMPANION_BY_ID = Object.fromEntries(COMPANIONS.map(c => [c.id, c]));

  /* ---------- 3개 지방 옛 유산 퀘스트 ---------- */
  const LEGACY_QUESTS = {
    river: {
      id: 'river', kingdom: 'river', routeIndex: 3, stat: 'wisdom', boon: { stat: 'wisdom' },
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
      id: 'leaf', kingdom: 'leaf', routeIndex: 8, stat: 'agility', boon: { stat: 'agility' },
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
      id: 'stone', kingdom: 'stone', routeIndex: 14, stat: 'vitality', boon: { stat: 'vitality' },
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
    bonds: { label: '동행과 걷는 새 길', short: '곁을 지킨 동행과 함께 봉인 너머의 길을 걷는다' },
    dark: { label: '검은 문의 유혹을 꺾은 자', short: '검은 문의 유혹을 꺾었으나 봉인은 남아 있다' }
  };
  const ENDING_IDS = ['harmony', 'oath', 'hegemony', 'seal', 'echad', 'bonds', 'dark'];

  /* ---------- 상태 기본값 ---------- */
  function ensure(c) {
    const camp = c || game?.campaign;
    if (!camp) return camp;
    if (!Array.isArray(camp.chronicle)) camp.chronicle = [];
    if (camp.companion === undefined) camp.companion = null;
    if (!camp.companionOffers || typeof camp.companionOffers !== 'object') camp.companionOffers = {};
    if (!camp.companionTalk || typeof camp.companionTalk !== 'object') camp.companionTalk = {};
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

  /* ---------- 동행(companion) ---------- */
  function trustBand(trust) {
    return trust >= 70 ? 'high' : trust >= 35 ? 'mid' : trust > 15 ? 'low' : 'drift';
  }
  function attitudeLine(comp) {
    const def = COMPANION_BY_ID[comp?.id];
    if (!def) return '';
    return def.attitude[trustBand(comp.trust)] || def.attitude.mid;
  }
  function attitudeShort(comp) {
    const band = trustBand(comp?.trust ?? 0);
    return { high: '든든한 눈빛', mid: '함께 걷는 사이', low: '어색한 침묵', drift: '말수가 줄었다' }[band];
  }
  function trustFactor(comp) {
    return Math.max(0.65, Math.min(1.4, 0.8 + Math.max(0, comp.trust || 0) / 100 * 0.55));
  }
  /* 주인공 혈통의 고향 지방 — game.js의 V43_KINGDOM_BY_RACE와 같은 표(전역 const는 window에 붙지 않아 window 조회가 늘 river를 돌려주던 버그를 고침) */
  const HOME_KINGDOM_BY_RACE = { human: 'river', elf: 'leaf', dwarf: 'stone' };
  function playerHome() {
    return HOME_KINGDOM_BY_RACE[game?.race] || 'river';
  }
  function companionCost(def) {
    const lv = Math.max(1, api.storyLevel(camp()) || 1);
    return Math.max(10, (def.costBase || 26) + lv * 2);
  }
  function adjustTrust(c, delta, reason = '') {
    const comp = c.companion;
    if (!comp || !delta) return null;
    const def = COMPANION_BY_ID[comp.id];
    const before = comp.trust;
    comp.trust = Math.max(0, Math.min(100, before + delta));
    if (comp.trust <= 0 && !comp.zeroAt) comp.zeroAt = c.currentTown?.id || c.lastTown?.id || '';
    let line = '';
    if (before >= 70 && comp.trust < 70) line = `${def.name}의 눈빛이 조금 흔들립니다. 두 사람 사이에 처음으로 어색한 침묵이 흐릅니다.`;
    else if (before > 15 && comp.trust <= 15 && comp.trust > 0) line = `${def.name}의 걸음이 반 발짝 뒤로 물러섭니다. 무슨 말을 해도 대답이 짧아집니다.`;
    else if (before < 70 && comp.trust >= 70) line = `${josa(def.name, '이/가')} 이제 당신을 든든한 동행으로 여깁니다. 곁을 지키는 눈빛이 한결 깊어졌습니다.`;
    if (comp.trust <= 0 && before > 0) line = `${josa(def.name, '은/는')} 더는 말을 잇지 않습니다. 다음 마을에 닿으면 작별을 고하겠다고 마음먹은 듯합니다.`;
    return { before, after: comp.trust, line };
  }
  const TRUST_DELTA = {
    'field-success': 2,
    'field-fail': -1,
    'help-cart': 5,
    'steal-cart': -7,
    'guide-merchant': 2,
    win: 1,
    'defend-telegraph': 3,
    'reckless-telegraph': -2
  };
  function noteCompanionAction(key, c) {
    const cc = ensure(c || api.ensureCampaign());
    if (!cc?.companion) return 0;
    const delta = TRUST_DELTA[key] || 0;
    if (!delta) return 0;
    const res = adjustTrust(cc, delta, key);
    if (res?.line) log(res.line, 'system');
    return delta;
  }
  function setCompanion(def, c, trust) {
    const old = c.companion;
    if (old && old.id !== def.id) {
      const oldDef = COMPANION_BY_ID[old.id];
      log(`${josa(oldDef.name, '은/는')} ${def.name}에게 곁을 내주고 담담히 작별을 고합니다. “제 몫은 여기까지였나 보군요. 부디 이 길을 끝까지 지키소서.”`, 'system');
      record('farewell', { title: `${josa(oldDef.name, '과/와')}의 작별`, choice: '새 동행에게 자리를 내주고 작별했다' });
      c.companionOffers[oldDef.id] = 'dismissed';
    }
    c.companion = { id: def.id, since: c.currentTown?.id || '', trust: trust ?? def.startTrust, zeroAt: '' };
    delete c.companionTalk[c.currentTown?.id];
    log(`${josa(def.name, '이/가')} 이제 당신의 곁에서 함께 걷습니다.`);
    log(`${def.name} — ${def.title} · ${ROLE_SHORT[def.role]}`, 'system');
    record('bond', {
      title: `${josa(def.name, '과/와')}의 인연`,
      choice: def.kind === 'bond' ? `${josa(def.name, '을/를')} 동행으로 받아들였다` : `은화로 계약을 맺어 ${josa(def.name, '을/를')} 용병으로 맞았다`
    });
    c.companionOffers[def.id] = 'joined';
    if (c.currentTown?.id) c.legacyLogs['drift-' + c.currentTown.id] = true;
  }
  function dismissCompanion(c, reason = 'voluntary') {
    const comp = c.companion;
    if (!comp) return;
    const def = COMPANION_BY_ID[comp.id];
    const c_ = camp();
    c.companion = null;
    c.companionOffers[def.id] = 'dismissed';
    log(def.farewell);
    record('farewell', {
      title: `${josa(def.name, '과/와')}의 작별`,
      choice: reason === 'low-trust' ? '신뢰가 바닥나 담담히 작별하고 파티를 해산했다' : '작별을 고하고 동행을 풀었다'
    });
  }

  /* ---------- 마을 화면: 동행 · 합류 · 용병 계약 · 유산 퀘스트 버튼 ---------- */
  function checkCompanionArrival(town, c) {
    const comp = c.companion;
    if (!comp) return;
    const def = COMPANION_BY_ID[comp.id];
    if (comp.trust <= 0 && comp.zeroAt !== town.id) {
      log(def.farewell);
      log(`${josa(def.name, '과/와')}의 동행이 여기서 끝났습니다. 파티가 해산되었습니다.`, 'system');
      c.companionOffers[def.id] = 'dismissed';
      c.companion = null;
      record('farewell', {
        title: `${josa(def.name, '과/와')}의 작별`,
        choice: '신뢰가 바닥나 담담히 작별하고 파티를 해산했다',
        place: town.name
      });
      render();
      return;
    }
    if (comp.trust <= 15 && comp.trust > 0 && !c.legacyLogs['drift-' + town.id]) {
      c.legacyLogs['drift-' + town.id] = true;
      log(def.attitude.drift, 'system');
    }
  }
  function offerTown(town) {
    const c = camp();
    if (!town) return;
    checkCompanionArrival(town, c);
    const comp = c.companion;
    if (comp) {
      const def = COMPANION_BY_ID[comp.id];
      button(`동행 · ${def.name}과 이야기를 나눈다`, `${def.title} — ${attitudeShort(comp)}`, () => showCompanion(town));
    }
    const idx = town.routeIndex ?? -1;
    for (const def of COMPANIONS) {
      if (def.hubIndex !== idx) continue;
      if (comp?.id === def.id) continue;
      if (def.kind === 'bond') {
        if (c.companionOffers[def.id] === 'joined' && comp?.id !== def.id) {
          /* 한 번 합류했던 인연은 작별 뒤에도 다시 곁을 청할 수 있다 */
        }
        button(`✦ 동행의 인연 · ${def.name}`, `${def.title} — ${def.hook}${c.companionOffers[def.id] === 'dismissed' ? ' · 다시 곁을 청한다' : ''}`, () =>
          showBondOffer(def, town)
        );
      } else {
        const cost = companionCost(def);
        button(`용병 계약 · ${def.name} (${def.title})`, `${ROLE_SHORT[def.role]} — 은화 ${cost}닢으로 계약${comp ? ` · ${josa(COMPANION_BY_ID[comp.id].name, '과/와')}는 작별하게 된다` : ''}`, () =>
          showMercenaryContract(def, town)
        );
      }
    }
    for (const key of LEGACY_ORDER) {
      const q = LEGACY_QUESTS[key];
      if (q.routeIndex !== idx || c.legacyQuests[key]) continue;
      button(`◈ 옛 유산 · ${q.title}`, '500년 전 잿빛 재와 통합 왕관의 진실 한 조각 — 이 지방에 남은 이야기', () =>
        showLegacyQuest(q, town)
      );
    }
  }

  function showBondOffer(def, town, note = '') {
    const c = camp();
    game.location = `${town.name} · ${josa(def.name, '과/와')}의 인연`;
    api.clear();
    $('#story-title').textContent = `${def.name} · ${def.title}`;
    $('#location-kicker').textContent = `${town.name} · 동행의 인연`;
    render();
    log(def.intro);
    log(`— ${def.roleLine} ${def.kind === 'bond' ? '혈통이 다른 동행과 함께 걸으면 그 지방의 마음도 조금씩 열립니다.' : ''}`.trim(), 'system');
    if (note) log(note, 'system');
    button(
      `동행으로 받아들인다`,
      c.companion ? `${josa(COMPANION_BY_ID[c.companion.id].name, '과/와')}는 작별하고 ${josa(def.name, '이/가')} 곁을 지킨다` : `${josa(def.name, '이/가')} 함께 걷기 시작한다`,
      () => {
        setCompanion(def, c, def.startTrust);
        render();
        api.showTown();
      }
    );
    button('지금은 혼자 걷겠다', '인연은 이 마을에 그대로 남아 있다 — 다시 찾아와도 좋다', () => api.showTown());
  }

  function showMercenaryContract(def, town, note = '') {
    const c = camp();
    const cost = companionCost(def);
    const canAfford = (game.gold || 0) >= cost;
    game.location = `${town.name} · 용병 계약`;
    api.clear();
    $('#story-title').textContent = `${def.name} · ${def.title}`;
    $('#location-kicker').textContent = `${town.name} · 용병 계약 · 보유 은화 ${game.gold}닢`;
    render();
    log(def.intro);
    log(`계약 조건 — 은화 ${cost}닢, 다음 마을까지 곁을 지키는 방패·활·망치·약초. ${def.roleLine}`, 'system');
    if (def.kingdom !== playerHome())
      log('혈통이 다른 용병과 함께 걸으면 그가 고향으로 둔 지방의 신뢰도 조금씩 함께 쌓입니다.', 'system');
    if (note) log(note, 'system');
    button(
      canAfford ? `은화 ${cost}닢으로 계약을 맺는다` : `은화가 모자라다 — 필요 ${cost}닢`,
      c.companion ? `${josa(COMPANION_BY_ID[c.companion.id].name, '과/와')}는 작별하게 된다` : `${josa(def.name, '이/가')} 곁을 지킨다`,
      () => {
        if ((game.gold || 0) < cost) {
          showMercenaryContract(def, town, '은화가 모자라 계약을 맺지 못했습니다.');
          return;
        }
        game.gold -= cost;
        setCompanion(def, c, def.startTrust);
        render();
        api.showTown();
      },
      { disabled: !canAfford }
    );
    button('다음에 다시 찾아온다', '계약하지 않고 마을로 돌아간다', () => api.showTown());
  }

  function showCompanion(town, note = '') {
    const c = camp();
    const comp = c.companion;
    if (!comp) return api.showTown(note);
    const def = COMPANION_BY_ID[comp.id];
    game.location = `${town.name} · ${josa(def.name, '과/와')}의 시간`;
    api.clear();
    $('#story-title').textContent = `${def.name} · ${def.title}`;
    $('#location-kicker').textContent = `${town.name} · 곁을 걷는 동행`;
    render();
    log(`${josa(def.name, '이/가')} 곁에서 같은 길을 걷는 당신을 바라봅니다.`);
    log(attitudeLine(comp), 'system');
    log(def.roleLine, 'system');
    if (def.kingdom !== playerHome()) log(def.crossLine, 'system');
    if (note) log(note);
    const talked = c.companionTalk[town.id] === comp.id;
    if (talked) {
      log('오늘은 이미 이야기를 나누었습니다. 두 사람은 잠시 같은 자리에 서서 마을의 소리를 듣습니다.', 'system');
    } else {
      const crossBonus = def.kingdom !== playerHome() ? 3 : 0;
      for (const t of def.talks) {
        button(t.label, t.sub, () => {
          const res = adjustTrust(c, t.delta + (t.delta > 0 ? crossBonus : 0), 'talk');
          c.companionTalk[town.id] = comp.id;
          api.clear();
          $('#story-title').textContent = `${josa(def.name, '과/와')}의 이야기`;
          $('#location-kicker').textContent = `${town.name} · 동행`;
          log(t.reply);
          if (res?.line) log(res.line, 'system');
          log(attitudeLine(c.companion || { id: def.id, trust: res?.after ?? 0 }), 'system');
          if ((c.companion?.trust ?? 0) <= 0)
            log('다음 마을에 닿으면 작별을 고해야 할 것 같습니다.', 'system');
          render();
          button('마을로 돌아간다', '여관·상점·광장으로', () => api.showTown());
        });
      }
    }
    button('마을로 돌아간다', '여관·상점·광장으로', () => api.showTown());
    button('작별을 고하고 동행을 푼다', '혼자 걷기로 한다 — 인연은 연대기에 붉은 봉랍으로 남는다', () => {
      dismissCompanion(c, 'voluntary');
      render();
      api.showTown('작별의 인사를 나누고 혼자 걷게 되었습니다.');
    });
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
          button('마을로 돌아간다', '여관·상점·광장으로', () => api.showTown());
        }
      );
    });
    button('다음에 다시 찾아온다', '마을로 돌아간다', () => api.showTown());
  }

  /* ---------- 여관: 소문 듣기 · 장비 손질 ---------- */
  function nextFieldHints(c) {
    const idx = c.currentTown?.routeIndex ?? 0;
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
    const innkeeper = api.npcFor(town, 0);
    const hints = nextFieldHints(c);
    const spo = api.townSpecialFor(town);
    const level = Math.max(1, api.storyLevel(c) || 1);
    game.location = `${town.name} · 은촛불 여관`;
    api.clear();
    $('#story-title').textContent = '여관의 소문';
    $('#location-kicker').textContent = `${town.name} · 은촛불 여관 · 길손들의 수다`;
    render();
    log(`여관 주인 ${josa(innkeeper, '이/가')} 난롯가 자리를 가리키며 말합니다. “길 떠나기 전에 귀를 기울이시오. 난롯가의 소문은 값이 없지만, 목숨은 지켜 주지요.”`);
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
      log(`이 구간에서만 나는 ${spo.localMat.name}: ${spo.localMat.description} 특화 시설에서 ${josa(spo.specialty.name, '을/를')} 빚거나 단련할 수 있습니다.`, 'system');
    }
    log(`난롯가의 길손들이 다음 구간에 대해 수군거립니다 — ${roamHint(level)}`, 'system');
    c.innRumor = { townId: town.id, at: game.location || town.name };
    render();
    button('여관으로 돌아간다', '숙박 · 장비 손질', () => api.showInn(town));
  }
  function roamHint(level) {
    if (level <= 6) return '변경지의 괴물들은 아직 날래지만, 방어 자세만 취하면 큰 타격은 흘려낼 수 있다더군요.';
    if (level <= 12) return '숲과 늪의 강적들은 크게 웅크리기 전에 반드시 기척을 보입니다. 그 한 수만 방어로 받아 내면 쉽지요.';
    if (level <= 20) return '왕릉과 성소의 정예는 한 번씩 크게 숨을 들이마십니다. 그때는 방어가 답이오. 돌진하면 정통으로 맞습니다.';
    return '화산 너머의 우두머리들은 불꽃을 품고 목구멍을 울립니다. 전조가 보이면 방어로 흘려내고, 틈이 열리면 단숨에 밀어붙이시오.';
  }
  function gearCareFee(level) {
    return Math.max(2, 3 + Math.floor((Number(level) || 1) / 4));
  }
  function offerInn(town) {
    const c = camp();
    const level = Math.max(1, api.storyLevel(c) || 1);
    button('길손들의 소문 듣기', '다음 두 길목의 괴물 기질과 이 마을 특산품·한정 재료의 힌트를 듣는다', () => showInnRumor(town));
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
    if (nextTurn < 3 || nextTurn % 3 !== 0) return null;
    return buildTelegraph(c, nextTurn);
  }

  /* ---------- 전투 동행 보조 ---------- */
  function companionTurnHeal(c) {
    const cc = game?.campaign;
    const comp = cc?.companion;
    if (!comp || comp.trust <= 0 || !c) return null;
    const def = COMPANION_BY_ID[comp.id];
    if (!def || def.role !== 'herbalist') return null;
    if (game.hp >= game.maxHp && game.mp >= game.maxMp) return null;
    const f = trustFactor(comp);
    if (Math.random() > Math.min(0.65, 0.34 * f)) return null;
    const hp = Math.min(game.maxHp - game.hp, Math.max(1, Math.ceil(game.maxHp * 0.07 * f)));
    const mp = Math.min(game.maxMp - game.mp, Math.max(0, Math.ceil(game.maxMp * 0.05 * f)));
    if (hp <= 0) return null;
    game.hp += hp;
    if (mp) game.mp += mp;
    return {
      hp,
      mp,
      line: `${josa(def.name, '이/가')} 약초를 씹어 상처에 붙여 줍니다 — 생명력 ${hp}${mp ? ` · 마력 ${mp}` : ''}를 되찾습니다.`
    };
  }
  function companionGuard(c, ctx = {}) {
    const cc = game?.campaign;
    const comp = cc?.companion;
    if (!comp || comp.trust <= 0 || !c) return null;
    const def = COMPANION_BY_ID[comp.id];
    if (!def || def.role !== 'shield') return null;
    const f = trustFactor(comp);
    if (ctx.action === 'defend') {
      return {
        mult: Math.max(0.55, 1 - 0.22 * f),
        line: `${josa(def.name, '이/가')} 방패를 나란히 세워 공격의 무게를 나눠 받아 냅니다.`
      };
    }
    if (Math.random() < Math.min(0.55, 0.24 * f)) {
      return {
        mult: Math.max(0.65, 1 - 0.18 * f),
        line: `${josa(def.name, '이/가')} 방패로 옆을 가려 주어 충격이 덜합니다.`
      };
    }
    return null;
  }
  function companionAttackAssist(c, ctx = {}) {
    const cc = game?.campaign;
    const comp = cc?.companion;
    if (!comp || comp.trust <= 0 || !c) return null;
    const def = COMPANION_BY_ID[comp.id];
    if (!def || (def.role !== 'archer' && def.role !== 'berserker')) return null;
    const f = trustFactor(comp);
    const ratio = c.maxHp > 0 ? c.hp / c.maxHp : 1;
    const chance =
      def.role === 'archer' ? 0.3 * f + (ctx.didHit ? 0.12 : 0.04) : 0.27 * f + (ratio < 0.5 ? 0.16 : 0);
    if (Math.random() > Math.min(0.75, chance)) return null;
    const atk = (typeof derivedStats === 'function' ? derivedStats().attack : 5) || 5;
    const dmg = Math.max(1, Math.round(atk * (def.role === 'archer' ? 0.5 : 0.68) * f));
    if (typeof applyCombatDamage === 'function') applyCombatDamage(dmg);
    else c.hp = Math.max(0, c.hp - dmg);
    const line =
      def.role === 'archer'
        ? `${josa(def.name, '이/가')} 뒤에서 활시위를 놓아 ${c.name}에게 ${dmg} 피해를 더합니다.`
        : `${josa(def.name, '이/가')} 내리친 망치가 ${c.name}의 옆을 찢어 ${dmg} 피해를 더합니다.`;
    return { damage: dmg, line };
  }
  function companionAfterTurn(c, ctx = {}) {
    const cc = game?.campaign;
    if (!cc?.companion) return null;
    if (ctx.telegraph && ctx.action === 'defend') return noteCompanionAction('defend-telegraph', cc);
    if (ctx.telegraph && ctx.tookHeavy) return noteCompanionAction('reckless-telegraph', cc);
    return null;
  }
  function companionChip() {
    const comp = game?.campaign?.companion;
    if (!comp) return null;
    const def = COMPANION_BY_ID[comp.id];
    if (!def) return null;
    const chip = document.createElement('span');
    chip.className = 'status-chip companion-chip';
    chip.textContent = `❖ ${def.name} · ${ROLE_SHORT[def.role]}`;
    chip.title = def.roleLine;
    chip.dataset.companion = def.id;
    return chip;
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
    if (c.companion) noteCompanionAction('win', c);
  }

  /* ---------- 지방 신뢰 연동 ---------- */
  function standingFor(id, c) {
    const cc = ensure(c || game?.campaign);
    let score = 0;
    const basis = [];
    const comp = cc?.companion;
    if (comp) {
      const def = COMPANION_BY_ID[comp.id];
      if (def && def.kingdom === id) {
        if (comp.trust >= 40) {
          score += 6;
          basis.push('동행의 인연');
        }
        if (def.kingdom !== playerHome() && comp.trust >= 50) {
          score += 4;
          basis.push('다른 혈통과의 유대');
        }
      }
    }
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
    const comp = state.companion || null;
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
    if (choice === 'bond') return comp && Number(comp.trust) >= 60 ? 'bonds' : 'oath';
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
      seals,
      companion: c.companion ? { id: c.companion.id, kind: COMPANION_BY_ID[c.companion.id]?.kind || 'bond', trust: c.companion.trust } : null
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
    if (kind === 'bonds')
      return s.companion ? `${josa(COMPANION_BY_ID[s.companion.id]?.name || '동행', '과/와')}의 신뢰가 깊을 때 함께 걷는 길이 열립니다` : '곁에 동행이 있을 때 열리는 길입니다';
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
      sub: `고독한 봉인 수호 — 홀로 봉인을 다시 잠재운다${c.companion ? ` · ${COMPANION_BY_ID[c.companion.id].name}의 곁을 뒤로한다` : ''}`,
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
    if (c.companion) {
      const def = COMPANION_BY_ID[c.companion.id];
      const bondKind = resolveEndingFor('bond');
      out.push({
        key: 'bond',
        label: `동행과 새 길을 걷는다 · ${josa(def.name, '과/와')} 함께`,
        sub: bondKind === 'bonds' ? `동행과 걷는 새 길 — ${def.name}의 신뢰가 길을 밝힌다` : `동행과 걷는 새 길 — ${endingHint('bonds')}`,
        kind: bondKind
      });
    }
    return out;
  }

  /* ---------- 결말 후일담(상태 반영) ---------- */
  function endingEpilogue(kind) {
    const c = camp();
    const race = game.race || 'human';
    const raceName = DATA.races[race]?.name || '인간';
    const comp = c.companion ? COMPANION_BY_ID[c.companion.id] : null;
    const legacyDone = LEGACY_ORDER.filter(k => c.legacyQuests?.[k]);
    const seals = sealCounts(c);
    const lines = [];
    if (kind === 'harmony') {
      lines.push('세 지방의 신뢰가 하나로 모여, 강·은잎·돌숨의 사절이 잿빛 심장 앞에서 같은 붉은 봉랍을 찍었습니다. 혈통의 화해는 오해를 지워 낸 자들만이 열 수 있는 문이었습니다.');
      if (legacyDone.length >= 3)
        lines.push('세 편의 옛 유산이 밝혀 낸 진실 — 500년 전 ‘붉은 밤’의 오해를 만든 것은 세 지방이 아니라 마족의 거울이었다 — 이 새 서약문의 첫 장에 적혔습니다.');
      else lines.push(`옛 유산 ${legacyDone.length}편의 진실이 새 서약문의 첫 장을 받쳐 주었습니다.`);
      if (comp) lines.push(`곁을 지킨 ${josa(comp.name, '은/는')} 혈통의 화해를 맺은 첫 회의에 증인으로 섰습니다.`);
      else lines.push('홀로 선 자리에서도 세 지방은 서로의 손을 맞잡았습니다.');
    } else if (kind === 'hegemony') {
      lines.push(`${raceName}의 혈통이 세운 깃발이 잿빛 심장 앞에 높이 섰습니다. 한 혈통의 패권 아래 세 지방은 고개를 숙였고, 500년의 오해는 승자의 기록으로 다시 쓰였습니다.`);
      if (legacyDone.length) lines.push('옛 유산의 진실은 승자의 서고에 잠들었고, 다른 두 지방의 노래는 조용히 낮아졌습니다.');
      if (comp) lines.push(`${josa(comp.name, '은/는')} 새 패권의 첫 자리 곁에 섰습니다.`);
    } else if (kind === 'bonds') {
      const name = comp ? comp.name : '동행';
      lines.push(`당신은 ${josa(name, '과/와')} 함께 잿빛 심장 너머의 길로 걸어갔습니다. 동행과 걷는 새 길 — 봉인을 지키는 손이 둘이 되자, 무거운 운명도 절반으로 가벼워졌습니다.`);
      lines.push(`${josa(name, '은/는')} 당신의 걸음에 맞춰 보폭을 고르며 말했습니다. “이 길은 혼자 걷지 않아도 되겠군요.”`);
      if (legacyDone.length) lines.push(`두 사람이 함께 밝혀 낸 옛 유산 ${legacyDone.length}편의 진실이 새 길의 표지판이 되었습니다.`);
    } else if (kind === 'seal') {
      lines.push('당신은 홀로 잿빛 심장에 은빛 고리를 새겼습니다. 고독한 봉인 수호의 이름은 아무도 기억하지 못하지만, 봉인은 다시 깊은 잠에 들었습니다.');
      if (legacyDone.length) lines.push(`옛 유산 ${legacyDone.length}편이 밝혀 준 진실은 봉인의 문장과 함께 잿빛 심장에 묻혔습니다.`);
      if (comp) lines.push(`${josa(comp.name, '은/는')} 마지막으로 강가에 서서 작별의 말을 건네지 못한 채 그 자리를 떠났습니다.`);
      else lines.push('홀로 걷는 길의 끝에서도 당신의 그림자는 길게 남았습니다.');
    } else if (kind === 'oath') {
      lines.push('세 지방의 사절이 용화염 문 앞에서 500년 만의 서약을 맺었습니다. 다만 오래된 응어리까지 모두 녹아내린 것은 아니어서, 서약의 문장 곳곳에 조심스러운 물음표가 남았습니다.');
      if (legacyDone.length) lines.push(`옛 유산 ${legacyDone.length}편의 진실이 서약문의 각주로 남아, 다음 세대가 다시 읽을 몫이 되었습니다.`);
      if (comp) lines.push(`${josa(comp.name, '은/는')} 서약의 증인석 대신 당신의 곁자리에 앉았습니다.`);
    } else if (kind === 'echad') {
      lines.push('옛 유산의 진실을 이어받은 당신은 다음 천 년의 에하드로서 잿빛 심장과 신들의 무덤을 지켜보는 감시자가 되었습니다. 에하드의 계승은 끊기지 않았습니다.');
      if (comp) lines.push(`${josa(comp.name, '은/는')} 감시자의 첫 기록에 이름을 남기고, 그다음 길을 향해 떠났습니다.`);
    } else if (kind === 'dark') {
      lines.push('검은 문의 유혹을 꺾어 낸 당신은 상처 입은 세계를 다시 일으켰습니다. 다만 잿빛 심장은 아직 고동치고 있어, 봉인의 의문은 다음 여정의 몫으로 남았습니다.');
      if (legacyDone.length) lines.push(`옛 유산 ${legacyDone.length}편의 진실이 상처 입은 마을을 다시 일으키는 씨앗이 되었습니다.`);
    }
    const sealTotal = c.chronicle.length;
    if (sealTotal && kind !== 'dark')
      lines.push(`연대기에는 붉은 봉랍 ${sealTotal}개가 찍혀 있습니다 — 그중 성소의 봉인 ${seals.sanctuary + seals.dragon}개, 옛 유산 ${seals.legacy}개, 동행의 인연 ${seals.bond}개.`);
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
  function renderCompanionCard(host) {
    if (!host) return;
    const c = camp();
    host.replaceChildren();
    const comp = c.companion;
    if (!comp) {
      const empty = document.createElement('p');
      empty.className = 'companion-empty';
      empty.textContent = '아직 곁을 함께 걷는 동행이 없습니다. 마을에서 동행의 인연을 맺거나 은화로 용병을 계약할 수 있습니다.';
      host.append(empty);
      return;
    }
    const def = COMPANION_BY_ID[comp.id];
    if (!def) return;
    const card = document.createElement('div');
    card.className = 'companion-card';
    card.dataset.companion = def.id;
    const head = document.createElement('div');
    head.className = 'companion-head';
    const name = document.createElement('strong');
    name.className = 'companion-name';
    name.textContent = def.name;
    const title = document.createElement('span');
    title.className = 'companion-title';
    title.textContent = `${def.title} · ${def.kind === 'bond' ? '동행 인연' : '용병'}`;
    head.append(name, title);
    const role = document.createElement('p');
    role.className = 'companion-role';
    role.textContent = def.roleLine;
    const attitude = document.createElement('small');
    attitude.className = 'companion-attitude';
    attitude.textContent = attitudeLine(comp);
    const origin = document.createElement('small');
    origin.className = 'companion-origin';
    const kName = W.kingdoms.find(k => k.id === def.kingdom)?.name || '';
    origin.textContent = `고향 ${kName} · 함께한 뒤로 ${c.chronicle.filter(e => e.seal === 'bond' && e.title.includes(def.name)).length ? '여러 길을' : '첫 길을'} 함께 걸었습니다`;
    card.append(head, role, attitude, origin);
    host.append(card);
  }

  window.CROWN_LEGACY = {
    SEALS,
    COMPANIONS,
    COMPANION_BY_ID,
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
    showCompanion,
    showBondOffer,
    showMercenaryContract,
    showLegacyQuest,
    showInnRumor,
    doGearCare,
    gearCareFee,
    gearCareTurnStart,
    adjustTrust,
    noteCompanionAction,
    dismissCompanion,
    trustBand,
    attitudeLine,
    attitudeShort,
    companionCost,
    companionTurnHeal,
    companionGuard,
    companionAttackAssist,
    companionAfterTurn,
    companionChip,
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
    renderCompanionCard,
    nextFieldHints
  };
})();
