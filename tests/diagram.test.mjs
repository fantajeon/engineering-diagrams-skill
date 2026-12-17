import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  examples,
  validate,
  normalize,
  timeline,
  render,
  pose,
  parts,
} from '../skills/engineering-diagrams/kit/diagram.mjs';
const { icons, license } = JSON.parse(
  readFileSync(new URL('../skills/engineering-diagrams/kit/library.json', import.meta.url)),
);
const demo = examples['가속기 데이터 경로'];
test('offline library and component symbols', () => {
  assert.equal(Object.keys(parts).length, 32);
  assert.equal(Object.keys(icons).length, 6991);
  for (const [, k] of Object.values(parts)) assert.ok(icons[k], k);
  for (const s of Object.values(icons))
    assert.doesNotMatch(s, /<script|href=|url\(|<image|<foreignObject|\son\w+=/i);
});
test('static vector exports omit editor and motion; SMIL carries no script', () => {
  for (const d of Object.values(examples)) {
    validate(d, icons);
    const still = render(d, icons, license),
      motion = render(d, icons, license, true);
    assert.doesNotMatch(still, /<animate|<script|data-pin|undefined|NaN/);
    assert.doesNotMatch(motion, /<script|<image|<foreignObject|NaN|undefined/);
    assert.match(still, /Paweł Kuna/);
    if (d.edges.length || d.nodes.some((n) => n.bits)) assert.match(motion, /<animateTransform/);
    if (d.nodes.length && !d.edges.length && !d.nodes.some((n) => n.bits))
      assert.doesNotMatch(motion, /<animate/);
  }
});
test('two simultaneous paths, one bar; hidden endpoints remove paths', () => {
  const d = structuredClone(demo);
  assert.equal(timeline(d).frames, 120);
  d.edges[1].step = 1;
  assert.equal(timeline(d).frames, 96);
  d.layers[2].show = false;
  assert.equal(timeline(d).edges.length, 1);
  assert.doesNotMatch(render(d, icons, license, true), /HBM|SRAM/);
});
test('slow start, peak, contact and recovery', () => {
  assert.equal(pose(2).pull, -5);
  assert.equal(pose(3).progress, 0);
  assert.ok(pose(11).progress - pose(10).progress > pose(4).progress - pose(3).progress);
  assert.equal(pose(18).progress, 1);
  assert.ok(pose(18).stretch < 1);
  assert.equal(pose(23).stretch, 1);
});
test('no executable text from labels; missing endpoint rejected', () => {
  const d = normalize({ nodes: [{ id: 'x', name: '</text><script>1</script>', icon: 'brand-docker' }] });
  validate(d, icons);
  assert.doesNotMatch(render(d, icons, license), /<script>/);
  d.edges.push({ id: 'f', from: 'x', to: 'none', step: 1, color: 'teal', layer: 'main', label: '' });
  assert.throws(() => validate(d, icons), /연결/);
});
test('waveform values align to rising edge and share an axis', () => {
  const d = structuredClone(examples['디지털 타이밍']);
  const [clk, valid, ready, transfer] = d.nodes.map((n) => n.bits);
  assert.equal(timeline(d).frames, 96);
  for (let i = 1; i < clk.length; i++)
    assert.equal(
      transfer[i],
      clk[i - 1] === '0' && clk[i] === '1' && ready[i] === '1' && valid[i] === '1' ? '1' : '0',
    );
  d.nodes[0].bits = '0';
  assert.throws(() => validate(d, icons), /칸 수/);
});
import { privateSymbol, presetOf, readParts } from '../skills/engineering-diagrams/kit/diagram.mjs';
import { useParts } from '../skills/engineering-diagrams/scripts/personal.mjs';
const localSVG = '<svg viewBox="0 0 10 20"><rect width="8" height="18" fill="currentColor"/></svg>';
test('local parts retain aspect, theme and visibility without external files', () => {
  const entry = readParts('입력단.svg', localSVG, icons)[0];
  const catalog = new Map([
    [entry.name, entry],
    ['미사용', presetOf({ name: '미사용', type: 'gpu' }, icons)],
  ]);
  const d = normalize(useParts({ nodes: [{ id: 'rx', preset: '입력단', color: 'teal' }] }, catalog));
  validate(d, icons);
  const svg = render(d, icons, license);
  assert.match(svg, /입력단/);
  assert.match(svg, /viewBox="0 0 10 20"/);
  assert.match(svg, /#00796f/);
  assert.doesNotMatch(svg, /미사용|<script|file:|href=/);
  assert.throws(() => useParts({ nodes: [{ preset: '누락' }] }, catalog), /찾을 수 없습니다/);
});
test('personal SVG rejects scripts, resource loads, hidden CSS and event handlers', () => {
  for (const attack of [
    '<image href="file:///etc/a"/>',
    '<foreignObject/>',
    '<script/>',
    '<path onload="x()"/>',
    '<style/>',
    '<path fill="url(#bad)"/>',
    '<path style="fill:url(http://bad)"/>',
    '<use href="#p"/>',
    '<path d="x"/><svg/>',
    '<path fill="&#99;"/>',
  ])
    assert.throws(() => privateSymbol(`<svg viewBox="0 0 24 24">${attack}</svg>`, 'red'));
});
test('each stock component has a distinct silhouette', () => {
  const drawings = Object.keys(parts).map((type) =>
    render(
      normalize({ nodes: [{ id: 'x', name: '', detail: '', color: 'blue', type }] }),
      icons,
      license,
    ),
  );
  assert.equal(new Set(drawings).size, Object.keys(parts).length);
  for (const s of drawings) assert.doesNotMatch(s, /NaN|undefined|stroke="[0-9.]|stroke-width="#/);
});
import { trace } from '../skills/engineering-diagrams/kit/diagram.mjs';
test('bubble sort supports ties, ordered early exit and signed values', () => {
  for (const input of ['2 1 1 0 -2', '1 2', '9 8 7 6 5 4 3 2', '0 0']) {
    const x = trace({ kind: 'sort', input });
    assert.deepEqual(
      x.at(-1).after,
      input
        .split(' ')
        .map(Number)
        .sort((a, b) => a - b),
    );
    for (const e of x.slice(0, -1)) assert.equal(e.swap, e.before[e.i] > e.before[e.i + 1]);
    if (input === '1 2') assert.equal(x.length, 2);
  }
});
test('matrix product shows all partial sums before recording a cell', () => {
  const steps = trace(examples['행렬 곱셈'].study);
  assert.deepEqual(
    steps.slice(0, 3).map((s) => s.sum),
    [7, 25, 58],
  );
  assert.equal(steps[1].C[0][0], null);
  assert.equal(steps[2].C[0][0], 58);
  assert.deepEqual(steps.at(-1).C, [
    [58, 64],
    [139, 154],
  ]);
  assert.deepEqual(trace({ kind: 'matrix', input: '-1 0;2 3', right: '4;5' }).at(-1).C, [[-4], [23]]);
  assert.throws(() => trace({ kind: 'matrix', input: '1 2', right: '1 2' }), /열 수/);
});
test('queue and stack return different values on the same input', () => {
  for (const [kind, want] of [
    ['stack', 8],
    ['queue', 3],
  ])
    assert.equal(trace({ kind, input: '3 5 8 -' }).at(-1).value, want);
  assert.throws(() => trace({ kind: 'stack', input: '-' }), /빈/);
});
test('sequence message endpoints exist, branch motion excludes the opposite path', () => {
  assert.throws(() => trace({ kind: 'sequence', input: 'A,B', right: '1>3: bad' }), /메시지/);
  const f = structuredClone(examples['조건 흐름도']);
  for (const choice of ['yes', 'no']) {
    f.branch = choice;
    const m = render(f, icons, license, true);
    for (const e of f.edges)
      assert.equal(m.includes(`data-motion="${e.id}"`), !e.when || e.when === choice);
  }
});
test('static matrix SVG contains only the selected step, animation contains all', () => {
  const d = examples['행렬 곱셈'];
  const v = render(d, icons, license, false, null, 42);
  assert.match(v, /1 × 7 \+ 2 × 9 = 25/);
  assert.doesNotMatch(v, /data-stage="2"|<animate/);
  assert.match(render(d, icons, license, true), /data-stage="12"/);
});
import {
  formula,
  mathModel,
  mathExamples,
  tangentAt,
  integralTo,
} from '../skills/engineering-diagrams/kit/math.mjs';
test('math parser has precedence, implicit multiplication, constants and unary minus', () => {
  assert.equal(formula('2x^2-3x+4')(3), 13);
  assert.equal(formula('-2^2')(), -4);
  assert.equal(formula('2^3^2')(), 512);
  assert.equal(formula('sin(π/2)')(), 1);
  assert.equal(formula('cos(0)')(), 1);
  assert.equal(formula('2^-2')(), 0.25);
  assert.equal(formula('sqrt(3^2+4^2)')(), 5);
  assert.ok(Number.isNaN(formula('tan(pi/2)')()));
  for (const expr of ['globalThis.alert(1)', '1;2', 'sin(', 'constructor(0)', 'sin(x,y)', 'x[0]'])
    assert.throws(() => formula(expr));
});
test('sine integral, tangent slope, cusp and heatmap shape', () => {
  assert.ok(Math.abs(integralTo(Math.sin, 0, Math.PI) - 2) < 1e-5);
  assert.ok(Math.abs(tangentAt(Math.sin, 0, 2 * Math.PI) - 1) < 1e-7);
  assert.equal(tangentAt(Math.abs, 0, 4), null);
  assert.throws(() => mathModel({ mode: 'table', input: '1 2;3' }));
  assert.throws(() => mathModel({ mode: 'plot', input: 'x', lo: '1', hi: '0' }));
  assert.equal(mathModel(mathExamples['행렬 히트맵'].study).cells[2][3], 15);
});
test('computed samples use the 12 fps timebase and export a selected heatmap cell', () => {
  const d = mathExamples['단위원 · sin / cos'];
  const svg = render(d, icons, license, true);
  assert.match(svg, /dur="8\.083333/);
  assert.match(render(d, icons, license, false, null, 12), /sin = 0.7071\s+cos = 0.7071/);
  assert.match(
    render(mathExamples['행렬 히트맵'], icons, license, false, null, [2, 3]),
    /3행\s+4열\s+값 = 15/,
  );
});
test('heap array and tree agree after repeated insertion', () => {
  const a = trace({ kind: 'heap', input: '4 7 -6 9 2 14 14' }).at(-1).before;
  assert.equal(a[0], 14);
  for (let j = 1; j < a.length; j++) assert.ok(a[Math.floor((j - 1) / 2)] >= a[j]);
});
import { drawMark, validateMark } from '../skills/engineering-diagrams/kit/diagram.mjs';
const stroke = {
  points: [
    [12, 31],
    [52, 140],
    [77, 94],
    [101, 60],
  ],
  color: '#be3c18',
  width: 3,
  dash: true,
  arrow: true,
};
const photo = {
  x: 61,
  y: 25,
  w: 144,
  h: 98,
  fit: 'slice',
  align: 'xMaxYMid',
  opacity: 0.75,
  ratio: 1,
  src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/XOkAAAAASUVORK5CYII=',
};
test('line and cubic path use exact coordinates, editor handles are not exported', () => {
  assert.match(drawMark({ path: stroke }), /M12 31 C52 140 77 94 101 60/);
  assert.match(
    drawMark({
      path: {
        ...stroke,
        points: [
          [5, 11],
          [55, 72],
        ],
      },
    }),
    /M5 11 L55 72/,
  );
  assert.match(drawMark({ path: stroke }, true), /data-handle="p2"/);
  assert.doesNotMatch(drawMark({ path: stroke }), /data-handle/);
});
test('private notes stay out of SVG, applied artwork survives note deletion', () => {
  const d = structuredClone(demo),
    mark = { path: stroke, photo };
  d.notes.push({
    id: 'review_file',
    x: 2,
    y: 2,
    dx: 2,
    dy: 2,
    text: 'private note',
    target: '',
    rev: 1,
    frame: 18,
    base: {},
    patch: {},
    mark,
  });
  validate(d, icons);
  for (const motion of [false, true])
    assert.doesNotMatch(render(d, icons, license, motion), /<image|private note|data:image|#be3c18/);
  d.artwork = [{ id: 'review_file', mark }];
  d.notes = [];
  validate(d, icons);
  for (const motion of [false, true]) {
    const v = render(d, icons, license, motion);
    assert.match(
      v,
      /<image x="61" y="25" width="144" height="98" opacity="0.75" preserveAspectRatio="xMaxYMid slice"/,
    );
    assert.doesNotMatch(v, /data-handle|private note/);
  }
});
test('forbid remote images, active SVG, invalid pixels, untrusted paths and style injection', () => {
  for (const src of [
    'https://example.org/a.png',
    'file:///a.jpg',
    'data:image/svg+xml;base64,AAAA',
    'data:image/png;base64,ABC" onload="x',
  ])
    assert.throws(() => validateMark({ photo: { ...photo, src } }));
  assert.throws(() => validateMark({ photo: { ...photo, w: -1 } }));
  assert.throws(() =>
    validateMark({
      path: {
        ...stroke,
        points: [
          [5, 7],
          [NaN, 8],
        ],
      },
    }),
  );
  assert.throws(() => validateMark({ path: { ...stroke, color: 'red" onclick="x' } }));
});
import { inSpan } from '../skills/engineering-diagrams/kit/diagram.mjs';
test('range includes both ends; untimed notes retain the original frame as a bookmark', () => {
  const a = { frame: 18, endFrame: 41 };
  assert.deepEqual(
    [17, 18, 41, 42].map((f) => inSpan(a, f)),
    [false, true, true, false],
  );
  assert.deepEqual(
    [0, 34, 47].map((f) => inSpan({ frame: 34 }, f)),
    [true, true, true],
  );
  assert.deepEqual(
    [7, 8, 9].map((f) => inSpan({ frame: 8, endFrame: 8 }, f)),
    [false, true, false],
  );
});
test('timed proposals stay private and static artwork is present only in the selected frames', () => {
  const d = structuredClone(demo),
    mark = { photo, path: stroke };
  const a = {
    id: 'timed',
    x: 2,
    y: 2,
    dx: 2,
    dy: 2,
    text: 'comment',
    target: '',
    rev: 1,
    frame: 5,
    endFrame: 7,
    base: {},
    patch: {},
    mark,
  };
  d.notes = [a];
  validate(d, icons);
  const still = (f) => render(d, icons, license, false, null, f);
  assert.doesNotMatch(still(6), /<image|placed-timed/);
  assert.doesNotMatch(render(d, icons, license, true), /<image|placed-timed/);
  d.artwork = [{ id: a.id, frame: 5, endFrame: 7, mark }];
  a.endFrame = 15;
  for (const f of [4, 8, 15, null]) assert.doesNotMatch(still(f), /<image|placed-timed/);
  for (const f of [5, 6, 7]) assert.match(still(f), /<image/);
  d.notes = [];
  assert.match(still(6), /<image/);
});
test('motion SVG uses a discrete off switch on the first frame after the interval', () => {
  const d = structuredClone(demo),
    frames = timeline(d).frames;
  const motion = (frame, endFrame) => {
    d.artwork = [{ id: 'range', frame, endFrame, mark: { path: stroke } }];
    validate(d, icons);
    return render(d, icons, license, true);
  };
  const clip = motion(3, 8);
  assert.ok(
    clip.includes(
      `values="none;inline;none" keyTimes="0;${3 / frames};${9 / frames}" dur="${frames / 12}s"`,
    ),
  );
  assert.match(motion(0, 0), /attributeName="display" values="inline;none"/);
  assert.match(motion(frames - 1, frames - 1), /attributeName="display" values="none;inline"/);
  assert.doesNotMatch(motion(0, frames - 1), /attributeName="display"/);
  assert.doesNotMatch(motion(frames, frames + 2), /placed-range/);
});
test('reject reversed, negative, fractional and nonnumeric span endpoints', () => {
  const d = structuredClone(demo);
  for (const [frame, endFrame] of [
    [-1, 0],
    [1, 0],
    [1, 1.5],
    [3, '4'],
    [2, null],
    [2, Infinity],
  ]) {
    d.artwork = [{ id: 'range', frame, endFrame, mark: { path: stroke } }];
    assert.throws(() => validate(d, icons), /주석의 시작/);
  }
});

test('RNGD overview preserves two memory paths, eight PE/router pairs and bandwidth labels', () => {
  const d = examples['RNGD · 칩 내부망'];
  validate(d, icons);
  assert.equal(timeline(d).frames, 120);
  const still = render(d, icons, license);
  for (const [pattern, count] of [
    [/data-memory="HBM3"/g, 2],
    [/data-pe="[1-8]"/g, 8],
    [/data-router="[1-8]"/g, 8],
  ])
    assert.equal(still.match(pattern).length, count);
  for (const label of [
    '1.5 TB/s',
    '256 GB/s',
    '6 Gbps × 1,024',
    'Rx 1 TB/s',
    'Tx 1 TB/s',
    'PCIe',
    'Neural Engine',
    'Security',
  ])
    assert.ok(still.includes(label));
  assert.match(still, /M291 335V426L373 493H410/);
  assert.match(still, /M291 583V492L373 425H410/);
});
test('RNGD detail isolates the source PE and keeps sixteen slices on frames 72 through 95', () => {
  const d = examples['RNGD · 칩 내부망'];
  const still = (f) => render(d, icons, license, false, null, f);
  for (const f of [71, 96]) assert.doesNotMatch(still(f), />Slice</);
  for (const f of [72, 95]) {
    const svg = still(f);
    assert.equal(svg.match(/>Slice</g).length, 16);
    assert.doesNotMatch(svg, /id="rngd-board"|<animate/);
    for (const name of ['Tensor Unit', 'SPM', 'CPU', 'PE Network', 'Tensor DMA'])
      assert.ok(svg.includes(name));
  }
  const motion = render(d, icons, license, true);
  assert.match(motion, /dur="10s"/);
  assert.match(motion, /<animateTransform/);
  assert.doesNotMatch(motion, /<script|<image|undefined|NaN/);
});
test('server assembly counts the installed parts separately from the display board', () => {
  const d = examples['가속기 서버 · 내부 구조'];
  const v = (f) => render(d, icons, license, false, null, f);
  assert.equal(timeline(d).frames, 120);
  for (const f of [0, 24, 48, 72, 95]) {
    const img = v(f);
    assert.equal(img.match(/data-card="[1-8]"/g).length, 8);
    assert.equal(img.match(/data-fan="[1-4]"/g).length, 4);
    assert.equal(img.match(/data-sink="true"/g).length, 2);
    assert.doesNotMatch(img, /id="server-pcb"/);
  }
  for (const f of [96, 119]) {
    const img = v(f);
    assert.match(img, /id="server-pcb"/);
    assert.doesNotMatch(img, /data-card=|id="server-assembly"/);
  }
  const motion = render(d, icons, license, true);
  assert.equal(motion.match(/type="rotate"/g).length, 4);
  assert.match(motion, /dur="10s"/);
});
test('server symbols can be placed individually in a diagram and exported without raster data', () => {
  const d = structuredClone(examples['서버 부품 · 자유 배치']);
  assert.deepEqual(
    d.nodes.map((n) => n.type),
    ['chassis', 'accelerator', 'pcb', 'fan', 'heatsink', 'dimm', 'psu', 'mainboard'],
  );
  validate(d, icons);
  d.nodes[3].x += 30;
  const v = render(d, icons, license);
  assert.equal(v.match(/data-item=/g).length, 8);
  assert.match(v, /translate\(986 226\)/);
  assert.doesNotMatch(v, /<image|NaN|undefined|<script/);
});
test('projected chip has eight PEs, two stacks and a single example row at every legal view', () => {
  const d = structuredClone(examples['입체 기판 · HOST와 RNGD']);
  assert.equal(timeline(d).frames, 96);
  for (const [yaw, elevation, spread] of [
    [16, 53, 0],
    [0, 90, 0],
    [-12, 43, 88],
    [-32, 32, 100],
    [32, 90, 100],
  ]) {
    Object.assign(d.study, { yaw, elevation, spread, row: 999999 });
    validate(d, icons);
    const svg = render(d, icons, license);
    assert.equal(svg.match(/data-processor=/g).length, 8);
    assert.equal(svg.match(/data-stack=/g).length, 2);
    assert.match(svg, />ROW 999999</);
    assert.doesNotMatch(svg, /NaN|Infinity|undefined|<animate|<image/);
  }
  const motion = render(d, icons, license, true);
  assert.match(motion, /dur="8s"/);
  assert.match(motion, /attributeName="transform" type="translate"/);
});
test('board view rejects invalid geometry and hides the selected hardware layer', () => {
  const d = structuredClone(examples['입체 기판 · HOST와 RNGD']);
  for (const [k, v] of Object.entries({ yaw: 42, elevation: 0, spread: -1, row: '<script>' }))
    assert.throws(() => validate({ ...d, study: { ...d.study, [k]: v } }, icons), /기판 설정/);
  d.layers.find((l) => l.id === 'memory').show = false;
  const svg = render(d, icons, license, true);
  assert.doesNotMatch(svg, /data-stack=|KV CACHE/);
  assert.match(svg, /data-processor="7"/);
});

test('CoWoS-S package keeps separated and seated dies, capacity and source specifications distinct', () => {
  const d = structuredClone(examples['반도체 패키지 · CoWoS-S']);
  validate(d, icons);
  assert.equal(timeline(d).frames, 96);
  const still = (f) => render(d, icons, license, false, null, f),
    initial = still(0);
  assert.equal(initial.match(/data-hbm=/g).length, 2);
  assert.equal(initial.match(/data-package="dram"/g).length, 24);
  for (const name of ['CoWoS-S', '총 48 GB', 'TSMC 5 nm', '1.0 GHz', '653 mm²', '400억 개'])
    assert.ok(initial.includes(name));
  const seated = (svg) => (svg.match(/data-package="\w+" transform="translate\(0 0\)"/g) ?? []).length;
  assert.deepEqual(
    [0, 23, 47, 71, 95].map((f) => seated(still(f))),
    [0, 1, 2, 26, 0],
  );
  assert.equal(initial, still(95));
  const motion = render(d, icons, license, true);
  assert.equal(motion.match(/<animateTransform/g).length, 26);
  assert.equal(motion.match(/attributeName="cy"/g).length, 4);
  assert.match(motion, /dur="8s"/);
  d.study.levels = 8;
  d.study.capacity = 16;
  assert.equal(still(0).match(/data-package="dram"/g).length, 16);
  assert.match(still(0), /총 32 GB/);
  d.layers.find((l) => l.id === 'hbm').show = false;
  assert.doesNotMatch(still(0), /data-package="dram"|data-leader="hbm"|총 32 GB/);
});
test('CoWoS-S validates view, layer and capacity controls', () => {
  const d = examples['반도체 패키지 · CoWoS-S'];
  for (const [k, v] of Object.entries({
    yaw: 91,
    elevation: -1,
    spread: 120,
    levels: 20,
    capacity: '<script>',
  }))
    assert.throws(() => validate({ ...d, study: { ...d.study, [k]: v } }, icons), /패키지 설정/);
});
test('quicksort partitions never cross a fixed pivot, including repeated and signed keys', () => {
  const check = (a) => {
    const events = trace({ kind: 'quick', input: a.join(',') }),
      sorted = [...a].sort((x, y) => x - y);
    let prev = a,
      comparisons = 0,
      swaps = 0;
    for (const e of events) {
      assert.deepEqual(e.before, prev);
      const expected = prev.slice();
      if (e.type === 'compare') {
        comparisons++;
        assert.equal(e.pivot, e.before[e.hi]);
        assert.ok(e.before.slice(e.lo, e.boundary).every((x) => x <= e.pivot));
        assert.ok(e.before.slice(e.boundary, e.scan).every((x) => x > e.pivot));
      }
      if (e.swap) {
        assert.notEqual(e.scan, e.swapWith);
        swaps++;
        [expected[e.swapWith], expected[e.scan]] = [expected[e.scan], expected[e.swapWith]];
      }
      assert.deepEqual(e.after, expected);
      for (const i of e.fixed) assert.equal(e.after[i], sorted[i]);
      if (e.type === 'split') {
        assert.equal(e.after[e.boundary], e.pivot);
        assert.ok(e.after.slice(e.lo, e.boundary).every((x) => x <= e.pivot));
        assert.ok(e.after.slice(e.boundary + 1, e.hi + 1).every((x) => x > e.pivot));
      }
      prev = e.after;
    }
    const last = events.at(-1);
    assert.deepEqual(last.after, sorted);
    assert.equal(last.fixed.length, a.length);
    assert.equal(last.comparisons, comparisons);
    assert.equal(last.swaps, swaps);
  };
  for (let n = 1; n <= 5; n++)
    for (let i = 0; i < 3 ** n; i++)
      check(Array.from({ length: n }, (_, j) => (Math.floor(i / 3 ** j) % 3) - 1));
  check([99, 0, 2, 3, -99, 3, 2, 1, 77, 6]);
  check([9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
});
test('quicksort example, input limits and frame-specific SVG', () => {
  const d = examples['퀵 정렬'],
    steps = trace(d.study);
  assert.deepEqual(steps.find((e) => e.type === 'split').after, [2, 1, 3, 5, 6, 8, 7]);
  assert.deepEqual(steps.at(-1).after, [1, 2, 3, 5, 6, 7, 8]);
  assert.equal(steps.at(-1).comparisons, 11);
  assert.equal(steps.at(-1).swaps, 6);
  assert.equal(timeline(d).frames, 24 * steps.length);
  for (const input of ['', '3.4', '0,100', '-100', '1 2 3 4 5 6 7 8 9 10 11', '1 x'])
    assert.throws(() => trace({ kind: 'quick', input }));
  const v = (f) => render(d, icons, license, false, null, f);
  assert.match(v(0), /피벗 5/);
  assert.match(v(7 * 24 + 11), /data-moving="6"/);
  assert.match(v(8 * 24), /분할|다음 구간/);
  assert.match(v(null), /오름차순 정렬 완료/);
  assert.match(render(d, icons, license, true), /<animateTransform/);
});
test('the control panel changes only the live target and leaves the saved positions untouched', () => {
  const d = structuredClone(examples['조작 패널 · 환기 장치']),
    before = structuredClone(d);
  const still = render(d, icons, license),
    values = new Map([
      ['ctrl0', 100],
      ['ctrl1', 100],
      ['ctrl2', 25],
    ]);
  const moved = render(d, icons, license, false, null, null, null, values);
  assert.match(still, /data-item="gate" transform="translate\(397 238\)"/);
  assert.match(moved, /data-item="gate" transform="translate\(397 194\)"/);
  assert.match(moved, /rotate\(90 0 -23\)/);
  assert.match(moved, /fill-opacity=".12"/);
  assert.doesNotMatch(moved, /각 조작은 독립적|<script|NaN|undefined/);
  assert.deepEqual(d, before);
  const restored = JSON.parse(JSON.stringify(d));
  validate(restored, icons);
  assert.equal(render(restored, icons, license), still);
});
test('control settings accept only local targets, supported actions and bounded values', () => {
  const source = examples['조작 패널 · 환기 장치'];
  for (const change of [
    { kind: 'run' },
    { target: 'missing' },
    { amount: 400 },
    { value: -1 },
    { value: 101 },
    { value: 50 },
    { message: 'x'.repeat(501) },
    { face: 'yes' },
  ]) {
    const d = structuredClone(source);
    Object.assign(d.nodes[4].control, change);
    assert.throws(() => validate(d, icons));
  }
  const d = structuredClone(source);
  d.nodes[2].control = { ...d.nodes[4].control };
  assert.throws(() => validate(d, icons), /두 번/);
});
