/* 크라운 오브 애쉬 — 0.9.0 마을 안 장면
 * 무기점·세트 공방·여관·주점·잡화점·광장에 들어가면 장면 액자 안에 그곳의 장면을 겹쳐 그린다.
 * 0.9.3 — 상점 4종(무기점·여관·잡화점·세트 공방)은 16:9 전체 유화(full) 한 장 위에 주인 대사만 얹는다.
 * 0.9.4 — 전체 유화는 cover 대신 contain(원본 16:9)으로 centered, 좌우는 흐린 같은 그림으로 채운다(style.css `.tp-full`).
 * 0.9.6 — 광장도 전체 유화(`shop_square.jpg`)를 쓴다. 다른 사람과 마주 선 화면(crowd)에서는 순찰병 대사만 감춘다.
 * 0.9.7 — 주인 대사(.town-say)는 장소와 상관없이 그림 속 캐릭터 바로 밑 하단 중앙에 통일한다(style.css).
 * 0.9.10 — 선술집(주점)도 16:9 전체 유화(`shop_tavern.jpg`, 잿불 난로와 선술집 주인·구석의 정보상)를 쓴다.
 *           나루터 정보상·교역소가 잡화점·주점으로 나뉘어 없어졌듯 장면도 다른 상점들과 같은 한 장 그림이 된다.
 * 겹침 장면의 그림은 이미 있는 장면·장비·인물 그림을 쓴다. 주인공과 같은 얼굴이 나오지 않게 다른 종족의 그림을 고른다. */
