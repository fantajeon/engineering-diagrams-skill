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
  assert.equal(Object.keys(parts).length, 24);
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
    if (d.nodes.length) assert.match(motion, /<animateTransform/);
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
  assert.equal(new Set(drawings).size, 24);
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
