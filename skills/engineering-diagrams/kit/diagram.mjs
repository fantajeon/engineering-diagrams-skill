import { mathModel, mathExamples, drawMath } from './math.mjs';
// Each entry has a fixed symbol, functional group and detail pattern.
export const colors = {
  teal: '#00796f',
  blue: '#2857b8',
  orange: '#b45215',
  violet: '#7252ae',
  slate: '#435470',
  rose: '#b53258',
};
export const serverParts = {
  chassis: ['서버 섀시', 'server-2', 'slate', 'hardware', '서버 본체 랙 chassis enclosure'],
  accelerator: ['가속기 카드', 'gpu', 'rose', 'hardware', '서버 NPU AI 가속 보드 accelerator PCIe'],
  pcb: ['가속기 기판', 'circuit-resistor', 'teal', 'hardware', '서버 PCB 인쇄 회로 기판 칩 패키지'],
  fan: ['냉각 팬', 'propeller', 'blue', 'hardware', '서버 쿨러 냉각 팬 fan'],
  heatsink: ['방열판', 'stack', 'slate', 'hardware', '서버 냉각 히트싱크 heatsink'],
  dimm: ['메모리 모듈', 'device-sd-card', 'teal', 'hardware', '서버 DIMM DRAM RAM 슬롯 메모리'],
  psu: ['전원 모듈', 'plug', 'slate', 'hardware', '서버 전원 공급 PSU power'],
  mainboard: ['메인보드', 'layout-board', 'teal', 'hardware', '서버 모기판 보드 motherboard'],
};
const steel = '#95a9b7',
  silver = '#d5e0e7',
  graphite = '#23384a',
  coal = '#102431',
  cardRed = '#c32b38',
  copper = '#efba54';
