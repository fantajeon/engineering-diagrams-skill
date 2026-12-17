import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { libraryPath, scanLibrary, useParts } from './personal.mjs';
import { dirname } from 'node:path';
import { normalize, validate, render, examples, parts } from '../kit/diagram.mjs';
const read = (k) => readFileSync(new URL('../kit/' + k, import.meta.url), 'utf8');
const lib = read('library.json'),
  { icons, license } = JSON.parse(lib);
const args = process.argv.slice(2),
  flag = args.indexOf('--library');
if (flag >= 0 && !args[flag + 1]) throw Error('--library 폴더 경로가 필요합니다.');
const root = libraryPath(flag >= 0 ? args.splice(flag, 2)[1] : null),
  [input, stem = 'diagram'] = args;
if (input === 'personal') {
  console.log(root, [...scanLibrary(root, icons).keys()]);
  process.exit();
}
if (input === 'list') {
  console.log(Object.keys(examples), Object.keys(parts));
  process.exit();
}
if (input === 'icons') {
  console.log(
    Object.keys(icons)
      .filter((k) => k.includes(args[1] ?? ''))
      .join('\n'),
  );
  process.exit();
}
const data =
  !input || input === 'demo'
    ? Object.values(examples)[0]
    : Object.hasOwn(examples, input)
      ? examples[input]
      : JSON.parse(readFileSync(input, 'utf8'));
const project = normalize(
  data.nodes.some((n) => Object.hasOwn(n, 'preset')) ? useParts(data, scanLibrary(root, icons)) : data,
);
validate(project, icons);
const html = read('editor.html')
  .replace('/* REACT_UI */', () => read('react-ui.js'))
  .replace(
    '/* KIT */',
    () =>
      read('math.mjs') +
      '\n' +
      read('diagram.mjs').replace(/^import .*?from ['"]\.\/math\.mjs['"];?\s*/, ''),
  )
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
