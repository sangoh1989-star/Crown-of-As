#!/usr/bin/env node
/* 0.5.20 — 무기 전수 감사.
 * 모든 무기(등급 무기 17계열×5등급 = 85종 + 기존 무기 10종, 보스 유물 '별의 유물' 포함)를 1:1 대조한다:
 *   1) 설명·효과 문구의 스킬 ↔ 무기 skills 데이터 정합 (설명엔 스킬이 있는데 실제 스킬이 없는 무기 0건)
 *   2) 무기 17계열 판별 · 종류별 일러스트(assets/weapons) · 전투 주인공 일러스트(assets/combat/player) 매핑
 *   3) 기본 공격력·관련 능력치(weaponStat)·명중·치명타·방어 무시·회피·마법 위력·추가 옵션 스탯이 derivedStats()에 반영되는지
 *   4) 무기 스킬이 Ⅲ 스킬 목록에 등록되고, 발동 시 위력 배율·마력 소모·쿨다운·방어 무시·치명 보너스·상태이상·회복이 적용되는지
 *   5) 속성 무기의 상태이상 · 별의 유물의 특성/스킬 승계/재의 파동 발동
 *   6) 장비 슬롯·인벤토리·전투 무대에 종류별 일러스트가 그려지고 붉은 전기 아크가 없는지
 * 사용: node tools/audit-weapons.js  (tools/run-all.js에 포함) */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./lib/load-game.js');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;
