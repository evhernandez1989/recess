// Circuit Lab: switches and bulbs, then logic gates, binary and adders.
// Every puzzle is a small circuit the player predicts, fixes or sets up.
import { sfx, say, unlockAudio } from './sound.js';
import { hud, introCard, pick, rand, shuffle, bump, wiggle, toast, confetti, timers } from './kit.js';

const ROUND = 6;
const LETTERS = 'ABCD';

// ---------- circuit models ----------
// Physical circuits: a series/parallel tree of switches between battery and bulb.
const S = (id) => ({ t: 's', id });
const ser = (...c) => ({ t: 'ser', c });
const par = (...c) => ({ t: 'par', c });
const spEval = (n, v) => (n.t === 's' ? !!v[n.id] : n.t === 'ser' ? n.c.every((k) => spEval(k, v)) : n.c.some((k) => spEval(k, v)));
const spIds = (n, out = []) => { if (n.t === 's') out.push(n.id); else n.c.forEach((k) => spIds(k, out)); return out; };

// Logic circuits: inputs, gates and output bulbs.
const GATE = {
  AND: (a) => a.every(Boolean), OR: (a) => a.some(Boolean), XOR: (a) => a.filter(Boolean).length % 2 === 1,
  NOT: (a) => !a[0], NAND: (a) => !a.every(Boolean), NOR: (a) => !a.some(Boolean),
};
function netEval(net, v) {
  const val = { ...v };
  for (const g of net.gates) val[g.id] = g.type === '?' ? false : GATE[g.type](g.in.map((s) => !!val[s]));
  return { val, out: net.outputs.map((o) => !!val[o.from]) };
}
// "(A AND B) OR C", for the label under the circuit and the grown-ups page.
function exprOf(net, id, top = true) {
  const g = net.gates.find((x) => x.id === id);
  if (!g) return id;
  if (g.type === 'NOT') return `NOT ${exprOf(net, g.in[0], false)}`;
  const s = g.in.map((x) => exprOf(net, x, false)).join(` ${g.type} `);
  return top ? s : `(${s})`;
}

// Small builder: gate('AND', 'A', 'B') returns an id; the net collects gates in order.
function build(inputs, fn, labels) {
  const gates = [];
  let k = 0;
  const g = (type, ...ins) => { const id = `g${k++}`; gates.push({ id, type, in: ins }); return id; };
  const outs = [].concat(fn(g));
  return { inputs, gates, outputs: outs.map((from, n) => ({ from, label: labels ? labels[n] : '' })) };
}
const one = (fn, n = 2) => build(LETTERS.slice(0, n).split(''), fn);
const halfAdder = () => build(['A', 'B'], (g) => [g('AND', 'A', 'B'), g('XOR', 'A', 'B')], ['Carry · 2', 'Sum · 1']);
const fullAdder = () => {
  const net = build(['A', 'B', 'C'], (g) => {
    const x = g('XOR', 'A', 'B'); const a = g('AND', 'A', 'B');
    const s = g('XOR', x, 'C'); const t = g('AND', x, 'C');
    return [g('OR', a, t), s];
  }, ['Carry · 2', 'Sum · 1']);
  net.y = { A: 0, B: 1, C: 3, g0: 0.5, g1: 1.5, g2: 0.9, g3: 2.6, g4: 2.2 };
  net.inputLabels = { C: 'Carry in' };
  return net;
};

const randStates = (ids) => Object.fromEntries(ids.map((id) => [id, Math.random() < 0.5]));
const valueOf = (outs) => outs.reduce((n, b) => n * 2 + (b ? 1 : 0), 0);

// ---------- puzzle makers ----------
// Predict: switches are set, will the bulb light? Answers alternate yes/no.
function predict(model, i) {
  const ids = model.sp ? spIds(model.sp) : model.net.inputs;
  const want = Math.random() < 0.5;
  let v;
  for (let t = 0; t < 40; t++) { v = randStates(ids); if (litOf(model, v)[0] === want) break; }
  return { ...model, mode: 'predict', v };
}
// Fix: the bulb is off; flipping one switch will light it.
function fix(model) {
  const ids = model.sp ? spIds(model.sp) : model.net.inputs;
  for (let t = 0; t < 80; t++) {
    const v = randStates(ids);
    if (litOf(model, v)[0]) continue;
    if (ids.some((id) => litOf(model, { ...v, [id]: !v[id] })[0])) return { ...model, mode: 'fix', v };
  }
  return predict(model, 0);
}
// Target: set the switches so the outputs match, then test.
function target(model, goal) {
  const ids = model.sp ? spIds(model.sp) : model.net.inputs;
  let v;
  for (let t = 0; t < 40; t++) { v = randStates(ids); if (!same(litOf(model, v), goal)) break; }
  return { ...model, mode: 'target', v, goal };
}
// Read: switches are set; which number do the lights show?
function read(model, max) {
  const v = randStates(model.net.inputs);
  const a = valueOf(litOf(model, v));
  return { ...model, mode: 'read', v, answer: a, options: shuffle([...new Set([a, ...shuffle([...Array(max + 1).keys()])])].slice(0, 4)).sort((x, y) => x - y) };
}
const same = (a, b) => a.length === b.length && a.every((x, n) => x === b[n]);
const litOf = (m, v) => (m.sp ? [spEval(m.sp, v)] : netEval(m.net, v).out);
const sp = (tree, label) => ({ sp: tree, label });
const nt = (net) => ({ net, label: exprOf(net, net.outputs[0].from) });

