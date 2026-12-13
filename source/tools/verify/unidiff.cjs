// Which uniforms differ between two visits recorded with the "unilog" option, step by step.
// usage: node unidiff.cjs <tagA> <tagB>     (reads $OUT/<tag>.json, default ./out)
// For each step whose uniform hash differs it prints the uniform names whose value hash or call count differ.
// A name differs in value when the same calls carried different numbers; in count when one visit set it more often.
const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || path.join(__dirname, 'out');
const load = (t) => JSON.parse(fs.readFileSync(path.join(OUT, t + '.json'), 'utf8'));
const [a, b] = process.argv.slice(2).map(load);
let any = 0;
for (let i = 0; i < Math.min(a.steps.length, b.steps.length); i++) {
  const x = a.steps[i].gl, y = b.steps[i].gl;
  if (x.uh === y.uh) continue;
  if (!Object.keys(x.un || {}).length || !Object.keys(y.un || {}).length) { console.log('no per-uniform record: run both visits with "unilog"'); process.exit(2) }
  const names = [...new Set([...Object.keys(x.un), ...Object.keys(y.un)])].sort();
  const val = names.filter((n) => x.un[n] !== y.un[n] && x.uc[n] === y.uc[n]);
  const cnt = names.filter((n) => x.uc[n] !== y.uc[n]).map((n) => `${n} ${x.uc[n] || 0}/${y.uc[n] || 0}`);
  console.log(`step ${String(i).padStart(2)} ${(a.steps[i].name || '').padEnd(15)} value: ${val.join(', ') || '-'}   count: ${cnt.join(', ') || '-'}`);
  any++;
}
console.log(any ? `${any} step(s) with a different uniform hash` : 'uniform hash identical at every step');
