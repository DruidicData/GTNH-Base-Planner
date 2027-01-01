// Plans for the in-game test (-PautotestPlans), made with the mod's own core so each has its theme's blocks and every
// other setting as a new plan starts. Writes run/plans/<name>.json and prints the property to pass:
//   node tools/plans/make.mjs [name ...]
import vm from 'node:vm';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const TILES = { fineDetail: 'tiles', detailSet: 'theme', seed: 7 };
const PLANS = {
  'factory-star': { ...TILES, preset: 'Modern factory', style: 'factory', width: 64, length: 88, floors: 2, grandFeature: 'star', hallRoof: 'sawtooth', hallCrane: '1' },
  'factory-rings': { ...TILES, preset: 'Brick foundry', style: 'factory', width: 64, length: 72, floors: 2, grandFeature: 'rings', hallPits: 'half', basement: true },
  'factory-yard': { ...TILES, preset: 'Modern factory', style: 'factory', width: 88, length: 88, floors: 3, factoryPlan: 'twin', conveyorBridge: true, hallRoof: 'gable', chimneys: '3', yardPieces: 'mix', surround: 'railway', roofSign: 'lit' },
  'factory-catwalks': { ...TILES, preset: 'Modern factory', style: 'factory', width: 72, length: 96, floors: 3, hallWalks: 'few', hallRoof: 'flat', hallTrusses: 'off', detailLimit: '250000' },
};
const core = 'src/main/resources/assets/baseplanner/core/', ctx = vm.createContext({});
vm.runInContext(readFileSync(core + 'planner-core.js', 'utf8'), ctx);
const Core = ctx.PlannerCore;
Core.init(readFileSync(core + 'blocks.json', 'utf8'));
mkdirSync('run/plans', { recursive: true });
const files = (process.argv.length > 2 ? process.argv.slice(2) : Object.keys(PLANS)).map(name => {
  const { preset, ...rest } = PLANS[name], f = resolve('run/plans', name + '.json').replaceAll('\\', '/');
  const plan = { ...JSON.parse(Core.useTheme(Core.defaults(), preset)), ...rest }, b = Core.generate(JSON.stringify(plan));
  writeFileSync(f, JSON.stringify(plan));
  console.error(name, plan.preset, Object.entries(b).filter(([, v]) => typeof v === 'number').map(([k, v]) => `${k}=${v}`).join(' '));
  return f;
});
console.log('"-PautotestPlans=' + files.join(';') + '"');
