// GTNH Base Planner 1.36.1 core (c30495b830ce). MIT licence. Built from docs/js by tools/core-bundle.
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
    applyGradient: () => applyGradient2,
    applyPalette: () => applyPalette2,
    blocks: () => blocks,
    defaults: () => defaults,
    form: () => form2,
    generate: () => generate2,
    gradient: () => gradient2,
    init: () => init,
    keys: () => keys,
    lock: () => lock,
    palette: () => palette,
    pick: () => pick2,
    randomize: () => randomize,
    removeGradient: () => removeGradient2,
    room: () => room,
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
  function wallModel(g, ax, fixed, changed) {
    KEEP_CLEAR = KEEP_CLEAR || /* @__PURE__ */ new Set([GROUND.ROAD, GROUND.LINE, GROUND.WALK, GROUND.PATH, GROUND.PLAZA, GROUND.MOAT]);
    const { W: W2, L, type, sid, spaces, mask, sym, ground } = g;
    const U = ax === "x" ? W2 : L, V = ax === "x" ? L : W2;
    const I2 = (u, v) => ax === "x" ? u + v * W2 : v + u * W2;
    const inb = (u, v) => u >= 0 && v >= 0 && u < U && v < V;
    const fl = (u, v) => inb(u, v) && type[I2(u, v)] === FLOOR ? sid[I2(u, v)] : -1;
    const room2 = (s) => spaces[s].kind !== "corridor";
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
      const p = par[i], r = find(p);
      sg[i] *= sg[p];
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
      if (g.pin && g.pin.has(sgm.s)) hold.push(i);
    }
    for (let i = 0; i < segs.length; i++) {
      const sgm = segs[i];
      if (sgm.side !== 1 || room2(sgm.s)) continue;
      for (let v = sgm.v0; v <= sgm.v1; v++) {
        let uL = sgm.u;
        while (fl(uL - 1, v) === sgm.s) uL--;
        let a = v, b = v;
        while (fl(sgm.u, a - 1) === sgm.s) a--;
        while (fl(sgm.u, b + 1) === sgm.s) b++;
        if (sgm.u - uL + 1 <= Math.min(PASSAGE, b - a + 1)) {
          const p = seg(0, uL, v);
          if (p >= 0) unite(i, p, 1);
        }
      }
    }
    const ext = /* @__PURE__ */ new Map();
    for (let i = 0; i < segs.length; i++) {
      const sgm = segs[i];
      if (!room2(sgm.s)) continue;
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
    const N = W2 * L, linked = touching(), keep = new Set((g.links || []).map((lk) => key(lk.a, lk.b)).filter((k) => linked.has(k))), parts = pieces();
    const bb = /* @__PURE__ */ new Map();
    const grow = (s, i) => {
      const x = i % W2, z = i / W2 | 0, b = bb.get(s);
      if (!b) bb.set(s, { x0: x, x1: x, z0: z, z1: z });
      else {
        if (x < b.x0) b.x0 = x;
        if (x > b.x1) b.x1 = x;
        if (z < b.z0) b.z0 = z;
        if (z > b.z1) b.z1 = z;
      }
    };
    for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) grow(sid[i], i);
    const near = (s, m) => {
      const b = bb.get(s);
      return b ? { x0: Math.max(0, b.x0 - m), x1: Math.min(W2 - 1, b.x1 + m), z0: Math.max(0, b.z0 - m), z1: Math.min(L - 1, b.z1 + m) } : null;
    };
    const members = /* @__PURE__ */ new Map();
    for (let i = 0; i < segs.length; i++) {
      const r = find(i);
      if (!members.has(r)) members.set(r, []);
      members.get(r).push(i);
    }
    let lastMoved = /* @__PURE__ */ new Set();
    const boxOf = (s) => {
      const r = near(s, 1);
      if (!r) return null;
      let o = null;
      for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) {
        const i = x + z * W2;
        if (type[i] !== FLOOR || sid[i] !== s) continue;
        if (!o) o = { x0: x, x1: x, z0: z, z1: z };
        else {
          if (x < o.x0) o.x0 = x;
          if (x > o.x1) o.x1 = x;
          if (z < o.z0) o.z0 = z;
          if (z > o.z1) o.z1 = z;
        }
      }
      if (o) {
        o.w = o.x1 - o.x0 + 1;
        o.l = o.z1 - o.z0 + 1;
      }
      return o;
    };
    return { segs, find, sg, held, ext, members, tryMove, room: room2, moved: () => lastMoved, boxOf };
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
      for (const [u, v, s] of [...del, ...add]) if (room2(s) && !usableBefore.has(s)) usableBefore.set(s, isUsable(s));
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
      const moved = new Set([...add, ...del].map((c) => c[2]));
      if (keep.size) {
        const t = /* @__PURE__ */ new Set();
        for (const s of moved) {
          const r = near(s, 2);
          if (r) touching(r, t);
        }
        for (const k of keep) {
          const a = Math.floor(k / 65536), b = k % 65536;
          if ((moved.has(a) || moved.has(b)) && !t.has(k)) return undo();
        }
      }
      if ([...moved].some((s) => !room2(s)) && pieces() > parts) return undo();
      for (const [u, v, s] of add) grow(s, I2(u, v));
      lastMoved = moved;
      for (const [, , s] of [...add, ...del]) changed.add(s);
      return true;
    }
    function touching(r = null, t = /* @__PURE__ */ new Set()) {
      const z0 = r ? Math.max(1, r.z0) : 1, z1 = r ? Math.min(L - 2, r.z1) : L - 2, x0 = r ? Math.max(1, r.x0) : 1, x1 = r ? Math.min(W2 - 2, r.x1) : W2 - 2;
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const i = x + z * W2;
        if (type[i] === FLOOR) continue;
        for (const [p, q] of [[i - 1, i + 1], [i - W2, i + W2]]) if (type[p] === FLOOR && type[q] === FLOOR && sid[p] >= 0 && sid[q] >= 0 && sid[p] !== sid[q]) t.add(key(sid[p], sid[q]));
      }
      return t;
    }
    function key(a, b) {
      return a < b ? a * 65536 + b : b * 65536 + a;
    }
    function pieces() {
      const seen = new Uint8Array(N), q = [];
      let n = 0;
      for (let i = 0; i < N; i++) {
        if (seen[i] || type[i] !== FLOOR || sid[i] < 0 || room2(sid[i])) continue;
        n++;
        seen[i] = 1;
        q.length = 0;
        q.push(i);
        while (q.length) {
          const c = q.pop(), x = c % W2;
          for (const j of [x > 0 ? c - 1 : -1, x < W2 - 1 ? c + 1 : -1, c - W2, c + W2]) {
            if (j < 0 || j >= N || seen[j] || type[j] !== FLOOR || sid[j] !== sid[c]) continue;
            seen[j] = 1;
            q.push(j);
          }
        }
      }
      return n;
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
      const r = near(s, 1) || { x0: 0, x1: W2 - 1, z0: 0, z1: L - 1 };
      for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) {
        const i = x + z * W2;
        if (type[i] === FLOOR && sid[i] === s) {
          x0 = Math.min(x0, x);
          z0 = Math.min(z0, z);
          x1 = Math.max(x1, x);
          z1 = Math.max(z1, z);
          area++;
        }
      }
      return area > 0 && usable({ W: W2, L, type, sid }, { id: s, area, box: { x0, z0, x1, z1 } });
    }
  }
  function pass(g, ax, fixed, changed) {
    const { segs, find, sg, held, ext, members, tryMove } = wallModel(g, ax, fixed, changed);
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
  }

  // ../../docs/js/roomsize.js
  function sizeRooms(g, want) {
    const { W: W2, L, type, sid, spaces } = g, N = W2 * L;
    const changed = /* @__PURE__ */ new Set();
    const floor0 = Uint8Array.from(type, (t) => t === FLOOR ? 1 : 0), wall0 = Uint8Array.from(type, (t) => t === WALL ? 1 : 0);
    const sized = [...want].filter(([id, w]) => spaces[id] && spaces[id].kind !== "corridor" && (w.w > 0 || w.l > 0));
    if (!sized.length) return { changed, short: [], walls: [] };
    const mid0 = boxes();
    for (let round = 0; round < 4; round++) {
      let any = false;
      for (const ax of ["x", "z"]) {
        const key = ax === "x" ? "w" : "l";
        if (!sized.some(([, w]) => w[key] > 0)) continue;
        for (let it = 0; it < 4 * (ax === "x" ? W2 : L); it++) {
          if (!step(ax, key)) break;
          any = true;
        }
      }
      if (!any) break;
    }
    for (const s of spaces) s.area = 0;
    for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) spaces[sid[i]].area++;
    const walls = [];
    if (g.mask) {
      const near = (i) => {
        const x = i % W2, z = i / W2 | 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Z = z + dz;
          if (X >= 0 && Z >= 0 && X < W2 && Z < L && floor0[X + Z * W2]) return true;
        }
        return false;
      };
      for (let i = 0; i < N; i++) if (type[i] !== FLOOR && type[i] !== VOID && (floor0[i] || near(i))) {
        type[i] = WALL;
        sid[i] = -1;
      }
      for (let i = 0; i < N; i++) if (type[i] === WALL && !wall0[i]) walls.push(i);
    }
    const box = boxes();
    const short = sized.map(([id, w]) => ({ id, w: box.get(id)?.w || 0, l: box.get(id)?.l || 0, want: w })).filter((r) => r.want.w > 0 && r.w !== r.want.w || r.want.l > 0 && r.l !== r.want.l);
    return { changed, short, walls };
    function boxes() {
      const b = /* @__PURE__ */ new Map();
      for (let i = 0; i < N; i++) {
        if (type[i] !== FLOOR || sid[i] < 0) continue;
        const x = i % W2, z = i / W2 | 0, r = b.get(sid[i]);
        if (!r) b.set(sid[i], { x0: x, x1: x, z0: z, z1: z });
        else {
          if (x < r.x0) r.x0 = x;
          if (x > r.x1) r.x1 = x;
          if (z < r.z0) r.z0 = z;
          if (z > r.z1) r.z1 = z;
        }
      }
      for (const r of b.values()) {
        r.w = r.x1 - r.x0 + 1;
        r.l = r.z1 - r.z0 + 1;
      }
      return b;
    }
    function score(before, b = boxes()) {
      let err = 0;
      for (const [id, w] of sized) {
        const r = b.get(id);
        if (!r) {
          err += 1e6;
          continue;
        }
        if (w.w > 0) err += Math.abs(r.w - w.w);
        if (w.l > 0) err += Math.abs(r.l - w.l);
      }
      let least = Infinity;
      if (before) for (const [id, r] of b) {
        const a = before.get(id);
        if (a && r.w * r.l < a.w * a.l) least = Math.min(least, r.w * r.l);
      }
      return { err, least, b };
    }
    function step(ax, key) {
      const m = wallModel(g, ax, /* @__PURE__ */ new Set(), changed);
      const now = score(null);
      const todo = sized.filter(([id, w]) => w[key] > 0 && now.b.get(id) && now.b.get(id)[key] !== w[key]).sort((a, b) => Math.abs(now.b.get(b[0])[key] - b[1][key]) - Math.abs(now.b.get(a[0])[key] - a[1][key]));
      for (const [id, w] of todo) {
        const e = m.ext.get(id);
        if (!e || !e.hi.length || !e.lo.length) continue;
        const grow = now.b.get(id)[key] < w[key] ? 1 : -1;
        const tries = [[m.find(e.hi[0]), grow * m.sg[e.hi[0]]], [m.find(e.lo[0]), -grow * m.sg[e.lo[0]]]];
        let best = null;
        const keep = [type.slice(), sid.slice()], seen = /* @__PURE__ */ new Set();
        for (const [r, d] of tries) {
          if (m.held.has(r) || seen.has(r)) continue;
          seen.add(r);
          const was = new Set(changed);
          if (m.tryMove(m.members.get(r), d)) {
            const b2 = new Map(now.b);
            for (const q of m.moved()) {
              const o2 = m.boxOf(q);
              if (o2) b2.set(q, o2);
              else b2.delete(q);
            }
            const s = score(now.b, b2);
            const o = b2.get(id), c = mid0.get(id), drift = o && c ? Math.abs(ax === "x" ? o.x0 + o.x1 - c.x0 - c.x1 : o.z0 + o.z1 - c.z0 - c.z1) : 0;
            if (s.err < now.err && (!best || s.err < best.err || s.err === best.err && (s.least > best.least || s.least === best.least && drift < best.drift))) best = { r, d, err: s.err, least: s.least, drift };
            type.set(keep[0]);
            sid.set(keep[1]);
          }
          changed.clear();
          for (const c of was) changed.add(c);
        }
        if (best && m.tryMove(m.members.get(best.r), best.d)) return true;
      }
      return false;
    }
  }
  function stretchRooms(g, want, max = MAX_PLOT, extra = []) {
    let { W: W2, L, type, sid, ground } = g;
    const { spaces } = g, sym = g.sym || [];
    const W0 = W2, L0 = L;
    const sized = new Set([...want].filter(([id, w]) => spaces[id] && (w.w > 0 || w.l > 0)).map(([id]) => id));
    const todo = extra.map((e) => ({ ...e }));
    let shift = null;
    for (let q = 0; q < todo.length; q++) {
      const e = todo[q];
      let elo = e.lo, ehi = e.hi;
      if (e.ids) {
        const box = boxesOf(W2, L, type, sid), bs = e.ids.map((id) => box.get(id)).filter(Boolean);
        if (!bs.length) continue;
        elo = Math.min(...bs.map((b) => e.ax === "x" ? b.x0 : b.z0));
        ehi = Math.max(...bs.map((b) => e.ax === "x" ? b.x1 : b.z1));
      }
      const n = e.ax === "x" ? W2 : L, lo = Math.max(1, elo), hi = Math.min(n - 2, ehi);
      if (hi < lo || !(e.k > 0)) continue;
      const line = pick3(e.ax, -1, e.ax === "x" ? { x0: lo, x1: hi } : { z0: lo, z1: hi }, e.k);
      shift = (ax, p, k) => {
        for (const f of todo.slice(q + 1)) if (f.ax === ax && !f.ids) {
          if (p <= f.lo) {
            f.lo += k;
            f.hi += k;
          } else if (p <= f.hi) f.hi += k;
        }
      };
      if (line) insert(e.ax, line);
      shift = null;
    }
    for (let pass2 = 0; pass2 < 4 * sized.size; pass2++) {
      const box = boxesOf(W2, L, type, sid);
      let did = false;
      for (const ax of ["x", "z"]) {
        const key = ax === "x" ? "w" : "l";
        for (const [id, w] of want) {
          const b = box.get(id);
          if (!b || !(w[key] > b[key])) continue;
          const line = pick3(ax, id, b, w[key] - b[key]);
          if (line && insert(ax, line)) {
            did = true;
            break;
          }
        }
        if (did) break;
      }
      if (!did) break;
    }
    return W2 === W0 && L === L0 ? null : { W: W2, L, type, sid, ground, gw: W2 - W0, gl: L - L0 };
    function pick3(ax, id, b, k) {
      const n = ax === "x" ? W2 : L, m = ax === "x" ? L : W2, mir = sym.includes(ax);
      const lo = ax === "x" ? b.x0 : b.z0, hi = ax === "x" ? b.x1 : b.z1;
      const cell = (c, t) => ax === "x" ? c + t * W2 : t + c * W2;
      const ctr = n - 1 >> 1;
      if (mir && lo <= ctr && hi >= n - 1 - ctr) {
        if (k >= 2) {
          const two = best(lo, ctr - 1);
          if (two) return { ...two, k: k >> 1 };
        }
        if (ok(ctr) !== false) return { at: ctr, mid: true, k };
        return k % 2 && ok(ctr, true) !== false ? { at: ctr, mid: true, k: 1 } : null;
      }
      const one = best(lo, hi);
      return one && { ...one, k };
      function best(c0, c1) {
        let top = null;
        for (let c = c0; c <= c1; c++) {
          if (mir && (c === ctr || c === n - 1 - ctr)) continue;
          const cost = ok(c);
          if (cost === false) continue;
          const v = cost * 1e3 + Math.abs(c - (lo + hi) / 2);
          if (!top || v < top.cost) top = { at: c, mid: false, cost: v };
        }
        return top;
      }
      function ok(c, wide = false) {
        if (c < 1 || c > n - 2) return false;
        const other = /* @__PURE__ */ new Set();
        for (let t = 0; t < m; t++) {
          const i = cell(c, t), f = type[i] === FLOOR;
          if (type[i] === VOID) return false;
          if (!f) {
            const F2 = (d) => c + d >= 0 && c + d < n && type[cell(c + d, t)] === FLOOR;
            if (F2(-1) && F2(1) || F2(-1) && F2(2) || F2(-2) && F2(1)) return false;
            const pv = ground && PAVED[ground[i]];
            if (pv) {
              const P = (cc, tt) => type[cell(cc, tt)] !== FLOOR && PAVED[ground[cell(cc, tt)]] === pv;
              let along = 1, across = 1;
              for (let d = 1; c + d < n && P(c + d, t); d++) across++;
              for (let d = 1; d <= c && P(c - d, t); d++) across++;
              for (let d = 1; t + d < m && P(c, t + d); d++) along++;
              for (let d = 1; d <= t && P(c, t - d); d++) along++;
              if (across <= along && across <= ROAD_MAX) return false;
            }
            continue;
          }
          const s = spaces[sid[i]];
          if (!s) continue;
          if (s.kind === "corridor" && !wide) {
            let along = 1, across = 1;
            for (let d = 1; d < n && c + d < n && sid[cell(c + d, t)] === s.id && type[cell(c + d, t)] === FLOOR; d++) across++;
            for (let d = 1; d <= c && sid[cell(c - d, t)] === s.id && type[cell(c - d, t)] === FLOOR; d++) across++;
            for (let d = 1; t + d < m && sid[cell(c, t + d)] === s.id && type[cell(c, t + d)] === FLOOR; d++) along++;
            for (let d = 1; d <= t && sid[cell(c, t - d)] === s.id && type[cell(c, t - d)] === FLOOR; d++) along++;
            if (across <= along) return false;
          }
          if (sized.has(s.id) && s.id !== id) other.add(s.id);
        }
        return other.size;
      }
    }
    function insert(ax, line) {
      const n = ax === "x" ? W2 : L, mir = sym.includes(ax) && !line.mid;
      const k = Math.min(line.k, Math.floor((max - n) / (mir ? 2 : 1)));
      if (k < 1) return false;
      const at = line.at, im = n - 1 - at;
      if (!mir) put(ax, at, k, true);
      else if (im > at) {
        put(ax, im, k, false);
        put(ax, at, k, true);
      } else {
        put(ax, at, k, true);
        put(ax, im, k, false);
      }
      return true;
    }
    function put(ax, c, k, after) {
      const p = after ? c + 1 : c;
      if (shift) shift(ax, p, k);
      const nW = ax === "x" ? W2 + k : W2, nL = ax === "x" ? L : L + k;
      const src = (x, z) => {
        if (ax === "x") return (x < p ? x : x < p + k ? c : x - k) + z * W2;
        return x + (z < p ? z : z < p + k ? c : z - k) * W2;
      };
      const t2 = new Uint8Array(nW * nL), s2 = new Int16Array(nW * nL), g2 = ground ? new Uint8Array(nW * nL) : null;
      for (let z = 0; z < nL; z++) for (let x = 0; x < nW; x++) {
        const j = src(x, z), i = x + z * nW;
        t2[i] = type[j];
        s2[i] = sid[j];
        if (g2) g2[i] = ground[j];
      }
      type = t2;
      sid = s2;
      ground = g2;
      W2 = nW;
      L = nL;
      const [a0, a1] = ax === "x" ? ["x0", "x1"] : ["z0", "z1"];
      for (const s of spaces) for (const r of s.rects || []) {
        if (r[a0] > c) {
          r[a0] += k;
          r[a1] += k;
        } else if (r[a1] >= c) r[a1] += k;
      }
    }
  }
  var PAVED = [0, 1, 1, 1, 0, 0, 2, 3, 4];
  var ROAD_MAX = 15;
  function boxesOf(W2, L, type, sid) {
    const b = /* @__PURE__ */ new Map();
    for (let i = 0; i < W2 * L; i++) {
      if (type[i] !== FLOOR || sid[i] < 0) continue;
      const x = i % W2, z = i / W2 | 0, r = b.get(sid[i]);
      if (!r) b.set(sid[i], { x0: x, x1: x, z0: z, z1: z });
      else {
        if (x < r.x0) r.x0 = x;
        if (x > r.x1) r.x1 = x;
        if (z < r.z0) r.z0 = z;
        if (z > r.z1) r.z1 = z;
      }
    }
    for (const r of b.values()) {
      r.w = r.x1 - r.x0 + 1;
      r.l = r.z1 - r.z0 + 1;
    }
    return b;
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
      const room2 = p.add("room", cornerName[c], [r]);
      const ov = (a0, a1, b0, b1) => [Math.max(a0, b0), Math.min(a1, b1)];
      const [oz0, oz1] = ov(r.z0, r.z1, A.r.z0, A.r.z1);
      if (oz1 - oz0 + 1 >= 2) {
        const w = Math.min(cw, oz1 - oz0 + 1), zc = Math.floor((oz0 + oz1 - w + 1) / 2);
        const cx0 = ew === "W" ? r.x1 + 2 : A.r.x1 + 2, cx1 = ew === "W" ? A.r.x0 - 2 : r.x0 - 2;
        const con = p.add("corridor", `${cornerName[c]} link`, [R(cx0, zc, cx1, zc + w - 1)]);
        const seg = A.pieces.find((s) => s.rects[0].z0 <= zc && s.rects[0].z1 >= zc + w - 1) || A.pieces[0];
        p.link(room2, con, dw(o, w));
        p.link(con, seg, dw(o, w));
      }
      const [ox0, ox1] = ov(r.x0, r.x1, B2.r.x0, B2.r.x1);
      if (ox1 - ox0 + 1 >= 2) {
        const w = Math.min(cw, ox1 - ox0 + 1), xc = Math.floor((ox0 + ox1 - w + 1) / 2);
        const cz0 = ns === "N" ? r.z1 + 2 : B2.r.z1 + 2, cz1 = ns === "N" ? B2.r.z0 - 2 : r.z0 - 2;
        const con = p.add("corridor", `${cornerName[c]} link`, [R(xc, cz0, xc + w - 1, cz1)]);
        const seg = B2.pieces.find((s) => s.rects[0].x0 <= xc && s.rects[0].x1 >= xc + w - 1) || B2.pieces[0];
        p.link(room2, con, dw(o, w));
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
  var KEEP_GROUND = /* @__PURE__ */ new Set([G.ROAD, G.LINE, G.WALK, G.PATH, G.PLAZA, G.MOAT]);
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
      if (opt.mirrored && lens.length > 1) {
        const e = Math.min(...lens), m = len - 2 - 2 * e;
        lens = m >= e ? [e, m, e] : [len];
      }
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
  function genNecropolis(W2, L, n, o, rand) {
    void n;
    void rand;
    const p = district(W2, L), g = o.necro;
    let C = g.core, hall = false;
    if (!C) {
      const ring = g.enclosure === "double" ? 6 : g.enclosure === "single" ? 3 : 1, w = Math.max(9, Math.round(Math.min(W2, L) * 0.4)) + ((W2 - Math.round(Math.min(W2, L) * 0.4)) % 2 ? 1 : 0);
      C = R((W2 - w) / 2, ring + 2, (W2 - w) / 2 + w - 1, ring + 2 + w - 1);
      hall = true;
    }
    const enc = g.enclosure === "double" ? [1, 4] : g.enclosure === "single" ? [1] : [];
    const m0 = enc.length ? enc[enc.length - 1] + 2 : 1;
    const CW = rw(C), cxs = C.x0 + C.x1;
    const sameAs = (len, k) => (len - k) % 2 ? k + 1 : k;
    const mid = (w) => C.x0 + (CW - w) / 2;
    const occ = (r) => {
      for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (gIn(p, x, z)) p.occ[x + z * W2] = 1;
    };
    paint(p, R(0, 0, W2 - 1, L - 1), G.YARD);
    paint(p, C, G.PLAZA);
    occ(C);
    if (hall) {
      const h = p.add("hub", "Pyramid", [R(C.x0 + 2, C.z0 + 2, C.x1 - 2, C.z1 - 2)], { bld: ++p.bld, door: ["S"] });
      void h;
    }
    p.necro = { enclosure: enc.length ? { rings: enc } : null, causeway: null, causewayWalls: !!g.causeway, avenue: [], avenueKind: g.avenue, lake: null, solids: [] };
    const put = (kind, r, front, opt, gate) => {
      if (!g.decor) return building(p, r, front, rand, o, opt);
      if (!canBuild(p, r, 0)) return null;
      const s = R(r.x0 - 1, r.z0 - 1, r.x1 + 1, r.z1 + 1);
      occ(s);
      p.necro.solids.push({ kind, ...s, ...gate ? { gate } : {} });
      return { rects: [r] };
    };
    const dwT = (cw2) => ({ doorWidth: cw2 });
    const cw = sameAs(CW, clamp(o.door + 2, 3, 7));
    const south = L - 1 - C.z1;
    const mw = sameAs(CW, clamp(Math.round(CW * 0.3), 9, 31)), md = clamp(Math.round(south * 0.22), 7, 15);
    const vw = sameAs(CW, clamp(Math.round(mw * 0.8), 9, 25)), vd = clamp(Math.round(south * 0.16), 7, 11);
    let mort = null, valley = null, path = null;
    const mz0 = C.z1 + 3;
    if (mz0 + md + 1 <= L - 2 - (enc.length ? m0 : 1)) {
      const vz1 = L - 3, vz0 = vz1 - vd + 1;
      if (vz0 - 1 - (mz0 + md) - 1 >= 4) {
        valley = put("valley", R(mid(vw), vz0, mid(vw) + vw - 1, vz1), "S", { parts: 1, names: ["Valley Temple"], ...dwT(cw) }, [mid(cw), mid(cw) + cw - 1]);
        if (valley) {
          valley.door = ["S", "N"];
          valley.doorAll = true;
        }
      }
      mort = put("mortuary", R(mid(mw), mz0, mid(mw) + mw - 1, mz0 + md - 1), "N", { parts: 3, names: ["Mortuary Temple", "Offering Hall", "Store"], mirrored: (g.axes || []).includes("x"), ...dwT(cw) }, [mid(cw), mid(cw) + cw - 1]);
      if (mort) {
        mort.door = ["N", "S"];
        mort.doorAll = true;
      }
    }
    if (mort) {
      const z0 = mort.rects[0].z1 + 2, z1 = valley ? valley.rects[0].z0 - 2 : L - 1;
      if (z1 - z0 >= 2) {
        path = R(mid(cw), z0, mid(cw) + cw - 1, z1);
        paint(p, R(path.x0 - 1, z0, path.x1 + 1, z1), G.PATH);
        occ(R(path.x0 - 1, z0, path.x1 + 1, z1));
        p.necro.causeway = path;
      }
    }
    if (mort) {
      const r = mort.rects[0];
      paint(p, R(mid(cw), C.z1 + 1, mid(cw) + cw - 1, r.z0 - 2), G.PLAZA);
    }
    if (path && g.avenue && g.avenue !== "off") {
      const off = g.causeway ? 3 : 2;
      const len = path.z1 - path.z0 - 1, threes = g.avenue === "threes" ? Math.floor((len + 5) / 12) : 0, spots = [];
      if (threes) {
        const z0 = path.z0 + 1 + (len - (threes * 12 - 5) >> 1);
        for (let k = 0; k < threes; k++) spots.push([z0 + 12 * k, 7], [z0 + 12 * k + 3, 9], [z0 + 12 * k + 6, 7]);
      } else for (let z = path.z0 + 1; z <= path.z1 - 1; z += 4) spots.push([z]);
      for (const [z, h] of spots) for (const x of [path.x0 - off, path.x1 + off]) if (gIn(p, x, z)) p.necro.avenue.push(h ? [x, z, h] : [x, z]);
      for (const x of [path.x0 - off, path.x1 + off]) {
        paint(p, R(x - 1, path.z0, x + 1, path.z1), G.PLAZA);
        occ(R(x - 1, path.z0, x + 1, path.z1));
      }
    }
    const mirX = (g.axes || []).includes("x");
    const sw0 = sameAs(CW, clamp(Math.round(CW * 0.26), 9, 21));
    const satFit = (sw2) => {
      let n2 = 0;
      for (const x0 of [C.x1 + 4, ...mirX ? [] : [C.x0 - 3 - sw2]]) {
        if (x0 < m0 + 1 || x0 + sw2 > W2 - 1 - m0) continue;
        for (let z0 = C.z1 - sw2 + 1; z0 >= m0 + 1 && n2 < g.sats; z0 -= sw2 + 4) if (canBuild(p, R(x0, z0, x0 + sw2 - 1, z0 + sw2 - 1), 1)) n2++;
      }
      return n2;
    };
    let sw = sw0;
    for (let k = sw0 - 2; k >= 9 && satFit(sw) < g.sats; k -= 2) if (satFit(k) > satFit(sw)) sw = k;
    const satAt = (x0, z0) => R(x0, z0, x0 + sw - 1, z0 + sw - 1);
    let sats = 0;
    if (g.sats > 0) {
      const ex0 = C.x1 + 4, room2 = W2 - 1 - m0 - (ex0 + sw);
      const tryCol = (x0, twin) => {
        for (let z0 = C.z1 - sw + 1; z0 >= m0 + 1 && sats < g.sats; z0 -= sw + 4) {
          const r = satAt(x0, z0), t = R(cxs - r.x1, r.z0, cxs - r.x0, r.z1);
          if (!canBuild(p, r, 1) || twin && !canBuild(p, t, 1)) continue;
          const s = put("satellite", r, x0 > C.x1 ? "W" : "E", { parts: 1, names: ["Satellite Pyramid"] });
          if (!s) continue;
          s.satellite = true;
          sats++;
          if (twin) {
            const u = put("satellite", t, "E", { parts: 1, names: ["Satellite Pyramid"] });
            if (u) u.satellite = true;
          }
        }
      };
      if (room2 >= 0) tryCol(ex0, mirX);
      if (sats < g.sats && !mirX && C.x0 - 4 - sw + 1 >= m0 + 1) tryCol(C.x0 - 3 - sw, false);
    }
    p.necro.sats = sats;
    if (g.lake) {
      const lw = sameAs(CW, clamp(Math.round(CW * 0.6), 7, 41));
      const z1 = C.z0 - 3, z0 = Math.max(m0 + 2, z1 - clamp(Math.round((C.z0 - m0) * 0.5), 5, 13) + 1);
      const free = (r) => {
        for (let z = r.z0 - 2; z <= r.z1 + 2; z++) for (let x = r.x0 - 2; x <= r.x1 + 2; x++) if (!gIn(p, x, z) || p.occ[x + z * W2]) return false;
        return r.x0 >= m0 + 1 && r.x1 <= W2 - 2 - m0 && r.z0 >= m0 + 1 && r.z1 <= L - 2 - m0;
      };
      let lake = z1 - z0 + 1 >= 5 ? R(mid(lw), z0, mid(lw) + lw - 1, z1) : null;
      if (lake && !free(lake)) lake = null;
      if (!lake && path) {
        const x0 = path.x1 + (g.avenue && g.avenue !== "off" ? 7 : 4), w = clamp(Math.round(CW * 0.3), 5, 21), l = clamp(path.z1 - path.z0 - 3, 5, 21);
        const r = R(x0, path.z0 + 1, x0 + w - 1, path.z0 + l);
        if (free(r)) lake = r;
        else if (g.back) {
          const q = R(x0, path.z0 + 2, x0 + w - 1, path.z0 + 1 + clamp(path.z1 - path.z0 - 3, 5, 21));
          if (free(q)) lake = q;
        }
      }
      if (lake) {
        paint(p, R(lake.x0 - 1, lake.z0 - 1, lake.x1 + 1, lake.z1 + 1), G.PLAZA);
        occ(R(lake.x0 - 2, lake.z0 - 2, lake.x1 + 2, lake.z1 + 2));
        p.necro.lake = lake;
      }
    }
    if (g.mastabas) {
      const aw = W2 % 2 ? 7 : 8, ad = 5, sx = aw + 2 + 3, sz = ad + 2 + 3;
      const spots = [];
      const x00 = (cxs + 1 - aw) / 2;
      for (let k = -Math.ceil(W2 / sx); k <= Math.ceil(W2 / sx); k++) {
        const x0 = Math.round(x00 + k * sx);
        if (x0 < m0 + 1 || x0 + aw - 1 > W2 - 2 - m0) continue;
        for (let z0 = m0 + 1; z0 + ad - 1 <= L - 3 - m0; z0 += sz) spots.push(R(x0, z0, x0 + aw - 1, z0 + ad - 1));
      }
      const cx = cxs / 2, cz = (C.z0 + C.z1) / 2;
      spots.sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - cx, (a.z0 + a.z1) / 2 - cz) - Math.hypot((b.x0 + b.x1) / 2 - cx, (b.z0 + b.z1) / 2 - cz) || a.x0 - b.x0 || a.z0 - b.z0);
      let made = 0;
      for (const r of spots) {
        const t = R(cxs - r.x1, r.z0, cxs - r.x0, r.z1), one = !mirX || t.x0 === r.x0, set2 = one ? [r] : [r, t];
        if (made + set2.length > 40) continue;
        if (set2.some((q) => !canBuild(p, q, 1))) continue;
        if (r.z1 + 2 > L - 1 - m0) continue;
        for (const q of set2) if (put("mastaba", q, "S", { parts: 1, names: ["Mastaba"] })) made++;
      }
    }
    return p;
  }
  function genPyramid(W2, L, n, o, rand) {
    void rand;
    const p = new Plan(W2, L);
    const cw = clamp(o.corridor, 2, 6);
    const m = Math.min(W2, L);
    const fit = (c, N) => (N - c) % 2 ? c + 1 : c;
    const c0 = clamp(Math.max(Math.round(m * 0.3), (o.run | 0) + 2), 5, 40);
    const csx = fit(c0, W2), csz = fit(c0, L);
    const cx0 = (W2 - csx) / 2, cz0 = (L - csz) / 2, cx1 = cx0 + csx - 1, cz1 = cz0 + csz - 1;
    const bx0 = cx0 - 1 - cw, bz0 = cz0 - 1 - cw, bx1 = cx1 + 1 + cw, bz1 = cz1 + 1 + cw;
    const ax0 = Math.floor((W2 - cw) / 2), az0 = Math.floor((L - cw) / 2), ax1 = W2 - 1 - ax0, az1 = L - 1 - az0;
    const roomy = n > 1 && bx0 - 2 >= 4 && bz0 - 2 >= 4 && ax0 - 1 - bx0 >= 4 && az0 - 1 - bz0 >= 4;
    if (!roomy && n > 1 && !o.upper) return genGrid(W2, L, n, o, rand);
    if (!roomy || o.temple) {
      p.add("hub", o.temple ? o.shrine ? "Shrine" : "Temple" : "Core", [R(1, 1, W2 - 2, L - 2)], o.temple ? { temple: true } : void 0);
      p.entranceSides = o.entrances;
      return p;
    }
    const hub = p.add("hub", "Core", [R(cx0, cz0, cx1, cz1)]);
    const pass2 = p.add("corridor", "Passages", [
      R(bx0, bz0, bx1, cz0 - 2),
      R(bx0, cz1 + 2, bx1, bz1),
      R(bx0, bz0, cx0 - 2, bz1),
      R(cx1 + 2, bz0, bx1, bz1),
      R(ax0, 1, ax1, bz0 - 1),
      R(ax0, bz1 + 1, ax1, L - 2),
      R(1, az0, bx0 - 1, az1),
      R(bx1 + 1, az0, W2 - 2, az1)
    ]);
    p.link(hub, pass2, dw(o, csx));
    const NAME = { N: "North", S: "South", W: "West", E: "East" };
    for (const [ns, ew] of [["N", "W"], ["N", "E"], ["S", "W"], ["S", "E"]]) {
      const xc = ew === "W" ? [1, bx0 - 2] : [bx1 + 2, W2 - 2], zc = ns === "N" ? [1, bz0 - 2] : [bz1 + 2, L - 2];
      const xg = ew === "W" ? [bx0, ax0 - 2] : [ax1 + 2, bx1], zg = ns === "N" ? [bz0, az0 - 2] : [az1 + 2, bz1];
      const corner = R(xc[0], zc[0], xc[1], zc[1]), along = R(xg[0], zc[0], xg[1], zc[1]), side2 = R(xc[0], zg[0], xc[1], zg[1]);
      const strip = R(Math.min(corner.x0, along.x0), zc[0], Math.max(corner.x1, along.x1), zc[1]);
      if (n >= 13) {
        const c = p.add("room", NAME[ns] + "-" + NAME[ew] + " Chamber", [corner]);
        const a = p.add("room", NAME[ns] + " Gallery " + NAME[ew], [along]);
        const b = p.add("room", NAME[ew] + " Gallery " + NAME[ns], [side2]);
        p.link(a, pass2, dw(o, cw));
        p.link(b, pass2, dw(o, cw));
        p.link(c, a, dw(o, cw));
      } else if (n >= 9) {
        const a = p.add("room", NAME[ns] + " Hall " + NAME[ew], [strip]);
        const b = p.add("room", NAME[ew] + " Gallery " + NAME[ns], [side2]);
        p.link(a, pass2, dw(o, cw));
        p.link(b, pass2, dw(o, cw));
      } else {
        const leg = ns === "N" ? R(side2.x0, strip.z1 + 1, side2.x1, side2.z1) : R(side2.x0, side2.z0, side2.x1, strip.z0 - 1);
        const a = p.add("room", NAME[ns] + "-" + NAME[ew] + " Chamber", [strip, leg]);
        p.link(a, pass2, dw(o, cw));
      }
    }
    p.entranceSides = o.entrances;
    return p;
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
    castle: { label: "Castle (curtain wall, towers and a gatehouse round a bailey)", gen: genCastle, district: true, castle: true },
    pyramid: { label: "Pyramid (floors step in as they rise, under sloped or stepped faces)", gen: genPyramid, sym: true, pyramid: true },
    tomb: { label: "Tomb (a building on the surface over levels dug into the ground)", gen: genTomb, tomb: true },
    necropolis: { label: "Necropolis (a pyramid with temples, satellite pyramids and mastabas round it)", gen: genNecropolis, district: true, sym: true, mirrorAxis: "x", pyramid: true, necropolis: true }
  };
  var roomsSizable = (S) => !STYLES[S.style]?.pyramid && !STYLES[S.style]?.tomb;
  function frontStairProfile(n, inset, rise, land = 0) {
    const top = (n - 1) * inset, surf = (d2) => d2 < 0 ? d2 >= -land ? rise : 0 : Math.min(n - 1, Math.floor(d2 / inset) + 1) * rise;
    const h = /* @__PURE__ */ new Map([[top, (n - 1) * rise]]);
    let d = top;
    while (h.get(d) > 0) {
      d--;
      h.set(d, Math.max(surf(d), h.get(d + 1) - 1));
    }
    return { h, surf, top, from: d + 1 };
  }
  var PYRAMID_ROOMS = ["chambers", "spine", "grid", "cross"];
  var pyramidFront = (cfg, plan) => plan === "temple" || plan === "ziggurat" || plan === "step" && ["front", "four", "triple"].includes(cfg.pyramidStairs);
  var pyramidTriple = (cfg, plan) => pyramidFront(cfg, plan) && !cfg.symmetric && (cfg.pyramidStairs === "triple" || plan === "ziggurat" && !["front", "four"].includes(cfg.pyramidStairs));
  var TRIPLE_LAND = 3;
  var pyramidStairSides = (cfg, plan) => !pyramidFront(cfg, plan) ? [] : cfg.pyramidStairs === "four" || cfg.symmetric ? ["S", "N", "E", "W"] : (symAxes(cfg) || []).includes("z") ? ["S", "N"] : ["S"];
  var pyramidPlanOf = (cfg) => ["true", "step", "temple", "ziggurat", "nubian", "tombworld"].includes(cfg.pyramidPlan) ? cfg.pyramidPlan : (Math.imul((cfg.seed | 0) ^ 795548749, 2654435761) >>> 0) % 2 ? "step" : "true";
  var pyramidFaced = (plan) => plan === "true" || pyramidSteep(plan);
  var pyramidSteep = (plan) => plan === "nubian" || plan === "tombworld";
  var pyramidTopOf = (cfg, plan) => ["capstone", "platform", "temple", "comb"].includes(cfg.pyramidTop) ? cfg.pyramidTop : pyramidFaced(plan) ? "capstone" : plan === "temple" ? cfg.roofComb ? "comb" : "temple" : plan === "ziggurat" ? "temple" : "flat";
  var pyramidTempleRoom = (cfg, plan) => plan === "temple" || plan === "ziggurat" || ["temple", "comb"].includes(pyramidTopOf(cfg, plan));
  var chapelSides = (cfg) => cfg.symmetric ? ["S", "N", "E", "W"] : (symAxes(cfg) || []).includes("z") ? ["S", "N"] : ["S"];
  function tombGeom(cfg, W2, L) {
    const horiz = W2 > L, U = horiz ? W2 : L, V = horiz ? L : W2;
    const cw = clamp(cfg.corridor | 0 || 3, 3, 5);
    const rise = Math.max(3, cfg.storeyH | 0 || 6) + 1;
    const hall = cfg.tombDescent === "hall";
    const axis = ["straight", "bent", "cross"].includes(cfg.tombAxis) ? cfg.tombAxis : "straight";
    const fitw = (w) => (V - w) % 2 ? w + 1 : w;
    const dW = fitw(Math.max(hall ? 9 : 5, cw));
    const ov = rise + (hall ? 6 : 4);
    const sd = ov + 4;
    const want = clamp(cfg.tombLevels | 0 || 2, 1, 4);
    const share = (D2) => Math.floor((U - 1 - D2 * (ov + 2)) / D2);
    let D = want;
    if (!hall) while (D > 1 && share(D) < 13) D--;
    const ph = hall ? U - 2 - ov - 1 : share(D);
    const ok = ph >= 13 && V >= 17;
    const pl = clamp(Math.round(ph * (cfg.cryptHalls ? 0.5 : 0.3)), 4, ph - 9);
    let jog = axis === "bent" && !hall ? Math.max(cw + 3, Math.round(V * 0.18)) : 0;
    if (V - 14 - 2 * jog < 9) jog = 0;
    const levels = [];
    for (let j = 1, hi = U - 2; j <= D; j++) {
      const hallOff = jog && j % 2 ? jog : 0, landOff = jog && (j - 1) % 2 ? jog : 0;
      const lv = { j, hi, landOff, hallOff };
      lv.land = [hi - ov + 1, hi];
      lv.pass = [hi - ov - pl, hi - ov - 1];
      lv.hall = [j === D || hall ? 1 : hi - ov - ph, lv.pass[0] - 2];
      lv.down = j < D && !hall ? [lv.hall[0] - 1 - ov, lv.hall[0] - 2] : null;
      levels.push(lv);
      hi = hall ? hi : lv.hall[0] - 2;
    }
    return {
      horiz,
      U,
      V,
      cw,
      dW,
      ov,
      sd,
      rise,
      hall,
      axis,
      D,
      ok,
      fitw,
      levels,
      jog,
      entrance: ["mastaba", "pylon", "rock", "pyramid"].includes(cfg.tombEntrance) ? cfg.tombEntrance : "mastaba"
    };
  }
  function genTomb(W2, L, n, o, rand) {
    const g = o.tomb, p = new Plan(W2, L), { U, V, cw, dW, sd, fitw } = g;
    const map = (u0, v0, u1, v1) => g.horiz ? R(u0, v0, u1, v1) : R(v0, u0, v1, u1);
    const band = (w, off = 0) => {
      const v0 = Math.floor((V - w) / 2) + off;
      return [v0, v0 + w - 1];
    };
    const side2 = g.horiz ? "E" : "S";
    const j = o.tombLevel | 0;
    if (j === 0 || !g.ok) {
      const sw = g.entrance === "pyramid" ? fitw(clamp(sd, dW + 6, V - 2)) : fitw(clamp(Math.round(V * 0.5), dW + 6, V - 2));
      const [v0, v1] = band(sw);
      const chapel = p.add("hub", g.entrance === "pyramid" ? "Pyramid Chapel" : g.entrance === "rock" ? "Rock-cut Hall" : "Chapel", [map(U - 1 - sd, v0, U - 2, v1)], { tombStairTop: true, ...g.hall ? { shape: "rect" } : {} });
      if (g.entrance === "pylon") {
        const pw = clamp(Math.round(sw * 0.3), 5, 9), pd = clamp(Math.round(sd * 0.45), 5, 9);
        if (v0 - 2 - pw >= 1) {
          const a = p.add("room", g.horiz ? "North Pylon" : "West Pylon", [map(U - 1 - pd, v0 - 1 - pw, U - 2, v0 - 2)], { pylon: true });
          const b = p.add("room", g.horiz ? "South Pylon" : "East Pylon", [map(U - 1 - pd, v1 + 2, U - 2, v1 + 1 + pw)], { pylon: true });
          p.link(chapel, a, 1);
          p.link(chapel, b, 1);
        }
      }
      p.entranceSides = [side2];
      return p;
    }
    const lv = g.levels[j - 1], deepest = j === g.D;
    const [l0, l1] = band(dW, lv.landOff);
    const land = p.add("room", "Stair Hall", [map(lv.land[0], l0, lv.land[1], l1)], { tombStair: true, shape: "rect" });
    const [p0, p1] = band(cw, lv.landOff), [q0, q1] = band(cw, lv.hallOff);
    const pa = lv.pass[0], pb = lv.pass[1];
    let passRects;
    if (lv.landOff === lv.hallOff) passRects = [map(pa, p0, pb, p1)];
    else {
      const um = Math.round((pa + pb) / 2);
      passRects = [map(um - cw + 1, p0, pb, p1), map(um - cw + 1, Math.min(p0, q0), um, Math.max(p1, q1)), map(pa, q0, um, q1)];
    }
    const crypts = !!o.tombCrypts, wellOn = !!o.tombWell && !g.hall && !deepest && lv.landOff === lv.hallOff && pb - pa + 1 >= 9;
    const passName = deepest && !crypts && lv.landOff === lv.hallOff ? "Antechamber" : crypts ? "Crypt Gallery" : `Passage ${j}`;
    const ante = deepest && !crypts && lv.landOff === lv.hallOff;
    let [s0, s1] = [p0, p1];
    if (ante) {
      [s0, s1] = band(fitw(Math.max(cw + 2, 5)), lv.hallOff);
      passRects = [map(pa, s0, pb, s1)];
    }
    const pass2 = p.add(
      ante ? "room" : "corridor",
      passName,
      passRects,
      wellOn ? { well: (() => {
        const m = Math.round((pa + pb) / 2);
        return map(m - 1, p0, m + 1, p1);
      })() } : {}
    );
    p.link(land, pass2, dw(o, cw));
    if (lv.landOff === lv.hallOff) {
      const depth = crypts ? 5 : clamp(Math.floor((V - 2 - (s1 - s0 + 1)) / 2) - 2, 4, 10);
      const len = crypts ? 4 : clamp(Math.round((pb - pa + 1) / 2), 6, 10);
      const per = Math.floor((pb - pa + 2) / (len + 1));
      const room2 = s0 - 2 - depth >= 1 && s1 + 1 + depth <= V - 2;
      const want = crypts ? per * 2 : Math.max(0, Math.round(n / g.D) - 1);
      let made = 0;
      if (room2) for (let i = 0; i < per && made < want; i++) {
        const u1 = pb - i * (len + 1), u0 = u1 - len + 1;
        if (u0 < pa) break;
        for (const s of [-1, 1]) {
          if (made >= want) break;
          const r = s < 0 ? map(u0, s0 - 1 - depth, u1, s0 - 2) : map(u0, s1 + 2, u1, s1 + 1 + depth);
          const nm = crypts ? `Crypt ${made + 1}` : `${s < 0 ? g.horiz ? "North" : "West" : g.horiz ? "South" : "East"} Chamber ${i + 1}`;
          const c = p.add("room", j > 1 ? `${nm}, level ${j}` : nm, [r]);
          p.link(pass2, c, crypts ? 2 : dw(o, cw));
          made++;
        }
      }
    }
    const hw0 = fitw(clamp(Math.round(V * 0.6), dW + 4, V - 2 - 2 * g.jog));
    const hw = deepest && !g.hall ? Math.min(hw0, fitw(V - 2 - 12 - 2 * g.jog)) : hw0;
    const [h0, h1] = band(hw, lv.hallOff), [ha, hb] = lv.hall;
    let hallRects = [map(ha, h0, hb, h1)];
    if (deepest && g.axis === "cross" && hb - ha >= 10 && hw >= 11) {
      const aw = fitw(Math.max(5, Math.round(hw / 3) | 1)), [c0, c1] = band(aw, lv.hallOff), um = Math.round((ha + hb) / 2), ua = um - (aw >> 1);
      hallRects = [map(ha, c0, hb, c1), map(ua, h0, ua + aw - 1, h1)];
    }
    const hallSp = p.add("hub", deepest ? "Burial Chamber" : j > 1 ? `Pillared Hall, level ${j}` : "Pillared Hall", hallRects, { pillared: true });
    p.link(pass2, hallSp, dw(o, cw));
    if (lv.down) {
      const [d0, d1] = band(dW, lv.hallOff);
      const down = p.add("room", "Stairwell", [map(lv.down[0], d0, lv.down[1], d1)], { shape: "rect" });
      p.link(hallSp, down, dw(o, cw));
    }
    if (deepest && !g.hall) {
      const um = Math.round((ha + hb) / 2), s = lv.hallOff > 0 ? -1 : 1;
      const r = s > 0 ? map(um - 1, h1 + 2, um + 1, h1 + 4) : map(um - 1, h0 - 4, um + 1, h0 - 2);
      const wb = p.add("corridor", "Way Back", [r], { wayBack: true });
      p.link(hallSp, wb, 1);
    }
    p.entranceSides = [];
    void rand;
    return p;
  }
  var MAX_PLOT = 400;
  var RANDOM_PLOT = 300;
  function generate(cfg, mask = null, atrium = null) {
    const least = cfg.pyramidFloor ? 9 : 24;
    let W2 = clamp(cfg.width | 0, least, MAX_PLOT), L = clamp(cfg.length | 0, least, MAX_PLOT);
    if (cfg.oddRooms && !cfg.pyramidFloor && cfg.style !== "tomb") {
      W2 = oddSize(W2);
      L = oddSize(L);
    }
    const o = { corridor: clamp(cfg.corridor | 0, 2, 9), door: clamp(cfg.door | 0, 1, 9), hall: clamp(cfg.hall | 0 || 6, 1, 40), noHalls: !!cfg.noHalls, roomShape: cfg.roomShape || "rect", seed: cfg.seed | 0, entrances: cfg.entrances || ["N", "S", "E", "W"], center: cfg.center || "hub", sym: false, hang: cfg.hang | 0 };
    const up = (cfg.floors | 0) > 1 ? Math.max(3, cfg.storeyH | 0 || 6) + 1 + (cfg.service ? clamp(cfg.serviceH | 0 || 2, 1, 4) : 0) : 0;
    const down = Math.max(cfg.basement ? Math.max(2, cfg.basementH | 0) + 1 : 0, (cfg.cryptLevels | 0) > 0 && !cfg.style?.startsWith("tomb") ? 6 : 0);
    o.run = Math.max(up, down) ? Math.max(up, down) + 4 : 0;
    o.odd = !!cfg.oddRooms && cfg.style !== "tomb";
    o.upper = !!cfg.pyramidFloor;
    o.temple = !!cfg.templeRoom;
    o.shrine = cfg.templeRoom === "shrine";
    o.sizes = cfg.roomSizes || null;
    o.bsizes = cfg.buildingSizes || null;
    if (o.bsizes && !o.sizes) o.sizes = {};
    o.all = cfg.allRoomSize && ((cfg.allRoomSize.w | 0) > 0 || (cfg.allRoomSize.l | 0) > 0) ? cfg.allRoomSize : null;
    if (o.all && !o.sizes) o.sizes = {};
    o.grow = cfg.growLines || null;
    if (o.grow && !o.sizes) o.sizes = {};
    o.deep = 0;
    const rand = rng(cfg.seed || 1);
    const pr = cfg.style === "pyramid" && PYRAMID_ROOMS.includes(cfg.pyramidRooms) && cfg.pyramidRooms !== "chambers" && Math.min(W2, L) >= 25 ? cfg.pyramidRooms : null;
    const style = pr ? STYLES[pr] : STYLES[cfg.style] || STYLES.cross;
    o.sym = style.sym ? symAxes(cfg, W2, L, style) : null;
    if (style.necropolis) {
      o.sym = null;
      o.roomShape = "rect";
    }
    if (style.round) o.roomShape = "round";
    if (style.castle) {
      o.castle = castleOpts(cfg);
      o.floors = cfg.floors | 0;
    }
    if (style.necropolis) o.necro = { core: cfg.necro ? cfg.necro.core : null, axes: cfg.necro ? cfg.necro.axes : symAxes(cfg, W2, L, style) || [], sats: clamp(cfg.necroSats | 0, 0, 3), decor: !!cfg.necroDecor, back: cfg.necroPlace === "back", causeway: cfg.causeway !== false, enclosure: cfg.enclosure, avenue: cfg.avenue, lake: !!cfg.sacredLake, mastabas: !!cfg.mastabas };
    if (style.tomb) {
      o.tomb = tombGeom(cfg, W2, L);
      o.tombLevel = cfg.tombLevel | 0;
      o.tombCrypts = !!cfg.cryptHalls;
      o.tombWell = !!cfg.tombWell;
      o.sizes = o.all = o.grow = null;
    }
    const plan = style.gen(W2, L, clamp(cfg.rooms | 0, 1, 40), o, rand);
    return rasterize(plan, o, mask, atrium);
  }
  var oddSize = (n) => n % 2 ? n : n < MAX_PLOT ? n + 1 : n - 1;
  function symAxes(cfg, W2 = cfg.width | 0, L = cfg.length | 0, style = STYLES[cfg.style] || STYLES.cross) {
    if (cfg.symmetric) return ["x", "z"];
    if (!cfg.mirror) return null;
    return [cfg.mirrorAxis || style.mirrorAxis || (W2 > L ? "x" : L > W2 ? "z" : (cfg.seed | 0) >> 2 & 1 ? "z" : "x")];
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
      ...lay.sideDoors ? { sideDoors: lay.sideDoors.map((e) => ({ ...e, cells: e.cells.map(shift) })) } : {},
      courts: lay.courts.map((cs) => cs.map(mv))
    };
  }
  function offsetLay(lay, W2, L, ox, oz, ids = 0) {
    const N = W2 * L, type = new Uint8Array(N), sid = new Int16Array(N).fill(-1);
    const mv = (i) => i % lay.W + ox + ((i / lay.W | 0) + oz) * W2;
    for (let i = 0; i < lay.W * lay.L; i++) {
      type[mv(i)] = lay.type[i];
      sid[mv(i)] = lay.sid[i] >= 0 ? lay.sid[i] + ids : -1;
    }
    const sh = (r) => r && { x0: r.x0 + ox, z0: r.z0 + oz, x1: r.x1 + ox, z1: r.z1 + oz };
    const shift = (c) => [c[0] + ox, c[1] + oz];
    const spaces = lay.spaces.map((s) => ({
      ...s,
      id: s.id + ids,
      rects: (s.rects || []).map(sh),
      box: sh(s.box),
      round: s.round && { ...s.round, ax: s.round.ax + ox, az: s.round.az + oz, bx: s.round.bx + ox, bz: s.round.bz + oz }
    }));
    return {
      ...lay,
      W: W2,
      L,
      type,
      sid,
      spaces,
      ground: null,
      doors: lay.doors.map((dr) => ({ ...dr, a: dr.a + ids, b: dr.b + ids, cells: dr.cells.map(shift) })),
      entrances: lay.entrances.map((e) => ({ ...e, space: e.space + ids, cells: e.cells.map(shift) })),
      ...lay.sideDoors ? { sideDoors: lay.sideDoors.map((e) => ({ ...e, space: e.space + ids, cells: e.cells.map(shift) })) } : {},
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
    const n = opt.inset | 0, w = W2 - 2 * n, l = L - 2 * n;
    const crop = (a) => {
      if (!n || !a) return a;
      const c = new a.constructor(w * l);
      for (let z = 0; z < l; z++) for (let x = 0; x < w; x++) c[x + z * w] = a[x + n + (z + n) * W2];
      return c;
    };
    const cm = crop(mask), ca = atrium && n ? { void: crop(atrium.void), dist: crop(atrium.dist), ring: atrium.ring, base: crop(atrium.base) } : atrium;
    let best = null;
    for (let t = 0; t < tries; t++) {
      const seed = (cfg.seed | 0) + t * 7919;
      const g = n ? padLay(generate({ ...cfg, width: w, length: l, seed, pyramidFloor: true }, cm, ca), n) : generate({ ...cfg, width: W2, length: L, seed }, mask, atrium);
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
    let { W: W2, L } = plan;
    let N = W2 * L;
    let type = new Uint8Array(N), sid = new Int16Array(N).fill(-1);
    const at = (x, z) => x + z * W2;
    const inb = (x, z) => x >= 0 && z >= 0 && x < W2 && z < L;
    const warnings = [];
    const fitW = (w, span) => !(o.sym || o.necro?.axes.length) || (span - w) % 2 === 0 ? w : w + 1 <= span ? w + 1 : Math.max(1, w - 1);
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
    let oddLeft = 0, oddMoved = false, oddWalls = null, sizeShort = null, sized = null, grew = null, sizeTwins = null, sizeRemoved = null;
    const bLines = [], bMoved = /* @__PURE__ */ new Set(), bSized = [];
    let bBlds = null, bMain = null, bldShort = null, bldTwins = null;
    if (o.sizes) {
      const names = uniqueNames(plan.spaces), want = /* @__PURE__ */ new Map(), byAll = /* @__PURE__ */ new Set();
      let allFor = null;
      if (o.all) {
        const bx = /* @__PURE__ */ new Map();
        for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) {
          const x = i % W2, z = i / W2 | 0, b = bx.get(sid[i]);
          if (!b) bx.set(sid[i], { x0: x, x1: x, z0: z, z1: z });
          else {
            b.x0 = Math.min(b.x0, x);
            b.x1 = Math.max(b.x1, x);
            b.z0 = Math.min(b.z0, z);
            b.z1 = Math.max(b.z1, z);
          }
        }
        allFor = (s) => {
          const b = bx.get(s.id);
          if (!b || s.tower || s.stairTower) return null;
          const w = b.x1 - b.x0 + 1, l = b.z1 - b.z0 + 1;
          return { w: Math.max(w, o.all.w | 0), l: Math.max(l, o.all.l | 0) };
        };
      }
      plan.spaces.forEach((s, k) => {
        const own = s.kind !== "corridor" && o.sizes[names[k]], w = own || s.kind !== "corridor" && allFor && allFor(s);
        if (!w) return;
        const fit = (v) => v > 0 ? o.odd && !(v % 2) ? v + 1 : v | 0 : 0;
        want.set(s.id, { w: fit(w.w), l: fit(w.l) });
        if (!own) byAll.add(s.id);
      });
      if (o.bsizes && plan.district) {
        const fit = (v) => v > 0 ? o.odd && !(v % 2) ? v + 1 : v | 0 : 0;
        const boxOf = () => {
          const box2 = /* @__PURE__ */ new Map();
          for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) {
            const x = i % W2, z = i / W2 | 0, b = box2.get(sid[i]);
            if (!b) box2.set(sid[i], { x0: x, x1: x, z0: z, z1: z });
            else {
              b.x0 = Math.min(b.x0, x);
              b.x1 = Math.max(b.x1, x);
              b.z0 = Math.min(b.z0, z);
              b.z1 = Math.max(b.z1, z);
            }
          }
          return box2;
        };
        let box = boxOf();
        const blds = /* @__PURE__ */ new Map();
        for (const s of plan.spaces) if (s.bld && s.area > 0 && s.kind !== "corridor" && !s.tower && box.has(s.id)) {
          if (!blds.has(s.bld)) blds.set(s.bld, []);
          blds.get(s.bld).push(s);
        }
        const mainOf = (rooms) => rooms.find((s) => s.door) || rooms[0];
        const bw = /* @__PURE__ */ new Map(), follows = /* @__PURE__ */ new Map();
        for (const [b, rooms] of blds) if (rooms.length > 1 && o.bsizes[names[mainOf(rooms).id]]) bw.set(b, o.bsizes[names[mainOf(rooms).id]]);
        if (o.sym) {
          const flips = o.sym.length > 1 ? [[1, 0], [0, 1], [1, 1]] : o.sym[0] === "x" ? [[1, 0]] : [[0, 1]];
          for (const [b, z] of [...bw].sort((p, q3) => p[0] - q3[0])) {
            const m = box.get(mainOf(blds.get(b)).id), cx = m.x0 + m.x1 >> 1, cz = m.z0 + m.z1 >> 1;
            for (const [fx, fz] of flips) {
              const j = at(fx ? W2 - 1 - cx : cx, fz ? L - 1 - cz : cz), t = type[j] === FLOOR && sid[j] >= 0 ? plan.spaces[sid[j]].bld : 0;
              if (t && t !== b && blds.has(t) && !bw.has(t)) {
                bw.set(t, z);
                follows.set(t, b);
              }
            }
          }
        }
        const paved = (i) => plan.ground && KEEP_GROUND.has(plan.ground[i]);
        const bbOf = (rooms) => ({
          x0: Math.min(...rooms.map((s) => box.get(s.id).x0)),
          x1: Math.max(...rooms.map((s) => box.get(s.id).x1)),
          z0: Math.min(...rooms.map((s) => box.get(s.id).z0)),
          z1: Math.max(...rooms.map((s) => box.get(s.id).z1))
        });
        for (const [b, z] of bw) {
          const rooms = blds.get(b), bb = bbOf(rooms), ids = new Set(rooms.map((s) => s.id));
          for (const [ax, key, a0, a1] of [["x", "w", "x0", "x1"], ["z", "l", "z0", "z1"]]) {
            const target = fit(z[key]);
            if (!target) continue;
            const span = rooms.every((s) => box.get(s.id)[a0] === bb[a0] && box.get(s.id)[a1] === bb[a1]);
            if (span) {
              let d = target - (bb[a1] - bb[a0] + 1);
              const [u0, u1] = ax === "x" ? [bb.z0, bb.z1] : [bb.x0, bb.x1];
              const cellAt = (v, u) => ax === "x" ? at(v, u) : at(u, v);
              const front = mainOf(rooms).door?.[0], backFirst = ax === "x" ? front === "W" ? [1, -1] : [-1, 1] : front === "N" ? [1, -1] : [-1, 1];
              const n = ax === "x" ? W2 : L;
              const free2 = (v, u) => {
                if (v < 1 || v > n - 2) return false;
                const i = cellAt(v, u);
                return type[i] !== FLOOR && !paved(i);
              };
              const clear = (v, u) => {
                if (v < 0 || v > n - 1) return true;
                const i = cellAt(v, u);
                return !(type[i] === FLOOR && !ids.has(sid[i]));
              };
              const U = ax === "x" ? L : W2;
              const open = (vv, u) => vv >= 1 && vv <= n - 2 && u >= 1 && u <= U - 2 && type[cellAt(vv, u)] !== FLOOR && !paved(cellAt(vv, u));
              const canPush = (side2) => {
                const v = (side2 > 0 ? bb[a1] : bb[a0]) + side2;
                for (let u = u0; u <= u1; u++) if (!open(v, u)) return false;
                for (let u = u0 - 1; u <= u1 + 1; u++) if (!open(v + side2, u) || !clear(v + 2 * side2, u)) return false;
                for (const [u, uu] of [[u0 - 1, u0 - 2], [u1 + 1, u1 + 2]]) if (!open(v, u) || uu >= 0 && uu < U && !clear(v, uu)) return false;
                return true;
              };
              const push = (side2) => {
                const edge = side2 > 0 ? bb[a1] : bb[a0], v = edge + side2;
                for (let u = u0; u <= u1; u++) {
                  const e = cellAt(edge, u);
                  if (type[e] !== FLOOR) continue;
                  const i = cellAt(v, u);
                  type[i] = FLOOR;
                  sid[i] = sid[e];
                  plan.spaces[sid[e]].area++;
                  bMoved.add(sid[e]);
                }
                if (side2 > 0) bb[a1]++;
                else bb[a0]--;
              };
              const pull = (side2) => {
                const edge = side2 > 0 ? bb[a1] : bb[a0];
                for (let u = u0; u <= u1; u++) {
                  const i = cellAt(edge, u);
                  if (type[i] === FLOOR) {
                    plan.spaces[sid[i]].area--;
                    bMoved.add(sid[i]);
                    type[i] = OUT;
                    sid[i] = -1;
                  }
                }
                if (side2 > 0) bb[a1]--;
                else bb[a0]++;
              };
              const depth = () => bb[a1] - bb[a0] + 1;
              const ctr = n - 1 >> 1, onLine = o.sym && o.sym.includes(ax) && bb[a0] <= ctr && bb[a1] >= n - 1 - ctr;
              if (onLine) {
                while (d >= 2 && canPush(1) && canPush(-1)) {
                  push(1);
                  push(-1);
                  d -= 2;
                }
                while (d <= -2 && depth() - 2 >= 5) {
                  pull(1);
                  pull(-1);
                  d += 2;
                }
              } else {
                for (const side2 of backFirst) while (d > 0 && canPush(side2)) {
                  push(side2);
                  d--;
                }
                while (d < 0 && depth() > 5) {
                  pull(backFirst[0]);
                  d++;
                }
              }
              if (d > 0 && !follows.has(b)) bLines.push({ ax, ids: rooms.map((s) => s.id), k: d });
              bSized.push({ b, ax, key, target });
              continue;
            }
            const len = (s) => box.get(s.id)[a1] - box.get(s.id)[a0] + 1, own = (s) => want.get(s.id)?.[key] > 0;
            const set2 = (s, v) => want.set(s.id, { w: 0, l: 0, ...want.get(s.id), [key]: v });
            const free = rooms.filter((s) => !own(s)).sort((p, q3) => len(q3) - len(p) || p.id - q3.id);
            bSized.push({ b, ax, key, target });
            if (!free.length) continue;
            const lens = new Map(free.map((s) => [s, fit(len(s))]));
            let delta = target - (rooms.length - 1);
            for (const s of rooms) delta -= own(s) ? want.get(s.id)[key] : lens.get(s);
            if (delta > 0) lens.set(free[0], lens.get(free[0]) + delta);
            for (let guard = 0; delta < 0 && guard < 50; guard++) {
              const s = [...lens.keys()].filter((q3) => lens.get(q3) > 5).sort((p, q3) => lens.get(q3) - lens.get(p))[0];
              if (!s) break;
              let take = Math.min(-delta, lens.get(s) - 5);
              if (o.odd) take -= take % 2;
              if (take <= 0) break;
              lens.set(s, lens.get(s) - take);
              delta += take;
            }
            for (const [s, v] of lens) set2(s, v);
          }
          box = boxOf();
        }
        bBlds = blds;
        bMain = mainOf;
        if (follows.size) bldTwins = [...follows].map(([t, b]) => ({ name: names[mainOf(blds.get(t)).id], of: names[mainOf(blds.get(b)).id] }));
      }
      if (o.sym && want.size) {
        const flips = o.sym.length > 1 ? [[1, 0], [0, 1], [1, 1]] : o.sym[0] === "x" ? [[1, 0]] : [[0, 1]];
        const follow = /* @__PURE__ */ new Map();
        for (const id of [...want.keys()].sort((a, b) => a - b)) {
          if (follow.has(id)) continue;
          let i = 0;
          while (i < N && !(type[i] === FLOOR && sid[i] === id)) i++;
          if (i >= N) continue;
          const x = i % W2, z = i / W2 | 0;
          for (const [fx, fz] of flips) {
            const j = at(fx ? W2 - 1 - x : x, fz ? L - 1 - z : z), t = sid[j];
            if (type[j] !== FLOOR || t < 0 || t === id || follow.has(t) || plan.spaces[t].kind === "corridor") continue;
            follow.set(t, id);
            want.set(t, { ...want.get(id) });
          }
        }
        if (follow.size) sizeTwins = [...follow].map(([t, id]) => ({ name: names[t], of: names[id] }));
      }
      if (want.size || o.grow || bLines.length || bMoved.size) {
        let r = sizeRooms({ W: W2, L, type, sid, spaces: plan.spaces, mask, sym: o.sym, ground: plan.ground, links: plan.links }, want);
        for (const id of bMoved) r.changed.add(id);
        if ((r.short.length || o.grow || bLines.length) && !mask && !atrium && !o.castle) {
          const changed = r.changed;
          for (let round = 0; round < 3 && (r.short.length || !round && (o.grow || bLines.length)); round++) {
            const st = stretchRooms({ W: W2, L, type, sid, spaces: plan.spaces, sym: o.sym, ground: plan.ground }, want, MAX_PLOT, round ? [] : [...o.grow || [], ...bLines]);
            if (!st) break;
            ({ W: W2, L, type, sid } = st);
            N = W2 * L;
            plan.W = W2;
            plan.L = L;
            plan.ground = st.ground;
            grew = { w: (grew?.w || 0) + st.gw, l: (grew?.l || 0) + st.gl };
            for (const s of plan.spaces) if (s.area) changed.add(s.id);
            r = sizeRooms({ W: W2, L, type, sid, spaces: plan.spaces, mask, sym: o.sym, ground: plan.ground, links: plan.links }, want);
            for (const id of r.changed) changed.add(id);
          }
          r.changed = changed;
        }
        const full = (n, ax) => n + (o.sym && o.sym.includes(ax) ? 2 : 1) > MAX_PLOT;
        const atMax = (sh) => sh.want.w > sh.w && full(W2, "x") || sh.want.l > sh.l && full(L, "z");
        if (r.short.some(atMax) && !o.castle) {
          const miss = (sh) => sh.reduce((n, q3) => n + (q3.want.w ? Math.abs(q3.want.w - q3.w) : 0) + (q3.want.l ? Math.abs(q3.want.l - q3.l) : 0), 0);
          const changed = r.changed;
          for (let tries = 0; tries < 8 && r.short.some(atMax); tries++) {
            let kept = false;
            for (const sh of r.short.filter(atMax)) {
              for (const x of blockers(sh.id, want)) {
                const snap = [type.slice(), sid.slice(), plan.spaces.map((q3) => [q3.area, q3.rects]), plan.links.map((lk) => ({ ...lk }))];
                const gone = dropRoom(x, want);
                if (gone) {
                  const r2 = sizeRooms({ W: W2, L, type, sid, spaces: plan.spaces, mask, sym: o.sym, ground: plan.ground, links: plan.links }, want);
                  if (miss(r2.short) < miss(r.short)) {
                    for (const id of r2.changed) changed.add(id);
                    for (const g of gone) changed.add(g.into);
                    r = r2;
                    (sizeRemoved = sizeRemoved || []).push(...gone.map((g) => ({ name: names[g.id], for: names[sh.id] })));
                    kept = true;
                    break;
                  }
                }
                type.set(snap[0]);
                sid.set(snap[1]);
                snap[2].forEach(([a, rc], k) => {
                  plan.spaces[k].area = a;
                  plan.spaces[k].rects = rc;
                });
                plan.links.length = 0;
                plan.links.push(...snap[3]);
              }
              if (kept) break;
            }
            if (!kept) break;
          }
          r.changed = changed;
        }
        if (bSized.length) {
          const box = /* @__PURE__ */ new Map();
          for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) {
            const x = i % W2, z = i / W2 | 0, b = box.get(sid[i]);
            if (!b) box.set(sid[i], { x0: x, x1: x, z0: z, z1: z });
            else {
              b.x0 = Math.min(b.x0, x);
              b.x1 = Math.max(b.x1, x);
              b.z0 = Math.min(b.z0, z);
              b.z1 = Math.max(b.z1, z);
            }
          }
          const out = /* @__PURE__ */ new Map();
          for (const { b, key, target } of bSized) {
            const rooms = bBlds.get(b).filter((s) => box.has(s.id));
            if (!rooms.length) continue;
            const w = Math.max(...rooms.map((s) => box.get(s.id).x1)) - Math.min(...rooms.map((s) => box.get(s.id).x0)) + 1;
            const l = Math.max(...rooms.map((s) => box.get(s.id).z1)) - Math.min(...rooms.map((s) => box.get(s.id).z0)) + 1;
            const e = out.get(b) || { name: names[bMain(bBlds.get(b)).id], w, l, want: { w: 0, l: 0 } };
            e.want[key] = target;
            out.set(b, e);
          }
          const off = [...out.values()].filter((e) => e.want.w && e.want.w !== e.w || e.want.l && e.want.l !== e.l);
          if (off.length) bldShort = off;
        }
        oddMoved = r.changed.size > 0;
        if (r.walls.length) {
          oddWalls = new Uint8Array(N);
          for (const i of r.walls) oddWalls[i] = 1;
        }
        reoutline(r.changed);
        sized = { want, names, byAll };
      }
    }
    if (o.odd) {
      const r = oddRooms({ W: W2, L, type, sid, spaces: plan.spaces, mask, sym: o.sym, ground: plan.ground, links: plan.links, pin: sized ? new Set(sized.want.keys()) : null });
      oddLeft = r.even.length;
      oddMoved = oddMoved || r.changed.size > 0;
      if (r.walls.length) {
        oddWalls = oddWalls || new Uint8Array(N);
        for (const i of r.walls) oddWalls[i] = 1;
      }
      reoutline(r.changed);
    }
    if (sized) {
      const box = /* @__PURE__ */ new Map();
      for (let i = 0; i < N; i++) if (type[i] === FLOOR && sized.want.has(sid[i])) {
        const x = i % W2, z = i / W2 | 0, b = box.get(sid[i]);
        if (!b) box.set(sid[i], { x0: x, x1: x, z0: z, z1: z });
        else {
          b.x0 = Math.min(b.x0, x);
          b.x1 = Math.max(b.x1, x);
          b.z0 = Math.min(b.z0, z);
          b.z1 = Math.max(b.z1, z);
        }
      }
      sizeShort = [];
      for (const [id, w] of sized.want) {
        const b = box.get(id), gw = b ? b.x1 - b.x0 + 1 : 0, gl = b ? b.z1 - b.z0 + 1 : 0;
        if (sized.byAll.has(id)) {
          const fit = (v) => v > 0 ? o.odd && !(v % 2) ? v + 1 : v | 0 : 0, aw = fit(o.all.w | 0), al = fit(o.all.l | 0);
          if (aw && gw < aw || al && gl < al) sizeShort.push({ name: sized.names[id], w: gw, l: gl, want: { w: aw, l: al }, all: true });
        } else if (w.w && gw !== w.w || w.l && gl !== w.l) sizeShort.push({ name: sized.names[id], w: gw, l: gl, want: w });
      }
    }
    function blockers(id, want) {
      const near = /* @__PURE__ */ new Set();
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
        const i = at(x, z);
        if (type[i] === FLOOR) continue;
        for (const [a, b] of [[i - 1, i + 1], [i - W2, i + W2]]) {
          if (type[a] !== FLOOR || type[b] !== FLOOR) continue;
          const t = sid[a] === id ? sid[b] : sid[b] === id ? sid[a] : -1;
          if (t >= 0 && t !== id) near.add(t);
        }
      }
      return [...near].filter((t) => {
        const q3 = plan.spaces[t];
        return q3.kind !== "corridor" && q3.kind !== "hub" && q3.area > 0 && !want.has(t);
      }).sort((a, b) => plan.spaces[a].area - plan.spaces[b].area);
    }
    function dropRoom(x, want) {
      const gaps = /* @__PURE__ */ new Map();
      for (let z = 1; z < L - 1; z++) for (let xx = 1; xx < W2 - 1; xx++) {
        const i = at(xx, z);
        if (type[i] === FLOOR) continue;
        for (const [a, b] of [[i - 1, i + 1], [i - W2, i + W2]]) {
          if (type[a] !== FLOOR || type[b] !== FLOOR) continue;
          const t2 = sid[a] === x ? sid[b] : sid[b] === x ? sid[a] : -1;
          if (t2 < 0 || t2 === x || want.has(t2)) continue;
          if (!gaps.has(t2)) gaps.set(t2, /* @__PURE__ */ new Set());
          gaps.get(t2).add(i);
        }
      }
      if (!gaps.size) return null;
      const room2 = (t2) => plan.spaces[t2].kind !== "corridor";
      const [t] = [...gaps].sort((p, q3) => room2(q3[0]) - room2(p[0]) || q3[1].size - p[1].size)[0];
      const pairs = [[x, t]];
      if (o.sym) {
        const flips = o.sym.length > 1 ? [[1, 0], [0, 1], [1, 1]] : o.sym[0] === "x" ? [[1, 0]] : [[0, 1]];
        const cellOf = (id) => {
          for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === id) return i;
          return -1;
        };
        const cx = cellOf(x), ct = cellOf(t);
        for (const [fx, fz] of flips) {
          const m = (i) => at(fx ? W2 - 1 - i % W2 : i % W2, fz ? L - 1 - (i / W2 | 0) : i / W2 | 0);
          const x2 = sid[m(cx)], t2 = sid[m(ct)];
          if (x2 >= 0 && t2 >= 0 && x2 !== x && x2 !== t2 && !want.has(x2) && !want.has(t2) && !pairs.some((p) => p[0] === x2)) pairs.push([x2, t2]);
        }
      }
      for (const [a, b] of pairs) {
        for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === a) sid[i] = b;
        for (let z = 1; z < L - 1; z++) for (let xx = 1; xx < W2 - 1; xx++) {
          const i = at(xx, z);
          if (type[i] === FLOOR) continue;
          for (const [p, q3] of [[i - 1, i + 1], [i - W2, i + W2]]) if (type[p] === FLOOR && type[q3] === FLOOR && sid[p] === b && sid[q3] === b) {
            type[i] = FLOOR;
            sid[i] = b;
            break;
          }
        }
        plan.spaces[b].area = 0;
        for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === b) plan.spaces[b].area++;
        plan.spaces[a].area = 0;
        plan.spaces[a].rects = [];
        const seen2 = /* @__PURE__ */ new Set(), keep = [];
        for (const lk of plan.links) {
          const l2 = { ...lk, a: lk.a === a ? b : lk.a, b: lk.b === a ? b : lk.b };
          if (l2.a === l2.b) continue;
          const k = Math.min(l2.a, l2.b) + "," + Math.max(l2.a, l2.b);
          if (seen2.has(k)) continue;
          seen2.add(k);
          keep.push(l2);
        }
        plan.links.length = 0;
        plan.links.push(...keep);
      }
      return pairs.map(([a, b]) => ({ id: a, into: b }));
    }
    function reoutline(ids) {
      for (const id of ids) {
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
      const line = (c) => side2 === "N" || side2 === "S" ? c.z : c.x, at2 = new Map(cands.map((c) => [`${line(c)}|${c.t}`, c]));
      const runOf = (c) => {
        let lo2 = c.t, hi2 = c.t;
        const same3 = (t) => {
          const q3 = at2.get(`${line(c)}|${t}`);
          return q3 && q3.s === c.s;
        };
        while (same3(lo2 - 1)) lo2--;
        while (same3(hi2 + 1)) hi2++;
        return [lo2, hi2];
      };
      const need = Math.min(o.corridor, 6), len = (c) => {
        const [a, b] = runOf(c);
        return b - a + 1;
      };
      const most = Math.max(...cands.map(len)), fits = cands.filter((c) => len(c) >= Math.min(need, most));
      const c0 = fits.slice().sort((a, b) => score(a) - score(b))[0];
      let [lo, hi] = runOf(c0);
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
      plot: [W2, L],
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
      ...sizeShort ? { sizeShort } : {},
      ...grew ? { grew } : {},
      ...sizeTwins ? { sizeTwins } : {},
      ...sizeRemoved ? { sizeRemoved } : {},
      ...bldShort ? { bldShort } : {},
      ...bldTwins ? { bldTwins } : {},
      ...plan.moat ? { moat: plan.moat, bridge: plan.bridge || null } : {},
      ...plan.castleFell ? { castleFell: plan.castleFell } : {},
      ...plan.necro ? { necro: plan.necro } : {}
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
          const room2 = (t2) => plan.spaces[t2].kind !== "corridor";
          const [t, cells] = [...gaps].sort((p, q3) => room2(q3[0]) - room2(p[0]) || q3[1].size - p[1].size)[0];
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
    uniqueNames(spaces).forEach((n, k) => {
      spaces[k].name = n;
    });
  }
  function uniqueNames(spaces) {
    const count = {};
    for (const s of spaces) if (s.kind !== "corridor") count[s.name] = (count[s.name] || 0) + 1;
    const idx = {};
    return spaces.map((s) => {
      if (s.kind === "corridor" || count[s.name] < 2) return s.name;
      idx[s.name] = (idx[s.name] || 0) + 1;
      return `${s.name} ${idx[s.name]}`;
    });
  }

  // ../../docs/js/massing.js
  var massingApplies = (S) => !!S.massing && S.massing !== "none" && (S.floors | 0) > 1 && !!STYLES[S.style] && !STYLES[S.style].district && !STYLES[S.style].repeat && !STYLES[S.style].pyramid && !STYLES[S.style].tomb;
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
  var roomKey = (f, name) => f ? `F${f + 1}|${name}` : name;
  function roomSizes(S, f = 0, field = "size") {
    const pre = f ? `F${f + 1}|` : "", mine = (k) => f ? k.startsWith(pre) : !/^F\d+\|/.test(k);
    let out = null;
    for (const [k, ov] of Object.entries(S.roomOverrides || {})) {
      const z = ov && ov[field];
      if (!z || !mine(k) || !((z.w | 0) > 0 || (z.l | 0) > 0)) continue;
      const shown3 = k.slice(pre.length);
      const renamed = Object.entries(S.roomNames || {}).find(([o, n]) => mine(o) && n === shown3);
      (out = out || {})[renamed ? renamed[0].slice(pre.length) : shown3] = { w: z.w | 0, l: z.l | 0 };
    }
    return out;
  }
  var buildingSizes = (S) => STYLES[S.style]?.district && !STYLES[S.style]?.castle ? roomSizes(S, 0, "bsize") : null;
  function floorPlan(S, k) {
    if (STYLES[S.style]?.necropolis) S = { ...S, style: "pyramid" };
    const fp = (S.floorPlans || [])[k - 1];
    const pav = S.style === "pavilion" || !!(STYLES[S.style] && STYLES[S.style].district);
    if (STYLES[S.style] && (STYLES[S.style].district || STYLES[S.style].repeat)) return { own: false, style: S.style, rooms: S.rooms, seed: S.seed | 0, roomShape: S.roomShape || "rect" };
    return { own: true, style: S.style === "cross" ? "grid" : S.style, rooms: pav ? S.rooms : Math.max(3, S.rooms - 2 * k), seed: pav ? S.seed | 0 : (S.seed | 0) + 1e3 * k, ...fp || {}, roomShape: fp && fp.roomShape || S.roomShape || "rect" };
  }
  var hangFrom = (S) => Math.max(1, (S.floors | 0) - 1 - ((S.seed | 0) >> 1 & 1));
  function floorLays(S, bump = []) {
    if (STYLES[S.style]?.tomb) return { lays: tombLays(S), noWell: false, rise: null, atriumCut: false };
    if (STYLES[S.style]?.pyramid) {
      const { lays: lays2, well: well2 } = STYLES[S.style].necropolis ? necropolisLays(S, bump) : pyramidLays(S, bump);
      return { lays: detailMargin(S, { lays: lays2, rise: null }).lays, noWell: well2 === false, rise: null, atriumCut: false };
    }
    const pad = S.floors > 1 && !STYLES[S.style]?.castle && !stairTowersOn(S) ? Math.max(0, Math.min(6, S.overhang | 0)) : 0;
    let r = stack(S, bump, pad, null);
    for (let it = 0; it < 3 && S.floors > 1 && !STYLES[S.style]?.castle && !STYLES[S.style]?.district; it++) {
      const add = upperLines(r.lays, pad);
      if (!add.length) break;
      const lines2 = [...r.lines || [], ...add], next = stack(S, bump, pad, lines2);
      if (sizeMiss(S, next.lays) >= sizeMiss(S, r.lays)) break;
      r = next;
      r.lines = lines2;
    }
    const { lays, well, rise, atriumCut } = r;
    const st = detailMargin(S, addStairTowers(S, lays, rise));
    return { lays: st.lays, noWell: well === false, rise: st.rise, atriumCut };
  }
  function tombLays(S) {
    const top = generate({ ...S, tombLevel: 0 });
    const geo = tombGeom(S, top.W, top.L), lays = [];
    if (geo.ok) for (let j = geo.D; j >= 1; j--) lays.push({ ...generate({ ...S, tombLevel: j }), floor: geo.D - j });
    lays.push({ ...top, floor: lays.length });
    lays.tomb = geo;
    return lays;
  }
  var floorToFloor = (S) => Math.max(3, S.storeyH | 0 || 6) + 1 + (S.service && (S.floors | 0) > 1 && !STYLES[S.style]?.castle && !STYLES[S.style]?.pyramid ? Math.max(2, Math.min(6, S.serviceH | 0 || 2)) + 1 : 0);
  var pyramidInset = (S) => {
    const plan = pyramidPlanOf(S), rise = floorToFloor(S);
    if (plan === "true") return rise;
    if (pyramidSteep(plan)) return Math.max(3, Math.ceil(rise / 2));
    return Math.max(3, Math.min(12, S.terraceDepth | 0 || 6), pyramidTriple(S, plan) ? rise + 2 : 0);
  };
  function pyramidLays(S, bump) {
    const all = (g2) => !g2.type.some((t, i) => t === OUT && i % g2.W > 0 && i % g2.W < g2.W - 1 && i >= g2.W && i < g2.W * (g2.L - 1));
    let g = generate({ ...S });
    if (!all(g)) g = generate({ ...S }, new Uint8Array(g.W * g.L).fill(1));
    for (let i = 0; i < g.W * g.L; i++) if (g.type[i] === OUT) {
      g.type[i] = WALL;
      g.sid[i] = -1;
    }
    g.floor = 0;
    const lays = [g], plan = pyramidPlanOf(S), inset = pyramidInset(S), least = floorToFloor(S) + 8;
    let well = (S.floors | 0) > 1 && (S.atrium | 0) > 1 ? atriumVoid(g) || false : null, atrium = S.atrium | 0;
    for (let k = 1; k < (S.floors | 0); k++) {
      const n = k * inset, w = g.W - 2 * n, l = g.L - 2 * n;
      if (Math.min(w, l) < least) break;
      const fp = floorPlan(S, k);
      const b = well && well.box, n2 = k + 1 < (S.floors | 0) && Math.min(w, l) - 2 * inset >= least ? n + inset : n;
      if (b && (b.x0 - n2 < 9 || g.W - 1 - n2 - b.x1 < 9 || b.z0 - n2 < 9 || g.L - 1 - n2 - b.z1 < 9)) atrium = Math.min(atrium, k);
      const rooms = Math.max(1, Math.round((S.rooms | 0) * w * l / (g.W * g.L)));
      const at = (pr) => generateUpper(
        { ...S, ...pr, rooms, roomShape: fp.roomShape, seed: fp.seed + 104729 * (bump[k] || 0), entrances: pr.entrances || ["N", "S", "E", "W"] },
        lays[k - 1],
        12,
        { inset: n, atrium: well && k < atrium ? well.void : null }
      );
      let up = at({});
      const need = pyramidStairSides(S, plan);
      const last = k + 1 >= (S.floors | 0) || Math.min(w, l) - 2 * inset < least;
      if (pyramidTempleRoom(S, plan) && last) up = at({ pyramidRooms: "chambers", templeRoom: plan === "ziggurat" ? "shrine" : true, entrances: need.length ? need : S.symmetric ? ["S", "N", "E", "W"] : (symAxes(S, g.W, g.L) || []).includes("z") ? ["S", "N"] : ["S"] });
      else if (!up.spaces.some((s) => s.area > 0 && s.kind !== "corridor") || up.entrances.length < 2 || need.some((s) => !up.entrances.some((e) => e.side === s))) up = at({ pyramidRooms: "chambers" });
      up.sideDoors = up.entrances;
      up.entrances = [];
      for (let z = n; z < g.L - n; z++) for (let x = n; x < g.W - n; x++) {
        const i = x + z * g.W;
        if (up.type[i] === OUT) {
          up.type[i] = WALL;
          up.sid[i] = -1;
        }
      }
      up.floor = k;
      lays.push(up);
    }
    lays.pyramid = { plan, inset, top: lays.length > 1 ? pyramidTopOf(S, plan) : pyramidFaced(plan) ? "capstone" : "flat", box: { x0: 0, z0: 0, x1: g.W - 1, z1: g.L - 1 } };
    const stair = pyramidFront(S, plan) && lays.length > 1;
    const pad = stair ? frontStairReach(lays.length, inset, floorToFloor(S), pyramidTriple(S, plan) ? TRIPLE_LAND : 0) + 1 : plan === "nubian" ? 8 : plan === "tombworld" ? 6 : S.pyramidEntrance ? 4 : 0;
    if (pad) {
      const out = lays.map((l) => ({ ...padLay(l, pad), floor: l.floor }));
      out.pyramid = { ...lays.pyramid, pad, box: { x0: pad, z0: pad, x1: g.W - 1 + pad, z1: g.L - 1 + pad } };
      if (well) well = { ...well, void: well.void && padMask(well.void, g.W, g.L, pad), box: well.box && { x0: well.box.x0 + pad, z0: well.box.z0 + pad, x1: well.box.x1 + pad, z1: well.box.z1 + pad } };
      return { lays: out, well };
    }
    return { lays, well };
  }
  function necropolisLays(S, bump) {
    let W2 = Math.max(48, Math.min(MAX_PLOT, S.width | 0)), L = Math.max(48, Math.min(MAX_PLOT, S.length | 0));
    if (S.oddRooms) {
      W2 = oddSize(W2);
      L = oddSize(L);
    }
    const ring = S.enclosure === "double" ? 6 : S.enclosure === "single" ? 3 : 1;
    let P = Math.round(Math.min(W2, L) * 0.5), core = null;
    for (let t = 0; t < 4; t++) {
      const pw = (W2 - P) % 2 ? P + 1 : P, pl = (L - P) % 2 ? P + 1 : P;
      core = pyramidLays({ ...S, style: "pyramid", width: pw, length: pl, perimeterWall: false, mirrorAxis: "x" }, bump);
      const CW2 = core.lays[0].W, CL2 = core.lays[0].L;
      const over = Math.max(CW2 - (W2 - 2 * (ring + 8)), CL2 - (L - 2 * ring - 8 - 24));
      if (over <= 0 || P <= 25) break;
      P = Math.max(25, P - over - 1);
    }
    const g0 = core.lays[0], CW = g0.W, CL = g0.L, pad = core.lays.pyramid.pad | 0;
    if ((W2 - CW) % 2) W2 += W2 < MAX_PLOT ? 1 : -1;
    if ((L - CL) % 2) L += L < MAX_PLOT ? 1 : -1;
    const ox = (W2 - CW) / 2, oz = S.necroPlace === "back" ? ring + 2 : Math.max(ring + 2, Math.round((L - CL) * 0.35));
    const axes2 = symAxes({ ...S, style: "necropolis" }, W2, L) || [];
    const plan = core.lays.pyramid.plan, side2 = plan === "tombworld" ? 2 : !S.symmetric && pad > 2 && (plan === "nubian" ? g0.entrances.some((e) => e.side === "S") : pyramidTriple(S, plan)) ? pad - 2 : 0;
    const D = generate({
      ...S,
      width: W2,
      length: L,
      symmetric: false,
      mirror: false,
      roomShape: "rect",
      necro: { core: { x0: ox + side2, z0: oz, x1: ox + CW - 1 - side2, z1: oz + CL - 1 }, axes: axes2 }
    });
    const nD = D.spaces.length;
    const lays = core.lays.map((l, k) => {
      const m = offsetLay(l, W2, L, ox, oz, k ? 0 : nD);
      m.floor = l.floor;
      if (k) return m;
      const type = D.type.slice(), sid = D.sid.slice();
      for (let i = 0; i < W2 * L; i++) if (m.type[i] !== OUT) {
        type[i] = m.type[i];
        sid[i] = m.sid[i];
      }
      return {
        ...D,
        type,
        sid,
        floor: 0,
        noHalls: false,
        spaces: [...D.spaces, ...m.spaces],
        doors: [...D.doors, ...m.doors],
        entrances: [...D.entrances, ...m.entrances],
        courts: [...D.courts, ...m.courts],
        unreachable: [...D.unreachable, ...m.unreachable],
        warnings: [...D.warnings || [], ...m.warnings || []],
        oddLeft: (D.oddLeft || 0) + (m.oddLeft || 0) || void 0
      };
    });
    lays.pyramid = { ...core.lays.pyramid, box: { x0: ox + pad, z0: oz + pad, x1: ox + CW - 1 - pad, z1: oz + CL - 1 - pad }, necropolis: true };
    let well = core.well;
    if (well) well = { ...well, void: well.void && offMask(well.void, CW, CL, W2, L, ox, oz), box: well.box && { x0: well.box.x0 + ox, z0: well.box.z0 + oz, x1: well.box.x1 + ox, z1: well.box.z1 + oz } };
    return { lays, well };
  }
  var offMask = (m, w, l, W2, L, ox, oz) => {
    const out = new Uint8Array(W2 * L);
    for (let i = 0; i < m.length; i++) out[i % w + ox + ((i / w | 0) + oz) * W2] = m[i];
    return out;
  };
  var padMask = (m, W2, L, d) => {
    const W22 = W2 + 2 * d, out = new Uint8Array(W22 * (L + 2 * d));
    for (let i = 0; i < m.length; i++) out[i % W2 + d + ((i / W2 | 0) + d) * W22] = m[i];
    return out;
  };
  var frontStairReach = (n, inset, rise, land = 0) => Math.max(0, -frontStairProfile(n, inset, rise, land).from);
  function sizeMiss(S, lays) {
    let n = 0;
    lays.forEach((l, k) => {
      if (k && l === lays[k - 1]) return;
      for (const e of l.sizeShort || []) n += (e.want.w ? Math.abs(e.want.w - e.w) : 0) + (e.want.l ? Math.abs(e.want.l - e.l) : 0);
      for (const name of Object.keys(roomSizes(S, k) || {})) if (!l.spaces.some((q) => q.area > 0 && ((q.origName || q.name) === name || q.name === name))) n += 1e3;
    });
    return n;
  }
  function upperLines(lays, pad) {
    const out = [];
    lays.forEach((l, k) => {
      if (!k || l === lays[k - 1]) return;
      for (const e of l.sizeShort || []) {
        const s = l.spaces.find((q) => (q.origName || q.name) === e.name || q.name === e.name);
        if (!s || !s.box) continue;
        if (e.want.w > e.w) out.push({ ax: "x", lo: s.box.x0 - pad, hi: s.box.x1 - pad, k: e.want.w - e.w });
        if (e.want.l > e.l) out.push({ ax: "z", lo: s.box.z0 - pad, hi: s.box.z1 - pad, k: e.want.l - e.l });
      }
    });
    return out;
  }
  function stack(S, bump, pad, lines2) {
    const lays = [];
    let well = null;
    const float = S.style === "pavilion" && S.floors > 1 && !!S.floatBridges;
    const grow = lines2 && lines2.length ? { growLines: lines2 } : {};
    const withHalls = float ? padLay(generate({ ...S, roomSizes: roomSizes(S, 0), buildingSizes: buildingSizes(S), ...grow }), pad) : null;
    let rise = null;
    let atrium = S.atrium | 0, atriumCut = false;
    for (let k = 0; k < S.floors; k++) {
      const fp = k ? floorPlan(S, k) : null;
      if (k && S.style === "tower" && S.hangTurrets !== false && k === hangFrom(S)) {
        const l2 = padLay(generate({ ...S, hang: 1, roomSizes: roomSizes(S, k) }), pad);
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
      if (!k) l = padLay(generate({ ...S, noHalls: float, roomSizes: roomSizes(S, 0), buildingSizes: buildingSizes(S), ...grow }), pad);
      else if (!opt.keep) l = generateUpper({ ...S, style: fp.style, rooms: fp.rooms, roomShape: fp.roomShape, seed: fp.seed + 104729 * (bump[k] || 0), roomSizes: roomSizes(S, k) }, below, 12, opt);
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
    return { lays, well, rise, atriumCut };
  }
  function detailMargin(S, { lays, rise }) {
    const district2 = !!STYLES[S.style]?.district, grand = !!S.grandEntrance && !district2, wall = !!S.perimeterWall && !STYLES[S.style]?.necropolis;
    const pairs = S.obelisks === "pairs" && !district2;
    if (STYLES[S.style]?.castle || !(S.machicolations || S.bartizans || S.talus || S.taludTablero || grand || wall || pairs)) return { lays, rise };
    const need = wall ? district2 ? 2 : 10 : grand ? 4 : pairs ? 3 : S.bartizans ? 2 : 1;
    let m = need;
    for (const l of new Set(lays)) for (let i = 0; i < l.W * l.L; i++) if (l.type[i] !== OUT) {
      const x = i % l.W, z = i / l.W | 0;
      m = Math.min(m, x, z, l.W - 1 - x, l.L - 1 - z);
    }
    const foot = wall && lays.pyramid?.pad && !district2 ? 6 - 1 : 0;
    const d = Math.max(0, need - m, foot);
    let out = lays, pr = rise;
    if (d > 0) {
      const padded = /* @__PURE__ */ new Map();
      out = lays.map((l) => {
        if (!padded.has(l)) padded.set(l, { ...padLay(l, d), floor: l.floor });
        return padded.get(l);
      });
      Object.assign(out, Object.fromEntries(Object.entries(lays).filter(([k]) => !/^\d+$/.test(k))));
      if (out.pyramid?.box) {
        const b = out.pyramid.box;
        out.pyramid = { ...out.pyramid, box: { x0: b.x0 + d, z0: b.z0 + d, x1: b.x1 + d, z1: b.z1 + d } };
      }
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
      const room2 = o.keep.reduce((a, v) => a + v, 0);
      const rooms = Math.max(1, Math.min(fp.rooms, Math.round(fp.rooms * room2 / groundArea)));
      const up = (st, n = rooms, shape = fp.roomShape) => generateUpper({ ...S, style: st, rooms: n, roomShape: shape, seed: fp.seed + 104729 * (bump[k] || 0), roomSizes: roomSizes(S, k) }, below, 12, o);
      let l = up(fp.style);
      for (const st of ["grid", "spine", "cross", 1]) {
        if (fill(l) >= room2 * 0.4) break;
        const g = st === 1 ? up("grid", 1, "rect") : up(st);
        if (fill(g) > fill(l)) l = g;
      }
      if (!best || fill(l) > fill(best)) best = l;
      if (fill(best) > 0) break;
    }
    return best;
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
    [SHAPE.slab]: (x, y) => y < 0,
    // the lower half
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
        const n = at(x + d[0], y + d[1], z + d[2]);
        if (d[1] < 0 && (y === 0 || y === model.floorY && !n)) continue;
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
      if (opts.symmetric && !lays.pyramid?.necropolis ? !isSymmetric(l) : (opts.mirror || opts.symmetric) && !isMirrored(l, "x") && !isMirrored(l, "z")) out.push(`${name} is not symmetric`);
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
    const i = x - box.x0, j = z - box.z0, Lx = lineDist(n, S), Lz = lineDist(m, S);
    const da = Lx[i] ?? toLine(n, S, i), db = Lz[j] ?? toLine(m, S, j);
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
  var toLine = (n, S, i) => Math.min(...[...lines(n, S)].map((p) => Math.abs(p - i)));
  var DISTS = /* @__PURE__ */ new Map();
  function lineDist(n, S) {
    const k = `${n}|${S}`;
    let d = DISTS.get(k);
    if (!d) DISTS.set(k, d = Array.from({ length: n }, (_, i) => toLine(n, S, i)));
    return d;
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
    { key: "spire", label: "Tower roofs", hint: "The spires over circular rooms with wizard tower roofs, and pyramid roofs; left unset, each tower takes its room's accent colour", spire: true },
    { key: "worn", label: "Worn blocks", hint: "The worn blocks Decay sets into a pyramid's faces and outside walls; left unset, the Base block", worn: true }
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
    worn: "base",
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
    { key: "spire", label: "Tower roofs", role: "spire", dirs: ["each"], hint: "The spires over round rooms with wizard tower roofs, and pyramid roofs" }
  ];
  var GRADIENT_DIRS = { up: "Up the whole build", outside: "Over the whole outside, ground to roof", storey: "Up each storey", floor: "One step per floor", each: "Up each one on its own", out: "Out from the middle of each room", across: "West to east", along: "North to south" };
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
  function build(layIn, cfg, palette2, roomAccent) {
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
    const pyrBody = Array.isArray(layIn) && layIn.pyramid || null, shell = !!pyrBody && pyramidFaced(pyrBody.plan);
    const PT = pyrBody ? pyrBody.top : null, KF = !shell ? -1 : PT === "temple" || PT === "comb" ? N - 2 : N - 1;
    const capped = !!pyrBody && !shell && (PT === "capstone" || PT === "platform");
    const PB = pyrBody && pyrBody.box || null, inPB = (x, z) => !PB || x >= PB.x0 && x <= PB.x1 && z >= PB.z0 && z <= PB.z1;
    const tomb = Array.isArray(layIn) && layIn.tomb || null;
    const keep = tomb ? /* @__PURE__ */ new Set() : null;
    const topH = (s) => {
      if (shell && KF === N - 1) return Math.max(3, cfg.storeyH | 0 || 6);
      if (capped) return lays[N - 1].spaces.some((q) => q.temple && q.area) ? cfg.hubH : cfg.roomH;
      if (s.pylon) return Math.min(40, (cfg.hubH | 0) + 8);
      const k = s.like || s.kind;
      return k === "hub" ? cfg.hubH : k === "corridor" ? cfg.corrH : cfg.roomH;
    };
    const maxTop = Math.max(...lays[N - 1].spaces.filter((s) => s.area > 0).map(topH), 3);
    const lowH = Math.max(3, cfg.storeyH | 0 || 6);
    const BF = cfg.basement && !tomb ? Math.max(2, cfg.basementH | 0) + 1 : 0;
    const CN = tomb ? 0 : Math.max(0, Math.min(4, cfg.cryptLevels | 0)), CR = 6, CY = CN * CR;
    const MD = lay.moat && STYLES[cfg.style]?.castle ? 3 : 0;
    const WD = cfg.water && (lay.ground || (lay.courts || []).length) || lay.necro?.lake ? 2 : 0;
    const HC = cfg.hiddenChamber && pyrBody && !cfg.basement && !CN ? 5 : 0;
    const F2 = Math.max(BF + CY, MD, WD, HC);
    const G2 = cfg.service && N > 1 && !STYLES[cfg.style]?.castle && !STYLES[cfg.style]?.pyramid && !tomb ? Math.max(2, Math.min(6, cfg.serviceH | 0 || 2)) + 1 : 0;
    const rise = lowH + 1 + G2;
    const storeys = [];
    const TC = tomb ? 2 : 0;
    for (let k = 0, y = F2; k < N; k++, y += rise) storeys.push({ k, y: y + (k === N - 1 ? TC : 0), top: k === N - 1, h: k === N - 1 ? maxTop : lowH, lay: lays[k] });
    const faceUp = (c) => !pyrBody ? 0 : Math.floor(c / pyrBody.inset) * rise + Math.ceil(c % pyrBody.inset * rise / pyrBody.inset);
    const domes = cfg.roundRoof === "dome" && !shell && !capped, spires = cfg.roundRoof === "spire" && !shell && !capped;
    const domeRise = (sp) => Math.min(20, Math.round(sp.round.r + 0.5));
    const castleStyle = !!STYLES[cfg.style]?.castle;
    const roofSlopes = [];
    const NO_SERDAB = "No room had a plain stretch of wall for a serdab: make the rooms larger.";
    const coffin = /* @__PURE__ */ new Set();
    const faceCells = /* @__PURE__ */ new Set();
    const pyrLaid = [];
    const crest = new Uint8Array(W2 * L);
    const pointed = (sp) => castleStyle && cfg.towerRoof === "spire" && !!sp.tower && sp.area > 0;
    const flatTop = (sp) => castleStyle && cfg.towerRoof === "battlements" && !!sp.tower;
    const tombPyr = !!tomb && tomb.entrance === "pyramid";
    const pyrOn = cfg.pyramidRoof === "smooth" || cfg.pyramidRoof === "stepped" || tombPyr;
    const pyr = (sp) => !!sp.satellite && sp.area > 0 || pyrOn && !shell && sp.area > 0 && !sp.round && (!!sp.tower || !!sp.stairTower || sp.kind === "hub") && (!tomb || !!sp.tombStairTop) && !(sp.temple && PT === "comb") && !(capped && (!PB || inPB(sp.box.x0, sp.box.z0)));
    const pyrRise = (sp) => Math.ceil((Math.min(sp.box.x1 - sp.box.x0, sp.box.z1 - sp.box.z0) + 3) / 2) + 4;
    const rad = (sp) => sp.round ? sp.round.r : Math.min(sp.box.x1 - sp.box.x0 + 1, sp.box.z1 - sp.box.z0 + 1) / 2;
    const rDist = (sp, x, z) => {
      if (sp.round) return segDist(x, z, sp.round);
      const b = sp.box, dx = Math.abs(x - (b.x0 + b.x1 + 1) / 2), dz = Math.abs(z - (b.z0 + b.z1 + 1) / 2);
      return sp.shape === "octagon" ? Math.max(dx, dz, 0.705 * (dx + dz)) : Math.max(dx, dz);
    };
    const spireRise = (sp) => Math.min(56, Math.round(rad(sp) * 3.2 + 3));
    const maxRise = Math.max(
      0,
      ...lays.flatMap((l) => l.spaces.filter((s) => s.area > 0 && (s.round && (domes || spires) || pointed(s) || pyr(s))).map((sp) => pyr(sp) ? pyrRise(sp) : spires || pointed(sp) ? spireRise(sp) + 5 : domeRise(sp))),
      cfg.bartizans ? 4 : 0,
      PT === "comb" || cfg.roofCombs ? 9 : 0,
      // a temple's roof comb, or any roof's
      capped ? Math.ceil((Math.min(PB.x1 - PB.x0, PB.z1 - PB.z0) + 1) / 2 - (N - 1) * pyrBody.inset) + 2 : 0
    );
    const H = Math.max(
      storeys[N - 1].y + maxTop + 4 + maxRise,
      // walls, roof, parapet and a merlon above it
      shell ? storeys[0].y + lowH + 3 + faceUp(Math.ceil((Math.min(PB.x1 - PB.x0, PB.z1 - PB.z0) + 1) / 2)) + (pyrBody.plan === "tombworld" ? 6 : 0) : 0
    );
    const vox = new Uint16Array(W2 * L * H);
    const pal = [null], palKey = /* @__PURE__ */ new Map();
    const idx = (x, y, z) => x + W2 * (z + L * y);
    const grads = Object.entries(cfg.gradients || {}).filter(([k, g]) => GRADIENT_PARTS.some((p) => p.key === k) && g && g.steps && g.steps.length);
    const partOf2 = grads.length ? new Uint8Array(W2 * L * H) : null;
    const objOf = grads.length ? new Int16Array(W2 * L * H) : null, tagV = grads.length ? new Uint16Array(W2 * L * H) : null;
    const PART = Object.fromEntries(GRADIENT_PARTS.map((p, i) => [p.key, i + 1]));
    const wallOut = grads.some(([k, g]) => k === "wall" && g.dir === "outside");
    const towersOwn = grads.some(([k]) => k === "towerWall");
    const wallPart = (round, exterior) => round && !(wallOut && exterior && !towersOwn) ? "towerWall" : "wall";
    const mark = partOf2 ? (x, y, z, part, obj) => {
      if (y < 0 || y >= H) return;
      const i = idx(x, y, z);
      partOf2[i] = PART[part];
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
    const plainRef = /* @__PURE__ */ new Map();
    const ref2 = (r, sh) => {
      if (!r) return 0;
      if (!sh) {
        const c = plainRef.get(r);
        if (c !== void 0) return c;
      }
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
      if (!sh) plainRef.set(r, palKey.get(k));
      return palKey.get(k);
    };
    const AC = cfg.shapes !== false;
    const cren = { "1-1": [1, 1], "2-1": [2, 1], "3-2": [3, 2] }[cfg.crenels] || (cfg.crenels !== "plain" && STYLES[cfg.style]?.castle ? [1, 1] : null);
    const shaped = (name, sh, s) => ref2(palette2[name] || palette2[FALLBACK[name]], sh && { ...sh, cut: name });
    let curAcc = accs[0];
    const roleBlock = (name, s) => {
      if (s != null && curAcc && curAcc[s]) {
        if (name === "accent" && curAcc[s].accent) return curAcc[s].accent;
        if (name === "bar" && curAcc[s].bar) return curAcc[s].bar;
      }
      return palette2[name] || palette2[FALLBACK[name]];
    };
    const role = (name, s) => ref2(roleBlock(name, s));
    const shapedRole = (name, s, sh) => ref2(roleBlock(name, s), sh && { ...sh, cut: name });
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
    if (shell || capped && PT === "capstone") pyramidFaces();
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
            setAbs(x, top, z, cfg.courtLights && onGrid(x, z) ? ref2(palette2.light) : ref2(palette2.glass));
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
    const under = new Int16Array(W2 * L).fill(BF ? CY : F2);
    const crypt = HC ? hiddenChamber() : null;
    if (crypt && !flight(0, F2, plans[0], plans[0], () => role("wall"), crypt, crypt.core) && !ladder(0, F2, plans[0], plans[0], crypt, crypt.core))
      warnings.push("The hidden chamber has no way down: the core had no room for stairs or a ladder. Make the core larger.");
    const ladders = [];
    const unjoined = [];
    if (BF && !flight(CY, F2 - CY, plans[0], plans[0], () => role("subWall"), sub)) {
      if (ladder(CY, F2 - CY, plans[0], plans[0], sub)) {
        ladders.push(-1);
        warnings.push("No room had space for the basement stairs, so a ladder leads down instead. Make rooms larger or lower the basement for stairs.");
      } else warnings.push("There is no way into the basement. Make rooms larger or lower the basement.");
    }
    if (tomb) tombStairs();
    for (let k = 0; k < N - 1 && !tomb; k++) {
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
    const crypts = CN ? digCrypts() : [];
    for (const sv of services) {
      const rail = ref2(palette2.rail || palette2.glass);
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
    if (cfg.taludTablero) taludPlinth();
    else if (cfg.talus) talus();
    if (cfg.grandEntrance && (!STYLES[cfg.style]?.district || castleStyle)) grandEntrance();
    if (lay.wall) perimeterWall();
    if (lay.necro) necropolisGrounds();
    const joined = cfg.districtCauseway && STYLES[cfg.style]?.district && !castleStyle && !lay.necro ? districtCauseway() : null;
    if (AC) for (const st of storeys) {
      curAcc = accs[st.k];
      shapes(st);
    }
    for (const st of storeys) {
      curAcc = accs[st.k];
      floorDesign(st);
    }
    curAcc = accs[0];
    if (pyrBody) pyramidInside();
    if (tomb) {
      for (const st of storeys) if (!st.top) {
        curAcc = accs[st.k];
        const burial = cfg.sarcophagus && st.k === 0 ? plans[0].spaces.find((s) => s.area > 0 && s.name === "Burial Chamber") : null;
        if (burial && !sarcophagus(st, burial)) warnings.push("The burial chamber has no room for a sarcophagus: make the plot larger, or its floor plain.");
        tombPillars(st);
        tombWells(st);
        niches(st);
        if (cfg.tombDetails) {
          corbels(st);
          falseDoors(st);
        }
      }
      if (cfg.serdab && !storeys.some((st) => !st.top && (curAcc = accs[st.k], serdab(st)))) warnings.push(NO_SERDAB);
      curAcc = accs[0];
      tombWayBack();
    }
    if (cfg.corbelCeilings) {
      for (const st of storeys) {
        curAcc = accs[st.k];
        corbels(st);
      }
      curAcc = accs[0];
    }
    if (cfg.wallNiches && !tomb && !(pyrBody && cfg.tombDetails)) {
      for (const st of storeys) {
        curAcc = accs[st.k];
        niches(st, true);
      }
      curAcc = accs[0];
    }
    if (cfg.lightSlot && pyrBody && !pyramidFront(cfg, pyrBody.plan) && pyrBody.plan !== "nubian") lightSlots();
    if (cfg.roofCombs) roofCombs();
    if (castle) gatehouse();
    if (roofSlopes.length) fixRoofEdges();
    if (pyrLaid.length) {
      fixPyramids();
      if (roofSlopes.length) fixRoofEdges();
    }
    const chips = cfg.decay && pyrBody ? decay() : null;
    if (grads.length) gradients();
    const water = { pools: 0, fountains: 0, canals: 0, bridges: 0, courts: 0, moat: 0, cells: 0 };
    if (WD && cfg.water) waterFeatures(water);
    if (moat && cfg.moatWater) floodMoat(water);
    if (lay.necro?.lake) sacredLake(water);
    if (cfg.obelisks && cfg.obelisks !== "off") obelisks();
    if (cfg.ridgeLines && !noLights) ridgeLines();
    const earth = tomb ? tombEarth() + tombSurface() : cfg.groundFill && BF + CY > 0 && !MD ? fillEarth() : moat ? moat.earth : 0;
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
      floorY: tomb ? storeys[N - 1].y : F2,
      tomb: tomb && { levels: N - 1, hall: tomb.hall, entrance: tomb.entrance },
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
      water,
      causeway: joined,
      subY: CY,
      crypts,
      wedges: shell ? wedges() : []
    };
    model.counts = new Uint32Array(pal.length);
    {
      const c = model.counts, vv = model.vox;
      for (let i = 0; i < vv.length; i++) c[vv[i]]++;
    }
    const chipped = (s) => [[0, 0, 0], ...D4.map(([, dx, dz]) => [dx, 0, dz]), [0, 1, 0], [0, -1, 0]].some(([dx, dy, dz]) => chips.has(idx(s.x + dx, s.y + dy, s.z + dz)));
    model.seams = AC ? slopeSeams(model).filter((s) => !chips || !chipped(s)) : [];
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
          if (!canGlow(r)) r = [palette2.sidewalk, palette2.plaza].find(canGlow);
        }
        return r ? ref2({ ...r, glow: true, flags: r.flags & ~4, label: `Glowing ${r.label || r.id}` }) : role("light");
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
      const Y = st.y, ground = st.k === 0, buried = !!tomb && !st.top;
      const doorFloor = tomb ? st.top : ground;
      const P = plans[st.k], up = plans[st.k + 1];
      const { SID: SID2, owner, entrance, sid, spaces: spaces2 } = P, T2 = P.T;
      const wallTop = new Int16Array(W2 * L).fill(-1);
      const Tk = (x, z) => {
        const t = T2(x, z);
        return !doorFloor && t === DOOR && entrance[at(x, z)] ? WALL : t;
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
      const spireOf = new Int16Array(W2 * L).fill(-1), spired = [], pyramids = [];
      if (domes || spires || pyrOn || pointed({ tower: true, area: 1 }) || spaces2.some((q) => q.satellite)) for (const sp of spaces2) {
        if (!sp.area || !(sp.round || pointed(sp) || pyr(sp)) || flatTop(sp) && !pyr(sp)) continue;
        const cells = [];
        for (let i = 0; i < W2 * L; i++) if (sid[i] === sp.id && P.type[i] === FLOOR) cells.push(i);
        if (up && cells.some((i) => isB(up.type[i]) || up.type[i] === VOID)) continue;
        if (pyr(sp)) {
          for (const i of cells) spireOf[i] = sp.id;
          pyramids.push(sp);
          domed.add(sp.id);
          continue;
        }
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
          const v = y === top && crown ? ref2(palette2.glass) : y === top && cfg.ceilingLights && onGrid(x, z) ? role("light", s) : role("ceiling", s);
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
          if (!up || !isB(up.type[at(x, z)]) && up.type[at(x, z)] !== VOID) set2(x, h2 + 1, z, cfg.ceilingLights && onGrid(x, z) ? role("light") : ref2(palette2.glass));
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
            set2(x, 1, z, ref2(palette2.rail || palette2.glass));
          } else {
            set2(x, 0, z, f);
            if (f === role("floor", s)) mark(x, Y, z, "floor", s);
          }
          const glassRoof = bridge(sp) && (!up || !isB(up.type[at(x, z)]));
          if (domeOf[at(x, z)] >= 0) dome(x, z, h2, s);
          else if (spireOf[at(x, z)] >= 0) {
          } else if (!(up && up.type[at(x, z)] === VOID)) {
            const c = cfg.ceilingLights && lightAt(sp, x, z) ? role("light", s) : glassRoof ? ref2(palette2.glass) : role("ceiling", s);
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
        const exterior = n4.includes(OUT), court = n4.includes(COURT), lookOut = exterior && !buried;
        wallTop[at(x, z)] = Y + h + 1;
        const open = !(shell && st.k <= KF) && !(capped && st.top) && !buried && (st.top || !isB(up.type[at(x, z)]));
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
        const slabCut = cut && cut.side && (lo === OUT || lo === COURT || lo === VOID || sameBelow) && !(st.k === 0 && HC);
        set2(x, 0, z, slabCut ? shapedRole("base", own, cut.side) : role("base", own));
        if (exterior) outMark(x, Y, z, own);
        for (let y = 1; y <= h; y++) {
          let r;
          if (cut && cut.side) {
            const band = y === 1 ? "skirting" : trimOn && h >= 5 && y === h - 1 ? "trim" : cfg.bands && h >= 6 && (y === 2 || y === h - 1) ? "accent" : null;
            r = band ? shapedRole(band, band === "trim" ? null : own, cut.side) : shaped("slope", cut.side);
          } else if (corner) r = role("pillar", own);
          else if (glassWall) r = ref2(palette2.glass);
          else if (jamb && y <= dhJ + 1) r = role("frame", own);
          else if (y === h - 1 && trimOn && h >= 5) r = role("trim");
          else if (y === h - 1 && cfg.bands && h >= 6) r = role("accent", own);
          else if (isBar && y <= h - 1) r = role("bar", own);
          else if (y === 1) r = role("skirting", own);
          else if (trimOn && h >= 5 && y === h - 1) r = role("trim");
          else if (cfg.bands && h >= 6 && (y === 2 || y === h - 1)) r = role("accent", own);
          else if (court && !exterior && cfg.courtWindows && winCol && y >= 3 && y <= h - 2) r = role("glass", own);
          else if (lookOut && winCol && cfg.windows === "slots" && y >= mid - 1 && y <= mid + 2) r = role("window", own);
          else if (lookOut && winCol && cfg.windows === "tall" && y >= 3 && y <= h - 2) r = role("window", own);
          else if (lookOut && winCol && (cfg.windows === "arrow" || cfg.windows === "cross") && y >= mid - 1 && y <= mid + 1) r = role("window", own);
          else if (lookOut && crossArm && y === mid) r = role("window", own);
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
      for (const sp of pyramids) pyramid(sp);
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
          let room2 = true;
          for (let dz = -1; dz <= 1 && room2; dz++) for (let dx = -1; dx <= 1; dx++) {
            const x = mx + dx, z = mz + dz;
            if (!inb(x, z) || Tk(x, z) !== OUT && !(x === cx2 && z === cz2) || up && isB(up.type[at(x, z)])) {
              room2 = false;
              break;
            }
          }
          if (!room2) return;
          const roof = ref2(palette2.spire || roleBlock("accent", s));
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
        const roof = ref2(palette2.spire || roleBlock("accent", s));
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
          setAbs(c.x, B2 + c.lo, c.z, hidden(roleBlock(palette2.spire ? "spire" : "accent", s)));
        }
      }
      function pyramid(sp) {
        const s = sp.id, B2 = Y + spaceH(sp) + 1, b = sp.box;
        const roofB = palette2.spire || roleBlock("accent", s), roof = ref2(roofB);
        const smooth = (tombPyr || (sp.satellite ? cfg.pyramidRoof === "smooth" || shell && cfg.pyramidFaces !== "stepped" && cfg.pyramidRoof !== "stepped" : cfg.pyramidRoof === "smooth")) && AC;
        let course = /* @__PURE__ */ new Set();
        for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
          if (!inb(x, z)) continue;
          const i = at(x, z), t = Tk(x, z);
          if (spireOf[i] === s || (t === WALL || t === DOOR) && adj(x, z).every((q) => q === s)) course.add(i);
        }
        const has = (x, z, c) => inb(x, z) && c.has(at(x, z));
        let k = 0, top = null;
        while (course.size && B2 + k < H) {
          const c = course;
          const inner = new Set([...c].filter((i) => D4.every(([, dx, dz]) => has(i % W2 + dx, (i / W2 | 0) + dz, c))));
          for (const i of c) {
            if (inner.has(i)) continue;
            const x = i % W2, z = i / W2 | 0;
            const outs = D4.filter(([, dx, dz]) => !has(x + dx, z + dz, c)).map(([d]) => d);
            let sh = null;
            const corner = outs.length === 2 && OPP[outs[0]] !== outs[1];
            const below = k === 0 && vox[idx(x, B2 - 1, z)] ? pal[vox[idx(x, B2 - 1, z)]] : null;
            if (k === 0 && spireOf[i] === s) sh = null;
            else if (smooth && below && below.shape != null) sh = corner ? cornerCap(OPP[outs[0]], OPP[outs[1]]) : null;
            else if (smooth && outs.length === 1) sh = wedgeUp(OPP[outs[0]]);
            else if (smooth && corner) sh = cornerOutUp(OPP[outs[0]], OPP[outs[1]]);
            if (sh) {
              setAbs(x, B2 + k, z, ref2(roofB, { ...sh, cut: "spire" }));
              pyrLaid.push([x, B2 + k, z, roof, s]);
            } else {
              setAbs(x, B2 + k, z, roof);
              mark(x, B2 + k, z, "spire", s);
            }
          }
          if (k === 0) for (const i of inner) {
            const x = i % W2, z = i / W2 | 0;
            if (spireOf[i] !== s) continue;
            let edge = false;
            for (let dz = -1; dz <= 1 && !edge; dz++) for (let dx = -1; dx <= 1; dx++) if (!inb(x + dx, z + dz) || spireOf[at(x + dx, z + dz)] !== s) {
              edge = true;
              break;
            }
            if (edge) {
              setAbs(x, B2, z, roof);
              mark(x, B2, z, "spire", s);
            }
          }
          if (!inner.size) top = c;
          course = inner;
          k++;
        }
        if (top && top.size === 1) {
          const i = [...top][0], x = i % W2, z = i / W2 | 0, y = B2 + k - 1;
          setAbs(x, y, z, roof);
          mark(x, y, z, "spire", s);
          setAbs(x, y + 1, z, role("pillar", s));
          setAbs(x, y + 2, z, role("pillar", s));
          setAbs(x, y + 3, z, role("bar", s));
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
    function wedges() {
      return storeys.filter((st) => st.k > 0 && st.k <= KF).map((st) => {
        const walk = new Uint8Array(W2 * L), P = plans[st.k], Pb = plans[st.k - 1];
        for (let i = 0; i < W2 * L; i++) if (P.type[i] === OUT && Pb.type[i] === FLOOR && inPB(i % W2, i / W2 | 0)) walk[i] = 1;
        return { y: st.y, walk };
      });
    }
    function pyramidFaces() {
      const P0 = plans[capped ? N - 1 : 0], B2 = capped ? storeys[N - 1].y + topH({}) + 1 : storeys[0].y + lowH + 1;
      const up = capped ? (c) => c : faceUp, stop = !shell || PT === "capstone" ? Infinity : KF * pyrBody.inset;
      const smooth = cfg.pyramidFaces !== "stepped" && AC;
      const caseB = palette2.spire || palette2.slope || palette2.base, capB = (shell && pyrBody.plan === "tombworld" ? null : cfg.capstoneBlock === "gold" ? palette2.gold : cfg.capstoneBlock === "glass" ? palette2.window || palette2.glass : cfg.capstoneBlock === "accent" ? palette2.accent : null) || palette2.bar || caseB;
      const cap = cfg.capstoneSize === "3" ? 2 : cfg.capstoneSize === "7" ? 4 : 3, bands = cfg.faceBands | 0;
      const channels = shell && pyrBody.plan === "tombworld", ridgeB = channels ? palette2.bar || caseB : cfg.cornerRidges ? palette2.frame || palette2.base : null;
      const courses = [];
      let course = /* @__PURE__ */ new Set();
      for (let i = 0; i < W2 * L; i++) if (P0.type[i] !== OUT && inPB(i % W2, i / W2 | 0)) course.add(i);
      const has = (x, z, c) => inb(x, z) && c.has(at(x, z));
      const inner = (c) => new Set([...c].filter((i) => D4.every(([, dx, dz]) => has(i % W2 + dx, (i / W2 | 0) + dz, c))));
      while (course.size && B2 + up(courses.length) < H) {
        courses.push(course);
        course = inner(course);
      }
      const flat = channels && stop === Infinity && courses.length > 6 ? courses.length - 4 : Infinity;
      courses.forEach((c, k0) => {
        if (k0 > stop || k0 > flat) return;
        const top = stop === Infinity && k0 >= courses.length - cap && flat === Infinity, ring = channels && k0 > 0 && k0 < flat && k0 % pyrBody.inset === 0;
        const face = top ? capB : bands && k0 % bands === bands - 1 && palette2.accent || caseB, core = k0 + 1 < courses.length ? courses[k0 + 1] : /* @__PURE__ */ new Set();
        const ka = up(k0), kb = k0 === stop ? ka : Math.max(ka, up(k0 + 1) - 1);
        for (const i of c) {
          const k = kb, x = i % W2, z = i / W2 | 0;
          if (core.has(i)) {
            if (k0 === flat) {
              setAbs(x, B2 + k, z, ref2(caseB));
              mark(x, B2 + k, z, "spire", -1);
            }
            continue;
          }
          const outs = D4.filter(([, dx, dz]) => !has(x + dx, z + dz, c)).map(([d]) => d);
          const corner = outs.length === 2 && OPP[outs[0]] !== outs[1], ridge = !!ridgeB && corner && !top;
          const blk = ridge ? ridgeB : ring ? palette2.bar || caseB : face, full = ref2(blk), low = ridge ? ridgeB : face, under2 = ref2(low);
          const tint = (b) => b === caseB || top && b === capB;
          for (let q = ka; q < kb; q++) {
            setAbs(x, B2 + q, z, under2);
            if (tint(low)) mark(x, B2 + q, z, "spire", -1);
            faceCells.add(idx(x, B2 + q, z));
          }
          faceCells.add(idx(x, B2 + k, z));
          const below = vox[idx(x, B2 + k - 1, z)] ? pal[vox[idx(x, B2 + k - 1, z)]] : null;
          const sh = !smooth ? null : outs.length === 1 ? wedgeUp(OPP[outs[0]]) : corner ? below && below.shape != null ? cornerCap(OPP[outs[0]], OPP[outs[1]]) : cornerOutUp(OPP[outs[0]], OPP[outs[1]]) : null;
          if (sh) {
            setAbs(x, B2 + k, z, ref2(blk, { ...sh, cut: "spire" }));
            pyrLaid.push([x, B2 + k, z, full, -1]);
          } else {
            setAbs(x, B2 + k, z, full);
            if (tint(blk)) mark(x, B2 + k, z, "spire", -1);
          }
        }
      });
      if (flat < Infinity) {
        const n = courses.length, y0 = B2 + Math.max(up(flat), up(flat + 1) - 1) + 1;
        [n - 2, n - 2, n - 3, n - 3, n - 2, n - 2, n - 1, n - 1].forEach((q, j) => {
          for (const i of courses[q]) setAbs(i % W2, y0 + j, i / W2 | 0, ref2(j ? capB : caseB));
        });
      }
      if (noLights || capped) return;
      for (const st of storeys) if (st.k > 0) {
        const P = plans[st.k], Pb = plans[st.k - 1];
        for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
          const t = P.type[at(x, z)];
          if (t !== OUT || !isB(Pb.type[at(x, z)]) || Pb.type[at(x, z)] !== FLOOR) continue;
          const d = D4.find(([, dx, dz]) => {
            const u = P.type[at(x + dx, z + dz)];
            return u === WALL || u === DOOR;
          });
          if (!d) continue;
          const along = d[1] ? z - (PB ? (PB.z0 + PB.z1) / 2 : (L - 1) / 2) : x - (PB ? (PB.x0 + PB.x1) / 2 : (W2 - 1) / 2);
          if (Math.round(Math.abs(along)) % S) continue;
          const s = Pb.sid[at(x, z)], v = vox[idx(x, st.y, z)];
          if (v && !emits(v)) setAbs(x, st.y, z, hidden(roleBlock("ceiling", s)));
        }
      }
    }
    function stairRef(asc, hung) {
      const stb = palette2.stairs || palette2.frame;
      const meta = /stairs/i.test(stb.id) ? (stb.meta | 0) & ~7 | asc | (hung ? 4 : 0) : stb.meta | 0;
      const v = ref2({ ...stb, meta });
      pal[v].fixed = true;
      return v;
    }
    function ascOf(d) {
      return { E: 0, W: 1, S: 2, N: 3 }[d];
    }
    function southWall() {
      if (PB) return PB.z1;
      let z = L - 1;
      const x = W2 >> 1;
      while (z > 0 && plans[0].T(x, z) === OUT) z--;
      return z;
    }
    function clearH(st, sp) {
      return st.top && sp ? topH(sp) : lowH;
    }
    function airAt(x, y, z) {
      return y >= 0 && y < H && !vox[idx(x, y, z)];
    }
    function pyrEnts() {
      return (plans[0].lay.entrances || []).filter((e) => e.cells.every(([x, z]) => inPB(x, z)));
    }
    function pyramidInside() {
      if (pyrBody.plan === "true" && cfg.pyramidGallery && N > 1) grandGallery();
      if (cfg.tombDetails) {
        for (const st of storeys) {
          curAcc = accs[st.k];
          corbels(st);
          niches(st);
          falseDoors(st);
        }
        curAcc = accs[0];
      }
      if (pyramidFront(cfg, pyrBody.plan) && N > 1) {
        const sides = pyramidStairSides(cfg, pyrBody.plan), covered = /* @__PURE__ */ new Set();
        for (const s of sides) frontStair(s, covered);
        const ents = pyrEnts();
        if (ents.length && ents.every((e) => covered.has(e))) {
          if (sides.length > 1) warnings.push("The stairs up the sides cover every doorway of the ground floor: add an outside entrance on a side without one (Plan, Outside entrances).");
          else warnings.push("The stair up the front covers the ground floor's only doorway: add another outside entrance (Plan, Outside entrances).");
        }
      } else if (pyrBody.plan === "nubian") pylonChapels();
      else if (pyrBody.plan === "tombworld") {
        portals();
        cornerFins();
      } else if (cfg.pyramidEntrance) entrancePassage();
      if (pyrBody.plan === "temple") taludTablero();
      if (pyrBody.plan === "ziggurat") buttresses();
      if (PT === "comb" && N > 1) roofComb();
      if (PT === "platform" && N > 1) landingPlatform();
      if (shell && KF === N - 1 && cfg.pyramidShafts) shafts();
      if (shell && PT === "capstone" && cfg.relievingChambers) relieving();
      if (cfg.sarcophagus && !storeys.slice().reverse().some((st) => {
        const sp = plans[st.k].spaces.find((s) => s.area > 0 && s.kind === "hub" && inPB(s.box.x0, s.box.z0));
        curAcc = accs[st.k];
        const done = !!sp && sarcophagus(st, sp);
        curAcc = accs[0];
        return done;
      }))
        warnings.push("No core of the pyramid has room for a sarcophagus: make the core larger, or its floor plain.");
      if (cfg.serdab && !serdab(storeys[0])) warnings.push(NO_SERDAB);
    }
    function onPad(st, x, z) {
      return pads.some((p) => p.k === st.k && x >= p.x && x < p.x + p.w && z >= p.z && z < p.z + p.l);
    }
    function sarcophagus(st, sp) {
      const P = plans[st.k], b = sp.box, w = b.x1 - b.x0 + 1, l = b.z1 - b.z0 + 1, occ = used.get(st.y);
      const clear = (x, z, up) => {
        if (P.T(x, z) !== FLOOR || P.SID(x, z) !== sp.id || !vox[idx(x, st.y, z)] || onPad(st, x, z) || occ && occ[at(x, z)]) return false;
        for (let y = 1; y <= up; y++) if (!airAt(x, st.y + y, z)) return false;
        return true;
      };
      for (const long of [5, 3]) for (const alongX of w > l ? [true, false] : [false, true]) {
        const size = (n, k) => (n - k) % 2 ? k + 1 : k, cross = (n) => n % 2 ? 3 : 2;
        const sx = alongX ? size(w, long) : cross(w), sz = alongX ? cross(l) : size(l, long);
        const x0 = b.x0 + (w - sx) / 2, z0 = b.z0 + (l - sz) / 2, x1 = x0 + sx - 1, z1 = z0 + sz - 1;
        let ok = lowH >= 3;
        for (let z = z0 - 1; z <= z1 + 1 && ok; z++) for (let x = x0 - 1; x <= x1 + 1 && ok; x++) ok = clear(x, z, x >= x0 && x <= x1 && z >= z0 && z <= z1 ? 3 : 2);
        if (!ok) continue;
        for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) {
          coffin.add(at(x, z) + W2 * L * st.k);
          if (x < x0 || x > x1 || z < z0 || z > z1) continue;
          const end = alongX ? x === x0 || x === x1 : z === z0 || z === z1, mid = Math.abs(alongX ? 2 * z - z0 - z1 : 2 * x - x0 - x1) <= 1;
          setAbs(x, st.y + 1, z, role("frame", sp.id));
          setAbs(x, st.y + 2, z, end ? role("frame", sp.id) : mid && !noLights ? role("bar", sp.id) : role("accent", sp.id));
        }
        return true;
      }
      return false;
    }
    function serdab(st) {
      const P = plans[st.k], occ = used.get(st.y), ax = (symAxes(cfg, W2, L) || []).filter((a) => isMirrored(P.lay, a));
      const fits = ([x, z, dx, dz]) => {
        const id = P.SID(x, z), tx = dz ? 1 : 0, tz = dx ? 1 : 0;
        for (let t = -2; t <= 2; t++) for (let j = -1; j <= 3; j++) {
          const cx2 = x + tx * t - dx * j, cz2 = z + tz * t - dz * j, T2 = P.T(cx2, cz2);
          if (T2 === DOOR) return false;
          if (Math.abs(t) === 2) continue;
          if (j < 0) {
            if (T2 !== WALL) return false;
            continue;
          }
          if (T2 !== FLOOR || P.SID(cx2, cz2) !== id || onPad(st, cx2, cz2) || occ && occ[at(cx2, cz2)] || !vox[idx(cx2, st.y, cz2)] || coffin.has(at(cx2, cz2) + W2 * L * st.k)) return false;
          for (let y = 1; y <= (j < 2 ? 3 : 2); y++) if (!airAt(cx2, st.y + y, cz2)) return false;
        }
        return true;
      };
      const images = (c) => {
        let all = [c];
        if (ax.includes("x")) all = [...all, ...all.map(([x, z, dx, dz]) => [W2 - 1 - x, z, -dx, dz])];
        if (ax.includes("z")) all = [...all, ...all.map(([x, z, dx, dz]) => [x, L - 1 - z, dx, -dz])];
        return [...new Map(all.map((q) => [q.join(), q])).values()];
      };
      const apart = (all) => all.every((a, i) => all.slice(i + 1).every((b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) > 5));
      const rooms = P.spaces.filter((s) => s.area > 0 && (s.kind === "room" || s.kind === "hub") && (tomb || inPB(s.box.x0, s.box.z0))).sort((a, b) => (a.kind === "hub") - (b.kind === "hub") || b.area - a.area || a.id - b.id);
      for (const sp of rooms) {
        const b = sp.box, mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2, spots = [];
        for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) if (P.SID(x, z) === sp.id && P.T(x, z) === FLOOR) {
          for (const [, dx, dz] of D4) if (P.T(x + dx, z + dz) === WALL) spots.push([x, z, dx, dz, dx ? Math.abs(z - mz) : Math.abs(x - mx)]);
        }
        spots.sort((a, c) => a[4] - c[4]);
        for (const s of spots) {
          const all = images(s.slice(0, 4));
          if (!apart(all) || !all.every(fits)) continue;
          for (const [x, z, dx, dz] of all) for (let t = -1; t <= 1; t++) for (let j = 0; j < 2; j++) {
            const cx2 = x + (dz ? t : 0) - dx * j, cz2 = z + (dx ? t : 0) - dz * j, statue = !t && !j, slit = !t && j === 1;
            setAbs(cx2, st.y + 1, cz2, statue ? role("pillar", sp.id) : role("wall", sp.id));
            setAbs(cx2, st.y + 2, cz2, statue ? noLights ? role("pillar", sp.id) : role("bar", sp.id) : slit ? 0 : role("wall", sp.id));
            setAbs(cx2, st.y + 3, cz2, role("frame", sp.id));
          }
          return true;
        }
      }
      return false;
    }
    function lightSlots() {
      const P = plans[0], y = storeys[0].y + Math.max(2, Math.min(cfg.doorH | 0 || 7, lowH - 1)) + 1;
      const core = P.spaces.find((s) => s.area > 0 && s.kind === "hub" && inPB(s.box.x0, s.box.z0));
      let made = 0;
      const front = chapelSides(cfg).map((s) => pyrEnts().find((f) => f.side === s)).filter(Boolean);
      for (const e of front.length ? front : pyrEnts().slice(0, 1)) {
        const [ox, oz] = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[e.side], ts = e.cells.map(([x, z]) => oz ? x : z).sort((a, b) => a - b), n = ts.length;
        const [wx, wz] = e.cells[0], cell = (t, j) => oz ? [t, wz + oz * j] : [wx + ox * j, t];
        const mids = n % 2 ? [ts[(n - 1) / 2]] : [ts[n / 2 - 1], ts[n / 2]], cuts = [];
        let ok = !!core;
        for (const t of mids) {
          let j = 0, met = false, thick = 0;
          for (; ok; j--) {
            const [x, z] = cell(t, j), T2 = P.T(x, z), wall = T2 === WALL || T2 === DOOR;
            if (!inPB(x, z) || !inb(x, z)) {
              ok = false;
              break;
            }
            if (T2 === FLOOR && P.SID(x, z) === core.id) met = true;
            const v = wall ? 0 : vox[idx(x, y, z)];
            if (v) {
              const solid = pal[v].shape == null;
              if (solid && met) break;
              if (solid && (++thick > 3 || /stairs/i.test(pal[v].id) && !(pal[v].meta & 4) || emits(v))) {
                ok = false;
                break;
              }
              cuts.push([x, z, "glass"]);
            } else thick = 0;
            if (wall && met) {
              cuts.push([x, z, "lamp"]);
              break;
            }
            if (wall) cuts.push([x, z, j ? "open" : "glass"]);
          }
          for (let q = 1; q <= 4; q++) {
            const [x, z] = cell(t, q), v = inb(x, z) ? vox[idx(x, y, z)] : 0;
            if (v && pal[v].shape == null && P.T(x, z) === OUT) cuts.push([x, z, "open"]);
          }
        }
        if (!ok) continue;
        for (const [x, z, what] of cuts) setAbs(x, y, z, what === "open" ? 0 : what === "glass" ? ref2(palette2.window || palette2.glass) : noLights ? role("frame") : role("light"));
        made++;
      }
      if (!made) warnings.push("The way from the front doorway to the core is not clear, so there is no light slot: use the pyramid chambers floor plan, or try another seed.");
    }
    function frontStair(s = "S", covered = /* @__PURE__ */ new Set()) {
      const NAME = { S: "south", N: "north", E: "east", W: "west" }, IN = { S: "N", N: "S", E: "W", W: "E" }[s];
      const doorOn = (k) => (k ? plans[k].lay.sideDoors || [] : pyrEnts()).find((e) => e.side === s) || null;
      const door = doorOn(N - 1);
      if (!door) {
        if (s === "S") warnings.push("The top floor has no doorway on its south side, so the pyramid has no stair up the front.");
        else warnings.push(`The top floor has no doorway on its ${NAME[s]} side, so the pyramid has no stair up that side.`);
        return;
      }
      const ns = s === "S" || s === "N", span = (e) => {
        const ts = e.cells.map((c) => ns ? c[0] : c[1]);
        return [Math.min(...ts), Math.max(...ts)];
      };
      const wallAt = () => {
        if (PB) return { S: PB.z1, N: PB.z0, E: PB.x1, W: PB.x0 }[s];
        const m = ns ? W2 >> 1 : L >> 1, T2 = (q2) => ns ? plans[0].T(m, q2) : plans[0].T(q2, m), n = ns ? L : W2;
        if (s === "S" || s === "E") {
          let q2 = n - 1;
          while (q2 > 0 && T2(q2) === OUT) q2--;
          return q2;
        }
        let q = 0;
        while (q < n - 1 && T2(q) === OUT) q++;
        return q;
      };
      const sg = s === "S" || s === "E" ? -1 : 1, w0 = wallAt();
      const cell = (t, d) => ns ? [t, w0 + sg * d] : [w0 + sg * d, t];
      const [x0, x1] = span(door), y0 = storeys[0].y;
      const triple = pyramidTriple(cfg, pyrBody.plan), land = triple ? TRIPLE_LAND : 0;
      const { h, surf, top, from } = frontStairProfile(N, pyrBody.inset, rise, land);
      const fill = role("base"), step = stairRef(ascOf(IN), false), lamp = noLights ? fill : role("light");
      for (let d = from; d < top; d++) {
        const hd = h.get(d), sd = surf(d), prev = d > from ? h.get(d - 1) : 0, next = h.get(d + 1), yTop = y0 + hd;
        for (let t = x0 - 1; t <= x1 + 1; t++) {
          const [x, z] = cell(t, d), bal = t < x0 || t > x1;
          for (let y = d < 0 ? y0 : y0 + sd + 1; y < yTop; y++) setAbs(x, y, z, fill);
          if (hd > sd || d < 0 || prev < hd || bal) setAbs(x, yTop, z, !bal && prev < hd ? step : fill);
          for (let y = yTop + 1; y <= yTop + 4; y++) setAbs(x, y, z, 0);
          if (bal && next > hd && AC) setAbs(x, yTop, z, shapedRole("base", null, wedgeUp(IN)));
          if (bal && next === hd && prev === hd && (d - from) % 4 === 2 && !(triple && hd === sd)) setAbs(x, yTop + 1, z, lamp);
        }
      }
      if (triple) sideFlights();
      if (pyrBody.plan === "temple") for (const t of [x0 - 1, x1 + 1]) {
        const [x, z] = cell(t, from - 1);
        if (inb(x, z) && airAt(x, y0 + 1, z)) setAbs(x, y0 + 1, z, noLights ? fill : ref2(palette2.bar || palette2.base));
      }
      function sideFlights() {
        const [lo, hi] = ns ? ["W", "E"] : ["N", "S"], out = -land - 1;
        for (const [t0, dt, asc] of [[x0 - 1, -1, hi], [x1 + 1, 1, lo]]) {
          const up = stairRef(ascOf(asc), false);
          for (let j = 0; j < rise; j++) for (let d = j ? out : -land; d < 0; d++) {
            const [x, z] = cell(t0 + dt * j, d), hj = rise - j, bal = d === out;
            if (!inb(x, z)) continue;
            for (let y = y0; y < y0 + hj; y++) setAbs(x, y, z, fill);
            setAbs(x, y0 + hj, z, !bal ? up : AC ? shapedRole("base", null, wedgeUp(asc)) : fill);
            for (let y = y0 + hj + 1; y <= y0 + hj + 4; y++) setAbs(x, y, z, 0);
          }
        }
        const pier = role("pillar"), lintel = role("frame"), yR = y0 + rise + 5;
        for (let t = x0 - 1; t <= x1 + 1; t++) for (let d = out; d <= 0; d++) {
          const [x, z] = cell(t, d), edgeT = t < x0 || t > x1, edgeD = d === out || d === 0;
          if (edgeT && edgeD) for (let y = y0 + rise - (d < 0 ? 1 : 0); y < yR; y++) setAbs(x, y, z, pier);
          const mid = Math.abs(2 * t - x0 - x1) <= 1 && 2 * d === out;
          setAbs(x, yR, z, mid && !noLights ? role("light") : edgeT || edgeD ? lintel : fill);
          if (edgeT && edgeD) setAbs(x, yR + 1, z, fill);
        }
      }
      function tunnel(e, a, b) {
        if (triple) return false;
        if (pyramidStairSides(cfg, pyrBody.plan).length < 2) return false;
        const [cx2, cz2] = e.cells[0];
        let dh = 0;
        while (dh < lowH && airAt(cx2, y0 + 1 + dh, cz2)) dh++;
        if (dh < 2 || !(h.get(-1) >= dh + 1)) return false;
        for (let t = Math.min(a, x0 - 1); t <= Math.max(b, x1 + 1); t++) {
          const [x, z] = cell(t, -1);
          for (let y = y0 + 1; y <= y0 + dh; y++) setAbs(x, y, z, 0);
          if (!vox[idx(x, y0, z)]) setAbs(x, y0, z, fill);
          const v = vox[idx(x, y0 + h.get(-1), z)];
          if ((t < x0 || t > x1) && v && pal[v].shape != null) setAbs(x, y0 + h.get(-1), z, fill);
        }
        for (const t of [Math.min(a, x0 - 1) - 1, Math.max(b, x1 + 1) + 1]) {
          const [x, z] = cell(t, -1);
          if (inb(x, z)) for (let y = y0 + 1; y <= y0 + dh; y++) {
            const v = vox[idx(x, y, z)];
            if (v && pal[v].shape != null) setAbs(x, y, z, fill);
          }
        }
        return true;
      }
      for (let k = 0; k < N - 1; k++) {
        const e = doorOn(k), d = k * pyrBody.inset - 1;
        if (!e || !(h.get(d) > surf(d))) continue;
        const [a, b] = span(e), wide = triple && !k ? rise : 1;
        if (b < x0 - wide || a > x1 + wide) continue;
        if (!k && tunnel(e, a, b)) continue;
        for (const [x, z] of e.cells) for (let y = storeys[k].y + 1; y <= storeys[k].y + lowH; y++) if (airAt(x, y, z)) setAbs(x, y, z, role("wall"));
        if (!k) covered.add(e);
      }
    }
    function taludTablero() {
      const frame = ref2(palette2.frame || palette2.base), fill = role("base");
      for (const st of storeys) {
        if (!st.k) continue;
        const P = plans[st.k], y1 = st.y + 1;
        const yTop = st.y + clearH(st, st.top ? P.spaces.find((s) => s.kind === "hub" && s.area) : null);
        const runs2 = /* @__PURE__ */ new Map();
        for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
          if (P.T(x, z) !== WALL) continue;
          const outs = D4.filter(([, dx2, dz2]) => P.T(x + dx2, z + dz2) === OUT);
          if (outs.length !== 1) continue;
          const [d, dx, dz] = outs[0], nx = x + dx, nz = z + dz;
          let ok = !!vox[idx(nx, st.y, nz)] && !emits(vox[idx(nx, st.y, nz)]);
          for (let y = y1; y <= yTop && ok; y++) if (!vox[idx(x, y, z)] || !airAt(nx, y, nz)) ok = false;
          if (ok) runs2.set(at(nx, nz), d);
        }
        const along = (i, d) => d === "E" || d === "W" ? [i - W2, i + W2] : [i - 1, i + 1];
        for (const [i, d] of [...runs2]) if (along(i, d).some((j) => runs2.get(j) !== d && [...Array(yTop - st.y + 1).keys()].some((t) => vox[idx(j % W2, y1 + t, j / W2 | 0)]))) runs2.delete(i);
        for (const [i, d] of runs2) {
          const x = i % W2, z = i / W2 | 0, tx = d === "E" || d === "W" ? 0 : 1, tz = 1 - tx;
          const post = [-1, 1].some((s) => runs2.get(at(x + s * tx, z + s * tz)) !== d);
          for (let y = y1; y <= yTop; y++) {
            if (post) setAbs(x, y, z, y === yTop || y === y1 + 1 ? frame : fill);
            else if (y === y1) setAbs(x, y, z, AC ? shapedRole("base", null, wedgeUp(OPP[d])) : stairRef(ascOf(OPP[d]), false));
            else if (y === y1 + 1 || y === yTop) setAbs(x, y, z, frame);
          }
        }
      }
    }
    function buttresses() {
      const fill = role("base"), cap = role("frame");
      for (const st of storeys) {
        if (st.top) continue;
        const P = plans[st.k], y1 = st.y + 1, yTop = st.y + lowH, cells = [];
        for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
          if (P.T(x, z) !== WALL || !inPB(x, z)) continue;
          const outs = D4.filter(([, dx2, dz2]) => P.T(x + dx2, z + dz2) === OUT);
          if (outs.length !== 1) continue;
          const [, dx, dz] = outs[0], nx = x + dx, nz = z + dz;
          const m = Math.abs(dx ? 2 * z - PB.z0 - PB.z1 : 2 * x - PB.x0 - PB.x1);
          if (![5, 6, 7, 8].includes(m % 12)) continue;
          let ok = !st.k || !!vox[idx(nx, st.y, nz)];
          for (const o of [-1, 0, 1]) if (P.T(x + (dx ? 0 : o), z + (dx ? o : 0)) === DOOR) ok = false;
          for (let y = y1; y <= yTop && ok; y++) {
            const v = vox[idx(x, y, z)];
            if (!v || pal[v].flags & 1 || [-1, 0, 1].some((o) => !airAt(nx + (dx ? 0 : o), y, nz + (dx ? o : 0)))) ok = false;
          }
          if (ok) cells.push([nx, nz]);
        }
        for (const [x, z] of cells) {
          if (!st.k && !vox[idx(x, st.y, z)]) setAbs(x, st.y, z, fill);
          for (let y = y1; y <= yTop; y++) setAbs(x, y, z, y === yTop ? cap : fill);
        }
      }
    }
    function landingPlatform() {
      const st = storeys[N - 1], P = plans[N - 1], ceil = st.y + topH({}) + 1;
      let x0 = W2, x1 = 0, z0 = L, z1 = 0;
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) if (P.T(x, z) !== OUT) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z);
      }
      const bar = noLights ? role("accent") : ref2(palette2.bar || palette2.accent), R3 = Math.min(x1 - x0, z1 - z0) / 2 - 3;
      for (let z = z0 + 1; z < z1; z++) for (let x = x0 + 1; x < x1; x++) {
        const v = vox[idx(x, ceil, z)], dx = Math.abs(x - (x0 + x1) / 2), dz = Math.abs(z - (z0 + z1) / 2);
        if (!v || emits(v) || pal[v].shape != null || pal[v].flags & 1 || !airAt(x, ceil + 1, z)) continue;
        const corner = Math.min(x - x0, x1 - x) === 2 && Math.min(z - z0, z1 - z) === 2;
        const cross = Math.min(dx, dz) < 1 && Math.max(dx, dz) < 3;
        if (corner || cross) setAbs(x, ceil, z, bar);
        else if (Math.abs(Math.hypot(dx, dz) - R3) < 0.55) setAbs(x, ceil, z, role("accent"));
      }
      const occ = used.get(st.y), full = (x, y, z) => {
        const v = vox[idx(x, y, z)];
        return !!v && !pal[v].fixed && pal[v].shape == null;
      };
      const clear = (x, z, id, trim2 = false) => {
        if (P.T(x, z) !== FLOOR || P.SID(x, z) !== id || occ?.[at(x, z)] || !full(x, st.y, z) || !full(x, ceil, z)) return false;
        for (let y = st.y + 1; y < ceil; y++) {
          const v = vox[idx(x, y, z)];
          if (v && !(trim2 && pal[v].shape != null)) return false;
        }
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.T(x + dx, z + dz) === DOOR || P.T(x + dx, z + dz) === VOID) return false;
        return !pads.some((p) => p.k === N - 1 && x >= p.x - 1 && x <= p.x + p.w && z >= p.z - 1 && z <= p.z + p.l);
      };
      const live = P.spaces.filter((s) => s.area > 0 && s.box).sort((a, b) => (b.kind === "hub") - (a.kind === "hub") || (a.kind === "corridor") - (b.kind === "corridor") || b.area - a.area);
      for (const free of [false, true]) for (const sp of live) for (let z = sp.box.z0; z <= sp.box.z1; z++) for (let x = sp.box.x0; x <= sp.box.x1; x++) {
        if (!clear(x, z, sp.id, !free) || pal[vox[idx(x, ceil, z)]].flags & 1) continue;
        for (const [dx, dz, meta] of [[0, 1, 2], [0, -1, 3], [1, 0, 4], [-1, 0, 5]]) {
          const lx = x - dx, lz = z - dz;
          if (!free && [-2, -1, 1, 2].some((o) => P.T(x + (dz ? o : 0), z + (dx ? o : 0)) !== FLOOR || P.T(x + dx + (dz ? o : 0), z + dz + (dx ? o : 0)) !== WALL)) continue;
          if ((free ? P.T(x + dx, z + dz) !== FLOOR : P.T(x + dx, z + dz) !== WALL) || !clear(lx, lz, sp.id) || P.T(lx - dx, lz - dz) !== FLOOR || !airAt(lx - dx, st.y + 1, lz - dz) || !airAt(lx, ceil + 1, lz)) continue;
          const lv = ref2({ id: "minecraft:ladder", meta, label: "Ladder", color: "8a6a3e", flags: 1 | 4 });
          pal[lv].fixed = true;
          for (let y = st.y + 1; y < ceil; y++) setAbs(x, y, z, role("pillar", sp.id));
          if (emits(vox[idx(x, ceil, z)])) setAbs(x, ceil, z, role("ceiling", sp.id));
          for (let y = st.y + 1; y <= ceil; y++) setAbs(lx, y, lz, lv);
          return;
        }
      }
      warnings.push("The top floor had no room for a ladder up to the landing platform.");
    }
    function ridgeLines() {
      const glowOf = (v) => {
        const p = pal[v];
        if (!p || p.glow || p.light || p.shape == null && p.flags & 1 || p.id === "minecraft:water") return v;
        return p.shape == null ? ref2({ ...p, glow: true, label: `Glowing ${p.label || p.id}` }) : ref2({ ...p, glow: true }, { shape: p.shape, side: p.side, turn: p.turn, cut: p.cut });
      };
      const lit = new Uint8Array(W2 * L * H);
      const glowAt = (x, y, z) => {
        const i = idx(x, y, z);
        if (!lit[i] && vox[i]) {
          vox[i] = glowOf(vox[i]);
          lit[i] = 1;
        }
      };
      const curvy = (P, x, z) => {
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const s = P.SID(x + dx, z + dz);
          if (s >= 0 && P.spaces[s] && (P.spaces[s].round || P.spaces[s].shape === "octagon")) return true;
        }
        return false;
      };
      const colTop = (x, z, y0) => {
        let y = H - 1;
        while (y > y0 && !vox[idx(x, y, z)]) y--;
        return y;
      };
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        let kTop = -1;
        for (let k = 0; k < N; k++) if (plans[k].T(x, z) !== OUT) kTop = k;
        if (kTop < 0) continue;
        for (let k = 0; k <= kTop; k++) {
          const P = plans[k], t = P.T(x, z);
          if (t !== WALL) continue;
          const outs = D4.filter(([, dx, dz]) => !inb(x + dx, z + dz) || P.T(x + dx, z + dz) === OUT).map(([d]) => d);
          const y0 = storeys[k].y, y1 = k < kTop ? storeys[k + 1].y - 1 : colTop(x, z, y0);
          if (outs.length === 2 && OPP[outs[0]] !== outs[1] && !curvy(P, x, z)) for (let y = y0; y <= y1; y++) glowAt(x, y, z);
          if (k === kTop && outs.length) glowAt(x, y1, z);
        }
      }
    }
    function roofCombs() {
      const wallB = role("wall"), cap = noLights ? wallB : ref2(palette2.bar || palette2.wall);
      const district2 = lays.some((l) => l.spaces.some((s) => s.bld != null));
      const flat = (sp) => sp.box && sp.area > 0 && !sp.round && !pyr(sp) && !pointed(sp) && sp.kind !== "corridor" && !sp.temple && !(PT && PT !== "flat" && inPB(sp.box.x0, sp.box.z0));
      const done = /* @__PURE__ */ new Set();
      let made = 0;
      for (let k = N - 1; k >= 0; k--) {
        const P = plans[k], groups = /* @__PURE__ */ new Map();
        for (const sp of P.spaces) if (sp.box && sp.area > 0 && sp.kind !== "corridor") {
          const g = district2 && sp.bld != null ? `b${sp.bld}` : district2 ? `s${sp.id}` : "all";
          if (!groups.has(g)) groups.set(g, []);
          groups.get(g).push(sp);
        }
        for (const [g, list] of groups) {
          if (done.has(g)) continue;
          done.add(g);
          const hubs = list.filter((s) => s.kind === "hub"), top = Math.max(...list.map((s) => s.area));
          for (const sp of hubs.length ? hubs : list.filter((s) => s.area === top)) {
            if (!flat(sp)) continue;
            const b = sp.box;
            let over = false;
            for (let kk = k + 1; kk < N && !over; kk++) for (let z = b.z0; z <= b.z1 && !over; z++) for (let x = b.x0; x <= b.x1; x++) if (plans[kk].T(x, z) !== OUT) {
              over = true;
              break;
            }
            if (over) continue;
            const alongX = b.x1 - b.x0 >= b.z1 - b.z0;
            const a0 = alongX ? b.x0 : b.z0, a1 = alongX ? b.x1 : b.z1, c0 = alongX ? b.z0 : b.x0, c1 = alongX ? b.z1 : b.x1;
            if (a1 - a0 < 6 || c1 - c0 < 2) continue;
            const rows = (c0 + c1) % 2 ? [(c0 + c1 - 1) / 2, (c0 + c1 + 1) / 2] : [(c0 + c1) / 2];
            const xz = (a, c) => alongX ? [a, c] : [c, a];
            const roofAt = (a, c) => {
              const [x, z] = xz(a, c);
              let y = H - 1;
              while (y > storeys[k].y && !vox[idx(x, y, z)]) y--;
              return y;
            };
            let y0 = 0;
            for (const c of rows) for (let a = a0 + 1; a <= a1 - 1; a++) y0 = Math.max(y0, roofAt(a, c));
            if (y0 + 4 >= H) continue;
            for (const c of rows) for (let a = a0 + 1; a <= a1 - 1; a++) {
              const [x, z] = xz(a, c);
              for (let y = roofAt(a, c) + 1; y <= y0; y++) setAbs(x, y, z, wallB);
            }
            for (let t = 0; t < 3; t++) {
              const p0 = a0 + 1 + 2 * t, p1 = a1 - 1 - 2 * t, ya = y0 + 1 + 3 * t;
              if (p1 - p0 < 2 || ya + 2 >= H) break;
              for (const c of rows) for (let a = p0; a <= p1; a++) for (let y = ya; y < ya + 3; y++) {
                const [x, z] = xz(a, c);
                const hole = y === ya + 1 && p1 - p0 >= 4 && Math.min(a - p0, p1 - a) % 2 === 1;
                setAbs(x, y, z, hole ? 0 : y === ya + 2 ? cap : wallB);
              }
            }
            made++;
          }
        }
      }
      if (!made) warnings.push("No building had a flat roof over its core or largest room for a roof comb (round rooms and pyramid roofs get none).");
    }
    function roofComb() {
      const st = storeys[N - 1], P = plans[N - 1], sp = P.spaces.find((s) => s.kind === "hub" && s.area);
      if (!sp) return;
      const b = sp.box, zc = b.z0 + b.z1 >> 1, xc = (b.x0 + b.x1) / 2;
      let y0 = H - 1;
      while (y0 > st.y && !vox[idx(Math.round(xc), y0, zc)]) y0--;
      const wallB = role("wall"), cap = noLights ? wallB : ref2(palette2.bar || palette2.wall);
      const roofAt = (x) => {
        let y = y0;
        while (y > st.y && !vox[idx(x, y, zc)]) y--;
        return y;
      };
      for (let x = b.x0 + 1; x <= b.x1 - 1; x++) for (let y = roofAt(x) + 1; y <= y0; y++) setAbs(x, y, zc, wallB);
      for (let t = 0; t < 3; t++) {
        const x0 = b.x0 + 1 + 2 * t, x1 = b.x1 - 1 - 2 * t, ya = y0 + 1 + 3 * t;
        if (x1 - x0 < 2 || ya + 2 >= H) break;
        for (let x = x0; x <= x1; x++) for (let y = ya; y < ya + 3; y++) {
          const hole = y === ya + 1 && x1 - x0 >= 4 && Math.min(x - x0, x1 - x) % 2 === 1;
          setAbs(x, y, zc, hole ? 0 : y === ya + 2 ? cap : wallB);
        }
      }
    }
    function pylonChapels() {
      const ents = pyrEnts(), sides = chapelSides(cfg), done = [];
      for (const s of sides) {
        const e = ents.find((f) => f.side === s);
        if (e) done.push(e);
      }
      if (!done.length && ents.length) done.push(ents[0]);
      if (!done.length) warnings.push("The ground floor has no outside doorway, so the pyramid has no chapel.");
      for (const e of done) {
        const [ox, oz] = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;
        const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts), [wx, wz] = e.cells[0], y0 = storeys[0].y;
        const cell = (t, j) => [tx ? t : wx + ox * j, tz ? t : wz + oz * j];
        const dh = Math.max(2, Math.min(cfg.doorH | 0 || 7, lowH - 1)), yR = y0 + dh + 1;
        let ok = true;
        for (let j = 1; j <= 7; j++) for (let t = t0 - 4; t <= t1 + 4; t++) {
          const [x, z] = cell(t, j);
          if (!inb(x, z) || plans[0].T(x, z) !== OUT) ok = false;
        }
        if (!ok) {
          warnings.push("There is no room in front of the pyramid for its chapel.");
          continue;
        }
        const wallB = role("wall"), base = role("base"), frame = role("frame"), lamp = noLights ? wallB : role("light");
        for (let j = 1; j <= 7; j++) for (let t = t0 - 4; t <= t1 + 4; t++) {
          const [x, z] = cell(t, j), off = t < t0 ? t0 - t : t > t1 ? t - t1 : 0, tower = j > 5;
          if (!tower && off > 2) continue;
          const wall = tower ? off > 0 : off === 2;
          setAbs(x, y0, z, wall ? base : role("floor"));
          for (let y = y0 + 1; y <= yR + 4; y++) setAbs(x, y, z, 0);
          if (tower) {
            for (let y = y0 + 1; y <= (wall ? yR + 3 : yR + 1); y++) if (wall || y >= yR) setAbs(x, y, z, y === yR + 3 || !wall ? frame : off === 1 || off === 4 ? base : wallB);
            if (wall && j === 7 && (off === 2 || off === 3)) setAbs(x, y0 + Math.min(4, dh), z, off === 2 ? lamp : wallB);
          } else {
            for (let y = y0 + 1; y < yR; y++) if (wall) setAbs(x, y, z, j === 3 && y === y0 + 2 ? lamp : wallB);
            setAbs(x, yR, z, wall ? frame : !noLights && j === 3 && Math.abs(2 * t - t0 - t1) <= 1 ? role("light") : role("ceiling"));
          }
        }
      }
    }
    function portals() {
      const ents = pyrEnts(), done = chapelSides(cfg).map((s) => ents.find((f) => f.side === s)).filter(Boolean);
      if (!done.length && ents.length) done.push(ents[0]);
      if (!done.length) warnings.push("The ground floor has no outside doorway, so the pyramid has no portal.");
      for (const e of done) {
        const [ox, oz] = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;
        const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts), [wx, wz] = e.cells[0], y0 = storeys[0].y;
        const cell = (t, j) => [tx ? t : wx + ox * j, tz ? t : wz + oz * j];
        const dh = Math.max(2, Math.min(cfg.doorH | 0 || 7, lowH - 1)), roof = y0 + dh + 4;
        let ok = true;
        for (let j = 1; j <= 4; j++) for (let t = t0 - 5; t <= t1 + 5; t++) {
          const [x, z] = cell(t, j);
          if (!inb(x, z) || plans[0].T(x, z) !== OUT) ok = false;
        }
        if (!ok) {
          warnings.push("There is no room in front of the pyramid for its portal.");
          continue;
        }
        const body = role("base"), glow = noLights ? body : role("bar");
        for (let j = 1; j <= 4; j++) for (let t = t0 - 5; t <= t1 + 5; t++) {
          const [x, z] = cell(t, j), off = t < t0 ? t0 - t : t > t1 ? t - t1 : 0, wide = j - 1, high = y0 + dh + Math.min(2, j - 1);
          const open = off <= wide, horn = off >= 4;
          setAbs(x, y0, z, open ? role("floor") : body);
          const top = j === 1 ? Math.min(roof, y0 + lowH + 1) : horn && j < 4 ? roof + 3 : roof;
          for (let y = y0 + 1; y <= roof + 3; y++) {
            if (open && y <= high) setAbs(x, y, z, 0);
            else if (y <= top) setAbs(x, y, z, j === 4 && (off === 4 && y < roof || y === high + 1 && off < 4) || horn && y === top && top > roof ? glow : body);
          }
        }
      }
    }
    function cornerFins() {
      const y0 = storeys[0].y, body = role("base"), glow = noLights ? body : role("bar"), h = [0, lowH + 5, lowH + 2, Math.max(2, lowH - 2)];
      for (const [x0, sx] of [[PB.x0, -1], [PB.x1, 1]]) for (const [z0, sz] of [[PB.z0, -1], [PB.z1, 1]]) {
        const cells = [];
        for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) if (a + b && Math.abs(a - b) <= 1) cells.push([x0 + sx * a, z0 + sz * b, Math.max(a, b), a === b]);
        if (cells.some(([x, z]) => !inb(x, z) || plans[0].T(x, z) !== OUT || !airAt(x, y0 + 1, z))) continue;
        for (const [x, z, d, edge] of cells) for (let y = y0; y <= y0 + h[d]; y++) setAbs(x, y, z, edge && y > y0 + (h[d + 1] || 0) ? glow : body);
        for (let y = y0 + 1; y <= y0 + lowH + 1; y++) {
          const v = vox[idx(x0, y, z0)];
          if (v && pal[v].shape != null) setAbs(x0, y, z0, body);
        }
      }
    }
    function decay() {
      const ax = symAxes(cfg, W2, L) || [], gone = /* @__PURE__ */ new Set();
      const fx = (x) => ax.includes("x") ? Math.min(x, W2 - 1 - x) : x, fz = (z) => ax.includes("z") ? Math.min(z, L - 1 - z) : z;
      const hash = (x, y, z, n) => {
        let v = Math.imul(cfg.seed | 0, 2654435761) ^ Math.imul(n, 668265263);
        for (const c of [x, y, z]) {
          v = Math.imul(v ^ c, 1540483477);
          v ^= v >>> 15;
        }
        return ((v ^ v >>> 13) >>> 0) % 1e3;
      };
      const wear = (x, y, z) => hash(fx(x) >> 2, y >> 1, fz(z) >> 2, 1) < 260 ? 380 : 40;
      const picks = ["worn", "pillar", "frame", "wall"].map((n) => roleBlock(n)).filter(Boolean);
      const old = (i) => {
        const p = pal[vox[i]], worn = picks.find((b) => matKey(b) !== matKey(p)) || picks[0];
        vox[i] = p.shape == null ? ref2(worn) : ref2(worn, { shape: p.shape, side: p.side, turn: p.turn, cut: p.cut });
      };
      const plain = (p) => p && !p.glow && !p.light && (p.shape != null || !p.fixed && !(p.flags & 1));
      const caseK = matKey(palette2.spire || palette2.slope || palette2.base), wallK = matKey(palette2.wall);
      for (const i of faceCells) {
        const x = i % W2, z = (i / W2 | 0) % L, y = i / (W2 * L) | 0, p = pal[vox[i]];
        if (!plain(p) || matKey(p) !== caseK) continue;
        const lower = pal[vox[i - W2 * L]], r = hash(fx(x), y, fz(z), 2), w = wear(x, y, z);
        if (p.shape != null && r < w / 6 && lower && lower.shape == null && matKey(lower) === caseK && faceCells.has(i - W2 * L)) {
          vox[i] = 0;
          gone.add(i);
        } else if (r < w) old(i);
      }
      for (const st of storeys) {
        if (shell && st.k > 0 && st.k <= KF) continue;
        const P = plans[st.k];
        for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
          if (P.T(x, z) !== WALL || !inPB(x, z) || !D4.some(([, dx, dz]) => P.T(x + dx, z + dz) === OUT)) continue;
          for (let y = st.y + 1; y <= st.y + (st.top ? maxTop : lowH); y++) {
            const i = idx(x, y, z), p = pal[vox[i]];
            if (plain(p) && p.shape == null && matKey(p) === wallK && hash(fx(x), y, fz(z), 3) < wear(x, y, z)) old(i);
          }
        }
      }
      return gone;
    }
    function entrancePassage() {
      const ents = pyrEnts(), e = ents.find((f) => f.side === "S") || ents[0];
      if (!e) {
        warnings.push("The ground floor has no outside doorway, so it has no entrance passage.");
        return;
      }
      const OUTV = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }, [ox, oz] = OUTV[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;
      const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts), w = t1 - t0 + 1;
      const [wx, wz] = e.cells[0], y0 = storeys[0].y;
      const cell = (t, j) => [tx ? t : wx + ox * j, tz ? t : wz + oz * j];
      const dh = Math.max(2, Math.min(cfg.doorH | 0 || 7, lowH - 1));
      for (let j = 1; j <= 3; j++) for (const t of [t0 - 1, t1 + 1]) {
        const [x, z] = cell(t, j);
        if (!inb(x, z) || plans[0].T(x, z) !== OUT) return;
      }
      const wallB = role("wall"), base = role("base"), plug = role("pillar"), lamp = noLights ? wallB : role("light");
      const lowSide = tx ? "W" : "N", highSide = tx ? "E" : "S";
      for (let j = 1; j <= 3; j++) for (let t = t0 - 1; t <= t1 + 1; t++) {
        const [x, z] = cell(t, j), side2 = t < t0 || t > t1, u = t - t0, m = Math.min(u, w - 1 - u);
        setAbs(x, y0, z, side2 ? base : role("floor"));
        for (let y = y0 + 1; y <= y0 + dh; y++) setAbs(x, y, z, side2 ? j === 2 && y === y0 + 2 ? lamp : wallB : 0);
        if (!side2 && j !== 2) setAbs(x, y0 + dh, z, plug);
        let c = 1;
        for (; c <= Math.ceil(w / 2); c++) {
          const y = y0 + dh + c;
          if (side2 || m < c - 1) setAbs(x, y, z, base);
          else if (m === c - 1) setAbs(x, y, z, u === w - 1 - u ? base : stairRef(ascOf(u < w - 1 - u ? lowSide : highSide), true));
        }
        setAbs(x, y0 + dh + c, z, base);
      }
    }
    function grandGallery() {
      let made = 0;
      const zS = southWall(), gx0 = W2 % 2 ? (W2 - 3) / 2 : W2 / 2 - 1, gx1 = W2 % 2 ? gx0 + 2 : gx0 + 1;
      const wallish = (t) => t === WALL || t === DOOR;
      for (let k = 0; k < N - 1; k++) {
        const P = plans[k], Q = plans[k + 1], st = storeys[k], zD = zS - k * rise, ceil = st.y + lowH + 1;
        let ok = true;
        for (let x = gx0; x <= gx1; x++) if (!wallish(P.T(x, zD)) || !wallish(Q.T(x, zD - rise)) || Q.T(x, zD - rise - 1) !== FLOOR) ok = false;
        for (let i = 1; i < rise && ok; i++) for (let x = gx0; x <= gx1; x++) {
          const z = zD - i;
          if (P.T(x, z) !== FLOOR) ok = false;
          for (let y = st.y + 1; y < ceil && ok; y++) {
            const v = vox[idx(x, y, z)];
            if (v && pal[v].fixed && pal[v].shape == null) ok = false;
          }
        }
        if (!ok) continue;
        const step = stairRef(ascOf("N"), false), rail = ref2(palette2.rail || palette2.glass), hole = [], cleared = [];
        for (let x = gx0; x <= gx1; x++) for (let i = 1; i <= 3; i++) {
          setAbs(x, st.y + i, zD, 0);
          setAbs(x, storeys[k + 1].y + i, zD - rise, 0);
        }
        for (let i = 1; i < rise; i++) for (let x = gx0; x <= gx1; x++) {
          const z = zD - i, y = st.y + i;
          for (let yy = st.y + 1; yy < y; yy++) setAbs(x, yy, z, role("wall"));
          setAbs(x, y, z, step);
          for (let yy = y + 1; yy <= y + 3; yy++) {
            if (yy === ceil && vox[idx(x, yy, z)]) hole.push([x, z]);
            if (vox[idx(x, yy, z)]) cleared.push([x, yy, z]);
            setAbs(x, yy, z, 0);
          }
        }
        const inHole = new Set(hole.map(([x, z]) => at(x, z)));
        for (const [x, z] of hole) for (const [, dx, dz] of D4) {
          const nx = x + dx, nz = z + dz;
          if (!inb(nx, nz) || inHole.has(at(nx, nz)) || dz < 0) continue;
          if (vox[idx(nx, ceil, nz)] && airAt(nx, ceil + 1, nz) && plans[k + 1].T(nx, nz) === OUT) setAbs(nx, ceil + 1, nz, rail);
        }
        const Pv = (x, y, z) => {
          if (!inb(x, z) || y < 0 || y >= H) return null;
          const v = vox[idx(x, y, z)];
          return v ? pal[v] : null;
        };
        for (const [x, y, z] of cleared) for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
          const nx = x - d[0], ny = y - d[1], nz = z - d[2], p = Pv(nx, ny, nz);
          if (p && p.shape != null && faceSeam(Pv, nx, ny, nz, d)) setAbs(nx, ny, nz, role("base"));
        }
        made++;
      }
      if (made < N - 1) warnings.push(`The Grand Gallery fits ${made ? `only ${made} of the ${N - 1} flights` : "none of its flights"}: it needs open floor (a passage) running in from the middle of each floor's south wall, clear of other stairs.`);
    }
    function corbels(st) {
      const P = plans[st.k], base = role("base");
      const wallish = (t) => t === WALL || t === DOOR || t === OUT;
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
        const s = P.SID(x, z);
        if (P.T(x, z) !== FLOOR || s < 0 || P.spaces[s].kind !== "corridor") continue;
        const ceil = st.y + clearH(st, P.spaces[s]) + 1;
        if (!vox[idx(x, ceil, z)] || clearH(st, P.spaces[s]) < 4) continue;
        let stair = false;
        for (let y = st.y + 1; y < ceil; y++) {
          const v = vox[idx(x, y, z)];
          if (v && pal[v].fixed && pal[v].shape == null) stair = true;
        }
        if (stair) continue;
        const walls = D4.filter(([, dx, dz]) => wallish(P.T(x + dx, z + dz))).map(([d]) => d);
        const second = D4.filter(([d, dx, dz]) => !walls.length && P.T(x + dx, z + dz) === FLOOR && wallish(P.T(x + 2 * dx, z + 2 * dz))).map(([d]) => d);
        const put = (y, v) => {
          if (airAt(x, y, z)) setAbs(x, y, z, v);
        };
        if (walls.length === 1) {
          put(ceil - 2, stairRef(ascOf(walls[0]), true));
          put(ceil - 1, base);
        } else if (walls.length > 1 && !(walls.length === 2 && OPP[walls[0]] === walls[1])) {
          put(ceil - 2, base);
          put(ceil - 1, base);
        } else if (second.length === 1) put(ceil - 1, stairRef(ascOf(second[0]), true));
      }
    }
    function niches(st, plain = false) {
      if (noLights) return;
      const P = plans[st.k], lamp = role("light"), frame = role("frame");
      const walls = plain ? new Set(P.spaces.map((s) => role("wall", s.id)).concat(role("wall"))) : null;
      const even = (t, M) => Math.abs(2 * t - (M - 1)) % 8 === (M - 1) % 2;
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
        if (P.T(x, z) !== WALL) continue;
        const pass2 = D4.find(([, dx, dz]) => {
          const s = P.SID(x + dx, z + dz);
          return P.T(x + dx, z + dz) === FLOOR && s >= 0 && P.spaces[s].kind === "corridor";
        });
        if (!pass2) continue;
        const alongX = !pass2[1];
        if (alongX ? !(P.T(x - 1, z) === WALL && P.T(x + 1, z) === WALL) : !(P.T(x, z - 1) === WALL && P.T(x, z + 1) === WALL)) continue;
        let door = false;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.T(x + dx, z + dz) === DOOR) door = true;
        if (door || !(alongX ? even(x, W2) : even(z, L))) continue;
        const y = st.y + (plain ? 3 : 2);
        if (!vox[idx(x, y, z)] || pal[vox[idx(x, y, z)]].shape != null) continue;
        if (plain && (!walls.has(vox[idx(x, y, z)]) || !walls.has(vox[idx(x, y + 1, z)]) || clearH(st, P.spaces[P.SID(x + pass2[1], z + pass2[2])]) < 5)) continue;
        setAbs(x, y, z, lamp);
        setAbs(x, y + 1, z, frame);
      }
    }
    function falseDoors(st) {
      const P = plans[st.k];
      if (lowH < 5) return;
      for (const sp of P.spaces) {
        if (!sp.area || sp.kind !== "room") continue;
        for (const [side2, dx, dz] of D4) {
          const cells = [];
          for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++)
            if (P.T(x, z) === WALL && P.T(x - dx, z - dz) === FLOOR && P.SID(x - dx, z - dz) === sp.id && P.T(x + dx, z + dz) === OUT) cells.push([x, z]);
          if (cells.length < 7) continue;
          const ts = cells.map(([x, z]) => dx ? z : x).sort((p, q) => p - q);
          if (ts[ts.length - 1] - ts[0] + 1 !== ts.length) continue;
          const w = ts.length % 2 ? 3 : 4, t0 = ts[0] + (ts.length - w >> 1), line = dx ? cells[0][0] : cells[0][1];
          for (let t = t0; t < t0 + w; t++) {
            const [x, z] = dx ? [line, t] : [t, line], edge = t === t0 || t === t0 + w - 1;
            for (let y = st.y + 1; y <= st.y + 4; y++) setAbs(x, y, z, edge || y === st.y + 4 ? role("frame", sp.id) : role("accent", sp.id));
          }
          void side2;
        }
      }
    }
    function hiddenChamber() {
      const P0 = plans[0], live = P0.spaces.filter((s) => s.area > 0 && s.kind !== "corridor");
      const core = live.find((s) => s.kind === "hub") || live.sort((a, b) => b.area - a.area)[0];
      if (!core) return null;
      const sub2 = new Uint8Array(W2 * L);
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) if (P0.T(x, z) === FLOOR && P0.SID(x, z) === core.id) sub2[at(x, z)] = 1;
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        const i = at(x, z);
        if (sub2[i]) {
          setAbs(x, 0, z, !noLights && onGrid(x, z) ? role("light") : role("floor", core.id));
          continue;
        }
        let near = false;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (inb(x + dx, z + dz) && sub2[at(x + dx, z + dz)]) near = true;
        if (near) for (let y = 0; y < F2; y++) setAbs(x, y, z, role("subWall"));
      }
      sub2.core = core.id;
      return sub2;
    }
    function shafts() {
      const st = storeys[N - 1], P = plans[N - 1], y = st.y + 4, caseB = palette2.spire || palette2.slope || palette2.base;
      const xs = W2 % 2 ? [(W2 - 1) / 2] : [W2 / 2 - 1, W2 / 2];
      for (const dz of [-1, 1]) for (const x of xs) {
        let z = dz > 0 ? L - 1 : 0;
        while (z > 0 && z < L - 1 && P.T(x, z) === OUT) z -= dz;
        if (P.T(x, z) !== WALL && P.T(x, z) !== DOOR) continue;
        if (!noLights) setAbs(x, y, z, role("light"));
        for (z += dz; inb(x, z) && airAt(x, y, z); z += dz) {
          for (const [ox, oy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (!xs.includes(x + ox) || oy) {
            if (airAt(x + ox, y + oy, z)) setAbs(x + ox, y + oy, z, ref2(caseB));
          }
        }
        const v = inb(x, z) ? vox[idx(x, y, z)] : 0;
        if (v && pal[v].shape != null && !noLights) {
          const p = pal[v];
          setAbs(x, y, z, ref2({ ...caseB, glow: true }, { shape: p.shape, side: p.side, turn: p.turn, cut: p.cut }));
        }
      }
    }
    function relieving() {
      const st = storeys[N - 1], P = plans[N - 1], live = P.spaces.filter((s) => s.area > 0 && s.kind !== "corridor");
      const core = live.find((s) => s.kind === "hub") || live.sort((a, b2) => b2.area - a.area)[0];
      if (!core) return;
      const b = core.box, yr = st.y + lowH + 1, beam = role("pillar"), wallB = role("wall"), roofB = palette2.base;
      const inside = (x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
      const hid = (x, y2, z) => {
        if (!airAt(x, y2, z)) return false;
        for (let yy = y2 + 1; yy < H; yy++) if (vox[idx(x, yy, z)]) return true;
        return false;
      };
      const clear = (y2) => {
        for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) if (!hid(x, y2, z)) return false;
        return true;
      };
      let y = yr + 1;
      for (let c = 0; c < 3 && clear(y) && clear(y + 1); c++, y += 2) {
        for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
          if (!inside(x, z)) setAbs(x, y, z, wallB);
          setAbs(x, y + 1, z, beam);
        }
      }
      const half = Math.ceil((b.x1 - b.x0 + 3) / 2);
      for (let j = 0; j < half; j++) {
        const yy = y + j, xa = b.x0 - 1 + j, xb = b.x1 + 1 - j;
        let ok = true;
        for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (const x of /* @__PURE__ */ new Set([xa, xb])) if (!hid(x, yy, z)) ok = false;
        if (!ok) break;
        for (let z = b.z0 - 1; z <= b.z1 + 1; z++) {
          if (xa === xb) setAbs(xa, yy, z, ref2(roofB));
          else {
            setAbs(xa, yy, z, AC ? ref2(roofB, { ...wedgeUp("E"), cut: "base" }) : ref2(roofB));
            setAbs(xb, yy, z, AC ? ref2(roofB, { ...wedgeUp("W"), cut: "base" }) : ref2(roofB));
            for (let x = xa + 1; x < xb; x++) setAbs(x, yy, z, ref2(roofB));
          }
        }
      }
    }
    function keepAir(x, y, z) {
      if (keep) keep.add(idx(x, y, z));
    }
    function tombStairs() {
      for (let k = 0; k < N - 1; k++) {
        curAcc = accs[k];
        const sp = plans[k].spaces.find((s) => s.tombStair && s.area);
        const y = storeys[k].y, n = storeys[k + 1].y - y;
        if (k === N - 2) {
          for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) if (plans[k].type[at(x, z)] !== OUT && plans[k + 1].type[at(x, z)] !== OUT) {
            for (let yy = y + lowH + 2; yy < y + n; yy++) if (!vox[idx(x, yy, z)]) setAbs(x, yy, z, role("subWall"));
          }
        }
        if (sp && tomb.hall && flight(y, n, plans[k], plans[k + 1], (s2) => role("wall", s2.id), null, sp.id, tomb.horiz ? ["N", "S"] : ["W", "E"])) continue;
        if (sp && flight(y, n, plans[k], plans[k + 1], (s2) => role("wall", s2.id), null, sp.id)) continue;
        if (sp && n === rise && spiral2(y, n, plans[k], plans[k + 1], sp.id, `tomb${k}`)) continue;
        if (sp && ladder(y, n, plans[k], plans[k + 1], null, sp.id)) {
          ladders.push(k);
          warnings.push(`The stair hall on level ${N - 1 - k} had no space for stairs, so a ladder leads up from it.`);
          continue;
        }
        unjoined.push(k);
        warnings.push(`Level ${N - 1 - k} of the tomb has no way up to the level above.`);
      }
      curAcc = accs[0];
    }
    function tombPillars(st) {
      const P = plans[st.k];
      for (const sp of P.spaces) {
        if (!sp.pillared || !sp.area) continue;
        const b = sp.box, ceil = st.y + clearH(st, sp) + 1;
        const line = (a0, a1) => {
          const span = a1 - a0 - 4;
          if (span < 4) return [];
          const n = Math.floor(span / 4) + 1, s0 = a0 + 2 + (span - (n - 1) * 4 >> 1);
          return Array.from({ length: n }, (_, i) => s0 + 4 * i);
        };
        for (const z of line(b.z0, b.z1)) for (const x of line(b.x0, b.x1)) {
          let ok = P.T(x, z) === FLOOR && P.SID(x, z) === sp.id && !onPad(st, x, z) && !coffin.has(at(x, z) + W2 * L * st.k);
          for (let dz = -2; dz <= 2 && ok; dz++) for (let dx = -2; dx <= 2; dx++) {
            const t = P.T(x + dx, z + dz);
            if (t === DOOR || Math.abs(dx) < 2 && Math.abs(dz) < 2 && t !== FLOOR) ok = false;
          }
          for (let y = st.y + 1; y < ceil && ok; y++) if (vox[idx(x, y, z)]) ok = false;
          if (!ok || !vox[idx(x, ceil, z)] || emits(vox[idx(x, ceil, z)])) continue;
          for (let y = st.y + 1; y < ceil; y++) setAbs(x, y, z, role(y === st.y + 1 || y === ceil - 1 ? "base" : "pillar", sp.id));
        }
      }
    }
    function tombWells(st) {
      const P = plans[st.k];
      for (const sp of P.spaces) {
        if (!sp.well || !sp.area) continue;
        const alongX = !!tomb.horiz, w0 = sp.well, mid = alongX ? (w0.z0 + w0.z1) / 2 : (w0.x0 + w0.x1) / 2;
        const shift = (t) => alongX ? { ...w0, x0: w0.x0 + t, x1: w0.x1 + t } : { ...w0, z0: w0.z0 + t, z1: w0.z1 + t };
        const fits = (q) => {
          for (let z = q.z0; z <= q.z1; z++) for (let x = q.x0; x <= q.x1; x++) {
            if (P.T(x, z) !== FLOOR || P.SID(x, z) !== sp.id) return false;
            if (D4.some(([, dx, dz]) => P.T(x + dx, z + dz) === DOOR)) return false;
          }
          return true;
        };
        let r = null;
        for (let t = 0; t < 40 && !r; t++) for (const u of t ? [t, -t] : [0]) if (!r && fits(shift(u))) r = shift(u);
        if (!r) continue;
        const walk = (x, z) => Math.abs((alongX ? z : x) - mid) < 1;
        const pit = (x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
        for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) {
          if (!pit(x, z)) continue;
          for (let y = st.y - 4; y <= st.y; y++) {
            if (y === st.y && walk(x, z)) {
              setAbs(x, y, z, role("frame"));
              continue;
            }
            if (y === st.y - 4) {
              setAbs(x, y, z, !noLights && walk(x, z) ? role("light") : role("subFloor"));
              continue;
            }
            setAbs(x, y, z, 0);
            keepAir(x, y, z);
          }
          for (const [, dx, dz] of D4) {
            const nx = x + dx, nz = z + dz;
            if (pit(nx, nz)) continue;
            for (let y = st.y - 3; y < st.y; y++) setAbs(nx, y, nz, role("subWall"));
          }
        }
      }
    }
    function tombWayBack() {
      const P = plans[0], sp = P.spaces.find((s) => s.wayBack && s.area);
      if (!sp) return;
      const b = sp.box, cx2 = b.x0 + b.x1 >> 1, cz2 = b.z0 + b.z1 >> 1, y0 = storeys[0].y, gY = storeys[N - 1].y;
      if (b.x1 - b.x0 !== 2 || b.z1 - b.z0 !== 2) return;
      let foot = 0;
      RING.forEach(([dx, dz], i) => {
        if (D4.some(([, ex2, ez2]) => P.T(cx2 + dx + ex2, cz2 + dz + ez2) === DOOR)) foot = i;
      });
      const n = gY - y0, top = gY + 4;
      const wall = role("wall"), lamp = noLights ? role("pillar") : role("light");
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const ring = Math.max(Math.abs(dx), Math.abs(dz)) === 2, x = cx2 + dx, z = cz2 + dz;
        if (ring) for (let y = y0 + lowH + 1; y <= top; y++) setAbs(x, y, z, (dx === 0 || dz === 0) && y < gY && (y - y0) % 6 === 3 ? lamp : wall);
        setAbs(x, top + 1, z, role("base"));
      }
      for (let y = y0 + 1; y <= top; y++) {
        setAbs(cx2, y, cz2, (y - y0) % 4 === 3 ? lamp : role("pillar"));
        for (const [dx, dz] of RING) {
          setAbs(cx2 + dx, y, cz2 + dz, 0);
          keepAir(cx2 + dx, y, cz2 + dz);
        }
      }
      for (let i = 0; i < n; i++) {
        const [dx, dz] = RING[(foot + 1 + i) % 8], [nx, nz] = RING[(foot + 2 + i) % 8];
        const d = nx > dx ? "E" : nx < dx ? "W" : nz > dz ? "S" : "N";
        setAbs(cx2 + dx, y0 + 1 + i, cz2 + dz, stairRef(ascOf(d), false));
      }
      const [lx, lz] = RING[(foot + 1 + n) % 8];
      setAbs(cx2 + lx, gY, cz2 + lz, role("floor"));
      const ex = cx2 + (lx ? 2 * lx : 0), ez = cz2 + (lx ? lz : 2 * lz);
      for (let y = gY + 1; y <= gY + 3; y++) {
        setAbs(ex, y, ez, 0);
        keepAir(ex, y, ez);
      }
      setAbs(ex, gY, ez, role("floor"));
    }
    function tombEarth() {
      const dirt = ref2(palette2.fillDirt || SOIL.dirt), grass = ref2(palette2.fillGrass || SOIL.grass), gY = storeys[N - 1].y;
      let n = 0;
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        const c = at(x, z);
        for (let y = 0; y <= gY; y++) {
          const i = idx(x, y, z);
          if (vox[i] || keep.has(i)) continue;
          let inside = false;
          for (let k = 0; k < N && !inside; k++) if (plans[k].type[c] !== OUT && y >= storeys[k].y && (k === N - 1 || y <= (plans[k + 1].type[c] !== OUT ? storeys[k + 1].y : storeys[k].y + lowH + 1))) inside = true;
          if (inside) continue;
          vox[i] = y === gY ? grass : dirt;
          n++;
        }
      }
      return n;
    }
    function tombSurface() {
      const top = storeys[N - 1], P = plans[N - 1], gY = top.y;
      if (tomb.entrance === "mastaba") {
        talus(P, gY + 1);
        return 0;
      }
      if (tomb.entrance !== "rock") return 0;
      const dirt = ref2(palette2.fillDirt || SOIL.dirt), grass = ref2(palette2.fillGrass || SOIL.grass);
      const cells = [];
      for (let i = 0; i < W2 * L; i++) if (P.type[i] !== OUT) cells.push(i);
      if (!cells.length) return 0;
      const front = tomb.horiz ? Math.max(...cells.map((i) => i % W2)) : Math.max(...cells.map((i) => i / W2 | 0));
      let roofY = gY;
      for (const i of cells) {
        let y = H - 1;
        while (y > gY && !vox[i + W2 * L * y]) y--;
        roofY = Math.max(roofY, y);
      }
      const xs = cells.map((i) => i % W2), zs = cells.map((i) => i / W2 | 0), m = roofY - gY + 1;
      const bx0 = Math.max(0, Math.min(...xs) - m), bx1 = Math.min(W2 - 1, Math.max(...xs) + m), bz0 = Math.max(0, Math.min(...zs) - m), bz1 = Math.min(L - 1, Math.max(...zs) + m);
      let n = 0;
      for (let z = bz0; z <= bz1; z++) for (let x = bx0; x <= bx1; x++) {
        if ((tomb.horiz ? x : z) >= front) continue;
        let d = 99;
        for (const i of cells) d = Math.min(d, Math.max(Math.abs(i % W2 - x), Math.abs((i / W2 | 0) - z)));
        const h = P.type[at(x, z)] !== OUT ? roofY + 1 : roofY + 1 - d;
        let y0 = H - 1;
        while (y0 > gY && !vox[idx(x, y0, z)]) y0--;
        for (let y = y0 + 1; y <= h; y++) {
          const i = idx(x, y, z);
          if (!vox[i] && !keep.has(i)) {
            vox[i] = y === h ? grass : dirt;
            n++;
          }
        }
      }
      return n;
    }
    function floorDesign(st) {
      const Y = st.y, P = plans[st.k], padCells = /* @__PURE__ */ new Set(), seenPad = /* @__PURE__ */ new Set();
      const nearVoid = (x, z) => {
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.T(x + dx, z + dz) === VOID) return true;
        return false;
      };
      for (const sp of P.spaces) {
        if (!sp.area || bridge(sp)) continue;
        const s = sp.id, over = curAcc && curAcc[s] && curAcc[s].floor;
        if (sp.kind !== "room" && !(sp.kind === "hub" && over)) continue;
        const key = designFor(cfg.floorStyle, over, cfg.seed, st.k, s);
        const mine = new Set(["floor", "aisle", "accent", "light"].map((n) => role(n, s)).concat(ref2(palette2.light)));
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
        if (key === "pads" && (sp.rects?.length > 1 || pyrBody) && !sp.round && !sp.octCut) for (const c0 of [...padCells]) {
          if (!padCells.has(c0) || seenPad.has(c0)) continue;
          const own = [c0];
          let x0 = W2, x1 = 0, z0 = L, z1 = 0;
          seenPad.add(c0);
          for (const c of own) {
            const x = c % W2, z = c / W2 | 0;
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            z0 = Math.min(z0, z);
            z1 = Math.max(z1, z);
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const n = at(x + dx, z + dz);
              if (inb(x + dx, z + dz) && padCells.has(n) && !seenPad.has(n)) {
                seenPad.add(n);
                own.push(n);
              }
            }
          }
          let clear = true;
          const e = 1 + EDGE;
          for (let z = z0 - e; z <= z1 + e && clear; z++) for (let x = x0 - e; x <= x1 + e; x++) if (!inb(x, z) || P.sid[at(x, z)] !== s || P.type[at(x, z)] !== FLOOR) {
            clear = false;
            break;
          }
          if (clear) continue;
          for (const c of own) padCells.delete(c);
          for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) {
            if (!inb(x, z) || P.sid[at(x, z)] !== s || P.type[at(x, z)] !== FLOOR || !mine.has(vox[idx(x, Y, z)]) && !emits(vox[idx(x, Y, z)])) continue;
            vox[idx(x, Y, z)] = emits(vox[idx(x, Y, z)]) ? hidden(roleBlock("floor", s)) : role("floor", s);
            if (!emits(vox[idx(x, Y, z)])) mark(x, Y, z, "floor", s);
          }
        }
        seenPad.clear();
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
      const floorAt = (y) => {
        let k = 0;
        for (const st of storeys) if (y >= st.y) k = st.k;
        return k;
      };
      const seed = (cfg.seed | 0) * 2654435761;
      for (const [key, g] of grads) {
        const P = PART[key], part = GRADIENT_PARTS[P - 1];
        const storeyOf = (y) => floorAt(key === "ceiling" ? y - 1 : y);
        const steps = g.steps.map((b) => ref2(b)), n = steps.length;
        const cells = [];
        for (let i = 0; i < vox.length; i++) if (partOf2[i] === P && vox[i] === tagV[i] && vox[i]) cells.push(i);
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
          vox[j] = ref2({ ...pal[steps[stepAt(x, y, z, src)]], glow: false }, { shape: sh.shape, side: sh.side, turn: sh.turn, cut: sh.cut });
          root.set(j, src);
        }
        edge = [...found.keys()];
      }
    }
    function unlight() {
      const lit = (v) => !!v && !!pal[v] && (pal[v].glow || pal[v].light > 0);
      const plainRole = ["wall", "base", "frame", "floor", "ceiling", "subWall"].map((n) => palette2[n]).find((r) => r && !r.light && !r.glow);
      const fallback = ref2(plainRole ? { ...plainRole, glow: false } : { id: "minecraft:stone", meta: 0, label: "Stone", color: "7d7d7d", flags: 0, light: 0 });
      const asPlain = (i, v) => {
        const p = pal[i];
        return p.shape == null ? v : ref2({ ...pal[v], glow: false }, { shape: p.shape, side: p.side, turn: p.turn, cut: p.cut });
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
      return ref2({ ...r, glow: true, label: `Glowing ${r.label || r.id}` });
    }
    function shapes(st) {
      const Y = st.y, P = plans[st.k], up = plans[st.k + 1];
      const T2 = P.T, ground = st.k === 0;
      const Tk = (x, z) => {
        const t = T2(x, z);
        return !ground && t === DOOR && P.entrance[at(x, z)] ? WALL : t;
      };
      const busy2 = used.get(Y);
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
        if (busy2 && busy2[c]) continue;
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
      if (h >= 7 && palette2.bar) setAbs(x, Math.min(top - 3, base + 3), z, role("bar"));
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
    function fixPyramids() {
      const Pv = (x, y, z) => {
        if (!inb(x, z) || y < 0 || y >= H) return null;
        const v = vox[idx(x, y, z)];
        return v ? pal[v] : null;
      };
      const D6 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
      for (let pass2 = 0; pass2 < 6; pass2++) {
        const bad = pyrLaid.filter(([x, y, z]) => {
          const p = Pv(x, y, z);
          return p && p.shape != null && p.cut === "spire" && D6.some((d) => faceSeam(Pv, x, y, z, d));
        });
        if (!bad.length) break;
        for (const [x, y, z, roof, s] of bad) {
          setAbs(x, y, z, roof);
          mark(x, y, z, "spire", s);
        }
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
      const gate = new Set(lay.wall.gate), lamp = noLights ? role("base") : role("light"), panels = !!cfg.panelledWall, doors = [];
      const edge = (x, z) => !x || !z || x === W2 - 1 || z === L - 1;
      const t = (x, z) => !z || z === L - 1 ? x : z;
      const corner = (x, z) => (!x || x === W2 - 1) && (!z || z === L - 1);
      const byGate = (x, z) => D4.some(([, dx, dz]) => inb(x + dx, z + dz) && gate.has(at(x + dx, z + dz)));
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (!edge(x, z) || gate.has(at(x, z)) || plans[0].T(x, z) !== OUT) continue;
        const gp = byGate(x, z), n = (!z || z === L - 1 ? W2 : L) - 1, d = Math.floor(Math.abs(t(x, z) - n / 2));
        const post = gp || corner(x, z) || (panels ? d % 4 === 0 : t(x, z) % 8 === 0);
        const top = F2 + (gp ? 7 : post ? 6 : 5);
        for (let y = F2 + 1; y < top; y++) setAbs(x, y, z, y === F2 + 1 ? role("skirting") : role(post ? "pillar" : "wall"));
        setAbs(x, top, z, post && !(panels && !gp && !corner(x, z) && d % 8) ? lamp : role("base"));
        if (gp) setAbs(x, top + 1, z, role("base"));
        if (panels && !post && d % 16 > 8 && d % 16 < 12) doors.push([x, z, d]);
      }
      const plainAt = new Map(doors.map((c) => [at(c[0], c[1]), c]));
      for (const [x, z, d] of doors) {
        if (d % 16 !== 10) continue;
        const along = !z || z === L - 1 ? [1, 0] : [0, 1];
        const cells2 = [-1, 0, 1].map((s) => plainAt.get(at(x + s * along[0], z + s * along[1])));
        if (!cells2.every(Boolean)) continue;
        cells2.forEach(([cx2, cz2], j) => {
          for (let y = F2 + 2; y <= F2 + 4; y++) setAbs(cx2, y, cz2, role(j === 1 && y < F2 + 4 ? "accent" : "frame"));
        });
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
    function districtCauseway() {
      const P0 = plans[0], g = lay.ground, G3 = GROUND, V = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
      const none = () => {
        warnings.push("No two buildings had open ground between their doorways for a causeway.");
        return null;
      };
      const street = (i) => g[i] === G3.ROAD || g[i] === G3.LINE || g[i] === G3.WALK || g[i] === G3.PATH;
      const areaOf = /* @__PURE__ */ new Map();
      const bld = (e) => {
        const s = lay.spaces.find((q) => q.id === e.space);
        return !s ? `s${e.space}` : s.bld != null ? `b${s.bld}` : `s${s.id}`;
      };
      for (const s of lay.spaces) if (s.area > 0) {
        const b = s.bld != null ? `b${s.bld}` : `s${s.id}`;
        areaOf.set(b, (areaOf.get(b) || 0) + s.area);
      }
      const poles = new Set((outdoor ? outdoor.poleSpots : []).map(([x, z]) => at(x, z)));
      const free = new Uint8Array(W2 * L);
      if (g) for (let z = 2; z < L - 2; z++) for (let x = 2; x < W2 - 2; x++) {
        const i = at(x, z);
        if (!g[i] || g[i] === G3.MOAT || P0.T(x, z) !== OUT || !vox[idx(x, F2, z)]) continue;
        let ok = true;
        if (!poles.has(i)) {
          for (let y = F2 + 1; y <= F2 + 6 && ok; y++) if (vox[idx(x, y, z)]) ok = false;
        }
        if (ok) free[i] = 1;
      }
      const ends = (lay.entrances || []).map((e) => {
        const [ox, oz] = V[e.side], tx = oz ? 1 : 0, ts = e.cells.map(([x, z]) => tx ? x : z), t0 = Math.min(...ts), n = ts.length;
        const w = Math.max(3, Math.min(5, n)), a = t0 + (n - w >> 1), [wx, wz] = e.cells[0];
        return { e, b: bld(e), w, ox, oz, x: tx ? a : ox > 0 ? wx + 1 : wx - w, z: tx ? oz > 0 ? wz + 1 : wz - w : a, t0, t1: t0 + n - 1 };
      });
      const front = new Int16Array(W2 * L).fill(-1);
      ends.forEach((q, k) => {
        for (const [cx2, cz2] of q.e.cells) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (inb(cx2 + dx, cz2 + dz)) front[at(cx2 + dx, cz2 + dz)] = k;
      });
      const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const route = (p, q, pi, qi) => {
        const w = p.w, okAt = new Int8Array(W2 * L).fill(-1);
        const fits = (x, z) => {
          if (x < 2 || z < 2 || x + w > W2 - 2 || z + w > L - 2) return false;
          const i = at(x, z);
          if (okAt[i] < 0) {
            okAt[i] = 1;
            for (let dz = -1; dz <= w && okAt[i]; dz++) for (let dx = -1; dx <= w; dx++) {
              const j = at(x + dx, z + dz), f = front[j], deck = dx >= 0 && dz >= 0 && dx < w && dz < w;
              if (f >= 0 && f !== pi && f !== qi || deck && !free[j]) {
                okAt[i] = 0;
                break;
              }
            }
          }
          return okAt[i] === 1;
        };
        const d0 = DIR.findIndex((d) => d[0] === p.ox && d[1] === p.oz), d1 = DIR.findIndex((d) => d[0] === -q.ox && d[1] === -q.oz);
        const MAX = 130, cost = /* @__PURE__ */ new Map(), from = /* @__PURE__ */ new Map(), B2 = Array.from({ length: MAX + 1 }, () => []);
        const s = at(p.x, p.z) * 4 + d0, goal = at(q.x, q.z) * 4 + d1;
        if (!fits(p.x, p.z) || !fits(q.x, q.z)) return null;
        cost.set(s, 0);
        B2[0].push(s);
        for (let c = 0; c <= MAX; c++) for (let k = 0; k < B2[c].length; k++) {
          const u = B2[c][k];
          if (cost.get(u) !== c) continue;
          if (u === goal) {
            const out = [u >> 2];
            for (let v = u; from.has(v); ) {
              v = from.get(v);
              out.push(v >> 2);
            }
            return { cells: [...new Set(out)].reverse(), c };
          }
          const d = u % 4, x = (u >> 2) % W2, z = (u >> 2) / W2 | 0;
          for (let n = 0; n < 4; n++) {
            if (n === (d ^ 1)) continue;
            const nx = x + DIR[n][0], nz = z + DIR[n][1], nc = c + 1 + (n !== d ? 4 : 0) + (inb(nx, nz) && street(at(nx, nz)) ? 1 : 0);
            if (nc > MAX || !fits(nx, nz)) continue;
            const v = at(nx, nz) * 4 + n;
            if (cost.has(v) && cost.get(v) <= nc) continue;
            cost.set(v, nc);
            from.set(v, u);
            B2[nc].push(v);
          }
        }
        return null;
      };
      const pairs = [];
      for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
        const p = ends[i], q = ends[j], far = Math.abs(p.x - q.x) + Math.abs(p.z - q.z);
        if (p.b === q.b || p.w !== q.w || far < 7 || far > 60) continue;
        pairs.push({ i, j, s: areaOf.get(p.b) + areaOf.get(q.b) - 6 * far });
      }
      pairs.sort((a, b) => b.s - a.s || a.i - b.i || a.j - b.j);
      const reach = (wall) => {
        const seen = new Uint8Array(W2 * L), q = [];
        const go = (x, z) => {
          if (!inb(x, z)) return;
          const i = at(x, z);
          if (seen[i] || wall[i] || P0.T(x, z) !== OUT || vox[idx(x, F2 + 1, z)] && vox[idx(x, F2 + 2, z)]) return;
          seen[i] = 1;
          q.push(i);
        };
        for (let x = 0; x < W2; x++) {
          go(x, 0);
          go(x, L - 1);
        }
        for (let z = 0; z < L; z++) {
          go(0, z);
          go(W2 - 1, z);
        }
        if (lay.wall) for (const i of lay.wall.gate) go(i % W2, i / W2 | 0);
        while (q.length) {
          const i = q.pop(), x = i % W2, z = i / W2 | 0;
          for (const [dx, dz] of DIR) go(x + dx, z + dz);
        }
        return seen;
      };
      const before = pairs.length ? reach(new Uint8Array(W2 * L)) : null;
      const axes2 = symAxes(cfg, W2, L) || [];
      let best = null;
      for (const { i, j } of pairs.slice(0, 40)) {
        const p = ends[i], q = ends[j], r = route(p, q, i, j);
        if (!r) continue;
        const w = p.w, kind = new Uint8Array(W2 * L), up = /* @__PURE__ */ new Map();
        for (const c of r.cells) for (let dz = 0; dz < w; dz++) for (let dx = 0; dx < w; dx++) kind[c + dx + dz * W2] = 1;
        for (const e of [p, q]) for (let d = 0; d < 3; d++) for (let t = 0; t < w; t++) {
          const x = e.ox ? e.ox > 0 ? e.x + d : e.x + w - 1 - d : e.x + t, z = e.oz ? e.oz > 0 ? e.z + d : e.z + w - 1 - d : e.z + t;
          kind[at(x, z)] = d < 2 ? 2 : 3;
          if (d === 2) up.set(at(x, z), e.ox ? e.ox > 0 ? "E" : "W" : e.oz > 0 ? "S" : "N");
        }
        const list = () => {
          const o = [];
          for (let c = 0; c < W2 * L; c++) if (kind[c]) o.push([c, kind[c], up.get(c)]);
          return o;
        };
        for (const ax of axes2) for (const [c, k, u] of list()) {
          const x = c % W2, z = c / W2 | 0, m = ax === "x" ? at(W2 - 1 - x, z) : at(x, L - 1 - z);
          if (kind[m] !== 1) kind[m] = k;
          if (u && !up.has(m)) up.set(m, (ax === "x" ? { E: "W", W: "E" } : { N: "S", S: "N" })[u] || u);
        }
        const all = list();
        if (all.some(([c]) => !free[c]) || all.filter(([, k]) => k === 1).length < 2 * w) continue;
        const side2 = /* @__PURE__ */ new Map(), wall = new Uint8Array(W2 * L);
        for (const [c, k] of all) {
          if (k === 2) continue;
          const x = c % W2, z = c / W2 | 0;
          for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
            const n = at(x + dx, z + dz);
            if (kind[n] || side2.has(n) || P0.T(x + dx, z + dz) !== OUT) continue;
            const to = DIR.findIndex(([ax, az]) => kind[at(x + dx + ax, z + dz + az)] === 1);
            const cross = street(n) && to >= 0 && k === 1;
            side2.set(n, cross ? "EWSN"[to] : "");
          }
        }
        for (const [n, s] of side2) if (!free[n]) side2.delete(n);
        else if (!s) wall[n] = 1;
        const after = reach(wall);
        let ok = true;
        for (let c = 0; c < W2 * L && ok; c++) if (before[c] && !after[c] && !wall[c]) ok = false;
        if (!ok) continue;
        const steps = [...side2.values()].filter(Boolean).length, open = steps / side2.size;
        if (!best || open < best.open) best = { open, p, q, r, w, kind, up, all, side: side2 };
        if (open <= 0.5) break;
      }
      if (!best) return none();
      {
        const { p, q, r, w, kind, up, all, side: side2 } = best;
        const deck = role("plaza"), lamp = noLights ? role("base") : role("light");
        const order = [...r.cells];
        const step = (c) => {
          let best2 = 0, bd = 1e9;
          const x = c % W2, z = c / W2 | 0;
          order.forEach((o, n) => {
            const d = Math.abs(o % W2 + (w >> 1) - x) + Math.abs((o / W2 | 0) + (w >> 1) - z);
            if (d < bd) {
              bd = d;
              best2 = n;
            }
          });
          return best2;
        };
        const img = (c) => {
          const x = c % W2, z = c / W2 | 0, o = [c];
          for (const ax of axes2) for (const m of o.slice()) o.push(ax === "x" ? at(W2 - 1 - m % W2, m / W2 | 0) : at(m % W2, L - 1 - (m / W2 | 0)));
          return o;
        };
        const gone = (i) => side2.has(i) || kind[i] > 0;
        for (const i of poles) if (gone(i)) for (let y = F2 + 1; y <= F2 + 8; y++) setAbs(i % W2, y, i / W2 | 0, 0);
        if (outdoor) {
          outdoor.poleSpots = outdoor.poleSpots.filter(([x, z]) => !gone(at(x, z)));
          if (outdoor.poles) outdoor.poles = outdoor.poleSpots.length;
        }
        const lampAt = /* @__PURE__ */ new Set();
        for (const [n, s] of side2) if (!s && step(n) % 6 === 3) for (const m of img(n)) lampAt.add(m);
        for (const [c, k] of all) if (k === 1) setAbs(c % W2, F2 + 1, c / W2 | 0, deck);
        else if (k === 3) setAbs(c % W2, F2 + 1, c / W2 | 0, stairRef(ascOf(up.get(c)), false));
        for (const [n, s] of side2) {
          const x = n % W2, z = n / W2 | 0;
          if (s) {
            setAbs(x, F2 + 1, z, stairRef(ascOf(s), false));
            continue;
          }
          setAbs(x, F2 + 1, z, role("skirting"));
          setAbs(x, F2 + 2, z, lampAt.has(n) ? lamp : role("wall"));
          setAbs(x, F2 + 3, z, role("base"));
        }
        return { from: p.e.cells[0], to: q.e.cells[0], width: w, deck: all.filter(([, k]) => k === 1).map(([c]) => c), walls: [...side2].filter(([, s]) => !s).map(([n]) => n), steps: [...side2].filter(([, s]) => s).map(([n]) => n) };
      }
    }
    function necropolisGrounds() {
      const g = lay.necro, T2 = plans[0].T, lamp = noLights ? role("base") : role("light"), tip = noLights ? role("pillar") : ref2(palette2.bar || palette2.base);
      const free = (x, z) => inb(x, z) && T2(x, z) === OUT, solid = (x, z) => (g.solids || []).some((s) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1);
      solids();
      const SOLID = { "Mortuary Temple": "mortuary", "Valley Temple": "valley" };
      const has = (name) => lay.spaces.some((s) => s.area > 0 && s.name === name) || (g.solids || []).some((s) => s.kind === SOLID[name]);
      if (!has("Mortuary Temple")) warnings.push("There is no room for the temples south of the pyramid: make the plot longer.");
      else if (!has("Valley Temple")) warnings.push("There is no room for the valley temple at the south edge: make the plot longer.");
      if ((cfg.necroSats | 0) > (g.sats | 0)) warnings.push(`There is room for only ${g.sats | 0} of the ${cfg.necroSats | 0} satellite pyramids: make the plot wider.`);
      if (cfg.sacredLake && !g.lake) warnings.push("There is no room for the sacred lake: make the plot longer.");
      if (g.enclosure) {
        const gate = /* @__PURE__ */ new Set(), mid = (W2 - 1) / 2;
        if (!has("Valley Temple")) {
          const half = g.causeway ? (g.causeway.x1 - g.causeway.x0 + 2) / 2 : 2.5;
          for (let x = 0; x < W2; x++) if (Math.abs(x - mid) < half) for (const r of g.enclosure.rings) gate.add(at(x, L - 1 - r));
        }
        for (const r of g.enclosure.rings) {
          const x0 = r, z0 = r, x1 = W2 - 1 - r, z1 = L - 1 - r;
          for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
            if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
            if (!free(x, z) || gate.has(at(x, z)) || solid(x, z)) continue;
            const ns = z === z0 || z === z1, t = ns ? x - x0 : z - z0, n = ns ? x1 - x0 : z1 - z0, corner = (x === x0 || x === x1) && (z === z0 || z === z1);
            const post = corner || Math.floor(Math.abs(t - n / 2)) % 4 === 0 || D4.some(([, dx, dz]) => gate.has(at(x + dx, z + dz)) || inb(x + dx, z + dz) && (!free(x + dx, z + dz) || solid(x + dx, z + dz)));
            const top = F2 + (post ? 6 : 5);
            for (let y = F2 + 1; y < top; y++) setAbs(x, y, z, y === F2 + 1 ? role("skirting") : role(post ? "pillar" : "wall"));
            setAbs(x, top, z, role("base"));
          }
          if (r !== g.enclosure.rings[0]) continue;
          const sides = [[x0, z0, 1, 0, 0, -1, x1 - x0], [x0, z1, 1, 0, 0, 1, x1 - x0], [x0, z0, 0, 1, -1, 0, z1 - z0], [x1, z0, 0, 1, 1, 0, z1 - z0]];
          for (const [sx, sz, tx, tz, ox, oz, n] of sides) {
            const ts = [];
            for (let off = 8; off <= n / 2 - 8; off += 16) ts.push(Math.floor(n / 2 - off), Math.ceil(n / 2 + off));
            for (const t of ts) {
              const cells = [t - 1, t, t + 1].map((u) => [sx + tx * u, sz + tz * u]);
              if (!cells.every(([x, z]) => free(x, z) && !gate.has(at(x, z)) && vox[idx(x, F2 + 2, z)]) || !cells.every(([x, z]) => !inb(x + ox, z + oz) || free(x + ox, z + oz))) continue;
              cells.forEach(([x, z], j) => {
                for (let y = F2 + 2; y <= F2 + 4; y++) setAbs(x, y, z, j !== 1 || y === F2 + 4 ? role("frame") : role("wall"));
              });
            }
          }
        }
      }
      const cw = g.causeway;
      if (cw && g.causewayWalls) for (const x of [cw.x0 - 1, cw.x1 + 1]) for (let z = cw.z0; z <= cw.z1; z++) {
        if (!free(x, z)) continue;
        for (let y = F2 + 1; y <= F2 + 3; y++) setAbs(x, y, z, y === F2 + 3 ? role("base") : (z - cw.z0) % 6 === 3 && y === F2 + 2 ? lamp : role("wall"));
      }
      for (const [x, z, h] of g.avenue) {
        if (!free(x, z) || vox[idx(x, F2 + 1, z)]) continue;
        setAbs(x, F2 + 1, z, role("base"));
        if (g.avenueKind !== "statues") {
          for (let y = F2 + 2; y < F2 + (h || 7); y++) setAbs(x, y, z, role("pillar"));
          setAbs(x, F2 + (h || 7), z, tip);
        } else {
          setAbs(x, F2 + 2, z, role("pillar"));
          setAbs(x, F2 + 3, z, role("pillar"));
          setAbs(x, F2 + 4, z, tip);
        }
      }
    }
    function solids() {
      const lamp = noLights ? null : role("light"), caseB = palette2.spire || palette2.slope || palette2.base, tip = noLights ? caseB : palette2.bar || caseB;
      const smooth = AC && (shell ? cfg.pyramidFaces !== "stepped" : cfg.pyramidRoof === "smooth");
      for (const s of lay.necro.solids || []) {
        const mid2 = [s.x0 + s.x1, s.z0 + s.z1], y1 = F2 + 1;
        const each = (d, f) => {
          for (let z = s.z0 + d; z <= s.z1 - d; z++) for (let x = s.x0 + d; x <= s.x1 - d; x++) f(x, z);
        };
        const falseDoor = (z, h2) => {
          for (let x = s.x0 + 1; x < s.x1; x++) {
            const m = Math.abs(2 * x - mid2[0]);
            if (m > (mid2[0] % 2 ? 3 : 2)) continue;
            for (let y = y1; y < y1 + h2; y++) setAbs(x, y, z, m < 2 && y < y1 + h2 - 1 ? role("accent") : role("frame"));
          }
        };
        if (s.kind === "satellite") {
          each(0, (x, z) => setAbs(x, y1, z, role("base")));
          const n = Math.floor(Math.min(s.x1 - s.x0, s.z1 - s.z0) / 2) + 1;
          for (let d = 0; d < n; d++) each(d, (x, z) => {
            const blk = d >= n - 2 ? tip : caseB, outs = [x === s.x0 + d && "W", x === s.x1 - d && "E", z === s.z0 + d && "N", z === s.z1 - d && "S"].filter(Boolean);
            const sh = !smooth || !outs.length || outs.length > 2 || OPP[outs[0]] === outs[1] ? null : outs.length === 1 ? wedgeUp(OPP[outs[0]]) : cornerOutUp(OPP[outs[0]], OPP[outs[1]]);
            setAbs(x, y1 + 1 + d, z, ref2(blk, sh && { ...sh, cut: "spire" }));
            if (sh) pyrLaid.push([x, y1 + 1 + d, z, ref2(blk), -1]);
          });
          continue;
        }
        const h = s.kind === "mastaba" ? 3 : s.kind === "valley" ? 8 : 6;
        const inGate = (x) => s.gate && x >= s.gate[0] && x <= s.gate[1];
        each(0, (x, z) => {
          const edge = x === s.x0 || x === s.x1 || z === s.z0 || z === s.z1;
          const lit = lamp && !edge && Math.floor(Math.abs(2 * x - mid2[0]) / 2) % 5 === 0 && Math.floor(Math.abs(2 * z - mid2[1]) / 2) % 5 === 0;
          for (let y = 0; y < h; y++) setAbs(x, y1 + y, z, inGate(x) && y < 5 ? 0 : y === h - 1 ? lit ? lamp : role("frame") : inGate(x) && y === 5 && lit ? lamp : role(y ? "wall" : "base"));
          if (inGate(x)) setAbs(x, F2, z, role("path"));
        });
        if (s.kind === "mastaba") falseDoor(s.z1, 2);
      }
    }
    function obelisks() {
      const kind = cfg.obelisks, g = lay.ground, P0 = plans[0], tip = noLights ? role("pillar") : ref2(palette2.bar || palette2.base);
      const clearUp = (x, z, h) => {
        for (let y = F2 + 1; y <= F2 + h + 1; y++) if (y < H && vox[idx(x, y, z)]) return false;
        return true;
      };
      const nearDoor = (x, z, r) => {
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (P0.T(x + dx, z + dz) === DOOR) return true;
        return false;
      };
      let made = 0;
      const one = (x, z, h) => {
        setAbs(x, F2 + 1, z, role("base"));
        for (let y = F2 + 2; y < F2 + h; y++) setAbs(x, y, z, role("pillar"));
        setAbs(x, F2 + h, z, tip);
        made++;
      };
      if (kind === "pairs") {
        const OUTV = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
        for (const e of lay.entrances || []) {
          const [ox, oz] = OUTV[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;
          const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts), [wx, wz] = e.cells[0];
          const cell = (t, d) => [tx ? t : wx + ox * d, tz ? t : wz + oz * d];
          const ok2 = ([x, z]) => inb(x, z) && !(g && g[at(x, z)] === GROUND.MOAT) && storeys.every((st) => plans[st.k].T(x, z) === OUT) && clearUp(x, z, 7) && !(g && (g[at(x, z)] === GROUND.ROAD || g[at(x, z)] === GROUND.LINE));
          for (let d = 2; d <= 2 + Math.max(0, cfg.overhang | 0); d++) {
            const spots = [cell(t0 - 2, d), cell(t1 + 2, d)];
            if (spots.every(ok2)) {
              for (const [x, z] of spots) one(x, z, 7);
              break;
            }
          }
        }
        if (!made && (lay.entrances || []).length) warnings.push("No outside doorway had room for a pair of obelisks before it.");
        return;
      }
      const OPEN = /* @__PURE__ */ new Set([GROUND.PLAZA, GROUND.GREEN, GROUND.YARD]);
      const tall = kind === "threes" ? 9 : 7;
      const ground = (x, z) => inb(x, z) && (P0.T(x, z) === COURT || P0.T(x, z) === OUT && g && OPEN.has(g[at(x, z)])) && storeys.every((st) => {
        const t = plans[st.k].T(x, z);
        return t === OUT || t === COURT;
      });
      const ok = new Uint8Array(W2 * L);
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
        if (!ground(x, z) || !vox[idx(x, F2, z)] || pal[vox[idx(x, F2, z)]].id === "minecraft:water" || nearDoor(x, z, 3) || !clearUp(x, z, tall)) continue;
        let good = true;
        for (let dz = -1; dz <= 1 && good; dz++) for (let dx = -1; dx <= 1 && good; dx++) if (!ground(x + dx, z + dz) || vox[idx(x + dx, F2 + 1, z + dz)] || !vox[idx(x + dx, F2, z + dz)]) good = false;
        if (good) ok[at(x, z)] = 1;
      }
      const around = (c) => Math.abs(c - Math.round(c)) < 0.25 ? [Math.round(c)] : [Math.floor(c) - 1, Math.ceil(c) + 1];
      const seen = new Uint8Array(W2 * L);
      for (let i = 0; i < W2 * L; i++) {
        if (!ok[i] || seen[i]) continue;
        const q = [i], cells = [];
        seen[i] = 1;
        while (q.length) {
          const c = q.pop();
          cells.push(c);
          const x = c % W2, z = c / W2 | 0;
          for (const [, dx, dz] of D4) {
            const j = at(x + dx, z + dz);
            if (inb(x + dx, z + dz) && ok[j] && !seen[j]) {
              seen[j] = 1;
              q.push(j);
            }
          }
        }
        if (cells.length < 9) continue;
        let sx = 0, sz = 0, x0 = W2, x1 = 0, z0 = L, z1 = 0;
        for (const c of cells) {
          const x = c % W2, z = c / W2 | 0;
          sx += x;
          sz += z;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          z0 = Math.min(z0, z);
          z1 = Math.max(z1, z);
        }
        const cx2 = sx / cells.length, cz2 = sz / cells.length, xs = around(cx2), zs = around(cz2);
        let spots = [];
        if (kind === "threes") {
          const alongX = x1 - x0 >= z1 - z0 && xs.length === 1 || zs.length > 1;
          const row = alongX ? xs : zs;
          if (row.length > 1) continue;
          for (const o of alongX ? zs : xs) for (const d of [-3, 0, 3]) spots.push(alongX ? [row[0] + d, o, d ? 7 : 9] : [o, row[0] + d, d ? 7 : 9]);
        } else for (const x of xs) for (const z of zs) spots.push([x, z, 7]);
        if (!spots.every(([x, z]) => inb(x, z) && ok[at(x, z)])) continue;
        for (const [x, z, h] of spots) one(x, z, h);
      }
      if (!made) warnings.push("No plaza, lawn, yard or open courtyard had room for an obelisk: it needs open ground 3 across, clear of doorways.");
    }
    function sacredLake(out) {
      const r = lay.necro.lake, cells = [];
      for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (plans[0].T(x, z) === OUT && !vox[idx(x, F2 + 1, z)]) cells.push([x, z]);
      const laid = pour(cells, F2 - 1, F2, out);
      if (!laid.length) return;
      out.pools++;
      out.lake = laid.length;
    }
    function taludPlinth() {
      const P0 = plans[0], T2 = P0.T, y1 = F2 + 1, yTop = F2 + 4;
      const frame = ref2(palette2.frame || palette2.base), fill = role("base");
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
      const plain = (v) => !!v && pal[v].shape == null;
      const runs2 = /* @__PURE__ */ new Map();
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W2 - 1; x++) {
        if (T2(x, z) !== WALL) continue;
        const outs = D4.filter(([, dx2, dz2]) => T2(x + dx2, z + dz2) === OUT);
        if (outs.length !== 1) continue;
        const [d, dx, dz] = outs[0], nx = x + dx, nz = z + dz;
        if (!outer[at(nx, nz)]) continue;
        let ok = !emits(vox[idx(nx, F2, nz)]) && !(lay.ground && lay.ground[at(nx, nz)] === GROUND.MOAT);
        for (let y = y1; y <= yTop && ok; y++) if (!plain(vox[idx(x, y, z)]) || !airAt(nx, y, nz)) ok = false;
        if (ok) runs2.set(at(nx, nz), d);
      }
      const along = (i, d) => d === "E" || d === "W" ? [i - W2, i + W2] : [i - 1, i + 1];
      for (const [i, d] of [...runs2]) if (along(i, d).some((j) => runs2.get(j) !== d && [0, 1, 2, 3].some((t) => vox[idx(j % W2, y1 + t, j / W2 | 0)]))) runs2.delete(i);
      for (const [i, d] of runs2) {
        const x = i % W2, z = i / W2 | 0, tx = d === "E" || d === "W" ? 0 : 1, tz = 1 - tx;
        const post = [-1, 1].some((s) => runs2.get(at(x + s * tx, z + s * tz)) !== d);
        for (let y = y1; y <= yTop; y++) {
          if (post) setAbs(x, y, z, y === yTop || y === y1 + 1 ? frame : fill);
          else if (y === y1) setAbs(x, y, z, AC ? shapedRole("base", null, wedgeUp(OPP[d])) : stairRef(ascOf(OPP[d]), false));
          else if (y === y1 + 1 || y === yTop) setAbs(x, y, z, frame);
        }
        outMark(x, y1, z, null);
      }
    }
    function talus(P0 = plans[0], y1 = F2 + 1) {
      const T2 = P0.T;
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
      const stb = palette2.stairs || palette2.frame, laid = [];
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        if (!outer[at(x, z)] || vox[idx(x, y1, z)]) continue;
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
        if (AC) setAbs(x, y1, z, shapedRole("base", null, sh));
        else if (/stairs/i.test(stb.id)) {
          const meta = (stb.meta | 0) & ~7 | { E: 0, W: 1, S: 2, N: 3 }[d0];
          const sv = ref2({ ...stb, meta });
          pal[sv].fixed = true;
          setAbs(x, y1, z, sv);
          laid.push([x, z]);
          continue;
        } else setAbs(x, y1, z, role("base"));
        outMark(x, y1, z, null);
        laid.push([x, z]);
      }
      if (!AC) return;
      const Pv = (x, y, z) => {
        if (!inb(x, z) || y < 0 || y >= H) return null;
        const v = vox[idx(x, y, z)];
        return v ? pal[v] : null;
      };
      const bad = laid.filter(([x, z]) => [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]].some((d) => faceSeam(Pv, x, y1, z, d)));
      for (const [x, z] of bad) setAbs(x, y1, z, role("base"));
    }
    function digMoat() {
      const g = lay.ground, P0 = plans[0], yb = F2 - MD, dirt = ref2(palette2.fillDirt || SOIL.dirt);
      const ditch = (i) => g[i] === GROUND.MOAT;
      const bed = new Uint8Array(W2 * L);
      const onBridge = (x) => lay.bridge && x >= lay.bridge.x0 - 1 && x <= lay.bridge.x1 + 1;
      let earth2 = 0;
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        const i = at(x, z);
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
        const top = isB(P0.T(x, z)) ? under[i] : F2;
        for (let y = 0; y < top; y++) if (!vox[idx(x, y, z)]) {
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
      const wv = ref2(WATER), wet = /* @__PURE__ */ new Set(), key = (x, y, z) => idx(x, y, z);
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
      const wv = ref2(WATER), seal = role("base");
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
      const dirt = ref2(palette2.fillDirt || SOIL.dirt), grass = ref2(palette2.fillGrass || SOIL.grass);
      let n = 0;
      for (let z = 0; z < L; z++) for (let x = 0; x < W2; x++) {
        const top = isB(plans[0].T(x, z)) ? under[at(x, z)] - 1 : F2;
        for (let y = 0; y <= top; y++) if (!vox[idx(x, y, z)]) {
          vox[idx(x, y, z)] = y === F2 ? grass : dirt;
          n++;
        }
      }
      return n;
    }
    function basement() {
      const bh = F2 - 1, y0 = CY;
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
          for (let y = y0; y <= bh; y++) setAbs(x, y, z, lamp && y === bh ? role("light") : role("subWall"));
          continue;
        }
        if (t === WALL && (wl(T(x + 1, z)) || wl(T(x - 1, z))) && (wl(T(x, z + 1)) || wl(T(x, z - 1)))) {
          for (let y = y0; y <= bh; y++) setAbs(x, y, z, role("subWall"));
          continue;
        }
        const s = SID(x, z);
        const corr = t === FLOOR && s >= 0 && spaces[s].kind === "corridor";
        setAbs(x, y0, z, cfg.floorLights && onGrid(x, z) ? role("light") : role(corr ? "aisle" : "subFloor"));
        sub2[at(x, z)] = 1;
      }
      return sub2;
    }
    function digCrypts() {
      const { T: T2, SID: SID2 } = plans[0], isB0 = (x, z) => isB(T2(x, z)), out = [];
      const comp = new Int32Array(W2 * L).fill(-1), comps = [];
      for (let s = 0; s < W2 * L; s++) {
        if (comp[s] >= 0 || !isB0(s % W2, s / W2 | 0)) continue;
        const cells = [s];
        comp[s] = comps.length;
        for (let k = 0; k < cells.length; k++) for (const [, dx, dz] of D4) {
          const x = cells[k] % W2 + dx, z = (cells[k] / W2 | 0) + dz;
          if (inb(x, z) && isB0(x, z) && comp[at(x, z)] < 0) {
            comp[at(x, z)] = comps.length;
            cells.push(at(x, z));
          }
        }
        comps.push(cells);
      }
      const lvl = Array.from({ length: CN }, (_, k) => ({ y: CY - (k + 1) * CR, h: CR - 1, walk: new Uint8Array(W2 * L), cells: 0 }));
      let deepest = 0;
      for (const cells of comps) {
        if (BF && !(used.get(CY) && cells.some((i) => used.get(CY)[i]))) continue;
        const ids = new Set(cells.map((i) => SID2(i % W2, i / W2 | 0)));
        const order = spaces.filter((s) => s.box && s.area > 0 && s.kind !== "corridor" && ids.has(s.id)).sort((a, b) => (b.kind === "hub") - (a.kind === "hub") || b.area - a.area);
        for (let k = 0; k < CN; k++) {
          const { y, walk } = lvl[k];
          for (const i of cells) {
            const x = i % W2, z = i / W2 | 0, edge = D4.filter(([, dx, dz]) => !isB0(x + dx, z + dz)).length;
            if (!edge) {
              walk[i] = 1;
              setAbs(x, y, z, role("subFloor"));
              continue;
            }
            const lamp = edge === 1 && (((x - cx) % S + S) % S === 0 || ((z - cz) % S + S) % S === 0);
            for (let yy = y; yy < y + CR; yy++) setAbs(x, yy, z, lamp && yy === y + 4 ? role("light") : role("subWall"));
          }
          if (!order.some((s) => flight(y, CR, plans[0], plans[0], () => role("subWall"), walk, s.id))) {
            for (const i of cells) {
              walk[i] = 0;
              for (let yy = y; yy < y + CR; yy++) setAbs(i % W2, yy, i / W2 | 0, 0);
            }
            break;
          }
          for (const i of cells) under[i] = y;
          deepest = Math.max(deepest, k + 1);
        }
      }
      if (deepest < CN) warnings.push(deepest ? `There was room for the stairs of only ${deepest} of the ${CN} crypt levels: make the rooms larger.` : "There was no room for stairs down to the crypt levels: make the rooms larger.");
      for (const v of lvl) if (v.walk.some(Boolean)) {
        cryptRows(v);
        out.push(v);
      }
      return out;
    }
    function cryptRows(v) {
      const { y, walk } = v, occ = used.get(y), alongX = W2 >= L, N1 = alongX ? W2 : L, N2 = alongX ? L : W2;
      const free = (i) => walk[i] && !(occ && occ[i]);
      const outer = (i) => {
        const x = i % W2, z = i / W2 | 0;
        return !walk[i] && under[i] <= y && isB(plans[0].T(x, z)) && D4.some(([, dx, dz]) => !isB(plans[0].T(x + dx, z + dz)));
      };
      const taken = new Uint8Array(W2 * L);
      const fit = (x, z, ax, az, dx, dz) => {
        const walls = [], room2 = [], lane = [];
        for (let j = -2; j < 5; j++) for (let i = 0; i < 5; i++) {
          const px = x + ax * i + dx * j, pz = z + az * i + dz * j, c = at(px, pz);
          if (!inb(px, pz)) return null;
          if (j < 0) {
            if (!walk[c] || taken[c] === 1 || taken[c] === 2) return null;
            lane.push(c);
            continue;
          }
          const kind = j === 0 ? i === 2 ? "door" : i === 1 || i === 3 ? "jamb" : "wall" : j === 4 ? i === 2 ? "lamp" : "wall" : i === 0 || i === 4 ? "wall" : null;
          const solid2 = kind && kind !== "door";
          if (solid2 ? taken[c] > 1 || !(free(c) || (j === 4 || i === 0 || i === 4) && outer(c)) : taken[c] || !free(c)) return null;
          if (kind) walls.push([c, kind]);
          else room2.push(c);
        }
        return { walls, room: room2, lane, on: true };
      };
      const mods = [];
      const take = (m) => {
        for (const c of m.lane) taken[c] = 3;
        for (const [c, k] of m.walls) taken[c] = k === "door" ? 2 : 1;
        for (const c of m.room) taken[c] = 2;
        mods.push(m);
      };
      const from = (n, s, d) => s > 0 ? Math.ceil((n - 1) / 2) + d : Math.floor((n - 1) / 2) - d;
      for (let a = 2; a < N1 / 2; a += 16) for (let q = 0; q < 3; q++) for (let b = 2; b < N2 / 2; b += 12) for (const row of [0, 1]) for (const su of [1, -1]) for (const sw of [1, -1]) {
        const u = from(N1, su, a + q * 4), w = from(N2, sw, row ? b + 8 : b), d = row ? -sw : sw;
        const m = alongX ? fit(u, w, su, 0, 0, d) : fit(w, u, 0, su, d, 0);
        if (m) take(m);
      }
      const back = (m) => m.walls.slice(-5).every(([c]) => outer(c));
      for (const [ax, az] of [[1, 0], [0, 1]]) for (let e = 0; e < Math.max(W2, L); e++) for (let f = 0; f < Math.max(W2, L); f++) for (const dd of [1, -1]) for (const sx of [1, -1]) for (const sz of [1, -1]) {
        const x = from(W2, sx, ax ? e : f), z = from(L, sz, az ? e : f);
        if (!inb(x, z) || !walk[at(x, z)]) continue;
        const m = fit(x, z, ax * sx, az * sz, az ? dd * sx : 0, ax ? dd * sz : 0);
        if (m && back(m)) take(m);
      }
      let solid;
      for (; ; ) {
        solid = /* @__PURE__ */ new Map();
        for (const m of mods) if (m.on) {
          for (const [c, k] of m.walls) if (!solid.has(c) || k !== "wall") solid.set(c, k);
        }
        const clear = (i) => walk[i] && !vox[idx(i % W2, y + 1, i / W2 | 0)], open = (i) => clear(i) && (!solid.has(i) || solid.get(i) === "door");
        const seen = new Uint8Array(W2 * L), whole = new Uint8Array(W2 * L);
        const fill = (i0, ok, mark2) => {
          const q = [i0];
          mark2[i0] = 1;
          for (let n = 0; n < q.length; n++) {
            const i = q[n], x = i % W2, z = i / W2 | 0;
            for (const [, dx, dz] of D4) {
              const j = at(x + dx, z + dz);
              if (inb(x + dx, z + dz) && !mark2[j] && ok(j)) {
                mark2[j] = 1;
                q.push(j);
              }
            }
          }
          return q;
        };
        const lost = /* @__PURE__ */ new Set();
        for (let i = 0; i < W2 * L; i++) if (clear(i) && !whole[i]) {
          const parts = fill(i, clear, whole).filter((j) => open(j)).map((j) => seen[j] ? null : fill(j, open, seen)).filter(Boolean).sort((p, q) => q.length - p.length);
          for (const p of parts.slice(1)) for (const j of p) for (const c of [j - 1, j + 1, j - W2, j + W2]) lost.add(c);
        }
        let cut = false;
        for (const m of mods) if (m.on && m.walls.some(([c]) => lost.has(c))) {
          m.on = false;
          cut = true;
        }
        if (!cut) break;
      }
      const kept = mods.filter((m) => m.on), rooms = new Set(kept.flatMap((m) => m.room)), lamp = noLights ? role("subWall") : role("light");
      v.cells = kept.length;
      for (let i = 0; i < W2 * L; i++) {
        const x = i % W2, z = i / W2 | 0, k = solid.get(i);
        if (!walk[i]) {
          if (k === "lamp") setAbs(x, y + 3, z, lamp);
          continue;
        }
        const at0 = vox[idx(x, y, z)];
        if (!at0 || pal[at0].fixed) {
          if (!at0) walk[i] = 0;
          continue;
        }
        if (!k || k === "door") setAbs(x, y, z, cfg.floorLights && onGrid(x, z) ? role("light") : role(rooms.has(i) ? "subFloor" : "aisle"));
        if (!k) continue;
        for (let h = k === "door" ? 4 : 1; h < CR; h++) setAbs(x, y + h, z, h < 5 && (k === "door" || k === "jamb") ? role("frame") : k === "lamp" && h === 3 ? lamp : role("subWall"));
        if (k !== "door") walk[i] = 0;
      }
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
          const lv = ref2({ id: "minecraft:ladder", meta, label: "Ladder", color: "8a6a3e", flags: 1 | 4 });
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
    function flight(yL, n, P, Up, fill, sub2, only = null, sides = ["W", "E", "N", "S"]) {
      const yU = yL + n;
      const { T: T2, SID: SID2, spaces: spaces2 } = P;
      const take = (y) => {
        if (!used.has(y)) used.set(y, new Uint8Array(W2 * L));
        return used.get(y);
      };
      const occL = take(yL), occU = take(yU);
      const rail = ref2(palette2.rail || palette2.glass);
      const order = spaces2.filter((s) => s.box && s.kind !== "corridor" && (only == null || s.id === only)).sort((a, b) => (b.kind === "hub") - (a.kind === "hub") || b.area - a.area);
      for (const sp of order) {
        const b = sp.box;
        const insets = sp.round ? Array.from({ length: Math.max(1, Math.floor(sp.round.r) - 3) }, (_, k) => k) : [0];
        for (const side2 of sides) for (const k of insets) {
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
              const stb = palette2.stairs || palette2.frame;
              const meta = /stairs/i.test(stb.id) ? (stb.meta | 0) & ~7 | asc : stb.meta | 0;
              const sv = ref2({ ...stb, meta });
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
      const stack2 = prev && prev.y === yL ? prev : null;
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
          const gi2 = fresh ? gaps(inn).find(free(P, occL)) : stack2.go;
          const go2 = gaps(e2).find(free(Up, occU));
          if (gi2 && go2 && whole(P, occL, gi2) && whole(Up, occU, go2)) return { cx: cx3, cz: cz3, s0: s02, e: e2, gi: gi2, go: go2, walls };
        }
        return null;
      };
      let best = null;
      if (stack2) best = try1(stack2.cx, stack2.cz, [(stack2.e + 1) % 8], false);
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
      const stb = palette2.stairs || palette2.frame, rail = ref2(palette2.rail || palette2.glass), post = role("pillar");
      const metaOf = (dx, dz) => dx > 0 ? 0 : dx < 0 ? 1 : dz > 0 ? 2 : 3;
      for (let y = yL + 1; y <= yU; y++) for (const [dx, dz] of RING) setAbs(cx2 + dx, y, cz2 + dz, 0);
      setAbs(cx2 + RING[e][0], yU, cz2 + RING[e][1], role("floor"));
      for (let y = yL + 1; y <= yU; y++) setAbs(cx2, y, cz2, post);
      for (let i = 0; i < n - 1; i++) {
        const k = (s0 + i) % 8, [dx, dz] = RING[k], [nx, nz] = RING[(k + 1) % 8];
        const sv = ref2({ ...stb, meta: /stairs/i.test(stb.id) ? (stb.meta | 0) & ~7 | metaOf(nx - dx, nz - dz) : stb.meta | 0 });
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
          const lv = ref2({ id: "minecraft:ladder", meta, label: "Ladder", color: "8a6a3e", flags: 1 | 4 });
          pal[lv].fixed = true;
          for (let y = yL + 1; y <= yU; y++) setAbs(x, y, z, lv);
          for (const [ex, ez] of [[dz, dx], [-dz, -dx], [dx, dz]]) {
            if (Up.T(x + ex, z + ez) === FLOOR) setAbs(x + ex, yU + 1, z + ez, ref2(palette2.rail || palette2.glass));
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
        const x = i % W2, c = i % WL, nl = lv - 1, q = buckets[nl];
        const go = (j) => {
          if (light[j] < nl && (j >= NV || passes2[vox[j]])) {
            light[j] = nl;
            q.push(j);
          }
        };
        if (x > 0) go(i - 1);
        if (x < W2 - 1) go(i + 1);
        if (c >= W2) go(i - W2);
        if (c < WL - W2) go(i + W2);
        if (i >= WL) go(i - WL);
        if (i < N - WL) go(i + WL);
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
    const okAt = /* @__PURE__ */ new Map();
    for (const l of levels) {
      const was = okAt.get(l.y);
      okAt.set(l.y, was ? (i) => was(i) || l.ok(i) : l.ok);
    }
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
    const floors = model.tomb ? model.storeys.slice(-1) : model.storeys || [{ y: model.floorY | 0, lay }];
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
    if (model.sub) lv.push({ y: model.subY | 0, main: false, sub: true, ok: (i) => model.sub[i] === 1 });
    for (const c of model.crypts || []) lv.push({ y: c.y, main: false, sub: false, ok: (i) => c.walk[i] === 1 });
    for (const sv of model.services || []) lv.push({ y: sv.y, main: false, sub: false, ok: (i) => sv.walk[i] === 1 });
    for (const w of model.wedges || []) lv.push({ y: w.y, main: false, sub: false, ok: (i) => w.walk[i] === 1 });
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
    const topOf = new Int16Array(W2 * L).fill(-1);
    for (let c = 0; c < W2 * L; c++) for (let y = H - 1; y >= 0; y--) if (vox[c + W2 * L * y]) {
      topOf[c] = y;
      break;
    }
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
          if (topOf[x + z * W2] <= st.y + y) continue;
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
  var mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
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
  function gradient(stops, n, rows, { on = defaultFilters(), family = false, contrast = null } = {}) {
    n = Math.max(stops.length, n | 0);
    const fam = new Set(stops.map((s) => s.id));
    const pool = rows.filter((r) => passes(r, on) && (!family || fam.has(r.id)));
    const at = stops.map((_, i) => Math.round(i * (n - 1) / (stops.length - 1)));
    const out = new Array(n).fill(null);
    stops.forEach((s, i) => {
      out[at[i]] = s;
    });
    const used = new Set(stops.map((s) => `${s.id}:${s.meta | 0}`));
    const cs = contrast ? stops.map((s) => contrast(s) || 0) : null;
    const want = [];
    for (let k = 0; k < n; k++) {
      if (out[k]) continue;
      const j = at.findIndex((p, i) => i < at.length - 1 && k > p && k < at[i + 1]);
      const t = (k - at[j]) / (at[j + 1] - at[j]);
      const step = dist(labOf(stops[j]), labOf(stops[j + 1])) / (at[j + 1] - at[j]);
      want.push({ k, j, t, lab: mix(labOf(stops[j]), labOf(stops[j + 1]), t), c: cs ? cs[j] + (cs[j + 1] - cs[j]) * t : 0, max: Math.max(0.04, step) });
    }
    const pairs = [];
    for (const w of want) {
      const best = [];
      for (const r of pool) {
        if (used.has(`${r.id}:${r.meta | 0}`)) continue;
        let d = dist(w.lab, labOf(r));
        if (d > w.max) continue;
        if (cs) d += 0.5 * Math.abs((contrast(r) || 0) - w.c);
        if (fam.has(r.id)) d -= 5e-3;
        best.push({ w, r, d });
      }
      best.sort((a, b) => a.d - b.d);
      pairs.push(...best.slice(0, 24));
    }
    pairs.sort((a, b) => a.d - b.d);
    for (const { w, r } of pairs) {
      const key = `${r.id}:${r.meta | 0}`;
      if (out[w.k] || used.has(key)) continue;
      out[w.k] = r;
      used.add(key);
    }
    for (const w of want) if (!out[w.k]) out[w.k] = null;
    for (let pass2 = 0; pass2 < 2; pass2++) for (let k = 0; k < n; k++) {
      if (out[k]) continue;
      const w = want.find((q) => q.k === k);
      out[k] = (w.t < 0.5 ? out[k - 1] || out[k + 1] : out[k + 1] || out[k - 1]) || null;
    }
    return out;
  }
  var lch = ([L, a, b]) => [L, Math.hypot(a, b), Math.atan2(b, a)];
  var fromLch = ([L, C, h]) => [L, C * Math.cos(h), C * Math.sin(h)];
  var SCHEMES = {
    shades: { label: "Shades", hint: "One hue, lighter and darker", hues: [0] },
    analogous: { label: "Analogous", hint: "The hue and its neighbours either side", hues: [0, 30, -30] },
    complementary: { label: "Complementary", hint: "The hue and its opposite for the accents", hues: [0, 180] },
    triad: { label: "Triad", hint: "Three hues spaced evenly round the wheel", hues: [0, 120, 240] }
  };
  var GREY_POP_H = Math.atan2(hexLab("1b6c8e")[2], hexLab("1b6c8e")[1]);
  var CONTRASTS = { soft: 0.6, medium: 1, strong: 1.5 };
  var PALETTE_ROLES = [
    { key: "wall", dl: 0, dc: 1, hue: 0 },
    { key: "ceiling", dl: 0.06, dc: 0.5, hue: 0 },
    { key: "floor", dl: -0.1, dc: 0.6, hue: 0 },
    { key: "aisle", dl: -0.2, dc: 0.6, hue: 2 },
    { key: "pillar", dl: -0.12, dc: 0.9, hue: 0 },
    { key: "base", dl: -0.18, dc: 0.8, hue: 0 },
    { key: "skirting", dl: -0.18, dc: 0.8, hue: 0 },
    { key: "frame", dl: -0.28, dc: 0.7, hue: 0 },
    { key: "accent", dl: 0, dc: 1.4, hue: 1, pop: 0.1 },
    { key: "slope", dl: 0, dc: 0.8, hue: 0 },
    { key: "support", dl: -0.12, dc: 0.9, hue: 0 },
    { key: "supportCap", dl: -0.25, dc: 0.8, hue: 1 },
    { key: "subFloor", dl: -0.3, dc: 0.4, hue: 0 },
    { key: "subWall", dl: -0.25, dc: 0.4, hue: 0 },
    { key: "spire", dl: -0.05, dc: 1.4, hue: 2, pop: 0.1 },
    { key: "stairs", like: "floor" }
  ];
  function paletteTargets(hex, scheme = "shades", contrast = "medium") {
    const base = lch(hexLab(hex)), k = CONTRASTS[contrast] ?? 1;
    const hues = (SCHEMES[scheme] || SCHEMES.shades).hues;
    const sign = base[0] < 0.4 ? -1 : 1;
    const out = {};
    for (const r of PALETTE_ROLES) {
      if (r.like) continue;
      let dl = r.dl * k * sign, C = base[1] * r.dc, h = base[2];
      const turn = hues[r.hue];
      if (r.hue && turn != null) h += turn * Math.PI / 180;
      if (r.pop && base[1] < 0.03) h = GREY_POP_H + (turn || 0) * Math.PI / 180;
      if (r.pop) {
        C = Math.max(C, r.pop);
        const one = hues.length === 1 || turn == null;
        dl = base[0] < 0.4 ? 0.3 * k : base[0] > 0.7 ? -(one ? 0.3 : 0.2) * k : (base[0] < 0.55 ? 1 : -1) * (one ? 0.25 : 0.15) * k;
      }
      out[r.key] = fromLch([Math.min(0.97, Math.max(0.08, base[0] + dl)), Math.min(0.3, C), h]);
    }
    for (const r of PALETTE_ROLES) if (r.like) out[r.key] = out[r.like];
    return out;
  }
  function rng2(seed) {
    let s = seed | 0 || 1;
    return () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 2654435769 | 0) >>> 0) / 4294967296;
  }
  var isStairs = (r) => /stairs/i.test(`${r.id} ${r.label}`) && (r.meta | 0) === 0 && !(r.flags & F.approx) && r.tile >= 0;
  function makePalette(hex, rows, { scheme = "shades", contrast = "medium", on = defaultFilters(), seed = 0, pins = {}, roles = null, busy: busy2 = null } = {}) {
    const want = paletteTargets(hex, scheme, contrast);
    const pool = rows.filter((r) => passes(r, on));
    const stairs = rows.filter((r) => isStairs(r) && canMake(r));
    const rand = rng2(seed * 7919 + 13);
    const out = {}, taken = /* @__PURE__ */ new Map();
    const calm = /* @__PURE__ */ new Set(["wall", "floor", "ceiling", "aisle", "slope"]);
    for (const role of PALETTE_ROLES) {
      const key = role.key;
      if (roles && !roles.includes(key)) continue;
      if (pins[key]) {
        out[key] = pins[key];
        taken.set(`${pins[key].id}:${pins[key].meta | 0}`, want[key]);
        continue;
      }
      const fam = out.wall ? out.wall.id : null;
      const cands = [];
      for (const r of key === "stairs" ? stairs : pool) {
        let d = dist(want[key], labOf(r));
        if (d > 0.25) continue;
        const k = `${r.id}:${r.meta | 0}`;
        if (taken.has(k) && dist(taken.get(k), want[key]) > 0.03) d += 0.03;
        if (fam && r.id === fam) d -= 0.02;
        if (busy2 && calm.has(key)) d += 0.3 * (busy2(r) || 0);
        cands.push({ r, d });
      }
      if (!cands.length) continue;
      cands.sort((a, b) => a.d - b.d);
      let pick3 = cands[0];
      if (seed) {
        const close = cands.filter((c) => c.d <= cands[0].d + 0.03).slice(0, 5);
        pick3 = close[Math.floor(rand() * close.length)];
      }
      out[key] = pick3.r;
      taken.set(`${pick3.r.id}:${pick3.r.meta | 0}`, want[key]);
    }
    return out;
  }
  function gradientEnd(start, accent, rows, { on = defaultFilters(), contrast = "medium" } = {}) {
    const s = labOf(start), a = accent ? labOf(accent) : s, k = CONTRASTS[contrast] ?? 1;
    const L = Math.min(0.97, Math.max(0.08, s[0] + (s[0] > 0.55 ? -0.22 : 0.22) * k));
    const t = mix(s, a, 0.35);
    const res = nearest([L, t[1], t[2]], rows, 4, on).filter((n) => !sameBlock(n.row, start));
    return res.length ? res[0].row : null;
  }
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

  // ../../docs/js/randomize.js
  var LOCK_WITH = { floors: ["floorPlans"], perRoom: ["accentShift", "roomOverrides", "roomNames"], preset: ["palette"] };
  function randomSettings(rand, presets2, fixed = {}, opts = {}) {
    const pick3 = (a) => a[Math.floor(rand() * a.length)];
    const int = (a, b) => a + Math.floor(rand() * (Math.max(a, b) - a + 1));
    const chance = (p) => rand() < p;
    const has = (k) => fixed[k] !== void 0;
    const v = (k, gen) => has(k) ? fixed[k] : gen();
    const style = v("style", () => pick3(Object.keys(STYLES).filter((k) => !STYLES[k].castle && !STYLES[k].pyramid && !STYLES[k].tomb && (!(opts.symmetric || opts.mirror) || STYLES[k].sym))));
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
      roomNames: {},
      allRoomSize: null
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
    const ht = Math.imul((out.seed | 0) ^ 982451653, 2654435761) >>> 0, big = (k, n) => !has(k) || fixed[k] >= n;
    if (!has("style") && !tower && out.style !== "castle" && ht % 15 < 3) {
      const to = ["pyramid", "tomb", "necropolis"][ht % 15];
      if ((STYLES[to].sym || !(opts.symmetric || opts.mirror)) && (to !== "necropolis" || big("width", 104) && big("length", 120))) out.style = to;
    }
    const necro = out.style === "necropolis", tomb = out.style === "tomb", pyr = !!STYLES[out.style]?.pyramid;
    if (pyr || tomb) {
      Object.assign(out, { service: false, overhang: 0, massing: "none", stairTowers: "0", center: "hub" });
      if (necro) Object.assign(out, { width: Math.max(104, out.width), length: Math.max(120, out.length) });
      if (tomb || necro && !has("atrium") && Math.min(out.width, out.length) < 136) out.atrium = 1;
      if (pyr && out.floors < 2 && !has("floors")) {
        out.floors = 2 + (ht >>> 8) % 2;
        out.floorPlans = Array.from({ length: out.floors - 1 }, () => ({}));
      }
    }
    const roll = (k, n) => {
      let x = Math.imul(out.seed | 0, 2654435761) >>> 0;
      for (const c of k) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0;
      return ((x ^ x >>> 15) >>> 0) % n;
    };
    const some = (k, on, p) => {
      out[k] = has(k) ? fixed[k] : !!on && roll(k, 100) < p;
    };
    const oneOf = (k, on, list, d) => {
      out[k] = has(k) ? fixed[k] : on ? list[roll(k, list.length)] : d;
    };
    if (!has("preset") && opts.later?.length && roll("theme", 100) < (pyr || tomb ? 40 : 4)) out.preset = opts.later[roll("which theme", opts.later.length)];
    const across = necro ? 0 : Math.min(out.width, out.length);
    oneOf("pyramidPlan", pyr, ["true", "step", "temple", "ziggurat", ...across <= 112 ? ["nubian", "tombworld"] : []], "random");
    oneOf("pyramidTop", pyr, ["auto", "auto", "auto", "capstone", "platform", "temple", "comb"], "auto");
    oneOf("pyramidRooms", pyr, ["chambers", "chambers", "chambers", "spine", "cross", necro && (opts.symmetric || opts.mirror) ? "chambers" : "grid"], "chambers");
    oneOf("pyramidFaces", pyr, ["smooth", "stepped"], "smooth");
    oneOf("terraceDepth", pyr, [4, 5, 6, 7, 8], 6);
    oneOf("pyramidStairs", pyr, ["inside", "front", "four", "triple"], "inside");
    const plan = out.pyramidPlan, truly = pyr && plan === "true", tw = pyr && plan === "tombworld", faced = truly || tw || pyr && plan === "nubian", top = out.pyramidTop;
    if (pyr && plan === "ziggurat" && !has("pyramidStairs") && roll("triple", 3)) out.pyramidStairs = "triple";
    some("pyramidEntrance", truly || pyr && plan === "step" && out.pyramidStairs === "inside", 50);
    some("pyramidGallery", truly && !necro && out.pyramidRooms === "chambers" && Math.min(out.width, out.length) >= 88, 50);
    some("pyramidShafts", faced && !["temple", "comb"].includes(top), 40);
    some("relievingChambers", faced && (top === "auto" || top === "capstone"), 40);
    some("roofComb", pyr && plan === "temple" && top === "auto", 60);
    if (tw && !has("preset") && opts.later?.includes("Tomb world") && roll("tomb world theme", 100) < 60) out.preset = "Tomb world";
    some("decay", pyr, tw ? 60 : 15);
    const faces = faced || top === "capstone", capped = pyr && !tw && (top === "capstone" || faced && top === "auto");
    oneOf("faceBands", pyr && faces, ["off", "off", "off", "3", "5", "8"], "off");
    some("cornerRidges", pyr && faces && !tw, 25);
    oneOf("capstoneBlock", capped, ["auto", "auto", "gold", "gold", "glass", "accent"], "auto");
    oneOf("capstoneSize", capped, ["3", "5", "5", "7"], "5");
    some("lightSlot", (truly || tw || pyr && plan === "step" && out.pyramidStairs === "inside") && out.pyramidRooms === "chambers" && !out.pyramidGallery, 35);
    some("sarcophagus", tomb || pyr && out.pyramidRooms === "chambers", tomb ? 60 : 30);
    some("serdab", tomb || pyr, 25);
    some("hiddenChamber", pyr && !out.basement, tw ? 0 : 25);
    some("tombDetails", pyr || tomb, 50);
    oneOf("tombLevels", tomb, [1, 2, 2, 3, 3, 4], 2);
    oneOf("tombDescent", tomb, ["corridor", "hall"], "corridor");
    oneOf("tombEntrance", tomb, ["mastaba", "pylon", "rock", "pyramid"], "mastaba");
    oneOf("tombAxis", tomb, ["straight", "bent", "cross"], "straight");
    some("tombWell", tomb && out.tombDescent === "corridor", 30);
    some("cryptHalls", tomb, 40);
    oneOf("necroSats", necro, [0, 1, 1, 2], 2);
    oneOf("enclosure", necro, ["off", "single", "single", "double"], "single");
    oneOf("avenue", necro, ["off", "statues", "obelisks", "threes"], "statues");
    oneOf("necroPlace", necro, ["middle", "middle", "back"], "middle");
    some("necroDecor", necro, 20);
    for (const [k, p] of [["causeway", 80], ["sacredLake", 60], ["mastabas", 75]]) if (necro) some(k, true, p);
    else out[k] = has(k) ? fixed[k] : true;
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
    if (!castle && !pyr && !tomb) {
      for (const [k, on] of [["machicolations", hx % 100 < 12], ["bartizans", false], ["talus", (hx >>> 16) % 100 < 16]]) if (!has(k)) out[k] = on;
    }
    const he = Math.imul((out.seed | 0) ^ 374761393, 2654435761) >>> 0, dist2 = !!STYLES[out.style]?.district;
    if (!has("grandEntrance")) out.grandEntrance = (castle || !dist2) && !pyr && !tomb && he % 100 < 16;
    if (!has("perimeterWall")) out.perimeterWall = !castle && !necro && (he >>> 8) % 100 < 10;
    const hw = Math.imul((out.seed | 0) ^ 2146121005, 2654435761) >>> 0;
    if (!has("moatWater")) out.moatWater = !!out.moat && hw % 3 < 2;
    if (!has("water")) out.water = (!!STYLES[out.style]?.district || !!out.perimeterWall || out.center === "courtyard") && (hw >>> 8) % 100 < 25;
    const hr = Math.imul((out.seed | 0) ^ 739982445, 2654435761) >>> 0;
    if (!has("oddRooms")) out.oddRooms = hr % 100 < 20;
    if (!has("bentApproach")) out.bentApproach = !!out.perimeterWall && !dist2 && (he >>> 16) % 100 < 50;
    out.towerRoof = has("towerRoof") ? fixed.towerRoof : castle ? ["auto", "auto", "spire", "battlements"][(hd >>> 3) % 4] : "auto";
    const hy = Math.imul((out.seed | 0) ^ 1291169091, 2654435761) >>> 0;
    if (!has("pyramidRoof")) out.pyramidRoof = !pyr && !tomb && hy % 100 < (castle ? 25 : 10) ? (hy >>> 8) % 2 ? "smooth" : "stepped" : "off";
    if (castle && !has("castleTowers") && (hd >>> 10) % 100 < 15) out.castleTowers = "octagon";
    if (castle && !has("windows") && (hd >>> 17) % 100 < 60) out.windows = (hd >>> 24) % 2 ? "cross" : "arrow";
    const hp = Math.imul((out.seed | 0) ^ 2135587861, 2654435761) >>> 0;
    if (castle && !has("castlePlan")) {
      const lo = Math.min(out.width, out.length), hi = Math.max(out.width, out.length);
      if (lo >= 96 + (out.moat ? 8 : 0) + (out.barbican ? 8 : 0) && hp % 100 < 30) out.castlePlan = "concentric";
      else if (hi >= 88 && lo >= 48 && hi >= lo * 1.25 && (hp >>> 8) % 100 < 45) out.castlePlan = "wards";
    }
    out.crenels = has("crenels") ? fixed.crenels : out.style === "castle" ? ["auto", "2-1", "3-2"][(hc >>> 8) % 3] : !pyr && !tomb && (hc >>> 8) % 100 < 12 ? ["1-1", "2-1", "3-2"][(hc >>> 16) % 3] : "auto";
    const own = pyr || tomb;
    some("corbelCeilings", true, own ? 30 : 8);
    some("wallNiches", true, own ? 30 : 8);
    const steps = pyr && (plan === "temple" || plan === "ziggurat" || plan === "nubian" || tw || plan === "step" && out.pyramidStairs !== "inside");
    const open = !necro && !tomb && (dist2 || out.perimeterWall);
    out.obelisks = has("obelisks") ? fixed.obelisks : !steps && roll("obelisks", 100) < (own ? 25 : 7) ? open ? ["single", "pairs", "threes"][roll("obelisk kind", 3)] : "pairs" : "off";
    some("taludTablero", !own && !castle && !out.talus, 6);
    some("roofCombs", !own && !tower && out.pyramidRoof === "off" && !/round|oct/.test(out.roomShape), 8);
    some("ridgeLines", !own, 7);
    some("panelledWall", out.perimeterWall, 40);
    some("districtCauseway", dist2 && !castle && !necro, 12);
    out.cryptLevels = has("cryptLevels") ? fixed.cryptLevels : !tomb && !out.hiddenChamber && roll("cryptLevels", 100) < (tw ? 70 : own ? 15 : 6) ? 1 + roll("crypt depth", 3) : 0;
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
      },
      // (pyramid phase 1) smooth sandstone casing, small sandstone blocks, glyph bands and gold: a pyramid's capstone,
      // its wall bars and trim are glowing gold
      "Desert tomb": {
        wall: B("chisel:sandstone", 13),
        base: B("minecraft:sandstone", 2),
        pillar: B("chisel:sandstone", 4),
        skirting: B("minecraft:sandstone", 2),
        accent: B("chisel:sandstone_scribbles", 0),
        frame: B("minecraft:sandstone", 1),
        floor: B("chisel:sandstone", 15),
        aisle: B("chisel:sandstone", 14),
        ceiling: B("minecraft:sandstone", 2),
        light: B("chisel:glowstone", 8),
        bar: B("minecraft:gold_block", 0, true),
        glass: B("minecraft:glass", 0),
        window: B("minecraft:glass", 0),
        subFloor: B("minecraft:sandstone", 0),
        subWall: B("minecraft:sandstone", 2),
        stairs: B("minecraft:sandstone_stairs", 0),
        rail: B("minecraft:fence", 0),
        slope: B("minecraft:sandstone", 2),
        trim: B("minecraft:gold_block", 0, true),
        support: B("chisel:sandstone", 4),
        supportCap: B("chisel:sandstone", 5),
        road: B("minecraft:sandstone", 0),
        roadLine: B("chisel:sandstone", 3),
        sidewalk: B("minecraft:sandstone", 2),
        yard: B("minecraft:sandstone", 0),
        green: B("minecraft:grass", 0),
        path: B("chisel:sandstone", 8),
        plaza: B("chisel:sandstone", 14),
        lampPost: B("minecraft:fence", 0),
        streetLight: B("chisel:lantern", 0)
      },
      // (pyramid phase 7) black metal and obsidian, with green light running through it: the channels, bars and
      // capstone of a tomb-world pyramid glow green
      "Tomb world": {
        wall: B("chisel:tyrian", 14),
        base: B("chisel:tyrian", 12),
        pillar: B("chisel:obsidian", 2),
        skirting: B("chisel:tyrian", 13),
        accent: B("chisel:factoryblock", 8),
        frame: B("chisel:tyrian", 1),
        floor: B("etfuturum:deepslate_bricks", 0),
        aisle: B("chisel:factoryblock", 4),
        ceiling: B("etfuturum:deepslate_bricks", 2),
        light: B("chisel:froglight", 5),
        bar: B("chisel:neonite", 5, true),
        glass: B("ExtraUtilities:decorativeBlock2", 4),
        window: B("ExtraUtilities:decorativeBlock2", 4),
        subFloor: B("etfuturum:deepslate_bricks", 2),
        subWall: B("chisel:tyrian", 12),
        stairs: B("etfuturum:deepslate_tile_stairs", 0),
        rail: B("minecraft:iron_bars", 0),
        slope: B("chisel:tyrian", 12),
        trim: B("chisel:neonite", 5, true),
        support: B("chisel:obsidian", 2),
        supportCap: B("chisel:tyrian", 12),
        road: B("chisel:obsidian", 12),
        roadLine: B("chisel:neonite", 5),
        sidewalk: B("etfuturum:deepslate_bricks", 2),
        yard: B("minecraft:gravel", 0),
        green: B("etfuturum:soul_soil", 0),
        path: B("etfuturum:coarse_dirt", 0),
        plaza: B("etfuturum:deepslate_bricks", 0),
        lampPost: B("minecraft:nether_brick_fence", 0),
        streetLight: B("chisel:froglight", 5),
        spire: B("minecraft:obsidian", 0),
        worn: B("etfuturum:deepslate_bricks", 3)
      },
      // (pyramid phase 7) a ruin in the jungle: pale limestone, carved mazestone, jungle wood and gold, with mossy stone
      // brick along its foot, stairs and slopes (the one theme with mossy blocks)
      "Jungle temple": {
        wall: B("chisel:limestone", 5),
        base: B("minecraft:stonebrick", 1),
        pillar: B("chisel:limestone", 14),
        skirting: B("TwilightForest:tile.TFMazestone", 1),
        accent: B("TwilightForest:tile.TFMazestone", 3),
        frame: B("minecraft:log", 3),
        floor: B("chisel:limestone", 13),
        aisle: B("TwilightForest:tile.TFMazestone", 1),
        ceiling: B("minecraft:planks", 3),
        light: B("minecraft:glowstone", 0),
        bar: B("minecraft:gold_block", 0, true),
        glass: B("minecraft:glass", 0),
        window: B("minecraft:glass", 0),
        subFloor: B("minecraft:stonebrick", 0),
        subWall: B("TwilightForest:tile.TFMazestone", 1),
        stairs: B("etfuturum:mossy_stone_brick_stairs", 0),
        rail: B("minecraft:cobblestone_wall", 0),
        slope: B("minecraft:stonebrick", 1),
        trim: B("minecraft:gold_block", 0, true),
        support: B("minecraft:log", 3),
        supportCap: B("chisel:limestone", 14),
        road: B("minecraft:cobblestone", 0),
        roadLine: B("chisel:limestone", 14),
        sidewalk: B("minecraft:stonebrick", 0),
        yard: B("minecraft:gravel", 0),
        green: B("minecraft:grass", 0),
        path: B("etfuturum:grass_path", 0),
        plaza: B("chisel:limestone", 13),
        lampPost: B("minecraft:cobblestone_wall", 0),
        streetLight: B("minecraft:glowstone", 0),
        worn: B("chisel:moss", 0)
      }
    };
  }
  var RANDOM_LATER = ["Desert tomb", "Tomb world", "Jungle temple"];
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
    pyramidRoof: "off",
    pyramidPlan: "random",
    pyramidTop: "auto",
    pyramidRooms: "chambers",
    pyramidFaces: "smooth",
    terraceDepth: 6,
    pyramidStairs: "inside",
    pyramidEntrance: false,
    pyramidGallery: false,
    roofComb: false,
    decay: false,
    faceBands: "off",
    capstoneBlock: "auto",
    capstoneSize: "5",
    cornerRidges: false,
    serdab: false,
    lightSlot: false,
    sarcophagus: false,
    necroPlace: "middle",
    necroDecor: false,
    tombDetails: false,
    corbelCeilings: false,
    wallNiches: false,
    obelisks: "off",
    taludTablero: false,
    roofCombs: false,
    ridgeLines: false,
    panelledWall: false,
    districtCauseway: false,
    cryptLevels: 0,
    hiddenChamber: false,
    pyramidShafts: false,
    relievingChambers: false,
    tombLevels: 2,
    tombDescent: "corridor",
    tombEntrance: "mastaba",
    tombAxis: "straight",
    tombWell: false,
    cryptHalls: false,
    necroSats: 2,
    causeway: true,
    enclosure: "single",
    avenue: "statues",
    sacredLake: true,
    mastabas: true,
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
    allRoomSize: null,
    locks: [],
    roomShape: "rect",
    roundRoof: "dome",
    oddRooms: false,
    origin: [0, 64, 0],
    facing: 0,
    gradients: {},
    progress: null
  });
  var PLAN_KEYS = () => [...Object.keys(DEFAULT()), "paletteFrom", "paletteGen", "accentShift"];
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
    const swap = (ref2) => {
      if (!ref2) return ref2;
      const i = blockInfo(cat2, ref2);
      if (!i || canMake(i)) return ref2;
      const k = `${ref2.id}:${ref2.meta | 0}`;
      if (!swaps.has(k)) swaps.set(k, { from: i, to: standIn(i, cat2.rows) });
      const to = swaps.get(k).to;
      return to ? { id: to.id, meta: to.meta, glow: !!ref2.glow && !to.light } : ref2;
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
    pal.gold = blockInfo(cat2, { id: "minecraft:gold_block", meta: 0 });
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
    if (S.oddRooms && !STYLES[S.style]?.tomb) {
      const even = [...new Set(best.plan.lays)].reduce((n, l) => n + evenRooms(l).length, 0);
      if (even) model.warnings.push(`${even} room${even > 1 ? "s are" : " is"} still an even number of blocks across: no wall next to ${even > 1 ? "them" : "it"} could move. Try another seed, or a slightly different footprint.`);
    }
    if (best.plan.atriumCut) model.warnings.push("With massing, the atrium stops one floor below where only the core rises on, so the stairs up have floor to stand on.");
    if (best.plan.noWell) model.warnings.push("The ground floor has no room large enough for an atrium. Make the core or largest room bigger.");
    else if ((S.atrium | 0) > 1 && S.floors > 1 && !STYLES[S.style]?.castle && !STYLES[S.style]?.tomb && !floorPlan(S, 1).own) model.warnings.push("The atrium needs floor 2 to have its own plan.");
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
    const all = Object.keys(presets(cat2)).filter((n) => !RANDOM_LATER.includes(n)), p = progressIndex(before, cat2);
    setProgress(p);
    const fit = p < 0 ? all : all.filter((n) => presetTier(cat2, n) <= p);
    const names = fit.length ? fit : all, later = RANDOM_LATER.filter((n) => presets(cat2)[n] && (p < 0 || presetTier(cat2, n) <= p));
    let tried = 0, found = null, last = [], S = null;
    for (; tried < 15 && !found; tried++) {
      S = { ...clone(before), ...randomSettings(rand, names, lockedValues(before), { symmetric: before.symmetric, mirror: before.mirror, later }) };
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
          if (r.plan.lays.some((l) => l.plot && Math.max(...l.plot) > RANDOM_PLOT)) last.push(`The room sizes set grow the plot past ${RANDOM_PLOT} blocks, the largest Randomize makes.`);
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
    necropolis: "A pyramid complex: the main pyramid with a mortuary temple before it, a causeway to a valley temple at the plot's edge, satellite pyramids, a sacred lake and rows of mastabas, inside an enclosure wall.",
    tomb: "A small building on the surface over 1 to 4 levels dug into the ground: stair halls, passages with side chambers or crypts, pillared halls and, deepest, the burial chamber, with earth all round.",
    pyramid: "A square building whose floors step in as they rise: a true pyramid under sloped faces with a capstone, or a step pyramid with terraces. Each floor has its own plan, the pyramid chambers or another room style.",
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
      { label: "Pyramid", id: "pyrF", ctx: true, items: [
        { type: "select", key: "pyramidPlan", label: "Pyramid plan", options: [["random", "Picked from the seed"], ["true", "True pyramid (sloped faces over every floor)"], ["step", "Step pyramid (terraces you can walk on)"], ["temple", "Temple (terraces, a stair up the front, a temple room on top)"], ["ziggurat", "Ziggurat (buttressed terraces, a triple stair, a shrine on top)"], ["nubian", "Nubian (steep faces, a chapel at the front)"], ["tombworld", "Tomb world (steep, glowing channels, a crystal on top)"]], help: "True: sloped faces at 45\xB0 over the whole building, from the top of the ground floor's walls to a capstone; each floor stands in from the one below by its floor-to-floor height. Step: each floor stands in by the terrace depth, leaving a terrace you can walk on round it. Temple: a step pyramid with a sloped course and a framed panel along the foot of each floor's walls (talud-tablero), a stair up the front with a serpent head at the foot of each balustrade, and the top floor one temple room. Ziggurat: a step pyramid with shallow buttresses along its walls, a triple stair up to a gate on the first terrace, and the top floor one room, the shrine. Nubian: faces twice as steep as a true pyramid's, so more floors fit on a small plot, and a chapel behind a pylon (two broad towers) at the front doorway. Tomb world: as steep as a Nubian pyramid, with glowing channels up its corner ridges and round its faces at each floor, a blade on each corner, a deep portal at the front doorway and a glowing crystal on a short neck on top." },
        { type: "select", key: "pyramidRooms", label: "Floor plan", options: [["chambers", "Pyramid chambers (a core with chambers round it)"], ["spine", "Spine"], ["grid", "Campus grid"], ["cross", "Cross"]], help: "How each floor is laid out. Pyramid chambers: a core in the middle with a corridor round it, a passage along each centre line out to the walls, and chambers in the four quarters. Or one of the other room styles, fitted inside each floor (a floor under 25 across has the chambers)." },
        { type: "select", key: "pyramidTop", id: "pyramidTopF", label: "Top", options: [["auto", "As the plan has it"], ["capstone", "Capstone"], ["platform", "Landing platform"], ["temple", "Temple room"], ["comb", "Temple room with a roof comb"]], help: "What stands on top. As the plan has it: a capstone on a true, Nubian or tomb-world pyramid (there a glowing crystal), a temple room on a temple or ziggurat, a flat roof on a step pyramid. Capstone: on a pyramid with terraces, a small pyramid over the top floor. Landing platform: the top floor's roof is a flat pad with a ring, a cross and corner lamps, and a ladder up to it from inside. Temple room: the top floor is one room with its doorway to the front; on a true, Nubian or tomb-world pyramid it stands in the open, on a terrace where the faces stop. With a roof comb: a pierced crest along its roof. It needs two floors or more." },
        { type: "select", key: "pyramidFaces", id: "pyramidFacesF", label: "Faces", options: [["smooth", "Smooth (slopes)"], ["stepped", "Stepped"]], help: "A true pyramid's faces: ArchitectureCraft slopes with hip pieces at the corners (stepped while slopes are off), or a step at each course." },
        { type: "select", key: "faceBands", id: "faceBandsF", label: "Bands on the faces", options: [["off", "None"], ["3", "Every 3 courses"], ["5", "Every 5 courses"], ["8", "Every 8 courses"]], help: "A course of the Accent block round the faces every few courses up." },
        { type: "check", key: "cornerRidges", id: "cornerRidgesC", label: "Corner ridges", help: "The corners of the faces in the frame block, from the ground up to the capstone (a tomb-world pyramid's already glow)." },
        { type: "select", key: "capstoneBlock", id: "capstoneBlockF", label: "Capstone", options: [["auto", "Glowing (light bar block)"], ["gold", "Gold"], ["glass", "Glass (window block)"], ["accent", "Accent block"]], help: "What the capstone is made of. A tomb-world pyramid has its crystal instead." },
        { type: "select", key: "capstoneSize", id: "capstoneSizeF", label: "Capstone size", options: [["3", "3 across"], ["5", "5 across"], ["7", "7 across"]], help: "How wide the capstone is at its foot (a block more on a pyramid an even number of blocks across)." },
        { type: "range", key: "terraceDepth", id: "terraceDepthF", label: "Terrace depth (blocks)", slider: [3, 12], min: 3, max: 12 },
        { type: "select", key: "pyramidStairs", id: "pyramidStairsF", label: "Outside stairs", options: [["inside", "Inside only"], ["front", "A stair up the front"], ["four", "A stair up each side"], ["triple", "A triple stair (three flights to a gate)"]], help: "Inside only: the floors are joined by their stairs inside. A stair up the front: a broad stair up the middle of the south face, from the ground to the top floor's doorway, on solid fill with a balustrade either side. A stair up each side: one up the middle of every face, as El Castillo has. A triple stair: one flight straight out from the front and one along the wall from either side, meeting under a gate on the first terrace, as at Ur; the terraces are at least two blocks deeper than a floor is high. The plot grows to fit them; the doorways they pass over are walled up. A temple always has the stair up the front (Inside only counts as that) and a ziggurat its triple stair, and with Mirror both axes on a pyramid's stairs go up all four sides (with the plan mirrored front to back, up the front and the back); mirrored both ways a triple stair is one straight stair up each side." },
        { type: "check", key: "pyramidEntrance", id: "pyramidEntranceC", label: "Entrance passage", help: "A passage 3 deep built out from the ground floor's south doorway, with a corbelled roof (each course stepping in, on upside-down stairs) and two plug blocks hung half-lowered in it. The plot grows to fit it. Not with a stair up the front." },
        { type: "check", key: "lightSlot", id: "lightSlotC", label: "Light slot", help: "A glazed slot over the front doorway, in line with openings through every wall behind it, so light falls along the passage onto a lamp in the far wall of the core (as at Newgrange). It needs a doorway in line with the core, as the pyramid chambers floor plan has." },
        { type: "check", key: "pyramidGallery", id: "pyramidGalleryC", label: "Grand Gallery", help: "A true pyramid's stair up the middle of its south side: in each floor a flight runs up the passage from the south doorway and out through the ceiling, coming up at the next floor's doorway, so one straight stair joins every floor." },
        { type: "check", key: "roofComb", id: "roofCombC", label: "Roof comb", help: "A temple's crest: a pierced wall along the middle of the temple room's roof, in three tiers, each narrower than the one below, their top courses glowing." },
        { type: "check", key: "hiddenChamber", id: "hiddenChamberC", label: "Hidden chamber", help: "A low room under the core of the ground floor, reached by a flight of stairs down from the core. Not with a basement or crypt levels." },
        { type: "check", key: "pyramidShafts", id: "pyramidShaftsC", label: "Shafts", help: "A true pyramid's shafts: from the middle of the top floor's north and south walls, a 1 \xD7 1 channel lined in the face block runs out to the face, where it ends in a light." },
        { type: "check", key: "relievingChambers", id: "relievingChambersC", label: "Relieving chambers", help: "A true pyramid's relieving chambers: over the top floor's core, under the faces, three low gaps between beams of the pillar block, with a pent roof of slopes over them (a stepped one with slopes off). Closed in, seen with the Cut slider." },
        { type: "check", key: "decay", id: "decayC", label: "Decay", help: "A pyramid worn by time: patches of its faces and outside walls in the Worn blocks part, and here and there a slope missing from a steep pyramid's faces, always with a full block behind it. Picked from the seed. Nothing you walk on is touched." },
        { type: "hint", id: "pyrHint", for: "pyramidPlan", fold: true, text: "Each floor above the ground is a smaller square in the middle of the one below, with its own plan and a doorway in the middle of each side out onto the roof below: a step pyramid's terrace, or a true pyramid's space under the faces (lit, for cables, pipes and machines). The floors stop before one would be under 9 across. Outside stairs, talud-tablero and buttresses use the Base block, their mouldings the Frame block. The faces and capstone use the Tower roofs block (the Slopes block while that is unset) and the wall light bar block." }
      ] },
      { label: "Tomb", id: "tombF", ctx: true, items: [
        { type: "range", key: "tombLevels", id: "tombLevelsF", label: "Levels below ground", slider: [1, 4], min: 1, max: 4 },
        { type: "select", key: "tombDescent", id: "tombDescentF", label: "Going down", options: [["corridor", "Descending corridors"], ["hall", "Stair halls"]], help: "Descending corridors: each level runs on from the one above, further along the plot, down a flight at the end of its hall (the Valley of the Kings), with a way back up from the burial chamber. Stair halls: the levels lie one under another, joined by flights in a stair hall under the building." },
        { type: "select", key: "tombEntrance", id: "tombEntranceF", label: "Surface entrance", options: [["mastaba", "Mastaba (a low hall with a sloped foot)"], ["pylon", "Pylon gateway (two tall towers at the front)"], ["rock", "Rock-cut front (set into a mound)"], ["pyramid", "Pyramid (a hall under a pyramid)"]], help: "The building on the surface, over the first stair hall: a mastaba, a hall between two tall pylons, a hall set into a mound of earth with only its front open, or a hall under a pyramid roof." },
        { type: "select", key: "tombAxis", id: "tombAxisF", label: "Plan shape", options: [["straight", "Straight"], ["bent", "Bent (steps aside at each level)"], ["cross", "Straight, with a cross-shaped burial chamber"]], help: "The line the levels follow. Bent: each level's passage steps across to one side and back (descending corridors only). Cross: the burial chamber is a cross, its arms out from the middle (Newgrange)." },
        { type: "check", key: "tombWell", id: "tombWellC", label: "Well shafts", help: "A pit 4 deep across the passage of each level but the deepest, with a light at its foot and a walkway along the middle over it (descending corridors only)." },
        { type: "check", key: "cryptHalls", id: "cryptHallsC", label: "Crypt halls", help: "Each level's passage is a long gallery with rows of small identical crypts either side, for single machines or storage." },
        { type: "check", key: "tombDetails", id: "tombDetailsC", label: "Tomb details", help: "Corbelled passages (the top of each passage steps in on upside-down stairs), a lit niche in the passage walls every few blocks, and a false door (a framed panel) in the middle of each chamber's outside wall." },
        { type: "check", key: "sarcophagus", label: "Sarcophagus", help: "A stone chest with a glowing line along its lid, in the middle of a tomb's burial chamber or of a pyramid's highest core with room for it." },
        { type: "check", key: "serdab", label: "Serdab", help: "A closed cell against a wall of the largest chamber of the lowest floor (or the hall, or a tomb's next level up, when no chamber has room), with a statue inside that looks out through a slit one block across." },
        { type: "hint", id: "tombHint", for: "tombLevels", fold: true, text: "Floor 1 is the deepest level and the top floor the building on the surface; Floors, odd room sizes, the basement and service floors don't apply. Each level is a stair hall, a passage (with side chambers or crypts) and a pillared hall; the deepest ends in an antechamber and the burial chamber. Descending corridors run along the plot's longer side: on a short plot, fewer levels fit. Earth fills round and over the levels, so the schematic meets the terrain: use the Cut slider or Layers to see inside." }
      ] },
      { label: "Necropolis", id: "necF", ctx: true, items: [
        { type: "range", key: "necroSats", label: "Satellite pyramids", slider: [0, 3], min: 0, max: 3, help: "Small pyramids east of the main one, in a row from the line of its south face northwards (west too, when that side has no room). Each is one room under a pyramid roof. Mirrored side to side, each has a twin on the west." },
        { type: "check", key: "causeway", label: "Walled causeway", help: "The path from the mortuary temple to the valley temple has a wall 3 high along each side, with a lamp every 6 blocks inside. Off: a plain path." },
        { type: "select", key: "enclosure", label: "Enclosure wall", options: [["off", "None"], ["single", "Single"], ["double", "Double"]], help: "A wall 5 high round the whole necropolis, a block in from the plot's edge, panelled with a buttress every 4 blocks and a false door every 16 on its outside face. The valley temple is its gate. Double: a second ring 3 inside the first." },
        { type: "select", key: "avenue", label: "Avenue", options: [["off", "None"], ["statues", "Statues"], ["obelisks", "Obelisks"], ["threes", "Obelisks in threes"]], help: "A statue or an obelisk every 4 blocks along both sides of the causeway, or obelisks in groups of three with the middle one taller." },
        { type: "check", key: "sacredLake", label: "Sacred lake", help: "A pool 2 deep behind the pyramid, with paving round it (beside the causeway when there is no room behind)." },
        { type: "check", key: "mastabas", label: "Mastaba rows", help: "Rows of small flat-roofed huts, one room each, wherever the plot has room, nearest the pyramid first (40 at most)." },
        { type: "select", key: "necroPlace", label: "Main pyramid", options: [["middle", "North of the middle"], ["back", "At the back of the plot"]], help: "Where the main pyramid stands on the middle line. At the back: against the north edge, with a longer causeway before it and the sacred lake beside that." },
        { type: "check", key: "necroDecor", label: "Mostly decoration", help: "Only the main pyramid has rooms. The satellite pyramids, mastabas and temples are solid landmarks, and the way in runs straight through the two temples." },
        { type: "hint", id: "necHint", for: "necroSats", fold: true, text: "The main pyramid stands on the middle line, north of the plot's middle or at its back, and is half as wide as the plot's shorter side; it takes the Pyramid settings. Before its south face, a mortuary temple with doors north and south, and a causeway from it to the valley temple at the south edge, the way in. The other buildings each stand on their own with a doorway: satellite pyramids, mastabas, the temples." }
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
        { type: "range", key: "cryptLevels", id: "cryptLevelsF", label: "Crypt levels below ground", slider: [0, 4], min: 0, max: 4 },
        { type: "hint", id: "cryptLevelsHint", for: "cryptLevels", fold: true, text: "Levels below the ground floor, or below the basement: long galleries with rows of small crypts either side, for single machines or storage, with a flight of stairs down to each level. Separate buildings each get their own where there is room for the stairs." },
        { type: "check", key: "groundFill", id: "groundFillL", label: "Fill around the basement and crypts with earth", help: "Dirt below the ground and grass at it, outside the building, so a pasted schematic meets the terrain instead of leaving a pit" },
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
        { type: "check", key: "bands", label: "Accent bands near floor and ceiling" },
        { type: "check", key: "corbelCeilings", label: "Corbelled corridor ceilings", help: "Along the walls of every corridor, the top of the corridor steps in twice: a row of upside-down stairs, then a row of blocks with upside-down stairs beside them. Only where the corridor is 4 or more blocks high and nothing else is there; over stairs the headroom stays clear." }
      ] },
      { label: "Roof and defences", items: [
        { type: "check", key: "parapet", label: "Roof parapet" },
        { type: "select", key: "crenels", label: "Battlements", options: [["auto", "On castles only"], ["plain", "None"], ["1-1", "1 merlon, 1 gap"], ["2-1", "2 merlons, 1 gap"], ["3-2", "3 merlons, 2 gaps"]], help: "Merlons (raised blocks) along the parapet, with gaps (crenels) between them; every third merlon holds a lamp. Battlements replace the 45\xB0 cut on the roof edge." },
        { type: "check", key: "machicolations", label: "Machicolations (overhanging parapet)", help: "The parapet stands one block out from the wall on a row of corbels, so the roof's edge juts out. On a castle, on its towers and gatehouse; on other buildings, all round the outside of the roof, in place of the 45\xB0 roof edge cut." },
        { type: "check", key: "bartizans", label: "Bartizans (corner turrets)", help: "A small turret with a pointed cap, hung on a corbel. On a castle, on each outside corner of a square tower's top; on other buildings, on each square outside corner of the roof." },
        { type: "select", key: "pyramidRoof", label: "Pyramid roofs (square towers and the core)", options: [["off", "None"], ["smooth", "Smooth (slopes)"], ["stepped", "Stepped"]], help: "A square pyramid roof, one block up for each block in, on every tower that is not round (a castle's square and eight-sided towers, and stair towers) and on a core room that is not round, wherever nothing stands above it. Smooth: ArchitectureCraft slopes with hip corners (stepped while slopes are off). Stepped: a step at each course. It takes the place of a pointed roof or battlements; its block is the Tower roofs block." },
        { type: "check", key: "talus", label: "Talus (sloped foot of the outer walls)", help: "A sloped foot one block high along the outside of the outer walls, leaving doorways clear. Not round courtyards or a castle's bailey." },
        { type: "check", key: "roofCombs", label: "Roof comb on the core room", help: "A pierced crest on the flat roof of each building's core room (or its largest room), as on a Maya temple: three tiers along the room's longer side, each narrower than the one below, every other block of the middle course open, the top course of each glowing. Two blocks thick over a room an even number of blocks across, so mirrored plans stay mirrored. Not over round rooms or pyramid roofs; a temple has its own Roof comb setting." },
        { type: "check", key: "taludTablero", label: "Talud-tablero plinth (sloped course under a framed panel)", help: "Along the outside of the ground floor's outer walls, a sloped course under a framed panel, 4 high: the slope, a moulding course, the wall itself as the panel, and a cornice, as on the terraces of Teotihuacan. It stands in front of windows and light bars; each run ends in a full post before a doorway or a corner. In place of the talus. Not round courtyards or a castle's bailey." },
        { type: "check", key: "grandEntrance", id: "grandEntranceF", label: "Grand entrance (pylons either side of each outside door)", help: "At each doorway in the outside walls, a tall pylon either side, joined by a lintel across the front, with a lamp in each pylon. On a castle, only at the main doors: the keep or great hall, and the gates. Not on other districts." },
        { type: "select", key: "obelisks", label: "Obelisks", options: [["off", "None"], ["single", "One alone in each plaza, lawn and courtyard"], ["pairs", "A pair before each outside door"], ["threes", "Three together in each plaza, lawn and courtyard"]], help: "Obelisks of the pillar block on a plinth, with a glowing tip, 7 high. One alone: in the middle of each open stretch of plaza, lawn or yard, and of each open courtyard (a pair, where the middle falls between two blocks). A pair before each door: one either side of each outside doorway, 2 out from the wall (the plot grows to fit them). Three together: three in a row, the middle one 9 high. Never in water, on a road or by a doorway." },
        { type: "check", key: "perimeterWall", id: "perimeterWallF", label: "Perimeter wall with a gate", help: "A wall 4 high round the plot's edge, with a lit post every 8 blocks and one gate. Round a building it stands 10 out (6 out from the foot of a pyramid's stair up the front), with a paved yard inside and a walk from the gate to the main door; round a district the streets run out to it and the gate is where a road meets the edge. The plot grows to make room. Not on castles." },
        { type: "check", key: "panelledWall", id: "panelledWallF", label: "Panelled wall with false doors", help: "The perimeter wall as a pharaoh's enclosure: a buttress of the pillar block every 4 blocks, standing one block higher, with a lamp on every other one, and a false door (two posts and a lintel of the frame block) every 16 blocks between two buttresses. Counted from the middle of each side." },
        { type: "check", key: "bentApproach", id: "bentApproachF", label: "Bent approach (the gate is off to one side)", help: "The gate is set off to one side of the main door, and the walk runs along inside the wall before it turns to the door, so the way in is not a straight line." },
        { type: "check", key: "districtCauseway", id: "districtCausewayF", label: "Causeway between two buildings", help: "A paved way raised one block, with a wall 2 high and lamps along each side, from one building's outside doorway to another's. It takes the largest two buildings that are not far apart and have open ground between their doorways. The ground before each doorway stays level and open at the sides; where a street or a path crosses, the walls stop and steps go up on each side. A mirrored plan gets its mirror image too." },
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
        { type: "check", key: "wallNiches", label: "Lit niches in corridor walls", help: "A lamp set into the corridor walls under a frame block, every 4 blocks along a straight wall (counted from the middle, so a mirrored plan stays mirrored), never beside a doorway, in a window or a light bar. Only in corridors 5 or more blocks high." },
        { type: "check", key: "ridgeLines", label: "Glowing ridge lines on outside corners and roof edges", help: "The neon trim on the outside: each outside corner where two straight walls meet glows from the ground to the roof, and so does the top of every outside wall (the roof edge, parapet or merlons), glowbrushed in their own blocks. Not the steps of round or eight-sided walls. No light sources turns it off." },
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
  var NUMS = ["width", "length", "rooms", "terraceDepth", "tombLevels", "necroSats", "cryptLevels", "hall", "corridor", "door", "floors", "atrium", "overhang", "pillarSpacing", "storeyH", "serviceH", "roomH", "hubH", "corrH", "doorH", "basementH", "lightSpacing"];
  var SELS = ["style", "roomShape", "roundRoof", "center", "floorStyle", "padSize", "massing", "stairTowers", "castlePlan", "castleTowers", "pyramidPlan", "pyramidTop", "pyramidRooms", "pyramidFaces", "faceBands", "capstoneBlock", "capstoneSize", "pyramidStairs", "necroPlace", "tombDescent", "tombEntrance", "tombAxis", "enclosure", "avenue", "obelisks", "towerRoof", "pyramidRoof", "corridorEdges", "windows", "courtyard", "crenels"];
  var CHKS = ["cornerRidges", "lightSlot", "sarcophagus", "serdab", "necroDecor", "basement", "groundFill", "service", "autoLight", "floorLights", "ceilingLights", "wallBars", "bands", "courtWindows", "courtLights", "domeGlow", "hangTurrets", "streetLamps", "parapet", "portcullis", "barbican", "moat", "moatWater", "drawbridge", "flankTowers", "machicolations", "bartizans", "talus", "taludTablero", "roofCombs", "grandEntrance", "perimeterWall", "panelledWall", "districtCauseway", "bentApproach", "corbelCeilings", "wallNiches", "pyramidEntrance", "pyramidGallery", "roofComb", "tombDetails", "hiddenChamber", "pyramidShafts", "relievingChambers", "decay", "tombWell", "cryptHalls", "causeway", "sacredLake", "mastabas", "water", "ridgeLines", "parapetLamps", "perRoom", "shapes", "chamfer", "trim", "bevel", "roofSlope", "skybridge", "floatBridges", "symmetric", "mirror", "oddRooms"];
  var LOCKABLE = [...NUMS, ...SELS, ...CHKS.filter((k) => k !== "autoLight"), "entrances", "seed", "preset", "allRoomSize"];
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
    h.entrF = district2 && !STYLES[S.style]?.necropolis;
    h.floatBridgesF = S.style !== "pavilion" || !multi;
    h.skybridgeF = h.hallF = !(S.style === "pavilion" || ownPlans(S).some((f) => f.style === "pavilion"));
    h.basementF = h.basementHint = !S.basement;
    h.cryptLevelsF = h.cryptLevelsHint = S.style === "tomb";
    h.groundFillL = !S.basement && (h.cryptLevelsF || !(S.cryptLevels > 0));
    h.pavF = h.hallF && h.floatBridgesF;
    h.hangTurretsF = S.style !== "tower" || !multi;
    h.castleF = !castle;
    const pyramid = !!STYLES[S.style]?.pyramid;
    h.necF = !STYLES[S.style]?.necropolis;
    h.pyrF = !pyramid;
    const zig = S.pyramidPlan === "ziggurat", nubian = S.pyramidPlan === "nubian" || S.pyramidPlan === "tombworld";
    const terraced = S.pyramidPlan === "step" || S.pyramidPlan === "temple" || zig;
    h.pyramidTopF = !multi;
    h.pyramidFacesF = terraced && S.pyramidTop !== "capstone";
    const crystal = S.pyramidPlan === "tombworld";
    h.faceBandsF = h.pyramidFacesF;
    h.cornerRidgesC = h.pyramidFacesF || crystal;
    h.capstoneBlockF = h.capstoneSizeF = crystal || S.pyramidTop !== "capstone" && (terraced || !!S.pyramidTop && S.pyramidTop !== "auto");
    h.lightSlotC = S.pyramidPlan === "step" && S.pyramidStairs !== "inside" || S.pyramidPlan === "temple" || zig || S.pyramidPlan === "nubian";
    h.terraceDepthF = S.pyramidPlan === "true" || nubian;
    const temple = S.pyramidPlan === "temple";
    h.pyramidStairsF = S.pyramidPlan === "true" || nubian;
    h.pyramidGalleryC = terraced || nubian;
    h.pyramidShaftsC = terraced || ["temple", "comb"].includes(S.pyramidTop);
    h.relievingChambersC = terraced || ["platform", "temple", "comb"].includes(S.pyramidTop);
    h.pyramidEntranceC = S.pyramidPlan === "step" && S.pyramidStairs !== "inside" || temple || zig || nubian;
    h.roofCombC = !temple || !!S.pyramidTop && S.pyramidTop !== "auto";
    h.hiddenChamberC = !!S.basement || S.cryptLevels > 0;
    const tomb = S.style === "tomb";
    h.tombF = !tomb && !pyramid;
    h.tombLevelsF = h.tombDescentF = h.tombEntranceF = h.tombAxisF = h.cryptHallsC = h.tombHint = !tomb;
    h.tombWellC = !tomb || S.tombDescent === "hall";
    h.grandEntranceF = district2 && !castle;
    h.perimeterWallF = castle || !!STYLES[S.style]?.necropolis;
    h.bentApproachF = castle || district2 || !S.perimeterWall;
    h.districtCausewayF = !district2 || castle || !!STYLES[S.style]?.necropolis;
    h.panelledWallF = h.perimeterWallF || !S.perimeterWall;
    h.drawbridgeL = h.moatWaterL = !S.moat;
    h.moatHint = !S.moat || !!S.moatWater;
    h.storeyHF = h.floorsHint = h.atriumF = h.overhangF = h.heightsHint = !multi;
    if (castle) h.overhangF = h.atriumF = true;
    h.upperF = !multi;
    h.pillarSpacingF = !multi || !S.overhang;
    h.massingF = h.massingHint = !multi || district2 || repeat;
    h.stairTowersF = h.stairTowersHint = !multi || !STAIR_TOWER_STYLES.includes(S.style);
    if (stairTowersOn(S)) h.overhangF = h.pillarSpacingF = true;
    if (pyramid || tomb) h.massingF = h.massingHint = h.overhangF = h.pillarSpacingF = h.stairTowersF = h.stairTowersHint = true;
    if (tomb) {
      h.storeyHF = h.heightsHint = false;
      h.atriumF = h.upperF = h.floorsHint = true;
    }
    h.padSizeF = S.floorStyle !== "pads" && !Object.values(S.roomOverrides || {}).some((o) => o.floor === "pads");
    h.serviceC = !multi || castle || pyramid || tomb;
    h.serviceF = h.serviceHint = !S.service || !multi || castle || pyramid || tomb;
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
  function toggleLocks(S, keys2) {
    const locks = S.locks || [];
    const all = keys2.every((k) => locks.includes(k));
    S.locks = (all ? locks.filter((k) => !keys2.includes(k)) : [.../* @__PURE__ */ new Set([...locks, ...keys2])]).filter((k) => LOCKABLE.includes(k));
  }
  var sectionLocks = (panel) => [
    ...PANELS.find((p) => p.key === panel).groups.flatMap((g) => g.items),
    ...Object.values(WINDOWS).filter((w) => w.panel === panel).flatMap((w) => w.items)
  ].map(lockKey).filter(Boolean).concat(panel === "rooms" ? ["allRoomSize"] : []);
  var lockKey = (i) => i.type === "custom" ? i.key === "theme" ? "preset" : LOCKABLE.includes(i.key) ? i.key : null : LOCKABLE.includes(i.key) ? i.key : null;
  var itemOf = (key) => [...PANELS.flatMap((p) => p.groups.flatMap((g) => g.items)), ...Object.values(WINDOWS).flatMap((w) => w.items)].find((i) => i.key === key && i.type !== "custom");
  var lockState = (keys2, locks) => {
    const n = keys2.filter((k) => locks.includes(k)).length;
    return !keys2.length ? "none" : n === keys2.length ? "all" : n ? "some" : "off";
  };

  // ../../docs/js/parts.js
  var THEME_STRIP = ["wall", "base", "pillar", "accent", "floor", "aisle", "ceiling", "light"];
  var PART_GROUPS = [
    ["Walls", ["wall", "base", "pillar", "skirting", "accent", "frame", "worn"]],
    ["Floors and ceilings", ["floor", "aisle", "ceiling", "spire"]],
    ["Lights and glass", ["light", "bar", "trim", "window", "glass"]],
    ["Stairs and basement", ["stairs", "rail", "subFloor", "subWall"]],
    ["Slopes and supports", ["slope", "support", "supportCap"]],
    ["Outdoors", ["road", "roadLine", "sidewalk", "yard", "green", "path", "plaza", "lampPost", "streetLight"]],
    ["Castle", ["portcullis", "bridgeDeck", "bridgeFrame", "chain"]]
  ];
  var ROLE = Object.fromEntries(ROLES.map((r) => [r.key, r]));
  function roleShown(S, r) {
    const below = S.basement || (S.cryptLevels | 0) > 0 && S.style !== "tomb";
    if (r.sub && !below) return false;
    if (r.stairs && !below && S.floors < 2) return false;
    if (r.shapes && !S.shapes) return false;
    if (r.overhang && (S.floors < 2 || !S.overhang)) return false;
    if (r.ground && !STYLES[S.style]?.district && !(S.perimeterWall && !STYLES[S.style]?.castle && ["yard", "sidewalk"].includes(r.key))) return false;
    if (r.worn) return !!S.decay && !!STYLES[S.style]?.pyramid;
    if (r.spire && !STYLES[S.style]?.pyramid && S.roundRoof !== "spire" && !S.bartizans && !(S.style === "castle" && S.towerRoof === "spire") && !["smooth", "stepped"].includes(S.pyramidRoof)) return false;
    if (r.castle && !(S.style === "castle" && S[r.castle] && (r.castle !== "drawbridge" || S.moat))) return false;
    return true;
  }
  var unsetText = (S, r) => r.worn ? "The Base block" : !r.spire ? "\u2014" : STYLES[S.style]?.pyramid ? "The Slopes block" : "Each room's accent colour";
  function partGroups(S) {
    const grouped = new Set(PART_GROUPS.flatMap(([, ks]) => ks));
    const groups = [...PART_GROUPS, ["Other", ROLES.map((x) => x.key).filter((k) => !grouped.has(k))]];
    return groups.map(([name, keys2]) => [name, keys2.map((k) => ROLE[k]).filter((x) => x && roleShown(S, x))]).filter(([, rs]) => rs.length);
  }
  function useTheme(S, name, cat2) {
    const p = presets(cat2)[name];
    if (!p) return false;
    S.preset = name;
    S.paletteFrom = null;
    S.palette = p;
    return true;
  }
  function setPart(S, key, ref2) {
    if (!ROLE[key] || !ref2 || !ref2.id) return false;
    S.palette[key] = ref2;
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
    if (p.key === "spire") return !!STYLES[S.style]?.pyramid || round && S.roundRoof === "spire" || ["smooth", "stepped"].includes(S.pyramidRoof);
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
    for (const [room2, ov] of Object.entries(S.roomOverrides || {}))
      for (const k of ["accent", "bar"]) {
        const i = ov[k] && info(ov[k]);
        if (i && i.tier > p) out.push({ where: room2, row: i });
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
  function shown(cat2, ref2, prog) {
    const i = blockInfo(cat2, ref2);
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
        none: unsetText(S, r)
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
    const { shown: shown3, total, count } = pickList(S, cat2, opts), tn = (i) => cat2.tiers[i] || "?";
    return {
      count,
      total,
      more: Math.max(0, total - (opts.limit ?? 200)),
      groups: cat2.groups,
      on: opts.on || finderFilters(),
      filters: FILTERS.filter((f) => f.key !== "tier" || progressIndex(S, cat2) >= 0).map((f) => ({ key: f.key, label: f.label, hint: f.hint })),
      rows: shown3.map(({ row: r, d }) => ({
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

  // ../../docs/js/rooms.js
  var ROOM_FLOORS = [["", "Floor: as building"], ...FLOOR_DESIGNS.filter((d) => d.key !== "mixed").map((d) => [d.key, d.label])];
  function roomRows(S, plan) {
    const LAYS = plan.lays, out = [];
    LAYS.forEach((lay, f) => {
      if (f && lay === LAYS[f - 1]) return;
      let label = null;
      if (LAYS.length > 1) {
        let last = f;
        while (last + 1 < LAYS.length && LAYS[last + 1] === lay) last++;
        label = last > f ? `Floors ${f + 1}\u2013${last + 1}` : `Floor ${f + 1}`;
      }
      const acc = plan.accs[f] || [], rooms = [];
      const bldRooms = /* @__PURE__ */ new Map();
      if (lay.district) {
        for (const s of lay.spaces) if (s.bld && s.area && s.box && s.kind !== "corridor" && !s.tower) {
          if (!bldRooms.has(s.bld)) bldRooms.set(s.bld, []);
          bldRooms.get(s.bld).push(s);
        }
      }
      const order = lay.district ? [...lay.spaces].sort((a, b) => (a.bld && bldRooms.has(a.bld) ? lay.spaces.indexOf(bldRooms.get(a.bld)[0]) : lay.spaces.indexOf(a)) - (b.bld && bldRooms.has(b.bld) ? lay.spaces.indexOf(bldRooms.get(b.bld)[0]) : lay.spaces.indexOf(b)) || !!b.door - !!a.door || lay.spaces.indexOf(a) - lay.spaces.indexOf(b)) : lay.spaces;
      const headed = /* @__PURE__ */ new Set();
      for (const s of order) {
        if (s.kind === "corridor" || !s.area) continue;
        const b = s.box, a = acc[s.id] || {}, ov = S.roomOverrides[roomKey(f, s.name)] || {};
        const sz = ov.size || {}, W2 = sz.w | 0, L = sz.l | 0, want = W2 || L ? { w: W2, l: L } : null;
        const w = b.x1 - b.x0 + 1, l = b.z1 - b.z0 + 1, notes = [];
        if (want && S.oddRooms && (want.w > 0 && !(want.w % 2) || want.l > 0 && !(want.l % 2))) {
          const ww = want.w > 0 ? want.w % 2 ? want.w : want.w + 1 : w, ll = want.l > 0 ? want.l % 2 ? want.l : want.l + 1 : l;
          notes.push(`Odd room sizes: built ${ww} \xD7 ${ll}`);
        }
        const tw = (lay.sizeTwins || []).find((t) => t.name === (s.origName || s.name));
        if (tw) notes.push(`Mirror image of ${tw.of}: same size`);
        const e = (lay.sizeShort || []).find((e2) => e2.name === (s.origName || s.name) && (want || tw || e2.all));
        if (e) notes.push(e.all ? `Came out ${e.w} \xD7 ${e.l}: short of the size for all rooms` : `Came out ${e.w} \xD7 ${e.l}: the plot can't grow to fit it here`);
        const took = (lay.sizeRemoved || []).filter((x) => x.for === (s.origName || s.name)).map((x) => x.name);
        if (took.length) notes.push(`Took the place of ${took.join(", ")}: the plot is at its ${MAX_PLOT}-block limit`);
        let building2 = null;
        const br = s.bld && bldRooms.get(s.bld);
        if (br && br.length > 1 && roomsSizable(S) && !headed.has(s.bld)) {
          headed.add(s.bld);
          const main = br.find((q) => q.door) || br[0], bov = S.roomOverrides[roomKey(f, main.name)] || {}, bz = bov.bsize || {};
          const bW = bz.w | 0, bL = bz.l | 0, bwant = bW || bL ? { w: bW, l: bL } : null;
          const w2 = Math.max(...br.map((q) => q.box.x1)) - Math.min(...br.map((q) => q.box.x0)) + 1;
          const l2 = Math.max(...br.map((q) => q.box.z1)) - Math.min(...br.map((q) => q.box.z0)) + 1, bn = [];
          const orig = main.origName || main.name;
          if (bwant && S.oddRooms && (bW > 0 && !(bW % 2) || bL > 0 && !(bL % 2))) bn.push(`Odd room sizes: built ${bW > 0 ? bW % 2 ? bW : bW + 1 : w2} \xD7 ${bL > 0 ? bL % 2 ? bL : bL + 1 : l2}`);
          const btw = (lay.bldTwins || []).find((t) => t.name === orig);
          if (btw) bn.push(`Mirror image of ${btw.of}'s building: same size`);
          const bs = (bwant || btw) && (lay.bldShort || []).find((e2) => e2.name === orig);
          if (bs) bn.push(`Came out ${bs.w} \xD7 ${bs.l}: there isn't room for it here`);
          building2 = { name: main.name, orig, size: `${w2} \xD7 ${l2} inside \xB7 ${br.length} rooms`, w: w2, l: l2, want: bwant, note: bn.length ? bn.join(" \xB7 ") : null };
        }
        rooms.push({
          f,
          name: s.name,
          orig: s.origName || s.name,
          ...building2 ? { building: building2 } : {},
          size: `${w} \xD7 ${l} inside${s.kind === "hub" ? " \xB7 core" : ""}`,
          accent: a.accent || S.palette.accent,
          bar: a.bar || S.palette.bar,
          floor: ov.floor || "",
          w,
          l,
          want,
          sizable: !s.tower && !s.stairTower && roomsSizable(S),
          note: notes.length ? notes.join(" \xB7 ") : null
        });
      }
      out.push({ label, rooms });
    });
    return out;
  }
  function renameRoom(S, f, name, orig, value) {
    const v = String(value ?? "").trim() || orig;
    if (v === orig) delete S.roomNames[roomKey(f, orig)];
    else S.roomNames[roomKey(f, orig)] = v;
    const ov = S.roomOverrides[roomKey(f, name)];
    if (ov) {
      delete S.roomOverrides[roomKey(f, name)];
      S.roomOverrides[roomKey(f, v)] = ov;
    }
  }
  function setRoomBlock(S, f, name, which, ref2) {
    S.roomOverrides[roomKey(f, name)] = { ...S.roomOverrides[roomKey(f, name)] || {}, [which]: ref2 };
  }
  function setRoomFloor(S, f, name, design) {
    const ov = { ...S.roomOverrides[roomKey(f, name)] || {} };
    if (design) ov.floor = design;
    else delete ov.floor;
    if (Object.keys(ov).length) S.roomOverrides[roomKey(f, name)] = ov;
    else delete S.roomOverrides[roomKey(f, name)];
  }
  var FIT_MACHINES = [[3, "Coke Oven, EBF"], [5, "Pyrolyse Oven"], [7, "Chemical Plant"], [9, "Mega Chemical Reactor"], [11, "Coolant Tower"], [15, "Fusion Reactor"]];
  var fitMachine = (n) => (n | 0) + 8;
  var fitLabel = ([n, ex]) => `${n} \xD7 ${n} (${ex}): ${fitMachine(n)} \xD7 ${fitMachine(n)}`;
  function allRoomsNote(S, lays) {
    const short = [...new Set(lays)].reduce((n, l) => n + (l.sizeShort || []).filter((e) => e.all).length, 0);
    return S.allRoomSize && short ? `${short} room${short > 1 ? "s" : ""} couldn't reach it, so grew as far as ${short > 1 ? "they" : "it"} could: see the notes under the figures` : null;
  }
  function setRoomSize(S, f, name, w, l) {
    const v = (x) => Math.max(0, Math.min(MAX_PLOT, Math.round(+x) || 0));
    const ov = { ...S.roomOverrides[roomKey(f, name)] || {} };
    const W2 = v(w), L = v(l);
    if (W2 || L) ov.size = { w: W2, l: L };
    else delete ov.size;
    if (Object.keys(ov).length) S.roomOverrides[roomKey(f, name)] = ov;
    else delete S.roomOverrides[roomKey(f, name)];
  }
  function setAllRoomSize(S, w, l) {
    const v = (x) => Math.max(0, Math.min(MAX_PLOT, Math.round(+x) || 0));
    const W2 = v(w), L = v(l);
    S.allRoomSize = W2 || L ? { w: W2, l: L } : null;
  }
  function setBuildingSize(S, f, name, w, l) {
    const v = (x) => Math.max(0, Math.min(MAX_PLOT, Math.round(+x) || 0));
    const ov = { ...S.roomOverrides[roomKey(f, name)] || {} };
    const W2 = v(w), L = v(l);
    if (W2 || L) ov.bsize = { w: W2, l: L };
    else delete ov.bsize;
    if (Object.keys(ov).length) S.roomOverrides[roomKey(f, name)] = ov;
    else delete S.roomOverrides[roomKey(f, name)];
  }
  function recolorRooms(S, rot2) {
    S.accentShift = rot2;
    S.roomOverrides = {};
  }
  var recolorTurns = ACCENT_SEQ.length;
  function resetRooms(S) {
    S.roomOverrides = {};
    S.roomNames = {};
    S.accentShift = 0;
  }
  function roomsForm(S, cat2, plan) {
    const show = (r) => {
      const i = blockInfo(cat2, r);
      return i && { id: i.id, meta: i.meta | 0, glow: !!i.glow, label: i.label, color: i.color };
    };
    return {
      floors: ROOM_FLOORS,
      perRoom: !!S.perRoom,
      maxSize: MAX_PLOT,
      fits: FIT_MACHINES.map((m) => [fitLabel(m), fitMachine(m[0])]),
      all: roomsSizable(S) ? { want: S.allRoomSize || null, note: allRoomsNote(S, plan.lays) } : null,
      groups: roomRows(S, plan).map((g) => ({ label: g.label, rooms: g.rooms.map((r) => ({ ...r, accent: show(r.accent), bar: show(r.bar) })) }))
    };
  }

  // ../../docs/js/results.js
  var roomsOf = (l) => l.spaces.filter((s) => s.kind !== "corridor" && s.area > 0).length;
  function resultNotes(S, cat2, r) {
    const m = r.model, st = r.stats, LAYS = r.plan.lays, tn = (i) => cat2.tiers[i] || "?";
    const w = [];
    LAYS.forEach((l, k) => {
      if (k && l === LAYS[k - 1]) return;
      const on = LAYS.length > 1 ? ` on floor ${k + 1}` : "";
      if (l.unreachable.length) w.push(`Not connected${on}: ${l.unreachable.join(", ")}. Try another variation or fewer rooms.`);
      for (const x of l.warnings) w.push(x + on);
      const rm = l.sizeRemoved || [];
      const twin = new Set([...l.sizeTwins || [], ...l.bldTwins || []].map((t) => t.name));
      const all = [...l.sizeShort || []].filter((e) => e.all && !twin.has(e.name));
      const short = [...(l.sizeShort || []).filter((e) => !e.all), ...(l.bldShort || []).map((e) => ({ ...e, bld: true }))].filter((e) => !twin.has(e.name));
      const atLimit = (e) => e.want.w > e.w && l.plot && l.plot[0] >= MAX_PLOT - 1 || e.want.l > e.l && l.plot && l.plot[1] >= MAX_PLOT - 1;
      if (all.length) {
        const a = all[0].want, n = l.spaces.filter((s) => s.kind !== "corridor" && s.area > 0 && !s.tower && !s.stairTower && !twin.has(s.origName || s.name)).length;
        const at = all.some(atLimit), list = all.map((e) => `${e.name} ${e.w} \xD7 ${e.l}`).join(", ");
        w.push(`${all.length} of ${n} rooms${on} couldn't reach the size set for all rooms (${a.w || "any"} \xD7 ${a.l || "any"}), so each grew as far as it could: ${list}. ${at ? `The plot is at its ${MAX_PLOT}-block limit, so it can't grow further` : "This plan can't make more room"}. Set a smaller size for all rooms, ${at ? "or use fewer rooms" : "or try another style or variation"}.`);
      }
      if (short.length) {
        const at = short.some((e) => e.want.w > e.w && l.plot && l.plot[0] >= MAX_PLOT - 1 || e.want.l > e.l && l.plot && l.plot[1] >= MAX_PLOT - 1);
        const one = short.length === 1, list = short.map((e) => `${e.name}${e.bld ? "'s building" : ""} ${e.w} \xD7 ${e.l} (set ${e.want.w || e.w} \xD7 ${e.want.l || e.l})`).join(", ");
        w.push(`${short.length} sized room${one ? "" : "s"} came out smaller than set${on}: ${list}. ${at ? `The plot is at its ${MAX_PLOT}-block limit, so it can't grow to fit ${one ? "it" : "them"}` : `This plan can't make room for ${one ? "it" : "them"}`}. Make the size${one ? "" : "s"} smaller, ${at ? "or use fewer rooms" : "or try another style or variation"}.`);
      }
      if (rm.length) w.push(`${rm.length} room${rm.length > 1 ? "s" : ""} removed${on} to make space for room sizes you set (${[...new Set(rm.map((x) => x.for))].join(", ")}): ${rm.map((x) => x.name).join(", ")}. The plot is already at its ${MAX_PLOT}-block limit, so it can't grow instead. Make those sizes smaller to get the room${rm.length > 1 ? "s" : ""} back.`);
    });
    if (m.warnings && m.warnings.length) w.push(...m.warnings);
    const asked = S.rooms, got = m.tomb ? LAYS.reduce((n, l) => n + roomsOf(l), 0) : roomsOf(LAYS[0]);
    if (got + (LAYS[0].sizeRemoved || []).length < asked) w.push(`Only ${got} of ${asked} rooms fit at this size and style. Make the footprint bigger or the corridors narrower.`);
    if (m.moat && !m.water?.moat) w.push("The moat is dry: fill it with water yourself once the castle is built.");
    if (m.autoLights) w.push(`Added ${m.autoLights} extra floor light${m.autoLights > 1 ? "s" : ""}${m.roofLights ? ` (${m.roofLights} of them on roofs and terraces)` : ""} where the floor would otherwise be dark enough for mobs to spawn. They hide in the floor: the floor block there, glowbrushed, wherever it can be.`);
    const p = progressIndex(S, cat2);
    if (p >= 0) {
      const late = materials(m).filter(([b]) => needTier(cat2, b) > p);
      const blocks2 = [...new Map(late.filter(([b]) => (b.tier ?? 0) > p).map(([b]) => [`${b.id}:${b.meta}`, blockInfo(cat2, { id: b.id, meta: b.meta })])).values()];
      if (blocks2.length) w.push(`${blocks2.length} block${blocks2.length > 1 ? "s" : ""} in this build ${blocks2.length > 1 ? "are" : "is"} past your progress (${S.progress}): ${blocks2.slice(0, 6).map((b) => `${b.label} (${tn(b.tier)})`).join(", ")}${blocks2.length > 6 ? ` and ${blocks2.length - 6} more` : ""}. Adapt to my tier, in Blocks, swaps them for ones you can make.`);
      if (late.some(([b]) => (b.tier ?? 0) <= p)) w.push(`Sloped shapes and glowing blocks${m.autoLights ? " (the extra floor lights too)" : ""} are cut on the Architect's Sawbench, which needs ${tn(sawTier(cat2))}. Until then, turn off Angled edges, untick Glowing on your blocks and use lights you can make.`);
    }
    if (st.dark && S.noLights) w.push(`No light sources: ${st.dark} floor spots are at light 7 or less, so mobs can spawn there. Turn on "Dark spots" in the Layers view to see them.`);
    else if (st.dark) w.push(`${st.dark} floor spots are dark enough for mobs to spawn. Turn on "Dark spots" in the Layers view to see them.`);
    return w;
  }
  function lightLevels(st) {
    return {
      note: `Floor light: lowest ${st.min}, average ${st.mean.toFixed(1)}${st.sub ? ` (basement lowest ${st.sub.min})` : ""}. Mobs spawn at light 7 or less. Bars show the share of indoor air at light 8 or more, by height above the floor.`,
      bars: st.byHeight.map(([y, p]) => [y, p, p < 90]),
      min: st.min,
      dark: st.dark
    };
  }

  // ../../docs/js/gradients.js
  var BLENDS = { bands: "Bands", dither: "Dither", noise: "Noise" };
  var FAMILY = { key: "family", label: "Same families only", hint: "Only other variants of the chosen blocks: concrete stays concrete, planks stay planks" };
  var ref = (r) => ({ id: r.id, meta: r.meta | 0 });
  var partOf = (key) => GRADIENT_PARTS.find((p) => p.key === key);
  function gradientLine(S, p) {
    const g = S.gradients[p.key];
    return g ? { title: `${p.label} gradient`, sub: `${g.steps.length} steps \xB7 ${GRADIENT_DIRS[g.dir] || ""} \xB7 ${BLENDS[g.blend] || "Bands"}`, on: true } : { title: `Add gradient: ${p.label.toLowerCase()}\u2026`, sub: "Blend from this block to another", on: false };
  }
  var gradientsOf = (S, roleKey) => GRADIENT_PARTS.filter((p) => p.role === roleKey && gradientShown(S, p));
  function suggestEnd(cat2, r0) {
    const r = blockInfo(cat2, r0);
    const lab = hexLab(r ? r.color : "888888");
    const want = [lab[0] > 0.6 ? lab[0] - 0.35 : lab[0] + 0.35, lab[1], lab[2]];
    const near = nearest(want, cat2.rows, 1, defaultFilters());
    return near.length ? { id: near[0].row.id, meta: near[0].row.meta } : { id: "etfuturum:concrete", meta: 15 };
  }
  function openGradient(S, cat2, part) {
    const g = S.gradients[part.key];
    const plain = S.palette[part.role] || B("etfuturum:concrete", 0);
    const gd = g ? { part, stops: g.stops.map((x) => ({ ...x })), n: g.steps.length, dir: g.dir, blend: g.blend || "bands", on: { ...defaultFilters(), ...g.on || {} }, pins: { ...g.pins || {} }, had: true } : { part, stops: [{ id: plain.id, meta: plain.meta | 0 }, suggestEnd(cat2, plain)], n: 6, dir: part.dirs[0], blend: "bands", on: defaultFilters(), pins: {}, had: false };
    gd.on.family = g ? !!g.on?.family : false;
    return gd;
  }
  function resolveGradient(cat2, gd, busy2) {
    const steps = gradient(gd.stops.map((r) => blockInfo(cat2, r)), gd.n, cat2.rows, { on: gd.on, family: !!gd.on.family, contrast: busy2 });
    for (const [k, r] of Object.entries(gd.pins)) if (+k < steps.length) steps[+k] = blockInfo(cat2, r);
    gd.steps = steps;
    return gd;
  }
  var setGradientSteps = (gd, v) => {
    gd.n = Math.max(2, Math.min(16, v | 0 || 2));
  };
  var setGradientStop = (gd, i, r) => {
    gd.stops[i] = ref(r);
    gd.pins = {};
  };
  var removeGradientStop = (gd, i) => {
    if (gd.stops.length > 2) gd.stops.splice(i, 1);
    gd.pins = {};
  };
  function addGradientMiddle(gd) {
    if (gd.stops.length >= 4) return;
    const mid = gd.steps[Math.floor(gd.steps.length / 2)];
    gd.stops.splice(gd.stops.length - 1, 0, ref(mid));
    gd.n = Math.max(gd.n, gd.stops.length + 1);
    gd.pins = {};
  }
  var pinGradientStep = (gd, k, r) => {
    gd.pins[k] = ref(r);
  };
  var setGradientFilter = (gd, key, on) => {
    gd.on[key] = !!on;
    gd.pins = {};
  };
  function applyGradient(S, gd) {
    S.gradients = { ...S.gradients, [gd.part.key]: { stops: gd.stops.map(ref), steps: gd.steps.map(ref), dir: gd.dir, blend: gd.blend, on: { ...gd.on }, pins: { ...gd.pins } } };
  }
  function removeGradient(S, key) {
    const g = { ...S.gradients };
    delete g[key];
    S.gradients = g;
  }
  function gradientPreview(gd, seed, C = 40, R3 = 16) {
    const n = gd.steps.length, flat = !!gd.part.flat, dir = gd.dir, cells = [];
    for (let r = 0; r < R3; r++) {
      const row = [];
      for (let c = 0; c < C; c++) {
        const y = R3 - 1 - r;
        let t;
        if (dir === "across") t = c / (C - 1);
        else if (dir === "along") t = r / (R3 - 1);
        else if (dir === "out") t = Math.min(1, Math.hypot(c - (C - 1) / 2, (r - (R3 - 1) / 2) * (flat ? 1 : 1)) / Math.hypot((C - 1) / 2, (R3 - 1) / 2));
        else if (dir === "floor") t = Math.min(2, Math.floor(y / (R3 / 3))) / 2;
        else if (dir === "storey") t = y % (R3 / 2) / (R3 / 2 - 1);
        else t = y / (R3 - 1);
        row.push(gradientStep(Math.min(1, t), n, gd.blend, c, y, flat ? r : 0, flat, seed | 0));
      }
      cells.push(row);
    }
    const bars = flat ? [] : dir === "storey" ? [1 / 2] : dir === "floor" ? [1 - 1 / 3, 1 - 2 / 3] : [];
    return { cells, bars };
  }
  var roleOf = (k) => ROLES.find((r) => r.key === k);
  var themeName = (S) => S.preset || S.paletteFrom || null;
  var paletteApplyLabel = (S) => themeName(S) ? `Apply to ${themeName(S)}` : "Apply to the blocks";
  function openPalette(S, cat2) {
    const last = S.paletteGen || {};
    const wall = blockInfo(cat2, S.palette.wall);
    const pg = {
      hex: last.hex || (wall ? wall.color : "e4eaeb"),
      scheme: last.scheme || "shades",
      contrast: last.contrast || "medium",
      on: { ...defaultFilters(), same: true, build: true, ...last.on || {} },
      seed: 0,
      pins: {},
      skip: new Set(last.skip || []),
      grads: new Set(last.grads || [])
    };
    for (const [k, r0] of Object.entries(last.pins || {})) {
      const r = blockInfo(cat2, r0);
      if (r) pg.pins[k] = r;
    }
    return pg;
  }
  function setPaletteHex(pg, h) {
    h = String(h).replace("#", "").toLowerCase();
    if (!/^[0-9a-f]{6}$/.test(h)) return false;
    if (h !== pg.hex) {
      pg.pins = {};
      pg.seed = 0;
    }
    pg.hex = h;
    return true;
  }
  var setPaletteScheme = (pg, v) => {
    if (SCHEMES[v]) {
      pg.scheme = v;
      pg.pins = {};
      pg.seed = 0;
    }
  };
  var setPaletteContrast = (pg, v) => {
    pg.contrast = v;
    pg.seed = 0;
  };
  var shufflePalette = (pg) => {
    pg.seed = (pg.seed + 1) % 9973 || 1;
  };
  function paletteFromBlock(cat2, pg, r0) {
    const r = blockInfo(cat2, r0);
    if (!r) return;
    pg.hex = r.color.toLowerCase();
    pg.pins = { wall: r };
    pg.seed = 0;
    pg.skip.delete("wall");
  }
  function pinPalettePart(cat2, pg, key, r0) {
    const r = blockInfo(cat2, r0);
    if (!r) return;
    pg.pins[key] = r;
    pg.skip.delete(key);
  }
  var togglePalettePart = (pg, key) => {
    pg.skip.has(key) ? pg.skip.delete(key) : pg.skip.add(key);
  };
  var togglePaletteGradient = (pg, key) => {
    pg.grads.has(key) ? pg.grads.delete(key) : pg.grads.add(key);
  };
  var setPaletteFilter = (pg, key, on) => {
    pg.on[key] = !!on;
  };
  function resolvePalette(cat2, pg, busy2) {
    pg.res = makePalette(pg.hex, cat2.rows, { scheme: pg.scheme, contrast: pg.contrast, on: pg.on, seed: pg.seed, pins: pg.pins, busy: busy2 });
    pg.gsteps = {};
    for (const p of GRADIENT_PARTS) {
      const start = pg.res[p.role];
      if (!start) continue;
      const end = gradientEnd(start, pg.res.accent, cat2.rows, { on: pg.on, contrast: pg.contrast });
      if (end) pg.gsteps[p.key] = gradient([start, end], 6, cat2.rows, { on: pg.on, contrast: busy2 });
    }
    return pg;
  }
  function paletteRows(S, cat2, pg) {
    const parts = [], grads = [];
    for (const pr of PALETTE_ROLES) {
      const role = roleOf(pr.key);
      if (!role || !roleShown(S, role)) continue;
      const r = pg.res[pr.key], on = !pg.skip.has(pr.key) && !!r;
      const shown3 = on ? r : blockInfo(cat2, S.palette[pr.key]);
      parts.push({
        key: pr.key,
        label: role.label,
        on,
        can: !!r,
        block: on ? r : blockInfo(cat2, S.palette[pr.key] || null),
        text: shown3 ? shown3.label : pr.key === "spire" ? unsetText(S, roleOf("spire")) : "No close block",
        picked: on && !!pg.pins[pr.key]
      });
    }
    for (const p of GRADIENT_PARTS) {
      if (!gradientShown(S, p) || pg.skip.has(p.role) || !pg.gsteps[p.key]) continue;
      const on = pg.grads.has(p.key), st = pg.gsteps[p.key];
      grads.push({ key: p.key, label: p.label, hint: p.hint, on, steps: st, text: on ? `${st[0].label} \u2192 ${st[st.length - 1].label}` : "No gradient" });
    }
    return { parts, grads };
  }
  function palettePreview(S, cat2, pg, C = 40, R3 = 20) {
    const blockOf = (k) => !pg.skip.has(k) && pg.res[k] ? pg.res[k] : blockInfo(cat2, S.palette[k]);
    const grad = (part, t, c, y) => {
      const st = pg.gsteps[part];
      if (!pg.grads.has(part) || !st || pg.skip.has(partOf(part).role)) return null;
      return st[gradientStep(t, st.length, "bands", c, y, 0, false, S.seed | 0)];
    };
    const H = 7, cells = [];
    for (let r = 0; r < R3; r++) {
      const row = [];
      for (let c = 0; c < C; c++) {
        const y = R3 - 1 - r;
        let b = null;
        if (y < 3) b = c % 10 >= 4 && c % 10 < 6 ? blockOf("aisle") : grad("floor", Math.abs(c - C / 2) / (C / 2), c, y) || blockOf("floor");
        else {
          const w = y - 3, s = Math.floor(w / H), k = w % H;
          if (s > 1) b = w === 2 * H ? blockOf("base") : y === R3 - 1 ? blockOf("ceiling") : null;
          else if (c < 2 || c > C - 3 || c >= 18 && c <= 21 && s === 1) b = blockOf("pillar");
          else if (s === 0 && c >= 17 && c <= 22 && k <= 4) b = c === 17 || c === 22 || k === 4 ? blockOf("frame") : null;
          else if (k === 0) b = blockOf("base");
          else if (k === 1) b = blockOf("skirting");
          else if (k === 4) b = blockOf("accent");
          else b = grad("wall", (k - 1) / (H - 2), c, y) || blockOf("wall");
        }
        row.push(b || null);
      }
      cells.push(row);
    }
    return { cells, door: [18, R3 - 7, 4, 4] };
  }
  function applyPalette(S, pg) {
    const pal = { ...S.palette }, grads = { ...S.gradients };
    const set2 = /* @__PURE__ */ new Set();
    for (const pr of PALETTE_ROLES) {
      const r = pg.res[pr.key];
      if (!r || pg.skip.has(pr.key)) continue;
      if (pr.key === "spire" && !roleShown(S, roleOf("spire"))) continue;
      pal[pr.key] = { ...ref(r), glow: false };
      set2.add(pr.key);
    }
    for (const p of GRADIENT_PARTS) {
      if (!set2.has(p.role)) continue;
      const st = pg.gsteps[p.key];
      if (pg.grads.has(p.key) && st && gradientShown(S, p)) grads[p.key] = { stops: [ref(st[0]), ref(st[st.length - 1])], steps: st.map(ref), dir: p.dirs[0], blend: "bands", on: { ...pg.on }, pins: {} };
      else delete grads[p.key];
    }
    S.paletteFrom = themeName(S);
    S.palette = pal;
    S.gradients = grads;
    S.preset = null;
    S.paletteGen = {
      hex: pg.hex,
      scheme: pg.scheme,
      contrast: pg.contrast,
      on: { ...pg.on },
      skip: [...pg.skip],
      grads: [...pg.grads],
      pins: Object.fromEntries(Object.entries(pg.pins).map(([k, r]) => [k, ref(r)]))
    };
  }

  // gen/contrast.js
  var contrast_default = [0.0521016276448374, 0.0984379593879313, 0.1312471174318778, 0.1281134887034969, 0.09611510947929834, 0.21387258298336836, 0.11556422305306588, 0.14908231248783607, 0.022344088476653805, 0.02876848555382245, 0.10158260179309525, 0.06881483770887356, 0.06648567866902373, 0.027286268700014635, 0.04108413466340849, 1862645149230957e-24, 0.03536227115644337, 0.020928554341315676, 0.03518975040672038, 0.14665434251146753, 0.1651121455805752, 0.026268536665921716, 0.1514490361137451, 0.02378600745680813, 0.2950218610905816, 0.13152820626056871, 0.1329766895826887, 0, 0.115433907599814, 0.05786997011764187, 0.13405054252109766, 0.23496929587922963, 0.10258854943041873, 0.05512090762448424, 0.03196377406180832, 0.03196377406180832, 0.023415535213909905, 0.25905853272286467, 0.10818939602530142, 0.14757834285513965, 0.17659645416820025, 0.11997141763198423, 0.19942077021576682, 0.111888701383723, 0.047860021636975086, 0.23839538356321877, 0.20002461169950417, 0.06200467039662961, 0.056660361076796874, 0.04409615028865662, 0.15888584601858005, 0.11773080847054186, 0.14179060581612193, 0.052131512141010417, 0.1317054570050562, 0.1802320950438648, 0.006996335251420504, 0.05723406923271219, 0, 0.007158617512272658, 0.019966516901564358, 5268356063861754e-23, 0.007511764872885147, 0.036516656501497824, 0, 0.004844222594450859, 0.04913271739926689, 0, 0.007269548941892388, 0.052796735814294796, 14901161193847656e-24, 0.007173764633214227, 0.04146930289399432, 9002570788260231e-23, 0.00743920266276995, 0.049091005625780886, 0, 0.004227304663650316, 0.02158373811981454, 0, 0.005388186871428323, 0.043156463551284635, 0, 0.0068978824802795845, 0.03128180638225745, 10536712127723509e-24, 0.007759032582145594, 0.031562989484768295, 0, 0.005292484755531594, 0.022176422461589924, 3725290298461914e-23, 0.005405837928156537, 0.019966560040595934, 0, 0.005002272262017235, 0.022311604152199533, 0, 0.007240310210985721, 0.028626441446123807, 0, 0.0039256532597693305, 0.023627460837761762, 0, 0.039843911269516065, 0.06137261903874706, 0.05796191789655343, 0.06729553306638408, 0.07646566775892759, 0.047772934239621236, 0.04962001061352211, 0.04082977381201474, 0.016181174594414878, 0.02459072909696734, 0.028567106067995823, 0.10031271641444618, 0.03483281964234754, 0.04907487380747337, 0.012111760262839995, 0.01925029902094848, 0.06764008797646448, 0.05926979442082693, 0.19007556425832833, 0.08763970843804282, 0.05719959368141224, 0.05201247761956961, 0.06172158531618696, 0.056110589299784526, 0.03541229641484621, 0.07943590942970818, 0.03452082844368694, 0.01982789025840428, 0.08984098118218599, 0.06310968665290434, 0.07110070965786196, 0.08805038707513557, 0.047002373303838274, 0.036191222997043214, 0.003652629134228869, 0.03498777912932736, 0.15478651111224548, 0.0025920493463458265, 0.03061052918922921, 0.09078766362824259, 0.0027948002138565796, 0.03453971741180499, 0.10267150753679417, 0.002811770320332997, 0.0486205799296572, 0.19928276555788038, 0.0035301934235996806, 0.03916417474369543, 0.12296111858792091, 0.0028339290640757692, 0.04457196954669101, 0.09181364726161353, 0.0027454493464067115, 0.04862828972791277, 0.06855034471572137, 0.0038876102127061883, 0.020213686177454414, 0.11753797286383375, 0.0023895638444610613, 0.03244221453182349, 0.13260886636071548, 0.0023154016828795883, 0.028773621231881354, 0.15477126087832513, 9229294532523304e-19, 0.0307441849831873, 0.09061090553745438, 0.0020355805973506736, 0.025075214631123582, 0.12851507213186464, 0.0020929228179374752, 0.01701482915413389, 0.09544428307733165, 0.0014292391879397188, 0.019650393761955383, 0.13676795769628544, 0.002537820898493961, 0.01927887336768154, 0.07623751257943194, 0.0035918973448438927, 0.01943584439207578, 0.12103031084421105, 0.036437828151412166, 0.0775565453921772, 0.0761506528891333, 0.08273098330158414, 0.06440158486956511, 0.058894560071742645, 0.07032916793316894, 0.10322769438696108, 0.06161104238542073, 0.062388772952922646, 0.07029758989345919, 0.08148645320446596, 0.0521016276448374, 0.01623986471209831, 0.09909076450326132, 0.11496468875843192, 0.14490629143468478, 0.09095076701721437, 0.14091237474578333, 0.11662813874062919, 0.07544040922459314, 0.09586560292185281, 0.07245978327511118, 0.20233237559292436, 0.06696024215322609, 0.07570703242631058, 0.05376756975446413, 0.050285171503936084, 0.0612596063756023, 0.054844620364014655, 0.04378703847561457, 0.04039574245333362, 0.04360360540749635, 0.058685515756722796, 0.0677155762042806, 0.07396790770160874, 0.0774180651214946, 0.07575559491589776, 0.1695954780770723, 0.05036373394191516, 0.043973360317327556, 0.046426110472259335, 0.05738714794198111, 0.07491024731323913, 0.0672551456934722, 0.05560910789332462, 0.06574742729465112, 0.08683880572997371, 0.058722335035730086, 0.0788817478505133, 0.08471990642610816, 0.09345060059298596, 0.1019418514159006, 0.17378892671675616, 0.1822063666453551, 0.040804664121841146, 0.07021720947929622, 0.06917615336522318, 0.04145742296946169, 0.07953358028046456, 0.06324574654459046, 0.023672597909416414, 0.09460157501510025, 0.03602006840983008, 0.07702660641233645, 0.05594602320707291, 0.0726170014789172, 0.08122125199206306, 0.04903753852470656, 0.08989288992046351, 0.08879609718913062, 0.10057711369156158, 0.08349468217398517, 0.09176860504879546, 0.09043273180132934, 0.05541140616700288, 0.07427398725748255, 0.06925106310644424, 0.05607261592571501, 0.057512082956611546, 0.06614761611741177, 0.0928497220114488, 0.07152168542343276, 0.09114973073851339, 0.08286196951240649, 0.08105467993661722, 0.07586653170764596, 0.09753585418422508, 0.05323529752718859, 0.08918998552872649, 0.07160704574078382, 0.016065122355322085, 0.008464503427376542, 0.004749719908976909, 0.0044401490841177145, 0.005548308497342449, 0.008506383768416387, 0.005051611998470996, 0.008516748729162214, 0.006691839062245691, 0.006365647254322988, 0.004589378634895392, 0.032418453627496416, 0.20842178488909724, 0.06344701019391684, 0.161620635235033, 0.12576728775105692, 0.067179915913236, 0.07572930996753414, 0.013983678858208289, 0.05673583862116337, 0.29109061753003257, 0.03604062886780672, 0.04312471670337689, 0.039818034207176174, 0.012750804725524808, 0.0766752055925055, 0.18398956654147902, 0.04446727945570282, 0.05319788382069264, 0.042458567550365665, 0.09759763991442233, 0.0786476594131737, 0.06832587452318038, 0.07598998968485882, 0.09492844607227316, 0.1331929204718238, 0.10595055115712826, 0.08064521343923872, 0.1184957597519938, 0.08212399209723918, 0.05353115595116083, 0.07053882608321438, 0.0418133174314236, 0.06546654291819662, 0.06545109370746395, 0.1031514574310292, 0.09003864790728902, 0.13258811621330066, 0.08104284032737438, 0.03616025939677896, 0.06287743178167568, 0.09079934379059379, 0.10794104210811394, 0.0937780317202324, 0.06324709413771831, 0.10068532150971654, 0.07261365029567382, 0.07837337127902608, 0.08171756503634756, 0.0696505809803627, 0.07364656250064304, 0.08260658509351823, 0.08468283390557668, 0.11766055552327725, 0.08392699901426474, 0.1413513541634534, 0.09940415026979005, 0.16093536695628938, 0.15706279535146056, 0.02393168386617265, 0.06615049865762264, 0.0819076715533395, 0.07591116004574587, 0.14016287102245228, 0.013813609664775505, 0.07009555881245064, 0.05706901091560927, 0.11489781582850078, 0.03404509328390125, 0.048580177120100314, 0.060396605267988214, 0.07388032818541779, 0.09261300909275749, 0.07383575031292783, 0.13009784513383318, 0.20746351608282976, 0.08683553192105595, 0.07401879215294024, 0.1318152015329434, 0.004895945887125367, 0.04879148955767365, 0.16426798631106665, 0.15838945230780366, 0.1588497710009701, 0.024484457828177743, 0.03823604890268303, 0.2107001445771952, 0.015752237400822326, 0.025881854515966734, 0.06751804047412358, 0.08084538594750991, 0.07644313833783795, 0.09311678731811077, 0.12376870539671316, 0.21265084358806005, 0.16525135501515173, 0.09258266955691301, 0.20445294713134676, 0.10778241247648244, 0.12655859649483728, 0.137512272035522, 0.1498427444922017, 0.05756123952604385, 0.13760525547145538, 0.14330451559123064, 0.08263951850547968, 0.11340333965287872, 0.2013409468827873, 0.06967118662658559, 0.07869860183617819, 0.08050739137035096, 0.07812900890600386, 0.06941370069952725, 0.11223542662610125, 0.17197425011178438, 0.12741257044377036, 0.14414089763263896, 0.16699554704963687, 0.05294038378968619, 0.1620524042637107, 0.03236601764437575, 0.014034409734574121, 0.12752702459838924, 0.13284899577604203, 0.04652627845144021, 0.061874189215871664, 0.0734529663286481, 0.16731609978562687, 0.1326250468738888, 0.06483716657478406, 0.0578969195461011, 0.10958934777998897, 0.04995088634967944, 0.007320720933955464, 0.09142182015701966, 0.11710910296324184, 0.117109102963239, 0.1170730617139312, 0.11466527685538926, 0.10980212187656752, 0.14613999104793196, 0.09104174715875522, 0.11129250431928467, 0.11153454696792221, 0.11186147457747768, 0.12419922199778007, 0.1322628502841416, 0.06764237522764933, 0.13575131486564457, 0.11644575175533879, 0.11968110328729738, 0.1585266057192908, 0.16132105245682565, 0.03652500847152256, 0.0786797119841109, 0.09501931475228054, 0.1017992832635802, 0.02316202613872775, 0.04931301426599589, 0.059165556354240444, 0.06318974055520879, 0.07610308435270742, 0.10670596717708862, 0.03461764530954728, 0.05780899281902477, 0.06139033974994778, 0.07644334270331617, 0.06893990161107022, 0.07352450002018474, 0.0643979749033566, 0.07911698042243757, 0.12718797843441856, 0.15806859200027387, 0.19880426702846438, 0.1812309748557022, 0.1218498761094451, 0.07797963490250452, 0.13463691635627809, 0.21540960457773797, 0.08540163977312465, 0.14206241496895372, 0.09043566255169638, 0.07856589426012967, 0.08876743597556136, 0.19955011973284068, 0.22375895523916423, 0.19195683929866061, 0.17687709810278834, 0.18524457007583553, 0.17090255828991954, 0.1758425111288274, 0.16558171301614263, 0.165144879948485, 0.20932599409981678, 0.20436896701305501, 0.06322892944196143, 0.1281134887034969, 0.1464076672111255, 0.1146924702252731, 0.1170564827789378, 0.1602227042505177, 0.1275933931813266, 0.14514246987948104, 0.12420197748919755, 0.10460918977155789, 0.13315207342613075, 0.14414529376379834, 0.10963966028875138, 0.10832188998688147, 0.12901924409978652, 0.09235295845725586, 0.10656129697334642, 0.09611510947929834, 0.10022148482762137, 0.0961218663653722, 0.11142529456747763, 0.10455543949615698, 0.07886431897400964, 0.08240608921344454, 0.08240608921344454, 0.08110427378030022, 0.08110427378030022, 0.08083259346006547, 0.08034656008052223, 0.09733858258807812, 0.07987713359605779, 0.05730618956347527, 0.06930826472986677, 0.06626596464862274, 0.13269746994143872, 0.14178543130303514, 0.06706749335746578, 0.13947037600885495, 0.13302559088666666, 0.10860256141685798, 0.11170049878848255, 0.06633918928439751, 0.06141130390853587, 0.13197558546719737, 0.11805146237213132, 0.041499684192846484, 0.09749800878418409, 0.21387258298336836, 0.21974237091519036, 0.1859095387031918, 0.16977177901800958, 0.158890136641531, 0.20569025566160665, 0.2216988827713422, 0.0916479055275364, 0.11556422305306588, 0.13887355097403606, 0.14413126137363555, 0.18179469350374083, 0.12476419431902462, 0.11906869752906661, 0.1277686381635728, 0.05874917420417082, 0.05433800500307053, 0.059143867024805064, 0.05243407553888004, 0.13808264700570036, 0.06974759719404981, 0.1285004095382555, 0.11093057245412166, 0.1100256421601686, 0.08657197723733434, 0.23103472306254869, 0.2000543158967526, 0.09186495818869149, 0.1230849928897895, 0.13946969013607416, 0.11431694546034094, 0.19351595267850905, 0.05803972311172844, 0.1379969527421094, 0.08464845782336802, 0.05755734084062315, 0.08094912431322665, 0.09602018836900987, 0.12605084044230871, 0.12605084044230871, 0.1130635821213396, 0.10312239525832885, 0.1313342724281518, 0.12973242608135, 0.12432914514088098, 0.11444733914995597, 0.12319077779065123, 0.0996800812580949, 0.10501261705962393, 0.09857366012786666, 0.06213272625769221, 0.08951872826521771, 0.06882934545666236, 0.08097742693101656, 0.05117586805628094, 0.19409631325095836, 0.27181607718016965, 0.24662450441486367, 0.20945881229260244, 0.22089552779796456, 0.13501230687435278, 0.19977425551461228, 0.08363375264375447, 0.06553440601958344, 0.2571067263096791, 0.18364356023336145, 0.1281275587651988, 0.13676086393412704, 0.2574344751319048, 0.11315518225969606, 0.06713458694809082, 0.1758543135266165, 0.11552002445852282, 0.12640930335593237, 0.10954762158692365, 0.15526029127800056, 0.030841615929636478, 0.12876785242289382, 0.15829161249248117, 0.15834954058871026, 0.1040746902827249, 0.16145948197391194, 0.10523287027730728, 0.15700293756600414, 0.11315518225969606, 0.10985012612086889, 0.030841615929636478, 0.1040746902827249, 0.06713458694809082, 0.24395533788921667, 0.1758543135266165, 0.09377847770123247, 0.1340753048325891, 0.15347020044444845, 0.18924909835215012, 0.05077786466732579, 0.1795502685087993, 0.13737738930253784, 0.1169055107773037, 0.15133302502504878, 0.17134557677408477, 0.12580316756399312, 0.20382575497169925, 0.1762445534982139, 0.15347020044444845, 0.12517837355476583, 0.14908231248783607, 0.1560203925736489, 0.18685681698792797, 0.1741268096665637, 0.24777390814908187, 0.13359830465037673, 0.13359830465037673, 0.2031460462469213, 0.15478039874954438, 0.15201490557320393, 0.16818328355481882, 0.1535582325856268, 0.23642806414997602, 0.23715365364251023, 0.17631762034634457, 0.07350875724485545, 0.11955153435664748, 0.08264040919215893, 0.09648721760611863, 0.07647916298411978, 0.13303731398148774, 0.10926339683914994, 0.08652468998324904, 0.097988093558786, 0.09675055119134954, 0.07305056094871676, 0.07421239770504656, 0.03649728842530484, 0.12157794009885609, 0.08026372739812308, 0.14239792859161443, 0.15774545479109114, 0.17803099492677796, 0.27422126754800336, 0.22627077818066152, 0.13326992520469888, 0.18530602478627786, 0.18530602478627786, 0.18625432953545995, 0.17875321822958312, 0.16369959409703738, 0.17776443764183, 0.21075545789672206, 0.043368629568972125, 0.058699781608737886, 0.0674618311575608, 0.08716426553807649, 0.05341150996892073, 0.08377519953384133, 0.04775715626223841, 0.07419513366713495, 0.0583613469124359, 0.0768463589098748, 0.05678919396807046, 0.061660986711154504, 0.05250638498433164, 0.057745707663809216, 0.06282780519763628, 0.04548170161773611, 0.048274210558149025, 0.05444475206052306, 0.05619040962282205, 0.06639985153638629, 0.06185530992571146, 0.0512623345369104, 0.04965045034196023, 0.0570193365780721, 0.05751250754885879, 0.06187176247813357, 0.05776901752246945, 0.05762110659406513, 0.03763124769952594, 0.08852763687962854, 0.09126954074271805, 0.09023570948435347, 0.13938269636338171, 0.10981550107986478, 0.06833909525667721, 0.09303444605808699, 0.09260372123459186, 0.11215530105046817, 0.10207594033915025, 0.07076443036207077, 0.08639284162420759, 0.04571278799329707, 0.06476822499735851, 0.10099627093218556, 0.051063161575835674, 0.06158331003915491, 0.06289103501298163, 0.05350718242608691, 0.06034086333233283, 0.0932699509287123, 0.059483079384049425, 0.04731236502644566, 0.05106316157583241, 0.12224653879346442, 0.10017123520814765, 0.0849412903787604, 0.04731236502644566, 0.04731236502644566, 0.04731236502644566, 0.04731236502644566, 0.04731236502644566, 0.12368278946509416, 0.08959328956944768, 0.1019418514159006, 0.08850667515080958, 0.08018691962707332, 0.10684149792908355, 0.16145948197391194, 0.10523287027730728, 0.15187346987131256, 0.10293691184677056, 0.11571996829903122, 0.09618304691697906, 0.1549483234539115, 0.19179129892115332, 0.21962161831687801, 0.17435175357527663, 0.16612899444872686, 0.17486221172002975, 0.13420490355595727, 0.13420490355595727, 0.18662787453299692, 0.15312133954090654, 0.15574217663008427, 0.24998562355569556, 0.2520254510557826, 0.15892341761086692, 0.1101875435264029, 0.1365492018905767, 0.15734796830124262, 0.15769142866525027, 0.15806473925773143, 0.1670125595053907, 0.084401811630774, 0.16136676179937362, 0.07119335965487014, 0.022521196149512427, 0.13903014348222595, 0.13041253865429658, 0.09007817049624989, 0.08300972798583163, 0.057118228594447124, 0.09390303143415096, 0.05662066223728033, 0.05631188629486611, 0.06761281984627798, 0.05219162318749324, 0.09566843400864604, 0.12390253469922927, 0.10701493352364702, 0.1325956673822638, 0.1469193063282865, 0.05662066223728033, 0.05662066223728033, 0.05662066223728033, 0.19843293585657762, 0.21695276582299172, 0.2030802985495722, 0.2068887733578345, 0.24935269894282638, 0.12074254890005251, 0.19811295492748743, 0.05725254224472272, 0.030014630144831588, 0.122900479828118, 0.19491016416895063, 0.20103391490574743, 0.19685408738371787, 0.1077703500197817, 0.23430760559809213, 0.16656785718980968, 0.1637580914499054, 0.08439090481733548, 0.19168278582770246, 0.20442699544339896, 0.07098702987763804, 0.22416899169353757, 0.045551078481226644, 0.1189226550356777, 0.29301559263699084, 0.17615898517109024, 0.0790451051570763, 0.061215887180207436, 0.1236271783122564, 0.18715120414482017, 0.07397180717895038, 0.10644439909140962, 0.04069170562931292, 0.22909329273205573, 0.03524983745306335, 0.12005899764088122, 0.23797093374700176, 0.11394076664729733, 0.12146051003639877, 0.11191071842825359, 0.20231356063738443, 0.12346488436555351, 0.11530925921695631, 0.10991615160444879, 0.12292986161784213, 0.1942850572858551, 0.1632389377965991, 0.10589785057088273, 0.12921769987085951, 0.046368262945238534, 0.13232289522487922, 0.104118623654896, 0.10605182224547972, 0.1382369058567402, 0.12112545972352229, 0.14197347224963977, 0.029403445294539327, 0.11365498337557213, 0.12774484120596588, 0.1326591498703458, 0.10293100092027974, 0.12370648055539823, 0.10711488546078762, 0.0917740446085385, 0.1315223574318316, 0.023049836911790883, 0.09569159783266483, 0.10515006950517167, 0.10750390104263087, 0.10216221565957545, 0.09016081020397178, 0.1840902853003335, 0.14804808181061935, 0.06879598792241205, 0.07529664269903058, 0.10399076709212075, 0.11160487939223993, 0.1305481224953578, 0.1230427047832808, 0.11359589793315308, 0.08708891349079051, 0.05872459105321313, 0.05872459105321313, 0.06445484301748218, 0.05872459105321313, 0.08027813439511985, 0.08027813439511985, 0.08027813439511985, 0.08027813439511985, 0.08027813439511985, 0.08027813439511985, 0.08027813439511985, 0.08027813439511985, 0.08027813439511985, 0.08027813439511985, 0.123356727548762, 0.08755660968119229, 0.06365245817800746, 0.0676532476273852, 0.07808363250015428, 0.033882230651883755, 0.060981988513329345, 0.07738948404943186, 0.12357403832367048, 0.11627720258823084, 0.15245300951962812, 0.10602125471028294, 0.057888231441896844, 0.058869204961297404, 0.05503966602267863, 0.06130413369936166, 0.07398532740172394, 0.05355980902257861, 0.053568442173062364, 0.07048074869107152, 0.05075778445643719, 0.04995473426335086, 0.0543282523440312, 0.04538410694316084, 0.053645224899146624, 0.05503966602267863, 0.06130413369936166, 0.07398532740172394, 0.05355980902257861, 0.053568442173062364, 0.07048074869107152, 0.05075778445643719, 0.04995473426335086, 0.0543282523440312, 0.04538410694316084, 0.053645224899146624, 0.11370490271815306, 0.1272650246584164, 0.1271407262456124, 0.10415793423536385, 0.11624956043801223, 0.09877856226100744, 0.10167232899876115, 0.12600946018684817, 0.11574142414594879, 0.09157854836792807, 0.12038337575038034, 0.115398760426318, 0.11754757455574885, 0.17802330147343803, 0.13862521643817444, 0.12705041056336058, 0.08855017615766694, 0.1042441393048784, 0.0929105864586416, 0.0990841382483843, 0.09953176704042152, 0.10298389574446776, 0.08869806053244342, 0.09493665171628597, 0.09214274267437994, 0.09717052677841748, 0.10988234109773809, 0.07039870093759498, 0.08347678544686393, 0.026951814149971817, 0.02607608108645376, 0.014925328514228902, 0.06293751849145789, 0.03633347828684116, 0.03338118478584776, 0.06168497727650291, 0.06110891214169261, 0.06696305103085798, 0.07192039345665575, 0.06975565479257392, 0.035628485833927415, 0.11626781908630186, 0.1127746484979302, 0.15135547441227865, 0.17528843275352843, 0.12809976924903796, 0.1822085363438647, 0.16163297317461986, 0.22370688825121093, 0.11387385598987326, 0.16424281963182213, 0.15811464321793567, 0.13625689892295142, 0.11554152393828492, 0.08983799635662552, 0.07519264305469109, 0.045569102843804096, 0.0656115711782943, 0.051457473003562355, 0.053190877556828435, 0.05622571213120345, 0.03146311217756344, 0.050264567669167044, 0.02295133641496291, 0.01771453974192578, 0.04780306654837207, 0.04603828245013786, 0.10553534186910041, 0.06782436131791138, 0.06561293705950806, 0.08603038917556122, 0.08618864868339024, 0.09320771204390932, 0.09120610603567807, 0.11472946691630037, 0.13011179523762276, 0.11492450683761851, 0.11239407899962695, 0.07241468508075746, 0.0474295116404342, 0.132976423448974, 0.048545728663027414, 0.04534986975617392, 0.04534986975617392, 0.008919522294970846, 0.03329682699688723, 0.033011427908764025, 0.07505715255851443, 0.04322862278727436, 0.04391406626398645, 0.04391406626398645, 0.010648994879732681, 0.03129256232424668, 0.03852232524037098, 0.09366094571330326, 0.052532609094726394, 0.051506590554999544, 0.015686075430463693, 0.0519703691267522, 0.017700610375842238, 0.02276678987330479, 0.021934542926440464, 0.03129863667597029, 0.03683804326991868, 0.03365201075480746, 0.059911849728993154, 0.02925011341574021, 0.04540263755088319, 0.05515968938129794, 0.1921610129386247, 0.03801658427176006, 0.038156172376015964, 0.03963791467847232, 0.13051246549388326, 0.03900776604370604, 0.044011386776911895, 0.040581033518925794, 0.04041016349123062, 0.1271583920256817, 0.166518946971414, 0.14526336147913665, 0.11707134837110655, 0.2286835193138599, 0.046900335231294644, 0.1453613094358106, 0.23678410101447261, 0.020755768057471216, 0.11362781940476996, 0.19481442389758188, 0.15506905479283797, 0.25376597329912737, 0.1325009062190727, 0.20099433735372013, 0.21313718392531378, 0.12035465421486335, 0.19323818192435488, 0.07122774574862625, 0.04874773540805048, 0.16557873909273862, 0.15839633589422095, 0.23855304489319534, 0.18560920061429648, 0.15554560856089875, 0.07417398461526653, 0.10061628682358636, 0.07325090366727288, 0.058248047764111605, 0.06884553220032098, 0.07713534090065326, 0.2765740526015991, 0.2864143519061755, 0.2855324588832999, 0.30114103271629017, 0.24130328733524678, 0.24055706641786861, 0.22763061105169868, 0.010386865706364662, 0.2689782453608566, 0.2765740526015991, 0.2864143519061755, 0.2855324588832999, 0.30114103271629017, 0.24130328733524678, 0.24055706641786861, 0.22763061105169868, 0.010386865706364662, 0.2689782453608566, 0.02200756287036408, 0.03257044525151781, 0.03407404297811642, 0.064965775436386, 0.06442742958394419, 0.09167089216940796, 0.08288107030892365, 0.09877961676461333, 0.06899580863488655, 0.06256872083334361, 0.038947301542764046, 0.03626097228359071, 0.010917345345700474, 0.10158260179309525, 0.12406830370840115, 0.16838280821217866, 0.10572590573224173, 0.1345674207971373, 0.10355664827034693, 0.07928136049823563, 0.050285171503936084, 0.0612596063756023, 0.03675779417415516, 0.051143577304809944, 0.10718049875402569, 0.046446984182472256, 0.06466322981691565, 0.04372548814407538, 0.11817158581516353, 0.06304725025890114, 0.04929160741122378, 0.061364968063828164, 0.08479230645680738, 0.10225940476123042, 0.09887831028497014, 0.0941470093468161, 0.09435756641328628, 0.1360298870576286, 0.10839911975344918, 0.10256772244783649, 0.09924876841109705, 0.09396602230090692, 0.08958022203776039, 0.11114610717716511, 0.1598637155042472, 0.17207182325580392, 0.09136707400126697, 0.11813194870661417, 0.11564888023477052, 0.1382555463326852, 0.14446274505848739, 0.0726288459951464, 0.13645004335330588, 0.04296486619259521, 0.018259143340772003, 0.1018117472403697, 0.09628197276136764, 0.07323765192534684, 0.3518795295141268, 0.2397271884386485, 0.2284181239140294, 0.1132461597011906, 0.338580151107405, 0.11205412939725917, 0.10370773455484228, 0.21608005698113245, 0.21603187678279648, 0.21614350905263546, 0.21702938101417393, 0.21084223448553047, 0.21226528984115234, 0.11524743208815084, 0.28251969659390935, 0.06317708372643617, 0.06617379722874311, 0.03774532588938355, 0.10150700831642229, 0.25484032474000873, 0.21299790896196596, 0.23568757344200275, 0.1825490606164744, 0.18525494406142104, 0.19160754874232644, 0.12548267192779258, 0.2022085061657265, 0.08924771564560958, 0.030349662738129658, 0.15917643352795618, 0.14891249852290442, 0.042494131262359555, 0.06335115994965557, 0.08477088712972747, 0.09110676490477254, 0.08453083039818614, 0.01947883056972694, 0.039289732221626114, 0.050634723040464485, 0.04081440362369951, 0.08033290359006275, 0.0894236201447269, 0.09843979722801166, 0.10524703474162024, 0.09908177970758038, 0.09908177970757646, 0.1096249642414137, 0.10663012020372227, 0.09370275561486037, 0.11247940444552593, 0.11261683926114038, 0.12160472417976334, 0.09740770690701679, 0.11386743039485753, 0.15528998339485223, 0.17909321712466822, 0.16085926019177144, 0.16862820122172062, 0.16963142855294566, 0.08597811283327449, 0.1632923277722403, 0.07263348107798497, 0.02378728272664647, 0.14015911209426088, 0.13197842039452784, 0.06502346371732978, 0.08535959106658232, 0.11137265713779412, 0.08992584293526608, 0.087057974318518, 0.10063977288256383, 0.06861162016232178, 0.0681596072739055, 0.05189712789424757, 0.09066092969779704, 0.10299036376096318, 0.11126813284505715, 0.04663709316893405, 0.08869834176090483, 0.09332811418014268, 0.1426207084526851, 0.14671392149037107, 0.038771907810195134, 0.0784297172417678, 0.126648158899979, 0.11959378434582332, 0.03294718369154754, 0.09596205380195018, 0.13703244401506992, 0.10440651802277037, 0.06365245817800746, 0.134999582742965, 0.1039144743227789, 0.02573448912098071, 0.051920225188252976, 0.08900726863963082, 0.1366326461182323, 0.12214589459002975, 0.17142790107111777, 0.08613272819888673, 0.1694764596394297, 0.1095432381657814, 0.17289486484355093, 0.12825271984106004, 0.09743889025932621, 0.14478361281901947, 0.09393623082801504, 0.09022130617094735, 0.08451463697998825, 0.08827401813315622, 0.05523860623745488, 0.04407665539093524, 0.07185042743717267, 0.05343127353536824, 0.0663328532354919, 0.0672681935946399, 0.06104028677454149, 0.04552132543550128, 0.0546721997944922, 0.050959406104243106, 0.060230908621074615, 0.0772072076701921, 0.059302170332690356, 0.07673734475081646, 0.08890562480898716, 0.16850137905414544, 0.09579560483606853, 0.09853343350396603, 0.09796725490382986, 0.08437262020754749, 0.09514497091229297, 0.09283474173641759, 0.0285952874014891, 0.08637687287751819, 0.08712511015241718, 0.09953645199801751, 0.06863681192172356, 0.13023887165662634, 0.10828954439001474, 0.08010419265501009, 0.06688004673510133, 0.074311065932825, 0.11001453629524142, 0.14820578982756033, 0.0940130212371973, 0.089154543859737, 0.052913734583782804, 0.04117344278878809, 0.08676739281292184, 0.04512904435364407, 0.06397193465093133, 0.04711616690843619, 0.09937401862270945, 0.06700337706139126, 0.06514225987178189, 0.07751671901381921, 0.050673011773034855, 0.08249434995747792, 0.14565640258605173, 0.0675097656899653, 0.1046056640454035, 0.10227746575042358, 0.06448158324345056, 0.09952408833038352, 0.048809082414260005, 0.03764003324708903, 0.03827382700297148, 0.06839142117834557, 0.056431921562598936, 0.06152615031263536, 0.061395956236399436, 0.06611824818694798, 0.09178732481820459, 0.09040996220541726, 0.09040996220541726, 0.04259634899139225, 0.05500929124776126, 0.04387054361829147, 0.0522981071877076, 0.0585426738298289, 0.096407448058993, 0.034442538289023834, 0.21199459302851134, 0.16701126392935714, 0.21503978830950507, 0.2351420621965031, 0.17135862452164433, 0.2524142227816977, 0.186062047737343, 0.11723054810682937, 0.18161034891458064, 0.19615063921188008, 0.286982106501752, 0.27146852206289024, 0.3078897835308703, 0.17795583386904032, 0.09727283471373252, 0.18627479857914994, 0.10005553231740688, 0.11152853154358261, 0.11164798920154415, 0.1940897503706218, 0.12346488436555351, 8019101688779326e-19, 7604615120274646e-19, 0.001336076619230463, 0.0015740423825473112, 0.0016289563033358673, 0.0019009176606598214, 0.0020951906104804, 0.002339218264398908, 0.0022938457865486948, 0.0025437153386462094, 0.002771509941601582, 0.002909085218757278, 0.0031960085191993187, 0.0033462171027349146, 0.00397765669555487, 0.004154226382094063, 0.06594020503240347, 0.08114928125379404, 0.09045583991387156, 0.08154922665283773, 0.04642836727598565, 0.0857093156113635, 0.06537644580125383, 0.035703687979982045, 0.04408971939981663, 0.06089698168320741, 0.1992110908488718, 0.18570861709856254, 0.17986056724373345, 0.17297761546954007, 0.14641182243267994, 0.11475923395807557, 0.06918952589960431, 0.045061438499577625, 0.03332891817560565, 0.04372388869459198, 0.06171458785316011, 0.08429215834449422, 0.10851488094951965, 0.12438085756616858, 0.14073339589860026, 0.15333157812014, 8093402155637902e-23, 29802322387695312e-24, 9996002811937585e-23, 0, 7450580596923828e-23, 8024520884654677e-23, 1666000468656264e-23, 3725290298461914e-23, 4148307712994532e-23, 33527612686157227e-24, 0, 260770320892334e-22, 4344397704933063e-23, 0, 0, 37990655851310376e-24, 0.012255086176017827, 0.007675000100722525, 0.00667292153588476, 0.006593439551117409, 0.0055094383337178105, 0.006832932394527038, 0.008604308176123997, 0.008632487725372864, 0.009158491026292227, 0.006182573887812248, 0.005923251280153884, 0.004731158285008653, 0.003259359492637685, 0.004651597285504059, 0.0032937782592054716, 0.0043151522782804985, 0.009955452743442443, 0.028405022619671726, 0.02772155777704816, 0.026534400293696057, 0.02688853028607135, 0.024011805062354574, 0.021557300534634644, 0.016865519537766164, 0.01899848784110678, 0.018551835554441717, 0.018629187287895886, 0.02252801130000852, 0.02290697547817014, 0.012321051424420573, 0.020394360098126736, 0.015182662970766345, 0.05519369465341067, 0.13785063157197797, 0.13594289140474147, 0.12747677923352277, 0.11962688697078178, 0.09866109363736005, 0.09866109363736054, 0.07793620168223779, 0.07793620168223744, 0.15235632692396964, 0.12131266347677665, 0.14045530253848323, 0.19740369490408888, 0.12060878660039479, 0.02365842631763329, 0.022038607243871765, 0.007646111664601634, 0.05983259854801718, 0.13206815634119162, 0.1181966503594552, 0.11336843108089983, 0.11526027024243178, 0.09522399413513896, 0.060150558879492395, 0.03563083602068491, 0.015860878943741864, 0.04033625809875638, 0.058337694126371666, 0.04743620524618261, 0.04689800887113037, 0.06276680503869426, 0.10052188841240388, 0.020045598078178333, 0.03594878511286215, 0.03487832681257468, 0.03373620851218819, 0.033755349591066325, 0.034098007094311, 0.031097640758880683, 0.028335959696130533, 0.02594308165675198, 0.02469404629112015, 0.027259741131312902, 0.027395775039419434, 0.026426333906788977, 0.027882482080821013, 0.03185036258093139, 0.029570778793989855, 0.023943346542195515, 0.024196941757663598, 0.028559658567180814, 0.027793435170928717, 0.021195151092103386, 0.025076120888762828, 0.009687044525357501, 0.015545996391823289, 0.01725130997169568, 0.013014857735551572, 0.0043002910263498185, 0.00815286336243292, 0.012712361355324327, 0.016889575912508527, 0.01809159844802579, 0.010540984147019344, 0, 10899259774631108e-23, 5268356063861754e-23, 7955043205642187e-23, 9483040914951157e-23, 0, 5475036224983286e-23, 0, 0, 0, 0, 3414284955677271e-23, 37990655851310376e-24, 10269916617937551e-23, 3332000937312528e-23, 3687849244703228e-23, 0.022839545768170197, 0.005230904162898309, 0.012767773901313614, 0.010956124181702056, 0.008909864493319338, 0.007110234070855064, 0.00918403893561851, 0.00927375647823419, 0.008881759047115018, 0.009190058277660767, 0.005631731506274854, 0.013501758805888381, 0.008636771976220214, 0.014767925673719675, 0.008411034009174237, 0.0055172696816954215, 0.010024064647834341, 0.07694519257781197, 0.007289948426463837, 0.13804171719255326, 0.21271766291856029, 0.2267427386296045, 0.18341679707940897, 0.15744527529334632, 0.157445275293346, 0.19977496445088913, 0.1988205969089309, 0.2254911612494563, 0.16777300763873695, 0.13030226887681307, 0.1839226689307811, 0.07045076843450247, 0.16307594290026411, 0.03742365137938268, 0.008037870771740906, 0.023135116629254788, 0.053653506643982087, 0.053653506643982475, 0.09235683425941067, 0.018967661689401276, 0.05462635146599259, 0.026518795263203034, 0.09272641178597671, 0.160574879291562, 0.2720054001043492, 0.2720054001043497, 0.03053491353955928, 0.031213296154271916, 0.07969449242337139, 0.03255268701778181, 0.05208909925028087, 0.07084804617537227, 0.1526488242403704, 0.04614663245436736, 0.05804844996856652, 0.08836199400825796, 0.08836199400825906, 0.09737227833002442, 0.10777028798731349, 0.10422406584466992, 0.12013994442316328, 0.11305991423072008, 0.11258024409307459, 0.012023308844559056, 0.01910212042822274, 0.027634184531009187, 0.02379226103915518, 0.059813419420505096, 0.025202559227709736, 0.005748634914926954, 0.08987228637343406, 0.10336512395701512, 0.10752747710873778, 0.05165010982623204, 0.007485916117861183, 0.026857416335608345, 0.03107257150679099, 0.031072571506792775, 0.037125037134079504, 0.007279928395993346, 0.007971107409706161, 0.08712343941093917, 0.09821438815692497, 0.09821438815692271, 0.036547627404897365, 0.043633753330149835, 0.04363375333014347, 0.042155525876161455, 0.0741540683098685, 0.07395345588314267, 0.07395345588315244, 0.05435811949393246, 0.0036327950393416453, 0.0070984480415672785, 0.010730364353182842, 0.008978504960865842, 0.006753692346395021, 0.010703751231297404, 0.0216928775004636, 0.020038894225789108, 0.01606598393102823, 0.02502636085147887, 0.05850770340933187, 0.05570054928423871, 0.06178761888820172, 0.044387301615854365, 0.04667332528986763, 0.050359066659344594, 0.04654466128997455, 0.04654466128997276, 0.01638126003027458, 0.009374300344484818, 0.037357845048837664, 0.02121085417394385, 0.030329358392810035, 0.026561289145551968, 0.04148237904011724, 0.024312296795996086, 0.0173749959190983, 0.03255731679403376, 0.03334463644470745, 0.02343368535001803, 0.020985741665016575, 0.01497065415406568, 0.033112022879896764, 0.026332967738159616, 0.023917046735422966, 0.01043211969071134, 0.01081347215886058, 0.04407347153092696, 0.08921950704914786, 0.09168424562169629, 0.10041043052470794, 0.08782356229808899, 0.08782356229809002, 0.05835912412304432, 0.10339421021388463, 0.1365342669007329, 0.11226502510544363, 0.13353520642904684, 0.10419436752322626, 0.06962347984679484, 0.018468440100012425, 0.005063797227911302, 0.011753681799503113, 0.07810712299399619, 0.10914488212337946, 0.04757363988998203, 0.0475736398899832, 0.04757363988998086, 0.04757363988998086, 0.047819483212322336, 0.04781948321232117, 0.07020561694259375, 0.09075134240834282, 0.08327917637974228, 0.0761867714250054, 0.07618677142500395, 0.05407159352173484, 0.05407159352174305, 0.004181301384516576, 0.05550819652419442, 0.012154829771424293, 0.03374537325806361, 0.22925665098769654, 0.18456616361842046, 0.18456616361842149, 0.2151068417484446, 0.15157983683568338, 0.21657499299166624, 0.15794560439171257, 0.15794560439170888, 0.15530818068661423, 0.02817445431662248, 0.03969461568478815, 0.013798064101613243, 0.008344032636424718, 0.007484396288986338, 0.07054423908400913, 0.007208586334553789, 0.0509859748368621, 0.05997961784142717, 0.39011037251513137, 0.33957473013795747, 0.33957473013795725, 0.11033788000931137, 0.12323794710314939, 0.04309520575947008, 0.006946846610184375, 0.007513401796152563, 0.05367074274510847, 0.06661357536740398, 0.0023588467667401093, 0.28491264902059255, 0.20409039812648666, 0.13447307748888823, 0.264207507739484, 0.26420750773948476, 0.18643497228244255, 0.03815266577841089, 0.22638221965328836, 0.26163556358136, 0.2014477567882719, 0.20144775678827237, 0.23064854517662825, 0.14755602099150017, 0.025017032704799606, 0.03719185387362218, 0.03759662316664842, 0.038174618874255516, 0.07820280029997724, 0.0843457222459378, 0.0914285648902801, 0.07795464343574848, 0.07795464343574689, 0.12068947109201204, 0.06711588137910611, 0.06651951403925052, 0.1544619187510247, 0.0833955085850879, 0.11753870903665552, 0.02191056338556343, 0.07633175762169353, 0.03165694999256654, 0.01646336027407069, 0.09824987545678009, 0.04061005601336839, 0.09584894213587171, 0.10505822385558373, 0.1050582238555838, 0.025415887260343394, 0.11602884141753657, 0.09405512599871564, 0.015921517414477077, 0.1289808771514273, 0.12627255663356882, 0.1344071054554351, 0.13440710545543397, 0.1309586640001624, 0.11524788327959616, 0.009472797417640436, 0.03731643102566271, 0.03988036601673068, 0.11901395695300793, 0.1215934889136863, 0.13613168934320877, 0.13613168934321052, 0.12090323783938059, 0.10448182136615777, 0.11090849170709678, 0.11370784471986038, 0.06699271882961781, 0.046873038505840806, 0.09063688562040478, 0.029157959632073994, 0.00870928513965659, 0.011823736051765437, 0.040416152190356575, 0.03514513716045005, 0.03803237508810989, 0.037869186186931414, 0.03854002488275641, 0.03063635154834332, 0.02618245432679467, 0.020186925638651983, 0.026990414342378588, 0.028020878786360046, 0.026099239566923657, 0.02759472746257373, 0.03254365237855894, 0.03381403329497169, 0.015950382576245745, 0.1767798602490713, 0.23266187007820072, 0.2459129424971658, 0.23548331561020583, 0.23540772630996623, 0.23736659212750316, 0.2079385356834482, 0.15681002184174828, 0.13565956273550908, 0.15056040477029037, 0.16249100620602902, 0.16754972770513105, 0.1646508150577049, 0.1778871560890914, 0.1900577919185052, 0.12879888334886297, 0.043890395180112424, 0.05495897096755765, 0.05220744304260602, 0.05037353782843793, 0.04907043253463995, 0.05012147478403061, 0.03502061140750417, 0.020397261426544123, 0.02026699048297777, 0.03103629285708785, 0.027321996283525638, 0.027091517513128237, 0.02844726044929836, 0.03823489510301281, 0.04414359766089318, 0.019013844207720322, 0.1608199206074163, 0.14638370998788727, 0.14375059152531364, 0.13881519447529597, 0.13360301663867913, 0.13611012972946995, 0.10684417658066955, 0.08290519678799287, 0.07742103409682817, 0.08080753230516513, 0.08888396048934934, 0.09918353172856637, 0.09307964585859506, 0.11388261673422188, 0.13092573806172556, 0.10557784185901717, 0.10179433582621675, 0.12198381131265922, 0.12657882270914783, 0.1248986685824608, 0.12542445653177595, 0.12610640501322698, 0.10536892378986966, 0.09137635112735992, 0.09033594049450419, 0.0910084299977812, 0.09485536647269714, 0.09633425230169797, 0.09569143919967563, 0.10396808133888677, 0.11254232313823553, 0.08054313426683171, 0.24456863103192394, 0.284207385154348, 0.27515318184622656, 0.26905783797792715, 0.25941680958716495, 0.2440056482805517, 0.1915518289380925, 0.1748305351209273, 0.13896857827945305, 0.16933495111688343, 0.1746105801397981, 0.1600094440257975, 0.17059970913324324, 0.2302529479046967, 0.23710171705300512, 0.19916443459035854, 0.1138520179522019, 0.07221062333828757, 0.07779692023048962, 0.08009526561759904, 0.07845183634858968, 0.07663352312161203, 0.09512305068097471, 0.14108048218994595, 0.13530190157053124, 0.1255123914384904, 0.11133962773138649, 0.11509876920237869, 0.11782648852464798, 0.09859609196402866, 0.09947769430718188, 0.13105859798439645, 0.17633984527603502, 0.25092304089561224, 0.2508732412696583, 0.23666071871068411, 0.23606122781783986, 0.23986391396577164, 0.2099072355157889, 0.17043710409574384, 0.14518871751629045, 0.14975299528989305, 0.1624993527363687, 0.17219073299984297, 0.16976200224926388, 0.19048731320760792, 0.2046671225985949, 0.1668083125280104, 0.16186537819814603, 0.2251899322625684, 0.2235512225100048, 0.2143921379187681, 0.2136173156641341, 0.2161622996723867, 0.18890597330821526, 0.15779577364179034, 0.13486841734968086, 0.1384496880661544, 0.15048815283227104, 0.15271241647188777, 0.15322756007740057, 0.1665999285159629, 0.18921585096903715, 0.12298695862424949, 0.08493047601861319, 0.08597745569027752, 0.08699735407692827, 0.08572914791402785, 0.08563941581022913, 0.08753871984412033, 0.08766768350313556, 0.08852262743198351, 0.08843099881141638, 0.08609943052894144, 0.08546651133285854, 0.08593428665934051, 0.0846836310376691, 0.08214509248658301, 0.08194495608899784, 0.09581996974031257, 0.1159757685583825, 0.2462840885278521, 0.08994257338337261, 0.17564373508468625, 0.20640350473494998, 0.11066615330680496, 0.21753501444935067, 0.0893108358541855, 0.015575391423007384, 0.018017224905341238, 0.24791679509148784, 0.042364969103972853, 0.025608624685756344, 0.13936837890951503, 0.1437857044632039, 0.12594166632753334, 0.11070216948672912, 0.17778878994192218, 0.18654864251805167, 0.16019804699790643, 0.1615234932571463, 0.1661904813850792, 0.14596909028294205, 0.09802067925333768, 0.05671472961392582, 0.07176430725367212, 0.08833291027013812, 0.0972405747289948, 0.0924914849167476, 0.09318559286922305, 0.12360007234885674, 0.15653738277421284, 0.14991670254522538, 0.06131363792732249, 0.0717556881601249, 0.08660683031999535, 0.08876442700004422, 0.037345964159535186, 0.04088553467586437, 0.05301100273047861, 0.05433615375612953, 0.05936177445844107, 0.0731114602655214, 0.13696380253735035, 0.038515937855216696, 0.25197833125733254, 0.13318930275279095, 0.14312669671669387, 0.13594180118243193, 0.21114608848798858, 0.20072707126879089, 0.2689777341052227, 0.3091946935175871, 0.15815018330353772, 0.24287631072140276, 0.14199006179008455, 0.0284152567133333, 0.15536285015304724, 0.027199654856705852, 0.06202377029233588, 0.06106057640526848, 0.16598567104144304, 0.08876342057544274, 0.05273412892714859, 0.10358438655404631, 0.07536668131710397, 0.1305630356102344, 0.09616625615753861, 0.08259609208012457, 0.14207143898582428, 0.11966886691523432, 0.11330035706141856, 0.11365329443973717, 0.15359057928662012, 0.11809736081482196, 0.11169531776504285, 0.11355696653304287, 0.07102814176633468, 0.08996346153820481, 0.15663662907608192, 0.11912208284341523, 0.09860473357920002, 0.12100540800741387, 0.10937432863821096, 0.13351046821732035, 0.13508476511598286, 0.05888965916265085, 0.10369126557984484, 0.13556036563549295, 0.03450731599815842, 0.0394103154574853, 0.06678426259963893, 0.04436472367295249, 0.06742860432757647, 0.23653766745601448, 0.05714219486518893, 0.06490824097752979, 0.10011242634139493, 0.06829030758327272, 0.028042891919859335, 0.0146824294034443, 0.02875980930930585, 0.1545377393474192, 0.07545843010500641, 0.13023869226240653, 0.06768867237607984, 0.06780103613442762, 0.1477164894651295, 0.07640128341441807, 0.06260897779889507, 0.043784529256800715, 0.01069423922147153, 0.02677799570307513, 0.023269816202851262, 0.04589212458210019, 0.0408217394695702, 0.17829667189393927, 0.12820158824256608, 0.21936293994365583, 0.12096921817453342, 0.023009052769052414, 0.12103115429859233, 0.18652323868035428, 0.21877391598635998, 0.06670147558363042, 0.06866510028448768, 0.1166795275374, 0.08506009974451154, 0.19281467608826403, 0.24347237498878674, 0.2180217605425765, 0.22796997264393934, 0.11893519302934423, 0.1166795275374, 0.1166795275374, 0.2754245715441574, 0.16156992784524157, 0.17947291455244413, 0.10008363034356499, 0.13658440717635026, 0.13358103658854012, 0.09972046301304413, 0.36241091143342175, 0.36241091143342175, 0.27231573206527937, 0.17680199832816187, 0.22859898089191644, 0.2099149373287233, 0.28557373126205843, 0.24881225541384533, 0.24881225541384522, 0.1950904100353659, 0.2572795685482973, 0.29146749687602513, 0.0676395009660562, 0.1725377751040093, 0.21516450096699988, 0.14766088923366485, 0.08351731247478231, 0.07264179404029462, 0.11278810426767312, 0.20215392879725191, 0.08922592221190465, 0.07954636731237917, 0.10248774262258402, 0.09984315017154223, 0.07992634521530347, 0.10959027651602846, 0.08757570036003477, 0.13582382786165545, 0.07325351362581639, 0.05672574834607125, 0.07923353776864847, 0.08410490730576213, 0.07609316439989804, 0.07516987551965917, 0.08058969806680309, 0.16496539133089347, 0.1752140154576588, 0.13632635070013963, 0.07034441254672939, 0.14765123302734687, 0.12073316425408917, 0.13560538830269342, 0.06558792450899203, 0.17118438680812587, 0.18816104470179887, 0.12353377066745655, 0.1275542645811806, 0.1342903851584391, 0.1342903851584391, 0.16934321361889842, 0.17029675256755, 0.16704412909164276, 0.16704412909164276, 0.16731429504240197, 0.1774416781594158, 0.17932814941601669, 0.1637329537700132, 0.19137016664323092, 0.19269504432497628, 0.0627055935397348, 0.10391607050079779, 0.08058508692478385, 0.052530643236710924, 0.1135830742317973, 0.08149643830272146, 0.05582837939083219, 0.04775537674516718, 0.11683403156566567, 0.027569030844011952, 0.09533152124377389, 0.08081462176480506, 0.04266218901837061, 0.07574658710498701, 0.11811208854638544, 0.27298678828244244, 0.08405475038185369, 0.0640641962394393, 0.05437437770222294, 0.0363828416123916, 0.0937216927861684, 0.029064992236452387, 0.03187886881991303, 0.05485672760012109, 0.02198854646947368, 0.012774131797244497, 0.059096893918265204, 0.20600162341849704, 0.23473708034820692, 0.2482414157436711, 0.1338212685202565, 0.137867323064613, 0.10806204574715715, 0.16270394186335246, 0.21916088420943927, 0.008640424919774814, 0.021155175746855836, 0.0580308263334479, 0.013559104545066748, 0.013884707191627084, 0.06835983123512478, 0.015537245685094719, 0.02716869561190935, 0.0149906680777146, 0.03747788103581985, 0.10190198074104966, 0.023189618221386293, 0.025153067756210724, 0.07446515128404588, 0.028639187909613867, 0.047267268169232046, 0, 0.0493712287167867, 0.09900999837556307, 0.0570652299188249, 0.032137842023250006, 0.029777125313992684, 0.043344198965114204, 0.21564071367671217, 0.37598714614139006, 0.05801797092157563, 0.19634636696282132, 0.01014183760585036, 0.026086327153446612, 0.13326453327084, 0.016086279963433814, 0.017517141920508548, 0.14878038078976527, 0.019789231309911205, 0.03160354761809647, 0.03011872355415126, 0.05803734309081573, 0.0734136467408805, 0.036720718383239696, 0.040037130285322325, 0.0886591726751948, 0.04586554960790949, 0.055296746876371435, 0.10024419329480404, 0.009279738689704723, 0.019190851702167725, 0.018901508157989237, 0.1150690686167551, 0.09088906367264854, 0.060216370475408926, 0.037283252443924504, 0.03260237742586761, 0.12078690177417495, 0.05458099954390883, 0.02132936816378214, 0.05444790474332931, 0.18986243226068225, 0.03377876989481067, 0.03682342378744946, 0.1457956189771229, 0.04153782561763362, 0.06541278108650722, 0.0325615600659214, 0.08427547647257173, 0.09790624920497452, 0.05230125547673282, 0.05694753131803219, 0.10957420622423994, 0.0640529697471274, 0.11667758847146771, 0.0657368574397396, 0.17120572489759767, 0.039468759882207285, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.20340682172186017, 0.111637471903011, 0.10390838009672589, 0.07240359225614472, 0.3220995150829252, 0.06549644163518507, 0.05497268263438923, 0.3220995150829252, 0.06348231422496507, 0.13022645381980572, 0.24034795936168526, 0.027639495960371373, 0.053349310851660656, 0.17114526968310517, 0.07368309102112963, 0.10626358439358269, 0.038066958624361595, 0.03504146884390178, 0.03646488065628262, 0.12507447168090674, 0.03513652452466417, 0.014935937422085991, 0.02866630733805534, 0.10461952850300679, 0.03697802396672215, 0.04867787892373681, 0.07909151582190352, 0.007167455360841242, 0.061956103720773814, 0.10702391457122654, 0.039843911269516065, 0.10995916608654895, 0.040743322926580824, 0.16170957243791445, 0.04720191887651885, 0.020201239994783512, 0.1215765637375342, 0.04653406512710349, 0.04314628566338237, 0.27115754692928745, 0.006860851486326463, 0.013533815962274095, 0.006299234320493636, 0.2608134612070232, 0.18265274700409603, 0.12078333838286019, 0.05908951542670967, 0.11641350752296138, 0.10985893376906959, 0.1828186668409056, 0.15440968631503169, 0.05384790427309098, 0.06942779700862438, 0.145703287137889, 0.03283092667640573, 0.020538255088872526, 0.10287420767787933, 0.02462595373875626, 0.03606182566592856, 0.19346686307101826, 0.22432306427756132, 0.1964527892614192, 0.05730534708880765, 0.016181174594414878, 0.04569050009744972, 0.29240668937486164, 0.19294711283584384, 0.1742828724290897, 0.14260328603539194, 0.0831612749190275, 0.14467521632059457, 0.05888988583166031, 0.1733853548288392, 0.21662942671843252, 0.1810883746479029, 0.08390318049944191, 0.08390318049944191, 0.07173032174186576, 0.09449228839009446, 0.09515433838762732, 0.01931363470329213, 0.11900951530136702, 0.031940663131304996, 0.0384812725269299, 0.11946456514634138, 0.12995867952308174, 0.1053713563652144, 0.013371833752825215, 0.18199682960815916, 0.09867904833383649, 0.05677690050065242, 0.18308659620634518, 0.03620926022875758, 0.08302314964887188, 0.06100388882626276, 0.16203846365485006, 0.10781661068997002, 0.14056432670107039, 0.07898802697848324, 0.1369828023867616, 0.12317006898190441, 0.015053966046896714, 0.09824502666492553, 0.04258919782291018, 0.030240252159734058, 8458427736558101e-19, 0.1440312546461237, 0.013239729909990783, 0.023390417815715353, 0.09010092335334206, 0.11419859348203738, 0.04386207870684999, 0.10694005511567364, 0.09237737655369309, 0.09020164135297992, 0.09555435762766781, 0.07514625909898287, 0.08157695525149042, 0.07343413925883552, 0.01879539914060621, 0.07114476100328468, 0.09478215146509125, 0.061086547802310875, 0.05801813993031331, 0.10809465059366878, 0.131444712127147, 0.08911820592053785, 0.10803144256774892, 0.03458843333428999, 0.08060970463752705, 0.030296949805620643, 0.025663682326204116, 0.02851050393883712, 0.11753957378188745, 0.04226737043705115, 0.020175716659636793, 0.10755682488589836, 0.054941257504065526, 0.06750109934984204, 0.18440144864251715, 0.06389245976586135, 0.1792064810129165, 0.18578486250498444, 0.12427169575042811, 0.015535695771574418, 0.012773906052366401, 0.09280995425616607, 0.008251353728033924, 0.0563087331751637, 0.02442090968967571, 0.009527075280211557, 0.08396235432305196, 0.1304322207470202, 0.08601148909337729, 0.1751704751548928, 0.3220995150829252, 0.18316901774391578, 0.07110600558316695, 0.064685522467081, 0.06951967829066914, 0.029084727271009053, 1666000468656264e-23, 0.014896583164565066, 0.028947335380972286, 0.024131808428412123, 0.023187249514140175, 0.027129629037606847, 0.05831006310064427, 0.05168161592755259, 0.03047544858528068, 0.02508891982258968, 0.01749413286696305, 0.01049720109570778, 0.013895987611021336, 0.030350586160755404, 0.02633776094218958, 0.012314156759822757, 0.030447135317352318, 0.030328284495019977, 0.0453851029935908, 0.028088051507805873, 0.03686481243459224, 0.03612114074550512, 0.07822564912251427, 0.06914199480894521, 0.040794758581048744, 0.14505470496431205, 0.08563191460736737, 0.09403814604581574, 0.043604470639490765, 0.06765075650402573, 0.051410661410533166, 0.15162760428613356, 0.15512603060305796, 0.17186370125286066, 0.03901640118149885, 0.03335841944309112, 0.07742389370664558, 0.04645028404991367, 0.047234776912340494, 0.18837661122793675, 0.1858445654205243, 0.03774936615232353, 0.13010791832859453, 0.13021812773465466, 10323827311807139e-23, 0.07453786228852684, 0.0916614156381981, 0.054844620364014655, 0.050285171503936084, 0.1808850332823286, 0.08110427378030022, 0.18806450862197632, 0.2499443768294305, 0.03436083496335928, 0.15102603377280763, 3332000937312528e-23, 0.19511588698316507, 0.13751031819842222, 0.05546600786773095, 0.0904280526431873, 0.023939761994116078, 0.10371357099068146, 0.1839085495687542, 0.22153167734950044, 0.1589336844034437, 0.3059786308541735, 0.09959646738970789, 0.04874866930371852, 0.13491594006655488, 0.07321447423111282, 0.08954256172986698, 0.06312077489549425, 0.0250018869480791, 0.06739446938423263, 0.06575183293292355, 0.1519100535774523, 0.054927547228050426, 0, 0.08383954875406066, 0.08086982480519041, 0.06887363009761538, 0.015681933359217328, 0.011141575589361684, 0.010364293771250062, 0.0178578656311172, 0.014113726352476798, 0.023268020424368884, 0.009068444128793374, 0.12168169853053555, 0.12533174870823346, 0.12439359780923467, 0.12420242224998301, 0.12674939570988042, 0.12510499743828637, 0.09264682020889048, 0.15002239132856013, 0.028472320387662953, 0.136666137080194, 0.1418929701398922, 0.04524865903792423, 0.09502487152803621, 0.17353514900852904, 0.0999999296253819, 0.16178039209316267, 0.04586526857469616, 0.11234889061982177, 0.0786476594131737, 0.13400551007902342, 0.09150268013437396, 0.01581614968178152, 0.1146924702252731, 0.11955153435664748, 0.07953500088673124, 0.026560560212013962, 0.07110804739404751, 0.034749321349667496, 0.058155479487666466, 0.11106166639484163, 0.05703228714396174, 0.09632579010270198, 0.014125159671470454, 0.030457396682410775, 0.014125159671470454, 0.18903016483922966, 0.08055419093297804, 0.0827525668862615, 0.023976212876052953, 0.08271556761992568, 0, 0.09980607015976879, 0.09551640756439024, 0.14035905154445905, 0.12185405239186539, 0.03461212404014433, 0.06939588612802426, 0.18989901766829823, 0.008528017123399125, 0.05512626750202457, 0.15911545336183094, 0.14536716429946467, 0.12988064195034885, 0.04297358788044288, 0.02901702654504236, 0.01481898290625697, 0.07478511361772472, 0.03377937876954046, 0.1270106078013339, 0.06402780668793687, 0.11477601684674425, 0.16363071955013542, 0.1010988637512356, 0.1658538393503267, 0.051893728711528, 0.06939588612802426, 0.01373040591458929, 0.037083865809264774, 0.12062149287224777, 0.08303387754821574, 28855974571462102e-24, 0.13918092476205035, 0.10723650338029611, 0.20744069964222567, 0.16323837905518893, 0.022814330188732194, 0.11511503023277977, 0.2569924473994043, 0.1351169117332209, 0.12547077676379426, 0.03230094421770914, 0.2041992508514947, 0.10087994920005951, 0.1003054760816084, 0.21237289405914897, 0.21358273270169462, 0.16550018955097426, 0.13799721456522007, 0.1660059306077131, 0.16828071695084396, 0.12147580806080571, 0.1708672426750656, 0.15660086902739215, 0.0506672728362155, 0.11692558744492125, 0.24370677133605675, 0.15004352042994146, 0.17275518172400142, 0.2104300861960703, 0.18263289977174407, 0.1284649595278589, 0.13307149174785549, 0.18131104597641545, 0.06928806065487139, 0.04376661920392789, 0.04259360910315088, 0.04753339578167644, 0.05985007752390756, 0.012154637311485932, 0.013819546439072914, 0.08672780143367866, 0.012811460233146423, 0, 0.04710596082853541, 0.09717469313460432, 0.0144136641102756, 0.11456270515230452, 0.04029307356094169, 0.012811460233146423, 0.03993360297498809, 0.07239223900374724, 0.16972726487441758, 0.14771018861584678, 0.008867235507117991, 0.0900086553853434, 0.12384107328966433, 5053229617420784e-23, 0.04204291269924809, 0, 0.05692423572788935, 0.02896664969781845, 0.11595178724411338, 0.04121851177079001, 0.005978164370947356, 0.10525627206143012, 0.062693241727121, 5913715014751086e-23, 0.038527094147839974, 0.006236166388817051, 0.047486350549437326, 0.03923450633773847, 0.046308320262150884, 0.060994944423848854, 0.039660968679070686, 0.007484396961901, 0.066803004604432, 0.25364745336891126, 0.262980369906783, 0.23429213623043305, 0.0754066476852825, 0.050981560311600484, 0.06838605793491552, 0.0726718571071453, 0.07646088090162417, 0.09184927632968339, 0, 0.241763910864485, 0.1916901697454298, 0.17115005257489993, 0.21577149410719257, 0.12285573480124962, 0.15523961896366537, 0.11234359897333687, 0.08794965863596911, 0.12799070852566902, 0.0524615921789374, 0.0590604363160842, 0.0905194533281717, 0.14916330300054814, 0.1393682343008099, 0.18786424876639113, 0.07406221385060682, 0.012992732455864055, 0.23849249576857381, 0.06036255074609602, 0.12534279901441964, 0.1811439392177686, 0.14089957071433065, 0.04199062196137921, 0.20192396359412237, 0.035219167242446295, 0.2565864942209233, 0.3149123111419761, 0.12610101051801775, 0.1870919192591904, 0.10618937256638868, 0.17921677235051187, 0.1368849191765888, 0.1654161488089799, 0.020896973115112495, 0.15585157798995591, 0.1446988668059408, 0.13291801429682548, 0, 0.21388949856738734, 0.1625499886952085, 0.16034198490431295, 0.19817114837009817, 0.03832087575992894, 0.03746807868941559, 0.03342842351711608, 0.08984098118218599, 0.13215928895928789, 0.17727156573304387, 0.018693411263739117, 0.05564270426667252, 0.06494345882529715, 0, 0.06286388623859103, 0.15188505567473629, 0.1522590397534707, 0.02937154589924198, 0.043524913630032976, 0.04859959177370172, 0.07024536691647341, 0.036706192220980434, 0.09704681898851225, 0.17631033636060217, 0.19522550481628403, 0.053642394980125255, 0.11497442291186163, 0.15942139557550306, 0.11698323285287987, 0.24046527147442637, 0.31130176346566696, 0.31130176346566696, 0.07186156408683606, 0.2741892062664004, 0.06139899458057065, 0.00747833837455173, 0.014743815833282013, 0.012092613393990094, 7256870597476756e-19, 0, 0.006494820981307306, 0.00240357724680463, 0.0029785405952199753, 0.0038267746504552554, 0.1243594817137352, 0.07521353183871789, 0.1120950237578541, 0.13597472664533022, 0.09930206963321171, 0.20607692212801154, 0.20493711080027, 0.05296173990337095, 0.09690294624381952, 0.025126340848760538, 0.04498691925976861, 0.01368516735594259, 0.01466233894504204, 0.050919431571858194, 0.2280184526335645, 0.07578734773875133, 0.11469674602878654, 0.06487901834687768, 0.07504695622652113, 0.08896912493620986, 0.05746402768748859, 0.05924324349408098, 0.12803099901971585, 0.10231077360053743, 0.09862584772766861, 0.10141646637367296, 0.12071632075932566, 0.014187623277427192, 0.016432892039079626, 0.05046185693852544, 0.17388399336159593, 0.04486039635715737, 0.08014517058509966, 0.027025993626216122, 0.06732681125254589, 0.0281124041977955, 0.13092517335942597, 0.12805689552722138, 0.004748113403250496, 0.18098574867958603, 0.2073796678717431, 0.03687044296997115, 0.19285051513577947, 0.08039572146372219, 0.082152523936506, 0.05999234345627012, 0.012240386117468166, 0.07871149560373292, 29802322387695312e-24, 0.11034050527156258, 0.028018358316327114, 0.10676991830852661, 0.012950419692326284, 0.08067528666267378, 0.12239542889667539, 0.15791984432310757, 0.12423264860985214, 0.2212654827129682, 0.21039132089439125, 0.1474981965292575, 0.003051956509414442, 0.21180299484395965, 0.01731835249059458, 0.06707930695274335, 0, 0.07947833201490373, 0.03373181768711469, 0.09760553009186886, 0.09661714908882792, 0.05034545590206241, 0.028054162340148216, 0, 0.18297109493350414, 0.1589055494985442, 0.08014517058509966, 0.17645750922533737, 0.07468051302942823, 0.10111363336526559, 0.10594431026243827, 0.08791173295105038, 0.05461471065092404, 0.06317677221208803, 0.11486498311559727, 0.042318000407687725, 0.04385935279530041, 0.024661515313620323, 0.11178017607876863, 0.03467699658370793, 0.21304890858836836, 0.1478613457820533, 0.029132288550171803, 0.02023623860316729, 0.023310981716181702, 0.01418871211214949, 0.010355641814447373, 0.21823644405743076, 0.04693482738631522, 0.16911593032407124, 0.02753490270404576, 0.06018434954003272, 0.244672173806443, 0.00909778605147914, 0.12841512612676198, 0.048630239787055475, 0.023849158928946977, 11175870895385742e-24, 0.12356600445705183, 0.01277635994097899, 0.007465746523288865, 0.19906590450204176, 0.040584695917466024, 0.3163157718117541, 0.24872721439524784, 0.09943324120480496, 0.08061439957999883, 0.008286674586395062, 0.03299599788210571, 0.10862725542302883, 0.00741560380352973, 0.004152574745606315, 0.1165310826631573, 0.014412062343642092, 0.1332666508421077, 0.007134884023906227, 0.17130238875549986, 0.16146203735895484, 0.0030839203149449165, 0.2374526446314902, 0.14781305607227554, 0.10676991830852661, 0.11797862990132017, 0.05549183132944328, 0.05329297423170652, 0.024556733570455704, 0.008161652528799362, 0.005683422886007877, 0.017788874771510074, 0.018054290732765144, 0.005464625750692558, 0.19741176378860054, 0.1338013272761439, 0.19786175787330806, 0.12950810482577432, 0.04883132418684727, 0.20980875105080113, 0.3535918993373476, 0, 5268356063861754e-23, 0.2984197108690945, 0.19629091983782368, 0.17451200459509716, 0.12014799470581665, 0.1863880642655841, 0.16659912579747407, 0.039830179205167376, 0.013822564811516912, 0, 16535168442630713e-20, 0.0012020554976699695, 29887819141376085e-20, 0.13357603466403126, 0, 16535168442630713e-20, 0.0012020554976699695, 29887819141376085e-20, 0.18300431918122964, 0.010175394190386244, 0, 16535168442630713e-20, 0.0012020554976699695, 29887819141376085e-20, 0.13111198529740165, 0.02303485434336809, 0.18469407045503053, 0.07562154189121414, 0.14429451757634046, 0.1102986539488036, 0.116652365718349, 21673812757797028e-20, 0.13790714582623786, 0.122046580035697, 0.09866352421147374, 0.19783687398673677, 0.1404569299431732, 0.06307018051739377, 0.020905754965767548, 0.1836590033540806, 0.02998822489227677, 0.1943895522569251, 0.1825045675789089, 0.05771905185010985, 0.11702963783347668, 0.14673406214423307, 0, 0.21725332815454249, 0.18533936902579312, 0.23268358904165742, 0.14341272303356337, 0.17843294650479172, 0.11529364242206436, 0.13943289406162884, 0.013064149598973838, 0.043685502778619864, 0.022537136543387872, 0.055967370812920386, 0.025678201711035045, 0.023138842901786336, 0.0698557752651823, 0.12443855752527282, 0.07133672505158457, 0.09350536505164408, 0.045856170642013805, 0.0791831646946914, 0.07594052504531457, 0.15666633725574222, 0.031711773320472675, 0.19999624023124737, 0.05661314053156347, 0.0671822779640409, 0.08001277015488986, 0.055309713215102856, 0, 0.029452672167384154, 0.027827159015987132, 0.0635049826163442, 0.055309713215102856, 0.04057312008579334, 0.025174381069051982, 0.06924975745968509, 0.0962952209018594, 0.24097562961005523, 0.239630263556213, 0.07777589616905853, 0.2230568783554292, 0.1414796748916717, 0.1168271480825495, 0.06821006890570909, 0.07277357103430583, 0.2058130889633455, 0.04119285400955142, 0.011117571751096445, 0.1381423386116767, 0.2576685184975622, 0.040015256957645594, 0.08191789686018595, 0.09295212025310523, 0.073915689790704, 0.12383929007093727, 0.12005239840543748, 0.2705251773903377, 0.1521125413249278, 0.11882896554847996, 0.028212466308260253, 0.14573580044875356, 0.05661314053156347, 0.12013308118221637, 0.09822979164788295, 0.09165167138891811, 0.12453747691201104, 0.026866851076303513, 0.037275753471288496, 0.03840514478689787, 0.04746882710833984, 0.018551630104404842, 0.01268461584726028, 0.012112911061442739, 0.08405628894616518, 0.013501550829767003, 0.011270624751827045, 0.041463466458642205, 0.07223926950410853, 0.015877357093540146, 0.1538415056091175, 0.05254542455395992, 0.05610199411180343, 0.12139387492691224, 0.11479368907965441, 0.07017749128373212, 0.29406383063758856, 0.10214051260424903, 0.12584896397508943, 0.2262828635580317, 0.029580919521889088, 0.1551155432568635, 0.08334012972674461, 0.25701576168731605, 0.19697111992526642, 0.22550698477333564, 0.019566677171244367, 0.11704380747194457, 0.18114541967841705, 0.05801813993031331, 0.060686678557413117, 0.16325187082510118, 0.08720765737518378, 0.23439347220323592, 0.08959548909163126, 0.10503219832000273, 0.09232467880186478, 0.1269445363351717, 0.11334986585183052, 0.19781974590304133, 0.11044992121668074, 0.07293054979271578, 0.11139852430567625, 0.11689696013560114, 0.10098187159873982, 0.032564827544534894, 0.10125078390301087, 0.07944906449057154, 0.1029781883339516, 0.0995574456046743, 0.2190469460006968, 0.06432979810867423, 0.11718947717531276, 0.06859165618182649, 0.09015928841427841, 0.07610339664969118, 0.18438703728073413, 0.08923610958675209, 0.09751826710084471, 0.07284020126315056, 0.04948676283280604, 0.057120469761436234, 0.07505543311809988, 0.060014421596002336, 0.075094181663813, 0.09836927175228166, 0.03880237887210458, 0.04764909484095345, 0.030309808473424505, 0.045139442698724476, 0.0781695099333849, 0.0945666229599182, 0.07944906449057154, 0.11145006255015587, 0.08722895012072517, 0.10965307138188772, 0.05401668223780845, 0.06432979810867423, 0.1137930580085926, 0.08153588971835778, 0.08264662572547114, 0.08594120946874834, 0.15963288623997518, 0.16516911200246484, 0.11093482047700097, 0.05448396328453121, 0.06015245731759195, 0.22680424685655837, 0.04576976763257858, 0.039843911269516065, 0.15233318012239133, 0.14317063284084586, 0.39155482868630054, 0.09075305153519257, 0, 0.05926979442082693, 0.013962097877116325, 0.15696275659215628, 0.03128260309679153, 930577218293905e-22, 0.02877876056443348, 0.08885750488586375, 0, 0.13192431600266655, 0.09003120013524461, 0.02829912195601832, 0.16721592916035968, 0.039843911269516065, 0.06657450196764295, 0.14361150225868247, 0.09640736580824882, 0.01347240221878117, 0.1597805192898171, 0.06259239968967648, 0.2470826718791496, 0.09075305153519257, 0.09075305153519257, 0.025048200524899762, 0.24497599622325578, 0.013127038151651867, 0.20054525933855757, 0.11210207306503397, 0.10871400269074778, 0.11354039808543641, 0.009384585932177685, 0.1373949837306243, 0, 0.1309204712290317, 0.09115873530217826, 0.06764008797646448, 0.10485215810710248, 0.1375954725930205, 0.20611559534443297, 0.2296777704392589, 0.10153509644957068, 0.13229791744922403, 0.115433907599814, 0.11775220800709874, 0.09637093950088185, 0.10961439288575416, 0.09605821492465152, 0.17818600378238597, 0.16040734050844788, 0.09557273503586083, 0.08972284639079504, 0.019445421658117044, 0.15597122657846216, 0.17222934156244352, 0.0355025663581223, 0.1008505396922023, 0.11980527397564893, 0.10992552673008522, 0.021255066204258818, 0.054886324724741385, 0.1072796493594286, 0.04108032520361665, 0.07020781184471858, 0.047109204590406364, 0.034693357663049096, 0.1074744502036707, 0.06894606996402956, 0.027245311108918917, 0.06084862983891298, 0.014523708492022905, 0.07373396561407447, 0.028065645939203233, 0.04777777706478032, 0.03541540207166101, 0.3311799743794692, 0.04814097116639775, 0.04510136353837836, 0.2622196062440894, 0.05037111366132827, 0.16596393104503485, 0.06445502107646758, 0.02929551811226315, 0.013171947267656199, 0.07484385575334818, 0.11935121122606987, 0.19173996945807217, 0.2479357558689587, 0.2975567286878441, 0.024620644180759804, 0.11521078783790133, 0.08889282352208985, 0.18829545055752595, 0.18621165410492568, 0.031191285778876254, 0.2134760880092907, 0.19245861015662505, 0.1967812359715928, 0.02369168863420053, 0.028986617784962396, 0.11280704979091474, 0.15932626598848007, 0.1038750303164989, 0.052960767298792566, 0.010973510039322185, 0.07155050473967027, 0.06957237008789832, 0.07583360118874086, 0.1624880926156681, 0.13384783390532298, 0.20880683422741667, 0.16408342527775485, 0.2156115894024505, 0.2551208545071828, 0.2156986489520085, 0.25570630791687643, 0.10711512072831222, 0.24807922739793525, 0.10788559130531439, 0.010751477464102882, 0.05774338564250587, 0.06969806141085357, 0.11437901484954817, 0.1338290675829479, 0.17157643197882758, 0.06123508130765105, 0.08856973071646991, 0.0299403576589039, 0.08066188098769857, 0.1331773671030252, 0.16453311029893575, 0.054297147834293374, 0.08259814245127232, 0.09111916300926971, 0.08259814245127232, 0.09111916300926971, 0.05844968050597587, 0.05548035704255847, 0.06445021065314913, 0.06077058485668153, 0.07149983731895769, 0.06939296755547188, 0.07793456280604147, 0.07637048424371848, 0.08256791851439953, 0.08939333638884614, 0.05063131895694978, 0.06227960010257259, 0.10516702961969128, 0.10132654127558523, 0.12647487928787077, 0.06746562579434337, 0.03406356819458494, 0.04723707673315478, 0.1028378425831631, 0.10306398121981301, 0.059906059862613374, 0.06398971069730104, 0.06437240323647601, 0.07221667615914651, 0.07133792904315173, 0.05092268978960231, 0.07294198225886778, 0.07294198225886778, 0.048354911844066706, 0.04447879264792048, 0.15665892802146136, 0.09765954062646645, 0.04035552892669877, 0.08664206167812559, 0.08516704906884962, 0.06616393122529368, 0.08479985420730662, 0.21039132089439125, 0.2633760120959663, 0.06412077114104019, 0.027474111079958514, 0.08030396314516171, 0.0663691333681478, 0.09005497409273813, 0.097704387791676, 0.09887099904705861, 0.054695906611575654, 0.03475609870180829, 0.0739642807566737, 0.001517595732012453, 0.08455158671574717, 0.03574961365047439, 0.09216440285123344, 0.06512628150609619, 0.02712971021439601, 0.09135492521037894, 0.0556979346954504, 0.0385480198746626, 0.13601610720978938, 0.0808907317732223, 0.038298657380061586, 0.017323512592614443, 0.05157471159363364, 0.09449668805404701, 0.054693506225992276, 0.043678400483799354, 0.03494841049670685, 0.015839888647924766, 0.06886041117005368, 0.06447197377005674, 0.05212131214653331, 0.19056888591430787, 0.1921425178164297, 0.02761341937993042, 0.03032970056905035, 0.09593824841909208, 0.0731422063901142, 0.11649084424625573, 0.02381564496427419, 0.1291199224459845, 0.09183632131436156, 0.09583447857992289, 0.09099507785067691, 0.16124449888281692, 0.04858467167612128, 0.14632825276385544, 0.038833421534434906, 0.04097369837381416, 0.020330082008904477, 0.018165762044699104, 0.029752823795995753, 0.04997628933255778, 0.041453844314566696, 0.009358930762976782, 0.10429941741286128, 0.09417954038180584, 0.1887613794198453, 0.02038378905241547, 0.04694124280591068, 0.03201990767244369, 0.07831772794641789, 0.047492671256131595, 0.12596279061428725, 0.1302218468940789, 0.06720289037661926, 0.12793732721898934, 0.038141343533844276, 0.17733224196858283, 0.033897204665715455, 0.03727862558751613, 0.05267503807504229, 0.07135506681940784, 0.05478190900115783, 0.2471552563668424, 0.04183388730353347, 0.11559504659719672, 0.04003347015376687, 0.03491944061581433, 0.03915751290448087, 0.017987055296324966, 0.01783528326785401, 8024520884654677e-23, 0.2544555445651396, 0.09501837457072972, 0.04145742296946169, 0.024614556926254902, 0.05692423572788935, 0.02129066186181849, 0.15311520987412586, 0.04183388730353347, 0.17567982874218308, 0.0578879698189331, 0, 0.02129066186181849, 0.10854491684068363, 0.03457138530032548, 0.10446770914596268, 0.3220995150829252, 0.1336282583691765, 0.2856984610654322, 0.15616785368953248, 0.12227299290134012, 0.011141575589361684, 0.04454850203197025, 0.06814166275029626, 0.21830013539240464, 0.1310281071425197, 0.20823542375326434, 0.17871471446833626, 0.18325019254687197, 0.1357446051936593, 0.10941949729784273, 0.11088780945252462, 0.04315768566854214, 0.018633627770128326, 0.06891989756552623, 0.16710040720810226, 0.10809465059366878, 0.08110427378030022, 0.07370841981057473, 0.056418846237235684, 0.036175723574579585, 0.025103249385232056, 0.024285792937873724, 0.15220686915362416, 0.0291686794187193, 0.040050138323119745, 0.2224224765620463, 0.2528927773933808, 0.1167020227377955, 0.08313994908557346, 0.3027780167729956, 0.010492543561132661, 226600562419676e-22, 0.1243594817137352, 0.07322308014275883, 0.0887492089246811, 0.045295985895647255, 0.11342190366828893, 0.10922487257816504, 0.15837459912413374, 0.18524257522789173, 0.1610412066470818, 0.015643802797608533, 0.06155068998472154, 0.05239729881298383, 0.08053407921069643, 0.08371088800915744, 0.0614280641304091, 0.0403531808297195, 0.05267812952742649, 0.06338547790763596, 0.06436651270915023, 0.09707373708828569, 0.016718025471262297, 0.0552820310459453, 0.07049100699633049, 0.1232132623050088, 0.12615787550722374, 0.04460449154741823, 0.05725902681026542, 0.06799583132631801, 0.0757580157210628, 0.025536106988202217, 0.12077072765407114, 0.3120615900979199, 0.04930965868735879, 0.11238349018206173, 0.10067561350329746, 0.10688237063799079, 0.04530606200149886, 0.2767277369245419, 0.011576894700942328, 0.1805347190070844, 0.07445025229582035, 0.06484636693032071, 0.07786438432670822, 0.08107401676080647, 0.0747581018956611, 0.08696474029857582, 0.08745928742816993, 0.08386267936911815, 0.07868257718574542, 0.08125043983752703, 0.07629943721641669, 0.07723666629140731, 0.07685353303781797, 0.07508493541034526, 0.14911642986147494, 0.1070636632267476, 0.07139115734306414, 0.1188164035506149, 0.13540512918553954, 0.13499509612306798, 0.146821359846351, 0.06501203701505916, 0, 0.07845029829158721, 0.19031031229992926, 0.06725838204701927, 0.20556015645965192, 0.028047134381471942, 0.07373796458537589, 0.07757611791828074, 0.10287905422521201, 0.00892042405559553, 0.2095703699030332, 0.16741031332472334, 0.07543200250808003, 0.3220995150829252, 0.058050930408351326, 0.08344853493642419, 0.07167136457341264, 0.0629056601399335, 0.05519280079044729, 0.044825380446093285, 0, 0.11736871575290483, 0, 0.03859647909022313, 0.27151891465361055, 0.04027230130500737, 0.13825739448126287, 0.33197440204930073, 0.06737892443072017, 0.11948996281235572, 0.1284581592022406, 0.04034963593394899, 0.18519034412306673, 0.17873776082728202, 0.15847361145466596, 0.15866460056781986, 0.06472419859806912, 0.08043506899185872, 0.10534166433918919, 0.1923417196491646, 0.1077894890616828, 0.19215791811790536, 0.12392943512674891, 0.014287996124031047, 0.022920986540854, 0.30070038885646555, 0.1812967983818537, 0.026463571049581677, 0.18279339789493185, 0.03260588414999106, 0.027683338899508168, 0.17303313267359122, 0.08791207424035712, 0.08658996111365728, 0.07873325142651133, 0.10157009905710761, 0.10157009905710761, 0.10157009905710761, 0.10157009905710761, 0.03615192640280959, 0.03615192640280959, 0.03615192640280959, 0.03615192640280959, 0.02307888560629436, 0.13601404601435768, 0.16633898790934162, 0.1548783904787717, 0.19621956862928894, 0.01981551050443146, 0.10942417318041522, 0.09645388449829888, 0.08924341068915978, 0.12937189557775028, 0.14710672902900954, 0.08534573394866224, 0.12937189557775028, 0.3220995150829252, 0, 0.07396776111686994, 0.08994274809173664, 0.0984379593879313, 0.11934134097161156, 0.09311678731811077, 0.16716069905686906, 0.08600714069266789, 0.03652500847152256, 0.09501931475228054, 0.02316202613872775, 0.059165556354240444, 0.07610308435270742, 0.03461764530954728, 0.10825186053134357, 0.07067061219927347, 0.10993662755858848, 0.054844620364014655, 0.2168607330108371, 0.07448068844023324, 0.13658344850958248, 0.20108983452232512, 0.036624461281055905, 0.08515312578835557, 0.057040546639432255, 0.06783705390111004, 0.040693891109394684, 0.06948783444102793, 0.042083269422181664, 0.06484004209777708, 0.038846784449946034, 0.07273496341478465, 0.044243620129776146, 0.06594175545174732, 0.03941620247922515, 0.06225301672705953, 0.03696510720928218, 0.06230038551955781, 0.03715703804933709, 0.061865528041674264, 0.037075884948742165, 0.06162899364114556, 0.037006267870841575, 0.06005192663584576, 0.03597827971292906, 0.060111697178794554, 0.036027526261683346, 0.06432160188323575, 0.03872177019726963, 0.06055671416667136, 0.036225083753549554, 0.057044632487304334, 0.03409008270677553, 0.05849589053138035, 0.035046321883965594, 5962461314025246e-19, 0.004710425191463882, 0.07109870347511509, 0.10788777085605424, 0.21218291182569046, 0.11220503612237452, 0.08763970843804282, 0.046368262945238534, 0.104118623654896, 0.1382369058567402, 0.14197347224963977, 0.11365498337557213, 0.1326591498703458, 0.12370648055539823, 0.0917740446085385, 0.05192448089883971, 0.023049836911790883, 0.10152376465580151, 0.10703695524739266, 0.18191248486705414, 0.06836076365794853, 0.12443234303238986, 0.1305481224953578, 0.11668413438055499, 0.12651076265539657, 0.23943152416571273, 0.1221884181513481, 0.26450644396323253, 0.21582972046788707, 0.08033390150967255, 0.07243891384547911, 0.08780897622349967, 0.1226003312087815, 0.12442323533995366, 0.020624987358168326, 0.11141801684575767, 0.12442323533995366, 0.11141801684575767, 0.08196899897973173, 0.10236871413731127, 0.09763541006300604, 0.0912446515962101, 0.09327929542359792, 0.09893079004867095, 0.09327929542359792, 0.09893079004867095, 0.22860594835299455, 0.11223781214211091, 0.06394166598250246, 0.08746412288595598, 0.1264258471939831, 0.1741377609818838, 0.15760017671416718, 0.2136231250898446, 0.1941140525348937, 0.11907538100868639, 0.1782414476602865, 0.2452976031279456, 0.23816327264373433, 0.091271394606728, 0.16595372880733059, 0.16591336230583775, 0.20479902788949778, 0.10126517467905054, 0.06280944705923378, 0.06295327338342524, 0.0252066262887678, 0.21948530650905426, 0.15367034761588605, 0.09173223984808299, 0.16107262611074627, 0.15781863873992794, 0.12703893261938748, 0.0014807754758479825, 0.17722872414817256, 0.08018983715674931, 0.07357049402482659, 0.11431808485734984, 0.16098373559694534, 0.19607678816699076, 0.15877108863148345, 0.15816510531641764, 0.15662797652707905, 0.3183731265938944, 0.2652448695270172, 0.2508754199085344, 0.20779120428707526, 0.2666821091096821, 0.23115607796626128, 0.11545868824997677, 0.1565860138349966, 0.17114075627483305, 0.19930231756736488, 0.1570677511079885, 0.06211224333927667, 0.25164825612415803, 0.25084162681922567, 0.2107997298974852, 0.05873070287147857, 45012853941301153e-24, 0.06664190271699284, 0.030274559774292307, 0.028939356602396382, 0.1755678406807199, 0.04561558053667506, 0.10340162845316529, 0.14798729070329408, 0.05216036308894562, 0.02119255530966616, 0.05828386152820407, 0.07683605607113864, 0.08229907515031791, 0.12755254550747866, 0.05046924487364511, 0.1334141105527802, 0.08227210095367132, 0.08508885178747537, 0.14643667403365776, 0.16967712365223925, 0.11203154257990866, 0.047609079683951, 0.16715753887520157, 0.09052192988831984, 0.0463433712455661, 0.05641286779626894, 0.07949798073844322, 0.1097427683335295, 0.19297143763259414, 0.08397598504149807, 0.11931733273184554, 0.10357903407730208, 0.10021720559584157, 0.10193585419284582, 0.13063536901969275, 0.05183054238634823, 0.10607490122650728, 0.10716460961352982, 0.12210134173407705, 0.048988571246337556, 0.08222325379892764, 0.06131136587762617, 0.1605637272549175, 0.11215465496253837, 0.08083059175225711, 0.11462697253198079, 0.09664526976845085, 0.09961214672041104, 0.13588802712769543, 0.056746034524840616, 0.05414481976842271, 0.14520476268361823, 0.08196100624147752, 0.09116726894027519, 0.1607762060186952, 0.09732657097191948, 0.1059467420364335, 0.05386763405752256, 0.13087670807840926, 0.04102698089096944, 0.11844111708509178, 0.0449266654132541, 0.029105155169366063, 0.01789807746676442, 0.05594584905281334, 0.031913963245428174, 0.025363556339461267, 0.033940870173773875, 0.19687031227271476, 0.04150045193858076, 0.04062665521436987, 0.3220995150829252, 0.13064662834377366, 0.048985620386922994, 0.08480990231703596, 0.08147710619062364, 0.0517649397939481, 0.03859802596681754, 0.03860779631079541, 0.04949059685459519, 0.2077993387632643, 0.11482426124238092, 0.1822467685607095, 0.11049065947387512, 0.07737288628234947, 0.07333186106049253, 0.07233112944112344, 0.04584326426433231, 0.08455718975900725, 0.036716316864731716, 0.11159226773458762, 0.10367398110134515, 0.17502533418232685, 0.155121342068159, 0.18414412540200623, 0.1278419123495, 0.07708138341646377, 0.0771751260586647, 0.05762198153836089, 0.2573906625034251, 0.02688942048397211, 0.2083460042407846, 0.1496317404060694, 0.07436874253904856, 0.055504832566273234, 0.17531191748071948, 0.05267503807504229, 0.11935771861853327, 0.04547094460584326, 0.25335946791001085, 0.04672133875119854, 0.050804258830098155, 0.03823321592164716, 0.04845078384583505, 0.10093376327618167, 0.2731026018191752, 0.03634298193565715, 0.14325015209114236, 0.04504220895977336, 0.06504799434035946, 0.15977406255652404, 0.045206616343294065, 0.09867581950180504, 0.020091013334456884, 0.04089013291407872, 0.1337701087885624, 0.050993880518587775, 0.056977846242780655, 0.05941685818547894, 0.12689140198759882, 0.12051924520218141, 0.11114131116147687, 0.04435605202944127, 0.0986438976361108, 0.08601097766480556, 0.05110718763056471, 0.04407825110142035, 0.11087785309210811, 0.03967259297456581, 0.02364794900641708, 0.08571341241645816, 0.06851893901434397, 0.24504104303138752, 0.02957156831943044, 0.06611769787171293, 0.011095846697382618, 0.19844431108475966, 0.08858089796616453, 0.0640440556733903, 0.07847380226783347, 0.19738427768090114, 0.07618414582392294, 0.08281209574260721, 0.06618079140858417, 0.042260754342299485, 0.03467606464961799, 0.06409920863103906, 0.05700881971507926, 0.13382952959343364, 0.08625881512701335, 0.200685590657204, 0.15960758997012037, 0.1455707877042762, 0.11097396912737766, 0.019634338660309263, 0.05501975718839022, 0.032131210949702935, 0.05393825971381475, 0.07246252511925456, 0.07210377424158615, 0.016181174594414878, 0.0456338310978729, 0.05723406923271219, 0.14846005017330283, 0.14316205432231544, 0.13744381292078134, 0.13889399241529674, 0.1308746178531488, 0.1318976267384648, 0.1086178863438405, 0.11419876035168536, 0.16558855542731493, 0.15137448937414974, 0.13194143885814683, 0.006726715683629697, 0.0013626913219757168, 0.005749970283907343, 0.11695444252404191, 0.05719959368141224, 0.050340399757464224, 0.02665710096884436, 0.06915679900013957, 0.06443497444467333, 0.06263535291587378, 0.08816422184417694, 0.2416975041456908, 0.08098831857935898, 0.06598369706420411, 0.05727306823869839, 0.045842003466365966, 0.08959609362796257, 0.04431560161774376, 0.0062629372184632714, 0.026546847665869722, 0.004339502871813566, 0.052607804186472734, 7300048299977713e-23, 0.06360458416614531, 0.15408248205885125, 0.06799541890115893, 0.10761018951729483, 0.06044365367334067, 0.08886435469646962, 0.029519431900084415, 0.03482097914988295, 0.07400115968322622, 0.08401124710304152, 0.08736884380231309, 0.06445892572879625, 0.29578352259280527, 0.10761018951729483, 0.1407233948427456, 0.05020946539703504, 0.09596359472208285, 0.09821029689812408, 0.09129974412246186, 0.046953391952285435, 0.07476969598506365, 0.06914197500415369, 0.04152652066954137, 0.09058500659564116, 0.08673781584142616, 0.06897422350895237, 0.12373719163755464, 0.09345920713928126, 0.07906153866658305, 0.13171484445208673, 0.07178321762893658, 0.058677013261367934, 0.16313465638766217, 0.05166085869774972, 0.08892009521900607, 0.05680779608766531, 0.14269057396931625, 0.08222688774890947, 0.061844239900656496, 0.1635853446292338, 0.06563802773631502, 0.10767411725528495, 0.13359264430541468, 0.08918654142079044, 0.09388945152932257, 0.28577416741298606, 0.08876409905974282, 0.031951746824089466, 0.25010850901523907, 0.07234430772104876, 0.19646213413669739, 0.2048849611010644, 0.15442573124322523, 0.24620218133414576, 0.22996368410321713, 0.1024434047540308, 0.1166576025787695, 0.11524714417266804, 0.23651832480777935, 0.09942106256543619, 0.09793027106753673, 0.07863092438727864, 0.10543992601650835, 0.12464452556630608, 0.093296739377737, 0.15158314505618978, 0.07279221046977849, 0.18647544077372663, 0.10636171320804536, 0.1187234326168027, 0.07303260604404845, 0.07606697943327591, 0.19638132080021853, 0.11655556987976658, 0.22490920790732485, 0.09236700868615888, 0.09559814251120168, 0.010533666692606322, 0.06155461962905791, 0.20387766616631003, 0.022774487327752196, 0.11810051214381992, 0.08098100829177977, 0.08207495877954715, 0.07176677527249756, 0.09783248406361529, 0.1940868338812014, 0.08438006970951067, 0.06078450645528593, 0.12424920093025153, 0.14521514506197777, 0.08271906983827958, 0.21883831534659434, 0.04817696583980642, 0.03281681815184248, 0.11152027511307024, 0.07348935689154047, 0.21202574540296257, 0.12763434607999774, 0.1945873818562697, 0.09301498009659447, 0.046355020310214066, 0.16476119902304334, 0.07347274106492123, 0.06595810431676026, 0.18954313508499201, 0.05485046519507205, 0.23326158807140163, 0.157127472433263, 0.18483085799392657, 0.02336308671956896, 0.13323188935445848, 0.14962913558133117, 0.11259989036514507, 0.10710620328542843, 0.1817741822875359, 0.11364913521253589, 0, 0.1556714662516221, 0.11835886258584384, 0.1625812115742484, 0.12033328713761758, 0.09956563948974674, 0.1606129225521655, 0.07769014251614631, 0.09149626979516097, 0.09873551131454156, 0.11657664947239975, 0.10144223846279836, 0.06439005729310317, 0.19804890220481342, 0.16218208646097784, 0.15198087238503888, 0.11760728396952087, 0.1176116391098984, 0.11619434645117536, 0.11867597167261182, 0.10764697888607686, 0.10825558228906812, 0.12402186261089981, 0.1161049512704901, 0.12469794849013145, 0.1503732986227118, 0.13735345905591523, 0.11597006377112856, 0.13040097642666015, 0.14703119113411553, 0.10732250328644369, 0.015176524176497843, 0.06097490947773412, 0.1392966292927539, 0.1173605103591824, 0.08840216061161354, 0.049746356205901524, 0.09816659085374102, 0.10769097921416515, 0.1920181149652363, 0.07845048401864681, 0.13835632072205717, 0.11268740766417251, 0.10312878164182614, 0.08844404963544084, 0.06845469704191742, 0.13237399886167675, 0.051193284138207396, 0.06234709077174185, 0.12476075660097766, 0.10794739923156285, 0.1761418642326915, 0.14445834327987905, 0.056071061525457426, 0.10444150089422195, 0, 0, 0.1829202474143687, 0.10272576609453073, 0.1716705695347793, 0.18884109721519163, 0.10300019900678925, 0.1864611775250194, 0.07796949086516108, 0.2318299827244704, 0.09318560140083476, 0.21407503429374097, 0.17315421231582948, 0.12309883084039328, 0.1332650387610126, 0.16627833885519555, 0.045400184728224754, 0.13255807795745994, 0.18880130846527268, 0.09982347325201252, 0.18468196344873658, 0.20481175857662143, 0.17831883832965192, 0.10389792648203362, 0.13660376738343685, 0.18704913968209025, 0.06467868848560662, 0.20645124647919677, 0.08818748829930936, 0.12845317285625305, 0.12780811218356297, 0.13352680568754996, 0.11364913521253589, 0.07123577539875942, 0.15894826045851507, 0.16753952685787135, 0.1858128951299403, 0.051423124991030036, 0.06824781263993114, 0.10493332253653863, 0.043668847673155264, 0.08649727770294346, 0.08584408524540497, 0.07623384063081126, 0.11576788040964421, 0.06853193278587998, 0.10937031313873993, 0.12425975035273717, 0.08948163902041457, 0.11203730582313126, 0.0642391796285105, 0.18303312788701412, 0.0698016914732925, 0.05498643356129793, 0.0782972585553276, 0.07545044482277699, 0.17854098249668818, 0.10862463416363122, 0.16514046767049884, 0.07078994315137882, 0.012641164925037194, 0.19243786871245164, 0.09830561740221792, 0.16319108722943945, 0.2085230486067784, 0.10270988907603155, 0.11482939879564401, 0.15158314505618978, 0.030589147449807435, 0.08045745162631264, 0.22853808940101647, 0.09554409945792958, 0.0287422881326242, 0.018486019736803607, 0.09695167191973457, 0.05942526298468289, 0.10483631393684999, 0.03577292503969404, 0.0728651606267262, 0.2118862624989835, 0.09174235299734133, 0.05168260300938092, 0.09000353055502973, 0.14141553679677388, 0.1651443387575348, 0.13003009108860142, 0.19963297956787485, 0.04054482143512551, 0.05772906186260515, 0.15076880229036715, 0.1863534867836334, 0.09911743480190995, 0, 0.05904940399652477, 0.2364133124636605, 0.15452237162804128, 0.1347632752938961, 0.08474872267258467, 0.1655227642180511, 0.28345728517409907, 0.07146167779805959, 0.14993374386491085, 0.09626979415022127, 0.20715338950321355, 0.1059464883698715, 0.09935260707875428, 0.09503564053341874, 0.08902320576523443, 0.09142202639537518, 0.0962718478650872, 0.08506686788602587, 0.09120922844120859, 0.0750207388940872, 0.08749950285504123, 0.08180500461303865, 0.09092058427021338, 0.09505464494836853, 0.05542533829510851, 0.06638910908883405, 0.09986718393235443, 0.042908563239891874, 0.10851475023953308, 0.05894215540692894, 0.14993374386491085, 0.10231342090743367, 0.08204369018863979, 0.08682047660715482, 0.05222994039275985, 0.016240106692908783, 0.028594536012828815, 0.024921162386182073, 0.08910834204023975, 0.115476646652061, 0.11989566094507867, 0.0286873069065376, 0.16892501759583997, 0.04089184142142007, 0.10814912887195, 0.28099772927573224, 0.18106573957891367, 0.07066565697484653, 0.11537320487913208, 0.06827417900017545, 0.11438553634366079, 0.08536021335664397, 0.11688532908360867, 0.050453824818109706, 0.19564247150805275, 0.04027230130500737, 0.03740911286628398, 0.15798038735394915, 0.11056860351315274, 0.13087670807840926, 0.021371262445267616, 0.0920852407030495, 0.13812890674359357, 0.20928844818109266, 0.08764117648764382, 0.1593400734375517, 0.11485584607042156, 0.12026880480743159, 0.049432234177060747, 0.02118872623967398, 0.10840603883984555, 0.22473904702945288, 0.07642144884393919, 0.15865708758251143, 0.12586237014862378, 0.1978251083715622, 0.10809465059366878, 0.033672852651997424, 0.08058819276318063, 0.0664828973640171, 0.09694669125132938, 0.10157009905710761, 0.08136379577188521, 0.08596491993239687, 0.24257310908642918, 0.06729791999674707, 0.09519670931551699, 0.1338532391107374, 0.09788659292350219, 0.06763016952649711, 0.09694669125132938, 0.13569776163658867, 0.1382446905381891, 0.13087670807840926, 0.1338532391107374, 0.22902023933113635, 0.08857621854583986, 0.14696131196675172, 0.14179060581612193, 0.19393091899056672, 0.04685732895918658, 0.09013518033748062, 0.042863234758892636, 0.11913742171473929, 0.07543200250808003, 0.2212654827129682, 0.08297005368870106, 0.09845118520563673, 0.05358557370083516, 0.13596563207165424, 0.08402809667946036, 0.10636096384932975, 0.07644900481015776, 0.03456238279787681, 0.05965362075927777, 0.05727644791596483, 0.05719959368141224, 0.06344091479174035, 0.05719959368141224, 0.051555582129707574, 0.06564207083070576, 0.08391997132376522, 0.02689626252626526, 0.025902791875905044, 0.06564207083070576, 0.05931766576126906, 0.08391997132376522, 0.053597187576210424, 0.020240471145265747, 0.01958584183379184, 0.10950930523426462, 0.05569387779411568, 0.1641234518563801, 0.12354916922540214, 0.14748415976134177, 0.13276143787133263, 0.06733609173415707, 0.06587517355008518, 0.09957921465477199, 0.14076211253338194, 0.14207754012477006, 0.12891148893825088, 0.12088573304520592, 0.08201195051557086, 0.07558582423525681, 0.1243594817137352, 0.05376756975446413, 0.08835433266547, 0.014346958196436676, 0.009161287794584283, 0.11274891626245505, 0.05923879047930545, 0.049210167775284884, 0.06050346560939017, 0.087051092988398, 0.12681233177025045, 0.1796266536827545, 0.051572431811854655, 0.12110852562897352, 0, 0, 0, 13431725187092979e-24, 0.34952964305795026, 833000234328132e-23, 5268356063861754e-24, 11780402288468106e-24, 3725290298461914e-24, 833000234328132e-23, 1666000468656264e-23, 21073424255447017e-24, 0, 0, 22351741790771484e-24, 0.21961441180925867, 0, 0, 247107803102985e-22, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.22527234771130542, 0, 0, 0, 0.1673626627375308, 0, 0, 0, 0, 0, 0, 0, 0.23124489811411048, 0, 7450580596923828e-24, 0, 0, 0, 12904784139758924e-24, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 2356080457693621e-23, 0, 37990655851310376e-24, 0.4089540489390379, 29802322387695312e-24, 3332000937312528e-23, 21073424255447017e-24, 3161013638317052e-23, 5053229617420784e-23, 21073424255447017e-24, 3332000937312528e-23, 0, 0, 0, 0.197046711333257, 0.2077647856174129, 0.19009438875606113, 0.4089540489390379, 0.4089540489390379, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1672743952120127, 0, 0, 0, 21073424255447017e-24, 0, 29802322387695312e-24, 10536712127723509e-24, 0, 0, 25809568279517847e-24, 0, 0, 3650024149988857e-23, 3650024149988857e-23, 0.059034557363619226, 14901161193847656e-24, 51619136559035694e-24, 10536712127723509e-24, 0, 0, 21073424255447017e-24, 0.12991382944535154, 0.16958271200584835, 0.19215546908806122, 0.2829559351195764, 0.24089737743568548, 0.2026391707528617, 0.2713110300767939, 0.3029164189337865, 0.26774926979260905, 0.3220995150829252, 0.26884208297071854, 0.27453583650157587, 0.311562141160932, 0.2660100791905566, 0.27838578765133437, 0.26782513819305065, 0.27430235764517025, 0.08616581164582038, 0.11418059085182966, 0.08713568123188314, 0.139214522859141, 0.08271393398331131, 0.326085950365401, 0.08337864988818998, 0.02757859889946507, 0.008033716616753292, 0.04307188591929581, 0.032606589364114674, 0.2711735623054311, 0.2824547220393142, 0.29904727639381035, 0.21299963583829176, 0.2683619643578072, 0.16079592274854562, 0.27994321159196855, 0.27681070431583693, 0.003056626349700188, 0.15469165066489257, 0.02643741289189736, 0.1354839749525985, 0.02643741289189736, 0.1505422897082402, 0.15273183869791157, 0.04176714386008091, 0.1386340184636664, 0.04954012155655913, 0.13889645442123671, 0.19643869669756955, 0.04631012843251052, 0.21443790999964168, 0.0953532683113753, 0.143206793860508, 0.05088526196289854, 0.16541689320420258, 0.1832612635365202, 0.23290027030719573, 0.06669425758745637, 0.18123109559113953, 0.2076172173429425, 0.14749061601168628, 0.06860660866692403, 0.275096877601363, 0.11584894028475161, 0.13075137000942302, 0.12948576833287856, 0.05669022187057741, 0.02291142853644802, 0.16606570290645992, 0.08370788407044895, 0.2012074934559463, 0.08409276555650416, 0.07599376001915105, 0.24230897363691925, 0.052764978958472424, 0.055731943919793685, 0.09419601710669313, 0.17074276052693946, 0.02068621541383887, 0.2053193089649957, 0.07385204548964822, 0.03822775480491551, 0.03842045227780854, 0.026165850632869248, 0.054173768705504624, 0.3220995150829252, 0.3220995150829252, 0.17304485049038684, 0.14499345334839517, 0.16626814537679815, 0.1576448735175062, 0.14875036290492544, 0.11114131116147687, 0.11084741587059191, 0.030495344061413143, 0.13475079630886577, 0.05801662935391615, 0.0746124663206578, 0.061998545486961244, 0.07877416871851466, 0.11861465666527266, 0.10679553517410079, 0.16753632812639782, 0.08113821787757289, 0.029488081074092586, 0.07667999850430628, 0.06359025277831709, 0.026309963629814526, 0.016776802361917025, 0.07485941655910226, 0.39592846108782515, 0.2703137130082468, 0.1142633309684745, 0.17128870424257295, 0.11402093975936527, 0.20107314594243397, 0.12836555285441215, 0.049141878514824135, 0.12382312041620253, 0.10094648280964681, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.23541710873637078, 0.10849763312619819, 0.06096812507608841, 0.051109044539822505, 0.08338985665092383, 0.0776292569645245, 0.07128044212184258, 0.1153324943991888, 0.049428424223611454, 3725290298461914e-24, 0.029050092906332262, 0.09834640420546449, 0.15999040853172514, 0.03971986759385734, 0.20958576954202326, 0.008681307876430497, 0.032898030119562584, 0.24730277093650485, 0.012599416595904472, 0.08672557789700962, 0.10269674581328442, 0.061541594902137675, 0.022135608743724222, 0.04088206915113777, 0.2175057923500142, 0.12317549153255337, 0.09693010697690725, 0.0452489015978724, 0.013301268999841099, 0.11829743180545889, 0.05797458694989876, 0.06472018288790217, 0.1576631591445011, 0.02689539312460948, 0.16133463136572052, 0.002412636777406135, 0.04396622243393361, 0.009652199225076265, 0.05210980358203297, 0.023392326473882043, 0.17219966537678802, 0.056756764710006354, 0.047168916380199905, 0.1198540306960522, 0.061762213214435605, 0.16025795869835852, 0.004690399885283217, 0.004690399885283217, 0.045754794249427036, 0.22484508276046172, 0.22797406553787808, 0.16776499984757148, 0.0011765746445529714, 0.03568204759335855, 0.12006633537203287, 0.06010365110506111, 0.0786866719175993, 0.02752285479973677, 0.13177715164623918, 0.08686830544075279, 0.1612890905931667, 0.05661919919126089, 0.08751576709055206, 0.07160763284237494, 0.045900486229921794, 0.0925279798127925, 0.040367550893131016, 0.04009711328949729, 0.08540531044467069, 0.059877935126273756, 0.1059938048376028, 0.07508342940973337, 0.05150541475782384, 0.06463403586471712, 0.09611846706944305, 0.2258934343412817, 0.165514617009697, 0.12272164145803229, 0.24522300144004133, 0.19560921706449694, 0.09529879359621783, 0.1274888387471529, 0.2113461389776425, 0.20260065546067857, 0.07324462920348464, 0.13968608350284695, 0.09016963644011798, 0.1980807967816357, 0.14680654863348205, 0.013371833752825215, 0.013371833752825215, 0.07675904250921271, 0.12299236655414517, 0.10964994408532633, 0.0789836341717042, 0.12540945790646124, 0.05401658810751669, 0.11331509786506985, 0.11420680666740556, 0.12412977175589916, 0.09828754557840942, 0.10877318615774434, 0.07362286093190723, 0.07096123044000106, 0.10983974166459301, 0.09552705423407573, 0.19083139169805713, 0.10632458069592278, 0.2215567207120581, 0.22667318106639747, 0.11318307944637049, 0.1379901748140059, 0.15349254938578413, 0.06761821368861531, 0.1310010124809519, 0.20759091578431005, 0.0771379925136715, 0.0720683733842951, 0.11277801833821746, 0.16805608426040877, 0.17540334470483399, 0.22450338163938466, 0.11671616950929022, 0.07781422237672733, 0.15332401746837543, 0.10066268811079977, 0.08371746753855017, 0.13143775571912053, 0.06851893901434397, 0.07673094387982922, 0.07411437359667877, 0.05682557189107195, 0.09052783280495384, 0.07898379564577603, 0.10534266966968524, 0.09999391503166716, 0.10945749542406909, 0.08252241210326657, 0.06164797116562504, 0.10535027066708338, 0.08502176542764728, 0.08060674252751021, 0.05968838683978552, 0.05263226911109623, 0.10788715193703739, 0.082479677723108, 0.12124945978907146, 0.07523811765481107, 0.13066767543524271, 0.08181112143346982, 0.11948070909225673, 0.060911387955145314, 0.1250715461345057, 0.04845833223993246, 0.09531299482336635, 0.0773689083554623, 0.11415573231008298, 0.11353381019197771, 0.07964290179332727, 0.1574862613309354, 0.12741006389641815, 0.1029174067306709, 0.10529299785145568, 0.1602237579717331, 0.0572060863779688, 0.08259225625029373, 0.09058442754975878, 0.10821943102514982, 0.07374317454434703, 0.14122479559034637, 0.11386525105775412, 0.06065767950092847, 0.12145147547057046, 0.07068796231760606, 0.07732617024526091, 0.04642470659398553, 0.04640849345487426, 0.08072803359873726, 0.0740593834594926, 0.09162896165629039, 0.10527768730487343, 0.07104467783070903, 0.07160387139150372, 0.09599310639676618, 0.08200623428633393, 0.07394648810179077, 0.10049936872001845, 0.09857604415079803, 0.08548285208200679, 0.03502361263496084, 0.10717213964016377, 0.07971149058911975, 0.13825900831783838, 0.07942464955712786, 0.09321528931656434, 0.06961571926811813, 0.09318192107909146, 0.10915592194119901, 0.09249181639524505, 0.10720626678730154, 0.01523742559019496, 0.055077865854802004, 0.06282636512141772, 0.09158073685701601, 0.07852563847562571, 0.08258528729449015, 0.128943992077922, 0.055073555013515345, 0.052116492699756746, 0.18343537726830308, 0.062034569030497075, 0.10262247503370568, 0.10863352493621105, 0.040807300122176475, 0.07109743264934165, 0.05343778016717272, 0.021492437305297117, 0.03888405884630708, 0.17315408379800806, 0.151601423799404, 0.1162692766312659, 0.08029839772500481, 0.10460960648858411, 0.07253294187304547, 0.04067050589922123, 0.08008065836381581, 0.13222097841051056, 0.09017509778388759, 0.07937766194874235, 0.15925359387155477, 0.08249219947589875, 0.1085452258271268, 0.13321572617752042, 0.051163297675607324, 0.09866579063857814, 0.01614474772378437, 0.04107930119988568, 0.019801366792054628, 0.0617238965417489, 0.07559172327972723, 0.1125839941373015, 0.07685294154069926, 0.1386418459712629, 0.03501605741684438, 0.05628652560648498, 0.03398408777553529, 0.048424938153879916, 0.044469823330508085, 0.08752150263554948, 0.0899342995083273, 0.04469754054652976, 0.18326473690331274, 0.17591314494508573, 0.17430297241102205, 0.17730605574523176, 0.17336865830292253, 0.17520773302044199, 0.17627920461890106, 0.16669341086686998, 0.16982715953278663, 0.16289341449216765, 0.17303142897447035, 0.17450173203741223, 0.08499490011499233, 0.08958586480518262, 0.0774170393999289, 0.16724846604551757, 0.1632016710815988, 0.10190746392805827, 0.09586767445268106, 0.07262637542429645, 0.10805470276469178, 0.04905677101078843, 0.09271648023426936, 0.05174064684398182, 0.0744577025994705, 0.14869214125993152, 0.14996106648332935, 0.19660008217717762, 0.199822299201963, 0.13014182117428338, 0.07814480968695077, 0.0612596063756023, 0.08933633067580604, 0.07469595977756274, 0.0837705227392378, 0.15814973529427043, 0.173780595191099, 0.11368784993770664, 0.09441490882152916, 0.040773333002327404, 0.06438655831947572, 0.1091520209017083, 0.050627272391192135, 0.0845905064759727, 0.06844717333891034, 0.08591243989564637, 0.1315806910402646, 0.051116054616777866, 0.163237554096151, 0.12869029241189245, 0.10119188184881772, 0.09668817897464313, 0.10284147682196187, 0.03644306682613979, 0.036203456272010257, 0.03978524633634116, 0.11038689905207662, 0.09258516190762696, 0.08421332948300786, 0.09176814013097272, 0.04330810105136155, 0.16891093978104255, 0.0956525848287028, 0.0617728342898753, 0.08784206450296238, 0.046845072291713724, 0.07174092751326541, 0.11751065869125986, 0.16228406348504032, 0.13883335171669783, 0.16046944551453302, 0.12994446863886203, 0.2191050869073664, 0.16643686617811473, 0.18583478162781356, 0.0527057218520438, 0.08777134575455267, 0.02520249576854926, 0.028352017424285877, 0.035744959713760176, 0.04123238688613928, 0.016197581181029392, 0.01830731179473622, 0.028658433750752114, 0.031857018171228824, 0.022161637659245587, 0.024769180471459845, 0.036657945241358056, 0.04156177570103535, 0.01390615079564637, 0.015815694835902838, 0.12114637339998488, 0.10654195581881452, 0.10954336551372974, 0.16632260963107476, 0.17631617251560852, 0.13610210198214856, 0.14012963684009808, 0.0887991749255162, 0.09313530316862775, 0.14405338935144782, 0.10495546497818933, 0.14749018147844994, 0.1130654191205496, 0.11816674131622022, 0.1814977750818666, 0.06832587452318038, 0.023109604257808464, 0.11217928265876935, 0.08264040919215893, 0.09289491009734642, 0.03330850410422473, 0.14307974960458458, 0.10910338462408715, 0.05068870041216047, 0.09162928630160225, 0.09409143083842827, 0.10046592597061277, 0.08116156648573486, 0.08909189704650182, 0.09611661124151505, 0.08271854519771442, 0.08348852365170968, 0.0868721559312209, 0.10595503236388737, 0.11980107261048557, 0.0811058833128768, 0.09483571585154504, 0.11209131493835553, 0.08212621631510719, 0.08319782577468157, 0.09358401806627584, 0.03174498172430132, 0.04893984897788529, 0.08620366757097643, 0.07205439347427504, 0.1061500178668371, 0.12238675350193169, 0.08013156809459315, 0.09486207280166967, 0.11599024231844697, 0.08246563244943977, 0.08403358583665342, 0.0940087596004382, 0.05840349259570249, 0.05263712069323749, 0.04169121857415615, 0.07574324155353501, 0.045720477415876336, 0.026641421538788502, 0.13057601160135407, 0.03040905556215558, 0.09736504511729621, 0.04581528868353028, 0.14591774746423586, 0.10396530724645087, 0.1839407420435757, 0.22204254070197632, 0.15588022756853284, 0.17169276661751606, 0.1709914367071033, 0.04608691231746172, 0.07399880559781676, 0.07372260643170242, 0.12356978743436098, 0.1966588846354579, 0.10546285577335208, 0.10298806822915531, 0.08846955468336282, 0.07144949643903288, 0.053239143932044555, 0.03778225848311897, 0.02194327880329487, 0.09053007648085197, 0.08618574264372757, 0.087868437317817, 0.07536448441475851, 0.09395055155143325, 0.09245844413767433, 0.11928133307063912, 0.12364619378836658, 0.16132336149696996, 0.0775234323957907, 0.2076542685855549, 0.060319629849788864, 0.2248191133446671, 0.29093812962991944, 0.2834141350690505, 0.3671577923015678, 0.16040311957037412, 0.16913003226222534, 0.22428444085925542, 0.20340699413286575, 0.16844477096105656, 0.13556099339978234, 0.14046871785693768, 0.15845074877062562, 0.14526230954597463, 0.3007165397945321, 0.13582675566399147, 0.25755191423689944, 0.15049804165853753, 0.17655751698691718, 0.16946255256487025, 0.22634609528727415, 0.0878477743048232, 0.10770259679310472, 0.12570311209092552, 0.16622392605808786, 0.3380643535995597, 0.0924405300652898, 0.25106852404914476, 0.16049340845487334, 0.174568798088063, 0.1880311065727807, 0.3043914712794966, 0.031230654602098954, 0.06353822988126295, 0.10611288761554288, 0.1461789590952428, 0.29439353819552516, 0.04484022098782775, 0.23954826602419171, 0.13741500870804513, 0.14350963127156008, 0.17558916204347005, 0.2948209634756088, 0.19532576217291725, 0.018818296871816246, 0.01938237665768337, 0.03682464054016459, 0.10396985037310039, 0.1351771585451551, 0.13146017442141553, 0.12890400958699721, 0.12248134553362224, 0.1512382889739286, 0.1492959668045962, 0.30278149663795384, 0.1283073173502511, 0.18116579546748662, 0.0933610806014635, 0.0817117807324679, 0.09030938314491689, 0.0541559021297962, 0.026179559893387595, 0.07542773185795801, 0.31130176346566696, 0.09847305004031223, 0.07542773185795801, 0.07733546785049501, 0.10856970724613914, 0.026179559893387595, 0.07733546785049501, 0.08317769216154103, 0.31130176346566696, 0.08317769216154103, 0.28988117172665423, 0.07089366029856126, 0.22362570996754683, 0.1600888597823951, 0.06923915843547802, 0.1629408175717779, 0.06271586356361991, 0.12603685646847182, 0.023833758653972182, 0.01973522991617916, 0.05778447178114863, 0.03066110408099324, 0.094600345370216, 0.06354702824261331, 0.12577081264243345, 0.10098431415752863, 0.014676267677819179, 0.0518059562625787, 0.05457013958607222, 0.13595775573750363, 0.07635120777405986, 0.09330225067695087, 0.09508230522984855, 0.06253613861166618, 0.06273149570639654, 0.11266744413086167, 0.11436248179870351, 0.11362982623296972, 0.17293429048509518, 0.15611644699289143, 0.10173043483885358, 0.03128426916706862, 0.24735676419873037, 0.2613858281154351, 0.22125035086249376, 0.23781243234570537, 0.23483133374683315, 0.23983055278559934, 0.06311967784330172, 0.11118543217596945, 0.16685115490931798, 0.04023791870806192, 0.09947740356853904, 0.08233158986689176, 0.1130157099864712, 0.08647768178695872, 0.06277871483085416, 0.06702992463737797, 0.019466598439791108, 0.0378845174513269, 0.11645265856902556, 0.12323623538051985, 0.10980770903968946, 0.01779790867613547, 0.018521252504269274, 0.0910225500848341, 0.013060633576668647, 0.020489573717299373, 0.1780315261895958, 0.016641251580665376, 0.13372085220163263, 0.21709204133455975, 0.0485970140237694, 0.16565950849799757, 0.007194260151448211, 0.007590543486591771, 0.05131594711355978, 0.030199863586879344, 0.09594026453964559, 0.03156471225390707, 0.028845889651928674, 0.10696278969047673, 0.022281033539440335, 0.10895594070288638, 0.04873903258869968, 0.04737469744321774, 0.042005145242798074, 0.02559925454080879, 0.03185929713219497, 0.05893855339455267, 0.05991665507831474, 0.11868973030424125, 0.020913346458097934, 8296615425989064e-23, 0.05547832144135865, 0.08017376886540206, 0.09530245165870434, 0.008236626478113683, 0.034121816386905666, 0.21697810542391296, 0.06225177388409503, 0.04737508296275111, 0.049120854459226065, 0.0412968489788195, 0.03459678081825859, 0.006647012024908528, 0.038224649978688956, 0.03086088412267935, 0.08978958642053331, 0.10110011974027505, 0.1155352634673633, 0.00643854626095591, 0.0052416371190005945, 0.1659974591774585, 0.006720604547395735, 0.006903267154441522, 0.12292841310424336, 0.012668235071445157, 0.010167454444136925, 0.022696770320798414, 0.14522637091291443, 0.012999201399089428, 0.04036113797859223, 0.037141732560323555, 0.00549560579103787, 0.004649074456075485, 0.17674613035564563, 0.009400524192488222, 0.014798029646447932, 0.07013749401542481, 0.13360589462298889, 0.1353188863315617, 0.02623696339255257, 0.024227452029801262, 0.05258712069813269, 0.06890309286218087, 0.008253278055819926, 0.00745422491365661, 0.06088163254672715, 0.2348902787476114, 0.23335019743144023, 0.07954636731237917, 0.06121157288737444, 0.03994018612140821, 0.03273549965916387, 0.19778393698654842, 0.196318643449646, 0.1975136519322896, 0.19474438922081383, 0.19633975675284424, 0.195396914970738, 0.1955271986609587, 0.196249546679768, 0.19960668766464007, 0.19882145334128656, 0.19860139810828198, 0.19647576640536893, 0.19608053665297226, 0.176431614744436, 0.1722827563997106, 0.1707627129291018, 0.16241048746839679, 0.16535151528795955, 0.160978188468669, 0.0560629561319319, 0.05510381223015072, 0.05992256926406851, 0.06108203128495137, 0.07554156549472192, 0.0528779412841352, 0.25628906914046645, 0.10202117461613226, 0.08767877602210972, 0.04564833432615047, 0.03830741712790309, 0.017542380761494742, 0.06996655359586687, 0.025908437948767123, 0.03686692968228712, 0.048681784178208176, 0.054206880078033405, 0.05802278308140012, 0.0660466375257875, 0.051899887705733616, 0.050595920305998104, 0.052646682002563255, 0.07902734987243897, 0.09658730272716387, 0.10026535967074991, 0.1581680137197718, 0.15586530322418654, 0.03648329065187253, 0.065010430624139, 0.05352984158513048, 0.08413544622948166, 0.06481034781215067, 0.09007462839099117, 0.06798236850895328, 0.017753675587986184, 0.06008772519845458, 0.0718969646317814, 0.12676784741391398, 0.21103688275247723, 0.13198780502770546, 0.15405891115851114, 0.09268362182798483, 0.0399676692633205, 0.045207868442718964, 0.05515701370553134, 0.05280034027281699, 0.05407379425187166, 0.054904486816381624, 0.05419605711992342, 0.05366511575406875, 0.05421974224931908, 0.053463048423103586, 0.05452367072248086, 0.053771141277103106, 0.050904354496072286, 0.05255718781709565, 0.051856424670857056, 0.05287015638273304, 0.04937343010353011, 0.0830542883132816, 0.07789295832088353, 0.07985074621638524, 0.0763739565112353, 0.07675572197870008, 0.11789965978569965, 0.06587422885109018, 0.06074060994720281, 0.17401869813655374, 0.06074060994720281, 0.17401869813655374, 0.09564397137242701, 0.08580357649733866, 0.18035805021237392, 0.10955917106417888, 0.06587422885109018, 0.06924975745968509, 0.18926384740218474, 0.06821006890570909, 0.22971143674128874, 0.17894667211144644, 0.2705251773903377, 0.06924975745968509, 0.16619164761589245, 0.2611107585026338, 0.1724801926665917, 0.21626099600900237, 0.11349766291480592, 0.22971143674128827, 0.22971143674128827, 0.13013616676067494, 0.2230568783554292, 0.1816784899762458, 0.05719959368141224, 0.06924975745968509, 0.06924975745968509, 0.06924975745968509, 0.06924975745968509, 0.06924975745968509, 0.06821006890570909, 0.06924975745968509, 0.04215171093532929, 0.10251612535251912, 0.06924975745968509, 0.03635007813440023, 0.046955222269703466, 0.04054760722965163, 0.2748939815570271, 0.09269595573665836, 0.11278203347799477, 0.046955222269703466, 0.06924975745968509, 0.06924975745968509, 0.06285339499921344, 0.05666441050095876, 0.06728997062781357, 0.06924975745968509, 0.06924975745968509, 0.06821006890570909, 0.06924975745968509, 0.19400975932962858, 0.04141410372263846, 0.22014418751962872, 0.046955222269703466, 0.0363424662819363, 0.281340790346919, 0.1639058857439165, 0.2741125866703138, 0.15606477507591182, 0.11232610939875672, 0.06924975745968509, 0.04205478843495016, 0.03940289383762838, 0.1279190639178235, 0.11694447523391516, 0.05930373851101664, 0.06924975745968509, 0.06924975745968509, 0.1243594817137352, 0.1085313306470115, 0.0806202560748663, 0.060848463013391384, 0.07347396518048342, 0.01624625725834006, 0.056804222135696344, 0.053675198532981055, 0.08934959529005602, 0.0545236025965779, 0.054505212968291576, 0.056804222135696344, 0.01487109062235256, 0.014246368675877374, 0.08642953051828724, 0.07284320608528531, 0.042258720934756785, 0.051210512200660675, 0.011070330856238271, 0.09941088672574938, 0.10802402634750134, 0.12327248177325671, 0.11186700438873341, 0.06645126448785053, 0.12187186670603059, 0.2664573115708543, 0.22455193394014186, 0.03054956218068209, 0.03997732177754778, 0.04279613392305959, 0.020457530361956862, 0.02784997008147741, 0.0118785110503377, 0.11586018108797204, 0.2346959438616621, 0.2877035703631455, 0.09714763002036601, 0.09687419368490843, 0.10562327823930448, 0.1056275164116347, 0.16638311901805694, 0.1963039310858806, 0.14614029394182204, 0.12195080724311776, 0.1557445664943438, 0.1566955716900809, 0.15994485667732086, 0.11187729123946424, 0.18525538730798558, 0.13363048724388063, 0.13173595604344954, 0.14697912061734203, 0.2381853607319522, 0.25843932309381373, 0.20571872285511403, 0.11159407161557452, 0.22294688239375796, 0.20837023659140555, 0.17883879144173084, 0.2106560413570118, 0.3011808466417887, 0.19293286117406713, 0.12755038152787396, 0.21979630152653779, 0.04704689674423785, 0.14093218564275195, 0.05708527073276204, 0.053548997485138784, 0.09096185403698753, 0.1068123453118376, 0.10428639856748383, 0.1036946542895734, 0.05282209901308989, 0.08868483073147551, 0.061668212448386835, 0.16309882776885243, 0.0866050151556272, 0.11695948009878755, 0.1371689500967962, 0.07049748656907687, 0.14836529894199127, 0.13916326314880134, 0.08095502716286647, 0.024187157822314693, 0.08299997555922609, 0.11236512200239365, 0.19602018131331048, 0.18370383809215216, 0.2276964906131713, 0.12638001468507257, 0.06778852536898906, 0.12207498601112701, 0.20012082334021786, 0.06685426162635254, 0.055628609106771275, 0.07381450213393884, 0.1693070574541167, 0.0668093266823479, 0.07431500481271937, 0.11878156114953528, 0.17782250799475546, 0.15979430421993598, 0.19076270362489417, 0.1180653110819764, 0.16147604094310897, 0.1582244305816478, 0.1596123874588369, 0.12567911923393427, 0.11680660697051706, 0.14817812252710408, 0.18379800081614353, 0.11836448610391104, 0.0714418504278463, 0.050308527239571674, 0.12224680896101665, 0.09350788326861119, 0.08054978050129216, 0.10888121081804154, 0.05529835884174264, 0.021746382293529504, 0.05685355678944254, 0.05283166418434152, 0.03255102675110634, 0.06724329085966176, 0.03687980190982726, 0.020563741738115, 0.05596314243446464, 0.05822485763157412, 0.060287670298035806, 0.05302796358899492, 0.03591117957881814, 0.09417777309352819, 0.07682743783089228, 0.12871541244057447, 0.08862795548613409, 0.0433180717963918, 0.037770530581917386, 0.02502865953029684, 0.030060092695139522, 0.02913003592013316, 0.05940839053700127, 0.024226944919007048, 0.02400986489731637, 0.09907016717854637, 0.08600179097209894, 0.043928718082142285, 0.048804880191891976, 0.04966359660943711, 0.05645413304969507, 0.09402809579766183, 0.07678188825310571, 0.10988522527437777, 0.11394956008132849, 0.09650815083550673, 0.03787720559902453, 0.029991907595130877, 0.04533542357236479, 0.04465557185009932, 0.045428196999638105, 0.065817979879058, 0.05291877891389491, 0.08146140268355548, 0.08064448874786317, 0.09790747888316335, 0.03915056786794178, 0.031586763748983296, 0.044163158031414726, 0.05097764713325039, 0.053400197173359074, 0.028706862486321576, 0.023410033604248398, 0.03083475092186895, 0.03163361105050761, 0.03940304376261677, 0.09421755685671158, 0.0769294557867805, 0.11010633282224253, 0.1141816737978406, 0.0967244686209683, 0.06478409996757553, 0.05208532901924203, 0.08007094837480083, 0.07926442244135892, 0.089756469927349, 0.012142427062108822, 0.09359679903304702, 0.07287297167943431, 0.03554163748384484, 0.03702406844045941, 0.06082996872892757, 0.047926904796591376, 0.04081952502343907, 0.01947883056972694, 0.04494625187688693, 0.28857356157409897, 0.06987864691355127, 0.2646891340236774, 0.03568052953859106, 0.09847061121700362, 0.06894606996402956, 0.1302746950556306, 0.15865708758251143, 0.15865708758251143, 0.22962258187196702, 0.04697809483931803, 0.29689921439140277, 0.053548776896265284, 0.04630788104664929, 0.1409619861255838, 0.0300936792622572, 0.03166382073446517, 0.12734319277577705, 0.12749177709393514, 0.053939765038008236, 0.0425919159664816, 0.048110008627793896, 0.179023833572402, 0.04335219874828375, 0.08834868791780183, 0.05155597926774854, 0.09117898505840497, 0.1547752586275321, 0.2690940361825805, 0.15709419748195946, 0.20509466820072153, 0.1717324653033267, 0.04501813704588168, 0.24978321021508437, 0.10361271938878211, 0.17320153805711297, 0.11707537776388155, 0.0819506257713134, 0.05943293815052227, 0.2682939484483514, 0.1504070587563976, 0.16730550820613171, 0.1530280163246688, 0.17082125321191877, 0.17082125321191877, 0.22776242354873572, 0.25093640201548034, 0.17232053229977434, 0.16778472394977395, 0.09430318100533087, 0.0985423387522588, 0.07804118841223903, 0.197833437914636, 0.08147119133917656, 0.07989246574692846, 0.21933613082327516, 0.07919955150508678, 0.1263212458241186, 0.13001020710529973, 0.047614376018839756, 0.16740960104561897, 0.09411740502193157, 0.09322560081237584, 0.17195494539241624, 0.11175435739356503, 0.01522409792866703, 0.01767534414640734, 0.01049798041068291, 0.017035715240372055, 0.013841234298866741, 0.01187226457324418, 0.013543829544182252, 0.033864829375246264, 0.020109699238510255, 0.010196070940584423, 0.02470888134765838, 0.01959901936184122, 0.013042992286636645, 0.0128177720372213, 0.01690583742393162, 0.03181947926047354, 0.012586870346577603, 0.013615732675646506, 0.012586870346577603, 0.013615732675646506, 0.07843021183001175, 0.07393049452478562, 0.07746362221077883, 0.06675757794900643, 0.06634079453057502, 0.07391389901506067, 0.07762196301742882, 0.08749197321701202, 0.16471803592890683, 0.17681997111192074, 0.06794002378279672, 0.059869768968938676, 0.06762239488192813, 0.08151091929331349, 0.04460013926626881, 0.033631474815165784, 0.06520934167218852, 0.07435258275459035, 0.08889962334486941, 0.04891054587171956, 0.03679744061898826, 0.05145303563452741, 0.040226889777173945, 0.08074781116976093, 0.07693268775719835, 0.07091031218672893, 0.06874521500013572, 0.08321019570919642, 0.058109726900572777, 0.07899422849293766, 0.08078372151394334, 0.0795403643767278, 0.10512027822570852, 0.09496304890078051, 0.057182390432160876, 0.04394218594448913, 0.08949093485504513, 0.08492185055465316, 0.07571166702385834, 0.0774382061903025, 0.09153030630435537, 0.06461278508774132, 0.08677698852813476, 0.0895678239160328, 0.08759220552951616, 0.11564545419590162, 0.10350773605130441, 0.04748066499730435, 0.05629120132414846, 0.06591628483204698, 0.08986551266419594, 0.05339908500467985, 0.08504146089143748, 0.0610353176160913, 0.06851972383741269, 0.03588966632124205, 0.047194455391542205, 0.027246409085942735, 0.0913378573777479, 0.0536887184493774, 0.06841492982178235, 0.05119152239925613, 0.03926040307107261, 0.0512818131312516, 0.03931645708801854, 0.055089006013406216, 0.0490405185171123, 0.048653425362721374, 0.05687385485063026, 0.03059858903638468, 0.0322347177792687, 0.07591982578424758, 0.0504036913471457, 0.05098490141284983, 0.051954197405580646, 0.05957143897020671, 0.07205813252179039, 0.09899737841240656, 0.05838735046112012, 0.09218552230858122, 0.06721671449589313, 0.0744846460239595, 0.03925063530439974, 0.0516964281835051, 0.02942779207016338, 0.10054988923166312, 0.05885394045258639, 0.07457820512991746, 0.056076643401761085, 0.043528403059394136, 0.05669853702082711, 0.04370947333640424, 0.06116239115746037, 0.05364279696735843, 0.05329682809880283, 0.06285191454869903, 0.03333722895130321, 0.03461889236190664, 0.08266513643538266, 0.052025315796427246, 0.056658297627505856, 0.07163464109341998, 0.06417216840339354, 0.05487785362615296, 0.0417939855295037, 0.05232987358279395, 0.07080856448604657, 0.05495934022257228, 0.08999615669126541, 0.06536316284800822, 0.0630293843743993, 0.07465088240591788, 0.02353766802688745, 0.12032806596549689, 0.08309232852850384, 0.06850398276424062, 0.051651596038198716, 0.031791691000913516, 0.04260661637646562, 0.10569992261543214, 0.07831685986496213, 0.07041600776856374, 0.06145556124114314, 0.046740869521642074, 0.058794536960496746, 0.07497237776102995, 0.0613422542092731, 0.10014366777508933, 0.07262274451272513, 0.06880877926310987, 0.08181600729891725, 0.023531327695595988, 0.13227577022003076, 0.09139655530384005, 0.07474576715485537, 0.05646487321672423, 0.0337690235811358, 0.04559034945002698, 0.11618179614907485, 0.08366728710703744, 0.20385685219501873, 0.06693654429440389, 0.06350826457106201, 0.057339047140959255, 0.10813543190958182, 0.09467140971294356, 0.09523326817628884, 0.1565218310837499, 0.08338342470554606, 0.09626036098130107, 0.08969210226433573, 0.09167617366885872, 0.22524344129239868, 0.07188323437226467, 0.06812071310556116, 0.06287294258808375, 0.11913907950571728, 0.10552378402438044, 0.10297619191188696, 0.1621355200032823, 0.09118798288610516, 0.10363430250614226, 0.09861104721417001, 0.046131983307967694, 0.044781815003287095, 0.06963894117156307, 0.045327821658187696, 0.08491061912236031, 0.05747647598172393, 0.02738538431642763, 0.09832923724096185, 0.09832923724096185, 0.09832923724096185, 0.09674335167897352, 0.10863142046964994, 0.07162836400677755, 0.11964177711568524, 0.07949799183287062, 0.08164370705015907, 0.1236085971908937, 0.10070721604627962, 0.07468966818271654, 0.1257907329545925, 0.06488192482283524, 0.06806158653778446, 0.11168883382676463, 0.1362134064559503, 0.04273703509575641, 0.15040879764302986, 0.12878817014705124, 0.16695581598240847, 0.14091632796956838, 0.0825614821149419, 0.09975225512938127, 0.14520476268361823, 0.12935471386504718, 0.04666475062519344, 0.048343090431930184, 0.04213735188785886, 0.04213735188785886, 0.1265108224084795, 0.09271936432420068, 0.08354629128591134, 0.04415792073150817, 0.05567172742389342, 0.052452526818452735, 0.0732474859355732, 0.07624328768492213, 0.0969268075157936, 0.061787488198291024, 0.051735112004170754, 0.06422198441904342, 0.03751211053031623, 0.12519787894902765, 0.17261319753345936, 0.055763272483180346, 0.07918128769134293, 0.1299630113369958, 0.1282911712634901, 0.07478789591448869, 0.08561728858310343, 0.09997832898538855, 0.0992710841999593, 0.11318422317247463, 0.08272453606717359, 0.0872282248145906, 0.04796557174013446, 0.048354911844066706, 0.08588924390344299, 0.06422198441904342, 0.06347160390543163, 0.06403875835156092, 0.07117581752310148, 0.059906059862613374, 0.08034415142119201, 0.06870042097839706, 0.03997459034085616, 0.06191024708102736, 0.06684025055303307, 0.07730644874044565, 0.07709774672677476, 0.16394146538390847, 0.1459103483577736, 0.1362599760393887, 0.09441833701123398, 0.15299244771359707, 0.10380153123271878, 0.10805771439642466, 0.0735584807844706, 0.13297080474567202, 0.15403997843109724, 0.1505932398892205, 0.12443566140734785, 0.13081893465167496, 0.1090327577962, 0.1598240440871975, 0.22459208018448745, 0.10364976272488072, 0.08155795040525823, 0.06028842839715294, 0.09564381507998493, 0.0912180851121462, 0.12026848942529046, 0.09186998452458475, 0.040625524155917095, 0.09505777457477414, 0.06657450196764461, 0.05480208471207157, 0.07491255382075193, 0.05886242216629233, 0.07034617613868288, 0.06217706657853105, 0.059440708937606904, 0.059564332398677367, 0.07055237800709005, 0.09009645421822257, 0.09996338183631877, 0.05205847706529532, 0.1047220520469147, 0.07795320951862009, 0.06243908535864381, 0.0812334460439916, 0.0671646187650113, 0.07510314754117228, 0.05521842776686573, 0.06190706392284424, 0.05719128908397734, 0.06841683991876388, 0.10576575677184365, 0.0742111542731437, 0.07723955566278345, 0.06604343609269411, 0.11588287563207054, 0.11240224965700447, 0.11700571731827844, 0.13152241739195417, 0.12909612992382166, 0.11678453199020523, 0.11243111361316058, 0.25510110638717065, 0.19476997987927352, 0.1854818874527591, 0.16233106826942734, 0.13946586790391527, 0.022934133141434682, 0.18203188255586494, 0.16464115910797786, 0.1654101695997351, 0.22587610228377616, 0.03926142758288716, 0.10688714443639442, 0.06055474603809588, 0.0844756980863056, 0.07690940112167498, 0.06512225445854973, 0.07850874780322656, 0.11913079251903823, 0.23621344721990345, 0.24106201370081085, 0.20677421182446853, 0.13398498850955537, 0.10462807740204587, 0.03196377406180832, 0.03196377406180832, 0.1771314652614478, 0.07938816046047616, 0.08028343203427431, 0.05443279974804584, 0.05915955835683853, 0.06599016268272798, 0.11441861911799862, 0.2901514378423955, 0.2903615255478679, 0.18028975721957746, 0.154773934917703, 0.1547346755349774, 0.11875947003162524, 0.13440343463483498, 0.20556250104207496, 0.25872907015539387, 0.06478628080082698, 0.06408977527826389, 0.09706526455387642, 0.07931959217679667, 0.1834422184308406, 0.09007957053731076, 0.03712139158179864, 0.03734258000211214, 0.03264809405009625, 0.020538394096247106, 0.024044380296017766, 0.033157404972046355, 0.08336915971508703, 0.027686212916985243, 0.01154960314137328, 0.07036169010068262, 0.016278653554963846, 0.04040097902579555, 0.04499608874468543, 0.05076110086110712, 0.03231190397112212, 0.03348382360876577, 0.026747358687269424, 0.041771103080689154, 0.02843975473288796, 0.03244033039775661, 0.054409161986830316, 0.05864662574222115, 0.017814281628434164, 0.02246823174795913, 0.03915751290448087, 0.013122215769609319, 0.035744959713760176, 0.04123238688613928, 0.01215460896597504, 0.030081692290860614, 0, 0, 6537857940340133e-23, 5053229617420784e-23, 0, 0.0410336978207651, 0.05113055077736331, 0.21872624470085603, 0.21054986082322086, 0.13987277107132726, 0.1243594817137352, 0.14368168736109635, 0.06633811179396627, 0.0633156576751412, 0.2076489671096922, 0.10207125198397757, 0.06706610232795716, 0.07661336122407733, 0.09630976162490368, 0.14943361506945932, 0.13016578871230283, 0.2377973208309558, 0.044512787052503125, 0.035763425583823755, 0.051856698064600526, 0.04835665766664873, 0.05267069697766908, 0.03894473807492202, 0.0408769532525083, 0.09600637353550896, 0.17663065934829503, 0.05939514421930605, 0.16995552669004516, 0.1383842464378155, 0.19077320441690662, 0.08334877405627118, 0.08126667848991637, 0.07926148997645902, 0.17113603260243182, 0.17040578829460193, 0.0756438593918128, 0.09779772349570966, 0.08217890280020486, 0.1372053705099783, 0.15741432306321695, 0.15260440866447428, 0.15274095792923517, 0.12535742290006477, 0.17542432109873357, 0.1485856455196501, 0.19978505795898316, 0.19620278850733003, 0.11624504692806313, 0.06409593781253117, 0.05516973054939858, 0.08502668481889303, 0, 0.08699051493490417, 0.1371352368471171, 0.18976880340507302, 0.255271369694415, 0.06382200937342862, 0.06505411924062855, 0.08836928587355872, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.3220995150829252, 0.16022270848546916, 0.19979483498178002, 0.1870121475308581, 0.23919127503459336, 0.2181627869462499, 0.21526426723845307, 0.213413401816036, 0.2720187022335798, 0.25451594467726796, 0.25966641671919183, 0.20460053385694624, 0.2104874991541835, 0.21725987710787623, 0.23726593984404962, 0.20446718211998308, 0.16418622333487404, 0.2082068185859318, 0.2406767831399144, 0.23870344124447487, 0.22502135603242218, 0.1566663488622816, 0.19216417924894216, 0.2031404245052616, 0.17482229196084298, 0.1672291333943293, 0.15846763678813125, 0.2011391613555873, 0.1659532866379419, 0.2771409027453644, 0.17679567031011922, 0.1665271407914665, 0.22585321077896114, 0.21179364578839238, 0.21708774382529056, 0.24585383520808862, 0.15818737190835916, 0.17401048017237644, 0.2149703580433408, 0.1821054625154447, 0.1576140694216501, 0.15506353427920666, 0.21025200473381878, 0.1704347238041258, 0.030095882100455513, 0.049048341717410265, 0.042395176068778274, 0.036167563979518424, 0.08853906886755598, 0.12063569944272541, 0.21403184671809386, 0.04827183322414474, 0.024208853197654402, 0.23676164790107954, 0.15100626344906, 0.025004373089319576, 0.19600228837489728, 0.00932687737513502, 0.022272421871307485, 0.2302554599252016, 0.015130704417742358, 0.12945993356371754, 0.22439531633202708, 0.06135651121874411, 0.14919999550689703, 0.28107277016214316, 0.11597876463541723, 0.05393863629440544, 0.05336601485119556, 0.05350318603786654, 0.05777330309242433, 0.059017982136279686, 0.05332501349732776, 0.05323860228232845, 0.05281006632310296, 0.0458591649138687, 0.056064279857656656, 0.05508766868768543, 0.0832206873525923, 0.04735089243950572, 0.05653379738000386, 0.05651320507914782, 0.005316016819551605, 0.004246018569645063, 0.2939438286262082, 0.13967938505201014, 0.023397405699525208, 0.12698250702049305, 0.10123470302821613, 0.23825364692573367, 0.05692818529666184, 0.04028771782171111, 0.051982476152394576, 0.02212106165399197, 0.23933344478122726, 0.002179591439079659, 0.038140891588289795, 0.11995400487907415, 0.21270783324695092, 0.1898475874768443, 0.1280056163310199, 0.016183747246995988, 0.10746136269948087, 0.21477346119489066, 0.1989070772130076, 0.06945343507549938, 0.16721155695277917, 0.06101010941487042, 0.1067690092091319, 0.05022906012480557, 0.12902775774607264, 0.13958049911525783, 0.2081360527987354, 0.12327994975018679, 0.13958049911525783, 0.14710672902900954, 0.2081360527987354, 0.08534573394866224, 0.12327994975018679, 0.16457258272204225, 0.23187473110021853, 0.1617042758533831, 0.13873227700895874, 0.15827443727301677, 0.2130370305108307, 0.2625085693170492, 0.1664712690512787, 0.23171738731087074, 0.2763522273537755, 0.3155814071809255, 0.2171481192921451, 0.19144422566246144, 0.23089486501748602, 0.3262361931345716, 0.06201174132095992, 0.06294082596529063, 0.06047063792243379, 0.05105678409523084, 0.07031878247936986, 0.06532961197110318, 0.06734619766055609, 0.02991653338862995, 0.03373180835521625, 0.05581844574656612, 0.05401994563183046, 0.09127336868280357, 0.04362922331971931, 0.06910660361955992, 0.07029741511798393, 0.09872036381748482, 0.12576184596541093, 0.14770369412137768, 0.16576296151164654, 0.07339938648740915, 0.10845892775156558, 0.12376870539671316, 0.21265084358806005, 0.16525135501515173, 0.09258266955691301, 0.20445294713134676, 0.10778241247648244, 0.12655859649483728, 0.137512272035522, 0.1498427444922017, 0.05756123952604385, 0.13760525547145538, 0.14330451559123064, 0.08263951850547968, 0.11340333965287872, 0.2013409468827873, 0.09423697809564052, 0.0966410668299055, 0.08400885215843751, 0.12149876704021527, 0.04781768783209317, 0.1157710937170307, 0.10971024427000768, 0.056309439573008865, 0.05718039518336548, 0.05721211935793251, 0.06147408682180161, 0.06258583818015889, 0.0564665272762821, 0.05710543991195211, 0.055418359805715654, 0.04882843235349511, 0.05986196111075973, 0.05794782102274732, 0.08843043092827986, 0.04999805198202444, 0.05973759403319046, 0.05963634864376587, 0.12977064713703884, 0.10960154934370532, 0.10497564085645589, 0.10619011214093234, 0.1257514452340518, 0.10275723471450005, 0.0786797119841109, 0.1017992832635802, 0.04931301426599589, 0.06318974055520879, 0.10670596717708862, 0.10997223970450001, 0.1394657736746397, 0.14008894148608914, 0.08238612095724207, 0.10559378689546634, 0.06442941460195344, 0.0711121778962252, 0.09412455804164517, 0.11284237377661832, 0.11123714460090812, 0.07739813587500594, 0.10977652164012898, 0.0793219185934937, 0.06472264347672972, 0.1114841010759562, 0.1318137664378497, 0.09714114530939638, 0.07810900124937034, 0.08337359464600363, 0.08084345620352067, 0.03474567253524228, 0.03379063511744913, 0.033736541090207336, 0.03707172522572183, 0.03807652934355748, 0.03397666904458449, 0.03369640505412846, 0.03365783512235227, 0.029924903251542474, 0.03570102811394766, 0.03378013032626368, 0.05401269169380745, 0.030849929479937532, 0.035846695408788674, 0.03620917426676695, 0.050917934425450784, 0.0509466456739719, 0.05097544683619165, 0.05476521723538258, 0.05577823236992147, 0.05108417698223067, 0.05078020078108308, 0.04912185642053114, 0.04291653649994163, 0.053056981050502924, 0.051235798610923075, 0.07782941138499384, 0.04466074984194577, 0.05315365228534331, 0.053668096964649595, 0.1583122191924746, 0.13847688535005673, 0.13340456129674708, 0.14408087360997118, 0.1809461156076636, 0.13094524907913546, 0.07440966998667664, 0.12277140320098372, 0.09634181704457263, 0.06688977767924713, 0.05478725200490356, 0.07188915320959753, 0.05823500196576219, 0.14318078847052582, 0.13290028676583615, 0.2193847065345598, 0.07239682120640928, 0.047689485034014725, 0.09364585030170422, 0.09335980663254916, 0.09336601900799943, 0.10074639008995487, 0.10256418413258847, 0.09291785450905521, 0.09263608472235814, 0.0918116639048193, 0.08052398327728814, 0.09695865519003208, 0.09551393082981731, 0.14485115734008006, 0.08183844494435316, 0.09851480618180052, 0.09874283949521383, 0.0819882152950087, 0.1986131802615209, 0.22661166229096155, 0.05386413947625901, 0.06738392339977373, 0.08223938872663177, 0.11409305371744193, 0.11409305371744193, 0.10069826940754395, 0.0900424049889817, 0.1313342724281518, 0.12973242608135, 0.12432914514088098, 0.11444733914995597, 0.10005885783856722, 0.08343011462316596, 0.0895825393053198, 0.08263463575868663, 0.10001132194181793, 0.10000230400552325, 0.10003502570528322, 0.10853886876054064, 0.10976768386524037, 0.09929849310439195, 0.09970864845703431, 0.0986329091509742, 0.08638031273623097, 0.10440679980097649, 0.10209985045377658, 0.1553119134706666, 0.08716686890324932, 0.10522803431023643, 0.10445081276115703, 0.06863224158981042, 0.20230379305481352, 0.1300604495832301, 0.15220333674489073, 0.08481835824103905, 0.10625131922718488, 0.023235721863138492, 0.02327669262438513, 0.023393949944771696, 0.02501125434790963, 0.024816705813414736, 0.02370870429478592, 0.023495261038439918, 0.022326111333085628, 0.02008741080320424, 0.024733091029063584, 0.024021214811242426, 0.03889941690797681, 0.02037171284950757, 0.02396123387556197, 0.02417712603284614, 0.03872212521258074, 0.05963312807583959, 0.048086843664774746, 0.05613954245152108, 0.03961745409072408, 0.05282796187504751, 0.06492758642165476, 0.05290118228854106, 0.05249160523921478, 0.07212068843294042, 0.0799242713744564, 0.08591145128597391, 0.06208691311111997, 0.06508657420347828, 0.07488681255053618, 0.0768721805004404, 0.09195473674293635, 0.08439166409108012, 0.07151019023333209, 0.06849292850358887, 0.07924828563418387, 0.07875000667013365, 0.08434079814752157, 0.08033565443970661, 0.05312056697648787, 0.08288636574665156, 0.06695109938031037, 0.07837655682949354, 0.05474228347240879, 0.07171581546795876, 0.08957813858621146, 0.0748521274252034, 0.07312581259569824, 0.05798844753895957, 0.06390590766699711, 0.06913579183070438, 0.05002362451563829, 0.05307258474634924, 0.059927270090426435, 0.061815717293657625, 0.07342893490301426, 0.06769477094947642, 0.056958468408105714, 0.05561552426550567, 0.06297551937766706, 0.06299177796394244, 0.06817209934054438, 0.06402310784888292, 0.04286086396714595, 0.06598493576485336, 0.053093904140122924, 0.06251542957418008, 0.04381466183946258, 0.05802195037376803, 0.07156764297465044, 0.05816991637581382, 0.05834291881383471, 0.05928965644142619, 0.06545489071258381, 0.07071500310098769, 0.051219060762836735, 0.05429064265915046, 0.061310146423008076, 0.06313237356751428, 0.07513920763710037, 0.06939240082733508, 0.05837513937429087, 0.056899704944065, 0.06459192069264026, 0.06453730044858073, 0.0697150644018118, 0.06563108439813249, 0.04362865479128421, 0.06753441881807312, 0.05443990372009971, 0.06410104409953275, 0.04486141872684159, 0.05929171791304128, 0.07318658462759435, 0.05971380684548586, 0.05970269043404357, 0.05566862350472981, 0.06100549814211626, 0.06610853503674674, 0.04811437100933424, 0.05100593565835935, 0.05722478670159611, 0.059268358931376136, 0.07016146305643532, 0.0646239299139119, 0.054595971634946984, 0.05331453534535458, 0.060176057056815085, 0.06029888621912721, 0.06514000400946098, 0.06117104768430326, 0.041177491136492134, 0.06304419994803286, 0.050756672786860656, 0.05989964963449645, 0.041819712735545835, 0.05555618889096189, 0.06841736045149782, 0.05554573916709077, 0.0559700387622416, 0.06207634124507107, 0.06853978952792462, 0.07394994127666801, 0.053504838629447556, 0.05663008192525701, 0.06409869665385824, 0.06622545020336934, 0.07879092906390862, 0.0725944998408111, 0.06102904925007701, 0.059395718565746616, 0.06755108065949253, 0.067468812777776, 0.07289761419484392, 0.0686229281308644, 0.04583559306265328, 0.0707457374988068, 0.05688876004748662, 0.0669545646820689, 0.04695874417823111, 0.06197705538284959, 0.07661878995464451, 0.0626467642547086, 0.062366570654524445, 0.056481747884782864, 0.06208598728864147, 0.06712604501313466, 0.04869960905821896, 0.05160414234955258, 0.05808023306582149, 0.05992287055438401, 0.07142815436297835, 0.06584236034460048, 0.05531281508453131, 0.053943237052456676, 0.061154477629426225, 0.06117490362106575, 0.06618204357747737, 0.06218629995431149, 0.04153509256235619, 0.06411381231774721, 0.05162671565092721, 0.060713611210477074, 0.04249772287888477, 0.056363456777929394, 0.06952107021227084, 0.05658251165269503, 0.056595056338318205, 0.05318602299070363, 0.058650228522824255, 0.0634708923984442, 0.04580799511848543, 0.04865739669556045, 0.05493000365714653, 0.05679977484645817, 0.0674785494241021, 0.062063271261759534, 0.052190657213995066, 0.051057684407610895, 0.05776140581962625, 0.0577779038721476, 0.06255522961585831, 0.05869823826537449, 0.03931515513454291, 0.06057968694150649, 0.04863134536065066, 0.05734882197250164, 0.04013419327087787, 0.053196786553593965, 0.06569895802786897, 0.05318832652800652, 0.053471805457928616, 0.053190224971067034, 0.0586941425596264, 0.06348337064899744, 0.045983898614401456, 0.04883652632608953, 0.05499781375334207, 0.05676205793076961, 0.06740947238813444, 0.062090969992076694, 0.052228179800611604, 0.051134286484895715, 0.05784860953791206, 0.057800863379868284, 0.06261803334733576, 0.058854002678279026, 0.03935034985004993, 0.06059836957402804, 0.048716216918008835, 0.057444464235166685, 0.04027295399250596, 0.05326702592228006, 0.06565935074853302, 0.05333979458633802, 0.053524874750082996, 0.05297869066750396, 0.0581175450472495, 0.06309515987578938, 0.04584806657800396, 0.04868280264679738, 0.05459018589662419, 0.05653576028574571, 0.06709659163183555, 0.06171023571662216, 0.0520762293042452, 0.05090211624329867, 0.05745589332037301, 0.057540621648774506, 0.062167403725421747, 0.05832113556623643, 0.039191123781772794, 0.0601100168112597, 0.04843040944741668, 0.05714681344506293, 0.03987092569747036, 0.0530805539472754, 0.06533139043111172, 0.052784720508110845, 0.05347809947973252, 0.05258568124587486, 0.057987161964785046, 0.06286236145546223, 0.045741898103007606, 0.048579004785814124, 0.0543617003558583, 0.05606206911865746, 0.06658330854052993, 0.0613810610742355, 0.05173841718754144, 0.05080212125588395, 0.0573332542955724, 0.05732427991528386, 0.06201708957371117, 0.05828069870157768, 0.03892227792868403, 0.05983648443469925, 0.04825388265649433, 0.05700101911549002, 0.039908829394098684, 0.0528394311253772, 0.06493016760723802, 0.05266148832827765, 0.05323269539480775, 0.05107322744934049, 0.05661466073309985, 0.06132303443592551, 0.04456073968102355, 0.047315360268405854, 0.05299947914146755, 0.05451396338331783, 0.06507075920138744, 0.05990130427512541, 0.05023135030913029, 0.049542220001323765, 0.05592394247482789, 0.0558634914104407, 0.06050784838217685, 0.05693512230376208, 0.037764408543982365, 0.05832666488710011, 0.04709905672434686, 0.055521180287331606, 0.03901759846134236, 0.05152685472611593, 0.06328006537929057, 0.05119080071917545, 0.05176129541223854, 0.05117762395854774, 0.056702898207678445, 0.06138627152050894, 0.044605129491121685, 0.047363217727104556, 0.0530018697021848, 0.05467589938426224, 0.06495697972886141, 0.05977868365974819, 0.05048036931971733, 0.0496121858511097, 0.05599898896271944, 0.055926945000998554, 0.06059132562817285, 0.05694196333746799, 0.037938709416780826, 0.0583908185336615, 0.046963319246281846, 0.055641191511228365, 0.03894682570813955, 0.05150887021010269, 0.06330365666485732, 0.05127061960900721, 0.05185256089573654, 0.05492944680721123, 0.06061476848623888, 0.06570426218668185, 0.04773515843554353, 0.050666770407712565, 0.056842267601165355, 0.05866086706986418, 0.06960192505853355, 0.06400626034092267, 0.05403920812006459, 0.05303448428645894, 0.05991726426202036, 0.059881177359796735, 0.06475233202963165, 0.06086953108844613, 0.04073771147588876, 0.06255619257159999, 0.05024811410168516, 0.05947187840820812, 0.04163593825508928, 0.055136866217970266, 0.06784722534119231, 0.055076782800792846, 0.055569193277264804, 0.051418424944875744, 0.05714168269088677, 0.06188116609650999, 0.04487231117289666, 0.04775484136854484, 0.0534976853303312, 0.054953597147800314, 0.06538707848317572, 0.06039926846209458, 0.050670843914221636, 0.050043605962621314, 0.0565144709619136, 0.05641608018265414, 0.06107751015524013, 0.0574718687895617, 0.037994400545610846, 0.05877030205001427, 0.047457699488651556, 0.05609549815139767, 0.039422176684206216, 0.05191251382767698, 0.06375022086613348, 0.05174242413698198, 0.052239260096895564, 0.04874603016795065, 0.05371303439297136, 0.05825908481664162, 0.042356701724509796, 0.04496649386437724, 0.050372186917817786, 0.052159590456402095, 0.061802160512192644, 0.056744049792524565, 0.04811335029142679, 0.0470147130320963, 0.05297833313888237, 0.053056315873649576, 0.057495496182825956, 0.053841443483287406, 0.03627375077403319, 0.055445868834867684, 0.04451939537372685, 0.0527035781275689, 0.036847939830202125, 0.049013828971243734, 0.06021553178950566, 0.0485990933143262, 0.04934770453099096, 0.0499268172469038, 0.05503219243995652, 0.0596677908487332, 0.043466869280244, 0.0461364837304191, 0.051599165640190514, 0.05319810328898581, 0.0632704051610951, 0.05829240780708065, 0.04908717571038574, 0.04822916937254714, 0.054389682776440094, 0.05438294221982917, 0.058859378418357214, 0.05532962879495369, 0.0369021126745775, 0.056788807081177776, 0.045832686181052705, 0.0540920627568991, 0.03789276903066791, 0.05017700603658388, 0.06163947072037911, 0.049920084248416076, 0.05050185513852812, 0.10071527807113854, 0.09928295197854113, 0.09917259162557801, 0.10730373798134284, 0.10872402262382844, 0.09880197881452679, 0.098481669564903, 0.09803237963823441, 0.08637260105201208, 0.1039446364353997, 0.10163851721801848, 0.15494721890009752, 0.08716921995790097, 0.10503423806510441, 0.10505898825866788, 0.004784086775288771, 0.0012202581099349389, 0.0016830641135033581, 0.0015262270341696446, 0.0018290377929874359, 0.0017424287529143804, 0.0022847750840295426, 0.002036809333185268, 0.001678660470221263, 0.0018163267802647739, 0.0018217707386231942, 0.001219961211159532, 0.0017419238345812726, 0.001028907328269734, 9507205865453076e-19, 0.009176807689016263, 0.009509100762367243, 0.015738259801973825, 0.007539691664052915, 0.012101332251960431, 0.010327814417293649, 0.00966954116652655, 0.019012340131123618, 0.01666167803409924, 0.010431030665724454, 0.008925938035472779, 0.011718531964393491, 0.013949780752950358, 0.010714189730147221, 0.004406237754736185, 0.1494688639669436, 0.12302118135871079, 0.11678773072424117, 0.12467330828288989, 0.13864477891585794, 0.11422024318207989, 0.14952457471254377, 0.18558292883841535, 0.1339099450488962, 0.20681358418461773, 0.08804443263239169, 0.2156243981733129, 0.15607252193247748, 0.12892030947621655, 0.21711114321586902, 0.1722065102059556, 0.10012765645768552, 0.1310841352628157, 0.12710716566135896, 0.126564482216997, 0.1266656089793414, 0.13665713247528047, 0.13922349442657142, 0.12547439997917634, 0.12497570679891777, 0.1241985691559401, 0.10874656932166676, 0.13225771643991488, 0.12944408677654076, 0.19643576244386785, 0.11047719651588855, 0.13357280577703487, 0.1335555153527406, 0.0798505019537494, 0.08987588115049848, 0.09320722840510587, 0.08769405984501051, 0.09643097974943562, 0.09507583832791469, 0.12133992190532968, 0.04567861598861908, 0.054204505808855066, 0.09025038597499886, 0.09166867697047695, 0.14825881459176493, 0.07189844068188739, 0.10197509048788311, 0.10371443497406811, 0.0925771164864347, 0.08143272684599312, 0.09234501064818093, 0.09687122258032033, 0.23597644003256377, 0.1056491082975734, 0.1956994170036322, 0.13232289522487922, 0.10605182224547972, 0.12112545972352229, 0.029403445294539327, 0.12774484120596588, 0.10293100092027974, 0.10711488546078762, 0.1315223574318316, 0.07920386024518888, 0.07884417827075256, 0.07887346128821092, 0.08530610835689004, 0.08644654567441495, 0.07865542525827801, 0.07818420198575066, 0.07807164259647588, 0.06888541502071498, 0.08276788889438236, 0.08162759745673606, 0.12428947104830232, 0.06866595385986766, 0.08287298045173419, 0.08298112433529559, 0.10044833240760516, 0.09949493473634242, 0.0993849246965264, 0.10779912373707654, 0.1088878842712371, 0.09863111023281293, 0.09862828061329099, 0.09794310860717623, 0.08646256802213506, 0.10375178893153986, 0.1019318328162167, 0.15470974617576763, 0.086516728453257, 0.10485499381077121, 0.10457840944822888, 0.12161739783999907, 0.12051323397260748, 0.12064099134091688, 0.13035842070778564, 0.1321957357842741, 0.11945233212607381, 0.11981753773405472, 0.11140891317643874, 0.09499966217541275, 0.12585178241461104, 0.12262951649904404, 0.18598043162020755, 0.1047941227956264, 0.12729449903759651, 0.12721398816146898, 0.06481826262461829, 0.037811098966532, 0.057420419948127036, 0.09845374725277446, 0.10155696041347043, 0.10155696041347043, 0.10155696041347043, 0.1060787717728886, 0.1060787717728886, 0.1060787717728886, 0.08823651333313054, 0.08823651333313054, 0.08823651333313054, 0.11932010566828936, 0.08755660968119229, 0.09482514444877645, 0.10152376465580151, 0.09482514444877645, 0.10703695524739266, 0.10804435694960536, 0.18191248486705414, 0.14467391199885218, 0.06836076365794853, 0.06836076365794853, 0.12443234303238986, 0.12839447951926233, 0.1305481224953578, 0.1230427047832808, 0.11668413438055499, 0.08708891349079051, 0.09482514444877645, 0.09482514444877645, 0.10804435694960536, 0.14467391199885218, 0.06836076365794853, 0.12839447951926233, 0.1230427047832808, 0.08708891349079051, 0.10533011828754067, 0.14876732536466175, 0.097636368556956, 0.1536044509237376, 0.14026837180987742, 0.1392096129561371, 0.15072756142270108, 0.2072257403499231, 0.1358918279168021, 0.08415030330174879, 0.09508998451696668, 0.09617875384199082, 0.09073426771197629, 0.09986348860811077, 0.09718384166955325, 0.12293152426338573, 0.04696397505004519, 0.05560655587563994, 0.09577837100252745, 0.09375049814920505, 0.15864521387183092, 0.09748716140797249, 0.10762790537454893, 0.10946074294189394, 0.05482288160822388, 0.16973936392701905, 0.2158228686479279, 0.16370770849947383, 0.17724416648045385, 0.1037385747558765, 0.20965188803630147, 0.17605265515664711, 0.10083695286879356, 0.10075686075641568, 0.1007907282958582, 0.10820689823989292, 0.10938370781803147, 0.09911348761860285, 0.09957950592402476, 0.09816861905807192, 0.08644277405876181, 0.10361969252457293, 0.10209778075880871, 0.15556487855559428, 0.08694924081925139, 0.10505422460864446, 0.10510958699342256, 0.10098577294179371, 0.10083080536079385, 0.10086060261596697, 0.1083056354315115, 0.10938849357596292, 0.09921570443562736, 0.09986604862459428, 0.09811812762894624, 0.08677020699903328, 0.10392242782189218, 0.10224656138824521, 0.15584786379808482, 0.08711181386559846, 0.1054131247974099, 0.10520687537945611, 0.16336835514500292, 0.14520569107927922, 0.1416003904793205, 0.15373657507456603, 0.19312818517164224, 0.13872550713904214, 0.10956195689068417, 0.1504943951366605, 0.10069512389689844, 0.0732709656155313, 0.07328245395703896, 0.07333230151841792, 0.07885601105117125, 0.07965643318444601, 0.07208928878688642, 0.07273300673547144, 0.07241415004341012, 0.06354699851862977, 0.07639479778305554, 0.07544307933329672, 0.1139794110457852, 0.06322699830745224, 0.07669560543090766, 0.07656798864262943, 0.26439735637359546, 0.2636135384225771, 0.2653420061370033, 0.23796557763839601, 0.2913413130885356, 0.2903252102546349, 0.3102164928786124, 0.006136982164501859, 0.005682487440369716, 0.14479810201299995, 0.294709718523193, 0.2937264262458999, 0.045882882815417504, 0.147994456596135, 0.0874871018545167, 0.13414602978096624, 0.18261922459516955, 0.12258136144058822, 0.16634798663985575, 0.07715297424257049, 0.19265640387853883, 0.11856859357081216, 0.09247760750751664, 0.0908257261784261, 0.09088388165307773, 0.09744743629282224, 0.0994975990608361, 0.09025502550266332, 0.09097696228489663, 0.09485516493855187, 0.08233611278183234, 0.09521664470698656, 0.09341951172471852, 0.13887797342544295, 0.08340976147945577, 0.09531569539947718, 0.09326915884050317, 0.06578541464878586, 0.06531860612279353, 0.07843020663602793, 0.039721749860582724, 0.0806594657412246, 0.08997926884193115, 0.10259955492706194, 0.09321536258369487, 0.09285219607725452, 0.08953071260344064, 0.09692496147314272, 0.09675031034955885, 0.0852943047166238, 0.09453893478551444, 0.08989969752815852, 0.08589377975247557, 0.10660956241646001, 0.10272020598153923, 0.1014366587895027, 0.09582958371173882, 0.08972581872193952, 0.0991731177442601, 0.13634861943110305, 0.17057098894838627, 0.2046372910762537, 0.07940165630733285, 0.1334691034320223, 0.12163866813050846, 0.12045676845584323, 0.12058732148939193, 0.1303314643105408, 0.1321465257470926, 0.11953560961291955, 0.11986546174971939, 0.11137427375027303, 0.09496682648093761, 0.125783409926959, 0.12252086226453898, 0.18622005032032496, 0.1047886090373565, 0.12728495133146595, 0.12722187870539944, 0.06689318513908506, 0.06644252099267257, 0.06645190312984257, 0.0719938039211708, 0.07310562130808922, 0.06599166548317488, 0.0660423838223535, 0.0656228689693062, 0.05769565274651251, 0.06954284479023114, 0.06814513219066227, 0.10364448445118188, 0.05808231842301169, 0.07021712232658064, 0.07008632907187788, 0.1083362130479742, 0.13872521068130944, 0.032173826696381816, 0.1207366944951278, 0.10439546372611623, 0.13418395605726222, 0.03424890387977793, 0.0912446515962101, 0.07839076412657969, 0.10057094829178784, 0.019442231540862855, 0.15312533786874308, 0.13339741947540673, 0.16653435169712064, 0.08703285188552738, 0.0327795260583439, 0.05458810879926171, 0.03988200546165517, 0.016912772067039002, 0.04893206964612387, 0.03574989023023261, 0.07755904274816192, 0.029531715811257537, 0.0882226866753452, 0.0821786905212542, 0.08889208439732597, 0.10192763697286569, 0.08319195680038234, 0.07193046055773125, 0.254040133726032, 0.10134369701661336, 0.12634758533085516, 0.027051731195839694, 0.09273332481800893, 0.08606382308303813, 0.10386888459076739, 0.03599201290896021, 0.09763541006300604, 0.0839309521074414, 0.10798003592514809, 0.022509109960317603, 0.11299285841991623, 0.09811040267251933, 0.12572980549273396, 0.02640734351204259, 0.1083362130479742, 0.13872521068130944, 0.032173826696381816, 0.14485309378021033, 0.17592997459941634, 0.1207366944951278, 0.10439546372611623, 0.13418395605726222, 0.03424890387977793, 0.13895828500920168, 0.16865623030260488, 0.10134369701661336, 0.12634758533085516, 0.027051731195839694, 0.1357350706832916, 0.16051714094297836, 0.09273332481800893, 0.08606382308303813, 0.10386888459076739, 0.03599201290896021, 0.11260929145174206, 0.12586807564174723, 0.07203975143589274, 0.09117463940206026, 0.017143556722410927, 0.09713929068244863, 0.11651984574784932, 0.10614811113387296, 0.09511496691147421, 0.12011935609235333, 0.022265611962876342, 0.1282332041109002, 0.1544946329966728, 0.09328766863885626, 0.11607148205619715, 0.02764131321775279, 0.12477323743492083, 0.14678622386710669, 0.1259715625536386, 0.10994416269742173, 0.1408250737842111, 0.03150919171196411, 0.1471081090086425, 0.17917275969321383, 0.0839309521074414, 0.10798003592514809, 0.022509109960317603, 0.11293583610236345, 0.13772458918208094, 0.11299285841991623, 0.09811040267251933, 0.12572980549273396, 0.02640734351204259, 0.13165389886403878, 0.16009953912428412, 0.07839076412657969, 0.10057094829178784, 0.019442231540862855, 0.10566842171985263, 0.12885882825424808, 0.15312533786874308, 0.13339741947540673, 0.16653435169712064, 0.08703285188552738, 0.16660904776256744, 0.18270135385487665, 0.08740515111110274, 0.10305068856153157, 0.04370265301052906, 0.11241638202351951, 0.11983641951373075, 0.10142413322502768, 0.09140920553704025, 0.11492518445356445, 0.023954356410824662, 0.12291306268215496, 0.14680516547262462, 0.09152487216609433, 0.11109195794843911, 0.03479501585802887, 0.12036752143312958, 0.13643730600816834, 0.11487995358229922, 0.10304027590471977, 0.13040509224834837, 0.023253171354374495, 0.13888675497592703, 0.16798907840965502, 0.08740515111110274, 0.10305068856153157, 0.04370265301052906, 0.10142413322502768, 0.09140920553704025, 0.11492518445356445, 0.023954356410824662, 0.08196899897973173, 0.07203975143589274, 0.09117463940206026, 0.017143556722410927, 0.10614811113387296, 0.09511496691147421, 0.12011935609235333, 0.022265611962876342, 0.09152487216609433, 0.11109195794843911, 0.03479501585802887, 0.11487995358229922, 0.10304027590471977, 0.13040509224834837, 0.023253171354374495, 0.10236871413731127, 0.09328766863885626, 0.11607148205619715, 0.02764131321775279, 0.1259715625536386, 0.10994416269742173, 0.1408250737842111, 0.03150919171196411, 0.1210901607067182, 0.1808800247231978, 0.12304050202136599, 0.1690175071290262, 0.08210092414982599, 0.18073294896244316, 0.133698527601076, 0.12754929356929495, 0.20424578273412058, 0.17330171632579874, 0.09823166568412423, 0.13098253340667565, 0.06243244658228853, 0.13577120968728373, 0.13577120968728373, 0.09085420602963057, 0.18550163726596453, 0.14360926988113853, 0.06424055840290242, 0.04758155056595485, 0.06872990851526496, 0.07944814362718243, 0.03508571969121102, 0.03508571969121102, 0.033463635105250245, 0.048575360099055824, 0.04483353731242227, 0.03879089300635052, 0.06061129662807824, 0.1386600155771336, 0.15375423338450522, 0.2052498365772012, 0.08468534632218458, 0.12508790664453065, 0.15720191203907105, 0.16216801865742275, 0.12244033887097955, 0.18025187567061532, 0.14448890032306097, 0.18406308109555283, 0.11540183321432038, 0.11470849224725246, 0.11960514701770555, 0.13140655848738522, 0.1572264336509474, 0.08346629103644165, 0.13825549714435906, 0.16193599392078986, 0.13432286554408965, 0.19121288747236898, 0.17761501255188755, 0.08695183159220639, 0.13017687129196484, 0.08568505041974545, 0.07217160144870878, 0.0871936038078708, 0.2526082419802997, 0.1223210015536928, 0.12571984089706986, 0.09458576720254605, 0.0971757117926466, 0.029066689931121513, 0.08777713155039693, 0.3420774957090173, 0.1223210015536928, 0.15537645559086785, 0.09793413510771176, 0.1798015555082467, 0.1719094392759373, 0.18073258538677944, 0.23143041416209736, 0.21743822308759717, 0.1807040088199057, 0.14799957064837824, 0.16329074674115057, 0.21102849678940322, 0.15396287463487227, 0.15577618832984416, 0.1663743124388262, 0.15197134865048653, 0.16171273636707306, 0.17146289649985996, 0.10628291503445744, 0.10631977760612014, 0.10636072008864021, 0.11512680013020085, 0.11648739065246447, 0.1050380924875575, 0.10550596108379329, 0.10506944879968703, 0.09195618870886592, 0.11121587479877725, 0.1092815783775587, 0.16568131490202215, 0.09260617750444261, 0.11208619265411292, 0.1116790974488664, 0.00720922208390262, 0.013404817275717351, 0.019691901587366684, 0.02185217655944784, 0.015954827767843727, 0.020934255508269342, 0.007855104532097127, 0.016260918495276642, 0.011270136936994364, 0.011281798876263743, 0.007982463204816317, 0.0070012737684063235, 0.007941513801968227, 0.010466531476523794, 0.008395103717930931, 0.20146888807477215, 0.20198959068810282, 0.22509605727570195, 0.08383124718241065, 0.07648373488626346, 0.09022885133989571, 0.13730859984301363, 0.16940579229701946, 0.2220707630218752, 0.11224224738577267, 0.10668991633267712, 0.17064245404449518, 0.22324128094578446, 0.18217649412795278, 0.2303026814321783, 0.1488633723097094, 0.14515570197959923, 0.019676416995628866, 0.016980864019427215, 0.03362483734708337, 0.02793073847156323, 0.04087543052007989, 0.04178385548127243, 0.036223241336491116, 0.05895267957853529, 0.08632425084055916, 0.03372692139472199, 0.04354941045386455, 0.04111899292644512, 0.021133737857132094, 0.08871843981121696, 0.10251734135711017, 0.12221777009066016, 0.04896087341601472, 0.06141836632885757, 0.08370616042997166, 0.08566772435887984, 0.05721089364375682, 0.06202824315662694, 0.09359581794317075, 0.019164066419688618, 0.022950704808674893, 0.034710440137235406, 0.028601544054878993, 0.02805518672357304, 0.023032556164041547, 0.2810428241293394, 0.08836928587355872, 0.06911884249120867, 0.06932185558811331, 0.020937041175263606, 0.03401311445375359, 0.06913302356328689, 0.06664760835600246, 0.0852616062674394, 0.07239592356606141, 0.07056068488961736, 0.12874028198532367, 0.06467620705360884, 0.07281516014632936, 0.07695542809106222, 0.08017234840871737, 0.07170307774641484, 0.03644320373753057, 0.04589306828925562, 0.053189280598760914, 0.026910163142705376, 0.05592933372871609, 0.05473288307210429, 0.05473288307210429, 0.06154633401968587, 0.07188654491815029, 0.07324540841086363, 0.030982615154431466, 0.02498918554077277, 0.026819888297445135, 0.03930351824843407, 0.08017234840871737, 0.03644320373753057, 0.06739200943057218, 0.038565372086535925, 0.06334130633254295, 0.07324540841086363, 0.06228128542563126, 0.06484539092139133, 0.03151822938205463, 0.0857340948597391, 0.055923901028912454, 0.05313844192419923, 0.05393529293757635, 0.03644320373753057, 0.030982615154431466, 0.14505470496431205, 0.06266254742647216, 0.05719959368141224, 0.08849967060702514, 0.06298167781998137, 0.030907032292907713, 0.04973648596350176, 0.05778755818945664, 0.044531752612863434, 0.06330114021268532, 0.057884713543750035, 0.06512780329184291, 0.0644408821566488, 0.042609234238229245, 0.12953730665325877, 0.09273491125767692, 0.03773984511695726, 0.0621230498280475, 0.06025323773446227, 0.05211057598986975, 0.031614450038730674, 0.08692891483550877, 0.09547535718613524, 0.09164361742715821, 0.0946209632652316, 0.06353090020745247, 0.038539616616779016, 0.10571593938663641, 0.035313746594920585, 0.05719959368141224, 0.059441517529160326, 0.04038636324642784, 0.055111854991316746, 0.06386286221394574, 0.059750177557425545, 0.28774171123844805, 0.05810325885785216, 0.06268051160695363, 0.025246176744095374, 0.06269367793706944, 0.03902507799197406, 0.055105414135215, 0.10102240135404948, 0.10331521672285165, 0.05719959368141224, 0.05389277675277196, 0.0815989924994852, 0.06749177472303175, 0.05714609198198593, 0.05172047934051169, 0.055245377710173904, 0.06571680928353364, 0.034681763755209274, 0.09233439879791973, 0.06290241783379448, 0.03239520019856988, 0.03601567222204406, 0.13568027109704173, 0.051522510467066324, 0.051522510467066324, 0.056697179352528576, 0.10121085671985132, 0.06598369706420411, 0.10331521672285165, 0.10767440820790322, 0.10767440820790322, 0.10258955461515873, 0.019315898290424512, 0.017770107524863177, 0.10123090914509582, 0.06978179378309056, 0.13323472634242298, 0.0855313105145787, 0.037337641296767074, 0.11321277462359092, 0.09908345688280899, 0.06086266262359199, 0.04417881197036406, 0.1290131713967166, 0.09205416666156577, 0.09544323834530723, 0.058668359012312835, 0.06160504865497782, 0.0523941658822823, 0.05414463424228574, 0.08107841890928265, 0.06342045391816617, 0.028306780682192847, 0.06905503603887171, 0.06269367793706944, 0.06269367793706944, 0.07068510710554514, 0.06019867657465667, 0.059017177001797344, 0.05719959368141224, 0.13269061884133043, 0.08405160858000758, 0.06440127848084583, 0.032872761917339746, 0.05605833293238634, 0.10329434179776269, 0.01313470457951737, 0.051522510467066324, 0.09844999612890021, 0.13568027109704173, 0.11399965521362186, 0.11180245083468907, 0.09527599696239085, 0.0855313105145787, 0.056661435111623505, 0.06840668984528878, 0.06512875295025194, 0.066356783954264, 0.03902507799197406, 0.13323472634242298, 0.09928627832519055, 0.044531752612863434, 0.04417881197036406, 0.05380894039371375, 0.24950141111463858, 0.037713992919418814, 0.056697179352528576, 0.10014507712670541, 0.048364036951318884, 0.11241842285102487, 0.10121085671985132, 0.03805696463744914, 0.014992914088740603, 0.05938693554545223, 0.0402963579532151, 0.14899478854868978, 0.08597823652842258, 0.07257403436006293, 0.0919621061092778, 0.16540441402173053, 0.09210783506265004, 0.17857751711763145, 49421560620597e-21, 260770320892334e-22, 0, 0, 0, 3332000937312528e-23, 21073424255447017e-24, 0, 0, 4012260442327338e-23, 56250649953415616e-24, 0, 0, 3650024149988857e-23, 7742870483855355e-23, 0.29932444652357637, 0.1321954546590792, 0.12839015301861495, 0.080544018420467, 0.31336791670925235, 0.17383785515163477, 0.06996836917183206, 0.15918025011521933, 0.1402159849549593, 0.09372378440186857, 0.2428620806747515, 0.29355277425931436, 0.05795871699448285, 0.09029342196394362, 0.05499675610434186, 0.10261847486883112, 0.041496573502042215, 0.37372788305116506, 0.031951746824089466, 0.18999836128820494, 0.1496437000185514, 0.07461514638089535, 0.03116610887421128, 0.02939399705562982, 0.1845492549718739, 0.23731573689777202, 0.21492667994029352, 0.26110641428044795, 0.29103444561887415, 0.16128212030194705, 0.16871008355711187, 0.0838007588357644, 0.15694201706612365, 0.10699445052226561, 0.09743722027668557, 0.046118666005428126, 0.07617390221032899, 0.05283407008999985, 0.10699445052226561, 0.10699445052226561, 0.08663985735704924, 0.08298740464694224, 0.12640217153750294, 0.12474041922406189, 0.1300401075824547, 0.14446768727069567, 0.08378817160505653, 0.17623496565440724, 0.1584480041732375, 0.1845342841733538, 0.097203638152263, 0.06525995914295157, 0.0627413356230133, 0.1812997069726394, 0.09004829945801372, 0.17432095891431593, 0.02929821594723838, 0.05393939738475673, 0.05491963991397026, 0.3291497361242135, 0.09754641037446095, 0.0445750750162047, 0.044354691444072045, 0.04042747358622436, 0.02895189979654041, 0.04028987852182042, 0.018865850926953257, 0.04034795347253142, 0.04352271216121085, 0.04120759609476338, 0.006492474163195517, 0.14193094787758792, 0.11845326071201305, 0.1246291875105688, 0.20140814281842565, 0.16381583861462928, 0.17802703846806536, 0.12310116722479651, 0.19514277245795417, 0.19441040009878552, 0.08735048327395309, 0.07556968873038575, 0.08866509847356556, 0.09622248640403182, 0.14141714705833144, 0.0939585653407962, 0.1243594817137352, 0.1243594817137352, 0.09119598859412077, 0.07290513821491496, 0.16839576455761007, 0.05882045274914068, 0.04570840722133085, 0.14332975868345557, 0.10914095205821595, 0.1756061418804486, 0.029491270780948424, 0.09050667689704403, 0.16664564044370536, 0.10372647071539148, 0.06800389269558936, 0.0768851542465603, 0.0863060160869403, 0.06710440707619793, 0.07239607048694473, 0.08495571102327884, 0.08831772038131, 0.09346632257034024, 0.09820752337052752, 0.11385967817994104, 0.12531625434515295, 0.1313284959640555, 0.13760434403281163, 0.04907487380747323, 0.017699938750731233, 0.04907487380747387, 0.05615462167405971, 0.10942322767526871, 0.21437399985722896, 0.2045806034483494, 0.23977205619924072, 0.20458060344834927, 0.21437399985723002, 0.12392316757640295, 0.10529597255264128, 0.09180461649397625, 0.056581686099714715, 0.064512706210003, 0.07281224116043755, 0.07641441099310158, 0.0805991780899394, 0.07827555520391988, 0.09097356176006108, 0.10044777416322416, 0.10557948985881908, 0.11069971711155219, 0.0527593272654466, 0.06328355366480592, 0.1123608376024737, 0.05480498462838225, 0.08307894818889112, 0.13110771981145988, 0.06548731169417836, 0.20082594945173926, 0.08185130300391183, 0.15824972250010377, 0.08661839467934986, 0.14409198380638716, 0.18075141250472462, 0.15096501716154057, 0.14515971901721758, 0.16824363252043592, 0.1160727632930687, 0.16359205394786677, 0.13312215386870382, 0.11962806437184752, 0.1567963556458878, 0.144866712729086, 0.09894589029644016, 0.07043282626180195, 0.10501152478503639, 0.23474143168013117, 0.055403021893151855, 0.11006597637701196, 0.06963645277759505, 0.19067237946904944, 0.07111923712009893, 0.26024604914806637, 0.06900131618314355, 0.0646240215077717, 0.07971197769792225, 0.10423110872763644, 0.19439305502668966, 0.19439305502668966, 0.2100285880587725, 0.22520827999883833, 0.21112012839791633, 0.20172851617826745, 0.2165291537844531, 0.22964118661949243, 0.10555579990040094, 0.12956986989882444, 0.05026627069965594, 0.046104077682407804, 0.1913155849367451, 0.07439348167141556, 0.06141186989271125, 0.06296567112095411, 0.116652365718349, 0.06487175188605207, 0.13887610067809195, 0.15545379241618484, 0.17158507821172223, 0.1487744586086896, 0.2317167047399492, 0.23079737956444102, 0.15075462258789768, 0.23670023796654172, 0.05300629288535935, 0.05499739853894876, 0.09073529312267879, 0.11309792865599126, 0.11523470174624816, 0.11584455108900946, 0.11529380891154895, 0.16481544740728124, 0.1586567057198062, 0.06910711911251582, 0.09500591105868257, 0.14694241818968698, 0.07580247908341303, 0.18650269085982152, 0.10578710149011047, 0.11370876624288505, 0.24388899539038666, 0.24768521495457427, 0.25306536267997976, 0.254778450873346, 0.2596879558135243, 0.23575619595977165, 0.2749888182068938, 0.25968795581352383, 0.28967796314029975, 0.2670765715859432, 0.27720412381444826, 0.25808901048388505, 0.10185224680341157, 0.16571950807493613, 0.2642675864019979, 0.19831495219265174, 0.18211502313089534, 0.20984689392786007, 0.18002195652470507, 0.20077623968513986, 0.1103320211726382, 0.07461514638089535, 0.22011232134810263, 0.055788532973775784, 0.039188473645827775, 0.03933249824639149, 0.23290027030719573, 0.10577578058464804, 0.10669062180485865, 0.10499752207108143, 0.057640687516074714, 0.06860660866692403, 0.2029561951051723, 0.07948370648525147, 0.22341740887255154, 0.2154621526396294, 0.12158128701883643, 0.21164262864718594, 0.03933249824639149, 0.039188473645827775, 0.20230607663998787, 0.24573200428140565, 0.05296750984722744, 0.04824576108023562, 0.0492401223700339, 0.2003598751595404, 0.21334016079003332, 0.22565667083278357, 0.13408404960191822, 0.10803665981809867, 0.09119181697002174, 0.09142083489925311, 0.17469281200231757, 0.1794985952090399, 0.24325685930348928, 0.17390534280631514, 0.1057869717592143, 0.18974666118927014, 0.19956631355286766, 0.20547336790404302, 0.23964234049027647, 0.23910424644757086, 0.24852766083222355, 0.22138264436854208, 0.20313500907163362, 0.23511846265540304, 0.14330524457393606, 0.14812651739085655, 0.18000004728128738, 0.18596243889404515, 0.18717851090222426, 0.16319058645560416, 0.14839911985063922, 0.21624199851175077, 0.047461393961878186, 0.048760068930898626, 0.04747588218460243, 0.06764174148743878, 0.03236988759257157, 0.03992118361221479, 0.026864319785560038, 0.12299632717891248, 0.1438272303827664, 0.14885176621392104, 0.034502668454502734, 0.03311543182182061, 0.06037861788244359, 0.1288683937833876, 0.1440769622233494, 0.12123831346379549, 0.11922670023359512, 0.059727195540388044, 0.04612925550539432, 0.012738315125823466, 0.006797911607190964, 0.012305999016041855, 0.00887806996808947, 0.010394131886128396, 0.01137121004765279, 0.009371747365651873, 0.013169718046872591, 0.013746580126065425, 0.00925254994378611, 0.007563672407809252, 0.009954126429464813, 0.014276394491191792, 0.012548727355819337, 0.04191356781016823, 0.012738315125823466, 0.006797911607190964, 0.012305999016041855, 0.00887806996808947, 0.010394131886128396, 0.01137121004765279, 0.009371747365651873, 0.013169718046872591, 0.013746580126065425, 0.00925254994378611, 0.007563672407809252, 0.009954126429464813, 0.014276394491191792, 0.012548727355819337, 0.04191356781016823, 0.08491674734067277, 0.125779047301105, 0.11878427950619658, 0.06864671069576342, 0.09612001292688271, 0.056100692181367796, 0.03568204759335855, 0.0616550021378432, 0.08758771118688315, 0.04672133875119854];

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
  var version = "1.36.1";
  function init(blocksJsonText) {
    CAT = catalogFrom(JSON.parse(blocksJsonText));
    return CAT.rows.length;
  }
  var themes2 = () => Object.keys(presets(cat()));
  var defaults = () => JSON.stringify(adoptSettings(DEFAULT(), cat()));
  var keys = () => JSON.stringify(PLAN_KEYS());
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
  var busy = (r) => r && r.tile >= 0 ? contrast_default[r.tile] || 0 : 0;
  var shown2 = (r) => {
    const i = r && blockInfo(cat(), r);
    return i ? { id: i.id, meta: i.meta | 0, glow: !!i.glow, label: i.label, color: i.color } : null;
  };
  function blocks(settingsJson) {
    const S = adoptSettings(parse(settingsJson), cat()), f = blocksForm(S, cat());
    for (const g of f.groups) for (const p of g.parts) p.gradients = gradientsOf(S, p.key).map((gp) => {
      const line = gradientLine(S, gp), gr = S.gradients[gp.key];
      return { key: gp.key, ...line, steps: gr ? gr.steps.map(shown2) : [] };
    });
    return JSON.stringify(f);
  }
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
  function room(settingsJson, opJson) {
    const S = adoptSettings(parse(settingsJson), cat()), op = parse(opJson);
    const own = S.roomOverrides[roomKey(op.f | 0, op.name)] || {};
    const size = (now) => [op.w ?? now?.w, op.l ?? now?.l];
    if (op.do === "rename") renameRoom(S, op.f | 0, op.name, op.orig, op.value);
    else if (op.do === "block" && (op.which === "accent" || op.which === "bar") && op.ref?.id) setRoomBlock(S, op.f | 0, op.name, op.which, op.ref);
    else if (op.do === "floor") setRoomFloor(S, op.f | 0, op.name, op.value || "");
    else if (op.do === "size") setRoomSize(S, op.f | 0, op.name, ...size(own.size));
    else if (op.do === "bsize") setBuildingSize(S, op.f | 0, op.name, ...size(own.bsize));
    else if (op.do === "allsize") setAllRoomSize(S, ...size(S.allRoomSize));
    else if (op.do === "recolor") recolorRooms(S, 1 + Math.abs(op.rot | 0) % recolorTurns);
    else if (op.do === "reset") resetRooms(S);
    else return null;
    return JSON.stringify(S);
  }
  var filtersFor = (S, extra = []) => [...FILTERS, ...extra].filter((f) => f.key !== "tier" || progressIndex(S, cat()) >= 0).map((f) => ({ key: f.key, label: f.label, hint: f.hint }));
  function gradient2(settingsJson, gdJson, opJson) {
    const S = adoptSettings(parse(settingsJson), cat()), op = parse(opJson);
    setProgress(progressIndex(S, cat()));
    let gd;
    if (op.open) {
      const part2 = GRADIENT_PARTS.find((p) => p.key === op.open);
      if (!part2) return null;
      gd = openGradient(S, cat(), part2);
    } else {
      const g = parse(gdJson);
      gd = { ...g, part: GRADIENT_PARTS.find((p) => p.key === g.part) };
      if (!gd.part) return null;
      resolveGradient(cat(), gd, busy);
      if (op.n != null) setGradientSteps(gd, op.n);
      else if (op.stop != null && op.ref?.id) setGradientStop(gd, op.stop | 0, op.ref);
      else if (op.remove != null) removeGradientStop(gd, op.remove | 0);
      else if (op.middle) addGradientMiddle(gd);
      else if (op.pin != null && op.ref?.id) pinGradientStep(gd, op.pin | 0, op.ref);
      else if (op.filter) setGradientFilter(gd, op.filter, op.on);
      else if (op.dir && gd.part.dirs.includes(op.dir)) gd.dir = op.dir;
      else if (op.blend && BLENDS[op.blend]) gd.blend = op.blend;
    }
    resolveGradient(cat(), gd, busy);
    const { part, steps, ...keep } = gd;
    const last = gd.stops.length - 1;
    return JSON.stringify({
      gd: { ...keep, part: part.key },
      view: {
        title: `Gradient for: ${part.label}`,
        hint: part.hint + ".",
        had: gd.had,
        n: gd.n,
        dir: gd.dir,
        blend: gd.blend,
        flat: !!part.flat,
        dirs: part.dirs.map((d) => [d, GRADIENT_DIRS[d]]),
        blends: Object.entries(BLENDS),
        stops: gd.stops.map((r, i) => ({ block: shown2(r), role: i === 0 ? "Start" : i === last ? "End" : "Middle" })),
        canAdd: gd.stops.length < 4,
        steps: steps.map((r, k) => ({ ...shown2(r), pinned: !!gd.pins[k] })),
        filters: filtersFor(S, [FAMILY]),
        on: gd.on,
        preview: gradientPreview(gd, S.seed)
      }
    });
  }
  function applyGradient2(settingsJson, gdJson) {
    const S = adoptSettings(parse(settingsJson), cat()), g = parse(gdJson);
    const gd = { ...g, part: GRADIENT_PARTS.find((p) => p.key === g.part) };
    if (!gd.part) return null;
    resolveGradient(cat(), gd, busy);
    applyGradient(S, gd);
    return JSON.stringify(S);
  }
  function removeGradient2(settingsJson, key) {
    const S = adoptSettings(parse(settingsJson), cat());
    removeGradient(S, key);
    return JSON.stringify(S);
  }
  var pgIn = (S, j) => {
    const p = parse(j);
    return {
      ...p,
      skip: new Set(p.skip || []),
      grads: new Set(p.grads || []),
      pins: Object.fromEntries(Object.entries(p.pins || {}).map(([k, r]) => [k, blockInfo(cat(), r)]).filter(([, r]) => r))
    };
  };
  var pgOut = (pg) => ({
    hex: pg.hex,
    scheme: pg.scheme,
    contrast: pg.contrast,
    on: pg.on,
    seed: pg.seed,
    skip: [...pg.skip],
    grads: [...pg.grads],
    pins: Object.fromEntries(Object.entries(pg.pins).map(([k, r]) => [k, { id: r.id, meta: r.meta | 0 }]))
  });
  function palette(settingsJson, pgJson, opJson) {
    const S = adoptSettings(parse(settingsJson), cat()), op = parse(opJson);
    setProgress(progressIndex(S, cat()));
    const pg = op.open ? openPalette(S, cat()) : pgIn(S, pgJson);
    if (op.hex != null) setPaletteHex(pg, op.hex);
    else if (op.scheme) setPaletteScheme(pg, op.scheme);
    else if (op.contrast && ["soft", "medium", "strong"].includes(op.contrast)) setPaletteContrast(pg, op.contrast);
    else if (op.shuffle) shufflePalette(pg);
    else if (op.from?.id) paletteFromBlock(cat(), pg, op.from);
    else if (op.pin && op.ref?.id) pinPalettePart(cat(), pg, op.pin, op.ref);
    else if (op.part) togglePalettePart(pg, op.part);
    else if (op.gradient) togglePaletteGradient(pg, op.gradient);
    else if (op.filter) setPaletteFilter(pg, op.filter, op.on);
    resolvePalette(cat(), pg, busy);
    const rows = paletteRows(S, cat(), pg), pv = palettePreview(S, cat(), pg);
    return JSON.stringify({
      pg: pgOut(pg),
      view: {
        hex: pg.hex,
        scheme: pg.scheme,
        contrast: pg.contrast,
        on: pg.on,
        apply: paletteApplyLabel(S),
        schemes: Object.entries(SCHEMES).map(([k, o]) => ({ key: k, label: o.label, hint: o.hint })),
        filters: filtersFor(S),
        parts: rows.parts.map((r) => ({ ...r, block: shown2(r.block) })),
        grads: rows.grads.map((g) => ({ ...g, steps: g.steps.map(shown2) })),
        preview: { cells: pv.cells.map((row) => row.map((b) => b ? b.color : null)), door: pv.door }
      }
    });
  }
  function applyPalette2(settingsJson, pgJson) {
    const S = adoptSettings(parse(settingsJson), cat()), pg = pgIn(S, pgJson);
    setProgress(progressIndex(S, cat()));
    resolvePalette(cat(), pg, busy);
    applyPalette(S, pg);
    return JSON.stringify(S);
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
      notes: resultNotes(S, cat(), r),
      rooms: JSON.stringify(roomsForm(S, cat(), r.plan)),
      light: JSON.stringify(lightLevels(r.stats)),
      problems: problems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights })
    };
  }
  return __toCommonJS(entry_exports);
})();
