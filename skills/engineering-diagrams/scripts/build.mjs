import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { normalize, validate, render, examples, parts } from '../kit/diagram.mjs';
const read = (k) => readFileSync(new URL('../kit/' + k, import.meta.url), 'utf8');
const lib = read('library.json'),
  { icons, license } = JSON.parse(lib);
const [input, stem = 'diagram'] = process.argv.slice(2);
if (input === 'list') {
  console.log(Object.keys(examples), Object.keys(parts));
  process.exit();
}
if (input === 'icons') {
  console.log(
    Object.keys(icons)
      .filter((k) => k.includes(process.argv[3] ?? ''))
      .join('\n'),
  );
  process.exit();
}
const project = normalize(
  !input || input === 'demo'
    ? Object.values(examples)[0]
    : Object.hasOwn(examples, input)
      ? examples[input]
      : JSON.parse(readFileSync(input, 'utf8')),
);
validate(project, icons);
const html = read('editor.html')
  .replace('/* KIT */', () => read('diagram.mjs'))
  .replace('/* EDITOR */', () => read('editor.js'))
  .replace('LIBRARY_DATA', () => lib.replaceAll('<', '\\u003c'))
  .replace('PROJECT_DATA', () => JSON.stringify(project).replaceAll('<', '\\u003c'));
const files = {
  html,
  svg: render(project, icons, license),
  'motion.svg': render(project, icons, license, true),
};
mkdirSync(dirname(stem), { recursive: true });
for (const [ext, data] of Object.entries(files)) writeFileSync(stem + '.' + ext, data);
console.log(
  `${project.title}: ${project.nodes.length} blocks, ${project.edges.length} links. ${stem}.{html,svg,motion.svg}`,
);