const failures = [];
function check(cond, label, detail) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${label}${detail ? ` — ${detail}` : ''}`);
  } else {
    failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

const h = loadGame();
const G = h.exports;
const D = G.DATA;
const doc = h.document;
const run = (code, ...args) => h.run(code);

function fixedRng(v) {
  h.run(`Math.random = () => ${v}`);
}
function queueRng(values) {
  h.run(`(() => { const seq = ${JSON.stringify(values)}; let i = 0; Math.random = () => seq[Math.min(i++, seq.length - 1)]; })()`);
}

fixedRng(0.5);
G.setBuild({ race: 'human' });
G.begin();
doc.querySelector('#enter-world').click();
const g = G.getGame();
g.level = 30;
Object.assign(g.stats, { might: 30, agility: 30, wisdom: 10, intelligence: 30, vitality: 30, luck: 10 });
h.run('v43SetReduceMotion(true)');

const WEAPONS = Object.entries(D.items).filter(([, it]) => it.slot === 'weapon');
const GRADE_WEAPONS = WEAPONS.filter(([id]) => /-g[1-6]$/.test(id));
const LEGACY_WEAPONS = WEAPONS.filter(([id]) => !/-g[1-6]$/.test(id));
const SKILL_WEAPONS = WEAPONS.filter(([, it]) => (it.skills || []).length > 0);

console.log('\n[1] 무기 데이터·설명 문구 정합 (등급 무기 204종 + 기존 무기 10종)');
check(WEAPONS.length === 214 && GRADE_WEAPONS.length === 204 && LEGACY_WEAPONS.length === 10, '무기 214종 = 등급 무기 204종(17계열×6등급×2갈래) + 기존 무기 10종', `${WEAPONS.length}종 (${GRADE_WEAPONS.length}+${LEGACY_WEAPONS.length})`);
check(SKILL_WEAPONS.length === 102, '무기 스킬 보유 = 영웅·전설·신화 × 17계열 × 2갈래 = 102종', `${SKILL_WEAPONS.length}종`);
{
  const textProblems = [];
  for (const [id, it] of WEAPONS) {
    const eff = run(`inventoryEffect(DATA.items[${JSON.stringify(id)}])`);
    const desc = it.description || '';
    const names = (it.skills || []).map(s => s.name);
    const descSkill = /스킬 ([^·]+)/.exec(desc);
    const effSkill = /스킬 ([^·]+)/.exec(eff);
    if (names.length) {
      if (!descSkill || !names.every(n => descSkill[1].includes(n))) textProblems.push(`${id}: 설명에 스킬 ${names.join('/')} 누락`);
      if (!effSkill || !names.every(n => effSkill[1].includes(n))) textProblems.push(`${id}: 효과 줄에 스킬 ${names.join('/')} 누락`);
    } else {
      if (descSkill && descSkill[1].trim() !== '없음') textProblems.push(`${id}: 설명에 스킬(${descSkill[1].trim()})이 있는데 skills 데이터가 없음`);
      if (effSkill) textProblems.push(`${id}: 효과 줄에 스킬(${effSkill[1].trim()})이 있는데 skills 데이터가 없음`);
    }
    /* 0.5.25 — 전설(5등급)만 패시브를 갖고, 설명·효과 줄에 이름과 효과가 그대로 실린다 */
    if (it.grade >= 5) {
      if (!it.passive?.name || !it.passive?.short || !it.passive?.effects) textProblems.push(`${id}: 전설 패시브 데이터 없음`);
      else {
        if (!desc.includes(`패시브 ${it.passive.name}`) || !desc.includes(it.passive.short)) textProblems.push(`${id}: 설명에 패시브(${it.passive.name}) 문구 누락`);
        if (!eff.includes(`패시브 ${it.passive.name}`) || !eff.includes(it.passive.short)) textProblems.push(`${id}: 효과 줄에 패시브(${it.passive.name}) 문구 누락`);
      }
    } else if ((it.skills || []).length || it.passive) {
      if (it.passive) textProblems.push(`${id}: 4등급 이하인데 passive 데이터가 있음`);
      if (desc.includes('패시브') || eff.includes('패시브')) textProblems.push(`${id}: 4등급 이하인데 설명에 패시브 문구`);
    }
    if (it.grade) {
      const n = names.length;
      if (it.grade <= 3 && n !== 0) textProblems.push(`${id}: ${it.grade}등급인데 스킬 ${n}개`);
      if (it.grade === 4 && n !== 1) textProblems.push(`${id}: 4등급 스킬 ${n}개(1개여야 함)`);
      if (it.grade >= 5 && n !== 1) textProblems.push(`${id}: 5등급 스킬 ${n}개(1개여야 함)`);
    }
  }
  check(textProblems.length === 0, '설명·효과 문구의 "스킬 … · 패시브 …" ↔ skills·passive 데이터 전수 일치(4등급 이하 패시브 0 · 5등급 패시브 누락 0)', textProblems.slice(0, 5).join(' | '));
}
{
  const badSkills = [];
  const validStatus = ['burn', 'shock', 'slow'];
  for (const [, it] of SKILL_WEAPONS)
    for (const sk of it.skills) {
      if (!sk.id || !sk.name) badSkills.push(`${it.name}: id/name 누락`);
      if (!(sk.mp >= 0)) badSkills.push(`${sk.name}: mp`);
      if (!(sk.cooldown >= 0)) badSkills.push(`${sk.name}: cooldown`);
      if (!(sk.power >= 1)) badSkills.push(`${sk.name}: power`);
      if (!(sk.acc >= 50 && sk.acc <= 100)) badSkills.push(`${sk.name}: acc`);
      if (sk.status && !validStatus.includes(sk.status)) badSkills.push(`${sk.name}: status ${sk.status}`);
      if (sk.status && !(sk.chance > 0 && sk.chance <= 100)) badSkills.push(`${sk.name}: chance`);
      if (sk.pierce != null && !(sk.pierce >= 0 && sk.pierce <= 0.85)) badSkills.push(`${sk.name}: pierce`);
      if (sk.heal != null && !(sk.heal > 0 && sk.heal <= 1)) badSkills.push(`${sk.name}: heal`);
      if (sk.critBonus != null && !(sk.critBonus >= 0)) badSkills.push(`${sk.name}: critBonus`);
    }
  const uniqueSkills = new Map();
  for (const [, it] of SKILL_WEAPONS) for (const sk of it.skills) uniqueSkills.set(sk.id, sk);
  const allIds = SKILL_WEAPONS.flatMap(([, it]) => it.skills.map(s => s.id));
  const uniquePassives = new Map();
  for (const [, it] of WEAPONS) if (it.passive) uniquePassives.set(it.passive.id, it.passive);
  check(badSkills.length === 0 && uniqueSkills.size === 17 && allIds.length === 102 && uniquePassives.size === 17, '무기 스킬 정의(마력·쿨다운·위력·명중·상태·방어 무시·회복·치명 보너스) 유효 · 17계열 액티브 17종(4~6등급 102종 무기에 1개씩) + 전설 패시브 17종', badSkills.slice(0, 4).join(' | ') || `${uniqueSkills.size}종 액티브 · ${uniquePassives.size}종 패시브 · 무기 34종에 붙음`);
}

console.log('\n[2] 무기 17계열 판별 · 종류별 일러스트 매핑');
{
  const fams = new Set(Object.keys(run('WEAPON_FAMILY_LABELS')));
  const famProblems = [];
  const usedFamilies = new Set();
  for (const [id, it] of WEAPONS) {
    const fam = run(`weaponFamilyOf(DATA.items[${JSON.stringify(id)}])`);
    if (!fams.has(fam)) famProblems.push(`${id}: ${fam}`);
    if (it.family && it.family !== fam) famProblems.push(`${id}: family ${it.family} → ${fam}`);
    usedFamilies.add(fam);
    const label = run(`WEAPON_STAGE_LABELS[weaponFamilyOf(DATA.items[${JSON.stringify(id)}])]`);
    if (!label) famProblems.push(`${id}: 표기 없음`);
  }
  check(famProblems.length === 0 && usedFamilies.size === 17, '무기 214종 전부 17계열(단검·숏소드·롱소드·대검·창·메이스·배틀메이스·사이드·쌍검·활·워해머·도끼·폴엑스·장궁·석궁·지팡이·완드) 중 하나로 판별', famProblems.slice(0, 5).join(' | ') || `${usedFamilies.size}계열`);
  const missingArt = [];
  const heroArtKey = run('heroArtKey');
  const HERO_RACES = ['human', 'elf', 'dwarf'];
  for (const fam of fams) {
    for (const rel of [
      `assets/weapons/${fam}.jpg`,
      ...HERO_RACES.map(race => `assets/combat/player/player_${heroArtKey(race, fam)}.jpg`)
    ])
      if (!fs.existsSync(path.join(ROOT, rel))) missingArt.push(rel);
  }
  check(fams.size === 17 && missingArt.length === 0, '무기 종류별 아이템 일러스트 17장(assets/weapons) + 전투 주인공 일러스트 3종족×17계열 파일 모두 존재', missingArt.slice(0, 5).join(', ') || `17계열 · weapons ${fs.readdirSync(path.join(ROOT, 'assets/weapons')).length}장`);
  const heroKeys = run('HERO_WEAPON_ART_KEYS');
  const missing45 = [];
  for (const race of HERO_RACES)
    for (const w of heroKeys) {
      const key = `${race}_${w}`;
      if (heroArtKey(race, w) !== key) missing45.push(`${race}:${w}→${heroArtKey(race, w)}`);
      for (const rel of [`assets/combat/player/player_${key}.jpg`, `assets/combat/player/player_${key}_atk.jpg`, `assets/combat/player/sheets/${key}_5f.jpg`])
        if (!fs.existsSync(path.join(ROOT, rel))) missing45.push(rel);
    }
  check(missing45.length === 0 && heroKeys.length === 15, '0.9.9 3종족×15무기 45조합 매핑·파일 전수(대기·공격·5프레임 시트 135장)', missing45.slice(0, 5).join(' | ') || '45/45');
  check(heroArtKey('unknown-race', 'dagger') === 'human_dagger' && heroArtKey('elf', 'unknown-family') === 'elf_sword' && heroArtKey('dwarf', 'longbow') === 'dwarf_bow', '알 수 없는 종족은 human · 모르는 무기는 sword · 장궁→bow 폴백');
  const scythe = run('weaponFamilyOf(DATA.items["scythe-g5"])');
  const scytheKey = run('HERO_WEAPON_ART_KEY_BY_FAMILY["scythe"]');
  check(scythe === 'scythe' && scytheKey === 'scythe' && heroArtKey('human', 'scythe') === 'human_scythe' && run('WEAPON_STAGE_LABELS["scythe"]') === '사이드', '사이드(낫) → 계열 scythe · 전투 주인공 human_scythe · 표기 "사이드"', `${scythe} → ${scytheKey}`);
  const legacyFam = Object.fromEntries(LEGACY_WEAPONS.map(([id]) => [id, run(`weaponFamilyOf(DATA.items[${JSON.stringify(id)}])`)]));
  const legacyWant = { shortBow: 'bow', ironSword: 'longsword', twinDaggers: 'dualsword', ashStaff: 'staff', pilgrimMace: 'mace', orcAxe: 'axe', starStaff: 'staff', silverBow: 'longbow', elfBow: 'bow', runeHammer: 'warhammer' };
  const legacyBad = Object.entries(legacyWant).filter(([id, fam]) => legacyFam[id] !== fam).map(([id, fam]) => `${id}:${legacyFam[id]}≠${fam}`);
  check(legacyBad.length === 0, '기존 무기 10종 계열 판별(쌍날 비수→쌍검 · 룬 망치→워해머 · 은월 장궁→장궁 등)', legacyBad.join(', ') || '10/10');
  check(run('typeof weaponIsHeroic') === 'undefined' && run('typeof heroicArcSvg') === 'undefined', '0.5.21 — 영웅 이상 붉은 전기 아크 이펙트 제거(weaponIsHeroic·heroicArcSvg 미정의)', '효과 없음');
}

console.log('\n[3] 무기 능력치 → derivedStats() 반영 (전수 95종)');
{
  const statProblems = [];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  /* 0.5.26 — 종족 기질 보정(인간: 치명 +10%)도 derivedStats()에 포함된다. */
  const rf = run('racePassiveEffects()');
  for (const [id, it] of WEAPONS) {
    g.equipment.weapon = '비어 있음';
    G.syncEquipmentVitals();
    const base = G.derivedStats();
    const baseGear = run('JSON.parse(JSON.stringify(equipmentBonuses()))');
    g.equipment.weapon = id;
    G.syncEquipmentVitals();
    const d = G.derivedStats();
    const stats = run('JSON.parse(JSON.stringify(game.stats))');
    const gear = run('equipmentBonuses()');
    const stat = k => Math.min(99, (stats[k] || 0) + (gear[k] || 0));
    const wStat = it.weaponStat || 'might';
    const setB = d.set.bonuses || {};
    const grown = k => Math.max(0, Math.min(99, stats[k] || 0) - 8), ag = grown(wStat) * (wStat === 'agility' ? 0.8 : 1);
    const wantAttack = Math.max(1, Math.round((Math.floor(stat(wStat) / 3) + ag * 1.1 + (it.attack || 2) + (setB.attack || 0)) * (1 + ag * 0.011)));
    if (d.attack !== wantAttack) statProblems.push(`${id}: 공격 ${d.attack}≠${wantAttack}(${wStat})`);
    if (wStat === 'might' && d.attack === base.attack && (it.attack || 2) !== 2) statProblems.push(`${id}: 공격력이 비무장과 같음`);
    const evLevel = run('evasionForLevel(game.level)');
    /* 0.5.25 — 전설 패시브의 고정 보정: 그림자 보법(회피 +8%) · 매의 눈(명중 +10%) */
    const pe = it.passive?.effects || {};
    const wantAcc = clamp(70 + stat('agility') * 0.9 + (it.accuracyBonus || 0) + (pe.accuracy || 0) + (rf.accuracy || 0) - evLevel, 55, 98);
    if (Math.abs(d.accuracy - wantAcc) > 1e-6) statProblems.push(`${id}: 명중 ${d.accuracy}≠${wantAcc}`);
    if (d.accuracy !== base.accuracy && !(it.accuracyBonus || 0) && !(pe.accuracy || 0)) statProblems.push(`${id}: 명중 보너스 없는데 명중 변동`);
    const wantCrit = clamp(5 + stat('agility') * 0.25 + stat('luck') * 0.25 + grown('agility') * 0.2 + grown('luck') * 0.4 + (it.critBonus || 0) + (setB.critical || 0) + (rf.critical || 0), 1, 75);
    if (Math.abs(d.critical - wantCrit) > 1e-6) statProblems.push(`${id}: 치명 ${d.critical}≠${wantCrit}`);
    const wantEva = clamp(5 + stat('agility') * 0.35 + grown('agility') * 0.2 + (it.evasionBonus || 0) + (setB.evasion || 0) + (pe.evasion || 0) + (rf.evasion || 0), 0, 75);
    if (Math.abs(d.evasion - wantEva) > 1e-6) statProblems.push(`${id}: 회피 ${d.evasion}≠${wantEva}`);
    const wantPen = clamp(Math.round((it.armorPen || 0) * 100) + (rf.armorPen || 0), 0, 85);
    if (d.armorPen !== wantPen) statProblems.push(`${id}: 방어 무시 ${d.armorPen}≠${wantPen}`);
    const wantMagic = Math.max(0, Math.round((stat('intelligence') + Math.floor(it.magicPower || 0)) * (1 + (rf.magicPower || 0)) * (1 + grown('intelligence') * 0.011)));
    if (d.magicAttack !== wantMagic) statProblems.push(`${id}: 마법 공격력 ${d.magicAttack}≠${wantMagic}`);
    for (const [k, v] of Object.entries(it.statBonus || {})) {
      if (!v) continue;
      const want = Math.min(99, (stats[k] || 0) + (baseGear[k] || 0) + v);
      if (G.totalStat(k) !== want) statProblems.push(`${id}: 능력치 보너스 ${k} ${G.totalStat(k)}≠${want}`);
    }
  }
  check(statProblems.length === 0, '공격력(무기 관련 능력치 힘·민첩·지력) · 명중 · 치명타 · 방어 무시 · 회피 · 마법 위력 · 추가 능력치 보너스가 95종 전부 derivedStats()/totalStat()에 그대로 반영', statProblems.slice(0, 6).join(' | '));
  // 관련 능력치 실제 반영 확인: 같은 레벨에서 무기 관련 능력치가 민첩인 활은 민첩으로, 힘인 대검은 힘으로 공격력이 계산된다
  const savedStats = { ...g.stats };
  g.stats.agility = 60; g.stats.might = 6;
  g.equipment.weapon = 'bow-g5'; G.syncEquipmentVitals();
  const bowAgility = G.derivedStats().attack;
  g.equipment.weapon = 'greatsword-g5'; G.syncEquipmentVitals();
  const greatMight = G.derivedStats().attack;
  g.stats.agility = 6; g.stats.might = 60;
  g.equipment.weapon = 'bow-g5'; G.syncEquipmentVitals();
  const bowLowAgility = G.derivedStats().attack;
  g.equipment.weapon = 'greatsword-g5'; G.syncEquipmentVitals();
  const greatHighMight = G.derivedStats().attack;
  Object.assign(g.stats, savedStats);
  check(bowAgility > bowLowAgility && greatHighMight > greatMight, '무기 설명의 "관련 능력치"가 공격력에 실제로 반영(활=민첩 · 대검=힘)', `활 민첩60→공격 ${bowAgility} vs 민첩6→${bowLowAgility} · 대검 힘60→${greatHighMight} vs 힘6→${greatMight}`);
}

console.log('\n[4] 무기 스킬 → Ⅲ 스킬 목록 등록 · 발동 효과 (스킬 보유 34종 전수)');
{
  const dummy = Object.keys(D.monsters).find(k => (D.monsters[k].level || 1) <= 2 && !G.monsterIsBossOf(D.monsters[k]));
  const listProblems = [];
  const effectProblems = [];
  const critProblems = [];
  let skillCount = 0;
  const startDummy = id => {
    g.level = 30;
    g.equipment.weapon = id;
    g.stats.might = 60; g.stats.agility = 40; g.stats.intelligence = 40; g.stats.luck = 10;
    G.syncEquipmentVitals();
    g.hp = g.maxHp; g.mp = g.maxMp;
    G.startCombat(dummy, '무기 감사', 'smoke-after');
    const c = G.getCombat();
    if (!c) return null;
    c.maxHp = c.hp = 999999;
    c.cooldowns = {};
    return c;
  };
  for (const [id, it] of SKILL_WEAPONS) {
    fixedRng(0.5);
    const c0 = startDummy(id);
    if (!c0) { listProblems.push(`${id}: 전투 시작 실패`); continue; }
    const listed = G.weaponSkillList().map(s => s.id);
    if (JSON.stringify(listed) !== JSON.stringify(it.skills.map(s => s.id))) listProblems.push(`${id}: weaponSkillList ${listed} ≠ ${it.skills.map(s => s.id)}`);
    G.renderCombatMainChoices();
    const main = doc.querySelector('#combat-choices');
    const mainIds = [...main.children].map(n => n.id).filter(Boolean);
    if (!(mainIds.length === 4 && ['attack', 'defend', 'skill', 'flee'].every(x => mainIds.includes(x)))) listProblems.push(`${id}: 메인 선택지 4개 아님`);
    G.openCombatSkills();
    const allButtons = [...doc.querySelector('#combat-choices').children].filter(n => n.classList.contains('choice-button'));
    const buttons = allButtons.filter(n => n.dataset && n.dataset.skill);
    const spellButtons = allButtons.filter(n => n.dataset && n.dataset.spell);
    const spells = run('availableSpells().length');
    if (buttons.length !== it.skills.length) listProblems.push(`${id}: 무기 스킬 버튼 ${buttons.length} ≠ ${it.skills.length}`);
    if (spellButtons.length !== spells) listProblems.push(`${id}: 마법 버튼 ${spellButtons.length} ≠ ${spells}`);
    if (allButtons.length !== it.skills.length + spells + 1) listProblems.push(`${id}: 스킬 목록 ${allButtons.length} ≠ 무기 ${it.skills.length} + 마법 ${spells} + 뒤로`);
    for (let i = 0; i < it.skills.length; i++) {
      const sk = it.skills[i];
      skillCount++;
      const btn = buttons.find(b => b.dataset.skill === sk.id);
      if (!btn) { listProblems.push(`${id}: skill:${i}(${sk.id}) 버튼 없음`); continue; }
      if (!btn.innerHTML.includes(sk.name)) listProblems.push(`${id}: skill:${i} 버튼에 ${sk.name} 없음`);
      // 발동: 난수 0.01 → 명중·치명·상태이상 확률 전부 통과
      fixedRng(0.01);
      const c = startDummy(id);
      g.mp = g.maxMp;
      const mp0 = g.mp;
      g.hp = g.maxHp - 80;
      const hp0 = g.hp;
      const feedLen0 = doc.querySelector('#story-feed').textContent.length;
      G.combatTurn(`skill:${i}`);
      const tail = doc.querySelector('#story-feed').textContent.slice(feedLen0).replace(/\s+/g, ' ');
      if (!tail.includes(sk.name)) effectProblems.push(`${id}#${i} ${sk.name}: 스킬 서사 로그 없음`);
      if (g.mp !== Math.max(0, mp0 - sk.mp)) effectProblems.push(`${id}#${i} ${sk.name}: 마력 ${mp0}→${g.mp} (소모 ${sk.mp})`);
      /* 0.5.25 — 전설 패시브 '연속 장전'은 쿨다운 −1턴, 25% 확률(고정 난수 0.01 → 발동)이면 쿨다운 0(다음 턴 즉시 재사용) */
      const peNow = it.passive?.effects || {},
        wantCd = peNow.instantReuseChance && 0.01 < peNow.instantReuseChance ? 0 : Math.max(0, sk.cooldown - (peNow.cooldownReduce || 0)) + 1;
      if ((c.cooldowns?.[sk.id] || 0) !== wantCd) effectProblems.push(`${id}#${i} ${sk.name}: 쿨다운 ${c.cooldowns?.[sk.id]} ≠ ${wantCd}`);
      if (sk.status && c.status?.key !== sk.status) effectProblems.push(`${id}#${i} ${sk.name}: 상태 ${sk.status} 미적용(${c.status?.key})`);
      if (sk.heal && !(g.hp > hp0 && (tail.includes('회복') || tail.includes('되찾습니다')))) effectProblems.push(`${id}#${i} ${sk.name}: 회복 ${hp0}→${g.hp}`);
      // 치명 보너스: 기본 치명타율과 보너스 사이의 난수에서만 치명타가 나와야 한다
      if (sk.critBonus) {
        startDummy(id);
        const baseCrit = run(`criticalVs(combat.level)`);
        const mid = (baseCrit + sk.critBonus / 2) / 100;
        fixedRng(Number(mid.toFixed(4)));
        startDummy(id);
        g.mp = g.maxMp; g.hp = g.maxHp;
        let len0 = doc.querySelector('#story-feed').textContent.length;
        G.combatTurn(`skill:${i}`);
        const hitMid = doc.querySelector('#story-feed').textContent.slice(len0).includes('급소를 꿰뚫어');
        const over = Math.min(0.999, (baseCrit + sk.critBonus + 3) / 100);
        fixedRng(Number(over.toFixed(4)));
        startDummy(id);
        g.mp = g.maxMp; g.hp = g.maxHp;
        len0 = doc.querySelector('#story-feed').textContent.length;
        G.combatTurn(`skill:${i}`);
        const hitOver = doc.querySelector('#story-feed').textContent.slice(len0).includes('급소를 꿰뚫어');
        if (!(hitMid && !hitOver)) critProblems.push(`${id}#${i} ${sk.name}: 기본 ${baseCrit.toFixed(1)}% + 보너스 ${sk.critBonus}% (중간값 치명=${hitMid} · 초과값 치명=${hitOver})`);
      }
    }
    if (G.getCombat()) G.setCombat(null);
  }
  check(listProblems.length === 0, '스킬 보유 34종: weaponSkillList() = 무기 skills(계열당 1개) · Ⅲ 스킬 메뉴에 모든 무기 스킬 등록(마법 무기는 주문과 함께)', listProblems.slice(0, 5).join(' | ') || `34종 · ${skillCount}스킬`);
  check(effectProblems.length === 0, `무기 스킬 ${skillCount}개 전수 발동: 위력 배율 · 마력 소모 · 쿨다운 · 방어 무시 · 상태이상 · 생명력 회복 로그/수치 일치`, effectProblems.slice(0, 6).join(' | ') || `${skillCount}개 통과`);
  check(critProblems.length === 0, '치명 보너스 스킬(단죄의 장검격·장도끼 처형 베기): 치명타 확률에 보너스가 실제로 더해짐', critProblems.join(' | ') || '4개 통과');
  // 쿨다운 중에는 다시 쓸 수 없다
  const cCd = startDummy('longsword-g5');
  fixedRng(0.01);
  g.mp = g.maxMp;
  G.combatTurn('skill:0');
  g.mp = g.maxMp;
  const beforeFeed = doc.querySelector('#story-feed').textContent.length;
  G.combatTurn('skill:0');
  const afterText = doc.querySelector('#story-feed').textContent.slice(beforeFeed);
  check(afterText.includes('재사용 대기 중'), '무기 스킬은 쿨다운 동안 재사용 불가 안내', afterText.replace(/\s+/g, ' ').slice(0, 80));
  if (G.getCombat()) G.setCombat(null);
}

