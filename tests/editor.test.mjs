import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const skill = fileURLToPath(new URL('../skills/engineering-diagrams/', import.meta.url));
const offline = readFileSync(join(skill, 'kit/react-ui.js'), 'utf8');
test('standalone CLI includes one local React app and keeps SVG script-free', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'diagram-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const stem = join(dir, 'figure');
  execFileSync(process.execPath, [join(skill, 'scripts/build.mjs'), '퀵 정렬', stem], { cwd: dir });
  const html = readFileSync(stem + '.html', 'utf8');
  assert.equal(html.split(offline).length, 2);
  assert.equal(html.split('<div id="app"></div>').length, 2);
  assert.match(html, /SignalSheetUI\.mount\(/);
  assert.doesNotMatch(
    html,
    /<script[^>]*\bsrc=|<link[^>]*\bhref=|\/\* REACT_UI \*\/|PROJECT_DATA|LIBRARY_DATA|id="savedDrawing"/i,
  );
  assert.match(html, /default-src 'none'/);
  for (const ext of ['.svg', '.motion.svg'])
    assert.doesNotMatch(readFileSync(stem + ext, 'utf8'), /<script|SignalSheetUI|<foreignObject/);
});
test('offline runtime includes the pinned React version and license', () => {
  const { dependencies } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(dependencies.react, dependencies['react-dom']);
  assert.ok(offline.includes(dependencies.react));
  assert.match(offline, /Copyright \(c\) Meta Platforms/);
  assert.doesNotMatch(offline, /<\/script/i);
});
