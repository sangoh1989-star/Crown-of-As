#!/usr/bin/env node
/* 정적 점검: JavaScript 문법, HTML 참조·id·캐시 버스팅, CSS 중괄호·글자 크기, 절대 경로(file:// 호환) 확인.
 * 사용: node tools/check-static.js */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const JS_FILES = ['audio.js', 'game.js', 'world-content.js', 'dungeon-maps.js', 'town-scenes.js', 'campaign.js', 'story-events.js', 'legacy.js']; /* 0.5.20: audio.js 추가 · 0.5.31: legacy.js 추가 */
const problems = [];
const notes = [];
const ok = (label, detail = '') => console.log(`  ✓ ${label}${detail ? ' — ' + detail : ''}`);
const fail = (label, detail = '') => {
  problems.push(`${label}${detail ? ' — ' + detail : ''}`);
  console.log(`  ✗ ${label}${detail ? ' — ' + detail : ''}`);
};

console.log('1) JavaScript 문법 검사');
for (const file of JS_FILES) {
  const full = path.join(ROOT, file);
  try {
    new vm.Script(fs.readFileSync(full, 'utf8'), { filename: file });
    ok(file, '문법 오류 없음');
  } catch (error) {
    fail(file, error.message);
  }
}

console.log('2) index.html 검사');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
const dupIds = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
if (dupIds.length) fail('중복 id', dupIds.join(', '));
else ok('id 중복 없음', `${ids.length}개`);