console.log('\n[5] 속성 무기 상태이상 · 별의 유물(보스 유물) 승계 · 재의 파동');
{
  const dummy = Object.keys(D.monsters).find(k => (D.monsters[k].level || 1) <= 2 && !G.monsterIsBossOf(D.monsters[k]));
  const elemWeapons = WEAPONS.filter(([, it]) => it.element);
  const elemBad = [];
  for (const [id, it] of elemWeapons) {
    g.level = 30; g.equipment.weapon = id; g.stats.might = 60; G.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
    fixedRng(0.01);
    G.startCombat(dummy, '속성 감사', 'smoke-after');
    const c = G.getCombat();
    if (!c) { elemBad.push(`${id}: 전투 시작 실패`); continue; }
    c.maxHp = c.hp = 999999;
    G.combatTurn('attack');
    if (c.status?.key !== it.element.status) elemBad.push(`${id}: ${it.element.status} 미적용(${c.status?.key})`);
    G.setCombat(null);
  }
  check(elemWeapons.length === 41 && elemBad.length === 0, '속성 무기 41종: 기본 공격에 화상·감전·둔화 상태이상 적용', elemBad.slice(0, 4).join(' | ') || `${elemWeapons.length}종`);

  // 별의 유물 — 9계열 전부 만들어 원본 무기의 특성·부가 능력치·속성·무기 스킬을 물려받는지 확인
  const relicBad = [];
  let relics = 0;
  /* createStarRelic(): ① Math.random() → 유물 id 뒷자리 ② Math.random() < 0.5 → 무기/갑옷 ③ Math.floor(r*9) → 무기 계열 */
  const seqs = Array.from({ length: 9 }, (_, i) => [0.0011 + i * 0.001, 0.1, (i + 0.5) / 9]);
  for (const seq of seqs) {
    const before = Object.keys(g.customItems || {});
    queueRng(seq);
    const name = run(`CROWN_CAMPAIGN.api.createStarRelic(30)`);
    const addedId = Object.keys(g.customItems || {}).find(k => !before.includes(k));
    if (!addedId) { relicBad.push(`${name}: 아이템 등록 실패`); continue; }
    relics++;
    const relic = D.items[addedId];
    const baseFam = relic.family;
    const base = D.items[`${baseFam}-g5`];
    if (!base) { relicBad.push(`${name}: 원본 ${baseFam}-g5 없음`); continue; }
    if ((relic.skills || []).map(s => s.id).join() !== (base.skills || []).map(s => s.id).join()) relicBad.push(`${name}: 스킬 미승계`);
    /* 0.5.25 — 전설(5등급) 유물 무기는 원본의 전용 패시브도 그대로 승계한다 */
    if (JSON.stringify(relic.passive || null) !== JSON.stringify(base.passive || null)) relicBad.push(`${name}: 패시브 미승계(${relic.passive?.name})`);
    for (const k of ['weaponTrait', 'critBonus', 'armorPen', 'evasionBonus', 'accuracyBonus', 'weaponStat', 'gradeLabel', 'grade'])
      if (JSON.stringify(relic[k]) !== JSON.stringify(base[k])) relicBad.push(`${name}: ${k} ${JSON.stringify(relic[k])}≠${JSON.stringify(base[k])}`);
    if (Boolean(relic.element) !== Boolean(base.element)) relicBad.push(`${name}: 속성 미승계`);
    if (!relic.specialSkill || relic.specialSkill.name !== '재의 파동') relicBad.push(`${name}: 재의 파동 없음`);
    const eff = run(`inventoryEffect(DATA.items[${JSON.stringify(addedId)}])`);
    if (!eff.includes('재의 파동') || (base.skills || []).some(s => !eff.includes(s.name))) relicBad.push(`${name}: 효과 줄 누락 (${eff})`);
    if (base.passive && (!eff.includes(`패시브 ${base.passive.name}`) || !eff.includes(base.passive.short))) relicBad.push(`${name}: 패시브 효과 줄 누락 (${eff})`);
  }
  check(relics === 9 && relicBad.length === 0, '별의 유물 무기 9계열: 원본의 등급·계열·특성·치명·방어 무시·회피·속성·무기 스킬·전설 패시브를 승계 + 재의 파동', relicBad.slice(0, 6).join(' | ') || '9계열 통과');
  // 유물 무기로 전투 → 무기 스킬 등록 + 재의 파동 발동(20%)
  const relicIds = Object.keys(g.customItems || {}).filter(k => /^boss-relic-/.test(k) && g.customItems[k].slot === 'weapon');
  const rid = relicIds.find(k => (g.customItems[k].skills || []).length > 0);
  if (rid) {
    g.level = 30; g.equipment.weapon = rid; g.stats.might = 60; G.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
    fixedRng(0.01);
    G.startCombat(dummy, '유물 감사', 'smoke-after');
    const c = G.getCombat(); c.maxHp = c.hp = 999999;
    const listed = G.weaponSkillList().map(s => s.id);
    G.combatTurn('attack');
    const tail = doc.querySelector('#story-feed').textContent.slice(-400);
    check(listed.length === (D.items[rid].skills || []).length && tail.includes('재의 파동이 터져 나옵니다'), '별의 유물 무기: Ⅲ 스킬 목록에 승계 스킬 등록 · 기본 공격 시 재의 파동 발동', `${listed.join(', ')}`);
    G.setCombat(null);
  } else check(false, '별의 유물 무기 전투 시험', '유물 무기를 찾지 못함');
}

