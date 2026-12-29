#!/usr/bin/env node
/* 0.6.7 — 후반 몬스터 28종의 능력치·배치·그림 파일 이름을 docs/late-monsters.md로 뽑는다. */
'use strict';
const fs = require('fs'),
  path = require('path'),
  { loadGame } = require('./lib/load-game.js'),
  W = loadGame().window.CROWN_WORLD,
  art = path.join(__dirname, '..', 'assets', 'combat');
const label = c => W.BIOME_LABELS?.[c] || c;
const rows = W.LATE_ROSTER.map(([name, , grade, level, cat, biomes, file, fallback]) => {
  const all = Object.values(W.monsters).filter(m => m.name === name).sort((a, b) => a.level - b.level),
    m = all[0],
    places = [...new Set(all.map(x => W.regions.find(r => r.id === x.regionId)?.name))].join(', ');
  return `| ${level}~${all[all.length - 1].level} | ${name} | ${grade} | ${cat} | ${m.hp} / ${m.attack} / ${m.defense} | ${biomes.map(label).join('·')} | ${places} | \`${file}\` | ${fs.existsSync(path.join(art, file)) ? '있음' : `없음 (지금은 \`${fallback}\`)`} |`;
});
fs.writeFileSync(
  path.join(__dirname, '..', 'docs', 'late-monsters.md'),
  `# 후반 몬스터 28종\n\n그림은 960×540 JPG로 \`assets/combat/\`에 아래 파일 이름 그대로 넣으면 바로 쓰인다. 코드는 고치지 않아도 된다.\n\n| 레벨 | 이름 | 등급 | 분류 | 생명/공격/방어 | 사는 지형 | 배치된 길목 | 그림 파일 | 상태 |\n|---|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n`
);
console.log(`${rows.length}종을 docs/late-monsters.md에 적었다`);
