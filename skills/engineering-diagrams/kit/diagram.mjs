// Each entry has a fixed symbol, functional group and detail pattern.
export const colors = {
  teal: '#00796f',
  blue: '#2857b8',
  orange: '#b45215',
  violet: '#7252ae',
  slate: '#435470',
  rose: '#b53258',
};
export const parts = {
  cpu: ['CPU', 'cpu', 'blue', 'cores', '프로세서 호스트 제어'],
  npu: ['NPU', 'brain-circuit', 'teal', 'matrix', '신경망 연산 가속기'],
  gpu: ['GPU', 'gpu', 'teal', 'matrix', '그래픽 병렬'],
  dma: ['DMA', 'arrows-exchange', 'blue', 'bus', '전송 복사'],
  hbm: ['HBM', 'stack-2', 'violet', 'banks', '고대역폭 메모리'],
  sram: ['SRAM', 'device-sd-card', 'violet', 'banks', '메모리 버퍼'],
  cache: ['Cache', 'database-bolt', 'violet', 'cache', '캐시'],
  queue: ['FIFO', 'list', 'orange', 'queue', '큐 버퍼 대기열'],
  switch: ['Switch', 'network', 'blue', 'bus', '스위치 라우터'],
  client: ['Client', 'device-desktop', 'slate', 'terminal', '클라이언트 사용자'],
  gateway: ['Gateway', 'route', 'blue', 'bus', '게이트웨이 네트워크'],
  api: ['API', 'api', 'teal', 'terminal', '서비스 서버'],
  worker: ['Worker', 'server', 'teal', 'cores', '워커 서버'],
  db: ['Database', 'database', 'violet', 'banks', '데이터베이스 저장소'],
  auth: ['Auth', 'shield-lock', 'orange', 'terminal', '보안 인증'],
  cloud: ['Cloud', 'cloud', 'blue', 'bus', '클라우드'],
  storage: ['Storage', 'server-2', 'violet', 'banks', '스토리지 디스크'],
  monitor: ['Monitor', 'chart-dots', 'orange', 'wave', '모니터링 로그'],
  sensor: ['Sensor', 'antenna', 'orange', 'wave', '센서'],
  adc: ['ADC', 'wave-sine', 'blue', 'steps', '변환기'],
  dsp: ['DSP', 'wave-square', 'teal', 'cores', '신호 처리'],
  filter: ['Filter', 'waveform', 'teal', 'wave', '필터'],
  power: ['Power', 'bolt', 'orange', 'bus', '전원'],
  clock: ['Clock', 'wave-square', 'slate', 'clock', '클록 클럭'],
};
export const layer = (id, name) => ({ id, name, show: true, lock: false });
export function normalize(d) {
  const layers = d.layers ?? [layer('main', '구성 요소')],
    base = layers[0].id;
  const nodes = d.nodes.map((n, i) => {
    const p = Object.hasOwn(parts, n.type) ? parts[n.type] : null;
    return {
      x: 160 + (i % 3) * 360,
      y: 200 + Math.floor(i / 3) * 240,
      layer: base,
      name: p?.[0] ?? n.icon ?? n.id,
      detail: '',
      color: p?.[2] ?? 'blue',
      ...n,
    };
  });
  const edges = (d.edges ?? []).map((e, i) => ({
    id: 'link' + i,
    layer: base,
    label: '',
    step: i + 1,
    color: 'teal',
    ...e,
  }));
  return { title: '새 도면', subtitle: '', notes: [], ...d, layers, nodes, edges };
}
function example(title, subtitle, items, links) {
  const layers = [
    layer('flow', '연결선'),
    layer('process', '처리 블록'),
    layer('data', '저장 및 입출력'),
  ];
  return normalize({
    title,
    subtitle,
    layers,
    nodes: items.map(([type, name, detail, data], i) => ({
      id: 'n' + i,
      type,
      name,
      detail,
      layer: data ? 'data' : 'process',
    })),
    edges: links.map(([a, b, label, color = 'teal', step], i) => ({
      id: 'e' + i,
      from: 'n' + a,
      to: 'n' + b,
      label,
      color,
      step: step ?? i + 1,
      layer: 'flow',
    })),
  });
}
export const examples = {
  '가속기 데이터 경로': example(
    '가속기 데이터 경로',
    '호스트가 작업을 지정하면 입력 타일을 읽고, 연산한 결과를 메모리에 기록합니다.',
    [
      ['cpu', 'Host CPU', '작업 지시'],
      ['dma', 'DMA', '메모리 전송'],
      ['hbm', 'HBM', '입력 타일', 1],
      ['hbm', 'HBM', '결과 저장', 1],
      ['npu', 'NPU', '행렬 곱셈'],
      ['sram', 'SRAM', '입력 버퍼', 1],
    ],
    [
      [0, 1, '명령', 'blue'],
      [1, 2, '읽기 요청', 'blue'],
      [2, 5, '입력'],
      [5, 4, '타일'],
      [4, 3, '결과'],
    ],
  ),
  '서비스 요청': example(
    '이미지 처리 요청',
    'API가 작업을 큐에 넣고, 워커가 처리한 뒤 결과 위치를 기록합니다.',
    [
      ['client', 'Client', '업로드', 1],
      ['gateway', 'Gateway', '라우팅'],
      ['api', 'Image API', '작업 등록'],
      ['db', 'Database', '결과 위치', 1],
      ['worker', 'Worker', '크기 변환'],
      ['queue', 'Job queue', '처리 대기', 1],
    ],
    [
      [0, 1, 'HTTPS', 'blue'],
      [1, 2, 'POST', 'blue'],
      [2, 5, '등록', 'orange'],
      [5, 4, '작업'],
      [4, 3, '저장'],
    ],
  ),
  '센서 신호 처리': example(
    '센서 신호 처리',
    '아날로그 입력을 디지털로 바꾼 뒤 샘플을 기록하고 저장된 파형을 재생합니다.',
    [
      ['sensor', 'Sensor', '전압 출력', 1],
      ['filter', 'Low-pass', '대역 제한'],
      ['adc', 'ADC', '표본화'],
      ['monitor', 'Display', '파형 표시', 1],
      ['storage', 'Recorder', '샘플 기록', 1],
      ['dsp', 'DSP', '디지털 필터'],
    ],
    [
      [0, 1, '아날로그', 'orange'],
      [1, 2, '입력', 'orange'],
      [2, 5, '샘플'],
      [5, 4, '기록', 'teal', 4],
      [4, 3, '재생', 'blue', 5],
    ],
  ),
  '디지털 타이밍': normalize({
    title: 'Ready / Valid 핸드셰이크',
    subtitle: '상승 에지에서 VALID와 READY가 모두 1이면 데이터를 전달합니다. 한 칸은 반 주기입니다.',
    nodes: [
      ['CLK', '0101010101010101', 'slate'],
      ['VALID', '0011111111000000', 'blue'],
      ['READY', '0000001111110000', 'teal'],
      ['TRANSFER', '0000000101000000', 'orange'],
    ].map(([name, bits, color], i) => ({ id: 's' + i, name, bits, color, x: 520, y: 160 + i * 104 })),
  }),
  '빈 도면': normalize({ nodes: [] }),
};
export function validate(d, icons) {
  const ids = new Set(),
    nodeIds = new Set(),
    ls = new Set(),
    key = (k) => typeof k === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(k);
  function unique(id) {
    if (!key(id) || ids.has(id)) throw Error('중복되거나 잘못된 ID: ' + id);
    ids.add(id);
  }
  if (typeof d.title !== 'string' || typeof d.subtitle !== 'string')
    throw Error('제목과 설명은 문자열이어야 합니다.');
  if (!d.layers.length) throw Error('레이어가 없습니다.');
  for (const l of d.layers) {
    unique(l.id);
    ls.add(l.id);
  }
  for (const n of [...d.nodes, ...d.edges]) {
    unique(n.id);
    if (!ls.has(n.layer) || !Object.hasOwn(colors, n.color))
      throw Error('레이어 또는 색상 오류: ' + n.id);
  }
  for (const n of d.nodes) {
    nodeIds.add(n.id);
    if (![n.x, n.y].every((v) => Number.isFinite(v) && Math.abs(v) < 1e5))
      throw Error('위치 오류: ' + n.id);
    if (typeof n.name !== 'string' || typeof n.detail !== 'string')
      throw Error('블록 이름과 설명을 확인하세요.');
    if (n.bits !== undefined) {
      if (typeof n.bits !== 'string' || !/^[01]{1,64}$/.test(n.bits))
        throw Error('파형은 0과 1로 1~64칸을 입력하세요.');
    } else if (n.icon ? !Object.hasOwn(icons, n.icon) : !Object.hasOwn(parts, n.type))
      throw Error('부품 또는 아이콘 이름 확인: ' + n.id);
  }
  const waves = d.nodes.filter((n) => n.bits);
  if (waves.some((n) => n.bits.length !== waves[0].bits.length || n.x !== waves[0].x))
    throw Error('신호의 칸 수와 가로 위치를 맞추세요.');
  for (const e of d.edges)
    if (
      typeof e.label !== 'string' ||
      !nodeIds.has(e.from) ||
      !nodeIds.has(e.to) ||
      e.from === e.to ||
      !Number.isInteger(e.step) ||
      e.step < 1 ||
      e.step > 200
    )
      throw Error('연결 대상 또는 단계 오류: ' + e.id);
  for (const a of d.notes) {
    unique(a.id);
    if (
      typeof a.text !== 'string' ||
      !a.patch ||
      !a.base ||
      !Number.isFinite(a.dx) ||
      !Number.isFinite(a.dy) ||
      (a.target && !key(a.target)) ||
      Object.keys(a.patch).some(
        (k) => !['name', 'detail', 'label', 'color', 'step', 'bits'].includes(k),
      ) ||
      ('step' in a.patch && !Number.isInteger(a.patch.step))
    )
      throw Error('주석 형식 오류');
    if (
      !Number.isInteger(a.frame) ||
      a.frame < 0 ||
      ![a.x, a.y].every(Number.isFinite) ||
      !Number.isInteger(a.rev)
    )
      throw Error('주석 위치 또는 버전 오류');
  }
}
export const esc = (v) =>
  String(v)
    .replace(
      /[&<>"']/g,
      (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch],
    )
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rect = (x, y, w, h, fill, rx = 0, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const line = (d, c, w = 1.5, more = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const ink = '#172e40',
  muted = '#516778',
  mono = 'Menlo,Consolas,monospace';
function text(x, y, s, size = 16, c = ink, weight = 500, max = 1000, extra = '') {
  const width =
    Array.from(String(s)).reduce((n, v) => n + (/[^\x00-\x7f]/.test(v) ? 1.04 : 0.63), 0) * size;
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${c}" ${width > max ? `textLength="${max}" lengthAdjust="spacingAndGlyphs"` : ''} ${extra}>${esc(s)}</text>`;
}
export function symbol(icons, k, c, x = 0, y = 0, size = 24) {
  return `<g transform="translate(${x} ${y}) scale(${size / 24})" color="${c}">${icons[k].replaceAll('currentColor', c)}</g>`;
}
function pattern(kind, c) {
  const box = (x, y, w, h, a) => rect(x, y, w, h, c, 1.6, `opacity="${a}"`);
  switch (kind) {
    case 'matrix':
      return repeat(36, (i) =>
        box(
          (i % 12) * 14,
          Math.floor(i / 12) * 9,
          11,
          6,
          [0.36, 0.62, 0.95][(i + Math.floor(i / 12)) % 3],
        ),
      );
    case 'banks':
      return repeat(4, (i) => repeat(3, (j) => box(i * 43, j * 9, 38, 6, 0.92 - j * 0.21)));
    case 'cache':
    case 'queue':
    case 'cores':
      return repeat(kind === 'cores' ? 4 : 10, (i) => {
        const w = kind === 'cores' ? 43 : 17;
        return (
          box(i * w, 0, w - 5, 24, i < 6 ? 0.82 : 0.2) +
          (kind === 'cores' ? box(i * w + 5, 5, 23, 14, 0.85) : '')
        );
      });
    case 'bus':
      return repeat(3, (i) =>
        line(`M0 ${4 + i * 8}h164m-5 -3l5 3 -5 3`, c, 2, `opacity="${1 - i * 0.25}"`),
      );
    case 'steps':
    case 'clock':
      return line('M0 22' + repeat(4, () => `h20v-20h21v20`), c, 2.4);
    case 'terminal':
      return (
        line('M2 3l10 9 -10 9m16 0h18', c, 2.5) +
        repeat(3, (i) => box(49, i * 9, 110 - i * 22, 5, 0.3 + 0.22 * i))
      );
    default:
      return line('M0 12' + repeat(4, () => 'q10 -21 20 0t20 0'), c, 2.6);
  }
}
export function block(n, icons) {
  const c = colors[n.color],
    p = Object.hasOwn(parts, n.type) ? parts[n.type] : null,
    icon = n.icon || p?.[1],
    kind = p?.[3];
  if (n.bits) {
    const w = 808 / n.bits.length;
    return (
      rect(-490, -44, 980, 88, '#f6f9fc', 5) +
      text(-472, 6, n.name, 17, c, 700, 125, `font-family="${mono}"`) +
      repeat(n.bits.length, (i) => line(`M${-336 + i * w} -42v84`, '#dce6ee', 1)) +
      line(
        'M-336 ' +
          (n.bits[0] === '1' ? -18 : 18) +
          Array.from(n.bits, (b) => `V${b === '1' ? -18 : 18}h${w}`).join(''),
        c,
        3,
      )
    );
  }
  const frame = rect(-110, -68, 220, 136, 'white', 9, 'stroke="#b6c8d4" stroke-width="1.5"');
  if (!kind)
    return (
      frame +
      symbol(icons, icon, c, -27, -55, 54) +
      text(0, 25, n.name, 19, ink, 650, 198, 'text-anchor="middle"') +
      text(0, 49, n.detail, 15, muted, 500, 198, 'text-anchor="middle"')
    );
  return (
    frame +
    rect(-94, -50, 42, 42, c, 7, 'opacity=".09"') +
    symbol(icons, icon, c, -88, -44, 30) +
    text(-40, -32, n.name, 21, ink, 700, 138) +
    text(-40, -8, n.detail, 15, muted, 500, 138) +
    line('M-92 8H92', '#e3eaf0', 1) +
    `<g transform="translate(-82 24)">${pattern(kind, c)}</g>`
  );
}
export const size = (n) => (n.bits ? [490, 44] : [110, 68]);
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const round = (x) => Math.round(x * 100) / 100;
function route(a, b, nodes) {
  const [aw, ah] = size(a),
    [bw, bh] = size(b),
    sx = Math.sign(b.x - a.x) || 1,
    sy = Math.sign(b.y - a.y) || 1;
  const ax = a.x + sx * aw,
    bx = b.x - sx * bw,
    ay = a.y + sy * ah,
    by = b.y - sy * bh,
    mx = (ax + bx) / 2,
    my = (ay + by) / 2;
  const paths = [];
  if ((bx - ax) * sx > 24)
    paths.push([
      [ax, a.y],
      [mx, a.y],
      [mx, b.y],
      [bx, b.y],
    ]);
  if ((by - ay) * sy > 24)
    paths.push([
      [a.x, ay],
      [a.x, my],
      [b.x, my],
      [b.x, by],
    ]);
  if ((bx - ax) * sx > 20 && (by - ay) * sy > 20)
    paths.push(
      [
        [ax, a.y],
        [b.x, a.y],
        [b.x, by],
      ],
      [
        [a.x, ay],
        [a.x, b.y],
        [bx, b.y],
      ],
    );
  for (const k of [-1, 1]) {
    const y = (k > 0 ? Math.max(a.y + ah, b.y + bh) : Math.min(a.y - ah, b.y - bh)) + k * 42;
    const x = (k > 0 ? Math.max(a.x + aw, b.x + bw) : Math.min(a.x - aw, b.x - bw)) + k * 46;
    if (a.x !== b.x)
      paths.push([
        [a.x, a.y + k * ah],
        [a.x, y],
        [b.x, y],
        [b.x, b.y + k * bh],
      ]);
    if (a.y !== b.y)
      paths.push([
        [a.x + k * aw, a.y],
        [x, a.y],
        [x, b.y],
        [b.x + k * bw, b.y],
      ]);
  }
  function score(p) {
    return p.slice(1).reduce((s, [x, y], i) => {
      const [u, v] = p[i];
      return (
        s +
        dist(p[i], [x, y]) +
        nodes.reduce((r, n) => {
          const [w, h] = size(n);
          return (
            r +
            (Math.max(u, x) > n.x - w + 1 &&
            Math.min(u, x) < n.x + w - 1 &&
            Math.max(v, y) > n.y - h + 1 &&
            Math.min(v, y) < n.y + h - 1
              ? 10000
              : 0)
          );
        }, 0)
      );
    }, 0);
  }
  if (!paths.length) throw Error('두 블록의 위치가 같습니다.');
  const p = paths
    .sort((u, v) => score(u) - score(v))[0]
    .filter((v, i, p) => !i || dist(p[i - 1], v) > 0.01);
  let length = 0,
    longest = 0,
    label,
    angle;
  const points = [p[0]],
    lengths = [0];
  function add(v) {
    length += dist(points.at(-1), v);
    points.push(v);
    lengths.push(length);
  }
  for (let i = 1; i < p.length; i++) {
    const u = p[i - 1],
      v = p[i],
      w = p[i + 1],
      len = dist(u, v);
    if (len > longest) {
      longest = len;
      label = mix(u, v, 0.5);
      angle = u[0] === v[0] ? 90 : 0;
    }
    if (!w) {
      add(v);
      break;
    }
    const r = Math.min(18, len / 2, dist(v, w) / 2),
      s = mix(v, u, r / len),
      t = mix(v, w, r / dist(v, w));
    add(s);
    for (let j = 1; j <= 8; j++) {
      const f = j / 8;
      add(mix(mix(s, v, f), mix(v, t, f), f));
    }
  }
  function sample(f) {
    const q = f * length;
    let i = 1;
    while (i < points.length - 1 && lengths[i] < q) i++;
    const u = points[i - 1],
      v = points[i];
    return [
      ...mix(u, v, (q - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)),
      (Math.atan2(v[1] - u[1], v[0] - u[0]) * 180) / Math.PI,
    ].map(round);
  }
  if (p.every((v) => v[1] === p[0][1]) || p.every((v) => v[0] === p[0][0])) {
    label = sample(0.5);
    longest = length;
  }
  return {
    d: 'M' + points.map((pt) => pt.map(round).join(' ')).join('L'),
    label,
    angle,
    sample,
    longest,
  };
}
export function timeline(d) {
  const visible = new Set(d.layers.filter((l) => l.show).map((l) => l.id)),
    nodes = d.nodes.filter((n) => visible.has(n.layer)),
    map = new Map(nodes.map((n) => [n.id, n]));
  const edges = d.edges.filter((e) => visible.has(e.layer) && map.has(e.from) && map.has(e.to)),
    wave = nodes.find((n) => n.bits);
  const steps = [...new Set(edges.map((e) => e.step))].sort((a, b) => a - b),
    stride = steps.length ? 24 : 6;
  return {
    nodes,
    map,
    edges,
    steps,
    stride,
    frames: Math.max(1, steps.length * 24, (wave?.bits.length ?? 0) * 6),
    wave,
  };
}
function animate(attr, values, total, offset = 0) {
  const isTransform = ['translate', 'scale', 'rotate'].includes(attr),
    tag = isTransform ? 'animateTransform' : 'animate';
  const times = values.map((_, i) => (offset + i) / total),
    seq = [...values];
  if (offset) {
    times.unshift(0);
    seq.unshift(attr === 'opacity' ? 0 : values[0]);
  }
  times.push((offset + values.length) / total);
  seq.push(attr === 'opacity' ? 0 : values.at(-1));
  if (times.at(-1) < 1) {
    times.push(1);
    seq.push(attr === 'opacity' ? 0 : values.at(-1));
  }
  return `<${tag} attributeName="${isTransform ? 'transform' : attr}" ${isTransform ? `type="${attr}"` : ''} dur="${total / 12}s" calcMode="discrete" repeatCount="indefinite" keyTimes="${times.join(';')}" values="${seq.join(';')}"/>`;
}
export function pose(i) {
  const t = Math.min(1, Math.max(0, (i - 3) / 15)),
    progress = t * t * (3 - 2 * t),
    stretch =
      i < 3
        ? [1, 0.88, 0.76][i]
        : i < 18
          ? 1 + 0.55 * Math.sin(Math.PI * t)
          : [0.68, 1.14, 0.95, 1, 1, 1][i - 18];
  return { progress, stretch, pull: [0, -2, -5][i] ?? 0 };
}
function motion(r, e, b, tl) {
  const c = colors[e.color],
    start = tl.steps.indexOf(e.step) * 24,
    frames = Array.from({ length: 24 }, (_, i) => i);
  const key = (attr, fn) => animate(attr, frames.map(fn), tl.frames, start);
  const [w, h] = size(b),
    [x, y] = r.sample(1);
  const trail = [3, 2, 1, 0]
    .map((delay) => {
      const positions = frames.map((i) => {
        const k = pose(Math.max(0, i - delay)),
          [x, y, a] = r.sample(k.progress);
        return [
          round(x + k.pull * Math.cos((a * Math.PI) / 180)),
          round(y + k.pull * Math.sin((a * Math.PI) / 180)),
          a,
          k.stretch,
        ];
      });
      return `<g opacity="0">${key('opacity', (i) => (i < delay || i > 20 + delay ? 0 : round((1 - delay * 0.23) * Math.min(1, (i - delay + 1) / 2, (21 + delay - i) / 3))))}${key('translate', (i) => positions[i].slice(0, 2).join(' '))}<g>${key('rotate', (i) => positions[i][2])}<g>${key('scale', (i) => `${round(positions[i][3])} ${round(1 / positions[i][3])}`)}<circle r="${8 - delay * 1.55}" fill="${c}" stroke="white" stroke-width="1.5"/></g></g></g>`;
    })
    .join('');
  return `<g pointer-events="none" data-motion="${e.id}"><g opacity="0">${key('opacity', (i) => (i < 3 ? 0.88 : i < 18 ? 0.55 : 0))}${line(r.d, c, 3.8)}</g><path d="${r.d}" stroke="${c}" stroke-width="7" fill="none" opacity="0">${key('opacity', (i) => (i < 18 ? 0.16 : 0))}</path>${trail}<circle cx="${x}" cy="${y}" r="1" stroke="${c}" fill="none" stroke-width="3" opacity="0">${key('r', (i) => Math.max(1, (i - 17) * 4))}${key('opacity', (i) => (i >= 18 ? (23 - i) / 5 : 0))}</circle><rect x="${b.x - w}" y="${b.y - h}" width="${2 * w}" height="${2 * h}" rx="9" stroke="${c}" stroke-width="4" fill="none" opacity="0">${key('opacity', (i) => (i < 18 ? 0 : [1, 0.94, 0.72, 0.46, 0.24, 0][i - 18]))}</rect></g>`;
}
export function render(d, icons, license, isAnimated = false, view = null) {
  const tl = timeline(d),
    { nodes, map, edges, wave, frames } = tl;
  const left = Math.min(0, ...nodes.map((n) => n.x - size(n)[0] - 55)),
    right = Math.max(1040, ...nodes.map((n) => n.x + size(n)[0] + 55)),
    top = Math.min(0, ...nodes.map((n) => n.y - size(n)[1] - 124)),
    bottom = Math.max(570, ...nodes.map((n) => n.y + size(n)[1] + 68));
  const [X, Y, W, H] = view ?? [left, top, right - left, bottom - top];
  let fx = '',
    body = '';
  for (const l of d.layers) {
    if (!l.show) continue;
    body += `<g id="layer-${l.id}" data-name="${esc(l.name)}"><title>${esc(l.name)}</title>`;
    for (const e of edges.filter((e) => e.layer === l.id)) {
      const b = map.get(e.to),
        r = route(map.get(e.from), b, nodes),
        [x, y, a] = r.sample(1),
        [u, v] = r.label,
        c = colors[e.color];
      body += `<g data-item="${e.id}" cursor="pointer">${line(r.d, 'transparent', 22)}${line(r.d, c, 2.6, e.dashed ? 'stroke-dasharray="6 6"' : '')}<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0L-12 -6V6Z" fill="${c}"/>${text(u + (r.angle ? 14 : 0), v + (r.angle ? 5 : -16), e.label, 16, c, 650, r.angle ? 125 : Math.max(56, r.longest - 8), `text-anchor="${r.angle ? 'start' : 'middle'}"`)}</g>`;
      if (isAnimated) fx += motion(r, e, b, tl);
    }
    for (const n of nodes.filter((n) => n.layer === l.id))
      body += `<g data-item="${n.id}" transform="translate(${n.x} ${n.y})" cursor="move">${block(n, icons)}</g>`;
    body += '</g>';
  }
  if (wave && isAnimated) {
    const rows = nodes.filter((n) => n.bits),
      y = Math.min(...rows.map((n) => n.y)) - 44,
      h = Math.max(...rows.map((n) => n.y)) - y + 44;
    fx += `<g pointer-events="none">${animate(
      'translate',
      Array.from(
        { length: frames },
        (_, i) =>
          `${round(wave.x - 336 + (808 * ((i % (wave.bits.length * 6)) + 0.5)) / (wave.bits.length * 6))} 0`,
      ),
      frames,
    )}${line(`M0 ${y}v${h}`, '#c45014', 3)}</g>`;
  }
  const header =
    text(X + 52, Y + 54, d.title, 30, ink, 730, W - 110) +
    text(X + 53, Y + 86, d.subtitle, 17, muted, 450, W - 108) +
    line(`M${X + 52} ${Y + 105}h${W - 104}`, '#d9e2e7', 1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X} ${Y} ${W} ${H}" font-family="-apple-system,BlinkMacSystemFont,Arial,Apple SD Gothic Neo,Malgun Gothic,sans-serif" role="img" aria-label="${esc(d.title)}"><title>${esc(d.title)}</title><desc>${esc(d.subtitle)}</desc><metadata>${esc(license)}</metadata>${rect(X, Y, W, H, 'white')}${header}${body}${fx}</svg>`;
}
