import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readParts } from '../kit/diagram.mjs';
export function libraryPath(explicit) {
  if (explicit || process.env.SIGNAL_LIBRARY) return resolve(explicit || process.env.SIGNAL_LIBRARY);
  const project = resolve('signal-library');
  if (existsSync(project)) return project;
  const skillRoot = fileURLToPath(new URL('../../', import.meta.url));
  if (basename(skillRoot) === 'user' && basename(dirname(skillRoot)) === 'skills')
    return resolve(skillRoot, '../../signal-library');
  return project;
}
export function scanLibrary(root, icons) {
  const index = new Map();
  let total = 0,
    count = 0;
  function walk(dir, level) {
    if (level > 10) throw Error('부품 하위 폴더가 너무 깊습니다.');
    for (const file of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      if (file.name.startsWith('.') || file.isSymbolicLink()) continue;
      const path = join(dir, file.name);
      if (file.isDirectory()) {
        walk(path, level + 1);
        continue;
      }
      if (!file.isFile() || !/(\.svg|\.parts\.json)$/i.test(file.name)) continue;
      const bytes = statSync(path).size;
      total += bytes;
      if (total > 12 * 1024 * 1024 || ++count > 500)
        throw Error('라이브러리는 500개 파일, 12MB 이내로 나누세요.');
      try {
        if (/\.svg$/i.test(file.name) && bytes > 262144) throw Error('SVG 최대 256KB');
        for (const part of readParts(file.name, readFileSync(path, 'utf8'), icons)) {
          if (index.has(part.name) && JSON.stringify(index.get(part.name)) !== JSON.stringify(part))
            throw Error('부품 이름 중복: ' + part.name);
          index.set(part.name, part);
        }
      } catch (err) {
        throw Error(`${path}: ${err.message}`);
      }
    }
  }
  if (existsSync(root)) walk(root, 0);
  return index;
}
export function useParts(d, index) {
  return {
    ...d,
    nodes: d.nodes.map((n) => {
      if (!Object.hasOwn(n, 'preset')) return n;
      const { preset, ...instance } = n,
        part = index.get(String(preset).normalize('NFC'));
      if (!part) throw Error('개인 부품을 찾을 수 없습니다: ' + preset);
      return { ...part, ...instance };
    }),
  };
}
