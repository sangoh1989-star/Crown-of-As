/* 크라운 오브 애쉬 — 0.9.0 마을 안 장면
 * 무기점·여관·잡화점·광장에 들어가면 장면 액자 안에 그곳의 배경·진열대·주인을 겹쳐 그린다.
 * 그림은 이미 있는 장면·장비·인물 그림을 쓴다. 주인공과 같은 얼굴이 나오지 않게 다른 종족의 그림을 고른다. */
(() => {
  'use strict';
  const PLACES = {
    forge: {
      bg: 'scenes/kingdom_stone.jpg', pos: '50% 70%', warm: 1, npc: 3, title: '대장장이',
      face: { human: 'dwarf_might', elf: 'dwarf_might', dwarf: 'human_might' },
      goods: ['longsword', 'axe', 'greatsword', 'warhammer', 'spear', 'bow', 'dagger', 'mace', 'dualsword', 'crossbow', 'scythe', 'poleaxe'].map(x => `weapons/${x}.jpg`),
      lines: ['날이 선 놈으로 골라 두었네.', '손에 쥐어 보고 고르게.', '오늘 새벽에 벼린 물건일세.', '무딘 칼로는 길목을 못 넘네.']
    },
    inn: {
      bg: 'scenes/kingdom_stone.jpg', pos: '92% 85%', warm: 0.8, npc: 0, title: '여관 주인',
      face: { human: 'dwarf_luck', elf: 'human_luck', dwarf: 'human_luck' },
      goods: ['potions/hp-1.jpg', 'potions/hp-5.jpg', 'potions/healingDraught.jpg', 'items/wildHerbs.jpg', 'potions/hp-8.jpg', 'items/villageCharm.jpg', 'potions/mp-2.jpg'],
      lines: ['난롯가 자리가 비었습니다. 앉으시지요.', '국이 아직 따뜻합니다.', '짐은 내려놓고 몸부터 녹이세요.']
    },
    general: {
      bg: 'scenes/field_wooden_chest.jpg', pos: '60% 70%', warm: 0.5, npc: 5, title: '약제사',
      face: { human: 'elf_luck', elf: 'human_wisdom', dwarf: 'elf_luck' },
      goods: ['potions/hp-3.jpg', 'potions/mp-3.jpg', 'items/bandage.jpg', 'potions/hp-7.jpg', 'items/wildHerbs.jpg', 'potions/mp-7.jpg', 'items/compass.jpg'],
      lines: ['길에서 상하지 않는 것만 담았어요.', '붉은 병은 상처에, 푸른 병은 마력에 듣습니다.', '떠나기 전에 가방을 한 번 더 보세요.']
    },
    square: {
      bg: 'scenes/village_river.jpg', pos: '50% 60%', warm: 0.35, npc: null, title: '순찰병',
      face: { human: 'elf_vitality', elf: 'human_vitality', dwarf: 'human_vitality' },
      goods: [],
      lines: ['길목이 어수선합니다. 공고판을 보고 가세요.', '해 지기 전에 돌아오시는 게 좋습니다.', '일을 맡길 사람들이 우물가에 있습니다.']
    }
  };
  const RULES = [
    [/ · (?:무기점|대장간 세공|자리 단련|세트 공방)$/, 'forge'],
    [/ · 은촛불 여관$/, 'inn'],
    [/ · (?:잡화점|잡화점 조제|재료 맞바꾸기)$/, 'general'],
    [/ · (?:광장|현상 게시판)$/, 'square']
  ];
  /* 길 위에서 만난 일(나무상자·행상·수레)은 마을 이름이 붙어 있어도 마을 안이 아니다 */
  const ROAD = / · (?:나무상자|떠돌이 행상|쓰러진 수레|되살아난 메아리)$/;
  function townOf(game) {
    const town = game?.campaign?.currentTown,
      loc = String(game?.location || '');
    return town && !game.endingKind && !ROAD.test(loc) && (loc === town.name || loc.startsWith(`${town.name} ·`)) ? town : null;
  }
  const inTown = (game, fighting) => Boolean(!fighting && game?.startedJourney && townOf(game));
  function placeOf(game, fighting) {
    if (!inTown(game, fighting)) return null;
    const rule = RULES.find(([re]) => re.test(String(game.location)));
    return rule ? rule[1] : null;
  }
  let shown = '';
  function update(game, fighting) {
    const img = document.querySelector('#scene-frame-img'),
      frame = img && img.parentNode,
      id = placeOf(game, fighting);
    if (!frame) return null;
    const town = id && townOf(game),
      /* 광장에서 다른 사람과 마주 선 화면에는 순찰병을 세우지 않는다 */
      crowd = id === 'square' && !/(?:광장|게시판)$/.test(document.querySelector('#story-title')?.textContent || ''),
      key = id ? [id, town.id, game.race, crowd].join('|') : '';
    if (key === shown && (!key || frame.querySelector('.town-place'))) return id;
    shown = key;
    frame.querySelectorAll('.town-place, .town-say').forEach(x => x.remove());
    frame.classList.toggle('has-place', Boolean(id));
    if (!id) return null;
    const p = PLACES[id],
      n = Math.max(0, (window.CROWN_WORLD?.villages || []).findIndex(v => v.id === town.id)),
      url = x => `url("assets/${x}")`,
      el = (cls, bg) => {
        const e = document.createElement('div');
        e.className = cls;
        if (bg) e.style.backgroundImage = url(bg);
        return e;
      },
      box = el('town-place');
    box.setAttribute('aria-hidden', 'true');
    box.dataset.place = id;
    box.style.setProperty('--warm', p.warm);
    const back = el('tp-back', p.bg);
    back.style.backgroundPosition = p.pos;
    box.append(back, el('tp-glow'));
    if (p.goods.length) {
      const wall = el('tp-wall');
      for (let i = 0; i < 7; i++) wall.append(el('tp-good', p.goods[(i + n) % p.goods.length]));
      box.append(wall);
    }
    if (!crowd) box.append(el('tp-keeper', `characters/${p.face[game.race] || p.face.human}.jpg`));
    box.append(el('tp-counter'));
    img.after(box);
    if (!crowd) {
      const say = el('town-say'),
        name = document.createElement('b'),
        who = p.npc == null ? '' : window.CROWN_CAMPAIGN?.api?.npcFor?.(town, p.npc) || '';
      name.textContent = who ? `${p.title} ${who}` : p.title;
      const line = document.createElement('span');
      line.textContent = p.lines[n % p.lines.length];
      say.append(name, line);
      frame.append(say);
    }
    return id;
  }
  window.CROWN_TOWN = { PLACES, placeOf, inTown, update };
})();
