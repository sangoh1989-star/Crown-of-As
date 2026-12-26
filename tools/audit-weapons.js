#!/usr/bin/env node
/* 0.5.20 — 무기 전수 감사.
 * 모든 무기(등급 무기 17계열×5등급 = 85종 + 기존 무기 10종, 보스 유물 '별의 유물' 포함)를 1:1 대조한다:
 *   1) 설명·효과 문구의 스킬 ↔ 무기 skills 데이터 정합 (설명엔 스킬이 있는데 실제 스킬이 없는 무기 0건)
 *   2) 무기 17계열 판별 · 종류별 일러스트(assets/weapons) · 전투 주인공 일러스트(assets/combat/player) 매핑
 *   3) 기본 공격력·관련 능력치(weaponStat)·명중·치명타·방어 무시·회피·마법 위력·추가 옵션 스탯이 derivedStats()에 반영되는지
 *   4) 무기 스킬이 Ⅲ 스킬 목록에 등록되고, 발동 시 위력 배율·마력 소모·쿨다운·방어 무시·치명 보너스·상태이상·회복이 적용되는지
 *   5) 속성 무기의 상태이상 · 별의 유물의 특성/스킬 승계/재의 파동 발동
 *   6) 장비 슬롯·인벤토리·전투 무대에 종류별 일러스트와 (영웅 이상) 붉은 전기 아크가 그려지는지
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
G.setBuild({ race: 'human', nature: 'might' });
G.begin();
doc.querySelector('#enter-world').click();
const g = G.getGame();
g.level = 30;
Object.assign(g.stats, { might: 30, agility: 30, wisdom: 10, intelligence: 30, vitality: 30, luck: 10 });
h.run('v43SetReduceMotion(true)');

const WEAPONS = Object.entries(D.items).filter(([, it]) => it.slot === 'weapon');
const GRADE_WEAPONS = WEAPONS.filter(([id]) => /-g[1-5]$/.test(id));
const LEGACY_WEAPONS = WEAPONS.filter(([id]) => !/-g[1-5]$/.test(id));
const SKILL_WEAPONS = WEAPONS.filter(([, it]) => (it.skills || []).length > 0);

console.log('\n[1] 무기 데이터·설명 문구 정합 (등급 무기 85종 + 기존 무기 10종)');
check(WEAPONS.length === 95 && GRADE_WEAPONS.length === 85 && LEGACY_WEAPONS.length === 10, '무기 95종 = 등급 무기 85종(17계열×5등급) + 기존 무기 10종', `${WEAPONS.length}종 (${GRADE_WEAPONS.length}+${LEGACY_WEAPONS.length})`);
check(SKILL_WEAPONS.length === 34, '무기 스킬 보유 = 영웅(4등급) 17계열 + 전설(5등급) 17계열 = 34종', `${SKILL_WEAPONS.length}종`);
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
    if (it.grade) {
      const n = names.length;
      if (it.grade <= 3 && n !== 0) textProblems.push(`${id}: ${it.grade}등급인데 스킬 ${n}개`);
      if (it.grade === 4 && (n < 1 || n > 2)) textProblems.push(`${id}: 4등급 스킬 ${n}개`);
      if (it.grade === 5 && n !== 2) textProblems.push(`${id}: 5등급 스킬 ${n}개`);
    }
  }
  check(textProblems.length === 0, '설명·효과 문구의 "스킬 …" ↔ skills 데이터 전수 일치(설명만 있고 스킬이 반영 안 되는 무기 0건 · 스킬 있는데 설명 누락 0건)', textProblems.slice(0, 5).join(' | '));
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
  check(badSkills.length === 0 && uniqueSkills.size === 34 && allIds.length >= 51 && allIds.length <= 68, '무기 스킬 정의(마력·쿨다운·위력·명중·상태·방어 무시·회복·치명 보너스) 유효 · 17계열×2 = 34종 스킬 id', badSkills.slice(0, 4).join(' | ') || `${uniqueSkills.size}종 · 무기 34종에 붙음`);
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
  check(famProblems.length === 0 && usedFamilies.size === 17, '무기 95종 전부 17계열(단검·숏소드·롱소드·대검·창·메이스·배틀메이스·사이드·쌍검·활·워해머·도끼·폴엑스·장궁·석궁·지팡이·완드) 중 하나로 판별', famProblems.slice(0, 5).join(' | ') || `${usedFamilies.size}계열`);
  const missingArt = [];
  for (const fam of fams) {
    for (const rel of [`assets/weapons/${fam}.jpg`, `assets/combat/player/${run('HERO_WEAPON_ART_BY_FAMILY')[fam]}`])
      if (!fs.existsSync(path.join(ROOT, rel))) missingArt.push(rel);
  }
  check(fams.size === 17 && missingArt.length === 0, '무기 종류별 아이템 일러스트 17장(assets/weapons) + 전투 주인공 일러스트 17계열 배정 파일 모두 존재', missingArt.join(', ') || `17계열 · weapons ${fs.readdirSync(path.join(ROOT, 'assets/weapons')).length}장`);
  const scythe = run('weaponFamilyOf(DATA.items["scythe-g5"])');
  const scytheArt = run('HERO_WEAPON_ART_BY_FAMILY["scythe"]');
  check(scythe === 'scythe' && scytheArt === 'player_scythe.jpg' && run('WEAPON_STAGE_LABELS["scythe"]') === '사이드', '사이드(낫) → 계열 scythe · 전투 주인공 일러스트 player_scythe.jpg · 표기 "사이드"', `${scythe} → ${scytheArt}`);
  const legacyFam = Object.fromEntries(LEGACY_WEAPONS.map(([id]) => [id, run(`weaponFamilyOf(DATA.items[${JSON.stringify(id)}])`)]));
  const legacyWant = { shortBow: 'bow', ironSword: 'longsword', twinDaggers: 'dualsword', ashStaff: 'staff', pilgrimMace: 'mace', orcAxe: 'axe', starStaff: 'staff', silverBow: 'longbow', elfBow: 'bow', runeHammer: 'warhammer' };
  const legacyBad = Object.entries(legacyWant).filter(([id, fam]) => legacyFam[id] !== fam).map(([id, fam]) => `${id}:${legacyFam[id]}≠${fam}`);
  check(legacyBad.length === 0, '기존 무기 10종 계열 판별(쌍날 비수→쌍검 · 룬 망치→워해머 · 은월 장궁→장궁 등)', legacyBad.join(', ') || '10/10');
  const heroicBad = [];
  for (const [id, it] of WEAPONS) {
    const want = (it.grade || 0) >= 4 || it.gradeLabel === '영웅' || it.gradeLabel === '전설';
    if (Boolean(run(`weaponIsHeroic(DATA.items[${JSON.stringify(id)}])`)) !== want) heroicBad.push(id);
  }
  check(heroicBad.length === 0, '붉은 전기 이펙트 대상 = 영웅(4등급)·전설(5등급) 무기만(일반·고급·희귀 0건)', heroicBad.slice(0, 5).join(', ') || '영웅+ 34종 · 미만 61종');
}

console.log('\n[3] 무기 능력치 → derivedStats() 반영 (전수 95종)');
{
  const statProblems = [];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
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
    const wantAttack = Math.max(1, Math.floor(stat(wStat) / 3) + (it.attack || 2) + (setB.attack || 0));
    if (d.attack !== wantAttack) statProblems.push(`${id}: 공격 ${d.attack}≠${wantAttack}(${wStat})`);
    if (d.attack === base.attack && (it.attack || 2) !== 2) statProblems.push(`${id}: 공격력이 비무장과 같음`);
    const evLevel = run('evasionForLevel(game.level)');
    const wantAcc = clamp(70 + stat('agility') * 0.9 + (it.accuracyBonus || 0) - evLevel, 55, 98);
    if (Math.abs(d.accuracy - wantAcc) > 1e-6) statProblems.push(`${id}: 명중 ${d.accuracy}≠${wantAcc}`);
    if (d.accuracy !== base.accuracy && !(it.accuracyBonus || 0)) statProblems.push(`${id}: 명중 보너스 없는데 명중 변동`);
    const wantCrit = clamp(5 + stat('agility') * 0.25 + stat('luck') * 0.25 + (it.critBonus || 0) + (setB.critical || 0), 1, 75);
    if (Math.abs(d.critical - wantCrit) > 1e-6) statProblems.push(`${id}: 치명 ${d.critical}≠${wantCrit}`);
    const wantEva = clamp(5 + stat('agility') * 0.35 + (it.evasionBonus || 0) + (setB.evasion || 0), 0, 75);
    if (Math.abs(d.evasion - wantEva) > 1e-6) statProblems.push(`${id}: 회피 ${d.evasion}≠${wantEva}`);
    const wantPen = clamp(Math.round((it.armorPen || 0) * 100), 0, 85);
    if (d.armorPen !== wantPen) statProblems.push(`${id}: 방어 무시 ${d.armorPen}≠${wantPen}`);
    const wantMagic = Math.max(0, stat('intelligence') + Math.floor(it.magicPower || 0));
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
      if (!tail.includes(`무기 스킬 ${sk.name} 위력 ×${sk.power}`)) effectProblems.push(`${id}#${i} ${sk.name}: 위력 ×${sk.power} 로그 없음`);
      if (g.mp !== Math.max(0, mp0 - sk.mp)) effectProblems.push(`${id}#${i} ${sk.name}: 마력 ${mp0}→${g.mp} (소모 ${sk.mp})`);
      if ((c.cooldowns?.[sk.id] || 0) !== sk.cooldown + 1) effectProblems.push(`${id}#${i} ${sk.name}: 쿨다운 ${c.cooldowns?.[sk.id]} ≠ ${sk.cooldown + 1}`);
      if (sk.pierce && !tail.includes(`스킬 방어 무시 ${Math.round(sk.pierce * 100)}%`)) effectProblems.push(`${id}#${i} ${sk.name}: 방어 무시 ${Math.round(sk.pierce * 100)}% 로그 없음`);
      if (sk.status && c.status?.key !== sk.status) effectProblems.push(`${id}#${i} ${sk.name}: 상태 ${sk.status} 미적용(${c.status?.key})`);
      if (sk.heal && !(g.hp > hp0 && tail.includes('회복'))) effectProblems.push(`${id}#${i} ${sk.name}: 회복 ${hp0}→${g.hp}`);
      // 치명 보너스: 기본 치명타율과 보너스 사이의 난수에서만 치명타가 나와야 한다
      if (sk.critBonus) {
        const baseCrit = G.derivedStats().critical;
        const mid = (baseCrit + sk.critBonus / 2) / 100;
        fixedRng(Number(mid.toFixed(4)));
        startDummy(id);
        g.mp = g.maxMp; g.hp = g.maxHp;
        let len0 = doc.querySelector('#story-feed').textContent.length;
        G.combatTurn(`skill:${i}`);
        const hitMid = doc.querySelector('#story-feed').textContent.slice(len0).includes('치명타 ×1.5');
        const over = Math.min(0.999, (baseCrit + sk.critBonus + 3) / 100);
        fixedRng(Number(over.toFixed(4)));
        startDummy(id);
        g.mp = g.maxMp; g.hp = g.maxHp;
        len0 = doc.querySelector('#story-feed').textContent.length;
        G.combatTurn(`skill:${i}`);
        const hitOver = doc.querySelector('#story-feed').textContent.slice(len0).includes('치명타 ×1.5');
        if (!(hitMid && !hitOver)) critProblems.push(`${id}#${i} ${sk.name}: 기본 ${baseCrit.toFixed(1)}% + 보너스 ${sk.critBonus}% (중간값 치명=${hitMid} · 초과값 치명=${hitOver})`);
      }
    }
    if (G.getCombat()) G.setCombat(null);
  }
  check(listProblems.length === 0, '스킬 보유 34종: weaponSkillList() = 무기 skills · Ⅲ 스킬 메뉴에 모든 무기 스킬 등록(마법 무기는 주문과 함께)', listProblems.slice(0, 5).join(' | ') || `34종 · ${skillCount}스킬`);
  check(effectProblems.length === 0, `무기 스킬 ${skillCount}개 전수 발동: 위력 배율 · 마력 소모 · 쿨다운 · 방어 무시 · 상태이상 · 생명력 회복 로그/수치 일치`, effectProblems.slice(0, 6).join(' | ') || `${skillCount}개 통과`);
  check(critProblems.length === 0, '치명 보너스 스킬(단죄의 일격·왕도 베기·광전의 난무·처형 베기): 치명타 확률에 보너스가 실제로 더해짐', critProblems.join(' | ') || '4개 통과');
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
  check(elemWeapons.length === 11 && elemBad.length === 0, '속성 무기 11종: 기본 공격에 화상·감전·둔화 상태이상 적용', elemBad.slice(0, 4).join(' | ') || `${elemWeapons.length}종`);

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
    for (const k of ['weaponTrait', 'critBonus', 'armorPen', 'evasionBonus', 'accuracyBonus', 'weaponStat', 'gradeLabel', 'grade'])
      if (JSON.stringify(relic[k]) !== JSON.stringify(base[k])) relicBad.push(`${name}: ${k} ${JSON.stringify(relic[k])}≠${JSON.stringify(base[k])}`);
    if (Boolean(relic.element) !== Boolean(base.element)) relicBad.push(`${name}: 속성 미승계`);
    if (!relic.specialSkill || relic.specialSkill.name !== '재의 파동') relicBad.push(`${name}: 재의 파동 없음`);
    const eff = run(`inventoryEffect(DATA.items[${JSON.stringify(addedId)}])`);
    if (!eff.includes('재의 파동') || (base.skills || []).some(s => !eff.includes(s.name))) relicBad.push(`${name}: 효과 줄 누락 (${eff})`);
    if (!run(`weaponIsHeroic(DATA.items[${JSON.stringify(addedId)}])`)) relicBad.push(`${name}: 영웅+ 이펙트 대상 아님`);
  }
  check(relics === 9 && relicBad.length === 0, '별의 유물 무기 9계열: 원본의 등급·계열·특성·치명·방어 무시·회피·속성·무기 스킬을 승계 + 재의 파동', relicBad.slice(0, 6).join(' | ') || '9계열 통과');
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
    check(listed.length === (D.items[rid].skills || []).length && tail.includes('재의 파동 발동'), '별의 유물 무기: Ⅲ 스킬 목록에 승계 스킬 등록 · 기본 공격 시 재의 파동 발동', `${listed.join(', ')}`);
    G.setCombat(null);
  } else check(false, '별의 유물 무기 전투 시험', '유물 무기를 찾지 못함');
}

console.log('\n[6] 무기 일러스트 UI 반영 (장비 슬롯 · 인벤토리 · 상점 줄 · 전투 무기 칩) · 영웅 이상 붉은 전기 아크');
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
  check(hero.slot.includes('gear-icon gear-icon-art is-heroic') && hero.slot.includes('assets/weapons/scythe.jpg') && hero.slot.includes('heroic-arcs'), '장비 무기 슬롯: 사이드 일러스트 + 영웅 등급 붉은 전기 아크', 'gear-slot-weapon');
  check(normal.slot.includes('gear-icon gear-icon-art') && normal.slot.includes('assets/weapons/scythe.jpg') && !normal.slot.includes('heroic-arcs') && !normal.slot.includes('is-heroic'), '장비 무기 슬롯: 희귀(3등급) 사이드는 일러스트만(전기 아크 없음)');
  check(hero.inv.includes('inventory-weapon-art is-heroic') && hero.inv.includes('assets/weapons/scythe.jpg') && hero.inv.includes('heroic-arcs'), '인벤토리 카드: 무기 종류별 일러스트 + 영웅 이상 붉은 전기 아크');
  check(normal.inv.includes('inventory-weapon-art') && normal.inv.includes('assets/weapons/scythe.jpg') && !normal.inv.includes('inventory-weapon-art is-heroic'), '인벤토리 카드: 희귀 무기는 일러스트만');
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
  check(stageHeroic.includes('data-weapon="player_scythe"') && stageHeroic.includes('combat-hero-art is-heroic') && stageHeroic.includes('stage-weapon-chip is-heroic') && stageHeroic.includes('assets/weapons/scythe.jpg') && stageHeroic.includes('사이드'), '전투 무대: 사이드 장착 → 주인공 일러스트 player_scythe(검 아님) · 무기 칩 일러스트 · 사이드 표기 · 영웅 이상 붉은 전기 아크');
  G.setCombat(null);
  g.equipment.weapon = 'scythe-g2'; G.syncEquipmentVitals(); g.hp = g.maxHp; g.mp = g.maxMp;
  fixedRng(0.5);
  G.startCombat(dummy, '무대 감사', 'smoke-after');
  const stageNormal = doc.querySelector('#combat-stage')?.innerHTML || '';
  check(stageNormal.includes('data-weapon="player_scythe"') && !stageNormal.includes('heroic-stage-arcs') && !stageNormal.includes('stage-weapon-chip is-heroic'), '전투 무대: 고급(2등급) 사이드는 일러스트만, 붉은 전기 아크 없음');
  G.setCombat(null);
  // 상점 줄: 무기 판매 줄에만 sc-art 일러스트가 붙고 영웅 이상은 is-heroic
  g.equipment.weapon = 'scythe-g2';
  const town = h.window.CROWN_WORLD.villages[0];
  g.campaign = g.campaign || {};
  g.inventory = [{ id: 'scythe-g5', count: 1 }, { id: 'hpPotion', count: 2 }];
  g.gold = 100;
  run(`CROWN_CAMPAIGN.debug.showShop(${JSON.stringify(town)}, '무기점', 'sell')`);
  const shopSellRows = (doc.querySelector('#story-choices').children || []).map(dump);
  const sellWeaponRow = shopSellRows.find(x => x.includes('사이드')) || '';
  const sellPotionRow = shopSellRows.find(x => x.includes('마력 회복제')) || '';
  check(sellWeaponRow.includes('sc-art is-heroic') && sellWeaponRow.includes('assets/weapons/scythe.jpg') && !sellPotionRow.includes('sc-art'), '상점 판매 줄: 무기(사이드) 줄에 일러스트 + 영웅 이상 붉은 전기 아크, 잡화 줄에는 없음', `${sellWeaponRow.includes('sc-art is-heroic')} / ${sellPotionRow.includes('sc-art')}`);
  run(`CROWN_CAMPAIGN.debug.showShop(${JSON.stringify(town)}, '무기점', 'buy')`);
  const shopBuyRows = (doc.querySelector('#story-choices').children || []).map(dump);
  const buyWeaponRows = shopBuyRows.filter(x => x.includes('sc-art'));
  check(buyWeaponRows.length >= 4 && buyWeaponRows.every(x => x.includes('assets/weapons/') && !x.includes('sc-art is-heroic')), '상점 구매 줄: 진열 무기(1~2등급)마다 일러스트(전기 아크 없음)', `${buyWeaponRows.length}개`);
}

console.log(`\n무기 전수 감사: 통과 ${passed} · 실패 ${failures.length}`);
if (failures.length) {
  console.log('실패 목록:');
  failures.forEach(f => console.log('  ✗ ' + f));
  process.exit(1);
}
