/* 크라운 오브 애쉬의 일반 스크립트(game.js → world-content.js → campaign.js → story-events.js)를
 * Node.js vm 컨텍스트에서 그대로 불러오는 공용 로더.
 * 브라우저가 없어도 데이터 무결성·시나리오 스모크·밸런스 점검을 실제 코드로 돌리기 위한 최소 DOM 대역을 제공한다.
 * (빌드 도구 없음 — 브라우저의 file:// 실행 방식은 바꾸지 않는다.) */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..', '..');
/* 0.5.20 — audio.js(전투 사운드 엔진)를 맨 앞에 둔다. 브라우저에서는 AudioContext가 없으면(Node 대역처럼) 조용한 no-op으로 동작한다. */
/* 0.5.31 — legacy.js(연대기·동행·전조·옛 유산·여관·다중 결말)를 맨 뒤에 더한다. */
const SCRIPT_ORDER = ['lightning.js', 'audio.js', 'game.js', 'world-content.js', 'dungeon-maps.js', 'town-scenes.js', 'campaign.js', 'seals.js', 'story-events.js', 'legacy.js'];

function makeClassList(el) {
  const set = new Set();
  const sync = () => {
    el._className = [...set].join(' ');
  };
  return {
    add: (...names) => {
      names.forEach(n => n && set.add(n));
      sync();
    },
    remove: (...names) => {
      names.forEach(n => set.delete(n));
      sync();
    },
    toggle: (name, force) => {
      const on = force === undefined ? !set.has(name) : Boolean(force);
      if (on) set.add(name);
      else set.delete(name);
      sync();
      return on;
    },
    contains: name => set.has(name),
    replace: from => {
      set.clear();
      String(from)
        .split(/\s+/)
        .forEach(n => n && set.add(n));
      sync();
    },
    _reset: value => {
      set.clear();
      String(value || '')
        .split(/\s+/)
        .forEach(n => n && set.add(n));
    }
  };
}

let elementSeq = 0;
class Element {
  constructor(tag, doc) {
    this._doc = doc;
    this.tagName = String(tag || 'div').toUpperCase();
    this._id = '';
    this._className = '';
    this.classList = makeClassList(this);
    this.children = [];
    this.parentElement = null;
    this.style = {};
    this.dataset = {};
    this.hidden = false;
    this.disabled = false;
    this.value = '아린';
    this._text = '';
    this._html = '';
    this.attributes = {};
    this.listeners = {};
    this.onclick = null;
    this.scrollTop = 0;
    this.scrollHeight = 0;
    this._seq = elementSeq++;
  }
  get id() {
    return this._id;
  }
  set id(v) {
    this._id = String(v || '');
    if (this._id) this.attributes.id = this._id;
    if (this._doc && this._id) this._doc.__byId.set(this._id, this);
  }
  get className() {
    return this._className;
  }
  set className(v) {
    this._className = String(v || '');
    this.classList._reset(this._className);
  }
  get textContent() {
    if (this.children.length && !this._text) return this.children.map(c => c.textContent).join(' ');
    return this._text;
  }
  set textContent(v) {
    this._text = String(v ?? '');
    this._html = '';
    this.children = [];
  }
  get innerHTML() {
    return this._html;
  }
  set innerHTML(v) {
    this._html = String(v ?? '');
    this._text = '';
    this.children = [];
    if (this._doc) parseHtmlInto(this, this._html, this._doc);
  }
  get firstElementChild() {
    return this.children[0] || null;
  }
  get lastElementChild() {
    return this.children[this.children.length - 1] || null;
  }
  append(...nodes) {
    for (const node of nodes) {
      if (node == null || node === false) continue;
      if (typeof node === 'string') {
        this._text += node;
        continue;
      }
      if (node._doc && node._doc !== this._doc) continue;
      node.parentElement = this;
      this.children.push(node);
    }
  }
  replaceChildren(...nodes) {
    this.children = [];
    this._text = '';
    this._html = '';
    this.append(...nodes);
  }
  remove() {
    if (!this.parentElement) return;
    const i = this.parentElement.children.indexOf(this);
    if (i >= 0) this.parentElement.children.splice(i, 1);
    this.parentElement = null;
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name === 'id') this.id = value;
    if (name === 'class') this.className = value;
    if (name === 'disabled') this.disabled = true;
    if (name === 'hidden') this.hidden = true;
  }
  getAttribute(name) {
    if (name === 'id') return this._id || null;
    if (name === 'class') return this._className || null;
    return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null;
  }
  removeAttribute(name) {
    delete this.attributes[name];
    if (name === 'disabled') this.disabled = false;
  }
  addEventListener(type, fn) {
    (this.listeners[type] ||= []).push(fn);
  }
  removeEventListener() {}
  dispatchEvent(type, extra = {}) {
    const ev = { type, target: this, preventDefault() {}, stopPropagation() {}, ...extra };
    if (type === 'click' && typeof this.onclick === 'function') this.onclick(ev);
    for (const fn of this.listeners[type] || []) fn(ev);
  }
  click() {
    this.dispatchEvent('click');
  }
  focus() {}
  blur() {}
  scrollTo() {}
  scrollIntoView() {}
  insertAdjacentHTML() {}
  closest(selector) {
    let node = this;
    while (node) {
      if (node.matches && node.matches(selector)) return node;
      node = node.parentElement;
    }
    return null;
  }
  matches(selector) {
    return matchesSimple(this, selector);
  }
  querySelector(selector) {
    return queryAll(this, selector, false)[0] || null;
  }
  querySelectorAll(selector) {
    return queryAll(this, selector, false);
  }
  getBoundingClientRect() {
    return { top: 0, left: 0, width: 0, height: 0 };
  }
}

