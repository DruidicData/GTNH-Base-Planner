// Writes src/test/resources/parity.jsonl, the plans the mod's engine tests build (EngineParityTest): the planner's
// parity plans with the SHA-256 of the page's own .schematic for each (tools/parity/page-schematics.jsonl, recorded
// from the website), and four Randomize runs from fixed seeds, as the planner's shared code builds them in Node.
//   node tools/parity-fixtures.mjs ../base-generator > src/test/resources/parity.jsonl
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] || '../base-generator');
const from = p => import(pathToFileURL(resolve(root, p)).href);
const { parityPlans, catalogJson, pageSettings, lcg } = await from('tools/parity/plans.mjs');
const { catalogFrom, compute, randomBase } = await from('docs/js/pipeline.js');
const { turnModel } = await from('docs/js/turn.js');
const { schematicNBT } = await from('docs/js/schematic.js');
const sha = b => createHash('sha256').update(b).digest('hex');
const exp = readFileSync(resolve(root, 'tools/parity/page-schematics.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const out = [];
parityPlans(exp.length).forEach((S, i) => out.push({ kind: 'generate', settings: JSON.stringify(S), sha256: exp[i].sha256 }));
const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json);
for (let k = 0; k < 4; k++) {
  const start = k % 2 ? { progress: json.tiers[2 + k] } : {};
  const g = randomBase(adopt(start), cat, lcg(700 + k));
  out.push({ kind: 'randomize', settings: JSON.stringify(start), seed: 700 + k, tried: g.tried, sha256: sha(schematicNBT(turnModel(compute(g.S, cat).model, g.S.facing & 3))) });
}
console.log(out.map(o => JSON.stringify(o)).join('\n'));
