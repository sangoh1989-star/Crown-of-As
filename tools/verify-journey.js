#!/usr/bin/env node
/* 실제 벌이 여정 점검 (0.9.2 신설)
 * 떨어진 것·산 것·세공한 것만으로 24마을을 걷는 verify-0531 --real을 난수열을 바꿔 여러 판 돌리고 평균으로 판단한다.
 * 한 판은 운에 따라 1~24번까지 쓰러져, 한 판으로는 난이도를 가릴 수 없다.
 *   혈통마다 평균 사망 2~12번 · 늘어진 구간은 한 판에 평균 1.5곳까지 · 모든 판이 완주(데드엔드 0)
 * 사용: node tools/verify-journey.js [--race human] [--seeds 4] [--jobs 4] */
'use strict';
const { execFile } = require('child_process'),
  path = require('path');
const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const races = arg('--race', '') ? [arg('--race', '')] : ['human', 'elf', 'dwarf'],
  SEEDS = Number(arg('--seeds', 4)),
  JOBS = Number(arg('--jobs', 4));
const queue = races.flatMap(race => Array.from({ length: SEEDS }, (_, seed) => ({ race, seed }))),
  done = [];
let failed = 0;
function next() {
  const job = queue.shift();
  if (!job) return Promise.resolve();
  return new Promise(resolve =>
    execFile(process.execPath, [path.join(__dirname, 'verify-0531.js'), '--real', '--race', job.race], { env: { ...process.env, JOURNEY: '1', SEED: String(job.seed) }, maxBuffer: 1 << 26 }, (err, out) => {
      const deaths = Number(/사망 (\d+) · 데드엔드/.exec(out)?.[1] ?? NaN),
        slow = Number(/^문제 (\d+)건/m.exec(out)?.[1] || 0),
        ok = !err && Number.isFinite(deaths);
      if (!ok) failed++;
      console.log(`${ok ? '✓' : '✗'} ${job.race} #${job.seed} 사망 ${deaths}번 · 문제 구간 ${slow}곳${ok ? '' : `\n${String(out).slice(-600)}`}`);
      done.push({ ...job, deaths, slow });
      resolve();
    })
  ).then(next);
}
Promise.all(Array.from({ length: JOBS }, next)).then(() => {
  for (const race of races) {
    const list = done.filter(x => x.race === race),
      mean = k => list.reduce((n, x) => n + x[k], 0) / list.length,
      ok = mean('deaths') >= 2 && mean('deaths') <= 12 && mean('slow') <= 1.5;
    if (!ok) failed++;
    console.log(`${ok ? '✓' : '✗'} ${race} 평균 사망 ${mean('deaths').toFixed(1)}번 · 문제 구간 ${mean('slow').toFixed(2)}곳`);
  }
  console.log(failed ? `여정 점검 실패 ${failed}건` : '여정 점검 통과');
  if (failed) process.exit(1);
});
