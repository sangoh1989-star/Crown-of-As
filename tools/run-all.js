#!/usr/bin/env node
/* 모든 자동 점검을 차례로 실행한다: 정적 점검 → 데이터 감사 → 무기 감사 → 아이템 일러스트 감사 → 시나리오 스모크 → 전투·보스·길목 밸런스 → 무기 균형 → 봉인 원정.
 * 사용: node tools/run-all.js  (또는 npm test) */
'use strict';
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const steps = [
  ['정적 점검', ['tools/check-static.js']],
  ['데이터 감사', ['tools/audit-data.js']],
  ['무기 감사', ['tools/audit-weapons.js']],
  ['아이템 일러스트 감사', ['tools/audit-item-art.js']],
  ['시나리오 스모크', ['tools/smoke-scenario.js']],
  ['전투 밸런스', ['tools/simulate-combat.js', '--check']],
  ['보스 밸런스', ['tools/simulate-boss.js', '--check']],
  ['길목 밸런스', ['tools/simulate-field.js', '--check']],
  ['무기 균형', ['tools/simulate-weapons.js', '--check', '--fights', '200']],
  ['무기 균형 · 둘째 갈래', ['tools/simulate-weapons.js', '--check', '--fights', '200', '--line', 'b']],
  ['다섯 봉인 원정', ['tools/simulate-seals.js', '--check', '--runs', '2']]
];

const root = path.resolve(__dirname, '..');
let failed = 0;
for (const [label, args] of steps) {
  console.log(`\n===== ${label} (${args.join(' ')}) =====`);
  const res = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  if (res.status !== 0) {
    failed++;
    console.log(`✗ ${label} 실패 (exit ${res.status})`);
  } else console.log(`✓ ${label} 통과`);
}
console.log(failed ? `\n전체 점검 실패 ${failed}단계` : '\n전체 점검 통과');
process.exit(failed ? 1 : 0);
