/* Kingdom roads, village services, rumors, and level-scaled encounters. */
(() => {
  const W = window.CROWN_WORLD,
    baseScene = scene,
    baseLoot = gainMonsterLoot;
  const dungeonTypes = {
    cave: { name: '수상한 동굴', boss: '고대 파수자' },
    crypt: { name: '잊힌 왕릉', boss: '왕릉의 망령 기사' }
  };
  const $ = s => document.querySelector(s),
    el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
  const starts = { river: '강물나루', leaf: '은잎숲', stone: '돌숨산채' };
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
    'sword',
    'dao',
    'spear',
    'axe',
    'greatsword',
    'bow',
    'dagger',
    'staff',
    'wand',
    'helmet',
    'armor',
    'gloves',
    'boots',
    'shield'
  ];
  const gearId = (family, tier) => `${family}-${String(Math.max(0, Math.min(49, tier))).padStart(2, '0')}`;
  function randomFieldCount() {
    return 8 + Math.floor(Math.random() * 5);
  }
  function ensureCampaign() {
    if (!game.campaign) game.campaign = { completed: {}, visitedFields: 0, completedFieldKeys: [] };
    if (!game.campaign.completed) game.campaign.completed = {};
    if (!Number.isFinite(game.campaign.visitedFields)) game.campaign.visitedFields = 0;
    if (!Array.isArray(game.campaign.completedFieldKeys)) game.campaign.completedFieldKeys = [];
    const c = game.campaign;
    if (c.kingdom && c.currentTown && !Number.isFinite(c.fieldTarget)) c.fieldTarget = randomFieldCount();
    return c;
  }
  function clear() {
    $('#story-feed').replaceChildren();
    $('#choices').replaceChildren();
  }
  function button(label, sub, fn) {
    const b = el('button', 'choice-button');
    b.innerHTML = `<span class="choice-number">✧</span><span class="choice-copy"><strong>${label}</strong><small>${sub || ''}</small></span>`;
    b.onclick = fn;
    $('#choices').append(b);
  }
  function npcFor(town, offset) {
    const i = Math.max(
      0,
      W.villages.findIndex(v => v.id === town.id)
    );
    return npcNames[(i + offset) % npcNames.length];
  }
  function openCampaign() {
    const c = ensureCampaign();
    clear();
    game.location = '세 왕국의 경계';
    $('#story-title').textContent = '왕관 아래 세 맹약';
    $('#location-kicker').textContent = '세이룬력 843년 · 세 왕국 순례';
    log(
      '세 왕국의 국경은 원형 대륙의 중심에서 맞닿고, 각 왕국의 수도는 중심부에 자리합니다. 순례는 종족의 고향에 있는 변두리 작은 마을에서 시작합니다.'
    );
    const card = el('div', '');
    card.innerHTML = buildWorldMap();
    $('#story-feed').append(card.firstElementChild);
    if (c.kingdom && c.currentTown)
      button(
        `현재 여정 재개 · ${c.currentTown.name}`,
        `다음 마을까지 필드 ${Math.max(0, (c.fieldTarget || 10) - c.fieldStep)}곳 남음`,
        showTown
      );
    else {
      const remaining = W.kingdoms.filter(k => !c.completed[k.id]),
        home = remaining.find(k => k.id === homeKingdom());
      if (home && !Object.keys(c.completed).length)
        button(
          `변경 마을 ${starts[home.id]}에서 여정을 시작한다`,
          `고향 왕국 ${home.name} · 수도 ${home.capital}까지 이어지는 길`,
          () => beginKingdom(home)
        );
      else
        for (const k of remaining)
          button(
            `${k.name}의 경계길로 향한다`,
            `다음 변경 마을 ${starts[k.id]} · 수도 ${k.capital}까지 길을 잇는다`,
            () => beginKingdom(k)
          );
      if (!remaining.length)
        button('왕도 지하로 향한다', '세 왕국의 맹약이 모인 마지막 원정', () => baseScene('finale'));
    }
    button('지도를 접는다', '현재 여정 화면으로 돌아간다', () =>
      c.currentField ? showField(c.currentField) : c.currentTown ? showTown() : openCampaign()
    );
  }
  function beginKingdom(k) {
    const c = ensureCampaign();
    c.kingdom = k.id;
    c.kingdomIndex = W.kingdoms.findIndex(x => x.id === k.id);
    c.townIndex = 0;
    c.fieldStep = 0;
    c.fieldTarget = randomFieldCount();
    c.visitedInKingdom = 0;
    c.forkOptions = null;
    c.currentTown =
      W.villages.find(v => v.kingdom === k.id && v.name === starts[k.id]) ||
      W.villages.find(v => v.kingdom === k.id);
    c.rumor = null;
    c.currentField = null;
    c.routeBase = null;
    showTown();
  }
  function kingdomRoute() {
    const h = W.kingdoms.findIndex(k => k.id === homeKingdom());
    return W.kingdoms.map((_, i) => W.kingdoms[(h + i) % W.kingdoms.length]);
  }
  function getLegDestinations(c) {
    const towns = W.villages.filter(v => v.kingdom === c.kingdom),
      next = towns[c.townIndex + 1];
    if (next) return next;
    const order = kingdomRoute(),
      index = order.findIndex(k => k.id === c.kingdom),
      neighbor = order[index + 1];
    return neighbor && !c.completed[neighbor.id]
      ? W.villages.find(v => v.kingdom === neighbor.id && v.frontier) || null
      : null;
  }
  function showTown(note = '') {
    if (typeof note !== 'string') note = '';
    const c = ensureCampaign(),
      town = c.currentTown,
      k = W.kingdoms.find(x => x.id === c.kingdom),
      dest = getLegDestinations(c),
      townCount = W.villages.filter(v => v.kingdom === c.kingdom).length;
    c.lastTown = town;
    window.autoSave?.();
    game.location = town.name;
    clear();
    $('#story-title').textContent =
      `${town.name} · ${town.capital ? '수도' : town.frontier ? '변경 마을' : townIndexLabel(c.townIndex + 1) + ' 마을'}`;
    $('#location-kicker').textContent =
      `${k.name} · ${k.ruler}의 영토 · ${townIndexLabel(c.townIndex + 1)}/${townCount}`;
    render();
    log(
      `${town.description} 여관과 무기점, 잡화점, 광장을 오갈 수 있습니다.${dest ? ` 다음 마을 ${dest.name}까지는 갈림길을 골라 ${c.fieldTarget}곳의 필드를 지나야 합니다.` : ' 이곳은 왕국 순례길의 마지막 마을입니다.'}`
    );
    if (note) log(note, 'system');
    window.CROWN_STORY?.offer(town);
    button('여관 · 은촛불 여관', `주인 ${npcFor(town, 0)} · 숙박으로 생명력·기력 회복`, () => showInn(town));
    button('무기점 · 모루와 별', `대장장이 ${npcFor(town, 3)} · 무기와 갑옷 구입·판매`, () =>
      showShop(town, '무기점')
    );
    button('잡화점 · 길손의 보따리', `약제사 ${npcFor(town, 5)} · 물약·재료 구입·판매`, () =>
      showShop(town, '잡화점')
    );
    button('광장 · 왕실 공고판', `${npcFor(town, 6)} 촌장과 주민들에게 주변 필드 소문을 듣는다`, () =>
      showSquare(town, '', Math.random() < 0.05)
    );
    button('세계 지도 펼쳐보기', '현재 위치와 세 왕국의 마을 배치 확인', showWorldMap);
    if (dest)
      button(
        `길목으로 나간다 · ${dest.name} 방면`,
        `마을 사이 ${c.fieldTarget}곳 안팎의 필드에서 양갈래 길과 주변 탐색`,
        () => showFork()
      );
    else button('왕국의 순례를 마친다', '다음 왕국으로 향하는 경계길을 연다', () => completeKingdom(k));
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
  function buildWorldMap() {
    const cx = 500,
      cy = 345,
      radius = 292,
      centers = { river: -90, leaf: 30, stone: 150 },
      coords = {};
    for (const [ki, k] of W.kingdoms.entries()) {
      const mid = centers[k.id] ?? -90 + ki * 120,
        group = W.villages.filter(v => v.kingdom === k.id),
        centerIndex = (group.length - 1) / 2,
        spread = 48 / Math.max(1, group.length - 1);
      for (const [i, town] of group.entries()) {
        const angle = town.capital ? mid : mid + (i - centerIndex) * spread,
          distance = town.capital ? 88 : 132 + Math.abs(i - centerIndex) * 25;
        coords[town.id] = mapPoint(cx, cy, distance, angle);
      }
    }
    const sectors = W.kingdoms
      .map((k, i) => {
        const mid = centers[k.id] ?? -90 + i * 120,
          a = mapPoint(cx, cy, radius, mid - 60),
          b = mapPoint(cx, cy, radius, mid + 60);
        return `<path class="map-sector map-${k.id}" d="M ${cx} ${cy} L ${a.x.toFixed(1)} ${a.y.toFixed(1)} A ${radius} ${radius} 0 0 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)} Z"/>`;
      })
      .join('');
    const roads = W.kingdoms
      .map(k => {
        const towns = W.villages.filter(v => v.kingdom === k.id);
        return `<polyline class="map-road" points="${towns.map(t => `${coords[t.id].x.toFixed(1)},${coords[t.id].y.toFixed(1)}`).join(' ')}"/>`;
      })
      .join('');
    const boundaries = [-30, 90, 210]
      .map(a => {
        const p = mapPoint(cx, cy, radius, a);
        return `<path class="map-border" d="M ${cx} ${cy} L ${p.x.toFixed(1)} ${p.y.toFixed(1)}"/>`;
      })
      .join('');
    const towns = W.villages
      .map(t => {
        const p = coords[t.id],
          idx = t.mapIndex + 1,
          current = game.campaign?.kingdom === t.kingdom && game.campaign?.currentTown?.id === t.id,
          active = game.campaign?.kingdom === t.kingdom && game.campaign.townIndex === t.mapIndex,
          home = !game.campaign?.kingdom && t.frontier && t.kingdom === homeKingdom(),
          capital = t.capital;
        const cls = [
          capital ? 'capital' : 'village-dot',
          current || home ? 'current' : '',
          active ? 'active' : '',
          t.frontier ? 'frontier' : ''
        ]
          .filter(Boolean)
          .join(' ');
        return `<g class="${cls}"><title>${t.kingdomName} · ${t.name}${capital ? ' · 수도' : ''}${t.frontier ? ' · 시작 변경 마을' : ''}</title><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${capital ? 11 : 7}"/><text x="${p.x.toFixed(1)}" y="${(p.y + 3.3).toFixed(1)}" text-anchor="middle">${capital ? '★' : idx}</text></g>`;
      })
      .join('');
    const labels = W.kingdoms
      .map((k, i) => {
        const p = mapPoint(cx, cy, 178, centers[k.id] ?? -90 + i * 120);
        return `<text class="map-kingdom-label" x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="middle">${k.name}</text><text class="map-capital-label" x="${p.x.toFixed(1)}" y="${(p.y + 18).toFixed(1)}" text-anchor="middle">수도 · ${k.capital}</text>`;
      })
      .join('');
    const legend = W.kingdoms
      .map(
        k =>
          `<section class="map-kingdom-list"><h3>${k.name}</h3><ol>${W.villages
            .filter(v => v.kingdom === k.id)
            .map(t => `<li>${t.capital ? '★ ' : ''}${t.frontier ? '시작 · ' : ''}${t.name}</li>`)
            .join('')}</ol></section>`
      )
      .join('');
    return `<div class="world-map-card"><div class="world-map-heading"><strong>세이룬 대륙도</strong><span>원형 경계 · 세 왕국의 수도를 잇는 공동 중심점</span></div><svg class="world-map-svg" viewBox="0 0 1000 690" role="img" aria-label="세 왕국과 ${W.villages.length}개 마을이 표시된 원형 지도">${sectors}<circle class="map-outline" cx="${cx}" cy="${cy}" r="${radius}"/>${boundaries}${roads}<circle class="map-center" cx="${cx}" cy="${cy}" r="25"/><text class="map-center-mark" x="${cx}" y="${cy + 5}" text-anchor="middle">✦</text>${labels}${towns}</svg><div class="map-caption">숫자 점은 각 왕국의 마을 순례길입니다. ★ 표시는 수도, 금빛 점은 출발 변경 마을 또는 현재 위치입니다.</div><div class="map-kingdom-lists">${legend}</div></div>`;
  }
  function homeKingdom() {
    return game.race === 'elf' ? 'leaf' : game.race === 'dwarf' ? 'stone' : 'river';
  }
  function showWorldMap() {
    const c = ensureCampaign();
    clear();
    game.location = '세이룬 대륙도';
    $('#story-title').textContent = `세 왕국과 ${W.villages.length}개 마을`;
    $('#location-kicker').textContent = '세 왕국은 원형 대륙의 중심에서 서로 국경을 맞댄다';
    log(
      '지도 바깥 가장자리의 작은 변경 마을에서 길이 시작됩니다. 각 왕국의 수도는 대륙 중심부에 자리하고, 마을을 잇는 순례길은 구간마다 서로 다른 필드와 동굴 8~12곳을 지납니다.'
    );
    const card = el('div', '');
    card.innerHTML = buildWorldMap();
    $('#story-feed').append(card.firstElementChild);
    if (c.currentField)
      button(`현재 필드로 돌아간다 · ${c.currentField.name}`, '탐색 중인 필드에서 계속한다', () =>
        showField(c.currentField)
      );
    else if (c.currentTown)
      button(`현재 마을로 돌아간다 · ${c.currentTown.name}`, '여관과 상점, 광장으로', showTown);
    else
      button(
        '변경 마을에서 여정을 시작한다',
        `${W.kingdoms.find(k => k.id === homeKingdom())?.capital} 방면의 국경길로 출발`,
        () => beginKingdom(W.kingdoms.find(k => k.id === homeKingdom()))
      );
  }
  function showInn(town, note = '') {
    const innkeeper = npcFor(town, 0);
    game.location = `${town.name} · 은촛불 여관`;
    clear();
    $('#story-title').textContent = '은촛불 여관';
    $('#location-kicker').textContent = `${town.name} · 여관`;
    log(
      `여관 주인 ${josa(innkeeper, '이/가')} 난롯가 자리를 권합니다. “먼 길을 떠나는 분이라면 하룻밤 쉬어 가세요. 상처와 기력을 모두 추스를 수 있답니다.”`
    );
    if (note) log(note, 'system');
    const fee = innCost();
    button('하룻밤 묵는다', `은화 ${fee}닢 · 생명력과 기력을 모두 회복`, () => {
      if (game.gold < fee) {
        log('은화가 모자라 방값을 치르지 못했습니다.', 'system');
        return;
      }
      game.gold -= fee;
      game.hp = game.maxHp;
      game.mp = game.maxMp;
      render();
      showInn(town, `숙박비 ${fee}닢을 내고 생명력 ${game.maxHp}, 기력 ${game.maxMp}까지 회복했습니다.`);
    });
    button('현재 여정을 저장한다', '이 기기에 직접 저장 · 첫 화면에서 불러오기 (자동 저장과 별개)', () => {
      const ok = window.saveCurrentGame();
      showInn(
        town,
        ok
          ? '여정을 저장했습니다. 첫 화면에서 저장된 게임을 불러올 수 있습니다.'
          : '저장에 실패했습니다. 브라우저의 저장 공간을 확인해 주세요.'
      );
    });
    button('저장 파일로 내보낸다', '진행 상황을 JSON 파일로 내려받아 다른 기기·브라우저로 옮긴다', () => {
      const ok = window.exportSave();
      showInn(
        town,
        ok
          ? '저장 파일을 내려받았습니다. 첫 화면의 “저장 파일 가져오기”로 불러올 수 있습니다.'
          : '내보내기에 실패했습니다.'
      );
    });
    button('주인과 이야기한다', '최근 길을 오간 손님들의 소식', () => {
      const [field, monster] = showRumorPreview();
      log(`${innkeeper}: “${field} 쪽에서 ${monster} 흔적을 보았다는 사냥꾼이 있었어요.”`);
    });
    button('마을 거리로 나간다', '상점과 광장 보기', showTown);
  }
  function innCost() {
    return 3 + Math.floor(game.level * 0.8);
  }
  function storyChapter(c) {
    const order = kingdomRoute();
    let total = 0;
    for (const k of order) {
      if (k.id === c.kingdom) break;
      total += W.villages.filter(v => v.kingdom === k.id).length;
    }
    return total + c.townIndex;
  }
  function storyLevel(c) {
    const chapter = storyChapter(c),
      legs = Math.max(1, W.villages.length - 1);
    return 1 + Math.floor((chapter * 29) / Math.max(1, legs - 1));
  }
  function shopTier(town) {
    const c = ensureCampaign(),
      progress = Math.max(storyLevel(c), Math.min(30, game.level));
    // 상점은 현재 진행도보다 2티어 낮은 일반 장비만 판다. 드롭은 같은 진행도 티어에서 +0~3티어가 나오므로 항상 상점 이상이다.
    return Math.max(0, tierForLevel(progress) - 2);
  }
  function storeItems(town, shop) {
    const t = shopTier(town);
    if (shop === '무기점') {
      const villageIndex = Math.max(
          0,
          W.villages.findIndex(x => x.id === town.id)
        ),
        weapons = ['sword', 'bow', 'staff', 'axe', 'dagger', 'greatsword', 'dao', 'spear', 'wand'],
        armor = ['armor', 'helmet', 'gloves', 'shield', 'boots'],
        weaponStart = (villageIndex * 2) % weapons.length,
        armorStart = (villageIndex + Math.floor(villageIndex / 3)) % armor.length,
        alternateArmor = t < 49 ? t + 1 : t - 1,
        ids = [
          `${armor[0]}-${String(t).padStart(2, '0')}`,
          `${armor[0]}-${String(alternateArmor).padStart(2, '0')}`,
          `${armor[1 + (armorStart % 4)]}-${String(Math.max(0, t - (armorStart % 2))).padStart(2, '0')}`
        ];
      for (let i = 0; i < 3; i++)
        ids.push(
          `${weapons[(weaponStart + i * 3) % weapons.length]}-${String(Math.max(0, t - (i === 2 ? 1 : 0))).padStart(2, '0')}`
        );
      return [...new Set(ids)].filter(
        id => DATA.items[id] && !DATA.items[id].quality && !DATA.items[id].specialSkill
      );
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
    return [
      t < 8 ? 'hpSmall' : 'hpMedium',
      t < 8 ? 'mpSmall' : 'mpMedium',
      `hp-potion-${String(Math.min(49, t)).padStart(2, '0')}`,
      `mp-potion-${String(Math.min(49, t)).padStart(2, '0')}`,
      mats[Math.min(mats.length - 1, Math.floor(t / 8))]
    ];
  }
  function cindex(town) {
    return Math.floor(W.villages.findIndex(x => x.id === town.id) / 3) % 3;
  }
  function price(item) {
    return item.heal
      ? Math.max(2, Math.ceil((item.heal.hp || item.heal.mp) * 0.18))
      : item.value || Math.max(3, (item.tier || item.levelReq || 1) * 3);
  }
  const buyCost = item => Math.max(1, Math.round(price(item) * (game.flags.trust ? 0.9 : 1))),
    sellValue = item => Math.max(1, Math.floor(price(item) * (game.flags.trust ? 0.6 : 0.55)));
  const lootStacks = () =>
    game.inventory.filter(stack => ['전리품', '재료'].includes((DATA.items[stack.id] || stack).group));
  const lootTotal = () => lootStacks().reduce((n, stack) => n + stack.count, 0);
  function spendLoot(n) {
    while (n > 0) {
      const stack = lootStacks().sort(
        (a, b) => (DATA.items[a.id]?.value || 0) - (DATA.items[b.id]?.value || 0)
      )[0];
      if (!stack || !removeInventoryItem(stack.id)) return false;
      n--;
    }
    return true;
  }
  function showForge(town, note = '') {
    game.location = `${town.name} · 대장간 세공`;
    clear();
    $('#story-title').textContent = '대장장이의 세공대';
    $('#location-kicker').textContent = `${town.name} · 세공 · 전리품 ${lootTotal()}개 · 은화 ${game.gold}닢`;
    log(
      `대장장이 ${josa(npcFor(town, 3), '이/가')} 숫돌을 돌리며 말합니다. “전리품을 재료로 장비를 한 단계 다듬어 드리죠. 하급은 일반으로(전리품 1개), 일반은 상급으로(전리품 3개) 올립니다. 가방에 든 장비만 가능해요.”`
    );
    if (note) log(note, 'system');
    const options = [];
    for (const stack of game.inventory) {
      const item = DATA.items[stack.id];
      if (!item?.slot) continue;
      let target = null,
        loot = 0;
      if (stack.id.endsWith('-low') && DATA.items[stack.id.slice(0, -4)]) {
        target = stack.id.slice(0, -4);
        loot = 1;
      } else if (!/-(low|high)$/.test(stack.id) && DATA.items[stack.id + '-high']) {
        target = stack.id + '-high';
        loot = 3;
      }
      if (target)
        options.push({
          stack,
          item,
          target,
          loot,
          fee: Math.max(1, Math.ceil(price(DATA.items[target]) * (loot === 1 ? 0.25 : 0.5)))
        });
    }
    if (!options.length) log('세공할 수 있는 장비가 없습니다. 가방에 하급·일반 등급 장비를 넣어 오세요.');
    for (const o of options.slice(0, 10)) {
      const result = DATA.items[o.target];
      button(
        `${o.item.name} → ${result.name}`,
        `전리품 ${o.loot}개 + 은화 ${o.fee}닢 · ${inventoryEffect(result)}`,
        () => {
          if (lootTotal() < o.loot) return showForge(town, '전리품이 모자랍니다.');
          if (game.gold < o.fee) return showForge(town, '은화가 모자랍니다.');
          if (!removeInventoryItem(o.stack.id) || !spendLoot(o.loot))
            return showForge(town, '세공에 실패했습니다.');
          game.gold -= o.fee;
          addItem(o.target);
          render();
          showForge(
            town,
            `${result.name}(으)로 세공했습니다. 전리품 ${o.loot}개와 은화 ${o.fee}닢을 썼습니다.`
          );
        }
      );
    }
    button('무기점으로 돌아간다', '진열대를 다시 본다', () => showShop(town, '무기점'));
  }
  function showShop(town, shop, mode = 'buy', note = '') {
    game.location = `${town.name} · ${shop}`;
    clear();
    $('#story-title').textContent = shop === '무기점' ? '모루와 별 무기점' : '길손의 보따리 잡화점';
    $('#location-kicker').textContent = `${town.name} · ${shop} · 보유 은화 ${game.gold}닢`;
    const seller = shop === '무기점' ? `대장장이 ${npcFor(town, 3)}` : `약제사 ${npcFor(town, 5)}`;
    log(
      `${josa(seller, '이/가')} ${mode === 'buy' ? '진열대의 물건을' : '가방의 물건을'} 살펴봅니다. ${shop === '무기점' ? '도끼·대검·지팡이와 방어구를 갖춘다.' : '회복 물약과 모험 재료를 거래한다.'}`
    );
    if (note) log(note, 'system');
    if (game.flags.trust && !note)
      log('마을 사람들과 쌓은 신뢰가 상인에게도 전해져 구매가 10% 할인, 판매가 +5%p 우대입니다.', 'system');
    if (mode === 'buy') {
      for (const id of storeItems(town, shop)) {
        const item = DATA.items[id],
          cost = buyCost(item);
        button(`${item.name} · ${cost}닢`, inventoryEffect(item), () => {
          if (game.gold < cost) {
            log('은화가 부족합니다.', 'system');
            return;
          }
          game.gold -= cost;
          addItem(id);
          render();
          showShop(town, shop, 'buy', `${item.name}을(를) ${cost}닢에 샀습니다.`);
        });
      }
      if (shop === '무기점')
        button('대장장이 세공 · 장비 승급', '전리품과 은화로 하급→일반, 일반→상급으로 다듬는다', () =>
          showForge(town)
        );
      button('가진 물건을 판매한다', '장비·물약·재료를 상점에 판다', () => showShop(town, shop, 'sell'));
    } else {
      const sellable = game.inventory.filter(stack => {
        const item = DATA.items[stack.id] || stack;
        return !['퀘스트', '이야기'].includes(item.group) && !item.slot?.startsWith('quest');
      });
      if (!sellable.length) log('팔 수 있는 장비나 물품이 없습니다.');
      for (const stack of sellable.slice(0, 12)) {
        const item = DATA.items[stack.id] || stack,
          cost = sellValue(item);
        button(`${item.name} · 한 개 ${cost}닢 (보유 ${stack.count})`, inventoryEffect(item), () => {
          removeInventoryItem(stack.id);
          game.gold += cost;
          render();
          showShop(town, shop, 'sell', `${item.name} 한 개를 ${cost}닢에 팔았습니다.`);
        });
      }
      button('물건을 산다', '상점 진열대로 돌아간다', () => showShop(town, shop, 'buy'));
    }
    button('마을 선택지로 돌아간다', '여관·무기점·잡화점·광장 선택지 보기', () => showTown());
  }
  // 구간(마을 사이) 안에서도 필드를 지날수록 서서히 강해지도록 구간 진행도를 레벨에 반영한다
  function fieldLevel(c, stage = c.fieldStep) {
    const legs = Math.max(1, W.villages.length - 1),
      progress = storyChapter(c) + Math.min(1, (stage + 1) / Math.max(1, c.fieldTarget || 10));
    return Math.min(30, 1 + Math.floor((progress * 29) / Math.max(1, legs - 1)));
  }
  function nextRegion(c, stage = c.fieldStep) {
    const all = W.regions.filter(r => r.kingdom === c.kingdom && r.monsters?.length),
      chapter = storyChapter(c),
      level = fieldLevel(c, stage),
      eligible = all
        .map(r => ({
          ...r,
          monsters: r.monsters.filter(id => Math.abs((W.monsters[id]?.level || 1) - level) <= 2)
        }))
        .filter(r => r.monsters.length),
      pool = eligible.length ? eligible : all,
      index = pool.length ? (c.townIndex * 12 + stage + chapter) % pool.length : 0,
      selected = pool[index] || {
        id: 'road-' + c.kingdom + '-' + stage,
        name: '왕도 옛길',
        kingdom: c.kingdom,
        kingdomName: W.kingdoms.find(k => k.id === c.kingdom)?.name,
        level,
        monsters: Object.keys(W.monsters).slice(0, 1)
      };
    return {
      ...selected,
      level,
      monsters: selected.monsters?.length ? selected.monsters : Object.keys(W.monsters).slice(0, 1)
    };
  }
  // 왕국마다 360개의 고유 지명이 있고, 한 번 지나친 이름은 같은 여정에서 다시 나오지 않는다.
  function takePlace(c) {
    c.placeCursor ||= {};
    const list = W.placeNames?.[c.kingdom] || [],
      i = c.placeCursor[c.kingdom] || 0;
    c.placeCursor[c.kingdom] = i + 1;
    const place = list[i % Math.max(1, list.length)] || {
      name: '왕도 옛길',
      terrain: '길',
      terrainClass: 'road'
    };
    return i < list.length ? place : { ...place, name: `${place.name} 너머` };
  }
  function routeOptions() {
    const c = ensureCampaign(),
      dest = getLegDestinations(c);
    if (!dest) return [];
    if (c.forkOptions?.fieldStep === c.fieldStep) return c.forkOptions.options;
    const r = nextRegion(c);
    const candidates = W.regions
      .filter(x => x.kingdom === c.kingdom && x.monsters?.length)
      .map(x => ({
        ...x,
        monsters: x.monsters.filter(id => Math.abs((W.monsters[id]?.level || 1) - fieldLevel(c)) <= 2)
      }))
      .filter(x => x.monsters.length);
    const pool = candidates.length ? candidates : [r];
    const first = pool[Math.floor(Math.random() * pool.length)] || r,
      secondPool = pool.length > 1 ? pool.filter(x => x.id !== first.id) : pool,
      second = secondPool[Math.floor(Math.random() * secondPool.length)] || r,
      places = Array.from({ length: Math.random() < 0.4 ? 2 : 1 }, () => takePlace(c)),
      variants = places.map((place, i) => ({
        id: i === 0 ? 'left' : 'right',
        name: place.name,
        baseName: place.name,
        terrain: place.terrain,
        terrainClass: place.terrainClass,
        region: { ...(i === 0 ? first : second), level: fieldLevel(c) }
      }));
    c.forkOptions = { fieldStep: c.fieldStep, options: variants };
    return variants;
  }
  function showFork() {
    const c = ensureCampaign(),
      dest = getLegDestinations(c);
    if (!dest) {
      completeKingdom(W.kingdoms.find(k => k.id === c.kingdom));
      return;
    }
    if (c.fieldStep >= (c.fieldTarget || 10)) {
      c.kingdom = dest.kingdom;
      c.kingdomIndex = W.kingdoms.findIndex(k => k.id === dest.kingdom);
      c.townIndex = Math.max(
        0,
        W.villages.filter(v => v.kingdom === dest.kingdom).findIndex(v => v.id === dest.id)
      );
      c.currentTown = dest;
      c.fieldStep = 0;
      c.fieldTarget = randomFieldCount();
      c.rumor = null;
      c.routeBase = null;
      c.forkOptions = null;
      c.currentField = null;
      c.currentRegion = null;
      showTown(`${dest.name}에 도착했습니다. 다음 구간의 길을 새로 살핍니다.`);
      return;
    }
    window.autoSave?.();
    const options = routeOptions(),
      from = c.currentTown;
    game.location = `${josa(from.name, '와/과')} ${dest.name} 사이`;
    clear();
    $('#story-title').textContent =
      `필드 ${c.fieldStep + 1}/${c.fieldTarget} · 방문 필드 ${c.visitedFields} · ${options.length === 2 ? '갈림길' : '외길'}`;
    $('#location-kicker').textContent =
      `${from.name} → ${dest.name} · ${W.kingdoms.find(k => k.id === c.kingdom).name}`;
    log(
      `${from.name}에서 ${josa(dest.name, '으로/로')} 이어지는 먼 길. ${c.fieldStep === 0 ? `파수꾼이 일러 준 길은 필드 ${c.fieldTarget}곳과 동굴을 지나야 다음 마을에 닿는다고 합니다.` : '앞서 지난 곳이 뒤로 멀어지고, 낯선 이름의 다음 길목이 나타납니다.'} 이번 길은 ${options.length === 2 ? '두 갈래로 나뉩니다. 지형을 골라 이동하세요.' : '한 갈래 길이 이어집니다.'}`
    );
    for (const o of options) {
      const marked = c.rumor?.fieldStep === c.fieldStep && c.rumor.branch === o.id;
      button(
        `${o.name}${marked ? ' · 소문이 가리킨 곳' : ''}`,
        `${o.terrain} 지형 · 권장 레벨 ${o.region.level}${marked ? ' · 괴물과 전리품 정보 확인' : ''}`,
        () => enterField(o)
      );
    }
    button('세계 지도 펼쳐보기', '현재 여정의 위치를 확인한다', showWorldMap);
    if (c.fieldStep === 0) button('마을로 돌아간다', '출발을 미루고 소문과 보급을 확인한다', showTown);
  }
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
  function showSquare(town, note = '', special = false) {
    const c = ensureCampaign(),
      people = [npcFor(town, 6), npcFor(town, 1), npcFor(town, 2)];
    game.location = town.name + ' · 광장';
    clear();
    $('#story-title').textContent = town.name + ' 광장 · 왕실 공고판';
    $('#location-kicker').textContent = town.name + ' · 소문과 주민들의 이야기';
    const options = routeOptions();
    log('주민들과 이야기를 나눕니다. 주변 필드의 소문을 듣거나 괴물 전리품 의뢰를 받을 수 있습니다.');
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
            level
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
    if (c.request) {
      const q = c.request,
        item = DATA.items[q.itemId];
      log(q.requester + ': “' + (item?.name || q.itemId) + '을(를) 구해 주기로 하셨지요.”');
      const ownedQuestId = [q.itemId, q.itemId + '-low', q.itemId + '-high'].find(id =>
        game.inventory.some(x => x.id === id)
      );
      if (ownedQuestId) {
        button((item?.name || q.itemId) + '을(를) 건넨다', '약속한 전리품을 주민에게 전달', () => {
          removeInventoryItem(ownedQuestId);
          c.request = null;
          let reward = '주민은 고맙다며 인사를 전합니다. 이번에는 희귀 장비를 찾지 못했습니다.';
          if (Math.random() < 0.45 && q.rewardId && DATA.items[q.rewardId]) {
            addItem(q.rewardId);
            reward = '답례로 희귀 장비 ' + DATA.items[q.rewardId].name + '을(를) 받았습니다.';
          }
          render();
          showSquare(town, '전리품을 건넸습니다. ' + reward);
        });
        button('아니오, 아직 건네지 않는다', '전리품을 보관하고 의뢰를 남겨 둔다', () =>
          showSquare(town, '전리품을 간직했습니다. 의뢰는 남아 있습니다.')
        );
      } else
        log(
          '요청한 ' +
            (item?.name || q.itemId) +
            '을(를) 가지고 있지 않습니다. 해당 괴물이 나오는 필드를 찾아보세요.'
        );
    } else
      for (const [i, o] of options.slice(0, 3).entries()) {
        const rumor = rumorFor(o);
        button(
          ['촌장', '파수꾼', '떠돌이 상인'][i] + '의 소문 · ' + o.name,
          rumor.monster + ' 목격담 · 전리품 후보 ' + rumor.item,
          () => {
            c.rumor = rumor;
            log(
              people[i] +
                ': “' +
                o.name +
                '에서 ' +
                rumor.monster +
                '가 나타났소. 놈은 ' +
                rumor.item +
                '을(를) 지녔다고 하니 조심하시오.”'
            );
            render();
          }
        );
      }
    button('마을 사람들과 이야기한다', '일정 확률로 괴물 전리품 의뢰를 받는다', () => {
      if (!c.request && Math.random() < 0.38) {
        const candidates = options
          .flatMap(o => o.region.monsters.map(mid => ({ mid, monster: W.monsters[mid] })))
          .filter(x => x.monster?.drops?.length);
        if (!candidates.length)
          for (const [mid, monster] of Object.entries(W.monsters))
            if (monster.drops?.length) candidates.push({ mid, monster });
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        if (pick) {
          const ids = pick.monster.drops.filter(id => DATA.items[id] && !DATA.items[id].heal),
            itemId = ids[Math.floor(Math.random() * ids.length)] || pick.monster.lootId || pick.monster.loot,
            rewardFamily = GEAR_FAMILIES[Math.floor(Math.random() * GEAR_FAMILIES.length)],
            // 의뢰 보상은 현재 진행도 근처의 장비로 제한한다 (초반에 최상급 무기를 받아 되파는 것을 막는다)
            rewardId = gearId(rewardFamily, tierForLevel(storyLevel(c)) + Math.floor(Math.random() * 4));
          c.request = { townId: town.id, requester: people[1], monsterId: pick.mid, itemId, rewardId };
          showSquare(
            town,
            people[1] +
              '이(가) ' +
              pick.monster.name +
              '의 전리품 ' +
              (DATA.items[itemId]?.name || itemId) +
              '을(를) 구해 달라고 부탁합니다.'
          );
          return;
        }
      }
      log('이번에는 특별한 부탁이 없습니다. 주민들은 주변 길과 괴물 이야기를 나눕니다.');
      render();
    });
    button('광장을 떠난다', '여관·무기점·잡화점으로', showTown);
  }
  function enterField(o) {
    const c = ensureCampaign(),
      dest = getLegDestinations(c),
      rumor = c.rumor?.fieldStep === c.fieldStep && c.rumor.branch === o.id ? c.rumor : null,
      field = {
        ...o,
        stepKey: c.kingdom + '-' + c.townIndex + '-' + c.fieldStep,
        rumor,
        explored: false,
        monsterDefeated: false,
        monsterId:
          rumor?.monsterId || o.region.monsters[Math.floor(Math.random() * o.region.monsters.length)],
        dungeonAvailable: Math.random() < 0.24,
        dungeonType: Math.random() < 0.5 ? 'cave' : 'crypt',
        dungeonVisited: false
      };
    c.currentField = field;
    c.currentRegion = o.region;
    advanceMonth();
    showField(field, '이 길은 다음 마을 ' + dest.name + ' 방향으로 이어집니다.');
    const id = field.monsterId;
    startCombat(id, DATA.monsters[id].name, 'field-won');
  }

  function resetDungeonFloor(d) {
    d.encounters = 0;
    d.encounterTarget = 1 + Math.floor(Math.random() * 3);
    d.event = null;
    d.cleared = false;
    d.betweenWaves = false;
    d.bossRolled = false;
  }
  function dungeonMonsterPool(d) {
    const local = d.field.region.monsters || [],
      level = d.field.region.level || 1,
      all = Object.keys(W.monsters).filter(
        id => Math.abs((W.monsters[id].level || 1) - level) <= Math.max(4, Math.floor(level * 0.35))
      );
    if (d.type === 'crypt') {
      const undead = all.filter(id => W.monsters[id].category === '언데드형');
      if (undead.length >= 3) return undead;
    }
    return all.length >= 5 ? all : local;
  }
  function dungeonMonsterId(d, id) {
    const source = W.monsters[id];
    if (!source) return id;
    const floor = d.floor,
      scale = 1 + (floor - 1) * 0.1,
      scaledId = (d.type === 'crypt' ? 'crypt-floor-' : 'cave-floor-') + floor + '-' + id;
    DATA.monsters[scaledId] = {
      ...source,
      hp: Math.ceil(source.hp * scale),
      attack: Math.ceil(source.attack * (1 + (floor - 1) * 0.06)),
      defense: Math.ceil((source.defense || 0) * (1 + (floor - 1) * 0.06)),
      xp: Math.ceil(source.xp * (1 + (floor - 1) * 0.15)),
      level: (source.level || 1) + floor - 1,
      isBoss: false,
      isRare: false,
      isDungeon: true
    };
    return scaledId;
  }
  function enterDungeon(field) {
    const c = ensureCampaign();
    field.dungeonVisited = true;
    const type = field.dungeonType || 'cave',
      meta = dungeonTypes[type] || dungeonTypes.cave;
    c.dungeon = { type, name: meta.name, floor: 1, field, bossDefeated: false };
    resetDungeonFloor(c.dungeon);
    showDungeonFloor();
  }
  function showDungeonFloor(note = '') {
    const c = ensureCampaign(),
      d = c.dungeon;
    if (!d) return showField(c.currentField);
    d.name = d.name || '수상한 동굴';
    d.floor = Math.max(1, Math.min(5, d.floor || 1));
    const n = d.floor;
    game.location = d.name + ' · 지하 ' + n + '층';
    clear();
    $('#story-title').textContent = `${d.field.name}의 ${d.name}`;
    $('#location-kicker').textContent = d.field.name + ' · 지하 ' + n + '층 / 5층';
    log(
      note ||
        d.name +
          '의 젖은 계단이 지하 ' +
          n +
          '층으로 이어집니다. 이 층에서 괴물 ' +
          d.encounterTarget +
          '마리를 상대해야 합니다.'
    );
    const restInCave = () =>
      button('잠시 휴식한다', '40% 확률로 몬스터 습격 · 60% 확률로 생명력 10%, 기력 5% 회복', () => {
        if (Math.random() < 0.4) {
          const pool = dungeonMonsterPool(d),
            id = pool[Math.floor(Math.random() * pool.length)];
          d.event = 'monster';
          log(
            '휴식 중 ' + W.monsters[id].name + '이(가) 습격했습니다. 회복하지 못한 채 전투가 시작됩니다.',
            'system'
          );
          startCombat(
            dungeonMonsterId(d, id),
            d.name + ' 지하 ' + d.floor + '층 · 휴식 중 기습',
            'dungeon-floor'
          );
          return;
        }
        const hp = Math.min(Math.ceil(game.maxHp * 0.1), game.maxHp - game.hp),
          mp = Math.min(Math.ceil(game.maxMp * 0.05), game.maxMp - game.mp);
        game.hp += hp;
        game.mp += mp;
        render();
        showDungeonFloor(
          '괴물을 만나지 않고 휴식했습니다. 생명력 ' + hp + ', 기력 ' + mp + '을(를) 회복했습니다.'
        );
      });
    if (d.betweenWaves) {
      log(
        '이 층의 괴물 ' +
          d.encounters +
          '/' +
          d.encounterTarget +
          '마리를 물리쳤습니다. 더 안쪽으로 갈지 물러날지 고르세요.',
        'system'
      );
      button(n + '층 탐험을 계속한다', '남은 괴물 조우를 살핀다', () => {
        d.betweenWaves = false;
        showDungeonFloor('발자국을 따라 이 층 안쪽으로 더 들어갑니다.');
      });
      button('동굴 밖 필드로 물러난다', '진행 상황을 보존하고 다음 길로 돌아간다', () => {
        d.field.dungeonVisited = false;
        c.dungeon = null;
        showField(d.field, '동굴에서 필드로 물러났습니다. 나중에 다시 입장할 수 있습니다.');
      });
      restInCave();
      return;
    }
    if (d.encounters >= d.encounterTarget && n === 5 && !d.bossRolled) {
      d.bossRolled = true;
      if (Math.random() < 0.35) {
        d.event = 'boss';
        const level = Math.max(d.field.region.level, game.level) + 2,
          band = tierForLevel(level);
        DATA.items['cave-boss-cache'] = {
          name: d.field.name + ' 보스의 봉인 궤짝',
          group: '전리품',
          value: Math.max(60, level * 20),
          description: '일반 전리품보다 훨씬 값진 보스의 봉인 궤짝'
        };
        DATA.monsters.caveBoss = {
          name:
            d.field.name + '의 ' + (d.type === 'crypt' ? dungeonTypes.crypt.boss : dungeonTypes.cave.boss),
          ...monsterStatsForLevel(level, { hp: 2.2, attack: 1.25, defense: 1.3, xp: 4 }),
          loot: 'cave-boss-cache',
          drops: ['sword', 'greatsword', 'axe', 'staff', 'armor', 'shield'].map(type =>
            gearId(type, band + 4)
          ),
          level,
          isBoss: true
        };
        startCombat('caveBoss', d.name + ' · 지하 5층 보스 몬스터', 'dungeon-boss');
        return;
      }
      log('마지막 층을 지키던 보스의 흔적은 보이지만, 이번에는 모습을 드러내지 않았습니다.', 'system');
    }
    if (d.encounters < d.encounterTarget && !d.event) {
      if (Math.random() < 0.72) {
        d.event = 'monster';
        const pool = dungeonMonsterPool(d),
          id = pool[Math.floor(Math.random() * pool.length)];
        startCombat(
          dungeonMonsterId(d, id),
          d.name + ' 지하 ' + n + '층 · 조우 ' + (d.encounters + 1) + '/' + d.encounterTarget,
          'dungeon-floor'
        );
        return;
      }
      d.event = 'survivor';
      log('바위 곁에 쓰러진 사람이 있습니다. 곁에는 작은 소지품 꾸러미가 떨어져 있습니다.');
      const survivorChance = Math.min(0.9, 0.55 + luckChanceBonus()),
        survivorLuck = Math.round(luckChanceBonus() * 100);
      button('쓰러진 사람의 소지품을 챙긴다', '물품 발견 기본 55% + 행운 ' + survivorLuck + '%', () => {
        d.event = null;
        if (Math.random() < survivorChance) {
          const bag = ['hpSmall', 'mpSmall', 'wildHerbs', 'bandage', 'goblinPouch'],
            id = bag[Math.floor(Math.random() * bag.length)],
            gained = addItem(id);
          showDungeonFloor(
            '행운이 따라 꾸러미에서 ' +
              (gained ? DATA.items[id]?.name || id : '물약 보관 한도에 걸린 물건') +
              '을(를) 확인했습니다.'
          );
        } else
          showDungeonFloor(
            '꾸러미가 비어 있거나 젖어 있어 쓸 만한 물건을 찾지 못했습니다. 행운이 조금 더 높았다면 발견할 수도 있었습니다.'
          );
      });
      button('쓰러진 사람을 돕고 길을 계속 간다', '소지품은 두고 다음 조우를 살핀다', () => {
        d.event = null;
        showDungeonFloor('사람을 안전한 곳으로 옮기고 이 층의 흔적을 다시 살핍니다.');
      });
      restInCave();
      return;
    }
    if (d.encounters >= d.encounterTarget) d.cleared = true;
    if (d.cleared) {
      restInCave();
      if (n < 5)
        button(
          '지하 ' + (n + 1) + '층으로 내려간다',
          '이 층의 ' + d.encounters + '번 조우를 마쳤습니다.',
          () => {
            d.floor++;
            resetDungeonFloor(d);
            showDungeonFloor();
          }
        );
      button(
        n === 5 && d.bossDefeated ? '보스를 물리치고 다음 필드로 건너간다' : d.name + ' 밖으로 돌아간다',
        n === 5 && d.bossDefeated ? '보상과 함께 여정을 계속한다' : '현재 필드에서 다음 길을 선택한다',
        () => {
          c.dungeon = null;
          if (n === 5 && d.bossDefeated) advanceField();
          else showField(d.field, d.name + '에서 필드로 돌아왔습니다.');
        }
      );
      if (n === 5 && !d.bossDefeated)
        button(d.name + '을(를) 나와 다음 필드로 건너간다', '마지막 층 탐험을 마치고 여정을 계속한다', () => {
          c.dungeon = null;
          advanceField();
        });
    }
    if (!$('#choices').children.length) {
      if (d.encounters < d.encounterTarget) {
        button(
          n + '층 탐험을 계속한다',
          '진행 선택지가 다시 나타나지 않으면 이 버튼으로 계속 탐험한다',
          () => {
            d.event = null;
            d.betweenWaves = false;
            showDungeonFloor(d.name + ' 지하 ' + n + '층 탐험을 이어갑니다.');
          }
        );
      } else if (n < 5)
        button('지하 ' + (n + 1) + '층으로 내려간다', '이 층을 마치고 다음 층으로 이동한다', () => {
          d.floor++;
          resetDungeonFloor(d);
          showDungeonFloor();
        });
      else {
        button(d.name + ' 밖으로 돌아간다', '현재 필드로 복귀한다', () => {
          c.dungeon = null;
          showField(d.field, d.name + '에서 필드로 돌아왔습니다.');
        });
        button('다음 필드로 건너간다', '던전 탐험을 마치고 여정을 계속한다', () => {
          c.dungeon = null;
          advanceField();
        });
      }
    }
  }
  function returnToLastInn() {
    const c = ensureCampaign(),
      town = c.lastTown || c.currentTown;
    if (!town) {
      openCampaign();
      return;
    }
    c.currentTown = town;
    c.kingdom = town.kingdom;
    c.kingdomIndex = W.kingdoms.findIndex(k => k.id === town.kingdom);
    c.townIndex = Math.max(
      0,
      W.villages.filter(v => v.kingdom === town.kingdom).findIndex(v => v.id === town.id)
    );
    c.fieldStep = 0;
    c.fieldTarget = randomFieldCount();
    c.currentField = null;
    c.currentRegion = null;
    c.dungeon = null;
    c.rumor = null;
    c.routeBase = null;
    c.forkOptions = null;
    game.hp = 1;
    showInn(town, '쓰러진 당신은 마지막으로 머문 마을 여관에서 깨어났습니다. 생명력은 1입니다.');
    render();
  }
  function showField(field, note = '') {
    const c = ensureCampaign(),
      dest = getLegDestinations(c),
      o = field;
    game.location = o.name;
    clear();
    $('#story-title').textContent = o.name;
    $('#location-kicker').textContent =
      '방문 필드 ' +
      (c.visitedFields + 1) +
      ' · 구간 ' +
      (c.fieldStep + 1) +
      '/' +
      c.fieldTarget +
      ' · 권장 레벨 ' +
      o.region.level;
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
            field.rumor.item +
            '이(가) 이 근처에 있습니다.'
          : '')
    );
    if (note) log(note, 'system');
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
        button('은화를 나누어 도와준다', '은화 1~20% · 보상 기본 40% + 행운 ' + elderLuck + '%', () => {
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
            if (addItem(id)) reward = '노인이 답례로 ' + (DATA.items[id]?.name || id) + '을(를) 건넸습니다.';
            else reward = '노인이 답례를 건넸지만 물약 보관 한도에 걸렸습니다.';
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
        button('전령을 치료하고 편지를 전달한다', '지력 판정 · 성공하면 경험과 물품', () => {
          const r = roll('intelligence', 9 + Math.floor(o.region.level * 0.4));
          resultLine(r, '전령 돕기');
          field.specialEventResolved = true;
          if (r.success) {
            gainXp(5 + o.region.level);
            const id = Math.random() < 0.5 ? 'hpSmall' : 'mpSmall';
            addItem(id);
            showField(field, '전령이 감사 인사와 ' + DATA.items[id].name + '을(를) 건넸습니다.');
          } else showField(field, '전령을 안전한 곳으로 옮겼지만 편지는 빗물에 젖어 읽을 수 없었습니다.');
        });
        button('위험을 피하고 지나간다', '전령에게 길을 알려주고 떠난다', () => {
          field.specialEventResolved = true;
          showField(field, '전령에게 가까운 초소 방향을 알려주고 길을 이어갑니다.');
        });
      } else {
        log('풀숲 사이로 오래된 별의 제단이 드러났습니다. 희미한 룬이 아직 빛을 품고 있습니다.');
        button('제단의 룬을 살펴본다', '지력 판정 · 경험치 또는 뜻밖의 위협', () => {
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
            const id = o.region.monsters[Math.floor(Math.random() * o.region.monsters.length)];
            startCombat(id, DATA.monsters[id].name, 'field-rest');
          }
        });
        button('제단을 건드리지 않고 떠난다', '안전을 택한다', () => {
          field.specialEventResolved = true;
          showField(field, '제단을 그대로 두고 길을 이어갑니다.');
        });
      }
      return;
    }
    if (!field.monsterDefeated) {
      if (!field.tactic) {
        button(
          '매복을 설치해 괴물을 기습한다',
          '민첩 판정 · 성공 시 전투 시작 전 생명력 25% 손실',
          () => {
            const dc = 9 + Math.floor(o.region.level * 0.5);
            const r = roll('agility', dc);
            resultLine(r, '매복 준비');
            field.tactic = r.success ? 'ambush' : 'spotted';
            showField(
              field,
              r.success
                ? '매복에 성공했습니다. 첫 공격이 유리한 위치에서 시작됩니다.'
                : '발소리에 괴물이 눈치를 챘습니다. 매복은 들키고 전투는 정상적으로 시작됩니다.'
            );
          }
        );
        button(
          '발자국과 흔적을 추적한다',
          '지력 판정 · 성공 시 전리품과 경험치 보너스',
          () => {
            const dc = 8 + Math.floor(o.region.level * 0.45);
            const r = roll('intelligence', dc);
            resultLine(r, '괴물 흔적 추적');
            field.tactic = r.success ? 'track' : 'lost';
            showField(
              field,
              r.success
                ? '흔적의 방향을 읽었습니다. 적의 습성을 알아내 전리품 보너스 기회를 얻습니다.'
                : '흐릿한 흔적을 따랐지만 적의 위치는 잡지 못했습니다.'
            );
          }
        );
      }
      button(
        '괴물의 흔적을 따라 정면으로 사냥한다',
        field.tactic === 'ambush'
          ? '매복 성공 · 전투 시작 전 적 생명력 25% 감소'
          : field.tactic === 'track'
            ? '추적 성공 · 전리품 보너스 확률 상승'
            : '전투 후 이 지역에 머물기',
        () => fightField(field)
      );
    } else {
      log('이 지역을 더 조사하거나, 잠시 쉬거나, 다음 지역으로 이동할 수 있습니다.', 'system');
      if (!field.explored)
        button(
          '현재 지역을 더 깊게 조사한다',
          '5% 확률로 강화 희귀 몬스터 출현 · 더 많은 경험치와 전리품',
          () => exploreField(field)
        );
      button('잠시 휴식한다', '40% 확률로 몬스터 습격 · 60% 확률로 생명력 10%, 기력 5% 회복', () => {
        if (Math.random() < 0.4) {
          const id = o.region.monsters[Math.floor(Math.random() * o.region.monsters.length)];
          log(
            '휴식 중 ' +
              DATA.monsters[id].name +
              '이(가) 습격해 왔습니다! 회복하지 못한 채 전투가 시작됩니다.',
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
          '몬스터를 만나지 않고 휴식했습니다. 생명력 ' + hp + ', 기력 ' + mp + '을(를) 회복했습니다.'
        );
      });
      if (field.dungeonAvailable && !field.dungeonVisited)
        button(
          (field.dungeonType === 'crypt' ? '잊힌 왕릉' : '수상한 동굴') + ' 입구를 살핀다',
          '필드에서 발견한 던전 · 지하 1~5층 · 아래층일수록 강한 괴물',
          () => enterDungeon(field)
        );
      button(
        '다음 지역으로 이동한다',
        dest ? '다음 길은 한 갈래 또는 확률적으로 두 갈래입니다.' : '구간을 마치고 여정을 계속한다',
        advanceField
      );
    }
    button('세계 지도 펼쳐보기', '현재 필드와 마을 위치 확인', showWorldMap);
  }
  function exploreField(field) {
    if (field.explored) {
      showField(field, '이미 이 필드를 충분히 살펴보았습니다.');
      return;
    }
    field.explored = true;
    const stat =
        ['forest', 'ravine', 'mountain'].includes(field.terrainClass) ||
        (!field.terrainClass && (field.terrain.includes('숲') || field.terrain.includes('골짜기')))
          ? 'agility'
          : 'intelligence',
      dc = 9 + Math.floor(field.region.level * 0.55),
      r = roll(stat, dc, game.flags.map ? 2 : 0);
    showField(
      field,
      '발자국과 풀숲을 살피며 이동을 멈춥니다.' +
        (game.flags.map ? ' 어린 시절 읽어 둔 별자리 지도의 기억이 길잡이가 됩니다. (판정 +2)' : '')
    );
    resultLine(r, '필드 탐색');
    if (Math.random() < 0.05) {
      const source = W.monsters[field.monsterId],
        rareId = 'rare-' + (field.stepKey || Date.now());
      DATA.monsters[rareId] = {
        ...source,
        name: '희귀 개체 · ' + source.name,
        hp: Math.ceil(source.hp * 1.6),
        attack: Math.ceil(source.attack * 1.3),
        defense: Math.ceil((source.defense || 0) * 1.25),
        xp: source.xp * 2,
        drops: [...(source.drops || [])],
        isRare: true,
        description:
          '이 지역의 일반 개체보다 강한 희귀 괴물. 쓰러뜨리면 더 많은 경험치와 전리품을 기대할 수 있다.'
      };
      log(
        '발자국이 끊긴 곳에서 희귀 개체가 모습을 드러냅니다! 일반 괴물보다 강하지만 경험치와 전리품을 더 많이 얻을 수 있습니다.',
        'system'
      );
      startCombat(rareId, '희귀 몬스터 · ' + source.name, 'field-stay');
      return;
    }
    if (!r.success) {
      log(
        '바위 뒤에 숨은 괴물이 먼저 덮쳐 옵니다. 전투에서 이겨도 이 필드에 남아 계속 길을 살필 수 있습니다.',
        'system'
      );
      startCombat(field.monsterId, DATA.monsters[field.monsterId].name, 'field-stay');
      return;
    }
    const monster = W.monsters[field.monsterId],
      drops = monster?.drops || [],
      hinted = field.rumor && !field.rumorUsed,
      found = Math.random() < 0.1,
      itemId = found
        ? hinted
          ? field.rumor.itemId
          : drops[Math.floor(Math.random() * drops.length)] || 'wildHerbs'
        : null;
    if (hinted) field.rumorUsed = true;
    if (itemId) addItem(itemId);
    const xp = 4 + field.region.level;
    gainXp(xp);
    render();
    log(
      itemId
        ? `아무 데도 이동하지 않고 ${DATA.items[itemId]?.name || itemId}을(를) 찾아냈습니다. 경험치 ${xp}를 얻었습니다. 이 필드에 더 머물 수 있습니다.`
        : `주변을 뒤졌지만 쓸 만한 물건을 찾지 못했습니다. 경험치 ${xp}를 얻었습니다. 이동하지 않고 계속 머무를 수 있습니다.`,
      'system'
    );
  }
  function fightField(field) {
    const id = field.monsterId || field.region.monsters[0];
    if (!id) {
      advanceField();
      return;
    }
    const opening =
      field.tactic === 'ambush'
        ? { damage: 0.25, text: '매복이 성공해 적의 허점을 찔렀습니다.' }
        : field.tactic === 'track'
          ? { loot: true }
        : null;
    startCombat(id, DATA.monsters[id].name, 'field-won', opening);
  }
  function scoutField(field) {
    exploreField(field);
  }
  function advanceField() {
    const c = ensureCampaign();
    let note = '';
    if (c.currentField?.stepKey && !c.completedFieldKeys.includes(c.currentField.stepKey)) {
      c.completedFieldKeys.push(c.currentField.stepKey);
      c.visitedFields++;
    }
    if (c.currentField?.rumor && !c.currentField.rumorUsed)
      note = `광장 소문에 적힌 ${c.currentField.rumor.item}은(는) 이 필드에 남겨 두고 길을 이어갑니다.`;
    c.rumor = null;
    c.routeBase = null;
    c.forkOptions = null;
    c.fieldStep++;
    if (c.fieldStep >= (c.fieldTarget || 10)) {
      const completedFields = c.fieldTarget || 10,
        dest = getLegDestinations(c);
      if (dest) {
        const previous = W.kingdoms.find(k => k.id === c.kingdom);
        if (dest.kingdom !== c.kingdom) {
          c.completed[c.kingdom] = true;
          gainXp(20);
          note =
            `${previous.name}의 국경길 ${completedFields}곳을 건너 ${dest.kingdomName}의 작은 변경 마을 ${dest.name}에 닿았습니다. ${previous.ruler}의 통행 인장이 다음 왕국으로 가는 길을 열었습니다. ${note}`.trim();
        }
        c.kingdom = dest.kingdom;
        c.kingdomIndex = W.kingdoms.findIndex(k => k.id === dest.kingdom);
        c.townIndex = Math.max(
          0,
          W.villages.filter(v => v.kingdom === dest.kingdom).findIndex(v => v.id === dest.id)
        );
        c.currentTown = dest;
        c.fieldStep = 0;
        c.fieldTarget = randomFieldCount();
        c.routeBase = null;
        c.forkOptions = null;
        c.rumor = null;
        c.currentField = null;
        c.currentRegion = null;
        showTown(
          `${note ? note + ' ' : ''}${dest.name} 마을의 지붕이 보입니다. 필드 ${completedFields}곳을 모두 건넜습니다.`
        );
      } else completeKingdom(W.kingdoms.find(k => k.id === c.kingdom));
      return;
    }
    if (note) log(note, 'system');
    c.currentField = null;
    c.currentRegion = null;
    showFork();
  }
  function completeKingdom(k) {
    const c = ensureCampaign();
    c.completed[k.id] = true;
    const towns = W.villages.filter(v => v.kingdom === k.id);
    game.location = k.name;
    clear();
    $('#story-title').textContent = `${k.name}의 길을 잇다`;
    $('#location-kicker').textContent = `왕국 순례 · 마을 ${towns.length}곳 · 필드 ${c.visitedFields}`;
    gainXp(25 + k.id.length * 3);
    log(
      `${towns.length}곳의 마을과 여러 구간의 필드 여정을 모두 마치고 ${k.ruler}에게 돌아왔습니다. 광장에서 들은 소문은 실제 괴물과 유물로 이어졌고, 이 왕국의 봉인문에 새겨진 열 개의 맹세가 다시 빛납니다. 왕실 사절은 다음 왕국으로 가는 통행장을 건넵니다.`
    );
    c.kingdom = null;
    c.currentTown = null;
    c.currentRegion = null;
    c.currentField = null;
    if (Object.keys(c.completed).length === 3) {
      log(
        '세 왕국의 마을과 필드 순례를 모두 지나자, 왕도 지하의 재의 별이 깨어납니다. 세 왕은 각자의 봉인 열쇠를 당신에게 맡기고 마지막 원정을 청합니다.'
      );
      button('세 왕국의 사절과 왕도로 향한다', '마지막 봉인을 찾아 왕도 지하로', () => baseScene('finale'));
    } else button('다음 왕국의 첫 마을로 간다', '남은 왕국의 모든 마을과 필드를 잇는다', openCampaign);
  }
  function showRumorPreview() {
    const o = routeOptions()[0];
    if (!o) return ['왕국의 경계', '새로운 길 소식'];
    const r = rumorFor(o);
    return [o.name, r.monster];
  }
  const originalStart = startCombat;
  startCombat = function (id, label, after) {
    const field = game.campaign?.currentField,
      dungeon = game.campaign?.dungeon,
      m = DATA.monsters[id];
    originalStart(id, label, after);
    if (!combat) return;
    if (field) $('#choices').replaceChildren();
    if (m.description) $('#combat-panel').append(el('p', 'monster-lore', m.description));
    if (field?.rumor)
      $('#combat-panel').append(
        el(
          'p',
          'monster-lore',
          `광장 소문 확인 · 전리품 후보 ${DATA.items[field.rumor.itemId]?.name || field.rumor.item}`
        )
      );
    if (dungeon && after === 'dungeon-floor' && Math.random() < 0.45) {
      // 무리 전투: 마릿수가 늘어난 만큼 개체를 약하게 하여 한 번에 감당 못 할 난이도가 되지 않게 한다
      const pool = dungeonMonsterPool(dungeon),
        count = Math.random() < 0.5 ? 2 : 3,
        scale = count === 2 ? { hp: 0.6, attack: 0.75 } : { hp: 0.45, attack: 0.65 },
        members = [];
      const shrink = enemy => ({
        ...enemy,
        hp: Math.ceil(enemy.hp * scale.hp),
        maxHp: Math.ceil(enemy.hp * scale.hp),
        attack: Math.max(1, Math.round(enemy.attack * scale.attack))
      });
      members.push(shrink({ ...combat }));
      for (let i = 1; i < count; i++) {
        const sourceId = pool[Math.floor(Math.random() * pool.length)],
          scaledId = dungeonMonsterId(dungeon, sourceId),
          source = DATA.monsters[scaledId],
          level = source.level || 1;
        const k = adaptiveScale(level),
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
      combat.hp = members.reduce((sum, enemy) => sum + enemy.hp, 0);
      combat.maxHp = combat.hp;
      combat.attack = Math.ceil(members.reduce((sum, enemy) => sum + enemy.attack, 0) / members.length);
      combat.defense = Math.ceil(members.reduce((sum, enemy) => sum + enemy.defense, 0) / members.length);
      combat.xp = members.reduce((sum, enemy) => sum + enemy.xp, 0);
      combat.scale = members.reduce((sum, enemy) => sum + (enemy.scale || 1), 0) / members.length;
      combat.level = Math.max(...members.map(enemy => enemy.level || 1));
      combat.drops = members.flatMap(enemy => enemy.drops || []);
      combat.loot = members[0].loot;
      combat.name = '괴물 무리';
      const heading = $('#combat-panel .combat-head strong');
      if (heading) heading.textContent = '⚔ ' + label + ' · ' + count + '마리 동시 출현';
      const enemyLabel = $('#combat-panel .combat-enemy-meter .combat-meter-label span');
      if (enemyLabel) enemyLabel.textContent = '남은 괴물 무리';
      $('#combat-panel').append(
        el('p', 'monster-lore', '동시 출현 · ' + members.map(enemy => enemy.name).join(' · '))
      );
      $('#combat-enemy-meta').textContent =
        `Lv ${combat.level} · 공격 ${combat.attack} · 방어 ${combat.defense} · 무리 ${count}마리`;
      const preview = $('#attack-preview');
      if (preview) {
        const p = attackPreview();
        preview.textContent = `명중률 ${p.accuracy}% · 예상 피해 약 ${p.damage} · d9 겨룸 보정`;
      }
    }
    renderCombatMeters();
  };
  function createStarRelic(level, { name: sourceName } = {}) {
    const band = tierForLevel(level),
      id = `boss-relic-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
    if (Math.random() < 0.5) {
      const type = ['sword', 'axe', 'dagger', 'bow', 'staff', 'greatsword', 'spear'][
          Math.floor(Math.random() * 7)
        ],
        base = DATA.items[gearId(type, band)],
        name = `${base.name} · 별의 유물`,
        item = {
          name,
          group: base.group,
          slot: 'weapon',
          tier: base.tier,
          attack: Math.max(1, Math.round((base.attack || 1) * 1.3)),
          weaponStat: base.weaponStat,
          accuracyBonus: base.accuracyBonus || 0,
          statBonus: base.statBonus,
          magicTier: base.magicTier,
          magicPower: Math.round((base.magicPower || 0) * 1.3),
          levelReq: base.levelReq,
          specialSkill: { name: '재의 파동', chance: 20, bonus: 0.3 },
          description:
            '일반 무기보다 능력치가 30% 높습니다. 성공 공격 시 20% 확률로 재의 파동이 발동해 추가 피해를 줍니다.'
        };
      registerCustomItem(id, item);
      addItem(id);
      return name;
    }
    const base = DATA.items[gearId('armor', band)],
      name = `${base.name} · 별의 수호 갑옷`,
      regen = Math.max(2, Math.ceil(level / 5)),
      hp = Math.random() < 0.5,
      item = {
        name,
        group: '갑옷',
        slot: 'armor',
        tier: base.tier,
        defense: Math.max(1, Math.round(base.defense * 1.3)),
        hpBonus: base.hpBonus || 0,
        mpBonus: base.mpBonus || 0,
        statBonus: base.statBonus,
        armorClass: base.armorClass,
        regenHp: hp ? regen : 0,
        regenMp: hp ? 0 : regen,
        levelReq: base.levelReq,
        description: `일반 갑옷보다 방어력이 30% 높습니다. 전투 매 턴 ${hp ? '생명력' : '기력'} ${regen} 회복합니다.`
      };
    registerCustomItem(id, item);
    addItem(id);
    return name;
  }
  gainMonsterLoot = function (monster) {
    const names = baseLoot(monster),
      field = game.campaign?.currentField;
    if (field?.rumor && !field.rumorUsed) {
      if (Math.random() < 0.1) {
        addItem(field.rumor.itemId);
        names.push(DATA.items[field.rumor.itemId]?.name || field.rumor.item);
      }
      field.rumorUsed = true;
    }
    const region = game.campaign?.currentRegion;
    if (
      region &&
      Math.random() <
        0.055 *
          (monster.isBoss ? 1.5 : monster.isRare ? 2 : monster.isDungeon ? 1.5 : 1) *
          (monster.scale || 1)
    ) {
      // 드롭은 상점(진행도 −3티어)보다 항상 같거나 높은 티어에서 나온다
      const band = tierForLevel(Math.max(region.level, monster.level || 1) + (monster.isBoss ? 4 : 0)),
        type = GEAR_FAMILIES[Math.floor(Math.random() * GEAR_FAMILIES.length)],
        id = gearId(type, band + Math.floor(Math.random() * 4));
      if (DATA.items[id] && addItem(id)) names.push(DATA.items[id].name);
    }
    if (monster.isBoss && Math.random() < 0.15)
      names.push(createStarRelic(Math.max(region?.level || 1, monster.level || 1)));
    return names;
  };
  scene = function (id) {
    if (id === 'route-next') {
      advanceField();
      return;
    }
    if (id === 'field-fled') {
      const f = game.campaign.currentField;
      if (f) f.monsterDefeated = false;
      showField(
        f,
        '전투에서 빠져나왔습니다. 아직 이 필드를 지나지 않았으므로 다시 사냥하거나 이동을 시도할 수 있습니다.'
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
        d.event = null;
        d.betweenWaves = true;
        showDungeonFloor('동굴 전투에서 빠져나왔습니다. 이 층을 계속 탐험하거나 밖으로 물러날 수 있습니다.');
      } else openCampaign();
      return;
    }
    if (id === 'field-won' || id === 'field-stay') {
      game.campaign.currentField.monsterDefeated = true;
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
    if (id === 'dungeon-floor') {
      const d = game.campaign.dungeon;
      d.encounters++;
      d.event = null;
      d.betweenWaves = d.encounters < d.encounterTarget;
      d.cleared = d.encounters >= d.encounterTarget;
      showDungeonFloor(
        '동굴 괴물을 물리쳤습니다. 이 층 조우 ' + d.encounters + '/' + d.encounterTarget + '회.'
      );
      return;
    }
    if (id === 'dungeon-boss') {
      const d = game.campaign.dungeon;
      d.cleared = true;
      d.bossDefeated = true;
      d.event = 'boss';
      showDungeonFloor(
        '지하 5층의 보스가 쓰러졌습니다. 보스는 일반 몬스터보다 봉인 궤짝·강화 장비·별의 유물을 훨씬 자주 떨어뜨립니다.'
      );
      return;
    }
    if (id === 'death-return') {
      returnToLastInn();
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
    resumeSaved() {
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
          // 길 위에서 자동 저장된 경우: 마지막으로 서 있던 갈림길에서 이어간다
          showFork();
          log('저장된 여정을 불러왔습니다. 마지막으로 서 있던 갈림길에서 계속합니다.', 'system');
        } else showTown('저장된 여정을 불러왔습니다. 마지막 마을에서 계속합니다.');
      } else openCampaign();
    },
    // story-events.js가 사용하는 좁은 인터페이스
    api: {
      W,
      ensureCampaign,
      clear,
      button,
      showTown,
      storyLevel,
      npcFor,
      gearId,
      createStarRelic,
      dungeonMonsterId,
      GEAR_FAMILIES
    }
  };
})();