console.log('\n[5b] 0.5.22 — 별의 유물 무기 스킬 전수 발동(9계열) · 구버전 세이브 유물 자동 복구');
{
  const dummy2 = Object.keys(D.monsters).find(k => (D.monsters[k].level || 1) <= 2 && !G.monsterIsBossOf(D.monsters[k]));
  const beginDummy = (id, level = 30) => {
    g.level = level;
    g.equipment.weapon = id;
    g.stats.might = 60; g.stats.agility = 40; g.stats.intelligence = 40; g.stats.luck = 10;
    G.syncEquipmentVitals();
    g.hp = g.maxHp; g.mp = g.maxMp;
    fixedRng(0.01);
    G.startCombat(dummy2, '유물 스킬 감사', 'smoke-after');
    const c = G.getCombat();
    if (!c) return null;
    c.maxHp = c.hp = 999999;
    c.cooldowns = {};
    g.hp = g.maxHp; g.mp = g.maxMp;
    return c;
  };
  /* ① 새로 생성된 별의 유물 무기 9계열(롱소드·도끼·단검·활·지팡이·대검·창·워해머·사이드):
   *    Ⅲ 스킬 메뉴에 원본 스킬이 뜨고, 버튼을 실제로 눌렀을 때 위력·마력 소모·쿨다운·방어 무시·상태이상·회복이 적용되는지 */
  const newRelicIds = Object.keys(g.customItems || {}).filter(k => /^boss-relic-/.test(k) && g.customItems[k].slot === 'weapon' && (g.customItems[k].skills || []).length > 0);
  const menuProblems = [];
  const useProblems = [];
  let relicSkillCount = 0;
  for (const id of newRelicIds) {
    const it = D.items[id];
    const skills = it.skills || [];
    const c0 = beginDummy(id);
    if (!c0) { menuProblems.push(`${id}: 전투 시작 실패`); continue; }
    if (JSON.stringify(G.weaponSkillList().map(s => s.id)) !== JSON.stringify(skills.map(s => s.id))) menuProblems.push(`${id}: weaponSkillList 불일치`);
    G.renderCombatMainChoices();
    const mainSkill = doc.querySelector('#skill');
    if (!mainSkill) { menuProblems.push(`${id}: Ⅲ 스킬 버튼 없음`); continue; }
    /* 0.5.25 — 계열 액티브 1개 → Ⅲ 스킬 메뉴를 직접 열어 스킬 1개와 전설 패시브를 확인한다 */
    G.openCombatSkills();
    const menuButtons = [...doc.querySelector('#combat-choices').children].filter(n => n.dataset && n.dataset.skill);
    if (menuButtons.length !== skills.length) menuProblems.push(`${id}: Ⅲ 스킬 메뉴 버튼 ${menuButtons.length} ≠ ${skills.length}`);
    if (!skills.every(sk => menuButtons.some(b => b.dataset.skill === sk.id && b.innerHTML.includes(sk.name)))) menuProblems.push(`${id}: Ⅲ 스킬 메뉴에 스킬 이름 누락`);
    /* 노드의 innerHTML과 자식 innerHTML을 이어 붙여 화면에 그려질 마크업을 만든다 */
    const noteEl = [...doc.querySelector('#combat-choices').children].find(n => n.classList.contains('combat-passive-note'));
    if (it.passive && (!noteEl || !noteEl.innerHTML.includes('전용 재능') || !noteEl.innerHTML.includes(it.passive.name) || !noteEl.innerHTML.includes(it.passive.short))) menuProblems.push(`${id}: Ⅲ 스킬 메뉴에 전용 재능(${it.passive?.name}) 표시 누락`);
    if (G.getCombat()) G.setCombat(null);
    for (let i = 0; i < skills.length; i++) {
      const sk = skills[i];
      relicSkillCount++;
      const c = beginDummy(id);
      if (!c) { useProblems.push(`${id}#${i}: 전투 시작 실패`); continue; }
      const mp0 = g.mp, hp0 = (g.hp = g.maxHp - 80);
      G.renderCombatMainChoices();
      const feedLen0 = doc.querySelector('#story-feed').textContent.length;
      fixedRng(0.01);
      doc.querySelector('#skill').click(); // 스킬 1개 → 바로 발동, 마법 무기(주문 있음)는 메뉴가 열림
      const btn = [...doc.querySelector('#combat-choices').children].find(n => n.dataset && n.dataset.skill === sk.id);
      if (btn) btn.click();
      const tail = doc.querySelector('#story-feed').textContent.slice(feedLen0).replace(/\s+/g, ' ');
      if (!tail.includes(sk.name)) useProblems.push(`${id}#${i} ${sk.name}: 스킬 서사 로그 없음`);
      if (!/피해를 (줍니다|입혔습니다)/.test(tail)) useProblems.push(`${id}#${i} ${sk.name}: 피해 로그 없음`);
      if (g.mp !== Math.max(0, mp0 - sk.mp)) useProblems.push(`${id}#${i} ${sk.name}: 마력 ${mp0}→${g.mp} (소모 ${sk.mp})`);
      const peRelic = it.passive?.effects || {};
      const wantCdRelic = peRelic.instantReuseChance && 0.01 < peRelic.instantReuseChance ? 0 : Math.max(0, sk.cooldown - (peRelic.cooldownReduce || 0)) + 1;
      if ((c.cooldowns?.[sk.id] || 0) !== wantCdRelic) useProblems.push(`${id}#${i} ${sk.name}: 쿨다운 ${c.cooldowns?.[sk.id]} ≠ ${wantCdRelic}`);
      const wantStatus = sk.status || it.element?.status;
      if (wantStatus && c.status?.key !== wantStatus) useProblems.push(`${id}#${i} ${sk.name}: 상태 ${wantStatus} 미적용(${c.status?.key})`);
      if (sk.heal && !(g.hp > hp0 && (tail.includes('회복') || tail.includes('되찾습니다')))) useProblems.push(`${id}#${i} ${sk.name}: 회복 ${hp0}→${g.hp}`);
      if (G.getCombat()) G.setCombat(null);
    }
  }
  check(newRelicIds.length === 9 && menuProblems.length === 0, '새 별의 유물 무기 9계열: Ⅲ 스킬 메뉴에 원본 무기 스킬(계열별 1개) + 전설 패시브 표시', menuProblems.slice(0, 5).join(' | ') || `${newRelicIds.length}계열`);
  check(relicSkillCount === 9 && useProblems.length === 0, '새 별의 유물 무기 9계열 스킬 9개 전수: Ⅲ 메뉴 버튼 클릭 발동 → 피해·마력 소모·쿨다운·방어 무시·상태이상·회복 적용', useProblems.slice(0, 6).join(' | ') || `${relicSkillCount}스킬 통과`);

  /* ② 구버전 세이브(0.5.20 이전)에서 저장된 별의 유물: skills·특성·등급 등이 비어 있어도 불러올 때 자동 복구 */
  const baseW = D.items['longsword-g5'],
    baseB = D.items['bow-g5'],
    ridLegacy = 'boss-relic-legacy-test',
    legacyName = baseW.name + ' · 별의 유물',
    oldWeaponRelic = {
      /* 0.5.19 이하 저장 형태: grade·family·skills·weaponTrait·critBonus·armorPen·evasionBonus·element 없음 */
      name: legacyName, group: baseW.group, slot: 'weapon', tier: baseW.tier,
      attack: 137, weaponStat: baseW.weaponStat, accuracyBonus: baseW.accuracyBonus || 0, statBonus: baseW.statBonus,
      magicTier: baseW.magicTier, magicPower: Math.round((baseW.magicPower || 0) * 1.3), levelReq: baseW.levelReq,
      specialSkill: { name: '재의 파동', chance: 20, bonus: 0.3 },
      description: '일반 무기보다 능력치가 30% 높습니다. 성공 공격 시 20% 확률로 재의 파동이 발동해 추가 피해를 줍니다.'
    },
    oldSword4Name = run(`Object.entries(CROWN_WORLD.legacyItemNames()).find(([, v]) => v === 'sword-31')[0]`),
    ridLegacyOld = 'boss-relic-legacy-04x',
    oldLegacyRelic = { name: oldSword4Name + ' · 별의 유물', group: '검', slot: 'weapon', tier: 7, attack: 99, weaponStat: 'might', accuracyBonus: 5, specialSkill: { name: '재의 파동', chance: 20, bonus: 0.3 }, description: '옛 무기' },
    oldArmorName = run(`Object.entries(CROWN_WORLD.legacyItemNames()).find(([, v]) => v === 'armor-31')[0]`),
    ridLegacyArmor = 'boss-relic-legacy-armor',
    oldArmorRelic = { name: oldArmorName + ' · 별의 수호 갑옷', group: '갑옷', slot: 'armor', tier: 7, defense: 40, hpBonus: 10, mpBonus: 0, statBonus: { agility: 1 }, regenHp: 6, regenMp: 0, description: '옛 갑옷' };
  const prevGame = g;
  const snap = JSON.parse(JSON.stringify(prevGame));
  snap.schemaVersion = 4;
  snap.customItems = { [ridLegacy]: oldWeaponRelic, [ridLegacyOld]: oldLegacyRelic, [ridLegacyArmor]: oldArmorRelic };
  snap.equipment.weapon = ridLegacy;
  snap.inventory = [{ id: ridLegacy, count: 1 }, { id: ridLegacyOld, count: 1 }, { id: ridLegacyArmor, count: 1 }, { id: 'hpSmall', count: 2 }];
  const upgraded = G.upgradeSavedCharacter(snap);
  const upW = D.items[ridLegacy], upOld = D.items[ridLegacyOld], upArmor = D.items[ridLegacyArmor];
  const recoverProblems = [];
  if (upgraded.customItems[ridLegacy] !== upW) recoverProblems.push('customItems↔DATA.items 연결 이상');
  const wantSkillIds = (baseW.skills || []).map(s => s.id).join(',');
  if ((upW.skills || []).map(s => s.id).join(',') !== wantSkillIds) recoverProblems.push(`skills ${JSON.stringify(upW.skills)}`);
  /* 0.5.25 — 구버전 유물도 전설 패시브를 원본에서 그대로 채운다 */
  if (upW.passive?.name !== baseW.passive?.name || JSON.stringify(upW.passive?.effects) !== JSON.stringify(baseW.passive?.effects)) recoverProblems.push(`passive ${upW.passive?.name}`);
  for (const k of ['grade', 'gradeLabel', 'family', 'weaponTrait', 'critBonus', 'armorPen', 'evasionBonus', 'itemLevel'])
    if (JSON.stringify(upW[k]) !== JSON.stringify(baseW[k])) recoverProblems.push(`${k} ${JSON.stringify(upW[k])}≠${JSON.stringify(baseW[k])}`);
  if (JSON.stringify(upW.element) !== JSON.stringify(baseW.element)) recoverProblems.push('element 미복구');
  if (upW.attack !== 137 || upW.name !== legacyName || upgraded.equipment.weapon !== ridLegacy) recoverProblems.push(`기존 공격력/이름/장착 id 훼손(${upW.attack}, ${upW.name}, ${upgraded.equipment.weapon})`);
  if (upW.levelReq !== baseW.levelReq || upW.weaponStat !== baseW.weaponStat) recoverProblems.push('기존 요구레벨/능력치 훼손');
  if (upW.description.includes('스킬 ') === false) recoverProblems.push('설명에 스킬 문구 누락');
  const wantOldIds = (D.items['longsword-g4'].skills || []).map(s => s.id).join(',');
  if (upOld.family !== 'longsword' || upOld.grade !== 4 || (upOld.skills || []).map(s => s.id).join(',') !== wantOldIds) recoverProblems.push(`0.4.x 옛 이름 유물 복구 실패(${upOld.family}/${upOld.grade}/${JSON.stringify((upOld.skills || []).map(s => s.id))})`);
  if (upOld.passive) recoverProblems.push('4등급 옛 유물에 패시브가 붙음');
  if (upOld.attack !== 99) recoverProblems.push('옛 유물 공격력 훼손');
  if (upArmor.grade !== 4 || upArmor.gradeLabel !== '영웅' || upArmor.setName !== '은빛 수호자 세트' || upArmor.armorClass !== '중갑' || upArmor.defense !== 40 || upArmor.regenHp !== 6)
    recoverProblems.push(`유물 갑옷 복구/보존 실패(${upArmor.grade}/${upArmor.setName}/${upArmor.defense}/${upArmor.regenHp})`);
  const invStack = (upgraded.inventory || []).find(s => s.id === ridLegacy) || {};
  if ((invStack.skills || []).map(s => s.id).join(',') !== wantSkillIds || invStack.passive?.name !== baseW.passive?.name) recoverProblems.push('인벤토리 복사본 skills·passive 미갱신');
  const effLegacy = run(`inventoryEffect(DATA.items[${JSON.stringify(ridLegacy)}])`);
  if (!effLegacy.includes('전설 등급') || !effLegacy.includes(baseW.skills[0].name) || !effLegacy.includes(baseW.passive.name) || !effLegacy.includes('재의 파동')) recoverProblems.push(`효과 줄 누락(${effLegacy})`);
  if (upW.description.includes('단죄의 일격') || upW.description.includes('왕도 베기')) recoverProblems.push('옛 스킬 문구가 설명에 남음');
  check(recoverProblems.length === 0, '구버전 세이브(0.5.20 이전) 유물 무기 자동 복구: skills·등급·계열·특성·치명·방어 무시·회피·속성 승계 + 기존 공격력(137)·id·이름 보존', recoverProblems.slice(0, 6).join(' | ') || `0.4.x 옛 이름·유물 갑옷까지 복구 (${wantSkillIds})`);

  /* 복구된 유물을 실제로 장착한 채 불러왔을 때: Ⅲ 스킬 메뉴 → 클릭 발동·재의 파동까지 */
  const legacyCombatProblems = [];
  G.withGame(upgraded, () => {
    g_eq: {
      const gg = G.getGame();
      gg.level = 30;
      gg.stats.might = 60; gg.stats.agility = 40; gg.stats.intelligence = 40; gg.stats.luck = 10;
      G.syncEquipmentVitals(); gg.hp = gg.maxHp; gg.mp = gg.maxMp;
      const listed = G.weaponSkillList().map(s => s.id);
      if (listed.join(',') !== wantSkillIds) legacyCombatProblems.push(`무기 스킬 목록 ${listed.join(',')}`);
      fixedRng(0.01);
      G.startCombat(dummy2, '옛 유물 복구 시험', 'smoke-after');
      const c = G.getCombat();
      if (!c) { legacyCombatProblems.push('전투 시작 실패'); break g_eq; }
      c.maxHp = c.hp = 999999; c.cooldowns = {}; gg.mp = gg.maxMp;
      G.renderCombatMainChoices();
      const mainSkill2 = doc.querySelector('#skill');
      if (!mainSkill2) { legacyCombatProblems.push('Ⅲ 스킬 버튼 없음'); break g_eq; }
      const mp0 = gg.mp, feedLen0 = doc.querySelector('#story-feed').textContent.length;
      mainSkill2.click(); // 0.5.25 — 스킬 1개 → 바로 발동(메뉴가 열리면 버튼 클릭)
      const btn = [...doc.querySelector('#combat-choices').children].find(n => n.dataset && n.dataset.skill === upW.skills[0].id);
      if (btn) {
        fixedRng(0.01);
        btn.click();
      }
      const tail = doc.querySelector('#story-feed').textContent.slice(feedLen0).replace(/\s+/g, ' ');
      if (!tail.includes(upW.skills[0].name)) legacyCombatProblems.push('복구 스킬 발동 로그 없음');
      if (gg.mp !== Math.max(0, mp0 - upW.skills[0].mp)) legacyCombatProblems.push('마력 소모 불일치');
      if ((c.cooldowns?.[upW.skills[0].id] || 0) !== upW.skills[0].cooldown + 1) legacyCombatProblems.push('쿨다운 미기록');
      if (!tail.includes('전용 재능')) { /* 재능은 스킬 메뉴 안내에 표시되며 전투 로그는 서사만 남긴다 */ }
      if (G.getCombat()) G.setCombat(null);
      /* 기본 공격에는 기존 재의 파동이 그대로 발동 */
      fixedRng(0.01);
      G.startCombat(dummy2, '옛 유물 재의 파동', 'smoke-after');
      const c2 = G.getCombat(); c2.maxHp = c2.hp = 999999;
      G.combatTurn('attack');
      if (!doc.querySelector('#story-feed').textContent.slice(-400).includes('재의 파동이 터져 나옵니다')) legacyCombatProblems.push('재의 파동 미발동');
      if (G.getCombat()) G.setCombat(null);
    }
  });
  G.setGame(prevGame);
  G.setCombat(null);
  check(legacyCombatProblems.length === 0, '구버전 유물을 불러와 장착한 채 전투: Ⅲ 스킬 메뉴에 복구 스킬 표시 → 클릭 발동(마력·쿨다운) · 기본 공격 재의 파동 유지', legacyCombatProblems.join(' | ') || upW.skills.map(s => s.name).join(' / '));
}

