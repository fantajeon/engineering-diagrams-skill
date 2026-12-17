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