// A goal for an adder: a number its outputs can show (2 bits).
function adderGoal(model) {
  const n = model.net.inputs.length;
  const reach = new Set();
  for (let m = 0; m < 1 << n; m++) {
    const v = Object.fromEntries(model.net.inputs.map((id, k) => [id, !!(m & (1 << k))]));
    reach.add(valueOf(litOf(model, v)));
  }
  const num = pick([...reach]);
  return { num, goal: [num >= 2, num % 2 === 1] };
}

// Pick the gate: a truth table, a circuit with a missing gate.
function slot(i) {
  if (i < 3) {
    const type = pick(['AND', 'OR', 'XOR', 'NAND', 'NOR']);
    const net = one((g) => g('?', 'A', 'B'));
    return { net, mode: 'slot', answer: type, options: ['AND', 'OR', 'XOR', 'NAND', 'NOR'], label: `${type} gate`, table: table(net, type) };
  }
  const opts = ['AND', 'OR', 'XOR'];
  for (;;) {
    const t1 = pick(opts); const t2 = pick(opts); const hole = rand(0, 1);
    const real = (types) => one((g) => g(types[1], g(types[0], 'A', 'B'), 'C'), 3);
    const truth = tableRows(real([t1, t2]));
    const fits = opts.filter((o) => same(tableRows(real(hole ? [t1, o] : [o, t2])).map((r) => r.y), truth.map((r) => r.y)));
    if (fits.length !== 1) continue;
    const net = real(hole ? [t1, '?'] : ['?', t2]);
    return { net, mode: 'slot', answer: hole ? t2 : t1, options: opts, label: exprOf(real([t1, t2]), 'g1'), table: truth };
  }
}
function tableRows(net) {
  const ids = net.inputs;
  return [...Array(1 << ids.length).keys()].map((m) => {
    const v = Object.fromEntries(ids.map((id, k) => [id, !!(m & (1 << (ids.length - 1 - k)))]));
    return { v, y: netEval(net, v).out[0] };
  });
}
function table(net, type) {
  const real = { ...net, gates: net.gates.map((g) => (g.type === '?' ? { ...g, type } : g)) };
  return tableRows(real);
}

