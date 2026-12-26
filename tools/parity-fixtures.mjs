// Writes src/test/resources/parity.jsonl, the plans the mod's engine tests build (EngineParityTest): the planner's
// parity plans with the SHA-256 of the page's own .schematic for each (tools/parity/page-schematics.jsonl, recorded
// from the website), and as the planner's shared code builds them in Node: four Randomize runs from fixed seeds, and
// six plans with fine detail: four with a monument each and glazed tunnels, two with vaulted and glass corridors, whose shapes lean on the engine's own sines and roots.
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
for (let k = 0; k < 6; k++) {      // (the last two with fine detail that matches the theme)
  const start = { ...(k % 2 ? { progress: json.tiers[2 + k] } : {}), ...(k > 3 && { fineDetail: 'tiles', detailSet: 'theme' }) };
  const g = randomBase(adopt(start), cat, lcg(700 + k));
  out.push({ kind: 'randomize', settings: JSON.stringify(start), seed: 700 + k, tried: g.tried, sha256: sha(schematicNBT(turnModel(compute(g.S, cat).model, g.S.facing & 3))) });
}
for (const o of [{ monument: 'racks', style: 'pavilion', tunnels: 'shell' }, { monument: 'emblem', preset: 'Industrial', monumentAt: 'hall', width: 72, length: 72 }, { monument: 'dragon', preset: 'Castle', style: 'castle' }, { monument: 'theme', preset: 'Arcane sanctum', style: 'pavilion', tunnels: 'arcade', monumentSize: 31 },
  { style: 'grid', corridor: 4, preset: 'Castle', corridorCeiling: 'vault', wayFinding: 'lit' }, { style: 'ring', corridor: 5, floors: 2, preset: 'Tidecaller', corridorCeiling: 'glass', wayFinding: 'lit' },
  { style: 'grid', corridor: 4, preset: 'White lab', corridorCeiling: 'glass', roundCrossings: true }, { style: 'ring', corridor: 3, floors: 2, preset: 'Castle', corridorCeiling: 'vault', roundCrossings: true, symmetric: true },
  { style: 'grid', preset: 'Steam era', detailSet: 'theme' }, { style: 'castle', width: 80, length: 80, floors: 2, preset: 'Stone keep', detailSet: 'theme', signText: 'KEEP' }]) {
  const S = { style: 'cross', width: 64, length: 64, rooms: 6, fineDetail: 'tiles', ...o }, full = adopt(S);
  out.push({ kind: 'generate', settings: JSON.stringify(S), sha256: sha(schematicNBT(turnModel(compute(full, cat).model, full.facing & 3))) });
}
console.log(out.map(o => JSON.stringify(o)).join('\n'));