const circleAt = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
function fanFace(c, spin = '') {
  const rotor = repeat(
    7,
    (j) =>
      `<path transform="rotate(${(360 * j) / 7})" d="M-3 -7Q-15 -18 -11 -26Q-6 -31 4 -29Q-2 -22 4 -9Z" fill="${c}"/>`,
  );
  return (
    rect(-36, -36, 72, 72, graphite, 6) +
    circleAt(0, 0, 33, coal) +
    `<g>${spin}${rotor}</g>` +
    circleAt(0, 0, 11, coal) +
    circleAt(0, 0, 8, silver) +
    circleAt(0, 0, 3, steel) +
    repeat(4, (i) => circleAt(i % 2 ? 31 : -31, i < 2 ? -31 : 31, 2, silver))
  );
}
function bareBoard(c) {
  const pad = (x, y) => circleAt(x, y, 2.45, copper) + circleAt(x, y, 1.25, coal);
  const traces = repeat(9, (i) =>
    line(
      `M${12 + i * 3} 51v-${4 + (i % 4)}l${3 + i} -${3 + i}V${14 + (i % 4)}M${65 + i * 3} 41v${3 + (i % 4)}l5 5H${100 - (i % 3)}`,
      '#66c3ae',
      0.72,
    ),
  );
  return (
    rect(5, 7, 103, 53, c, 3) +
    rect(6, 59, 41, 5, c) +
    rect(50, 59, 23, 5, c) +
    repeat(21, (i) => rect(8 + 3 * i + (i > 12 ? 4 : 0), 59, 2, 6, copper)) +
    traces +
    repeat(4, (i) => pad(i % 2 ? 103 : 10, i < 2 ? 12 : 55)) +
    repeat(2, (i) => rect(14, 17 + i * 18, 12, 15, coal, 1) + rect(81, 14 + i * 17, 12, 15, coal, 1)) +
    repeat(5, (i) => rect(97, 18 + i * 5, 8, 3, silver, 0.5)) +
    rect(32, 12, 44, 40, coal, 2) +
    rect(35, 15, 38, 34, silver, 2) +
    rect(39, 19, 30, 26, '#b28449', 1) +
    rect(41, 21, 26, 22, graphite, 1) +
    rect(45, 24, 18, 16, '#62baa9', 1) +
    line('M46 38L59 25h3L49 38Z', '#a1e2ce', 1.2) +
    repeat(6, (i) => rect(78 + i * 4, 53, 2, 4, copper))
  );
}
function hardwareIcon(k, c) {
  switch (k) {
    case 'fan':
      return at(56, 36, 0.96, fanFace(c));
    case 'pcb':
      return bareBoard(c);
    case 'chassis':
      return (
        rect(2, 3, 108, 66, graphite, 5) +
        rect(6, 7, 100, 58, coal, 3) +
        rect(8, 8, 10, 56, steel, 1) +
        repeat(8, (i) => rect(21, 9 + (i % 4) * 6 + (i > 3 ? 31 : 0), 47, 5, cardRed, 1)) +
        repeat(2, (i) => at(84, 22 + i * 28, 0.36, fanFace(silver))) +
        rect(99, 8, 7, 56, c, 1) +
        line('M9 36H66', copper, 2)
      );
    case 'accelerator':
      return (
        rect(5, 19, 101, 38, coal, 3) +
        rect(6, 16, 99, 35, c, 3) +
        rect(9, 14, 93, 3, '#fe8980', 1) +
        rect(3, 7, 5, 57, steel, 1) +
        rect(1, 7, 16, 4, steel, 1) +
        repeat(18, (i) => rect(16 + i * 3 + (i > 9 ? 4 : 0), 57, 2.4, 6, copper)) +
        repeat(4, (i) => line(`M${19 + i * 6} 26l-4 15`, '#ffb9aa', 2)) +
        rect(74, 24, 21, 18, coal, 2) +
        repeat(4, (i) => rect(78 + (i % 2) * 7, 27 + Math.floor(i / 2) * 7, 5, 5, '#fff', 1))
      );
    case 'heatsink':
      return (
        rect(11, 17, 90, 45, graphite, 3) +
        repeat(13, (i) => rect(13 + i * 6.7, 10, 4, 47, i % 2 ? steel : silver, 1)) +
        rect(9, 55, 94, 8, c, 2) +
        rect(18, 63, 76, 4, '#c9844e', 1) +
        repeat(2, (i) => line(`M${30 + i * 36} 48V14a8 8 0 0 1 16 0v34`, '#e99e61', 4))
      );
    case 'dimm':
      return (
        rect(3, 16, 106, 39, c, 3) +
        repeat(8, (i) => rect(7 + i * 12.5, 22, 10, 22, coal, 1) + rect(8 + i * 12.5, 25, 6, 2, steel)) +
        repeat(30, (i) => rect(7 + 3.25 * i + (i > 16 ? 3 : 0), 52, 2, 6, copper)) +
        rect(0, 29, 6, 8, 'white') +
        rect(106, 29, 6, 8, 'white')
      );
    case 'psu':
      return (
        rect(5, 9, 102, 54, c, 4) +
        rect(9, 13, 94, 46, coal, 2) +
        at(33, 36, 0.6, fanFace(silver)) +
        rect(60, 22, 36, 26, steel, 3) +
        rect(63, 25, 30, 20, coal, 3) +
        repeat(3, (i) => rect(69 + i * 8, i === 1 ? 28 : 33, 3, 8, silver, 1)) +
        circleAt(94, 53, 3, '#83e8ae')
      );
    case 'mainboard':
      return (
        rect(13, 2, 86, 68, c, 3) +
        rect(17, 6, 10, 57, silver, 1) +
        rect(34, 8, 31, 31, coal, 2) +
        rect(38, 12, 23, 23, silver, 2) +
        rect(41, 15, 17, 17, steel, 1) +
        repeat(4, (i) => rect(70 + 6 * i, 8, 4, 32, i % 2 ? coal : copper, 1)) +
        repeat(3, (i) => rect(34, 45 + i * 7, 54 - i * 7, 4, i === 1 ? 'white' : coal, 1)) +
        circleAt(87, 59, 5, copper)
      );
    default:
      throw Error('서버 부품 이름을 확인하세요.');
  }
}
const serverViews = [
  {
    label: '서버 전체',
    message:
      '덮개를 연 서버입니다. 빨간 가속기 카드가 중앙 기판을 사이에 두고 위아래 네 장씩 놓여 있습니다.',
    part: 'chassis',
  },
  {
    label: '가속기 카드',
    message: '카드의 위치를 구분하려고 위쪽에 1~4번, 아래쪽에 5~8번을 붙였습니다.',
    part: 'accelerator',
  },
  {
    label: '팬과 방열판',
    message: '사진에서 보이는 큰 팬 네 개와 금속 방열판 두 개를 표시했습니다. 회전은 설명용입니다.',
    part: 'fan',
  },
  {
    label: '메인보드와 메모리',
    message: '카드 사이로 녹색 메인보드와 나란히 꽂힌 메모리 모듈이 보입니다.',
    part: 'mainboard',
  },
  {
    label: '별도 전시 기판',
    message: '세 번째 사진의 받침대 위 기판입니다. 서버 안에 장착된 여덟 장과는 따로 표시했습니다.',
    part: 'pcb',
  },
];
function serverDrawing(d, tl, animated, frame) {
  const view = frame == null ? 0 : Math.floor(frame / 24),
    show = (id) => d.layers.some((l) => l.id === id && l.show);
  const green = '#006e61',
    gray = '#4e6477';
  const box = (x, y, w, h, c, sw = 3) =>
    rect(x, y, w, h, 'none', 7, `stroke="${c}" stroke-width="${sw}"`);
  const bolt = (x, y) => circleAt(x, y, 4, steel) + circleAt(x, y, 2, graphite);
  function group(i, str) {
    const n = tl.events.length,
      times = [0],
      states = [i ? 'none' : 'inline'];
    if (i) {
      times.push(i / n);
      states.push('inline');
    }
    if (i < n - 1) {
      times.push((i + 1) / n);
      states.push('none');
    }
    const gate = animated
      ? `<animate attributeName="display" values="${states.join(';')}" keyTimes="${times.join(';')}" dur="${tl.frames / 12}s" calcMode="discrete" repeatCount="indefinite"/>`
      : '';
    return `<g data-stage="${i}" display="${animated && i ? 'none' : 'inline'}">${gate}${str}</g>`;
  }
  const part = (id, index, str) =>
    `<g data-hardware="${id}" data-view="${index}" cursor="pointer"><title>${serverParts[id][0]}</title>${str}</g>`;
  const label = (x, y, s, c = graphite) => text(x, y, s, 21, c, 700);
  const spin = animated
    ? animate(
        'rotate',
        Array.from({ length: tl.frames }, (_, i) => i * 6),
        tl.frames,
      )
    : '';
  const cardY = (i) => 193 + 54 * (i % 4) + (i >= 4 ? 332 : 0);
  function card(i) {
    const y = cardY(i);
    return (
      `<g data-card="${i + 1}">` +
      rect(193, y, 386, 52, '#080f19', 3) +
      rect(201, y + 3, 371, 45, '#8f1525', 3) +
      rect(202, y + 4, 369, 40, cardRed, 3) +
      line(`M205 ${y + 5}H568`, '#fd7e71', 2) +
      line(`M205 ${y + 49}H566`, copper, 1.5) +
      rect(202, y + 7, 6, 34, steel, 1) +
      repeat(4, (j) => line(`M${231 + 7 * j} ${y + 15}l-5 17`, '#ffb1a8', 2)) +
      text(267, y + 31, 'ACCELERATOR', 15, '#fff5ef', 650) +
      middle(541, y + 33, '0' + (i + 1), 23, 'white', 730) +
      line(`M574 ${y + 16}h9v20h-9`, steel, 4) +
      '</g>'
    );
  }
  function sink(y) {
    return (
      `<g data-sink="true">` +
      rect(592, y, 139, 131, '#0d1923', 5) +
      repeat(25, (i) => rect(596 + i * 5.3, y + 4, 2.6, 123, '#637788', 1)) +
      rect(607, y + 9, 110, 111, '#a6bac7', 5) +
      rect(610, y + 11, 104, 102, '#d6dfe4', 4) +
      repeat(10, (i) => bolt(624 + (i % 5) * 19, y + (i < 5 ? 26 : 98))) +
      circleAt(662, y + 61, 10, steel) +
      bolt(662, y + 61) +
      line(`M615 ${y + 37}v47`, '#f9ffff', 2) +
      '</g>'
    );
  }
  const shell =
    `<path d="M52 183L82 160H972L995 182V753L964 774H52Z" fill="#647988"/>` +
    rect(54, 179, 937, 576, silver, 5) +
    rect(62, 187, 920, 560, coal, 3) +
    repeat(16, (i) => bolt(78 + i * 59, 183) + bolt(78 + i * 59, 751)) +
    rect(60, 196, 11, 541, steel, 2) +
    rect(894, 190, 83, 553, '#b3c3cc', 4) +
    repeat(
      6,
      (i) =>
        circleAt(917 + (i % 2) * 36, 247 + Math.floor(i / 2) * 200, 12, steel) +
        circleAt(917 + (i % 2) * 36, 247 + Math.floor(i / 2) * 200, 8, silver),
    ) +
    repeat(8, (i) => {
      const y = cardY(i);
      return (
        rect(133, y, 61, 50, '#8496a5', 2) +
        repeat(7, (j) => line(`M140 ${y + 6 + j * 6}h46`, coal, 3)) +
        bolt(194, y + 24)
      );
    }) +
    rect(75, 399, 118, 132, graphite, 4) +
    repeat(
      4,
      (i) => rect(85 + i * 25, 427, 17, 23, silver, 2) + rect(87 + i * 25, 436, 13, 13, coal, 1),
    ) +
    repeat(3, (i) => rect(89 + i * 33, 473, 22, 12, steel, 1));
  const psus = repeat(4, (i) => {
    const y = 194 + (i % 2) * 107 + (i >= 2 ? 332 : 0);
    return (
      rect(74, y, 55, 102, steel, 3) +
      at(101.5, y + 28, 0.69, fanFace('#acbbc6')) +
      rect(81, y + 60, 40, 32, coal, 3) +
      repeat(3, (j) => rect(89 + j * 10, y + (j === 1 ? 65 : 72), 4, 11, silver, 1)) +
      circleAt(118, y + 96, 2.7, '#65f0ba')
    );
  });
  const main =
    rect(195, 190, 550, 554, '#115747', 3) +
    repeat(9, (i) => line(`M201 ${421 + i * 10}h${120 + i * 6}l25 -25h286`, '#398476', 1.6)) +
    repeat(
      3,
      (i) =>
        rect(210, 416 + i * 36, 144, 25, coal, 2) +
        rect(226, 419 + i * 36, 103, 3, copper, 1) +
        rect(354, 421 + i * 36, 19, 16, steel, 2),
    ) +
    repeat(2, (i) => line(`M285 ${429 + i * 33}c106 3 95 55 210 22`, coal, 9));
  const dimms = repeat(8, (i) => {
    const y = 405 + i * 16;
    return (
      rect(450, y, 280, 12, coal, 2) +
      rect(455, y + 2, 270, 5, i % 2 ? '#345886' : '#588b91', 1) +
      rect(451, y, 7, 11, silver, 1) +
      rect(722, y, 7, 11, silver, 1)
    );
  });
  const blades = repeat(4, (i) => {
    const y = 260 + 138 * i;
    return (
      `<g data-fan="${i + 1}">` +
      at(804, y, 1.82, fanFace('#85a6bc', spin)) +
      rect(870, y - 65, 16, 130, steel, 2) +
      rect(872, y - 20, 12, 39, '#fbcd61', 2) +
      '</g>'
    );
  });
  const assembly =
    part('chassis', 0, shell) +
    part('mainboard', 3, main) +
    part('dimm', 3, dimms) +
    part('psu', 0, psus) +
    part('accelerator', 1, repeat(8, card)) +
    part('heatsink', 2, sink(234) + sink(567)) +
    part('fan', 2, blades);
  const highlight = [
    '',
    box(196, 188, 383, 220, '#ffb2a2', 4) + box(196, 520, 383, 220, '#ffb2a2', 4),
    box(737, 191, 151, 550, '#76dcee', 4) +
      box(590, 230, 143, 138, '#76dcee', 4) +
      box(590, 563, 143, 138, '#76dcee', 4),
    box(196, 404, 539, 125, '#85f0ba', 4),
    '',
  ];
  function legend(i) {
    const items = [
      [
        ['accelerator', '가속기 카드', '4장 × 2묶음'],
        ['fan', '냉각 팬', '오른쪽 큰 팬 4개'],
        ['heatsink', '방열판', '금속 블록 2개'],
        ['pcb', '별도 전시 기판', '장착 수에서 제외'],
      ],
      [
        ['accelerator', '상단  01~04', '빨간 덮개 4장'],
        ['accelerator', '하단  05~08', '빨간 덮개 4장'],
        ['mainboard', '메인보드', '두 묶음 사이'],
        ['pcb', '전시 기판', '기판 확대 보기'],
      ],
      [
        ['fan', '냉각 팬', '큰 팬 4개'],
        ['heatsink', '방열판', '팬 옆 금속 블록'],
        ['psu', '전원 모듈', '작은 팬과 전원 단자'],
      ],
      [
        ['mainboard', '메인보드', '중앙의 녹색 기판'],
        ['dimm', '메모리 모듈', '나란히 놓인 슬롯'],
        ['accelerator', '가속기 카드', '위아래 두 묶음'],
      ],
      [
        ['pcb', '기판', '배선과 부품의 바탕'],
        ['accelerator', '카드 외장', '서버 내부의 빨간 덮개'],
        ['chassis', '서버 전체', '조립도 보기'],
      ],
    ][i];
    return (
      line('M1020 162V779', '#c9d6df', 2) +
      text(1051, 200, serverViews[i].label, 29, graphite, 750) +
      items
        .map(([k, a, b], j) => {
          const y = 272 + j * 130;
          return part(
            k,
            { accelerator: 1, fan: 2, heatsink: 2, psu: 0, dimm: 3, mainboard: 3, pcb: 4, chassis: 0 }[
              k
            ],
            rect(1045, y - 43, 349, 112, 'transparent') +
              at(
                1045,
                y - 27,
                0.86,
                hardwareIcon(k, k === 'accelerator' ? cardRed : colors[serverParts[k][2]]),
              ) +
              text(1160, y, a, 22, graphite, 700, 228) +
              text(1160, y + 33, b, 19, gray, 520, 228) +
              line(`M1050 ${y + 66}H1388`, '#e0e8ee', 1.6),
          );
        })
        .join('')
    );
  }
  const pcb = part(
    'pcb',
    0,
    at(92, 197, 8.1, bareBoard('#126454')) +
      label(101, 175, '전시 기판', green) +
      label(484, 175, '중앙 칩 패키지') +
      line('M528 188V289', graphite, 2.5) +
      circleAt(528, 291, 5, graphite) +
      line('M375 725v32H197', gray, 2.5) +
      label(91, 764, '접점 단자', gray) +
      label(680, 765, '배치 설명용 모식도', gray),
  );
  let result = '';
  if (show('diagram')) {
    if (animated || view !== 4)
      result += `<g id="server-assembly">${animated ? '<animate attributeName="display" values="inline;none" keyTimes="0;0.8" dur="10s" calcMode="discrete" repeatCount="indefinite"/>' : ''}${assembly}</g>`;
    if (animated || view === 4)
      result += `<g id="server-pcb"${animated ? ' display="none"' : ''}>${animated ? '<animate attributeName="display" values="none;inline" keyTimes="0;0.8" dur="10s" calcMode="discrete" repeatCount="indefinite"/>' : ''}${pcb}</g>`;
  }
  if (show('explain')) {
    result += rect(52, 822, 1336, 76, '#eff4f7', 8);
    tl.events.forEach((e, i) => {
      if (animated || view === i)
        result += group(
          i,
          legend(i) +
            `<g pointer-events="none">${show('diagram') ? highlight[i] : ''}${text(80, 868, e.message, 22, graphite, 600, 1275)}</g>`,
        );
    });
  }
  return (
    result +
    text(52, 944, '제공 사진 3장 기준  ·  덮개를 연 상태의 배치도', 17, gray, 500) +
    text(
      1388,
      944,
      '부품의 크기와 배선은 설명을 위해 단순화했습니다.',
      17,
      gray,
      500,
      734,
      'text-anchor="end"',
    )
  );
}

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
  ...serverParts,
};
export const layer = (id, name) => ({ id, name, show: true, lock: false });
export function normalize(d) {
  const layers =
      d.layers ??
      (d.study
        ? [layer('diagram', '구조'), layer('explain', '단계 설명')]
        : [layer('main', '구성 요소')]),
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
const packageDefaults = { yaw: 44, elevation: 23, spread: 100, levels: 12, capacity: 24 };
const packageLimits = {
  yaw: [0, 78],
  elevation: [16, 90],
  spread: [0, 100],
  levels: [1, 16],
  capacity: [1, 128],
};
const packageStages = [
  { label: '인터포저 결합', message: '실리콘 인터포저가 패키지 기판 위에 놓입니다.' },
  { label: 'SoC 결합', message: 'SoC와 메모리는 같은 인터포저 위에 나란히 놓입니다.' },
  { label: 'HBM3 결합', message: '두 스택을 인터포저 옆자리에 맞추고 층 간격을 좁힙니다.' },
  { label: '다시 분해', message: '기판과 인터포저, SoC, 메모리 층을 벌려 구조를 보여 줍니다.' },
];
function packageSettings(study) {
  const v = { ...packageDefaults, ...study };
  for (const [k, [lo, hi]] of Object.entries(packageLimits))
    if (!Number.isInteger(v[k]) || v[k] < lo || v[k] > hi)
      throw Error(`패키지 설정 ${k}: ${lo}~${hi} 사이의 정수를 입력하세요.`);
  return v;
}
function packageDrawing(d, tl, animated, frame) {
  const { yaw, elevation, spread, levels, capacity } = packageSettings(d.study),
    rad = Math.PI / 180;
  const cos = Math.cos(yaw * rad),
    sin = Math.sin(yaw * rad),
    tilt = Math.sin(elevation * rad),
    lift = Math.cos(elevation * rad);
  const shown = (id) => d.layers.some((l) => l.show && l.id === id),
    f = frame ?? 0;
  // Reserve the same envelope for every frame so the substrate never shifts during assembly.
  const rim = (cos + sin) * 315,
    up = Math.max(
      tilt * rim + 14 * lift,
      tilt * (210 * cos + 151 * sin) + (27 + 4 * levels + spread * 3.22) * lift,
    ),
    down = tilt * rim + 12 * lift;
  const k = Math.min(850 / (2 * rim), 698 / (up + down)),
    cx = 727,
    cy = 400 + ((up - down) * k) / 2;
  const point = (x, y, z) => [
    round(cx + k * (cos * x - sin * y)),
    round(cy + k * ((sin * x + cos * y) * tilt - z * lift)),
  ];
  const face = (x, y, z, body) =>
    `<g transform="matrix(${[cos * k, sin * tilt * k, -sin * k, cos * tilt * k, ...point(x, y, z)].map((v) => round6(v)).join(' ')})">${body}</g>`;
  function round6(v) {
    return Math.round(v * 1e6) / 1e6;
  }
  const gradient = (id, stops, x2 = '100%', y2 = '38%') =>
    `<linearGradient id="pkg-${id}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}%" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
  const paint = (id) => `url(#pkg-${id})`;
  const defs =
    '<defs>' +
    gradient(
      'base',
      [
        [0, '#142d40'],
        [29, '#25475a'],
        [55, '#628a9f'],
        [70, '#9eb8c6'],
        [88, '#41667c'],
        [100, '#132f43'],
      ],
      '80%',
      '94%',
    ) +
    gradient('wafer', [
      [0, '#63666b'],
      [32, '#363a3d'],
      [60, '#222326'],
      [87, '#424346'],
      [100, '#6f7174'],
    ]) +
    gradient('dram', [
      [0, '#777d84'],
      [33, '#55585d'],
      [62, '#32363a'],
      [100, '#141719'],
    ]) +
    gradient('cap', [
      [0, '#f0eeee'],
      [27, '#b2b4b5'],
      [56, '#82878a'],
      [100, '#2f3339'],
    ]) +
    gradient(
      'silicon',
      [
        [0, '#8e4336'],
        [22, '#ca7576'],
        [42, '#efbfac'],
        [62, '#beb882'],
        [78, '#85ca94'],
        [100, '#308a68'],
      ],
      '20%',
      '100%',
    ) +
    gradient(
      'shine',
      [
        [0, '#fff', 0],
        [12, '#fff', 0.05],
        [15, '#ffeed0', 0.36],
        [18, '#fff', 0.06],
        [28, '#fff', 0],
        [47, '#fff', 0.44],
        [50, '#fff', 0.06],
        [54, '#fff', 0.52],
        [56, '#fff', 0.12],
        [78, '#fff', 0],
        [100, '#fff', 0.25],
      ],
      '86%',
      '52%',
    ) +
    `<pattern id="pkg-cells" patternUnits="userSpaceOnUse" width="25" height="18"><rect width="24" height="17" fill="#2e2930" fill-opacity=".15"/><path d="M1 2H22M1 5H22M1 8H17M1 11H17M1 14H17" stroke="#35202b" stroke-width="1.7" opacity=".43"/><path d="M19 8H23V15H19Z" fill="#fff" opacity=".48"/></pattern><pattern id="pkg-vias" patternUnits="userSpaceOnUse" width="8" height="8"><circle cx="2" cy="2" r=".82" fill="#9db4ba" opacity=".45"/></pattern></defs>`;
  function slab(x, y, w, h, z, t, top, front = '#141519', right = '#272931', rim = '#bec3ca') {
    const poly = (list, color) =>
      `<polygon points="${list.map((p) => point(...p).join(',')).join(' ')}" fill="${color}"/>`;
    return (
      poly(
        [
          [x, y + h, z],
          [x + w, y + h, z],
          [x + w, y + h, z - t],
          [x, y + h, z - t],
        ],
        front,
      ) +
      poly(
        [
          [x + w, y, z],
          [x + w, y + h, z],
          [x + w, y + h, z - t],
          [x + w, y, z - t],
        ],
        right,
      ) +
      face(x, y, z, rect(0, 0, w, h, top, 0, `stroke="${rim}" stroke-width=".75"`))
    );
  }
  function progress(n, i) {
    return n < i * 24 ? 0 : n >= 24 * (i + 1) ? 1 : pose(n % 24).progress;
  }
  const spacing = (n, i) => (spread / 100) * (1 - progress(n, i) + progress(n, 3));
  const raise = (i, h, n) => -k * lift * h * spacing(n, i);
  const samples = (fn) => Array.from({ length: tl.frames }, (_, n) => fn(n));
  function move(i, h, part, body) {
    const pos = (n) => '0 ' + round(raise(i, h, n));
    return `<g data-package="${part}" transform="translate(${pos(animated ? 0 : f)})">${animated ? animate('translate', samples(pos), tl.frames) : ''}${body}</g>`;
  }
  function softShadow(x, y, w, h, z) {
    return face(
      x,
      y,
      z,
      repeat(8, (i) =>
        rect(
          1 - i * 1.4,
          5 - i * 1.4,
          w + 2.8 * i,
          h + 2.8 * i,
          '#01050a',
          5,
          `opacity="${0.15 - i * 0.015}"`,
        ),
      ),
    );
  }
  const chiplet = (x, y) =>
    rect(x, y + 2, 6, 13, '#0d1922', 1) +
    rect(x, y, 6, 12, '#3d5262', 1) +
    rect(x, y, 6, 3, '#e4e9eb', 0.6) +
    rect(x, y + 9, 6, 3, '#d4d9dc', 0.6);
  const bank = (x, y, n, m) => repeat(m, (j) => repeat(n, (i) => chiplet(x + 8 * i, y + 16 * j)));
  const base =
    slab(-315, -315, 630, 630, 0, 10, paint('base'), '#714332', '#422d28', '#6c92a7') +
    face(
      -315,
      -315,
      0,
      rect(4, 4, 622, 622, 'none', 0, 'stroke="#86acbd" stroke-opacity=".4"') +
        rect(18, 18, 594, 594, paint('vias')) +
        repeat(12, (i) =>
          line(
            `M${42 + 4 * i} 160v${116 + i * 3}l${39 + i} ${39 + i}h45M${545 + i * 3} 395v-72l-65 -65h-28`,
            '#b3cbd9',
            0.62,
            'opacity=".24"',
          ),
        ) +
        bank(173, 66, 24, 3) +
        bank(119, 522, 19, 2) +
        bank(310, 525, 10, 3) +
        bank(539, 237, 3, 12) +
        bank(64, 177, 2, 13) +
        bank(455, 497, 7, 1) +
        repeat(4, (i) => {
          const x = i % 2 ? 579 : 51,
            y = i > 1 ? 579 : 51;
          return (
            circleAt(x, y, 5, '#0b2131') +
            circleAt(x, y, 3.5, '#aebdc5') +
            circleAt(x - 1, y - 1, 1.6, 'white')
          );
        }),
    );
  const interposer =
    slab(-219, -165, 438, 330, 18, 7, paint('wafer'), '#111316', '#24272a', '#55585c') +
    face(
      -219,
      -165,
      18,
      rect(4, 4, 430, 322, 'none', 0, 'stroke="#a6a7a5" stroke-width=".7" opacity=".45"') +
        repeat(32, (i) => line(`M145 ${31 + i * 8.7}h60`, '#b4a37d', 0.6, 'opacity=".4"')),
    );
  const die =
    slab(-43, -144, 246, 288, 30, 9, paint('silicon'), '#456c50', '#995a52', '#b9a491') +
    face(
      -43,
      -144,
      30,
      repeat(4, (i) =>
        repeat(4, (j) => {
          const x = 6 + i * 60,
            y = 6 + j * 70;
          return (
            rect(x, y, 54, 63, 'url(#pkg-cells)', 0, 'opacity=".82"') +
            rect(x - 1, y - 1, 56, 65, 'none', 0, 'stroke="#fae0bf" opacity=".45"')
          );
        }),
      ) +
        repeat(13, (i) => line(`M${103 + i * 3} 4v279`, '#efe2bb', 0.8, 'opacity=".33"')) +
        rect(0, 0, 246, 288, paint('shine')),
    );
  const layerGap = 108 / Math.max(1, levels - 1),
    stackShift = (j) => 214 + j * layerGap;
  const stack = (y) =>
    `<g data-hbm="${y < 0 ? 1 : 2}">` +
    repeat(levels, (j) =>
      move(
        2,
        stackShift(j),
        'dram',
        slab(
          -201,
          y,
          136,
          134,
          25 + j * 4,
          3.7,
          paint(j === levels - 1 ? 'cap' : 'dram'),
          '#101114',
          '#222429',
          '#82848a',
        ),
      ),
    ) +
    '</g>';
  let out = defs;
  if (shown('substrate'))
    out += `<g id="layer-substrate">${base}${shown('bridge') ? softShadow(-216, -161, 439, 333, 0) : ''}</g>`;
  if (shown('bridge'))
    out += move(
      0,
      74,
      'bridge',
      interposer +
        (shown('soc') ? softShadow(-42, -142, 243, 284, 18) : '') +
        (shown('hbm') ? softShadow(-199, -141, 132, 284, 18) : ''),
    );
  if (shown('hbm')) out += stack(-144) + stack(10);
  if (shown('soc')) out += move(1, 151, 'soc', die);
  if (!shown('labels')) return out;
  function guide(id, i, h, p, x, y, side) {
    const [tx, ty] = point(...p),
      end = (n) => round(ty + raise(i, h, n));
    const bend = side === 'left' ? Math.min(tx - 18, x + 60) : Math.max(tx + 18, x - 49);
    const path = (n) => `M${x} ${y}H${bend}L${tx} ${end(n)}`;
    const a = animated ? 0 : f;
    return `<g data-leader="${id}"><path fill="none" stroke="#a4b1bc" stroke-width="1.4" d="${path(a)}">${animated ? animate('d', samples(path), tl.frames) : ''}</path><circle cx="${tx}" cy="${end(a)}" r="3.4" fill="#eff6fc" stroke="#28303a">${animated ? animate('cy', samples(end), tl.frames) : ''}</circle></g>`;
  }
  const left = (y, str, size, weight, color = '#f3f6f9') =>
    text(264, y, str, size, color, weight, 242, 'text-anchor="end"');
  const right = (y, str, size, weight, color = '#f3f6f9') =>
    text(1184, y, str, size, color, weight, 236);
  const mid = Math.floor((levels - 1) / 2);
  out += '<g id="layer-labels" pointer-events="none">';
  if (shown('hbm'))
    out +=
      left(255, '2 × HBM3', 32, 720) +
      left(291, `${levels}층  ·  ${capacity} GB × 2`, 20, 530, '#c2cbd1') +
      left(322, `총 ${capacity * 2} GB`, 20, 600, '#bbcfdc') +
      guide('hbm', 2, stackShift(mid), [-201, 144, 25 + mid * 4], 283, 248, 'left');
  if (shown('bridge'))
    out +=
      left(523, '실리콘 인터포저', 28, 700) +
      left(558, 'CoWoS-S', 23, 560, '#c2cbd1') +
      guide('bridge', 0, 74, [-219, 165, 18], 282, 515, 'left');
  if (shown('soc'))
    out +=
      right(352, 'SoC', 34, 720) +
      right(394, 'TSMC 5 nm', 21, 580) +
      right(428, '코어 클록  1.0 GHz', 19, 500, '#d2dce4') +
      right(460, '다이 면적  653 mm²', 19, 500, '#d2dce4') +
      right(492, '트랜지스터  400억 개', 19, 500, '#d2dce4') +
      guide('soc', 1, 151, [203, -144, 30], 1164, 342, 'right');
  if (shown('substrate'))
    out +=
      right(672, '패키지 기판', 24, 650) + guide('substrate', 0, 0, [315, 34, 0], 1164, 664, 'right');
  return out + '</g>';
}

const boardViews = [
  { label: '호스트와 행 목록', message: 'HOST에서 선택한 행 번호를 쓰는 예시입니다.' },
  { label: 'PCIe 전송', message: '파란 점은 행 목록을 가속기로 보내는 경로를 보여 줍니다.' },
  { label: '연산 클러스터', message: '위아래 클러스터에 PE 네 개씩을 배치한 개념도입니다.' },
  {
    label: 'HBM 스택',
    message: '두 HBM을 KV 캐시로 사용하는 예시입니다. 실제 배선과 처리 순서를 뜻하지 않습니다.',
  },
];
const boardDefaults = { yaw: 16, elevation: 53, spread: 0, row: 67912 };
const boardLimits = { yaw: [-32, 32], elevation: [32, 90], spread: [0, 100], row: [0, 999999] };
function boardSettings(study) {
  const values = { ...boardDefaults, ...study };
  for (const [k, [lo, hi]] of Object.entries(boardLimits))
    if (!Number.isInteger(values[k]) || values[k] < lo || values[k] > hi)
      throw Error(`기판 설정 ${k}: ${lo}~${hi} 사이의 정수를 입력하세요.`);
  return values;
}
function drawBoard(d, tl, animated, frame) {
  const { yaw, elevation, spread, row } = boardSettings(d.study),
    rad = Math.PI / 180;
  const ax = Math.cos(yaw * rad),
    bx = -Math.sin(yaw * rad),
    ay = -bx * Math.sin(elevation * rad),
    by = ax * Math.sin(elevation * rad),
    lift = Math.cos(elevation * rad);
  const W = 1240,
    H = 508,
    extra = spread * 0.88,
    top = 74 + extra + spread * 0.36;
  const scale = Math.min(
    1366 / (W * ax + H * Math.abs(bx)),
    744 / (W * Math.abs(ay) + H * by + top * lift),
  );
  const dx = 720 - (scale * (W * ax + H * bx)) / 2,
    dy = 402 - (scale * (W * ay + H * by - top * lift)) / 2;
  const project = (x, y, z) => [
    round(dx + scale * (ax * x + bx * y)),
    round(dy + scale * (ay * x + by * y - lift * z)),
  ];
  const plane = (z, body, x = 0, y = 0) =>
    `<g transform="matrix(${[ax, ay, bx, by].map((v) => (v * scale).toFixed(6)).join(' ')} ${project(x, y, z).join(' ')})">${body}</g>`;
  const light = '#a0b3c2',
    ice = '#99d2ff',
    blue = '#6fbaff',
    white = '#e1e7ee',
    slate = '#242b34';
  const visible = (id) => d.layers.some((l) => l.id === id && l.show);
  const circuit = (pts, color, width, more = '') =>
    line('M' + pts.map((p) => project(...p).join(' ')).join('L'), color, width, more);
  const monoText = (x, y, s, size, c = white) =>
    `<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-family="Menlo,Consolas,monospace" font-size="${size}" font-weight="750" letter-spacing="1">${esc(s)}</text>`;
  const plate = (x, y, w, h, fill, r, c, sw = 1.6) =>
    rect(x, y, w, h, fill, r, `stroke="${c}" stroke-width="${sw}"`);
  function slab(x, y, w, h, z, t, fill, r = 7, edge = light) {
    const bottom = z - t,
      side = bx < 0 ? x + w : x,
      near = y + h;
    const face = (pts, c) =>
      `<polygon points="${pts.map((p) => project(...p).join(',')).join(' ')}" fill="${c}"/>`;
    const base = plane(bottom, plate(x, y, w, h, '#11171f', r, '#73899c', 1.3));
    const front = face(
      [
        [x + r, near, z],
        [x + w - r, near, z],
        [x + w - r, near, bottom],
        [x + r, near, bottom],
      ],
      '#121922',
    );
    const end = face(
      [
        [side, y + r, z],
        [side, near - r, z],
        [side, near - r, bottom],
        [side, y + r, bottom],
      ],
      '#2e3e4d',
    );
    const bevel = repeat(Math.max(0, Math.ceil((t * lift) / 3) - 1), (i) =>
      plane(bottom + (3 * (i + 1)) / lift, rect(x, y, w, h, '#1b242f', r)),
    );
    return base + bevel + front + end + plane(z, plate(x, y, w, h, fill, r, edge));
  }
  const screw = (x, y) =>
    circleAt(x, y, 9, '#111823') +
    circleAt(x, y, 7.3, '#99acbd') +
    circleAt(x, y, 5.4, '#435464') +
    line(`M${x - 4} ${y}h8`, '#c0d0db', 1.8);
  const bolts = (x, y, w, h) => repeat(4, (i) => screw(x + (i % 2 ? w : 0), y + (i > 1 ? h : 0)));
  const slot = (x, y, n = 8) =>
    repeat(n, (i) => plate(x, y + i * 19, 16, 15, '#405162', 1, '#74889b', 0.9));
  let out = `<defs><linearGradient id="pcb-metal" x2="0.2" y2="1"><stop stop-color="#465361"/><stop offset="1" stop-color="#2d3946"/></linearGradient><linearGradient id="pcb-face" x2="0.4" y2="1"><stop stop-color="#303945"/><stop offset="1" stop-color="#202530"/></linearGradient></defs>`;
  const active = Math.floor((frame ?? 0) / 24);
  const stage = (i, body) =>
    !animated
      ? active === i
        ? body
        : ''
      : `<g data-stage="${i}" opacity="${i ? 0 : 1}" pointer-events="none">${stageVisibility(i, tl.events.length)}${body}</g>`;
  const pads = (x, y, w, h, base, z) => {
    if (!visible('base') || spread === 0 || lift < 0.001) return '';
    return (
      plane(base, plate(x, y, w, h, '#151d24', 6, '#73899e')) +
      repeat(4, (i) => {
        const a = x + (i % 2 ? w - 6 : 6),
          b = y + (i > 1 ? h - 6 : 6);
        return circuit(
          [
            [a, b, base],
            [a, b, z],
          ],
          '#9cb5c9',
          1.2,
          'stroke-dasharray="4 5"',
        );
      })
    );
  };
  if (visible('base')) {
    out +=
      `<g id="layer-base">` +
      repeat(12, (i) =>
        plane(
          -8 - i * 2,
          rect(
            -i * 0.7,
            -i * 0.7,
            W + 1.4 * i,
            H + 1.4 * i,
            '#060a10',
            24,
            `opacity="${0.12 - i * 0.008}"`,
          ),
        ),
      ) +
      slab(0, 0, W, H, 18, 18, 'url(#pcb-metal)', 23) +
      plane(18, plate(7, 7, W - 14, H - 14, 'none', 17, '#8497ab', 1)) +
      slab(16, 15, 302, 478, 28, 9, '#202831', 12) +
      slab(389, 15, 835, 478, 28, 9, '#202831', 12) +
      plane(28, bolts(34, 34, 266, 440) + bolts(408, 34, 797, 440));
    out += plane(
      20,
      repeat(26, (i) => rect(329, 269 + i * 7.5, 48, 5.2, '#e0af55', 0.8)) +
        rect(320, 259, 10, 215, '#1a2430', 2) +
        rect(376, 259, 11, 215, '#1a2430', 2),
    );
    out += plane(
      28,
      repeat(4, (i) => line(`M${967 + i * 6} 78v342`, '#677888', 1.8)) +
        repeat(8, (i) => {
          const x = 966 + (i % 4) * 6,
            y = 94 + i * 42;
          return (
            line(`M${x} ${y}h${i % 2 ? 32 : -24}`, '#92a5b7', 1.4) +
            circleAt(x, y, 5, '#8397ab') +
            circleAt(x, y, 3, '#0d1218') +
            circleAt(x + (i % 2 ? 32 : -24), y, 4, '#90a4b4')
          );
        }),
    );
    out +=
      slab(400, 442, 251, 43, 34, 6, '#20344d', 5, blue) +
      plane(34, monoText(525, 472, 'ROW LIST', 28, ice)) +
      slab(667, 442, 510, 43, 34, 6, slate, 5) +
      plane(34, monoText(922, 473, 'RNGD', 32)) +
      '</g>';
  }
  const z = 42 + extra;
  if (visible('host')) {
    out +=
      '<g id="layer-host">' +
      slab(70, 31, 193, 56, 36 + extra, 8, 'url(#pcb-face)') +
      plane(36 + extra, monoText(166, 71, 'HOST', 38));
    out +=
      pads(45, 110, 149, 140, 28, z - 10) +
      slab(45, 110, 149, 140, z, 12, '#3b4959', 9) +
      slab(57, 117, 125, 117, z + 15, 15, '#1e3044', 7) +
      plane(z + 15, monoText(119, 187, 'CPU', 33, ice));
    for (const x of [217, 260])
      out += slab(x, 102, 29, 160, z, 13, slate, 4) + plane(z, slot(x + 6, 107));
    out +=
      slab(41, 290, 251, 122, 36, 8, '#1e3044', 7, blue) +
      plane(36, monoText(166, 337, 'WRITE', 32, ice) + monoText(166, 384, `ROW ${row}`, 30, ice));
    out +=
      slab(69, 439, 200, 40, 34, 6, slate, 5) + plane(34, monoText(169, 467, 'ROW LIST', 26)) + '</g>';
  }
  if (visible('compute')) {
    out += '<g id="layer-compute">';
    for (let j = 0; j < 2; j++) {
      const y = 36 + j * 201;
      out +=
        pads(432, y, 502, 192, 28, z - 10) +
        slab(432, y, 502, 192, z, 12, 'url(#pcb-face)', 8) +
        plane(z, monoText(683, y + 32, `CLUSTER ${j}`, 31));
      for (let k = 0; k < 4; k++) {
        const x = 442 + k * 123,
          py = y + 51,
          i = j * 4 + k;
        const cells = repeat(8, (r) =>
          repeat(
            8,
            (c) => 'M' + round(x + 11 + c * 11.8) + ' ' + round(py + 42 + r * 10.1) + 'h10.1v8.3h-10.1Z',
          ),
        );
        const matrix = '<path d="' + cells + '" fill="#586979"/>';
        const grid = '<path d="' + cells + '" fill="#79c3ff"/>';
        out +=
          `<g data-processor="${i}">` +
          slab(x, py, 113, 132, z + 11, 11, '#202631', 6) +
          plane(z + 11, monoText(x + 56, py + 32, `PE${i}`, 30) + matrix);
        if (visible('signal'))
          out += stage(
            2,
            plane(
              z + 11,
              plate(x, py, 113, 132, 'none', 6, blue, 3) +
                `<g opacity="0.76">${
                  animated
                    ? animate(
                        'opacity',
                        Array.from({ length: 24 }, (_, f) =>
                          round(0.28 + 0.65 * Math.max(0, 1 - Math.abs(f - (5 + i * 2)) / 5)),
                        ),
                        tl.frames,
                        48,
                      )
                    : ''
                }${grid}</g>`,
            ),
          );
        out += '</g>';
      }
    }
    out += '</g>';
  }
  if (visible('memory')) {
    out += '<g id="layer-memory">';
    for (let j = 0; j < 2; j++) {
      const x = 1030,
        y = 52 + j * 200,
        stackZ = z + (1 - j) * spread * 0.29;
      out += pads(x, y, 156, 173, 28, stackZ - 10) + slab(x, y, 156, 173, stackZ, 13, '#364250', 8);
      const pitch = 5 + spread * 0.07;
      for (let n = 1; n <= 5; n++)
        out += slab(
          x + 9,
          y + 9,
          138,
          150,
          stackZ + n * pitch,
          4.8,
          n === 5 ? '#222833' : '#34404f',
          5,
          '#9aaebd',
        );
      const teeth = repeat(
        10,
        (i) =>
          plate(x + 18 + 12.2 * i, y + 19, 9, 18, '#354352', 1, light, 1) +
          plate(x + 18 + 12.2 * i, y + 129, 9, 18, '#354352', 1, light, 1),
      );
      out +=
        `<g data-stack="${j}">` +
        plane(
          stackZ + 5 * pitch,
          teeth + monoText(x + 78, y + 81, `HBM${j}`, 33) + monoText(x + 78, y + 114, 'KV CACHE', 21),
        );
      if (visible('signal'))
        out += stage(3, plane(stackZ + 5 * pitch, plate(x + 9, y + 9, 138, 150, 'none', 5, blue, 3.5)));
      out += '</g>';
    }
    out += '</g>';
  }
  if (visible('base'))
    out += slab(293, 327, 120, 63, 46, 13, '#212c37', 5) + plane(46, monoText(353, 378, 'PCIe', 24));
  if (visible('signal') && visible('host') && visible('base')) {
    const route = [
        [302, 342, 46],
        [426, 342, 46],
        [426, 454, 34],
      ],
      track = circuit(route, blue, 4.5, 'stroke-dasharray="10 8"');
    out +=
      track +
      route
        .map((p) => circleAt(...project(...p), 5.7, ice) + circleAt(...project(...p), 3, '#182733'))
        .join('');
    function position(f) {
      const t = pose(f).progress * 2,
        index = Math.min(1, Math.floor(t));
      return project(...route[index].map((v, k) => v + (route[index + 1][k] - v) * (t - index))).join(
        ' ',
      );
    }
    out += stage(
      1,
      `<g transform="translate(${position((frame ?? 0) % 24)})">${
        animated
          ? animate(
              'translate',
              Array.from({ length: 24 }, (_, i) => position(i)),
              tl.frames,
              24,
            )
          : ''
      }${circleAt(0, 0, 15, '#64bdff55')}${circleAt(0, 0, 7, '#f2fbff')}</g>`,
    );
    out += stage(0, plane(36, plate(41, 290, 251, 122, 'none', 7, ice, 3.2)));
  }
  return out;
}

function quickTrace(a) {
  const events = [],
    fixed = new Set();
  let comparisons = 0,
    swaps = 0;
  const range = (l, r) => (l === r ? `[${l}]` : `[${l}~${r}]`);
  function sort(lo, hi, depth) {
    if (lo > hi) return;
    const pivot = a[hi];
    let boundary = lo;
    function record(type, label, message, scan = -1, swapWith = -1) {
      const before = a.slice(),
        swap = swapWith >= 0 && scan !== swapWith;
      if (swap) {
        [a[scan], a[swapWith]] = [a[swapWith], a[scan]];
        swaps++;
      }
      events.push({
        type,
        label,
        message,
        lo,
        hi,
        depth,
        pivot,
        boundary,
        scan,
        swapWith,
        swap,
        before,
        after: a.slice(),
        fixed: [...fixed],
        comparisons,
        swaps,
      });
    }
    if (lo === hi) {
      fixed.add(lo);
      record(
        'single',
        `한 칸 확정 · ${a[lo]}`,
        `${range(lo, hi)}에 값이 하나만 남아 비교할 필요가 없습니다.`,
      );
      return;
    }
    record('pick', `피벗 ${pivot} 선택`, `${range(lo, hi)}의 마지막 칸 [${hi}]에 있는 값이 피벗입니다.`);
    for (let j = lo; j < hi; j++) {
      comparisons++;
      const v = a[j],
        left = v <= pivot,
        op = v === pivot ? '=' : left ? '<' : '>';
      const action = !left
        ? '큰 값이므로 자리를 유지하고 다음 값을 봅니다.'
        : j === boundary
          ? '이미 왼쪽에 있으므로 왼쪽 구간을 한 칸 늘립니다.'
          : `두 칸 [${j}], [${boundary}]의 값을 바꿔 왼쪽 구간을 늘립니다.`;
      record(
        'compare',
        `${v} ${op} ${pivot} · ${left && j !== boundary ? '교환' : '유지'}`,
        `${v} ${op} ${pivot}   ·   ${action}`,
        j,
        left ? boundary : -1,
      );
      if (left) boundary++;
    }
    record(
      'place',
      `피벗 ${pivot} 배치`,
      boundary === hi
        ? `피벗이 이미 최종 위치 [${hi}]에 있어 교환하지 않습니다.`
        : `두 칸 [${hi}], [${boundary}]의 값을 바꿔 피벗의 자리를 정합니다.`,
      hi,
      boundary,
    );
    fixed.add(boundary);
    const children = [
      [lo, boundary - 1],
      [boundary + 1, hi],
    ].filter(([l, r]) => l <= r);
    record(
      'split',
      `분할 · [${boundary}] 확정`,
      `피벗 ${pivot}의 위치 [${boundary}] 확정   ·   다음 구간 ${children.map(([l, r]) => range(l, r)).join(' → ')}`,
    );
    sort(lo, boundary - 1, depth + 1);
    sort(boundary + 1, hi, depth + 1);
  }
  sort(0, a.length - 1, 0);
  events.push({
    type: 'done',
    label: '정렬 완료',
    message: `오름차순 정렬 완료   ·   비교 ${comparisons}회   ·   교환 ${swaps}회`,
    before: a.slice(),
    after: a.slice(),
    fixed: [...fixed],
    lo: 0,
    hi: a.length - 1,
    depth: 0,
    comparisons,
    swaps,
    swap: false,
  });
  return events;
}

export function trace(study) {
  if (study.kind === 'package3d') {
    packageSettings(study);
    return packageStages;
  }
  if (study.kind === 'board3d') {
    boardSettings(study);
    return boardViews;
  }
  if (study.kind === 'server') return serverViews;
  if (study.kind === 'rngd') return rngdViews;
  const { kind, input } = study,
    events = [];
  const check = (ok, message) => {
    if (!ok) throw Error(message);
  };
  const nums = (s, limit) => {
    const tokens = s.trim().split(/[,\s]+/);
    check(
      tokens.every((x) => /^-?\d+$/.test(x) && Math.abs(Number(x)) <= limit),
      `−${limit}부터 ${limit}까지 정수를 입력하세요.`,
    );
    return tokens.map(Number);
  };
  const fmt = (x) => (x < 0 ? `(${x})` : String(x));
  if (kind === 'quick') {
    const a = nums(input, 99);
    check(a.length >= 1 && a.length <= 10, '정수 1~10개를 입력하세요.');
    return quickTrace(a);
  }
  if (kind === 'heap') {
    const incoming = nums(input, 99),
      a = [];
    check(incoming.length > 0 && incoming.length <= 15, '정수 1~15개를 입력하세요.');
    for (const v of incoming) {
      let i = a.length;
      a.push(v);
      events.push({
        before: a.slice(),
        i,
        parent: -1,
        label: '삽입 ' + v,
        message: '배열 끝에 ' + v + ' 추가',
      });
      while (i > 0) {
        const parent = Math.floor((i - 1) / 2),
          swap = a[i] > a[parent];
        events.push({
          before: a.slice(),
          i,
          parent,
          swap,
          label: swap ? '교환' : '유지',
          message:
            '자식 ' +
            a[i] +
            (swap ? ' > ' : ' ≤ ') +
            '부모 ' +
            a[parent] +
            (swap ? '   ·   위로 이동' : '   ·   현재 위치 유지'),
        });
        if (!swap) break;
        [a[i], a[parent]] = [a[parent], a[i]];
        i = parent;
      }
    }
    events.push({
      before: a.slice(),
      i: -1,
      parent: -1,
      label: '완료',
      message: '최대 힙 완성   ·   루트의 최댓값은 ' + a[0] + '입니다.',
    });
  } else if (kind === 'sort') {
    const a = nums(input, 99);
    check(a.length >= 2 && a.length <= 8, '숫자 2~8개를 입력하세요.');
    for (let end = a.length - 1; end > 0; end--) {
      let changed = false;
      for (let i = 0; i < end; i++) {
        const before = a.slice(),
          swap = a[i] > a[i + 1];
        if (swap) {
          [a[i], a[i + 1]] = [a[i + 1], a[i]];
          changed = true;
        }
        events.push({
          before,
          after: a.slice(),
          i,
          end,
          swap,
          label: swap ? '교환' : '유지',
          message: `${before[i]} ${swap ? '>' : before[i] === before[i + 1] ? '=' : '<'} ${before[i + 1]}  ·  ${swap ? '왼쪽 값이 더 크므로 두 값을 바꿉니다.' : '이미 순서가 맞으므로 그대로 둡니다.'}`,
        });
      }
      if (!changed) break;
    }
    events.push({
      before: a.slice(),
      after: a.slice(),
      end: -1,
      i: -2,
      label: '완료',
      message: `오름차순 정렬 완료  ·  비교 ${events.length}회, 교환 ${events.filter((e) => e.swap).length}회`,
    });
  } else if (kind === 'matrix') {
    const read = (s) => {
      const rows = s
        .trim()
        .split(/[;\n]+/)
        .map((row) => nums(row, 99));
      check(
        rows.length <= 4 && rows[0].length <= 4 && rows.every((r) => r.length === rows[0].length),
        '각 행의 길이를 맞추고 최대 4행 4열로 입력하세요.',
      );
      return rows;
    };
    const A = read(input),
      B = read(study.right);
    check(A[0].length === B.length, 'A의 열 수와 B의 행 수가 같아야 합니다.');
    const C = A.map(() => B[0].map(() => null));
    for (let i = 0; i < A.length; i++)
      for (let j = 0; j < B[0].length; j++) {
        let sum = 0;
        const terms = [];
        for (let k = 0; k < B.length; k++) {
          const a = A[i][k],
            b = B[k][j],
            before = sum;
          sum += a * b;
          terms.push(`${fmt(a)} × ${fmt(b)}`);
          const complete = k === B.length - 1;
          if (complete) C[i][j] = sum;
          events.push({
            A,
            B,
            C: C.map((r) => r.slice()),
            i,
            j,
            k,
            sum,
            before,
            complete,
            label: `C[${i + 1},${j + 1}]`,
            expression: terms.join(' + ') + ' = ' + sum,
            message: `${i + 1}행 × ${j + 1}열  ·  ${k + 1}/${B.length}번째 항  ·  ${complete ? '결과 기록' : '부분합 계산'}`,
          });
        }
      }
    events.push({
      A,
      B,
      C,
      i: -1,
      j: -1,
      k: -1,
      label: '완료',
      expression: `${A.length} × ${B[0].length} 행렬  ·  원소 ${A.length * B[0].length}개`,
      message: '각 행과 열의 내적을 모두 기록했습니다.',
    });
  } else if (kind === 'sequence') {
    const actors = input.split(',').map((x) => x.trim());
    check(
      actors.length >= 2 &&
        actors.length <= 5 &&
        actors.every((x) => x && x.length < 20) &&
        new Set(actors).size === actors.length,
      '서로 다른 참여자 2~5명을 쉼표로 구분하세요.',
    );
    const messages = study.right
      .trim()
      .split('\n')
      .map((s) => {
        const m = s.match(/^\s*(\d+)\s*>\s*(\d+)\s*:\s*(.+)$/);
        check(
          m &&
            m[1] !== m[2] &&
            +m[1] !== +m[2] &&
            actors[m[1] - 1] &&
            actors[m[2] - 1] &&
            m[3].length <= 45,
          '메시지는 1>2: 요청 형식으로 입력하세요.',
        );
        return { a: m[1] - 1, b: m[2] - 1, name: m[3] };
      });
    check(messages.length <= 8, '메시지는 최대 8개입니다.');
    messages.forEach(({ a, b, name }, i) =>
      events.push({
        actors,
        messages,
        i,
        label: '전달',
        message: `${actors[a]} → ${actors[b]}  ·  ${name}`,
      }),
    );
  } else if (kind === 'stack' || kind === 'queue') {
    const a = [],
      ops = input.trim().split(/[,\s]+/),
      lifo = kind === 'stack';
    check(ops.length <= 18, '연산은 18개까지입니다.');
    for (const op of ops) {
      const before = a.slice(),
        take = op === '-';
      check(!take || a.length > 0, '빈 자료구조에서는 꺼낼 수 없습니다.');
      check(take || a.length < 8, '저장 칸은 8개입니다.');
      const value = take ? (lifo ? a.pop() : a.shift()) : nums(op, 99)[0];
      if (!take) a.push(value);
      events.push({
        before,
        after: a.slice(),
        take,
        value,
        lifo,
        label: take ? (lifo ? 'POP' : 'DEQUEUE') : lifo ? 'PUSH' : 'ENQUEUE',
        message: take
          ? `꺼낸 값: ${value}  ·  ${lifo ? '마지막에' : '가장 먼저'} 넣은 값입니다.`
          : `${value} 추가  ·  ${lifo ? '스택의 맨 위' : '큐의 뒤쪽'}에 넣습니다.`,
      });
    }
  } else throw Error('알 수 없는 단계 형식');
  return events;
}
function lesson(title, subtitle, kind, input, right = '') {
  return normalize({
    title,
    subtitle,
    study: { kind, input, right },
    nodes: [],
    layers: [layer('diagram', '구조'), layer('explain', '단계 설명')],
  });
}
function workflow() {
  return normalize({
    title: '코드 변경에서 배포까지',
    subtitle:
      '개발자가 변경을 올리면 자동 검사와 사람의 검토를 병렬로 진행합니다. 두 결과가 모두 통과한 경우입니다.',
    nodes: [
      ['author', 'client', '개발자', '코드 제출', 160, 320],
      ['ci', 'worker', 'CI', '자동 테스트', 520, 200],
      ['peer', 'auth', '검토자', '코드 리뷰', 520, 440],
      ['release', 'cloud', '배포', '두 결과 확인', 880, 320],
    ].map(([id, type, name, detail, x, y]) => ({ id, type, name, detail, x, y })),
    edges: [
      ['author', 'ci', 1, 'blue'],
      ['author', 'peer', 1, 'orange'],
      ['ci', 'release', 2, 'blue'],
      ['peer', 'release', 2, 'orange'],
    ].map(([from, to, step, color]) => ({ from, to, step, color })),
  });
}
function flowchart() {
  return normalize({
    title: '배포 승인 흐름도',
    subtitle: '테스트를 통과하면 배포하고, 실패하면 수정을 요청한 뒤 배포를 보류합니다.',
    branch: 'yes',
    nodes: [
      ['s', 'terminal', '시작', 160, 200, 'slate'],
      ['q', 'decision', '테스트 통과?', 520, 200, 'blue'],
      ['p', 'process', '배포', 880, 200, 'teal'],
      ['f', 'process', '수정 요청', 520, 440, 'orange'],
      ['y', 'terminal', '완료', 880, 440, 'teal'],
      ['n', 'terminal', '보류', 160, 440, 'orange'],
    ].map(([id, shape, name, x, y, color]) => ({ id, shape, name, x, y, color, type: 'worker' })),
    edges: [
      ['s', 'q', 1, '', 'blue', ''],
      ['q', 'p', 2, '예', 'teal', 'yes'],
      ['q', 'f', 2, '아니요', 'orange', 'no'],
      ['p', 'y', 3, '', 'teal', 'yes'],
      ['f', 'n', 3, '', 'orange', 'no'],
    ].map(([from, to, step, label, color, when]) => ({ from, to, step, label, color, when })),
  });
}
const middle = (x, y, s, sz = 18, c = ink, w = 600, max = 900) =>
  text(x, y, s, sz, c, w, max, 'text-anchor="middle"');
function drawQuick(e, index, count, animated, local) {
  const n = e.before.length,
    gap = Math.min(125, 906 / n),
    w = gap - 12,
    x = (j) => 520 + (j - (n - 1) / 2) * gap;
  const { lo, hi, pivot, boundary, scan, swapWith, swap, type } = e;
  const done = type === 'done',
    split = type === 'split',
    single = type === 'single',
    compare = type === 'compare',
    place = type === 'place';
  const fixed = new Set(e.fixed),
    blue = '#255ab8',
    amber = '#b84914',
    green = '#007568',
    soft = '#edf2f6',
    violet = '#6948a3';
  const left = x(lo) - gap / 2 + 2,
    right = x(hi) + gap / 2 - 2;
  const tally = (xx, str) => text(xx, 148, str, 18, muted, 620, 135);
  let graphic =
    text(
      55,
      148,
      done ? '모든 위치 확정' : `현재 구간  [${lo}${lo === hi ? '' : '~' + hi}]`,
      21,
      ink,
      730,
    ) +
    (done ? '' : text(284, 148, `재귀 깊이 ${e.depth}`, 17, muted, 550)) +
    tally(715, `비교 ${e.comparisons}회`) +
    tally(866, `교환 ${e.swaps}회`);
  if (!done) graphic += line(`M${left} 187v-12H${right}v12`, '#7292af', 2.5);
  const stationary = [],
    moving = [];
  for (let j = 0; j < n; j++) {
    const v = e.before[j],
      isFixed = fixed.has(j),
      isPivot = !single && !done && j === (split ? boundary : hi),
      isScanned = compare && j === scan,
      partner = swap && j === swapWith;
    const color = isFixed
      ? green
      : isPivot
        ? amber
        : isScanned
          ? blue
          : partner
            ? violet
            : j < lo || j > hi
              ? '#e9eef2'
              : '#dce8f1';
    const fg = isFixed || isPivot || isScanned || partner ? 'white' : j < lo || j > hi ? '#576c7d' : ink;
    const cell =
      `<g data-quick-cell="${j}">` +
      rect(x(j) - w / 2, 245, w, 58, color, 9) +
      middle(x(j), 285, v, 32, fg, 740, w - 8) +
      `</g>`;
    graphic += middle(x(j), 388, `[${j}]`, 16, muted, 520);
    if (swap && (j === scan || partner)) {
      const dx = x(j === scan ? swapWith : scan) - x(j);
      const pos = (f) => {
        const t = pose(f).progress;
        const u = Math.max(0, Math.min(1, (t - 0.18) / 0.64));
        return `${round(dx * u * u * (3 - 2 * u))} ${round((j === scan ? -1 : 1) * 65 * Math.sin((Math.PI * Math.min(1, Math.min(t, 1 - t) / 0.23)) / 2))}`;
      };
      const motion = animated
        ? animate(
            'translate',
            Array.from({ length: 24 }, (_, i) => pos(i)),
            count * 24,
            index * 24,
          )
        : '';
      moving.push(
        `<g data-moving="${j}" transform="translate(${pos(animated ? 0 : local)})">${motion}${cell}</g>`,
      );
    } else stationary.push(cell);
  }
  graphic += stationary.join('') + moving.join('');
  function bands(after) {
    let result = '';
    const band = (l, r, label, c, bg) => {
      if (l > r) return;
      const width = (r - l + 1) * gap - 7;
      result +=
        rect(x(l) - gap / 2 + 3.5, 405, width, 39, bg, 6) +
        middle((x(l) + x(r)) / 2, 431, label, 17, c, 680, width - 7);
    };
    if (done || single) band(lo, hi, '확정', green, '#d7f2eb');
    else if (split || (place && after)) {
      band(lo, boundary - 1, `≤ ${pivot}`, blue, '#e1edff');
      band(
        boundary,
        boundary,
        split ? '확정' : '피벗',
        split ? green : amber,
        split ? '#d7f2eb' : '#ffead7',
      );
      band(boundary + 1, hi, `> ${pivot}`, violet, '#efe9fc');
    } else {
      const next = compare ? scan + Number(after) : place ? hi : lo;
      const b = boundary + Number(compare && after && e.before[scan] <= pivot);
      band(lo, b - 1, `≤ ${pivot}`, blue, '#e1edff');
      band(b, next - 1, `> ${pivot}`, violet, '#efe9fc');
      band(next, hi - 1, '미분류', muted, soft);
      band(hi, hi, '피벗', amber, '#ffead7');
    }
    return result;
  }
  if (animated && (compare || place)) {
    const flip = (showAfter) =>
      animate(
        'opacity',
        Array.from({ length: 24 }, (_, i) => Number(i >= 18 === showAfter)),
        count * 24,
        index * 24,
      );
    graphic += `<g>${flip(false)}${bands(false)}</g><g opacity="0">${flip(true)}${bands(true)}</g>`;
  } else graphic += bands(local >= 18);
  const foot = done
    ? `결과   [ ${e.after.join(', ')} ]`
    : single
      ? '청록색은 더 이상 움직이지 않는 값입니다.'
      : split
        ? '피벗은 제외하고 남은 구간을 왼쪽부터 정렬합니다.'
        : `피벗 ${pivot}   ·   왼쪽은 ${pivot} 이하, 오른쪽은 ${pivot} 초과`;
  return {
    graphic,
    explain:
      middle(520, 507, e.message, 21, ink, 680, 908) +
      middle(520, 544, foot, 18, done ? green : muted, 550, 910),
  };
}

function eventDrawing(kind, e, index, count, animated, local) {
  if (kind === 'quick') return drawQuick(e, index, count, animated, local);
  const blue = colors.blue,
    teal = colors.teal,
    orange = colors.orange,
    soft = '#e9f0f6',
    mint = '#d9f5ec',
    amber = '#fff0dc';
  function slide(dx, dy = 0, arc = 0) {
    const values = Array.from({ length: 24 }, (_, i) => {
      const isShift = kind === 'queue' && e.take;
      const t = pose(isShift ? Math.max(0, Math.min(23, (i - (dx ? 10 : 0)) * 1.8)) : i).progress;
      return `${round(dx * t)} ${round(dy * t + arc * Math.sin(Math.PI * t))}`;
    });
    return animated
      ? animate('translate', values, count * 24, index * 24)
      : `<g transform="translate(${values[local]})">`;
  }
  const move = (content, dx, dy = 0, arc = 0) =>
    `<g>${slide(dx, dy, arc)}${content}${animated ? '' : '</g>'}</g>`;
  const tile = (x, y, v, c, w = 80) =>
    rect(x - w / 2, y - 37, w, 74, c, 9) +
    middle(x, y + 9, v, 27, c === soft ? ink : '#fff', 700, w - 12);
  let graphic = '',
    explain = '';
  if (kind === 'heap') {
    const pt = (j) => {
      const h = Math.floor(Math.log2(j + 1)),
        n = 2 ** h;
      return [60 + ((j + 1 - n + 0.5) * 920) / n, 143 + 65 * h];
    };
    const ax = (j) => 520 + (j - (e.before.length - 1) / 2) * 59;
    for (let j = 1; j < e.before.length; j++)
      graphic += line(
        'M' + pt(j).join(' ') + 'L' + pt(Math.floor((j - 1) / 2)).join(' '),
        j === e.i ? orange : '#a6bccb',
        2,
      );
    e.before.forEach((v, j) => {
      const [x, y] = pt(j),
        c = j === e.i ? orange : j === e.parent ? blue : teal,
        target = e.swap ? (j === e.i ? e.parent : j === e.parent ? e.i : j) : j,
        [xx, yy] = pt(target);
      const circle =
        `<circle cx="${x}" cy="${y}" r="23" fill="${c}"/>` + middle(x, y + 6, v, 18, 'white', 670);
      const cell = rect(ax(j) - 26, 402, 52, 43, c, 6) + middle(ax(j), 430, v, 18, 'white');
      graphic +=
        middle(ax(j), 393, j, 14, muted) +
        (target === j
          ? circle + cell
          : move(circle, xx - x, yy - y, j === e.i ? -37 : 37) +
            move(cell, ax(target) - ax(j), 0, j === e.i ? -27 : 27));
    });
    explain =
      middle(520, 507, e.message, 22) +
      middle(520, 542, '배열 인덱스 i > 0의 부모 위치는 ⌊(i − 1) / 2⌋입니다.', 17, muted);
  } else if (kind === 'sort') {
    const n = e.before.length,
      gap = Math.min(136, 860 / n),
      x = (i) => 520 + (i - (n - 1) / 2) * gap;
    graphic +=
      text(60, 160, '배열 인덱스', 16, muted) +
      repeat(n, (j) => middle(x(j), 199, `[${j}]`, 17, muted, 500));
    if (e.i >= 0)
      graphic +=
        line(`M${x(e.i) - gap * 0.4} 384v10h${gap * 1.8}v-10`, blue, 2) +
        middle(x(e.i) + gap / 2, 421, e.swap ? '교환' : '유지', 17, blue);
    graphic += e.before
      .map((v, j) => {
        const sign = j === e.i ? 1 : j === e.i + 1 ? -1 : 0,
          box = tile(
            x(j),
            294,
            v,
            sign ? (sign === 1 ? blue : orange) : j > e.end ? teal : soft,
            Math.min(96, gap - 12),
          );
        return e.swap && sign ? move(box, gap * sign, 0, -sign * 53) : box;
      })
      .join('');
    explain =
      middle(520, 512, e.message, 22) +
      middle(520, 548, '청록색 칸은 정렬이 끝난 위치입니다.', 16, teal);
  } else if (kind === 'matrix') {
    const cell = 58,
      centers = [185, 520, 855];
    [e.A, e.B, e.C].forEach((m, t) => {
      const cx = centers[t],
        cols = m[0].length,
        rows = m.length,
        x0 = cx - (cols * cell) / 2,
        y0 = 295 - (rows * cell) / 2;
      graphic += middle(cx, 151, `${'ABC'[t]}   ${rows} × ${cols}`, 21, [blue, orange, teal][t], 700);
      graphic += m
        .map((row, i) =>
          row
            .map((v, j) => {
              const band = t === 0 ? i === e.i : t === 1 ? j === e.j : false,
                hot = t === 0 ? band && j === e.k : t === 1 ? band && i === e.k : i === e.i && j === e.j;
              const color = hot
                ? [blue, orange, teal][t]
                : band
                  ? t === 0
                    ? '#d4e4fc'
                    : amber
                  : t === 2 && v !== null
                    ? mint
                    : soft;
              const x = x0 + j * cell + 2,
                y = y0 + i * cell + 2;
              return (
                rect(x, y, 54, 54, color, 6) +
                middle(x + 27, y + 35, v ?? (hot ? '…' : '·'), 23, hot ? 'white' : ink, 650, 50)
              );
            })
            .join(''),
        )
        .join('');
    });
    graphic += middle(352, 305, '×', 32, muted) + middle(687, 305, '=', 32, muted);
    if (e.k >= 0) {
      const x = 855 + (e.j - (e.B[0].length - 1) / 2) * cell,
        y = 295 + (e.i - (e.A.length - 1) / 2) * cell;
      const halo = Array.from({ length: 24 }, (_, f) =>
        f < 3 ? 0 : round(Math.sin(((f - 3) * Math.PI) / 20)),
      );
      graphic += `<rect x="${x - 30}" y="${y - 30}" width="60" height="60" rx="8" fill="none" stroke="${teal}" stroke-width="3" opacity="${animated ? 0 : halo[local]}">${animated ? animate('opacity', halo, count * 24, index * 24) : ''}</rect>`;
    }
    explain =
      middle(520, 498, e.expression, 27, ink, 680, 922) + middle(520, 540, e.message, 17, teal, 600);
  } else if (kind === 'sequence') {
    const x = (a) => 118 + (a * 804) / (e.actors.length - 1),
      dy = Math.min(67, 318 / e.messages.length);
    graphic += e.actors
      .map(
        (v, i) =>
          rect(
            x(i) - 89,
            121,
            178,
            46,
            i === e.messages[e.i].a ? blue : i === e.messages[e.i].b ? teal : soft,
            8,
          ) +
          middle(
            x(i),
            151,
            v,
            18,
            [e.messages[e.i].a, e.messages[e.i].b].includes(i) ? 'white' : ink,
            650,
            160,
          ) +
          line(`M${x(i)} 167V510`, '#b7c8d1', 2, 'stroke-dasharray="5 6"'),
      )
      .join('');
    graphic += e.messages
      .map(({ a, b, name }, i) => {
        const y = 211 + dy * i,
          dir = Math.sign(b - a),
          c = i === e.i ? teal : i < e.i ? '#557182' : '#99aab6',
          start = x(a),
          stop = x(b);
        return (
          line(`M${start} ${y}H${stop}`, c, i === e.i ? 3 : 1.8) +
          `<path d="M${stop} ${y}l${-12 * dir} -6v12Z" fill="${c}"/>` +
          middle(
            (start + stop) / 2,
            y - 10,
            i + 1 + '. ' + name,
            16,
            i === e.i ? teal : muted,
            600,
            Math.abs(start - stop) - 12,
          ) +
          (i === e.i
            ? move(
                `<circle cx="${start}" cy="${y}" r="8" fill="${orange}" stroke="white" stroke-width="2"/>`,
                stop - start,
              )
            : '')
        );
      })
      .join('');
    explain = middle(520, 537, e.message, 20, teal, 650, 910);
  } else {
    const x = (i) => 153 + i * 104,
      take = e.take,
      out = e.lifo ? e.before.length - 1 : 0;
    graphic += middle(
      520,
      138,
      e.lifo ? '마지막에 넣은 값부터 꺼냅니다.' : '먼저 넣은 값부터 꺼냅니다.',
      21,
    );
    graphic +=
      line('M100 242H940M100 348H940', muted, 2) +
      repeat(8, (j) => middle(x(j), 382, `[${j}]`, 16, muted, 500));
    graphic += e.before
      .map((v, i) =>
        move(
          tile(x(i), 295, v, take && i === out ? orange : blue),
          take && !e.lifo && i !== out ? -104 : 0,
          take && i === out ? -94 : 0,
        ),
      )
      .join('');
    if (!take) graphic += move(tile(x(e.before.length), 201, e.value, teal), 0, 94);
    graphic += middle(520, 432, `${e.label}   ${e.value}`, 23, take ? orange : teal, 700);
    explain =
      middle(520, 510, e.message, 22) + middle(520, 547, `연산 후  [ ${e.after.join(', ')} ]`, 17, teal);
  }
  return { graphic, explain };
}
function stageVisibility(i, n, duration = 2 * n) {
  const times = [0],
    values = [i ? 0 : 1];
  if (i) {
    times.push(i / n);
    values.push(1);
  }
  if (i < n - 1) {
    times.push((i + 1) / n);
    values.push(0);
  }
  times.push(1);
  values.push(values.at(-1));
  return `<animate attributeName="opacity" values="${values.join(';')}" keyTimes="${times.join(';')}" dur="${duration}s" calcMode="discrete" repeatCount="indefinite"/>`;
}
function studyLayers(d, tl, animated, frame) {
  const count = tl.events.length,
    current = frame == null ? count - 1 : Math.min(count - 1, Math.floor(frame / 24)),
    layers = { diagram: '', explain: '' };
  tl.events.forEach((e, i) => {
    if (!animated && i !== current) return;
    const { graphic, explain } = eventDrawing(
      d.study.kind,
      e,
      i,
      count,
      animated,
      frame == null ? 23 : frame % 24,
    );
    const group = (body) =>
      `<g data-stage="${i}" opacity="${animated && i !== 0 ? 0 : 1}">${animated ? stageVisibility(i, count) : ''}${body}</g>`;
    layers.diagram += group(graphic);
    layers.explain += group(
      rect(50, 468, 940, 96, '#f5f9fa', 9) +
        explain +
        text(877, 53, `${i + 1} / ${count}`, 18, muted, 600, 110),
    );
  });
  return d.layers
    .filter((l) => l.show && Object.hasOwn(layers, l.id))
    .map((l) => `<g id="layer-${l.id}">${layers[l.id]}</g>`)
    .join('');
}

// The figure numbers PEs by reading order, not by hardware address.
const rngdViews = [
  {
    label: '전체 구조',
    message: 'PE 8개가 각자 라우터 하나를 통해 중앙의 칩 내부망(NoC)에 연결됩니다.',
    icon: 'topology-complex',
  },
  {
    label: 'HBM3 경로',
    message: '두 메모리 네트워크는 각각 위아래 두 줄의 라우터에 연결됩니다.',
    icon: 'stack-3',
  },
  {
    label: 'NoC 라우터',
    message: '가로로 이웃한 라우터와 위아래 라우터 사이에서 데이터를 주고받습니다.',
    icon: 'arrows-cross',
  },
  {
    label: 'PE 내부',
    message: '원본에서 내부를 펼쳐 보인 오른쪽 위 PE입니다. 확대도는 물리 크기와 무관합니다.',
    icon: 'cpu-2',
  },
  {
    label: '입출력과 제어',
    message: 'PCIe와 두 줄의 끝 라우터가 Neural Engine Network에 연결됩니다.',
    icon: 'plug-connected',
  },
];
function rngdDrawing(d, icons, tl, animated, frame) {
  const teal = '#006e65',
    blue = '#2158a5',
    violet = '#7048aa',
    gold = '#a84b13',
    navy = '#163957',
    pale = '#f1f6fa';
  const ico = (k, x, y, z, c) => symbol(icons, k, c, x - z / 2, y - z / 2, z);
  const box = (x, y, w, h, bg, edge, r = 10, sw = 2) =>
    rect(x, y, w, h, bg, r, `stroke="${edge}" stroke-width="${sw}"`);
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const tag = (x, y, s, c) => text(x, y, s, 18, c, 700);
  const centers = [456, 660, 864, 1068];
  const cols = (fn) => centers.map(fn).join('');
  const unit = (x, y, scale = 1) =>
    `<g transform="translate(${x} ${y}) scale(${scale})">` +
    repeat(4, (j) =>
      repeat(4, (i) => rect(i * 10 - 19, j * 10 - 19, 8, 8, (i + j) % 3 === 0 ? '#76d5bc' : teal, 1.6)),
    ) +
    '</g>';
  function pe(x, y, i) {
    const top = i < 4;
    const core = top ? y + 56 : y + 106,
      io = top ? y + 136 : y + 26;
    return (
      `<g data-pe="${i + 1}"><title>PE ${i + 1} · Tensor Unit, SPM, CPU, PE Network, Tensor DMA</title>` +
      box(x - 90, y, 180, 164, '#edf9f5', '#83c4b5', 12) +
      unit(x - 49, core, 1.22) +
      text(x - 8, core - 2, `PE ${i + 1}`, 23, teal, 750) +
      text(x - 8, core + 22, 'Tensor', 17, teal, 550) +
      line(`M${x - 78} ${top ? y + 108 : y + 54}h156`, '#b3dace', 2) +
      ['device-sd-card', 'cpu', 'topology-star-3', 'arrows-exchange']
        .map((k, j) => ico(k, x + 42 * j - 63, io, 27, teal))
        .join('') +
      '</g>'
    );
  }
  function router(x, y, i) {
    return (
      `<g data-router="${i + 1}"><title>Cluster Network Router ${i + 1}</title>` +
      rect(x - 46, y - 27, 92, 54, blue, 9) +
      ico('arrows-cross', x - 20, y, 32, 'white') +
      middle(x + 17, y + 7, `R${i + 1}`, 20, 'white', 750) +
      '</g>'
    );
  }
  function hbm(y) {
    const stack = repeat(4, (i) => {
      const cy = y + 9 - i * 12;
      return (
        `<path d="M54 ${cy}l52 -22 52 22v8l-52 22 -52 -22Z" fill="${i === 3 ? '#b497e3' : '#7651ad'}" stroke="white" stroke-width="2"/>` +
        line(`M54 ${cy}l52 22 52 -22M106 ${cy + 22}v8`, '#e6daf9', 2)
      );
    });
    return (
      `<g data-memory="HBM3">` +
      stack +
      middle(106, y + 66, 'HBM3', 22, violet, 750) +
      line(`M158 ${y - 7}h26m-26 8h26`, violet, 3) +
      box(184, y - 73, 68, 146, '#f4effb', '#bda6db') +
      ico('cpu-2', 218, y - 30, 39, violet) +
      middle(218, y + 17, '제어기', 17, violet, 700) +
      middle(218, y + 45, 'PHY', 17, violet, 700) +
      line(`M252 ${y - 7}h20m-20 8h20`, violet, 3) +
      box(272, y - 73, 72, 146, '#f4effb', '#bda6db') +
      ico('network', 308, y - 30, 37, violet) +
      middle(308, y + 17, '메모리', 17, violet, 700) +
      middle(308, y + 45, '연결망', 17, violet, 700) +
      '</g>'
    );
  }
  function port(x, y, name, icon) {
    return ico(icon, x, y, 41, gold) + middle(x, y + 45, name, 18, gold, 700);
  }
  function ioPanel() {
    return (
      '<g data-io="PCIe">' +
      box(1200, 180, 196, 548, '#fff8ee', '#edccaa', 14) +
      port(1298, 227, 'PCIe', 'plug-connected') +
      line('M1298 294v52m-6 -7l6 7 6 -7', gold, 3) +
      box(1215, 357, 166, 172, '#fff', '#dc9c61') +
      ico('topology-star-3', 1298, 401, 47, gold) +
      middle(1298, 451, 'Neural Engine', 19, gold, 700) +
      middle(1298, 477, 'Network', 19, gold, 700) +
      line('M1215 545h166M1215 635h166', '#e9cbac', 1.6) +
      ico('cpu', 1249, 590, 37, gold) +
      text(1278, 584, 'Dual Core', 17, gold, 680) +
      text(1278, 607, 'CPU', 17, gold, 680) +
      ico('shield-lock', 1249, 680, 37, gold) +
      text(1278, 675, 'Security', 17, gold, 680) +
      text(1278, 698, 'Engine', 17, gold, 680) +
      '</g>'
    );
  }
  function wires() {
    let s = rect(364, 370, 807, 178, '#eef5ff', 14);
    for (const y of [412, 506]) {
      s += repeat(3, (i) =>
        repeat(4, (j) =>
          line(`M${centers[i] + 46} ${y - 12 + j * 8}h112`, j % 2 ? '#80a7d9' : '#447bbc', 3),
        ),
      );
      s += line(`M1114 ${y - 5}h101m-101 10h101`, gold, 3);
    }
    s += cols((x) =>
      repeat(2, (j) =>
        line(`M${x - 6 + j * 12} 344V385M${x - 6 + j * 12} 439V479M${x - 6 + j * 12} 533V564`, blue, 3),
      ),
    );
    s +=
      line('M308 335V412H410M308 583V506H410', violet, 4) +
      line('M291 335V426L373 493H410', violet, 4) +
      line('M291 583V492L373 425H410', 'white', 11) +
      line('M291 583V492L373 425H410', violet, 4);
    const arrow = (x, y, a, c) =>
      `<path d="M-6 -5L4 0L-6 5Z" transform="translate(${x} ${y}) rotate(${a})" fill="${c}"/>`;
    s += cols((x) =>
      [361, 459, 549].map((y) => arrow(x - 6, y, 90, blue) + arrow(x + 6, y, -90, blue)).join(''),
    );
    s += [412, 506].map((y) => arrow(1164, y - 5, 180, gold) + arrow(1164, y + 5, 0, gold)).join('');
    return s;
  }
  const heading =
    tag(52, 149, 'HBM3 × 2', violet) +
    tag(367, 149, '연산 블록  PE × 8', teal) +
    tag(1202, 149, '입출력 · 제어', gold);
  const board =
    heading +
    ioPanel() +
    wires() +
    hbm(262) +
    hbm(656) +
    cols((x, i) => pe(x, 180, i) + pe(x, 564, i + 4) + router(x, 412, i) + router(x, 506, i + 4)) +
    text(52, 414, 'NoC', 32, blue, 780) +
    text(52, 448, '칩 내부망', 20, navy, 650) +
    ico('arrows-cross', 69, 487, 35, blue) +
    text(98, 494, '라우터 × 8', 21, blue, 700) +
    repeat(3, (i) => middle(558 + 204 * i, 465, '↔', 24, blue, 700));
  function metric(x, w, label, value, c) {
    return text(x, 785, label, 18, muted, 600, w) + text(x, 823, value, 26, c, 730, w);
  }
  const stats =
    line('M52 753H1388', '#cddce4', 2) +
    metric(52, 294, 'HBM3 한 경로', '6 Gbps × 1,024', violet) +
    metric(379, 267, 'HBM 전체 대역폭', '1.5 TB/s', violet) +
    metric(674, 303, '링크 대역폭', '256 GB/s', blue) +
    metric(982, 408, '라우터 수신 / 송신', 'Rx 1 TB/s  ·  Tx 1 TB/s', blue);
  function peZoom() {
    const sliceRows = repeat(2, (row) =>
      repeat(4, (col) => {
        const x = 116 + col * 183,
          y = 240 + row * 94;
        return (
          box(x, y, 169, 80, 'white', '#acd6cc', 7) +
          unit(x + 34, y + 40, 0.86) +
          text(x + 65, y + 47, 'Slice', 20, teal, 650)
        );
      }),
    );
    const blocks = [
      ['device-sd-card', 'SPM', '로컬 메모리'],
      ['cpu', 'CPU', '연산 제어'],
      ['topology-star-3', 'PE Network', '내부 연결망'],
      ['arrows-exchange', 'Tensor DMA', '텐서 전송'],
    ];
    return (
      tag(52, 149, 'PE 4  /  오른쪽 위 연산 블록', teal) +
      box(52, 178, 852, 543, '#edf9f5', '#83c4b5', 14) +
      sliceRows +
      middle(478, 462, 'Tensor Unit', 32, teal, 740) +
      `<g transform="translate(0 255)">${sliceRows}</g>` +
      blocks
        .map(([k, a, b], i) => {
          const x = 52 + i * 217;
          return (
            box(x, 741, 201, 100, pale, '#bfceda') +
            ico(k, x + 32, 791, 37, blue) +
            text(x + 60, 783, a, 19, navy, 700) +
            text(x + 60, 812, b, 17, muted, 520)
          );
        })
        .join('') +
      tag(968, 149, '전체 칩에서의 위치', navy) +
      repeat(8, (i) => {
        const x = 968 + (i % 4) * 106,
          y = i < 4 ? 180 : 343;
        return (
          rect(x, y, 94, 115, i === 3 ? teal : '#e0ecf0', 8) +
          ico('cpu-2', x + 47, y + 42, 44, i === 3 ? 'white' : '#8096a5') +
          middle(x + 47, y + 91, `PE ${i + 1}`, 18, i === 3 ? 'white' : navy, 700)
        );
      }) +
      line('M988 319H1354', blue, 5) +
      repeat(4, (i) => dot(1015 + i * 106, 319, 10, blue)) +
      text(968, 540, 'PE 한 개의 구성', 26, navy, 720) +
      text(968, 597, '텐서 연산부와 로컬 메모리,', 22, navy, 520) +
      text(968, 637, '제어·전송 장치가 함께 있습니다.', 22, navy, 520) +
      text(968, 727, 'Slice 배열', 20, teal, 700) +
      text(968, 774, '위 8개 + 아래 8개', 29, teal, 730) +
      text(968, 818, '원본에 표시된 PE 한 개 기준', 18, muted, 500)
    );
  }
  function pulse(points, color, stage) {
    const lens = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
    const length = lens.reduce((x, y) => x + y, 0);
    function sample(f) {
      let offset = length * pose(f).progress;
      for (let j = 0; j < lens.length; j++) {
        if (offset <= lens[j] || j === lens.length - 1)
          return points[j]
            .map((v, k) => round(v + ((points[j + 1][k] - v) * offset) / lens[j]))
            .join(' ');
        offset -= lens[j];
      }
    }
    const pos = Array.from({ length: 24 }, (_, i) => sample(i));
    return (
      line('M' + points.map((p) => p.join(' ')).join('L'), color, 5) +
      `<g transform="translate(${pos[animated ? 0 : (frame ?? 23) % 24]})">${animated ? animate('translate', pos, tl.frames, stage * 24) : ''}<circle r="10" fill="${color}" stroke="white" stroke-width="3"/></g>`
    );
  }
  function focus(i) {
    if (i === 1)
      return (
        pulse(
          [
            [308, 335],
            [308, 412],
            [410, 412],
          ],
          violet,
          i,
        ) +
        pulse(
          [
            [291, 335],
            [291, 426],
            [373, 493],
            [410, 493],
          ],
          violet,
          i,
        ) +
        pulse(
          [
            [308, 583],
            [308, 506],
            [410, 506],
          ],
          violet,
          i,
        ) +
        pulse(
          [
            [291, 583],
            [291, 492],
            [373, 425],
            [410, 425],
          ],
          violet,
          i,
        )
      );
    if (i === 2)
      return (
        repeat(
          3,
          (j) =>
            pulse(
              [
                [centers[j] + 46, 408],
                [centers[j + 1] - 46, 408],
              ],
              blue,
              i,
            ) +
            pulse(
              [
                [centers[j + 1] - 46, 510],
                [centers[j] + 46, 510],
              ],
              blue,
              i,
            ),
        ) +
        cols((x) =>
          pulse(
            [
              [x - 6, 439],
              [x - 6, 479],
            ],
            blue,
            i,
          ),
        )
      );
    if (i === 4)
      return (
        pulse(
          [
            [1298, 294],
            [1298, 346],
          ],
          gold,
          i,
        ) +
        pulse(
          [
            [1215, 407],
            [1114, 407],
          ],
          gold,
          i,
        ) +
        pulse(
          [
            [1114, 511],
            [1215, 511],
          ],
          gold,
          i,
        )
      );
    return '';
  }
  const visible = (id) => d.layers.some((l) => l.id === id && l.show),
    current = frame === null ? 0 : Math.floor(frame / 24);
  const group = (i, body) =>
    `<g data-stage="${i}" opacity="${animated && i !== 0 ? 0 : 1}">${animated ? stageVisibility(i, tl.events.length) : ''}${body}</g>`;
  const showBoard = animated
    ? '<animate attributeName="opacity" values="1;0;1" keyTimes="0;0.6;0.8" dur="10s" calcMode="discrete" repeatCount="indefinite"/>'
    : '';
  let out = '';
  if (visible('diagram')) {
    if (animated || current !== 3) out += `<g id="rngd-board">${showBoard}${board}${stats}</g>`;
    if (animated || current === 3) out += group(3, peZoom());
  }
  if (visible('explain')) {
    out += rect(52, 862, 1336, 54, '#eff5f8', 7);
    tl.events.forEach((e, i) => {
      if (animated || current === i)
        out += group(
          i,
          (visible('diagram') ? focus(i) : '') +
            ico(e.icon, 83, 889, 30, blue) +
            text(111, 896, e.message, 20, navy, 620, 1250),
        );
    });
  }
  return (
    out +
    text(52, 951, 'FuriosaAI  ·  RNGD  ·  Interconnection Networks  (2024)', 16, muted, 500) +
    text(
      1388,
      951,
      '원본의 대역폭 표기  ·  PE와 라우터 번호는 위치 표시용',
      16,
      muted,
      500,
      750,
      'text-anchor="end"',
    )
  );
}

const controlNames = {
  press: '누름 버튼',
  lift: '세로 슬라이더',
  turn: '회전 다이얼',
  overlay: '설명 오버레이',
};
function validateControls(nodes) {
  const parts = new Set(nodes.filter((n) => !n.bits).map((n) => n.id));
  for (const n of nodes) {
    const c = n.control;
    if (c === undefined) continue;
    if (!c || n.bits || !Object.hasOwn(controlNames, c.kind) || !parts.has(c.target))
      throw Error('조작 방식과 대상 부품을 확인하세요.');
    if (
      !Number.isInteger(c.value) ||
      c.value < 0 ||
      c.value > 100 ||
      (c.kind === 'press' && ![0, 100].includes(c.value)) ||
      typeof c.face !== 'boolean' ||
      typeof c.message !== 'string' ||
      c.message.length > 500 ||
      !Number.isInteger(c.amount) ||
      c.amount < 1 ||
      c.amount > 360
    )
      throw Error('초깃값, 이동 거리 또는 회전 각도를 확인하세요.');
    if (
      c.kind !== 'overlay' &&
      nodes.some((m) => m !== n && m.control?.kind === c.kind && m.control.target === c.target)
    )
      throw Error('같은 부품에 같은 동작이 두 번 연결되어 있습니다.');
  }
}
function controlLabel(c, v) {
  if (c.kind === 'press') return v ? '켜짐' : '꺼짐';
  if (c.kind === 'overlay') return '설명 보기';
  return c.kind === 'turn' ? Math.round((c.amount * v) / 100) + '°' : v + '%';
}
function knobFace(value, color) {
  const at = (a, r) => [
    round(r * Math.sin((a * Math.PI) / 180)),
    round(-r * Math.cos((a * Math.PI) / 180)),
  ];
  const tick = (a, i) =>
    line(
      `M${at(a, i % 3 === 0 ? 40 : 43).join(' ')}L${at(a, 47).join(' ')}`,
      a <= value * 2.7 - 135 ? color : '#94a9b9',
      i % 3 === 0 ? 2.6 : 1.5,
    );
  return (
    repeat(19, (i) => tick(i * 15 - 135, i)) +
    `<circle cy="2" r="35" fill="#a2b1bd"/><circle r="35" fill="#263e50"/><circle r="29" fill="#344e62" stroke="#526b7a"/><g transform="rotate(${round(value * 2.7 - 135)})"><path d="M0 -30V-16" stroke="#b4ffec" stroke-width="5" stroke-linecap="round"/></g>`
  );
}
function controlFace(n, v = n.control.value) {
  const c = n.control,
    k = c.kind,
    col = colors[n.color];
  let art = '';
  if (k === 'turn') art = knobFace(v, col);
  if (k === 'lift') {
    const y = 42 - v * 0.84;
    art =
      repeat(11, (i) => line(`M-25 ${i * 8.4 - 42}h${i % 5 ? 6 : 11}`, '#728899', 1.5)) +
      rect(-4, -46, 8, 92, '#243b50', 4) +
      rect(-2, y, 4, 44 - y, col, 2) +
      rect(-16, y - 10, 32, 22, '#99adbc', 5) +
      rect(-16, y - 12, 32, 22, '#f8fbfd', 5, 'stroke="#93a6b4"') +
      line(`M-11 ${y - 1}h22`, col, 3);
  }
  if (k === 'press')
    art = `<circle r="42" fill="#e0e9ee"/><circle r="36" fill="#192f40"/><circle cy="${v ? 0 : -5}" r="32" fill="${v ? col : '#496579'}" stroke="${v ? '#91ead8' : '#839aa9'}" stroke-width="2"/><path transform="translate(0 ${v ? 0 : -5})" d="M0 -17V-1M-9 -10A15 15 0 1 0 9 -10" fill="none" stroke="white" stroke-width="3.5" stroke-linecap="round"/>`;
  if (k === 'overlay')
    art =
      rect(-37, -39, 64, 65, '#d9e4ed', 6) +
      rect(-25, -27, 64, 63, 'white', 6, `stroke="${col}" stroke-width="2.4"`) +
      line('M-11 -9h36M-11 4h36M-11 17h21', col, 3);
  return (
    rect(-110, -68, 220, 136, '#f6f9fb', 10, 'stroke="#bfcfd9" stroke-width="1.5"') +
    `<g transform="translate(-53 0)">${art}</g>` +
    text(2, -25, n.name, 17, ink, 700, 103) +
    text(2, 6, controlLabel(c, v), 19, col, 730, 102) +
    text(
      2,
      34,
      { lift: '위아래로 끌기', turn: '돌리기', press: '눌러 전환', overlay: '눌러 열기' }[k],
      13,
      muted,
      550,
      101,
    )
  );
}
function controlExample() {
  const nodes = [
    ['lamp', 'bulb', '전원 표시등', '버튼으로 켜기', 'teal'],
    ['gate', 'layout-rows', '흡기 댐퍼', '수직 이동', 'blue'],
    ['rotor', 'propeller', '송풍 팬', '각도 조절', 'teal'],
    ['guide', 'book', '사용 안내', '설명 열기', 'violet'],
  ].map(([id, icon, name, detail, color], i) => ({
    id,
    icon,
    name,
    detail,
    color,
    x: 151 + i * 246,
    y: 238,
  }));
  const controls = ['press', 'lift', 'turn', 'overlay'].map((kind, i) => ({
    id: 'ctrl' + i,
    icon: ['power', 'adjustments', 'rotate-clockwise', 'info-circle'][i],
    name: ['전원', '높이', '회전각', '조작법'][i],
    color: nodes[i].color,
    x: nodes[i].x,
    y: 449,
    control: {
      kind,
      target: nodes[i].id,
      amount: [1, 88, 360, 1][i],
      value: [0, 50, 0, 0][i],
      face: true,
      message:
        i === 3
          ? '전원 버튼을 누르면 표시등이 켜집니다. 세로 손잡이를 위로 끌면 댐퍼가 올라갑니다. 다이얼을 시계 방향으로 돌리면 팬이 회전합니다.\n\n각 조작은 독립적으로 작동합니다. 초기화를 누르면 처음 상태로 돌아갑니다.'
          : '',
    },
  }));
  return normalize({
    title: '환기 장치 조작 패널',
    subtitle: '아래 조작부를 눌러 위쪽 부품의 변화를 확인하세요. 각도와 높이는 설명용 예시입니다.',
    nodes: [...nodes, ...controls],
  });
}
function nodeVisual(n, nodes, icons, values) {
  const value = (m) => values?.get(m.id) ?? m.control.value;
  let y = n.y,
    turn = 0,
    on = false;
  for (const m of nodes) {
    const c = m.control;
    if (!c || c.target !== n.id) continue;
    if (c.kind === 'lift') y -= round((c.amount * (value(m) - c.value)) / 100);
    if (c.kind === 'turn') turn = round((c.amount * value(m)) / 100);
    if (c.kind === 'press') on = !!value(m);
  }
  let body = n.control?.face ? controlFace(n, value(n)) : block(n, icons);
  if (turn && !(n.control?.face && n.control.target === n.id && n.control.kind === 'turn')) {
    const center = n.detail ? -23 : -15;
    if (!n.shape && !n.control?.face)
      body = body.replace(
        /<g transform="translate\(-56 /,
        `<g transform="rotate(${turn} 0 ${center}) translate(-56 `,
      );
    else body = `<g transform="rotate(${turn})">${body}</g>`;
  }
  if (on)
    body +=
      rect(-110, -68, 220, 136, '#0fb884', 11, 'fill-opacity=".12" stroke="#058465" stroke-width="3"') +
      '<circle cx="88" cy="-46" r="9" fill="#008968" stroke="white" stroke-width="2"/>';
  return { body, y };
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
  '반도체 패키지 · CoWoS-S': normalize({
    title: 'CoWoS-S 반도체 패키지',
    subtitle: '첨부 자료 기준의 설명용 배치: SoC, HBM3 두 스택, 실리콘 인터포저와 패키지 기판',
    study: { kind: 'package3d', ...packageDefaults },
    nodes: [],
    layers: [
      layer('substrate', '패키지 기판'),
      layer('bridge', '실리콘 인터포저'),
      layer('hbm', 'HBM3 두 스택'),
      layer('soc', 'SoC 다이'),
      layer('labels', '사양과 지시선'),
    ],
  }),
  '입체 기판 · HOST와 RNGD': normalize({
    title: 'HOST와 RNGD 입체 기판',
    subtitle: '예시: CPU, PCIe, 두 연산 클러스터와 HBM 스택',
    study: { kind: 'board3d', ...boardDefaults },
    nodes: [],
    layers: [
      layer('base', '기판과 PCIe'),
      layer('host', '호스트'),
      layer('compute', '연산 클러스터'),
      layer('memory', 'HBM 스택'),
      layer('signal', '신호 강조'),
    ],
  }),
  '가속기 서버 · 내부 구조': normalize({
    title: '가속기 서버  /  내부 구조',
    subtitle: '가속기 카드 8장  ·  메인보드와 메모리  ·  냉각 팬과 방열판  ·  별도 전시 기판',
    nodes: [],
    study: { kind: 'server' },
    layers: [layer('diagram', '서버 내부'), layer('explain', '부품과 설명')],
  }),
  '서버 부품 · 자유 배치': normalize({
    title: '서버 부품',
    subtitle: '각 기호를 끌어 배치하거나 부품 목록에서 더 추가할 수 있습니다.',
    nodes: Object.keys(serverParts).map((type, i) => ({
      id: 'hw' + i,
      type,
      x: 164 + (i % 4) * 264,
      y: 226 + Math.floor(i / 4) * 206,
    })),
  }),
  'RNGD · 칩 내부망': normalize({
    title: 'RNGD  /  칩 내부 연결망',
    subtitle: '두 HBM3 경로가 칩 내부망을 통해 위아래 네 개씩 배치된 연산 블록(PE)과 연결됩니다.',
    nodes: [],
    study: { kind: 'rngd' },
    layers: [layer('diagram', '칩 구조'), layer('explain', '경로와 설명')],
  }),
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
  워크플로: workflow(),
  '조건 흐름도': flowchart(),
  '협업 시퀀스': lesson(
    '배포 요청과 응답',
    '참여자별 세로선을 따라 위에서 아래로 메시지를 읽습니다.',
    'sequence',
    '개발자, 코드 저장소, CI, 운영자',
    '1>2: 변경 제출\n2>3: 테스트 요청\n3>2: 통과 보고\n2>4: 승인 요청\n4>2: 배포 승인\n2>1: 완료 통지',
  ),
  '조작 패널 · 환기 장치': controlExample(),
  '퀵 정렬': lesson(
    '퀵 정렬  /  Quicksort',
    '마지막 값을 피벗으로 삼아 배열을 둘로 나누고, 각 구간에 같은 방법을 반복합니다.',
    'quick',
    '7, 2, 8, 1, 6, 3, 5',
  ),
  '버블 정렬': lesson(
    '버블 정렬',
    '왼쪽부터 이웃한 두 값을 비교해 큰 값을 오른쪽으로 옮깁니다.',
    'sort',
    '7, 3, 5, 2, 8',
  ),
  '행렬 곱셈': lesson(
    '행렬 곱셈',
    'A의 한 행과 B의 한 열에서 같은 순번의 두 수를 곱하고, 그 곱을 더해 C의 한 칸을 채웁니다.',
    'matrix',
    '1 2 3; 4 5 6',
    '7 8; 9 10; 11 12',
  ),
  스택: lesson(
    '스택 · LIFO',
    '오른쪽 끝이 스택의 윗부분입니다. 같은 쪽에서 넣고 꺼냅니다.',
    'stack',
    '3, 5, 8, -, 2, -',
  ),
  큐: lesson(
    '큐 · FIFO',
    '오른쪽에서 넣고 왼쪽에서 꺼냅니다. 칸의 이동은 논리적 순서를 뜻합니다.',
    'queue',
    '3, 5, 8, -, 2, -',
  ),
  '최대 힙': lesson(
    '최대 힙 · 삽입',
    '배열과 이진 트리는 같은 자료를 나타냅니다. 새 값이 부모보다 크면 두 위치를 바꿉니다.',
    'heap',
    '6, 4, 9, 2, 7, 3, 8',
  ),
  ...mathExamples,
  '빈 도면': normalize({ nodes: [] }),
};
export function validateMark(mark) {
  const coord = (v) => Number.isFinite(v) && Math.abs(v) <= 100000;
  if (!mark || (!mark.path && !mark.photo)) throw Error('선 또는 사진이 필요합니다.');
  const { path: p, photo: q } = mark;
  if (
    p &&
    (!Array.isArray(p.points) ||
      ![2, 4].includes(p.points.length) ||
      p.points.some((pair) => !Array.isArray(pair) || pair.length !== 2 || !pair.every(coord)) ||
      !/^#[0-9a-f]{6}$/i.test(p.color) ||
      !coord(p.width) ||
      p.width < 1 ||
      p.width > 20 ||
      typeof p.arrow !== 'boolean' ||
      typeof p.dash !== 'boolean')
  )
    throw Error('주석 선의 좌표와 스타일을 확인하세요.');
  if (
    q &&
    (![q.x, q.y, q.w, q.h, q.opacity].every(coord) ||
      q.w < 8 ||
      q.h < 8 ||
      q.opacity < 0.05 ||
      q.opacity > 1 ||
      !['meet', 'slice'].includes(q.fit) ||
      !/^x(Min|Mid|Max)Y(Min|Mid|Max)$/.test(q.align) ||
      typeof q.src !== 'string' ||
      q.src.length > 5500000 ||
      !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(q.src))
  )
    throw Error('사진의 형식, 크기 또는 위치를 확인하세요.');
}
export function markName(m) {
  return [m.path ? (m.path.points.length === 4 ? '베지어 곡선' : '직선') : '', m.photo ? '사진' : '']
    .filter(Boolean)
    .join(' + ');
}
export function drawMark(m, editing = false) {
  validateMark(m);
  const { path: p, photo: q } = m;
  let body = '';
  if (q) {
    body += `<image x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" opacity="${q.opacity}" preserveAspectRatio="${q.align} ${q.fit}" href="${q.src}"/>`;
    if (editing)
      body += rect(
        q.x,
        q.y,
        q.w,
        q.h,
        'transparent',
        0,
        'stroke="#00796f" stroke-dasharray="6 4" stroke-width="1.6" data-handle="photo" cursor="move"',
      );
  }
  if (p) {
    const a = p.points,
      d =
        'M' +
        a[0].join(' ') +
        (a.length === 4 ? ' C' : ' L') +
        a
          .slice(1)
          .map((pair) => pair.join(' '))
          .join(' ');
    body += line(d, p.color, p.width, p.dash ? 'stroke-dasharray="9 6"' : '');
    if (p.arrow) {
      const [x, y] = a.at(-1),
        [u, v] =
          a
            .slice(0, -1)
            .reverse()
            .find(([a, b]) => a !== x || b !== y) ?? a[0];
      body += `<path transform="translate(${x} ${y}) rotate(${(Math.atan2(y - v, x - u) * 180) / Math.PI}) scale(${0.8 + p.width / 9})" d="M2 0L-13 -7L-10 0L-13 7Z" fill="${p.color}"/>`;
    }
    if (editing) {
      body += line(d, 'transparent', Math.max(19, p.width + 8), 'cursor="move" data-handle="path"');
      if (a.length === 4)
        body += line(
          `M${a[0]}L${a[1]}M${a[2]}L${a[3]}`,
          '#385872',
          1.5,
          'stroke-dasharray="4 4" pointer-events="none"',
        );
      body += a
        .map(
          ([x, y], i) =>
            `<circle data-handle="p${i}" cx="${x}" cy="${y}" r="7.5" cursor="grab" fill="${!i || i === a.length - 1 ? 'white' : '#ffbe4b'}" stroke="#184360" stroke-width="2"/>`,
        )
        .join('');
    }
  }
  if (editing && q)
    body += [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]
      .map(([u, v], i) =>
        rect(
          q.x + u * q.w - 6,
          q.y + v * q.h - 6,
          12,
          12,
          'white',
          2,
          `data-handle="r${i}" stroke="#00796f" stroke-width="2" cursor="${i === 0 || i === 3 ? 'nwse' : 'nesw'}-resize"`,
        ),
      )
      .join('');
  return body;
}
function validateSpan(a) {
  if (a.endFrame === undefined) return;
  if (
    !Number.isSafeInteger(a.frame) ||
    a.frame < 0 ||
    !Number.isSafeInteger(a.endFrame) ||
    a.endFrame < a.frame
  )
    throw Error('주석의 시작과 끝을 순서대로 입력하세요.');
}
export function inSpan(a, f) {
  return a.endFrame === undefined || (f >= a.frame && f <= a.endFrame);
}
function placedMarks(d, frames, animated, current) {
  return (d.artwork ?? [])
    .map((a) => {
      if (!animated && !inSpan(a, current ?? frames - 1)) return '';
      let gate = '',
        display = '';
      if (animated && a.endFrame !== undefined) {
        if (a.frame >= frames) return '';
        const times = [0],
          values = [a.frame ? 'none' : 'inline'];
        if (a.frame) {
          display = ' display="none"';
          times.push(a.frame / frames);
          values.push('inline');
        }
        // The last cell stays on screen for a full 1/12 second.
        if (a.endFrame < frames - 1) {
          times.push((a.endFrame + 1) / frames);
          values.push('none');
        }
        if (times.length > 1)
          gate =
            '<animate attributeName="display" values="' +
            values.join(';') +
            '" keyTimes="' +
            times.join(';') +
            '" dur="' +
            frames / 12 +
            's" calcMode="discrete" repeatCount="indefinite"/>';
      }
      return (
        '<g id="placed-' +
        a.id +
        '" pointer-events="none"' +
        display +
        '>' +
        gate +
        drawMark(a.mark) +
        '</g>'
      );
    })
    .join('');
}

export function validate(d, icons) {
  if (d.study) {
    if (d.study.kind === 'math') mathModel(d.study);
    else trace(d.study);
    if (d.nodes.length || d.edges.length) throw Error('단계 도면과 자유 배치 도면은 따로 작성하세요.');
  }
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
    } else if (n.svg !== undefined) {
      readSymbol(n.svg);
    } else if (n.icon ? !Object.hasOwn(icons, n.icon) : !Object.hasOwn(parts, n.type))
      throw Error('부품 또는 아이콘 이름 확인: ' + n.id);
  }
  validateControls(d.nodes);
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
  const placements = new Set();
  for (const a of d.artwork ?? []) {
    if (!key(a.id) || placements.has(a.id)) throw Error('도면 배치 ID 오류');
    placements.add(a.id);
    validateSpan(a);
    validateMark(a.mark);
  }
  for (const a of d.notes) {
    unique(a.id);
    validateSpan(a);
    if (a.mark) validateMark(a.mark);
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
// 112 × 72 drawing surface; keep silhouettes legible in the parts panel.
export function emblem(type, c) {
  if (Object.hasOwn(serverParts, type)) return hardwareIcon(type, c);
  const dark = '#183952',
    paper = '#fff',
    light = '#ddf3fb',
    mint = '#65e1c1',
    gold = '#ffbc49',
    hot = '#ff8359';
  const R = rect,
    L = line,
    N = repeat;
  const P = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const O = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const arc = (d, w = 4, color = c) => L(d, color, w);
  const chip = () =>
    N(7, (i) => {
      const a = 15 + i * 7;
      return R(18, a, 76, 4, dark, 1.5) + R(a + 20, 2, 4, 68, dark, 1.5);
    }) +
    R(25, 8, 62, 56, c, 8) +
    R(32, 14, 48, 44, dark, 5);
  const bars = (n, x, y, gap) => N(n, (i) => R(x + i * gap, y, 5, 14, i === n - 1 ? gold : mint, 1.5));
  const rack = (x, y, w, h) =>
    R(x, y, w, h, dark, 5) + R(x + 5, y + 5, w - 10, h - 10, c, 3) + O(x + w - 12, y + h / 2, 3, gold);
  const wave = (x, y, color) => arc(`M${x} ${y}q7 -26 14 0t14 0t14 0t14 0`, 3.5, color);
  const arrow = (x, y, len, fill) => P(`M${x} ${y - 5}h${len - 13}v-8l15 13 -15 13v-8H${x}Z`, fill);
  switch (type) {
    case 'cpu':
      return (
        chip() +
        N(4, (i) =>
          R(36 + (i % 2) * 22, 18 + Math.floor(i / 2) * 20, 18, 16, [mint, light, light, gold][i], 2),
        ) +
        O(30, 13, 1.7, paper)
      );
    case 'npu':
      return (
        P('M56 0L101 21V51L56 72L11 51V21Z', c) +
        P('M56 6L94 24V48L56 66L18 48V24Z', dark) +
        N(3, (i) =>
          N(3, (j) => L(`M${29 + i * 18} ${22 + j * 14}h18${j < 2 ? 'm-18 0l18 14' : ''}`, mint, 1.6)),
        ) +
        N(12, (i) =>
          O(29 + (i % 4) * 18, 22 + Math.floor(i / 4) * 14, 4.6, [1, 6, 11].includes(i) ? gold : paper),
        )
      );
    case 'gpu':
      return (
        R(8, 10, 96, 49, c, 6) +
        R(16, 17, 80, 35, dark, 4) +
        N(8, (i) => P(`M${21 + 9 * i} 45l5 -21h6l-5 21Z`, i % 3 === 0 ? gold : mint)) +
        N(10, (i) => R(23 + i * 6, 59, 4, 7, gold, 1)) +
        L('M6 4v61', dark, 4)
      );
    case 'dma':
      return (
        R(3, 12, 20, 48, dark, 5) +
        R(89, 12, 20, 48, dark, 5) +
        N(
          3,
          (i) =>
            R(8, 18 + i * 13, 10, 9, i ? light : gold, 2) +
            R(94, 18 + i * 13, 10, 9, i === 2 ? gold : mint, 2),
        ) +
        arrow(29, 23, 53, c) +
        `<g transform="translate(112 72) rotate(180)">${arrow(29, 23, 53, '#d36c1e')}</g>`
      );
    case 'hbm':
      return (
        N(
          4,
          (i) =>
            `<g transform="translate(0 ${3 + (3 - i) * 11})">` +
            P('M12 14L56 1L100 14V21L56 35L12 21Z', dark) +
            P('M12 14L56 1L100 14L56 28Z', i === 3 ? c : '#a592db') +
            P('M56 28L100 14V21L56 35Z', c) +
            N(4, (j) => L(`M${22 + j * 7} ${20 + j * 2.15}v3`, gold, 2.4)) +
            '</g>',
        ) + L('M36 18L56 12L76 18L56 24Z M46 15L66 21M46 21L66 15', paper, 1.6)
      );
    case 'sram':
      return (
        R(5, 9, 102, 54, c, 6) +
        R(10, 14, 92, 44, dark, 3) +
        N(18, (i) =>
          R(
            15 + (i % 6) * 14,
            19 + Math.floor(i / 6) * 12,
            11,
            9,
            [2, 8, 14].includes(i) ? gold : i < 6 ? mint : light,
            1.5,
          ),
        ) +
        N(9, (i) => R(15 + 10 * i, 63, 6, 5, gold, 1))
      );
    case 'cache':
      return (
        R(10, 7, 68, 58, dark, 8) +
        N(4, (i) => R(17, 14 + i * 12, 52, 8, i === 1 ? gold : mint, 2)) +
        P('M82 4L54 41H72L65 69L103 27H83L94 4Z', '#f39817')
      );
    case 'queue':
      return (
        L('M8 12H104M8 60H104', dark, 4) +
        N(4, (i) => R(9 + i * 19, 21, 15, 30, i === 3 ? gold : c, 3)) +
        arrow(86, 36, 21, dark)
      );
    case 'switch':
      return (
        R(6, 25, 100, 37, dark, 7) +
        N(
          6,
          (i) =>
            R(12 + i * 15, 32, 12, 14, light, 2) +
            R(15 + i * 15, 39, 6, 8, c, 1) +
            R(14 + i * 15, 51, 8, 4, i === 4 ? gold : mint, 1),
        ) +
        L('M24 16h64m-7 -7l7 7 -7 7M31 9l-7 7 7 7', c, 4)
      );
    case 'client':
      return (
        R(12, 4, 88, 53, dark, 6) +
        R(18, 10, 76, 40, light, 2) +
        R(43, 57, 26, 8, dark) +
        R(32, 64, 48, 5, dark, 2) +
        L('M29 22l9 8 -9 8M44 38h16', c, 4) +
        P('M69 21L93 38L82 39L87 49L81 52L76 41L69 48Z', '#db6628')
      );
    case 'gateway':
      return (
        L('M12 36H36M67 36H78V12H99M78 36V60H99', dark, 4) +
        O(12, 36, 7, gold) +
        R(32, 9, 34, 54, c, 6) +
        N(3, (i) => R(39, 17 + i * 14, 20, 8, light, 2)) +
        N(3, (i) => O(99, 12 + i * 24, 7, i === 1 ? gold : c))
      );
    case 'api':
      return (
        R(10, 6, 92, 60, dark, 8) +
        R(16, 21, 80, 39, c, 3) +
        N(3, (i) => O(21 + i * 9, 14, 2.5, [hot, gold, mint][i])) +
        L('M39 31l-12 10 12 9M73 31l12 10 -12 9M61 27L51 54', paper, 4)
      );
    case 'worker':
      return N(
        3,
        (i) => rack(17, 3 + i * 23, 78, 20) + N(3, (j) => R(25 + j * 6, 9 + 23 * i, 3, 8, mint, 1)),
      );
    case 'db':
      return N(
        3,
        (i) =>
          `<g transform="translate(0 ${i * 18})">` +
          P('M21 14V25C21 42 91 42 91 25V14Z', dark) +
          P('M21 12V22C21 39 91 39 91 22V12Z', c) +
          `<ellipse cx="56" cy="13" rx="35" ry="11" fill="${i ? '#beb2ed' : '#e0dbfb'}"/>` +
          O(79, 25, 2.5, gold) +
          '</g>',
      );
    case 'auth':
      return (
        P('M56 1L91 14Q91 56 56 71Q21 56 21 14Z', dark) +
        P('M56 8L84 18Q84 50 56 64Q28 50 28 18Z', c) +
        L('M41 35l11 11 19 -21', paper, 6)
      );
    case 'cloud':
      return (
        P('M27 59C-1 59 0 25 25 24C34 -1 73 -3 81 25C112 22 114 59 90 59Z', c) +
        L('M42 38l14 -13 14 13M56 25v29', paper, 5) +
        R(40, 63, 32, 5, gold, 2)
      );
    case 'storage':
      return (
        R(17, 4, 78, 64, dark, 7) +
        R(24, 10, 64, 50, c, 4) +
        O(54, 35, 22, light) +
        O(54, 35, 10, dark) +
        O(54, 35, 4, gold) +
        P('M81 46L58 41L78 56Z', '#db6628') +
        bars(3, 28, 55, 7)
      );
    case 'monitor':
      return (
        R(8, 5, 96, 54, dark, 6) +
        R(15, 12, 82, 40, c, 3) +
        L('M18 39h15l9 -13 9 16 9 -21 9 15h22', paper, 3) +
        O(60, 21, 4, gold) +
        R(44, 59, 24, 6, dark) +
        R(32, 64, 48, 5, dark, 2)
      );
    case 'sensor':
      return (
        L('M56 38v24M38 66h36', dark, 6) +
        O(56, 30, 10, c) +
        N(2, (i) => {
          const k = 16 + 12 * i;
          return arc(
            `M${56 - k} ${30 - k * 0.75}q${-k} ${k * 0.75} 0 ${k * 1.5}M${56 + k} ${30 - k * 0.75}q${k} ${k * 0.75} 0 ${k * 1.5}`,
            4.5,
            i ? c : dark,
          );
        })
      );
    case 'adc':
      return (
        P('M8 5H72L105 36L72 67H8Z', c) +
        L('M15 36q6 -34 12 0t12 0', paper, 3) +
        L('M49 47h9V36h10V25h12', gold, 4)
      );
    case 'dsp':
      return chip() + L('M36 37h6l5 -11 7 20 7 -24 6 15h8', mint, 3.6) + O(61, 22, 3.5, gold);
    case 'filter':
      return P('M5 7H107L70 43V58L42 69V43Z', c) + wave(28, 24, paper) + R(49, 46, 14, 6, gold, 2);
    case 'power':
      return O(56, 36, 34, dark) + O(56, 36, 28, c) + P('M61 5L33 41H51L47 65L80 28H61Z', gold);
    case 'clock':
      return (
        O(56, 36, 35, dark) +
        O(56, 36, 29, paper) +
        N(12, (i) => `<g transform="rotate(${30 * i} 56 36)">${R(54, 10, 4, 5, c, 1)}</g>`) +
        L('M56 18v18l15 9', c, 5) +
        O(56, 36, 5, hot)
      );
    default:
      throw Error('알 수 없는 부품: ' + type);
  }
}
// Rebuild a small, static SVG vocabulary rather than injecting imported markup.
const allowedTags = new Set('g path rect circle ellipse line polyline polygon'.split(' '));
const shapeAttrs = new Set('x y width height cx cy r rx ry x1 x2 y1 y2 d points transform'.split(' '));
const paints = new Set(
  'color fill stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset fill-rule clip-rule opacity fill-opacity stroke-opacity'.split(
    ' ',
  ),
);
const parsedSymbols = new Map();
function readSymbol(raw) {
  if (typeof raw !== 'string' || raw.length > 262144)
    throw Error('SVG는 256KB 이하의 텍스트여야 합니다.');
  if (parsedSymbols.has(raw)) return parsedSymbols.get(raw);
  const xml = raw
    .trim()
    .replace(/^<\?xml\s[^?]*\?>/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(title|desc)\b[^>]*>[^<]*<\/\1>/g, '')
    .trim();
  const stack = [];
  let pos = 0,
    shapes = 0,
    body = '',
    viewport = '',
    closed = false;
  const tag = /<(\/?)([\w:-]+)([^<>]*)>/y,
    attr = /\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
  while (pos < xml.length) {
    if (/\s/.test(xml[pos])) {
      pos++;
      continue;
    }
    tag.lastIndex = pos;
    const match = tag.exec(xml);
    if (!match || closed) throw Error('정적 SVG 도형만 지원합니다.');
    pos = tag.lastIndex;
    let [, end, name, tail] = match;
    if (end) {
      if (tail.trim() || stack.pop() !== name) throw Error('SVG 닫는 태그 오류');
      if (name === 'svg') {
        body += '</g>';
        closed = true;
      } else body += `</${name}>`;
      continue;
    }
    const root = !stack.length,
      empty = /\/\s*$/.test(tail);
    tail = tail.replace(/\/\s*$/, '').trimEnd();
    if (root ? name !== 'svg' || empty : !allowedTags.has(name))
      throw Error(`지원하지 않는 SVG 태그: ${name}`);
    if (stack.length > 40 || shapes > 3000) throw Error('SVG가 너무 복잡합니다.');
    const fields = new Map();
    let offset = 0;
    function put(key, value) {
      if (!paints.has(key) && !shapeAttrs.has(key) && key !== 'viewBox')
        throw Error('지원하지 않는 SVG 속성: ' + key);
      if (!/^[a-zA-Z0-9#%+,().\s-]*$/.test(value) || /url|javascript|expression|var\s*\(/i.test(value))
        throw Error('외부 참조 또는 잘못된 SVG 값');
      fields.set(key, value);
    }
    while (offset < tail.length) {
      attr.lastIndex = offset;
      const a = attr.exec(tail);
      if (!a) throw Error('SVG 속성 형식 오류');
      offset = attr.lastIndex;
      const key = a[1],
        v = (a[2] ?? a[3]).trim();
      if (
        /^(xmlns(:xlink)?|version|id|class|role|aria-[\w-]+|focusable|preserveAspectRatio|data-[\w-]+)$/.test(
          key,
        )
      )
        continue;
      if (key === 'style') {
        for (const pair of v.split(';').filter((s) => s.trim())) {
          const i = pair.indexOf(':'),
            k = pair.slice(0, i).trim();
          if (!paints.has(k)) throw Error('허용되지 않는 SVG 스타일: ' + k);
          put(k, pair.slice(i + 1).trim());
        }
      } else put(key, v);
    }
    if (root) {
      const vb = fields
        .get('viewBox')
        ?.split(/[\s,]+/)
        .map(Number) ?? [0, 0, parseFloat(fields.get('width')), parseFloat(fields.get('height'))];
      if (vb.length !== 4 || !vb.every(Number.isFinite) || vb[2] <= 0 || vb[3] <= 0)
        throw Error('SVG에 viewBox 또는 너비와 높이가 필요합니다.');
      viewport = vb.join(' ');
      for (const k of ['width', 'height', 'viewBox', 'x', 'y']) fields.delete(k);
      if (!fields.has('fill')) fields.set('fill', '#172e40');
    } else if (name !== 'g') shapes++;
    body +=
      '<' +
      (root ? 'g' : name) +
      [...fields].map(([k, v]) => ` ${k}="${v}"`).join('') +
      (empty ? '/>' : '>');
    if (!empty) stack.push(name);
  }
  if (!closed || stack.length || !shapes) throw Error('완전한 SVG 벡터 도형을 확인하세요.');
  const clean = `<svg width="112" height="72" viewBox="${viewport}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
  if (parsedSymbols.size > 200) parsedSymbols.clear();
  parsedSymbols.set(raw, clean);
  return clean;
}
export function privateSymbol(raw, c) {
  return readSymbol(raw).replaceAll('currentColor', c);
}
export function presetOf(input, icons) {
  const { name, detail = '', color = 'blue', type, icon, svg } = input;
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 128 ||
    typeof detail !== 'string' ||
    detail.length > 240 ||
    typeof color !== 'string' ||
    !Object.hasOwn(colors, color)
  )
    throw Error('부품의 이름, 설명, 색상을 확인하세요.');
  const part = { name: name.trim().normalize('NFC'), detail, color };
  if (svg !== undefined) {
    readSymbol(svg);
    part.svg = svg;
  } else if (typeof type === 'string' && Object.hasOwn(parts, type)) part.type = type;
  else if (typeof icon === 'string' && Object.hasOwn(icons, icon)) part.icon = icon;
  else throw Error('부품에 SVG나 유효한 기본 부품 또는 아이콘이 필요합니다.');
  return part;
}
export function readParts(filename, raw, icons) {
  if (/\.svg$/i.test(filename))
    return [presetOf({ name: filename.replace(/\.svg$/i, ''), svg: raw }, icons)];
  const lib = JSON.parse(raw);
  if (lib.format !== 'signal-parts/1' || !Array.isArray(lib.parts))
    throw Error('Signal Sheet 부품 파일이 아닙니다.');
  return lib.parts.map((p) => presetOf(p, icons));
}

export function block(n, icons) {
  const c = colors[n.color],
    p = Object.hasOwn(parts, n.type) ? parts[n.type] : null,
    icon = n.icon || p?.[1],
    kind = p?.[3];
  if (n.shape) {
    const shape =
      n.shape === 'decision'
        ? `<path d="M0 -68L110 0 0 68 -110 0Z" fill="white" stroke="${c}" stroke-width="2.5"/>`
        : rect(
            -110,
            -68,
            220,
            136,
            n.shape === 'terminal' ? c : 'white',
            n.shape === 'terminal' ? 68 : 8,
            `stroke="${c}" stroke-width="2"`,
          );
    return (
      shape +
      middle(
        0,
        n.detail ? -3 : 7,
        n.name,
        21,
        n.shape === 'terminal' ? 'white' : ink,
        680,
        n.shape === 'decision' ? 147 : 187,
      ) +
      middle(0, 24, n.detail, 15, n.shape === 'terminal' ? 'white' : muted, 500, 110)
    );
  }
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
  const art = n.svg
    ? privateSymbol(n.svg, c)
    : kind
      ? emblem(n.type, c)
      : symbol(icons, icon, c, 22, 2, 68);
  return (
    rect(-110, -68, 220, 136, 'white', 11, 'stroke="#c7d5dd" stroke-width="1.5"') +
    `<g transform="translate(-56 ${n.detail ? -59 : -51})">${art}</g>` +
    text(0, n.detail ? 37 : 50, n.name, 21, ink, 710, 201, 'text-anchor="middle"') +
    text(0, 57, n.detail, 15, muted, 500, 200, 'text-anchor="middle"')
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
  if (d.study?.kind === 'math') {
    const math = mathModel(d.study);
    return { math, nodes: [], map: new Map(), edges: [], steps: [], stride: 12, frames: math.frames };
  }
  if (d.study) {
    const events = trace(d.study);
    return {
      events,
      nodes: [],
      map: new Map(),
      edges: [],
      steps: events.map((_, i) => i + 1),
      stride: 24,
      frames: events.length * 24,
    };
  }
  const visible = new Set(d.layers.filter((l) => l.show).map((l) => l.id)),
    nodes = d.nodes.filter((n) => visible.has(n.layer)),
    map = new Map(nodes.map((n) => [n.id, n]));
  const edges = d.edges.filter((e) => visible.has(e.layer) && map.has(e.from) && map.has(e.to)),
    wave = nodes.find((n) => n.bits);
  const steps = [
      ...new Set(edges.filter((e) => !e.when || e.when === d.branch).map((e) => e.step)),
    ].sort((a, b) => a - b),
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
export function render(
  d,
  icons,
  license,
  isAnimated = false,
  view = null,
  frame = null,
  artworkFrame = frame,
  controlValues = null,
) {
  const tl = timeline(d),
    { nodes, map, edges, wave, frames } = tl;
  const left = Math.min(0, ...nodes.map((n) => n.x - size(n)[0] - 55)),
    right = Math.max(1040, ...nodes.map((n) => n.x + size(n)[0] + 55)),
    top = Math.min(0, ...nodes.map((n) => n.y - size(n)[1] - 124)),
    bottom = Math.max(d.study ? 600 : 570, ...nodes.map((n) => n.y + size(n)[1] + 68));
  const isPackage = d.study?.kind === 'package3d',
    isBoard = d.study?.kind === 'board3d',
    isRngd = d.study?.kind === 'rngd',
    isServer = d.study?.kind === 'server';
  const [X, Y, W, H] =
    view ??
    (isBoard || isPackage
      ? [0, 0, 1440, 820]
      : isRngd || isServer
        ? [0, 0, 1440, 978]
        : [left, top, right - left, bottom - top]);
  let fx = '',
    body = '';
  if (tl.math)
    body = drawMath(d, tl.math, isAnimated, frame, { text, rect, line, middle, stageVisibility, round });
  else if (isPackage) body = packageDrawing(d, tl, isAnimated, frame);
  else if (isBoard) body = drawBoard(d, tl, isAnimated, frame);
  else if (isServer) body = serverDrawing(d, tl, isAnimated, frame);
  else if (isRngd) body = rngdDrawing(d, icons, tl, isAnimated, frame);
  else if (d.study) body = studyLayers(d, tl, isAnimated, frame);
  for (const l of d.study ? [] : d.layers) {
    if (!l.show) continue;
    body += `<g id="layer-${l.id}" data-name="${esc(l.name)}"><title>${esc(l.name)}</title>`;
    for (const e of edges.filter((e) => e.layer === l.id)) {
      const b = map.get(e.to),
        r = route(map.get(e.from), b, nodes),
        [x, y, a] = r.sample(1),
        [u, v] = r.label,
        active = !e.when || e.when === d.branch,
        c = active ? colors[e.color] : '#98aab8';
      body += `<g data-item="${e.id}" cursor="pointer">${line(r.d, 'transparent', 22)}${line(r.d, c, 2.6, e.dashed || !active ? 'stroke-dasharray="6 6"' : '')}<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0L-12 -6V6Z" fill="${c}"/>${text(u + (r.angle ? 14 : 0), v + (r.angle ? 5 : -16), e.label, 16, c, 650, r.angle ? 125 : Math.max(56, r.longest - 8), `text-anchor="${r.angle ? 'start' : 'middle'}"`)}</g>`;
      if (isAnimated && active) fx += motion(r, e, b, tl);
    }
    for (const n of nodes.filter((n) => n.layer === l.id)) {
      const visual = nodeVisual(n, nodes, icons, controlValues);
      body += `<g data-item="${n.id}" transform="translate(${n.x} ${visual.y})" cursor="move">${visual.body}</g>`;
    }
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
    (isRngd ? text(1388, 54, 'FuriosaAI    /    RNGD', 22, muted, 650, 400, 'text-anchor="end"') : '') +
    text(X + 52, Y + 54, d.title, 30, ink, 730, W - (d.study ? 250 : 110)) +
    text(X + 53, Y + 86, d.subtitle, 17, muted, 450, W - 108) +
    line(`M${X + 52} ${Y + 105}h${W - 104}`, '#d9e2e7', 1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X} ${Y} ${W} ${H}" font-family="-apple-system,BlinkMacSystemFont,Arial,Apple SD Gothic Neo,Malgun Gothic,sans-serif" role="img" aria-label="${esc(d.title)}"><title>${esc(d.title)}</title><desc>${esc(d.subtitle)}</desc><metadata>${esc(license)}</metadata>${rect(X, Y, W, H, isPackage ? '#050608' : isBoard ? '#191d22' : 'white')}${isBoard || isPackage ? '' : header}${body}${fx}${placedMarks(d, frames, isAnimated, artworkFrame)}</svg>`;
}