// ---------- levels ----------
const TT = (type) => `<table class="tt"><tr><th>A</th><th>B</th><th>${type}</th></tr>${[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td><td>${GATE[type]([a, b].map(Boolean)) ? 1 : 0}</td></tr>`).join('')}</table>`;

export const CIRCUIT_LEVELS = [
  { name: 'Switches in a row', art: '💡', why: 'In a row, every switch must be closed.',
    tip: 'Electricity needs a complete loop from the battery, through the bulb and back. With switches in a row, every switch must be closed to light the bulb.',
    make: (i) => { const n = i < 3 ? 2 : 3; const m = sp(ser(...LETTERS.slice(0, n).split('').map(S)), `${n} in a row`); return i % 3 === 2 ? fix(m) : predict(m, i); } },
  { name: 'Side by side', art: '💡', why: 'Side by side, one closed switch is enough.',
    tip: 'Switches side by side give electricity more than one path. If any one of them is closed, the bulb lights.',
    make: (i) => { const n = i < 3 ? 2 : 3; const m = sp(par(...LETTERS.slice(0, n).split('').map(S)), `${n} side by side`); return i % 3 === 2 ? fix(m) : predict(m, i); } },
  { name: 'Mixed circuits', art: '🔋', why: 'The bulb lights if any path has all its switches closed.',
    tip: 'Follow every path from the battery to the bulb. The bulb lights if at least one path has every switch on it closed.',
    make: (i) => {
      const m = pick([
        sp(ser(par(S('A'), S('B')), S('C')), '(A or B) then C'), sp(par(ser(S('A'), S('B')), S('C')), '(A then B) or C'),
        sp(ser(S('A'), par(S('B'), S('C'))), 'A then (B or C)'), sp(par(ser(S('A'), S('B')), ser(S('C'), S('D'))), '(A then B) or (C then D)'),
      ]);
      return i % 2 ? fix(m) : predict(m, i >> 1);
    } },
  { name: 'AND gate', art: TT('AND'), why: 'AND is 1 only when every input is 1.',
    tip: 'Engineers draw switches in a row as an AND gate. 1 means on and 0 means off. An AND gate outputs 1 only when all of its inputs are 1.',
    make: (i) => { const m = nt(i < 3 ? one((g) => g('AND', 'A', 'B')) : one((g) => g('AND', g('AND', 'A', 'B'), 'C'), 3)); return i % 3 === 2 ? fix(m) : predict(m, i); } },
  { name: 'OR gate', art: TT('OR'), why: 'OR is 1 when any input is 1.',
    tip: 'Switches side by side become an OR gate. It outputs 1 when any input is 1, and 0 only when all are 0.',
    make: (i) => { const m = nt(i < 3 ? one((g) => g('OR', 'A', 'B')) : one((g) => g('OR', g('OR', 'A', 'B'), 'C'), 3)); return i % 3 === 2 ? fix(m) : predict(m, i); } },
  { name: 'NOT gate', art: '<table class="tt"><tr><th>A</th><th>NOT</th></tr><tr><td>0</td><td>1</td></tr><tr><td>1</td><td>0</td></tr></table>', why: 'NOT flips its input: 1 becomes 0.',
    tip: 'A NOT gate flips its input: 1 becomes 0 and 0 becomes 1. The little circle on its tip means "flip". NOT after AND is called NAND.',
    make: (i) => {
      const m = nt(pick([one((g) => g('NOT', 'A'), 1), one((g) => g('AND', 'A', g('NOT', 'B'))), one((g) => g('OR', g('NOT', 'A'), 'B')), one((g) => g('NOT', g('AND', 'A', 'B')))]));
      return i % 2 ? target(m, [Math.random() < 0.6]) : predict(m, i >> 1);
    } },
  { name: 'XOR gate', art: TT('XOR'), why: 'XOR is 1 when the inputs are different.',
    tip: 'XOR means "exclusive or": 1 when the inputs are different, 0 when they match. Chain XORs and the bulb tells you whether an odd number of switches are on.',
    make: (i) => { const m = nt(i < 3 ? one((g) => g('XOR', 'A', 'B')) : one((g) => g('XOR', g('XOR', 'A', 'B'), 'C'), 3)); return i % 3 === 2 ? fix(m) : predict(m, i); } },
  { name: 'Gate chains', art: '🔗', why: 'Work left to right, one gate at a time.',
    tip: 'Work left to right: find each gate\'s output, then feed it into the next gate. Engineers call this tracing the circuit.',
    make: (i) => {
      const t = () => pick(['AND', 'OR', 'XOR']);
      const m = nt(pick([
        one((g) => g(t(), g(t(), 'A', 'B'), 'C'), 3),
        one((g) => g(t(), g(t(), 'A', 'B'), g('NOT', 'C')), 3),
        one((g) => g('NOT', g(t(), g(t(), 'A', 'B'), 'C')), 3),
      ]));
      return i % 2 ? target(m, [Math.random() < 0.5]) : predict(m, i >> 1);
    } },
  { name: 'Binary switches', art: '🔢', why: 'Add the values of the switches that are on.',
    tip: 'Computers count with switches. Each switch is worth double the one to its right: 8, 4, 2, 1. Add up the switches that are on. 1 0 1 1 is 8 + 2 + 1 = 11.',
    make: (i) => {
      const bits = i < 4 ? 4 : 5;
      const max = (1 << bits) - 1;
      if (i % 2 === 0) return { mode: 'binmake', bits, num: rand(1, max), v: {}, label: 'binary numbers' };
      const v = {}; let num = 0;
      while (!num) { num = rand(1, max); }
      for (let k = 0; k < bits; k++) v[k] = !!(num & (1 << k));
      const opts = new Set([num]);
      while (opts.size < 4) { const x = num ^ (1 << rand(0, bits - 1)); if (x > 0) opts.add(x); else opts.add(rand(1, max)); }
      return { mode: 'binread', bits, num, v, options: [...opts].sort((a, b) => a - b), label: 'binary numbers' };
    } },
  { name: 'Half adder', art: '➕', why: 'XOR makes the sum, AND makes the carry. 1 + 1 = 10 in binary.',
    tip: 'Two gates can add! XOR gives the sum and AND gives the carry. 1 + 1 = 2, which is 10 in binary: carry 1, sum 0. The carry bulb is worth 2.',
    make: (i) => {
      const m = { net: halfAdder(), label: 'half adder', numeric: true };
      if (i % 2) return read(m, 2);
      const { num, goal } = adderGoal(m);
      return { ...target(m, goal), num };
    } },
  { name: 'Pick the gate', art: '❓', why: 'Check each row of the table against the gate.',
    tip: 'A truth table lists a circuit\'s output for every input. Find the gate that matches every row. NAND is NOT AND, and NOR is NOT OR.',
    make: (i) => slot(i) },
  { name: 'Full adder', art: '🧮', why: 'Count the 1s going in: the carry is worth 2, the sum is worth 1.',
    tip: 'A full adder adds three bits: A, B and a carry from the column before. Chain full adders side by side and you can add numbers of any size. That is how a computer chip adds.',
    make: (i) => {
      const m = { net: fullAdder(), label: 'full adder', numeric: true };
      if (i % 2) return read(m, 3);
      const { num, goal } = adderGoal(m);
      return { ...target(m, goal), num };
    } },
];

// ---------- drawing ----------
const OFF = 'w', ON = 'w on';

// Series/parallel circuits drawn like the real thing.
function spSize(n) {
  if (n.t === 's') return { w: 110, up: 44, down: 40 };
  const cs = n.c.map(spSize);
  if (n.t === 'ser') return { w: cs.reduce((a, c) => a + c.w, 0), up: Math.max(...cs.map((c) => c.up)), down: Math.max(...cs.map((c) => c.down)), cs };
  const ys = [0];
  for (let k = 1; k < cs.length; k++) ys.push(ys[k - 1] + cs[k - 1].down + 24 + cs[k].up);
  return { w: Math.max(...cs.map((c) => c.w)) + 60, up: cs[0].up, down: ys[ys.length - 1] + cs[cs.length - 1].down, cs, ys };
}
function spDraw(n, x, cy, v, cls, hits) {
  const sz = spSize(n);
  if (n.t === 's') {
    const closed = !!v[n.id];
    hits.push(n.id);
    return `<g class="sw${closed ? ' closed' : ''}" data-sw="${n.id}">
      <path class="${cls}" d="M${x} ${cy}H${x + 28}M${x + 82} ${cy}H${x + 110}"/>
      <circle class="post" cx="${x + 30}" cy="${cy}" r="6"/><circle class="post" cx="${x + 80}" cy="${cy}" r="6"/>
      <line class="lever" x1="${x + 30}" y1="${cy}" x2="${closed ? x + 80 : x + 72}" y2="${closed ? cy : cy - 34}"/>
      <text class="swl" x="${x + 55}" y="${cy + 32}">${n.id}</text>
      <rect class="hit" x="${x + 8}" y="${cy - 44}" width="94" height="84" rx="14"/>
    </g>`;
  }
  if (n.t === 'ser') {
    let s = ''; let xx = x;
    n.c.forEach((c, k) => { s += spDraw(c, xx, cy, v, cls, hits); xx += sz.cs[k].w; });
    return s;
  }
  const yl = cy + sz.ys[sz.ys.length - 1];
  let s = `<path class="${cls}" d="M${x} ${cy}H${x + 30}M${x + 30} ${cy}V${yl}M${x + sz.w - 30} ${cy}V${yl}M${x + sz.w - 30} ${cy}H${x + sz.w}"/>`;
  n.c.forEach((c, k) => {
    const y = cy + sz.ys[k];
    s += spDraw(c, x + 30, y, v, cls, hits);
    if (sz.cs[k].w < sz.w - 60) s += `<path class="${cls}" d="M${x + 30 + sz.cs[k].w} ${y}H${x + sz.w - 30}"/>`;
  });
  return s;
}
function bulb(x, y, lit, label = '', ghost = null) {
  return `<g class="bulb${lit ? ' lit' : ''}">
    ${ghost != null ? `<circle class="goal ${ghost ? 'want-on' : 'want-off'}" cx="${x}" cy="${y}" r="33"/>` : ''}
    <circle class="glass" cx="${x}" cy="${y}" r="24"/>
    <path class="fil" d="M${x - 9} ${y + 6}l5-10 4 8 4-8 5 10"/>
    ${label ? `<text class="bl" x="${x}" y="${y + 48}">${label}</text>` : ''}
  </g>`;
}
function drawSp(p, v, lit) {
  const sz = spSize(p.sp);
  const x0 = 120, cy = 30 + sz.up, yb = cy + sz.down + 70, xr = x0 + sz.w + 70;
  const cls = lit ? ON : OFF;
  const hits = [];
  const net = spDraw(p.sp, x0, cy, v, cls, hits);
  const ym = (cy + yb) / 2;
  const svg = `<svg class="circ" viewBox="0 0 ${xr + 60} ${yb + 24}" role="img" aria-label="Circuit">
    <path class="${cls}${lit ? ' flow' : ''}" d="M${x0} ${cy}H60V${ym - 16}M60 ${ym + 10}V${yb}H${xr}V${ym + 26}M${xr} ${ym - 26}V${cy}H${x0 + sz.w}"/>
    <line class="bat-l" x1="36" y1="${ym - 10}" x2="84" y2="${ym - 10}"/><line class="bat-s" x1="48" y1="${ym + 6}" x2="72" y2="${ym + 6}"/>
    <text class="batt" x="96" y="${ym - 4}">+</text>
    ${net}
    ${bulb(xr, ym, lit)}
  </svg>`;
  return svg;
}

// Logic diagrams: inputs on the left, gates in columns, bulbs on the right.
const GATE_PATH = {
  AND: 'M0 0H34A30 30 0 0 1 34 60H0Z',
  OR: 'M-4 0Q18 30 -4 60Q46 60 70 30Q46 0 -4 0Z',
  XOR: 'M2 0Q22 30 2 60Q50 60 70 30Q50 0 2 0Z',
  NOT: 'M2 6L54 30L2 54Z',
};
function drawNet(p, v, powered, slotFill) {
  const net = p.net;
  const realNet = slotFill ? { ...net, gates: net.gates.map((g) => (g.type === '?' ? { ...g, type: slotFill } : g)) } : net;
  const val = netEval(realNet, v).val;
  const depth = {};
  net.inputs.forEach((id) => { depth[id] = 0; });
  net.gates.forEach((g) => { depth[g.id] = 1 + Math.max(...g.in.map((s) => depth[s])); });
  const maxD = Math.max(0, ...net.gates.map((g) => depth[g.id]));
  const GAP = 110, COL = 170;
  const y = {};
  net.inputs.forEach((id, k) => { y[id] = 60 + (net.y?.[id] ?? k) * GAP; });
  // Gates sit between their inputs; push apart any that land too close.
  for (let d = 1; d <= maxD; d++) {
    const col = net.gates.filter((g) => depth[g.id] === d);
    col.forEach((g) => { y[g.id] = net.y?.[g.id] != null ? 60 + net.y[g.id] * GAP : g.in.reduce((a, s) => a + y[s], 0) / g.in.length; });
    col.sort((a, b) => y[a.id] - y[b.id]);
    for (let k = 1; k < col.length; k++) if (y[col[k].id] - y[col[k - 1].id] < 100) y[col[k].id] = y[col[k - 1].id] + 100;
  }
  const gx = (g) => 210 + (depth[g.id] - 1) * COL;
  const outPt = (id) => { if (net.inputs.includes(id)) return [104, y[id]]; const g = net.gates.find((q) => q.id === id); return [gx(g) + (g.type === 'NAND' || g.type === 'NOR' ? 78 : 72), y[id]]; };
  const wcls = (id) => (powered && val[id] ? ON : OFF);
  // Each signal gets its own vertical lane before a column of gates, so wires
  // never share a vertical run; a dot marks where one signal splits.
  const lanes = {};
  for (let d = 1; d <= maxD + 1; d++) {
    const srcs = [...new Set((d <= maxD ? net.gates.filter((g) => depth[g.id] === d).flatMap((g) => g.in) : net.outputs.map((o) => o.from)))];
    srcs.sort((a, b) => y[a] - y[b]);
    const colX = d <= maxD ? 210 + (d - 1) * COL : 210 + maxD * COL + 36;
    srcs.forEach((src, k) => { lanes[`${d}:${src}`] = colX - 22 - (srcs.length - 1 - k) * 18; });
  }
  let wires = '';
  const used = {};
  const wire = (from, tx, ty, d) => {
    const [sx, sy] = outPt(from);
    if (sy === ty) { wires += `<path class="${wcls(from)}" d="M${sx} ${sy}H${tx}"/>`; return; }
    const xm = Math.max(sx + 10, lanes[`${d}:${from}`] ?? tx - 20);
    wires += `<path class="${wcls(from)}" d="M${sx} ${sy}H${xm}V${ty}H${tx}"/>`;
    const key = `${d}:${from}`;
    if (used[key]) wires += `<circle class="dot${powered && val[from] ? ' on' : ''}" cx="${xm}" cy="${sy}" r="6"/>`;
    used[key] = true;
  };
  let gates = '';
  net.gates.forEach((g) => {
    const x = gx(g), yy = y[g.id];
    const pins = g.in.length === 1 ? [yy] : [yy - 16, yy + 16];
    g.in.forEach((s, k) => wire(s, x + (g.type === 'OR' || g.type === 'XOR' || g.type === 'NOR' ? 8 : 0), pins[k], depth[g.id]));
    const type = g.type === '?' ? slotFill || '?' : g.type;
    const base = type === 'NAND' ? 'AND' : type === 'NOR' ? 'OR' : type;
    const bubble = type === 'NOT' || type === 'NAND' || type === 'NOR';
    gates += `<g class="gate${g.type === '?' ? ' slot' : ''}${powered && val[g.id] ? ' hot' : ''}" transform="translate(${x} ${yy - 30})">
      ${type === '?' ? '<rect class="gbody q" x="0" y="0" width="70" height="60" rx="10"/><text class="gq" x="35" y="40">?</text>'
        : `${base === 'XOR' ? '<path class="gline" d="M-8 0Q12 30 -8 60"/>' : ''}<path class="gbody" d="${GATE_PATH[base]}"/>${bubble ? `<circle class="gbody" cx="${base === 'NOT' ? 61 : 70}" cy="30" r="6"/>` : ''}<text class="gt" x="${base === 'NOT' ? 20 : 28}" y="35">${type}</text>`}
    </g>`;
  });
  const xo = 210 + maxD * COL + 60;
  let outs = '';
  net.outputs.forEach((o, k) => {
    const yy = y[o.from];
    o._y = yy;
    wire(o.from, xo - 24, yy, maxD + 1);
    outs += bulb(xo, yy, powered && val[o.from], o.label, p.mode === 'target' && p.num == null ? p.goal[k] : null);
  });
  let ins = '';
  net.inputs.forEach((id) => {
    const on = !!v[id];
    ins += `<g class="tog${on ? ' on' : ''}" data-sw="${id}">
      <text class="tl" x="22" y="${y[id] + 8}">${net.inputLabels?.[id] ? '' : id}</text>
      ${net.inputLabels?.[id] ? `<text class="tl sm" x="70" y="${y[id] - 30}">${net.inputLabels[id]}</text>` : ''}
      <rect class="pill" x="40" y="${y[id] - 20}" width="62" height="40" rx="20"/>
      <circle class="knob" cx="${on ? 82 : 60}" cy="${y[id]}" r="15"/>
      <text class="tv" x="${on ? 58 : 84}" y="${y[id] + 6}">${on ? 1 : 0}</text>
      <rect class="hit" x="8" y="${y[id] - 34}" width="104" height="68" rx="14"/>
    </g>`;
  });
  const ys = Object.values(y);
  const h = Math.max(...ys) + 80;
  return `<svg class="circ net" viewBox="0 0 ${xo + 90} ${h}" role="img" aria-label="Logic circuit">${wires}${gates}${ins}${outs}</svg>`;
}

function drawBinary(p, v, show) {
  const bits = [...Array(p.bits).keys()].reverse();
  const total = bits.reduce((a, k) => a + (v[k] ? 1 << k : 0), 0);
  return `<div class="bin">
    <div class="bits">${bits.map((k) => `<button class="bit${v[k] ? ' on' : ''}" data-bit="${k}" ${p.mode === 'binread' ? 'disabled' : ''}>
      <span class="pv">${1 << k}</span><span class="led"></span><span class="bv">${v[k] ? 1 : 0}</span></button>`).join('')}</div>
    <div class="binout">${p.mode === 'binmake' ? `<span class="want">Make <b>${p.num}</b></span>${show ? `<span class="got">= ${total}</span>` : ''}` : ''}</div>
  </div>`;
}

// ---------- the game ----------
// Ages 3–5: one or two switches, spoken prompts, picture buttons.
export const CIRCUIT_TAP = [
  { name: 'Light the bulb', art: '💡', why: 'Tap the switch to close the gap!',
    tip: 'Electricity goes round and round in a loop. Close the switch to finish the loop and light the bulb!',
    make: () => fix(sp(ser(S('A')), 'one switch')) },
  { name: 'Two switches', art: '💡', why: 'Both switches must be on.',
    tip: 'With two switches in a row, both must be on for the bulb to light.',
    make: () => fix(sp(ser(S('A'), S('B')), 'two in a row')) },
  { name: 'Will it light?', art: '🤔', why: 'Follow the wire. Is there a gap?',
    tip: 'Look at the switches. Is the loop closed all the way round? Then the bulb lights!',
    make: (i) => predict(sp(ser(...LETTERS.slice(0, i < 3 ? 1 : 2).split('').map(S)), 'in a row'), i) },
  { name: 'Two paths', art: '🛤️', why: 'With two paths, one closed switch is enough.',
    tip: 'Now the electricity has two paths. Just one switch on is enough to light the bulb!',
    make: (i) => { const m = sp(par(S('A'), S('B')), 'side by side'); return i % 2 ? fix(m) : predict(m, i); } },
  { name: 'Switch it on', art: '⚡', why: 'Turn on the switches so the loop is closed.',
    tip: 'Turn on the right switches, then press the lightning to test your circuit.',
    make: (i) => target(sp(i % 2 ? par(S('A'), S('B')) : ser(S('A'), S('B')), 'set switches'), [true]) },
];

export function playCircuit(root, { level, levelNo, track, onExit, onDone }) {
  const tap = track === 'tap';
  const puzzles = [...Array(ROUND).keys()].map((i) => level.make(i));

  root.innerHTML = `
  <section class="play circuit">
    ${hud({ levelNo, levelName: level.name, dots: ROUND })}
    <div class="lab">
      <p class="ask" aria-live="polite"></p>
      <div class="board"></div>
      <p class="expr"></p>
      <p class="why" aria-live="polite"></p>
      <div class="cbar" role="group"></div>
      <div class="toast" aria-live="assertive"></div>
    </div>
    <div class="overlay"></div>
  </section>`;

  const $ = (s) => root.querySelector(s);
  const ask = $('.ask'), board = $('.board'), expr = $('.expr'), why = $('.why'), bar = $('.cbar'), toastEl = $('.toast'), overlay = $('.overlay');
  const lab = $('.lab');
  const dots = [...root.querySelectorAll('.dots li')];
  const T = timers();
  let dead = false, busy = true, i = -1, cur = null, v = {}, missHere = 0, firstTry = 0, mistakes = 0, powered = false, slotFill = null;
  const missed = [];

  const art = /^</.test(level.art) ? level.art : `<span class="big-emoji">${level.art}</span>`;
  overlay.innerHTML = introCard({ levelNo, name: level.name, tip: level.tip, art: `<div class="lab-art">${art}</div>` });
  if (tap) { root.querySelector('.play').classList.add('tap'); T.later(() => say(level.tip), 300); }

  root.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onKey);

  function cleanup() { dead = true; T.stopAll(); window.removeEventListener('keydown', onKey); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  function start() { overlay.hidden = true; T.later(next, 200); }

  function onKey(e) {
    if (!overlay.hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); unlockAudio(); start(); }
  }

  function onPointer(e) {
    const el = e.target.closest('button, [data-sw]');
    if (!el) return;
    unlockAudio();
    e.preventDefault();
    const act = el.dataset.act;
    if (act === 'exit') { cleanup(); onExit(); return; }
    if (act === 'go') { sfx.tap(); start(); return; }
    if (busy) return;
    if (el.dataset.sw != null) { flip(el.dataset.sw); return; }
    if (el.dataset.bit != null) { flipBit(Number(el.dataset.bit)); return; }
    if (act === 'yes' || act === 'no') { judge((act === 'yes') === litOf(cur, v)[0], el); return; }
    if (act === 'test') { test(); return; }
    if (el.dataset.opt != null) { choose(el.dataset.opt, el); }
  }

  const TAP_PROMPT = { predict: 'Will the bulb light up?', fix: 'Tap a switch to light the bulb!', target: 'Turn on the switches, then press the lightning!' };
  const PROMPT = {
    predict: () => 'Will the bulb light?',
    fix: () => 'Flip one switch to light the bulb.',
    target: () => (cur.num != null ? `Set ${cur.net.inputs.length > 2 ? 'A, B and the carry' : 'A and B'} so the lights show ${cur.num}.` : cur.goal[0] ? 'Set the switches to light the bulb.' : 'Set the switches so the bulb stays dark.'),
    read: () => 'What number will the lights show?',
    slot: () => 'Which gate makes this truth table true?',
    binmake: () => 'Flip switches to make the number.',
    binread: () => 'What number is this?',
  };

  function next() {
    if (dead) return;
    i += 1;
    dots.forEach((d, n) => d.classList.toggle('now', n === i));
    if (i >= ROUND) { finish(); return; }
    cur = puzzles[i];
    v = { ...cur.v };
    missHere = 0; powered = false; slotFill = null;
    why.textContent = '';
    ask.textContent = tap ? TAP_PROMPT[cur.mode] : PROMPT[cur.mode]();
    if (tap) say(ask.textContent);
    lab.dataset.mode = cur.mode;
    draw();
    controls();
    board.classList.remove('in'); void board.offsetWidth; board.classList.add('in');
    busy = false;
  }

  function draw() {
    const lit = cur.sp ? (powered && spEval(cur.sp, v)) : false;
    if (cur.mode === 'binmake' || cur.mode === 'binread') board.innerHTML = drawBinary(cur, v, powered);
    else if (cur.sp) board.innerHTML = drawSp(cur, v, lit);
    else board.innerHTML = drawNet(cur, v, powered, slotFill) + (cur.table ? tableHtml(cur) : '');
    board.classList.toggle('tappable', ['fix', 'target', 'binmake'].includes(cur.mode));
    expr.textContent = cur.net && cur.mode !== 'slot' && !cur.numeric ? `Bulb = ${cur.label}` : '';
  }

  function tableHtml(p) {
    const ids = p.net.inputs;
    return `<table class="tt big"><tr>${ids.map((id) => `<th>${id}</th>`).join('')}<th>Out</th></tr>${p.table.map((r) => `<tr>${ids.map((id) => `<td>${r.v[id] ? 1 : 0}</td>`).join('')}<td class="o">${r.y ? 1 : 0}</td></tr>`).join('')}</table>`;
  }

  function controls() {
    const m = cur.mode;
    if (m === 'predict' && tap) bar.innerHTML = '<button class="btn btn-green big-ico" data-act="yes" aria-label="Yes, it lights">💡</button><button class="btn btn-blue big-ico" data-act="no" aria-label="No, it stays dark">🌑</button>';
    else if (m === 'target' && tap) bar.innerHTML = '<button class="btn btn-green big-ico" data-act="test" aria-label="Test it">⚡</button>';
    else if (m === 'predict') bar.innerHTML = '<button class="btn btn-green" data-act="yes">💡 Yes, it lights</button><button class="btn btn-blue" data-act="no">No, it stays dark</button>';
    else if (m === 'target' || m === 'binmake') bar.innerHTML = '<button class="btn btn-green" data-act="test">⚡ Test it</button>';
    else if (m === 'read') bar.innerHTML = cur.options.map((n) => `<button class="choice sm" data-opt="${n}">${n}</button>`).join('');
    else if (m === 'binread') bar.innerHTML = cur.options.map((n) => `<button class="choice sm" data-opt="${n}">${n}</button>`).join('');
    else if (m === 'slot') bar.innerHTML = cur.options.map((n) => `<button class="btn btn-ghost gatebtn" data-opt="${n}">${n}</button>`).join('');
    else bar.innerHTML = '<span class="hintline">Tap a switch.</span>';
  }

  function flip(id) {
    const m = cur.mode;
    if (m !== 'fix' && m !== 'target') return;
    v[id] = !v[id];
    powered = false;
    sfx.key();
    if (m === 'fix') {
      powered = true;
      draw();
      busy = true;
      if (litOf(cur, v)[0]) { win(); } else {
        miss(); T.later(() => { v[id] = !v[id]; powered = false; draw(); busy = false; }, 900);
      }
      return;
    }
    draw();
  }
  function flipBit(k) {
    if (cur.mode !== 'binmake') return;
    v[k] = !v[k]; powered = false; sfx.key(); draw();
  }

  function test() {
    busy = true;
    powered = true;
    draw();
    sfx.shoot();
    let ok;
    if (cur.mode === 'binmake') ok = [...Array(cur.bits).keys()].reduce((a, k) => a + (v[k] ? 1 << k : 0), 0) === cur.num;
    else ok = same(litOf(cur, v), cur.goal);
    T.later(() => { if (ok) win(); else { miss(); powered = false; T.later(() => { draw(); busy = false; }, 900); } }, 450);
  }

  function judge(ok, btn) {
    busy = true;
    powered = true;
    draw();
    if (ok) { btn.classList.add('right'); win(); } else { wiggle(btn); miss(); T.later(() => { powered = false; draw(); busy = false; }, 1100); }
  }

  function choose(opt, btn) {
    const m = cur.mode;
    busy = true;
    let ok;
    if (m === 'slot') { ok = opt === cur.answer; if (ok) { slotFill = opt; powered = false; draw(); } }
    else ok = Number(opt) === (m === 'read' ? cur.answer : cur.num);
    if (m === 'read' && ok) { powered = true; draw(); }
    if (ok) { btn.classList.add('right'); win(); } else {
      wiggle(btn); btn.classList.add('nope'); btn.disabled = true; miss(); busy = false;
      if (missHere >= 2) bar.querySelector(`[data-opt="${m === 'slot' ? cur.answer : m === 'read' ? cur.answer : cur.num}"]`)?.classList.add('glow');
    }
  }

  function win() {
    if (missHere === 0) firstTry += 1; else missed.push(cur.label);
    dots[i].classList.add('made');
    sfx.swish();
    toast(toastEl, pick(['It works!', 'Powered up!', 'Nice wiring!', 'Correct!', 'Engineer!']));
    if (cur.sp || cur.net) { const b = board.querySelector('.bulb.lit'); if (b) { const r = lab.getBoundingClientRect(), q = b.getBoundingClientRect(); confetti(lab, q.left - r.left + q.width / 2, q.top - r.top + q.height / 2, 12); } }
    if (cur.mode === 'binmake' || cur.mode === 'binread') bump(board.querySelector('.bits'));
    why.textContent = '';
    if (tap) say(pick(['It lights up!', 'You did it!', 'Bright!']));
    T.later(next, 1300);
  }
  function miss() {
    mistakes += 1; missHere += 1;
    sfx.oops();
    why.textContent = level.why;
    if (tap) say(level.why);
    wiggle(board);
  }

  function finish() {
    busy = true;
    cleanup();
    const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
    onDone({ stars, made: firstTry, total: ROUND, missed, extra: [{ v: mistakes, label: mistakes === 1 ? 'short circuit' : 'short circuits' }] });
  }

  return cleanup;
}