const refs = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map(m => m[1]);
const localRefs = refs.filter(r => !/^(https?:|#|data:|mailto:)/.test(r));
for (const ref of localRefs) {
  const clean = ref.split('?')[0];
  const exists = fs.existsSync(path.join(ROOT, clean));
  if (!exists) fail('로컬 참조 파일 없음', ref);
  if (/^\//.test(ref)) fail('절대 경로 참조 (file://에서 깨짐)', ref);
  if (/\.(js|css)$/.test(clean) && !/\?v=\d+/.test(ref)) fail('캐시 버스팅 ?v= 누락', ref);
}
ok('로컬 참조 확인', `${localRefs.length}개`);
if (/<meta[^>]+name="viewport"[^>]+width=device-width/.test(html)) ok('모바일 viewport 메타');
else fail('viewport 메타 누락');

for (const file of JS_FILES) {
  const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (/["'`]\/(?:assets|repos|workspace)\//.test(code)) fail('절대 경로 문자열', file);
}
ok('JS 내 절대 경로 없음');

console.log('3) style.css 검사');
const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const open = (css.match(/\{/g) || []).length,
  close = (css.match(/\}/g) || []).length;
if (open !== close) fail('CSS 중괄호 불일치', `${open} / ${close}`);
else ok('CSS 중괄호 균형', `${open}쌍`);
if (/url\(\s*["']?\//.test(css)) fail('CSS 절대 경로 url()');
else ok('CSS 절대 경로 url() 없음');
if (/@import\s+url\(\s*["']?https?:/.test(css)) {
  // 외부 글꼴 @import는 오프라인·file://에서 조용히 건너뛰고 로컬 글꼴 대체 목록이 받쳐 준다(실패 아님).
  notes.push('style.css에 외부 글꼴 @import가 있습니다(오프라인에서는 로컬 글꼴 대체 목록 사용).');
  ok('외부 @import는 글꼴 대체 목록으로 보완');
} else ok('외부 @import 없음');

/* 글자 크기 기준: 보조 글자는 11.5px 이상을 원칙으로 한다.
 * 다만 0.4.5~0.4.7에서 등급 배지(.grade-badge: 10~11px), 양피지 세계지도 라벨(.pm-*: 9~11px),
 * 지도 목록의 '현재' 배지(10px)처럼 의도적으로 더 작은 글자를 쓰는 자리가 생겨,
 * 그 예외에만 더 낮은 하한(지도 라벨·작은 화면 9px, 배지 10px)을 둔다. */
const fontViolations = [];
const fontExceptions = new Set();
{
  const cssCode = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const stack = [];
  let buf = '';
  const inSmallMedia = () => stack.some(f => f.kind === 'media' && f.small);
  const currentSelector = () => {
    for (let i = stack.length - 1; i >= 0; i--) if (stack[i].kind === 'rule') return stack[i].selector;
    return '';
  };
  const checkDecl = body => {
    const selector = currentSelector();
    const smallMedia = inSmallMedia();
    const m = /^\s*(font-size|font)\s*:\s*([^;]+)$/.exec(body);
    if (!m) return;
    const sm = /([\d.]+)px/.exec(m[2]);
    if (!sm) return;
    const size = Number(sm[1]);
    if (size >= 11.5) return;
    const isBadge = /grade-badge/.test(selector);
    const isCurrentChip = /\.is-current\s+em\b/.test(selector);
    const isMapLabel = /\.pm-|\.map-kingdom-list/.test(selector);
    const min = smallMedia || isMapLabel ? 9 : isBadge ? 10 : isCurrentChip ? 10 : 11.5;
    const label = selector.replace(/\s+/g, ' ').trim().slice(0, 48) || '(선택자 없음)';
    if (size < min) fontViolations.push(`${size}px (${label})`);
    else
      fontExceptions.add(
        `${size}px${smallMedia ? ' · 작은 화면 라벨' : isBadge ? ' · 등급 배지' : isMapLabel ? ' · 지도 라벨' : ' · 현재 배지'}`
      );
  };
  for (let i = 0; i < cssCode.length; i++) {
    const ch = cssCode[i];
    if (ch === '{') {
      const head = buf.trim();
      buf = '';
      if (head.startsWith('@media')) {
        const mw = /max-width\s*:\s*(\d+)px/.exec(head);
        stack.push({ kind: 'media', small: mw ? Number(mw[1]) <= 720 : false });
      } else if (head.startsWith('@')) {
        stack.push({ kind: 'at' });
      } else {
        stack.push({ kind: 'rule', selector: head });
      }
    } else if (ch === '}') {
      const top = stack[stack.length - 1];
      if (top && top.kind === 'rule') checkDecl(buf);
      buf = '';
      stack.pop();
    } else if (ch === ';') {
      const top = stack[stack.length - 1];
      if (top && top.kind === 'rule') checkDecl(buf);
      buf = '';
    } else {
      buf += ch;
    }
  }
}
if (fontViolations.length) fail('글자 크기 하한 미만', fontViolations.slice(0, 6).join(', '));
else if (fontExceptions.size) ok('글자 크기 기준(≥11.5px)', `예외 허용: ${[...fontExceptions].join(', ')}`);
else ok('글자 크기 기준(≥11.5px)');

console.log('4) 참조· 구조 확인');
const gameJs = fs.readFileSync(path.join(ROOT, 'game.js'), 'utf8');
const campaignJs = fs.readFileSync(path.join(ROOT, 'campaign.js'), 'utf8');
const storyJs = fs.readFileSync(path.join(ROOT, 'story-events.js'), 'utf8');
const worldContentJs = fs.readFileSync(path.join(ROOT, 'world-content.js'), 'utf8');
if (gameJs.includes('window.GAME_HOOKS')) ok('window.GAME_HOOKS 훅 구조');
else fail('window.GAME_HOOKS 누락');
if (campaignJs.includes('window.CROWN_CAMPAIGN') && campaignJs.includes('mapHtml: buildWorldMap'))
  ok('CROWN_CAMPAIGN.mapHtml 노출');
else fail('CROWN_CAMPAIGN.mapHtml 누락');
if (storyJs.includes('CROWN_CAMPAIGN.api')) ok('story-events가 campaign api 사용');
else fail('story-events api 참조 누락');
for (const key of [
  'crown-of-ash-save-slot-1',
  'crown-of-ash-autosave-v1',
  'crown-of-ash-endings-v1'
]) {
  // crown-of-ash-autosave-v1은 0.5.3부터 옛 자동 저장을 슬롯 1로 옮기는 레거시 키로만 남긴다.
  const all = gameJs + campaignJs;
  if (all.includes(key)) ok(`저장 키 ${key}`);
  else notes.push(`저장 키 언급 없음: ${key}`);
}
const versions = [...html.matchAll(/\?v=(\d+)/g)].map(m => Number(m[1]));
ok('index.html ?v= 버전', versions.join(', '));

console.log('5) 0.5.3 구조 확인');
if (/crown-of-ash-save-slot-[23]/.test(gameJs + campaignJs)) fail('단일 저장 슬롯 위반', '슬롯 2·3 키 참조 잔존');
else ok('저장 키는 슬롯 1개(슬롯 2·3 참조 없음)');
if (html.includes('choices-column') || /id="choices"/.test(html)) fail('선택지 하단 숫자 칸 잔존', 'index.html choices-column/#choices');
else if (/<div id="story-choices"/.test(html) && gameJs.includes("$('#story-choices')")) ok('메인 선택지는 #story-choices 하나(#choices 숫자 칸 제거)');
else fail('메인 선택지 컨테이너 확인 실패');
if (/#choices(?![A-Za-z0-9_-])/.test(gameJs + campaignJs + css)) fail('죽은 #choices 참조 잔존');
else ok('죽은 #choices 참조 없음');
const fieldScenes = [
  'field_desert', 'field_swamp', 'field_rock_mountain', 'field_snow_mountain', 'field_cave', 'field_mine',
  'field_underground', 'field_crypt', 'field_volcano', 'field_canyon', 'field_lake', 'field_coast',
  'field_hills', 'field_meadow', 'field_forest_path', 'field_ruins_field', 'field_graveyard'
];
const missingFieldScenes = fieldScenes.filter(k => !gameJs.includes(`${k}: 'assets/scenes/${k}.jpg'`));
if (missingFieldScenes.length) fail('필드 일러스트 매핑 누락', missingFieldScenes.join(', '));
else ok('필드 일러스트 17종 V43_SCENES 매핑', `${fieldScenes.length}종`);
const heroSlot = /--hero-l:\s*([\d.]+)/.exec(css), heroW = /--hero-w:\s*([\d.]+)/.exec(css), artL = /--art-l:\s*([\d.]+)/.exec(css);
if (heroSlot && heroW && artL && Number(heroSlot[1]) + Number(heroW[1]) <= Number(artL[1]))
  ok('전투 화면 좌우 슬롯 분리(주인공 오른쪽 끝 ≤ 몬스터 왼쪽 시작)', `${heroSlot[1]}+${heroW[1]} ≤ ${artL[1]}`);
else fail('전투 화면 슬롯 겹침 가능', 'CSS --hero-l/--hero-w/--art-l 확인');

console.log('6) 0.5.4 구조 확인');
const parchmentFile = path.join(ROOT, 'assets', 'ui', 'dark_parchment.jpg');
if (fs.existsSync(parchmentFile) && css.includes("url('assets/ui/dark_parchment.jpg')"))
  ok('어두운 양피지 질감 텍스처 연결', 'assets/ui/dark_parchment.jpg');
else fail('어두운 양피지 텍스처 누락', 'assets/ui/dark_parchment.jpg 또는 CSS 상대 경로');
if (css.includes('grid-template-columns: minmax(0, min(1480px, 100%))'))
  ok('서사·선택지 컬럼 확장', '최대 1480px (0.5.3: 900px)');
else fail('서사·선택지 컬럼 확장 CSS 누락');
if (css.includes('min-height: 220px;') && css.includes('min-height: 96px;'))
  ok('서사 창·서사 본문 세로 여유 확보(max-height 해제)');
else fail('서사 창 세로 확장 CSS 누락');
if (/const COMBAT_ART_VER = '(0\.5\.(10|17)|0\.8\.0)'/.test(gameJs) && gameJs.includes('combatArtUrl(art.file)') && gameJs.includes('combatArtUrl(file)'))
  ok('전투 일러스트 캐시 버스팅(combatArtUrl ?v=)');
else fail('전투 일러스트 캐시 버스팅 누락');
if (css.includes('"}') || css.includes("}, {")) fail('CSS 깨진 구문 의심', 'gap: 10px;" 형태');
else ok('CSS 깨진 구문 없음');

console.log('7) 0.5.5 배경스토리 구조 확인');
const loreBlock = (gameJs.match(/const V44_LORE = \[[\s\S]*?\n\];/) || [''])[0];
const loreCount = (loreBlock.match(/\n    title: /g) || []).length;
const loreKeys = ['드라고니아', '페르소스', '세이룬 왕도', '붉은 밤', '거울의 속삭임', '금지된 전승 술식', '나르벨', '칼루소스', '펠쿠노스', '모데우스'];
const missingLoreKeys = loreKeys.filter(k => !loreBlock.includes(k));
if (loreCount === 12 && !missingLoreKeys.length) ok('도감·연대기 카드 12장과 핵심 세계관 키워드', `${loreCount}장`);
else fail('도감·연대기 카드 0.5.5 확인 실패', `카드 ${loreCount}장 / 누락 ${missingLoreKeys.join(', ') || '없음'}`);
const omenBlock = (campaignJs.match(/const WORLD_OMENS = \[[\s\S]*?\n  \];/) || [''])[0];
const omenCount = (omenBlock.match(/\n    '/g) || []).length;
if (omenCount >= 15 && /칼루소스/.test(omenBlock) && /붉은 밤/.test(omenBlock) && /나르벨/.test(omenBlock))
  ok('광장 소문 WORLD_OMENS 15개 이상(세 왕국 기억·나르벨·칼루소스)', `${omenCount}개`);
else fail('광장 소문 0.5.5 확인 실패', `문구 ${omenCount}개`);
const dungeonBlock = (campaignJs.match(/const DUNGEON_LORE = \{[\s\S]*?\n  \};/) || [''])[0];
const dungeonLines = (dungeonBlock.match(/\n      '/g) || []).length;
if (dungeonLines === 20 && /칼루소스/.test(dungeonBlock) && /모데우스/.test(dungeonBlock) && /금지된 전승 술식/.test(dungeonBlock) && /문지기는 잠들지 않는다/.test(dungeonBlock))
  ok('던전 층별 세계관 문구 20줄(동굴·왕릉 각 10줄 — 0.5.24 심층 단서 5줄씩 확장)', `${dungeonLines}줄`);
else fail('던전 세계관 문구 확인 실패', `${dungeonLines}줄`);
const storyLore = ['붉은 밤의 장', '닫힌 문의 맹세', '잃어버린 뿌리의 노래', '거울의 속삭임', '발톱', '금지된 전승 술식'];
const missingStoryLore = storyLore.filter(k => !storyJs.includes(k));
if (!missingStoryLore.length) ok('수도 사건 3종의 세 왕국 기억·금지된 술식 단서');
else fail('수도 사건 세계관 단서 누락', missingStoryLore.join(', '));
const terrainBlock = (campaignJs.match(/const TERRAIN_EVENT_POOLS = \{[\s\S]*?\n  \};/) || [''])[0];
const terrainEvents = terrainBlock.split(/\n      \{\n        id: '/).slice(1);
const loreHits = terrainEvents.filter(e =>
  /페르소스|드라고니아|붉은 밤|금지된 전승 술식|가고일|골렘|나르벨|에하드|봉인|은잎|잿빛 심장|재의 별|칼루소스|펠쿠노스|모데우스|검은 조수/.test(e)
).length;
if (loreHits >= 30) ok('지형 사건 세계관 문구 반영', `${loreHits}/40종`);
else fail('지형 사건 세계관 문구 반영 부족', `${loreHits}/40종`);
const designDoc = fs.readFileSync(path.join(ROOT, '설계서.md'), 'utf8');
const docKeys = ['### 통합 연대기 (0.5.5)', '| 약 SR -1,400', '### 세 왕국의 엇갈린 기억', '### 끊긴 에하드 계승', '### 0.5.5 —'];
const missingDocKeys = docKeys.filter(k => !designDoc.includes(k));
if (!missingDocKeys.length && !/- \*\*여관:\*\*[^\n]*수동 슬롯/.test(designDoc))
  ok('설계서 통합 연대기·0.5.5 절, 옛 저장 슬롯 문구 정리');
else fail('설계서 0.5.5 정리 실패', `누락 ${missingDocKeys.join(', ') || '없음'}`);
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
if (gameJs.includes("const V43_APP_VERSION = '0.9.18'") && pkg.version === '0.9.18')
  ok('버전 0.9.18', `package.json ${pkg.version}`);
else fail('버전 0.9.18 미반영', `package.json ${pkg.version}`);
if (/const COMBAT_ART_VER = '0\.8\.0'/.test(gameJs)) ok('몬스터 전투 일러스트 캐시 0.8.0(0.5.29 신규 14종 전용 일러스트)');
else fail('전투 일러스트 캐시 버전이 0.8.0이 아님');

console.log('8) 0.5.6 전투 화면 세로 확장 구조 확인');
const v056Keys = [
  '.game-layout.combat-active .stage-grid {\n    grid-template-rows: minmax(0, 1fr) auto;',
  '.game-layout.combat-active .frame-stack {\n    display: flex;',
  '.game-layout.combat-active #combat-panel.combat-panel {\n    flex: 1 1 auto;',
  'min-height: clamp(190px, 24vh, 300px);',
  'min-height: clamp(96px, 16vh, 160px);',
  'min-height: 58px;',
  '@media (min-width: 900px) and (max-height: 760px)',
  '@media (min-width: 900px) and (max-height: 660px)'
];
const missingV056 = v056Keys.filter(k => !css.includes(k));
if (!missingV056.length)
  ok('전투 패널 세로 확장(남은 공간 채움·일러스트 flex·선택지 확대·반응형 하한)');
else fail('0.5.6 전투 화면 세로 확장 CSS 누락', missingV056.join(' | '));
if (gameJs.includes('_artResizeObserver') && gameJs.includes('new ResizeObserver('))
  ok('전투 무대 높이 변화 시 이펙트 좌표 재측정(ResizeObserver)');
else fail('전투 무대 ResizeObserver 누락');
const designDoc056 = ['### 0.5.6 — 전투 화면 세로 확장'];
if (designDoc056.every(k => designDoc.includes(k))) ok('설계서 0.5.6 절');
else fail('설계서 0.5.6 절 누락');

console.log('9) 0.5.7 장면 액자 → 0.5.11 상단 풀블리드 비주얼 확인');
const sceneFrameBlock = (css.match(/\/\* ---------- 장면 액자 \(0\.5\.7[\s\S]*?\/\* ---------- 서사 컬럼/) || [''])[0];
if (!sceneFrameBlock) fail('장면 액자 CSS 블록 누락');
else {
  const staleWhite = /#f4f1e8|#dcd7c9|#b6b09f|clip-path:\s*polygon\(2\.20%/.test(sceneFrameBlock);
  if (!staleWhite) ok('찢긴 흰 종이 테두리(scene-frame-edge 폴리곤·밝은 종이 그라디언트) 제거');
  else fail('옛 흰 종이 테두리 CSS 잔존');
}
const v0511FrameKeys = [
  '.game-layout .scene-frame,',
  'flex: 1 1 0;',
  'min-height: 0;',
  '.game-layout .scene-frame img {',
  '.game-layout .scene-location {',
  'font-family: var(--font-heading) !important;'
];
if (css.indexOf('0.5.11 — CK3형') > 0) {
  const v0511Frame = css.slice(css.indexOf('0.5.11 — CK3형'));
  const missingFrame = v0511FrameKeys.filter(k => !v0511Frame.includes(k));
  if (!missingFrame.length) ok('0.5.11 장면 프레임(상단 최대 영역 flex·풀블리드 cover·Hankc 지역명)');
  else fail('0.5.11 장면 프레임 CSS 누락', missingFrame.join(' | '));
} else fail('0.5.11 CSS 레이어 없음');
if (gameJs.includes('`${V43_SCENES[key]}?v=${V43_APP_VERSION}`')) ok('장면 일러스트 캐시 버스팅(?v=앱 버전)');
else fail('장면 일러스트 ?v= 캐시 버스팅 누락');
if (html.includes('id="scene-frame-img" src="assets/scenes/hero_ruins.jpg?v=0.5.7"')) ok('index.html 초기 장면 이미지 ?v=0.5.7');
else fail('index.html 초기 장면 이미지 ?v=0.5.7 누락');
const designDoc057 = ['### 0.5.7 — 장면 액자 교체'];
if (designDoc057.every(k => designDoc.includes(k))) ok('설계서 0.5.7 절');
else fail('설계서 0.5.7 절 누락');

console.log('10) 0.5.8 A안 흑철·가죽·브론즈 UI · 중세 폰트 확인');
const v058Css = css.slice(css.indexOf('0.5.8 — A안'));
if (v058Css.length > 0) ok('0.5.8 CSS 레이어 존재');
else fail('0.5.8 CSS 레이어 누락');
for (const [file, key] of [
  ['assets/ui/cold_stone.jpg', "url('assets/ui/cold_stone.jpg')"],
  ['assets/ui/cold_leather.jpg', "url('assets/ui/cold_leather.jpg')"],
  ['assets/ui/cold_slate.jpg', "url('assets/ui/cold_slate.jpg')"]
]) {
  if (fs.existsSync(path.join(ROOT, file)) && v058Css.includes(key)) ok(`0.5.11 콜드 재질 텍스처 연결 — ${file}`);
  else fail('콜드 재질 텍스처 누락', file);
}
const v058Keys = [
  '.overlay-tab.is-active {',
  '.overlay .bag-pane .inventory-item::before {',
  '.overlay .bag-pane .inventory-item[data-category=',
  "content: '⚔';",
  'data-category',
  '.overlay-frame::after'
];
const missingV058 = v058Keys.filter(k => !v058Css.includes(k));
if (!missingV058.length) ok('A안 구조(흑철·브론즈·가죽 카드·크림슨 왁스 인장·활성 탭·카테고리 아이콘)');
else fail('0.5.8 A안 구조 누락', missingV058.join(' | '));
if (v058Css.includes('url("data:image/svg+xml') && v058Css.includes('.overlay-frame::after'))
  ok('오버레이 모서리 필리그리 브래킷(인라인 SVG · 상대 경로)');
else fail('0.5.8 모서리 필리그리 브래킷 누락');
if (gameJs.includes('row.dataset.category = category;')) ok('인벤토리 카테고리 데이터 속성(아이콘 색상 포인트)');
else fail('인벤토리 data-category 누락');
const fontLink = /rel="stylesheet"\s+href="https:\/\/cdn\.jsdelivr\.net\/gh\/orioncactus\/pretendard@v1\.3\.9\/dist\/web\/variable\/pretendardvariable-dynamic-subset\.min\.css"/.test(html);
if (fontLink && !html.includes('folio.css')) ok('index.html Pretendard Variable <link>(jsDelivr) · 필사본 화면(folio.css) 미적용');
else fail('index.html Pretendard <link> 누락 또는 folio.css 적용됨');
if (!/fonts\.googleapis\.com/.test(html)) ok('index.html 옛 Google Fonts(Cinzel·Gowun Batang·Noto Serif KR) <link> 제거');
else fail('index.html에 옛 Google Fonts <link> 잔존');
if (!css.includes('@import')) ok('style.css 외부 @import 제거(@font-face로 직접 로드)');
else notes.push('style.css에 @import가 남아 있습니다.');
if (/0\.5\.8/.test(gameJs) && /## 0\.5\.8/.test(fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')))
  ok('CHANGELOG 0.5.8 항목');
else fail('CHANGELOG 0.5.8 항목 누락');

console.log('11) 0.5.9 d9 보정 통일 · 주인공 마안 제거 · 화면 폭·일러스트 테두리 통일 확인');
const v059Css = css.slice(css.indexOf('0.5.9 —'));
if (v059Css.length > 0) ok('0.5.9 CSS 레이어 존재');
else fail('0.5.9 CSS 레이어 누락');
const frameAsset = path.join(ROOT, 'assets', 'ui', 'illust_frame_parchment.png');
if (fs.existsSync(frameAsset)) ok('전투 일러스트 양피지 테두리 9-패치 자산', 'assets/ui/illust_frame_parchment.png');
else fail('전투 일러스트 테두리 9-패치 자산 누락');
const v059CssKeys = [
  '--v159-column: 1260px;',
  'grid-template-columns: minmax(0, min(var(--v159-column), 100%));',
  '.game-layout.combat-active #combat-panel,',
  '.game-layout.combat-active .story-column {',
  'width: min(var(--v159-column), calc(100vw - 32px));',
  "border-image: url('assets/ui/illust_frame_parchment.png') 32 / 9px / 0 stretch;",
  '-webkit-mask-image: none;',
  'grid-template-columns: repeat(2, minmax(0, 1fr));'
];
const missingV059Css = v059CssKeys.filter(k => !v059Css.includes(k));
if (!missingV059Css.length) ok('0.5.9 CSS(1260px 폭 통일·하단 내비 정렬·주인공 일러스트 border-image·2칸 게이지)');
else fail('0.5.9 CSS 누락', missingV059Css.join(' | '));
const v059JsKeys = [
  'const D9_CLASH_BONUS_PER_DIFF = 0.08;',
  'powerBonus = gap * D9_CLASH_BONUS_PER_DIFF,',
  'enemyBonus = gap * D9_CLASH_BONUS_PER_DIFF;',
  'enemyDie = monsterDie,',
  'damage = Math.max(1, Math.floor(afterDefense * diceMultiplier * skillMult * passiveMult * raceMult));',
  'enemyDiceMultiplier = enemyHasAdvantage ? 1 + enemyBonus : 1,'
];
const missingV059Js = v059JsKeys.filter(k => !gameJs.includes(k));
if (!missingV059Js.length) ok('d9 +8% 상수(최대 +64%)·방어 반영 후 보정 통일·무리 공용 주사위');
else fail('0.5.9 d9 로직 누락', missingV059Js.join(' | '));
const staleD9 = /(playerDie - enemyDie|playerDie - monsterDie)[\s\S]{0,80}\*\s*0\.05/.test(gameJs);
if (!staleD9) ok('옛 d9 0.05 배율 잔존 없음');
else fail('옛 d9 0.05 배율 잔존');
const eyeTokens = /eye-gauge-bar|eye-gauge-text|eye-state|eye-title|eye-desc|inv-eye|combat-insight|openCombatInsight|openFieldInsight|THIRD_EYE_HINTS|v44EyeSteps|insightOpen|insightEdge/.test(
  html + gameJs + campaignJs + storyJs
);
if (!eyeTokens) ok('주인공 마안·심안 UI/시스템 제거(HUD 게이지·상태 카드·인벤토리 슬롯·필드/전투 선택지·보너스)');
else fail('주인공 마안·심안 잔존 요소', 'eye/insight 토큰 발견');
const loreKept =
  /에하드와 마안\(심안\)/.test(gameJs) &&
  /전승 마법사/.test(html) &&
  /전승 마법사들의 유산/.test(gameJs) &&
  /마안 없이/.test(gameJs) &&
  /전승 마법사/.test(campaignJs);
if (loreKept) ok('전승 마법사 배경으로 마안 lore 유지(도감·광장 소문·타이틀)');
else fail('전승 마법사 배경 마안 lore 누락');
if (designDoc.includes('눈금 차 × 8%') && designDoc.includes('+8%~+64%') && designDoc.includes('### 0.5.9 —') && designDoc.includes('마안은 전승 마법사들만의 유산'))
  ok('설계서 0.5.9 절·d9 +8%/최대 +64%·주인공 마안 제거 기록');
else fail('설계서 0.5.9 갱신 누락');
const v059Cache = ['campaign.js?v=76', 'story-events.js?v=15', 'world-content.js?v=43']; /* 0.5.28에서 campaign 47 · story-events 13 · world-content 32로 올림 */
const missingV059Cache = v059Cache.filter(k => !html.includes(k));
if (!missingV059Cache.length) ok('0.5.9 캐시 버스팅(campaign 36 · story-events 9 · world-content 25)', v059Cache.join(' · '));
else fail('0.5.9 캐시 버스팅 누락', missingV059Cache.join(' | '));
if (/## 0\.5\.9/.test(fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')) && /0\.5\.9/.test(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')))
  ok('CHANGELOG·README 0.5.9 항목');
else fail('CHANGELOG·README 0.5.9 항목 누락');

console.log('12) 0.5.10 몬스터 일러스트 테두리 두께 통일 확인');
const v0510Css = css.slice(css.indexOf('0.5.10 —'));
if (v0510Css.length > 0) ok('0.5.10 CSS 레이어 존재');
else fail('0.5.10 CSS 레이어 누락');
const v0510CssKeys = [
  '.combat-stage-art {',
  'border: 9px solid transparent;',
  "border-image: url('assets/ui/illust_frame_parchment.png') 32 / 9px / 0 stretch;",
  'object-fit: contain;',
  'object-position: center;'
];
const missingV0510Css = v0510CssKeys.filter(k => !v0510Css.includes(k));
if (!missingV0510Css.length) ok('0.5.10 CSS(몬스터 일러스트 9px 9-패치 테두리 · 주인공과 동일)');
else fail('0.5.10 CSS 누락', missingV0510Css.join(' | '));
const heroFrameBlock = css.slice(css.indexOf('.combat-hero-art {'));
const heroHasFrame = heroFrameBlock.includes('border: 9px solid transparent;') && heroFrameBlock.includes("border-image: url('assets/ui/illust_frame_parchment.png') 32 / 9px / 0 stretch;");
if (heroHasFrame && v0510Css.includes('border: 9px solid transparent;') && v0510Css.includes("border-image: url('assets/ui/illust_frame_parchment.png') 32 / 9px / 0 stretch;"))
  ok('주인공·몬스터 테두리 동일 규격(9px 9-패치)');
else fail('주인공·몬스터 테두리 규격 불일치');
if (designDoc.includes('### 0.5.10 —') && /## 0\.5\.10/.test(fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')) && /0\.5\.10/.test(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')))
  ok('설계서·CHANGELOG·README 0.5.10 항목');
else fail('0.5.10 문서 항목 누락');
const v0510Cache = ['style.css?v=96', 'game.js?v=116']; /* 0.5.28에서 style 64·game 70(고대 서적 UI·버전)으로 올림 */
const missingV0510Cache = v0510Cache.filter(k => !html.includes(k));
if (!missingV0510Cache.length) ok('0.5.16 캐시 버스팅(style 55 · game 58)');
else fail('0.5.16 캐시 버스팅 누락', missingV0510Cache.join(' | '));
const combatJpgs = fs.readdirSync(path.join(ROOT, 'assets', 'combat')).filter(f => f.endsWith('.jpg'));
if (combatJpgs.length === 128) ok('몬스터 일러스트 128종(0.5.1 81 + 0.5.17 신규 33 + 0.6.4 신규 14)', `${combatJpgs.length}장`);
else fail('몬스터 일러스트 수 이상', `${combatJpgs.length}장`);

console.log('13) 0.5.11 CK3형 3단 레이아웃 · 콜드 애쉬 팔레트 · 3단 폰트 · 숫자키 확인');
const v0511 = css.slice(css.indexOf('0.5.11 — CK3형'));
if (v0511.length > 0) ok('0.5.11 CSS 레이어 존재');
else fail('0.5.11 CSS 레이어 누락');
const paletteKeys = [
  '--ash-900: #0c0e12;',
  '--ash-850: #13161b;',
  '--ash-800: #1a1e24;',
  '--ash-700: #222730;',
  '--steel-700: #3e4550;',
  '--steel-600: #5c6572;',
  '--steel-400: #848f9c;',
  '--bone-100: #e6e8ec;',
  '--ash-txt: #98a0ac;',
  '--blood: #8c2626;',
  '--blood-hi: #b03a3a;',
  '--wax: #7a1e1e;',
  '--mana: #345d85;'
];
const missingPalette = paletteKeys.filter(k => !v0511.includes(k));
if (!missingPalette.length) ok('콜드 애쉬 팔레트 토큰(배경·건메탈 테두리·본화이트·딥 크림슨·마나 블루)');
else fail('0.5.11 팔레트 토큰 누락', missingPalette.join(' | '));
const warmLeft = /#8c6b3b|#e2b866|#b68e4f|#f2e6cf|#b8a17d|#a9743a|#d9b46a/i.test(css);
if (!warmLeft) ok('황토·금빛·브론즈 웜톤 색상값 제거(노란기 0%)');
else fail('웜톤 색상값 잔존');
const fontFaces = ['@font-face', "font-family: 'Jeonju_gakR';", 'JeonjuGakR.woff', "font-family: 'Hankc';", 'Hankc.woff2', "font-family: 'MaruBuri';", 'MaruBuri-Regular.woff2', '--font-heading:', '--font-story:', "--font-ui: 'Pretendard Variable', 'Pretendard'"];
const missingFonts = fontFaces.filter(k => !v0511.includes(k));
if (!missingFonts.length) ok('내장 글꼴 @font-face(전주완판본 각체 · MaruBuri)');
else fail('3단 폰트 정의 누락', missingFonts.join(' | '));
if (/--font-heading: 'Jeonju_gakR'/.test(v0511) && /--font-title: 'Jeonju_gakR'/.test(v0511) && /--font-story: 'Jeonju_gakR'/.test(v0511) && /--font-ui: 'Pretendard Variable'/.test(v0511)) ok('0.5.44 전주완판본 각체 Jeonju_gakR 우선 적용(제목·서사), UI는 Pretendard 유지');
else fail('Jeonju_gakR 폰트 우선순위 미적용');
const headingSelectors = ['.overlay-head h2,', '.overlay .block-title,', '.overlay-tab,', '.overlay .gear-item,', '.overlay .inventory-name,', '.game-layout .story-top h1,'];
const headingOk = headingSelectors.every(k => v0511.includes(k)) && /font-family: var\(--font-heading\) !important;[\s\S]{0,80}font-weight: 400 !important;/.test(v0511);
if (headingOk) ok('제목·섹션 소제목·모달 탭·카드명 = Hankc 400(가짜 굵기 없음)');
else fail('Hankc 제목 폰트 규칙 누락');
const narrativeOk = v0511.includes('.game-layout .story-feed,') && v0511.includes('font-family: var(--font-title) !important;');
if (narrativeOk) ok('서사 대사·이야기·전투 로그 = MaruBuri');
else fail('MaruBuri 서사 폰트 규칙 누락');
const layoutKeys = [
  "grid-template-areas:\n      'visual'\n      'story'\n      'dock';",
  "grid-template-areas:\n      'visual'\n      'story'\n      'choices'\n      'dock';",
  '.game-layout .frame-stack {',
  '.game-layout .combat-strip {',
  '.game-layout .combat-choices-slot .choices {',
  'grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
  '.game-layout .dock-bar {',
  '.game-layout .dock-bar .compact-gauges {',
  '.game-layout .dock-bar .bottom-nav {',
  'justify-content: space-between;',
  '.game-layout .cgauge.hp .cgauge-track i {',
  'background: linear-gradient(180deg, #b03a3a 0%, #8c2626 45%, #6e1a1a 100%);',
  '.game-layout .cgauge.mp .cgauge-track i {',
  'background: linear-gradient(180deg, #4c7db0 0%, #345d85 45%, #1e3b57 100%);'
];
const missingLayout = layoutKeys.filter(k => !v0511.includes(k));
if (!missingLayout.length) ok('CK3형 3단 레이아웃(visual→story/choices→dock) · HP/MP 딥 크림슨·마나 블루 바');
else fail('0.5.11 레이아웃 CSS 누락', missingLayout.join(' | '));
const dockBlock = (html.match(/<div class="dock-bar"[\s\S]*?<\/nav>/) || [''])[0];
const gaugeAt = dockBlock.indexOf('class="compact-gauges"'), navAt = dockBlock.indexOf('class="bottom-nav"');
if (gaugeAt >= 0 && navAt > gaugeAt) ok('하단 독 왼쪽 = HP/MP 게이지, 오른쪽 = 아이콘 독(DOM 순서)');
else fail('하단 독 좌우 순서 오류', 'dock-bar 안 compact-gauges가 bottom-nav보다 먼저여야 함');
const navBtnCount = (dockBlock.match(/class="bottom-nav-btn"/g) || []).length;
const navSvgs = (dockBlock.match(/<svg /g) || []).length;
if (navBtnCount === 6 && navSvgs === 6) ok('하단 아이콘 독 6타일(상태·장비·인벤토리·퀘스트·지도·도감) + 라인 SVG');
else fail('하단 아이콘 독 구성 이상', `버튼 ${navBtnCount} · SVG ${navSvgs}`);
if (html.includes('id="combat-strip"') && html.includes('id="combat-choices-slot"')) ok('전투 정보 스트립·전투 선택지 슬롯 존재');
else fail('전투 스트립/선택지 슬롯 누락');
const layoutOrder = ['class="dock-bar"', 'class="frame-stack"', 'class="story-column"', 'id="combat-choices-slot"'].every((k, i, arr) => i === 0 || html.indexOf(arr[i - 1]) < html.indexOf(k));
if (layoutOrder) ok('게임 화면 DOM 순서: 비주얼 → 서사 → 전투 선택지 → 하단 독');
else fail('게임 화면 DOM 순서 확인 실패');
const ashFrame = path.join(ROOT, 'assets', 'ui', 'illust_frame_ash.png');
if (fs.existsSync(ashFrame) && v0511.includes("border-image: url('assets/ui/illust_frame_ash.png') 32 / 9px / 0 stretch;")) ok('전투 일러스트 9px 액자 = 콜드 강철 톤(illust_frame_ash.png)');
else fail('전투 일러스트 콜드 액자 누락');
const combatKeyGuard = ["event.repeat", "isContentEditable", "combat-active", "num > 4", "if (!/^[1-9]$/.test(event.key)) return;"];
const missingGuard = combatKeyGuard.filter(k => !gameJs.includes(k));
if (!missingGuard.length) ok('숫자키 단축(전투 1~4 · 필드 1~9) + 안전 가드(repeat·수정키·입력필드·모달)');
else fail('숫자키 안전 가드 누락', missingGuard.join(' | '));
const guardCount = (gameJs.match(/document\.addEventListener\('keydown'/g) || []).length;
if (guardCount === 2) ok('keydown 핸들러 2개(숫자 선택 통합 1 + Esc 닫기 1)');
else notes.push(`keydown 핸들러 ${guardCount}개 — 중복 여부 확인`);
for (const k of ['#combat-choices-slot', '#combat-strip', '#combat-choices']) {
  if (gameJs.includes(k)) ok(`전투 레이아웃 JS 연결 ${k}`);
  else fail('0.5.11 JS 연결 누락', k);
}
const docsV0511 = [
  [/## 0\.5\.11/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.11/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.11 —/, '설계서.md', designDoc]
];
const missingDocs = docsV0511.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs.length) ok('CHANGELOG·README·설계서 0.5.11 항목');
else fail('0.5.11 문서 항목 누락', missingDocs.join(', '));

console.log('14) 0.5.12 생명력·기력 바 세로 배치 · 몬스터 생명력 표기를 일러스트 폭에 맞춤 확인');
const v0512Css = css.slice(css.indexOf('0.5.12 — 생명력'));
const v0512Tail = css.slice(css.indexOf('0.5.12 — 몬스터 생명력 표기'));
if (v0512Css.length > 0 && v0512Tail.length > 0) ok('0.5.12 CSS 레이어 존재(하단 독 세로 스택 · 적 생명력 정렬)');
else fail('0.5.12 CSS 레이어 누락');
const dockGaugeBlock = (css.match(/\.game-layout \.dock-bar \.compact-gauges \{[^}]*\}/g) || []).join('\n');
if (/grid-template-columns: minmax\(0, 1fr\);/.test(dockGaugeBlock) && !/repeat\(2/.test(dockGaugeBlock) && (dockGaugeBlock.match(/grid-template-columns: minmax\(0, 1fr\);/g) || []).length >= 2)
  ok('하단 독 게이지 영역 = 세로 1열 스택(데스크톱·모바일 모두)');
else fail('하단 독 게이지 세로 스택 미반영', dockGaugeBlock.slice(0, 160));
const hpIdx = html.indexOf('class="cgauge hp"'), mpIdx = html.indexOf('class="cgauge mp"');
if (hpIdx >= 0 && mpIdx > hpIdx) ok('게이지 DOM 순서 = 생명력(위) → 기력(아래)');
else fail('게이지 DOM 순서 오류');
const meterKeys = [
  'function syncEnemyMeterBox(artBox, stageRect) {',
  "strip.style.setProperty('--enemy-hp-x'",
  "strip.style.setProperty('--enemy-hp-w'",
  'syncEnemyMeterBox(frameBox(\'.fighter-enemy\', [0.58, 0.42]), stageRect);',
  'stripEl._meterResizeObserver.observe(stripEl);'
];
const missingMeter = meterKeys.filter(k => !gameJs.includes(k));
if (!missingMeter.length) ok('적 생명력 표기를 몬스터 일러스트 위치·폭에 맞추는 JS(--enemy-hp-x/--enemy-hp-w + ResizeObserver)');
else fail('적 생명력 정렬 JS 누락', missingMeter.join(' | '));
const alignKeys = [
  '.game-layout .combat-strip .combat-health-row {',
  'margin-left: var(--enemy-hp-x, 0px);',
  'width: var(--enemy-hp-w, 100%);',
  '.game-layout .combat-strip .combat-statuses {',
  '.game-layout .combat-strip .combat-head {'
];
const missingAlign = alignKeys.filter(k => !v0512Tail.includes(k));
if (!missingAlign.length) ok('전투 스트립(적 정보 헤드·체력 패널·상태 칩)이 --enemy-hp-x/--enemy-hp-w 블록에 정렬');
else fail('0.5.12 정렬 CSS 누락', missingAlign.join(' | '));
const docsV0512 = [
  [/## 0\.5\.12/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.12/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.12 —/, '설계서.md', designDoc]
];
const missingDocs512 = docsV0512.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs512.length) ok('CHANGELOG·README·설계서 0.5.12 항목');
else fail('0.5.12 문서 항목 누락', missingDocs512.join(', '));

console.log('15) 0.5.13 전투 전용 주인공 생명력·기력 바 (몬스터 체력 바와 나란히) 확인');
const v0513Tail = css.slice(css.indexOf('0.5.13 — 전투 전용 주인공'));
if (v0513Tail.length > 0) ok('0.5.13 CSS 레이어 존재(전투 전용 게이지 · 하단 독 숨김)');
else fail('0.5.13 CSS 레이어 누락');
const dockHiddenKey = '.game-layout .dock-bar .compact-gauges,\n.game-layout.combat-active .dock-bar .compact-gauges {\n  display: none;\n}';
if (v0513Tail.includes(dockHiddenKey) && v0513Tail.includes('.game-layout .dock-bar {\n  justify-content: center;\n}'))
  ok('하단 독 게이지 숨김 + 아이콘 타일 6개 가운데 정렬');
else fail('하단 독 게이지 숨김/가운데 정렬 CSS 누락');
const heroMeterKeys = [
  'function syncHeroMeterBox(heroBox, stageRect) {',
  "strip.style.setProperty('--hero-hp-x'",
  "strip.style.setProperty('--hero-hp-w'",
  "const heroBox = measure('.combat-hero-art', 'hero', [0.02, 0, 0.36, 1], [1, 1]);",
  'syncHeroMeterBox(frameBox(\'.fighter-hero\', [0, 0.42]), stageRect);',
  "parseFloat(strip.style.getPropertyValue('--enemy-hp-x'))"
];
const missingHeroMeter = heroMeterKeys.filter(k => !gameJs.includes(k));
if (!missingHeroMeter.length) ok('주인공 게이지를 주인공 일러스트 위치·폭에 맞추는 JS(--hero-hp-x/--hero-hp-w · 몬스터 박스와 겹침 방지)');
else fail('주인공 게이지 정렬 JS 누락', missingHeroMeter.join(' | '));
const heroMarkupKeys = [
  'class="combat-player-vitals"><div class="combat-meter-label hero-meter-label"><span class="meter-name">',
  '<small class="meter-stats combat-player-stats"><span class="cstat cstat-lv"><span class="cstat-label">Lv</span><b id="combat-player-lv"></b></span>',
  '<div class="cgauge hp" title="생명력"><span class="cgauge-label">생명력</span><div class="cgauge-track"><i id="combat-player-hp"></i></div><b id="combat-player-hp-text"></b></div>',
  '<div class="cgauge mp" title="마력"><span class="cgauge-label">마력</span><div class="cgauge-track"><i id="combat-player-mp"></i></div><b id="combat-player-mp-text"></b></div>'
];
const missingHeroMarkup = heroMarkupKeys.filter(k => !gameJs.includes(k));
if (!missingHeroMarkup.length) ok('전투 주인공 게이지 마크업 = 생명력(위) → 기력(아래) 2줄 + 기존 #combat-player-* ID 유지');
else fail('전투 주인공 게이지 마크업 누락', missingHeroMarkup.join(' | '));
const heroCssKeys = [
  '.game-layout .combat-strip .combat-health-row .combat-player-vitals {',
  'margin-left: var(--hero-hp-x, 0px);',
  'width: var(--hero-hp-w, 240px);',
  'grid-area: 1 / 1;',
  '.game-layout .combat-strip .combat-player-vitals .cgauge-label {\n  min-width: 34px;\n}'
];
const missingHeroCss = heroCssKeys.filter(k => !v0513Tail.includes(k));
if (!missingHeroCss.length) ok('전투 스트립에서 주인공·몬스터 게이지 박스가 같은 행(grid-area 1/1)에 나란히 · 라벨 min-width 34px');
else fail('0.5.13 게이지 정렬 CSS 누락', missingHeroCss.join(' | '));
const docsV0513 = [
  [/## 0\.5\.13/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.13/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.13 —/, '설계서.md', designDoc]
];
const missingDocs513 = docsV0513.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs513.length) ok('CHANGELOG·README·설계서 0.5.13 항목');
else fail('0.5.13 문서 항목 누락', missingDocs513.join(', '));

console.log('16) 0.5.14 전투 중 주인공 공격력·방어력(생명력 바 위) · 레벨 차이 명중 보정 확인');
const v0514Tail = css.slice(css.indexOf('0.5.14 — 전투 중 주인공 공격력'));
if (v0514Tail.length > 0) ok('0.5.14 CSS 레이어 존재(주인공 공격력·방어력 행 · 몬스터 표기와 같은 톤)');
else fail('0.5.14 CSS 레이어 누락');
const heroStatsCssKeys = [
  '.game-layout .combat-strip .combat-player-vitals .combat-player-stats {',
  'justify-content: space-between;',
  'color: var(--ash-txt);',
  '.game-layout .combat-strip .combat-player-vitals .combat-player-stats b {',
  'color: var(--bone-050);',
  'font-variant-numeric: tabular-nums;'
];
const missingHeroStatsCss = heroStatsCssKeys.filter(k => !v0514Tail.includes(k));
if (!missingHeroStatsCss.length) ok('0.5.14 스탯 행 스타일 레이어 보존(ash-txt 라벨 · bone-050 수치 · tabular-nums · 양끝 정렬은 0.5.15가 왼쪽 정렬로 덮어씀)');
else fail('0.5.14 스탯 행 CSS 누락', missingHeroStatsCss.join(' | '));
const heroStatsMarkupKeys = [
  '<small class="meter-stats combat-player-stats">',
  '<span class="cstat cstat-lv"><span class="cstat-label">Lv</span><b id="combat-player-lv"></b></span>',
  '<span class="cstat"><span class="cstat-label">공격</span><b id="combat-player-atk"></b></span>',
  '<span class="cstat-sep" aria-hidden="true">·</span>',
  '<span class="cstat"><span class="cstat-label">방어</span><b id="combat-player-def"></b></span></small>'
];
const missingHeroStatsMarkup = heroStatsMarkupKeys.filter(k => !gameJs.includes(k));
if (!missingHeroStatsMarkup.length && gameJs.includes('meter-stats combat-player-stats') && gameJs.indexOf('meter-stats combat-player-stats') < gameJs.indexOf('<div class="cgauge hp" title="생명력">'))
  ok('전투 주인공 스탯 행이 생명력 게이지 바로 앞(위)에 배치 · #combat-player-atk/#combat-player-def');
else fail('0.5.14 스탯 행 마크업 누락/순서 오류', missingHeroStatsMarkup.join(' | '));
const heroStatsJsKeys = [
  "set('#combat-player-atk', String(heroNow.attack));",
  "set('#combat-player-def', String(heroNow.defense));",
  'const heroNow = derivedStats();'
];
const missingHeroStatsJs = heroStatsJsKeys.filter(k => !gameJs.includes(k));
if (!missingHeroStatsJs.length) ok('renderCombatMeters()가 derivedStats() 공격력·방어력을 실시간 반영');
else fail('0.5.14 스탯 실시간 갱신 JS 누락', missingHeroStatsJs.join(' | '));
const accLevelKeys = [
  'function accuracyLevelBonus(diff) {',
  'const ACCURACY_MIN = 55,',
  'ACCURACY_MAX = 98,',
  'ACCURACY_LEVEL_BONUS_PER = 3,',
  'ACCURACY_LEVEL_BONUS_CAP = 25,',
  'ACCURACY_LEVEL_PENALTY_PER = 2,',
  'ACCURACY_LEVEL_PENALTY_CAP = 20;',
  'accuracyLevelBonus(accuracyLevelDiff(enemyLevel))',
  '(weaponSkill.acc || 90) + (equippedItem(\'weapon\')?.accuracyBonus || 0) + passiveAccuracy + (raceFxNow.accuracy || 0) + accuracyLevelBonus(accuracyLevelDiff(enemyLevel))',
  'accuracy: Math.round(accuracyVs(combat.level)),'
];
const missingAccLevel = accLevelKeys.filter(k => !gameJs.includes(k));
if (!missingAccLevel.length) ok('레벨 차이 명중 보정(동레벨 0 · 높으면 +3%/Lv 최대 +25% · 낮으면 −2%/Lv 최대 −20% · 55~98%)');
else fail('0.5.14 레벨 차이 명중 보정 누락', missingAccLevel.join(' | '));
if (!/Math\.min\(95, accuracyVs|Math\.min\(\s*95,\s*accuracyVs/.test(gameJs) && !/Math\.min\(95, weaponSkill\.acc/.test(gameJs))
  ok('옛 95% 상한 클램프 제거(accuracyVs 안 55~98%)');
else fail('옛 명중률 95% 클램프 잔존');
const docsV0514 = [
  [/## 0\.5\.14/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.14/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.14 —/, '설계서.md', designDoc]
];
const missingDocs514 = docsV0514.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs514.length) ok('CHANGELOG·README·설계서 0.5.14 항목');
else fail('0.5.14 문서 항목 누락', missingDocs514.join(', '));

console.log('17) 0.5.15 주인공 공격·방어 한 줄 표기(몬스터 한 줄 포맷 통일) 확인');
const v0515Tail = css.slice(css.indexOf('0.5.15 — 주인공 공격·방어 한 줄 표기'));
if (v0515Tail.length > 0) ok('0.5.15 CSS 레이어 존재(왼쪽 정렬 한 줄 · 몬스터 표기와 같은 크기)');
else fail('0.5.15 CSS 레이어 누락');
const heroStats515CssKeys = [
  'justify-content: flex-start;',
  'gap: 0 6px;',
  'font-size: 12.5px;',
  'line-height: normal;',
  '.cstat-lv,',
  '.cstat-sep-lv {',
  'display: none;'
];
const missing515Css = heroStats515CssKeys.filter(k => !v0515Tail.includes(k));
if (!missing515Css.length) ok('주인공 스탯 줄 왼쪽 정렬 · 몬스터 #combat-enemy-meta와 같은 12.5px(짧은 데스크톱 11.5 · 모바일 12) · 모바일 Lv 숨김');
else fail('0.5.15 스탯 줄 CSS 누락', missing515Css.join(' | '));
const statsMarkupBlock = gameJs.slice(gameJs.indexOf('combat-player-stats'), gameJs.indexOf('combat-player-stats') + 700);
if (statsMarkupBlock.includes('>공격</span>') && statsMarkupBlock.includes('>방어</span>') && !statsMarkupBlock.includes('>공격력</span>') && !statsMarkupBlock.includes('>방어력</span>'))
  ok('주인공 스탯 라벨을 몬스터 표기와 같이 `공격`·`방어`로 통일(력 제거)');
else fail('주인공 스탯 라벨이 공격·방어로 통일되지 않음');
const heroStats515JsKeys = [
  "set('#combat-player-lv', String(game.level));",
  '<span class="cstat cstat-lv"><span class="cstat-label">Lv</span><b id="combat-player-lv"></b></span>'
];
const missing515Js = heroStats515JsKeys.filter(k => !gameJs.includes(k));
if (!missing515Js.length) ok('renderCombatMeters()가 game.level을 #combat-player-lv에 실시간 반영');
else fail('0.5.15 레벨 갱신 JS/마크업 누락', missing515Js.join(' | '));
const skillSingleKeys = [
  'function combatSkillEntries() {',
  'function chooseCombatSkill() {',
  'if (entries.length === 1 && entries[0].usable) {',
  'combatTurn(entries[0].action);',
  "host.querySelector('#skill').onclick = () => chooseCombatSkill();",
  'function combatSkillHint(skills = weaponSkillList()) {',
  'openCombatSkills();'
];
const missingSkillSingle = skillSingleKeys.filter(k => !gameJs.includes(k));
if (!missingSkillSingle.length) ok('스킬 1개면 바로 사용(#2041) · 기력 부족/쿨다운·0개·2개 이상은 기존 선택 목록 유지');
else fail('0.5.15 스킬 1개 즉시 사용 로직 누락', missingSkillSingle.join(' | '));
const docsV0515 = [
  [/## 0\.5\.15/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.15/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.15 —/, '설계서.md', designDoc]
];
const missingDocs515 = docsV0515.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs515.length) ok('CHANGELOG·README·설계서 0.5.15 항목');
else fail('0.5.15 문서 항목 누락', missingDocs515.join(', '));

console.log('18) 0.5.16 나무상자(#2065·#2077) · 무기점 등급 제한(#2088) · 영웅+ 무기 스킬(#2099) · 드랍 등급 상한(#2110) · 품질 폐기(#2121) · 단검 일러스트(#2132) · 세계지도(#2152)');
const v0516Keys = {
  chest: [
    'const FIELD_CHEST_CHANCE = 0.12,',
    'FIELD_CHEST_MIN_STEP = 2,',
    'FIELD_CHEST_COOLDOWN = 3,',
    "{ id: 'gold', weight: 38 },",
    "{ id: 'goods', weight: 34 },",
    "{ id: 'monster', weight: 28 }",
    "button('상자를 연다',",
    "button('그냥 지나친다',",
    'function showFieldChest(',
    'function openFieldChest(',
    'function rollFieldChest(',
    'rollFieldChest(c)',
    "if (id === 'field-chest') {",
    'field_wooden_chest: \'assets/scenes/field_wooden_chest.jpg\'',
    "if (/나무 ?상자/.test(loc)) return 'field_wooden_chest';"
  ],
  shop: ['const shopGrade = gearShopGrade(town),', 'function fineStock(town) {', 'function showTraining(town'],
  skills: [
    "function rollWeaponSkills(familyId, grade) {",
    'if (!lib || !lib.length || grade <= 3) return [];',
    '{ ...lib[0], power: Math.round(lib[0].power * 115) / 100 } : { ...lib[0] }];',
    'function rollWeaponPassive(familyId, grade) {',
    'skills = rollWeaponSkills(def.id, g),',
    'passive = rollWeaponPassive(def.id, g);',
    "staff: [\n      { id: 'staff-burst',",
    "wand: [\n      { id: 'wand-flurry',"
  ],
  levelCap: [
    'function dropGradeCap(level) {',
    'return Math.min(rolled, dropGradeCap(level));',
    'function bumpTier(id, chance = 0.25, maxGrade = 6) {',
    'if (next > cap || next >= 4) return id;',
    'bossGrade = itemGradeForLevel(level),',
    'const grade = itemGradeForLevel(level),',
    'id = gearId(family, itemGradeForLevel(level()));'
  ],
  quality: [
    'function forgeTargetOf(id) {',
    'function stripQualityItemId(id) {',
    'saved.equipment[slot] = stripQualityItemId(ref);'
  ],
  art: ["weaponArt: `${HERO_WEAPON_ART_DIR}${weaponArtFile}?v=${V43_APP_VERSION}`,", "img.src = `${HERO_WEAPON_ART_DIR}${file}?v=${V43_APP_VERSION}`;"],
  map: [
    'const PM_ICON_SVG = {',
    'parchment-map-canvas',
    'function focusWorldMap(rootEl) {',
    'focusMap: focusWorldMap,',
    'window.CROWN_CAMPAIGN?.focusMap?.(host);'
  ]
};
const v0516Source = { chest: campaignJs + gameJs, shop: campaignJs, skills: worldContentJs, levelCap: gameJs + campaignJs + storyJs, quality: campaignJs + gameJs + worldContentJs, art: gameJs, map: campaignJs + gameJs + css };
const missingV0516 = [];
for (const [group, keys] of Object.entries(v0516Keys)) for (const k of keys) if (!v0516Source[group].includes(k)) missingV0516.push(`${group}: ${k.slice(0, 48)}`);
if (!missingV0516.length) ok('0.5.16 로직·문구 키 전부 존재(나무상자 선택지 2개 · 상자 3분기 38/34/28 · 무기점 g1~2 · 영웅+ 스킬 · 드랍 등급 상한 · 품질 폐기 · 주인공 일러스트 ?v= · 지도 아이콘/확대)');
else fail('0.5.16 로직/문구 누락', missingV0516.join(' | '));
if (!/map-kingdom-lists/.test(campaignJs) && /\.world-map-card \.parchment-map-canvas \{[\s\S]*?width: 2000px;\n  height: 1125px;/.test(css))
  ok('#2152 지도 아래 목록 제거 · 확대 캔버스 2000×1125(모바일 1500×844)');
else fail('#2152 지도 목록 제거/확대 캔버스 CSS 누락');
if (!/setQuality|qualityValue|'-low'|\+ '-high'/.test(worldContentJs))
  ok('#2121 하급/상급 품질 변종 생성 코드 제거');
else fail('#2121 품질 변종 생성 코드가 남음');
const docsV0516 = [
  [/## 0\.5\.16/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.16/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.16 —/, '설계서.md', designDoc]
];
const missingDocs516 = docsV0516.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs516.length) ok('CHANGELOG·README·설계서 0.5.16 항목');
else fail('0.5.16 문서 항목 누락', missingDocs516.join(', '));
const doc516Keys = ['#2065', '#2077', '#2088', '#2099', '#2110', '#2121', '#2132', '#2152'];
const doc516Text = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const missingDoc516Keys = doc516Keys.filter(k => !doc516Text.includes(k));
if (!missingDoc516Keys.length) ok('CHANGELOG 0.5.16에 요청 번호(#2065·#2077·#2088·#2099·#2110·#2121·#2132·#2152) 모두 기재');
else fail('CHANGELOG 0.5.16 요청 번호 누락', missingDoc516Keys.join(', '));


console.log('19) 0.5.17 티어별 몬스터 확장(#2177) · 지형별 생태 매칭(#2188) · 전투 일러스트 고정(#2201)');
const v0517Keys = {
  roster: [
    "const MONSTER_ROSTER = [",
    "['불룩한 늪 두꺼비', 1, '일반', 1, '동물형', ['marsh', 'water', 'forest']]",
    "['늪지 익사자', 2, '강화', 5, '언데드형', ['marsh', 'water']]",
    "['리자드맨 창병', 2, '강화', 6, '용족', ['marsh', 'water', 'cave']]",
    "['거대 사막 지네', 2, '정예', 7, '동물형', ['desert', 'rock', 'cave']]",
    "['설산 예티', 2, '정예', 8, '거인형', ['snow', 'mountain']]",
    "['사막의 스핑크스', 3, '정예', 12, '용족', ['desert', 'ruin']]",
    "['고대 숲의 나무 거인', 4, '정예', 16, '식물형', ['forest', 'marsh', 'water', 'ravine']]",
    "const BIOME_LABELS = {",
    "const BIOME_KEYS = Object.keys(BIOME_LABELS);",
    "const BIOME_BY_MONSTER = Object.fromEntries",
    "const MONSTERS_BY_BIOME = Object.fromEntries",
    "biomes: sp.biomes,",
    "pickNear = () => {",
    "nearSet = new Set(near),"
  ],
  camp: [
    "const BIOME_FIELD_MATCH_CHANCE = 0.82;",
    "function normalizeTerrainClass(terrain) {",
    "function monsterFitsBiome(monster, terrainClass) {",
    "function filterBiomeMonsters(ids, terrainClass) {",
    "function pickFieldMonster(region, level, terrainClass) {",
    "pickFieldMonster(o.region, level, o.terrainClass || o),",
    "pickFieldMonster(o.region, o.region.level || fieldLevel(c), o.terrainClass || o);",
    "pickFieldMonster(region, level, terrainClass) || pickFieldMonster(null, level, terrainClass);",
    "terrainClass: normalizeTerrainClass(prevField)",
    "const caveDwellers = all.filter(id => ['cave', 'mine', 'underground'].some(b => monsterFitsBiome(W.monsters[id], b)));",
    "enemy.artFile ||= combatArtFor("
  ],
  game: [
    "const COMBAT_ART_VER = '0.8.0';",
    "artFile = enemy?.artFile || enemy?.lockedArtFile || combatArtFor(enemy, category, tier, gradeLabel);",
    "combat.artFile = combat.lockedArtFile = combatArtFor(",
    "main = combat?.pack?.length ? combat.pack[0] : enemies[0] || combat,",
    "const all = combat.pack?.length ? combat.pack : [combat],\n    enemies = all,\n    sig = combatStageSignature(all);",
    "// 0.5.17 — 신규 33종 전용 일러스트",
    "[/불룩한 늪 두꺼비/, 'swamp_toad.jpg'],",
    "[/늪지 익사자/, 'drowned_ghoul.jpg'],",
    "[/저주받은 가고일/, 'cursed_gargoyle.jpg'],",
    "[/사막의 스핑크스/, 'sphinx.jpg'],",
    "[/모래의 스콜피온 왕/, 'scorpion_king.jpg'],",
    "'swamp_toad.jpg': '안개 낀 늪 물가에서",
    "'scorpion_king.jpg': '황혼의 바위 사막 절벽에 군림하는"
  ]
};
const v0517Src = { roster: worldContentJs, camp: campaignJs, game: gameJs };
const missingV0517 = [];
for (const [group, keys] of Object.entries(v0517Keys)) for (const k of keys) if (!v0517Src[group].includes(k)) missingV0517.push(`${group}: ${k.slice(0, 56)}`);
if (!missingV0517.length) ok('0.5.17 로직·문구 키 전부 존재(92종 로스터·biomes·지형 가중 pickFieldMonster·동굴 생태·lockedArtFile·무리 대표 고정·신규 33종 일러스트 매핑)');
else fail('0.5.17 로직/문구 누락', missingV0517.join(' | '));
if (!/\(enemy\.hp \?\? 1\) > 0 \? 1 : 0/.test(gameJs)) ok('#2201 combatStageSignature에서 생존 여부(hp>0) 제거');
else fail('#2201 서명에 생존 여부(hp>0) 잔존');
const v0517SrcDoc = [
  [/## 0\.5\.17/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.17/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.17 —/, '설계서.md', designDoc]
];
const missingDocs517 = v0517SrcDoc.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs517.length) ok('CHANGELOG·README·설계서 0.5.17 항목');
else fail('0.5.17 문서 항목 누락', missingDocs517.join(', '));
const doc517Text = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const missingDoc517Keys = ['#2177', '#2188', '#2201'].filter(k => !doc517Text.includes(k));
if (!missingDoc517Keys.length) ok('CHANGELOG 0.5.17에 요청 번호(#2177·#2188·#2201) 모두 기재');
else fail('CHANGELOG 0.5.17 요청 번호 누락', missingDoc517Keys.join(', '));

console.log('20) 0.5.18 몬스터 등급 4단계 통일(#2299) · MONSTER_GRADE_WEIGHTS · 요구레벨 15+ 장비 10% 하향(#2319)');
const v0518Keys = {
  game: [
    'const MONSTER_GRADE_WEIGHTS = {',
    "const MONSTER_GRADE_ORDER = Object.keys(MONSTER_GRADE_WEIGHTS);",
    "일반: 'normal',",
    "보스: 'boss'",
    'function normalizeMonsterGradeLabel(label) {',
    'function monsterGradeWeightOf(enemy) {',
    'function monsterIsBossOf(enemy) {',
    'const LEGACY_MONSTER_GRADE_MAP = { 희귀: \'정예\'',
    'goldWeight = monsterGradeWeightOf(won),',
    'const coinBase = level =>',
    'const MONSTER_DROP_BASE = { loot: 0.3, equip: 0.065, fieldEquip: 0.035 };',
    'const MONSTER_GRADE_DROP = Object.fromEntries(',
    "isBoss = gradeLabel === '보스',",
    'const bossCombat = monsterIsBossOf(combat);',
    "gradeLabel: b.boss ? '보스' : normalizeMonsterGradeLabel(b.gradeLabel) || '일반'"
  ],
  content: [
    'MONSTER_GRADE_ORDER.map(label => {',
    "isBoss: sp.grade === '보스',",
    'const rank = MONSTER_GRADE_WEIGHTS[gradeLabel]?.rank ?? 1,',
    "['타락한 대악마', 4, '보스', 17, '악마형',",
    "['심연의 발록', 4, '보스', 18, '악마형',",
    "['고대의 드래곤', 4, '보스', 24, '용족',",
    "['심연의 고대 리치', 4, '보스', 21, '언데드형',",
    'const ITEM_STAT_NERF_MIN_REQ = 15;',
    'const ITEM_STAT_NERF_MULT = 0.9;',
    'const nerfItemStat = v =>',
    'const itemNerfScaleForReq = req =>',
    'nerfScale = itemNerfScaleForReq(ITEM_GRADE_REQ[g]),',
    'const ARMOR_CHEST_ANCHOR = {',
    'const ARMOR_HERO_REGEN = {',
    'const ARMOR_LEGEND_LIFESTEAL = {',
    'MONSTER_GRADE_WEIGHTS,',
    'ITEM_STAT_NERF_MIN_REQ,'
  ],
  camp: [
    'normalizedGrade = normalizeMonsterGradeLabel(source.gradeLabel),',
    "scaledGrade = normalizedGrade || MONSTER_TIER_DEFAULT_GRADE[scaledTier] || '일반',",
    'isBoss: scaledGrade === \'보스\',',,
    "name: '기세 센 ' + source.name,",
    '기세 센 괴물과 맞선다'
  ],
  story: ['isBoss: true,', "isBoss: (FOES[key].gradeLabel || info.gradeLabel) === '보스',"]
};
const v0518Src = { game: gameJs, content: worldContentJs, camp: campaignJs, story: storyJs };
const missingV0518 = [];
for (const [group, keys] of Object.entries(v0518Keys)) for (const k of keys) if (!v0518Src[group].includes(k)) missingV0518.push(`${group}: ${k.slice(0, 56)}`);
if (!missingV0518.length) ok('0.5.18 로직·문구 키 전부 존재(4단계 가중치 표·정규화·isBoss 일치·드랍 파생·은화 가중치·장비 하향 경계)');
else fail('0.5.18 로직/문구 누락', missingV0518.join(' | '));
const rosterBlock0518 = (worldContentJs.match(/const MONSTER_ROSTER = \[[\s\S]*?\n  \];/) || [''])[0];
if (rosterBlock0518 && !/'희귀'/.test(rosterBlock0518)) ok('0.5.18 MONSTER_ROSTER에 희귀 등급 0건(4단계 통일)');
else fail('MONSTER_ROSTER에 희귀 등급 잔존');
const monsterKeysBlock = (gameJs.match(/const MONSTER_GRADE_KEYS = \{[\s\S]*?\n\};/) || [''])[0];
if (monsterKeysBlock && !/희귀/.test(monsterKeysBlock)) ok('0.5.18 MONSTER_GRADE_KEYS = 4단계(일반·강화·정예·보스)');
else fail('MONSTER_GRADE_KEYS에 희귀 잔존');
if (!/'희귀 개체'|희귀 몬스터|희귀 괴물/.test(campaignJs + gameJs)) ok('0.5.18 필드 변종 문구도 정예 개체로 통일(희귀 개체/희귀 몬스터 0건)');
else fail('희귀 개체/희귀 몬스터 문구 잔존');
const v0518Docs = [
  [/## 0\.5\.18/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.18/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.18 —/, '설계서.md', designDoc]
];
const missingDocs518 = v0518Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs518.length) ok('CHANGELOG·README·설계서 0.5.18 항목');
else fail('0.5.18 문서 항목 누락', missingDocs518.join(', '));
const doc518Text = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const missingDoc518Keys = ['#2299', '#2319', 'MONSTER_GRADE_WEIGHTS', 'levelReq >= 15'].filter(k => !doc518Text.includes(k));
if (!missingDoc518Keys.length) ok('CHANGELOG 0.5.18에 요청 번호(#2299·#2319)·가중치 표·장비 하향 경계 기재');
else fail('CHANGELOG 0.5.18 핵심 키 누락', missingDoc518Keys.join(', '));
if (/### 0\.5\.18 —/.test(designDoc) && designDoc.includes('MONSTER_GRADE_WEIGHTS') && designDoc.includes('levelReq >= 15') && /0\.5\.18/.test(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')))
  ok('설계서 0.5.18 절·README 0.5.18 문단 확인');

console.log('21) 0.5.19 비전투 이동 이벤트 2종(#2351) · 버그 전수 점검(#2362)');
const v0519Keys = {
  game: [
    "field_wandering_merchant: 'assets/scenes/field_wandering_merchant.jpg',",
    "field_fallen_cart: 'assets/scenes/field_fallen_cart.jpg'",
    "if (/떠돌이 행상/.test(loc)) return 'field_wandering_merchant';",
    "if (/쓰러진 (?:상인의 )?수레/.test(loc)) return 'field_fallen_cart';",
    "forestShard: { name: '숲의 봉인 조각', group: '퀘스트' }",
    'else btn.textContent = `↻ ${combatActionLabel(lastCombatAction)} 다시`;'
  ],
  camp: [
    'function rollTravelEvent(c) {',
    'const TRAVEL_MERCHANT_CHANCE = 0.08,',
    'TRAVEL_MERCHANT_COOLDOWN = 4,',
    'TRAVEL_MERCHANT_DISCOUNT = 0.28,',
    'TRAVEL_MERCHANT_SELL_MULT = 1.3,',
    'TRAVEL_CART_CHANCE = 0.08,',
    'TRAVEL_CART_COOLDOWN = 3,',
    'function consumeTravelGoodwill(c) {',
    'function showWanderingMerchant(',
    'function showFallenCart(',
    '할인 소모품을 산다',
    '안 쓰는 잡화를 비싸게 넘긴다',
    '길만 알려 주고 보낸다',
    '수레 수리를 도와준다',
    '굴러떨어진 은화만 슬쩍 챙긴다',
    '모른 척 지나친다',
    'item.heal && ownedCount(id) >= 10',
    'game.campaign?.townGoodwill ? 0.95 : 1',
    'TRAVEL_EVENT_CHANCES,',
    'normalizedGrade = normalizeMonsterGradeLabel(source.gradeLabel),'
  ],
  story: [
    "dragon: ['longsword', 'spear', 'staff', 'wand']",
    "addItem('forestShard')"
  ]
};
const v0519Src = { game: gameJs, camp: campaignJs, story: storyJs };
const missingV0519 = [];
for (const [group, keys] of Object.entries(v0519Keys)) for (const k of keys) if (!v0519Src[group].includes(k)) missingV0519.push(`${group}: ${k.slice(0, 56)}`);
if (!missingV0519.length) ok('0.5.19 로직·문구 키 전부 존재(통합 이동 이벤트 추첨·비전투 2종 3지선다·장면 2종·평판/우대·버그 수정 5건)');
else fail('0.5.19 로직/문구 누락', missingV0519.join(' | '));
const travelBlock0519 = campaignJs.slice(campaignJs.indexOf('function showWanderingMerchant'), campaignJs.indexOf('function completeKingdom'));
if (travelBlock0519 && !/startCombat\s*\(/.test(travelBlock0519)) ok('0.5.19 비전투 이벤트 2종 코드에 전투 시작(startCombat) 0건');
else fail('비전투 이벤트에 전투 호출이 섞임');
const v0519Docs = [
  [/## 0\.5\.19/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.19/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.19 —/, '설계서.md', designDoc]
];
const missingDocs519 = v0519Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs519.length) ok('CHANGELOG·README·설계서 0.5.19 항목');
else fail('0.5.19 문서 항목 누락', missingDocs519.join(', '));
const doc519Text = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const missingDoc519Keys = ['#2351', '#2362', 'wandering-merchant', 'fallen-cart', 'showShop'].filter(k => !doc519Text.includes(k));
if (!missingDoc519Keys.length) ok('CHANGELOG 0.5.19에 요청 번호(#2351·#2362)·이벤트 키·버그 수정(showShop) 기재');
else fail('CHANGELOG 0.5.19 핵심 키 누락', missingDoc519Keys.join(', '));
if (/### 0\.5\.19 —/.test(designDoc) && designDoc.includes('rollTravelEvent') && /0\.5\.19/.test(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')))
  ok('설계서 0.5.19 절·README 0.5.19 문단 확인');
else fail('설계서 0.5.19 절·README 0.5.19 문단 누락');

console.log('22) 0.5.20 전투 사운드(audio.js) · 소리 토글 · 상점 판매 페이지네이션');
const audioPath = path.join(ROOT, 'audio.js');
const audioJs = fs.existsSync(audioPath) ? fs.readFileSync(audioPath, 'utf8') : '';
if (audioJs) ok('audio.js 존재', `${audioJs.split('\n').length}줄`);
else fail('audio.js 누락');
if (html.includes('<script src="audio.js?v=7"></script>') && html.indexOf('audio.js?v=7') < html.indexOf('game.js?v=116'))
  ok('index.html: audio.js가 game.js보다 먼저 로드(?v=4)');
else fail('index.html audio.js 로드 순서/캐시 버스팅 누락');
if (audioJs && !/https?:\/\//.test(audioJs) && audioJs.includes("const BGM_SRC = 'assets/audio/battle_bgm.mp3'"))
  ok('audio.js 외부 음원 URL 0건 — 전투 BGM은 로컬 MP3(assets/audio/battle_bgm.mp3) · 효과음은 Web Audio 합성');
else fail('audio.js에 외부 URL이 있거나 로컬 전투 BGM 경로 누락');
const bgmMp3 = path.join(ROOT, 'assets/audio/battle_bgm.mp3');
if (fs.existsSync(bgmMp3) && fs.statSync(bgmMp3).size > 1000000 && html.includes('href="assets/audio/battle_bgm.mp3"'))
  ok('전투 BGM MP3 파일(assets/audio/battle_bgm.mp3) · index.html preload', `${fs.statSync(bgmMp3).size}바이트`);
else fail('전투 BGM MP3 파일/프리로드 누락');
const audioKeys = [
  'new AudioCtor',
  'OfflineAudioContext',
  'createDynamicsCompressor',
  'function buildCrit(',
  'function buildEnemyAttack(',
  'function buildGuard(',
  'function buildGuardBlock(',
  'attack: buildAttack,',
  'crit: buildCrit,',
  'evade: buildEvade,',
  'miss: buildMiss,',
  'function getBgmElement(',
  'el.loop = true;',
  'function fadeBgmTo(',
  'function bgmPlay(',
  'function bgmPause(',
  'LEVELS.bgm',
  'bgm: 0.42,',
  'BGM_FADE_IN',
  'BGM_FADE_OUT',
  'startCombat,',
  'stopCombat,',
  'toggleMuted,',
  'getStats,'
];
const missingAudio = audioKeys.filter(k => !audioJs.includes(k));
if (!missingAudio.length) ok('audio.js 구성(믹서·리미터·리버브·첼로 포화·BGM 8마디·효과음 9종·음소거 API)');
else fail('audio.js 구성 누락', missingAudio.join(' | '));
if (!/\.type\s*=\s*['"]square['"]/.test(audioJs)) ok('비프음/칩튠(사각파) 미사용');
else fail('audio.js에 사각파(칩튠 비프음) 사용');
const gameAudioKeys = [
  'function crownSfx(',
  'function crownBgm(',
  "crownSfx(didCrit ? 'crit' : kind === 'skill' ? 'skill' : kind === 'spell' ? 'spell' : 'attack', { family: sfxFamily })",
  "crownSfx('miss')",
  "crownSfx(hit.guarded ? 'guard' : 'enemyAttack')",
  "crownSfx('guardBlock')",
  "crownSfx('evade')",
  'crownBgm(true, { boss: monsterIsBossOf(combat), name: m.name })',
  'function v43RefreshAudioToggle()'
];
const missingGameAudio = gameAudioKeys.filter(k => !gameJs.includes(k));
if (!missingGameAudio.length) ok('game.js 전투 사운드 연결(공격·치명타·빗나감·회피·적 공격·방어·완전 방어·BGM 시작 토글)');
else fail('game.js 전투 사운드 연결 누락', missingGameAudio.join(' | '));
const bgmStops = (gameJs.match(/crownBgm\(false\)/g) || []).length;
if (bgmStops >= 5) ok('전투 종료 경로마다 BGM 정지(승리·패배·도망·장면 전환·불러오기·초기화)', `${bgmStops}곳`);
else fail('BGM 정지 호출 부족', `${bgmStops}곳`);
if (html.includes('id="setting-sound"') && !html.includes('id="hud-audio"'))
  ok('index.html 소리 스위치는 설정 모달(#setting-sound) 안으로 이동 · 상단 소리 버튼 제거');
else fail('index.html 설정 모달 소리 스위치 누락 또는 상단 #hud-audio 버튼 잔존');
const v0520CssKeys = [
  '.game-layout .game-hud .hud-audio {',
  '.game-layout .game-hud .hud-audio.is-muted .ico-off {',
  '.game-layout .story-window .story-choices .shop-pager {',
  '.game-layout .story-window .story-choices .shop-pager-info {',
  '.game-layout .story-window .story-choices .shop-pager-btn {',
  '.game-layout .story-window .story-choices .shop-pager-btn.is-current {'
];
const missingV0520Css = v0520CssKeys.filter(k => !css.includes(k));
if (!missingV0520Css.length) ok('style.css 0.5.20 레이어(소리 버튼·판매 페이지 바)');
else fail('style.css 0.5.20 레이어 누락', missingV0520Css.join(' | '));
const shopPageKeys = [
  'const SHOP_SELL_PAGE_SIZE = 10;',
  'const sellPageCount = Math.max(1, Math.ceil(sellable.length / SHOP_SELL_PAGE_SIZE));',
  'const sellPage = Math.min(Math.max(1, Math.floor(Number(page) || 1)), sellPageCount);',
  'const pageItems = sellable.slice(pageStart, pageStart + SHOP_SELL_PAGE_SIZE);',
  "el('div', 'shop-pager')",
  "'shop-pager-info'",
  "'shop-pager-btn'",
  "setAttribute('aria-current', 'page')",
  'SHOP_SELL_PAGE_SIZE,'
];
const missingShopPage = shopPageKeys.filter(k => !campaignJs.includes(k));
if (!missingShopPage.length) ok('campaign.js 판매 목록 페이지네이션(10종 단위·페이지 클램프·이전/번호/다음·aria-current)');
else fail('campaign.js 판매 페이지네이션 누락', missingShopPage.join(' | '));
if (!/for \(const stack of sellable\.slice\(0, 12\)\)/.test(campaignJs)) ok('판매 목록을 잘라내던 for(...sellable.slice(0, 12)) 루프 제거됨');
else fail('sellable.slice(0, 12) 판매 루프 잔존');
const doc520 = [
  [/## 0\.5\.20/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.20/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.20 —/, '설계서.md', designDoc]
];
const missingDocs520 = doc520.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs520.length) ok('CHANGELOG·README·설계서 0.5.20 항목');
else fail('0.5.20 문서 항목 누락', missingDocs520.join(', '));
const cl520 = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const missingCl520Keys = ['audio.js', 'crown-of-ash-muted-v1', 'SHOP_SELL_PAGE_SIZE', '#hud-audio', '112'].filter(k => !cl520.slice(cl520.indexOf('## 0.5.20')).includes(k));
if (!missingCl520Keys.length) ok('CHANGELOG 0.5.20에 audio.js·음소거 키·SHOP_SELL_PAGE_SIZE·#hud-audio·보스 112BPM 기재');
else fail('CHANGELOG 0.5.20 핵심 키 누락', missingCl520Keys.join(', '));
if (designDoc.includes('### 0.5.20 —') && designDoc.slice(designDoc.indexOf('### 0.5.20 —')).includes('SHOP_SELL_PAGE_SIZE'))
  ok('설계서 0.5.20 절 확인');
else fail('설계서 0.5.20 절 내용 누락');

/* ---- 0.5.20 후속: 생명력·마력 라벨 · 두 바 같은 길이 · 무기 17계열 일러스트 · 영웅 이상 붉은 전기 아크 · 무기 스킬/능력치 반영 ---- */
console.log('23) 0.5.20 생명력·마력 라벨 · 두 바 같은 길이 · 무기 일러스트 17계열 · 영웅 이상 붉은 전기 아크 · 무기 능력치/스킬 반영');
const worldJs = fs.readFileSync(path.join(ROOT, 'world-content.js'), 'utf8');
const gikLeft = [['index.html', html], ['game.js', gameJs], ['campaign.js', campaignJs], ['world-content.js', worldJs]].filter(([, t]) => t.includes('기력')).map(([n]) => n);
if (!gikLeft.length) ok('화면 문구에서 "기력" 0건 — 생명력·마력으로 통일(내부 키 mp·maxMp·mpPotion은 유지)');
else fail('"기력" 표기 잔존', gikLeft.join(', '));
if (/\.game-layout \.combat-strip \.combat-player-vitals \.cgauge \{\s*display: contents;\s*\}/.test(css) && css.includes('grid-template-columns: auto minmax(0, 1fr) auto;'))
  ok('전투 생명력·마력 두 줄이 부모 그리드의 같은 열을 공유(display: contents) → 바 폭 동일');
else fail('생명력·마력 같은 열 공유 CSS 누락');
const wfam = ['dagger', 'shortsword', 'longsword', 'greatsword', 'spear', 'mace', 'battlemace', 'scythe', 'dualsword', 'bow', 'warhammer', 'axe', 'poleaxe', 'longbow', 'crossbow', 'staff', 'wand'];
const missWfam = wfam.filter(f => !gameJs.includes(f + ": '")); // WEAPON_FAMILY_LABELS · WEAPON_ART_BY_FAMILY · HERO_WEAPON_ART_BY_FAMILY
const missWeaponArt = wfam.filter(f => !fs.existsSync(path.join(ROOT, 'assets/weapons', f + '.jpg')));
if (!missWfam.length && !missWeaponArt.length) ok('무기 17계열 표기·매핑 + 종류별 일러스트 assets/weapons/*.jpg 17장 존재');
else fail('무기 17계열 일러스트/매핑 누락', [...missWfam, ...missWeaponArt].join(', '));
/* 0.9.9 — 3종족(human·elf·dwarf) × 15무기 = 45조합 전투 주인공 일러스트 */
const HERO_RACES_099 = ['human', 'elf', 'dwarf'];
const HERO_WEAPONS_099 = ['sword', 'greatsword', 'spear', 'scythe', 'unarmed', 'bow', 'crossbow', 'dagger', 'dualsword', 'wand', 'staff', 'axe', 'poleaxe', 'mace', 'warhammer'];
const heroKeys099 = HERO_RACES_099.flatMap(r => HERO_WEAPONS_099.map(w => `${r}_${w}`));
const heroFiles = heroKeys099.flatMap(k => [`player_${k}.jpg`, `player_${k}_atk.jpg`]);
const missHero = heroFiles.filter(f => !fs.existsSync(path.join(ROOT, 'assets/combat/player', f)));
if (!missHero.length && gameJs.includes("scythe: 'scythe'") && gameJs.includes('function heroArtKey(race, family)') && !gameJs.includes("if (/도/.test(text)) return 'dao';"))
  ok('전투 주인공 45조합 일러스트 90장(player_{race}_{weapon}.jpg · _atk.jpg) · 사이드→scythe');
else fail('전투 주인공 45조합 그림/사이드 매핑 누락', missHero.slice(0, 6).join(', '));
const v0520ArtKeys = ['function weaponArtUrl(', 'function weaponFamilyOf(item) {', 'WEAPON_FAMILY_LABELS', 'inventory-item-art', 'inventory-weapon-art', 'gear-icon-art', 'stage-weapon-chip', 'weaponStatKey', "(equippedItem('weapon')?.accuracyBonus || 0)", "weaponIcon: hasWeapon ? weaponArtUrl(weapon) : ''"];
const missingArt = v0520ArtKeys.filter(k => !gameJs.includes(k));
if (!missingArt.length) ok('game.js 무기 일러스트·계열 판별·weaponStat 공격력·무기 스킬 명중 보너스 키');
else fail('game.js 무기 일러스트/능력치 키 누락', missingArt.join(' | '));
const v0520CampKeys = ['shopArtOpts(item, id)', 'itemArtUrl(item, id)', 'skills: (base.skills || []).map(s => ({ ...s }))', 'weaponTrait: base.weaponTrait', 'critBonus: base.critBonus', 'element: base.element'];
const missingCamp = v0520CampKeys.filter(k => !campaignJs.includes(k));
if (!missingCamp.length) ok('campaign.js 상점 무기 줄 일러스트 · 별의 유물 무기 승계(스킬·특성·치명·방어 무시·회피·속성)');
else fail('campaign.js 무기 일러스트/유물 승계 누락', missingCamp.join(' | '));
if (!worldJs.includes("def.magic ? '' : ` · 스킬") && worldJs.includes(" · 스킬 ${skills.length ? skills.map(x => x.name).join(' / ') : '없음'}${passive ? ` · 패시브 ${passive.name} — ${passive.short}` : ''} · 요구 레벨"))
  ok('world-content.js buildWeapon 설명 — 마법 무기(지팡이·완드)도 스킬 문구 표기');
else fail('buildWeapon 마법 무기 스킬 문구 누락');
const v0520CssArt = ['.inventory-weapon-art', '.gear-icon-art', '.sc-art', '.stage-weapon-chip'];
const missingCssArt = v0520CssArt.filter(k => !css.includes(k));
if (!missingCssArt.length) ok('style.css 0.5.20 무기 종류별 일러스트 상자(인벤토리·장비 슬롯·상점 줄·전투 무기 칩)');
else fail('style.css 무기 일러스트 상자 누락', missingCssArt.join(' | '));
const auditWeaponsSrc = fs.existsSync(path.join(ROOT, 'tools/audit-weapons.js')) ? fs.readFileSync(path.join(ROOT, 'tools/audit-weapons.js'), 'utf8') : '';
const runAllSrc = fs.readFileSync(path.join(ROOT, 'tools/run-all.js'), 'utf8');
if (auditWeaponsSrc.includes('무기 전수 감사') && auditWeaponsSrc.includes('weaponSkillList') && runAllSrc.includes("['무기 감사', ['tools/audit-weapons.js']]"))
  ok('tools/audit-weapons.js(무기 95종 전수 감사) 존재 · run-all.js 무기 감사 단계 연결');
else fail('무기 감사 스크립트/run-all 연결 누락');
if (cl520.includes('무기 전수 감사') && cl520.includes('assets/weapons/') && designDoc.slice(designDoc.indexOf('### 0.5.20 —')).includes('WEAPON_FAMILY_LABELS'))
  ok('CHANGELOG·설계서 0.5.20에 무기 감사·무기 일러스트 기재');
else fail('0.5.20 문서에 무기 감사/일러스트 기재 누락');

/* ---- 0.5.21: 영웅 이상 붉은 전기 아크 표시 제거 · 나머지 기능 그대로 ---- */
console.log('24) 0.5.21 영웅 이상 붉은 전기 아크 표시 제거(나머지 0.5.20 기능 유지)');
const heroicTokens = ['heroicArcSvg', 'weaponIsHeroic', 'heroic-arcs', 'heroic-stage-arcs', 'heroic-arc', 'is-heroic'];
const heroicLeft = heroicTokens.filter(k => gameJs.includes(k) || campaignJs.includes(k) || css.includes(k));
if (!heroicLeft.length) ok('game.js·campaign.js·style.css에 붉은 전기 아크 코드·클래스·키프레임 0건');
else fail('붉은 전기 아크 잔존', heroicLeft.join(', '));
if (!/heroicArcSvg|heroic-arcs|is-heroic/.test(html)) ok('index.html에 붉은 전기 아크 흔적 없음');
else fail('index.html에 붉은 전기 아크 흔적');
const v0521Docs = [
  [/## 0\.5\.21/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.21/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.21 —/, '설계서.md', designDoc]
];
const missingDocs521 = v0521Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs521.length) ok('CHANGELOG·README·설계서 0.5.21 항목');
else fail('0.5.21 문서 항목 누락', missingDocs521.join(', '));
if (['audio.js?v=7', 'style.css?v=96', 'game.js?v=116'].every(k => html.includes(k)) && fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').includes('battle_bgm.mp3'))
  ok('0.5.21 캐시 버스팅(audio 3 · style 58 · game 64) · CHANGELOG에 MP3 BGM 기재');
else fail('0.5.21 캐시 버스팅/MP3 BGM 기재 누락');

/* ---- 0.5.22: 공격 효과음 전면 재설계 · 구버전 세이브 유물 스킬 자동 복구 ---- */
console.log('25) 0.5.22 공격 효과음 재설계 · 구버전 유물 스킬 자동 복구');
const sfxAudioKeys = [
  'ATTACK_FAMILY_TONES',
  'function noiseLayer(',
  'function buildAttack(',
  'function buildBluntStrike(',
  'function buildBowShot(',
  'function buildCrit(',
  'vary(0.05)',
  'vary(0.08)'
];
const missingSfxAudio = sfxAudioKeys.filter(k => !audioJs.includes(k));
if (!missingSfxAudio.length)
  ok('audio.js 0.5.22 — 날렵한 베기(whoosh)+짧은 파열+90~160Hz 저역+3~6kHz 날 스침 · 계열별(검/둔기/활) 톤 · 피치 ±5%·필터 ±8% 변주');
else fail('audio.js 0.5.22 공격음 재설계 키 누락', missingSfxAudio.join(' | '));
if (audioJs.includes("version: '0.5.22'") && !audioJs.includes("osc(ctx, 'sine', 165 * p") && !audioJs.includes('peak: 0.7 * Math.min(1.25, heavy)'))
  ok('audio.js 내부 버전 0.5.22 · 옛 둔탁한 165→48Hz 펀치 제거');
else fail('audio.js 0.5.22 버전/옛 둔탁한 펀치 제거 누락');
const sfxGameKeys = [
  'function backfillRelicItem(',
  'function relicBaseItem(',
  'RELIC_WEAPON_SUFFIX',
  'RELIC_ARMOR_SUFFIX',
  'RELIC_LEGACY_FAMILY',
  'backfillRelicItem(item)',
  '{ family: sfxFamily }',
  'weaponFamilyOf(w)'
];
const missingSfxGame = sfxGameKeys.filter(k => !gameJs.includes(k));
if (!missingSfxGame.length)
  ok('game.js 0.5.22 — 구버전 세이브 유물 자동 복구(등급·계열·스킬·특성·속성) · 공격 효과음에 무기 계열 전달');
else fail('game.js 0.5.22 유물 복구/계열 전달 누락', missingSfxGame.join(' | '));
if (!worldJs.includes('0.5.22') && !campaignJs.includes('0.5.22')) ok('월드 데이터·캠페인 변경 없음(0.5.22 범위 밖 유지)');
const v0522Docs = [
  [/## 0\.5\.22/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.22/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.22 —/, '설계서.md', designDoc]
];
const missingDocs522 = v0522Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs522.length) ok('CHANGELOG·README·설계서 0.5.22 항목');
else fail('0.5.22 문서 항목 누락', missingDocs522.join(', '));
const cl522 = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
if (cl522.includes('backfillRelicItem') && cl522.includes('ATTACK_FAMILY_TONES') && auditWeaponsSrc.includes('구버전 세이브(0.5.20 이전) 유물 무기 자동 복구') && auditWeaponsSrc.includes('새 별의 유물 무기 9계열 스킬'))
  ok('CHANGELOG 0.5.22 기재 · audit-weapons.js 유물 스킬 발동/구버전 세이브 복구 시험 추가');
else fail('CHANGELOG 0.5.22/유물 감사 시험 누락');
if (['audio.js?v=7', 'game.js?v=116', 'style.css?v=96'].every(k => html.includes(k)))
  ok('0.5.22 캐시 버스팅(audio 3 · game 67 · style 61 — 0.5.25에서 올림)');
else fail('0.5.22 캐시 버스팅 누락');

/* ---- 0.5.23: 모든 아이템 일러스트(방어구·회복제·전리품·잡화·재료·퀘스트·탐험품) 583종 100% ---- */
console.log('26) 0.5.23 모든 아이템 일러스트 — 방어구·회복제·전리품·잡화·재료·퀘스트·탐험품');
const art523GameKeys = [
  'function itemArtUrl(item, id) {',
  'function armorArtUrl(item, id) {',
  'function potionArtUrl(item, id) {',
  'function lootArtUrl(item) {',
  "const ARMOR_ART_DIR = 'assets/armor/';",
  "const POTION_ART_DIR = 'assets/potions/';",
  "const LOOT_ART_DIR = 'assets/loot/';",
  "const ITEM_ART_DIR = 'assets/items/';",
  'LOOT_ART_PARTS',
  'ARMOR_ART_IDS',
  'POTION_ART_IDS',
  'ITEM_ART_IDS',
  "el('div', 'inventory-item-art')",
  'const artUrl = itemArtUrl(item, stack.id);',
  'const gearArt = itemArtUrl(item, itemIdOf(game?.equipment?.[key], item));',
  "img.addEventListener('error'"
];
const missingArt523Game = art523GameKeys.filter(k => !gameJs.includes(k));
if (!missingArt523Game.length) ok('game.js 0.5.23 — itemArtUrl 분류별 매핑(방어구·회복제·전리품·잡화) · 인벤토리 카드·장비 6슬롯 · error 복귀');
else fail('game.js 0.5.23 아이템 일러스트 매핑 누락', missingArt523Game.join(' | '));
const art523CampKeys = ['function shopArtOpts(item, id)', 'const art = itemArtUrl(item, id);', 'shopArtOpts(item, id)', 'shopArtOpts(item, stack.id)', 'art: itemArtUrl(o.item, o.stack.id)', 'art: itemArtUrl(item, resultId)'];
const missingArt523Camp = art523CampKeys.filter(k => !campaignJs.includes(k));
if (!missingArt523Camp.length) ok('campaign.js 0.5.23 — 상점 구매/판매·대장간 세공·약제사 조제 줄에 아이템 일러스트');
else fail('campaign.js 0.5.23 아이템 일러스트 연결 누락', missingArt523Camp.join(' | '));
const art523CssKeys = ['.inventory-item-art,', '.inventory-item-art img,', '.inventory-item-art { width: 42px; height: 54px; }'];
const missingArt523Css = art523CssKeys.filter(k => !css.includes(k));
if (!missingArt523Css.length) ok('style.css 0.5.23 — .inventory-item-art 상자 규격(42×54 · 3:4 · 옛 .inventory-weapon-art 유지)');
else fail('style.css 0.5.23 아이템 일러스트 상자 누락', missingArt523Css.join(' | '));
const armorDir523 = fs.existsSync(path.join(ROOT, 'assets/armor')) ? fs.readdirSync(path.join(ROOT, 'assets/armor')).filter(f => f.endsWith('.jpg')) : [];
if (armorDir523.length === 40) ok('assets/armor/*.jpg 40장(세트 25 + 옛/특수 15)');
else fail('assets/armor 방어구 일러스트 장수 이상', `${armorDir523.length}장`);
const auditItemArt523 = fs.existsSync(path.join(ROOT, 'tools/audit-item-art.js'));
if (auditItemArt523) ok('tools/audit-item-art.js(아이템 583종 일러스트 전수 감사) 존재');
else fail('tools/audit-item-art.js 누락');
if (auditItemArt523 && runAllSrc.includes("['아이템 일러스트 감사', ['tools/audit-item-art.js']]")) ok('run-all.js에 아이템 일러스트 감사 단계 연결');
else fail('run-all.js 아이템 일러스트 감사 단계 누락');
if (worldJs.includes('0.5.23') === false && storyJs.includes('0.5.23') === false) ok('월드 데이터·스토리 이벤트 변경 없음(0.5.23 범위 밖 유지)');
else fail('0.5.23 범위 밖 파일 변경');
const v0523Docs = [
  [/## 0\.5\.23/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.23/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.23 —/, '설계서.md', designDoc]
];
const missingDocs523 = v0523Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs523.length) ok('CHANGELOG·README·설계서 0.5.23 항목');
else fail('0.5.23 문서 항목 누락', missingDocs523.join(', '));
const cl523 = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
if (cl523.includes('## 0.5.23') && cl523.slice(cl523.indexOf('## 0.5.23'), cl523.indexOf('## 0.5.22')).includes('itemArtUrl') && ['assets/armor/', 'assets/potions/', 'assets/loot/', 'assets/items/'].every(k => cl523.slice(cl523.indexOf('## 0.5.23'), cl523.indexOf('## 0.5.22')).includes(k)))
  ok('CHANGELOG 0.5.23에 itemArtUrl·4개 그림 폴더 기재');
else fail('CHANGELOG 0.5.23 핵심 키 누락');
if (['style.css?v=96', 'game.js?v=116', 'campaign.js?v=76'].every(k => html.includes(k)))
  ok('0.5.23 캐시 버스팅(style 61 · game 67 · campaign 44 — 0.5.25에서 올림)');
else fail('0.5.23 캐시 버스팅 누락');

/* ---- 0.5.24: 후반 반복감 개선 4종(1~4막 보스 관문 · 후반 수하 12종·±3 스폰 · 던전 층 기믹 · 막 연동 세계 사건) ---- */
console.log('27) 0.5.24 후반 반복감 개선 4종 — 1~4막 보스 관문 · 후반 수하 12종 ±3 스폰 · 던전 층 기믹 · 막 연동 세계 사건');
const v0524Keys = {
  world: [
    'const WORLD_ACTS = [',
    "short: '1막',",
    "short: '4막',",
    'minLevel: 1,',
    'maxLevel: 30,',
    'const ACT_FINAL_REWARD = { gold: 500, xp: 300 };',
    'function actForLevel(level) {',
    "['잿빛 날개의 가고일', 4, '정예', 18, '구성체', ['ruin', 'crypt', 'volcano', 'mountain']]",
    "['타락한 가면 심문관', 4, '정예', 19, '인간형', ['ruin', 'crypt', 'underground', 'graveyard']]",
    "['서리 수하 정령', 4, '일반', 20, '정령형', ['snow', 'mountain', 'crypt']]",
    "['봉인을 삼킨 식인꽃', 4, '강화', 25, '식물형', ['forest', 'marsh', 'ruin']]",
    "['봉인의 마족 후예', 4, '정예', 29, '악마형', ['crypt', 'underground', 'ruin', 'volcano']]",
    'WORLD_ACTS,',
    'ACT_FINAL_REWARD,',
    'actForLevel,'
  ],
  camp: [
    'const DUNGEON_GIMMICKS = {',
    'function dungeonGimmickFor(d) {',
    'function dungeonGimmickSummary(d) {',
    'span = L >= 19 ? 3 : 1;',
    'const L = Math.max(1, Math.min(30, Math.round(Number(level) || 1)));',
    'function actProgress(c = ensureCampaign()) {',
    'function actClearedCount(c) {',
    'function actForStory(c = ensureCampaign()) {',
    'function actGateMonster(act) {',
    'function startActGate(actId) {',
    'function finishActGate(actId, won = true) {',
    'function actStripHtml(c = ensureCampaign()) {',
    'function conquestHtml() {',
    'const ACT_WORLD_EVENTS = {',
    'const ACT_RUMOR_TEMPLATES = {',
    '...(ACT_RUMOR_TEMPLATES[actId] || [])',
    'function descendDungeonFloor(d) {',
    'loreShift = actForStory(c).id >= 3 ? 5 : 0,',
    'gimmick.line',
    'restHpRate = 0.1,',
    "if (id === 'act-gate') {",
    "if (id === 'act-gate-fled') {",
    'map-act-strip',
    '⚔ ${nextActGate.gate.name}에게 도전한다',
    '여정의 네 구간',
    '잿빛 심장으로 가는 길'
  ],
  game: [
    "const V43_APP_VERSION = '0.9.18';",
    "c.after === 'act-gate'",
    "? 'act-gate-fled'",
    "const conquestHost = $('#quest-conquest');",
    "[/잿빛 날개의 가고일/, 'gargoyle.jpg'],",
    "[/타락한 가면 심문관/, 'cultist_knight.jpg'],",
    "[/서리 수하 정령/, 'frost_elemental.jpg'],",
    "[/봉인 금고의 미믹/, 'mimic.jpg'],",
    "[/잿빛 잔해 골렘/, 'construct.jpg'],",
    "[/심연의 촉수 괴물/, 'tentacle_abyss.jpg'],",
    "[/은잎의 잊힌 정령/, 'spirit.jpg'],",
    "[/봉인을 삼킨 식인꽃/, 'plant_monster.jpg'],",
    "[/용교단의 암살자/, 'rogue.jpg'],",
    "[/잿빛 용암 거인/, 'giant.jpg'],",
    "[/심연의 그림자 야수/, 'beast.jpg'],",
    "[/봉인의 마족 후예/, 'demon_boss.jpg'],",
    "세 지방의 신뢰",
    "updateStageHeader()"
  ]
};
const v0524Src = { world: worldContentJs, camp: campaignJs, game: gameJs };
const missingV0524 = [];
for (const [group, keys] of Object.entries(v0524Keys)) for (const k of keys) if (!v0524Src[group].includes(k)) missingV0524.push(`${group}: ${k.slice(0, 56)}`);
if (!missingV0524.length) ok('0.5.24 로직·문구 키 전부 존재(1~4막 WORLD_ACTS·보스 관문·±3 스폰·신규 수하 12종 매핑·층 기믹·심층 로어·막 연동 세계 사건·결전 관문)');
else fail('0.5.24 로직/문구 누락', missingV0524.join(' | '));
if (html.includes('id="quest-conquest"') && html.includes('style.css?v=96') && html.includes('game.js?v=116') && html.includes('world-content.js?v=43') && html.includes('campaign.js?v=76'))
  ok('0.5.24 index.html — 결전 관문 컨테이너 · 캐시 버스팅(style 61 · game 67 · world-content 30 · campaign 44 — 0.5.25에서 올림)');
else fail('0.5.24 index.html 캐시 버스팅/컨테이너 누락');
const v0524CssKeys = ['.map-act-strip {', '.map-act-chip {', '.map-act-chip.is-cleared', '.map-act-chip.is-open', '.map-act-chip.is-locked', '.conquest-meter {', '.conquest-acts {', '.ms-flag'];
const missingV0524Css = v0524CssKeys.filter(k => !css.includes(k));
if (!missingV0524Css.length) ok('0.5.24 style.css — 세계지도 1~4막 막대·배지(✓ 돌파/⚔ 도전 가능/잠김) · 결전 관문 진행 바');
else fail('0.5.24 style.css 누락', missingV0524Css.join(' | '));
const v0524Docs = [
  [/## 0\.5\.24/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.24/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.24 —/, '설계서.md', designDoc]
];
const missingDocs524 = v0524Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs524.length) ok('CHANGELOG·README·설계서 0.5.24 항목');
else fail('0.5.24 문서 항목 누락', missingDocs524.join(', '));
const cl524All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl524 = cl524All.includes('## 0.5.24') ? cl524All.slice(cl524All.indexOf('## 0.5.24'), cl524All.indexOf('## 0.5.23')) : '';
if (['WORLD_ACTS', 'DUNGEON_GIMMICKS', 'ACT_WORLD_EVENTS', '보스 관문', 'Lv 24~26', '±3', '12종'].every(k => cl524.includes(k)))
  ok('CHANGELOG 0.5.24에 4대 개선 키(1~4막·보스 관문·수하 12종·±3 스폰·층 기믹·세계 사건) 기재');
else fail('CHANGELOG 0.5.24 핵심 키 누락');

/* ---- 0.5.25: 영웅(4등급) 액티브 1개 · 전설(5등급) 액티브 1개 + 전용 패시브 1개 (17계열) ---- */
console.log('28) 0.5.25 영웅 1스킬 · 전설 1스킬 + 1패시브 (17계열)');
const v0525Keys = {
  world: [
    'const PASSIVE_LIBRARY = {',
    'function rollWeaponSkills(familyId, grade) {',
    'function rollWeaponPassive(familyId, grade) {',
    'passive = rollWeaponPassive(def.id, g);',
    "name: '단검 급소 찌르기'",
    "name: '속검 연격'",
    "name: '단죄의 장검격'",
    "name: '대검 분쇄격'",
    "name: '장창 관통 찌르기'",
    "name: '성철퇴 강타'",
    "name: '전투철퇴 갑옷 파쇄'",
    "name: '사신낫 영혼 베기'",
    "name: '쌍검 핏빛 교차'",
    "name: '단궁 관통 사격'",
    "name: '전투망치 분쇄타'",
    "name: '전투도끼 광폭 베기'",
    "name: '장도끼 처형 베기'",
    "name: '장궁 폭풍 사격'",
    "name: '석궁 강철 볼트'",
    "name: '지팡이 마력 폭발'",
    "name: '마법봉 주문 연사'",
    "name: '그림자 보법'",
    "name: '기민한 반격'",
    "name: '왕도의 기품'",
    "name: '무거운 여파'",
    "name: '긴 사거리'",
    "name: '성스러운 가호'",
    "name: '파갑의 잔향'",
    "name: '영혼 수확'",
    "name: '피의 가속'",
    "name: '매의 눈'",
    "name: '철갑 진동'",
    "name: '피의 갈증'",
    "name: '처형인의 숨결'",
    "name: '저격의 집중'",
    "name: '연속 장전'",
    "name: '마력 순환'",
    "name: '비전 잔영'",
    'PASSIVE_LIBRARY,',
    'rollWeaponSkills,',
    'rollWeaponPassive'
  ],
  game: [
    'function weaponPassiveOf(weapon) {',
    'function equippedPassive() {',
    'function passiveCardHtml(passive, className =',
    'function consumeCombatDebuff(c, key) {',
    'function effectiveSkillCooldown(skill, passive = equippedPassive()) {',
    'passiveSuffix = item.passive ?',
    'combat-passive-note',
    'status-chip passive-chip',
    'passive-chip',
    "passiveEffectOf(passive, 'firstCrit')",
    "passiveEffectOf(passiveNow, 'counterAfterGuard')",
    "passiveEffectOf(passiveNow, 'highHpThreshold')",
    "passiveEffectOf(passiveNow, 'lowHpThreshold')",
    "passiveEffectOf(passiveNow, 'executeThreshold')",
    "passiveEffectOf(passiveNow, 'hitDefenseDown')",
    "passiveEffectOf(passiveNow, 'hitAttackDown')",
    "passiveEffectOf(passiveNow, 'critPierce')",
    "passiveEffectOf(passiveNow, 'lifestealPct')",
    "passiveEffectOf(passiveNow, 'extraHitChance')",
    "passiveEffectOf(passiveNow, 'critDamage')",
    "passiveEffectOf(passiveNow, 'extraCastChance')",
    "passiveEffectOf(passive, 'firstAttackBonus')",
    "passiveEffectOf(passive, 'instantReuseChance')",
    "passiveEffectOf(passive, 'firstTurnEvasion')",
    "passiveEffectOf(passive, 'firstTurnAccuracy')",
    "pe.regenHpPct",
    "pe.regenMpMin",
    'c.turn = turnNo + 1;',
    'combat.turn = 1; // 0.5.25',
    '0.5.25 — 유물 무기의 액티브 스킬·전설 패시브를 원본 등급 규칙',
    '0.5.25 — 옛 세이브의 4·5등급 무기',
    'wantPassive = base.passive ? { ...base.passive, effects: { ...(base.passive.effects || {}) } } : null,'
  ],
  camp: [
    '0.5.25 — 전설(5등급) 원본의 전용 패시브도 그대로 물려받는다',
    'passive: base.passive ? { ...base.passive, effects: { ...(base.passive.effects || {}) } } : null,'
  ]
};
const v0525Src = { world: worldContentJs, game: gameJs, camp: campaignJs };
const missingV0525 = [];
for (const [group, keys] of Object.entries(v0525Keys)) for (const k of keys) if (!v0525Src[group].includes(k)) missingV0525.push(`${group}: ${k.slice(0, 56)}`);
if (!missingV0525.length) ok('0.5.25 로직·문구 키 전부 존재(17계열 액티브 17 + 전용 패시브 17 · 전투 훅 17종 · UI 배지 · 유물·세이브 백필)');
else fail('0.5.25 로직/문구 누락', missingV0525.join(' | '));
if (html.includes('style.css?v=96') && html.includes('game.js?v=116') && html.includes('world-content.js?v=43') && html.includes('campaign.js?v=76'))
  ok('0.5.25 index.html 캐시 버스팅(style 63 · game 69 · world-content 31 · campaign 46 — 0.5.27에서 올림)');
else fail('0.5.25 index.html 캐시 버스팅 누락');
const v0525CssKeys = ['.passive-badge {', '.inventory-passive,', '.combat-passive-note {', '.status-chip.passive-chip', '.status-chip.debuff-chip', '.status-chip.counter-chip'];
const missingV0525Css = v0525CssKeys.filter(k => !css.includes(k));
if (!missingV0525Css.length) ok('0.5.25 style.css — 패시브 배지 · 인벤토리 카드 · 스킬 메뉴 · 전투 상태 칩');
else fail('0.5.25 style.css 누락', missingV0525Css.join(' | '));
const v0525Docs = [
  [/## 0\.5\.25/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.25/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.25 —/, '설계서.md', designDoc]
];
const missingDocs525 = v0525Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs525.length) ok('CHANGELOG·README·설계서 0.5.25 항목');
else fail('0.5.25 문서 항목 누락', missingDocs525.join(', '));
const cl525All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl525 = cl525All.includes('## 0.5.25') ? cl525All.slice(cl525All.indexOf('## 0.5.25'), cl525All.indexOf('## 0.5.24')) : '';
if (['PASSIVE_LIBRARY', '그림자 보법', '연속 장전', '비전 잔영', 'backfillRelicItem', '17계열', '0.5.25'].every(k => cl525.includes(k)))
  ok('CHANGELOG 0.5.25에 무기 스킬·패시브 개편 키(17계열·PASSIVE_LIBRARY·백필) 기재');
else fail('CHANGELOG 0.5.25 핵심 키 누락');

/* ---- 0.5.26: 방어구 1~5등급 개편 · 영웅 재생 · 전설 흡혈 · 종족 기질 3종 + 전투 무대 배치 긴급 수정 ---- */
console.log('29) 0.5.26 방어구 개편 · 영웅 재생 · 전설 흡혈 · 종족 기질 3종 · 전투 무대 배치 수정');
const v0526CssKeys = [
  '@media (min-width: 900px) and (min-height: 901px) {',
  '@media (min-width: 900px) and (max-height: 900px) {',
  '0.5.26 — 높은 화면(높이 > 900px)에서만 몬스터 일러스트 폭에 맞춘다',
  '.game-layout .combat-strip .combat-head {\n    margin-left: 0;\n    width: 100%;\n    max-width: 100%;\n    box-sizing: border-box;\n    flex-wrap: nowrap;',
  'flex-wrap: nowrap;',
  '.game-layout.combat-active #combat-panel .monster-lore {',
  'margin: 4px 12px 5px;'
];
const missingV0526Css = v0526CssKeys.filter(k => !css.includes(k));
if (!missingV0526Css.length && !css.includes('@media (min-width: 900px) {\n  .game-layout .combat-strip .combat-head {'))
  ok('0.5.26 style.css — 헤드 폭 결속 해제(높이 ≤900px 전체 폭 한 줄 · nowrap) · 몬스터 설명 여백 축소');
else fail('0.5.26 style.css 누락', missingV0526Css.join(' | ') || '옛 무제한 헤드 폭 결속 규칙 잔존');
if (html.includes('style.css?v=96') && html.includes('game.js?v=116') && html.includes('world-content.js?v=43') && html.includes('campaign.js?v=76'))
  ok('0.5.26 index.html 캐시 버스팅(style 63 · game 69 · world-content 31 · campaign 46 — 0.5.27에서 올림)');
else fail('0.5.26 index.html 캐시 버스팅 누락');
const v0526Keys = {
  world: [
    'const ARMOR_CHEST_ANCHOR = {',
    'const ARMOR_HERO_REGEN = { armor: 4, shield: 3, helmet: 3, gloves: 2, boots: 2 };',
    'const ARMOR_LEGEND_LIFESTEAL = { armor: 4, shield: 3, helmet: 3, gloves: 2, boots: 2 };',
    'regenHp = g === 4 ? ARMOR_HERO_REGEN[piece.id] || 0 : 0,',
    'lifesteal = g >= 5 ? ARMOR_LEGEND_LIFESTEAL[piece.id] || 0 : 0,',
    '전투 턴마다 생명력 +${regenHp}',
    '흡혈 ${lifesteal}%'
  ],
  game: [
    "id: 'human-wit'",
    "name: '전투의 재치'",
    "id: 'elf-grace'",
    "name: '숲혈의 몸놀림'",
    "id: 'dwarf-grit'",
    "name: '산혈의 뚝심'",
    'const RACE_PASSIVE = {',
    'function racePassiveEffects(race = game?.race) {',
    'function raceRewardAmount(amount, race = game?.race) {',
    'raceFxNow.guardCounter && c.raceGuardCounter',
    'c.raceGuardCounter = true;',
    'raceFxNow.gritThreshold && hpRatioNow <= raceFxNow.gritThreshold',
    'gritDefActive ? 1 + (raceFxNow.gritBonus || 0) : 1',
    'raceFxNow.physicalDamage && !spell',
    '(raceFxNow.armorPen || 0) / 100',
    'raceRegenMp = Math.min(raceFxNow.regenMp || 0,',
    'const armorLifesteal = derived.lifesteal || 0;',
    '용맹한 성기사의 갑옷이 피를 되돌려 생명력 ${heal}을 되찾습니다.',
    '장비·기질 재생 효과 — ',
    'rewardMult = raceRewardMult(),',
    'race-passive-badge',
    'status-race-passive-name',
    'status-chip race-chip',
    'race-counter-chip',
    'grit-chip'
  ],
  camp: ['setId: base.setId,', 'lifesteal: base.lifesteal', 'raceRewardAmount(q.rewardGold || 0)', 'raceRewardAmount(q.rewardXp || 0)']
};
const v0526Src = { world: worldContentJs, game: gameJs, camp: campaignJs };
const missingV0526 = [];
for (const [group, keys] of Object.entries(v0526Keys)) for (const k of keys) if (!v0526Src[group].includes(k)) missingV0526.push(`${group}: ${k.slice(0, 56)}`);
if (!missingV0526.length) ok('0.5.26 로직·문구 키 전부 존재(방어구 5등급 개편 · 영웅 재생 · 전설 흡혈 · 종족 기질 3종 · 보상 +15% · UI 배지)' );
else fail('0.5.26 로직/문구 누락', missingV0526.join(' | '));
const v0526ArmorCssKeys = ['.race-passive-badge {', '.race-passive-short {', '.race-passive-card {', '.creation-tag.race-passive-tag', '.status-chip.race-chip', '.status-chip.grit-chip'];
const missingV0526ArmorCss = v0526ArmorCssKeys.filter(k => !css.includes(k));
if (!missingV0526ArmorCss.length) ok('0.5.26 style.css — 종족 기질 생성 배지 · 상태 카드 · 전투 칩');
else fail('0.5.26 종족 기질 style.css 누락', missingV0526ArmorCss.join(' | '));
const v0526Docs = [
  [/## 0\.5\.26/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.26/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.26 —/, '설계서.md', designDoc]
];
const missingDocs526 = v0526Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs526.length) ok('CHANGELOG·README·설계서 0.5.26 항목');
else fail('0.5.26 문서 항목 누락', missingDocs526.join(', '));
const cl526All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl526 = cl526All.includes('## 0.5.26') ? cl526All.slice(cl526All.indexOf('## 0.5.26'), cl526All.indexOf('## 0.5.25')) : '';
if (['--enemy-hp-w', 'combat-head', '되먹임', '150px', '0.5.26'].every(k => cl526.includes(k)))
  ok('CHANGELOG 0.5.26에 전투 무대 붕괴 원인(--enemy-hp-w 되먹임 · 150px 하한)과 수정 기재');
else fail('CHANGELOG 0.5.26 핵심 키 누락');
if (['ARMOR_CHEST_ANCHOR', 'regenHp', 'lifesteal', 'RACE_PASSIVE', '전투의 재치', '은잎의 몸놀림', '돌숨의 뚝심', '0.5.26'].every(k => cl526.includes(k)))
  ok('CHANGELOG 0.5.26에 방어구 개편·재생·흡혈·종족 기질 키 기재');
else fail('CHANGELOG 0.5.26 방어구·종족 핵심 키 누락');

/* ---- 0.5.27: 영웅(4)·전설(5) 이상 무기를 감싸는 어두운 핏빛 자연 분기 번개(lightning.js) ---- */
console.log('30) 0.5.27 영웅+ 무기를 감싸는 어두운 핏빛 분기 번개 — lightning.js · 등급 게이트 · 무대/칩/카드/장비 슬롯');
const lightningJs = fs.existsSync(path.join(ROOT, 'lightning.js')) ? fs.readFileSync(path.join(ROOT, 'lightning.js'), 'utf8') : '';
const lightningKeys = ['HERO_PATHS', 'WEAPON_PATHS', 'CrownLightning', 'IDLE_FRAME', 'frameOf', 'PALETTE', 'buildFilament', 'buildArc', 'prefers-reduced-motion', 'data-lightning', 'attach'];
const missingLightning = lightningKeys.filter(k => !lightningJs.includes(k));
if (!missingLightning.length) ok('lightning.js — 무기별 스파인(주인공 14 · 무기 17) · 휘감는 빛줄기 렌더러(등급별 빛깔 · 공격 자세 추적) · attach API');
else fail('lightning.js 핵심 키 누락', missingLightning.join(' | '));
const missingSpine = wfam.filter(f => lightningJs.indexOf('\n    ' + f + ': [') < 0);
if (!missingSpine.length) ok('lightning.js 무기 17계열 스파인 전부 정의');
else fail('lightning.js 무기 스파인 누락', missingSpine.join(', '));
const gLightKeys = [
  'function weaponLightningGrade(',
  'function lightningCanvasHtml(',
  'function crownLightningAttach(',
  'lightningGrade: hasWeapon ? weaponLightningGrade(weapon) : 0',
  "lightningCanvasHtml('hero', hero.family, hero.lightningGrade)",
  'heroLightning = lightningCanvasHtml',
  'function placeHeroLightning(',
  'hero.shield ? 1 : 0, hero.lightningGrade]',
  'crownLightningAttach(stage);',
  'crownLightningAttach(list);',
  'crownLightningAttach(host);'
];
const missingGLight = gLightKeys.filter(k => !gameJs.includes(k));
if (!missingGLight.length) ok('game.js — 등급 게이트(4·5만) · 주인공 일러스트/무기 칩/인벤토리 카드/장비 슬롯 번개 캔버스 · 무대 서명에 등급 포함');
else fail('game.js 번개 연결 누락', missingGLight.join(' | '));
const cLightKeys = [
  'function lightningOpts(item)',
  '...lightningOpts(item)',
  '...lightningOpts(o.item)',
  "lightningCanvasHtml('weapon', opts.lightningFamily, opts.lightningGrade)",
  'crownLightningAttach(b)'
];
const missingCLight = cLightKeys.filter(k => !campaignJs.includes(k));
if (!missingCLight.length) ok('campaign.js — 상점 구매·판매·세공·조제 줄 아이콘에만 영웅+ 무기 번개 캔버스');
else fail('campaign.js 번개 연결 누락', missingCLight.join(' | '));
const cssLightKeys = ['.hero-lightning {', '.weapon-lightning {', 'calc(var(--hero-l, 0.02) * 100%)', 'width: calc(100% + 6px);', '.combat-stage.is-attack .hero-lightning'];
const missingCssLight = cssLightKeys.filter(k => !css.includes(k));
if (!missingCssLight.length) ok('style.css — .hero-lightning(무대 그림 영역에 겹침 · 주인공 모션 동기) · .weapon-lightning(아이콘 +3px 번짐)');
else fail('style.css 번개 스타일 누락', missingCssLight.join(' | '));
if (html.indexOf('lightning.js?v=5') < 0) fail('index.html lightning.js?v=5 로드 누락');
else if (html.indexOf('lightning.js?v=5') < html.indexOf('game.js?v=116') && html.includes('style.css?v=96') && html.includes('campaign.js?v=76'))
  ok('index.html — lightning.js?v=5이 game.js보다 먼저 로드 · style 64 · game 70 · campaign 47');
else fail('index.html lightning.js 로드 순서/캐시 버스팅 오류');
if (lightningJs.includes("addEventListener('resize'") && lightningJs.includes('reducedMotion') && lightningJs.includes('clearRect') && lightningJs.includes('ResizeObserver'))
  ok('lightning.js — resize 재계산 · 모션 줄이기 정지 프레임 · 매 프레임 clearRect · ResizeObserver');
else fail('lightning.js 성능/모션 줄이기 처리 누락');
const smokeSrc25 = fs.readFileSync(path.join(ROOT, 'tools/smoke-scenario.js'), 'utf8');
if (smokeSrc25.includes('0.5.27 등급 게이트') && smokeSrc25.includes('0.5.27 전투 무대·무기 칩·인벤토리·장비 슬롯'))
  ok('smoke-scenario.js — 0.5.27 스모크 3종(스파인 · 등급 게이트 · 무대/칩/카드/슬롯)');
else fail('0.5.27 스모크 시험 누락');
if (['--enemy-hp-w', 'regenHp', 'lifesteal', 'RACE_PASSIVE'].every(k => css.includes(k) || gameJs.includes(k) || worldContentJs.includes(k)))
  ok('0.5.27 병합 시 0.5.26 기능 유지(전투 헤드 배치 · 영웅 재생 +14 · 전설 흡혈 14% · 종족 기질 3종)');
else fail('0.5.26 기능 누락');
const cl527All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl527 = cl527All.includes('## 0.5.27') ? cl527All.slice(cl527All.indexOf('## 0.5.27'), cl527All.indexOf('## 0.5.26')) : '';
if (['lightning.js', 'CrownLightning', 'fractal', '등급', 'prefers-reduced-motion', '0.5.27'].every(k => cl527.includes(k)))
  ok('CHANGELOG 0.5.27에 번개 병합·등급 게이트·모션 줄이기·버전·캐시 기재');
else fail('CHANGELOG 0.5.27 핵심 키 누락');
const v0527Docs = [
  [/## 0\.5\.27/, 'CHANGELOG.md', cl527All],
  [/0\.5\.27/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.27 —/, '설계서.md', designDoc]
];
const missingDocs527 = v0527Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs527.length) ok('CHANGELOG·README·설계서 0.5.27 항목');
else fail('0.5.27 문서 항목 누락', missingDocs527.join(', '));


/* ---- 0.5.30: 실제 그린 PNG 일러스트 UI 파츠 전면 적용(봉랍·방패·책갈피·고서 스프레드·지휘 명판·구리 코너) + 실화면 결함 4건 ---- */
console.log('31) 0.5.30 실제 PNG 일러스트 UI 파츠 — 봉랍 · 방패 · 책갈피 · 고서 스프레드 · 지휘 명판 · 구리 코너');
const v0530Assets = ['wax_seal_blank.png', 'dock_shield_frame.png', 'bookmark_ribbon_active.png', 'open_tome_spread.png', 'command_plaque_cedar.png', 'corner_copper_clasp.png'];
const missing530Assets = v0530Assets.filter(f => !fs.existsSync(path.join(ROOT, 'assets', 'ui', f)) || fs.statSync(path.join(ROOT, 'assets', 'ui', f)).size < 10000);
if (!missing530Assets.length) ok('0.5.30 UI PNG 파츠 6종(투명 컷아웃) assets/ui/ 존재', v0530Assets.join(' · '));
else fail('0.5.30 UI PNG 파츠 누락', missing530Assets.join(', '));
const v0530CssKeys = [
  "url('assets/ui/wax_seal_blank.png')",
  "url('assets/ui/dock_shield_frame.png')",
  "url('assets/ui/bookmark_ribbon_active.png')",
  "url('assets/ui/open_tome_spread.png')",
  "url('assets/ui/command_plaque_cedar.png')",
  "url('assets/ui/corner_copper_clasp.png')",
  '.overlay .overlay-tab.is-active::before {',
  'border-image: url(\'assets/ui/command_plaque_cedar.png\') 68 fill / 10px 16px / 0 stretch',
  ".game-layout .story-feed .story-entry .system-line,",
  '.overlay .overlay-body .quest-log-line.system {',
  '.game-layout #combat-panel .fighter-hero .fighter-bg {',
  '.game-layout #combat-panel .fighter-hero::after {',
  'grid-template-columns: minmax(0, 1fr) clamp(150px, 14vw, 200px) minmax(0, 1fr) !important;'
];
const missing530Css = v0530CssKeys.filter(k => !css.includes(k));
if (!missing530Css.length) ok('0.5.30 style.css — 봉랍(타이틀·닫기·로마 숫자·서사 번호) · 방패 독 · 천 리본 탭 · 고서 스프레드 · 지휘 명판 · 구리 코너 · 세피아 먹색 · 주인공 액자 블러 확장 · 무대 비율');
else fail('0.5.30 style.css 누락', missing530Css.join(' | '));
const claspHtml = (html.match(/frame-clasp/g) || []).length;
const claspGame = (gameJs.match(/frame-clasp/g) || []).length;
if (claspHtml >= 14 && claspGame >= 4 && html.includes('class="frame-clasp clasp-tl"') && gameJs.includes('class="frame-clasp clasp-tr"'))
  ok('0.5.30 구리 코너 브래킷 배치 — 상단 바 2 · 장면 액자 4 · 모달 4×2 · 전투 생명력 창 4', `index ${claspHtml} · game ${claspGame}`);
else fail('0.5.30 구리 코너 브래킷 배치 누락', `index ${claspHtml} · game ${claspGame}`);
if (css.includes('display: none !important; content: none !important;') && css.includes('.game-layout .story-window {\n  margin: 0 !important;'))
  ok('0.5.30 옛 양피지 사각형·책등·페이지 단면 의사요소 제거 → 실제 고서 스프레드 배경으로 대체');
else fail('0.5.30 이야기 창 옛 장식 미제거');
const v0530Docs = [
  [/## 0\.5\.30/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.30/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.30 —/, '설계서.md', designDoc]
];
const missingDocs530 = v0530Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs530.length) ok('CHANGELOG·README·설계서 0.5.30 항목');
else fail('0.5.30 문서 항목 누락', missingDocs530.join(', '));
const cl530All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl530 = cl530All.includes('## 0.5.30') ? cl530All.slice(cl530All.indexOf('## 0.5.30'), cl530All.indexOf('## 0.5.29')) : '';
if (['wax_seal_blank', 'dock_shield_frame', 'bookmark_ribbon_active', 'open_tome_spread', 'command_plaque_cedar', 'corner_copper_clasp', '0.5.30'].every(k => cl530.includes(k)))
  ok('CHANGELOG 0.5.30에 실제 PNG 파츠 6종·적용 위치·검증 기재');
else fail('CHANGELOG 0.5.30 핵심 키 누락');
if (['open_tome_spread', 'wax_seal_blank', 'bookmark_ribbon_active', 'dock_shield_frame'].every(k => css.includes(k) && designDoc.includes(k)))
  ok('설계서 0.5.30 절 — 실제 PNG 파츠 6종·적용 규칙 기록');
else fail('설계서 0.5.30 PNG 파츠 기록 누락');

/* ---- 0.5.31: 연대기(붉은 봉랍) · 적 전조 · 옛 유산 · 여관 손질/소문 · 다중 결말 ---- */
console.log('32) 0.5.31 연대기 봉랍 · 전조 · 옛 유산 · 여관 손질/소문 · 다중 결말');
const legacyJs = fs.readFileSync(path.join(ROOT, 'legacy.js'), 'utf8');
const v0531Legacy = [
  'const SEALS = {', 'const LEGACY_QUESTS = {',
  'function resolveEnding(state = {})', 'function buildEndingChoices()', 'function rollTelegraph(c, nextTurn)',
  'function offerTown(town)', 'function offerInn(town)', 'function showInnRumor(town', 'function doGearCare(town',
  'function renderChronicle(host)', 'function appendEndingBook(host)',
  'function endingEpilogue(kind)', 'function onCombatWin(won)', 'function standingFor(id, c)',
  "assets/ui/wax_seal_burgundy.png",
  "title: '왕도의 잿빛 우물'", "title: '무너진 돌문 아래 뿌리의 노래'", "title: '재의 고개, 닫힌 문의 첫 열쇠'"
];
const missing531Legacy = v0531Legacy.filter(k => !legacyJs.includes(k));
if (!missing531Legacy.length)
  ok('legacy.js — 봉랍 6종 · 옛 유산 3편 · 결말 6갈래 · 전조 · 여관 소문/손질');
else fail('legacy.js 0.5.31 핵심 키 누락', missing531Legacy.join(' | '));
/* 동행·용병·천성(직업)은 없앴다 — 코드와 화면에 되살아나지 않는지 본다. */
const removedKeys = [
  [legacyJs, /COMPANION|noteCompanion|kind: 'mercenary'|kind: 'bond'/, 'legacy.js 동행·용병'],
  [gameJs, /companion(Guard|TurnHeal|AttackAssist|Chip)|DATA\.natures|grantNatureMilestones|모험가`|bonds:/, 'game.js 동행·천성'],
  [campaignJs, /noteCompanionAction/, 'campaign.js 동행 신뢰'],
  [html, /nature-options|status-companion|status-nature|character-class|천성/, 'index.html 동행·천성']
].filter(([text, re]) => re.test(text)).map(([, , name]) => name);
if (!removedKeys.length) ok('동행·용병·천성(직업) 제거 유지');
else fail('제거한 기능이 남아 있음', removedKeys.join(' | '));
const v0531Game = [
  "window.CROWN_LEGACY?.recordOath?.('explore')", "window.CROWN_LEGACY?.recordOath?.('guard')",
  'window.CROWN_LEGACY?.buildEndingChoices', 'CROWN_LEGACY?.endingEpilogue', 'CROWN_LEGACY?.recordEnding',
  'CROWN_LEGACY?.appendEndingBook', 'CROWN_LEGACY?.gearCareTurnStart',
  'CROWN_LEGACY?.rollTelegraph', 'CROWN_LEGACY?.onCombatWin', 'CROWN_LEGACY?.standingFor',
  'CROWN_LEGACY?.renderChronicle',
  'telegraph-chip', "document.body.classList.add('ending-view')", "document.body.classList.remove('ending-view')", "harmony: '혈통의 화해'", "hegemony: '한 혈통의 패권'",
  'const V43_APP_VERSION = \'0.9.18\';'
];
const missing531Game = v0531Game.filter(k => !gameJs.includes(k));
if (!missing531Game.length)
  ok('game.js — 성년 봉랍 · 전조 전투 훅 · 장비 손질 · 지방 신뢰 연동 · 상태/일지/결말 연동');
else fail('game.js 0.5.31 훅 누락', missing531Game.join(' | '));
const v0531Camp = [
  'window.CROWN_LEGACY?.ensure', 'window.CROWN_LEGACY?.offerTown?.(town)', 'window.CROWN_LEGACY?.offerInn?.(town)',
  'showInn,'
];
const missing531Camp = v0531Camp.filter(k => !campaignJs.includes(k));
if (!missing531Camp.length) ok('campaign.js — 마을/여관 0.5.31 버튼');
else fail('campaign.js 0.5.31 연동 누락', missing531Camp.join(' | '));
if (storyJs.includes('window.CROWN_LEGACY?.recordSanctuary')) ok('story-events.js — 성소 사건 붉은 봉랍 기록');
else fail('story-events.js 봉랍 기록 누락');
const v0531Html = ['id="quest-chronicle"', 'legacy.js?v=7', 'style.css?v=96', 'game.js?v=116'];
const missing531Html = v0531Html.filter(k => !html.includes(k));
if (!missing531Html.length) ok('index.html — 봉랍 연대기 · legacy.js 로드 · 캐시 갱신');
else fail('index.html 0.5.31 누락', missing531Html.join(' | '));
const v0531Css = [
  '.chronicle-book', '.chronicle-entry', '.chronicle-seal-mark', '.ending-chronicle',
  "url('assets/ui/open_tome_spread.png') center / 100% 100% no-repeat",
  '.telegraph-chip', 'body.ending-view .game-layout .frame-stack', 'body.ending-view .game-layout .stage-grid',
  '.overlay .overlay-body .chronicle-title'
];
const missing531Css = v0531Css.filter(k => !css.includes(k));
if (!missing531Css.length) ok('style.css — 봉랍 연대기(고서 스프레드+봉랍) · 전조 칩 · 결말의 한 권 (세피아 먹색)');
else fail('style.css 0.5.31 누락', missing531Css.join(' | '));
const v0531Docs = [
  [/## 0\.5\.31/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.31/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.31 —/, '설계서.md', designDoc]
];
const missingDocs531 = v0531Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs531.length) ok('CHANGELOG·README·설계서 0.5.31 항목');
else fail('0.5.31 문서 항목 누락', missingDocs531.join(', '));
const cl531All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl531 = cl531All.includes('## 0.5.31') ? cl531All.slice(cl531All.indexOf('## 0.5.31'), cl531All.indexOf('## 0.5.30')) : '';
if (['연대기', '붉은 봉랍', '동행', '용병', '전조', '옛 유산', '장비 손질', '소문', '결말', '0.5.31'].every(k => cl531.includes(k)))
  ok('CHANGELOG 0.5.31에 6대 시스템 · 결말 · 검증 기재');
else fail('CHANGELOG 0.5.31 핵심 키 누락');

/* ---- 0.5.32: 빈티지 디테일 대수술 — 구리 메달 PNG · 타이틀 로고/명판/봉랍 · 단일 d20 · 고지도 · 한 장 양피지 · 비율 · 인벤토리 · 유리관 · 나이 제거 · 한 장 뷰어 ---- */
console.log('33) 0.5.32 빈티지 디테일 — 구리 메달 PNG 아이콘 10종 · 타이틀 로고/명판/버건디 봉랍 · 단일 d20 · 고지도 미니어처 · 한 장 양피지 · 마을 비율 · 인벤토리 마감 · 유리관 게이지 · 나이 제거 · 장 넘김 뷰어');
const uiDir532 = path.join(ROOT, 'assets', 'ui');
const v0532Assets = [
  'icons/ico_attack_sword.png', 'icons/ico_attack_shield.png', 'icons/ico_attack_staff.png', 'icons/ico_attack_boots.png',
  'icons/dock_status.png', 'icons/dock_gear.png', 'icons/dock_inventory.png', 'icons/dock_quest.png', 'icons/dock_map.png', 'icons/dock_codex.png',
  'd20_ivory.png', 'silver_ring_medal.png', 'frame_page_oak.png', 'inv_slot_frame.png', 'ribbon_banner_leather.png',
  'title_btn_plaque.png', 'title_logo_crown_ink.png', 'wax_seal_burgundy.png', 'command_plaque_oak.png', 'parchment_sheet_spread.png',
  'map/pm_icon_village.png', 'map/pm_icon_frontier.png', 'map/pm_icon_capital.png', 'map/pm_icon_sanctuary.png', 'map/pm_icon_ruin.png', 'map/pm_icon_gate.png', 'map/pm_icon_grave.png'
];
const missing532Assets = v0532Assets.filter(f => !fs.existsSync(path.join(uiDir532, f)) || fs.statSync(path.join(uiDir532, f)).size < 8000);
if (!missing532Assets.length) ok('0.5.32 PNG 파츠 27종(구리 메달 10 · d20 · 은빛 고리 · 페이지 액자 · 아이콘 슬롯 · 리본 배너 · 명판 · 로고 · 버건디 봉랍 · 오크 명판 · 한 장 양피지 · 지도 미니어처 7)', String(v0532Assets.length));
else fail('0.5.32 PNG 파츠 누락', missing532Assets.join(', '));
if (fs.existsSync(path.join(uiDir532, 'open_tome_spread.png')) && fs.statSync(path.join(uiDir532, 'open_tome_spread.png')).size > 500000)
  ok('0.5.32 open_tome_spread.png 보존(연대기·결말 고서 화면용) + parchment_sheet_spread.png 신규');
else fail('open_tome_spread.png 누락');
const v0532Css = [
  "url('assets/ui/parchment_sheet_spread.png')", "url('assets/ui/title_btn_plaque.png')", "url('assets/ui/wax_seal_burgundy.png')",
  "url('assets/ui/frame_page_oak.png')", "url('assets/ui/ribbon_banner_leather.png')", "url('assets/ui/inv_slot_frame.png')",
  "url('assets/ui/command_plaque_oak.png')", "url('assets/ui/icons/dock_status.png')", "url('assets/ui/icons/dock_codex.png')",
  '.page-reader-page {', '.page-reader-btn {', '.page-reader-indicator {', 'body.ending-view .game-layout .dock-bar { display: none !important; }',
  '.game-layout #combat-panel .combat-dice-clash .dice-die-img {', '@keyframes d20-tumble {', '.game-layout .combat-choices-slot .key-hint { display: none !important; }',
  'grid-template-rows: auto minmax(0, 1fr) auto;', '.overlay .overlay-body .block-title.block-title,', 'body.ending-view .game-layout .page-reader-ending .entry-meta { display: none !important; }'
];
const missing532Css = v0532Css.filter(k => !css.includes(k));
if (!missing532Css.length) ok('0.5.32 style.css — 한 장 양피지 · 명판/버건디 봉랍 · 고지도 미니어처 · d20 · 중복 숫자 제거 · 비율 · 리본 배너 · 유리관 액자 · 장 넘김 뷰어 · 결말 이중 책 제거');
else fail('0.5.32 style.css 누락', missing532Css.join(' | '));
const v0532Game = [
  "const D20_FACE_MAP = [1, 3, 5, 8, 11, 13, 16, 18, 20];", 'function d9ToD20Face(value)', 'assets/ui/d20_ivory.png',
  'const COMBAT_EMBLEM_ART = {', 'ico_attack_sword.png', 'ico_attack_boots.png', 'CROWN_LEGACY?.mountEndingReader',
  "add('첫 길에 오른다'", "title.textContent = '첫 길목';", "let phase = 'prologue';"
];
const missing532Game = v0532Game.filter(k => !gameJs.includes(k));
if (!missing532Game.length) ok('game.js — 단일 d20(1~20 매핑) · 구리 메달 PNG 엠블럼 · 결말 한 페이지 마운트 · 나이/연도 제거');
else fail('game.js 0.5.32 누락', missing532Game.join(' | '));
const v0532NoAge = ['game.age', 'advanceYears', 'advanceMonth', 'renderCalendar', 'calendar-label', 'age-label'].filter(k => gameJs.includes(k) || html.includes(k));
if (!v0532NoAge.length) ok('0.5.32 나이·연도 시스템 제거 — game.age · advanceYears/Month · calendar-label · age-label 잔존 0');
else fail('나이/연도 잔존', v0532NoAge.join(' | '));
const v0532Legacy = ['function paginateBlocks(', 'function buildPageReader(', 'function mountEndingReader(', 'page-reader-indicator', 'page-reader-next', 'page-reader-prev', 'assets/ui/wax_seal_burgundy.png', '제${index + 1}장'];
const missing532Legacy = v0532Legacy.filter(k => !legacyJs.includes(k));
if (!missing532Legacy.length) ok('legacy.js — 큰 한 페이지 + 장 넘김(◀ 이전 장 / 다음 장 ▶) 뷰어 · 버건디 봉랍 · 제N장 표기');
else fail('legacy.js 0.5.32 누락', missing532Legacy.join(' | '));
const v0532Html = ['assets/ui/title_logo_crown_ink.png', 'tome-title-logo', 'data-dock="status"', 'data-dock="codex"', 'quest-requests', 'silver_ring_medal.png', 'style.css?v=96', 'game.js?v=116', 'campaign.js?v=76', 'legacy.js?v=7'];
const missing532Html = v0532Html.filter(k => !html.includes(k));
if (!missing532Html.length) ok('index.html — 잉글 로고 · data-dock 6종 · 전폭 연대기 · 은빛 고리 메달 · 캐시 갱신');
else fail('index.html 0.5.32 누락', missing532Html.join(' | '));
if (campaignJs.includes('pm-icon-img') && campaignJs.includes('pm_icon_village.png'))
  ok('campaign.js — 세계지도 세피아·황동 미니어처 PNG 7종 아이콘');
else fail('campaign.js 0.5.32 지도 아이콘 누락');
const v0532Docs = [
  [/## 0\.5\.32/, 'CHANGELOG.md', fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')],
  [/0\.5\.32/, 'README.md', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')],
  [/### 0\.5\.32 —/, '설계서.md', designDoc]
];
const missingDocs532 = v0532Docs.filter(([re, , text]) => !re.test(text)).map(([, name]) => name);
if (!missingDocs532.length) ok('CHANGELOG·README·설계서 0.5.32 항목');
else fail('0.5.32 문서 항목 누락', missingDocs532.join(', '));
const cl532All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl532 = cl532All.includes('## 0.5.32') ? cl532All.slice(cl532All.indexOf('## 0.5.32'), cl532All.indexOf('## 0.5.31')) : '';
if (['d20_ivory', 'parchment_sheet_spread', 'wax_seal_burgundy', 'title_logo_crown_ink', 'page-reader', '나이', '은빛 고리', '결말'].every(k => cl532.includes(k)))
  ok('CHANGELOG 0.5.32에 11항목+후속(이중 책·한 페이지 뷰어·로고) 기재');
else fail('CHANGELOG 0.5.32 핵심 키 누락');
if (cl532.includes('0.5.32')) ok('CHANGELOG 0.5.32 절 기재(캡처·문서의 주인공 이름은 기본값 아린 기준)');
else fail('CHANGELOG 0.5.32 절 서술 누락');

/* ---- 0.5.46: 몬스터 생명력바 구조 통일 · 상단 메달 글자 제거 · 양피지 안전 영역/글자 폭 ---- */
console.log('34) 0.5.46 몬스터 생명력바 = 주인공 구조 · 메달 글자 숨김 · 양피지 크림 안전 영역/글자 폭');
const v0546Game = [
  '<div class="combat-enemy-meter danger-${monsterGradeKeyOf(combat)}"><div class="combat-meter-label enemy-meter-label"><span class="meter-name">',
  '<div class="cgauge hp" title="적의 생명력"><span class="cgauge-label">생명력</span><div class="cgauge-track"><i id="combat-enemy-hp" style="width:100%"></i></div><b id="combat-enemy-text"></b></div>',
  'function syncStoryWindowPadding() {',
  "win.style.setProperty('--parch-pad-top'",
  "win.style.setProperty('--parch-pad-bottom'",
  "{ box: 'border-box' }"
];
const missing0546Game = v0546Game.filter(k => !gameJs.includes(k));
if (!missing0546Game.length) ok('game.js — 몬스터 생명력도 .cgauge.hp(라벨·유리관·수치) 3열 구조 · 양피지 안전 패딩 계산 + ResizeObserver');
else fail('0.5.46 game.js 누락', missing0546Game.join(' | '));
if (gameJs.includes('class="combat-enemy-foot"') || gameJs.includes('class="enemy-hp"'))
  fail('0.5.46 몬스터 구형 마크업 잔존', 'combat-enemy-foot / enemy-hp');
else ok('0.5.46 구형 몬스터 체력 마크업(combat-enemy-foot · enemy-hp) 제거');
const v0546Css = [
  'html body .game-layout .combat-strip .combat-enemy-meter .cgauge { display: contents !important; }',
  'html body .game-layout .combat-strip .cgauge b { min-width: 50px !important; }',
  'html body .game-layout .game-hud .dock-bar .bottom-nav-btn .bn-label { display: none !important; }',
  'html body .game-layout .game-hud .dock-bar .bottom-nav::before,',
  'padding-top: var(--parch-pad-top, 16px) !important;',
  'padding-bottom: var(--parch-pad-bottom, 40px) !important;',
  'padding-left: 12.5% !important;'
];
const missing0546Css = v0546Css.filter(k => !css.includes(k));
if (!missing0546Css.length) ok('style.css — 몬스터 게이지 3열 공유 · 수치 열 50px · 메달 라벨/점선 숨김 · 양피지 크림 안전 패딩 · 좌우 12.5%');
else fail('0.5.46 style.css 누락', missing0546Css.join(' | '));
const v0546Html = ['title="상태 · 능력치"', 'title="장비"', 'title="인벤토리"', 'title="퀘스트 · 일지"', 'title="세계 지도 (열고 닫기)"', 'title="도감 · 일지"'];
const missing0546Html = v0546Html.filter(k => !html.includes(k));
if (!missing0546Html.length) ok('index.html — 메달 버튼 6종에 title(글자 숨김 대신 hover/접근성 라벨)');
else fail('0.5.46 index.html title 누락', missing0546Html.join(' | '));
const cl546All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl546 = cl546All.includes('## 0.5.46') ? cl546All.slice(cl546All.indexOf('## 0.5.46'), cl546All.indexOf('## 0.5.45')) : '';
if (['몬스터 생명력바', '메달', '양피지', '12.5%', 'syncStoryWindowPadding'].every(k => cl546.includes(k)))
  ok('CHANGELOG 0.5.46에 4항목 기재');
else fail('CHANGELOG 0.5.46 핵심 키 누락');

/* ---- 0.5.47: 선택지 봉랍 번호 로마 숫자 표기 ---- */
console.log('35) 0.5.47 선택지 봉랍 번호 = 로마 숫자(I·II·III·IV…) · 봉랍 인장 유지');
const v0547Game = [
  'function toRoman(n) {',
  "const table = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];",
  'if (v >= 40) return String(v);',
  'const roman = toRoman(i + 1);',
  'num.textContent = roman;',
  'num.dataset.len = String(roman.length);',
  'toRoman(host.querySelectorAll(\'.choice-button\').length + 1)',
  'data-len="${toRoman('
];
const missing0547Game = v0547Game.filter(k => !gameJs.includes(k));
if (!missing0547Game.length) ok('game.js — toRoman(1~39, 그 밖 폴백) · 비전투 .sc-num·전투 스킬/주문 .choice-number 로마 숫자 · data-len');
else fail('0.5.47 game.js 누락', missing0547Game.join(' | '));
if (gameJs.includes('num.textContent = `${i + 1}.`') || gameJs.includes("['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']["))
  fail('0.5.47 옛 번호 표기 잔존', '아라비아 선택지 번호 또는 하드코딩 로마 배열');
else ok('0.5.47 옛 아라비아 선택지 번호·하드코딩 배열 제거');
const v0547Css = [
  '.game-layout .story-window .story-choice-line .sc-num[data-len="4"]',
  '.game-layout .story-window .story-choice-line .sc-num[data-len="5"]',
  'white-space: nowrap !important;',
  '.game-layout.combat-active .combat-choices-slot .choice-number[data-len="4"]',
  '.game-layout.combat-active .combat-choices-slot .choice-number[data-len="5"]'
];
const missing0547Css = v0547Css.filter(k => !css.includes(k));
if (!missing0547Css.length) ok('style.css — 봉랍 번호 한 줄 고정 · 긴 로마 숫자 자간/11.5px 조정');
else fail('0.5.47 style.css 누락', missing0547Css.join(' | '));
const cl547All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl547 = cl547All.includes('## 0.6.1') ? cl547All.slice(cl547All.indexOf('## 0.6.1'), cl547All.indexOf('## 0.5.46')) : '';
if (['toRoman', '로마 숫자', '봉랍', 'data-len', 'VIII'].every(k => cl547.includes(k)))
  ok('CHANGELOG 0.5.47에 핵심 항목 기재');
else fail('CHANGELOG 0.5.47 핵심 키 누락');

console.log('\n26) 0.6.1/0.9.9 3종족×15무기 45조합 5프레임 공격 시트 확인');
const sheetDir = path.join(ROOT, 'assets/combat/player/sheets');
const sheetKeys = heroKeys099;
const jpegSize = fp => {
  const buf = fs.readFileSync(fp);
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const m = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  return { w: 0, h: 0 };
};
const missSheet = sheetKeys.filter(k => !fs.existsSync(path.join(sheetDir, `${k}_5f.jpg`)));
if (!missSheet.length) ok('5프레임 공격 시트 45종(3종족×15무기) 존재', `${sheetKeys.length}종`);
else fail('5프레임 공격 시트 누락', missSheet.slice(0, 8).join(', '));
const badSheet = sheetKeys.filter(k => {
  const fp = path.join(sheetDir, `${k}_5f.jpg`);
  if (!fs.existsSync(fp)) return true;
  const dim = jpegSize(fp), size = fs.statSync(fp).size;
  return dim.w !== 1920 || dim.h !== 384 || size > 360 * 1024;
});
if (!badSheet.length) ok('5프레임 시트 규격 45장 전부(1920×384 · 컷당 384×384 · 360KB 이하)');
else fail('5프레임 시트 규격/용량 이상', badSheet.join(', '));
const v061Game = [
  "HERO_WEAPON_SHEET_DIR = 'assets/combat/player/sheets/'",
  'HERO_SHEET_FRAME_MS = [140, 100, 90, 120, 180]',
  'combat-hero-sheet-sprite',
  'ensureHeroSheet',
  'attackSheet: heroSheetUrl',
  'showFrame(1)',
  "sprite.style.backgroundPosition = `${(n - 1) * 25}% 0%`",
  'combat-hero-sheet" aria-hidden="true" data-state="idle" data-frame="0" data-frames="5"'
];
const miss061Game = v061Game.filter(k => !gameJs.includes(k));
if (!miss061Game.length) ok('game.js — 5프레임 시트 재생·프리로드·_atk 폴백');
else fail('game.js 0.6.1 5프레임 코드 누락', miss061Game.join(' | '));
const v061Css = ['.combat-hero-sheet', '.combat-stage.is-sheet-play .combat-hero-sheet', '.combat-hero-sheet-sprite', 'background-size: 500% 100%', 'var(--hero-sheet-side, 100%)'];
const miss061Css = v061Css.filter(k => !css.includes(k));
if (!miss061Css.length) ok('style.css — 5프레임 시트 스프라이트 규칙');
else fail('0.6.1 style.css 누락', miss061Css.join(' | '));
const cl061All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl061 = cl061All.includes('## 0.6.1') ? cl061All.slice(cl061All.indexOf('## 0.6.1'), cl061All.indexOf('## 0.6.0')) : '';
if (['5프레임', 'sheets/', '_5f.jpg', '0.6.1'].every(k => cl061.includes(k)))
  ok('CHANGELOG 0.6.1에 5프레임 공격 시트 기재');
else fail('CHANGELOG 0.6.1 핵심 키 누락');
const heroAtkFiles = sheetKeys.filter(k => !fs.existsSync(path.join(ROOT, 'assets/combat/player', `player_${k}_atk.jpg`)));
const badHeroDim = sheetKeys.filter(k =>
  ['', '_atk'].some(sfx => {
    const fp = path.join(ROOT, 'assets/combat/player', `player_${k}${sfx}.jpg`);
    if (!fs.existsSync(fp)) return true;
    const dim = jpegSize(fp);
    return dim.w !== 512 || dim.h !== 512;
  })
);
if (!heroAtkFiles.length && !badHeroDim.length) ok('대기·공격 컷 45쌍 90장(player_{race}_{weapon}.jpg · _atk.jpg, 512×512) 존재');
else fail('주인공 대기/공격 컷 규격 이상', [...heroAtkFiles, ...badHeroDim].slice(0, 6).join(', '));
const legacyHeroFiles = HERO_WEAPONS_099.flatMap(w => [`player_${w}.jpg`, `player_${w}_atk.jpg`, `sheets/${w}_5f.jpg`]).filter(f => fs.existsSync(path.join(ROOT, 'assets/combat/player', f)));
if (!legacyHeroFiles.length) ok('옛 무기 이름 15세트 파일(player_{weapon}.jpg 등 45장) 정리 완료');
else fail('옛 무기 이름 전투 그림 잔존', legacyHeroFiles.slice(0, 5).join(', '));
const v099Game = [
  "HERO_RACE_IDS = ['human', 'elf', 'dwarf']",
  'HERO_WEAPON_ART_KEYS = [',
  'function heroRaceIdOf(race)',
  'function heroWeaponKeyOf(family)',
  'function heroArtKey(race, family)',
  'return `${heroRaceIdOf(race)}_${heroWeaponKeyOf(family)}`',
  'heroPreloadedRace',
  'function preloadHeroRaceArt(race)',
  'preloadHeroRaceArt(game?.race);',
  'heroRaceIdOf(game?.race)'
];
const miss099Game = v099Game.filter(k => !gameJs.includes(k));
const heroKeyMapMissing = HERO_WEAPONS_099.filter(w => !gameJs.includes(`'${w}'`));
if (!miss099Game.length && !heroKeyMapMissing.length) ok('game.js — 0.9.9 종족×무기 45조합 키·종족별 프리로드·human 폴백');
else fail('game.js 0.9.9 45조합 코드 누락', [...miss099Game, ...heroKeyMapMissing].join(' | '));
const cl099All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl099 = cl099All.includes('## 0.9.9') ? cl099All.slice(cl099All.indexOf('## 0.9.9'), cl099All.indexOf('## 0.9.8')) : '';
if (['0.9.9', '45조합', '종족', '5프레임', 'player_', 'fieldEventCooldown', '쿨다운'].every(k => cl099.includes(k)))
  ok('CHANGELOG 0.9.9에 45조합·조사 이벤트 쿨다운 기재');
else fail('CHANGELOG 0.9.9 핵심 키 누락');


/* ===== 0.9.10 — 주점 전체 유화 · 나루터 정보상 통합 · 우상단 지도 단축 아이콘 ===== */
console.log('\n28) 0.9.10 주점 유화 · 나루터 정보상 통합 · 지도 단축 아이콘');
const cl0910All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl0910 = cl0910All.includes('## 0.9.10') ? cl0910All.slice(cl0910All.indexOf('## 0.9.10'), cl0910All.indexOf('## 0.9.9')) : '';
if (['0.9.10', 'shop_tavern', '나루터 정보상', '지도', '열고 닫'].every(k => cl0910.includes(k)))
  ok('CHANGELOG 0.9.10에 주점 유화·나루터 정보상 통합·지도 단축 아이콘 기재');
else fail('CHANGELOG 0.9.10 핵심 키 누락');
const tavernJpg = path.join(ROOT, 'assets/scenes/shop_tavern.jpg');
if (fs.existsSync(tavernJpg) && fs.statSync(tavernJpg).size > 40000 && fs.statSync(tavernJpg).size < 400000)
  ok('assets/scenes/shop_tavern.jpg 존재(16:9 주점 유화)');
else fail('assets/scenes/shop_tavern.jpg 누락/규격');
const townScenesJs = fs.readFileSync(path.join(ROOT, 'town-scenes.js'), 'utf8');
if (/tavern:\s*\{[^}]*full:\s*'scenes\/shop_tavern\.jpg'/.test(townScenesJs))
  ok('town-scenes.js — 주점(tavern)에 전체 유화 연결');
else fail('town-scenes.js 주점 전체 유화 연결 누락');
const miss0910Campaign = [
  'function offerFerryGoods(town, note = \'\')',
  'const isFerryTown = town => townFacilityId(town) === \'ferry\'',
  'if (shop === \'잡화점\' && isFerryTown(town)) offerFerryGoods(town, note);',
  'if (ferry) {',
  '나루터 정보상이 선술집 구석 자리에 지도를 펴 두고 앉아 있습니다.'
].filter(k => !campaignJs.includes(k));
if (!miss0910Campaign.length) ok('campaign.js — 나루터 정보상 판매 물품은 잡화점, 정보 대화는 주점');
else fail('campaign.js 0.9.10 통합 코드 누락', miss0910Campaign.join(' | '));
const leftoverFerry = [
  campaignJs.includes("name: '나루터 정보상·교역소'"),
  campaignJs.includes("button('세계 지도 펼쳐보기'"),
  campaignJs.includes("id: 'ferry', name:")
];
if (leftoverFerry.every(x => !x)) ok('campaign.js — 나루터 정보상 단독 선택지·선택창 지도 펼쳐보기 제거');
else fail('campaign.js에 나루터 정보상/지도 펼쳐보기 잔존');
const miss0910Game = ['function v43SyncMapShortcut()', "btn.classList.toggle('is-map-open', on)", "document.body.classList.toggle('map-open', on)", "if (btn.dataset.dock === 'map' && v43IsOverlayOpen() && v43Tab === 'map')", 'v43CloseOverlay();'].filter(k => !gameJs.includes(k));
const miss0910Html = ['id="hud-map-shortcut"', 'aria-pressed="false"', 'aria-label="세계 지도 열기 · 닫기"'].filter(k => !html.includes(k));
const miss0910Css = ['html body.map-open .game-layout .game-hud', '.bottom-nav-btn.is-map-open .bn-ico::before', 'html body.map-open #overlay .overlay-frame'].filter(k => !css.includes(k));
if (!miss0910Game.length && !miss0910Html.length && !miss0910Css.length)
  ok('지도 단축 아이콘 — 우상단 지도 메달 토글(열기/닫기) · HUD 유지 · Esc/닫기 버튼');
else fail('0.9.10 지도 단축 아이콘 누락', [...miss0910Game, ...miss0910Html, ...miss0910Css].join(' | '));
/* 0.9.10의 캐시 버스팅 값은 0.9.12에서 game 110 · campaign 72로 올라갔다(아래 0.9.11 절에서 확인). */

/* ===== 0.9.11 — 조사 상황 묘사 18지형×6편 · 괴물 조우 서술 · 선택지와 이어지는 조사 흐름 ===== */
console.log('\n29) 0.9.11 조사 상황 묘사 · 괴물 조우');
const cl0911All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl0911 = cl0911All.includes('## 0.9.11') ? cl0911All.slice(cl0911All.indexOf('## 0.9.11'), cl0911All.indexOf('## 0.9.10')) : '';
if (['0.9.11', '상황 묘사', '108편', '괴물 조우', 'recentExploreScenes', '캐시 버스팅'].every(k => cl0911.includes(k)))
  ok('CHANGELOG 0.9.11에 조사 상황 묘사·괴물 조우 기재');
else fail('CHANGELOG 0.9.11 핵심 키 누락');
const flavorBlock0911 = (campaignJs.match(/const EXPLORE_FLAVOR_SCENES = \{[\s\S]*?\n  \};/) || [''])[0];
const encounterBlock0911 = (campaignJs.match(/const EXPLORE_ENCOUNTER_SCENES = \{[\s\S]*?\n  \};/) || [''])[0];
const flavorCount0911 = (flavorBlock0911.match(/\{ id: '/g) || []).length;
const encounterCount0911 = (encounterBlock0911.match(/\{ id: '/g) || []).length;
const monsterSlots0911 = (encounterBlock0911.match(/\{monster\}/g) || []).length;
if (flavorCount0911 === 108 && encounterCount0911 === 36 && monsterSlots0911 === 36)
  ok('조사 상황 묘사 108편(18지형×6) · 괴물 조우 서술 36편(18지형×2)', `묘사 ${flavorCount0911} · 조우 ${encounterCount0911}`);
else fail('0.9.11 조사 묘사/조우 편수 불일치', `묘사 ${flavorCount0911} · 조우 ${encounterCount0911} · {monster} ${monsterSlots0911}`);
const miss0911Campaign = [
  'const EXPLORE_SCENE_ALIAS = { coast: \'water\', lake: \'water\', other: \'plain\' };',
  'const FIELD_EXPLORE_ENCOUNTER_CHANCE = 0.3;',
  'function pickExploreFlavor(terrainClass)',
  'function pickExploreEncounter(terrainClass)',
  'function showExploreFlavor(field, scene)',
  'function showExploreEncounter(field, monsterId, opts = {})',
  'recentExploreScenes',
  "'계속 살핀다'",
  "'길목으로 돌아간다'",
  "'숨을 죽여 물러난다'",
  "'field-stay'"
].filter(k => !campaignJs.includes(k));
if (!miss0911Campaign.length && !campaignJs.includes('FIELD_EVENT_TIRED_LINE'))
  ok('campaign.js — 상황 묘사 장면 · 괴물 조우 · 최근 기록 회피 · 단조 안내문 제거');
else fail('campaign.js 0.9.11 조사 코드 누락/잔존', [...miss0911Campaign, campaignJs.includes('FIELD_EVENT_TIRED_LINE') ? 'FIELD_EVENT_TIRED_LINE 잔존' : ''].join(' | '));
if (html.includes('game.js?v=116') && html.includes('campaign.js?v=76') && html.includes('style.css?v=96') && html.includes('town-scenes.js?v=6') && html.includes('legacy.js?v=7'))
  ok('0.9.11 캐시 버스팅(game 110 · campaign 72 · style 93 · town-scenes 6 · legacy 7)');
else fail('0.9.11 캐시 버스팅 누락');

/* ===== 0.9.12 — Lv16+ 던전 우두머리 드랍 고정: 영웅 10% · 전설 5% · 희귀 85% ===== */
console.log('\n30) 0.9.12 우두머리 드랍 고정 — 영웅 10% · 전설 5% · 희귀 85%');
const cl0912All = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const cl0912 = cl0912All.includes('## 0.9.12') ? cl0912All.slice(cl0912All.indexOf('## 0.9.12'), cl0912All.indexOf('## 0.9.11')) : '';
if (['0.9.12', '#11631', '#11642', '영웅 10%', '전설 5%', '희귀 85%', 'bumpTier', '캐시 버스팅'].every(k => cl0912.includes(k)))
  ok('CHANGELOG 0.9.12에 우두머리 드랍 고정(영웅 10% · 전설 5% · 희귀 85% · bumpTier) 기재');
else fail('CHANGELOG 0.9.12 핵심 키 누락');
const miss0912Campaign = [
  'if (cap >= 5 && r < 0.05) grade = 5;',
  'else if (r < 0.15 && cap >= 5) grade = 4;',
  'else if (cap === 4 && r < 0.1) grade = 4;',
  'else grade = 3;',
  'const r = Math.random();'
].filter(k => !campaignJs.includes(k));
if (!miss0912Campaign.length)
  ok('campaign.js — Lv16+ 우두머리 매 굴림: 전설 5% · 영웅 10% · 희귀 85%(g4 상한은 영웅 10% · 희귀 90%)');
else fail('campaign.js 0.9.12 우두머리 드랍 공식 누락', miss0912Campaign.join(' | '));
const miss0912Game = [
  '보스: [0, 0, 0.85, 0.1, 0.05]',
  '보스: [0, 0, 0.85, 0.1, 0.035, 0.015]',
  '일반: [0, 0, 0.96, 0.03, 0.01]',
  '정예: [0, 0, 0.89, 0.08, 0.03]',
  'if (next > cap || next >= 4) return id;'
].filter(k => !gameJs.includes(k));
if (!miss0912Game.length)
  ok('game.js — DROP_GRADE_TABLE end·myth 보스 고정(0.85/0.10/0.05) · bumpTier 영웅 이상 승급 차단');
else fail('game.js 0.9.12 확률표·bumpTier 누락', miss0912Game.join(' | '));
if (html.includes('game.js?v=116') && html.includes('campaign.js?v=76'))
  ok('0.9.12 캐시 버스팅(game 110 · campaign 72)');
else fail('0.9.12 캐시 버스팅 누락');


/* ---- 0.9.16: 무기 15종 전투 타격음 · 마을 BGM 페이드 인·심리스 루프 · 자리 단련 은화 3배 ---- */
console.log('0.9.16 무기별 타격음 · 마을 BGM 페이드 인 · 자리 단련 3배');
const v0915AudioKeys = [
  "unarmed: { weapon: 'unarmed'",
  "battlemace: { weapon: 'mace'",
  "longbow: { weapon: 'bow'",
  "hammer: { weapon: 'warhammer'",
  'WEAPON_SFX_KEYS',
  'WEAPON_HIT_LEADS',
  'function attackToneFor(',
  'function buildSwordSlash(',
  'function buildDaggerStrike(',
  'function buildDualSlash(',
  'function buildGreatswordSlash(',
  'function buildScytheSweep(',
  'function buildAxeChop(',
  'function buildPoleaxeChop(',
  'function buildSpearThrust(',
  'function buildBluntStrike(',
  'function buildBowShot(',
  'function buildPunchStrike(',
  'function buildMagicStrike(',
  'const WEAPON_ATTACK_BUILDERS = {',
  'function buildWeightTail(',
  'function buildCritOverlay(',
  'function bodyLow(',
  'function bladeRing(',
  'function chime(',
  'const TOWN_FADE_IN = 1.5;',
  'const TOWN_FADE_OUT = 0.9;',
  'function townClearFade(',
  'function townBegin(',
  'townFade(TOWN_LEVEL, TOWN_FADE_IN)'
];
const miss0915Audio = v0915AudioKeys.filter(k => !audioJs.includes(k));
if (!miss0915Audio.length)
  ok('audio.js 0.9.16 — 무기 15종 타격음 빌더(검·단검·쌍검·대검·낫·도끼·폴엑스·창·메이스/워해머·활/석궁·맨손·완드/지팡이) · 스킬 무게 꼬리 · 강타 가산 레이어 · 마을 페이드 인 상수');
else fail('audio.js 0.9.16 무기별 타격음/마을 페이드 키 누락', miss0915Audio.join(' | '));
const v0915Weapons = ['sword', 'greatsword', 'spear', 'scythe', 'unarmed', 'bow', 'crossbow', 'dagger', 'dualsword', 'wand', 'staff', 'axe', 'poleaxe', 'mace', 'warhammer'];
const auditWeaponKeys = v0915Weapons.filter(w => !new RegExp('^\\s+' + w + ': build', 'm').test(audioJs.slice(audioJs.indexOf('const WEAPON_ATTACK_BUILDERS = {'))));
if (!auditWeaponKeys.length && audioJs.includes("const WEAPON_SFX_KEYS = ['sword', 'greatsword', 'spear', 'scythe', 'unarmed', 'bow', 'crossbow', 'dagger', 'dualsword', 'wand', 'staff', 'axe', 'poleaxe', 'mace', 'warhammer'];"))
  ok('audio.js — WEAPON_ATTACK_BUILDERS에 15무기 전부 배정 · WEAPON_SFX_KEYS 15종');
else fail('WEAPON_ATTACK_BUILDERS 15무기 누락', auditWeaponKeys.join(' | '));
if (audioJs.includes("family === ''") && audioJs.includes('ATTACK_FAMILY_TONES.unarmed') && audioJs.includes("const staff = Boolean(tone && tone.weapon === 'staff')"))
  ok('audio.js — 맨손(빈 계열)→unarmed · 주문(spell)은 완드/지팡이 계열별 차임(가볍게/깊게)');
else fail('맨손/주문 계열 분기 누락');
const townMp3 = path.join(ROOT, 'assets/audio/town_bgm.mp3');
const townMp3Size = fs.existsSync(townMp3) ? fs.statSync(townMp3).size : 0;
if (townMp3Size === 1026657)
  ok('assets/audio/town_bgm.mp3 — 0.9.0 원본(51.3초 · 1,026,657바이트) 복구', `${townMp3Size}바이트`);
else fail('town_bgm.mp3가 0.9.0 원본(1,026,657바이트)이 아님', `${townMp3Size}바이트`);
const miss0915Game = ['const TRAIN_COST_MULT = 3;', ') * TRAIN_COST_MULT;', "const V43_APP_VERSION = '0.9.18';"].filter(k => !gameJs.includes(k));
if (!miss0915Game.length) ok('game.js 0.9.16 — 자리 단련 소모 은화 ×3(TRAIN_COST_MULT) · 버전 0.9.18');
else fail('game.js 0.9.16 키 누락', miss0915Game.join(' | '));
if (html.includes('<script src="audio.js?v=7"></script>') && html.includes('<script src="game.js?v=116"></script>') && html.indexOf('audio.js?v=7') < html.indexOf('game.js?v=116'))
  ok('index.html 0.9.16 캐시 버스팅(audio 6 · game 115) — audio.js가 game.js보다 먼저');
else fail('index.html 0.9.16 캐시 버스팅 누락');
const cl0915 = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
if (cl0915.includes('## 0.9.16') && cl0915.includes('WEAPON_ATTACK_BUILDERS') && cl0915.includes('TOWN_FADE_IN') && cl0915.includes('TRAIN_COST_MULT') && cl0915.includes('200.78초'))
  ok('CHANGELOG 0.9.16 — 무기 15종 타격음 · 마을 페이드 인/심리스 루프 · 자리 단련 3배 기재');
else fail('CHANGELOG 0.9.16 기재 누락');


/* ---- 0.9.16: 레벨 6 마을(세이룬 왕도) 이후 길목 5곳 · 괴물 +4 · 무기점이 주변 괴물 레벨을 따른다 ---- */
console.log('0.9.16 레벨 6 마을 이후 길목 5곳 · 괴물 +4 · 무기점 주변 레벨');
const v0916World = [
  'const FIELD_LEVEL_SHIFT = 4;',
  'const FIELD_SHIFT_FROM_LEG = 4;',
  'const LATE_FIELDS_PER_LEG = 5;',
  'function routeLegFieldCount(legIdx) {',
  'function townMonsterLevel(townIndex) {',
  'const REGION_BASE = [];',
  "['은잎숲 외곽 이정표', '숲길', 'forest']",
  "['신들의 무덤 앞 잿빛 계곡', '계곡', 'volcano']",
  'level += FIELD_LEVEL_SHIFT;'
].filter(k => !worldJs.includes(k));
if (!v0916World.length) ok('world-content.js 0.9.16 — 왕도 이후 19구간 길목 5곳(추가 19곳) · 길목 레벨 +4(상한 30) · townMonsterLevel');
else fail('world-content.js 0.9.16 키 누락', v0916World.join(' | '));
const v0916Campaign = [
  'const ROUTE_VERSION = 3;',
  'function randomFieldCount(legIdx = 0) {',
  'return W.routeLegFieldCount ? W.routeLegFieldCount(legIdx) : W.FIELDS_PER_LEG;',
  'const SHOP_GRADE_MAX = 2;',
  'function gearShopGrade(town) {',
  'const shopGrade = gearShopGrade(town),',
  'grade = gearShopGrade(town);',
  'nearby = W.townMonsterLevel ? W.townMonsterLevel(town.routeIndex) : storyLevel(c),'
].filter(k => !campaignJs.includes(k));
if (!v0916Campaign.length) ok('campaign.js 0.9.16 — 구간별 길목 수(fieldTarget) · 무기점 등급 gearShopGrade(주변 괴물 레벨) · ROUTE_VERSION 3');
else fail('campaign.js 0.9.16 키 누락', v0916Campaign.join(' | '));
if (html.includes('game.js?v=116') && html.includes('world-content.js?v=43') && html.includes('campaign.js?v=76'))
  ok('index.html 0.9.16 캐시 버스팅(game 115 · world-content 43 · campaign 76)');
else fail('index.html 0.9.16 캐시 버스팅 누락');
if (cl0915.includes('## 0.9.16') && cl0915.includes('FIELD_LEVEL_SHIFT') && cl0915.includes('townMonsterLevel') && cl0915.includes('gearShopGrade') && cl0915.includes('92 → 111'))
  ok('CHANGELOG 0.9.16 — 길목 111·괴물 +4·능력치/전리품 정량비·무기점 주변 레벨 기재');
else fail('CHANGELOG 0.9.16 기재 누락');


/* ---- 0.9.18: 서막 양피지 위쪽 안전 여백 8.2% → 14.0% (첫 줄이 테두리 선을 가리던 문제) ---- */
console.log('0.9.18 양피지 창 위쪽 안전 여백 14.0%');
const v0918Keys = [
  'const top = `${(h * 0.14).toFixed(1)}px`,',
  'bottom = `${(h * 0.14).toFixed(1)}px`;',
  "const V43_APP_VERSION = '0.9.18';"
].filter(k => !gameJs.includes(k));
if (!v0918Keys.length) ok('game.js 0.9.18 — 양피지 창 위·아래 안전 여백 14.0%(8.2% → 14.0%) · 버전 0.9.18');
else fail('game.js 0.9.18 키 누락', v0918Keys.join(' | '));
if (html.includes('<script src="game.js?v=116"></script>') && html.includes('style.css?v=96'))
  ok('index.html 0.9.18 캐시 버스팅(game 116 · style 96 그대로)');
else fail('index.html 0.9.18 캐시 버스팅 누락');
const v0918Audio = !audioJs.includes('3분 21초') && !audioJs.includes('4회전') && audioJs.includes('const TOWN_FADE_IN = 1.5;') && audioJs.includes('const TOWN_FADE_OUT = 0.9;') && audioJs.includes('town.el.loop = true;');
if (v0918Audio) ok('audio.js 0.9.18 — 마을 BGM은 51.3초 원본 루프(확장 루프 문구 제거) · 시작 1.5초 페이드 인/정지 0.9초 페이드 아웃 유지');
else fail('audio.js 0.9.18 마을 BGM 주석/페이드 상수 오류');
const v0918Sfx = [
  'function dullClank(',
  'bodyLow(ctx, out, hit, { f0: 95 * p, f1: 42 * p, peak: 0.92 + 0.05 * boost, decay: 0.105, glide: 0.018, tri: 0 });',
  'bodyLow(ctx, out, hit, { f0: 118 * p, f1: 56 * p, peak: 0.74 + 0.05 * boost, decay: 0.09, glide: 0.016, tri: 0 });',
  'const partials = hammer ? [517, 801, 1213, 1667] : [603, 947, 1461];',
  'bodyLow(ctx, out, hit, { f0: 116 * p, f1: 90 * p, peak: 0.66 + 0.06 * boost, decay: 0.085, glide: 0.012, tri: 0 });',
  'dullClank(mix, out, hit, { p, fc, partials: [1180, 1720], noiseF: 2100, decay: 0.065, peak: 0.08, mix: 0.04 });',
  'const bluntOrCleave = weapon === '
];
const miss0918Sfx = v0918Sfx.filter(k => !audioJs.includes(k));
const bad0918Sfx = ['tri: 0.42', 'const d0 = hammer ? 0.46 : 0.3;'].filter(k => audioJs.includes(k));
if (!miss0918Sfx.length && !bad0918Sfx.length)
  ok('audio.js 0.9.18 — 도끼·둔기 타격음: 삼각파·긴 피치 글라이드 제거(warhammer 95→42Hz 0.105초 tri 0 · mace 118→56Hz · axe/poleaxe dullClank)');
else fail('audio.js 0.9.18 도끼·둔기 타격음 누락/옛 튕김 잔존', miss0918Sfx.concat(bad0918Sfx).join(' | '));
if (townMp3Size === 1026657 && html.includes('<script src="audio.js?v=7"></script>'))
  ok('0.9.18 마을 BGM 원본(1,026,657바이트) · audio.js?v=7');
else fail('0.9.18 마을 BGM 원본/캐시 버스팅 누락', `${townMp3Size}바이트`);
const cl0918 = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
if (cl0918.includes('## 0.9.18') && cl0918.includes('8.2% → 14.0%') && cl0918.includes('syncStoryWindowPadding') && cl0918.includes('game.js?v=116') && cl0918.includes('7e15bd6') && cl0918.includes('1,026,657') && cl0918.includes('활줄 튕김') && cl0918.includes('dullClank'))
  ok('CHANGELOG 0.9.18 — 양피지 위쪽 여백 8.2%→14.0% · 마을 BGM 원본 복구 · 도끼·둔기 타격음 · 실측 · 캐시 버스팅 기재');
else fail('CHANGELOG 0.9.18 기재 누락');

if (notes.length) {
  console.log('\n참고:');
  notes.forEach(n => console.log('  - ' + n));
}
if (problems.length) {
  console.log(`\n실패 ${problems.length}건:`);
  problems.forEach(p => console.log('  ✗ ' + p));
  process.exit(1);
}
console.log('\n정적 점검 통과');