function parseSimpleToken(token) {
  const out = { tag: null, id: null, classes: [], attrs: [] };
  let rest = token.trim();
  const attrRe = /\[([^\]=]+)(?:=["']?([^\]"']+)["']?)?\]/g;
  rest = rest.replace(attrRe, (_, name, value) => {
    out.attrs.push({ name: name.trim(), value });
    return '';
  });
  rest = rest.replace(/#([A-Za-z0-9_-]+)/g, (_, id) => {
    out.id = id;
    return '';
  });
  rest = rest.replace(/\.([A-Za-z0-9_-]+)/g, (_, cls) => {
    out.classes.push(cls);
    return '';
  });
  rest = rest.trim();
  if (rest && rest !== '*') out.tag = rest.toUpperCase();
  return out;
}
function matchesSimple(el, selector) {
  const token = parseSimpleToken(selector);
  if (token.tag && el.tagName !== token.tag) return false;
  if (token.id && el.id !== token.id) return false;
  for (const c of token.classes) if (!el.classList.contains(c)) return false;
  for (const a of token.attrs) {
    if (a.name.startsWith('data-')) {
      const key = a.name.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
      if (a.value === undefined) {
        if (!(key in el.dataset) && !(a.name in el.attributes)) return false;
      } else if (String(el.dataset[key] ?? el.attributes[a.name]) !== String(a.value)) return false;
    } else if (el.getAttribute(a.name) !== String(a.value ?? '')) return false;
  }
  return true;
}
function collectDescendants(root, out = []) {
  for (const child of root.children) {
    out.push(child);
    collectDescendants(child, out);
  }
  return out;
}
function queryAll(root, selector, includeRoot) {
  const tokens = String(selector)
    .replace(/:scope\s*>\s*/g, '> ')
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) return [];
  let current = includeRoot ? [root] : [root];
  let first = true;
  for (let i = 0; i < tokens.length; i++) {
    let token = tokens[i],
      direct = false;
    if (token === '>') {
      direct = true;
      token = tokens[++i];
      if (!token) break;
    }
    const next = [];
    for (const base of current) {
      const candidates = direct ? base.children : collectDescendants(base);
      for (const c of candidates) {
        if (!next.includes(c) && matchesSimple(c, token)) next.push(c);
      }
    }
    current = next;
    first = false;
  }
  return current;
}

/* innerHTML 대역: 간단한 스택 기반 파서로 태그의 중첩 구조를 재현해
 * querySelector('.choices .choice-button')·dataset.spell 같은 조회가 브라우저와 비슷하게 동작한다. */