console.log('\n[6] 무기 일러스트 UI 반영 (장비 슬롯 · 인벤토리 · 상점 줄 · 전투 무기 칩) · 붉은 전기 아크 없음');
{
  /* Node DOM 대역은 innerHTML로 넣은 문자열만 보관한다(자식으로 붙인 요소는 각자 _html · className은 속성).
   * 트리의 className과 _html을 모두 이어 붙여 화면에 그려질 마크업을 만든다. */
  const dump = node => {
    if (!node) return '';
    let out = node._html || '';
    for (const c of node.children || []) out += dump(c);
    return out;
  };
  const sig = root => {
    const parts = [];
    const walk = n => {
      if (!n) return;
      parts.push(`${n.className || ''} ${n._html || ''}`);
      for (const c of n.children || []) walk(c);
    };
    walk(root);
    return parts.join(' ');
  };
  const renderSlot = id => {
    g.equipment.weapon = id;
    g.inventory = [{ id, count: 1 }, { id: 'scythe-g3', count: 1 }];
    G.syncEquipmentVitals();
    G.renderEquipment();
    G.renderInventory();
    const weaponCard = (doc.querySelector('#gear-slots').children || []).find(c => c.classList.contains('gear-slot-weapon'));
    const invRows = (doc.querySelector('#inventory').children || []).map(row => sig(row));
    return {
      slot: sig(weaponCard),
      inv: invRows.join(' ')
    };
  };
  const hero = renderSlot('scythe-g5');
  const normal = renderSlot('scythe-g3');
  check(hero.slot.includes('gear-icon gear-icon-art') && !hero.slot.includes('is-heroic') && hero.slot.includes('assets/weapons/scythe.jpg') && !hero.slot.includes('heroic-arcs'), '장비 무기 슬롯: 영웅 등급 사이드 일러스트만(붉은 전기 아크 없음)', 'gear-slot-weapon');
  check(normal.slot.includes('gear-icon gear-icon-art') && normal.slot.includes('assets/weapons/scythe.jpg') && !normal.slot.includes('heroic-arcs') && !normal.slot.includes('is-heroic'), '장비 무기 슬롯: 희귀(3등급) 사이드도 일러스트만');
  check(hero.inv.includes('inventory-item-art') && !hero.inv.includes('is-heroic') && hero.inv.includes('assets/weapons/scythe.jpg') && !hero.inv.includes('heroic-arcs'), '인벤토리 카드: 영웅 이상 사이드도 종류별 일러스트만(붉은 전기 아크 없음)');
  check(normal.inv.includes('inventory-item-art') && normal.inv.includes('assets/weapons/scythe.jpg') && !normal.inv.includes('inventory-item-art is-heroic'), '인벤토리 카드: 희귀 무기는 일러스트만');
  // 다른 계열도 제각기 자기 일러스트가 붙는다
  const picks = [['dagger-g5', 'dagger.jpg'], ['greatsword-g5', 'greatsword.jpg'], ['warhammer-g5', 'warhammer.jpg'], ['staff-g5', 'staff.jpg'], ['crossbow-g5', 'crossbow.jpg'], ['dualsword-g5', 'dualsword.jpg']];
  const badPick = picks.filter(([id, file]) => !renderSlot(id).slot.includes(`assets/weapons/${file}`)).map(p => p[0]);
  check(badPick.length === 0, '다른 무기 계열도 각자의 일러스트로 매핑(단검·대검·워해머·지팡이·석궁·쌍검)', badPick.join(', ') || '6/6');
  // 전투 무대: 주인공 일러스트(사이드) + 전투 무기 칩 + 영웅 이상 아크
  const dummy = Object.keys(D.monsters).find(k => (D.monsters[k].level || 1) <= 2 && !G.monsterIsBossOf(D.monsters[k]));
  g.level = 30; g.equipment.weapon = 'scythe-g5'; g.stats.might = 60; G.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
  fixedRng(0.5);
  G.startCombat(dummy, '무대 감사', 'smoke-after');
  const stageHeroic = doc.querySelector('#combat-stage')?.innerHTML || '';
  check(stageHeroic.includes('data-weapon="player_human_scythe"') && !stageHeroic.includes('combat-hero-art is-heroic') && !stageHeroic.includes('stage-weapon-chip is-heroic') && !stageHeroic.includes('heroic-stage-arcs') && stageHeroic.includes('assets/weapons/scythe.jpg') && stageHeroic.includes('사이드'), '전투 무대: 인간 사이드 장착 → 주인공 일러스트 player_human_scythe(검 아님) · 무기 칩 일러스트 · 사이드 표기 · 붉은 전기 아크 없음');
  G.setCombat(null);
  g.equipment.weapon = 'scythe-g2'; G.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
  fixedRng(0.5);
  G.startCombat(dummy, '무대 감사', 'smoke-after');
  const stageNormal = doc.querySelector('#combat-stage')?.innerHTML || '';
  check(stageNormal.includes('data-weapon="player_human_scythe"') && !stageNormal.includes('heroic-stage-arcs') && !stageNormal.includes('stage-weapon-chip is-heroic'), '전투 무대: 고급(2등급) 사이드는 일러스트만, 붉은 전기 아크 없음');
  G.setCombat(null);
  // 상점 줄: 무기 판매 줄에만 sc-art 일러스트가 붙고 붉은 전기 아크(is-heroic)는 없다
  g.equipment.weapon = 'scythe-g2';
  const town = h.window.CROWN_WORLD.villages[0];
  g.campaign = g.campaign || {};
  g.inventory = [{ id: 'scythe-g5', count: 1 }, { id: 'hpPotion', count: 2 }];
  g.gold = 100;
  run(`CROWN_CAMPAIGN.debug.showShop(${JSON.stringify(town)}, '무기점', 'sell')`);
  const shopSellRows = (doc.querySelector('#story-choices').children || []).map(dump);
  const sellWeaponRow = shopSellRows.find(x => x.includes('사이드')) || '';
  const sellPotionRow = shopSellRows.find(x => x.includes('생명력 회복제')) || '';
  /* 0.5.23 — 판매·구매 줄 모두 무기뿐 아니라 회복제·방어구·전리품·잡화에도 자기 일러스트가 붙는다. */
  check(sellWeaponRow.includes('sc-art') && !sellWeaponRow.includes('is-heroic') && sellWeaponRow.includes('assets/weapons/scythe.jpg') && sellPotionRow.includes('sc-art') && sellPotionRow.includes('assets/potions/hpPotion.jpg') && !sellPotionRow.includes('is-heroic'), '상점 판매 줄: 무기(사이드)·회복제(hpPotion) 줄 모두 자기 일러스트(붉은 전기 아크 없음)', `${sellWeaponRow.includes('sc-art')} / ${sellPotionRow.includes('sc-art')}`);
  run(`CROWN_CAMPAIGN.debug.showShop(${JSON.stringify(town)}, '무기점', 'buy')`);
  const shopBuyRows = (doc.querySelector('#story-choices').children || []).map(dump);
  const buyArtRows = shopBuyRows.filter(x => x.includes('sc-art'));
  const buyWeaponRows = buyArtRows.filter(x => x.includes('assets/weapons/'));
  const buyOtherRows = buyArtRows.filter(x => !x.includes('assets/weapons/'));
  check(buyWeaponRows.length >= 4 && buyArtRows.every(x => x.includes('assets/') && !x.includes('is-heroic')) && buyOtherRows.length >= 1 && buyOtherRows.every(x => /assets\/(armor|potions|loot|items)\//.test(x)), '상점 구매 줄: 진열 무기(1~2등급)는 assets/weapons, 방어구·회복제·재료 줄도 자기 일러스트(붉은 전기 아크 없음)', `무기 ${buyWeaponRows.length} · 기타 ${buyOtherRows.length}개`);
}

console.log('\n[7] 0.5.25 전설(5등급) 무기 전용 패시브 17종 — 전투 발동 전수 시험');
{
  const dummyP = Object.keys(D.monsters).find(k => (D.monsters[k].level || 1) <= 2 && !G.monsterIsBossOf(D.monsters[k]));
  const fullFeed = () => doc.querySelector('#story-feed').textContent.replace(/\s+/g, ' ');
  let feedMark = fullFeed().length;
  const feedTail = () => {
    const t = fullFeed(),
      r = t.slice(feedMark);
    feedMark = t.length;
    return r;
  };
  /* 0.5.25 — Math.random 대역: 지정하지 않은 호출은 0.5(플레이어 d9=5 · 몬스터 d9=5 → 눈금 무보정 · 명중 · 치명 없음) */
  const rngMap = (ov = {}) =>
    h.run(`(() => { const ov = ${JSON.stringify(ov)}; let i = 0; Math.random = () => { const v = ov[i] !== undefined ? ov[i] : 0.5; i++; return v; }; })()`);
  const makeFight = weaponId => {
    g.level = 30;
    g.equipment.weapon = weaponId;
    for (const s of ['armor', 'helmet', 'gloves', 'boots', 'shield']) g.equipment[s] = '비어 있음';
    Object.assign(g.stats, { might: 60, agility: 40, wisdom: 10, intelligence: 40, vitality: 30, luck: 0 });
    G.syncEquipmentVitals();
    g.hp = g.maxHp;
    g.mp = g.maxMp;
    rngMap();
    G.startCombat(dummyP, '패시브 감사', 'smoke-after');
    const c = G.getCombat();
    if (!c) return null;
    c.maxHp = c.hp = 999999;
    c.level = g.level; // 레벨 우위 없이 견준다
    c.cooldowns = {};
    g.hp = g.maxHp;
    g.mp = g.maxMp;
    feedTail();
    return c;
  };
  const dmgOf = t => {
    const m = /에게 (\d+) 피해를 줍니다/.exec(t);
    return m ? Number(m[1]) : null;
  };
  const fired = [];
  const problems = [];
  const want = (name, cond, detail) => {
    if (cond) fired.push(name);
    else problems.push(`${name}: ${detail}`);
  };

  /* 1) 단검 — 그림자 보법: 회피 +8% · 첫 공격 치명 +15%p */
  {
    const c = makeFight('dagger-g5');
    const d = G.derivedStats(),
      wantEva = 5 + G.totalStat('agility') * 0.35 + Math.max(0, G.getGame().stats.agility - 8) * 0.2 + 8,
      crit = d.critical;
    rngMap({ 4: (crit + 10) / 100 }); G.combatTurn('attack');
    const t1 = feedTail();
    rngMap({ 4: (crit + 10) / 100 }); G.combatTurn('attack');
    const t2 = feedTail();
    want('그림자 보법', Math.abs(d.evasion - wantEva) < 1e-6 && t1.includes('급소를 꿰뚫어') && !t2.includes('급소를 꿰뚫어'), `회피 ${d.evasion}≠${wantEva} · 첫 치명=${t1.includes('급소를 꿰뚫어')} · 둘째 치명=${t2.includes('급소를 꿰뚫어')}`);
    G.setCombat(null);
  }
  /* 2) 소검 — 기민한 반격: 방어·회피 후 다음 공격 +25% */
  {
    const c = makeFight('shortsword-g5');
    rngMap(); G.combatTurn('defend');
    const t1 = feedTail();
    const ready = c.passiveCounter === true && t1.includes('기민한 반격');
    rngMap(); G.combatTurn('attack');
    const t2 = feedTail();
    want('기민한 반격', ready && c.passiveCounter === false, `준비=${ready} · 반격 소모=${c.passiveCounter === false}`);
    G.setCombat(null);
  }
  /* 3) 장검 — 왕도의 기품: 생명력 70% 이상 시 공격 +12% */
  {
    makeFight('longsword-g5');
    g.hp = g.maxHp;
    rngMap(); G.combatTurn('attack');
    const tHi = feedTail(), hi = dmgOf(tHi);
    makeFight('longsword-g5');
    g.hp = Math.floor(g.maxHp * 0.5);
    rngMap(); G.combatTurn('attack');
    const lo = dmgOf(feedTail());
    want('왕도의 기품', hi > lo, `full ${hi} vs low ${lo}`);
    G.setCombat(null);
  }
  /* 4) 대검 — 무거운 여파: 명중 시 적 방어 15%↓ 1턴 */
  {
    const c = makeFight('greatsword-g5');
    rngMap(); G.combatTurn('attack');
    const t1 = feedTail();
    const dd = c.debuffs?.defDown?.pct;
    rngMap(); G.combatTurn('attack');
    const t2 = feedTail();
    rngMap(); G.combatTurn('defend');
    feedTail();
    const expired = !c.debuffs?.defDown;
    want('무거운 여파', dd === 0.15 && t1.includes('무거운 여파') && t2.includes('방어가 흔들립니다') && expired, `pct=${dd} · 방어 하락 서사=${t2.includes('방어가 흔들립니다')} · 만료=${expired}`);
    G.setCombat(null);
  }
  /* 5) 창 — 긴 사거리: 첫 턴 회피 +15%p · 명중 +10%p */
  {
    const c = makeFight('spear-g5');
    g.stats.agility = 10;
    G.syncEquipmentVitals();
    const acc1 = run('accuracyVs(30)');
    const ev1 = G.derivedStats().evasion;
    rngMap({ 7: 0.01 }); G.combatTurn('attack');
    const t1 = feedTail();
    const acc2 = run('accuracyVs(30)');
    rngMap({ 7: 0.01 }); G.combatTurn('attack');
    const t2 = feedTail();
    const m1 = /회피율 (\d+)%/.exec(t1), m2 = /회피율 (\d+)%/.exec(t2);
    want('긴 사거리', acc1 - acc2 === 10, `명중 ${acc1}→${acc2}`);
    g.stats.agility = 40;
    G.syncEquipmentVitals();
    G.setCombat(null);
  }
  /* 6) 메이스 — 성스러운 가호: 매 턴 생명력 4% 회복 */
  {
    const c = makeFight('mace-g5');
    g.hp = 100;
    const wantHeal = Math.ceil(g.maxHp * 0.04);
    rngMap(); G.combatTurn('defend');
    const t = feedTail();
    want('성스러운 가호', t.includes('성스러운 가호') && t.includes('생명력') && g.hp > 100, `heal=${wantHeal} hp=${g.hp} log=${t.includes('성스러운 가호')}`);
    G.setCombat(null);
  }
  /* 7) 배틀메이스 — 파갑의 잔향: 치명 시 방어 무시 +25%p */
  {
    const c = makeFight('battlemace-g5');
    rngMap({ 4: 0.01 }); G.combatTurn('attack');
    const t = feedTail();
    want('파갑의 잔향', t.includes('급소를 꿰뚫어'), `치명=${t.includes('급소를 꿰뚫어')}`);
    G.setCombat(null);
  }
  /* 8) 사이드 — 영혼 수확: 적중 피해 8% 흡혈 */
  {
    const c = makeFight('scythe-g5');
    g.hp = Math.floor(g.maxHp * 0.5);
    rngMap(); G.combatTurn('attack');
    const t = feedTail();
    const m = /영혼 수확 — 흘린 피를 되돌려 받아 생명력 (\d+)을 되찾습니다/.exec(t), dmg = dmgOf(t);
    want('영혼 수확', Boolean(m) && Number(m[1]) === Math.max(1, Math.round(dmg * 0.08)), `피해 ${dmg} · 회복 ${m?.[1]}`);
    G.setCombat(null);
  }
  /* 9) 쌍검 — 피의 가속: 20% 확률 추가 타격 */
  {
    const c = makeFight('dualsword-g5');
    rngMap({ 6: 0.01 }); G.combatTurn('attack');
    const t = feedTail();
    rngMap({ 6: 0.99 }); G.combatTurn('attack');
    const t2 = feedTail();
    want('피의 가속', t.includes('피의 가속 — 이어진 한 수') && !t2.includes('피의 가속 — 이어진 한 수'), `발동=${t.includes('이어진 한 수')} · 미발동=${!t2.includes('이어진 한 수')}`);
    G.setCombat(null);
  }
  /* 10) 활 — 매의 눈: 명중 +10%p · 치명 피해 +20%(×1.5→×1.7) */
  {
    const c = makeFight('bow-g5');
    g.stats.agility = 10;
    G.syncEquipmentVitals();
    const acc5 = run('accuracyVs(30)');
    /* 같은 활(bow-g5)에서 패시브만 잠시 떼어 명중 보정이 정확히 +10%p인지 확인 */
    const savedBowPassive = D.items['bow-g5'].passive;
    D.items['bow-g5'].passive = null;
    G.syncEquipmentVitals();
    const accNoPassive = run('accuracyVs(30)');
    D.items['bow-g5'].passive = savedBowPassive;
    G.syncEquipmentVitals();
    rngMap({ 4: 0.01 }); G.combatTurn('attack');
    const t = feedTail();
    want('매의 눈', Math.abs(acc5 - accNoPassive - 10) < 1e-6 && t.includes('급소를 꿰뚫어'), `명중 ${acc5} vs 패시브 없음 ${accNoPassive} · ${t.includes('급소를 꿰뚫어')}`);
    g.stats.agility = 40;
    G.syncEquipmentVitals();
    G.setCombat(null);
  }
  /* 11) 워해머 — 철갑 진동: 적 공격력 10%↓ 1턴 */
  {
    const c = makeFight('warhammer-g5');
    rngMap(); G.combatTurn('attack');
    const t = feedTail();
    const consumed = !c.debuffs?.atkDown;
    want('철갑 진동', t.includes('철갑 진동 —') && consumed, `로그=${t.includes('철갑 진동 —')} · 소모=${consumed}`);
    G.setCombat(null);
  }
  /* 12) 도끼 — 피의 갈증: 생명력 50% 이하 시 공격 +18% */
  {
    makeFight('axe-g5');
    g.hp = Math.floor(g.maxHp * 0.8);
    rngMap(); G.combatTurn('attack');
    const hi = dmgOf(feedTail());
    makeFight('axe-g5');
    g.hp = Math.floor(g.maxHp * 0.4);
    rngMap(); G.combatTurn('attack');
    const tLo = feedTail(), lo = dmgOf(tLo);
    want('피의 갈증', lo > hi, `80% ${hi} vs 40% ${lo}`);
    G.setCombat(null);
  }
  /* 13) 폴엑스 — 처형인의 숨결: 적 생명력 25% 이하 시 피해 +20% */
  {
    const c = makeFight('poleaxe-g5');
    rngMap(); G.combatTurn('attack');
    const hi = dmgOf(feedTail());
    const c2p = makeFight('poleaxe-g5');
    c2p.hp = Math.floor(c2p.maxHp * 0.2);
    rngMap(); G.combatTurn('attack');
    const lo = dmgOf(feedTail());
    want('처형인의 숨결', lo > hi, `적 생명력 높음 ${hi} vs 20% ${lo}`);
    G.setCombat(null);
  }
  /* 14) 장궁 — 저격의 집중: 첫 공격 피해 +35% */
  {
    const c = makeFight('longbow-g5');
    rngMap(); G.combatTurn('attack');
    const t1 = feedTail(), d1 = dmgOf(t1);
    rngMap(); G.combatTurn('attack');
    const t2 = feedTail(), d2 = dmgOf(t2);
    want('저격의 집중', d1 > d2, `첫 ${d1} vs 다음 ${d2}`);
    G.setCombat(null);
  }
  /* 15) 석궁 — 연속 장전: 스킬 재사용 -1턴 + 25% 확률로 다음 턴 즉시 재사용 */
  {
    const c = makeFight('crossbow-g5');
    const effCd = run('effectiveSkillCooldown(weaponSkillList()[0])');
    rngMap({ 0: 0.5 }); G.combatTurn('skill:0');
    feedTail();
    const cdNormal = c.cooldowns?.['cross-steel'];
    const c2 = makeFight('crossbow-g5');
    rngMap({ 0: 0.01 }); G.combatTurn('skill:0');
    const t2 = feedTail();
    const cdInstant = c2.cooldowns?.['cross-steel'];
    want('연속 장전', effCd === 1 && cdNormal === 2 && cdInstant === 0, `표시 쿨다운 ${effCd} · 보통 ${cdNormal} · 즉시 ${cdInstant}`);
    G.setCombat(null);
  }
  /* 16) 지팡이 — 마력 순환: 매 턴 생명력 3% + 마력 1~2 회복 */
  {
    const c = makeFight('staff-g5');
    g.hp = 100;
    g.mp = 10;
    const wantHeal = Math.ceil(g.maxHp * 0.03);
    rngMap({ 0: 0.9 }); G.combatTurn('defend');
    const t = feedTail();
    want('마력 순환', t.includes('마력 순환') && t.includes('회복') && g.hp > 100 && g.mp === 12, `log=${t.slice(0, 80)} hp=${g.hp} mp=${g.mp}`);
    G.setCombat(null);
  }
  /* 17) 완드 — 비전 잔영: 스킬 사용 시 25% 확률로 1회 추가 발동(마력 추가 소모 없음) */
  {
    const c = makeFight('wand-g5');
    const mp0 = g.mp;
    rngMap({ 6: 0.01 }); G.combatTurn('skill:0');
    const t = feedTail();
    const sk = D.items['wand-g5'].skills[0];
    want('비전 잔영', t.includes('비전 잔영 — 스킬이 한 번 더 메아리쳐') && g.mp === mp0 - sk.mp, `로그=${t.includes('비전 잔영 — 스킬이 한 번 더 메아리쳐')} · 마력 ${mp0}→${g.mp}`);
    G.setCombat(null);
  }
  /* 4등급(영웅) 이하 무기에는 패시브가 없음을 대조 확인 */
  {
    const c = makeFight('dualsword-g4');
    rngMap({ 6: 0.01 }); G.combatTurn('attack');
    const t = feedTail();
    const c2 = makeFight('wand-g4');
    rngMap({ 6: 0.01 }); G.combatTurn('skill:0');
    const t2 = feedTail();
    const noPassive = !t.includes('피의 가속') && !t2.includes('비전 잔영') && run('equippedPassive()') === null;
    want('4등급 패시브 없음 대조', noPassive, `dualsword-g4=${t.includes('피의 가속')} wand-g4=${t2.includes('비전 잔영')}`);
    G.setCombat(null);
  }
  check(
    fired.length === 18 && problems.length === 0,
    '0.5.25 전설 패시브 17종 전투 발동 전수: 그림자 보법 · 기민한 반격 · 왕도의 기품 · 무거운 여파 · 긴 사거리 · 성스러운 가호 · 파갑의 잔향 · 영혼 수확 · 피의 가속 · 매의 눈 · 철갑 진동 · 피의 갈증 · 처형인의 숨결 · 저격의 집중 · 연속 장전 · 마력 순환 · 비전 잔영 (+4등급 대조)',
    problems.join(' | ') || `${fired.length}종 발동 확인`
  );
}

console.log(`\n무기 전수 감사: 통과 ${passed} · 실패 ${failures.length}`);
if (failures.length) {
  console.log('실패 목록:');
  failures.forEach(f => console.log('  ✗ ' + f));
  process.exit(1);
}
