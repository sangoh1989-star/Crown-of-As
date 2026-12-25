#!/usr/bin/env node
/* 정적 점검: JavaScript 문법, HTML 참조·id·캐시 버스팅, CSS 중괄호·글자 크기, 절대 경로(file:// 호환) 확인.
 * 사용: node tools/check-static.js */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const JS_FILES = ['game.js', 'world-content.js', 'campaign.js', 'story-events.js'];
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
  'crown-of-ash-endings-v1',
  'crown-of-ash-compact-log'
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
if (gameJs.includes("const COMBAT_ART_VER = '0.5.4'") && gameJs.includes('combatArtUrl(art.file)') && gameJs.includes('combatArtUrl(file)'))
  ok('전투 일러스트 캐시 버스팅(?v=0.5.4)');
else fail('전투 일러스트 캐시 버스팅 누락');
if (css.includes('"}') || css.includes("}, {")) fail('CSS 깨진 구문 의심', 'gap: 10px;" 형태');
else ok('CSS 깨진 구문 없음');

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