const VOID_TAGS = new Set([
  'br',
  'hr',
  'img',
  'input',
  'meta',
  'link',
  'path',
  'circle',
  'polyline',
  'ellipse',
  'rect',
  'line',
  'source',
  'area',
  'base',
  'col',
  'embed',
  'param',
  'track',
  'wbr'
]);
function parseHtmlInto(parent, html, doc) {
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)(\/?)>/g;
  const stack = [parent];
  let m;
  while ((m = tagRe.exec(html))) {
    const closing = m[1] === '/',
      tag = m[2],
      attrText = m[3] || '',
      selfClosing = m[4] === '/';
    const top = stack[stack.length - 1];
    if (closing) {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tagName === tag.toUpperCase()) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const el = new Element(tag, doc);
    const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let a;
    while ((a = attrRe.exec(attrText))) {
      const name = a[1],
        value = a[2] ?? a[3] ?? a[4] ?? '';
      el.setAttribute(name, value);
      if (name.startsWith('data-')) {
        const key = name.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        el.dataset[key] = value;
      }
      if (name === 'src') el.src = value;
    }
    el.parentElement = top;
    top.children.push(el);
    if (!selfClosing && !VOID_TAGS.has(tag.toLowerCase())) stack.push(el);
  }
}

function createDocument() {
  const doc = {
    __byId: new Map(),
    listeners: {},
    body: null,
    documentElement: null,
    createElement(tag) {
      return new Element(tag, doc);
    },
    querySelector(selector) {
      const simple = String(selector).trim();
      if (/^#[A-Za-z0-9_-]+$/.test(simple)) {
        const id = simple.slice(1);
        return doc.__byId.get(id) || null;
      }
      return queryAll(doc.body, simple)[0] || null;
    },
    querySelectorAll(selector) {
      return queryAll(doc.body, selector);
    },
    addEventListener(type, fn) {
      (doc.listeners[type] ||= []).push(fn);
    },
    removeEventListener() {},
    dispatchEvent(type, extra = {}) {
      for (const fn of doc.listeners[type] || []) fn({ type, target: doc.body, ...extra });
    },
    getElementById(id) {
      return doc.__byId.get(id) || null;
    }
  };
  doc.body = new Element('body', doc);
  doc.documentElement = new Element('html', doc);
  return doc;
}

function createStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(String(k)) ? map.get(String(k)) : null),
    setItem: (k, v) => map.set(String(k), String(v)),
    removeItem: k => map.delete(String(k)),
    clear: () => map.clear(),
    key: i => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
    _dump: () => Object.fromEntries(map)
  };
}

