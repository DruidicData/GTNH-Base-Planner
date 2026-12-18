// GTNH Base Planner 1.14.1 core (54644e627e95). MIT licence. Built from docs/js by tools/core-bundle.
var PlannerCore = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // entry.mjs
  var entry_exports = {};
  __export(entry_exports, {
    adapt: () => adapt,
    adopt: () => adopt,
    blocks: () => blocks,
    defaults: () => defaults,
    form: () => form2,
    generate: () => generate2,
    init: () => init,
    lock: () => lock,
    pick: () => pick2,
    randomize: () => randomize,
    set: () => set,
    setPart: () => setPart2,
    themes: () => themes2,
    useTheme: () => useTheme2,
    version: () => version
  });

  // ../../docs/js/oddrooms.js
  var KEEP_CLEAR = null;
  var PASSAGE = 9;
  function oddRooms(g) {
    KEEP_CLEAR = KEEP_CLEAR || /* @__PURE__ */ new Set([GROUND.ROAD, GROUND.LINE, GROUND.WALK, GROUND.PATH, GROUND.PLAZA, GROUND.MOAT]);
    const changed = /* @__PURE__ */ new Set();
    const { W: W2, L, type } = g;
    const floor0 = Uint8Array.from(type, (t) => t === FLOOR ? 1 : 0), wall0 = Uint8Array.from(type, (t) => t === WALL ? 1 : 0);
    for (let round = 0; round < 3; round++) {
      let any = false;
      for (const ax of ["x", "z"]) {
        const fixed = /* @__PURE__ */ new Set();
        for (let it = 0; it < 12; it++) {
          const r = pass(g, ax, fixed, changed);
          any = any || r.moved;
          if (r.done) break;
        }
      }
      if (!any || !evenRooms(g).length) break;
    }
    for (const id of evenRooms(g)) for (const ax of ["x", "z"]) for (const ids of trimAll(g, id, ax)) changed.add(ids);
    if (g.mask) {
      const near = (i, f) => {
        const x = i % W2, z = i / W2 | 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Z = z + dz;
          if (X >= 0 && Z >= 0 && X < W2 && Z < L && f(X + Z * W2)) return true;
        }
        return false;
      };
      for (let i = 0; i < W2 * L; i++) {
        if (type[i] !== FLOOR && type[i] !== VOID && (floor0[i] || near(i, (j) => floor0[j]))) {
          type[i] = WALL;
          g.sid[i] = -1;
        }
      }
    }
    for (const s of g.spaces) s.area = 0;
    for (let i = 0; i < g.W * g.L; i++) if (g.type[i] === FLOOR) g.spaces[g.sid[i]].area++;
    const walls = [];
    for (let i = 0; i < W2 * L; i++) if (type[i] === WALL && !wall0[i]) walls.push(i);
    return { changed, even: evenRooms(g), walls };
  }
  function trimAll(g, id, ax) {
    const { W: W2, L, type, sid, spaces } = g;
    const first = sid.findIndex((s, i) => s === id && type[i] === FLOOR);
    if (first < 0) return [];
    const x = first % W2, z = first / W2 | 0, imgs = /* @__PURE__ */ new Map([[id, false]]);
    const sym = g.sym || [];
    for (const mx of sym.includes("x") ? [0, 1] : [0]) for (const mz of sym.includes("z") ? [0, 1] : [0]) {
      const i = (mx ? W2 - 1 - x : x) + (mz ? L - 1 - z : z) * W2;
      if (type[i] !== FLOOR) return [];
      const flip = !!(ax === "x" ? mx : mz);
      if (imgs.has(sid[i]) && imgs.get(sid[i]) !== flip) return [];
      imgs.set(sid[i], flip);
    }
    const keep = [type.slice(), sid.slice(), spaces.map((s) => s.area)];
    for (const out of [1, -1]) {
      if ([...imgs].every(([r, flip]) => trim(g, r, ax, flip ? -out : out))) return [...imgs.keys()];
      type.set(keep[0]);
      sid.set(keep[1]);
      spaces.forEach((s, k) => {
        s.area = keep[2][k];
      });
    }
    return [];
  }
  function trim(g, id, ax, side2) {
    const { W: W2, L, type, sid, spaces } = g;
    const cells = [];
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < W2 * L; i++) if (type[i] === FLOOR && sid[i] === id) {
      const u = ax === "x" ? i % W2 : i / W2 | 0;
      cells.push(i);
      lo = Math.min(lo, u);
      hi = Math.max(hi, u);
    }
    if (!cells.length || (hi - lo) % 2 === 0) return false;
    const step = ax === "x" ? 1 : W2;
    const uOf = (i) => ax === "x" ? i % W2 : i / W2 | 0;
    const inb = (i, k) => {
      const x = i % W2 + (ax === "x" ? k : 0), z = (i / W2 | 0) + (ax === "z" ? k : 0);
      return x >= 0 && z >= 0 && x < W2 && z < L;
    };
    for (const [edge, out] of [[hi, 1], [lo, -1]].filter(([, o]) => o === side2)) {
      const row = cells.filter((i) => uOf(i) === edge);
      const linked = new Set((g.links || []).flatMap((l) => l.a === id ? [l.b] : l.b === id ? [l.a] : []));
      const before = doorRoom(g, id, linked);
      const rest = new Set(cells.filter((i) => uOf(i) !== edge));
      const seen = /* @__PURE__ */ new Set([rest.values().next().value]), todo = [...seen];
      while (todo.length) {
        const i = todo.pop(), x = i % W2;
        for (const j of [x > 0 ? i - 1 : -1, x < W2 - 1 ? i + 1 : -1, i - W2, i + W2]) if (rest.has(j) && !seen.has(j)) {
          seen.add(j);
          todo.push(j);
        }
      }
      if (seen.size !== rest.size) continue;
      for (const i of row) type[i] = 0;
      let x0 = W2, z0 = L, x1 = -1, z1 = -1;
      for (const i of rest) {
        const x = i % W2, z = i / W2 | 0;
        x0 = Math.min(x0, x);
        z0 = Math.min(z0, z);
        x1 = Math.max(x1, x);
        z1 = Math.max(z1, z);
      }
      for (const i of row) sid[i] = -1;
      const after = doorRoom(g, id, linked);
      if (!usable({ W: W2, L, type, sid }, { id, area: rest.size, box: { x0, z0, x1, z1 } }) || [...linked].some((t) => after.get(t) < Math.min(3, before.get(t)))) {
        for (const i of row) {
          type[i] = FLOOR;
          sid[i] = id;
        }
        continue;
      }
      for (const i of row) {
        sid[i] = -1;
        const x = i % W2, z = i / W2 | 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Z = z + dz, j = X + Z * W2;
          if (X >= 0 && Z >= 0 && X < W2 && Z < L && type[j] !== FLOOR && type[j] !== VOID) type[j] = WALL;
        }
      }
      spaces[id].area = rest.size;
      return true;
    }
    return false;
  }
  function doorRoom({ W: W2, L, type, sid }, id, ids) {
    const out = new Map([...ids].map((t) => [t, 0]));
    if (!ids.size) return out;
    const fl = (x, z) => x >= 0 && z >= 0 && x < W2 && z < L && type[x + z * W2] === FLOOR ? sid[x + z * W2] : -1;
    const runs2 = /* @__PURE__ */ new Map();
    for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      if (type[x + z * W2] === FLOOR) continue;
      for (const [dx, dz] of [[1, 0], [0, 1]]) {
        const a = fl(x - dx, z - dz), b = fl(x + dx, z + dz);
        const t = a === id ? b : b === id ? a : -1;
        if (!ids.has(t)) continue;
        const key = `${t},${dx},${dx ? x : z}`;
        runs2.set(key, (runs2.get(key) || 0) + 1);
        out.set(t, Math.max(out.get(t), runs2.get(key)));
      }
    }
    return out;
  }
  function evenRooms({ W: W2, L, type, sid, spaces }) {
    const box = /* @__PURE__ */ new Map();
    for (let i = 0; i < W2 * L; i++) {
      if (type[i] !== FLOOR || spaces[sid[i]].kind === "corridor") continue;
      const x = i % W2, z = i / W2 | 0, b = box.get(sid[i]);
      if (!b) box.set(sid[i], { x0: x, z0: z, x1: x, z1: z });
      else {
        b.x0 = Math.min(b.x0, x);
        b.z0 = Math.min(b.z0, z);
        b.x1 = Math.max(b.x1, x);
        b.z1 = Math.max(b.z1, z);
      }
    }
    return [...box].filter(([, b]) => (b.x1 - b.x0) % 2 || (b.z1 - b.z0) % 2).map(([id]) => id);
  }
  function pass(g, ax, fixed, changed) {
    const { W: W2, L, type, sid, spaces, mask, sym, ground } = g;
    const U = ax === "x" ? W2 : L, V = ax === "x" ? L : W2;
    const I2 = (u, v) => ax === "x" ? u + v * W2 : v + u * W2;
    const inb = (u, v) => u >= 0 && v >= 0 && u < U && v < V;
    const fl = (u, v) => inb(u, v) && type[I2(u, v)] === FLOOR ? sid[I2(u, v)] : -1;
    const room = (s) => spaces[s].kind !== "corridor";
    const segs = [], segAt = [new Int32Array(U * V).fill(-1), new Int32Array(U * V).fill(-1)];
    for (const side2 of [0, 1]) {
      const d = side2 ? 1 : -1;
      for (let u = 0; u < U; u++) for (let v = 0; v < V; v++) {
        const s = fl(u, v);
        if (s < 0 || fl(u + d, v) === s) continue;
        const prev = v > 0 ? segAt[side2][u + (v - 1) * U] : -1;
        if (prev >= 0 && segs[prev].s === s) {
          segs[prev].v1 = v;
          segAt[side2][u + v * U] = prev;
          continue;
        }
        segAt[side2][u + v * U] = segs.length;
        segs.push({ s, side: side2, u, v0: v, v1: v });
      }
    }
    const seg = (side2, u, v) => inb(u, v) ? segAt[side2][u + v * U] : -1;
    const par = segs.map((_, i) => i), sg = segs.map(() => 1), hold = [];
    const find = (i) => {
      if (par[i] === i) return i;
      const p2 = par[i], r = find(p2);
      sg[i] *= sg[p2];
      par[i] = r;
      return r;
    };
    const unite = (a, b, k) => {
      const ra = find(a), rb = find(b), sa = sg[a], sb = sg[b];
      if (ra === rb) {
        if (sa !== k * sb) hold.push(a);
        return;
      }
      par[ra] = rb;
      sg[ra] = sa * k * sb;
    };
    for (let i = 0; i < segs.length; i++) {
      const sgm = segs[i], d = sgm.side ? 1 : -1;
      for (let v = sgm.v0; v <= sgm.v1; v++) {
        const u1 = sgm.u + d;
        if (!inb(u1, v)) {
          hold.push(i);
          continue;
        }
        const t1 = type[I2(u1, v)];
        if (t1 === FLOOR || t1 === VOID) {
          hold.push(i);
          continue;
        }
        const other = fl(sgm.u + 2 * d, v);
        if (other >= 0) unite(i, seg(1 - sgm.side, sgm.u + 2 * d, v), 1);
      }
      if (fixed.size) {
        for (let v = sgm.v0; v <= sgm.v1; v++) if (fixed.has(`${sgm.side}|${sgm.u}|${v}`)) {
          hold.push(i);
          break;
        }
      }
    }
    for (let i = 0; i < segs.length; i++) {
      const sgm = segs[i];
      if (sgm.side !== 1 || room(sgm.s)) continue;
      for (let v = sgm.v0; v <= sgm.v1; v++) {
        let uL = sgm.u;
        while (fl(uL - 1, v) === sgm.s) uL--;
        let a = v, b = v;
        while (fl(sgm.u, a - 1) === sgm.s) a--;
        while (fl(sgm.u, b + 1) === sgm.s) b++;
        if (sgm.u - uL + 1 <= Math.min(PASSAGE, b - a + 1)) {
          const p2 = seg(0, uL, v);
          if (p2 >= 0) unite(i, p2, 1);
        }
      }
    }
    const ext = /* @__PURE__ */ new Map();
    for (let i = 0; i < segs.length; i++) {
      const sgm = segs[i];
      if (!room(sgm.s)) continue;
      let e = ext.get(sgm.s);
      if (!e) ext.set(sgm.s, e = { lo: [], hi: [], umin: Infinity, umax: -Infinity });
      if (sgm.side === 0) {
        if (sgm.u < e.umin) {
          e.umin = sgm.u;
          e.lo = [i];
        } else if (sgm.u === e.umin) e.lo.push(i);
      } else if (sgm.u > e.umax) {
        e.umax = sgm.u;
        e.hi = [i];
      } else if (sgm.u === e.umax) e.hi.push(i);
    }
    for (const e of ext.values()) {
      for (const i of e.lo.slice(1)) unite(i, e.lo[0], 1);
      for (const i of e.hi.slice(1)) unite(i, e.hi[0], 1);
    }
    const oth = ax === "x" ? "z" : "x";
    if (sym) for (let i = 0; i < segs.length; i++) {
      const sgm = segs[i];
      if (sym.includes(ax)) {
        const m = seg(1 - sgm.side, U - 1 - sgm.u, sgm.v0);
        if (m >= 0) unite(i, m, -1);
        else hold.push(i);
      }
      if (sym.includes(oth)) {
        const m = seg(sgm.side, sgm.u, V - 1 - sgm.v0);
        if (m >= 0) unite(i, m, 1);
        else hold.push(i);
      }
    }
    const held = new Set(hold.map(find));
    const adj = /* @__PURE__ */ new Map(), eqs = [];
    for (const [s, e] of ext) {
      const need = (e.umax - e.umin) % 2 ? 1 : 0, a = find(e.hi[0]), b = find(e.lo[0]);
      eqs.push({ s, a, b, need });
      if (a === b) continue;
      for (const [p2, q] of [[a, b], [b, a]]) {
        if (!adj.has(p2)) adj.set(p2, []);
        adj.get(p2).push([q, need]);
      }
    }
    if (!eqs.some((q) => q.need)) return { moved: false, done: true };
    const p = /* @__PURE__ */ new Map();
    const colour = (start, val) => {
      const comp = [start];
      p.set(start, val);
      for (let k = 0; k < comp.length; k++) for (const [q, need] of adj.get(comp[k]) || []) if (!p.has(q)) {
        p.set(q, p.get(comp[k]) ^ need);
        comp.push(q);
      }
      return comp;
    };
    for (const r of held) if (adj.has(r) && !p.has(r)) colour(r, 0);
    for (const r of adj.keys()) if (!p.has(r)) {
      const comp = colour(r, 0);
      if (comp.filter((q) => p.get(q)).length * 2 > comp.length) for (const q of comp) p.set(q, p.get(q) ^ 1);
    }
    const members = /* @__PURE__ */ new Map();
    for (let i = 0; i < segs.length; i++) {
      const r = find(i);
      if (!members.has(r)) members.set(r, []);
      members.get(r).push(i);
    }
    let moved = false, blocked = false;
    for (const [r, val] of p) {
      if (!val || held.has(r)) continue;
      const grow = members.get(r).reduce((n, i) => n + sg[i] * (segs[i].side ? 1 : -1) * (segs[i].v1 - segs[i].v0 + 1), 0);
      const ok = (grow < 0 ? [-1, 1] : [1, -1]).some((d) => tryMove(members.get(r), d));
      if (ok) {
        moved = true;
        continue;
      }
      blocked = true;
      for (const i of members.get(r)) for (let v = segs[i].v0; v <= segs[i].v1; v++) fixed.add(`${segs[i].side}|${segs[i].u}|${v}`);
    }
    return { moved, done: !moved && !blocked };
    function tryMove(list, d) {
      const add = [], del = [];
      for (const i of list) {
        const sgm = segs[i], di = sg[i] * d, out = sgm.side ? 1 : -1;
        for (let v = sgm.v0; v <= sgm.v1; v++) {
          if (di === out) add.push([sgm.u + out, v, sgm.s]);
          else del.push([sgm.u, v, sgm.s]);
        }
      }
      const old = /* @__PURE__ */ new Map();
      const set2 = (i, t, s) => {
        if (!old.has(i)) old.set(i, [type[i], sid[i]]);
        type[i] = t;
        sid[i] = s;
      };
      const undo = () => {
        for (const [i, [t, s]] of old) {
          type[i] = t;
          sid[i] = s;
        }
        return false;
      };
      const usableBefore = /* @__PURE__ */ new Map();
      for (const [u, v, s] of [...del, ...add]) if (room(s) && !usableBefore.has(s)) usableBefore.set(s, isUsable(s));
      const runOf = (u, v, s) => {
        let n = 0;
        for (const k of [1, -1]) {
          let m = 0;
          for (let w = u + k; fl(w, v) === s; w += k) m++;
          n = Math.max(n, m);
        }
        return n;
      };
      const before = del.map(([u, v, s]) => runOf(u, v, s) + 1);
      for (const [u, v] of del) set2(I2(u, v), 0, -1);
      for (const [u, v, s] of add) {
        const i = I2(u, v);
        if (u < 1 || v < 1 || u > U - 2 || v > V - 2 || type[i] === FLOOR || type[i] === VOID || mask && !mask[i]) return undo();
        if (ground) for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
          const j = I2(u + du, v + dv);
          if (inb(u + du, v + dv) && type[j] !== FLOOR && KEEP_CLEAR.has(ground[j]) && !nearFloor(u + du, v + dv)) return undo();
        }
        set2(i, FLOOR, s);
      }
      for (let k = 0; k < del.length; k++) {
        const [u, v, s] = del[k], n = runOf(u, v, s);
        if (n < 3 && n < before[k] && before[k] >= 3) return undo();
      }
      for (const [u, v, s] of add) for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
        const o = fl(u + du, v + dv);
        if (o >= 0 && o !== s) return undo();
      }
      for (const [s, was] of usableBefore) if (was && !isUsable(s)) return undo();
      for (const [, , s] of [...add, ...del]) changed.add(s);
      return true;
    }
    function nearFloor(u, v) {
      for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
        const j = I2(u + du, v + dv);
        if (inb(u + du, v + dv) && (du || dv) && type[j] === FLOOR) return true;
      }
      return false;
    }
    function isUsable(s) {
      let x0 = W2, z0 = L, x1 = -1, z1 = -1, area = 0;
      for (let i = 0; i < W2 * L; i++) if (type[i] === FLOOR && sid[i] === s) {
        const x = i % W2, z = i / W2 | 0;
        x0 = Math.min(x0, x);
        z0 = Math.min(z0, z);
        x1 = Math.max(x1, x);
        z1 = Math.max(z1, z);
        area++;
      }
      return area > 0 && usable({ W: W2, L, type, sid }, { id: s, area, box: { x0, z0, x1, z1 } });
    }
  }

  // ../../docs/js/layout.js
  var OUT = 0;
  var FLOOR = 1;
  var WALL = 2;
  var DOOR = 3;
  var COURT = 4;
  var VOID = 5;
  function rng(seed) {
    let s = seed >>> 0 || 2654435769;
    return () => {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      return s / 4294967296;
    };
  }
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var R = (x0, z0, x1, z1) => ({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) });
  var rw = (r) => r.x1 - r.x0 + 1;
  var rl = (r) => r.z1 - r.z0 + 1;
  var valid = (r) => r && r.x1 >= r.x0 && r.z1 >= r.z0;
  var Plan = class {
    constructor(W2, L) {
      this.W = W2;
      this.L = L;
      this.spaces = [];
      this.links = [];
      this.entrances = [];
    }
    add(kind, name, rects, extra = {}) {
      rects = rects.filter(valid);
      if (!rects.length) return null;
      const s = { id: this.spaces.length, kind, name, rects, ...extra };
      this.spaces.push(s);
      return s;
    }
    link(a, b, width) {
      if (a && b) this.links.push({ a: a.id, b: b.id, width });
    }
  };
  function splitLen(total, k, rand, vary = 0.25) {
    if (k <= 0) return [];
    const free = total - (k - 1);
    const w = [];
    const half = Math.ceil(k / 2);
    for (let i2 = 0; i2 < half; i2++) w.push(1 + (rand() * 2 - 1) * vary);
    const full = [];
    for (let i2 = 0; i2 < k; i2++) full.push(w[i2 < half ? i2 : k - 1 - i2]);
    const sum = full.reduce((a, b) => a + b, 0);
    let parts = full.map((v) => Math.max(3, Math.floor(free * v / sum)));
    let diff = free - parts.reduce((a, b) => a + b, 0);
    const order = [...parts.keys()].sort((a, b) => Math.abs(a - (k - 1) / 2) - Math.abs(b - (k - 1) / 2));
    let i = 0;
    while (diff !== 0 && i < 1e3) {
      const j = order[i % k];
      if (diff > 0) {
        parts[j]++;
        diff--;
      } else if (parts[j] > 3) {
        parts[j]--;
        diff++;
      }
      i++;
    }
    return parts;
  }
  function compass(x, z, W2, L) {
    const dx = x - W2 / 2, dz = z - L / 2;
    const a = Math.atan2(dz, dx) * 180 / Math.PI;
    const d = Math.hypot(dx / W2, dz / L);
    if (d < 0.12) return "Central";
    const names = ["East", "South-East", "South", "South-West", "West", "North-West", "North", "North-East"];
    return names[(Math.round(a / 45) % 8 + 8) % 8];
  }
  var dw = (o, w) => Math.max(1, Math.min(o.door, w));
  function genCross(W2, L, n, o, rand) {
    const p = new Plan(W2, L);
    const cw = o.corridor;
    const cs = clamp(Math.round(Math.min(W2, L) * 0.16), 5, Math.min(W2, L) - 8);
    const cxi = Math.floor((W2 - cs) / 2), czi = Math.floor((L - cs) / 2);
    const core = R(cxi, czi, cxi + cs - 1, czi + cs - 1);
    const k = clamp(Math.round(Math.min(W2, L) / 22), 2, 6);
    const kc = clamp(Math.round(Math.min(W2, L) / 44), 1, 3);
    const hub = p.add("hub", "Core", [core]);
    const cwx = Math.min(cw, cs), lx0 = cxi + Math.floor((cs - cwx) / 2), lz0 = czi + Math.floor((cs - cwx) / 2);
    const armDefs = {
      N: { r: R(core.x0, 1, core.x1, core.z0 - 3 - k), link: R(lx0, core.z0 - 1 - k, lx0 + cwx - 1, core.z0 - 2), axis: "z" },
      S: { r: R(core.x0, core.z1 + 3 + k, core.x1, L - 2), link: R(lx0, core.z1 + 2, lx0 + cwx - 1, core.z1 + 1 + k), axis: "z" },
      W: { r: R(1, core.z0, core.x0 - 3 - k, core.z1), link: R(core.x0 - 1 - k, lz0, core.x0 - 2, lz0 + cwx - 1), axis: "x" },
      E: { r: R(core.x1 + 3 + k, core.z0, W2 - 2, core.z1), link: R(core.x1 + 2, lz0, core.x1 + 1 + k, lz0 + cwx - 1), axis: "x" }
    };
    const nArms = clamp(n - 1, 0, 4);
    const armOrder = ["N", "S", "E", "W"].slice(0, nArms);
    const nCorners = clamp(n - 5, 0, 4);
    const cornerOrder = ["NW", "SE", "NE", "SW"].slice(0, nCorners);
    let extra = Math.max(0, n - 9);
    const segs = { N: 1, S: 1, E: 1, W: 1 };
    let ai = 0;
    while (extra > 0 && nArms === 4) {
      segs[["N", "S", "E", "W"][ai % 4]]++;
      extra--;
      ai++;
    }
    const armName = { N: "North Hall", S: "South Hall", W: "West Wing", E: "East Wing" };
    const arms = {};
    for (const d of armOrder) {
      const a = armDefs[d];
      if (!valid(a.r) || rw(a.r) < 3 || rl(a.r) < 3) continue;
      const link = p.add("corridor", `${armName[d]} link`, [a.link]);
      const len = a.axis === "z" ? rl(a.r) : rw(a.r);
      const parts = splitLen(len, segs[d], rand, 0.15);
      let pos = 0, prev = null;
      const towardCore = d === "N" || d === "W";
      const pieces = [];
      for (let i = 0; i < parts.length; i++) {
        let r;
        if (a.axis === "z") {
          const z0 = towardCore ? a.r.z1 - pos - parts[i] + 1 : a.r.z0 + pos;
          r = R(a.r.x0, z0, a.r.x1, z0 + parts[i] - 1);
        } else {
          const x0 = towardCore ? a.r.x1 - pos - parts[i] + 1 : a.r.x0 + pos;
          r = R(x0, a.r.z0, x0 + parts[i] - 1, a.r.z1);
        }
        pos += parts[i] + 1;
        const s = p.add("room", parts.length > 1 ? `${armName[d]} ${i + 1}` : armName[d], [r]);
        pieces.push(s);
        if (i === 0) {
          p.link(hub, link, dw(o, cwx));
          p.link(link, s, dw(o, cwx));
        } else p.link(prev, s, dw(o, cwx));
        prev = s;
      }
      arms[d] = { r: a.r, pieces };
    }
    const cornerName = { NW: "North-West Lab", NE: "North-East Lab", SW: "South-West Lab", SE: "South-East Lab" };
    for (const c of cornerOrder) {
      const ns = c[0], ew = c[1];
      const A = arms[ns], B2 = arms[ew];
      if (!A || !B2) continue;
      let x0, x1, z0, z1;
      if (ew === "W") {
        x1 = A.r.x0 - 3 - kc;
        x0 = x1 - clamp(Math.round(x1 * 0.42), 5, x1 - 2) + 1;
      } else {
        x0 = A.r.x1 + 3 + kc;
        const span = W2 - 2 - x0;
        x1 = x0 + clamp(Math.round((W2 - 1 - x0) * 0.42), 5, span) - 1;
      }
      if (ns === "N") {
        z1 = B2.r.z0 - 3 - kc;
        z0 = z1 - clamp(Math.round(z1 * 0.42), 5, z1 - 2) + 1;
      } else {
        z0 = B2.r.z1 + 3 + kc;
        const span = L - 2 - z0;
        z1 = z0 + clamp(Math.round((L - 1 - z0) * 0.42), 5, span) - 1;
      }
      const r = R(x0, z0, x1, z1);
      if (!valid(r) || rw(r) < 4 || rl(r) < 4) continue;
      const room = p.add("room", cornerName[c], [r]);
      const ov = (a0, a1, b0, b1) => [Math.max(a0, b0), Math.min(a1, b1)];
      const [oz0, oz1] = ov(r.z0, r.z1, A.r.z0, A.r.z1);
      if (oz1 - oz0 + 1 >= 2) {
        const w = Math.min(cw, oz1 - oz0 + 1), zc = Math.floor((oz0 + oz1 - w + 1) / 2);
        const cx0 = ew === "W" ? r.x1 + 2 : A.r.x1 + 2, cx1 = ew === "W" ? A.r.x0 - 2 : r.x0 - 2;
        const con = p.add("corridor", `${cornerName[c]} link`, [R(cx0, zc, cx1, zc + w - 1)]);
        const seg = A.pieces.find((s) => s.rects[0].z0 <= zc && s.rects[0].z1 >= zc + w - 1) || A.pieces[0];
        p.link(room, con, dw(o, w));
        p.link(con, seg, dw(o, w));
      }
      const [ox0, ox1] = ov(r.x0, r.x1, B2.r.x0, B2.r.x1);
      if (ox1 - ox0 + 1 >= 2) {
        const w = Math.min(cw, ox1 - ox0 + 1), xc = Math.floor((ox0 + ox1 - w + 1) / 2);
        const cz0 = ns === "N" ? r.z1 + 2 : B2.r.z1 + 2, cz1 = ns === "N" ? B2.r.z0 - 2 : r.z0 - 2;
        const con = p.add("corridor", `${cornerName[c]} link`, [R(xc, cz0, xc + w - 1, cz1)]);
        const seg = B2.pieces.find((s) => s.rects[0].x0 <= xc && s.rects[0].x1 >= xc + w - 1) || B2.pieces[0];
        p.link(room, con, dw(o, w));
        p.link(con, seg, dw(o, w));
      }
    }
    p.entranceSides = armOrder;
    return p;
  }
  function genRing(W2, L, n, o, rand) {
    const p = new Plan(W2, L);
    const cw = o.corridor;
    const D = clamp(Math.round(Math.min(W2, L) * 0.2), 5, 24);
    const ri0 = D + 2, rxi1 = W2 - 3 - D, rzi1 = L - 3 - D;
    const ring = [
      R(ri0, ri0, rxi1, ri0 + cw - 1),
      R(ri0, rzi1 - cw + 1, rxi1, rzi1),
      R(ri0, ri0, ri0 + cw - 1, rzi1),
      R(rxi1 - cw + 1, ri0, rxi1, rzi1)
    ];
    const inner = R(ri0 + cw + 1, ri0 + cw + 1, rxi1 - cw - 1, rzi1 - cw - 1);
    const useHub = o.center !== "courtyard" && rw(inner) >= 7 && rl(inner) >= 7 && n >= 2;
    const sides = o.entrances;
    const ent = [];
    const midx = Math.floor((W2 - cw) / 2), midz = Math.floor((L - cw) / 2);
    if (sides.includes("N")) ent.push(R(midx, 1, midx + cw - 1, ri0 - 1));
    if (sides.includes("S")) ent.push(R(midx, rzi1 + 1, midx + cw - 1, L - 2));
    if (sides.includes("W")) ent.push(R(1, midz, ri0 - 1, midz + cw - 1));
    if (sides.includes("E")) ent.push(R(rxi1 + 1, midz, W2 - 2, midz + cw - 1));
    const ringS = p.add("corridor", "Ring corridor", [...ring, ...ent]);
    let hub = null;
    if (useHub) {
      const hs = clamp(Math.round(Math.min(rw(inner), rl(inner)) * 0.5), 5, 40);
      const hx0 = Math.floor((W2 - hs) / 2), hz0 = Math.floor((L - hs) / 2);
      const hr = R(hx0, hz0, hx0 + hs - 1, hz0 + hs - 1);
      hub = p.add("hub", "Core", [hr]);
      const sp = [];
      const ax0 = Math.floor((W2 - cw) / 2), az0 = Math.floor((L - cw) / 2);
      if (hr.z0 - 2 >= inner.z0) sp.push(R(ax0, inner.z0, ax0 + cw - 1, hr.z0 - 2), R(ax0, hr.z1 + 2, ax0 + cw - 1, inner.z1));
      if (hr.x0 - 2 >= inner.x0) sp.push(R(inner.x0, az0, hr.x0 - 2, az0 + cw - 1), R(hr.x1 + 2, az0, inner.x1, az0 + cw - 1));
      for (const r of sp) {
        const s = p.add("corridor", "Spoke", [r]);
        p.link(hub, s, dw(o, cw));
        p.link(s, ringS, cw);
      }
      if (!sp.length) p.link(hub, ringS, dw(o, cw));
    }
    let m = n - (hub ? 1 : 0);
    const topLen = W2 - 2, sideLen = rzi1 - ri0 + 1;
    let best = null;
    for (let a = 0; a <= Math.floor(m / 2); a++) {
      const rest = m - 2 * a;
      if (rest % 2 && rest > 0 && a === 0) continue;
      const b = Math.floor(rest / 2), extraTop = rest - 2 * b;
      const wt = a ? topLen / (a + (sides.includes("N") ? 1 : 0)) : 0;
      const ws = b ? sideLen / (b + (sides.includes("W") ? 1 : 0)) : 0;
      const odd = (c, side2) => sides.includes(side2) && c % 2 ? 40 : 0;
      const score = (a && b ? Math.abs(wt - ws) : 50) + extraTop * 5 + (wt && wt < 5 ? 100 : 0) + (ws && ws < 5 ? 100 : 0) + odd(a + extraTop, "N") + odd(a, "S") + odd(b, "W") + odd(b, "E");
      if (!best || score < best.score) best = { a, b, extraTop, score };
    }
    if (!best) best = { a: Math.ceil(m / 2), b: 0, extraTop: 0 };
    const placeSide = (side2, count, span0, span1, fixed0, fixed1, axis, gap) => {
      if (count <= 0) return;
      const segments = [];
      if (gap) {
        const g0 = gap[0] - 1, g1 = gap[1] + 1;
        const lA = g0 - span0, lB = span1 - g1;
        const cA = Math.ceil(count / 2), cB = count - cA;
        if (cB === 0) segments.push([span0, g0 - 1, cA]);
        else {
          segments.push([span0, g0 - 1, cA]);
          segments.push([g1 + 1, span1, cB]);
        }
        void lA;
        void lB;
      } else segments.push([span0, span1, count]);
      let idx = 1;
      for (const [s0, s1, c] of segments) {
        const parts = splitLen(s1 - s0 + 1, c, rand, 0.3);
        let pos = s0;
        for (const len of parts) {
          const r = axis === "x" ? R(pos, fixed0, pos + len - 1, fixed1) : R(fixed0, pos, fixed1, pos + len - 1);
          pos += len + 1;
          const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
          const s = p.add("room", `${compass(cx, cz, W2, L)} Room`, [r]);
          if (!s) continue;
          const ov = axis === "x" ? Math.min(r.x1, rxi1) - Math.max(r.x0, ri0) + 1 : Math.min(r.z1, rzi1) - Math.max(r.z0, ri0) + 1;
          if (ov >= Math.min(3, cw)) p.link(s, ringS, Math.min(o.door, ov));
          else s.wantsNeighbour = true;
          s.side = side2;
          s.order = idx++;
        }
      }
    };
    const gapX = [midx, midx + cw - 1], gapZ = [midz, midz + cw - 1];
    placeSide("N", best.a + best.extraTop, 1, W2 - 2, 1, D, "x", sides.includes("N") ? gapX : null);
    placeSide("S", best.a, 1, W2 - 2, L - 1 - D, L - 2, "x", sides.includes("S") ? gapX : null);
    placeSide("W", best.b, ri0, rzi1, 1, D, "z", sides.includes("W") ? gapZ : null);
    placeSide("E", best.b, ri0, rzi1, W2 - 1 - D, W2 - 2, "z", sides.includes("E") ? gapZ : null);
    const rooms = p.spaces.filter((s) => s.kind === "room");
    for (const s of rooms.filter((s2) => s2.wantsNeighbour)) {
      const r = s.rects[0];
      const nb = rooms.find((t) => t !== s && !t.wantsNeighbour && ((t.rects[0].x0 === r.x1 + 2 || t.rects[0].x1 === r.x0 - 2) && Math.min(t.rects[0].z1, r.z1) - Math.max(t.rects[0].z0, r.z0) >= 2 || (t.rects[0].z0 === r.z1 + 2 || t.rects[0].z1 === r.z0 - 2) && Math.min(t.rects[0].x1, r.x1) - Math.max(t.rects[0].x0, r.x0) >= 2));
      if (nb) p.link(s, nb, o.door);
    }
    if (!hub) ringS.name = "Ring corridor";
    p.entranceSides = sides;
    p.entrancesBuilt = true;
    return p;
  }
  function genSpine(W2, L, n, o, rand) {
    const horiz = W2 >= L;
    const U = horiz ? W2 : L, V = horiz ? L : W2;
    const map = (r) => horiz ? R(r.u0, r.v0, r.u1, r.v1) : R(r.v0, r.u0, r.v1, r.u1);
    const p = new Plan(W2, L);
    const cw = o.corridor;
    const v0 = Math.floor((V - cw) / 2), v1 = v0 + cw - 1;
    const depthMax = clamp(Math.round(U * 0.22), 6, 22);
    const dTop = Math.min(v0 - 2, depthMax), dBot = Math.min(V - 3 - v1 - 1 + 1, depthMax);
    const top0 = v0 - 1 - dTop, bot1 = v1 + 1 + dBot;
    const hall = n >= 5 && o.center !== "none";
    let segsU = [[1, U - 2]];
    let hallS = null, spines = [];
    if (hall) {
      const hw = clamp(Math.round(U * 0.16), 7, 30);
      const h0 = Math.floor((U - hw) / 2), h1 = h0 + hw - 1;
      hallS = p.add("hub", "Main Hall", [map({ u0: h0, v0: top0, u1: h1, v1: bot1 })]);
      segsU = [[1, h0 - 2], [h1 + 2, U - 2]];
    }
    for (const [a, b] of segsU) {
      const s = p.add("corridor", "Spine", [map({ u0: a, v0, u1: b, v1 })]);
      spines.push(s);
      if (hallS) p.link(s, hallS, dw(o, cw));
    }
    const rooms = n - (hall ? 1 : 0);
    const topN = Math.ceil(rooms / 2), botN = rooms - topN;
    const perSeg = (cnt) => segsU.length === 2 ? [Math.ceil(cnt / 2), Math.floor(cnt / 2)] : [cnt];
    const place = (cnt, va, vb, label) => {
      const split = perSeg(cnt);
      segsU.forEach(([a, b], si) => {
        const parts = splitLen(b - a + 1, split[si], rand, 0.3);
        let pos = a;
        for (const len of parts) {
          const r = map({ u0: pos, v0: va, u1: pos + len - 1, v1: vb });
          pos += len + 1;
          const s = p.add("room", `${compass((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, W2, L)} ${label}`, [r]);
          p.link(s, spines[si], o.door);
        }
      });
    };
    if (dTop >= 3) place(topN, top0, v0 - 2, "Room");
    if (dBot >= 3) place(botN, v1 + 2, bot1, "Room");
    p.entranceSides = horiz ? ["W", "E"] : ["N", "S"];
    return p;
  }
  function genGrid(W2, L, n, o, rand) {
    const p = new Plan(W2, L);
    const cw = o.corridor, MIN = 5;
    let leaves = [{ x0: 0, z0: 0, x1: W2 - 1, z1: L - 1 }];
    const streets = [];
    const canSplit = (r, axis) => (axis === "x" ? rw(r) : rl(r)) >= 2 * (MIN + 2) + cw;
    let guard = 0;
    while (leaves.length < n && guard++ < 500) {
      leaves.sort((a2, b2) => rw(b2) * rl(b2) - rw(a2) * rl(a2));
      const i = leaves.findIndex((r2) => canSplit(r2, "x") || canSplit(r2, "z"));
      if (i < 0) break;
      const r = leaves[i];
      let axis = rw(r) >= rl(r) ? "x" : "z";
      if (!canSplit(r, axis)) axis = axis === "x" ? "z" : "x";
      const len = axis === "x" ? rw(r) : rl(r);
      const lo = MIN + 2, hi = len - (MIN + 2) - cw;
      const t = 0.38 + rand() * 0.24;
      const s0 = (axis === "x" ? r.x0 : r.z0) + clamp(Math.round((len - cw) * t), lo, hi);
      let a, b, st;
      const e0 = axis === "x" ? r.z0 : r.x0, e1 = axis === "x" ? r.z1 : r.x1;
      const edge0 = e0 === 0 ? 1 : e0, edge1 = e1 === (axis === "x" ? L - 1 : W2 - 1) ? e1 - 1 : e1;
      if (axis === "x") {
        a = R(r.x0, r.z0, s0 - 1, r.z1);
        b = R(s0 + cw, r.z0, r.x1, r.z1);
        st = R(s0, edge0, s0 + cw - 1, edge1);
      } else {
        a = R(r.x0, r.z0, r.x1, s0 - 1);
        b = R(r.x0, s0 + cw, r.x1, r.z1);
        st = R(edge0, s0, edge1, s0 + cw - 1);
      }
      leaves.splice(i, 1, a, b);
      streets.push(st);
    }
    const net = p.add("corridor", "Corridors", streets.length ? streets : []);
    leaves.sort((a, b) => rw(b) * rl(b) - rw(a) * rl(a));
    leaves.forEach((lf, i) => {
      const r = R(lf.x0 + 1, lf.z0 + 1, lf.x1 - 1, lf.z1 - 1);
      const hubRoom = i === 0 && n >= 4;
      const s = p.add(hubRoom ? "hub" : "room", hubRoom ? "Main Hall" : `${compass((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, W2, L)} Room`, [r]);
      p.link(s, net, o.door);
    });
    p.entranceSides = o.entrances;
    return p;
  }
  function genPavilions(W2, L, n, o, rand) {
    const p = new Plan(W2, L);
    const h = clamp(o.hall | 0 || 6, 1, 40), gap = h + 2, MIN = 5;
    const fits = (c2, r2) => W2 - 2 - (c2 - 1) * gap >= c2 * MIN && L - 2 - (r2 - 1) * gap >= r2 * MIN;
    let best = null;
    for (let m2 = n; m2 >= 1 && !best; m2--) for (let c2 = 1; c2 <= m2; c2++) {
      const r2 = Math.ceil(m2 / c2);
      if (!fits(c2, r2)) continue;
      const score = Math.abs(Math.log(c2 / r2 / (W2 / L))) + (c2 * r2 - m2) * 0.15;
      if (!best || score < best.score) best = { c: c2, r: r2, m: m2, score };
    }
    if (!best) best = { c: 1, r: 1, m: 1 };
    const { c, r, m } = best;
    const cols = splitLen(W2 - 2 - (c - 1) * gap + (c - 1), c, rand, 0.2);
    const rows = splitLen(L - 2 - (r - 1) * gap + (r - 1), r, rand, 0.2);
    const xs = [], zs = [];
    for (let i = 0, x = 1; i < c; i++) {
      xs.push([x, x + cols[i] - 1]);
      x += cols[i] + gap;
    }
    for (let j = 0, z = 1; j < r; j++) {
      zs.push([z, z + rows[j] - 1]);
      z += rows[j] + gap;
    }
    const cells = [];
    for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) cells.push({ i, j, d: Math.hypot((i - (c - 1) / 2) / c, (j - (r - 1) / 2) / r) + rand() * 1e-3 });
    cells.sort((a, b) => a.d - b.d);
    const used = cells.slice(0, m);
    const at = new Map(used.map((u) => [`${u.i},${u.j}`, u]));
    used.forEach((u, k) => {
      const rect = R(xs[u.i][0], zs[u.j][0], xs[u.i][1], zs[u.j][1]);
      const hub = k === 0 && m >= 4 && o.center !== "none";
      u.s = p.add(hub ? "hub" : "room", hub ? "Core" : `${compass((rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2, W2, L)} Pavilion`, [rect]);
    });
    const seen = /* @__PURE__ */ new Set([`${used[0].i},${used[0].j}`]);
    const front = [used[0]];
    while (front.length) {
      const u = front.splice(Math.floor(rand() * Math.min(front.length, 2)), 1)[0];
      const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([di, dj]) => at.get(`${u.i + di},${u.j + dj}`)).filter((v) => v && !seen.has(`${v.i},${v.j}`));
      for (let k = nbs.length - 1; k > 0; k--) {
        const q = Math.floor(rand() * (k + 1));
        [nbs[k], nbs[q]] = [nbs[q], nbs[k]];
      }
      for (const v of nbs) {
        seen.add(`${v.i},${v.j}`);
        front.push(v);
        const [a, b] = u.i < v.i || u.j < v.j ? [u, v] : [v, u];
        let rect;
        if (a.j === b.j) {
          const [z0, z1] = zs[a.j], w = Math.min(o.corridor, z1 - z0 + 1), zc = Math.floor((z0 + z1 - w + 1) / 2);
          rect = R(xs[a.i][1] + 2, zc, xs[b.i][0] - 2, zc + w - 1);
        } else {
          const [x0, x1] = xs[a.i], w = Math.min(o.corridor, x1 - x0 + 1), xc = Math.floor((x0 + x1 - w + 1) / 2);
          rect = R(xc, zs[a.j][1] + 2, xc + w - 1, zs[b.j][0] - 2);
        }
        if (o.noHalls) continue;
        const hall = p.add("corridor", "Hallway", [rect], { bridge: true });
        p.link(a.s, hall, dw(o, a.j === b.j ? rl(rect) : rw(rect)));
        p.link(hall, b.s, dw(o, a.j === b.j ? rl(rect) : rw(rect)));
      }
    }
    p.entranceSides = o.entrances;
    if (o.noHalls) {
      p.doorEach = true;
      p.noHalls = true;
    }
    return p;
  }
  function genTowers(W2, L, n, o, rand) {
    const p = new Plan(W2, L);
    const odd = (v) => v - (1 - v % 2);
    const D = odd(clamp(Math.round(Math.min(W2, L) * 0.32), 9, 21));
    const d = odd(Math.max(7, Math.round(D * 0.6)));
    const gap = clamp(o.corridor | 0, 2, 4);
    let turrets = clamp(Math.round(n / 4), 0, 2);
    while (turrets && D + turrets * (gap + d + 2) + 2 > W2) turrets--;
    const mx = o.sym && o.sym.includes("x"), mz = o.sym && o.sym.includes("z");
    if (mx && turrets === 1) turrets = D + 2 * (gap + d + 2) + 2 <= W2 ? 2 : 0;
    const span = D + turrets * (gap + 2 + d);
    const x0 = Math.floor((W2 - span) / 2) + (turrets === 2 ? gap + 2 + d : 0), z0 = Math.floor((L - D) / 2);
    const main = R(x0, z0, x0 + D - 1, z0 + D - 1);
    const ms = p.add("room", "Wizard Tower", [main]);
    const side2 = rand() < 0.5;
    const shift = mz ? 0 : (side2 ? -1 : 1) * Math.floor((D - d) / 4);
    [1, -1].slice(0, turrets).forEach((dir) => {
      const off = Math.floor((D - d) / 2) + shift;
      const tz = z0 + off;
      const tx = dir > 0 ? main.x1 + gap + 2 : main.x0 - gap - 1 - d;
      const t = R(tx, tz, tx + d - 1, tz + d - 1);
      const ts = p.add("room", `${dir > 0 ? "East" : "West"} Turret`, [t]);
      const w = Math.min(3, o.corridor | 0 || 3), cz = tz + Math.floor((d - w) / 2);
      const hall = dir > 0 ? R(main.x1 + 2, cz, tx - 2, cz + w - 1) : R(t.x1 + 2, cz, main.x0 - 2, cz + w - 1);
      const hs = p.add("corridor", "Passage", [hall]);
      p.link(ms, hs, dw(o, w));
      p.link(hs, ts, dw(o, w));
    });
    if (o.hang) {
      const h = odd(Math.max(7, Math.round(D * 0.5))), hx = x0 + Math.floor((D - h) / 2);
      const north = mz || (o.seed & 1) === 0;
      const hz = north ? z0 - 1 - h : main.z1 + 2;
      if (hz >= 1 && hz + h - 1 <= L - 2) {
        const hs = p.add("room", `${north ? "North" : "South"} Hanging Turret`, [R(hx, hz, hx + h - 1, hz + h - 1)], { hanging: true });
        p.link(ms, hs, dw(o, 3));
      }
    }
    p.entranceSides = o.entrances;
    return p;
  }
  var GROUND = { ROAD: 1, LINE: 2, WALK: 3, YARD: 4, GREEN: 5, PATH: 6, PLAZA: 7, MOAT: 8 };
  var G = GROUND;
  function district(W2, L) {
    const p = new Plan(W2, L);
    p.ground = new Uint8Array(W2 * L);
    p.occ = new Uint8Array(W2 * L);
    p.roads = [];
    p.doorEach = p.noHalls = p.frontDoors = p.noCourts = p.district = true;
    p.entranceSides = [];
    p.bld = 0;
    return p;
  }
  var gIn = (p, x, z) => x >= 0 && z >= 0 && x < p.W && z < p.L;
  function paint(p, r, g, only = null) {
    for (let z = Math.max(0, r.z0); z <= Math.min(p.L - 1, r.z1); z++) for (let x = Math.max(0, r.x0); x <= Math.min(p.W - 1, r.x1); x++) {
      const i = x + z * p.W;
      if (!only || only(p.ground[i])) p.ground[i] = g;
    }
  }
  function disc(p, cx, cz, rad, g, only = null) {
    for (let z = Math.floor(cz - rad); z <= Math.ceil(cz + rad); z++) for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++)
      if (gIn(p, x, z) && Math.hypot(x - cx, z - cz) <= rad + 0.3 && (!only || only(p.ground[x + z * p.W]))) p.ground[x + z * p.W] = g;
  }
  var road = (p, r, axis, wk = 1, line = true) => {
    if (valid(r)) p.roads.push({ r, axis, wk, line });
  };
  function paveRoads(p) {
    const asphalt = ({ r, axis, wk }) => axis === "x" ? R(r.x0, r.z0 + wk, r.x1, r.z1 - wk) : R(r.x0 + wk, r.z0, r.x1 - wk, r.z1);
    for (const rd of p.roads) paint(p, rd.r, G.WALK, (g) => g !== G.ROAD && g !== G.LINE);
    for (const rd of p.roads) paint(p, asphalt(rd), G.ROAD);
  }
  function lot(p, r) {
    paint(p, r, G.ROAD);
    const horiz = rw(r) >= rl(r), depth = horiz ? rl(r) : rw(r), len = horiz ? rw(r) : rl(r);
    if (depth < 7 || len < 4) return;
    const rows = depth >= 14 ? [0, depth - 5] : [0];
    for (const o0 of rows) for (let t = 1; t < len - 1; t += 3) for (let d = 0; d < 4; d++) {
      const off = o0 === 0 ? d : depth - 1 - d;
      if (horiz) paint(p, R(r.x0 + t, r.z0 + off, r.x0 + t, r.z0 + off), G.LINE);
      else paint(p, R(r.x0 + off, r.z0 + t, r.x0 + off, r.z0 + t), G.LINE);
    }
  }
  function park(p, r) {
    paint(p, r, G.GREEN);
    const cx = r.x0 + r.x1 >> 1, cz = r.z0 + r.z1 >> 1;
    paint(p, R(cx - 1, r.z0, cx, r.z1), G.PATH);
    paint(p, R(r.x0, cz - 1, r.x1, cz), G.PATH);
    if (rw(r) >= 9 && rl(r) >= 9) paint(p, R(cx - 2, cz - 2, cx + 2, cz + 2), G.PLAZA);
  }
  function canBuild(p, r, m = 1) {
    if (r.x0 < 1 || r.z0 < 1 || r.x1 > p.W - 2 || r.z1 > p.L - 2 || rw(r) < 5 || rl(r) < 5) return false;
    for (let z = r.z0 - 1 - m; z <= r.z1 + 1 + m; z++) for (let x = r.x0 - 1 - m; x <= r.x1 + 1 + m; x++) {
      if (!gIn(p, x, z)) continue;
      const i = x + z * p.W;
      if (p.occ[i]) return false;
      const wall = x >= r.x0 - 1 && x <= r.x1 + 1 && z >= r.z0 - 1 && z <= r.z1 + 1;
      if (wall && p.ground[i] && p.ground[i] !== G.GREEN && p.ground[i] !== G.YARD) return false;
    }
    return true;
  }
  function building(p, r, front, rand, o, opt = {}) {
    if (!canBuild(p, r, 0)) return null;
    const along = front === "N" || front === "S" ? "x" : "z";
    const len = along === "x" ? rw(r) : rl(r);
    let lens;
    if (opt.office && len >= 18) {
      const ow = 5 + Math.floor(rand() * 3);
      lens = rand() < 0.5 ? [len - ow - 1, ow] : [ow, len - ow - 1];
    } else {
      let k = Math.max(1, Math.min(opt.parts ?? 2, Math.floor((len + 1) / 6)));
      k = 1 + Math.floor(rand() * k);
      lens = k > 1 ? splitLen(len, k, rand, 0.35) : [len];
      if (lens.some((v) => v < 5)) lens = [len];
      const deep = along === "x" ? rl(r) : rw(r);
      if (o.run && lens.length > 1 && (Math.max(Math.max(...lens), deep) < o.run || o.deep && Math.max(...lens) < o.deep)) lens = [len];
    }
    const bld = ++p.bld, names = opt.names || ["Building"];
    const main = lens.indexOf(Math.max(...lens));
    const spaces = [];
    let t = along === "x" ? r.x0 : r.z0, other = 0;
    for (let k = 0; k < lens.length; k++) {
      const rect = along === "x" ? R(t, r.z0, t + lens[k] - 1, r.z1) : R(r.x0, t, r.x1, t + lens[k] - 1);
      const name = k === main ? names[0] : names[1 + other++ % Math.max(1, names.length - 1)] || names[0];
      spaces.push(p.add("room", name, [rect], { bld, ...k === main ? { door: [front], doorWidth: opt.doorWidth } : {} }));
      t += lens[k] + 1;
    }
    for (let k = 1; k < spaces.length; k++) p.link(spaces[k - 1], spaces[k], dw(o, along === "x" ? rl(r) : rw(r)));
    for (let z = r.z0 - 1; z <= r.z1 + 1; z++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) if (gIn(p, x, z)) p.occ[x + z * p.W] = 1;
    return spaces[main];
  }
  function runs(a, b, m, gap, min, rand) {
    const len = b - a + 1;
    m = Math.max(0, Math.min(m, Math.floor((len + gap) / (min + gap))));
    if (!m) return [];
    const free = len - gap * (m - 1), w = [];
    for (let i = 0; i < m; i++) w.push(1 + (rand() * 2 - 1) * 0.3);
    const sum = w.reduce((s, v) => s + v, 0);
    let parts = w.map((v) => Math.max(min, Math.floor(free * v / sum)));
    let left = free - parts.reduce((s, v) => s + v, 0);
    for (let i = 0; left > 0; i = (i + 1) % m, left--) parts[i]++;
    while (left < 0) {
      const i = parts.indexOf(Math.max(...parts));
      parts[i]--;
      left++;
    }
    const out = [];
    for (let i = 0, s = a; i < m; i++) {
      out.push([s, s + parts[i] - 1]);
      s += parts[i] + gap;
    }
    return out;
  }
  var roadW = (o) => clamp(o.corridor + 1, 4, 9);
  var pick = (a, rand) => a[Math.floor(rand() * a.length)];
  var uv = (horiz, u0, v0, u1, v1) => horiz ? R(u0, v0, u1, v1) : R(v0, u0, v1, u1);
  var sideOf = (horiz, towardLowV) => horiz ? towardLowV ? "N" : "S" : towardLowV ? "W" : "E";
  function genWarehouse(W2, L, n, o, rand) {
    const p = district(W2, L);
    const horiz = W2 >= L, U = horiz ? W2 : L, V = horiz ? L : W2;
    const RD = roadW(o) + 2, YD = 4 + Math.floor(rand() * 3), ALLEY = 3;
    let D = clamp(Math.round(V * 0.16), 7, 14);
    const cw = RD, east = rand() < 0.5, c0 = east ? U - cw : 0;
    road(p, uv(horiz, c0, 0, c0 + cw - 1, V - 1), horiz ? "z" : "x");
    const ua = east ? 1 : cw + 1, ub = east ? U - cw - 2 : U - 2;
    const rows = [];
    let v = 1;
    for (let guard = 0; guard < 20; guard++) {
      const need2 = D + 1 + YD + RD + YD + 1 + D;
      if (v + need2 - 1 <= V - 2) {
        const rv = v + D + 1 + YD;
        road(p, uv(horiz, 0, rv, U - 1, rv + RD - 1), horiz ? "x" : "z");
        paint(p, uv(horiz, ua - 1, v + D + 1, ub + 1, rv - 1), G.YARD);
        paint(p, uv(horiz, ua - 1, rv + RD, ub + 1, rv + RD + YD - 1), G.YARD);
        rows.push({ v0: v, v1: v + D - 1, front: sideOf(horiz, false) }, { v0: rv + RD + YD + 1, v1: rv + RD + YD + D, front: sideOf(horiz, true) });
        v += need2 + 1 + ALLEY + 1;
        continue;
      }
      const need1 = D + 1 + YD + RD;
      if (v + need1 - 1 <= V - 1) {
        const rv = v + D + 1 + YD;
        road(p, uv(horiz, 0, rv, U - 1, Math.min(V - 1, rv + RD - 1)), horiz ? "x" : "z");
        paint(p, uv(horiz, ua - 1, v + D + 1, ub + 1, rv - 1), G.YARD);
        rows.push({ v0: v, v1: v + D - 1, front: sideOf(horiz, false) });
      } else if (!rows.length && D > 5) {
        D--;
        continue;
      }
      break;
    }
    const per = Math.max(1, Math.round(n / Math.max(1, rows.length)));
    for (const row of rows) for (const [a, b] of runs(ua, ub, per, 4, 9, rand))
      building(p, uv(horiz, a, row.v0, b, row.v1), row.front, rand, o, { office: true, names: ["Warehouse", "Office"], doorWidth: clamp(Math.max(o.door, 4), 2, 6) });
    paveRoads(p);
    return p;
  }
  function genIndustrial(W2, L, n, o, rand) {
    const p = district(W2, L);
    const horiz = W2 >= L, U = horiz ? W2 : L, V = horiz ? L : W2;
    const RD = roadW(o) + 4, SP = roadW(o);
    const two = V >= 2 * 16 + RD + 2;
    const r0 = two ? Math.floor((V - RD) / 2) : V - RD - 1;
    road(p, uv(horiz, 0, r0, U - 1, r0 + RD - 1), horiz ? "x" : "z", 2);
    const sides = two ? [[1, r0 - 1, false], [r0 + RD, V - 2, true]] : [[1, r0 - 1, false]];
    const plots = Math.max(1, Math.round(n / sides.length / 1.5));
    for (const [s0, s1, far] of sides) {
      const spans = runs(1, U - 2, plots, SP + 2, 14, rand);
      spans.forEach(([a, b], k) => {
        if (k < spans.length - 1 && k % 2 === 0) {
          const sa = b + 2;
          road(p, far ? uv(horiz, sa, r0 + RD, sa + SP - 1, V - 1) : uv(horiz, sa, 0, sa + SP - 1, r0 - 1), horiz ? "z" : "x", 0, false);
        }
        const depth = s1 - s0 + 1, yd = 4 + Math.floor(rand() * 4);
        const bd = clamp(Math.floor((depth - yd - 2) * (0.6 + rand() * 0.35)), 6, 22);
        const yv0 = far ? s0 : s1 - yd + 1, yv1 = far ? s0 + yd - 1 : s1;
        paint(p, uv(horiz, a, yv0, b, yv1), G.YARD);
        const hv0 = far ? yv1 + 2 : yv0 - 1 - bd, hv1 = hv0 + bd - 1;
        const twin = b - a + 1 >= 26 && rand() < 0.4;
        const fr = sideOf(horiz, far);
        for (const [x0, x1] of twin ? runs(a + 1, b - 1, 2, 4, 9, rand) : [[a + 1, b - 1]])
          building(p, uv(horiz, x0, hv0, x1, hv1), fr, rand, o, twin ? { names: ["Workshop", "Store"] } : { parts: 3, names: ["Factory Hall", "Control Room", "Assembly", "Storage", "Boiler House"] });
        const bv0 = far ? hv1 + 2 : s0, bv1 = far ? s1 : hv0 - 2;
        if (bv1 - bv0 >= 3) paint(p, uv(horiz, a, bv0, b, bv1), G.YARD);
      });
    }
    paveRoads(p);
    return p;
  }
  function genCity(W2, L, n, o, rand) {
    const p = district(W2, L);
    const RD = roadW(o) + 2;
    const fit = (len) => {
      let best = 1;
      for (let c = 1; c < 12; c++) {
        const b = (len - (c + 1) * RD) / c;
        if (b >= 15) best = c;
      }
      return best;
    };
    const lines2 = (len, c) => {
      const rs = runs(RD, len - RD - 1, c, RD, 12, rand);
      return rs;
    };
    const xs = lines2(W2, fit(W2)), zs = lines2(L, fit(L));
    const xr = [[0, RD - 1], ...xs.map(([, b]) => [b + 1, b + RD])], zr = [[0, RD - 1], ...zs.map(([, b]) => [b + 1, b + RD])];
    for (const [a, b] of xr) road(p, R(a, 0, Math.min(W2 - 1, b), L - 1), "z");
    for (const [a, b] of zr) road(p, R(0, a, W2 - 1, Math.min(L - 1, b)), "x");
    const blocks2 = [];
    for (const [z0, z1] of zs) for (const [x0, x1] of xs) blocks2.push({ x0, z0, x1, z1 });
    const order = blocks2.map((b, i) => ({ b, d: Math.hypot((b.x0 + b.x1) / 2 - W2 / 2, (b.z0 + b.z1) / 2 - L / 2) + rand() * 4 })).sort((a, b) => a.d - b.d);
    let built = 0, blocksBuilt = 0;
    order.forEach(({ b }, k) => {
      const want = n - built, roll = rand();
      const use = k === 0 || want > 0 && roll < 0.68 || blocksBuilt < Math.ceil((k + 1) / 2) ? "build" : roll < 0.8 ? "lot" : roll < 0.93 ? "park" : "plaza";
      if (use === "lot") return lot(p, b);
      if (use === "park") return park(p, b);
      if (use === "plaza") {
        paint(p, b, G.PLAZA);
        return;
      }
      blocksBuilt++;
      const inner = R(b.x0 + 1, b.z0 + 1, b.x1 - 1, b.z1 - 1);
      const cs = runs(inner.x0, inner.x1, rw(inner) >= 26 && rand() < 0.7 ? 2 : 1, 4, 9, rand);
      const rs = runs(inner.z0, inner.z1, rl(inner) >= 26 && rand() < 0.7 ? 2 : 1, 4, 9, rand);
      for (const [z0, z1] of rs) for (const [x0, x1] of cs) {
        const fronts = [z0 === inner.z0 && "N", z1 === inner.z1 && "S", x0 === inner.x0 && "W", x1 === inner.x1 && "E"].filter(Boolean);
        const r = R(x0, z0, x1, z1);
        if (building(p, r, pick(fronts, rand), rand, o, { parts: 3, names: [pick(["Tower", "Office Block", "Apartments", "Department Store", "Hotel"], rand), "Lobby", "Shop", "Cafe", "Office"] })) built++;
      }
      paint(p, b, G.WALK, (g) => !g);
    });
    paveRoads(p);
    return p;
  }
  function stroke(p, pts, w, g) {
    const h = w - 1 >> 1;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      paint(p, R(Math.min(ax, bx) - h, Math.min(az, bz) - h, Math.max(ax, bx) - h + w - 1, Math.max(az, bz) - h + w - 1), g);
    }
  }
  function lineHouses(p, path, w, rand, o, count, opt) {
    let placed = 0;
    for (let i = 1; i < path.length && placed < count; i++) {
      const [ax, az] = path[i - 1], [bx, bz] = path[i];
      const horiz = az === bz, len = Math.abs(horiz ? bx - ax : bz - az), dir = Math.sign(horiz ? bx - ax : bz - az);
      const h = w - 1 >> 1;
      for (let t = 3; t < len - 3 && placed < count; t += opt.step()) {
        const cx = horiz ? ax + dir * t : ax, cz = horiz ? az : az + dir * t;
        for (const side2 of rand() < 0.5 ? [-1, 1] : [1, -1]) {
          const fw = Math.max(opt.width(), o.run), d = Math.max(opt.depth(), o.deep), set2 = opt.setback;
          let r, front;
          if (horiz) {
            const zEdge = side2 < 0 ? cz - h - 1 - set2 - 1 : cz - h + w + set2 + 1;
            r = side2 < 0 ? R(cx - (fw >> 1), zEdge - d + 1, cx - (fw >> 1) + fw - 1, zEdge) : R(cx - (fw >> 1), zEdge, cx - (fw >> 1) + fw - 1, zEdge + d - 1);
            front = side2 < 0 ? "S" : "N";
          } else {
            const xEdge = side2 < 0 ? cx - h - 1 - set2 - 1 : cx - h + w + set2 + 1;
            r = side2 < 0 ? R(xEdge - d + 1, cz - (fw >> 1), xEdge, cz - (fw >> 1) + fw - 1) : R(xEdge, cz - (fw >> 1), xEdge + d - 1, cz - (fw >> 1) + fw - 1);
            front = side2 < 0 ? "E" : "W";
          }
          if (!canBuild(p, r, 1)) continue;
          const s = building(p, r, front, rand, o, opt.build());
          if (!s) continue;
          placed++;
          if (opt.yard) opt.yard(r, front, s.rects[0]);
          break;
        }
      }
    }
    return placed;
  }
  function genVillage(W2, L, n, o, rand) {
    const p = district(W2, L);
    const cx = W2 >> 1, cz = L >> 1, gr = clamp(Math.round(Math.min(W2, L) * 0.1), 4, 10);
    disc(p, cx, cz, gr + 2, G.PATH);
    disc(p, cx, cz, gr, G.GREEN);
    disc(p, cx, cz, 1.5, G.PLAZA);
    const paths = [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const end = dx ? dx > 0 ? W2 - 1 : 0 : dz > 0 ? L - 1 : 0;
      const start = dx ? cx + dx * (gr + 1) : cz + dz * (gr + 1);
      const mid = Math.round(start + (end - start) * (0.35 + rand() * 0.3)), jog = Math.round((rand() * 2 - 1) * Math.min(W2, L) * 0.12);
      const pts = dx ? [[start, cz], [mid, cz], [mid, cz + jog], [end, cz + jog]] : [[cx, start], [cx, mid], [cx + jog, mid], [cx + jog, end]];
      stroke(p, pts, 3, G.PATH);
      paths.push(pts);
    }
    const hw = Math.max(clamp(Math.round(gr * 1.6), 7, 15), o.run), hd = Math.max(clamp(Math.round(gr * 0.9), 5, 9), o.deep);
    const hz1 = cz - gr - 4;
    building(p, R(cx - (hw >> 1) - (hw >> 2) - 3, hz1 - hd + 1, cx - (hw >> 1) - (hw >> 2) - 3 + hw - 1, hz1), "S", rand, o, { parts: 2, names: ["Village Hall", "Kitchen"] }) || building(p, R(cx + 4, hz1 - hd + 1, cx + 3 + hw, hz1), "S", rand, o, { parts: 2, names: ["Village Hall", "Kitchen"] });
    const garden = (r, front) => {
      const back = { N: R(r.x0, r.z1 + 2, r.x1, r.z1 + 4), S: R(r.x0, r.z0 - 4, r.x1, r.z0 - 2), W: R(r.x1 + 2, r.z0, r.x1 + 4, r.z1), E: R(r.x0 - 4, r.z0, r.x0 - 2, r.z1) }[front];
      paint(p, back, G.GREEN, (g) => !g);
    };
    const per = Math.max(2, Math.ceil((n - 1) / paths.length) + 1);
    for (const pts of paths) lineHouses(p, pts, 3, rand, o, per, {
      step: () => 7 + Math.floor(rand() * 4),
      width: () => 5 + Math.floor(rand() * 4),
      depth: () => 5 + Math.floor(rand() * 3),
      setback: 1,
      build: () => ({ parts: 2, names: [pick(["Cottage", "House", "Smithy", "Bakery", "Inn", "Workshop"], rand), "Bedroom", "Store"] }),
      yard: garden
    });
    paveRoads(p);
    return p;
  }
  function genTown(W2, L, n, o, rand) {
    const p = district(W2, L);
    const RD = roadW(o) + 2;
    paint(p, R(0, 0, W2 - 1, L - 1), G.GREEN);
    const sw = Math.max(11, Math.round(W2 * (W2 < 70 ? 0.28 : 0.34))), sl = Math.max(11, Math.round(L * (L < 70 ? 0.28 : 0.34)));
    const px0 = W2 - sw >> 1, pz0 = L - sl >> 1, px1 = px0 + sw - 1, pz1 = pz0 + sl - 1;
    const nx0 = W2 - RD >> 1, nz0 = L - RD >> 1;
    road(p, R(nx0, 0, nx0 + RD - 1, pz0 - 1), "z");
    road(p, R(nx0, pz1 + 1, nx0 + RD - 1, L - 1), "z");
    road(p, R(0, nz0, px0 - 1, nz0 + RD - 1), "x");
    road(p, R(px1 + 1, nz0, W2 - 1, nz0 + RD - 1), "x");
    paveRoads(p);
    if (sw >= 25 && sl >= 25) building(p, R(px0 + 8, pz0 + 8, px1 - 8, pz1 - 8), rand() < 0.5 ? "N" : "S", rand, o, { parts: 1, names: ["Market Hall"] });
    paint(p, R(px0, pz0, px1, pz1), G.PLAZA);
    const D = Math.max(clamp(Math.round(Math.min(W2, L) * 0.09), 6, 10), o.deep);
    const names = () => ({ parts: 2, names: [pick(["Town Hall", "Shop", "Tavern", "Bank", "Guildhall", "Townhouse", "Library"], rand), "Back Room", "Store"] });
    const row = (a, b, v0, v1, front, axis) => {
      for (const [s, e] of runs(a, b, Math.max(1, Math.round((b - a + 1) / Math.max(11, o.run + 2))), 3, Math.max(6, o.run), rand))
        building(p, axis === "x" ? R(s, v0, e, v1) : R(v0, s, v1, e), front, rand, o, names());
    };
    row(px0 - 1 - D, nx0 - 2, pz0 - 1 - D, pz0 - 2, "S", "x");
    row(nx0 + RD + 1, px1 + 1 + D, pz0 - 1 - D, pz0 - 2, "S", "x");
    row(px0 - 1 - D, nx0 - 2, pz1 + 2, pz1 + 1 + D, "N", "x");
    row(nx0 + RD + 1, px1 + 1 + D, pz1 + 2, pz1 + 1 + D, "N", "x");
    row(pz0 + 2, nz0 - 2, px0 - 1 - D, px0 - 2, "E", "z");
    row(nz0 + RD + 1, pz1 - 2, px0 - 1 - D, px0 - 2, "E", "z");
    row(pz0 + 2, nz0 - 2, px1 + 2, px1 + 1 + D, "W", "z");
    row(nz0 + RD + 1, pz1 - 2, px1 + 2, px1 + 1 + D, "W", "z");
    row(1, pz0 - D - 4, nx0 - 1 - D, nx0 - 2, "E", "z");
    row(1, pz0 - D - 4, nx0 + RD + 1, nx0 + RD + D, "W", "z");
    row(pz1 + D + 4, L - 2, nx0 - 1 - D, nx0 - 2, "E", "z");
    row(pz1 + D + 4, L - 2, nx0 + RD + 1, nx0 + RD + D, "W", "z");
    row(1, px0 - D - 4, nz0 - 1 - D, nz0 - 2, "S", "x");
    row(1, px0 - D - 4, nz0 + RD + 1, nz0 + RD + D, "N", "x");
    row(px1 + D + 4, W2 - 2, nz0 - 1 - D, nz0 - 2, "S", "x");
    row(px1 + D + 4, W2 - 2, nz0 + RD + 1, nz0 + RD + D, "N", "x");
    return p;
  }
  function genSuburb(W2, L, n, o, rand) {
    const p = district(W2, L);
    const horiz = W2 >= L, U = horiz ? W2 : L, V = horiz ? L : W2;
    const RD = roadW(o) + 2, SW = roadW(o);
    const r0 = V - RD >> 1;
    road(p, uv(horiz, 0, r0, U - 1, r0 + RD - 1), horiz ? "x" : "z");
    const streets = [[horiz ? [0, r0 - 1] : [r0 - 1, 0], horiz ? [U - 1, r0 - 1] : [r0 - 1, U - 1]], [horiz ? [0, r0 + RD] : [r0 + RD, 0], horiz ? [U - 1, r0 + RD] : [r0 + RD, U - 1]]];
    const lanes = [];
    const gap = 30 + Math.floor(rand() * 6);
    for (let u = 14 + Math.floor(rand() * 6), k = 0; u < U - 14; u += gap, k++) for (const up of [true, false]) {
      if ((k + (up ? 0 : 1)) % 2 && V < 70) continue;
      const reach = up ? r0 - 1 : V - 1 - (r0 + RD), endV = up ? 6 : V - 7;
      if (reach < 22) continue;
      const a = up ? endV : r0 + RD, b = up ? r0 - 1 : endV;
      road(p, uv(horiz, u, a, u + SW - 1, b), horiz ? "z" : "x", 0, false);
      const cu = u + (SW >> 1), cv = endV;
      lanes.push({ cu, cv, up, a, b });
      const [cx, cz] = horiz ? [cu, cv] : [cv, cu];
      disc(p, cx, cz, 4.5, G.ROAD);
    }
    paveRoads(p);
    for (const l of lanes) {
      const [cx, cz] = horiz ? [l.cu, l.cv] : [l.cv, l.cu];
      disc(p, cx, cz, 4.5, G.ROAD);
      disc(p, cx, cz, 1, G.GREEN);
    }
    const yard = (r, front, dr = r) => {
      const lawn = { N: R(r.x0 - 1, r.z0 - 3, r.x1 + 1, r.z0 - 2), S: R(r.x0 - 1, r.z1 + 2, r.x1 + 1, r.z1 + 3), W: R(r.x0 - 3, r.z0 - 1, r.x0 - 2, r.z1 + 1), E: R(r.x1 + 2, r.z0 - 1, r.x1 + 3, r.z1 + 1) }[front];
      paint(p, lawn, G.GREEN, (g) => !g);
      const w = Math.min(dw(o, o.corridor), front === "N" || front === "S" ? rw(dr) : rl(dr)), mx = dr.x0 + dr.x1 - w + 1 >> 1, mz = dr.z0 + dr.z1 - w + 1 >> 1;
      const drive = { N: R(mx, r.z0 - 3, mx + w - 1, r.z0 - 2), S: R(mx, r.z1 + 2, mx + w - 1, r.z1 + 3), W: R(r.x0 - 3, mz, r.x0 - 2, mz + w - 1), E: R(r.x1 + 2, mz, r.x1 + 3, mz + w - 1) }[front];
      paint(p, drive, G.WALK, (g) => !g || g === G.GREEN);
      const back = { N: R(r.x0, r.z1 + 2, r.x1, r.z1 + 4), S: R(r.x0, r.z0 - 4, r.x1, r.z0 - 2), W: R(r.x1 + 2, r.z0, r.x1 + 4, r.z1), E: R(r.x0 - 4, r.z0, r.x0 - 2, r.z1) }[front];
      paint(p, back, G.GREEN, (g) => !g);
    };
    const house = {
      step: () => 11 + Math.floor(rand() * 3),
      width: () => 7 + Math.floor(rand() * 3),
      depth: () => 6 + Math.floor(rand() * 3),
      setback: 2,
      build: () => ({ parts: 3, names: ["House", "Kitchen", "Bedroom", "Garage"] }),
      yard
    };
    const cwu = clamp(Math.round(U * 0.16), 12, 18), cdv = clamp(Math.round(V * 0.14), 9, 12);
    for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
      const u0 = Math.round(U * t - cwu / 2);
      const up = rand() < 0.5;
      const cands = [
        up ? uv(horiz, u0, r0 - 4 - cdv, u0 + cwu - 1, r0 - 5) : uv(horiz, u0, r0 + RD + 4, u0 + cwu - 1, r0 + RD + 3 + cdv),
        up ? uv(horiz, u0, r0 + RD + 4, u0 + cwu - 1, r0 + RD + 3 + cdv) : uv(horiz, u0, r0 - 4 - cdv, u0 + cwu - 1, r0 - 5)
      ];
      const fronts = up ? [sideOf(horiz, false), sideOf(horiz, true)] : [sideOf(horiz, true), sideOf(horiz, false)];
      const k = cands.findIndex((r) => canBuild(p, r, 1));
      if (k < 0) continue;
      const cc = building(p, cands[k], fronts[k], rand, o, { parts: 2, names: ["Community Centre", "Kitchen", "Office"] });
      if (cc) yard(cands[k], fronts[k], cc.rects[0]);
      break;
    }
    let left = Math.max(2, n - 1);
    for (const l of lanes) {
      const pts = horiz ? [[l.cu, l.a], [l.cu, l.b]] : [[l.a, l.cu], [l.b, l.cu]];
      left -= lineHouses(p, pts, SW, rand, o, Math.max(2, Math.ceil(left / 2)), house);
    }
    for (const pts of streets) if (left > 0) left -= lineHouses(p, pts, 1, rand, o, left, house);
    return p;
  }
  var CASTLE_PLANS = ["keep", "quad", "concentric", "wards"];
  function castleOpts(cfg) {
    const h = Math.imul((cfg.seed | 0) ^ 1540483477, 2654435761) >>> 0;
    const plan = CASTLE_PLANS.includes(cfg.castlePlan) ? cfg.castlePlan : ["keep", "quad"][h % 2];
    const towers = ["round", "square", "mixed", "octagon"].includes(cfg.castleTowers) ? cfg.castleTowers : ["round", "square", "mixed"][(h >>> 8) % 3];
    return { plan, towers, moat: !!cfg.moat, drawbridge: !!cfg.moat && !!cfg.drawbridge, barbican: !!cfg.barbican, flank: !!cfg.flankTowers };
  }
  function genCastle(W2, L, n, o, rand) {
    const p = district(W2, L);
    p.castle = true;
    const { towers, moat, drawbridge, barbican, flank } = o.castle;
    let plan = o.castle.plan;
    const F2 = Math.max(1, o.floors | 0);
    const odd = (v) => v - (1 - v % 2);
    const mw = moat ? Math.min(W2, L) >= 72 ? 4 : 3 : 0;
    const m = moat ? mw + 3 : 2;
    const gw = W2 >= 80 ? 5 : 3;
    const BL = 5;
    const size = Math.min(W2, L);
    const dims = (sz, kind, tMin = 7, fMin = 0) => {
      let T = kind === "outer" ? odd(clamp(Math.round(sz * 0.1), tMin, 13)) : odd(clamp(Math.round(sz * 0.15), tMin, 15));
      const cw = kind === "quad" ? clamp(Math.round(sz * 0.13), 7, 11) : kind === "outer" ? 4 : 4 + Math.floor(rand() * 4);
      if (cw > T - 2) T = odd(cw + 3);
      const Tg = odd(Math.max(7, T - 2)), off = Math.floor((T - cw) / 2);
      return { T, cw, Tg, off, Tf: odd(Math.max(Tg, cw + off, fMin)) };
    };
    const floorsOf = (kind) => {
      const towerF = kind === "quad" ? F2 : F2 > 1 ? Math.max(2, F2 - 1) : 1;
      return { towerF, curtF: Math.max(1, towerF - 1) };
    };
    const gateZ1 = (q, zs1) => {
      const z0 = zs1 - q.off - q.cw + 1, z1 = zs1 - q.off;
      return Math.round((z0 + z1) / 2 - (q.Tg - 1) / 2) + q.Tg - 1;
    };
    const southM = (q) => barbican ? m + Math.max(0, gateZ1(q, L - 2 - m) + 2 + BL - (L - 1 - m)) : m;
    const GAP = 8, oct = towers === "octagon";
    let qo = null, outerBox = null, innerSize = 0;
    if (plan === "concentric") {
      qo = dims(size, "outer", 11, oct ? 9 : 0);
      const mS = southM(qo);
      outerBox = { x0: m + 1, x1: W2 - 2 - m, z0: m + 1, z1: L - 2 - mS };
      innerSize = Math.min(outerBox.x1 - outerBox.x0, outerBox.z1 - outerBox.z0) + 1 - 2 * (qo.T + GAP);
      if (innerSize < 44) plan = "keep";
    }
    if (plan === "wards" && (Math.max(W2, L) < 84 || size < 48)) plan = "keep";
    if (plan !== o.castle.plan) p.castleFell = o.castle.plan;
    const round = (which) => towers === "round" || towers === "mixed" && which === "corner";
    const shapeOf = (which) => towers === "octagon" ? "octagon" : round(which) ? "round" : "rect";
    const occupy = (r) => {
      for (let z = r.z0 - 1; z <= r.z1 + 1; z++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) if (gIn(p, x, z)) p.occ[x + z * W2] = 1;
    };
    const tower = (name, r, shape, fl) => {
      occupy(r);
      return p.add("room", name, [r], { bld: ++p.bld, floors: fl, shape, tower: true });
    };
    const inward = { N: "S", S: "N", W: "E", E: "W" };
    const ring = (bx, q, fl, { pre = "", bar = false, c2 = W2, waist = null } = {}) => {
      const { T, cw, Tg, off, Tf } = q, { towerF, curtF } = fl;
      const xw0 = bx.x0, xw1 = bx.x0 + T - 1, xe1 = bx.x1, xe0 = xe1 - T + 1;
      const zn0 = bx.z0, zn1 = bx.z0 + T - 1, zs1 = bx.z1, zs0 = zs1 - T + 1;
      const corner = {
        NW: tower(`${pre}North-West Tower`, R(xw0, zn0, xw1, zn1), shapeOf("corner"), towerF),
        NE: tower(`${pre}North-East Tower`, R(xe0, zn0, xe1, zn1), shapeOf("corner"), towerF),
        SW: tower(`${pre}South-West Tower`, R(xw0, zs0, xw1, zs1), shapeOf("corner"), towerF),
        SE: tower(`${pre}South-East Tower`, R(xe0, zs0, xe1, zs1), shapeOf("corner"), towerF)
      };
      const sideRect = {
        N: R(xw1 + 2, zn0 + off, xe0 - 2, zn0 + off + cw - 1),
        S: R(xw1 + 2, zs1 - off - cw + 1, xe0 - 2, zs1 - off),
        W: R(xw0 + off, zn1 + 2, xw0 + off + cw - 1, zs0 - 2),
        E: R(xe1 - off - cw + 1, zn1 + 2, xe1 - off, zs0 - 2)
      };
      const sideName = { N: `${pre}North`, S: `${pre}South`, W: `${pre}West`, E: `${pre}East` };
      const curtBld = ++p.bld;
      const stretch = (d, r, a, b, label) => {
        if (!valid(r)) {
          p.link(a, b, dw(o, 2));
          return;
        }
        occupy(r);
        const along = d === "N" || d === "S" ? "x" : "z", len = along === "x" ? rw(r) : rl(r);
        if (cw < 6 || len < 7) {
          const s = p.add("corridor", `${label} Wall Passage`, [r], { bld: curtBld, floors: curtF });
          p.link(a, s, dw(o, cw));
          p.link(s, b, dw(o, cw));
          return;
        }
        const k = Math.max(1, Math.round(len / Math.max(cw * 1.6, 10)));
        const lens = k > 1 ? splitLen(len, k, rand, 0.15) : [len];
        let t = along === "x" ? r.x0 : r.z0, prev = a;
        lens.forEach((ln, i) => {
          const rr = along === "x" ? R(t, r.z0, t + ln - 1, r.z1) : R(r.x0, t, r.x1, t + ln - 1);
          const s = p.add("room", lens.length > 1 ? `${label} Range ${i + 1}` : `${label} Range`, [rr], { bld: curtBld, floors: curtF, door: [inward[d]] });
          p.link(prev, s, dw(o, cw));
          prev = s;
          t += ln + 1;
        });
        p.link(prev, b, dw(o, cw));
      };
      const across = (d, r) => d === "N" ? [r.z0 - off, r.z0 - off + Tf - 1] : d === "S" ? [r.z1 + off - Tf + 1, r.z1 + off] : d === "W" ? [r.x0 - off, r.x0 - off + Tf - 1] : [r.x1 + off - Tf + 1, r.x1 + off];
      const towerAt = (d, r, t0) => {
        const ac = across(d, r);
        return d === "N" || d === "S" ? R(t0, ac[0], t0 + Tf - 1, ac[1]) : R(ac[0], t0, ac[1], t0 + Tf - 1);
      };
      const midT0 = (d, r) => {
        const a0 = d === "N" || d === "S" ? r.x0 : r.z0, a1 = d === "N" || d === "S" ? r.x1 : r.z1;
        return Math.round(a0 + (a1 - a0 + 1) / 2 - Tf / 2);
      };
      const side2 = (d, r, a, b, label, mid) => {
        const along = d === "N" || d === "S" ? "x" : "z", len = along === "x" ? rw(r) : rl(r);
        const k = mid ? 1 : !flank || !valid(r) ? 0 : len >= 3 * 12 + 2 * Tf + 4 ? 2 : len >= 2 * 12 + Tf + 2 ? 1 : 0;
        if (!k) {
          stretch(d, r, a, b, label);
          return null;
        }
        const a0 = along === "x" ? r.x0 : r.z0, a1 = along === "x" ? r.x1 : r.z1;
        let prev = a, from = a0;
        for (let j = 1; j <= k; j++) {
          const t0 = mid ? midT0(d, r) : Math.round(a0 + (a1 - a0 + 1) * j / (k + 1) - Tf / 2);
          const name = mid ? `${label} Waist Tower` : `${label} Flanking Tower${k > 1 ? " " + j : ""}`;
          const ft = tower(name, towerAt(d, r, t0), shapeOf("flank"), towerF);
          stretch(d, along === "x" ? R(from, r.z0, t0 - 2, r.z1) : R(r.x0, from, r.x1, t0 - 2), prev, ft, `${label}${k > 1 || mid ? " " + j : ""}`);
          prev = ft;
          from = t0 + Tf + 1;
        }
        stretch(d, along === "x" ? R(from, r.z0, a1, r.z1) : R(r.x0, from, r.x1, a1), prev, b, `${label}${k > 1 || mid ? " " + (k + 1) : ""}`);
        return mid ? prev : null;
      };
      const waists = [];
      const wN = side2("N", sideRect.N, corner.NW, corner.NE, sideName.N, waist === "ew");
      const wW = side2("W", sideRect.W, corner.NW, corner.SW, sideName.W, waist === "ns");
      const wE = side2("E", sideRect.E, corner.NE, corner.SE, sideName.E, waist === "ns");
      const S = sideRect.S, gx0 = Math.floor((c2 - gw) / 2), gx1 = gx0 + gw - 1;
      const gc = (S.z0 + S.z1) / 2, gz0 = Math.round(gc - (Tg - 1) / 2), gz1 = gz0 + Tg - 1;
      const gtW = R(gx0 - 1 - Tg, gz0, gx0 - 2, gz1), gtE = R(gx1 + 2, gz0, gx1 + 1 + Tg, gz1);
      const wS = waist === "ew" ? towerAt("S", S, midT0("S", S)) : null;
      const withTowers = gtW.x0 - 2 - S.x0 + 1 >= 3 && (wS ? wS.x0 - 2 : S.x1) - (gtE.x1 + 2) + 1 >= 3;
      const gateBld = withTowers ? ++p.bld : curtBld;
      const gate = p.add("corridor", `${pre}Gate Passage`, [withTowers ? R(gx0, gz0, gx1, gz1) : R(gx0, S.z0, gx1, S.z1)], { bld: gateBld, floors: withTowers ? towerF : curtF, door: bar ? ["N"] : ["S", "N"], doorAll: true, doorWidth: gw, gate: true });
      occupy(gate.rects[0]);
      let front = gate.rects[0].z1 + 1;
      if (bar) {
        const bz0 = front + 1, br = R(gx0 - 1, bz0, gx1 + 1, bz0 + BL - 1);
        const b = p.add("corridor", "Barbican", [br], { bld: ++p.bld, floors: 1, door: ["S"], doorAll: true, doorWidth: gw, gate: true, barbican: true });
        occupy(br);
        p.link(gate, b, gw);
        front = br.z1 + 1;
      }
      const nodes = [{ x1: S.x0 - 2, e: corner.SW }];
      if (withTowers) {
        const sq = Tg >= 7 ? shapeOf("gate") : "rect";
        const tw = p.add("room", `${pre}West Gate Tower`, [gtW], { bld: gateBld, floors: towerF, shape: sq, tower: true });
        const te = p.add("room", `${pre}East Gate Tower`, [gtE], { bld: gateBld, floors: towerF, shape: sq, tower: true });
        occupy(gtW);
        occupy(gtE);
        p.link(tw, gate, dw(o, 2));
        p.link(gate, te, dw(o, 2));
        nodes.push({ x0: gtW.x0, x1: gtE.x1, w: tw, e: te });
      } else nodes.push({ x0: gx0, x1: gx1, w: gate, e: gate });
      if (wS) {
        const t = tower(`${sideName.S} Waist Tower`, wS, shapeOf("flank"), towerF);
        nodes.push({ x0: wS.x0, x1: wS.x1, w: t, e: t });
      }
      nodes.push({ x0: S.x1 + 2, w: corner.SE });
      const labels = nodes.length > 3 ? ["South-West", "South-Middle", "South-East"] : ["South-West", "South-East"];
      for (let i = 1; i < nodes.length; i++) stretch("S", R(nodes[i - 1].x1 + 2, S.z0, nodes[i].x0 - 2, S.z1), nodes[i - 1].e, nodes[i].w, pre + labels[i - 1]);
      return {
        corner,
        gate,
        gx0,
        gx1,
        front,
        gateIn: withTowers ? gz0 - 1 : S.z0 - 1,
        curtF,
        towerF,
        waist: waist === "ns" ? [wW, wE] : waist === "ew" ? [wN, nodes[nodes.length - 2].w] : null,
        bailey: { x0: xw1 + 3, x1: xe0 - 3, z0: zn1 + 3, z1: zs0 - 3 }
      };
    };
    const keepIn = (b, front = "S", cz = null) => {
      const bw = b.x1 - b.x0 + 1, bl = b.z1 - b.z0 + 1;
      let r;
      if (front === "S") {
        const kw = Math.min(bw, Math.max(9, Math.round(bw * 0.5))), kl = Math.min(bl - 6, Math.max(9, Math.round(bl * 0.45)));
        if (kw < 9 || kl < 9) return null;
        const kx0 = Math.floor((b.x0 + b.x1 + 1 - kw) / 2), kz0 = b.z0 + Math.max(0, Math.floor((bl - kl) / 4));
        r = R(kx0, kz0, kx0 + kw - 1, kz0 + kl - 1);
      } else {
        const kw = Math.min(bw - 6, Math.max(9, Math.round(bw * 0.5))), kl = Math.min(bl, Math.max(9, Math.round(bl * 0.5)));
        if (kw < 9 || kl < 9) return null;
        const kz0 = clamp(Math.round(cz - kl / 2), b.z0, b.z1 - kl + 1), kx0 = b.x1 - kw + 1 - Math.max(0, Math.floor((bw - kw) / 4));
        r = R(kx0, kz0, kx0 + kw - 1, kz0 + kl - 1);
      }
      const main = building(p, r, front, rand, o, { parts: 3, names: ["Keep", "Solar", "Chapel", "Armoury"] });
      if (!main) return null;
      for (const s of p.spaces) if (s.bld === main.bld) s.floors = F2;
      return front === "S" ? r.z1 + 1 : r.x0 - 1;
    };
    const plaza = (b, cx2, zIn, gx0, gx1) => {
      const cx = cx2 >> 1, cz = b.z0 + b.z1 >> 1, hw = Math.max(2, Math.floor((b.x1 - b.x0) / 6)), hl = Math.max(2, Math.floor((b.z1 - b.z0) / 6));
      paint(p, R(cx - hw, cz - hl, cx + hw, cz + hl), G.PLAZA);
      paint(p, R(gx0, cz + hl + 1, gx1, zIn), G.PATH);
    };
    const hall = (r, front) => {
      const main = building(p, r, front, rand, o, { parts: 2, names: ["Great Hall", "Kitchen", "Stores"] });
      if (main) {
        for (const s of p.spaces) if (s.bld === main.bld) {
          s.floors = Math.max(1, F2 - 1);
          s.hall = true;
        }
      }
    };
    let outer;
    if (plan === "concentric") {
      const ik = rand() < 0.5 ? "keep" : "quad", qi = dims(innerSize, ik, oct || F2 >= 3 ? 11 : 9, oct ? 9 : 0), fi = floorsOf(ik);
      const oT = F2 > 1 ? Math.max(2, fi.curtF) : 1, fo = { towerF: oT, curtF: Math.max(1, oT - 1) };
      outer = ring(outerBox, qo, fo, { pre: "Outer ", bar: barbican });
      paint(p, R(outer.gx0, outer.front, outer.gx1, L - 1), G.PATH);
      const d = qo.T + GAP;
      const inner = ring({ x0: outerBox.x0 + d, x1: outerBox.x1 - d, z0: outerBox.z0 + d, z1: outerBox.z1 - d }, qi, fi, { pre: "Inner " });
      paint(p, R(inner.gx0, inner.front, inner.gx1, outer.gateIn), G.PATH);
      const b = inner.bailey;
      const kf = ik === "quad" ? null : keepIn(b);
      if (kf != null) paint(p, R(inner.gx0, kf, inner.gx1, inner.gateIn), G.PATH);
      else plaza(b, b.x0 + b.x1 + 1, inner.gateIn, inner.gx0, inner.gx1);
    } else if (plan === "wards") {
      const ns = L >= W2;
      const q = dims(size, "keep", oct ? 11 : 7, 11), fl = floorsOf("keep");
      const mS = southM(q), bx = { x0: m + 1, x1: W2 - 2 - m, z0: m + 1, z1: L - 2 - mS };
      const Sx0 = bx.x0 + q.T + 1, Sx1 = bx.x1 - q.T - 1;
      const wx0 = Math.round(Sx0 + (Sx1 - Sx0 + 1) / 2 - q.Tf / 2);
      outer = ring(bx, q, fl, { bar: barbican, waist: ns ? "ns" : "ew", c2: ns ? W2 : Sx0 + wx0 - 1 });
      paint(p, R(outer.gx0, outer.front, outer.gx1, L - 1), G.PATH);
      const b = outer.bailey, [wa, wb] = outer.waist, cw = q.cw, mg = { bld: ++p.bld, floors: fl.curtF };
      if (ns) {
        const cz0 = wa.rects[0].z0 + Math.floor((q.Tf - cw) / 2), cz1 = cz0 + cw - 1;
        const gate = p.add("corridor", "Middle Gate", [R(outer.gx0, cz0, outer.gx1, cz1)], { ...mg, door: ["S", "N"], doorAll: true, doorWidth: gw, gate: true });
        occupy(gate.rects[0]);
        const st = (r, a, c, label) => {
          if (!valid(r)) {
            p.link(a, c, dw(o, 2));
            return;
          }
          occupy(r);
          const s = p.add("corridor", `${label} Wall Passage`, [r], mg);
          p.link(a, s, dw(o, cw));
          p.link(s, c, dw(o, cw));
        };
        st(R(wa.rects[0].x1 + 1 + 1, cz0, outer.gx0 - 2, cz1), wa, gate, "Cross Wall West");
        st(R(outer.gx1 + 2, cz0, wb.rects[0].x0 - 2, cz1), gate, wb, "Cross Wall East");
        paint(p, R(outer.gx0, cz1 + 1, outer.gx1, outer.gateIn), G.PATH);
        const kb = { x0: b.x0, x1: b.x1, z0: b.z0, z1: cz0 - 3 }, wkb = { x0: b.x0, x1: b.x1, z0: cz1 + 3, z1: b.z1 };
        const kf = keepIn(kb);
        if (kf != null) paint(p, R(outer.gx0, kf, outer.gx1, cz0 - 1), G.PATH);
        else plaza(kb, W2, cz0 - 1, outer.gx0, outer.gx1);
        const hw = clamp(Math.round((wkb.x1 - wkb.x0 + 1) * 0.22), 7, 11);
        if (wkb.x0 + hw - 1 <= outer.gx0 - 4 && wkb.z1 - wkb.z0 + 1 - 2 >= 9) hall(R(wkb.x0, wkb.z0 + 1, wkb.x0 + hw - 1, wkb.z1 - 1), "E");
      } else {
        const cx0 = wa.rects[0].x0 + Math.floor((q.Tf - cw) / 2), cx1 = cx0 + cw - 1;
        const za = wa.rects[0].z1 + 2, zb = wb.rects[0].z0 - 2, mz0 = Math.floor((za + zb + 1 - gw) / 2), mz1 = mz0 + gw - 1;
        const gate = p.add("corridor", "Middle Gate", [R(cx0, mz0, cx1, mz1)], { ...mg, door: ["W", "E"], doorAll: true, doorWidth: gw });
        occupy(gate.rects[0]);
        const st = (r, a, c, label) => {
          if (!valid(r)) {
            p.link(a, c, dw(o, 2));
            return;
          }
          occupy(r);
          const s = p.add("corridor", `${label} Wall Passage`, [r], mg);
          p.link(a, s, dw(o, cw));
          p.link(s, c, dw(o, cw));
        };
        st(R(cx0, za, cx1, mz0 - 2), wa, gate, "Cross Wall North");
        st(R(cx0, mz1 + 2, cx1, zb), gate, wb, "Cross Wall South");
        paint(p, R(outer.gx0, mz0, outer.gx1, outer.gateIn), G.PATH);
        paint(p, R(outer.gx0, mz0, cx0 - 1, mz1), G.PATH);
        const kb = { x0: cx1 + 3, x1: b.x1, z0: b.z0, z1: b.z1 }, wkb = { x0: b.x0, x1: cx0 - 3, z0: b.z0, z1: b.z1 };
        const kf = keepIn(kb, "W", (mz0 + mz1) / 2);
        if (kf != null) paint(p, R(cx1 + 1, mz0, kf, mz1), G.PATH);
        else {
          paint(p, R(cx1 + 1, mz0, kb.x0 + 1, mz1), G.PATH);
          plaza(kb, kb.x0 + kb.x1 + 1, 0, 1, 0);
        }
        const hd = clamp(Math.round((wkb.z1 - wkb.z0 + 1) * 0.25), 7, 11);
        if (wkb.z0 + hd - 1 <= mz0 - 4 && wkb.x1 - wkb.x0 + 1 - 2 >= 9) hall(R(wkb.x0 + 1, wkb.z0, wkb.x1 - 1, wkb.z0 + hd - 1), "S");
      }
    } else {
      const q = dims(size, plan), fl = floorsOf(plan);
      const mS = southM(q);
      outer = ring({ x0: m + 1, x1: W2 - 2 - m, z0: m + 1, z1: L - 2 - mS }, q, fl, { bar: barbican });
      paint(p, R(outer.gx0, outer.front, outer.gx1, L - 1), G.PATH);
      const kf = plan === "keep" ? keepIn(outer.bailey) : null;
      if (kf != null) paint(p, R(outer.gx0, kf, outer.gx1, outer.gateIn), G.PATH);
      else plaza(outer.bailey, W2, outer.gateIn, outer.gx0, outer.gx1);
    }
    if (moat) {
      for (let z = 1; z <= L - 2; z++) for (let x = 1; x <= W2 - 2; x++)
        if (x <= mw || x >= W2 - 1 - mw || z <= mw || z >= L - 1 - mw) p.ground[x + z * W2] = G.MOAT;
      const cross = R(outer.gx0, L - 1 - mw, outer.gx1, L - 2);
      if (drawbridge) p.bridge = { ...cross, front: outer.front };
      else paint(p, cross, G.PATH);
      p.moat = { width: mw };
    }
    return p;
  }
  function castleFloor(g, k) {
    const { W: W2, L } = g, N = W2 * L;
    const keep = g.spaces.map((s) => s.area > 0 && (s.floors || 1) > k);
    const type = g.type.slice(), sid = g.sid.slice();
    for (let i = 0; i < N; i++) if (sid[i] >= 0 && !keep[sid[i]]) {
      type[i] = OUT;
      sid[i] = -1;
    }
    const at = (x, z) => x + z * W2, inb = (x, z) => x >= 0 && z >= 0 && x < W2 && z < L;
    for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      const i = at(x, z);
      if (type[i] !== WALL && type[i] !== DOOR) continue;
      let near = false;
      for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) if (inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === FLOOR) {
        near = true;
        break;
      }
      if (!near) type[i] = OUT;
      else if (type[i] === DOOR && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === FLOOR)) type[i] = WALL;
    }
    const spaces = g.spaces.map((s, j) => ({ ...s, area: keep[j] ? s.area : 0, box: keep[j] ? s.box : null }));
    const doors = g.doors.filter((d) => keep[d.a] || keep[d.b]);
    return { ...g, type, sid, spaces, doors, courts: [], unreachable: [], warnings: [], ground: null };
  }
  var STYLES = {
    cross: { label: "Cross (hub with four arms and corner labs)", gen: genCross, sym: true },
    ring: { label: "Ring (core, ring corridor, rooms around the edge)", gen: genRing, sym: true },
    spine: { label: "Spine (central corridor with rooms both sides)", gen: genSpine, sym: true },
    grid: { label: "Campus grid (blocks of rooms between streets)", gen: genGrid, sym: true },
    pavilion: { label: "Pavilions (separate rooms joined by hallways)", gen: genPavilions },
    tower: { label: "Wizard towers (a round tower and turrets, rising floor on floor)", gen: genTowers, round: true, repeat: true, spiral: true, sym: true, mirrorAxis: "x" },
    warehouse: { label: "Warehouse district (warehouses on loading yards along service roads)", gen: genWarehouse, district: true, sym: true },
    industrial: { label: "Industrial zone (factories with yards along a main road)", gen: genIndustrial, district: true, sym: true },
    city: { label: "Cityscape (street grid with buildings, parking lots and parks)", gen: genCity, district: true, sym: true },
    village: { label: "Village (cottages along paths round a green)", gen: genVillage, district: true },
    town: { label: "Town square (buildings round a market square)", gen: genTown, district: true, sym: true },
    suburb: { label: "Suburb (houses with lawns along cul-de-sacs)", gen: genSuburb, district: true },
    castle: { label: "Castle (curtain wall, towers and a gatehouse round a bailey)", gen: genCastle, district: true, castle: true }
  };
  function generate(cfg, mask = null, atrium = null) {
    let W2 = clamp(cfg.width | 0, 24, 300), L = clamp(cfg.length | 0, 24, 300);
    if (cfg.oddRooms) {
      W2 = oddSize(W2);
      L = oddSize(L);
    }
    const o = { corridor: clamp(cfg.corridor | 0, 2, 9), door: clamp(cfg.door | 0, 1, 9), hall: clamp(cfg.hall | 0 || 6, 1, 40), noHalls: !!cfg.noHalls, roomShape: cfg.roomShape || "rect", seed: cfg.seed | 0, entrances: cfg.entrances || ["N", "S", "E", "W"], center: cfg.center || "hub", sym: false, hang: cfg.hang | 0 };
    const up = (cfg.floors | 0) > 1 ? Math.max(3, cfg.storeyH | 0 || 6) + 1 + (cfg.service ? clamp(cfg.serviceH | 0 || 2, 1, 4) : 0) : 0;
    const down = cfg.basement ? Math.max(2, cfg.basementH | 0) + 1 : 0;
    o.run = Math.max(up, down) ? Math.max(up, down) + 4 : 0;
    o.odd = !!cfg.oddRooms;
    o.deep = 0;
    const rand = rng(cfg.seed || 1);
    const style = STYLES[cfg.style] || STYLES.cross;
    o.sym = style.sym ? symAxes(cfg, W2, L, style) : null;
    if (style.round) o.roomShape = "round";
    if (style.castle) {
      o.castle = castleOpts(cfg);
      o.floors = cfg.floors | 0;
    }
    const plan = style.gen(W2, L, clamp(cfg.rooms | 0, 1, 40), o, rand);
    return rasterize(plan, o, mask, atrium);
  }
  var oddSize = (n) => n % 2 ? n : n < 300 ? n + 1 : n - 1;
  function symAxes(cfg, W2 = cfg.width | 0, L = cfg.length | 0, style = STYLES[cfg.style] || STYLES.cross) {
    if (cfg.symmetric) return ["x", "z"];
    if (!cfg.mirror) return null;
    return [style.mirrorAxis || (W2 > L ? "x" : L > W2 ? "z" : (cfg.seed | 0) >> 2 & 1 ? "z" : "x")];
  }
  var isBuilt = (t) => t === FLOOR || t === WALL || t === DOOR || t === VOID;
  function insideOf(below) {
    const { W: W2, L, type } = below;
    const m = new Uint8Array(W2 * L);
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
      let ok = true;
      for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1; dx++) if (!isBuilt(type[x + dx + (z + dz) * W2])) {
        ok = false;
        break;
      }
      m[x + z * W2] = ok ? 1 : 0;
    }
    return m;
  }
  function grown(lay, d) {
    const { W: W2, L, type } = lay;
    const t = new Uint8Array(W2 * L);
    for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      if (!isBuilt(type[x + z * W2])) continue;
      for (let dz = -d; dz <= d; dz++) for (let dx = -d; dx <= d; dx++) {
        const nx = x + dx, nz = z + dz;
        if (nx >= 0 && nz >= 0 && nx < W2 && nz < L) t[nx + nz * W2] = FLOOR;
      }
    }
    return { W: W2, L, type: t };
  }
  function padLay(lay, d) {
    if (!d) return lay;
    const W2 = lay.W + 2 * d, L = lay.L + 2 * d, N = W2 * L;
    const type = new Uint8Array(N), sid = new Int16Array(N).fill(-1);
    const mv = (i) => i % lay.W + d + ((i / lay.W | 0) + d) * W2;
    const ground = lay.ground ? new Uint8Array(N) : null;
    for (let i = 0; i < lay.W * lay.L; i++) {
      type[mv(i)] = lay.type[i];
      sid[mv(i)] = lay.sid[i];
      if (ground) ground[mv(i)] = lay.ground[i];
    }
    const shift = (c) => [c[0] + d, c[1] + d];
    const spaces = lay.spaces.map((s) => ({
      ...s,
      rects: (s.rects || []).map((r) => ({ x0: r.x0 + d, z0: r.z0 + d, x1: r.x1 + d, z1: r.z1 + d })),
      box: s.box && { x0: s.box.x0 + d, z0: s.box.z0 + d, x1: s.box.x1 + d, z1: s.box.z1 + d },
      round: s.round && { ...s.round, ax: s.round.ax + d, az: s.round.az + d, bx: s.round.bx + d, bz: s.round.bz + d }
    }));
    return {
      ...lay,
      W: W2,
      L,
      type,
      sid,
      spaces,
      pad: d,
      ground,
      doors: lay.doors.map((dr) => ({ ...dr, cells: dr.cells.map(shift) })),
      entrances: lay.entrances.map((e) => ({ ...e, cells: e.cells.map(shift) })),
      courts: lay.courts.map((cs) => cs.map(mv))
    };
  }
  function atriumVoid(lay) {
    const live = lay.spaces.filter((s) => s.box && s.area > 0 && s.kind !== "corridor");
    const sp = live.find((s) => s.kind === "hub") || live.sort((a, b2) => b2.area - a.area)[0];
    if (!sp) return null;
    const { W: W2, L } = lay, b = sp.box;
    const w = b.x1 - b.x0 + 1, l = b.z1 - b.z0 + 1;
    const m = Math.max(2, Math.round(Math.min(w, l) * 0.22));
    const x0 = b.x0 + m, x1 = b.x1 - m, z0 = b.z0 + m, z1 = b.z1 - m;
    if (x1 - x0 < 2 || z1 - z0 < 2) return null;
    const cut = Math.floor(Math.min(x1 - x0 + 1, z1 - z0 + 1) / 3);
    const v = new Uint8Array(W2 * L);
    let n = 0;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const i = Math.min(x - x0, x1 - x), j = Math.min(z - z0, z1 - z);
      if (i + j < cut) continue;
      if (lay.type[x + z * W2] !== FLOOR || lay.sid[x + z * W2] !== sp.id) return null;
      v[x + z * W2] = 1;
      n++;
    }
    return n >= 9 ? { void: v, space: sp.id, box: { x0, z0, x1, z1 } } : null;
  }
  function distTo(m, W2, L, cap) {
    const d = new Uint8Array(W2 * L).fill(cap + 1);
    for (let i = 0; i < W2 * L; i++) {
      if (!m[i]) continue;
      const x = i % W2, z = i / W2 | 0;
      for (let dz = -cap; dz <= cap; dz++) for (let dx = -cap; dx <= cap; dx++) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= W2 || nz >= L) continue;
        const k = Math.max(Math.abs(dx), Math.abs(dz)), j = nx + nz * W2;
        if (k < d[j]) d[j] = k;
      }
    }
    return d;
  }
  function generateUpper(cfg, below, tries = 12, opt = {}) {
    const { W: W2, L } = below;
    const d = opt.overhang | 0;
    let base = insideOf(below);
    if (d > 0) {
      const a = insideOf(grown(below, d)), g = insideOf(grown(opt.ground || below, d));
      base = a.map((v, i) => v && g[i] ? 1 : 0);
    }
    if (opt.keep) base = base.map((v, i) => v && opt.keep[i] ? 1 : 0);
    let mask = base, atrium = null;
    if (opt.atrium) {
      const ring = Math.max(2, opt.ring | 0 || 3);
      const dist2 = distTo(opt.atrium, W2, L, ring + 2);
      mask = base.map((v, i) => v && dist2[i] > ring + 1 ? 1 : 0);
      atrium = { void: opt.atrium, dist: dist2, ring, base };
    }
    let best = null;
    for (let t = 0; t < tries; t++) {
      const seed = (cfg.seed | 0) + t * 7919;
      const g = generate({ ...cfg, width: W2, length: L, seed }, mask, atrium);
      const rooms = g.spaces.filter((s) => s.area > 0 && s.kind !== "corridor").length;
      g.seedUsed = seed;
      const score = g.unreachable.length * 1e3 + (g.oddLeft || 0) * 50 - rooms;
      if (!best || score < best.score) best = { g, score };
      if (!g.unreachable.length && rooms > 0 && !g.oddLeft) break;
    }
    return best.g;
  }
  var MIN_ROOM = { side: 4, area: 20 };
  function usable(lay, s) {
    const { W: W2, L, type, sid } = lay;
    if (s.area < MIN_ROOM.area || !s.box) return false;
    const k = MIN_ROOM.side, b = s.box;
    for (let z = b.z0; z + k - 1 <= b.z1; z++) for (let x = b.x0; x + k - 1 <= b.x1; x++) {
      let ok = true;
      for (let dz = 0; dz < k && ok; dz++) for (let dx = 0; dx < k; dx++) {
        const i = x + dx + (z + dz) * W2;
        if (type[i] !== FLOOR || sid[i] !== s.id) {
          ok = false;
          break;
        }
      }
      if (ok) return true;
    }
    return false;
  }
  function rasterize(plan, o, mask = null, atrium = null) {
    const { W: W2, L } = plan;
    const N = W2 * L;
    const type = new Uint8Array(N), sid = new Int16Array(N).fill(-1);
    const at = (x, z) => x + z * W2;
    const inb = (x, z) => x >= 0 && z >= 0 && x < W2 && z < L;
    const warnings = [];
    const fitW = (w, span) => !o.sym || (span - w) % 2 === 0 ? w : w + 1 <= span ? w + 1 : Math.max(1, w - 1);
    for (const s of plan.spaces) {
      let area = 0;
      for (const r of s.rects) {
        for (let z = Math.max(1, r.z0); z <= Math.min(L - 2, r.z1); z++) for (let x = Math.max(1, r.x0); x <= Math.min(W2 - 2, r.x1); x++) {
          const i = at(x, z);
          if (mask && !mask[i]) continue;
          if (type[i] === FLOOR && sid[i] !== s.id) {
            const other = plan.spaces[sid[i]];
            if (!(other.kind === "corridor" && s.kind === "corridor")) continue;
          }
          type[i] = FLOOR;
          sid[i] = s.id;
          area++;
        }
      }
      s.area = area;
    }
    if (mask) {
      clipCleanup();
      grow();
      clipCleanup();
      mergeSmall();
    }
    if (atrium) {
      const g = paintAtrium();
      grow((s) => s === g, (i) => atrium.base[i]);
      mergeSmall();
    }
    if (o.sym) symmetrize();
    let oddLeft = 0, oddMoved = false, oddWalls = null;
    if (o.odd) {
      const r = oddRooms({ W: W2, L, type, sid, spaces: plan.spaces, mask, sym: o.sym, ground: plan.ground, links: plan.links });
      oddLeft = r.even.length;
      oddMoved = r.changed.size > 0;
      if (r.walls.length) {
        oddWalls = new Uint8Array(N);
        for (const i of r.walls) oddWalls[i] = 1;
      }
      for (const id of r.changed) {
        const s = plan.spaces[id];
        let x0 = W2, z0 = L, x1 = -1, z1 = -1;
        for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === id) {
          const x = i % W2, z = i / W2 | 0;
          x0 = Math.min(x0, x);
          z0 = Math.min(z0, z);
          x1 = Math.max(x1, x);
          z1 = Math.max(z1, z);
        }
        if (x1 >= 0 && (x1 - x0 + 1) * (z1 - z0 + 1) === s.area) s.rects = [{ x0, z0, x1, z1 }];
      }
    }
    for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      const i = at(x, z);
      if (type[i] === FLOOR || type[i] === VOID) continue;
      let near = false;
      for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === FLOOR) {
          near = true;
          break;
        }
      }
      if (near) type[i] = WALL;
    }
    const doors = [];
    for (const lk of plan.links) {
      const cand = { x: [], z: [] };
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
        const i = at(x, z);
        if (type[i] !== WALL) continue;
        const l = sid[at(x - 1, z)], r = sid[at(x + 1, z)], u = sid[at(x, z - 1)], d = sid[at(x, z + 1)];
        if (l === lk.a && r === lk.b || l === lk.b && r === lk.a) cand.x.push([x, z]);
        if (u === lk.a && d === lk.b || u === lk.b && d === lk.a) cand.z.push([x, z]);
      }
      let best = [];
      for (const ax of ["x", "z"]) {
        const cs = cand[ax];
        const key = ax === "x" ? (c) => c[0] : (c) => c[1];
        const run = ax === "x" ? (c) => c[1] : (c) => c[0];
        const groups = /* @__PURE__ */ new Map();
        for (const c of cs) {
          const k = key(c);
          if (!groups.has(k)) groups.set(k, []);
          groups.get(k).push(c);
        }
        for (const g of groups.values()) {
          g.sort((a, b) => run(a) - run(b));
          let cur = [g[0]];
          for (let j = 1; j <= g.length; j++) {
            if (j < g.length && run(g[j]) === run(g[j - 1]) + 1) cur.push(g[j]);
            else {
              if (cur.length > best.length) best = cur;
              cur = [g[j]];
            }
          }
        }
      }
      if (!best.length && mask) continue;
      if (!best.length) {
        warnings.push(`No shared wall between ${plan.spaces[lk.a].name} and ${plan.spaces[lk.b].name}`);
        continue;
      }
      const w = fitW(Math.min(lk.width, best.length), best.length);
      const st = Math.floor((best.length - w) / 2);
      for (let j = st; j < st + w; j++) {
        const [x, z] = best[j];
        type[at(x, z)] = DOOR;
      }
      doors.push({ a: lk.a, b: lk.b, cells: best.slice(st, st + w) });
    }
    if (mask) reconnect();
    if (o.roomShape !== "rect" || plan.spaces.some((s) => s.shape === "round" || s.shape === "octagon")) roundRooms();
    if (o.sym && (mask || o.roomShape !== "rect")) symmetrize(true);
    const seen = new Uint8Array(N);
    const q = [];
    for (let x = 0; x < W2; x++) {
      q.push(at(x, 0), at(x, L - 1));
    }
    for (let z = 0; z < L; z++) {
      q.push(at(0, z), at(W2 - 1, z));
    }
    for (const i of q) seen[i] = type[i] === OUT || plan.noCourts ? 1 : 0;
    const q2 = q.filter((i) => seen[i]);
    while (q2.length) {
      const i = q2.pop(), x = i % W2, z = i / W2 | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (!inb(nx, nz)) continue;
        const j = at(nx, nz);
        if (!seen[j] && (type[j] === OUT || plan.noCourts && type[j] !== FLOOR)) {
          seen[j] = 1;
          q2.push(j);
        }
      }
    }
    const courts = [];
    for (let i = 0; i < N; i++) if (type[i] === OUT && !seen[i]) type[i] = COURT;
    const cseen = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (type[i] !== COURT || cseen[i]) continue;
      const cells = [i];
      cseen[i] = 1;
      for (let k = 0; k < cells.length; k++) {
        const c = cells[k], x = c % W2, z = c / W2 | 0;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = at(x + dx, z + dz);
          if (inb(x + dx, z + dz) && type[j] === COURT && !cseen[j]) {
            cseen[j] = 1;
            cells.push(j);
          }
        }
      }
      if (cells.length <= 3) cells.forEach((c) => type[c] = WALL);
      else courts.push(cells);
    }
    const entrances = [];
    for (const side2 of plan.entranceSides || []) {
      const cands = [];
      const scan = side2 === "N" || side2 === "S" ? W2 : L;
      for (let t = 1; t < scan - 1; t++) {
        let x, z, dx = 0, dz = 0;
        if (side2 === "N") {
          x = t;
          z = 0;
          dz = 1;
        } else if (side2 === "S") {
          x = t;
          z = L - 1;
          dz = -1;
        } else if (side2 === "W") {
          x = 0;
          z = t;
          dx = 1;
        } else {
          x = W2 - 1;
          z = t;
          dx = -1;
        }
        while (inb(x, z) && type[at(x, z)] === OUT) {
          x += dx;
          z += dz;
        }
        if (!inb(x, z) || type[at(x, z)] !== WALL) continue;
        const ix = x + dx, iz = z + dz;
        if (!inb(ix, iz) || type[at(ix, iz)] !== FLOOR) continue;
        const s = plan.spaces[sid[at(ix, iz)]];
        const depth = side2 === "N" ? z : side2 === "S" ? L - 1 - z : side2 === "W" ? x : W2 - 1 - x;
        cands.push({ t, x, z, s, kind: s.kind, depth });
      }
      if (!cands.length) continue;
      const mid = (scan - 1) / 2;
      const score = (c) => Math.abs(c.t - mid) + c.depth * 1.5 + (c.kind === "room" ? 0.25 : 0);
      const pref = cands.slice().sort((a, b) => score(a) - score(b));
      const c0 = pref[0];
      const run = cands.filter((c) => c.s === c0.s && (side2 === "N" || side2 === "S" ? c.z === c0.z : c.x === c0.x)).map((c) => c.t).sort((a, b) => a - b);
      let lo = c0.t, hi = c0.t;
      while (run.includes(lo - 1)) lo--;
      while (run.includes(hi + 1)) hi++;
      const w = fitW(Math.min(o.corridor, hi - lo + 1, 6), hi - lo + 1);
      const st = Math.round((lo + hi - w + 1) / 2);
      const cells = [];
      for (let t = Math.max(lo, Math.min(st, hi - w + 1)); cells.length < w && t <= hi; t++) {
        const x = side2 === "N" || side2 === "S" ? t : c0.x, z = side2 === "N" || side2 === "S" ? c0.z : t;
        type[at(x, z)] = DOOR;
        cells.push([x, z]);
      }
      entrances.push({ side: side2, cells, space: c0.s.id });
    }
    if (plan.doorEach) for (const s of plan.spaces) {
      if (!s.area || s.kind === "corridor" && !s.door || !s.doorAll && entrances.some((e) => e.space === s.id)) continue;
      if (plan.frontDoors && !s.door) continue;
      const b = s.rects[0];
      let sides = [["N", b.z0], ["S", L - 1 - b.z1], ["W", b.x0], ["E", W2 - 1 - b.x1]].sort((p, q3) => p[1] - q3[1]);
      if (s.door) sides = [...s.door.map((d) => [d]), ...sides.filter(([d]) => !s.door.includes(d))];
      if (s.doorAll) sides = s.door.map((d) => [d]);
      const done = /* @__PURE__ */ new Set();
      let placed = false;
      for (let shrink = 0; shrink < 4 && !placed; shrink++) for (const [side2] of sides) {
        if (done.has(side2)) continue;
        const ns = side2 === "N" || side2 === "S";
        const line = side2 === "N" ? b.z0 - 1 : side2 === "S" ? b.z1 + 1 : side2 === "W" ? b.x0 - 1 : b.x1 + 1;
        const [lo, hi] = ns ? [b.x0, b.x1] : [b.z0, b.z1];
        const w = fitW(Math.min((s.doorWidth || dw(o, o.corridor)) - shrink, hi - lo + 1), hi - lo + 1), t0 = Math.floor((lo + hi - w + 1) / 2);
        if (w < Math.min(2, s.doorWidth || dw(o, o.corridor))) continue;
        const cells = [];
        for (let t = t0; t < t0 + w; t++) cells.push(ns ? [t, line] : [line, t]);
        const outward = ([x, z]) => ns ? [x, z + (side2 === "N" ? -1 : 1)] : [x + (side2 === "W" ? -1 : 1), z];
        const ok = cells.every((c) => {
          const [ox, oz] = outward(c);
          return inb(...c) && type[at(...c)] === WALL && (!inb(ox, oz) || type[at(ox, oz)] === OUT);
        });
        if (!ok) continue;
        for (const c of cells) type[at(...c)] = DOOR;
        entrances.push({ side: side2, cells, space: s.id });
        done.add(side2);
        if (s.doorAll && done.size < sides.length) continue;
        placed = true;
        break;
      }
    }
    if (o.sym) symDoors();
    const live = plan.spaces.filter((s) => s.area > 0);
    const start = live.find((s) => s.kind === "hub") || live.slice().sort((a, b) => b.area - a.area)[0];
    const reach = /* @__PURE__ */ new Set();
    if (start) {
      const vis = new Uint8Array(N);
      const firsts = [start.id, ...plan.doorEach ? entrances.map((e) => e.space) : [], ...plan.district && mask ? plan.spaces.filter((s) => s.door).map((s) => s.id) : []];
      const st = [];
      for (const id of new Set(firsts)) {
        const c = sid.findIndex((v, i) => v === id && type[i] === FLOOR);
        if (c >= 0 && !vis[c]) {
          vis[c] = 1;
          st.push(c);
        }
      }
      while (st.length) {
        const i = st.pop(), x = i % W2, z = i / W2 | 0;
        if (sid[i] >= 0) reach.add(sid[i]);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = at(x + dx, z + dz);
          if (inb(x + dx, z + dz) && !vis[j] && (type[j] === FLOOR || type[j] === DOOR)) {
            vis[j] = 1;
            st.push(j);
          }
        }
      }
    }
    const outside = new Set(plan.doorEach ? entrances.map((e) => e.space) : []);
    const unreachable = plan.spaces.filter((s) => !reach.has(s.id) && !outside.has(s.id) && s.area > 0).map((s) => s.name);
    for (const s of plan.spaces) {
      let x0 = W2, z0 = L, x1 = -1, z1 = -1;
      if (mask || o.sym || oddMoved) {
        for (let i = 0; i < N; i++) if (sid[i] === s.id && type[i] === FLOOR) {
          const x = i % W2, z = i / W2 | 0;
          x0 = Math.min(x0, x);
          z0 = Math.min(z0, z);
          x1 = Math.max(x1, x);
          z1 = Math.max(z1, z);
        }
      } else for (const r of s.rects) {
        x0 = Math.min(x0, r.x0);
        z0 = Math.min(z0, r.z0);
        x1 = Math.max(x1, r.x1);
        z1 = Math.max(z1, r.z1);
      }
      s.box = x1 >= 0 ? { x0, z0, x1, z1 } : null;
    }
    dedupeNames(plan.spaces);
    let ground = null;
    if (plan.ground) {
      ground = plan.ground;
      for (let i = 0; i < N; i++) ground[i] = type[i] !== OUT ? 0 : ground[i] || GROUND.GREEN;
    }
    return {
      W: W2,
      L,
      type,
      sid,
      spaces: plan.spaces,
      doors,
      entrances,
      courts,
      unreachable,
      warnings,
      noHalls: !!plan.noHalls,
      district: !!plan.district,
      ground,
      ...o.odd ? { oddLeft } : {},
      ...plan.moat ? { moat: plan.moat, bridge: plan.bridge || null } : {},
      ...plan.castleFell ? { castleFell: plan.castleFell } : {}
    };
    function roundRooms() {
      const doorsOf = (id) => doors.filter((dr) => dr.a === id || dr.b === id);
      for (const s of plan.spaces) {
        if (s.kind === "corridor" || !s.area || s.shape === "rect") continue;
        const own = s.shape === "round" || s.shape === "octagon";
        if (!own && o.roomShape === "rect") continue;
        if (!own && o.roomShape === "hub" && s.kind !== "hub") continue;
        if (!own && (o.roomShape === "mixed" || o.roomShape === "octmixed") && !roundPick(o.seed, plan.spaces[s.twinOf ?? s.id])) continue;
        let x0 = W2, z0 = L, x1 = -1, z1 = -1;
        for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === s.id) {
          const x = i % W2, z = i / W2 | 0;
          x0 = Math.min(x0, x);
          z0 = Math.min(z0, z);
          x1 = Math.max(x1, x);
          z1 = Math.max(z1, z);
        }
        const w = x1 - x0 + 1, l = z1 - z0 + 1;
        if (x1 < 0 || w * l !== s.area || Math.min(w, l) < 7) continue;
        const r = Math.min(w, l) / 2;
        const ln = w >= l ? { ax: x0 + r, az: z0 + r, bx: x1 + 1 - r, bz: z0 + r } : { ax: x0 + r, az: z0 + r, bx: x0 + r, bz: z1 + 1 - r };
        const keep = new Uint8Array(N);
        const oct = s.shape === "octagon" || !own && (o.roomShape === "octagon" || o.roomShape === "octmixed"), c = Math.round(Math.min(w, l) * 0.29);
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++)
          if (oct ? Math.min(x - x0, x1 - x) + Math.min(z - z0, z1 - z) >= c : segDist(x + 0.5, z + 0.5, ln) <= r + 0.2) keep[at(x, z)] = 1;
        for (const dr of doorsOf(s.id)) for (const [x, z] of dr.cells) {
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            let nx = x + dx, nz = z + dz;
            if (!inb(nx, nz) || type[at(nx, nz)] !== FLOOR || sid[at(nx, nz)] !== s.id) continue;
            while (inb(nx, nz) && sid[at(nx, nz)] === s.id && !keep[at(nx, nz)]) {
              keep[at(nx, nz)] = 1;
              nx += dx;
              nz += dz;
            }
          }
        }
        let area = 0;
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          const i = at(x, z);
          if (keep[i]) {
            area++;
            continue;
          }
          type[i] = OUT;
          sid[i] = -1;
        }
        s.area = area;
        if (!oct) s.round = { ...ln, r };
        else s.octCut = c;
      }
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        const i = at(x, z);
        if (type[i] === FLOOR || type[i] === VOID || type[i] === DOOR) continue;
        let near = false;
        for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) if (inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === FLOOR) {
          near = true;
          break;
        }
        type[i] = near || oddWalls?.[i] ? WALL : OUT;
      }
    }
    function grow(may = (s) => plan.spaces[s].kind !== "corridor", free = (i) => mask[i]) {
      for (let pass2 = 0; pass2 < 80; pass2++) {
        const cand = [];
        for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
          const i = at(x, z);
          if (type[i] !== OUT || !free(i)) continue;
          const s = soleNeighbour(x, z);
          if (s >= 0 && may(s)) cand.push(i);
        }
        let n = 0;
        for (const i of cand) {
          const s = soleNeighbour(i % W2, i / W2 | 0);
          if (s < 0 || !may(s)) continue;
          type[i] = FLOOR;
          sid[i] = s;
          plan.spaces[s].area++;
          n++;
        }
        if (!n) return;
      }
    }
    function soleNeighbour(x, z) {
      let s = -1;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const j = at(x + dx, z + dz);
        if (type[j] !== FLOOR) continue;
        if (s >= 0 && sid[j] !== s) return -2;
        s = sid[j];
      }
      return s;
    }
    function mergeSmall() {
      for (let guard = 0; guard < 40; guard++) {
        const box = /* @__PURE__ */ new Map();
        for (let i = 0; i < N; i++) if (type[i] === FLOOR) {
          const x = i % W2, z = i / W2 | 0, b = box.get(sid[i]);
          if (!b) box.set(sid[i], { x0: x, z0: z, x1: x, z1: z });
          else {
            b.x0 = Math.min(b.x0, x);
            b.z0 = Math.min(b.z0, z);
            b.x1 = Math.max(b.x1, x);
            b.z1 = Math.max(b.z1, z);
          }
        }
        const small = plan.spaces.filter((s) => s.area > 0 && s.kind !== "corridor" && !usable({ W: W2, L, type, sid }, { ...s, box: box.get(s.id) })).sort((a, b) => a.area - b.area);
        let done = false;
        for (const s of small) {
          const gaps = /* @__PURE__ */ new Map();
          for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
            const i = at(x, z);
            if (type[i] === FLOOR) continue;
            for (const [a, b] of [[at(x - 1, z), at(x + 1, z)], [at(x, z - 1), at(x, z + 1)]]) {
              if (type[a] !== FLOOR || type[b] !== FLOOR) continue;
              const t2 = sid[a] === s.id ? sid[b] : sid[b] === s.id ? sid[a] : -1;
              if (t2 < 0 || t2 === s.id) continue;
              if (!gaps.has(t2)) gaps.set(t2, /* @__PURE__ */ new Set());
              gaps.get(t2).add(i);
            }
          }
          if (!gaps.size) continue;
          const room = (t2) => plan.spaces[t2].kind !== "corridor";
          const [t, cells] = [...gaps].sort((p, q3) => room(q3[0]) - room(p[0]) || q3[1].size - p[1].size)[0];
          for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === s.id) sid[i] = t;
          for (const i of cells) {
            type[i] = FLOOR;
            sid[i] = t;
          }
          plan.spaces[t].area += s.area + cells.size;
          s.area = 0;
          done = true;
          break;
        }
        if (!done) return;
      }
    }
    function paintAtrium() {
      const { dist: dist2, ring, base } = atrium;
      const g = { id: plan.spaces.length, kind: "corridor", name: "Atrium gallery", rects: [], area: 0 };
      plan.spaces.push(g);
      for (let i = 0; i < N; i++) {
        if (atrium.void[i]) {
          type[i] = VOID;
          sid[i] = -1;
          continue;
        }
        if (dist2[i] >= 1 && dist2[i] <= ring && base[i]) {
          type[i] = FLOOR;
          sid[i] = g.id;
          g.area++;
        }
      }
      return g.id;
    }
    function reconnect() {
      for (let guard = 0; guard < 60; guard++) {
        const comp = new Int32Array(N).fill(-1), size = [];
        for (let i = 0; i < N; i++) {
          if (comp[i] >= 0 || type[i] !== FLOOR && type[i] !== DOOR) continue;
          const c = size.length, st = [i];
          comp[i] = c;
          let n = 0;
          while (st.length) {
            const j = st.pop();
            n++;
            const x = j % W2, z = j / W2 | 0;
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const k = at(x + dx, z + dz);
              if (inb(x + dx, z + dz) && comp[k] < 0 && (type[k] === FLOOR || type[k] === DOOR)) {
                comp[k] = c;
                st.push(k);
              }
            }
          }
          size.push(n);
        }
        if (size.length <= 1) return;
        const big = size.indexOf(Math.max(...size)), mains = /* @__PURE__ */ new Set([big]);
        if (plan.district) {
          for (let i = 0; i < N; i++) if (comp[i] >= 0 && sid[i] >= 0 && plan.spaces[sid[i]].door) mains.add(comp[i]);
        }
        const isMain = (c) => mains.has(c);
        const runs2 = /* @__PURE__ */ new Map();
        for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
          const i = at(x, z);
          if (type[i] !== WALL) continue;
          for (const [ax2, a, b] of [["x", at(x - 1, z), at(x + 1, z)], ["z", at(x, z - 1), at(x, z + 1)]]) {
            if (type[a] !== FLOOR || type[b] !== FLOOR) continue;
            const ca = comp[a], cb = comp[b];
            if (ca === cb || !isMain(ca) && !isMain(cb) || isMain(ca) && isMain(cb)) continue;
            const other = isMain(ca) ? cb : ca;
            const key = `${ax2}|${ax2 === "x" ? x : z}|${other}`;
            if (!runs2.has(key)) runs2.set(key, []);
            runs2.get(key).push(ax2 === "x" ? z : x);
          }
        }
        let best = null;
        for (const [key, ts] of runs2) {
          ts.sort((p, q3) => p - q3);
          let st = 0;
          for (let j = 1; j <= ts.length; j++) {
            if (j < ts.length && ts[j] === ts[j - 1] + 1) continue;
            if (!best || j - st > best.len) best = { key, from: ts[st], len: j - st };
            st = j;
          }
        }
        if (!best) {
          for (let i = 0; i < N; i++) if (comp[i] >= 0 && !isMain(comp[i])) {
            type[i] = type[i] === DOOR ? WALL : OUT;
            if (sid[i] >= 0) plan.spaces[sid[i]].area = 0;
            sid[i] = -1;
          }
          return;
        }
        const [ax, line] = best.key.split("|");
        const w = fitW(Math.min(o.door, best.len), best.len), t0 = best.from + Math.floor((best.len - w) / 2);
        for (let t = t0; t < t0 + w; t++) type[ax === "x" ? at(+line, t) : at(t, +line)] = DOOR;
      }
    }
    function symDoors() {
      const mx = ([x, z]) => [W2 - 1 - x, z], mz = ([x, z]) => [x, L - 1 - z];
      const key = (cells) => cells.map((c) => c.join(",")).sort().join(" ");
      const flipSide = { x: { E: "W", W: "E" }, z: { N: "S", S: "N" } };
      for (const [ax, m] of [["x", mx], ["z", mz]].filter(([ax2]) => o.sym.includes(ax2))) {
        const seen2 = new Set(entrances.map((e) => key(e.cells)));
        for (const e of entrances.slice()) {
          const cells = e.cells.map(m);
          if (seen2.has(key(cells)) || !cells.every((c) => inb(...c) && (type[at(...c)] === WALL || type[at(...c)] === DOOR))) continue;
          cells.forEach((c) => type[at(...c)] = DOOR);
          const side2 = flipSide[ax][e.side] || e.side, [ix, iz] = cells[0], d = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] }[side2];
          entrances.push({ side: side2, cells, space: sid[at(ix + d[0], iz + d[1])] >= 0 ? sid[at(ix + d[0], iz + d[1])] : e.space });
          seen2.add(key(cells));
        }
        for (const dr of doors.slice()) {
          const cells = dr.cells.map(m);
          if (!cells.every((c) => inb(...c) && (type[at(...c)] === WALL || type[at(...c)] === DOOR))) continue;
          if (cells.every((c) => type[at(...c)] === DOOR)) continue;
          const [x, z] = cells[0], horiz = sid[at(x - 1, z)] >= 0 && sid[at(x + 1, z)] >= 0;
          const a = horiz ? sid[at(x - 1, z)] : sid[at(x, z - 1)], b = horiz ? sid[at(x + 1, z)] : sid[at(x, z + 1)];
          if (a < 0 || b < 0 || a === b) continue;
          cells.forEach((c) => type[at(...c)] = DOOR);
          doors.push({ a, b, cells });
        }
        for (let i = 0; i < N; i++) if (type[i] === DOOR) {
          const j = at(...m([i % W2, i / W2 | 0]));
          if (type[j] === WALL) type[j] = DOOR;
        }
      }
    }
    function symmetrize(again = false) {
      for (const ax of o.sym) {
        const n = ax === "x" ? W2 : L, half = n >> 1;
        const mir = (i) => {
          const x = i % W2, z = i / W2 | 0;
          return ax === "x" ? at(W2 - 1 - x, z) : at(x, L - 1 - z);
        };
        const pos = (i) => ax === "x" ? i % W2 : i / W2 | 0;
        if (plan.district && !again) {
          let nearN = 0, farN = 0;
          for (let i = 0; i < N; i++) if (type[i] === FLOOR) {
            if (pos(i) < half) nearN++;
            else if (pos(i) >= n - half) farN++;
          }
          if (farN > nearN) {
            for (let i = 0; i < N; i++) {
              const j = mir(i);
              if (j <= i) continue;
              [type[i], type[j]] = [type[j], type[i]];
              [sid[i], sid[j]] = [sid[j], sid[i]];
              if (plan.ground) [plan.ground[i], plan.ground[j]] = [plan.ground[j], plan.ground[i]];
            }
            const flipD = ax === "x" ? { E: "W", W: "E" } : { N: "S", S: "N" };
            for (const sp of plan.spaces) {
              sp.rects = sp.rects.map((r) => ax === "x" ? { ...r, x0: W2 - 1 - r.x1, x1: W2 - 1 - r.x0 } : { ...r, z0: L - 1 - r.z1, z1: L - 1 - r.z0 });
              if (sp.door) sp.door = sp.door.map((d) => flipD[d] || d);
            }
          }
        }
        if (plan.district && !again) {
          const near = /* @__PURE__ */ new Map(), far = /* @__PURE__ */ new Map(), reach2 = /* @__PURE__ */ new Map();
          for (let i = 0; i < N; i++) if (type[i] === FLOOR && plan.spaces[sid[i]].bld != null) {
            const b = plan.spaces[sid[i]].bld, p = pos(i), m = p < half ? near : p >= n - half ? far : null;
            if (m) for (const k of ["b" + b, "s" + sid[i]]) m.set(k, (m.get(k) || 0) + 1);
            if (p < half) reach2.set(b, Math.max(reach2.get(b) ?? -1, p));
          }
          const drop = /* @__PURE__ */ new Set();
          for (const [b, p] of reach2) if (!far.has("b" + b) && 2 * p < n - 2 && 2 * p > n - 6) drop.add(b);
          for (const k of far.keys()) {
            const b = k[0] === "b" ? +k.slice(1) : plan.spaces[+k.slice(1)].bld;
            if (near.has(k) && near.get(k) < far.get(k)) drop.add(b);
            else if (k[0] === "s" && !near.has(k) && near.has("b" + b)) drop.add(b);
          }
          const left = new Set([...near.keys(), ...far.keys()].filter((k) => k[0] === "b" && !drop.has(+k.slice(1))));
          if (drop.size && left.size >= 2) {
            for (let i = 0; i < N; i++) if (type[i] === FLOOR && drop.has(plan.spaces[sid[i]].bld)) {
              type[i] = OUT;
              sid[i] = -1;
              if (plan.ground) plan.ground[i] = 0;
            }
          }
        }
        const lo = /* @__PURE__ */ new Set(), hi = /* @__PURE__ */ new Set();
        for (let i = 0; i < N; i++) if (type[i] === FLOOR) {
          const p = pos(i);
          if (p < half) lo.add(sid[i]);
          else if (p >= n - half) hi.add(sid[i]);
          else {
            lo.add(sid[i]);
            hi.add(sid[i]);
          }
        }
        const twin = (plan.twins = plan.twins || { x: /* @__PURE__ */ new Map(), z: /* @__PURE__ */ new Map() })[ax];
        const across = new Set([...lo].filter((id) => hi.has(id) && plan.spaces[id].bld != null).map((id) => plan.spaces[id].bld));
        const twinOf = (id) => {
          if (lo.has(id) && hi.has(id)) return id;
          if (!twin.has(id) || twin.get(id) === id) {
            const a = plan.spaces[id], flip = (r) => ax === "x" ? { ...r, x0: W2 - 1 - r.x1, x1: W2 - 1 - r.x0 } : { ...r, z0: L - 1 - r.z1, z1: L - 1 - r.z0 };
            const b = { ...a, id: plan.spaces.length, rects: a.rects.map(flip), area: 0, twinOf: a.twinOf ?? a.id };
            delete b.box;
            delete b.round;
            if (a.bld != null && !across.has(a.bld)) b.bld = a.bld + (ax === "x" ? 1e3 : 2e3);
            if (a.door) b.door = a.door.map((d) => ax === "x" ? { E: "W", W: "E" }[d] || d : { N: "S", S: "N" }[d] || d);
            plan.spaces.push(b);
            twin.set(id, b.id);
          }
          return twin.get(id);
        };
        for (let i = 0; i < N; i++) {
          if (pos(i) >= half) continue;
          const j = mir(i);
          if (type[i] === FLOOR) {
            type[j] = FLOOR;
            sid[j] = twinOf(sid[i]);
          } else {
            type[j] = type[i];
            sid[j] = -1;
          }
          if (plan.ground) plan.ground[j] = plan.ground[i];
        }
        if (n % 2 === 0) {
          const merge = /* @__PURE__ */ new Map();
          for (let i = 0; i < N; i++) {
            if (pos(i) !== half - 1) continue;
            const j = mir(i);
            if (type[i] === FLOOR && type[j] === FLOOR && sid[i] !== sid[j]) merge.set(sid[j], sid[i]);
          }
          if (merge.size) {
            for (let i = 0; i < N; i++) if (type[i] === FLOOR && merge.has(sid[i])) sid[i] = merge.get(sid[i]);
            for (const [tw, orig] of merge) if (twin.get(orig) === tw) twin.delete(orig);
            const joined = new Set([...merge.values()].map((o2) => plan.spaces[o2].bld).filter((b) => b != null));
            for (const [orig, tw] of twin) if (joined.has(plan.spaces[orig].bld)) plan.spaces[tw].bld = plan.spaces[orig].bld;
          }
        }
        const add = [];
        for (const lk of plan.links) if (twin.has(lk.a) || twin.has(lk.b)) add.push({ ...lk, a: twin.has(lk.a) ? twin.get(lk.a) : lk.a, b: twin.has(lk.b) ? twin.get(lk.b) : lk.b });
        plan.links.push(...add.filter((l) => l.a !== l.b));
      }
      for (const sp of plan.spaces) sp.area = 0;
      for (let i = 0; i < N; i++) if (type[i] === FLOOR) plan.spaces[sid[i]].area++;
      plan.links = plan.links.filter((lk) => plan.spaces[lk.a].area > 0 && plan.spaces[lk.b].area > 0);
    }
    function clipCleanup(gone = OUT) {
      const keep = new Uint8Array(N);
      for (let z = 0; z < L - 2; z++) for (let x = 0; x < W2 - 2; x++) {
        const s0 = sid[at(x, z)];
        if (s0 < 0 || type[at(x, z)] !== FLOOR) continue;
        let full = true;
        for (let dz = 0; dz < 3 && full; dz++) for (let dx = 0; dx < 3; dx++) {
          const j = at(x + dx, z + dz);
          if (type[j] !== FLOOR || sid[j] !== s0) {
            full = false;
            break;
          }
        }
        if (full) for (let dz = 0; dz < 3; dz++) for (let dx = 0; dx < 3; dx++) keep[at(x + dx, z + dz)] = 1;
      }
      for (let i = 0; i < N; i++) if (type[i] === FLOOR && !keep[i]) {
        type[i] = gone;
        sid[i] = -1;
      }
      const seen2 = new Uint8Array(N);
      const pieces = /* @__PURE__ */ new Map();
      for (let i = 0; i < N; i++) {
        if (type[i] !== FLOOR || seen2[i]) continue;
        const s0 = sid[i], cells = [i];
        seen2[i] = 1;
        for (let k = 0; k < cells.length; k++) {
          const c = cells[k], x = c % W2, z = c / W2 | 0;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const j = at(x + dx, z + dz);
            if (inb(x + dx, z + dz) && !seen2[j] && type[j] === FLOOR && sid[j] === s0) {
              seen2[j] = 1;
              cells.push(j);
            }
          }
        }
        if (!pieces.has(s0) || pieces.get(s0).length < cells.length) {
          if (pieces.has(s0)) for (const c of pieces.get(s0)) {
            type[c] = gone;
            sid[c] = -1;
          }
          pieces.set(s0, cells);
        } else for (const c of cells) {
          type[c] = gone;
          sid[c] = -1;
        }
      }
      for (const s of plan.spaces) {
        const cells = pieces.get(s.id) || [];
        if (cells.length < 9) {
          for (const c of cells) {
            type[c] = gone;
            sid[c] = -1;
          }
          s.area = 0;
        } else s.area = cells.length;
      }
    }
  }
  function roundPick(seed, s) {
    if (s.kind === "hub") return true;
    const r = s.rects[0] || { x0: 0, z0: 0 };
    let h = Math.imul((seed | 0) ^ 2654435769, 2246822507) ^ Math.imul(r.x0 + 1, 3266489909) ^ Math.imul(r.z0 + 7, 668265263);
    h = Math.imul(h ^ h >>> 15, 739982445);
    h ^= h >>> 12;
    return (h >>> 0) % 2 === 0;
  }
  function segDist(x, z, ln) {
    const vx = ln.bx - ln.ax, vz = ln.bz - ln.az, len = vx * vx + vz * vz;
    const t = len ? Math.max(0, Math.min(1, ((x - ln.ax) * vx + (z - ln.az) * vz) / len)) : 0;
    return Math.hypot(x - ln.ax - t * vx, z - ln.az - t * vz);
  }
  function dedupeNames(spaces) {
    const count = {};
    for (const s of spaces) if (s.kind !== "corridor") count[s.name] = (count[s.name] || 0) + 1;
    const idx = {};
    for (const s of spaces) {
      if (s.kind === "corridor" || count[s.name] < 2) continue;
      idx[s.name] = (idx[s.name] || 0) + 1;
      s.name = `${s.name} ${idx[s.name]}`;
    }
  }

  // ../../docs/js/massing.js
  var massingApplies = (S) => !!S.massing && S.massing !== "none" && (S.floors | 0) > 1 && !!STYLES[S.style] && !STYLES[S.style].district && !STYLES[S.style].repeat;
  var side = (s) => Math.min(s.box.x1 - s.box.x0, s.box.z1 - s.box.z0) + 1;
  function heroOf(lay) {
    const live = lay.spaces.filter((s) => s.box && s.area > 0);
    const hub = live.find((s) => s.kind === "hub" && s.area >= 150 && side(s) >= 11);
    return hub || live.filter((s) => s.kind !== "corridor").sort((a, b) => b.area - a.area || a.id - b.id)[0] || live.find((s) => s.kind === "hub") || null;
  }
  var MIN_VOLUME = 160;
  function joins(lay) {
    const { W: W2, L, type, sid } = lay;
    const count = /* @__PURE__ */ new Map();
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
      const t = type[x + z * W2];
      if (t !== WALL && t !== DOOR) continue;
      const ids = /* @__PURE__ */ new Set();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = x + dx + (z + dz) * W2;
        if (type[j] === FLOOR && sid[j] >= 0) ids.add(sid[j]);
      }
      const a = [...ids];
      for (let p = 0; p < a.length; p++) for (let q = p + 1; q < a.length; q++) {
        const k = Math.min(a[p], a[q]) + "," + Math.max(a[p], a[q]);
        count.set(k, (count.get(k) || 0) + (t === DOOR ? 3 : 1));
      }
    }
    const nb = /* @__PURE__ */ new Map();
    for (const [k, n] of count) {
      if (n < 3) continue;
      const [a, b] = k.split(",").map(Number);
      if (!nb.has(a)) nb.set(a, []);
      if (!nb.has(b)) nb.set(b, []);
      nb.get(a).push(b);
      nb.get(b).push(a);
    }
    return nb;
  }
  function spaceFloors(lay, style, F2) {
    const live = lay.spaces.filter((s) => s.box && s.area > 0);
    const hero = heroOf(lay);
    const out = /* @__PURE__ */ new Map();
    if (!hero) return out;
    const nb = joins(lay);
    const dist2 = /* @__PURE__ */ new Map([[hero.id, 0]]), q = [hero.id];
    while (q.length) {
      const a = q.shift();
      for (const b of nb.get(a) || []) if (!dist2.has(b)) {
        dist2.set(b, dist2.get(a) + 1);
        q.push(b);
      }
    }
    const rooms = live.filter((s) => s !== hero && s.kind !== "corridor").sort((a, b) => b.area - a.area || a.id - b.id);
    const rank = new Map(rooms.map((s, k) => [s.id, k / Math.max(1, rooms.length)]));
    const podium = Math.max(1, Math.round(F2 / 3));
    const mid = (s) => [(s.box.x0 + s.box.x1) / 2, (s.box.z0 + s.box.z1) / 2], hm = mid(hero);
    const dOf = (s) => {
      const [x, z] = mid(s);
      return Math.hypot(x - hm[0], z - hm[1]);
    };
    const dMax = Math.max(1, ...live.map(dOf));
    const far = (s) => dOf(s) / dMax;
    const want = (s) => {
      if (s === hero || s.kind === "corridor") return F2;
      if (style === "stepped") return F2 - Math.round((F2 - 1) * far(s));
      if (style === "hero") return podium + (s.kind !== "corridor" && dist2.get(s.id) === 1 && rank.get(s.id) < 0.5 && F2 >= 5 ? 1 : 0);
      const r = rank.get(s.id);
      return r < 0.25 ? F2 - 1 : r < 0.6 ? Math.round(F2 * 0.55) : 1;
    };
    const best = /* @__PURE__ */ new Map([[hero.id, F2]]);
    const done = /* @__PURE__ */ new Set();
    for (; ; ) {
      let a = null;
      for (const [id, v] of best) if (!done.has(id) && (a === null || v > best.get(a) || v === best.get(a) && id < a)) a = id;
      if (a === null) break;
      done.add(a);
      for (const b of nb.get(a) || []) {
        if (done.has(b)) continue;
        const s = lay.spaces[b];
        if (!s || !s.box || !s.area) continue;
        const v = Math.min(best.get(a), Math.max(1, Math.min(F2, want(s))));
        if (!best.has(b) || v > best.get(b)) best.set(b, v);
      }
    }
    for (const s of live) out.set(s.id, Math.max(1, best.get(s.id) || 1));
    for (const s of live) if (s.kind === "corridor" && s !== hero) {
      let r = 1;
      for (const b of nb.get(s.id) || []) {
        const o = lay.spaces[b];
        if (o !== hero && o.kind !== "corridor" && out.has(b)) r = Math.max(r, out.get(b));
      }
      out.set(s.id, Math.min(out.get(s.id), r));
    }
    return out;
  }
  function massRise(lay, S) {
    if (!massingApplies(S)) return null;
    const F2 = S.floors | 0, { W: W2, L, type, sid } = lay;
    const fl = spaceFloors(lay, S.massing, F2);
    const hero = heroOf(lay);
    const rise = new Uint8Array(W2 * L);
    const hb = hero && hero.box;
    const side2 = hb ? Math.min(hb.x1 - hb.x0, hb.z1 - hb.z0) + 1 : 0;
    const steps = S.massing === "hero" && F2 >= 4 && side2 >= 21 ? 2 : F2 >= 3 && side2 >= 13 ? 1 : 0;
    const terrace = S.massing === "stepped" && !!hb;
    const gap = (x, z) => Math.max(hb.x0 - x, x - hb.x1, hb.z0 - z, z - hb.z1, 0);
    let T = 1;
    if (terrace) {
      let far = 0;
      for (let i = 0; i < W2 * L; i++) if (type[i] === FLOOR) far = Math.max(far, gap(i % W2, i / W2 | 0));
      T = Math.max(9, Math.ceil((far + 1) / (F2 - 1)));
    }
    for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      const i = x + z * W2;
      if (type[i] !== FLOOR || sid[i] < 0) continue;
      let r = fl.get(sid[i]) || 1;
      if (terrace) r = hero && sid[i] === hero.id ? F2 : Math.max(1, F2 - Math.ceil(gap(x, z) / T));
      if (hero && sid[i] === hero.id && steps) {
        const e = Math.min(x - hb.x0, hb.x1 - x, z - hb.z0, hb.z1 - z);
        if (e < 3) r -= steps;
        else if (steps === 2 && e < 6) r -= 1;
        r = Math.max(1, r);
      }
      rise[i] = r;
    }
    const out = rise.slice();
    for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      const i = x + z * W2, t = type[i];
      if (t === FLOOR || !(t === WALL || t === DOOR)) continue;
      let r = 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, nz = z + dz;
        if (nx >= 0 && nz >= 0 && nx < W2 && nz < L) r = Math.max(r, rise[nx + nz * W2]);
      }
      out[i] = r || 1;
    }
    for (let k = 1; k < F2; k++) {
      let area = 0;
      for (let i = 0; i < W2 * L; i++) if (out[i] > k && type[i] === FLOOR) area++;
      if (area < MIN_VOLUME) {
        for (let i = 0; i < W2 * L; i++) if (out[i] === k) out[i] = k + 1;
      }
    }
    if (hero) {
      const start = lay.sid.findIndex((v, i) => v === hero.id && type[i] === FLOOR && rise[i] === F2);
      for (let k = 1; k < F2 && start >= 0; k++) {
        const seen = new Uint8Array(W2 * L), st = [start];
        seen[start] = 1;
        while (st.length) {
          const i = st.pop(), x = i % W2, z = i / W2 | 0;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, nz = z + dz, j = nx + nz * W2;
            if (nx >= 0 && nz >= 0 && nx < W2 && nz < L && !seen[j] && out[j] > k) {
              seen[j] = 1;
              st.push(j);
            }
          }
        }
        for (let i = 0; i < W2 * L; i++) if (out[i] > k && !seen[i]) out[i] = k;
      }
    }
    return out;
  }
  function massMask(rise, W2, L, k, d = 0) {
    const m = new Uint8Array(W2 * L);
    for (let i = 0; i < W2 * L; i++) if (rise[i] > k) m[i] = 1;
    if (!d) return m;
    const g = new Uint8Array(W2 * L);
    for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      if (!m[x + z * W2]) continue;
      for (let dz = -d; dz <= d; dz++) for (let dx = -d; dx <= d; dx++) {
        const nx = x + dx, nz = z + dz;
        if (nx >= 0 && nz >= 0 && nx < W2 && nz < L) g[nx + nz * W2] = 1;
      }
    }
    return g;
  }
  function coreOnlyFrom(lay, rise, F2) {
    const hero = heroOf(lay);
    if (!hero) return F2;
    const { W: W2, L, type, sid } = lay;
    for (let k = 1; k < F2; k++) {
      let other = false;
      for (let i = 0; i < W2 * L && !other; i++) if (rise[i] > k && type[i] === FLOOR && sid[i] !== hero.id) other = true;
      if (!other) return k;
    }
    return F2;
  }

  // ../../docs/js/stairtowers.js
  var TOWER_IN = 7;
  var TOWER_D = TOWER_IN + 1;
  var STAIR_TOWER_STYLES = ["cross", "ring", "spine", "grid"];
  var stairTowersOn = (S) => STAIR_TOWER_STYLES.includes(S.style) && (S.floors | 0) > 1 && (S.stairTowers | 0) > 0;
  function addStairTowers(S, lays, rise = null) {
    if (!stairTowersOn(S)) return { lays, rise };
    const D = TOWER_D, padded = /* @__PURE__ */ new Map();
    const out = lays.map((l) => {
      if (!padded.has(l)) padded.set(l, { ...padLay(l, D), floor: l.floor });
      return padded.get(l);
    });
    const g = out[0], { W: W2, L } = g, at = (x, z) => x + z * W2, inb = (x, z) => x >= 0 && z >= 0 && x < W2 && z < L;
    const T = (ly, x, z) => inb(x, z) ? ly.type[at(x, z)] : OUT;
    const frame = (side2, line) => ({
      N: (u, v) => [u, line - v],
      S: (u, v) => [u, line + v],
      W: (u, v) => [line - v, u],
      E: (u, v) => [line + v, u]
    })[side2];
    const fits = (ly, side2, line, u0, ground) => {
      const f = frame(side2, line);
      for (let u = u0; u < u0 + TOWER_IN + 2; u++) {
        if (T(ly, ...f(u, 0)) !== WALL) return false;
        for (let v = 1; v <= D; v++) if (T(ly, ...f(u, v)) !== OUT || !inb(...f(u, v))) return false;
      }
      const mid = u0 + 1 + (TOWER_IN >> 1);
      for (let u = mid - 1; u <= mid + 1; u++) if (T(ly, ...f(u, -1)) !== FLOOR) return false;
      if (ground) {
        for (let u = u0 - 2; u < u0 + TOWER_IN + 4; u++) if (T(ly, ...f(u, 0)) === DOOR) return false;
      }
      return true;
    };
    const cands = [];
    for (const side2 of ["N", "S", "W", "E"]) {
      const ns = side2 === "N" || side2 === "S", lines2 = ns ? L : W2, span = ns ? W2 : L;
      for (let line = 0; line < lines2; line++) for (let u0 = 0; u0 + TOWER_IN + 2 <= span; u0++) {
        if (!fits(g, side2, line, u0, true)) continue;
        let rise2 = 1;
        while (rise2 < out.length && fits(out[rise2], side2, line, u0, false)) rise2++;
        if (rise2 < 2) continue;
        const f = frame(side2, line), [ax, az] = f(u0, 0), [bx, bz] = f(u0 + TOWER_IN + 1, D);
        cands.push({ side: side2, line, u0, rise: rise2, r: { x0: Math.min(ax, bx), z0: Math.min(az, bz), x1: Math.max(ax, bx), z1: Math.max(az, bz) } });
      }
    }
    const W0 = lays[0].W, pr = rise && new Uint8Array(W2 * L);
    if (pr) for (let i = 0; i < rise.length; i++) pr[i % W0 + D + ((i / W0 | 0) + D) * W2] = rise[i];
    if (!cands.length) return { lays: out, rise: pr };
    const top = Math.max(...cands.map((c) => c.rise)), best = cands.filter((c) => c.rise === top);
    const key = (c) => `${c.side}${c.r.x0},${c.r.z0}`, byKey = new Map(best.map((c) => [key(c), c]));
    const axes2 = symAxes(S, W2, L) || [];
    const flip = { x: { W: "E", E: "W", N: "N", S: "S" }, z: { N: "S", S: "N", W: "W", E: "E" } };
    const mirror = (c, ax) => {
      const r = ax === "x" ? { x0: W2 - 1 - c.r.x1, x1: W2 - 1 - c.r.x0, z0: c.r.z0, z1: c.r.z1 } : { x0: c.r.x0, x1: c.r.x1, z0: L - 1 - c.r.z1, z1: L - 1 - c.r.z0 };
      return byKey.get(`${flip[ax][c.side]}${r.x0},${r.z0}`);
    };
    const group = (c) => {
      let set2 = [c];
      for (const ax of axes2) {
        const more = [];
        for (const d of set2) {
          const m = mirror(d, ax);
          if (!m) return null;
          more.push(m);
        }
        set2 = [.../* @__PURE__ */ new Set([...set2, ...more])];
      }
      return set2;
    };
    const cx = (c) => (c.r.x0 + c.r.x1) / 2, cz = (c) => (c.r.z0 + c.r.z1) / 2;
    const len = (c) => {
      const ns = c.side === "N" || c.side === "S";
      let a = c.u0, b = c.u0;
      while (best.some((d) => d.side === c.side && d.line === c.line && d.u0 === a - 1)) a--;
      while (best.some((d) => d.side === c.side && d.line === c.line && d.u0 === b + 1)) b++;
      return [b - a, Math.abs(c.u0 - (a + b) / 2), ns];
    };
    const overlap = (a, b) => a.r.x0 <= b.r.x1 + 2 && b.r.x0 <= a.r.x1 + 2 && a.r.z0 <= b.r.z1 + 2 && b.r.z0 <= a.r.z1 + 2;
    const want = Math.max(1, Math.min(4, S.stairTowers | 0)), chosen = [];
    const first = best.map((c) => ({ c, l: len(c) })).sort((p, q) => q.l[0] - p.l[0] || p.l[1] - q.l[1] || key(p.c).localeCompare(key(q.c)));
    for (const { c } of first) {
      const gp = group(c);
      if (gp && !gp.some((a, i) => gp.some((b, j) => i < j && overlap(a, b)))) {
        chosen.push(...gp);
        break;
      }
    }
    while (chosen.length && chosen.length < want) {
      let pick3 = null, far = -1;
      for (const c of best) {
        if (chosen.some((d) => overlap(c, d))) continue;
        const gp = group(c);
        if (!gp || gp.some((a) => chosen.some((d) => overlap(a, d))) || gp.some((a, i) => gp.some((b, j) => i < j && overlap(a, b)))) continue;
        const dist2 = Math.min(...chosen.map((d) => Math.hypot(cx(c) - cx(d), cz(c) - cz(d))));
        if (dist2 > far + 1e-9) {
          far = dist2;
          pick3 = gp;
        }
      }
      if (!pick3 || far < 12) break;
      chosen.push(...pick3);
    }
    const done = /* @__PURE__ */ new Set();
    chosen.forEach((c, i) => {
      const f = frame(c.side, c.line), mid = c.u0 + 1 + (TOWER_IN >> 1);
      for (let k = 0; k < c.rise; k++) {
        const ly = out[k];
        if (done.has(`${i}:${out.indexOf(ly)}`)) continue;
        done.add(`${i}:${out.indexOf(ly)}`);
        const id = ly.spaces.length;
        for (let u = c.u0; u <= c.u0 + TOWER_IN + 1; u++) for (let v = 1; v <= D; v++) {
          const [x, z] = f(u, v), edge = u === c.u0 || u === c.u0 + TOWER_IN + 1 || v === D;
          ly.type[at(x, z)] = edge ? WALL : FLOOR;
          ly.sid[at(x, z)] = edge ? -1 : id;
        }
        const cells = [];
        for (let u = c.u0 + 1; u <= c.u0 + TOWER_IN; u++) for (let v = 1; v < D; v++) cells.push(f(u, v));
        const box = { x0: Math.min(...cells.map((p) => p[0])), z0: Math.min(...cells.map((p) => p[1])), x1: Math.max(...cells.map((p) => p[0])), z1: Math.max(...cells.map((p) => p[1])) };
        for (let u = mid - 1; u <= mid + 1; u++) {
          const [x, z] = f(u, 0);
          ly.type[at(x, z)] = DOOR;
        }
        const [bx, bz] = f(mid, -1);
        const behind = ly.spaces[ly.sid[at(bx, bz)]];
        ly.spaces.push({ id, kind: "room", name: `Stair Tower ${i + 1}`, rects: [box], area: TOWER_IN * TOWER_IN, box, stairTower: i + 1, like: behind ? behind.kind : "room" });
        ly.doors = [...ly.doors, { a: ly.sid[at(bx, bz)], b: id, cells: [mid - 1, mid, mid + 1].map((u) => f(u, 0)) }];
      }
    });
    if (pr) for (const c of chosen) for (let z = c.r.z0; z <= c.r.z1; z++) for (let x = c.r.x0; x <= c.r.x1; x++) pr[at(x, z)] = c.rise;
    out.stairTowers = chosen.length;
    return { lays: out, rise: pr };
  }

  // ../../docs/js/plans.js
  function floorPlan(S, k) {
    const fp = (S.floorPlans || [])[k - 1];
    const pav = S.style === "pavilion" || !!(STYLES[S.style] && STYLES[S.style].district);
    if (STYLES[S.style] && (STYLES[S.style].district || STYLES[S.style].repeat)) return { own: false, style: S.style, rooms: S.rooms, seed: S.seed | 0, roomShape: S.roomShape || "rect" };
    return { own: true, style: S.style === "cross" ? "grid" : S.style, rooms: pav ? S.rooms : Math.max(3, S.rooms - 2 * k), seed: pav ? S.seed | 0 : (S.seed | 0) + 1e3 * k, ...fp || {}, roomShape: fp && fp.roomShape || S.roomShape || "rect" };
  }
  var hangFrom = (S) => Math.max(1, (S.floors | 0) - 1 - ((S.seed | 0) >> 1 & 1));
  function floorLays(S, bump = []) {
    const lays = [];
    const pad = S.floors > 1 && !STYLES[S.style]?.castle && !stairTowersOn(S) ? Math.max(0, Math.min(6, S.overhang | 0)) : 0;
    let well = null;
    const float = S.style === "pavilion" && S.floors > 1 && !!S.floatBridges;
    const withHalls = float ? padLay(generate({ ...S }), pad) : null;
    let rise = null;
    let atrium = S.atrium | 0, atriumCut = false;
    for (let k = 0; k < S.floors; k++) {
      const fp = k ? floorPlan(S, k) : null;
      if (k && S.style === "tower" && S.hangTurrets !== false && k === hangFrom(S)) {
        const l2 = padLay(generate({ ...S, hang: 1 }), pad);
        l2.floor = k;
        lays.push(l2);
        continue;
      }
      if (k && STYLES[S.style]?.castle) {
        const l2 = castleFloor(lays[0], k);
        l2.floor = k;
        lays.push(l2);
        continue;
      }
      if (k && !fp.own) {
        lays.push(lays[k - 1]);
        continue;
      }
      const opt = { ground: lays[0], overhang: pad, atrium: well && k < atrium ? well.void : null, keep: rise ? massMask(rise, lays[0].W, lays[0].L, k, pad) : null };
      const below = k === 1 && float ? withHalls : lays[k - 1];
      let l;
      if (!k) l = padLay(generate({ ...S, noHalls: float }), pad);
      else if (!opt.keep) l = generateUpper({ ...S, style: fp.style, rooms: fp.rooms, roomShape: fp.roomShape, seed: fp.seed + 104729 * (bump[k] || 0) }, below, 12, opt);
      else l = massFloor(S, fp, k, below, opt, rise, pad, bump, lays[0]);
      if (!k && S.floors > 1 && (S.atrium | 0) > 1) well = atriumVoid(l) || false;
      if (!k) rise = massRise(l, S);
      if (!k && rise && atrium > 1) {
        const top = coreOnlyFrom(l, rise, S.floors | 0);
        if (atrium > Math.max(1, top - 1)) {
          atrium = Math.max(1, top - 1);
          atriumCut = true;
        }
      }
      l.floor = k;
      lays.push(l);
    }
    const st = detailMargin(S, addStairTowers(S, lays, rise));
    return { lays: st.lays, noWell: well === false, rise: st.rise, atriumCut };
  }
  function detailMargin(S, { lays, rise }) {
    const district2 = !!STYLES[S.style]?.district, grand = !!S.grandEntrance && !district2, wall = !!S.perimeterWall;
    if (STYLES[S.style]?.castle || !(S.machicolations || S.bartizans || S.talus || grand || wall)) return { lays, rise };
    const need = wall ? district2 ? 2 : 10 : grand ? 4 : S.bartizans ? 2 : 1;
    let m = need;
    for (const l of new Set(lays)) for (let i = 0; i < l.W * l.L; i++) if (l.type[i] !== OUT) {
      const x = i % l.W, z = i / l.W | 0;
      m = Math.min(m, x, z, l.W - 1 - x, l.L - 1 - z);
    }
    const d = Math.max(0, need - m);
    let out = lays, pr = rise;
    if (d > 0) {
      const padded = /* @__PURE__ */ new Map();
      out = lays.map((l) => {
        if (!padded.has(l)) padded.set(l, { ...padLay(l, d), floor: l.floor });
        return padded.get(l);
      });
      Object.assign(out, Object.fromEntries(Object.entries(lays).filter(([k]) => !/^\d+$/.test(k))));
      if (rise) {
        const W0 = lays[0].W, W2 = W0 + 2 * d;
        pr = new Uint8Array(W2 * (lays[0].L + 2 * d));
        for (let i = 0; i < rise.length; i++) pr[i % W0 + d + ((i / W0 | 0) + d) * W2] = rise[i];
      }
    }
    if (wall) {
      const g0 = out[0], w0 = { ...g0, ...perimeter(S, g0, lays[0], d, district2) };
      const keep = Object.fromEntries(Object.entries(out).filter(([k]) => !/^\d+$/.test(k)));
      out = Object.assign(out.map((l) => l === g0 ? w0 : l), keep);
    }
    return { lays: out, rise: pr };
  }
  function perimeter(S, g, g0, d, district2) {
    const { W: W2, L } = g, N = W2 * L, ground = new Uint8Array(N);
    const ring = (i) => {
      const x = i % W2, z = i / W2 | 0;
      return !x || !z || x === W2 - 1 || z === L - 1;
    };
    if (district2) {
      for (let i = 0; i < N; i++) {
        const x = i % W2, z = i / W2 | 0, ox = Math.min(g0.W - 1, Math.max(0, x - d)), oz = Math.min(g0.L - 1, Math.max(0, z - d));
        ground[i] = g0.ground ? g0.ground[ox + oz * g0.W] : 0;
        if (g.type[i] === OUT && !ground[i]) ground[i] = GROUND.WALK;
        if (g.type[i] !== OUT && (x - d !== ox || z - d !== oz)) ground[i] = 0;
      }
    } else for (let i = 0; i < N; i++) if (g.type[i] === OUT) ground[i] = GROUND.YARD;
    const SIDES = { S: [W2, (t) => t + (L - 1) * W2, 0, -1], N: [W2, (t) => t, 0, 1], E: [L, (t) => W2 - 1 + t * W2, -1, 0], W: [L, (t) => t * W2, 1, 0] };
    const gate = /* @__PURE__ */ new Set();
    let side2 = null, bent = false;
    if (district2) {
      const find = (kinds) => {
        const on = (i) => kinds.includes(ground[i]);
        for (const sd of ["S", "N", "E", "W"]) {
          const [n, cell] = SIDES[sd];
          let best2 = null;
          for (let t = 2; t < n - 2; t++) {
            if (!on(cell(t)) || on(cell(t - 1))) continue;
            let e = t;
            while (e + 1 < n - 2 && on(cell(e + 1))) e++;
            const score = Math.abs((t + e) / 2 - (n - 1) / 2);
            if (!best2 || score < best2.score) best2 = { sd, t, e, score };
          }
          if (best2) return best2;
        }
        return null;
      };
      const mid = W2 - 1 >> 1;
      const best = find([GROUND.ROAD, GROUND.LINE]) || find([GROUND.PATH, GROUND.WALK, GROUND.PLAZA]) || { sd: "S", t: mid - 2, e: mid + 2 };
      {
        const [n, cell] = SIDES[best.sd];
        let a = best.t, b = best.e;
        for (let k = 0; k < 3 && a > 1 && ground[cell(a - 1)] === GROUND.WALK; k++) a--;
        for (let k = 0; k < 3 && b < n - 2 && ground[cell(b + 1)] === GROUND.WALK; k++) b++;
        for (let t = a; t <= b; t++) gate.add(cell(t));
        side2 = best.sd;
      }
    } else {
      const e = ["S", "N", "E", "W"].map((sd) => (g.entrances || []).find((en) => en.side === sd)).find(Boolean);
      if (e) {
        side2 = e.side;
        const [n, cell, dx, dz] = SIDES[side2], along = ([x, z]) => side2 === "N" || side2 === "S" ? x : z;
        const ts = e.cells.map(along), t0 = Math.min(...ts), t1 = Math.max(...ts), w = t1 - t0 + 1;
        let g0t = t0 - 1, g1t = t1 + 1;
        if (S.bentApproach) for (const dir of [1, -1]) {
          const sh = dir * (w + 8);
          if (g0t + sh >= 4 && g1t + sh <= n - 5) {
            g0t += sh;
            g1t += sh;
            bent = true;
            break;
          }
        }
        for (let t = g0t; t <= g1t; t++) gate.add(cell(t));
        const walk = (t, k) => {
          const i = cell(t) + k * (dx + dz * W2);
          if (ground[i] === GROUND.YARD) ground[i] = GROUND.WALK;
        };
        if (bent) {
          for (let t = Math.min(g0t + 1, t0); t <= Math.max(g1t - 1, t1); t++) for (let k = 0; k <= w; k++) walk(t, k);
        }
        for (let t = bent ? t0 : g0t + 1; t <= (bent ? t1 : g1t - 1); t++) for (let k = 0; ; k++) {
          const i = cell(t) + k * (dx + dz * W2);
          if (k && g.type[i] !== OUT) break;
          walk(t, k);
        }
      }
    }
    return { ground, wall: { gate: [...gate], side: side2, bent } };
  }
  function massFloor(S, fp, k, below, opt, rise, pad, bump, ground) {
    const { W: W2, L } = ground;
    const groundArea = Math.max(1, ground.type.reduce((a, t) => a + (t ? 1 : 0), 0));
    const fill = (g) => g.unreachable.length ? -1 : g.spaces.reduce((a, s) => a + (s.kind !== "corridor" && s.area > 0 ? s.area : 0), 0);
    let best = null;
    for (let j = k; j >= 1; j--) {
      const o = { ...opt, keep: massMask(rise, W2, L, j, pad) };
      const room = o.keep.reduce((a, v) => a + v, 0);
      const rooms = Math.max(1, Math.min(fp.rooms, Math.round(fp.rooms * room / groundArea)));
      const up = (st, n = rooms, shape = fp.roomShape) => generateUpper({ ...S, style: st, rooms: n, roomShape: shape, seed: fp.seed + 104729 * (bump[k] || 0) }, below, 12, o);
      let l = up(fp.style);
      for (const st of ["grid", "spine", "cross", 1]) {
        if (fill(l) >= room * 0.4) break;
        const g = st === 1 ? up("grid", 1, "rect") : up(st);
        if (fill(g) > fill(l)) l = g;
      }
      if (!best || fill(l) > fill(best)) best = l;
      if (fill(best) > 0) break;
    }
    return best;
  }

  // ../../docs/js/floors.js
  var FLOOR_DESIGNS = [
    { key: "aisle", label: "Centre aisle with accent lines" },
    { key: "border", label: "Accent border" },
    { key: "tiles", label: "Framed tiles (lights at the crossings)" },
    { key: "checker", label: "Large checkerboard with border" },
    { key: "chess", label: "Fine checkerboard" },
    { key: "bosses", label: "Framed lights" },
    { key: "lattice", label: "Crossing straps" },
    { key: "brackets", label: "Corner brackets" },
    { key: "plaid", label: "Plaid" },
    { key: "dots", label: "Dotted" },
    { key: "stripes", label: "Stripes" },
    { key: "chevron", label: "Chevrons" },
    { key: "bond", label: "Brick bond" },
    { key: "spiral", label: "Square spiral" },
    { key: "star", label: "Compass star" },
    { key: "rosette", label: "Rosette" },
    { key: "banded", label: "Checker band border" },
    { key: "cross", label: "Cross inlay" },
    { key: "medallion", label: "Woven medallion" },
    { key: "rings", label: "Concentric squares" },
    { key: "diamond", label: "Concentric diamonds" },
    { key: "weave", label: "Basket weave" },
    { key: "pads", label: "Machine pads (squares sized for multiblocks)" },
    { key: "plain", label: "Plain" },
    { key: "mixed", label: "Mixed: a design per room" }
  ];
  var DESIGN_KEYS = FLOOR_DESIGNS.map((d) => d.key);
  var MIX = ["tiles", "checker", "chess", "cross", "medallion", "rings", "diamond", "weave", "border", "bosses", "lattice", "brackets", "plaid", "dots", "chevron", "bond", "spiral", "star", "rosette", "banded"];
  var PADS = [3, 5, 7, 9, 11, 15];
  var STAGE_PAD = { "Stone Age": 5, Steam: 7, LV: 5, MV: 5, HV: 7, EV: 9, IV: 9, LuV: 11, ZPM: 15, UV: 15, "UHV+": 15 };
  var padFor = (size, progress) => PADS.includes(+size) ? +size : STAGE_PAD[progress] || 7;
  var WALK = 3;
  var EDGE = 2;
  var PAD_LAYOUT = /* @__PURE__ */ new Map();
  function padLayout(n, p) {
    const key = `${n}|${p}`;
    if (PAD_LAYOUT.has(key)) return PAD_LAYOUT.get(key);
    const A = n - 1 >> 1, even = n % 2 === 0, u = p + 2;
    let best = null;
    for (let k = Math.floor(n / u); k >= 1; k--) {
      let found = null;
      for (let g = 7; g >= WALK && !found; g--) {
        const units = [];
        if (k % 2 && !even) {
          units.push([-(u - 1) / 2, (u - 1) / 2]);
          for (let j = 1; j <= (k - 1) / 2; j++) units.push([j * (u + g) - (u - 1) / 2, j * (u + g) + (u - 1) / 2]);
        } else if (k % 2) {
          const h = (u + 1) / 2;
          units.push([-h, h - 1]);
          for (let j = 0; j < (k - 1) / 2; j++) units.push([h + g + j * (u + g), h + g + j * (u + g) + u - 1]);
        } else {
          if (even ? g % 2 : g % 2 === 0) continue;
          const s0 = even ? g / 2 : (g + 1) / 2;
          for (let j = 0; j < k / 2; j++) units.push([s0 + j * (u + g), s0 + j * (u + g) + u - 1]);
        }
        const end = units[units.length - 1][1], margin = A - end;
        if (margin < Math.max(EDGE, k > 1 ? g - 1 : EDGE)) continue;
        const kind = new Array(A + 1).fill(null), far = new Array(A + 1).fill(0);
        for (const [s0, s1] of units) for (let a = Math.max(0, s0); a <= s1; a++) {
          kind[a] = a === s0 || a === s1 ? "border" : "pad";
          far[a] = s1;
        }
        found = { k, g, margin, kind, far, end, slack: even && k % 2 ? 1 : 0 };
      }
      if (found && (!best || best.slack && !found.slack && found.k === best.k)) best = found;
      if (best && !best.slack) break;
      if (best && k < best.k) break;
    }
    PAD_LAYOUT.set(key, best);
    return best;
  }
  function padAxis(n, p, bias) {
    const even = padLayout(n, p);
    if (n % 2 === 0 && bias) {
      const odd = padLayout(n - 1, p);
      if (odd && (!even || odd.k > even.k || odd.k === even.k && even.slack)) return { lay: odd, odd: true, shift: bias > 0 ? 0 : 1 };
    }
    return even && { lay: even, odd: false, shift: 0 };
  }
  function padCell(n, u, p, bias) {
    const ax = padAxis(n, p, bias);
    const a = ax.odd ? Math.abs(u - ax.shift) : n % 2 ? Math.abs(u) : u <= 0 ? -u : u - 1;
    return a < ax.lay.kind.length ? { kind: ax.lay.kind[a], far: ax.lay.far[a] } : { kind: null, far: 0 };
  }
  function padFits(n, m, p, shrink, bx = 0, bz = 0) {
    for (const q of [...PADS].reverse()) if (q <= p && (q === p || shrink) && padAxis(n, q, bx) && padAxis(m, q, bz)) return q;
    return 0;
  }
  function designFor(style, override, seed, floor, sid) {
    const k = override && DESIGN_KEYS.includes(override) && override !== "mixed" ? override : style;
    if (k !== "mixed") return DESIGN_KEYS.includes(k) ? k : "plain";
    let h = (seed | 0) * 2654435761 ^ (floor + 1) * 40503 ^ (sid + 1) * 2246822519;
    h = Math.imul(h ^ h >>> 15, 2246822507);
    h ^= h >>> 13;
    return MIX[(h >>> 0) % MIX.length];
  }
  function axes(box, x, z, S) {
    const ax = Math.abs(2 * x - (box.x0 + box.x1)), bz = Math.abs(2 * z - (box.z0 + box.z1));
    const n = box.x1 - box.x0 + 1, m = box.z1 - box.z0 + 1;
    const i = x - box.x0, j = z - box.z0, Lx = lines(n, S), Lz = lines(m, S);
    const da = Math.min(...[...Lx].map((p) => Math.abs(p - i))), db = Math.min(...[...Lz].map((p) => Math.abs(p - j)));
    return {
      a: ax >> 1,
      b: bz >> 1,
      A: n - 1 >> 1,
      B: m - 1 >> 1,
      ea: n % 2 === 0,
      eb: m % 2 === 0,
      long: n >= m ? "x" : "z",
      u: i - (n - 1 >> 1),
      v: j - (m - 1 >> 1),
      n,
      m,
      la: da === 0,
      lb: db === 0,
      da,
      db
    };
  }
  var LINES = /* @__PURE__ */ new Map();
  function lines(n, S) {
    const k = `${n}|${S}`;
    if (LINES.has(k)) return LINES.get(k);
    let count = Math.max(1, Math.ceil(n / S));
    if (n % 2 === 0 && count % 2 === 1 && n > 2) count++;
    const out = /* @__PURE__ */ new Set();
    for (let i = 0; i < Math.ceil(count / 2); i++) {
      const p = Math.floor((i + 0.5) * n / count);
      out.add(p);
      out.add(n - 1 - p);
    }
    LINES.set(k, out);
    return out;
  }
  function isSlot(ax) {
    return ax.la && ax.lb;
  }
  function designAt(key, ax, opts) {
    const { a, b, A, B: B2 } = ax, S = opts.S;
    const edge = a === A || b === B2;
    const ring1 = a === A - 1 && b <= B2 - 1 || b === B2 - 1 && a <= A - 1;
    switch (key) {
      case "border":
        return ring1 ? "accent" : "floor";
      case "aisle": {
        const [v, V, ev] = ax.long === "x" ? [b, B2, ax.eb] : [a, A, ax.ea];
        const width = Math.max(2, Math.min(opts.corridor | 0 || 3, 2 * V - 2));
        const half = ev ? (width >> 1) - 1 : width - 1 >> 1;
        if (v === half) return "accent";
        return v < half ? "aisle" : "floor";
      }
      case "tiles": {
        if (edge) return "accent";
        if (ax.la || ax.lb) return "accent";
        return "floor";
      }
      case "checker": {
        if (edge) return "accent";
        return (a >> 1) + (b >> 1) & 1 ? "aisle" : "floor";
      }
      case "cross": {
        if (a <= 1 && b <= 1) return "aisle";
        if (a === 1 && b > 1 || b === 1 && a > 1) return "accent";
        if (a === 0 || b === 0) return "aisle";
        return ring1 ? "accent" : "floor";
      }
      case "medallion": {
        const R3 = Math.min(A, B2) - 1;
        if (R3 < 3) return ring1 ? "accent" : "floor";
        const m = Math.max(a, b);
        if (m > R3) return "floor";
        if (m === R3) return "accent";
        const s = a + b, d = Math.abs(a - b);
        if (s % 4 === 0 && d % 4 === 0) return "accent";
        if (s % 4 === 0 || d % 4 === 0) return "floor";
        return "aisle";
      }
      case "chess": {
        if (edge) return "accent";
        return ax.u + ax.v & 1 ? "aisle" : "floor";
      }
      case "bosses": {
        if (edge) return "aisle";
        if (ax.da <= 1 && ax.db <= 1) return "accent";
        return "floor";
      }
      case "lattice": {
        if (edge) return "accent";
        const sa = ax.da <= 1, sb = ax.db <= 1;
        if (sa && sb) return "accent";
        return sa || sb ? "aisle" : "floor";
      }
      case "brackets": {
        const ca = (a + 2) % 5, cb = (b + 2) % 5;
        const ra = ca === 0 || ca === 4, rb = cb === 0 || cb === 4;
        if (ra && rb || ra && (cb === 1 || cb === 3) || rb && (ca === 1 || ca === 3)) return "floor";
        if (ca === 2 && cb === 2) return "accent";
        return "aisle";
      }
      case "plaid": {
        const ba = a % 5 >= 3, bb = b % 5 >= 3;
        if (ba && bb) return "accent";
        return ba || bb ? "aisle" : "floor";
      }
      case "dots": {
        if (edge) return "aisle";
        return (ax.u & 1) === 0 && (ax.v & 1) === 0 ? "accent" : "floor";
      }
      case "stripes": {
        const t = ax.long === "x" ? b : a;
        return t % 2 ? "aisle" : "floor";
      }
      case "chevron": {
        const [s1, l1] = ax.long === "x" ? [b, ax.u] : [a, ax.v];
        return ((s1 + l1) % 4 + 4) % 4 < 2 ? "aisle" : "floor";
      }
      case "bond": {
        const [r, p] = ax.long === "x" ? [ax.v, ax.u] : [ax.u, ax.v];
        return Math.floor((p + (r & 1 ? 2 : 0)) / 4) + r & 1 ? "aisle" : "floor";
      }
      case "spiral":
        return spiral(ax.n, ax.m).has(`${ax.u},${ax.v}`) ? "accent" : "floor";
      case "star": {
        const R3 = Math.min(A, B2) - 1;
        if (ring1) return "accent";
        if (R3 < 2) return "floor";
        const r = Math.max(a, b);
        if (r <= 1) return "accent";
        if ((a === 0 || b === 0) && r <= R3 - 1) return "accent";
        if (a === b && r <= Math.round(R3 * 0.7)) return "accent";
        if ((a <= 1 || b <= 1) && r <= R3 - 2) return "aisle";
        return "floor";
      }
      case "rosette": {
        if (ring1) return "accent";
        const d = a + b;
        if (d <= 1) return "accent";
        if (d <= 3 || Math.max(a, b) <= 3 && Math.min(a, b) <= 1 && d <= 4) return "aisle";
        if (d === 5 && Math.min(a, b) >= 1) return "accent";
        return "floor";
      }
      case "banded": {
        if (a >= A - 1 || b >= B2 - 1) return ax.u + ax.v & 1 ? "aisle" : "floor";
        if (a === A - 2 || b === B2 - 2) return "accent";
        return a + b <= 1 ? "accent" : "floor";
      }
      case "rings": {
        const k = Math.min(A - a, B2 - b) % 4;
        return k === 1 ? "accent" : k === 3 ? "aisle" : "floor";
      }
      case "diamond": {
        if (edge) return "accent";
        const k = (a + b) % 4;
        return k === 0 ? "accent" : k === 2 ? "aisle" : "floor";
      }
      case "weave": {
        if (edge) return "accent";
        const across = Math.floor(a / 3) + Math.floor(b / 3) & 1;
        return (across ? a % 3 === 1 : b % 3 === 1) ? "aisle" : "floor";
      }
      case "pads": {
        const bx = opts.bias ? opts.bias[0] : 0, bz = opts.bias ? opts.bias[1] : 0;
        const p = padFits(ax.n, ax.m, opts.pad || 7, opts.shrink, bx, bz);
        if (!p) return ring1 ? "accent" : "floor";
        const ca = padCell(ax.n, ax.u, p, bx), cb = padCell(ax.m, ax.v, p, bz);
        if (!ca.kind || !cb.kind) return "floor";
        if (opts.r && Math.hypot(ca.far + 1, cb.far + 1) > opts.r - WALK) return "floor";
        if (opts.cut && ax.A - ca.far - EDGE + (ax.B - cb.far - EDGE) < opts.cut + 1) return "floor";
        return ca.kind === "pad" && cb.kind === "pad" ? "aisle" : "accent";
      }
      default:
        return "floor";
    }
  }
  function roundDesignAt(key, d, r) {
    if (key === "border" || key === "rings") return d >= r - 2 && d < r - 1 ? "accent" : key === "rings" && Math.floor(d) % 4 === 1 ? "aisle" : "floor";
    return null;
  }
  var SPIRALS = /* @__PURE__ */ new Map();
  function spiral(n, m) {
    const k = `${n}|${m}`;
    if (SPIRALS.has(k)) return SPIRALS.get(k);
    const out = /* @__PURE__ */ new Set(["0,0"]), lim = Math.max(n, m);
    const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    let x = 0, z = 0;
    for (let seg = 0, len = 2; len <= lim + 2; seg++) {
      const [dx, dz] = D[seg % 4];
      for (let s = 0; s < len; s++) {
        x += dx;
        z += dz;
        out.add(`${x},${z}`);
      }
      if (seg % 2 === 1) len += 2;
    }
    SPIRALS.set(k, out);
    return out;
  }

  // ../../docs/js/shapes.js
  var SHAPE = {
    roof: 0,
    // Roof Tile: a 45° wedge
    roofOuter: 1,
    // Roof Outer Corner (hip)
    roofInner: 2,
    // Roof Inner Corner (valley)
    pillar: 15,
    // Round Pillar
    bevelOuter: 18,
    // Bevelled Outer Corner: a tetrahedron, where two edge slopes meet a cut corner
    bevelInner: 19,
    // Bevelled Inner Corner: a cube with one corner cut off on the diagonal
    slab: 90,
    roofGlow: 112,
    // Roof Tile (Glow)
    squareGlow: 113,
    // Square (Glow): a full cube that gives light 15
    slabGlow: 114
  };
  var GLOW_OF = { [SHAPE.roof]: SHAPE.roofGlow, [SHAPE.slab]: SHAPE.slabGlow };
  var SHAPE_NAME = { 0: "slope", 1: "slope outer corner", 2: "slope inner corner", 15: "round pillar", 18: "bevelled outer corner", 19: "bevelled inner corner", 90: "slab" };
  var LOCAL = {
    [SHAPE.roof]: (x, y, z) => y < z,
    [SHAPE.roofOuter]: (x, y, z) => y < Math.min(z, -x),
    [SHAPE.roofInner]: (x, y, z) => y < Math.max(z, -x),
    // models/shape/bevelled_outer_corner.objson: corners (±0.5) at (0.5,-,0.5), (-0.5,-,0.5), (-0.5,-,-0.5)
    // and (-0.5,0.5,0.5); the sloped face is the plane x + y - z = -0.5
    [SHAPE.bevelOuter]: (x, y, z) => y < z - x - 0.5,
    // models/shape/bevelled_inner_corner.objson: the cube less the corner at (0.5, 0.5, -0.5), cut by x + y - z = 0.5
    [SHAPE.bevelInner]: (x, y, z) => x + y - z < 0.5,
    // models/shape/cylinder_r6h16.objson: a cylinder of radius 6/16 standing on y (drawn as 24 sides)
    [SHAPE.pillar]: (x, y, z) => x * x + z * z < 0.375 ** 2
  };
  var rot = (deg, i, j) => {
    const r = deg * Math.PI / 180, s = Math.round(Math.sin(r)), c = Math.round(Math.cos(r));
    const m = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    m[i][i] = c;
    m[i][j] = -s;
    m[j][i] = s;
    m[j][j] = c;
    return m;
  };
  var mul = (a, b) => a.map((row, i) => [0, 1, 2].map((j) => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
  var rotX = (d) => rot(d, 1, 2);
  var rotY = (d) => rot(d, 2, 0);
  var rotZ = (d) => rot(d, 0, 1);
  var I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  var TURN = [0, 90, 180, 270].map(rotY);
  var SIDE = [I, rotX(180), rotX(90), mul(rotX(-90), rotY(180)), mul(rotZ(-90), rotY(90)), mul(rotZ(90), rotY(-90))];
  var matrix = (side2, turn) => mul(SIDE[side2], TURN[turn]);
  var PTS = [];
  for (const a of [-0.4, -0.2, 0.03, 0.2, 0.4]) for (const b of [-0.4, -0.2, 0.03, 0.2, 0.4]) for (const c of [-0.4, -0.2, 0.03, 0.2, 0.4]) PTS.push([a, b, c]);
  var cache = /* @__PURE__ */ new Map();
  function orient(shape, key, want) {
    const k = `${shape}|${key}`;
    if (cache.has(k)) return cache.get(k);
    const solid = LOCAL[shape];
    let found = null;
    for (let side2 = 0; side2 < 6 && !found; side2++) for (let turn = 0; turn < 4 && !found; turn++) {
      const m = matrix(side2, turn);
      if (PTS.every(([x, y, z]) => solid(m[0][0] * x + m[1][0] * y + m[2][0] * z, m[0][1] * x + m[1][1] * y + m[2][1] * z, m[0][2] * x + m[1][2] * y + m[2][2] * z) === want(x, y, z)))
        found = { side: side2, turn };
    }
    if (!found) throw new Error(`no orientation of shape ${shape} matches ${key}`);
    cache.set(k, found);
    return found;
  }
  var DIRS = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
  var dot = (x, z, d) => x * d[0] + z * d[1];
  var wedgeUp = (d) => ({ shape: SHAPE.roof, ...orient(SHAPE.roof, `up${d}`, (x, y, z) => y < dot(x, z, DIRS[d])) });
  var wedgeDown = (d) => ({ shape: SHAPE.roof, ...orient(SHAPE.roof, `down${d}`, (x, y, z) => y > -dot(x, z, DIRS[d])) });
  var wedgeVertical = (a, b) => ({ shape: SHAPE.roof, ...orient(SHAPE.roof, `vert${a}${b}`, (x, y, z) => dot(x, z, DIRS[a]) + dot(x, z, DIRS[b]) > 0) });
  var cornerOutUp = (a, b) => ({ shape: SHAPE.roofOuter, ...orient(SHAPE.roofOuter, `oup${a}${b}`, (x, y, z) => y < Math.min(dot(x, z, DIRS[a]), dot(x, z, DIRS[b]))) });
  var cornerInUp = (a, b) => ({ shape: SHAPE.roofInner, ...orient(SHAPE.roofInner, `iup${a}${b}`, (x, y, z) => y < Math.max(dot(x, z, DIRS[a]), dot(x, z, DIRS[b]))) });
  var cornerCap = (a, b) => ({ shape: SHAPE.bevelOuter, ...orient(SHAPE.bevelOuter, `cap${a}${b}`, (x, y, z) => y < dot(x, z, DIRS[a]) + dot(x, z, DIRS[b]) - 0.5) });
  var cornerOutDown = (a, b) => ({ shape: SHAPE.roofOuter, ...orient(SHAPE.roofOuter, `odn${a}${b}`, (x, y, z) => y > -Math.min(dot(x, z, DIRS[a]), dot(x, z, DIRS[b]))) });
  var cornerInDown = (a, b) => ({ shape: SHAPE.roofInner, ...orient(SHAPE.roofInner, `idn${a}${b}`, (x, y, z) => y > Math.min(-dot(x, z, DIRS[a]), -dot(x, z, DIRS[b]))) });
  var bevelInDown = (a, b) => ({ shape: SHAPE.bevelInner, ...orient(SHAPE.bevelInner, `bidn${a}${b}`, (x, y, z) => dot(x, z, DIRS[a]) + dot(x, z, DIRS[b]) + y > -0.5) });
  var bevelOutDown = (a, b) => ({ shape: SHAPE.bevelOuter, ...orient(SHAPE.bevelOuter, `bodn${a}${b}`, (x, y, z) => dot(x, z, DIRS[a]) + dot(x, z, DIRS[b]) + y > 0.5) });
  var HANGING = (() => {
    const out = [], P = [["N", "E"], ["E", "S"], ["S", "W"], ["W", "N"]];
    for (const d of ["N", "E", "S", "W"]) out.push({ kind: "chamfer", a: d, sh: wedgeDown(d) });
    for (const [a, b] of P) out.push(
      { kind: "in", a, b, sh: cornerInDown(a, b) },
      { kind: "out", a, b, sh: cornerOutDown(a, b) },
      { kind: "bevelIn", a, b, sh: bevelInDown(a, b) },
      { kind: "bevelOut", a, b, sh: bevelOutDown(a, b) }
    );
    return out;
  })();
  var FU = [-0.36, -0.12, 0.13, 0.37];
  var FW = [-0.38, -0.14, 0.11, 0.35];
  var faceCache = /* @__PURE__ */ new WeakMap();
  var dirIndex = (d) => d[0] ? d[0] > 0 ? 0 : 1 : d[1] ? d[1] > 0 ? 2 : 3 : d[2] > 0 ? 4 : 5;
  function faceMask(p, d, s = 1) {
    if (!p) return 0;
    if (p.shape == null) return 65535;
    let t = faceCache.get(p);
    if (!t) {
      t = new Int32Array(12).fill(-1);
      faceCache.set(p, t);
    }
    const k = dirIndex(d) * 2 + (s > 0 ? 0 : 1);
    if (t[k] >= 0) return t[k];
    let m = 0;
    const ax = d.findIndex((c) => c !== 0), [u, w] = [0, 1, 2].filter((i2) => i2 !== ax);
    let i = 0;
    for (const a of FU) for (const b of FW) {
      const q = [0, 0, 0];
      q[ax] = d[ax] * 0.4999 * s;
      q[u] = a;
      q[w] = b;
      if (solidAt(p, q[0], q[1], q[2])) m |= 1 << i;
      i++;
    }
    return t[k] = m;
  }
  function seamBetween(pa, pb, d) {
    const a = faceMask(pa, d, 1), b = faceMask(pb, d, -1);
    if (a === b) return false;
    const part = (m) => m !== 0 && m !== 65535;
    return part(a) && !(pb && pb.shape == null) || part(b) && !(pa && pa.shape == null);
  }
  var PERP = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function faceSeam(P, x, y, z, d) {
    const pa = P(x, y, z), pb = P(x + d[0], y + d[1], z + d[2]);
    if (!seamBetween(pa, pb, d)) return false;
    const flush = (cx, cy, cz, dd) => PERP.some((e) => {
      if (e[0] * dd[0] + e[1] * dd[1] + e[2] * dd[2]) return false;
      const n = P(cx + e[0], cy + e[1], cz + e[2]);
      return n && n.shape == null && !P(cx + e[0] + dd[0], cy + e[1] + dd[1], cz + e[2] + dd[2]);
    });
    if (!pb) return !flush(x, y, z, d);
    if (!pa) return !flush(x + d[0], y + d[1], z + d[2], d.map((c) => -c));
    return true;
  }
  var FACE = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function slopeSeams(model) {
    const { W: W2, L, H, vox, pal } = model;
    const out = [];
    const at = (x, y, z) => x < 0 || z < 0 || y < 0 || x >= W2 || z >= L || y >= H ? 0 : vox[x + W2 * (z + L * y)];
    const P = (x, y, z) => {
      const v = at(x, y, z);
      return v ? pal[v] : null;
    };
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      const v = vox[x + W2 * (z + L * y)];
      if (!v || pal[v].shape == null) continue;
      for (const d of FACE) {
        if (y === 0 && d[1] < 0) continue;
        const n = at(x + d[0], y + d[1], z + d[2]);
        if (n && pal[n].shape != null && d[0] + d[1] + d[2] < 0) continue;
        if (!faceSeam(P, x, y, z, d)) continue;
        out.push({ x, y, z, d, kind: n ? "mismatch" : "open" });
      }
    }
    return out;
  }
  function solidAt(p, x, y, z) {
    const solid = LOCAL[p.shape];
    if (!solid) return true;
    const m = matrix(p.side | 0, p.turn | 0);
    return solid(m[0][0] * x + m[1][0] * y + m[2][0] * z, m[0][1] * x + m[1][1] * y + m[2][1] * z, m[0][2] * x + m[1][2] * y + m[2][2] * z);
  }

  // ../../docs/js/build.js
  var STYLES_SPIRAL = new Set(Object.keys(STYLES).filter((k) => STYLES[k].spiral));
  var ROLES = [
    { key: "wall", label: "Walls", hint: "Main wall surface" },
    { key: "base", label: "Base, roof edge and parapet", hint: "Bottom row of walls, top trim, parapet" },
    { key: "pillar", label: "Corner pillars", hint: "Full-height wall corners" },
    { key: "skirting", label: "Skirting", hint: "First block above the floor along walls" },
    { key: "accent", label: "Accent (default)", hint: "Wall bands and floor lines; rooms can override" },
    { key: "frame", label: "Door frames", hint: "Jambs and headers around doorways" },
    { key: "floor", label: "Room floors", hint: "Main floor of rooms" },
    { key: "aisle", label: "Aisles and corridor floors", hint: "Walkway floor tiles" },
    { key: "ceiling", label: "Ceilings and roof", hint: "One layer: ceiling below, roof above" },
    { key: "light", label: "Light blocks", hint: "Floor grid, ceiling grid, core centre" },
    { key: "bar", label: "Wall light bars (default)", hint: "Vertical bars on the light grid; rooms can override" },
    { key: "glass", label: "Courtyard glass", hint: "Windows facing courtyards and courtyard roofs" },
    { key: "window", label: "Exterior windows", hint: "Window slots in outside walls" },
    { key: "subFloor", label: "Basement floor", hint: "Service floor under the rooms (walkways under corridors use the aisle block)", sub: true },
    { key: "subWall", label: "Basement walls and pillars", hint: "Outer basement walls, support pillars, fill under the basement stairs", sub: true },
    { key: "stairs", label: "Stairs", hint: "Stair block for flights between floors and to the basement; turned to face the right way automatically", stairs: true },
    { key: "rail", label: "Railings", hint: "Railing beside each flight, around the openings above and around atrium galleries", stairs: true },
    { key: "slope", label: "Slopes and chamfers", hint: "Material of the ArchitectureCraft slopes: ceiling chamfers, angled room corners, sloped roof edges", shapes: true },
    { key: "trim", label: "Neon trim", hint: "Glowing strip under the ceiling chamfers and along the edge of atrium galleries", shapes: true },
    { key: "support", label: "Support pillars", hint: "Shaft of the pillars under parts of an upper floor that overhang the floor below", overhang: true },
    { key: "supportCap", label: "Pillar bases and capitals", hint: "The wider plinth at the foot of each support pillar and the capital at its top (and their slopes)", overhang: true },
    { key: "road", label: "Roads and parking lots", hint: "Asphalt of the streets, service roads and parking lots in district layouts", ground: true },
    { key: "roadLine", label: "Road markings", hint: "Parking bay lines", ground: true },
    { key: "sidewalk", label: "Sidewalks and driveways", hint: "Paving beside the roads, alleys and driveways", ground: true },
    { key: "yard", label: "Yards", hint: "Loading and storage yards of warehouses and factories", ground: true },
    { key: "green", label: "Lawns and gardens", hint: "Grass of parks, gardens, lawns and the village green", ground: true },
    { key: "path", label: "Paths", hint: "Footpaths through villages and parks", ground: true },
    { key: "plaza", label: "Plazas and squares", hint: "Paved squares, plazas and the middle of parks", ground: true },
    { key: "lampPost", label: "Light pole posts", hint: "The post of each light pole along the curbs", ground: true },
    { key: "streetLight", label: "Light pole lamps", hint: "The lamp on top of each light pole", ground: true },
    { key: "portcullis", label: "Portcullis and murder holes", hint: "The bars of the portcullis in a castle's gate and of the murder holes in the gate passage's ceiling", castle: "portcullis" },
    { key: "bridgeDeck", label: "Drawbridge deck", hint: "The boards of the drawbridge over a castle's moat", castle: "drawbridge" },
    { key: "bridgeFrame", label: "Drawbridge frame", hint: "The beams along the drawbridge's sides", castle: "drawbridge" },
    { key: "chain", label: "Drawbridge chains", hint: "The chains from the drawbridge's far end up to the gate's wall", castle: "drawbridge" },
    { key: "spire", label: "Tower roofs", hint: "The spires over circular rooms with wizard tower roofs; left unset, each tower takes its room's accent colour", spire: true }
  ];
  var FALLBACK = {
    subFloor: "floor",
    subWall: "base",
    stairs: "frame",
    rail: "glass",
    slope: "wall",
    trim: "bar",
    support: "pillar",
    supportCap: "base",
    road: "base",
    roadLine: "wall",
    sidewalk: "floor",
    yard: "subFloor",
    green: "aisle",
    path: "floor",
    plaza: "floor",
    lampPost: "frame",
    streetLight: "light",
    portcullis: "rail",
    bridgeDeck: "floor",
    bridgeFrame: "frame",
    chain: "rail"
  };
  var SOIL = {
    dirt: { id: "minecraft:dirt", meta: 0, label: "Dirt", color: "8e6945", flags: 0, light: 0, tile: -1 },
    grass: { id: "minecraft:grass", meta: 0, label: "Grass", color: "6c9a3f", flags: 0, light: 0, tile: -1 }
  };
  var WATER = { id: "minecraft:water", meta: 0, label: "Water", color: "3f76e4", flags: 1 | 4, light: 0, tile: -1 };
  function wallBarCells(W2, L, S, TT) {
    const bars = new Uint8Array(W2 * L);
    const wl = (t) => t === WALL || t === DOOR;
    const dir = (x, z) => {
      if (TT(x, z) !== WALL) return 0;
      const n4 = [TT(x + 1, z), TT(x - 1, z), TT(x, z + 1), TT(x, z - 1)];
      if (n4.includes(DOOR)) return 0;
      const horiz = wl(n4[0]) || wl(n4[1]), vert = wl(n4[2]) || wl(n4[3]);
      return horiz && !vert ? 1 : vert && !horiz ? 2 : 0;
    };
    const D = new Uint8Array(W2 * L);
    for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) D[x + W2 * z] = dir(x, z);
    const run = (cells) => {
      const n = cells.length;
      if (n < 3) return;
      const ls = [-1, ...lines(n, S), n];
      cells.forEach((c, i) => {
        const d = Math.min(...ls.map((p) => Math.abs(p - i)));
        bars[c] = d === 0 ? 1 : d >= 2 ? 2 : 0;
      });
    };
    for (let z = 0; z < L; z++) {
      let cells = [];
      for (let x = 0; x <= W2; x++) {
        if (x < W2 && D[x + W2 * z] === 1) cells.push(x + W2 * z);
        else {
          run(cells);
          cells = [];
        }
      }
    }
    for (let x = 0; x < W2; x++) {
      let cells = [];
      for (let z = 0; z <= L; z++) {
        if (z < L && D[x + W2 * z] === 2) cells.push(x + W2 * z);
        else {
          run(cells);
          cells = [];
        }
      }
    }
    return bars;
  }
  var GRADIENT_PARTS = [
    { key: "wall", label: "Walls", role: "wall", dirs: ["storey", "up", "outside", "floor", "across", "along"], hint: "The plain wall between the stripes, bars and pillars, and the slopes beside it; tower walls have their own. Over the whole outside, it also takes in the outside base, skirting, corner pillars, roof edge and parapet, and the tower walls" },
    { key: "towerWall", label: "Tower walls", role: "wall", dirs: ["each", "up", "storey", "floor"], hint: "The walls of round rooms and towers, and the slopes beside them" },
    { key: "floor", label: "Floors", role: "floor", dirs: ["out", "floor", "across", "along"], flat: true, hint: "The main floor block of every room (the design's other blocks stay)" },
    { key: "ceiling", label: "Ceilings and roofs", role: "ceiling", dirs: ["out", "floor", "across", "along"], flat: true, hint: "Flat ceilings, which are also the roof" },
    { key: "dome", label: "Domes", role: "ceiling", dirs: ["each", "out"], hint: "The shells of domes over round rooms" },
    { key: "spire", label: "Tower roofs", role: "spire", dirs: ["each"], hint: "The spires over round rooms with wizard tower roofs" }
  ];
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function gradientStep(t, n, blend, x, y, z, flat = false, seed = 0) {
    if (blend !== "dither" && blend !== "noise") return Math.min(n - 1, Math.floor(t * n));
    const v = t * (n - 1), b = Math.floor(v), f = v - b;
    const [a, c] = flat ? [x, z] : [x + z, y];
    const thr = blend === "dither" ? (BAYER[(a & 3) + 4 * (c & 3)] + 0.5) / 16 : ((Math.imul(x * 73856093 ^ y * 19349663 ^ z * 83492791, 2246822519) ^ seed) >>> 0) / 4294967296;
    return Math.min(n - 1, b + (f > thr ? 1 : 0));
  }
  function gridOffset(n, S) {
    for (let c = 0; c < S; c++) if (((2 * c - (n - 1)) % S + S) % S === 0) return c;
    return Math.floor((n - 1) % S / 2);
  }
  var CAP_RING = [];
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (dx || dz) CAP_RING.push({ dx, dz });
  function build(layIn, cfg, palette, roomAccent) {
    const noLights = !!cfg.noLights;
    if (noLights) cfg = {
      ...cfg,
      floorLights: false,
      ceilingLights: false,
      courtLights: false,
      domeGlow: false,
      streetLamps: false,
      autoLight: false,
      corridorEdges: cfg.corridorEdges === "light" ? "accent" : cfg.corridorEdges
    };
    const N = Math.max(1, Math.min(8, Array.isArray(layIn) ? layIn.length : cfg.floors | 0 || 1));
    const lays = Array.isArray(layIn) ? layIn : Array(N).fill(layIn);
    const accs = Array.isArray(layIn) ? roomAccent || [] : Array(N).fill(roomAccent);
    const lay = lays[0];
    const { W: W2, L } = lay;
    const S = Math.max(2, cfg.lightSpacing | 0);
    const topH = (s) => {
      const k = s.like || s.kind;
      return k === "hub" ? cfg.hubH : k === "corridor" ? cfg.corrH : cfg.roomH;
    };
    const maxTop = Math.max(...lays[N - 1].spaces.filter((s) => s.area > 0).map(topH), 3);
    const lowH = Math.max(3, cfg.storeyH | 0 || 6);
    const BF = cfg.basement ? Math.max(2, cfg.basementH | 0) + 1 : 0;
    const MD = lay.moat && STYLES[cfg.style]?.castle ? 3 : 0;
    const WD = cfg.water && (lay.ground || (lay.courts || []).length) ? 2 : 0;
    const F2 = Math.max(BF, MD, WD);
    const G2 = cfg.service && N > 1 && !STYLES[cfg.style]?.castle ? Math.max(2, Math.min(6, cfg.serviceH | 0 || 2)) + 1 : 0;
    const rise = lowH + 1 + G2;
    const storeys = [];
    for (let k = 0, y = F2; k < N; k++, y += rise) storeys.push({ k, y, top: k === N - 1, h: k === N - 1 ? maxTop : lowH, lay: lays[k] });
    const domes = cfg.roundRoof === "dome", spires = cfg.roundRoof === "spire";
    const domeRise = (sp) => Math.min(20, Math.round(sp.round.r + 0.5));
    const castleStyle = !!STYLES[cfg.style]?.castle;
    const roofSlopes = [];
    const crest = new Uint8Array(W2 * L);
    const pointed = (sp) => castleStyle && cfg.towerRoof === "spire" && !!sp.tower && sp.area > 0;
    const flatTop = (sp) => castleStyle && cfg.towerRoof === "battlements" && !!sp.tower;
    const rad = (sp) => sp.round ? sp.round.r : Math.min(sp.box.x1 - sp.box.x0 + 1, sp.box.z1 - sp.box.z0 + 1) / 2;
    const rDist = (sp, x, z) => {
      if (sp.round) return segDist(x, z, sp.round);
      const b = sp.box, dx = Math.abs(x - (b.x0 + b.x1 + 1) / 2), dz = Math.abs(z - (b.z0 + b.z1 + 1) / 2);
      return sp.shape === "octagon" ? Math.max(dx, dz, 0.705 * (dx + dz)) : Math.max(dx, dz);
    };
    const spireRise = (sp) => Math.min(56, Math.round(rad(sp) * 3.2 + 3));
    const maxRise = Math.max(0, ...lays.flatMap((l) => l.spaces.filter((s) => s.area > 0 && (s.round && (domes || spires) || pointed(s))).map((sp) => spires || pointed(sp) ? spireRise(sp) + 5 : domeRise(sp))), cfg.bartizans ? 4 : 0);
    const H = storeys[N - 1].y + maxTop + 4 + maxRise;
    const vox = new Uint16Array(W2 * L * H);
    const pal = [null], palKey = /* @__PURE__ */ new Map();
    const idx = (x, y, z) => x + W2 * (z + L * y);
    const grads = Object.entries(cfg.gradients || {}).filter(([k, g]) => GRADIENT_PARTS.some((p) => p.key === k) && g && g.steps && g.steps.length);
    const partOf = grads.length ? new Uint8Array(W2 * L * H) : null;
    const objOf = grads.length ? new Int16Array(W2 * L * H) : null, tagV = grads.length ? new Uint16Array(W2 * L * H) : null;
    const PART = Object.fromEntries(GRADIENT_PARTS.map((p, i) => [p.key, i + 1]));
    const wallOut = grads.some(([k, g]) => k === "wall" && g.dir === "outside");
    const towersOwn = grads.some(([k]) => k === "towerWall");
    const wallPart = (round, exterior) => round && !(wallOut && exterior && !towersOwn) ? "towerWall" : "wall";
    const mark = partOf ? (x, y, z, part, obj) => {
      if (y < 0 || y >= H) return;
      const i = idx(x, y, z);
      partOf[i] = PART[part];
      objOf[i] = obj ?? -1;
      tagV[i] = vox[i];
    } : () => {
    };
    const outMark = (x, y, z, obj) => {
      if (!wallOut || y < 0 || y >= H) return;
      const v = vox[idx(x, y, z)];
      if (v && pal[v] && pal[v].shape == null && !pal[v].light && !pal[v].glow && !(pal[v].flags & 1)) mark(x, y, z, "wall", obj);
    };
    const at = (x, z) => x + z * W2;
    const matKey = (p) => `${p.id}|${p.meta | 0}`;
    const inb = (x, z) => x >= 0 && z >= 0 && x < W2 && z < L;
    const ref = (r, sh) => {
      if (!r) return 0;
      const shape = sh ? sh.shape : null;
      const glow = !noLights && !!r.glow && (shape == null || GLOW_OF[shape] != null);
      const k = `${r.id}|${r.meta | 0}|${glow ? 1 : 0}|${shape ?? ""}|${sh ? sh.side : ""}|${sh ? sh.turn : ""}|${sh && sh.cut || ""}`;
      if (!palKey.has(k)) {
        palKey.set(k, pal.length);
        const p = { id: r.id, meta: r.meta | 0, glow, label: !glow && r.glow && r.label ? r.label.replace(/^Glowing /, "") : r.label, color: r.color, light: r.light | 0, flags: r.flags | 0, tile: r.tile ?? -1, top: r.top ?? -1, tier: r.tier ?? 0 };
        if (shape != null) {
          Object.assign(p, {
            shape,
            side: sh.side,
            turn: sh.turn,
            cut: sh.cut || null,
            flags: (p.flags | 1 | 4) & ~2,
            fixed: true,
            label: `${p.label || r.id} (${SHAPE_NAME[shape]})`
          });
        }
        pal.push(p);
      }
      return palKey.get(k);
    };
    const AC = cfg.shapes !== false;
    const cren = { "1-1": [1, 1], "2-1": [2, 1], "3-2": [3, 2] }[cfg.crenels] || (cfg.crenels !== "plain" && STYLES[cfg.style]?.castle ? [1, 1] : null);
    const shaped = (name, sh, s) => ref(palette[name] || palette[FALLBACK[name]], sh && { ...sh, cut: name });
    let curAcc = accs[0];
    const roleBlock = (name, s) => {
      if (s != null && curAcc && curAcc[s]) {
        if (name === "accent" && curAcc[s].accent) return curAcc[s].accent;
        if (name === "bar" && curAcc[s].bar) return curAcc[s].bar;
      }
      return palette[name] || palette[FALLBACK[name]];
    };
    const role = (name, s) => ref(roleBlock(name, s));
    const shapedRole = (name, s, sh) => ref(roleBlock(name, s), sh && { ...sh, cut: name });
    const setAbs = (x, y, z, v) => {
      if (y >= 0 && y < H) vox[idx(x, y, z)] = v;
    };
    const cx = gridOffset(W2, S), cz = gridOffset(L, S);
    const onGrid = (x, z) => ((x - cx) % S + S) % S === 0 && ((z - cz) % S + S) % S === 0;
    const roomGrid = (sp) => sp && sp.kind === "room" && !sp.round;
    const lightAt = (sp, x, z) => roomGrid(sp) ? isSlot(axes(sp.box, x, z, S)) : onGrid(x, z);
    const emits = (v) => !!v && pal[v].shape == null && (pal[v].glow || pal[v].light > 0);
    const prio = { hub: 3, room: 2, corridor: 1 };
    const isB = (t) => t === FLOOR || t === WALL || t === DOOR;
    const bridge = (sp) => !!(sp && sp.bridge) && cfg.skybridge !== false;
    const D4 = [["E", 1, 0], ["W", -1, 0], ["S", 0, 1], ["N", 0, -1]];
    const OPP = { E: "W", W: "E", N: "S", S: "N" };
    const VERTICAL = [["N", "W"], ["N", "E"], ["S", "W"], ["S", "E"]].map(([a, b]) => ({ a, b, ...wedgeVertical(a, b) }));
    const plans = lays.map((l) => {
      const P = { lay: l, spaces: l.spaces, type: l.type, sid: l.sid };
      P.T = (x, z) => inb(x, z) ? l.type[at(x, z)] : OUT;
      P.SID = (x, z) => inb(x, z) ? l.sid[at(x, z)] : -1;
      const mir = !!(cfg.symmetric || cfg.mirror);
      P.owner = (list) => list.slice().sort((a, b) => prio[l.spaces[b].kind] - prio[l.spaces[a].kind] || mir && (l.spaces[b].area | 0) - (l.spaces[a].area | 0) || a - b)[0];
      P.entrance = new Uint8Array(W2 * L);
      for (const e of l.entrances) for (const [x, z] of e.cells) P.entrance[at(x, z)] = 1;
      return P;
    });
    const castle = !!STYLES[cfg.style]?.castle;
    const gateDoor = /* @__PURE__ */ new Map();
    if (castle && cfg.portcullis) {
      const P0 = plans[0], isGate = (x, z) => {
        const s = P0.SID(x, z);
        return s >= 0 && P0.spaces[s].gate;
      };
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (P0.T(x, z) !== DOOR || !(isGate(x, z - 1) || isGate(x, z + 1)) || gateDoor.has(at(x, z))) continue;
        let e = x;
        while (P0.T(e + 1, z) === DOOR) e++;
        const w = e - x + 1, port = P0.T(x, z + 1) === OUT;
        for (let u = x; u <= e; u++) gateDoor.set(at(u, z), { w, p: Math.min(u - x, e - u), port });
      }
    }
    const { T, SID } = plans[0];
    const spaces = lay.spaces;
    const wallTops = [], barSets = [];
    for (const st of storeys) {
      curAcc = accs[st.k];
      wallTops[st.k] = storey(st);
    }
    curAcc = accs[0];
    if (cfg.courtyard === "glass") {
      for (const st of storeys) {
        const up = plans[st.k + 1], wallTop = wallTops[st.k];
        for (const cells of st.lay.courts) {
          const open = cells.filter((c) => !up || up.type[c] === OUT);
          if (!open.length) continue;
          let top = 0;
          for (const c of cells) {
            const x = c % W2, z = c / W2 | 0;
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inb(x + dx, z + dz)) top = Math.max(top, wallTop[at(x + dx, z + dz)]);
          }
          if (top <= 0) continue;
          for (const c of open) {
            const x = c % W2, z = c / W2 | 0;
            setAbs(x, top, z, cfg.courtLights && onGrid(x, z) ? ref(palette.light) : ref(palette.glass));
          }
        }
      }
    }
    const warnings = [];
    const pads = [];
    const used = /* @__PURE__ */ new Map();
    const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    const spirals = /* @__PURE__ */ new Map();
    const stairKinds = { flight: 0, spiral: 0 };
    const services = G2 ? storeys.slice(0, -1).map((st) => {
      curAcc = accs[st.k];
      return serviceFloor(st);
    }) : [];
    curAcc = accs[0];
    const sub = BF ? basement() : null;
    const ladders = [];
    const unjoined = [];
    if (BF && !flight(0, F2, plans[0], plans[0], () => role("subWall"), sub)) {
      if (ladder(0, F2, plans[0], plans[0], sub)) {
        ladders.push(-1);
        warnings.push("No room had space for the basement stairs, so a ladder leads down instead. Make rooms larger or lower the basement for stairs.");
      } else warnings.push("There is no way into the basement. Make rooms larger or lower the basement.");
    }
    for (let k = 0; k < N - 1; k++) {
      curAcc = accs[k];
      if (storeys[k].lay.noHalls) {
        for (const grp of buildingsOf(storeys[k].lay)) {
          if (grp.every((sp) => plans[k + 1].T(sp.box.x0 + sp.box.x1 >> 1, sp.box.z0 + sp.box.z1 >> 1) === OUT)) continue;
          const bk = grp[0].bld != null ? `b${grp[0].bld}` : `s${grp[0].id}`;
          const above = (n, sp) => n < N && plans[n].T(sp.box.x0 + sp.box.x1 >> 1, sp.box.z0 + sp.box.z1 >> 1) !== OUT;
          const narrow = Math.max(...grp.map((sp) => Math.min(sp.box.x1 - sp.box.x0, sp.box.z1 - sp.box.z0) + 1)) < 9;
          if (!spirals.has(bk) && narrow && grp.some((sp) => above(k + 2, sp)) && grp.some((sp) => spiral2(storeys[k].y, rise, plans[k], plans[k + 1], sp.id, bk))) continue;
          if (!spirals.has(bk) && grp.some((sp) => flight(storeys[k].y, rise, plans[k], plans[k + 1], (s2) => role("wall", s2.id), null, sp.id))) continue;
          if (grp.some((sp) => spiral2(storeys[k].y, rise, plans[k], plans[k + 1], sp.id, bk))) continue;
          if (grp.some((sp) => flight(storeys[k].y, rise, plans[k], plans[k + 1], (s2) => role("wall", s2.id), null, sp.id))) continue;
          if (grp.some((sp) => ladder(storeys[k].y, rise, plans[k], plans[k + 1], null, sp.id))) {
            ladders.push(k);
            warnings.push(`${grp[0].name} had no space for stairs, so a ladder leads up from it.`);
          } else {
            unjoined.push(k);
            warnings.push(`${grp[0].name} has no way up to floor ${k + 2}.`);
          }
        }
        continue;
      }
      const towers = plans[k].spaces.filter((sp) => sp.stairTower && sp.area && plans[k + 1].spaces.some((u) => u.stairTower === sp.stairTower));
      if (towers.length) {
        let any = false;
        for (const sp of towers) if (spiral2(storeys[k].y, rise, plans[k], plans[k + 1], sp.id, `tower${sp.stairTower}`)) any = true;
        if (any) continue;
      }
      if (STYLES_SPIRAL.has(cfg.style) && spiral2(storeys[k].y, rise, plans[k], plans[k + 1])) continue;
      if (flight(storeys[k].y, rise, plans[k], plans[k + 1], (sp) => role("wall", sp.id), null)) continue;
      if (spiral2(storeys[k].y, rise, plans[k], plans[k + 1])) continue;
      if (ladder(storeys[k].y, rise, plans[k], plans[k + 1], null)) {
        ladders.push(k);
        warnings.push(`No spot on both floor ${k + 1} and floor ${k + 2} had space for stairs, so a ladder joins them.`);
      } else {
        unjoined.push(k);
        warnings.push(`Floor ${k + 1} and floor ${k + 2} could not be joined: they share no open floor. Try another variation for floor ${k + 2}.`);
      }
    }
    curAcc = accs[0];
    for (const sv of services) {
      const rail = ref(palette.rail || palette.glass);
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (!sv.walk[at(x, z)]) continue;
        const well = (x2, z2) => {
          const b = vox[idx(x2, sv.y, z2)];
          return !b || pal[b].fixed;
        };
        if (well(x, z)) {
          sv.walk[at(x, z)] = 0;
          continue;
        }
        let full = false;
        for (let y = sv.y + 1; y <= sv.y + sv.h; y++) if (vox[idx(x, y, z)]) full = true;
        if (full) {
          sv.walk[at(x, z)] = 0;
          continue;
        }
        if (D4.some(([, dx, dz]) => inb(x + dx, z + dz) && well(x + dx, z + dz) && !vox[idx(x + dx, sv.y + 1, z + dz)] && isB(plans[sv.k].type[at(x + dx, z + dz)]))) {
          setAbs(x, sv.y + 1, z, rail);
          sv.walk[at(x, z)] = 0;
        }
      }
    }
    for (const sv of services) {
      const groups = storeys[sv.k].lay.noHalls ? buildingsOf(storeys[sv.k].lay).filter((g) => g.some((sp) => anyWalk(sv, sp.id))) : [null];
      if (!groups.length || groups.some((g) => !hatch(sv, g && g.map((sp) => sp.id)))) warnings.push(`No spot by a wall on floor ${sv.k + 1} had room for a ladder up to the service floor above it.`);
    }
    const pillarSpots = [];
    const supports = cfg.overhang > 0 ? pillars() : 0;
    const outdoor = lay.ground ? outdoors() : null;
    const moat = MD ? digMoat() : null;
    if (cfg.talus) talus();
    if (cfg.grandEntrance && (!STYLES[cfg.style]?.district || castleStyle)) grandEntrance();
    if (lay.wall) perimeterWall();
    if (AC) for (const st of storeys) {
      curAcc = accs[st.k];
      shapes(st);
    }
    for (const st of storeys) {
      curAcc = accs[st.k];
      floorDesign(st);
    }
    curAcc = accs[0];
    if (castle) gatehouse();
    if (roofSlopes.length) fixRoofEdges();
    if (grads.length) gradients();
    const water = { pools: 0, fountains: 0, canals: 0, bridges: 0, courts: 0, moat: 0, cells: 0 };
    if (WD) waterFeatures(water);
    if (moat && cfg.moatWater) floodMoat(water);
    const earth = cfg.groundFill && BF > 0 && !MD ? fillEarth() : moat ? moat.earth : 0;
    if (noLights) unlight();
    let topY = H - 1;
    const layerEmpty = (y) => {
      for (let i = y * W2 * L, e = i + W2 * L; i < e; i++) if (vox[i]) return false;
      return true;
    };
    while (topY > 0 && layerEmpty(topY)) topY--;
    const H2 = topY + 1;
    const model = {
      W: W2,
      L,
      H: H2,
      vox: H2 === H ? vox : vox.slice(0, W2 * L * H2),
      pal,
      floorY: F2,
      storeys,
      services,
      sub,
      warnings,
      ladders,
      unjoined,
      pads,
      supports,
      pillarSpots,
      earth,
      moat: moat && { y: moat.y, bed: moat.bed, depth: MD },
      stairs: stairKinds,
      outdoor: outdoor && outdoor.paved,
      poles: outdoor ? outdoor.poles : 0,
      poleSpots: outdoor ? outdoor.poleSpots : [],
      groundLights: outdoor ? outdoor.groundLights : 0,
      crest,
      sym: symAxes(cfg, W2, L) || [],
      water
    };
    model.counts = new Uint32Array(pal.length);
    for (const v of model.vox) model.counts[v]++;
    model.seams = AC ? slopeSeams(model) : [];
    if (model.seams.length) warnings.push(`${model.seams.length} place${model.seams.length > 1 ? "s" : ""} where sloped edges don't line up: a slope stops short in the air or meets another at a different angle. Turn on "Slope seams" in the Layers view to find them.`);
    return model;
    function outdoors() {
      const g = lay.ground, P0 = plans[0];
      const ROLE2 = [null, "road", "roadLine", "sidewalk", "yard", "green", "path", "plaza"];
      const paved = new Uint8Array(W2 * L);
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        const i = at(x, z);
        if (!g[i] || g[i] === GROUND.MOAT || P0.T(x, z) !== OUT || vox[idx(x, F2, z)] || vox[idx(x, F2 + 1, z)]) continue;
        setAbs(x, F2, z, role(ROLE2[g[i]]));
        paved[i] = 1;
      }
      const G3 = GROUND, post = role("lampPost"), lamp = role("streetLight");
      const isRoad = (i) => g[i] === G3.ROAD || g[i] === G3.LINE;
      const poles = [];
      const nearDoor = (x, z) => {
        for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (P0.T(x + dx, z + dz) === DOOR) return true;
        return false;
      };
      const clear = (x, z, gap) => {
        const i = at(x, z);
        if (!inb(x, z) || !paved[i] || isRoad(i) || nearDoor(x, z)) return false;
        for (let y = F2 + 1; y <= F2 + 3; y++) if (vox[idx(x, y, z)]) return false;
        return !poles.some(([px, pz]) => Math.max(Math.abs(px - x), Math.abs(pz - z)) < gap);
      };
      const lamps = cfg.streetLamps !== false, hiddenAt = [];
      const canGlow = (r) => !!r && !r.glow && !r.light && !(r.flags & 1) && (!(r.flags & 4) || r.id === "minecraft:grass");
      const groundGlow = (x, z) => {
        let r = roleBlock(ROLE2[g[at(x, z)]]);
        if (!canGlow(r)) {
          for (const [, dx, dz] of D4) {
            const j = at(x + dx, z + dz);
            if (inb(x + dx, z + dz) && paved[j] && canGlow(roleBlock(ROLE2[g[j]]))) {
              r = roleBlock(ROLE2[g[j]]);
              break;
            }
          }
          if (!canGlow(r)) r = [palette.sidewalk, palette.plaza].find(canGlow);
        }
        return r ? ref({ ...r, glow: true, flags: r.flags & ~4, label: `Glowing ${r.label || r.id}` }) : role("light");
      };
      const put = (x, z) => {
        if (lamps) {
          setAbs(x, F2 + 1, z, post);
          setAbs(x, F2 + 2, z, post);
          setAbs(x, F2 + 3, z, lamp);
        } else {
          setAbs(x, F2, z, groundGlow(x, z));
          hiddenAt.push([x, z]);
        }
        poles.push([x, z]);
      };
      const POLE_GAP = 6;
      const curbAx = (x, z, dx, dz) => {
        const i = at(x, z);
        if (!paved[i] || g[i] !== G3.WALK) return false;
        return [[dz, dx], [-dz, -dx]].some(([ex, ez]) => inb(x + ex, z + ez) && isRoad(at(x + ex, z + ez)));
      };
      const parts = [];
      for (const [dx, dz] of [[1, 0], [0, 1]]) {
        const N2 = dx ? L : W2, M = dx ? W2 : L, xy = (u, v) => dx ? [u, v] : [v, u];
        for (let v = 0; v < N2; v++) for (let u = 0; u < M; u++) {
          const [x, z] = xy(u, v);
          if (!curbAx(x, z, dx, dz) || !clear(x, z, 0)) continue;
          if (u > 0 && curbAx(...xy(u - 1, v), dx, dz) && clear(...xy(u - 1, v), 0)) continue;
          let e = u;
          while (e + 1 < M && curbAx(...xy(e + 1, v), dx, dz) && clear(...xy(e + 1, v), 0)) e++;
          parts.push({ xy, v, a: u, n: e - u + 1, cut0: u > 0 && curbAx(...xy(u - 1, v), dx, dz), cut1: e + 1 < M && curbAx(...xy(e + 1, v), dx, dz) });
        }
      }
      const cand = /* @__PURE__ */ new Map();
      for (const { xy, v, a, n, cut0, cut1 } of parts) {
        let k = Math.round((n - 1) / POLE_GAP);
        const mid = (n - 1) / 2;
        if (k && n % 2 === 0 && k % 2 === 0) k += Math.abs((n - 1) / (k + 1) - POLE_GAP) < Math.abs((n - 1) / (k - 1 || 1e9) - POLE_GAP) ? 1 : -1;
        const offs = k ? Array.from({ length: k + 1 }, (_, j) => {
          const t = j * (n - 1) / k;
          return t <= mid ? Math.ceil(t - 0.5) : Math.floor(t + 0.5);
        }) : n % 2 ? [mid] : n === 2 && cut0 !== cut1 ? [cut0 ? 1 : 0] : [];
        for (const o of offs) {
          const [x, z] = xy(a + o, v), key = at(x, z);
          if (!cand.has(key) || cand.get(key).n < n) cand.set(key, { x, z, n });
        }
      }
      const byLen = /* @__PURE__ */ new Map();
      for (const c of cand.values()) byLen.set(c.n, (byLen.get(c.n) || []).concat(c));
      for (const n of [...byLen.keys()].sort((p, q) => q - p)) {
        const grp = byLen.get(n);
        const ok = grp.filter((c) => clear(c.x, c.z, 3) && !grp.some((d) => d !== c && Math.max(Math.abs(d.x - c.x), Math.abs(d.z - c.z)) < 3));
        for (const c of ok) put(c.x, c.z);
      }
      if (lamps) for (const [x, z] of poles) paved[at(x, z)] = 0;
      return { paved, poles: lamps ? poles.length : 0, poleSpots: poles, groundLights: hiddenAt.length };
    }
    function storey(st) {
      const Y = st.y, ground = st.k === 0;
      const P = plans[st.k], up = plans[st.k + 1];
      const { SID: SID2, owner, entrance, sid, spaces: spaces2 } = P, T2 = P.T;
      const wallTop = new Int16Array(W2 * L).fill(-1);
      const Tk = (x, z) => {
        const t = T2(x, z);
        return !ground && t === DOOR && entrance[at(x, z)] ? WALL : t;
      };
      const barCell = barSets[st.k] = wallBarCells(W2, L, S, Tk);
      const spaceH = (sp) => st.top ? topH(sp) : lowH;
      const set2 = (x, y, z, v) => setAbs(x, y + Y, z, v);
      const machiWalls = [], bartCorners = [], machi = (s) => !!cfg.machicolations && s != null && (castleStyle ? !!(spaces2[s].tower || spaces2[s].gate) : !bridge(spaces2[s]));
      const nearVoid = (x, z) => {
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (T2(x + dx, z + dz) === VOID) return true;
        return false;
      };
      const trimOn = AC && cfg.trim !== false && cfg.chamfer !== false;
      const adj = (x, z) => {
        const out = /* @__PURE__ */ new Set();
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const s = SID2(x + dx, z + dz);
          if (s >= 0 && Tk(x + dx, z + dz) === FLOOR) out.add(s);
        }
        return [...out];
      };
      const domeTop = new Int16Array(W2 * L).fill(-1), domeOf = new Int16Array(W2 * L).fill(-1), domed = /* @__PURE__ */ new Set();
      const spireOf = new Int16Array(W2 * L).fill(-1), spired = [];
      if (domes || spires || pointed({ tower: true, area: 1 })) for (const sp of spaces2) {
        if (!sp.area || !(sp.round || pointed(sp)) || flatTop(sp)) continue;
        const cells = [];
        for (let i = 0; i < W2 * L; i++) if (sid[i] === sp.id && P.type[i] === FLOOR) cells.push(i);
        if (up && cells.some((i) => isB(up.type[i]) || up.type[i] === VOID)) continue;
        if (spires || pointed(sp)) {
          for (const i of cells) spireOf[i] = sp.id;
          spired.push(sp);
          domed.add(sp.id);
          continue;
        }
        if (!domes) continue;
        const R3 = sp.round.r + 0.5, rise2 = domeRise(sp);
        for (const i of cells) {
          const d = segDist(i % W2 + 0.5, (i / W2 | 0) + 0.5, sp.round);
          domeTop[i] = Math.max(1, Math.round(rise2 * Math.sqrt(Math.max(0, 1 - (d / R3) ** 2))));
          domeOf[i] = sp.id;
        }
        domed.add(sp.id);
      }
      const dome = (x, z, h, s) => {
        const i = at(x, z), top = domeTop[i];
        let lo = top;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lo = Math.min(lo, inb(x + dx, z + dz) && domeOf[at(x + dx, z + dz)] === s ? domeTop[at(x + dx, z + dz)] : 0);
        const sp = spaces2[s], crown = segDist(x + 0.5, z + 0.5, sp.round) < sp.round.r * 0.28;
        for (let y = Math.max(0, lo); y <= top; y++) {
          const v = y === top && crown ? ref(palette.glass) : y === top && cfg.ceilingLights && onGrid(x, z) ? role("light", s) : role("ceiling", s);
          set2(x, h + 1 + y, z, v);
          if (v === role("ceiling", s)) mark(x, Y + h + 1 + y, z, "dome", s);
        }
        const b0 = Math.max(0, lo), low = vox[idx(x, Y + h + 1 + b0, z)];
        if (cfg.domeGlow && !(b0 === top && crown) && !emits(low) && isSlot(axes(sp.box, x, z, Math.max(2, Math.round(S / 2)))))
          set2(x, h + 1 + b0, z, hidden(roleBlock("ceiling", s)));
      };
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        const t = Tk(x, z);
        if (t === OUT || t === COURT) continue;
        if (t === VOID) {
          const h2 = st.top ? topH({ kind: "corridor" }) : lowH;
          if (!up || !isB(up.type[at(x, z)]) && up.type[at(x, z)] !== VOID) set2(x, h2 + 1, z, cfg.ceilingLights && onGrid(x, z) ? role("light") : ref(palette.glass));
          continue;
        }
        if (t === FLOOR) {
          const s = sid[at(x, z)], sp = spaces2[s], h2 = spaceH(sp);
          let f = role("floor", s);
          const b = sp.box;
          const nearWall = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => Tk(x + dx, z + dz) === WALL || Tk(x + dx, z + dz) === DOOR);
          if (sp.kind === "corridor") {
            f = nearWall && cfg.corridorEdges !== "none" ? role(cfg.corridorEdges === "light" ? "light" : "accent", s) : role("aisle", s);
          } else if (sp.round && (sp.kind === "hub" || cfg.floorStyle === "border")) {
            const d = segDist(x + 0.5, z + 0.5, sp.round), r = sp.round.r;
            if (sp.kind === "hub") f = d < 1 ? role("light", s) : Math.floor(d) % 4 === 0 ? role("accent", s) : role("floor", s);
            else if (d >= r - 2 && d < r - 1) f = role("accent", s);
          } else if (sp.kind === "hub") {
            const hx = (b.x0 + b.x1) / 2, hz = (b.z0 + b.z1) / 2;
            const d = Math.floor(Math.max(Math.abs(x - hx), Math.abs(z - hz)));
            f = d === 0 ? role("light", s) : d % 4 === 0 ? role("accent", s) : role("floor", s);
            if ((x === b.x0 || x === b.x1) && (z === b.z0 || z === b.z1)) f = role("light", s);
          }
          if (cfg.floorLights && onGrid(x, z) && sp.kind === "hub") f = role("light", s);
          const below = vox[idx(x, Y, z)];
          if (!ground && emits(below)) f = below;
          if (!ground && nearVoid(x, z)) {
            set2(x, 0, z, AC && cfg.trim !== false ? role("trim") : role("accent", s));
            set2(x, 1, z, ref(palette.rail || palette.glass));
          } else {
            set2(x, 0, z, f);
            if (f === role("floor", s)) mark(x, Y, z, "floor", s);
          }
          const glassRoof = bridge(sp) && (!up || !isB(up.type[at(x, z)]));
          if (domeOf[at(x, z)] >= 0) dome(x, z, h2, s);
          else if (spireOf[at(x, z)] >= 0) {
          } else if (!(up && up.type[at(x, z)] === VOID)) {
            const c = cfg.ceilingLights && lightAt(sp, x, z) ? role("light", s) : glassRoof ? ref(palette.glass) : role("ceiling", s);
            set2(x, h2 + 1, z, c);
            if (c === role("ceiling", s)) mark(x, Y + h2 + 1, z, "ceiling", s);
          }
          continue;
        }
        const near = adj(x, z);
        const glassWall = near.length > 0 && near.every((s) => bridge(spaces2[s]));
        const hs = near.map((s) => spaceH(spaces2[s]));
        const h = hs.length ? Math.max(...hs) : spaceH({ kind: "room" });
        const own = near.length ? owner(near) : null;
        const n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => Tk(x + dx, z + dz));
        const exterior = n4.includes(OUT), court = n4.includes(COURT);
        wallTop[at(x, z)] = Y + h + 1;
        const open = st.top || !isB(up.type[at(x, z)]);
        const ownM = near.length ? owner(near) : null;
        const roofEdge = (cfg.parapet || cren || !castleStyle && machi(ownM)) && open && !near.some((s) => domed.has(s));
        const cut = AC && cfg.roofSlope !== false ? outline(x, z) : null;
        const topCut = cut && open && !cren && !(!castleStyle && roofEdge && exterior && machi(ownM)) ? cut.top : null;
        if (!castleStyle && cfg.bartizans && roofEdge && exterior && t === WALL) bartCorners.push({ x, z, h, own: ownM });
        if (t === DOOR) {
          const dh = Math.max(2, Math.min(cfg.doorH, (hs.length ? Math.min(...hs) : h) - 1));
          const corr = near.find((s) => spaces2[s].kind === "corridor");
          set2(x, 0, z, role(corr != null ? "aisle" : "floor", corr ?? own));
          set2(x, dh + 1, z, role("frame", own));
          const gd = ground && gateDoor.get(at(x, z));
          if (gd) {
            const steps = Math.min(2, gd.w - 1 >> 1), inArch = (y) => gd.p < steps && y > dh - (steps - gd.p);
            for (let y = 1; y <= dh; y++) if (inArch(y)) set2(x, y, z, role("frame", own));
            if (gd.port) {
              for (let y = Math.max(4, Math.ceil(dh / 2) + 1); y <= dh; y++) if (!inArch(y)) set2(x, y, z, role("portcullis"));
            }
          }
          for (let y = dh + 2; y <= h; y++) {
            const r = trimOn && h >= 5 && y === h - 1 ? role("trim") : cfg.bands && h >= 6 && y === h - 1 ? role("accent", own) : role("wall", own);
            set2(x, y, z, r);
            if (r === role("wall", own)) mark(x, Y + y, z, wallPart(near.some((q) => spaces2[q].round), exterior), own);
          }
          set2(x, h + 1, z, topCut ? shaped("slope", topCut) : role("base", own));
          if (topCut) roofSlopes.push([x, Y + h + 1, z, own]);
          if (exterior) outMark(x, Y + h + 1, z, own);
          if (exterior && roofEdge && !topCut) {
            if (!castleStyle && machi(own)) machiWalls.push({ x, z, h, own });
            else parapet(x, z, h, own, true);
          }
          continue;
        }
        const wl = (t2) => t2 === WALL || t2 === DOOR;
        const horiz = wl(n4[0]) || wl(n4[1]), vert = wl(n4[2]) || wl(n4[3]);
        const corner = horiz && vert || !horiz && !vert;
        const jamb = n4.includes(DOOR);
        const isBar = cfg.wallBars && !corner && !jamb && barCell[at(x, z)] === 1;
        const winCol = !corner && !jamb && barCell[at(x, z)] === 2;
        const crossArm = cfg.windows === "cross" && !corner && !jamb && !barCell[at(x, z)] && (horiz ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]).some(([dx, dz]) => inb(x + dx, z + dz) && barCell[at(x + dx, z + dz)] === 2);
        const dhJ = Math.max(2, Math.min(cfg.doorH, (hs.length ? Math.min(...hs) : h) - 1));
        const mid = Math.round(h / 2);
        const lo = st.k > 0 ? plans[st.k - 1].type[at(x, z)] : OUT;
        const loCut = st.k > 0 && (lo === WALL || lo === DOOR) ? outline(x, z, plans[st.k - 1].T) : null;
        const sameBelow = loCut && loCut.side && cut && cut.side && loCut.side.side === cut.side.side && loCut.side.turn === cut.side.turn;
        const slabCut = cut && cut.side && (lo === OUT || lo === COURT || lo === VOID || sameBelow);
        set2(x, 0, z, slabCut ? shapedRole("base", own, cut.side) : role("base", own));
        if (exterior) outMark(x, Y, z, own);
        for (let y = 1; y <= h; y++) {
          let r;
          if (cut && cut.side) {
            const band = y === 1 ? "skirting" : trimOn && h >= 5 && y === h - 1 ? "trim" : cfg.bands && h >= 6 && (y === 2 || y === h - 1) ? "accent" : null;
            r = band ? shapedRole(band, band === "trim" ? null : own, cut.side) : shaped("slope", cut.side);
          } else if (corner) r = role("pillar", own);
          else if (glassWall) r = ref(palette.glass);
          else if (jamb && y <= dhJ + 1) r = role("frame", own);
          else if (y === h - 1 && trimOn && h >= 5) r = role("trim");
          else if (y === h - 1 && cfg.bands && h >= 6) r = role("accent", own);
          else if (isBar && y <= h - 1) r = role("bar", own);
          else if (y === 1) r = role("skirting", own);
          else if (trimOn && h >= 5 && y === h - 1) r = role("trim");
          else if (cfg.bands && h >= 6 && (y === 2 || y === h - 1)) r = role("accent", own);
          else if (court && !exterior && cfg.courtWindows && winCol && y >= 3 && y <= h - 2) r = role("glass", own);
          else if (exterior && winCol && cfg.windows === "slots" && y >= mid - 1 && y <= mid + 2) r = role("window", own);
          else if (exterior && winCol && cfg.windows === "tall" && y >= 3 && y <= h - 2) r = role("window", own);
          else if (exterior && winCol && (cfg.windows === "arrow" || cfg.windows === "cross") && y >= mid - 1 && y <= mid + 1) r = role("window", own);
          else if (exterior && crossArm && y === mid) r = role("window", own);
          else r = role("wall", own);
          set2(x, y, z, r);
          if (r === role("wall", own)) mark(x, Y + y, z, wallPart(near.some((q) => spaces2[q].round), exterior), own);
          else if (exterior && (r === role("skirting", own) || r === role("pillar", own))) outMark(x, Y + y, z, own);
        }
        set2(x, h + 1, z, topCut ? shaped("slope", topCut) : role("base", own));
        if (topCut) roofSlopes.push([x, Y + h + 1, z, own]);
        if (exterior) outMark(x, Y + h + 1, z, own);
        if ((exterior || court) && roofEdge && !topCut) {
          if (exterior && machi(own)) machiWalls.push({ x, z, h, own });
          else parapet(x, z, h, own, exterior);
        }
      }
      if (machiWalls.length) machicolate();
      if (castleStyle && cfg.bartizans) {
        for (const sp of spaces2) if (sp.tower && sp.area && sp.shape === "rect" && !domed.has(sp.id)) bartizans(sp);
      }
      if (bartCorners.length) for (const c of bartCorners) cornerBartizan(c);
      for (const sp of spired) spire(sp);
      if (st.k > 0) {
        for (const sp of spaces2) if (sp.hanging && sp.round && sp.area) corbel(sp);
      }
      return wallTop;
      function machicolate() {
        const ring = /* @__PURE__ */ new Map();
        for (const w of machiWalls) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const x = w.x + dx, z = w.z + dz;
          if (!inb(x, z) || Tk(x, z) !== OUT || ring.has(at(x, z))) continue;
          let clear = true;
          for (let y = w.h; y <= w.h + 3 && clear; y++) if (vox[idx(x, Y + y, z)]) clear = false;
          if (clear) ring.set(at(x, z), { x, z, h: w.h, own: w.own });
        }
        for (const { x, z, h, own } of ring.values()) {
          if ((x + z & 1) === 0) {
            set2(x, h, z, role("base", own));
            outMark(x, Y + h, z, own);
          }
          set2(x, h + 1, z, role("base", own));
          outMark(x, Y + h + 1, z, own);
          parapet(x, z, h, own, true);
        }
      }
      function bartizans(sp) {
        const b = sp.box, s = sp.id, h = spaceH(sp);
        for (const [cx2, cz2, ox, oz] of [[b.x0 - 1, b.z0 - 1, -1, -1], [b.x1 + 1, b.z0 - 1, 1, -1], [b.x0 - 1, b.z1 + 1, -1, 1], [b.x1 + 1, b.z1 + 1, 1, 1]]) {
          if (Tk(cx2, cz2) !== WALL || Tk(cx2 + ox, cz2) !== OUT || Tk(cx2, cz2 + oz) !== OUT || Tk(cx2 + ox, cz2 + oz) !== OUT) continue;
          if (up && isB(up.type[at(cx2, cz2)])) continue;
          bartizan(cx2, cz2, ox, oz, h, s);
        }
      }
      function cornerBartizan({ x: cx2, z: cz2, h, own }) {
        const wl = (t2) => t2 === WALL || t2 === DOOR;
        for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          if (Tk(cx2 + ox, cz2) !== OUT || Tk(cx2, cz2 + oz) !== OUT || Tk(cx2 + ox, cz2 + oz) !== OUT) continue;
          let straight = true;
          for (let k = 1; k <= 3 && straight; k++) {
            if (!wl(Tk(cx2 - ox * k, cz2)) || Tk(cx2 - ox * k, cz2 + oz) !== OUT) straight = false;
            else if (!wl(Tk(cx2, cz2 - oz * k)) || Tk(cx2 + ox, cz2 - oz * k) !== OUT) straight = false;
          }
          if (straight) bartizan(cx2, cz2, ox, oz, h, own);
        }
      }
      function bartizan(cx2, cz2, ox, oz, h, s) {
        {
          const mx = cx2 + ox, mz = cz2 + oz;
          let room = true;
          for (let dz = -1; dz <= 1 && room; dz++) for (let dx = -1; dx <= 1; dx++) {
            const x = mx + dx, z = mz + dz;
            if (!inb(x, z) || Tk(x, z) !== OUT && !(x === cx2 && z === cz2) || up && isB(up.type[at(x, z)])) {
              room = false;
              break;
            }
          }
          if (!room) return;
          const roof = ref(palette.spire || roleBlock("accent", s));
          for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
            const x = mx + dx, z = mz + dz, outer = dx === ox || dz === oz, slit = outer && (dx === 0 || dz === 0);
            for (let y = h; y <= h + 3; y++) {
              const v = slit && (y === h + 1 || y === h + 2) ? role("window", s) : role("wall", s);
              set2(x, y, z, v);
              if (v === role("wall", s)) outMark(x, Y + y, z, s);
            }
            set2(x, h + 4, z, roof);
            crest[at(x, z)] = 1;
            if (dx === 0 || dz === 0) set2(x, h - 1, z, role("base", s));
          }
          set2(mx, h + 5, mz, roof);
          set2(mx, h + 6, mz, role("bar", s));
          set2(mx, h - 2, mz, role("base", s));
        }
      }
      function parapet(x, z, h, own, ext) {
        const P2 = cren ? cren[0] + cren[1] : 0, t = ((x + z) % (P2 || 1) + (P2 || 1)) % (P2 || 1);
        const merlon = cren && t < cren[0];
        const every = cfg.parapetLamps ? cren ? P2 * Math.max(1, Math.round(S / P2)) : S : 3 * P2, md = (n) => ((x + z) % n + n) % n;
        const lamp = !noLights && (cren ? merlon && md(every) === 0 : cfg.parapetLamps && md(every) === 0);
        set2(x, h + 2, z, lamp ? role("light") : role("base", own));
        crest[at(x, z)] = 1;
        if (ext && !lamp) outMark(x, Y + h + 2, z, own);
        if (merlon) {
          set2(x, h + 3, z, role("base", own));
          if (ext) outMark(x, Y + h + 3, z, own);
        }
      }
      function corbel(sp) {
        const below = plans[st.k - 1], s = sp.id, b = sp.box;
        const Rw = sp.round.r + 1.5, depth = Math.min(Math.max(3, Math.round(Rw * 1.7)), Y - storeys[0].y - 6);
        if (depth < 1) return;
        const mat = role("base", s);
        let tip = null;
        for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
          if (!inb(x, z) || below.type[at(x, z)] !== OUT) continue;
          const t = Tk(x, z), mine = t === FLOOR && sid[at(x, z)] === s || (t === WALL || t === DOOR) && adj(x, z).every((q) => q === s);
          if (!mine) continue;
          const d = segDist(x + 0.5, z + 0.5, sp.round);
          const k = Math.max(0, 1 - d / Rw), n = Math.max(1, Math.round(depth * Math.pow(k, 1.3)));
          for (let y = 1; y <= n; y++) if (!vox[idx(x, Y - y, z)]) setAbs(x, Y - y, z, mat);
          if (!tip || n > tip.n) tip = { x, z, n };
        }
        if (tip) {
          setAbs(tip.x, Y - tip.n - 1, tip.z, role("pillar", s));
          setAbs(tip.x, Y - tip.n - 2, tip.z, role("bar", s));
        }
      }
      function spire(sp) {
        const s = sp.id, h = spaceH(sp), B2 = Y + h + 1;
        const R3 = rad(sp) + 0.5, Rb = R3 + 1.6, rise2 = spireRise(sp);
        const roof = ref(palette.spire || roleBlock("accent", s));
        const cells = /* @__PURE__ */ new Map();
        const b = sp.box;
        for (let z = b.z0 - 3; z <= b.z1 + 3; z++) for (let x = b.x0 - 3; x <= b.x1 + 3; x++) {
          if (!inb(x, z)) continue;
          const i = at(x, z), d = rDist(sp, x + 0.5, z + 0.5);
          const own = spireOf[i] === s, t = Tk(x, z);
          if (d > Rb && !own) continue;
          const wallOwn = (t === WALL || t === DOOR) && adj(x, z).every((q) => q === s);
          if (!own && !wallOwn && !(t === OUT && !vox[idx(x, B2 + 1, z)])) continue;
          const k = Math.max(0, 1 - d / Rb);
          const top = Math.max(1, Math.round(rise2 * Math.pow(k, 1.6)));
          const rim = own && D4.some(([, dx, dz]) => spireOf[at(x + dx, z + dz)] !== s);
          cells.set(i, { x, z, top, base: own ? 0 : 1, rim });
        }
        const topOf = (x, z) => inb(x, z) && cells.has(at(x, z)) ? cells.get(at(x, z)).top : -1;
        let apex = null;
        for (const c of cells.values()) {
          let lo = c.top;
          for (const [, dx, dz] of D4) {
            const t2 = topOf(c.x + dx, c.z + dz);
            lo = Math.min(lo, t2 < 0 ? c.base : t2);
          }
          lo = c.rim ? 0 : Math.max(c.base, Math.min(lo, c.top));
          for (let y = lo; y <= c.top; y++) {
            setAbs(c.x, B2 + y, c.z, roof);
            mark(c.x, B2 + y, c.z, "spire", s);
          }
          c.lo = lo;
          if (!apex || c.top > apex.top) apex = c;
        }
        if (apex) {
          setAbs(apex.x, B2 + apex.top + 1, apex.z, role("pillar", s));
          setAbs(apex.x, B2 + apex.top + 2, apex.z, role("pillar", s));
          setAbs(apex.x, B2 + apex.top + 3, apex.z, role("bar", s));
        }
        if (cfg.domeGlow) for (const c of cells.values()) {
          if (c.base || !isSlot(axes(b, c.x, c.z, Math.max(2, Math.round(S / 2))))) continue;
          setAbs(c.x, B2 + c.lo, c.z, hidden(roleBlock(palette.spire ? "spire" : "accent", s)));
        }
      }
      function outline(x, z, TT = Tk) {
        const outside = (dx, dz) => TT(x + dx, z + dz) === OUT;
        const outs = D4.filter(([, dx, dz]) => outside(dx, dz)).map(([d]) => d);
        if (outs.length === 1) return { top: wedgeUp(OPP[outs[0]]) };
        if (outs.length === 2 && OPP[outs[0]] !== outs[1]) {
          const [a, b] = [OPP[outs[0]], OPP[outs[1]]];
          return { top: cornerCap(a, b), side: wedgeVertical(a, b) };
        }
        if (!outs.length) {
          for (const [ex, ez] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (outside(ex, ez)) return { top: cornerInUp(ex > 0 ? "W" : "E", ez > 0 ? "N" : "S") };
        }
        return null;
      }
    }
    function floorDesign(st) {
      const Y = st.y, P = plans[st.k], padCells = /* @__PURE__ */ new Set();
      const nearVoid = (x, z) => {
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.T(x + dx, z + dz) === VOID) return true;
        return false;
      };
      for (const sp of P.spaces) {
        if (!sp.area || bridge(sp)) continue;
        const s = sp.id, over = curAcc && curAcc[s] && curAcc[s].floor;
        if (sp.kind !== "room" && !(sp.kind === "hub" && over)) continue;
        const key = designFor(cfg.floorStyle, over, cfg.seed, st.k, s);
        const mine = new Set(["floor", "aisle", "accent", "light"].map((n) => role(n, s)).concat(ref(palette.light)));
        const b = sp.box, toMid = (lo, hi, N2) => Math.sign(N2 - 1 - (lo + hi));
        const opts = {
          S,
          corridor: cfg.corridor,
          pad: padFor(cfg.padSize, cfg.progress),
          shrink: !+cfg.padSize,
          r: sp.round ? sp.round.r : 0,
          cut: sp.octCut || 0,
          bias: [toMid(b.x0, b.x1, W2), toMid(b.z0, b.z1, L)]
        };
        for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
          const c = at(x, z);
          if (P.sid[c] !== s || P.type[c] !== FLOOR || nearVoid(x, z)) continue;
          const i = idx(x, Y, z), cur = vox[i];
          if (!mine.has(cur)) continue;
          const ax = axes(b, x, z, S);
          const part = sp.round && roundDesignAt(key, segDist(x + 0.5, z + 0.5, sp.round), sp.round.r) || designAt(key, ax, opts);
          const slot = (!sp.round && isSlot(ax) || sp.round && onGrid(x, z)) && !(key === "pads" && part !== "floor");
          const lit = emits(cur);
          let v = role(part, s);
          if (slot && (lit || cfg.floorLights)) v = role("light", s);
          else if (lit) v = hidden(roleBlock(part, s));
          vox[i] = v;
          if (part === "floor" && v === role("floor", s)) mark(x, Y, z, "floor", s);
          if (key === "pads" && part === "aisle") padCells.add(c);
        }
        if (key === "pads") for (const c of padCells) {
          const x = c % W2, z = c / W2 | 0;
          if (padCells.has(c - 1) && x > 0 || padCells.has(c - W2)) continue;
          let w = 0, l = 0;
          while (x + w < W2 && padCells.has(c + w)) w++;
          while (padCells.has(c + l * W2)) l++;
          pads.push({ x, z, w, l, y: Y, k: st.k, space: s });
        }
        padCells.clear();
      }
    }
    function gradients() {
      const ax = symAxes(cfg, W2, L) || [];
      const fx = (x) => ax.includes("x") ? Math.min(x, W2 - 1 - x) : x, fz = (z) => ax.includes("z") ? Math.min(z, L - 1 - z) : z;
      const storeyOf = (y) => {
        let k = 0;
        for (const st of storeys) if (y >= st.y) k = st.k;
        return k;
      };
      const seed = (cfg.seed | 0) * 2654435761;
      for (const [key, g] of grads) {
        const P = PART[key], part = GRADIENT_PARTS[P - 1];
        const steps = g.steps.map((b) => ref(b)), n = steps.length;
        const cells = [];
        for (let i = 0; i < vox.length; i++) if (partOf[i] === P && vox[i] === tagV[i] && vox[i]) cells.push(i);
        if (!cells.length) continue;
        const dir = part.dirs.includes(g.dir) ? g.dir : part.dirs[0];
        const pos = (i) => {
          const x = i % W2, z = (i / W2 | 0) % L, y = i / (W2 * L) | 0;
          return [x, y, z];
        };
        const group = (i, y = pos(i)[1]) => dir === "storey" ? storeyOf(y) : dir === "each" || dir === "out" ? storeyOf(y) * 4096 + objOf[i] : 0;
        const ext = /* @__PURE__ */ new Map();
        for (const i of cells) {
          const [x, y, z] = pos(i), k = group(i);
          const e = ext.get(k) || { x0: x, x1: x, y0: y, y1: y, z0: z, z1: z, r: 0 };
          e.x0 = Math.min(e.x0, x);
          e.x1 = Math.max(e.x1, x);
          e.y0 = Math.min(e.y0, y);
          e.y1 = Math.max(e.y1, y);
          e.z0 = Math.min(e.z0, z);
          e.z1 = Math.max(e.z1, z);
          ext.set(k, e);
        }
        for (const e of ext.values()) e.r = Math.hypot(e.x1 - e.x0, e.z1 - e.z0) / 2 || 1;
        const span = (v, a, b) => b > a ? (v - a) / (b - a) : 0;
        const stepAt = (x, y, z, i) => {
          const e = ext.get(group(i, y)) || ext.get(group(i));
          let t;
          if (dir === "floor") t = storeys.length > 1 ? storeyOf(y) / (storeys.length - 1) : 0;
          else if (dir === "out") {
            const sp = plans[storeyOf(y)].spaces[objOf[i]], b = sp && sp.box ? sp.box : { x0: e.x0, x1: e.x1, z0: e.z0, z1: e.z1 };
            t = Math.min(1, Math.hypot(x - (b.x0 + b.x1) / 2, z - (b.z0 + b.z1) / 2) / (Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 || 1));
          } else if (dir === "across") t = span(x, 0, W2 - 1);
          else if (dir === "along") t = span(z, 0, L - 1);
          else t = Math.min(1, Math.max(0, span(y, e.y0, e.y1)));
          return gradientStep(t, n, g.blend, fx(x), y, fz(z), part.flat, seed);
        };
        const from = /* @__PURE__ */ new Set();
        for (const i of cells) {
          const [x, y, z] = pos(i);
          from.add(matKey(pal[tagV[i]]));
          vox[i] = steps[stepAt(x, y, z, i)];
        }
        followShapes(P, cells, from, part, stepAt, pos, steps);
      }
    }
    function followShapes(P, cells, from, part, stepAt, pos, steps) {
      if (part.flat) return;
      const joins2 = /* @__PURE__ */ new Set(["slope", part.role, ...wallOut && part.role === "wall" ? ["base", "skirting", "pillar"] : []]);
      const follows = (v) => {
        const p = v && pal[v];
        return !!p && p.shape != null && !p.glow && !p.light && joins2.has(p.cut) && (p.cut === "slope" || from.has(matKey(p)));
      };
      const root = /* @__PURE__ */ new Map();
      let edge = cells;
      while (edge.length) {
        const found = /* @__PURE__ */ new Map();
        for (const i of edge) {
          const [x, y, z] = pos(i), src = root.get(i) ?? i;
          for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy, nz = z + dz;
            if (nx < 0 || nz < 0 || nx >= W2 || nz >= L || ny < 0 || ny >= H) continue;
            const j = idx(nx, ny, nz);
            if (root.has(j) || !follows(vox[j])) continue;
            if (!found.has(j) || src < found.get(j)) found.set(j, src);
          }
        }
        for (const [j, src] of found) {
          const [x, y, z] = pos(j), sh = pal[vox[j]];
          vox[j] = ref({ ...pal[steps[stepAt(x, y, z, src)]], glow: false }, { shape: sh.shape, side: sh.side, turn: sh.turn, cut: sh.cut });
          root.set(j, src);
        }
        edge = [...found.keys()];
      }
    }
    function unlight() {
      const lit = (v) => !!v && !!pal[v] && (pal[v].glow || pal[v].light > 0);
      const plainRole = ["wall", "base", "frame", "floor", "ceiling", "subWall"].map((n) => palette[n]).find((r) => r && !r.light && !r.glow);
      const fallback = ref(plainRole ? { ...plainRole, glow: false } : { id: "minecraft:stone", meta: 0, label: "Stone", color: "7d7d7d", flags: 0, light: 0 });
      const asPlain = (i, v) => {
        const p = pal[i];
        return p.shape == null ? v : ref({ ...pal[v], glow: false }, { shape: p.shape, side: p.side, turn: p.turn, cut: p.cut });
      };
      let left = [];
      for (let i = 0; i < vox.length; i++) if (lit(vox[i])) left.push(i);
      for (let pass2 = 0; pass2 < 8 && left.length; pass2++) {
        const next = [], put = [];
        for (const i of left) {
          const y = Math.floor(i / (W2 * L)), c = i - y * W2 * L, x = c % W2, z = c / W2 | 0;
          const count = /* @__PURE__ */ new Map();
          const look = (nx, ny, nz) => {
            if (nx < 0 || nz < 0 || nx >= W2 || nz >= L || ny < 0 || ny >= H) return;
            const v = vox[idx(nx, ny, nz)];
            if (v && !lit(v) && pal[v].shape == null) count.set(v, (count.get(v) || 0) + 1);
          };
          look(x + 1, y, z);
          look(x - 1, y, z);
          look(x, y, z + 1);
          look(x, y, z - 1);
          if (!count.size) {
            look(x, y + 1, z);
            look(x, y - 1, z);
          }
          if (!count.size) {
            next.push(i);
            continue;
          }
          let best = 0, n = 0;
          for (const [v, k] of count) if (k > n) {
            best = v;
            n = k;
          }
          put.push([i, best]);
        }
        for (const [i, v] of put) vox[i] = asPlain(vox[i], v);
        left = next;
      }
      for (const i of left) vox[i] = asPlain(vox[i], fallback);
    }
    function hidden(r) {
      if (!r || r.glow || r.light || r.flags & 1) return role("light");
      return ref({ ...r, glow: true, label: `Glowing ${r.label || r.id}` });
    }
    function shapes(st) {
      const Y = st.y, P = plans[st.k], up = plans[st.k + 1];
      const T2 = P.T, ground = st.k === 0;
      const Tk = (x, z) => {
        const t = T2(x, z);
        return !ground && t === DOOR && P.entrance[at(x, z)] ? WALL : t;
      };
      const busy = used.get(Y);
      const wallish = (t) => t === WALL || t === DOOR;
      const ceil = [];
      const bands = /* @__PURE__ */ new Map();
      for (const name of ["skirting", "accent", "trim"]) for (let s = 0; s < P.spaces.length; s++) {
        const r = role(name, name === "trim" ? null : s);
        if (r !== role("wall", s) && !bands.has(r)) bands.set(r, { name, s: name === "trim" ? null : s });
      }
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (Tk(x, z) !== FLOOR) continue;
        const c = at(x, z);
        if (busy && busy[c]) continue;
        const sp = P.spaces[P.sid[c]];
        if (bridge(sp)) continue;
        const h = st.top ? topH(sp) : lowH;
        if (h < 4) continue;
        if (cfg.chamfer !== false && !(up && up.type[c] === VOID)) ceil.push([x, Y + h, z]);
        const walls = D4.filter(([, dx, dz]) => wallish(Tk(x + dx, z + dz))).map(([d]) => d);
        if (!walls.length || walls.length > 2) continue;
        if (walls.length === 2 && OPP[walls[0]] === walls[1]) continue;
        const corner = walls.length === 2;
        const [a, b] = corner ? walls : [walls[0]];
        const dir = (d) => D4.find((e) => e[0] === d);
        if (corner && cfg.bevel !== false && sp.kind !== "corridor" && !sp.stairTower && [a, b].every((d) => Tk(x + dir(d)[1], z + dir(d)[2]) === WALL) && T2(x - dir(a)[1] - dir(b)[1], z - dir(a)[2] - dir(b)[2]) === FLOOR) {
          const sh = wedgeVertical(a, b), v = shaped("slope", sh);
          const wa = idx(x + dir(a)[1], 0, z + dir(a)[2]) - idx(x, 0, z), wb = idx(x + dir(b)[1], 0, z + dir(b)[2]) - idx(x, 0, z);
          for (let y = Y + 1; y <= Y + h; y++) {
            const i = idx(x, y, z);
            if (vox[i]) continue;
            const band = vox[i + wa] === vox[i + wb] && bands.get(vox[i + wa]);
            setAbs(x, y, z, band ? shapedRole(band.name, band.s, sh) : v);
          }
          continue;
        }
        if (cfg.chamfer === false) continue;
        if (up && up.type[c] === VOID) continue;
        if (!vox[idx(x, Y + h + 1, z)] || vox[idx(x, Y + h, z)]) continue;
        setAbs(x, Y + h, z, shaped("slope", corner ? cornerInDown(a, b) : wedgeDown(a)));
      }
      smoothCeiling(ceil);
    }
    function smoothCeiling(cells) {
      const F6 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, 1, 0]];
      const opts = HANGING.map((o) => shaped("slope", o.sh));
      const get = (x, y, z) => inb(x, z) && y >= 0 && y < H ? vox[idx(x, y, z)] : 0;
      const P = (x, y, z) => {
        const v = get(x, y, z);
        return v ? pal[v] : null;
      };
      const items = [];
      for (const [x, y, z] of cells) {
        const v = vox[idx(x, y, z)];
        if (v && pal[v].shape == null) continue;
        const ceilingAbove = get(x, y + 1, z) && pal[get(x, y + 1, z)].shape == null;
        if (!ceilingAbove) continue;
        let near = !!v;
        for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1 && !near; dx++) if ((dx || dz) && get(x + dx, y, z + dz)) near = true;
        if (!near) continue;
        const col = !!v && pal[v].shape === SHAPE.roof && pal[v].side >= 2;
        items.push({ i: idx(x, y, z), x, y, z, orig: v, col });
      }
      const cost = (it, v) => {
        let c = v === it.orig ? 0 : !it.orig ? 0.35 : !v ? 0.6 : it.col ? 0.05 : 0.25;
        const was = vox[it.i];
        vox[it.i] = v;
        for (const d of F6) if (faceSeam(P, it.x, it.y, it.z, d)) c += 1;
        vox[it.i] = was;
        return c;
      };
      const byIdx = new Map(items.map((it) => [it.i, it]));
      const order = (list) => list.sort((a, b) => b.col - a.col);
      let work = order(items.filter((it) => cost(it, vox[it.i]) > 0));
      for (let pass2 = 0; pass2 < 6 && work.length; pass2++) {
        const next = /* @__PURE__ */ new Set();
        for (const it of work) {
          const cur = vox[it.i];
          let best = cur, bc = cost(it, cur);
          if (bc === 0) continue;
          for (const v of [0, it.orig, ...opts]) {
            if (v === best) continue;
            const c = cost(it, v);
            if (c < bc - 1e-9) {
              bc = c;
              best = v;
            }
          }
          if (best === cur) continue;
          vox[it.i] = best;
          for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
            const n = inb(it.x + dx, it.z + dz) && byIdx.get(idx(it.x + dx, it.y + dy, it.z + dz));
            if (n && n !== it) next.add(n);
          }
        }
        work = order([...next]);
      }
    }
    function nearBridge(P, i) {
      const x = i % W2, z = i / W2 | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.spaces[P.SID(x + dx, z + dz)]?.bridge) return true;
      return false;
    }
    function pillars() {
      const gap = Math.max(4, Math.min(16, cfg.pillarSpacing | 0 || 8)), reach = gap - 1;
      const pv = role("support");
      let count = 0;
      const cols = [];
      for (const st of storeys) {
        if (!st.k) continue;
        const P = plans[st.k], lo = plans[st.k - 1];
        const unsup = new Uint8Array(W2 * L), covered = new Uint8Array(W2 * L), spots = [];
        const mark2 = (arr, c, r) => {
          const x = c % W2, z = c / W2 | 0;
          for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (inb(x + dx, z + dz)) arr[at(x + dx, z + dz)] = 1;
        };
        for (let i = 0; i < W2 * L; i++) {
          if (!isB(P.type[i])) continue;
          if (isB(lo.type[i]) || lo.type[i] === VOID) continue;
          if (!P.spaces[P.sid[i]]?.bridge && !nearBridge(P, i)) unsup[i] = 1;
        }
        const cand = [[], [], []];
        for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
          const c = at(x, z);
          if (!unsup[c]) continue;
          const t = P.T(x, z);
          if (t === WALL) {
            const n4 = D4.map(([, dx, dz]) => P.T(x + dx, z + dz));
            if (!n4.includes(OUT) && !n4.includes(COURT)) {
              cand[2].push(c);
              continue;
            }
            const wl = (t2) => t2 === WALL || t2 === DOOR;
            const horiz = wl(n4[0]) || wl(n4[1]);
            if (((horiz ? x - cx : z - cz) % S + S) % S === 0) cand[0].push(c);
            else cand[1].push(c);
          } else cand[2].push(c);
        }
        const column = (x, z) => {
          if (vox[idx(x, st.y - 1, z)]) return null;
          let y = st.y - 1;
          while (y >= F2 && !vox[idx(x, y, z)]) y--;
          return y + 1;
        };
        const place2 = (c, fixed) => {
          let x = c % W2, z = c / W2 | 0;
          const held = pal[vox[idx(x, st.y, z)]];
          let cut = held && held.shape === SHAPE.roof && VERTICAL.find((w) => w.side === held.side && w.turn === held.turn);
          let low = column(x, z);
          if (low == null || !unsup[c]) return -1;
          if (!fixed && (cut || !dressable(x, z, st.k, st.y - 1, low, null))) {
            for (const [dx, dz] of inward(P, x, z)) {
              const nx = x + dx, nz = z + dz;
              if (!inb(nx, nz) || !unsup[at(nx, nz)] || isB(lo.T(nx, nz)) || spots.some(([px, pz]) => Math.max(Math.abs(px - nx), Math.abs(pz - nz)) < Math.max(3, Math.ceil(gap / 2)))) continue;
              const over = pal[vox[idx(nx, st.y, nz)]];
              if (!over || over.shape != null) continue;
              const nl = column(nx, nz);
              if (nl != null && dressable(nx, nz, st.k, st.y - 1, nl, null)) {
                x = nx;
                z = nz;
                low = nl;
                cut = null;
                break;
              }
            }
          }
          if (!fixed && spots.some(([px, pz]) => Math.max(Math.abs(px - x), Math.abs(pz - z)) < Math.ceil(gap / 2))) return -1;
          const v = cut ? shaped("support", cut) : pv;
          for (let y = st.y - 1; y >= low; y--) setAbs(x, y, z, v);
          cols.push({ x, z, k: st.k, top: st.y - 1, low, cut });
          mark2(covered, at(x, z), reach);
          spots.push([x, z]);
          count++;
          return at(x, z);
        };
        const flips = [];
        for (const ax of [0, 1]) {
          const f = ax ? (i) => i % W2 + W2 * (L - 1 - (i / W2 | 0)) : (i) => W2 - 1 - i % W2 + W2 * (i / W2 | 0);
          if (P.type.every((t, i) => t === P.type[f(i)]) && lo.type.every((t, i) => t === lo.type[f(i)])) flips.push({ ax, f, size: ax ? L : W2 });
        }
        const near2 = Math.ceil(gap / 2);
        const side2 = (c, fl) => fl.size - 1 - 2 * (fl.ax ? c / W2 | 0 : c % W2);
        const orbit = (c) => {
          let o = [c];
          for (const fl of flips) o = o.concat(o.map(fl.f));
          return [...new Set(o)];
        };
        const canon = (c) => {
          for (const fl of flips) if (side2(c, fl) < 0) c = fl.f(c);
          for (const fl of flips) {
            const d = side2(c, fl);
            if (d <= 0 || d >= near2) continue;
            const onLine = fl.ax ? at(c % W2, (fl.size - 1) / 2) : at((fl.size - 1) / 2, c / W2 | 0);
            if (fl.size % 2 && unsup[onLine]) {
              c = onLine;
              continue;
            }
            let m = -1, md = Infinity;
            const x0 = c % W2, z0 = c / W2 | 0;
            for (let dz = -near2 - 1; dz <= near2 + 1; dz++) for (let dx = -near2 - 1; dx <= near2 + 1; dx++) {
              const x = x0 + dx, z = z0 + dz;
              if (!inb(x, z) || !unsup[at(x, z)] || side2(at(x, z), fl) < near2 || flips.some((o) => o !== fl && side2(at(x, z), o) < 0)) continue;
              const e = Math.max(Math.abs(dx), Math.abs(dz)) + (Math.abs(dx) + Math.abs(dz)) / 100;
              if (e < md) {
                md = e;
                m = at(x, z);
              }
            }
            if (m >= 0) c = m;
          }
          return c;
        };
        const group = (c) => {
          const fin = place2(canon(c));
          if (fin >= 0) {
            for (const t of orbit(fin)) if (t !== fin) place2(t, true);
          }
        };
        const chosen = [];
        for (const c0 of edgeSpots(P, unsup, gap, flips)) {
          const c = canon(c0), x = c % W2, z = c / W2 | 0;
          if (chosen.some((o) => orbit(o).some((q) => Math.max(Math.abs(q % W2 - x), Math.abs((q / W2 | 0) - z)) < near2))) continue;
          chosen.push(c);
        }
        for (const c of chosen) group(c);
        for (const list of cand) for (const c of list) if (!covered[c]) group(c);
      }
      for (const c of cols) {
        dress(c);
        pillarSpots.push({ x: c.x, z: c.z, k: c.k, cut: !!c.cut });
      }
      return count;
    }
    function inward(P, x, z) {
      let ox = 0, oz = 0;
      for (const [, dx, dz] of D4) {
        const t = P.T(x + dx, z + dz);
        if (t === OUT || t === COURT) {
          ox += dx;
          oz += dz;
        }
      }
      const ix = -Math.sign(ox), iz = -Math.sign(oz), all = [];
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if ((dx || dz) && dx * ix + dz * iz >= 0) all.push([dx, dz]);
      const score = ([dx, dz]) => Math.max(Math.abs(dx), Math.abs(dz)) * 100 - (dx * ix + dz * iz) * 4 + (Math.abs(dx) + Math.abs(dz));
      return all.sort((a, b) => score(a) - score(b));
    }
    function edgeSpots(P, unsup, gap, flips) {
      const N2 = W2 * L, edge = new Uint8Array(N2);
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        const c = at(x, z);
        if (!unsup[c] || P.T(x, z) !== WALL) continue;
        if (D4.some(([, dx, dz]) => {
          const t = P.T(x + dx, z + dz);
          return t === OUT || t === COURT;
        })) edge[c] = 1;
      }
      const E = (x, z) => inb(x, z) && edge[at(x, z)];
      const held = (c) => {
        const x = c % W2, z = c / W2 | 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++)
          if (inb(x + dx, z + dz) && isB(P.T(x + dx, z + dz)) && !unsup[at(x + dx, z + dz)]) return true;
        return false;
      };
      const nb = (c) => {
        const x = c % W2, z = c / W2 | 0, o = [];
        for (const [, dx, dz] of D4) if (E(x + dx, z + dz)) o.push(at(x + dx, z + dz));
        for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
          if (E(x + dx, z + dz) && !E(x + dx, z) && !E(x, z + dz)) o.push(at(x + dx, z + dz));
        return o;
      };
      const seen = new Uint8Array(N2), runs2 = [];
      const walk = (c0, closed) => {
        const run = [c0];
        seen[c0] = 1;
        for (let c = c0; ; ) {
          const n = nb(c).filter((d) => !seen[d]);
          if (!n.length) break;
          c = n[0];
          seen[c] = 1;
          run.push(c);
        }
        runs2.push({ run, closed: closed && run.length > 2 && nb(run[run.length - 1]).includes(c0) });
      };
      for (let c = 0; c < N2; c++) if (edge[c] && !seen[c] && nb(c).length <= 1) walk(c, false);
      for (let c = 0; c < N2; c++) if (edge[c] && !seen[c]) {
        const z = c / W2 | 0;
        let e = c;
        while (e + 1 < (z + 1) * W2 && edge[e + 1] && !seen[e + 1]) e++;
        walk(c + (e - c >> 1), true);
      }
      const out = [];
      for (const { run, closed } of runs2) {
        const n = run.length;
        if (n < 2) continue;
        const pt = (i) => {
          const c = run[closed ? (i % n + n) % n : Math.max(0, Math.min(n - 1, i))];
          return [c % W2, c / W2 | 0];
        };
        const w = 5, turn = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          if (!closed && (i < 1 || i > n - 2)) continue;
          const [ax, az] = pt(i - w), [bx, bz] = pt(i), [cx2, cz2] = pt(i + w);
          const u = [bx - ax, bz - az], v = [cx2 - bx, cz2 - bz], lu = Math.hypot(...u), lv = Math.hypot(...v);
          if (lu && lv) turn[i] = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (lu * lv))));
        }
        const corners = [], sharp = (i) => turn[(i % n + n) % n] >= Math.PI / 3 - 1e-9;
        let i0 = 0;
        if (closed && sharp(0)) {
          while (i0 < n && sharp(i0)) i0++;
          if (i0 === n) i0 = 0;
        }
        for (let k = 0; k < n; k++) {
          const i = i0 + k;
          if (!sharp(i) || k > 0 && sharp(i - 1)) continue;
          let j = i;
          while (j + 1 < i0 + n && sharp(j + 1)) j++;
          let best = -1, ties = [];
          for (let q = i; q <= j; q++) {
            const t = turn[q % n];
            if (t > best + 1e-9) {
              best = t;
              ties = [q];
            } else if (Math.abs(t - best) <= 1e-9) ties.push(q);
          }
          corners.push(ties[ties.length - 1 >> 1] + (ties.length % 2 ? 0 : 0.5));
        }
        for (let q = 0; q + 1 < corners.length; q++) if (corners[q + 1] - corners[q] <= 4) {
          corners.splice(q, 2, (corners[q] + corners[q + 1]) / 2);
          q--;
        }
        if (closed && corners.length > 1 && corners[0] + n - corners[corners.length - 1] <= 4) {
          const mm = (corners[corners.length - 1] + corners[0] + n) / 2;
          corners.pop();
          corners.shift();
          corners.push(mm >= n ? mm - n : mm);
          corners.sort((a, b) => a - b);
        }
        const sm = (i) => {
          let x = 0, z = 0;
          for (let d = -2; d <= 2; d++) {
            const [a, b] = pt(i + d);
            x += a;
            z += b;
          }
          return [x / 5, z / 5];
        };
        const s = new Float64Array(n + 1);
        for (let i = 1; i <= n; i++) {
          if (!closed && i === n) {
            s[i] = s[i - 1];
            break;
          }
          const [a, b] = sm(i - 1), [c2, d2] = sm(i);
          s[i] = s[i - 1] + Math.hypot(c2 - a, d2 - b);
        }
        const total = closed ? s[n] : s[n - 1];
        const sAt = (i) => {
          const f = Math.floor(i / n);
          return s[i - f * n] + f * total;
        };
        const sFr = (i) => i % 1 ? (sAt(Math.floor(i)) + sAt(Math.ceil(i))) / 2 : sAt(i);
        const anchors = corners.map((i) => ({ i, p: true }));
        if (!closed) {
          anchors.unshift({ i: 0, p: !held(run[0]) });
          anchors.push({ i: n - 1, p: !held(run[n - 1]) });
        } else if (!anchors.length) anchors.push({ i: 0, p: true });
        if (!closed && anchors.length > 2) {
          const A = anchors.length;
          if (anchors[0].p && sFr(anchors[1].i) - sFr(0) < gap * 0.75) anchors[0].p = false;
          if (anchors[A - 1].p && sFr(n - 1) - sFr(anchors[A - 2].i) < gap * 0.75) anchors[A - 1].p = false;
        }
        const cellAt = (i) => run[(i % n + n) % n];
        const add = (c) => {
          if (!out.includes(c)) out.push(c);
        };
        const put = (i) => add(cellAt(Math.round(i)));
        const putCorner = (i) => {
          if (i % 1 === 0) return put(i);
          const a = cellAt(Math.floor(i)), b = cellAt(Math.ceil(i)), ax = a % W2, az = a / W2 | 0, bx = b % W2, bz = b / W2 | 0;
          if (ax !== bx && az !== bz) {
            for (const c of [at(bx, az), at(ax, bz)]) if (unsup[c] && !edge[c]) return add(c);
          }
          put(Math.floor(i));
        };
        for (const a of anchors) if (a.p) putCorner(a.i);
        const segs = [];
        for (let k = 0; k + 1 < anchors.length; k++) segs.push([anchors[k], anchors[k + 1]]);
        if (closed) segs.push([anchors[anchors.length - 1], { ...anchors[0], i: anchors[0].i + n }]);
        for (const [a, b] of segs) {
          const d = sFr(b.i) - sFr(a.i), m = b.i - a.i, mid = (a.i + b.i) / 2;
          if (m < 1) continue;
          let k = Math.max(1, Math.round(d / gap));
          if (!a.p && !b.p && k === 1 && d > gap - 1) k = 2;
          if (k % 2 === 0 && m % 2 === 1 && flips.some((fl) => fl.f(cellAt(Math.floor(mid))) === cellAt(Math.ceil(mid)))) {
            const off = (q) => Math.max(d / q / gap, gap * q / d), fewer = k - 1 >= (a.p || b.p ? 1 : 2) && d / (k - 1) <= 2 * (gap - 1);
            k = fewer && off(k - 1) <= off(k + 1) ? k - 1 : k + 1;
          }
          for (let j = 1; j < k; j++) {
            const t = sFr(a.i) + j * d / k;
            let bi = -1, bd = Infinity;
            for (let q = Math.ceil(a.i); q <= Math.floor(b.i); q++) {
              const e = Math.abs(sAt(q) - t);
              if (e < bd - 1e-6 || Math.abs(e - bd) <= 1e-6 && Math.abs(q - mid) < Math.abs(bi - mid)) {
                bd = e;
                bi = q;
              }
            }
            if (bi >= 0) put(bi);
          }
        }
      }
      return out;
    }
    function dirName(dx, dz) {
      return dx > 0 ? "E" : dx < 0 ? "W" : dz > 0 ? "S" : "N";
    }
    function pillarSpan(top, low) {
      return { base: low, h: top - low + 1 };
    }
    function ringFree(cx2, cz2, y, k) {
      if (!inb(cx2, cz2) || vox[idx(cx2, y, cz2)] || !isB(plans[k].T(cx2, cz2))) return false;
      for (let j = 0; j < k; j++) if (isB(plans[j].T(cx2, cz2))) return false;
      return !D4.some(([, dx, dz]) => plans[0].T(cx2 + dx, cz2 + dz) === DOOR || plans[k - 1].T(cx2 + dx, cz2 + dz) === DOOR);
    }
    function dressable(x, z, k, top, low, cut) {
      const { base, h } = pillarSpan(top, low);
      if (h < 4 || cut) return false;
      const slopes = AC && h >= 6;
      const meets = (cx2, cz2) => {
        const o = pal[vox[idx(cx2, top + 1, cz2)]];
        return !!o && o.shape == null && !(o.flags & 1);
      };
      return CAP_RING.every(({ dx, dz }) => (base <= F2 || vox[idx(x + dx, base - 1, z + dz)]) && meets(x + dx, z + dz) && ringFree(x + dx, z + dz, base, k) && ringFree(x + dx, z + dz, top, k) && (!slopes || ringFree(x + dx, z + dz, base + 1, k) && ringFree(x + dx, z + dz, top - 1, k)));
    }
    function dress({ x, z, k, top, low, cut }) {
      if (!dressable(x, z, k, top, low, cut)) return;
      const { base, h } = pillarSpan(top, low);
      const slopes = AC && h >= 6;
      const cap = role("supportCap");
      for (const r of CAP_RING) {
        setAbs(x + r.dx, base, z + r.dz, cap);
        setAbs(x + r.dx, top, z + r.dz, cap);
      }
      if (slopes) for (const { dx, dz } of CAP_RING) {
        const toward = dx && dz ? [dirName(-dx, 0), dirName(0, -dz)] : [dirName(-dx, -dz)];
        setAbs(x + dx, base + 1, z + dz, shaped("supportCap", toward.length === 2 ? cornerOutUp(...toward) : wedgeUp(toward[0])));
        setAbs(x + dx, top - 1, z + dz, shaped("supportCap", toward.length === 2 ? cornerOutDown(...toward) : wedgeDown(toward[0])));
      }
      if (h >= 7 && palette.bar) setAbs(x, Math.min(top - 3, base + 3), z, role("bar"));
    }
    function fixRoofEdges() {
      const Pv = (x, y, z) => {
        if (!inb(x, z) || y < 0 || y >= H) return null;
        const v = vox[idx(x, y, z)];
        return v ? pal[v] : null;
      };
      const D5 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];
      for (let pass2 = 0; pass2 < 4; pass2++) {
        const bad = roofSlopes.filter(([x, y, z]) => {
          const p = Pv(x, y, z);
          return p && p.cut === "slope" && D5.some((d) => faceSeam(Pv, x, y, z, d));
        });
        if (!bad.length) break;
        for (const [x, y, z, own] of bad) setAbs(x, y, z, role("base", own));
      }
    }
    function grandEntrance() {
      const OUTV = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
      const nameOf = (e) => (lay.spaces.find((s) => s.id === e.space) || {}).name || "";
      const outward = (e) => {
        const [ox, oz] = OUTV[e.side], [x, z] = e.cells[0];
        return ox * (x - (W2 - 1) / 2) + oz * (z - (L - 1) / 2) > 0;
      };
      const barbican = (lay.entrances || []).some((e) => /^Barbican/.test(nameOf(e)));
      const main = (e) => {
        const n = nameOf(e);
        return /^(Keep|Great Hall)\b/.test(n) || /^Inner Gate Passage/.test(n) || outward(e) && (barbican ? /^Barbican/.test(n) : /^(Outer )?Gate Passage/.test(n));
      };
      const ents = lay.entrances || [];
      if (!castleStyle) ents.forEach(place);
      else if (!ents.filter(main).map(place).some(Boolean)) ents.filter((e) => !outward(e) && /^(Outer )?Gate Passage/.test(nameOf(e))).forEach(place);
    }
    function place(e) {
      const OUTV = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
      const g = lay.ground, lamp = noLights ? role("base") : role("light");
      {
        const [ox, oz] = OUTV[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;
        const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts);
        const [wx, wz] = e.cells[0];
        const cell = (t, d) => [tx ? t : wx + ox * d, tz ? t : wz + oz * d];
        const wallTop = Math.max(...[t0 - 1, t1 + 1].map((t) => {
          const [x, z] = cell(t, 0);
          return wallTops[0][at(x, z)];
        }));
        if (!(wallTop > F2)) return false;
        const top = wallTop + 3;
        const pylon = [], lintel = [];
        for (const [a, b] of [[t0 - 3, t0 - 1], [t1 + 1, t1 + 3]]) for (let t = a; t <= b; t++) for (let d = 1; d <= 3; d++) pylon.push([...cell(t, d), t, d, a]);
        for (let t = t0; t <= t1; t++) for (const d of [2, 3]) lintel.push(cell(t, d));
        const open = ([x, z]) => inb(x, z) && !(g && g[at(x, z)] === GROUND.MOAT) && storeys.every((st) => st.y > top || plans[st.k].T(x, z) === OUT);
        if (!pylon.every(open) || !lintel.every(open)) return false;
        const doorTop = F2 + Math.max(2, cfg.doorH | 0);
        for (const [x, z, t, d, a] of pylon) {
          const mid = t === a + 1, front = d === 3;
          for (let y = F2 + 1; y <= top; y++) setAbs(x, y, z, y === F2 + 1 ? role("skirting") : front && mid && y === doorTop ? lamp : role("pillar"));
          setAbs(x, top + 1, z, role("base"));
          if (mid && d === 2) {
            setAbs(x, top + 2, z, role("base"));
            setAbs(x, top + 3, z, role("bar"));
          }
        }
        for (const [x, z] of lintel) for (let y = top - 1; y <= top; y++) setAbs(x, y, z, y === top ? role("base") : role("frame"));
        return true;
      }
    }
    function perimeterWall() {
      const gate = new Set(lay.wall.gate), lamp = noLights ? role("base") : role("light");
      const edge = (x, z) => !x || !z || x === W2 - 1 || z === L - 1;
      const t = (x, z) => !z || z === L - 1 ? x : z;
      const corner = (x, z) => (!x || x === W2 - 1) && (!z || z === L - 1);
      const byGate = (x, z) => D4.some(([, dx, dz]) => gate.has(at(x + dx, z + dz)));
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (!edge(x, z) || gate.has(at(x, z)) || plans[0].T(x, z) !== OUT) continue;
        const gp = byGate(x, z), post = gp || corner(x, z) || t(x, z) % 8 === 0;
        const top = F2 + (gp ? 7 : post ? 6 : 5);
        for (let y = F2 + 1; y < top; y++) setAbs(x, y, z, y === F2 + 1 ? role("skirting") : role(post ? "pillar" : "wall"));
        setAbs(x, top, z, post ? lamp : role("base"));
        if (gp) setAbs(x, top + 1, z, role("base"));
      }
      const cells = lay.wall.gate.map((i) => [i % W2, i / W2 | 0]);
      for (const [x, z] of cells) for (let y = F2 + 1; y <= F2 + 6; y++) setAbs(x, y, z, 0);
      if (outdoor) {
        outdoor.poleSpots = outdoor.poleSpots.filter(([x, z]) => !gate.has(at(x, z)) && !edge(x, z));
        if (outdoor.poles) outdoor.poles = outdoor.poleSpots.length;
      }
      if (cells.length && cells.length <= 9) for (const [x, z] of cells) {
        setAbs(x, F2 + 7, z, role("frame"));
        setAbs(x, F2 + 8, z, role("base"));
      }
    }
    function talus() {
      const T2 = plans[0].T;
      const outer = new Uint8Array(W2 * L), q = [];
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) if ((x === 0 || z === 0 || x === W2 - 1 || z === L - 1) && T2(x, z) === OUT) {
        outer[at(x, z)] = 1;
        q.push(at(x, z));
      }
      while (q.length) {
        const i = q.pop(), x = i % W2, z = i / W2 | 0;
        for (const [, dx, dz] of D4) {
          const nx = x + dx, nz = z + dz;
          if (inb(nx, nz) && !outer[at(nx, nz)] && T2(nx, nz) === OUT) {
            outer[at(nx, nz)] = 1;
            q.push(at(nx, nz));
          }
        }
      }
      const wl = (x, z) => T2(x, z) === WALL;
      const stb = palette.stairs || palette.frame, laid = [];
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (!outer[at(x, z)] || vox[idx(x, F2 + 1, z)]) continue;
        if (D4.some(([, dx, dz]) => T2(x + dx, z + dz) === DOOR) || [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dz]) => T2(x + dx, z + dz) === DOOR)) continue;
        const walls = D4.filter(([, dx, dz]) => wl(x + dx, z + dz)).map(([d]) => d);
        let sh = null, d0 = walls[0];
        if (walls.length === 1) sh = wedgeUp(walls[0]);
        else if (walls.length === 2 && OPP[walls[0]] !== walls[1]) sh = cornerInUp(walls[0], walls[1]);
        else if (!walls.length) {
          const dg = [[1, 1], [1, -1], [-1, 1], [-1, -1]].find(([dx, dz]) => wl(x + dx, z + dz));
          if (!dg) continue;
          const a = dg[0] > 0 ? "E" : "W", b2 = dg[1] > 0 ? "S" : "N";
          sh = cornerOutUp(a, b2);
          d0 = a;
        } else continue;
        if (AC) setAbs(x, F2 + 1, z, shapedRole("base", null, sh));
        else if (/stairs/i.test(stb.id)) {
          const meta = (stb.meta | 0) & ~7 | { E: 0, W: 1, S: 2, N: 3 }[d0];
          const sv = ref({ ...stb, meta });
          pal[sv].fixed = true;
          setAbs(x, F2 + 1, z, sv);
          laid.push([x, z]);
          continue;
        } else setAbs(x, F2 + 1, z, role("base"));
        outMark(x, F2 + 1, z, null);
        laid.push([x, z]);
      }
      if (!AC) return;
      const Pv = (x, y, z) => {
        if (!inb(x, z) || y < 0 || y >= H) return null;
        const v = vox[idx(x, y, z)];
        return v ? pal[v] : null;
      };
      const bad = laid.filter(([x, z]) => [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]].some((d) => faceSeam(Pv, x, F2 + 1, z, d)));
      for (const [x, z] of bad) setAbs(x, F2 + 1, z, role("base"));
    }
    function digMoat() {
      const g = lay.ground, P0 = plans[0], yb = F2 - MD, dirt = ref(palette.fillDirt || SOIL.dirt);
      const ditch = (i) => g[i] === GROUND.MOAT;
      const bed = new Uint8Array(W2 * L);
      const onBridge = (x) => lay.bridge && x >= lay.bridge.x0 - 1 && x <= lay.bridge.x1 + 1;
      let earth2 = 0;
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        const i = at(x, z);
        if (sub && sub[i]) continue;
        if (ditch(i)) {
          const mid = Math.min(x, z, W2 - 1 - x, L - 1 - z) === 1 + (lay.moat.width >> 1);
          setAbs(x, yb, z, mid && !noLights && (x + z) % 8 === 0 ? role("light") : role("yard"));
          bed[i] = 1;
          for (let y = 0; y < yb; y++) if (!vox[idx(x, y, z)]) {
            setAbs(x, y, z, dirt);
            earth2++;
          }
          continue;
        }
        const bank = D4.some(([, dx, dz]) => inb(x + dx, z + dz) && ditch(at(x + dx, z + dz)));
        for (let y = 0; y < F2; y++) if (!vox[idx(x, y, z)]) {
          if (bank && y > yb) setAbs(x, y, z, role("base"));
          else {
            setAbs(x, y, z, dirt);
            earth2++;
          }
        }
        if (bank && P0.T(x, z) === OUT && !onBridge(x) && g[i] !== GROUND.PATH) setAbs(x, F2, z, role("base"));
      }
      const b = lay.bridge;
      if (b) {
        const deck = role("bridgeDeck"), beam = role("bridgeFrame"), chain = role("chain");
        for (let z = b.z0 - 1; z <= b.z1 + 1; z++) {
          for (let x = b.x0; x <= b.x1; x++) if (z >= b.z0 && z <= b.z1) setAbs(x, F2, z, deck);
          setAbs(b.x0 - 1, F2, z, beam);
          setAbs(b.x1 + 1, F2, z, beam);
        }
        const zw = b.front + 1, dz = b.z1 - zw;
        for (const x of [b.x0 - 1, b.x1 + 1]) {
          let top = F2;
          while (top + 1 < H && vox[idx(x, top + 1, b.front)]) top++;
          const rise2 = Math.min(dz, top - F2 - 1);
          if (dz < 1 || rise2 < 1) continue;
          let prev = F2 + 1;
          for (let k = 0; k <= dz; k++) {
            const y = F2 + 1 + Math.round(rise2 * k / dz);
            for (let yy = prev; yy <= y; yy++) if (!vox[idx(x, yy, b.z1 - k)]) setAbs(x, yy, b.z1 - k, chain);
            prev = y;
          }
        }
      }
      return { y: yb, bed, earth: earth2 };
    }
    function pour(cells, y0, y1, out) {
      const wv = ref(WATER), wet = /* @__PURE__ */ new Set(), key = (x, y, z) => idx(x, y, z);
      let list = cells.filter(([x, z]) => inb(x, z) && !(sub && sub[at(x, z)]));
      for (const [x, z] of list) for (let y = y0; y <= y1; y++) wet.add(key(x, y, z));
      for (let changed = true; changed; ) {
        changed = false;
        list = list.filter(([x, z]) => {
          const bad = x < 1 || z < 1 || x > W2 - 2 || z > L - 2 || D4.some(([, dx, dz]) => sub && inb(x + dx, z + dz) && sub[at(x + dx, z + dz)]);
          if (bad) {
            for (let y = y0; y <= y1; y++) wet.delete(key(x, y, z));
            changed = true;
          }
          return !bad;
        });
      }
      for (const [x, z] of list) for (let y = y0; y <= y1; y++) setAbs(x, y, z, wv);
      const seal = role("base");
      for (const [x, z] of list) for (let y = y0; y <= y1; y++) {
        for (const [, dx, dz] of D4) {
          const nx = x + dx, nz = z + dz;
          if (inb(nx, nz) && !wet.has(key(nx, y, nz)) && !vox[idx(nx, y, nz)]) setAbs(nx, y, nz, seal);
        }
        if (y === y0 && y0 > 0 && !vox[idx(x, y0 - 1, z)]) setAbs(x, y0 - 1, z, seal);
      }
      if (outdoor) for (const [x, z] of list) outdoor.paved[at(x, z)] = 0;
      out.cells += list.length * (y1 - y0 + 1);
      return list;
    }
    function floodMoat(out) {
      const cells = [];
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) if (moat.bed[at(x, z)]) cells.push([x, z]);
      const yb = moat.y;
      const wv = ref(WATER), seal = role("base");
      let n = 0;
      for (const [x, z] of cells) for (let y = yb + 1; y <= yb + 2; y++) if (!vox[idx(x, y, z)]) {
        setAbs(x, y, z, wv);
        n++;
      }
      for (const [x, z] of cells) for (let y = yb + 1; y <= yb + 2; y++) for (const [, dx, dz] of D4) {
        const nx = x + dx, nz = z + dz;
        if (inb(nx, nz) && !vox[idx(nx, y, nz)]) setAbs(nx, y, nz, seal);
      }
      out.moat = n;
      out.cells += n;
    }
    function waterFeatures(out) {
      const g = lay.ground, P0 = plans[0], y0 = F2 - 1, y1 = F2;
      const axes2 = symAxes(cfg, W2, L) || [];
      const lamp = noLights ? role("base") : role("light");
      const used2 = new Uint8Array(W2 * L);
      for (const cells of lay.courts || []) {
        const cl = cells.map((c) => [c % W2, c / W2 | 0]).filter(([x, z]) => P0.T(x, z) === COURT && !vox[idx(x, F2, z)] && !vox[idx(x, F2 + 1, z)]);
        if (cl.length < 4) continue;
        const laid = pour(cl, y0, y1, out);
        if (laid.length) out.courts++;
      }
      if (!g) return;
      const nearDoor = new Uint8Array(W2 * L);
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) if (P0.T(x, z) === DOOR) {
        for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (inb(x + dx, z + dz)) nearDoor[at(x + dx, z + dz)] = 1;
      }
      const kinds = [[GROUND.PLAZA, "pool"]];
      if (lay.wall && !STYLES[cfg.style]?.district) kinds.push([GROUND.YARD, "pool"]);
      kinds.push([GROUND.GREEN, "canal"]);
      for (const [kind, use] of kinds) {
        const ok = new Uint8Array(W2 * L);
        for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
          const i = at(x, z);
          if (nearDoor[i] || used2[i]) continue;
          let good = true;
          for (let dz = -2; dz <= 2 && good; dz++) for (let dx = -2; dx <= 2 && good; dx++) {
            const nx = x + dx, nz = z + dz;
            if (!inb(nx, nz) || g[at(nx, nz)] !== kind || P0.T(nx, nz) !== OUT || outdoor && !outdoor.paved[at(nx, nz)]) good = false;
            else if (vox[idx(nx, F2 + 1, nz)] && Math.max(Math.abs(dx), Math.abs(dz)) <= 1) good = false;
          }
          if (good && !vox[idx(x, F2 + 1, z)]) ok[i] = 1;
        }
        const comp = new Int32Array(W2 * L).fill(-1), areas = [];
        for (let i = 0; i < W2 * L; i++) {
          if (!ok[i] || comp[i] >= 0) continue;
          const q = [i], cells = [];
          comp[i] = areas.length;
          while (q.length) {
            const c = q.pop();
            cells.push(c);
            const x = c % W2, z = c / W2 | 0;
            for (const [, dx, dz] of D4) {
              const j = at(x + dx, z + dz);
              if (inb(x + dx, z + dz) && ok[j] && comp[j] < 0) {
                comp[j] = areas.length;
                q.push(j);
              }
            }
          }
          areas.push(cells);
        }
        for (const cells of areas) {
          if (cells.some((c) => used2[c])) continue;
          const r = bestRect(cells, comp[cells[0]], comp);
          if (!r) continue;
          const w = r.x1 - r.x0 + 1, l = r.z1 - r.z0 + 1, sh = Math.min(w, l), lg = Math.max(w, l);
          let plan = null;
          if (use === "pool" && sh >= 3) plan = "pool";
          else if (use === "canal" && sh >= 7 && lg >= 13) plan = "canal";
          else if (use === "canal" && sh >= 5) plan = "pond";
          if (!plan) continue;
          for (const rr of mirrors(r)) {
            if (!rectFree(rr, ok)) continue;
            feature(plan, rr);
            for (let z = rr.z0 - 2; z <= rr.z1 + 2; z++) for (let x = rr.x0 - 2; x <= rr.x1 + 2; x++) if (inb(x, z)) used2[at(x, z)] = 1;
          }
        }
      }
      function rectFree(r, ok) {
        for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (!inb(x, z) || !ok[at(x, z)] || used2[at(x, z)]) return false;
        return true;
      }
      function mirrors(r) {
        const list = [r], seen = /* @__PURE__ */ new Set([`${r.x0},${r.z0},${r.x1},${r.z1}`]);
        for (const ax of axes2) for (const q of list.slice()) {
          const m = ax === "x" ? { x0: W2 - 1 - q.x1, x1: W2 - 1 - q.x0, z0: q.z0, z1: q.z1 } : { x0: q.x0, x1: q.x1, z0: L - 1 - q.z1, z1: L - 1 - q.z0 };
          const k = `${m.x0},${m.z0},${m.x1},${m.z1}`;
          if (!seen.has(k)) {
            seen.add(k);
            list.push(m);
          }
        }
        return list;
      }
      function bestRect(cells, id, comp) {
        let x0 = W2, z0 = L, x1 = -1, z1 = -1;
        for (const c of cells) {
          const x = c % W2, z = c / W2 | 0;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          z0 = Math.min(z0, z);
          z1 = Math.max(z1, z);
        }
        const cw = x1 - x0 + 1, hgt = new Int32Array(cw);
        let best = null;
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        for (let z = z0; z <= z1; z++) {
          for (let k = 0; k < cw; k++) hgt[k] = comp[at(x0 + k, z)] === id ? hgt[k] + 1 : 0;
          const st = [];
          for (let k = 0; k <= cw; k++) {
            const h = k < cw ? hgt[k] : 0;
            let start = k;
            while (st.length && st[st.length - 1][1] >= h) {
              const [s0, hh] = st.pop();
              const r = { x0: x0 + s0, x1: x0 + k - 1, z0: z - hh + 1, z1: z }, a = (r.x1 - r.x0 + 1) * hh;
              const d = Math.abs((r.x0 + r.x1) / 2 - mx) + Math.abs((r.z0 + r.z1) / 2 - mz);
              if (hh > 0 && (!best || a > best.a || a === best.a && d < best.d - 1e-9)) best = { ...r, a, d };
              start = s0;
            }
            st.push([start, h]);
          }
        }
        if (!best) return null;
        const clip = (a0, a1, n) => {
          const len = a1 - a0 + 1;
          if (len <= n) return [a0, a1];
          const s = a0 + (len - n >> 1);
          return [s, s + n - 1];
        };
        const wide = best.x1 - best.x0 >= best.z1 - best.z0;
        const [ax0, ax1] = clip(best.x0, best.x1, wide ? 21 : 7), [az0, az1] = clip(best.z0, best.z1, wide ? 7 : 21);
        return { x0: ax0, x1: ax1, z0: az0, z1: az1 };
      }
      function feature(kind, r) {
        const w = r.x1 - r.x0 + 1, l = r.z1 - r.z0 + 1, along = w >= l ? "x" : "z";
        const cells = [];
        if (kind === "canal") {
          const c = along === "x" ? r.z0 + r.z1 >> 1 : r.x0 + r.x1 >> 1;
          for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (Math.abs((along === "x" ? z : x) - c) <= 1) cells.push([x, z]);
        } else for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) cells.push([x, z]);
        const wet = new Set(cells.map(([x, z]) => at(x, z)));
        const laid = pour(cells, y0, y1, out);
        if (!laid.length) return;
        for (const [x, z] of laid) for (const [, dx, dz] of [...D4, [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1]]) {
          const nx = x + dx, nz = z + dz;
          if (inb(nx, nz) && !wet.has(at(nx, nz)) && !vox[idx(nx, F2 + 1, nz)] && outdoor?.paved[at(nx, nz)]) setAbs(nx, F2, nz, role("base"));
        }
        if (kind === "pool" || kind === "pond") out.pools++;
        if (kind === "pool" && Math.min(w, l) >= 5) {
          const cx2 = r.x0 + r.x1 >> 1, cz2 = r.z0 + r.z1 >> 1;
          for (let y = y0; y <= F2 + 1; y++) setAbs(cx2, y, cz2, role("pillar"));
          setAbs(cx2, F2 + 2, cz2, role("base"));
          setAbs(cx2, F2 + 3, cz2, lamp);
          out.fountains++;
        }
        if (kind === "canal") {
          out.canals++;
          const m = along === "x" ? r.x0 + r.x1 >> 1 : r.z0 + r.z1 >> 1;
          const c = along === "x" ? r.z0 + r.z1 >> 1 : r.x0 + r.x1 >> 1;
          const deck = role("bridgeDeck"), rail = role("bridgeFrame");
          for (let a = m - 1; a <= m + 2; a++) for (let b = c - 2; b <= c + 2; b++) {
            const [x, z] = along === "x" ? [a, b] : [b, a];
            setAbs(x, F2, z, deck);
            if (outdoor) outdoor.paved[at(x, z)] = 1;
            if ((a === m - 1 || a === m + 2) && Math.abs(b - c) <= 1) setAbs(x, F2 + 1, z, rail);
          }
          out.bridges++;
        }
      }
    }
    function gatehouse() {
      if (!cfg.portcullis || N < 2) return;
      const P0 = plans[0], P1 = plans[1], yc = storeys[1].y, bars = role("portcullis");
      for (const sp of P0.spaces) {
        if (!sp.gate || sp.barbican || !sp.area || !(P1.spaces[sp.id] && P1.spaces[sp.id].area)) continue;
        const b = sp.rects[0], mx = b.x0 + b.x1 >> 1;
        for (let z = b.z0 + 1; z < b.z1; z += 2) {
          const v = vox[idx(mx, yc, z)];
          if (P0.SID(mx, z) !== sp.id || P1.SID(mx, z) !== sp.id || !v || pal[v].shape != null || pal[v].flags & 4) continue;
          setAbs(mx, yc, z, bars);
        }
      }
    }
    function fillEarth() {
      const dirt = ref(palette.fillDirt || SOIL.dirt), grass = ref(palette.fillGrass || SOIL.grass);
      let n = 0;
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (isB(plans[0].T(x, z)) || sub && sub[at(x, z)]) continue;
        for (let y = 0; y <= F2; y++) if (!vox[idx(x, y, z)]) {
          vox[idx(x, y, z)] = y === F2 ? grass : dirt;
          n++;
        }
      }
      return n;
    }
    function basement() {
      const bh = F2 - 1;
      const sub2 = new Uint8Array(W2 * L);
      const isB2 = (x, z) => {
        const t = T(x, z);
        return t === FLOOR || t === WALL || t === DOOR;
      };
      const wl = (t) => t === WALL || t === DOOR;
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (!isB2(x, z)) continue;
        const out = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => !isB2(x + dx, z + dz)).length;
        const t = T(x, z);
        if (out) {
          const lamp = out === 1 && (((x - cx) % S + S) % S === 0 || ((z - cz) % S + S) % S === 0);
          for (let y = 0; y <= bh; y++) setAbs(x, y, z, lamp && y === bh ? role("light") : role("subWall"));
          continue;
        }
        if (t === WALL && (wl(T(x + 1, z)) || wl(T(x - 1, z))) && (wl(T(x, z + 1)) || wl(T(x, z - 1)))) {
          for (let y = 0; y <= bh; y++) setAbs(x, y, z, role("subWall"));
          continue;
        }
        const s = SID(x, z);
        const corr = t === FLOOR && s >= 0 && spaces[s].kind === "corridor";
        setAbs(x, 0, z, cfg.floorLights && onGrid(x, z) ? role("light") : role(corr ? "aisle" : "subFloor"));
        sub2[at(x, z)] = 1;
      }
      return sub2;
    }
    function serviceFloor(st) {
      const P = plans[st.k], Up = plans[st.k + 1];
      const y0 = st.y + lowH + 1, top = storeys[st.k + 1].y - 1;
      const inZ = (x, z) => inb(x, z) && isB(P.type[at(x, z)]) && isB(Up.type[at(x, z)]);
      const wl = (t) => t === WALL || t === DOOR;
      const walk = new Uint8Array(W2 * L);
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (!inZ(x, z)) continue;
        const out = D4.filter(([, dx, dz]) => !inZ(x + dx, z + dz)).length;
        if (out) {
          if (AC && cfg.roofSlope !== false) {
            const outs = D4.filter(([, dx, dz]) => !inZ(x + dx, z + dz) && P.T(x + dx, z + dz) === OUT).map(([d]) => d);
            if (outs.length === 2 && OPP[outs[0]] !== outs[1]) {
              const sh = wedgeVertical(OPP[outs[0]], OPP[outs[1]]), v = shaped("slope", sh);
              setAbs(x, y0, z, shaped("base", sh));
              for (let y = y0 + 1; y <= top; y++) setAbs(x, y, z, v);
              continue;
            }
          }
          const near = /* @__PURE__ */ new Set();
          for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
            const s = P.SID(x + dx, z + dz);
            if (s >= 0 && P.T(x + dx, z + dz) === FLOOR) near.add(s);
          }
          const own = near.size ? P.owner([...near]) : null;
          const horiz = wl(P.T(x + 1, z)) || wl(P.T(x - 1, z)), vert = wl(P.T(x, z + 1)) || wl(P.T(x, z - 1));
          const corner = horiz && vert || !horiz && !vert || out > 1;
          const r = corner ? role("pillar", own) : role("wall", own);
          const ext = D4.some(([, dx, dz]) => P.T(x + dx, z + dz) === OUT);
          for (let y = y0 + 1; y <= top; y++) {
            setAbs(x, y, z, r);
            if (r === role("wall", own)) mark(x, y, z, wallPart([...near].some((q) => P.spaces[q].round), ext), own);
            else if (ext && r === role("pillar", own)) outMark(x, y, z, own);
          }
          continue;
        }
        const t = P.T(x, z);
        if (t === WALL && (wl(P.T(x + 1, z)) || wl(P.T(x - 1, z))) && (wl(P.T(x, z + 1)) || wl(P.T(x, z - 1)))) {
          for (let y = y0 + 1; y <= top; y++) setAbs(x, y, z, role("subWall"));
          continue;
        }
        if (onGrid(x, z)) setAbs(x, y0, z, role("light"));
        else if (!vox[idx(x, y0, z)]) setAbs(x, y0, z, role("ceiling"));
        walk[at(x, z)] = 1;
      }
      return { k: st.k, y: y0, h: top - y0, walk };
    }
    function buildingsOf(l) {
      const groups = /* @__PURE__ */ new Map();
      for (const sp of l.spaces) if (sp.box && sp.area > 0 && sp.kind !== "corridor") {
        const g = sp.bld != null ? `b${sp.bld}` : `s${sp.id}`;
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g).push(sp);
      }
      return [...groups.values()].map((g) => g.sort((a, b) => b.area - a.area));
    }
    function anyWalk(sv, id) {
      const P = plans[sv.k];
      for (let i = 0; i < W2 * L; i++) if (sv.walk[i] && P.SID(i % W2, i / W2 | 0) === id) return true;
      return false;
    }
    function hatch(sv, only = null) {
      const P = plans[sv.k], yL = storeys[sv.k].y, yU = sv.y;
      if (!used.has(yL)) used.set(yL, new Uint8Array(W2 * L));
      const occ = used.get(yL), occU = used.get(storeys[sv.k + 1].y);
      const dirs = [[0, 1, 2], [0, -1, 3], [1, 0, 4], [-1, 0, 5]];
      const inner = (x, z) => !D4.some(([, dx, dz]) => {
        const t = P.T(x + dx, z + dz);
        return t === OUT || t === COURT || t === VOID;
      });
      const order = P.spaces.filter((s) => s.area > 0 && s.kind !== "corridor" && (!only || only.includes(s.id))).sort((a, b) => (b.kind === "hub") - (a.kind === "hub") || b.area - a.area);
      for (const anyWall of only ? [false, true] : [false]) for (const sp of order) for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
        const c = at(x, z);
        if (P.T(x, z) !== FLOOR || P.SID(x, z) !== sp.id || !sv.walk[c] || occ[c] || occU && occU[c]) continue;
        if (D4.some(([, dx, dz]) => P.T(x + dx, z + dz) === DOOR) || byVoid(P, x, z)) continue;
        for (const [dx, dz, meta] of dirs) {
          if (P.T(x + dx, z + dz) !== WALL || !anyWall && !inner(x + dx, z + dz)) continue;
          let ok = true;
          for (let y = yL + 1; y <= yU && ok; y++) {
            const v = vox[idx(x + dx, y, z + dz)];
            if (!v || pal[v].flags & 5 || pal[v].shape != null) ok = false;
          }
          for (let y = yL + 1; y < yU && ok; y++) if (vox[idx(x, y, z)]) ok = false;
          if (!ok) continue;
          const lv = ref({ id: "minecraft:ladder", meta, label: "Ladder", color: "8a6a3e", flags: 1 | 4 });
          pal[lv].fixed = true;
          for (let y = yL + 1; y <= yU; y++) setAbs(x, y, z, lv);
          occ[c] = 1;
          sv.walk[c] = 0;
          if (!sv.hatch) sv.hatch = [x, z];
          (sv.hatches = sv.hatches || []).push([x, z]);
          return true;
        }
      }
      return false;
    }
    function byVoid(P, x, z) {
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.T(x + dx, z + dz) === VOID) return true;
      return false;
    }
    function flight(yL, n, P, Up, fill, sub2, only = null) {
      const yU = yL + n;
      const { T: T2, SID: SID2, spaces: spaces2 } = P;
      const take = (y) => {
        if (!used.has(y)) used.set(y, new Uint8Array(W2 * L));
        return used.get(y);
      };
      const occL = take(yL), occU = take(yU);
      const rail = ref(palette.rail || palette.glass);
      const order = spaces2.filter((s) => s.box && s.kind !== "corridor" && (only == null || s.id === only)).sort((a, b) => (b.kind === "hub") - (a.kind === "hub") || b.area - a.area);
      for (const sp of order) {
        const b = sp.box;
        const insets = sp.round ? Array.from({ length: Math.max(1, Math.floor(sp.round.r) - 3) }, (_, k) => k) : [0];
        for (const side2 of ["W", "E", "N", "S"]) for (const k of insets) {
          const ns = side2 === "W" || side2 === "E";
          const [ua, ub] = ns ? [b.z0, b.z1] : [b.x0, b.x1];
          const map = (u, v) => side2 === "W" ? [b.x0 + v + k, u] : side2 === "E" ? [b.x1 - v - k, u] : side2 === "N" ? [u, b.z0 + v + k] : [u, b.z1 - v - k];
          const ok = (u, v) => {
            const [x, z] = map(u, v);
            return inb(x, z) && T2(x, z) === FLOOR && SID2(x, z) === sp.id && Up.T(x, z) === FLOOR && !occL[at(x, z)] && !occU[at(x, z)] && !byVoid(P, x, z) && !byVoid(Up, x, z);
          };
          const mid = Math.round((ua + ub) / 2);
          for (const d of [1, -1]) {
            const starts = [];
            for (let u = ua; u <= ub; u++) starts.push(u);
            starts.sort((p, q) => Math.abs(p + d * n / 2 - mid) - Math.abs(q + d * n / 2 - mid));
            for (const u0 of starts) {
              const run = [];
              for (let i = 0; i < n; i++) run.push(u0 + d * i);
              const land = u0 + d * n;
              const foot = [[u0 - d, 0], [u0 - d, 1], ...run.flatMap((u) => [[u, 0], [u, 1], [u, 2], [u, 3]]), [land, 0], [land, 1], [land, 2]];
              if (!foot.every(([u, v]) => ok(u, v))) continue;
              if (sub2 && ![0, 1].every((v) => sub2[at(...map(land, v))])) continue;
              let bad = false;
              for (let u = Math.min(u0 - d, land); u <= Math.max(u0 - d, land); u++) for (let v = -1; v >= -1 - k; v--) {
                const [x, z] = map(u, v);
                if (inb(x, z) && (T2(x, z) === DOOR || Up.T(x, z) === DOOR)) bad = true;
              }
              for (const u of run) {
                const [x, z] = map(u, -1);
                if (T2(x, z) !== WALL && !(sp.round && T2(x, z) === FLOOR && SID2(x, z) === sp.id)) bad = true;
              }
              const hole = /* @__PURE__ */ new Set(), flightCells = /* @__PURE__ */ new Set();
              run.forEach((u, i) => [0, 1].forEach((v) => {
                const c = at(...map(u, v));
                flightCells.add(c);
                if (i) hole.add(c);
              }));
              const edge = /* @__PURE__ */ new Set();
              for (const c of hole) {
                const x = c % W2, z = c / W2 | 0;
                for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                  const nx = x + dx, nz = z + dz, j = at(nx, nz);
                  if (!inb(nx, nz) || flightCells.has(j)) continue;
                  const ut = Up.T(nx, nz);
                  if (ut === DOOR) bad = true;
                  if (ut === FLOOR) edge.add(j);
                }
              }
              if (bad) continue;
              const asc = ns ? d > 0 ? 3 : 2 : d > 0 ? 1 : 0;
              const stb = palette.stairs || palette.frame;
              const meta = /stairs/i.test(stb.id) ? (stb.meta | 0) & ~7 | asc : stb.meta | 0;
              const sv = ref({ ...stb, meta });
              pal[sv].fixed = true;
              run.forEach((u, i) => {
                const sy = yU - i;
                for (const v of [0, 1]) {
                  const [x, z] = map(u, v);
                  for (let y = sy + 1; y <= yU; y++) setAbs(x, y, z, 0);
                  setAbs(x, sy, z, sv);
                  for (let y = yL + 1; y < sy; y++) setAbs(x, y, z, fill(sp));
                  if (sub2) sub2[at(x, z)] = 0;
                }
                const [rx, rz] = map(u, 2);
                for (let y = yL + 1; y <= Math.min(sy + 1, yU - 1); y++) setAbs(rx, y, rz, rail);
                setAbs(rx, yU + 1, rz, rail);
              });
              for (const v of [0, 1, 2]) {
                const [x, z] = map(land, v);
                setAbs(x, yU + 1, z, rail);
              }
              for (const c of edge) setAbs(c % W2, yU + 1, c / W2 | 0, rail);
              run.forEach((u, i) => {
                const sy = yU - i, [wx, wz] = map(u, -1);
                for (let y = yL + 1; y <= Math.min(sy + 1, yU - 1); y++) if (!vox[idx(wx, y, wz)]) setAbs(wx, y, wz, rail);
              });
              for (const [u, v] of foot) {
                const c = at(...map(u, v));
                occL[c] = occU[c] = 1;
              }
              stairKinds.flight++;
              return true;
            }
          }
        }
      }
      return false;
    }
    function bevelled(Q, x, z) {
      if (cfg.shapes === false || cfg.bevel === false || Q.T(x, z) !== FLOOR) return false;
      const sp = Q.spaces[Q.SID(x, z)];
      if (!sp || sp.kind === "corridor" || sp.stairTower) return false;
      const walls = D4.filter(([, dx, dz]) => {
        const t = Q.T(x + dx, z + dz);
        return t === WALL || t === DOOR;
      });
      if (walls.length !== 2 || walls[0][1] === -walls[1][1] && walls[0][2] === -walls[1][2]) return false;
      return walls.every(([, dx, dz]) => Q.T(x + dx, z + dz) === WALL) && Q.T(x - walls[0][1] - walls[1][1], z - walls[0][2] - walls[1][2]) === FLOOR;
    }
    function spiral2(yL, n, P, Up, only = null, key = "all") {
      const yU = yL + n;
      const take = (y) => {
        if (!used.has(y)) used.set(y, new Uint8Array(W2 * L));
        return used.get(y);
      };
      const occL = take(yL), occU = take(yU);
      const prev = spirals.get(key);
      const stack = prev && prev.y === yL ? prev : null;
      const outer = [];
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) === 2) outer.push([dx, dz]);
      const beyondOf = ([dx, dz]) => [dx + (Math.abs(dx) === 2 ? Math.sign(dx) : 0), dz + (Math.abs(dz) === 2 ? Math.sign(dz) : 0)];
      const gaps = (i) => {
        const [ox, oz] = RING[i];
        return ox && oz ? [[ox * 2, oz], [ox, oz * 2]] : [[ox * 2, oz * 2]];
      };
      const try1 = (cx3, cz3, starts, fresh, need = -1) => {
        const roomOk = (x, z) => inb(x, z) && P.T(x, z) === FLOOR && (!fresh || only == null || P.SID(x, z) === only) && Up.T(x, z) === FLOOR;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const x = cx3 + dx, z = cz3 + dz;
          if (!roomOk(x, z) || byVoid(P, x, z) || byVoid(Up, x, z)) return null;
          if (fresh && (occL[at(x, z)] || occU[at(x, z)])) return null;
        }
        const fills = /* @__PURE__ */ new Map();
        const whole = (Q, occ, g) => {
          const k = `${Q === P ? 0 : 1}:${g}`;
          if (!fills.has(k)) fills.set(k, fill(Q, g));
          return fills.get(k);
        };
        const fill = (Q, g) => {
          const [bx, bz] = beyondOf(g), s02 = Q.SID(cx3 + bx, cz3 + bz);
          const inBox = (x, z) => Math.abs(x - cx3) <= 2 && Math.abs(z - cz3) <= 2;
          const ok = (x, z) => inb(x, z) && !inBox(x, z) && Q.T(x, z) === FLOOR && Q.SID(x, z) === s02 && !bevelled(Q, x, z);
          const seen = /* @__PURE__ */ new Set([at(cx3 + bx, cz3 + bz)]), q = [[cx3 + bx, cz3 + bz]];
          while (q.length) {
            const [x, z] = q.pop();
            for (const [, ex, ez] of D4) {
              const j = at(x + ex, z + ez);
              if (!seen.has(j) && ok(x + ex, z + ez)) {
                seen.add(j);
                q.push([x + ex, z + ez]);
              }
            }
          }
          const sp = Q.spaces[s02];
          if (!sp || !sp.box) return true;
          for (let z = sp.box.z0; z <= sp.box.z1; z++) for (let x = sp.box.x0; x <= sp.box.x1; x++) if (ok(x, z) && !seen.has(at(x, z))) return false;
          return true;
        };
        let walls = 0;
        for (const [dx, dz] of outer) {
          const x = cx3 + dx, z = cz3 + dz;
          if (!inb(x, z)) return null;
          const a = P.T(x, z), b = Up.T(x, z);
          if (a === DOOR || b === DOOR || a !== FLOOR && a !== WALL || b !== FLOOR && b !== WALL) return null;
          if ((a === FLOOR || b === FLOOR) && D4.some(([, ex, ez]) => P.T(x + ex, z + ez) === DOOR || Up.T(x + ex, z + ez) === DOOR)) return null;
          if (a === WALL) walls++;
          if (fresh && (occL[at(x, z)] || occU[at(x, z)])) return null;
        }
        if (walls <= need) return null;
        for (const s02 of starts) {
          const e2 = (s02 + n - 1) % 8, inn = (s02 + 7) % 8;
          const free = (Q, occ) => ([dx, dz]) => [[dx, dz], beyondOf([dx, dz])].every(([ex, ez]) => inb(cx3 + ex, cz3 + ez) && Q.T(cx3 + ex, cz3 + ez) === FLOOR && !occ[at(cx3 + ex, cz3 + ez)] && !bevelled(Q, cx3 + ex, cz3 + ez));
          const gi2 = fresh ? gaps(inn).find(free(P, occL)) : stack.go;
          const go2 = gaps(e2).find(free(Up, occU));
          if (gi2 && go2 && whole(P, occL, gi2) && whole(Up, occU, go2)) return { cx: cx3, cz: cz3, s0: s02, e: e2, gi: gi2, go: go2, walls };
        }
        return null;
      };
      let best = null;
      if (stack) best = try1(stack.cx, stack.cz, [(stack.e + 1) % 8], false);
      if (!best) {
        const rooms = P.spaces.filter((sp) => sp.box && sp.area > 0 && sp.kind !== "corridor" && (only == null || sp.id === only));
        for (const sp of rooms) for (let cz3 = sp.box.z0 + 1; cz3 <= sp.box.z1 - 1; cz3++) for (let cx3 = sp.box.x0 + 1; cx3 <= sp.box.x1 - 1; cx3++) {
          if (sp.stairTower && (cx3 !== sp.box.x0 + sp.box.x1 >> 1 || cz3 !== sp.box.z0 + sp.box.z1 >> 1)) continue;
          const c = try1(cx3, cz3, [0, 1, 2, 3, 4, 5, 6, 7], true, best ? best.walls : -1);
          if (c && (!best || c.walls > best.walls)) best = c;
        }
      }
      if (!best) return false;
      const { cx: cx2, cz: cz2, s0, e, gi, go } = best;
      const stb = palette.stairs || palette.frame, rail = ref(palette.rail || palette.glass), post = role("pillar");
      const metaOf = (dx, dz) => dx > 0 ? 0 : dx < 0 ? 1 : dz > 0 ? 2 : 3;
      for (let y = yL + 1; y <= yU; y++) for (const [dx, dz] of RING) setAbs(cx2 + dx, y, cz2 + dz, 0);
      setAbs(cx2 + RING[e][0], yU, cz2 + RING[e][1], role("floor"));
      for (let y = yL + 1; y <= yU; y++) setAbs(cx2, y, cz2, post);
      for (let i = 0; i < n - 1; i++) {
        const k = (s0 + i) % 8, [dx, dz] = RING[k], [nx, nz] = RING[(k + 1) % 8];
        const sv = ref({ ...stb, meta: /stairs/i.test(stb.id) ? (stb.meta | 0) & ~7 | metaOf(nx - dx, nz - dz) : stb.meta | 0 });
        pal[sv].fixed = true;
        setAbs(cx2 + dx, yL + 1 + i, cz2 + dz, sv);
      }
      for (const [dx, dz] of outer) {
        const x = cx2 + dx, z = cz2 + dz;
        if (P.T(x, z) === FLOOR) {
          for (let y = yL + 1; y < yU; y++) if (!(gi && dx === gi[0] && dz === gi[1] && y <= yL + 2)) setAbs(x, y, z, rail);
        }
        if (Up.T(x, z) === FLOOR && !(dx === go[0] && dz === go[1])) setAbs(x, yU + 1, z, rail);
      }
      const [ax, az] = RING[(e + 1) % 8];
      setAbs(cx2 + ax, yU + 1, cz2 + az, rail);
      setAbs(cx2, yU + 1, cz2, rail);
      for (const [dx, dz] of [[0, 0], ...RING, ...outer]) {
        occL[at(cx2 + dx, cz2 + dz)] = 1;
        occU[at(cx2 + dx, cz2 + dz)] = 1;
      }
      for (const [Q, occ, g] of [[P, occL, gi], [Up, occU, go]]) if (g) {
        for (const [ex, ez] of [g, beyondOf(g)]) if (inb(cx2 + ex, cz2 + ez)) occ[at(cx2 + ex, cz2 + ez)] = 1;
      }
      spirals.set(key, { cx: cx2, cz: cz2, e, go, y: yU });
      stairKinds.spiral++;
      return true;
    }
    function ladder(yL, n, P, Up, sub2, only = null) {
      const yU = yL + n;
      const occL = used.get(yL) || new Uint8Array(W2 * L), occU = used.get(yU) || new Uint8Array(W2 * L);
      const dirs = [[0, 1, 2], [0, -1, 3], [1, 0, 4], [-1, 0, 5]];
      const floorBoth = (x, z) => inb(x, z) && (only == null || P.SID(x, z) === only) && P.T(x, z) === FLOOR && Up.T(x, z) === FLOOR && !occL[at(x, z)] && !occU[at(x, z)] && (!sub2 || sub2[at(x, z)]);
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
        if (!floorBoth(x, z)) continue;
        for (const [dx, dz, meta] of dirs) {
          if (P.T(x + dx, z + dz) !== WALL || !floorBoth(x - dx, z - dz)) continue;
          let solid = true;
          for (let y = yL + 1; y < yU; y++) if (!vox[idx(x + dx, y, z + dz)]) solid = false;
          if (!solid) continue;
          const lv = ref({ id: "minecraft:ladder", meta, label: "Ladder", color: "8a6a3e", flags: 1 | 4 });
          pal[lv].fixed = true;
          for (let y = yL + 1; y <= yU; y++) setAbs(x, y, z, lv);
          for (const [ex, ez] of [[dz, dx], [-dz, -dx], [dx, dz]]) {
            if (Up.T(x + ex, z + ez) === FLOOR) setAbs(x + ex, yU + 1, z + ez, ref(palette.rail || palette.glass));
          }
          if (sub2) sub2[at(x, z)] = 0;
          occL[at(x, z)] = occU[at(x, z)] = 1;
          return true;
        }
      }
      return false;
    }
  }
  var LIGHT_HEADROOM = 2;
  function computeLight(model) {
    const { W: W2, L, H, vox, pal } = model;
    const Hl = H + LIGHT_HEADROOM, N = W2 * L * Hl, NV = vox.length;
    const light = new Uint8Array(N);
    const emit = pal.map((p) => p ? p.glow ? 15 : p.light | 0 : 0);
    const passes2 = pal.map((p) => !p || (p.flags & 1) === 1);
    const buckets = Array.from({ length: 16 }, () => []);
    for (let i = 0; i < NV; i++) {
      const e = emit[vox[i]];
      if (e) {
        light[i] = e;
        buckets[e].push(i);
      }
    }
    const WL = W2 * L;
    for (let lv = 15; lv > 1; lv--) {
      const b = buckets[lv];
      for (let k = 0; k < b.length; k++) {
        const i = b[k];
        if (light[i] !== lv) continue;
        const x = i % W2, z = (i / W2 | 0) % L, y = i / WL | 0;
        const nb = [];
        if (x > 0) nb.push(i - 1);
        if (x < W2 - 1) nb.push(i + 1);
        if (z > 0) nb.push(i - W2);
        if (z < L - 1) nb.push(i + W2);
        if (y > 0) nb.push(i - WL);
        if (y < Hl - 1) nb.push(i + WL);
        for (const j of nb) {
          if (j < NV && !passes2[vox[j]]) continue;
          if (light[j] < lv - 1) {
            light[j] = lv - 1;
            buckets[lv - 1].push(j);
          }
        }
      }
    }
    model.light = light;
    return light;
  }
  function spread(model, start, lv) {
    const { W: W2, L, vox, pal, light } = model;
    const WL = W2 * L, Hl = light.length / WL, NV = vox.length;
    const passes2 = pal.map((p) => !p || (p.flags & 1) === 1);
    light[start] = Math.max(light[start], lv);
    let front = [start];
    while (front.length) {
      const next = [];
      for (const i of front) {
        const v = light[i] - 1;
        if (v <= 0) continue;
        const x = i % W2, z = (i / W2 | 0) % L, y = i / WL | 0;
        const nb = [];
        if (x > 0) nb.push(i - 1);
        if (x < W2 - 1) nb.push(i + 1);
        if (z > 0) nb.push(i - W2);
        if (z < L - 1) nb.push(i + W2);
        if (y > 0) nb.push(i - WL);
        if (y < Hl - 1) nb.push(i + WL);
        for (const j of nb) if ((j >= NV || passes2[vox[j]]) && light[j] < v) {
          light[j] = v;
          next.push(j);
        }
      }
      front = next;
    }
  }
  var AUTO_LIGHT_MAX = 5e3;
  var GROUND_GRID = 12;
  function fixDarkSpots(model, lay, lightRef, maxAdd = AUTO_LIGHT_MAX) {
    const { W: W2, L, vox, light } = model;
    let li = model.pal.findIndex((p) => p && p.id === lightRef.id && p.meta === (lightRef.meta | 0) && !p.glow);
    if (li < 0) {
      li = model.pal.length;
      model.pal.push({ ...lightRef, glow: false });
      model.counts = Object.assign(new Uint32Array(model.pal.length), model.counts);
    }
    const lv = lightRef.light || 15;
    const fixed = model.pal.map((p) => !!(p && p.fixed));
    const levels = walkLevels(model, lay, true);
    const canGlow = (p) => !!p && !p.glow && p.shape == null && !p.light && !(p.flags & 1) && (!(p.flags & 4) || p.id === "minecraft:grass");
    const glowIdx = (p) => {
      let g = model.pal.findIndex((q) => q && q.id === p.id && q.meta === p.meta && q.glow && q.shape == null);
      if (g < 0) {
        g = model.pal.length;
        model.pal.push({ ...p, glow: true, flags: p.flags & ~4, label: `Glowing ${p.label || p.id}` });
        model.counts = Object.assign(new Uint32Array(model.pal.length), model.counts);
      }
      return g;
    };
    const glowOf = (v, f) => {
      if (canGlow(model.pal[v])) return glowIdx(model.pal[v]);
      const x = f % W2, z = (f / W2 | 0) % L, tally = /* @__PURE__ */ new Map();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        if (x + dx < 0 || z + dz < 0 || x + dx >= W2 || z + dz >= L) continue;
        const q = model.pal[vox[f + dx + dz * W2]];
        if (canGlow(q)) {
          const k = `${q.id}|${q.meta}`;
          tally.set(k, { q, n: (tally.get(k)?.n || 0) + 1 });
        }
      }
      const best = [...tally.values()].sort((a, b) => b.n - a.n)[0];
      return best ? glowIdx(best.q) : 0;
    };
    const WL = W2 * L;
    const bad = (f) => !vox[f] || fixed[vox[f]] || vox[f + WL] || light[f + WL] >= 8;
    let dark = [];
    for (const { y, ok } of levels) for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      const f = x + W2 * (z + L * y);
      if (ok(x + z * W2) && !bad(f)) dark.push(f);
    }
    const roof = roofTops(model, lay);
    model.roofLights = 0;
    for (let c = 0; c < WL; c++) if (roof[c] >= 0 && !bad(roof[c])) dark.push(roof[c]);
    const images = (c) => {
      const set2 = [c];
      for (const ax of model.sym || []) for (const o of set2.slice()) {
        const x = o % W2, z = o / W2 | 0, m = ax === "x" ? W2 - 1 - x + z * W2 : x + (L - 1 - z) * W2;
        if (!set2.includes(m)) set2.push(m);
      }
      return set2.slice(1);
    };
    const lightRoof = (f, mirrored) => {
      const g = glowOf(vox[f], f), put = g || li;
      model.counts[vox[f]]--;
      model.counts[put]++;
      vox[f] = put;
      spread(model, f, g ? 15 : lv);
      let n = 1;
      if (mirrored) for (const o of images(f % WL)) {
        const f2 = roof[o];
        if (f2 < 0 || (f2 / WL | 0) !== (f / WL | 0) || model.pal[vox[f2]]?.glow || model.pal[vox[f2]]?.light) continue;
        n += lightRoof(f2, false);
      }
      return n;
    };
    let added = 0;
    if (model.outdoor) {
      const y = model.floorY | 0, h = GROUND_GRID / 2;
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
        const a = Math.min(x, W2 - 1 - x) % GROUND_GRID, b = Math.min(z, L - 1 - z) % GROUND_GRID;
        if (a !== b || a && a !== h || !model.outdoor[x + z * W2] || added >= maxAdd) continue;
        const f = x + W2 * (z + L * y);
        if (bad(f)) continue;
        const g = glowOf(vox[f], f);
        if (!g) continue;
        model.counts[vox[f]]--;
        model.counts[g]++;
        vox[f] = g;
        spread(model, f, 15);
        added++;
      }
    }
    for (let c = 0; c < WL && added < maxAdd; c++) {
      const f = roof[c], x = c % W2, z = c / W2 | 0;
      if (f < 0) continue;
      const a = Math.min(x, W2 - 1 - x) % GROUND_GRID, b = Math.min(z, L - 1 - z) % GROUND_GRID;
      if (a !== b || a && a !== GROUND_GRID / 2 || bad(f) || !canGlow(model.pal[vox[f]])) continue;
      const n = lightRoof(f, true);
      added += n;
      model.roofLights += n;
    }
    for (let pass2 = added; pass2 < maxAdd; pass2++) {
      let worst = -1, wl = 8, n = 0;
      for (const f of dark) {
        if (bad(f)) continue;
        dark[n++] = f;
        if (light[f + WL] < wl) {
          wl = light[f + WL];
          worst = f;
        }
      }
      dark.length = n;
      if (worst < 0) break;
      if (roof[worst % WL] === worst) {
        const n2 = lightRoof(worst, true);
        added += n2;
        model.roofLights += n2;
        continue;
      }
      const out = model.outdoor, i0 = worst % WL;
      let at = worst, g = glowOf(vox[worst], worst);
      if (!g && out && out[i0]) {
        const x = worst % W2, z = (worst / W2 | 0) % L;
        near: for (let r = 2; r <= 3; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || x + dx < 0 || z + dz < 0 || x + dx >= W2 || z + dz >= L) continue;
          const f2 = worst + dx + dz * W2;
          if (out[i0 + dx + dz * W2] && !vox[f2 + WL] && !fixed[vox[f2]] && canGlow(model.pal[vox[f2]])) {
            at = f2;
            g = glowIdx(model.pal[vox[f2]]);
            break near;
          }
        }
      }
      const old = vox[at], put = g || li;
      model.counts[old]--;
      model.counts[put]++;
      vox[at] = put;
      spread(model, at, g ? 15 : lv);
      added++;
    }
    const okAt = new Map(levels.map((l) => [l.y, l.ok]));
    const stuck = [];
    for (const { y, ok } of levels) for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      const f = x + W2 * (z + L * y);
      if (ok(x + z * W2) && vox[f] && fixed[vox[f]] && !vox[f + WL] && light[f + WL] < 8) stuck.push(f);
    }
    for (const f of stuck) {
      if (added >= maxAdd) break;
      if (light[f + WL] >= 8) continue;
      const x = f % W2, z = (f / W2 | 0) % L, y = f / WL | 0, ok = okAt.get(y);
      let at = -1, g = 0;
      near: for (let r = 1; r <= 3; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || x + dx < 0 || z + dz < 0 || x + dx >= W2 || z + dz >= L) continue;
        const f2 = f + dx + dz * W2;
        if (!ok(x + dx + (z + dz) * W2) || !vox[f2] || fixed[vox[f2]] || vox[f2 + WL]) continue;
        at = f2;
        g = glowOf(vox[f2], f2);
        break near;
      }
      if (at < 0) continue;
      const old = vox[at], put = g || li;
      model.counts[old]--;
      model.counts[put]++;
      vox[at] = put;
      spread(model, at, g ? 15 : lv);
      added++;
    }
    return added;
  }
  function roofTops(model, lay) {
    const { W: W2, L, H, vox, pal } = model, WL = W2 * L;
    const floors = model.storeys || [{ y: model.floorY | 0, lay }];
    const types = floors.map((st) => (st.lay || lay).type);
    const y0 = (floors[0].y | 0) + 3;
    const out = new Int32Array(WL).fill(-1);
    for (let c = 0; c < WL; c++) {
      if (model.crest?.[c] || !types.some((t) => t[c] !== OUT)) continue;
      let y = H - 1;
      while (y >= y0 && !vox[c + WL * y]) y--;
      if (y < y0) continue;
      const p = pal[vox[c + WL * y]];
      if (!p || p.flags & 1 || p.shape != null || p.fixed || p.light || p.glow) continue;
      out[c] = c + WL * y;
    }
    return out;
  }
  function walkLevels(model, lay, doors) {
    const floors = model.storeys || [{ y: model.floorY | 0, lay }];
    const lv = floors.map((st) => {
      const t = (st.lay || lay).type;
      return { y: st.y, main: st.k === 0 || st.k == null, sub: false, ok: (i) => t[i] === FLOOR || doors && t[i] === DOOR };
    });
    if (model.sub) lv.push({ y: 0, main: false, sub: true, ok: (i) => model.sub[i] === 1 });
    for (const sv of model.services || []) lv.push({ y: sv.y, main: false, sub: false, ok: (i) => sv.walk[i] === 1 });
    if (model.outdoor) lv.push({ y: model.floorY | 0, main: false, sub: false, outdoor: true, ok: (i) => model.outdoor[i] === 1 });
    if (model.moat) lv.push({ y: model.moat.y, main: false, sub: false, outdoor: true, ok: (i) => model.moat.bed[i] === 1 });
    return lv;
  }
  function lightStats(model, lay) {
    const { W: W2, L, H, vox, light } = model;
    const F2 = model.floorY | 0;
    const per = /* @__PURE__ */ new Map();
    let dark = 0, total = 0, min = 15, sum = 0;
    let subN = 0, subMin = 15, subDark = 0;
    const darkCells = [];
    for (const { y, main, sub, ok } of walkLevels(model, lay, true)) for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      if (!ok(x + z * W2) || y + 1 >= H) continue;
      const i1 = x + W2 * (z + L * (y + 1));
      if (vox[i1] || !vox[i1 - W2 * L]) continue;
      const lv = light[i1];
      total++;
      sum += lv;
      min = Math.min(min, lv);
      if (lv <= 7) {
        dark++;
        darkCells.push([x, z, y + 1]);
      }
      if (sub) {
        subN++;
        subMin = Math.min(subMin, lv);
        if (lv <= 7) subDark++;
        continue;
      }
      if (!main) continue;
      const s = lay.sid[x + z * W2];
      if (s >= 0) {
        const e = per.get(s) || { min: 15, sum: 0, n: 0, dark: 0 };
        e.min = Math.min(e.min, lv);
        e.sum += lv;
        e.n++;
        if (lv <= 7) e.dark++;
        per.set(s, e);
      }
    }
    const byHeight = [];
    const floors = model.storeys || [{ y: F2, lay }];
    const tally = /* @__PURE__ */ new Map();
    floors.forEach((st, k) => {
      const end = k + 1 < floors.length ? Math.min(floors[k + 1].y, st.y + st.h + 1) : H;
      const type = (st.lay || lay).type;
      for (let y = 1; st.y + y < end; y++) {
        const e = tally.get(y) || [0, 0];
        for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
          if (type[x + z * W2] !== FLOOR) continue;
          const i = x + W2 * (z + L * (st.y + y));
          if (vox[i]) continue;
          let roofed = false;
          for (let yy = st.y + y + 1; yy < H; yy++) if (vox[x + W2 * (z + L * yy)]) {
            roofed = true;
            break;
          }
          if (!roofed) continue;
          e[0]++;
          if (light[i] >= 8) e[1]++;
        }
        tally.set(y, e);
      }
    });
    for (const [y, [n, ok]] of [...tally].sort((a, b) => a[0] - b[0])) if (n) byHeight.push([y, Math.round(1e3 * ok / n) / 10]);
    return {
      total,
      dark,
      min: total ? min : 0,
      mean: total ? sum / total : 0,
      per,
      darkCells,
      byHeight,
      sub: model.sub ? { n: subN, min: subN ? subMin : 0, dark: subDark } : null
    };
  }

  // ../../docs/js/colour.js
  var F = { transparent: 1, approx: 2, partial: 4, fakeglow: 8, tileEntity: 16, sides: 32 };
  var lin = (c) => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  function hexLab(hex) {
    const n = parseInt(String(hex).replace("#", ""), 16) || 0;
    const r = lin(n >> 16 & 255), g = lin(n >> 8 & 255), b = lin(n & 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363319115 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    ];
  }
  var dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  var FILTERS = [
    { key: "full", label: "Full blocks", hint: "No stairs, slabs, fences, panes or other shapes", on: true, ok: (r) => !(r.flags & F.partial) },
    { key: "solid", label: "No glass", hint: "No see-through blocks", on: true, ok: (r) => !(r.flags & F.transparent) },
    { key: "dark", label: "No lights", hint: "No blocks that give light", on: true, ok: (r) => !r.light },
    { key: "te", label: "No tile entities", hint: "No machines, chests and other blocks with a tile entity", on: true, ok: (r) => !(r.flags & F.tileEntity) },
    { key: "same", label: "Same on all sides", hint: "No logs, pillars, grass or other blocks whose sides look different", on: false, ok: (r) => !(r.flags & F.sides) },
    { key: "known", label: "Real colours only", hint: "Leave out the few blocks whose colour is only a guess", on: true, ok: (r) => !(r.flags & F.approx) && r.tile >= 0 },
    { key: "build", label: "Building blocks", hint: "Only building and decorative blocks: concrete, stone and brick, wood, Chisel, Ztones, lab blocks, casings, vanilla and Et Futurum", on: false, ok: (r) => (r.group !== OTHER || /^(minecraft|etfuturum):/.test(r.id)) && !/album|carpet|paperwall/i.test(`${r.id} ${r.label}`) },
    { key: "tier", label: "I can make it", hint: "Only blocks you can make at your progress (My progress, in Blocks)", on: true, ok: (r) => canMake(r) },
    { key: "plain", label: "No ores or novelty", hint: "No ores, rainbow, futura and other flashy blocks", on: true, ok: (r) => !NOVELTY.test(`${r.id} ${r.label}`) }
  ];
  var PROGRESS = -1;
  var setProgress = (i) => {
    PROGRESS = Number.isInteger(i) ? i : -1;
  };
  var canMake = (r) => PROGRESS < 0 || !r || (r.tier ?? 0) <= PROGRESS;
  var OTHER = 9;
  var setOtherGroup = (i) => {
    OTHER = i;
  };
  var NOVELTY = /\bore\b|_ore|ore[A-Z]|blockores|rainbow|futura|valentine|hazard|warning|sign|creative|infinity|chaos|lava|portal/i;
  var defaultFilters = () => Object.fromEntries(FILTERS.map((f) => [f.key, f.on]));
  function passes(r, on) {
    for (const f of FILTERS) if (on[f.key] && !f.ok(r)) return false;
    return true;
  }
  var labOf = (r) => r._lab || (r._lab = hexLab(r.color));
  var sameBlock = (a, b) => !!a && !!b && a.id === b.id && (a.meta | 0) === (b.meta | 0);
  function nearest(colour, rows, k = 60, on = defaultFilters()) {
    const lab = typeof colour === "string" ? hexLab(colour) : colour;
    const out = [];
    for (const r of rows) {
      if (!passes(r, on)) continue;
      out.push({ row: r, d: dist(lab, labOf(r)) });
    }
    out.sort((a, b) => a.d - b.d || a.row.label.localeCompare(b.row.label));
    return out.slice(0, k);
  }
  var GREY_POP_H = Math.atan2(hexLab("1b6c8e")[2], hexLab("1b6c8e")[1]);
  function blockKind(r) {
    const m = String(r.label).match(/\b(stairs|slab|fence|pane|wall|bars|carpet|door|trapdoor|button)\b/i);
    return [m ? m[1].toLowerCase() : r.flags & F.partial ? "partial" : "full", r.flags & F.transparent ? "glass" : "", r.light ? "lit" : ""].join("|");
  }
  var TECHNICAL = /^(minecraft:(air|fire|portal|end_portal|end_portal_frame|water|lava|flowing_\w+|bedrock|command_block|mob_spawner|monster_egg|piston_\w+|lit_\w+)|etfuturum:(light|barrier|bubble_column|structure_\w+|lit_\w+))$/;
  var NATURAL = /\b(moss|sand|gravel|dirt|leaves|coral|wool|sponge|grass|mycelium|podzol|snow|ice|hay|mushroom)\b/i;
  function standIn(row, rows) {
    const kind = blockKind(row), lab = labOf(row);
    const natural = NATURAL.test(row.label);
    const build2 = FILTERS.find((f) => f.key === "build").ok, plain = FILTERS.find((f) => f.key === "plain").ok;
    const tries = [
      (r) => blockKind(r) === kind && build2(r) && plain(r) && (natural || !NATURAL.test(r.label)) && !(r.flags & F.approx) && r.tile >= 0 && !(r.flags & F.tileEntity) === !(row.flags & F.tileEntity),
      (r) => blockKind(r) === kind && build2(r) && r.tile >= 0,
      (r) => blockKind(r).split("|").slice(1).join() === kind.split("|").slice(1).join() && build2(r) && r.tile >= 0
    ];
    for (const ok of tries) {
      let best = null, bd = Infinity;
      for (const r of rows) {
        if (!canMake(r) || sameBlock(r, row) || TECHNICAL.test(r.id) || !ok(r)) continue;
        const d = dist(lab, labOf(r)) + (r.group === row.group ? 0 : 0.02) + ((r.flags ^ row.flags) & F.sides ? 0.02 : 0);
        if (d < bd) {
          bd = d;
          best = r;
        }
      }
      if (best) return best;
    }
    return null;
  }

  // ../../docs/js/check.js
  function isMirrored(l, ax) {
    const { W: W2, L, type } = l;
    for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) if (type[x + z * W2] !== type[ax === "x" ? W2 - 1 - x + z * W2 : x + (L - 1 - z) * W2]) return false;
    return true;
  }
  var isSymmetric = (l) => isMirrored(l, "x") && isMirrored(l, "z");
  function problems(lays, model, stats, origin = [0, 64, 0], opts = {}) {
    const out = [];
    lays.forEach((l, k) => {
      const name = `floor ${k + 1}`;
      if (opts.symmetric ? !isSymmetric(l) : opts.mirror && !isMirrored(l, "x") && !isMirrored(l, "z")) out.push(`${name} is not symmetric`);
      if (l.unreachable.length) out.push(`${name}: ${l.unreachable.join(", ")} cannot be reached`);
      const rooms = l.spaces.filter((s) => s.area > 0 && s.kind !== "corridor");
      if (!rooms.length) out.push(`${name} has no rooms`);
      for (const s of rooms) if (!usable(l, s)) out.push(`${name}: ${s.name} is too small to use`);
    });
    if (lays[0].spaces.filter((s) => s.area > 0 && s.kind !== "corridor").length < 2) out.push("the ground floor has fewer than two rooms");
    for (const w of model.warnings) out.push(w);
    if (model.ladders.length) out.push("a floor is reached only by ladder");
    if (stats && stats.dark && !opts.noLights) out.push(`${stats.dark} floor spots are dark enough for mobs to spawn`);
    const bottom = origin[1] - model.floorY, top = bottom + model.H - 1;
    if (bottom < 1 || top > 255) out.push(`the build runs from Y ${bottom} to Y ${top}, outside the world's height`);
    return out;
  }
  var isSeamWarning = (w) => /sloped edges don't line up/.test(w);

  // ../../docs/js/randomize.js
  var LOCK_WITH = { floors: ["floorPlans"], perRoom: ["accentShift", "roomOverrides", "roomNames"], preset: ["palette"] };
  function randomSettings(rand, presets2, fixed = {}, opts = {}) {
    const pick3 = (a) => a[Math.floor(rand() * a.length)];
    const int = (a, b) => a + Math.floor(rand() * (Math.max(a, b) - a + 1));
    const chance = (p) => rand() < p;
    const has = (k) => fixed[k] !== void 0;
    const v = (k, gen) => has(k) ? fixed[k] : gen();
    const style = v("style", () => pick3(Object.keys(STYLES).filter((k) => !STYLES[k].castle && (!(opts.symmetric || opts.mirror) || STYLES[k].sym))));
    const district2 = !!(STYLES[style] && STYLES[style].district);
    const tower = style === "tower";
    const width = v("width", () => tower ? int(5, 10) * 8 : int(district2 ? 9 : 6, 18) * 8);
    const length = v("length", () => tower ? Math.max(40, Math.min(80, Math.round(width * (0.8 + rand() * 0.3) / 8) * 8)) : Math.max(district2 ? 64 : 48, Math.min(144, Math.round(width * (0.7 + rand() * 0.6) / 8) * 8)));
    const per = style === "pavilion" ? int(900, 1400) : district2 ? int(500, 900) : int(650, 1100);
    const rooms = v("rooms", () => Math.max(3, Math.min(20, Math.round(width * length / per))));
    const minDoor = has("door") ? Math.min(fixed.door, 9) : 0;
    const corridor = v("corridor", () => int(Math.max(3, minDoor), Math.max(6, minDoor)));
    const door = v("door", () => int(2, Math.min(corridor, 5)));
    const floors = v("floors", () => Math.max(tower ? int(3, 6) : pick3([1, 1, 2, 2, 2, 3, 3, 4]), has("atrium") ? fixed.atrium | 0 : 1));
    const lockedHub = has("hubH") ? fixed.hubH : null;
    const roomH = v("roomH", () => int(6, lockedHub ? Math.min(14, lockedHub) : 14));
    const corrH = v("corrH", () => int(5, roomH));
    const centers = style === "ring" ? ["hub", "courtyard"] : style === "spine" ? ["hub", "none"] : ["hub"];
    const dirs = ["N", "S", "E", "W"].filter(() => chance(0.7));
    const SHAPES = ["rect", "rect", "rect", "round", "mixed", "mixed", "hub"];
    const roomShape = v("roomShape", () => pick3(SHAPES));
    const floorPlans = Array.from({ length: floors - 1 }, () => !has("roomShape") && chance(0.5) ? { roomShape: pick3(SHAPES) } : {});
    const out = {
      style,
      width,
      length,
      rooms,
      corridor,
      door,
      roomShape,
      roundRoof: tower ? chance(0.85) ? "spire" : "dome" : pick3(["dome", "dome", "dome", "spire", "flat", "flat"]),
      hall: int(4, 14),
      skybridge: chance(0.85),
      floatBridges: style === "pavilion" && floors > 1 && chance(0.4),
      center: pick3(centers),
      entrances: dirs.length >= 2 ? dirs : ["N", "S"],
      seed: int(1, 99999),
      floors,
      storeyH: int(5, 8),
      service: floors > 1 && chance(0.25),
      serviceH: int(2, 3),
      floorPlans,
      atrium: floors > 1 && !tower && chance(0.6) ? int(2, floors) : 1,
      overhang: floors > 1 && !tower && chance(0.3) ? int(1, 3) : 0,
      pillarSpacing: int(6, 12),
      roomH,
      hubH: lockedHub ?? int(roomH, roomH + 6),
      corrH,
      doorH: int(3, Math.min(6, corrH - 1)),
      basement: chance(0.3),
      basementH: int(3, 6),
      floorStyle: pick3([...DESIGN_KEYS.filter((k) => k !== "plain" && k !== "pads"), "mixed", "mixed", "mixed"]),
      corridorEdges: pick3(["light", "accent", "none"]),
      windows: pick3(["slots", "tall", "none"]),
      courtyard: chance(0.75) ? "glass" : "open",
      lightSpacing: opts.symmetric || opts.mirror ? pick3([5, 7]) : int(4, 7),
      autoLight: true,
      // always: no spot may be left dark
      floorLights: chance(0.7),
      ceilingLights: chance(0.85),
      wallBars: chance(0.7),
      bands: chance(0.7),
      courtWindows: chance(0.7),
      courtLights: chance(0.7),
      domeGlow: chance(0.8),
      hangTurrets: chance(0.8),
      streetLamps: chance(0.7),
      parapet: chance(0.8),
      shapes: chance(0.85),
      chamfer: chance(0.8),
      trim: chance(0.8),
      bevel: chance(0.6),
      roofSlope: chance(0.8),
      preset: pick3(presets2),
      perRoom: chance(0.8),
      accentShift: int(0, 14),
      roomOverrides: {},
      roomNames: {}
    };
    const h = Math.imul(out.seed | 0, 2654435761) >>> 0;
    out.massing = has("massing") ? fixed.massing : out.floors > 2 && !district2 && !tower && h % 100 < 45 ? ["stepped", "hero", "skyline"][(h >>> 8) % 3] : "none";
    const hs = Math.imul((out.seed | 0) ^ 1013904242, 2654435761) >>> 0;
    out.stairTowers = has("stairTowers") ? fixed.stairTowers : out.floors > 1 && ["cross", "ring", "spine", "grid"].includes(out.style) && hs % 100 < 25 ? ["1", "2", "4"][(hs >>> 8) % 3] : "0";
    if (out.stairTowers !== "0" && !has("overhang")) out.overhang = 0;
    const ho = Math.imul((out.seed | 0) ^ 668265263, 2654435761) >>> 0;
    if (!has("roomShape") && !tower && ho % 100 < 12) out.roomShape = out.roomShape === "mixed" || out.roomShape === "hub" ? "octmixed" : "octagon";
    out.parapetLamps = has("parapetLamps") ? fixed.parapetLamps : (ho >>> 8) % 100 < 33;
    const hc = Math.imul((out.seed | 0) ^ 625341585, 2654435761) >>> 0;
    if (!has("style") && !(opts.symmetric || opts.mirror) && !tower && hc % 13 === 0) {
      Object.assign(out, { style: "castle", service: false, overhang: 0, atrium: 1, massing: "none", width: Math.max(56, out.width), length: Math.max(56, out.length) });
    }
    out.castlePlan = has("castlePlan") ? fixed.castlePlan : "random";
    out.castleTowers = has("castleTowers") ? fixed.castleTowers : "random";
    const hg = Math.imul((out.seed | 0) ^ 1759714724, 2654435761) >>> 0, castle = out.style === "castle";
    const gatePick = (k, on) => {
      out[k] = has(k) ? fixed[k] : castle && on;
    };
    gatePick("portcullis", hg % 100 < 65);
    gatePick("barbican", (hg >>> 7) % 100 < 45);
    gatePick("moat", (hg >>> 14) % 100 < 50);
    gatePick("drawbridge", !!out.moat && (hg >>> 21) % 100 < 70);
    const hd = Math.imul((out.seed | 0) ^ 461845907, 2654435761) >>> 0;
    gatePick("flankTowers", hd % 100 < 50);
    gatePick("machicolations", (hd >>> 7) % 100 < 40);
    gatePick("bartizans", (hd >>> 14) % 100 < 40);
    gatePick("talus", (hd >>> 21) % 100 < 50);
    const hx = Math.imul((out.seed | 0) ^ 1540483477, 2654435761) >>> 0;
    if (!castle) {
      for (const [k, on] of [["machicolations", hx % 100 < 12], ["bartizans", (hx >>> 8) % 100 < 12], ["talus", (hx >>> 16) % 100 < 16]]) if (!has(k)) out[k] = on;
    }
    const he = Math.imul((out.seed | 0) ^ 374761393, 2654435761) >>> 0, dist2 = !!STYLES[out.style]?.district;
    if (!has("grandEntrance")) out.grandEntrance = (castle || !dist2) && he % 100 < 16;
    if (!has("perimeterWall")) out.perimeterWall = !castle && (he >>> 8) % 100 < 10;
    const hw = Math.imul((out.seed | 0) ^ 2146121005, 2654435761) >>> 0;
    if (!has("moatWater")) out.moatWater = !!out.moat && hw % 3 < 2;
    if (!has("water")) out.water = (!!STYLES[out.style]?.district || !!out.perimeterWall || out.center === "courtyard") && (hw >>> 8) % 100 < 25;
    const hr = Math.imul((out.seed | 0) ^ 739982445, 2654435761) >>> 0;
    if (!has("oddRooms")) out.oddRooms = hr % 100 < 20;
    if (!has("bentApproach")) out.bentApproach = !!out.perimeterWall && !dist2 && (he >>> 16) % 100 < 50;
    out.towerRoof = has("towerRoof") ? fixed.towerRoof : castle ? ["auto", "auto", "spire", "battlements"][(hd >>> 3) % 4] : "auto";
    if (castle && !has("castleTowers") && (hd >>> 10) % 100 < 15) out.castleTowers = "octagon";
    if (castle && !has("windows") && (hd >>> 17) % 100 < 60) out.windows = (hd >>> 24) % 2 ? "cross" : "arrow";
    const hp = Math.imul((out.seed | 0) ^ 2135587861, 2654435761) >>> 0;
    if (castle && !has("castlePlan")) {
      const lo = Math.min(out.width, out.length), hi = Math.max(out.width, out.length);
      if (lo >= 96 + (out.moat ? 8 : 0) + (out.barbican ? 8 : 0) && hp % 100 < 30) out.castlePlan = "concentric";
      else if (hi >= 88 && lo >= 48 && hi >= lo * 1.25 && (hp >>> 8) % 100 < 45) out.castlePlan = "wards";
    }
    out.crenels = has("crenels") ? fixed.crenels : out.style === "castle" ? ["auto", "2-1", "3-2"][(hc >>> 8) % 3] : (hc >>> 8) % 100 < 12 ? ["1-1", "2-1", "3-2"][(hc >>> 16) % 3] : "auto";
    for (const [k, val] of Object.entries(fixed)) if (val !== void 0) out[k] = val;
    return out;
  }

  // ../../docs/js/themes.js
  function presets(cat2) {
    const byLabel = (label, fallback) => {
      const r = cat2.rows.find((x) => x.label === label);
      return r ? B(r.id, r.meta) : fallback;
    };
    const all = themes(byLabel);
    const gate = { portcullis: B("minecraft:iron_bars", 0), bridgeDeck: B("minecraft:planks", 1), bridgeFrame: B("minecraft:log", 1), chain: B("etfuturum:chain", 0) };
    for (const t of Object.values(all)) for (const [k, v] of Object.entries(gate)) if (!t[k]) t[k] = v;
    return all;
  }
  function themes(byLabel) {
    return {
      "White lab": {
        wall: B("etfuturum:concrete", 0),
        base: B("etfuturum:concrete", 7),
        pillar: B("etfuturum:concrete", 7),
        skirting: B("etfuturum:concrete", 7),
        accent: B("etfuturum:concrete", 9),
        frame: B("etfuturum:concrete", 15),
        floor: B("etfuturum:concrete", 8),
        aisle: B("chisel:laboratoryblock", 7),
        ceiling: B("chisel:laboratoryblock", 5),
        light: B("chisel:froglight", 0),
        bar: B("chisel:neonite", 6, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("etfuturum:concrete", 8),
        subWall: B("etfuturum:concrete", 7),
        stairs: B("minecraft:quartz_stairs", 0),
        rail: B("ExtraUtilities:decorativeBlock2", 0),
        slope: B("etfuturum:concrete", 0),
        trim: B("chisel:neonite", 6, true),
        support: B("etfuturum:concrete", 7),
        supportCap: B("etfuturum:concrete", 0),
        road: B("chisel:road", 0),
        roadLine: B("chisel:road", 8),
        sidewalk: B("etfuturum:concrete", 8),
        yard: B("chisel:concrete", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("minecraft:quartz_block", 0),
        lampPost: B("gregtech:gt.blockfencemetal", 0),
        streetLight: B("chisel:froglight", 0)
      },
      // dark concrete, angled ceilings and bright neon edges
      "Neo lab": {
        wall: B("etfuturum:concrete", 7),
        base: B("etfuturum:concrete", 15),
        pillar: B("etfuturum:concrete", 15),
        skirting: B("etfuturum:concrete", 15),
        accent: B("etfuturum:concrete", 9),
        frame: B("etfuturum:concrete", 8),
        floor: B("etfuturum:concrete", 8),
        aisle: B("etfuturum:concrete", 7),
        ceiling: B("etfuturum:concrete", 15),
        light: B("chisel:froglight", 0),
        bar: B("chisel:neonite", 13, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("etfuturum:concrete", 7),
        subWall: B("etfuturum:concrete", 15),
        stairs: B("minecraft:stone_brick_stairs", 0),
        rail: B("ExtraUtilities:decorativeBlock2", 0),
        slope: B("etfuturum:concrete", 7),
        trim: B("chisel:neonite", 5, true),
        support: B("etfuturum:concrete", 15),
        supportCap: B("etfuturum:concrete", 7),
        road: B("chisel:concrete", 10),
        roadLine: B("chisel:road", 8),
        sidewalk: B("etfuturum:concrete", 7),
        yard: B("chisel:nucrete", 3),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:concrete", 8),
        plaza: B("etfuturum:concrete", 15),
        lampPost: B("gregtech:gt.blockfencemetal", 0),
        streetLight: B("chisel:lantern", 3)
      },
      "Dark industrial": {
        wall: byLabel("Solid Steel Machine Casing", B("etfuturum:concrete", 7)),
        base: B("etfuturum:concrete", 15),
        pillar: byLabel("Clean Stainless Steel Machine Casing", B("etfuturum:concrete", 15)),
        skirting: B("etfuturum:concrete", 15),
        accent: B("etfuturum:concrete", 1),
        frame: B("etfuturum:concrete", 4),
        floor: B("etfuturum:concrete", 7),
        aisle: B("chisel:technical", 0),
        ceiling: B("etfuturum:concrete", 15),
        light: B("chisel:froglight", 9),
        bar: B("chisel:neonite", 1, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("chisel:technical", 0),
        subWall: B("etfuturum:concrete", 15),
        stairs: B("minecraft:stone_brick_stairs", 0),
        rail: B("minecraft:iron_bars", 0),
        slope: B("etfuturum:concrete", 15),
        trim: B("chisel:neonite", 1, true),
        support: byLabel("Clean Stainless Steel Machine Casing", B("etfuturum:concrete", 15)),
        supportCap: B("gregtech:gt.blockcasings2", 0),
        road: B("chisel:road", 0),
        roadLine: B("chisel:road", 9),
        sidewalk: B("chisel:nucrete", 3),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:coarse_dirt", 0),
        plaza: B("gregtech:gt.blockcasings2", 0),
        lampPost: B("gregtech:gt.blockfencemetal", 0),
        streetLight: B("chisel:lantern", 1)
      },
      // ---- classic themes: vanilla blocks and their Chisel and Et Futurum variants
      // spruce and dark oak timber, oak floors and lantern light
      "Timber hall": {
        wall: B("minecraft:planks", 1),
        base: B("minecraft:log", 1),
        pillar: B("minecraft:log2", 1),
        skirting: B("minecraft:planks", 5),
        accent: B("minecraft:planks", 4),
        frame: B("minecraft:log2", 1),
        floor: B("minecraft:planks", 0),
        aisle: B("minecraft:planks", 5),
        ceiling: B("minecraft:planks", 1),
        light: B("chisel:lantern", 0),
        bar: B("minecraft:planks", 4, true),
        glass: B("minecraft:glass", 0),
        window: B("minecraft:glass", 0),
        subFloor: B("minecraft:cobblestone", 0),
        subWall: B("minecraft:stonebrick", 0),
        stairs: B("minecraft:spruce_stairs", 0),
        rail: B("BiomesOPlenty:redwoodFence", 0),
        slope: B("minecraft:planks", 5),
        trim: B("minecraft:planks", 4, true),
        support: B("minecraft:log2", 1),
        supportCap: B("minecraft:planks", 5),
        road: B("minecraft:cobblestone", 0),
        roadLine: B("minecraft:double_stone_slab", 8),
        sidewalk: B("minecraft:stonebrick", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("minecraft:planks", 5),
        lampPost: B("BiomesOPlenty:redwoodFence", 0),
        streetLight: B("chisel:lantern", 0)
      },
      // cobblestone and stone brick walls, cobblestone tile footings and spruce beams
      "Stone keep": {
        wall: B("minecraft:stonebrick", 0),
        base: B("minecraft:cobblestone", 0),
        pillar: B("chisel:cobblestone", 1),
        skirting: B("chisel:cobblestone", 4),
        accent: B("minecraft:stonebrick", 3),
        frame: B("chisel:cobblestone", 2),
        floor: B("chisel:stonebricksmooth", 4),
        aisle: B("chisel:cobblestone", 10),
        ceiling: B("minecraft:planks", 1),
        light: B("minecraft:glowstone", 0),
        bar: B("chisel:lantern", 0),
        glass: B("minecraft:glass", 0),
        window: B("minecraft:glass", 0),
        subFloor: B("minecraft:cobblestone", 0),
        subWall: B("chisel:cobblestone", 4),
        stairs: B("minecraft:stone_brick_stairs", 0),
        rail: B("minecraft:cobblestone_wall", 0),
        slope: B("minecraft:stonebrick", 0),
        trim: B("chisel:lantern", 0),
        support: B("chisel:cobblestone", 1),
        supportCap: B("minecraft:stonebrick", 3),
        road: B("chisel:cobblestone", 4),
        roadLine: B("minecraft:double_stone_slab", 8),
        sidewalk: B("minecraft:stonebrick", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("chisel:stonebricksmooth", 9),
        lampPost: B("minecraft:cobblestone_wall", 0),
        streetLight: B("chisel:lantern", 0)
      },
      "Castle": {
        wall: B("TwilightForest:tile.CastleBrick", 0),
        base: B("TwilightForest:tile.CastleBrick", 2),
        pillar: B("TwilightForest:tile.CastleBrick", 1),
        skirting: B("chisel:cobblestone", 4),
        accent: B("TwilightForest:tile.CastleBrick", 3),
        frame: B("minecraft:planks", 5),
        floor: B("chisel:stonebricksmooth", 4),
        aisle: B("chisel:cobblestone", 10),
        ceiling: B("minecraft:planks", 1),
        light: B("minecraft:glowstone", 0),
        bar: B("chisel:lantern", 0),
        glass: B("minecraft:glass", 0),
        window: B("minecraft:glass", 0),
        subFloor: B("minecraft:cobblestone", 0),
        subWall: B("chisel:cobblestone", 4),
        stairs: B("minecraft:stone_brick_stairs", 0),
        rail: B("minecraft:cobblestone_wall", 0),
        slope: B("TwilightForest:tile.CastleBrick", 0),
        trim: B("chisel:lantern", 0),
        support: B("chisel:cobblestone", 1),
        supportCap: B("TwilightForest:tile.CastleBrick", 3),
        road: B("chisel:cobblestone", 4),
        roadLine: B("minecraft:double_stone_slab", 8),
        sidewalk: B("minecraft:stonebrick", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("chisel:stonebricksmooth", 9),
        lampPost: B("minecraft:cobblestone_wall", 0),
        streetLight: B("chisel:lantern", 0)
      },
      // nether brick and polished blackstone, glowstone light and magma glow
      "Nether fortress": {
        wall: B("minecraft:nether_brick", 0),
        base: B("etfuturum:blackstone", 2),
        pillar: B("etfuturum:blackstone", 1),
        skirting: B("etfuturum:red_netherbrick", 0),
        accent: B("etfuturum:red_netherbrick", 0),
        frame: B("etfuturum:red_netherbrick", 2),
        floor: B("etfuturum:blackstone", 2),
        aisle: B("etfuturum:red_netherbrick", 0),
        ceiling: B("minecraft:nether_brick", 0),
        light: B("minecraft:glowstone", 0),
        bar: B("etfuturum:magma", 0, true),
        glass: B("etfuturum:tinted_glass", 0),
        window: B("etfuturum:tinted_glass", 0),
        subFloor: B("minecraft:netherrack", 0),
        subWall: B("etfuturum:blackstone", 0),
        stairs: B("minecraft:nether_brick_stairs", 0),
        rail: B("minecraft:nether_brick_fence", 0),
        slope: B("minecraft:nether_brick", 0),
        trim: B("etfuturum:magma", 0, true),
        support: B("etfuturum:blackstone", 1),
        supportCap: B("etfuturum:blackstone", 4),
        road: B("etfuturum:blackstone", 0),
        roadLine: B("etfuturum:red_netherbrick", 0),
        sidewalk: B("etfuturum:blackstone", 2),
        yard: B("etfuturum:soul_soil", 0),
        green: B("etfuturum:nether_wart", 0),
        path: B("etfuturum:soul_soil", 0),
        plaza: B("minecraft:nether_brick", 0),
        lampPost: B("minecraft:nether_brick_fence", 0),
        streetLight: B("minecraft:glowstone", 0)
      },
      // purpur and end stone bricks, obsidian streets and pale violet light
      "End city": {
        wall: B("etfuturum:purpur_block", 0),
        base: B("etfuturum:end_bricks", 0),
        pillar: B("etfuturum:purpur_pillar", 0),
        skirting: B("etfuturum:end_bricks", 0),
        accent: B("chisel:purpur", 8),
        frame: B("etfuturum:end_bricks", 0),
        floor: B("etfuturum:end_bricks", 0),
        aisle: B("chisel:purpur", 3),
        ceiling: B("etfuturum:purpur_block", 0),
        light: B("chisel:froglight", 1),
        bar: B("chisel:purpur", 5, true),
        glass: B("minecraft:stained_glass", 10),
        window: B("minecraft:stained_glass", 10),
        subFloor: B("minecraft:end_stone", 0),
        subWall: B("etfuturum:end_bricks", 0),
        stairs: B("etfuturum:purpur_stairs", 0),
        rail: B("etfuturum:end_brick_wall", 0),
        slope: B("etfuturum:purpur_block", 0),
        trim: B("chisel:purpur", 5, true),
        support: B("etfuturum:purpur_pillar", 0),
        supportCap: B("etfuturum:end_bricks", 0),
        road: B("chisel:obsidian", 12),
        roadLine: B("etfuturum:end_bricks", 0),
        sidewalk: B("etfuturum:end_bricks", 0),
        yard: B("chisel:end_Stone", 0),
        green: B("minecraft:end_stone", 0),
        path: B("chisel:purpur", 4),
        plaza: B("chisel:purpur", 9),
        lampPost: B("etfuturum:end_brick_wall", 0),
        streetLight: B("chisel:froglight", 1)
      },
      // ---- magical themes, for wizard towers: dark woods, old stone and cobble, accents in amethyst purple,
      // copper, brass and prismarine (with a colour per room, rooms take turns through all four)
      // Thaumcraft arcane stone and greatwood, amethyst glow
      "Arcane sanctum": {
        wall: B("Thaumcraft:blockCosmeticSolid", 7),
        base: B("Thaumcraft:blockCosmeticSolid", 6),
        pillar: B("Thaumcraft:blockMagicalLog", 0),
        skirting: B("minecraft:planks", 5),
        accent: B("etfuturum:amethyst_block", 0),
        frame: B("chisel:arcane", 0),
        floor: B("Thaumcraft:blockWoodenDevice", 6),
        aisle: B("chisel:arcane", 2),
        ceiling: B("minecraft:planks", 5),
        light: B("chisel:lantern", 8),
        bar: B("etfuturum:amethyst_block", 0, true),
        glass: B("minecraft:stained_glass", 10),
        window: B("minecraft:stained_glass", 10),
        subFloor: B("Thaumcraft:blockCosmeticSolid", 6),
        subWall: B("minecraft:cobblestone", 0),
        stairs: B("Thaumcraft:blockStairsGreatwood", 0),
        rail: B("BiomesOPlenty:darkFence", 0),
        slope: B("minecraft:planks", 5),
        trim: B("etfuturum:amethyst_block", 0, true),
        support: B("Thaumcraft:blockMagicalLog", 0),
        supportCap: B("Thaumcraft:blockCosmeticSolid", 6),
        road: B("minecraft:cobblestone", 0),
        roadLine: B("Thaumcraft:blockCosmeticSolid", 6),
        sidewalk: B("Thaumcraft:blockCosmeticSolid", 2),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("Thaumcraft:blockCosmeticSolid", 7),
        lampPost: B("BiomesOPlenty:darkFence", 0),
        streetLight: B("chisel:lantern", 8)
      },
      // cobblestone and dark oak, cut copper bands and lantern light
      "Alchemist's tower": {
        wall: B("chisel:cobblestone", 1),
        base: B("chisel:cobblestone", 4),
        pillar: B("minecraft:log2", 1),
        skirting: B("minecraft:planks", 5),
        accent: B("etfuturum:copper_block", 4),
        frame: B("minecraft:log2", 1),
        floor: B("minecraft:planks", 5),
        aisle: B("chisel:cobblestone", 4),
        ceiling: B("minecraft:planks", 5),
        light: B("chisel:glowstone", 9),
        bar: B("etfuturum:copper_block", 0, true),
        glass: B("minecraft:glass", 0),
        window: B("minecraft:glass", 0),
        subFloor: B("minecraft:cobblestone", 0),
        subWall: B("chisel:cobblestone", 4),
        stairs: B("minecraft:dark_oak_stairs", 0),
        rail: B("minecraft:iron_bars", 0),
        slope: B("minecraft:planks", 5),
        trim: B("etfuturum:copper_block", 0, true),
        support: B("minecraft:log2", 1),
        supportCap: B("etfuturum:chiseled_copper", 0),
        road: B("minecraft:cobblestone", 0),
        roadLine: B("minecraft:double_stone_slab", 8),
        sidewalk: B("minecraft:stonebrick", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:coarse_dirt", 0),
        plaza: B("chisel:cobblestone", 10),
        lampPost: B("BiomesOPlenty:darkFence", 0),
        streetLight: B("chisel:glowstone", 9)
      },
      // stone brick and spruce, brass bands and gold-edged glass
      "Brass observatory": {
        wall: B("minecraft:stonebrick", 0),
        base: B("chisel:stonebricksmooth", 5),
        pillar: B("minecraft:log", 1),
        skirting: B("minecraft:planks", 1),
        accent: B("chisel:nether_brassBlock", 1),
        frame: B("chisel:nether_brassBlock", 2),
        floor: B("minecraft:planks", 1),
        aisle: B("chisel:stonebricksmooth", 9),
        ceiling: B("minecraft:planks", 1),
        light: B("chisel:lantern", 1),
        bar: B("chisel:nether_brassBlock", 4, true),
        glass: B("ExtraUtilities:decorativeBlock2", 3),
        window: B("ExtraUtilities:decorativeBlock2", 3),
        subFloor: B("minecraft:stonebrick", 0),
        subWall: B("minecraft:cobblestone", 0),
        stairs: B("minecraft:spruce_stairs", 0),
        rail: B("chisel:iron_bars", 7),
        slope: B("minecraft:planks", 1),
        trim: B("chisel:nether_brassBlock", 4, true),
        support: B("chisel:nether_brassBlock", 2),
        supportCap: B("chisel:stonebricksmooth", 11),
        road: B("chisel:cobblestone", 4),
        roadLine: B("minecraft:double_stone_slab", 8),
        sidewalk: B("minecraft:stonebrick", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("chisel:stonebricksmooth", 9),
        lampPost: B("BiomesOPlenty:redwoodFence", 0),
        streetLight: B("chisel:lantern", 1)
      },
      // cobblestone tiles and spruce under dark oak, prismarine bands and sea-green lamps
      "Tidecaller": {
        wall: B("chisel:cobblestone", 4),
        base: B("chisel:cobblestone", 10),
        pillar: B("minecraft:log", 1),
        skirting: B("minecraft:planks", 1),
        accent: B("chisel:prismarineBlock", 7),
        frame: B("chisel:prismarineBlock", 1),
        floor: B("minecraft:planks", 1),
        aisle: B("minecraft:stonebrick", 0),
        ceiling: B("minecraft:planks", 5),
        light: B("chisel:lantern", 7),
        bar: B("chisel:prismarineBlock", 7, true),
        glass: B("minecraft:stained_glass", 9),
        window: B("minecraft:stained_glass", 9),
        subFloor: B("minecraft:cobblestone", 0),
        subWall: B("chisel:cobblestone", 4),
        stairs: B("minecraft:spruce_stairs", 0),
        rail: B("BiomesOPlenty:magicFence", 0),
        slope: B("minecraft:planks", 1),
        trim: B("chisel:prismarineBlock", 7, true),
        support: B("minecraft:log", 1),
        supportCap: B("chisel:prismarineBlock", 6),
        road: B("minecraft:cobblestone", 0),
        roadLine: B("minecraft:double_stone_slab", 8),
        sidewalk: B("minecraft:stonebrick", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("chisel:prismarineBlock", 1),
        lampPost: B("BiomesOPlenty:magicFence", 0),
        streetLight: B("chisel:lantern", 7)
      },
      // ---- themes: each one only uses blocks from the GTNH 2.9.2 pack
      // GregTech casings, rusty plate and hazard stripes
      "Industrial": {
        wall: B("chisel:sheetmetal", 2),
        base: B("gregtech:gt.blockcasings2", 0),
        pillar: B("gregtech:gt.blockcasings2", 13),
        skirting: B("gregtech:gt.blockcasings3", 0),
        accent: B("etfuturum:concrete", 1),
        frame: B("chisel:factoryblock", 6),
        floor: B("chisel:nucrete", 4),
        aisle: B("chisel:technical", 13),
        ceiling: B("gregtech:gt.blockcasings2", 0),
        light: B("chisel:froglight", 9),
        bar: B("chisel:neonite", 1, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("chisel:technical", 5),
        subWall: B("chisel:nucrete", 1),
        stairs: B("minecraft:stone_brick_stairs", 0),
        rail: B("minecraft:iron_bars", 0),
        slope: B("chisel:sheetmetal", 2),
        trim: B("chisel:neonite", 1, true),
        support: B("gregtech:gt.blockcasings2", 13),
        supportCap: B("gregtech:gt.blockcasings2", 0),
        road: B("chisel:road", 0),
        roadLine: B("chisel:road", 9),
        sidewalk: B("chisel:concrete", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("minecraft:gravel", 0),
        plaza: B("chisel:factoryblock", 0),
        lampPost: B("gregtech:gt.blockfencemetal", 0),
        streetLight: B("chisel:lantern", 1)
      },
      // enamelled lab panels and tiles, quartz lamps
      "Research lab": {
        wall: B("chisel:laboratoryblock", 2),
        base: B("chisel:laboratoryblock", 11),
        pillar: B("chisel:laboratoryblock", 0),
        skirting: B("chisel:laboratoryblock", 12),
        accent: B("etfuturum:concrete", 3),
        frame: B("chisel:laboratoryblock", 11),
        floor: B("chisel:laboratoryblock", 7),
        aisle: B("chisel:laboratoryblock", 8),
        ceiling: B("chisel:laboratoryblock", 5),
        light: B("appliedenergistics2:tile.BlockQuartzLamp", 0),
        bar: B("chisel:neonite", 7, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("chisel:laboratoryblock", 12),
        subWall: B("chisel:laboratoryblock", 11),
        stairs: B("minecraft:quartz_stairs", 0),
        rail: B("appliedenergistics2:tile.BlockQuartzGlass", 0),
        slope: B("chisel:laboratoryblock", 2),
        trim: B("chisel:neonite", 7, true),
        support: B("chisel:laboratoryblock", 0),
        supportCap: B("chisel:laboratoryblock", 11),
        road: B("chisel:concrete", 10),
        roadLine: B("chisel:road", 8),
        sidewalk: B("etfuturum:concrete", 8),
        yard: B("chisel:concrete", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("chisel:laboratoryblock", 3),
        lampPost: B("gregtech:gt.blockfencemetal", 0),
        streetLight: B("chisel:froglight", 0)
      },
      // armour plating, dark glass and cold blue light
      "Space station": {
        wall: B("chisel:tyrian", 10),
        base: B("chisel:tyrian", 12),
        pillar: B("chisel:tyrian", 15),
        skirting: B("chisel:tyrian", 13),
        accent: B("etfuturum:concrete", 9),
        frame: B("chisel:tyrian", 15),
        floor: B("chisel:tyrian", 7),
        aisle: B("chisel:laboratoryblock", 12),
        ceiling: B("chisel:tyrian", 6),
        light: B("chisel:froglight", 0),
        bar: B("chisel:neonite", 7, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("chisel:tyrian", 8),
        subWall: B("chisel:tyrian", 12),
        stairs: B("etfuturum:deepslate_tile_stairs", 0),
        rail: B("ExtraUtilities:decorativeBlock2", 11),
        slope: B("chisel:tyrian", 10),
        trim: B("chisel:neonite", 7, true),
        support: B("chisel:tyrian", 15),
        supportCap: B("chisel:tyrian", 12),
        road: B("chisel:concrete", 10),
        roadLine: B("chisel:road", 8),
        sidewalk: B("chisel:tyrian", 0),
        yard: B("chisel:sheetmetal", 0),
        green: B("minecraft:grass", 0),
        path: B("chisel:tyrian", 0),
        plaza: B("chisel:tyrian", 12),
        lampPost: B("gregtech:gt.blockfencemetal", 0),
        streetLight: B("chisel:lantern", 3)
      },
      // brick, bronze and copper, warm lamps and wooden floors
      "Steam era": {
        wall: B("chisel:brickCustom", 10),
        base: B("gregtech:gt.blockcasings", 10),
        pillar: B("etfuturum:copper_block", 0),
        skirting: B("etfuturum:chiseled_copper", 0),
        accent: B("minecraft:stained_hardened_clay", 1),
        frame: B("chisel:nether_brassBlock", 2),
        floor: B("minecraft:planks", 1),
        aisle: B("chisel:iron_block", 6),
        ceiling: B("minecraft:planks", 5),
        light: B("chisel:glowstone", 9),
        bar: B("etfuturum:copper_grate", 0, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("chisel:brickCustom", 13),
        subWall: B("minecraft:brick_block", 0),
        stairs: B("minecraft:spruce_stairs", 0),
        rail: B("minecraft:iron_bars", 0),
        slope: B("etfuturum:copper_block", 0),
        trim: B("chisel:froglight", 9),
        support: B("gregtech:gt.blockcasings2", 12),
        supportCap: B("gregtech:gt.blockcasings", 10),
        road: B("minecraft:cobblestone", 0),
        roadLine: B("minecraft:double_stone_slab", 8),
        sidewalk: B("minecraft:brick_block", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:coarse_dirt", 0),
        plaza: B("minecraft:stonebrick", 0),
        lampPost: B("minecraft:nether_brick_fence", 0),
        streetLight: B("minecraft:glowstone", 0)
      },
      // cement towers, asphalt streets and street lights
      "Cityscape": {
        wall: B("chisel:brutalism", 0),
        base: B("chisel:nucrete", 3),
        pillar: B("chisel:brutalism", 8),
        skirting: B("chisel:nucrete", 1),
        accent: B("etfuturum:concrete", 4),
        frame: B("chisel:nucrete", 3),
        floor: B("chisel:concrete", 3),
        aisle: B("chisel:road", 15),
        ceiling: B("chisel:brutalism", 9),
        light: B("chisel:froglight", 4),
        bar: B("chisel:neonite", 2, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("chisel:road", 0),
        subWall: B("chisel:nucrete", 0),
        stairs: B("minecraft:stone_brick_stairs", 0),
        rail: B("chisel:iron_bars", 6),
        slope: B("chisel:brutalism", 0),
        trim: B("chisel:neonite", 2, true),
        support: B("chisel:brutalism", 8),
        supportCap: B("chisel:nucrete", 3),
        road: B("chisel:road", 0),
        roadLine: B("chisel:road", 8),
        sidewalk: B("chisel:brutalism", 0),
        yard: B("chisel:nucrete", 3),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("minecraft:double_stone_slab", 8),
        lampPost: B("gregtech:gt.blockfencemetal", 0),
        streetLight: B("chisel:froglight", 0)
      },
      // sheet metal sheds, hazard-striped columns and plain concrete floors
      "Warehouse": {
        wall: B("chisel:sheetmetal", 0),
        base: B("chisel:nucrete", 3),
        pillar: B("chisel:factoryblock", 15),
        skirting: B("chisel:factoryblock", 6),
        accent: B("etfuturum:concrete", 4),
        frame: B("chisel:factoryblock", 7),
        floor: B("chisel:nucrete", 11),
        aisle: B("chisel:sheetmetal", 4),
        ceiling: B("chisel:iron_block", 5),
        light: B("chisel:froglight", 4),
        bar: B("chisel:neonite", 1, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("chisel:nucrete", 4),
        subWall: B("chisel:nucrete", 0),
        stairs: B("minecraft:stone_brick_stairs", 0),
        rail: B("minecraft:iron_bars", 0),
        slope: B("chisel:sheetmetal", 0),
        trim: B("chisel:neonite", 1, true),
        support: B("chisel:factoryblock", 15),
        supportCap: B("chisel:nucrete", 3),
        road: B("chisel:road", 0),
        roadLine: B("chisel:road", 9),
        sidewalk: B("chisel:concrete", 0),
        yard: B("chisel:nucrete", 3),
        green: B("minecraft:grass", 0),
        path: B("minecraft:gravel", 0),
        plaza: B("chisel:concrete", 0),
        lampPost: B("gregtech:gt.blockfencemetal", 0),
        streetLight: B("chisel:lantern", 1)
      },
      // white quartz and porcelain, planted walkways and soft green light
      "Utopia": {
        wall: B("chisel:porcelain", 0),
        base: B("minecraft:quartz_block", 0),
        pillar: B("appliedenergistics2:tile.BlockQuartzPillar", 0),
        skirting: B("minecraft:quartz_block", 1),
        accent: B("etfuturum:concrete", 5),
        frame: B("minecraft:quartz_block", 0),
        floor: B("etfuturum:calcite", 0),
        aisle: B("chisel:brutalism", 2),
        ceiling: B("chisel:laboratoryblock", 9),
        light: B("appliedenergistics2:tile.BlockQuartzLamp", 0),
        bar: B("chisel:neonite", 5, true),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("etfuturum:calcite", 0),
        subWall: B("minecraft:quartz_block", 0),
        stairs: B("minecraft:quartz_stairs", 0),
        rail: B("appliedenergistics2:tile.BlockQuartzGlass", 0),
        slope: B("minecraft:quartz_block", 0),
        trim: B("chisel:neonite", 4, true),
        support: B("appliedenergistics2:tile.BlockQuartzPillar", 0),
        supportCap: B("minecraft:quartz_block", 1),
        road: B("etfuturum:concrete", 8),
        roadLine: B("etfuturum:concrete", 0),
        sidewalk: B("minecraft:quartz_block", 0),
        yard: B("minecraft:sandstone", 2),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("minecraft:quartz_block", 0),
        lampPost: B("gregtech:gt.blockfencemetal", 0),
        streetLight: B("chisel:froglight", 0)
      },
      // deepslate and blackstone vaults lit by lanterns
      "Deep bunker": {
        wall: B("etfuturum:deepslate_bricks", 0),
        base: B("etfuturum:blackstone", 0),
        pillar: B("chisel:stonebricksmooth", 11),
        skirting: B("etfuturum:blackstone", 0),
        accent: B("minecraft:stained_hardened_clay", 14),
        frame: B("etfuturum:tuff", 0),
        floor: B("chisel:stonebricksmooth", 12),
        aisle: B("chisel:nucrete", 6),
        ceiling: B("etfuturum:deepslate_bricks", 0),
        light: B("chisel:lantern", 3),
        bar: B("chisel:lantern", 3),
        glass: B("ExtraUtilities:decorativeBlock2", 0),
        window: B("ExtraUtilities:decorativeBlock2", 0),
        subFloor: B("etfuturum:cobbled_deepslate", 0),
        subWall: B("etfuturum:blackstone", 0),
        stairs: B("etfuturum:deepslate_brick_stairs", 0),
        rail: B("chisel:iron_bars", 5),
        slope: B("etfuturum:deepslate_bricks", 0),
        trim: B("chisel:lantern", 3),
        support: B("chisel:stonebricksmooth", 11),
        supportCap: B("etfuturum:blackstone", 0),
        road: B("chisel:road", 0),
        roadLine: B("chisel:road", 9),
        sidewalk: B("minecraft:stonebrick", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:coarse_dirt", 0),
        plaza: B("etfuturum:blackstone", 0),
        lampPost: B("minecraft:nether_brick_fence", 0),
        streetLight: B("chisel:lantern", 1)
      }
    };
  }
  var DEFAULT = () => ({
    style: "cross",
    width: 64,
    length: 64,
    rooms: 9,
    corridor: 4,
    door: 4,
    center: "hub",
    entrances: ["N", "S", "E", "W"],
    seed: 7,
    hall: 8,
    skybridge: true,
    floatBridges: false,
    roomH: 14,
    hubH: 14,
    corrH: 14,
    doorH: 7,
    basement: false,
    basementH: 4,
    groundFill: false,
    floors: 1,
    storeyH: 6,
    service: false,
    serviceH: 2,
    floorPlans: [],
    symmetric: false,
    mirror: false,
    floorStyle: "aisle",
    padSize: "auto",
    massing: "none",
    stairTowers: "0",
    castlePlan: "random",
    castleTowers: "random",
    crenels: "auto",
    portcullis: false,
    barbican: false,
    moat: false,
    moatWater: false,
    drawbridge: false,
    towerRoof: "auto",
    flankTowers: false,
    machicolations: false,
    bartizans: false,
    talus: false,
    grandEntrance: false,
    perimeterWall: false,
    bentApproach: false,
    water: false,
    parapetLamps: false,
    corridorEdges: "light",
    windows: "slots",
    courtyard: "glass",
    lightSpacing: 5,
    noLights: false,
    autoLight: true,
    floorLights: true,
    ceilingLights: true,
    wallBars: true,
    bands: true,
    courtWindows: true,
    courtLights: true,
    domeGlow: true,
    hangTurrets: true,
    streetLamps: true,
    parapet: true,
    atrium: 2,
    overhang: 0,
    pillarSpacing: 8,
    shapes: true,
    chamfer: true,
    trim: true,
    bevel: true,
    roofSlope: true,
    palette: null,
    preset: "White lab",
    perRoom: true,
    roomOverrides: {},
    roomNames: {},
    locks: [],
    roomShape: "rect",
    roundRoof: "dome",
    oddRooms: false,
    origin: [0, 64, 0],
    facing: 0,
    gradients: {},
    progress: null
  });
  function adoptSettings(obj, cat2) {
    if (obj && String(obj.origin) === "-1238,62,-974") obj = { ...obj, origin: DEFAULT().origin };
    const S = { ...DEFAULT(), ...obj };
    const all = presets(cat2);
    S.palette = { ...all[S.preset] || all["White lab"], ...S.palette || {} };
    return S;
  }
  var maxTier = (cat2, refs) => refs.reduce((m, r) => {
    const i = r && blockInfo(cat2, r);
    return i ? Math.max(m, i.tier ?? 0) : m;
  }, 0);
  var presetTier = (cat2, name) => maxTier(cat2, Object.entries(presets(cat2)[name] || {}).filter(([k]) => !ROLES.find((r) => r.key === k)?.castle).map(([, v]) => v));
  function adaptToTier(S, cat2) {
    const swaps = /* @__PURE__ */ new Map();
    const swap = (ref) => {
      if (!ref) return ref;
      const i = blockInfo(cat2, ref);
      if (!i || canMake(i)) return ref;
      const k = `${ref.id}:${ref.meta | 0}`;
      if (!swaps.has(k)) swaps.set(k, { from: i, to: standIn(i, cat2.rows) });
      const to = swaps.get(k).to;
      return to ? { id: to.id, meta: to.meta, glow: !!ref.glow && !to.light } : ref;
    };
    S.palette = Object.fromEntries(Object.entries(S.palette).map(([k, r]) => [k, swap(r)]));
    for (const g of Object.values(S.gradients || {})) {
      if (!g) continue;
      g.stops = (g.stops || []).map(swap);
      g.steps = (g.steps || []).map(swap);
    }
    for (const ov of Object.values(S.roomOverrides || {})) for (const k of ["accent", "bar"]) if (ov[k]) ov[k] = swap(ov[k]);
    return [...swaps.values()];
  }

  // ../../docs/js/pipeline.js
  var blockKey = (id, meta) => `${id}|${meta | 0}`;
  function catalogFrom(d) {
    const cat2 = { ...d };
    cat2.tiers = d.tiers || [];
    cat2.rows = d.blocks.map((b) => ({
      id: b[0],
      meta: b[1],
      label: b[2],
      group: b[3],
      color: b[4],
      flags: b[5],
      light: b[6],
      tile: b[7] ?? -1,
      tier: b[8] ?? 0,
      via: (d.vias || [])[b[9]] || "",
      q: `${b[2]} ${b[0]} ${b[0]}:${b[1]}`.toLowerCase()
    }));
    cat2.byKey = /* @__PURE__ */ new Map();
    for (const r of cat2.rows) cat2.byKey.set(blockKey(r.id, r.meta), r);
    for (const [id, meta, t] of d.tops || []) {
      const r = cat2.byKey.get(blockKey(id, meta));
      if (r) r.top = t;
    }
    setOtherGroup(d.groups.indexOf("Other"));
    return cat2;
  }
  function blockInfo(cat2, r) {
    if (!r) return null;
    const c = cat2.byKey.get(blockKey(r.id, r.meta)) || cat2.byKey.get(blockKey(r.id, 0));
    const base = c ? { ...c, meta: r.meta | 0 } : { id: r.id, meta: r.meta | 0, label: `${r.id}:${r.meta | 0}`, color: "8a8f94", flags: 2, light: 0, tile: -1, tier: 0, via: "" };
    if (c && c.meta !== (r.meta | 0)) base.label = `${c.label} (meta ${r.meta | 0})`;
    base.glow = !!r.glow;
    if (r.glow) base.label = `Glowing ${base.label}`;
    return base;
  }
  var B = (id, meta = 0, glow = false) => ({ id, meta, glow });
  var progressIndex = (S, cat2) => S.progress ? cat2.tiers.indexOf(S.progress) : -1;
  var NEON_FOR = { 0: 3, 1: 1, 2: 13, 3: 7, 4: 2, 5: 4, 6: 14, 7: 8, 8: 3, 9: 6, 10: 12, 11: 7, 12: 1, 13: 5, 14: 0, 15: 10 };
  var DYED = /* @__PURE__ */ new Set(["etfuturum:concrete", "etfuturum:concrete_powder", "minecraft:stained_hardened_clay", "minecraft:wool"]);
  var ACCENT_SEQ = [11, 14, 5, 1, 10, 2, 4, 13, 3, 6, 12, 0, 8, 7, 15];
  var MAGIC = [
    { accent: B("etfuturum:amethyst_block", 0), bar: B("etfuturum:amethyst_block", 0) },
    { accent: B("etfuturum:copper_block", 4), bar: B("etfuturum:copper_block", 0) },
    { accent: B("chisel:nether_brassBlock", 1), bar: B("chisel:nether_brassBlock", 4) },
    { accent: B("chisel:prismarineBlock", 7), bar: B("chisel:prismarineBlock", 7) }
  ];
  var same = (a, b) => !!a && !!b && a.id === b.id && (a.meta | 0) === (b.meta | 0);
  var CROSS_ACCENT = { "North Hall": 11, "South Hall": 14, "West Wing": 5, "East Wing": 1, "North-West Lab": 10, "North-East Lab": 2, "South-East Lab": 4, "South-West Lab": 13 };
  var roomKey = (f, name) => f ? `F${f + 1}|${name}` : name;
  function roomAccents(S, cat2, lay, f = 0) {
    const info = (r) => blockInfo(cat2, r);
    const out = [];
    const hub = lay.spaces.find((s) => s.kind === "hub" && s.area > 0);
    let seq = (S.accentShift || 0) + 4 * f;
    let mseq = (S.accentShift || 0) + f;
    const style = f ? floorPlan(S, f).style : S.style;
    for (const s of lay.spaces) {
      if (s.kind === "corridor") continue;
      let acc = null, bar = null;
      if (S.perRoom && s.kind !== "hub") {
        const m = style === "cross" && !f && !S.accentShift && CROSS_ACCENT[s.origName] != null ? CROSS_ACCENT[s.origName] : ACCENT_SEQ[seq++ % ACCENT_SEQ.length];
        const pacc = S.palette.accent;
        acc = pacc && DYED.has(pacc.id) ? B(pacc.id, m) : null;
        const pbar = S.palette.bar;
        bar = pbar && pbar.id === "chisel:neonite" ? B("chisel:neonite", NEON_FOR[m], pbar.glow) : null;
        const magic = MAGIC.filter((c) => same(c.accent, pacc) || canMake(info(c.accent)) && canMake(info(c.bar)));
        const k = magic.findIndex((c) => same(c.accent, pacc));
        if (k >= 0) {
          const c = magic[(k + mseq++) % magic.length];
          acc = c.accent;
          if (MAGIC.some((d) => same(d.bar, pbar) && !!pbar.glow)) bar = { ...c.bar, glow: true };
        }
        if (acc && !canMake(info(acc))) acc = null;
        if (bar && !canMake(info(bar))) bar = null;
      }
      const ov = S.roomOverrides[roomKey(f, s.name)] || {};
      out[s.id] = { accent: ov.accent || acc, bar: ov.bar || bar, floor: ov.floor || null };
    }
    for (const s of lay.spaces) if (s.kind === "corridor") out[s.id] = hub ? out[hub.id] : null;
    return out;
  }
  function makeFloors(S, cat2, bump) {
    const { lays, noWell, atriumCut } = floorLays(S, bump);
    const accs = [], accInfo = [];
    lays.forEach((l, k) => {
      if (k && l === lays[k - 1]) {
        accs.push(accs[k - 1]);
        accInfo.push(accInfo[k - 1]);
        return;
      }
      for (const s of l.spaces) {
        s.origName = s.origName || s.name;
        const n = S.roomNames[roomKey(k, s.origName)];
        if (n) s.name = n;
      }
      const acc = roomAccents(S, cat2, l, k);
      accs.push(acc);
      accInfo.push(acc.map((a) => a ? { accent: blockInfo(cat2, a.accent), bar: blockInfo(cat2, a.bar) } : null));
    });
    return { lays, accs, accInfo, noWell, atriumCut };
  }
  function buildGradients(S, cat2) {
    const out = {};
    for (const [k, g] of Object.entries(S.gradients || {})) if (g && g.steps && g.steps.length) out[k] = { dir: g.dir, blend: g.blend, steps: g.steps.map((r) => blockInfo(cat2, r)) };
    return out;
  }
  function paletteInfo(S, cat2) {
    const pal = {};
    for (const r of ROLES) pal[r.key] = blockInfo(cat2, S.palette[r.key]);
    pal.fillDirt = blockInfo(cat2, { id: "minecraft:dirt", meta: 0 });
    pal.fillGrass = blockInfo(cat2, { id: "minecraft:grass", meta: 0 });
    return pal;
  }
  function compute(S, cat2, light = true) {
    setProgress(progressIndex(S, cat2));
    const pal = paletteInfo(S, cat2);
    const bump = new Array(S.floors).fill(0);
    let best = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      const plan = makeFloors(S, cat2, bump);
      const model2 = build(plan.lays, { ...S, gradients: buildGradients(S, cat2) }, pal, plan.accInfo);
      const score = model2.ladders.filter((k2) => k2 >= 0).length + 10 * model2.unjoined.length;
      if (!best || score < best.score) best = { plan, model: model2, score };
      if (!score) break;
      const k = model2.unjoined.length ? model2.unjoined[0] : model2.ladders.find((k2) => k2 >= 0);
      let f = k + 1;
      while (f > 0 && !floorPlan(S, f).own) f--;
      if (f === 0) break;
      bump[f] += 1;
    }
    const model = best.model, lay = best.plan.lays[0];
    if (S.oddRooms) {
      const even = [...new Set(best.plan.lays)].reduce((n, l) => n + evenRooms(l).length, 0);
      if (even) model.warnings.push(`${even} room${even > 1 ? "s are" : " is"} still an even number of blocks across: no wall next to ${even > 1 ? "them" : "it"} could move. Try another seed, or a slightly different footprint.`);
    }
    if (best.plan.atriumCut) model.warnings.push("With massing, the atrium stops one floor below where only the core rises on, so the stairs up have floor to stand on.");
    if (best.plan.noWell) model.warnings.push("The ground floor has no room large enough for an atrium. Make the core or largest room bigger.");
    else if ((S.atrium | 0) > 1 && S.floors > 1 && !STYLES[S.style]?.castle && !floorPlan(S, 1).own) model.warnings.push("The atrium needs floor 2 to have its own plan.");
    if (stairTowersOn(S) && !best.plan.lays.stairTowers) model.warnings.push("No stair tower fits: a tower needs a straight stretch of outer wall 9 long, clear of doorways, that the floor above keeps. The stairs are inside the building instead.");
    if (stairTowersOn(S) && (S.overhang | 0) > 0) model.warnings.push("With stair towers, the floors don't overhang: the towers stand where an overhang would reach.");
    if (lay.castleFell) model.warnings.push(lay.castleFell === "concentric" ? "The plot is too small for a concentric castle (two rings of walls need about 96 \xD7 96, more with a moat or barbican), so it has a keep and bailey." : "The plot is too short for two wards (they need 84 or more along one side and 48 across), so it has a keep and bailey.");
    const r = { plan: best.plan, model, pal, stats: null };
    return light ? lightUp(S, r) : r;
  }
  function lightUp(S, r) {
    const { model, pal } = r, lay = r.plan.lays[0];
    computeLight(model);
    model.autoLights = !S.noLights && S.autoLight && pal.light && (pal.light.light || pal.light.glow) ? fixDarkSpots(model, lay, { ...pal.light, light: pal.light.glow ? 15 : pal.light.light }) : 0;
    r.stats = lightStats(model, lay);
    return r;
  }
  var clone = (v) => JSON.parse(JSON.stringify(v));
  function lockedValues(st) {
    const fixed = {};
    for (const k of st.locks || []) for (const key of [k, ...LOCK_WITH[k] || []]) fixed[key] = clone(st[key] ?? null);
    return fixed;
  }
  function randomBase(before, cat2, rand) {
    const all = Object.keys(presets(cat2)), p = progressIndex(before, cat2);
    setProgress(p);
    const fit = p < 0 ? all : all.filter((n) => presetTier(cat2, n) <= p);
    const names = fit.length ? fit : all;
    let tried = 0, found = null, last = [], S = null;
    for (; tried < 15 && !found; tried++) {
      S = { ...clone(before), ...randomSettings(rand, names, lockedValues(before), { symmetric: before.symmetric, mirror: before.mirror }) };
      if (!(before.locks || []).includes("preset")) {
        S.palette = { ...presets(cat2)[S.preset] };
        S.gradients = {};
        S.paletteFrom = null;
        if (p >= 0 && presetTier(cat2, S.preset) > p) {
          adaptToTier(S, cat2);
          S.paletteFrom = `${S.preset} for ${S.progress}`;
          S.preset = null;
        }
      }
      try {
        const r = compute(S, cat2, false);
        const check = () => {
          last = problems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights });
          if (before.allowSeams) last = last.filter((w) => !isSeamWarning(w));
        };
        check();
        if (!last.length) {
          lightUp(S, r);
          check();
        }
        if (!last.length) found = r;
      } catch (e) {
        last = [String(e.message || e)];
      }
    }
    return { S: found ? S : null, result: found, tried, last };
  }

  // ../../docs/js/turn.js
  function turnPoint(x, z, W2, L, q) {
    for (let i = 0; i < (q & 3); i++) {
      [x, z] = [L - 1 - z, x];
      [W2, L] = [L, W2];
    }
    return [x, z];
  }
  var turnedSize = (W2, L, q) => q & 1 ? [L, W2] : [W2, L];
  var R2 = [[0, 0, -1], [0, 1, 0], [1, 0, 0]];
  var mul2 = (a, b) => a.map((row, i) => [0, 1, 2].map((j) => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
  var same2 = (a, b) => a.every((row, i) => row.every((v, j) => v === b[i][j]));
  var shapeTurn = /* @__PURE__ */ new Map();
  function turnShape(side2, turn) {
    const k = side2 * 4 + turn;
    if (!shapeTurn.has(k)) {
      const want = mul2(R2, matrix(side2, turn));
      let found = null;
      for (let s = 0; s < 6 && !found; s++) for (let t = 0; t < 4 && !found; t++) if (same2(matrix(s, t), want)) found = { side: s, turn: t };
      if (!found) throw new Error(`no ArchitectureCraft orientation for side ${side2}, turn ${turn} turned`);
      shapeTurn.set(k, found);
    }
    return shapeTurn.get(k);
  }
  var STAIRS = /stairs/i;
  var STAIR_CW = [2, 3, 1, 0];
  var LADDER_CW = { 2: 5, 5: 3, 3: 4, 4: 2 };
  var AXIS = /(^|:)(log2?|logs?\d|witchlog|blockMagicalLog|hay_block|purpur_pillar|bone_block|basalt|polished_basalt)$/i;
  function turnBlock(p) {
    if (!p) return p;
    if (p.shape != null) return { ...p, ...turnShape(p.side | 0, p.turn | 0) };
    const m = p.meta | 0;
    if (STAIRS.test(p.id)) return { ...p, meta: m & ~3 | STAIR_CW[m & 3] };
    if (p.id === "minecraft:ladder" && LADDER_CW[m]) return { ...p, meta: LADDER_CW[m] };
    if (p.id === "minecraft:quartz_block" && (m === 3 || m === 4)) return { ...p, meta: 7 - m };
    if (AXIS.test(p.id) && m & 12 && (m & 12) !== 12) return { ...p, meta: m & 3 | m & 12 ^ 12 };
    return p;
  }
  function turnModel(model, q) {
    q &= 3;
    if (!q) return model;
    const { W: W2, L, H, vox } = model;
    const pal = model.pal.map((p) => {
      let t = p;
      for (let i = 0; i < q; i++) t = turnBlock(t);
      return t;
    });
    const [W22, L2] = turnedSize(W2, L, q);
    const out = new vox.constructor(vox.length);
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
      const v = vox[x + W2 * (z + L * y)];
      if (!v) continue;
      const [x2, z2] = turnPoint(x, z, W2, L, q);
      out[x2 + W22 * (z2 + L2 * y)] = v;
    }
    return { ...model, W: W22, L: L2, vox: out, pal, facing: q };
  }

  // ../../docs/js/schematic.js
  var SQUARE_SE = 113;
  var GLOW_BLOCK = "ArchitectureCraft:shapeSE";
  var SHAPE_BLOCK = "ArchitectureCraft:shape";
  var isAC = (p) => p.glow || p.shape != null;
  var blockName = (p) => p.glow ? GLOW_BLOCK : p.shape != null ? SHAPE_BLOCK : p.id;
  function shapeTag(p) {
    const shape = p.shape == null ? SQUARE_SE : p.glow ? GLOW_OF[p.shape] : p.shape;
    const t = { Shape: ["int", shape], BaseName: ["string", p.id], BaseData: ["int", p.meta | 0] };
    if (p.shape != null) {
      t.side = ["byte", p.side | 0];
      t.turn = ["byte", p.turn | 0];
    }
    return t;
  }
  function utf8(s) {
    const out = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c >= 55296 && c < 57344) {
        const d = s.charCodeAt(i + 1);
        if (c < 56320 && d >= 56320 && d < 57344) {
          c = 65536 + (c - 55296 << 10) + (d - 56320);
          i++;
        } else c = 65533;
      }
      if (c < 128) out.push(c);
      else if (c < 2048) out.push(192 | c >> 6, 128 | c & 63);
      else if (c < 65536) out.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
      else out.push(240 | c >> 18, 128 | c >> 12 & 63, 128 | c >> 6 & 63, 128 | c & 63);
    }
    return new Uint8Array(out);
  }
  var W = class {
    constructor() {
      this.buf = new Uint8Array(1 << 16);
      this.n = 0;
    }
    need(k) {
      if (this.n + k > this.buf.length) {
        let m = this.buf.length * 2;
        while (m < this.n + k) m *= 2;
        const b = new Uint8Array(m);
        b.set(this.buf.subarray(0, this.n));
        this.buf = b;
      }
    }
    u8(v) {
      this.need(1);
      this.buf[this.n++] = v & 255;
    }
    i16(v) {
      this.need(2);
      this.buf[this.n++] = v >> 8 & 255;
      this.buf[this.n++] = v & 255;
    }
    i32(v) {
      this.need(4);
      for (let s = 24; s >= 0; s -= 8) this.buf[this.n++] = v >> s & 255;
    }
    str(s) {
      const b = utf8(s);
      this.i16(b.length);
      this.bytes(b);
    }
    bytes(b) {
      this.need(b.length);
      this.buf.set(b, this.n);
      this.n += b.length;
    }
    out() {
      return this.buf.slice(0, this.n);
    }
  };
  var TAG = { byte: 1, short: 2, int: 3, bytes: 7, string: 8, list: 9, compound: 10 };
  function payload(w, t, v) {
    switch (t) {
      case "byte":
        w.u8(v);
        break;
      case "short":
        w.i16(v);
        break;
      case "int":
        w.i32(v);
        break;
      case "string":
        w.str(v);
        break;
      case "bytes":
        w.i32(v.length);
        w.bytes(v);
        break;
      case "list": {
        const [et, items] = v;
        w.u8(items.length ? TAG[et] : 0);
        w.i32(items.length);
        for (const it of items) payload(w, et, it);
        break;
      }
      case "compound":
        for (const [k, [tt, vv]] of Object.entries(v)) {
          w.u8(TAG[tt]);
          w.str(k);
          payload(w, tt, vv);
        }
        w.u8(0);
        break;
    }
  }
  function nbtBytes(rootName, compound) {
    const w = new W();
    w.u8(10);
    w.str(rootName);
    payload(w, "compound", compound);
    return w.out();
  }
  function schematicNBT(model) {
    const { W: W2, L, H, vox, pal } = model;
    const names = [...new Set(pal.slice(1).map(blockName))].sort();
    if (names.length > 255) throw new Error("More than 255 different block ids: Alpha schematics cannot hold that many.");
    const local = new Map(names.map((n, i) => [n, i + 1]));
    const blockOf = pal.map((p) => p ? local.get(blockName(p)) : 0);
    const dataOf = pal.map((p) => p ? isAC(p) ? 0 : p.meta & 15 : 0);
    const N = W2 * L * H;
    const blocks2 = new Uint8Array(N), data = new Uint8Array(N);
    const tes = [];
    for (let i = 0; i < N; i++) {
      const v = vox[i];
      if (!v) continue;
      blocks2[i] = blockOf[v];
      data[i] = dataOf[v];
      const p = pal[v];
      if (isAC(p)) {
        const x = i % W2, z = (i / W2 | 0) % L, y = i / (W2 * L) | 0;
        tes.push({ x: ["int", x], y: ["int", y], z: ["int", z], id: ["string", "gcewing.shape"], ...shapeTag(p) });
      }
    }
    const mapping = {};
    for (const [n, i] of local) mapping[n] = ["short", i];
    return nbtBytes("Schematic", {
      Width: ["short", W2],
      Height: ["short", H],
      Length: ["short", L],
      Materials: ["string", "Alpha"],
      Blocks: ["bytes", blocks2],
      Data: ["bytes", data],
      Entities: ["list", ["compound", []]],
      TileEntities: ["list", ["compound", tes]],
      SchematicaMapping: ["compound", mapping],
      BlockMapping: ["compound", mapping],
      // WorldEdit: origin = -WEOffset, and //paste puts the origin at the player. Layer floorY is the main floor.
      WEOffsetX: ["int", 0],
      WEOffsetY: ["int", -((model.floorY | 0) + 1)],
      WEOffsetZ: ["int", 0]
    });
  }

  // ../../docs/js/settings.js
  var roundShape = (sh) => ["round", "mixed", "hub"].includes(sh);
  var LIGHT_SWITCHES = ["floorLights", "ceilingLights", "courtLights", "domeGlow", "streetLamps", "autoLight"];
  var STYLE_HINTS = {
    cross: "A core room with up to four arms, corner labs between them, and enclosed courtyards. 9 rooms gives the classic plan; more rooms split the arms.",
    ring: 'A core inside a ring corridor, with rooms around the outside edge. Set Centre to "Open courtyard" for a cloister.',
    spine: "One long corridor down the middle with rooms on both sides and a main hall across the centre.",
    grid: "The footprint split into blocks of rooms with corridors between them, like a campus. Use Shuffle for different splits.",
    pavilion: "Separate room blocks with open ground between them, joined by hallways. The core sits in the middle; Shuffle changes which blocks the hallways join. Longer hallways leave fewer, smaller blocks in the same footprint.",
    warehouse: "Rows of long warehouses, each with an office and a wide loading door onto a concrete yard, facing service roads; a cross road links the roads at one end. Every building has its own door and stairs, and light poles line the roads.",
    industrial: "A wide main road with plots on both sides: factory halls (control room, assembly, storage) behind gravel yards, storage yards behind them, and spur roads between plots.",
    city: "A street grid with sidewalks. Each block holds one to four buildings with alleys between them, or a parking lot, a park or a paved plaza. Light poles line every curb.",
    village: "A green with a well in the middle and a village hall facing it; dirt paths wander out to the edges, lined with cottages, each with a garden behind. No roads, so no light poles: hidden ground lights keep it lit.",
    town: "A paved market square, with a market hall when it is large enough, and streets leaving from the middle of each side. Rows of buildings face the square and the streets, with gardens behind.",
    suburb: "A main road with cul-de-sacs off both sides, each ending in a turning circle, and a community centre. Houses line the streets behind front lawns, with a driveway to each front door.",
    castle: "A curtain wall round a bailey, with a tower on each corner and a gatehouse between two gate towers in the middle of the front (south) wall. The towers rise a floor above the wall, with doorways out onto the battlemented wall-walk on its roof. Keep and bailey: a keep stands in the bailey, and the wall holds a passage (rooms when it is wide enough). Quadrangle: ranges of rooms all round inside the wall, round a courtyard. Concentric: a lower outer ring of walls round an inner one. Two wards: a cross wall with a middle gate splits the bailey in two."
  };
  var PANELS = [
    { key: "plan", label: "Plan", groups: [
      { label: "Shape", items: [
        { type: "select", key: "style", label: "Style" },
        { type: "hint", id: "styleHint", for: "style", fold: true },
        { type: "range", key: "width", label: "Footprint width (X)", slider: [32, 192], min: 24, max: 256 },
        { type: "range", key: "length", label: "Footprint length (Z)", slider: [32, 192], min: 24, max: 256 },
        { type: "range", key: "rooms", label: "Number of rooms (including the core or main hall)", labelId: "roomsLbl", slider: [1, 30], min: 1, max: 40 },
        { type: "select", key: "roomShape", label: "Room shape", options: [["rect", "Rectangular"], ["round", "Circular"], ["mixed", "Mix of circular and rectangular"], ["hub", "Circular core only"], ["octagon", "Eight-sided"], ["octmixed", "Mix of eight-sided and rectangular"]] },
        { type: "check", key: "oddRooms", label: "Odd room sizes", help: "Every room's floor comes out an odd number of blocks across, both ways, so it has a middle row and column (for a multiblock's controller, a doorway or a floor design's centre). Walls move a block where they need to; your other settings stay as they are." },
        { type: "hint", id: "oddHint", hidden: true }
      ] },
      { label: "Castle", id: "castleF", ctx: true, items: [
        { type: "select", key: "castlePlan", label: "Castle plan", options: [["random", "Picked from the seed"], ["keep", "Keep and bailey"], ["quad", "Quadrangle (ranges round a courtyard)"], ["concentric", "Concentric (two rings of walls)"], ["wards", "Two wards (a cross wall)"]] },
        { type: "select", key: "castleTowers", label: "Castle towers", options: [["random", "Picked from the seed"], ["round", "Round"], ["square", "Square"], ["mixed", "Round corners, square gate towers"], ["octagon", "Eight-sided"]] },
        { type: "check", key: "portcullis", label: "Gatehouse: arched gate, portcullis and murder holes", help: "The gate's doorways get a stepped arch; the outer one a portcullis of bars, half raised; and with a floor above the gate passage, murder holes (bars) in its ceiling" },
        { type: "check", key: "moat", label: "Moat round the castle", help: "A ditch 3 deep all round the castle, inside the plot's edge. The schematic goes 3 blocks below the ground, with earth under the rest of the plot." },
        { type: "check", key: "moatWater", id: "moatWaterL", label: "Fill the moat with water", help: "Fill the moat with water, 2 deep, one block below the kerb. It is held in on every side by its banks, so nothing spills when the schematic is pasted." },
        { type: "more", label: "All castle options", win: "castleWin", sub: "Tower roofs, flanking towers, barbican, drawbridge" }
      ] },
      { label: "Pavilions", id: "pavF", ctx: true, items: [
        { type: "range", key: "hall", id: "hallF", label: "Hallway length between pavilions", slider: [1, 24], min: 1, max: 40 },
        { type: "check", key: "skybridge", id: "skybridgeF", label: "Glass skybridges: hallways with glass walls and roof" },
        { type: "check", key: "floatBridges", id: "floatBridgesF", label: "Floating bridges: hallways on upper floors only; each pavilion gets its own door and stairs" }
      ] },
      { label: "Round rooms and turrets", id: "roundG", ctx: true, items: [
        { type: "select", key: "roundRoof", id: "roundRoofF", label: "Roof of circular rooms", options: [["dome", "Dome, with a glass oculus"], ["spire", "Wizard tower spire"], ["flat", "Flat"]] },
        { type: "hint", id: "roundHint", for: "roundRoof", fold: true, text: "A circular room is the largest circle that fits its space; longer rooms get straight sides and round ends. In a mix, about half the rooms and the core are circular. Domes go on circular rooms with nothing built above them; the others keep a flat roof. Floors above the ground can set their own room shape under Floors; over circular rooms, rooms stay the shape the walls below leave them." },
        { type: "check", key: "hangTurrets", id: "hangTurretsF", label: "Hanging turrets on upper floors", help: "On the top floor, or the top two floors, a smaller round turret juts out from the main tower, held up by a pointed corbel instead of pillars" }
      ] },
      { label: "Paths and doors", items: [
        { type: "select", key: "center", id: "centerF", label: "Centre", options: [["hub", "Core room"], ["courtyard", "Open courtyard"], ["none", "No central hall"]] },
        { type: "range", key: "corridor", label: "Corridor width", labelId: "corridorLbl", slider: [2, 8], min: 2, max: 9 },
        { type: "range", key: "door", label: "Doorway width (rooms and core)", slider: [1, 8], min: 1, max: 9, help: "Doorways into rooms and the core. Where two corridors meet they stay open at full width." },
        { type: "custom", key: "entrances", id: "entrF", label: "Outside entrances" }
      ] },
      { label: "Variation", items: [
        { type: "custom", key: "seed" }
      ] }
    ] },
    { key: "floors", label: "Floors", groups: [
      { label: "Floors", items: [
        { type: "range", key: "floors", label: "Floors", slider: [1, 8], min: 1, max: 8 }
      ] },
      { label: "Below and between", id: "serviceG", items: [
        { type: "check", key: "basement", label: "Service basement under the building" },
        { type: "range", key: "basementH", id: "basementF", label: "Basement height (clear blocks)", slider: [2, 12], min: 2, max: 16 },
        { type: "check", key: "groundFill", id: "groundFillL", label: "Fill around the basement with earth", help: "Dirt below the ground and grass at it, outside the building, so a pasted schematic meets the terrain instead of leaving a pit" },
        { type: "hint", id: "basementHint", for: "basement", fold: true, text: "An open level under the whole building, with pillars under the walls, walkways under the corridors and stairs down from the core or largest room. The main floor is its ceiling." },
        { type: "check", key: "service", id: "serviceC", label: "Service floor between floors for cables and pipes" },
        { type: "range", key: "serviceH", id: "serviceF", label: "Service floor height (clear blocks)", slider: [2, 6], min: 2, max: 6 },
        { type: "hint", id: "serviceHint", for: "service", fold: true, text: "A crawl space between each floor and the next, wherever both are built: walled round its edge, lit on the light grid, a ladder up into it from the floor below, and the stairs pass through it." }
      ] },
      { label: "Ceiling heights", items: [
        { type: "hint", id: "heightsHint", text: "With several floors these set the top floor; the floors below use the lower-floor height." },
        { type: "range", key: "roomH", label: "Room ceiling height (clear blocks)", slider: [3, 30], min: 3, max: 40 },
        { type: "range", key: "hubH", label: "Core / main hall height", slider: [3, 30], min: 3, max: 40 },
        { type: "range", key: "corrH", label: "Corridor height", slider: [3, 30], min: 3, max: 40 },
        { type: "range", key: "doorH", label: "Doorway height", slider: [2, 12], min: 2, max: 20 }
      ] },
      { label: "Upper floors", id: "upperF", items: [
        { type: "range", key: "storeyH", id: "storeyHF", label: "Height of each lower floor (clear blocks)", slider: [3, 16], min: 3, max: 24 },
        { type: "range", key: "atrium", id: "atriumF", label: "Atrium through floors (1 = none)", slider: [1, 8], min: 1, max: 8 },
        { type: "range", key: "overhang", id: "overhangF", label: "Upper floors may overhang by (blocks)", slider: [0, 6], min: 0, max: 6 },
        { type: "select", key: "massing", id: "massingF", label: "Massing", options: [["none", "None (every floor covers the plan below)"], ["stepped", "Stepped terraces (floors step down from the core to the edges)"], ["hero", "Hero tower (a tall core over a low podium)"], ["skyline", "Skyline (big rooms rise high, small rooms stay low)"]], help: "How the building's height is shared out. The core (or the largest room) rises all the floors; the rest rise fewer, so the base reads as several volumes, with roof terraces where a part is lower than its neighbour." },
        { type: "select", key: "stairTowers", id: "stairTowersF", label: "Stair towers", options: [["0", "None (stairs inside the building)"], ["1", "One"], ["2", "Two"], ["4", "Four"]], help: "Stair towers stand out from the outer walls, each with a spiral stair, instead of stairs in the rooms." },
        { type: "hint", id: "stairTowersHint", for: "stairTowers", fold: true, text: "Stair towers (7 \xD7 7 inside) stand out 8 blocks from straight stretches of outer wall, with a spiral stair and a doorway into the building on each floor, so the rooms keep their floor for machines. They rise as high as the wall behind them, and stand outside the footprint, so the schematic is up to 16 wider and longer. With them, floors don't overhang. Cross, ring, spine and campus grid, 2 floors or more." },
        { type: "hint", id: "massingHint", for: "massing", fold: true, text: "Massing shapes the building's height: the core or largest room rises all the floors and steps back near the top, and the rest rise fewer, joined to the core so every floor stays one building. It works with 2 floors or more, on single-building styles (not districts or wizard towers)." },
        { type: "range", key: "pillarSpacing", id: "pillarSpacingF", label: "Pillar spacing under overhangs (blocks)", slider: [4, 16], min: 4, max: 16 },
        { type: "more", label: "Per-floor plans", win: "floorsWin", sub: "Give each floor above the ground its own layout and rooms" }
      ] }
    ] },
    { key: "blocks", label: "Blocks", groups: [
      { label: "Progress and theme", items: [
        { type: "select", key: "progress", label: "My progress", help: "The stage you've reached in the game. Blocks you can't make yet are greyed out and marked, the colour tools leave them out, and Randomize picks themes you can build." },
        { type: "hint", for: "progress", fold: true, text: "Set the stage you've reached, and the planner marks the blocks you can't make yet. Each theme shows the stage its blocks need." },
        { type: "custom", key: "theme" },
        { type: "hint", id: "adaptNote", hidden: true }
      ] },
      { label: "Parts", items: [
        { type: "custom", key: "parts" },
        { type: "hint", text: "Pick a part, then Change block\u2026 to choose another (or double-click the part) from the pack's 12,000+ blocks, by name or by colour. Tick Glowing in the picker to make any full block a light source with the Architect's Glowbrush." },
        { type: "hint", text: "Walls, floors and ceilings can blend from one block to another: pick one and use Add gradient\u2026." }
      ] }
    ] },
    { key: "details", label: "Details", groups: [
      { label: "Floors and walls", items: [
        { type: "select", key: "floorStyle", label: "Room floors", options: [["aisle", "Centre aisle with accent lines"], ["border", "Accent border"], ["tiles", "Framed tiles (lights at the crossings)"], ["checker", "Large checkerboard with border"], ["chess", "Fine checkerboard"], ["bosses", "Framed lights"], ["lattice", "Crossing straps"], ["brackets", "Corner brackets"], ["plaid", "Plaid"], ["dots", "Dotted"], ["stripes", "Stripes"], ["chevron", "Chevrons"], ["bond", "Brick bond"], ["spiral", "Square spiral"], ["star", "Compass star"], ["rosette", "Rosette"], ["banded", "Checker band border"], ["cross", "Cross inlay"], ["medallion", "Woven medallion"], ["rings", "Concentric squares"], ["diamond", "Concentric diamonds"], ["weave", "Basket weave"], ["pads", "Machine pads (squares sized for multiblocks)"], ["plain", "Plain"], ["mixed", "Mixed: a design per room"]] },
        { type: "select", key: "padSize", id: "padSizeF", label: "Machine pad size", options: [["auto", "Auto: suits My progress, smaller where a room is small"], ["3", "3 \xD7 3 (Coke Oven, EBF, Vacuum Freezer)"], ["5", "5 \xD7 5 (Pyrolyse Oven, Industrial Centrifuge)"], ["7", "7 \xD7 7 (Chemical Plant, Molecular Transformer)"], ["9", "9 \xD7 9 (Mega Chemical Reactor, Elemental Duplicator)"], ["11", "11 \xD7 11 (Coolant Tower, Drone Centre)"], ["15", "15 \xD7 15 (Fusion Reactor, Solar Tower)"]], help: "Pads for GregTech multiblocks, each framed by a one-block border for hatches, cables and pipes, with walkways at least 3 wide between them and round the walls. Lights go only in the walkways." },
        { type: "select", key: "corridorEdges", label: "Corridor floor edges", options: [["light", "Light blocks"], ["accent", "Accent colour"], ["none", "Same as floor"]] },
        { type: "select", key: "windows", label: "Exterior windows", options: [["slots", "Slots"], ["tall", "Tall"], ["arrow", "Arrow slits"], ["cross", "Cross slits"], ["none", "None"]] },
        { type: "select", key: "courtyard", label: "Courtyards", options: [["glass", "Glass roof (enclosed)"], ["open", "Open (no roof)"]] },
        { type: "check", key: "courtWindows", label: "Windows facing courtyards" },
        { type: "check", key: "bands", label: "Accent bands near floor and ceiling" }
      ] },
      { label: "Roof and defences", items: [
        { type: "check", key: "parapet", label: "Roof parapet" },
        { type: "select", key: "crenels", label: "Battlements", options: [["auto", "On castles only"], ["plain", "None"], ["1-1", "1 merlon, 1 gap"], ["2-1", "2 merlons, 1 gap"], ["3-2", "3 merlons, 2 gaps"]], help: "Merlons (raised blocks) along the parapet, with gaps (crenels) between them; every third merlon holds a lamp. Battlements replace the 45\xB0 cut on the roof edge." },
        { type: "check", key: "machicolations", label: "Machicolations (overhanging parapet)", help: "The parapet stands one block out from the wall on a row of corbels, so the roof's edge juts out. On a castle, on its towers and gatehouse; on other buildings, all round the outside of the roof, in place of the 45\xB0 roof edge cut." },
        { type: "check", key: "bartizans", label: "Bartizans (corner turrets)", help: "A small turret with a pointed cap, hung on a corbel. On a castle, on each outside corner of a square tower's top; on other buildings, on each square outside corner of the roof." },
        { type: "check", key: "talus", label: "Talus (sloped foot of the outer walls)", help: "A sloped foot one block high along the outside of the outer walls, leaving doorways clear. Not round courtyards or a castle's bailey." },
        { type: "check", key: "grandEntrance", id: "grandEntranceF", label: "Grand entrance (pylons either side of each outside door)", help: "At each doorway in the outside walls, a tall pylon either side, joined by a lintel across the front, with a lamp in each pylon. On a castle, only at the main doors: the keep or great hall, and the gates. Not on other districts." },
        { type: "check", key: "perimeterWall", id: "perimeterWallF", label: "Perimeter wall with a gate", help: "A wall 4 high round the plot's edge, with a lit post every 8 blocks and one gate. Round a building it stands 10 out, with a paved yard inside and a walk from the gate to the main door; round a district the streets run out to it and the gate is where a road meets the edge. The plot grows to make room. Not on castles." },
        { type: "check", key: "bentApproach", id: "bentApproachF", label: "Bent approach (the gate is off to one side)", help: "The gate is set off to one side of the main door, and the walk runs along inside the wall before it turns to the door, so the way in is not a straight line." },
        { type: "check", key: "water", id: "waterF", label: "Water: pools, fountains, canals and footbridges", help: "Still water, 2 deep and flush with the ground, held in on every side and never near the plot's edge: a pool in each plaza (and in a walled yard), with a fountain in a large one; a canal with a footbridge across it on a large lawn, a pond on a smaller one; and a pool filling each courtyard of the ground floor. The schematic goes 2 blocks below the ground." }
      ] },
      { label: "Slopes (ArchitectureCraft)", items: [
        { type: "check", key: "shapes", label: "Use ArchitectureCraft slopes" },
        { type: "check", key: "chamfer", in: "shapesF", label: "Chamfered ceilings along every wall" },
        { type: "check", key: "trim", in: "shapesF", label: "Neon trim strip under the chamfers" },
        { type: "check", key: "bevel", in: "shapesF", label: "Angled room corners" },
        { type: "check", key: "roofSlope", in: "shapesF", label: "Cut outside edges: sloped roof edges and angled outside corners" },
        { type: "hint", for: "shapes", fold: true, text: "Slopes and corner pieces are ArchitectureCraft shapes cut from the Slopes block. The schematic stores the shape and its direction for each block. WorldEdit's //paste keeps them. Stock Schematica's survival printer doesn't, so use a Schematica build that prints ArchitectureCraft shapes, place shaped blocks by hand, or use the commands export." }
      ] }
    ] },
    { key: "light", label: "Lighting", groups: [
      { label: "Light sources", items: [
        { type: "check", key: "noLights", label: "No light sources at all", help: "Places no block that gives light: no light blocks, nothing glowbrushed or glowing, no light poles and no auto-lighting, even where the theme uses them. Light blocks the theme would place become the plain block around them; glowing bars and trim stay as plain blocks. Mobs can spawn in the dark spots." },
        { type: "check", key: "floorLights", label: "Light blocks in the floor grid" },
        { type: "check", key: "ceilingLights", label: "Light blocks in the ceiling grid" },
        { type: "check", key: "wallBars", label: "Vertical light bars on walls" },
        { type: "check", key: "courtLights", label: "Lights in courtyard roofs" },
        { type: "check", key: "parapetLamps", label: "Lamps in roof parapets", help: "A lamp in the roof parapet (or battlements) every light spacing, so the roof and terraces are lit from their edge and no lamp stands where you walk. Needs a roof parapet, battlements or machicolations; where the roof's edge is cut at 45\xB0 there is no parapet to hold them." },
        { type: "check", key: "domeGlow", label: "Glowpainted lights in domes" },
        { type: "check", key: "streetLamps", label: "Light poles in districts (off: lights hidden in the paving)" },
        { type: "check", key: "autoLight", label: "Add floor lights at any dark spots", help: "Glowbrushes a block wherever mobs could spawn: on every floor, outdoor ground, and the roofs and terraces (the tops of parapets and merlons, glass and slopes aside). Outdoor ground and roofs get a grid of lights first, then the darkest spots are filled in." }
      ] },
      { label: "Grid", items: [
        { type: "range", key: "lightSpacing", label: "Light and bar spacing", slider: [3, 9], min: 2, max: 12 }
      ] },
      { label: "Light levels", items: [
        { type: "hint", id: "lightNote" },
        { type: "custom", key: "lightLevels" }
      ] }
    ] },
    { key: "rooms", label: "Rooms", groups: [
      { label: "Rooms", items: [
        { type: "check", key: "perRoom", label: "Each room gets its own accent colour" },
        { type: "custom", key: "roomList" },
        { type: "hint", text: "Left swatch: wall bands and floor lines. Right swatch: wall light bars." }
      ] }
    ] },
    { key: "materials", label: "Materials", groups: [
      { label: "Blocks to gather", items: [
        { type: "custom", key: "materials" },
        { type: "hint", text: `Glowing blocks are ArchitectureCraft "Square (Glow)" shapes: cut the block into a Square on the Architect's Sawbench, then use the Architect's Glowbrush on it. Slopes are cut on the Sawbench too. The schematic stores each one's shape, material and direction. WorldEdit pastes them as they are. Stock Schematica's survival printer matches items without that data, so it may place the wrong shape, colour or direction: use a Schematica build that prints shapes, place them by hand, or use the setblock commands.` }
      ] }
    ] },
    { key: "about", label: "About", groups: [] }
  ];
  var WINDOWS = {
    themeWin: { label: "Themes", panel: "blocks", items: [
      { type: "hint", text: "Each theme sets the block for every part. The tag shows the stage its blocks need; the strip shows its walls, base, pillars, accent, floors, aisles, ceilings and lights." }
    ] },
    castleWin: { label: "Castle options", panel: "plan", items: [
      { type: "hint", text: "The castle's plan, towers, gatehouse and moat are under Plan; the rest are here." },
      { type: "select", key: "towerRoof", label: "Tower roofs", options: [["auto", "Auto (round towers follow the circular rooms' roof)"], ["spire", "Pointed on every tower"], ["battlements", "Battlements on every tower"]], help: "Pointed: a tall pointed roof on every tower, square and eight-sided ones too. Battlements: every tower has a flat top behind battlements. Auto: round towers follow the roof of circular rooms, the others have battlements." },
      { type: "check", key: "flankTowers", label: "Flanking towers along long walls", help: "On a long wall, one tower (two on a very long one) set into it, standing out from its face as far as the corner towers" },
      { type: "check", key: "barbican", label: "Barbican in front of the gate", help: "A walled passage, one floor high, in front of the gate: the way in goes through it, and its roof is reached from the gatehouse" },
      { type: "check", key: "drawbridge", id: "drawbridgeL", label: "Drawbridge over the moat", help: "A lowered drawbridge of boards on beams across the moat, with chains up to the gate's wall. Without it, an earth causeway crosses the moat." },
      { type: "hint", id: "moatHint", text: 'Without "Fill the moat with water" the moat is dug dry: fill it with water yourself once the castle is built (a water bucket along the bed, or source blocks every other block). Its bed is lit so nothing spawns in it before then.' }
    ] },
    floorsWin: { label: "Per-floor plans", panel: "floors", items: [
      { type: "hint", id: "floorsHint", text: "Each floor above the ground can have its own plan, fitted over the floor below. Rooms cut short by the edge grow into the space left, and rooms too small to use join a neighbour. Railed stairs join every floor to the next; outside doors are on the ground floor only. The atrium is an open octagonal well over the core, with a railed, glowing gallery on each floor it passes. Overhangs stand on pillars, spaced evenly along each outer wall, as near the pillar spacing as fits. A pillar gets a wider base and capital only where both fit wholly under the floor above; elsewhere it is a plain 1\xD71 column." }
    ] },
    randPop: { label: "Randomize", items: [
      { type: "check", key: "mirror", id: "mirF", label: "Mirror one axis", help: "Mirror the plan on one axis: left to right on a plot wider than long, front to back on one longer than wide (on a square plot the seed picks; wizard towers always mirror left to right). Works with Cross, Ring, Spine, Campus grid, Wizard towers and the Warehouse, Industrial, Cityscape and Town square districts; Randomize then picks only those." },
      { type: "check", key: "symmetric", id: "symF", label: "Mirror both axes", help: "Mirror the plan on both axes, so the left matches the right and the front the back. Works with Cross, Ring, Spine, Campus grid, Wizard towers and the Warehouse, Industrial, Cityscape and Town square districts; Randomize then picks only those." },
      { type: "check", key: "allowSeams", id: "seamF", label: "Allow slope seams", help: "Randomize normally skips a base where sloped edges don't all line up (a slope stopping short in the air or meeting another at a different angle). Turn this on to keep such bases; the seams are still listed and can be shown in the Layers view." }
    ] }
  };
  var NUMS = ["width", "length", "rooms", "hall", "corridor", "door", "floors", "atrium", "overhang", "pillarSpacing", "storeyH", "serviceH", "roomH", "hubH", "corrH", "doorH", "basementH", "lightSpacing"];
  var SELS = ["style", "roomShape", "roundRoof", "center", "floorStyle", "padSize", "massing", "stairTowers", "castlePlan", "castleTowers", "towerRoof", "corridorEdges", "windows", "courtyard", "crenels"];
  var CHKS = ["basement", "groundFill", "service", "autoLight", "floorLights", "ceilingLights", "wallBars", "bands", "courtWindows", "courtLights", "domeGlow", "hangTurrets", "streetLamps", "parapet", "portcullis", "barbican", "moat", "moatWater", "drawbridge", "flankTowers", "machicolations", "bartizans", "talus", "grandEntrance", "perimeterWall", "bentApproach", "water", "parapetLamps", "perRoom", "shapes", "chamfer", "trim", "bevel", "roofSlope", "skybridge", "floatBridges", "symmetric", "mirror", "oddRooms"];
  var LOCKABLE = [...NUMS, ...SELS, ...CHKS.filter((k) => k !== "autoLight"), "entrances", "seed", "preset"];
  var ownPlans = (S) => Array.from({ length: S.floors - 1 }, (_, k) => floorPlan(S, k + 1)).filter((f) => f.own);
  var anyRoundRooms = (S) => roundShape(S.roomShape) || !!STYLES[S.style]?.round || ownPlans(S).some((f) => roundShape(f.roomShape));
  function oddHintText(S) {
    const ow = oddSize(S.width | 0), ol = oddSize(S.length | 0);
    return ow !== (S.width | 0) || ol !== (S.length | 0) ? `Footprint ${ow} \xD7 ${ol}: an odd footprint, so rooms centred on it come out odd too. Walls move a block where a room needs it; a wall that can't move stays a block thicker.` : "Walls move a block where a room needs it; a wall that can't move stays a block thicker.";
  }
  function formState(S) {
    const district2 = !!STYLES[S.style]?.district, repeat = !!STYLES[S.style]?.repeat, castle = S.style === "castle";
    const multi = S.floors >= 2, h = {};
    h.centerF = !(S.style === "ring" || S.style === "spine");
    h.entrF = district2;
    h.floatBridgesF = S.style !== "pavilion" || !multi;
    h.skybridgeF = h.hallF = !(S.style === "pavilion" || ownPlans(S).some((f) => f.style === "pavilion"));
    h.basementF = h.basementHint = h.groundFillL = !S.basement;
    h.pavF = h.hallF && h.floatBridgesF;
    h.hangTurretsF = S.style !== "tower" || !multi;
    h.castleF = !castle;
    h.grandEntranceF = district2 && !castle;
    h.perimeterWallF = castle;
    h.bentApproachF = castle || district2 || !S.perimeterWall;
    h.drawbridgeL = h.moatWaterL = !S.moat;
    h.moatHint = !S.moat || !!S.moatWater;
    h.storeyHF = h.floorsHint = h.atriumF = h.overhangF = h.heightsHint = !multi;
    if (castle) h.overhangF = h.atriumF = true;
    h.upperF = !multi;
    h.pillarSpacingF = !multi || !S.overhang;
    h.massingF = h.massingHint = !multi || district2 || repeat;
    h.stairTowersF = h.stairTowersHint = !multi || !STAIR_TOWER_STYLES.includes(S.style);
    if (stairTowersOn(S)) h.overhangF = h.pillarSpacingF = true;
    h.padSizeF = S.floorStyle !== "pads" && !Object.values(S.roomOverrides || {}).some((o) => o.floor === "pads");
    h.serviceC = !multi || castle;
    h.serviceF = h.serviceHint = !S.service || !multi || castle;
    h.shapesF = !S.shapes;
    h.roundRoofF = h.roundHint = !anyRoundRooms(S);
    h.oddHint = !S.oddRooms;
    const labels = {
      roomsLbl: district2 ? "Number of buildings (about)" : "Number of rooms (including the core or main hall)",
      corridorLbl: district2 ? "Road width (asphalt is one wider)" : "Corridor width"
    };
    const off = Object.fromEntries(LIGHT_SWITCHES.map((k) => [k, !!S.noLights]));
    const hideOptions = { center: S.style === "ring" ? ["none"] : S.style === "spine" ? ["courtyard"] : [] };
    return { hidden: h, labels, off, max: { atrium: S.floors }, hideOptions, texts: { styleHint: STYLE_HINTS[S.style] || "", oddHint: oddHintText(S) } };
  }
  function form(S, tiers = []) {
    const st = formState(S), locks = S.locks || [];
    const choices = {
      style: Object.entries(STYLES).map(([k, v]) => [k, v.label]),
      progress: [["", "Not set: every block"], ...tiers.map((t) => [t, t])]
    };
    const item = (i) => {
      const o = { ...i, hidden: i.id in st.hidden ? st.hidden[i.id] : i.in ? !!st.hidden[i.in] : !!i.hidden };
      if (i.labelId && st.labels[i.labelId]) o.label = st.labels[i.labelId];
      if (i.type === "hint" && i.id in st.texts) o.text = st.texts[i.id];
      if (i.type === "select") {
        const no = st.hideOptions[i.key] || [];
        o.options = (i.options || choices[i.key] || []).filter(([v]) => !no.includes(v));
        o.value = S[i.key] == null ? "" : String(S[i.key]);
      }
      if (i.type === "range") {
        if (i.key in st.max) {
          o.max = st.max[i.key];
          o.slider = [i.slider[0], st.max[i.key]];
        }
        o.value = S[i.key];
      }
      if (i.type === "check") {
        o.value = !!S[i.key];
        o.off = !!st.off[i.key];
      }
      if (i.key === "entrances") o.value = [...S.entrances || []];
      if (i.key === "seed") o.value = S.seed | 0;
      const lk = lockKey(i);
      if (lk) {
        o.lock = lk;
        o.locked = locks.includes(lk);
      }
      return o;
    };
    const items = (its) => its.map(item);
    const shows = (its) => its.some((i) => !i.hidden && i.type !== "hint" && i.type !== "more");
    return {
      panels: PANELS.map((p) => ({ ...p, locks: lockState(sectionLocks(p.key), locks), groups: p.groups.map((g) => {
        const its = items(g.items);
        return { ...g, hidden: !!st.hidden[g.id] || !shows(its), items: its };
      }) })),
      windows: Object.fromEntries(Object.entries(WINDOWS).map(([k, w]) => [k, { ...w, items: items(w.items) }]))
    };
  }
  function setSetting(S, key, value) {
    const i = itemOf(key);
    if (key === "entrances") S.entrances = ["N", "S", "W", "E"].filter((d) => value.includes(d));
    else if (key === "seed") S.seed = Math.max(1, +value | 0);
    else if (i && i.type === "range") {
      const x = Math.round(+value);
      if (!Number.isFinite(x)) return false;
      S[key] = Math.max(i.min, Math.min(formState(S).max[key] ?? i.max, x));
    } else if (i && i.type === "select") {
      S[key] = String(value);
      if (key === "style" && S.style === "tower" && S.roundRoof === "dome") S.roundRoof = "spire";
    } else if (i && i.type === "check") {
      S[key] = !!value;
      if (S[key] && (key === "symmetric" || key === "mirror")) S[key === "symmetric" ? "mirror" : "symmetric"] = false;
    } else return false;
    return true;
  }
  function toggleLocks(S, keys) {
    const locks = S.locks || [];
    const all = keys.every((k) => locks.includes(k));
    S.locks = (all ? locks.filter((k) => !keys.includes(k)) : [.../* @__PURE__ */ new Set([...locks, ...keys])]).filter((k) => LOCKABLE.includes(k));
  }
  var sectionLocks = (panel) => [
    ...PANELS.find((p) => p.key === panel).groups.flatMap((g) => g.items),
    ...Object.values(WINDOWS).filter((w) => w.panel === panel).flatMap((w) => w.items)
  ].map(lockKey).filter(Boolean);
  var lockKey = (i) => i.type === "custom" ? i.key === "theme" ? "preset" : LOCKABLE.includes(i.key) ? i.key : null : LOCKABLE.includes(i.key) ? i.key : null;
  var itemOf = (key) => [...PANELS.flatMap((p) => p.groups.flatMap((g) => g.items)), ...Object.values(WINDOWS).flatMap((w) => w.items)].find((i) => i.key === key && i.type !== "custom");
  var lockState = (keys, locks) => {
    const n = keys.filter((k) => locks.includes(k)).length;
    return !keys.length ? "none" : n === keys.length ? "all" : n ? "some" : "off";
  };

  // ../../docs/js/parts.js
  var THEME_STRIP = ["wall", "base", "pillar", "accent", "floor", "aisle", "ceiling", "light"];
  var PART_GROUPS = [
    ["Walls", ["wall", "base", "pillar", "skirting", "accent", "frame"]],
    ["Floors and ceilings", ["floor", "aisle", "ceiling", "spire"]],
    ["Lights and glass", ["light", "bar", "trim", "window", "glass"]],
    ["Stairs and basement", ["stairs", "rail", "subFloor", "subWall"]],
    ["Slopes and supports", ["slope", "support", "supportCap"]],
    ["Outdoors", ["road", "roadLine", "sidewalk", "yard", "green", "path", "plaza", "lampPost", "streetLight"]],
    ["Castle", ["portcullis", "bridgeDeck", "bridgeFrame", "chain"]]
  ];
  var ROLE = Object.fromEntries(ROLES.map((r) => [r.key, r]));
  function roleShown(S, r) {
    if (r.sub && !S.basement) return false;
    if (r.stairs && !S.basement && S.floors < 2) return false;
    if (r.shapes && !S.shapes) return false;
    if (r.overhang && (S.floors < 2 || !S.overhang)) return false;
    if (r.ground && !STYLES[S.style]?.district && !(S.perimeterWall && !STYLES[S.style]?.castle && ["yard", "sidewalk"].includes(r.key))) return false;
    if (r.spire && S.roundRoof !== "spire" && !S.bartizans && !(S.style === "castle" && S.towerRoof === "spire")) return false;
    if (r.castle && !(S.style === "castle" && S[r.castle] && (r.castle !== "drawbridge" || S.moat))) return false;
    return true;
  }
  function partGroups(S) {
    const grouped = new Set(PART_GROUPS.flatMap(([, ks]) => ks));
    const groups = [...PART_GROUPS, ["Other", ROLES.map((x) => x.key).filter((k) => !grouped.has(k))]];
    return groups.map(([name, keys]) => [name, keys.map((k) => ROLE[k]).filter((x) => x && roleShown(S, x))]).filter(([, rs]) => rs.length);
  }
  function useTheme(S, name, cat2) {
    const p = presets(cat2)[name];
    if (!p) return false;
    S.preset = name;
    S.paletteFrom = null;
    S.palette = p;
    return true;
  }
  function setPart(S, key, ref) {
    if (!ROLE[key] || !ref || !ref.id) return false;
    S.palette[key] = ref;
    S.preset = null;
    return true;
  }
  var acId = (p) => p.glow ? "ArchitectureCraft:shapeSE" : p.shape != null ? "ArchitectureCraft:shape" : p.id;
  var howTo = (p) => p.shape != null ? `${p.label.replace(/^.*\((.*)\)$/, "$1")} shapes cut from ${p.id}:${p.meta} on the Architect's Sawbench${p.glow ? ", then glowbrushed" : ""}` : p.glow ? `Square (Glow) shapes cut from ${p.id}:${p.meta} on the Architect's Sawbench, then glowbrushed` : "";
  var sawTier = (cat2) => cat2.byKey.get(blockKey("ArchitectureCraft:sawbench", 0))?.tier ?? 2;
  var needTier = (cat2, p) => Math.max(p.tier ?? 0, p.shape != null || p.glow ? sawTier(cat2) : 0);
  function gradientShown(S, p) {
    const round = anyRoundRooms(S);
    if (p.key === "towerWall") return round;
    if (p.key === "dome") return round && S.roundRoof === "dome";
    if (p.key === "spire") return round && S.roundRoof === "spire";
    return true;
  }
  function aboveTier(S, cat2) {
    const p = progressIndex(S, cat2);
    if (p < 0) return [];
    const info = (r) => blockInfo(cat2, r), out = [];
    for (const r of ROLES) {
      if (!roleShown(S, r)) continue;
      const i = info(S.palette[r.key]);
      if (i && i.tier > p) out.push({ where: r.label, row: i });
    }
    for (const g of GRADIENT_PARTS) {
      const gr = S.gradients[g.key];
      if (!gr || !gradientShown(S, g)) continue;
      for (const st of gr.steps || []) {
        const i = info(st);
        if (i && i.tier > p) out.push({ where: `${g.label} gradient`, row: i });
      }
    }
    for (const [room, ov] of Object.entries(S.roomOverrides || {}))
      for (const k of ["accent", "bar"]) {
        const i = ov[k] && info(ov[k]);
        if (i && i.tier > p) out.push({ where: room, row: i });
      }
    return out;
  }
  function adaptTheme(S, cat2) {
    setProgress(progressIndex(S, cat2));
    const swaps = adaptToTier(S, cat2);
    if (S.preset) {
      S.paletteFrom = `${S.preset} for ${S.progress}`;
      S.preset = null;
    }
    return { swaps, note: adaptNote(swaps, cat2) };
  }
  function adaptNote(swaps, cat2) {
    const tn = (i) => cat2.tiers[i] || "?";
    const done = swaps.filter((w) => w.to), none = swaps.filter((w) => !w.to);
    return (done.length ? `Swapped ${done.map((w) => `${w.from.label} (${tn(w.from.tier)}) for ${w.to.label} (${tn(w.to.tier)})`).join("; ")}.` : "") + (none.length ? ` Nothing you can make yet stands in for ${none.map((w) => w.from.label).join(", ")}.` : "") + " Undo goes back.";
  }
  function materials(m) {
    const rows = /* @__PURE__ */ new Map();
    m.pal.forEach((p, i) => {
      if (!p || !m.counts[i]) return;
      const k = `${p.id}|${p.meta}|${p.glow}|${p.shape ?? ""}`;
      if (rows.has(k)) rows.get(k)[1] += m.counts[i];
      else rows.set(k, [p, m.counts[i]]);
    });
    return [...rows.values()].sort((a, b) => b[1] - a[1]);
  }
  function materialRows(m, S, cat2) {
    const prog = progressIndex(S, cat2), rows = materials(m);
    return {
      total: rows.reduce((a, [, n]) => a + n, 0),
      stacks: Math.ceil(rows.reduce((a, [, n]) => a + n / 64, 0)),
      rows: rows.map(([p, n]) => {
        const t = needTier(cat2, p);
        return {
          label: p.label,
          id: p.id,
          meta: p.meta | 0,
          glow: !!p.glow,
          shape: p.shape ?? null,
          item: acId(p),
          color: p.color,
          count: n,
          stacks: +(n / 64).toFixed(1),
          tier: t,
          tierName: cat2.tiers[t] || "?",
          above: prog >= 0 && t > prog,
          note: howTo(p)
        };
      })
    };
  }
  function shown(cat2, ref, prog) {
    const i = blockInfo(cat2, ref);
    if (!i) return null;
    return {
      id: i.id,
      meta: i.meta | 0,
      glow: !!i.glow,
      label: i.label,
      color: i.color,
      tier: i.tier | 0,
      tierName: cat2.tiers[i.tier | 0] || "?",
      above: prog >= 0 && (i.tier | 0) > prog
    };
  }
  function blocksForm(S, cat2) {
    const prog = progressIndex(S, cat2), all = presets(cat2);
    const tierOf = (name) => presetTier(cat2, name);
    return {
      theme: S.preset || (S.paletteFrom ? `${S.paletteFrom}, new palette` : "Custom blocks"),
      preset: S.preset || null,
      tier: S.preset ? cat2.tiers[tierOf(S.preset)] || "?" : "",
      strip: THEME_STRIP.map((k) => shown(cat2, S.palette[k], prog)),
      themes: Object.keys(all).map((name) => ({
        name,
        tier: tierOf(name),
        tierName: cat2.tiers[tierOf(name)] || "?",
        above: prog >= 0 && tierOf(name) > prog,
        chosen: name === S.preset,
        strip: THEME_STRIP.map((k) => shown(cat2, all[name][k], prog))
      })),
      adapt: ((above) => above.length ? {
        blocks: new Set(above.map((a) => `${a.row.id}:${a.row.meta}`)).size,
        labels: [...new Set(above.map((a) => `${a.row.label} (${cat2.tiers[a.row.tier] || "?"})`))]
      } : null)(aboveTier(S, cat2)),
      groups: partGroups(S).map(([label, rs]) => ({ label, parts: rs.map((r) => ({
        key: r.key,
        label: r.label,
        hint: r.hint,
        block: shown(cat2, S.palette[r.key], prog),
        none: r.spire ? "Each room's accent colour" : "\u2014"
      })) }))
    };
  }
  var finderFilters = () => ({ ...Object.fromEntries(FILTERS.map((f) => [f.key, false])), known: true, tier: true });
  var closeness = (d) => d < 0.02 ? "same colour" : d < 0.045 ? "very close" : d < 0.08 ? "close" : d < 0.14 ? "near" : "far";
  function blockTags(cat2, r, d) {
    const tn = (i) => cat2.tiers[i] || "?", out = [];
    if (d != null) out.push([closeness(d), "m"]);
    out.push(canMake(r) ? [tn(r.tier), "t"] : [`needs ${tn(r.tier)}`, "t above"]);
    if (r.light) out.push([`light ${r.light}`, "l"]);
    if (r.flags & 1) out.push(["glass", ""]);
    if (r.flags & 8) out.push(["looks lit, no light", ""]);
    if (r.flags & 4) out.push(["not a full block", ""]);
    if (r.flags & 2) out.push(["colour approx.", ""]);
    if (r.flags & 16) out.push(["tile entity", ""]);
    if (r.flags & 32) out.push(["sides differ", ""]);
    return out;
  }
  function pickList(S, cat2, { mode = "name", q = "", group = -1, hex = "15808f", on = finderFilters(), limit = 200 } = {}) {
    setProgress(progressIndex(S, cat2));
    let res, count;
    if (mode === "colour") {
      const rows = group < 0 ? cat2.rows : cat2.rows.filter((r) => r.group === group);
      res = nearest(hex, rows, limit + 1, on);
      count = `nearest to #${hex}`;
    } else {
      const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      res = cat2.rows.filter((r) => (group < 0 || r.group === group) && words.every((w) => r.q.includes(w))).map((row) => ({ row }));
      count = `${res.length.toLocaleString()} blocks`;
    }
    return { shown: res.slice(0, limit), total: res.length, count };
  }
  function pickForm(S, cat2, opts = {}) {
    const { shown: shown2, total, count } = pickList(S, cat2, opts), tn = (i) => cat2.tiers[i] || "?";
    return {
      count,
      total,
      more: Math.max(0, total - (opts.limit ?? 200)),
      groups: cat2.groups,
      on: opts.on || finderFilters(),
      filters: FILTERS.filter((f) => f.key !== "tier" || progressIndex(S, cat2) >= 0).map((f) => ({ key: f.key, label: f.label, hint: f.hint })),
      rows: shown2.map(({ row: r, d }) => ({
        id: r.id,
        meta: r.meta,
        label: r.label,
        color: r.color,
        light: r.light | 0,
        glass: !!(r.flags & 1),
        tier: r.tier,
        can: canMake(r),
        title: `${tn(r.tier)}${r.via ? `: ${r.via}` : ""}${canMake(r) ? "" : ` (past your progress, ${S.progress})`}`,
        tags: blockTags(cat2, r, d)
      }))
    };
  }

  // entry.mjs
  var CAT = null;
  var cat = () => {
    if (!CAT) throw new Error("PlannerCore.init(blocks.json) first");
    return CAT;
  };
  var parse = (text) => text == null || text === "" ? {} : JSON.parse(text);
  function lcg(seed) {
    let s = seed >>> 0;
    return () => (s = Math.imul(s, 1103515245) + 12345 >>> 0) / 4294967296;
  }
  var version = "1.14.1";
  function init(blocksJsonText) {
    CAT = catalogFrom(JSON.parse(blocksJsonText));
    return CAT.rows.length;
  }
  var themes2 = () => Object.keys(presets(cat()));
  var defaults = () => JSON.stringify(adoptSettings(DEFAULT(), cat()));
  var adopt = (settingsJson) => JSON.stringify(adoptSettings(parse(settingsJson), cat()));
  function set(settingsJson, key, valueJson) {
    const S = parse(settingsJson);
    return setSetting(S, key, JSON.parse(valueJson)) ? JSON.stringify(S) : null;
  }
  function lock(settingsJson, keysJson) {
    const S = parse(settingsJson);
    toggleLocks(S, JSON.parse(keysJson));
    return JSON.stringify(S);
  }
  var form2 = (settingsJson) => JSON.stringify(form(adoptSettings(parse(settingsJson), cat()), cat().tiers));
  var blocks = (settingsJson) => JSON.stringify(blocksForm(adoptSettings(parse(settingsJson), cat()), cat()));
  function useTheme2(settingsJson, name) {
    const S = adoptSettings(parse(settingsJson), cat());
    return useTheme(S, name, cat()) ? JSON.stringify(S) : null;
  }
  function setPart2(settingsJson, key, refJson) {
    const S = adoptSettings(parse(settingsJson), cat());
    return setPart(S, key, JSON.parse(refJson)) ? JSON.stringify(S) : null;
  }
  function pick2(settingsJson, optsJson) {
    const S = adoptSettings(parse(settingsJson), cat());
    return JSON.stringify(pickForm(S, cat(), parse(optsJson)));
  }
  function adapt(settingsJson) {
    const S = adoptSettings(parse(settingsJson), cat());
    const { note } = adaptTheme(S, cat());
    return { settings: JSON.stringify(S), note };
  }
  function randomize(settingsJson, seed) {
    const g = randomBase(adoptSettings(parse(settingsJson), cat()), cat(), lcg(seed));
    return { settings: g.S ? JSON.stringify(g.S) : null, tried: g.tried, problems: g.S ? [] : g.last };
  }
  function generate2(settingsJson) {
    const S = adoptSettings(parse(settingsJson), cat());
    const r = compute(S, cat());
    const model = turnModel(r.model, S.facing & 3);
    const nbt = schematicNBT(model);
    return {
      nbt,
      width: model.W,
      height: model.H,
      length: model.L,
      floorY: model.floorY | 0,
      facing: S.facing & 3,
      warnings: [...r.model.warnings || []],
      materials: JSON.stringify(materialRows(r.model, S, cat())),
      problems: problems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights })
    };
  }
  return __toCommonJS(entry_exports);
})();
