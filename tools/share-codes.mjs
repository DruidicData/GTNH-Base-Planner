// Writes src/test/resources/share-codes.jsonl: random plans with their share codes as the planner website's own
// codec (docs/js/codec.js) makes them, for ShareCodeTest. Run from this repository with a planner checkout:
//   node tools/share-codes.mjs ../base-generator
import vm from 'node:vm';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const planner = resolve(process.argv[2] || '../base-generator');
const { shareCode } = await import(pathToFileURL(resolve(planner, 'docs/js/codec.js')));
const core = 'src/main/resources/assets/baseplanner/core/';
const ctx = vm.createContext({});
vm.runInContext(readFileSync(core + 'planner-core.js', 'utf8'), ctx);
const Core = ctx.PlannerCore;
Core.init(readFileSync(core + 'blocks.json', 'utf8'));
const lines = [];
let plan = Core.defaults();
for (const seed of [11, 2026, 31337, 424242, 7, 99, 123456, 8080]) {
  plan = Core.randomize(plan, seed).settings || plan;
  lines.push({ settings: plan, code: await shareCode(JSON.parse(plan)) });
}
// names and notes in any script survive the trip
const named = JSON.parse(plan);
named.roomNames = { 'North Wing': 'Smeltery \u00fc\u00f1\u00ef \u2713 \u5de5\u623f' };
lines.push({ settings: JSON.stringify(named), code: await shareCode(named) });
writeFileSync('src/test/resources/share-codes.jsonl', lines.map(l => JSON.stringify(l)).join('\n') + '\n');
console.log(`${lines.length} plans, codes of ${lines.map(l => l.code.length).join(', ')} characters`);