function loadGame() {
  const doc = createDocument();
  // index.html의 정적 요소(#story-feed, #story-choices, #combat-panel 등)를 id/class 수준으로 먼저 등록한다.
  parseHtmlInto(doc.body, fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), doc);
  const storage = createStorage();
  const sandbox = {
    console,
    document: doc,
    localStorage: storage,
    navigator: { userAgent: 'node-tools' },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    requestAnimationFrame: fn => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    /* DOM 대역에는 실제 타이머·애니메이션 흐름이 없으므로, 게임이 0.4.6부터 지원하는
     * ‘모션 줄이기(prefers-reduced-motion: reduce)’ 모드를 켜 둔 것으로 알린다.
     * 그 모드에서는 전투 연출 시퀀스(startCombatSequence)가 지연 없이 그 자리에서 바로 끝나
     * 한 번의 combatTurn 호출이 턴 계산·보상·장면 전환까지 동기적으로 마무리된다. */
    matchMedia: query => ({
      matches: typeof query === 'string' && /prefers-reduced-motion\s*:\s*reduce/.test(query),
      addEventListener() {},
      removeEventListener() {}
    }),
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
    alert() {},
    URL: { createObjectURL: () => 'blob:stub', revokeObjectURL() {} },
    Blob: class Blob {
      constructor(parts, options) {
        this.parts = parts;
        this.options = options;
      }
    },
    Image: class Image {
      constructor() {
        this.onload = null;
        this.onerror = null;
        this.src = '';
      }
    },
    MutationObserver: class MutationObserver {
      constructor(cb) {
        this.cb = cb;
      }
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const file of SCRIPT_ORDER) {
    const full = path.join(ROOT, file);
    const code = fs.readFileSync(full, 'utf8');
    vm.runInContext(code, ctx, { filename: full });
  }
  const exportCode = `globalThis.__GAME_EXPORTS = {
    getGame: () => game,
    setGame: v => { game = v; },
    getCombat: () => combat,
    setCombat: v => { combat = v; },
    getBuild: () => build,
    setBuild: v => { build = v; },
    getLastCombatAction: () => lastCombatAction,
    getAudio: () => window.CrownAudio,
    DATA, ITEM_BY_NAME, SCHEMA_VERSION, ENDING_LABELS, ENDINGS_KEY, ENDING_TEXTS, ENDING_MEMORIES,
    V43_APP_VERSION, D9_CLASH_BONUS_PER_DIFF,
    begin, scene, render, log, startCombat, combatTurn, attackPreview,
    equipItem, useItem, addItem, removeInventoryItem, gainXp, ending, addEndingChoice,
    endingStandings, endingSummaryLine, endingChoiceHint,
    readEndingChronicle, recordEndingSeen, endingMemorySummary, updateEndingMemoryUI,
    upgradeSavedCharacter, writeSave, writeSaveSlot, readSave, loadSavedGame, loadSlot,
    autoSave, listSaves, saveCurrentGame, exportSave, reset, drawSetup, updateLoadButton,
    deleteSaveSlot, importSaveText, keyForSlot, migrateLegacySave, pluralMonsterName, josa,
    monsterGradeDropOf, monsterDropChance, monsterDropContextMultiplier, MONSTER_GRADE_DROP, DROP_GRADE_TABLE,
    MONSTER_GRADE_WEIGHTS, MONSTER_GRADE_ORDER, MONSTER_GRADE_LABELS, MONSTER_GRADE_KEYS, MONSTER_DROP_BASE,
    monsterGradeLabelOf, monsterGradeKeyOf, monsterGradeWeightOf, monsterIsBossOf, normalizeMonsterGradeLabel,
    v44FieldScene, v44TerrainClassOf, FIELD_SCENE_RULES, V43_SCENES,
    characterArtFile, characterArtSrc, characterArtFiles, updateCreationShowcase,
    syncEquipmentVitals, derivedStats, totalStat, accuracyVs, monsterStatsForLevel, xpForLevel,
    tierForLevel, referencePower, combatPower, referenceGame, withGame,
    equipmentComparison, equipmentComparisonHtml, renderInventory, renderEquipment,
    v43StandingFor, v43RelicStates, v43Objective, v43RefreshQuest, combatArtFor,
    syncRepeatActionButton,
    roll, rollLuckyD9, gainMonsterLoot, startFinaleFight, showInn: null,
    itemGradeForLevel, progressBandForLevel, DROP_GRADE_TABLE, rollDropGrade, rollEquipDropId,
    equippedSetState, setBonusLabel, weaponSkillList, renderCombatMainChoices, openCombatSkills,
    DROP_GEAR_FAMILIES, DROP_WEAPON_FAMILIES, DROP_ARMOR_FAMILIES,
    weaponArtUrl, itemArtUrl, weaponFamilyOf, itemIdOf, armorArtUrl, potionArtUrl, lootArtUrl
  };`;
  vm.runInContext(exportCode, ctx, { filename: 'tools/epilogue.js' });
  return {
    ctx,
    window: sandbox,
    document: doc,
    storage,
    exports: sandbox.__GAME_EXPORTS,
    root: ROOT,
    run: code => vm.runInContext(code, ctx, { filename: 'tools/inline.js' })
  };
}

/* ---- 테스트 도우미 ---- */
function choiceButtons(doc, rootSel = '#story-choices') {
  const root = doc.querySelector(rootSel);
  if (!root) return [];
  return root.children.filter(
    c => c.classList.contains('story-choice-line') || c.classList.contains('choice-button')
  );
}
function findChoice(doc, text, rootSel = '#story-choices') {
  return (
    choiceButtons(doc, rootSel).find(
      c => c.innerHTML.includes(text) || c.textContent.includes(text)
    ) || null
  );
}
function clickChoice(doc, text, rootSel = '#story-choices') {
  const btn = findChoice(doc, text, rootSel);
  if (!btn) {
    const labels = choiceButtons(doc, rootSel)
      .map(c => c.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
      .join(' | ');
    throw new Error(`선택지를 찾을 수 없습니다: "${text}" (현재: ${labels || '없음'})`);
  }
  btn.click();
  return btn;
}
function choiceLabels(doc, rootSel = '#story-choices') {
  return choiceButtons(doc, rootSel).map(c =>
    c.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  );
}

module.exports = {
  ROOT,
  SCRIPT_ORDER,
  loadGame,
  choiceButtons,
  findChoice,
  clickChoice,
  choiceLabels
};