(() => {
  'use strict';
  const PLACES = {
    forge: {
      full: 'scenes/shop_forge.jpg',
      bg: 'scenes/kingdom_stone.jpg', pos: '50% 70%', warm: 1, npc: 3, title: '대장장이',
      face: { human: 'dwarf_might', elf: 'dwarf_might', dwarf: 'human_might' },
      goods: ['longsword', 'axe', 'greatsword', 'warhammer', 'spear', 'bow', 'dagger', 'mace', 'dualsword', 'crossbow', 'scythe', 'poleaxe'].map(x => `weapons/${x}.jpg`),
      lines: ['날이 선 놈으로 골라 두었네.', '손에 쥐어 보고 고르게.', '오늘 새벽에 벼린 물건일세.', '무딘 칼로는 길목을 못 넘네.']
    },
    inn: {
      full: 'scenes/shop_inn.jpg',
      bg: 'scenes/kingdom_stone.jpg', pos: '92% 85%', warm: 0.8, npc: 0, title: '여관 주인',
      face: { human: 'dwarf_luck', elf: 'human_luck', dwarf: 'human_luck' },
      goods: ['potions/hp-1.jpg', 'potions/hp-5.jpg', 'potions/healingDraught.jpg', 'items/wildHerbs.jpg', 'potions/hp-8.jpg', 'items/villageCharm.jpg', 'potions/mp-2.jpg'],
      lines: ['난롯가 자리가 비었습니다. 앉으시지요.', '국이 아직 따뜻합니다.', '짐은 내려놓고 몸부터 녹이세요.']
    },
    general: {
      full: 'scenes/shop_general.jpg',
      bg: 'scenes/field_wooden_chest.jpg', pos: '60% 70%', warm: 0.5, npc: 5, title: '약제사',
      face: { human: 'elf_luck', elf: 'human_wisdom', dwarf: 'elf_luck' },
      goods: ['potions/hp-3.jpg', 'potions/mp-3.jpg', 'items/bandage.jpg', 'potions/hp-7.jpg', 'items/wildHerbs.jpg', 'potions/mp-7.jpg', 'items/compass.jpg'],
      lines: ['길에서 상하지 않는 것만 담았어요.', '붉은 병은 상처에, 푸른 병은 마력에 듣습니다.', '떠나기 전에 가방을 한 번 더 보세요.']
    },
    workshop: {
      full: 'scenes/shop_workshop.jpg',
      bg: 'scenes/kingdom_stone.jpg', pos: '78% 62%', warm: 0.9, npc: 9, title: '세공 장인',
      face: { human: 'elf_might', elf: 'dwarf_might', dwarf: 'human_might' },
      goods: ['armor', 'helmet', 'gloves', 'shield', 'boots'].map(x => `armor/${x}-g3.jpg`),
      lines: ['별의 조각은 남기고, 쓸 만한 부위만 골라 드리지요.', '옵션은 한 줄씩 다시 굴릴 수 있습니다.', '이 모루 위에서는 전설도 신화가 되지요.']
    },
    tavern: {
      full: 'scenes/shop_tavern.jpg',
      bg: 'scenes/village_river.jpg', pos: '20% 72%', warm: 0.95, npc: 4, title: '선술집 주인',
      face: { human: 'elf_luck', elf: 'dwarf_luck', dwarf: 'human_luck' },
      goods: ['potions/healingDraught.jpg', 'items/villageCharm.jpg', 'potions/hp-5.jpg', 'items/wildHerbs.jpg', 'potions/mp-2.jpg', 'items/compass.jpg', 'potions/hp-8.jpg'],
      lines: ['오늘 난롯가는 자리가 넉넉합니다. 안쪽으로 앉으시지요.', '길손들이 새 소식을 물고 왔습니다. 한 잔 들으며 들어 보세요.', '이 마을 이야기라면 제가 제일 잘 압니다.']
    },
    square: {
      /* 0.9.6 — 광장도 상점 4곳처럼 16:9 전체 유화 한 장(정면 지역 성 경비병) 위에 순찰병 대사만 얹는다 */
      full: 'scenes/shop_square.jpg',
      bg: 'scenes/village_river.jpg', pos: '50% 60%', warm: 0.35, npc: null, title: '순찰병',
      face: { human: 'elf_vitality', elf: 'human_vitality', dwarf: 'human_vitality' },
      goods: [],
      lines: ['길목이 어수선합니다. 공고판을 보고 가세요.', '해 지기 전에 돌아오시는 게 좋습니다.', '일을 맡길 사람들이 우물가에 있습니다.']
    }
  };
  const RULES = [
    [/ · (?:무기점|대장간 세공|자리 단련)$/, 'forge'],
    [/ · 세트 공방$/, 'workshop'],
    [/ · 은촛불 여관$/, 'inn'],
    [/ · (?:잡화점|잡화점 조제|재료 맞바꾸기)$/, 'general'],
    [/ · (?:광장|현상 게시판)$/, 'square'],
    [/ · 주점$/, 'tavern']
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
      p = id ? PLACES[id] : null,
      heading = document.querySelector('#story-title')?.textContent || '',
      /* 광장에서 다른 사람과 마주 선 화면, 선술집에서 사연·재회를 펼친 화면에는 주인을 세우지 않는다 */
      crowd = (id === 'square' && !/(?:광장|게시판)$/.test(heading)) || (id === 'tavern' && heading !== '잿불 선술집'),
      /* 전체 유화(full) 장소는 주인 대사만 얹는다(위치는 style.css .town-say — 하단 중앙 통일) */
      full = Boolean(p?.full),
      key = id ? [id, town.id, game.race, crowd].join('|') : '';
    if (key === shown && (!key || frame.querySelector('.town-place'))) return id;
    shown = key;
    frame.querySelectorAll('.town-place, .town-say').forEach(x => x.remove());
    frame.classList.toggle('has-place', Boolean(id));
    frame.classList.toggle('has-full', full);
    if (!id) return null;
    const n = Math.max(0, (window.CROWN_WORLD?.villages || []).findIndex(v => v.id === town.id)),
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
    if (full) {
      box.append(el('tp-full-blur', p.full), el('tp-full', p.full), el('tp-shade'));
      img.after(box);
    } else {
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
    }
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
