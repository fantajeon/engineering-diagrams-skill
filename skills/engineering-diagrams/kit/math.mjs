const mathFns = Object.fromEntries(
  'sin cos tan asin acos atan sinh cosh tanh abs sqrt cbrt exp log log2 log10 floor ceil round sign trunc min max atan2 hypot pow'
    .split(' ')
    .map((k) => [k, Math[k]]),
);
mathFns.ln = Math.log;
mathFns.tan = (x) => (Math.abs(Math.cos(x)) < 1e-13 ? NaN : Math.tan(x));
// Parse a finite expression grammar. Neither identifiers nor calls reach arbitrary JS objects.
export function formula(source, allowed = 'xyt') {
  const s = String(source)
    .trim()
    .toLowerCase()
    .replaceAll('π', 'pi')
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-')
    .replaceAll('**', '^');
  if (!s || s.length > 220) throw Error('수식은 1~220자여야 합니다.');
  const tokens = [],
    re = /\s*(\d*\.\d+(?:e[+-]?\d+)?|\d+\.?\d*(?:e[+-]?\d+)?|[a-z][a-z0-9]*|[()+*/^,%-])/y;
  let i = 0;
  while (i < s.length) {
    re.lastIndex = i;
    const hit = re.exec(s);
    if (!hit) throw Error(`${i + 1}번째 문자 근처의 수식을 확인하세요.`);
    tokens.push(hit[1]);
    i = re.lastIndex;
  }
  let at = 0;
  function eat(t) {
    if (tokens[at] === t) {
      at++;
      return true;
    }
    return false;
  }
  function need(t) {
    if (!eat(t)) throw Error(`${t} 기호가 필요합니다.`);
  }
  function primary() {
    const k = tokens[at++];
    if (!k) throw Error('수식이 완성되지 않았습니다.');
    if (k === '(') {
      const f = expr(0);
      need(')');
      return f;
    }
    if (k === 'pi' || k === 'e') return () => (k === 'pi' ? Math.PI : Math.E);
    if (k.length === 1 && allowed.includes(k))
      return k === 'x' ? (x) => x : k === 'y' ? (x, y) => y : (x, y, t) => t;
    if (/^\d|^\./.test(k)) {
      const number = Number(k);
      if (!Number.isFinite(number)) throw Error('너무 큰 수입니다.');
      return () => number;
    }
    if (!Object.hasOwn(mathFns, k)) throw Error('사용할 수 없는 기호: ' + k);
    need('(');
    const args = [expr(0)];
    while (eat(',')) args.push(expr(0));
    need(')');
    const f = mathFns[k];
    if (['min', 'max', 'hypot'].includes(k) ? args.length > 8 : args.length !== f.length)
      throw Error(k + ' 함수의 인수 개수를 확인하세요.');
    return (x, y, t) => f(...args.map((a) => a(x, y, t)));
  }
  function expr(min) {
    let left = eat('-') ? negate(expr(3)) : eat('+') ? expr(3) : primary();
    while (at < tokens.length) {
      const op = tokens[at],
        implicit = /^(\(|[a-z])/.test(op),
        p =
          op === '+' || op === '-'
            ? 1
            : implicit || ['*', '/', '%'].includes(op)
              ? 2
              : op === '^'
                ? 4
                : -1;
      if (p < min) break;
      if (!implicit) at++;
      const right = expr(op === '^' ? p : p + 1);
      left = combine(left, right, implicit ? '*' : op);
    }
    return left;
  }
  function negate(f) {
    return (x, y, t) => -f(x, y, t);
  }
  function combine(f, g, op) {
    return (x, y, t) => {
      const a = f(x, y, t),
        b = g(x, y, t);
      switch (op) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
          return a / b;
        case '%':
          return a % b;
        case '^':
          return a ** b;
      }
    };
  }
  const result = expr(0);
  if (at !== tokens.length) throw Error('괄호나 구분 기호를 확인하세요.');
  return result;
}
const mathSpec = {
  unit: [
    '단위원 · sin / cos',
    '단위원과 삼각함수',
    '단위원 위의 점은 (cos θ, sin θ)입니다. 가로와 세로 좌표를 같은 각도의 곡선에서 읽습니다.',
    'sin(x)\ncos(x)',
    '0',
    '2*pi',
    '-1.25',
    '1.25',
  ],
  plot: [
    '함수 그래프',
    '함수 그래프',
    '같은 x에서 함수값을 비교합니다. 식을 한 줄에 하나씩 입력하세요.',
    'sin(x)\ncos(x)\nsin(2*x)/2',
    '-2*pi',
    '2*pi',
    '-1.5',
    '1.5',
  ],
  tangent: [
    '미분 · 접선',
    '한 점에서의 접선',
    '곡선 위의 점에서 중앙 차분으로 기울기를 근사합니다.',
    'x^3/3-x',
    '-2.4',
    '2.4',
    '-2.5',
    '2.5',
  ],
  integral: [
    '적분 · 누적 넓이',
    '정적분과 누적값',
    '왼쪽 끝부터 표시된 x까지 사다리꼴 공식으로 근사합니다. x축 아래쪽은 음수로 더합니다.',
    'sin(x)',
    '0',
    '2*pi',
    '-1.4',
    '1.4',
  ],
  param: [
    '매개변수 곡선',
    '매개변수 곡선',
    '첫째 식은 x(t), 둘째 식은 y(t)입니다. 두 축의 단위 길이는 같습니다.',
    'sin(3*t+pi/2)\nsin(2*t)',
    '0',
    '2*pi',
    '-1.2',
    '1.2',
  ],
  polar: [
    '극좌표',
    '극좌표 곡선',
    '각도 t는 라디안입니다. 반지름 r(t)에서 x = r cos t, y = r sin t를 계산합니다.',
    'cos(5*t)',
    '0',
    '2*pi',
    '-1.2',
    '1.2',
  ],
  field: [
    '벡터장',
    '벡터장',
    '두 식이 각 점의 가로·세로 성분입니다. 화살표는 방향을, 색 농도는 상대 크기를 나타냅니다.',
    '-y\nx',
    '-3',
    '3',
    '-3',
    '3',
  ],
  heat: [
    '함수 히트맵',
    '함수 히트맵',
    '각 셀의 중심에서 z = f(x, y)를 계산합니다. 오른쪽 색 눈금은 표본의 최솟값과 최댓값입니다.',
    'sin(x)*cos(y)',
    '-pi',
    'pi',
    '-pi',
    'pi',
  ],
  table: [
    '행렬 히트맵',
    '행렬 히트맵',
    '행과 열의 값을 색으로 비교합니다. 가장 위쪽이 첫 번째 행입니다.',
    '3 4 8 12 5 1\n2 8 15 18 9 4\n0 4 11 15 6 2\n1 2 4 5 3 0',
    '0',
    '1',
    '0',
    '1',
  ],
};
export const mathExamples = Object.fromEntries(
  Object.entries(mathSpec).map(([mode, [name, title, subtitle, input, lo, hi, bottom, top]]) => [
    name,
    {
      title,
      subtitle,
      study: { kind: 'math', mode, input, lo, hi, bottom, top },
      layers: [
        { id: 'diagram', name: '그래프', show: true, lock: false },
        { id: 'explain', name: '좌표와 값', show: true, lock: false },
      ],
      nodes: [],
      edges: [],
      notes: [],
    },
  ]),
);
const mathValue = (s) => formula(s, '')();
export function mathModel(study) {
  const { mode, input } = study;
  if (!Object.hasOwn(mathSpec, mode) || typeof input !== 'string' || input.length > 18000)
    throw Error('수학 입력을 확인하세요.');
  const lines = input
    .trim()
    .split(/[;\n]+/)
    .map((v) => v.trim())
    .filter(Boolean);
  if (mode === 'table') {
    const cells = lines.map((l) => l.split(/[,\s]+/).map((v) => Number(v)));
    if (
      !cells.length ||
      cells.length > 32 ||
      cells[0].length > 32 ||
      cells.some(
        (r) => r.length !== cells[0].length || r.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e12),
      )
    )
      throw Error('행 길이가 같은 숫자 행렬을 입력하세요. 최대 32×32입니다.');
    return {
      mode,
      cells,
      lo: 0,
      hi: cells[0].length,
      bottom: 0,
      top: cells.length,
      frames: Math.min(384, Math.max(48, cells.flat().length * 4)),
    };
  }
  const curve = ['polar', 'param'].includes(mode),
    surface = ['field', 'heat'].includes(mode);
  const [lo, hi, bottom, top] = ['lo', 'hi', 'bottom', 'top'].map((k) =>
    mathValue(study[k] ?? mathSpec[mode][{ lo: 4, hi: 5, bottom: 6, top: 7 }[k]]),
  );
  if (
    ![lo, hi, bottom, top].every((v) => Number.isFinite(v) && Math.abs(v) <= 1e7) ||
    hi - lo < 1e-7 ||
    top - bottom < 1e-7
  )
    throw Error('축 범위는 최솟값보다 큰 최댓값으로 지정하세요.');
  const required = mode === 'field' || mode === 'param' || mode === 'unit' ? 2 : 1;
  if (mode === 'plot' ? lines.length < 1 || lines.length > 4 : lines.length !== required)
    throw Error(mode === 'plot' ? '함수 1~4개를 입력하세요.' : `수식 ${required}개가 필요합니다.`);
  const funcs = lines.map((s) => formula(s, curve ? 't' : surface ? 'xy' : 'x'));
  const evaluate = (t) => {
    if (mode === 'param') return [funcs[0](0, 0, t), funcs[1](0, 0, t)];
    if (mode === 'polar') {
      const r = funcs[0](0, 0, t);
      return [r * Math.cos(t), r * Math.sin(t)];
    }
    return funcs.map((f) => f(t));
  };
  return { mode, lo, hi, bottom, top, funcs, lines, evaluate, curve, surface, frames: 97 };
}
export function tangentAt(f, x, span) {
  const h = span * 1e-5,
    v = f(x),
    a = (v - f(x - h)) / h,
    b = (f(x + h) - v) / h;
  return Number.isFinite(a + b) && Math.abs(a - b) < 0.002 * (1 + Math.max(Math.abs(a), Math.abs(b)))
    ? (a + b) / 2
    : null;
}
export function integralTo(f, a, b, n = 600) {
  const h = (b - a) / n;
  let sum = (f(a) + f(b)) / 2;
  for (let j = 1; j < n; j++) sum += f(a + h * j);
  return Number.isFinite(sum * h) ? sum * h : null;
}
function numberLabel(v) {
  if (v == null || !Number.isFinite(v)) return '정의 안 됨';
  if (Math.abs(v) < 1e-12) return '0';
  return Math.abs(v) > 99999 || Math.abs(v) < 0.001 ? v.toExponential(2) : String(+v.toFixed(4));
}
const mathPalette = ['#00776d', '#bc4a14', '#2857b8', '#7941a0'];
const numericTicks = (lo, hi, k) => {
  const rough = (hi - lo) / k,
    mag = 10 ** Math.floor(Math.log10(rough)),
    step = mag * ([1, 2, 2.5, 5, 10].find((v) => v >= rough / mag) ?? 10),
    ticks = [];
  for (let j = 0; j < 20; j++) {
    const v = (Math.ceil(lo / step - 1e-9) + j) * step;
    if (v > hi + step * 1e-9) break;
    ticks.push(v);
  }
  return ticks;
};
function heatColor(t) {
  const stops = [
      [38, 55, 113],
      [48, 117, 166],
      [79, 177, 169],
      [185, 221, 149],
      [253, 214, 90],
      [212, 79, 45],
    ],
    p = Math.max(0, Math.min(1, t)) * 5,
    index = Math.min(4, Math.floor(p));
  return (
    'rgb(' +
    stops[index].map((v, k) => Math.round(v + (p - index) * (stops[index + 1][k] - v))).join(',') +
    ')'
  );
}
export function drawMath(d, m, animated, frame, kit) {
  const { text, rect, line, middle, stageVisibility, round } = kit;
  const { mode, lo, hi, bottom, top, lines, funcs, evaluate, frames, curve, surface } = m,
    N = numberLabel;
  const unit = mode === 'unit',
    table = mode === 'table',
    heat = mode === 'heat' || table,
    field = mode === 'field',
    square = curve || field;
  const palette = mathPalette,
    [teal, orange, blue] = palette,
    ink = '#183449',
    sub = '#506574',
    grid = '#dce6ec',
    white = '#fff';
  const x0 = curve ? bottom : lo,
    x1 = curve ? top : hi,
    y0 = bottom,
    y1 = top;
  let W = unit ? 590 : heat ? 675 : square ? 560 : 877,
    H = unit ? 314 : 343;
  if (square) {
    const scale = Math.min(W / (x1 - x0), H / (y1 - y0));
    W = scale * (x1 - x0);
    H = scale * (y1 - y0);
  }
  const X = unit ? 380 : heat ? 106 : square ? 405 - W / 2 : 92,
    Y = unit ? 177 : 167 + (343 - H) / 2;
  const px = (x) => X + (W * (x - x0)) / (x1 - x0),
    py = (y) => Y + H - (H * (y - y0)) / (y1 - y0),
    inside = (x, y) =>
      Number.isFinite(x) &&
      Number.isFinite(y) &&
      x >= X - 0.1 &&
      x <= X + W + 0.1 &&
      y >= Y - 0.1 &&
      y <= Y + H + 0.1;
  const dot = (x, y, c, r = 6) =>
    `<circle cx="${round(x)}" cy="${round(y)}" r="${r}" fill="${c}" stroke="white" stroke-width="2"/>`;
  const path = (d, c, w = 2, extra = '') => line(d, c, w, extra),
    clip = (body) => `<g clip-path="url(#plot-area)">${body}</g>`;
  const legend = (x, y, s, c, max = 260) => dot(x, y - 6, c, 6) + text(x + 14, y, s, 17, c, 650, max);
  const hx = table
      ? []
      : unit
        ? [0, Math.PI / 2, Math.PI, Math.PI * 1.5, Math.PI * 2]
        : numericTicks(x0, x1, Math.max(2, Math.floor(W / 90))),
    hy = table ? [] : numericTicks(y0, y1, 6);
  let base = rect(X, Y, W, H, '#f8fbfd', 0, 'stroke="#d2e1e9"'),
    over = '';
  const dashed = 'stroke-dasharray="5 5"';
  for (const [i, v] of hx.entries()) {
    const x = px(v);
    if (!heat) base += path(`M${x} ${Y}v${H}`, Math.abs(v) < 1e-12 ? '#91a7b6' : grid, 1.3);
    base += middle(x, Y + H + 24, unit ? ['0', 'π/2', 'π', '3π/2', '2π'][i] : N(v), 15, sub, 500, 77);
  }
  for (const v of hy) {
    const y = py(v);
    if (!heat) base += path(`M${X} ${y}h${W}`, Math.abs(v) < 1e-12 ? '#91a7b6' : grid, 1.3);
    base += text(X - 13, y + 5, N(v), 15, sub, 500, 61, 'text-anchor="end"');
  }
  const label = (s, x, y, c = ink) => text(x, y, s, 16, c, 620, 130);
  if (!table) base += label(unit ? 'θ' : 'x', X + W + 13, Y + H + 5) + label('y', X - 17, Y - 12);
  if (unit) {
    const cx = 190,
      cy = 334,
      r = 125.6;
    base +=
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f3f8fa" stroke="#92abb9" stroke-width="2"/>` +
      path(`M50 ${cy}h280M${cx} ${cy - 140}v280`, '#acbdc8', 1.4) +
      middle(cx, 152, '(cos θ, sin θ)', 20, ink, 650) +
      label('1', 318, cy + 21) +
      label('1', 198, 203) +
      label('−1', 48, cy + 21) +
      label('−1', 198, 478);
  }
  let rows, cols, values, small, large, scaleColor;
  if (heat) {
    rows = table ? m.cells.length : 40;
    cols = table ? m.cells[0].length : 76;
    const w = W / cols,
      h = H / rows;
    values = table
      ? m.cells
      : Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, j) =>
            funcs[0](lo + ((j + 0.5) * (hi - lo)) / cols, top - ((r + 0.5) * (top - bottom)) / rows),
          ),
        );
    const all = values.flat().filter(Number.isFinite);
    if (!all.length) throw Error('계산할 수 있는 셀이 없습니다. 범위와 수식을 확인하세요.');
    small = Math.min(...all);
    large = Math.max(...all);
    scaleColor = (v) =>
      !Number.isFinite(v) ? '#dce3e8' : heatColor(large === small ? 0.5 : (v - small) / (large - small));
    if (table) {
      for (let i = 0; i < cols; i++)
        base += middle(X + (i + 0.5) * w, Y - 10, i + 1, Math.min(14, w * 0.7), sub);
      for (let i = 0; i < rows; i++)
        base += middle(X - 23, Y + (i + 0.5) * h + 4, i + 1, Math.min(14, h * 0.85), sub);
    }
    for (let r = 0; r < rows; r++)
      for (let j = 0; j < cols; j++) {
        const v = values[r][j],
          x = X + j * w,
          y = Y + r * h,
          t = large === small ? 0.5 : (v - small) / (large - small);
        base += rect(
          round(x),
          round(y),
          round(w + (table ? -1 : 0.13)),
          round(h + (table ? -1 : 0.13)),
          scaleColor(v),
          table ? 2 : 0,
        );
        if (table && w >= 34 && h >= 22)
          base += middle(
            x + w / 2,
            y + h / 2 + 6,
            N(v),
            Math.min(22, h * 0.56),
            t < 0.35 || t > 0.91 ? white : '#102d41',
            650,
            w - 6,
          );
      }
    base += text(828, 152, table ? '행렬 값' : 'z 값', 17, ink, 650);
    for (let i = 0; i < 96; i++)
      base += rect(
        834,
        Y + (i * H) / 96,
        24,
        H / 96 + 0.2,
        heatColor(large === small ? 0.5 : 1 - i / 95),
      );
    for (let i = 0; i < 5; i++)
      if (large !== small || i === 2)
        base += text(870, Y + (i * H) / 4 + 5, N(large - ((large - small) * i) / 4), 16, ink, 550, 121);
    base += text(106, 132, table ? `${rows}행 × ${cols}열` : `z = ${lines[0]}`, 18, teal, 650, 680);
    if (all.length < rows * cols) base += text(830, 537, '회색: 정의 안 됨', 14, sub);
  } else if (field) {
    const arrows = [];
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 13; j++) {
        const x = lo + ((i + 0.5) * (hi - lo)) / 13,
          y = bottom + ((j + 0.5) * (top - bottom)) / 13,
          u = funcs[0](x, y),
          v = funcs[1](x, y);
        if (Number.isFinite(Math.hypot(u, v))) arrows.push([px(x), py(y), u, v, Math.hypot(u, v)]);
      }
    const max = Math.max(...arrows.map((p) => p[4]));
    if (!arrows.length) throw Error('유효한 벡터가 없습니다.');
    for (const [x, y, u, v, n] of arrows) {
      const l = (Math.min(W, H) / 13) * 0.39;
      base +=
        n > 0
          ? `<g opacity="${0.35 + (0.65 * n) / max}" transform="translate(${x} ${y}) rotate(${(Math.atan2(-v, u) * 180) / Math.PI}) scale(${l / 10})">${path('M-10 0H10M5 -4L10 0 5 4', teal, 2.6)}</g>`
          : dot(x, y, orange, 4);
    }
    base +=
      legend(730, 215, 'u = ' + lines[0], teal, 242) +
      legend(730, 253, 'v = ' + lines[1], blue, 242) +
      text(727, 313, '최대 크기 (표본)', 16, sub) +
      text(727, 350, N(max), 27, ink, 680);
  } else {
    const paths = Array.from({ length: curve ? 1 : funcs.length }, () => ''),
      prev = [];
    for (let j = 0; j <= 960; j++) {
      const t = lo + ((hi - lo) * j) / 960,
        v = evaluate(t);
      paths.forEach((p, i) => {
        const x = px(curve ? v[0] : t),
          y = py(curve ? v[1] : v[i]);
        if (!Number.isFinite(x + y) || Math.abs(y) > 1e6 || Math.abs(x) > 1e6) {
          prev[i] = null;
          return;
        }
        const connect = prev[i] && Math.hypot(x - prev[i][0], y - prev[i][1]) < Math.max(H * 0.85, 100);
        paths[i] += `${connect ? 'L' : 'M'}${round(x)} ${round(y)}`;
        prev[i] = [x, y];
      });
    }
    if (!paths.some((p) => p.includes('L')))
      throw Error('표시할 연속 구간이 없습니다. 수식이나 축 범위를 바꿔 주세요.');
    if (curve) {
      base += legend(
        715,
        199,
        mode === 'param' ? 'x(t) = ' + lines[0] : 'r(t) = ' + lines[0],
        teal,
        270,
      );
      if (mode === 'param') base += legend(715, 234, 'y(t) = ' + lines[1], blue, 270);
      base += text(714, 294, `t : ${N(lo)} ~ ${N(hi)}`, 17, sub, 500, 265);
    } else
      lines.forEach((s, i) => {
        const width = W / lines.length;
        base += legend(
          X + 12 + width * i,
          139,
          unit ? (i ? 'cos θ' : 'sin θ') : s,
          palette[i],
          width - 30,
        );
      });
    base += clip(paths.map((p, i) => path(p, palette[i], 3.5)).join(''));
  }
  const manual = Array.isArray(frame) ? frame : null;
  if (manual) frame = 0;
  const current = Math.max(0, Math.min(frames - 1, frame ?? Math.round((frames - 1) * 0.375)));
  for (let i = 0; i < frames; i++) {
    if (!animated && i !== current) continue;
    const t = lo + ((hi - lo) * i) / (frames - 1);
    let mark = '',
      info = '';
    if (heat) {
      const k = Math.min(rows * cols - 1, Math.floor((i * rows * cols) / frames)),
        row = manual ? manual[0] : table ? Math.floor(k / cols) : Math.floor(rows / 2),
        col = manual ? manual[1] : table ? k % cols : Math.floor((i * cols) / frames),
        x = X + (col * W) / cols,
        y = Y + (row * H) / rows,
        val = values[row][col];
      const xv = lo + ((col + 0.5) * (hi - lo)) / cols,
        yv = top - ((row + 0.5) * (top - bottom)) / rows;
      mark =
        rect(x + 1, y + 1, W / cols - 2, H / rows - 2, 'none', 2, 'stroke="#152d45" stroke-width="4"') +
        rect(x + 1, y + 1, W / cols - 2, H / rows - 2, 'none', 2, 'stroke="white" stroke-width="2"');
      info =
        (table ? `${row + 1}행   ${col + 1}열` : `x = ${N(xv)}     y = ${N(yv)}`) +
        `      값 = ${N(val)}`;
    } else if (field) {
      const a = (2 * Math.PI * i) / (frames - 1),
        x = (hi + lo) / 2 + 0.32 * (hi - lo) * Math.cos(a),
        y = (bottom + top) / 2 + 0.32 * (top - bottom) * Math.sin(a),
        u = funcs[0](x, y),
        v = funcs[1](x, y),
        len = Math.hypot(u, v);
      mark = dot(px(x), py(y), orange, 6);
      if (Number.isFinite(len) && len > 0)
        mark += `<g transform="translate(${px(x)} ${py(y)}) rotate(${(Math.atan2(-v, u) * 180) / Math.PI})">${path('M0 0h34m-8 -6l8 6 -8 6', orange, 3.5)}</g>`;
      info = `표본점  (${N(x)}, ${N(y)})     벡터  (${N(u)}, ${N(v)})`;
    } else {
      const values = evaluate(t);
      if (curve) {
        const [x, y] = values;
        if (inside(px(x), py(y))) mark = dot(px(x), py(y), orange, 8);
        info = `t = ${N(t)}     x = ${N(x)}     y = ${N(y)}`;
      } else {
        const x = px(t),
          y = py(values[0]);
        mark = path(`M${x} ${Y}v${H}`, '#70899b', 1.5, dashed);
        info =
          `${unit ? 'θ' : 'x'} = ${N(t)}${unit ? ' rad' : ''}   ` +
          values
            .map(
              (v, j) =>
                `${unit ? (j ? 'cos' : 'sin') : values.length > 1 ? 'y' + (j + 1) : 'y'} = ${N(v)}`,
            )
            .join('     ');
        if (unit) {
          const cx = 190,
            cy = 334,
            a = cx + 125.6 * Math.cos(t),
            b = cy - 125.6 * Math.sin(t);
          mark +=
            path(`M${cx} ${cy}H${a}`, orange, 5) +
            path(`M${a} ${cy}V${b}`, teal, 5) +
            path(`M${cx} ${cy}L${a} ${b}`, ink, 2.5) +
            path(`M${a} ${b}H${X}`, teal, 1.2, dashed) +
            dot(a, b, ink, 7);
        }
        if (mode === 'tangent') {
          const slope = tangentAt(funcs[0], t, hi - lo),
            a = py(values[0] + slope * (lo - t)),
            b = py(values[0] + slope * (hi - t));
          if (slope !== null && Number.isFinite(a + b))
            mark += clip(path(`M${X} ${a}L${X + W} ${b}`, orange, 2.5));
          info += `     기울기 ≈ ${N(slope)}`;
        }
        if (mode === 'integral') {
          const value = integralTo(funcs[0], lo, t);
          let area = `M${X} ${py(0)}`,
            ok = value !== null;
          for (let j = 0; j <= 96; j++) {
            const s = lo + ((t - lo) * j) / 96,
              b = py(funcs[0](s));
            if (!Number.isFinite(b) || Math.abs(b) > 1e5) {
              ok = false;
              break;
            }
            area += `L${round(px(s))} ${round(b)}`;
          }
          if (ok) mark += clip(`<path d="${area}L${x} ${py(0)}Z" fill="${teal}" fill-opacity=".18"/>`);
          info += `     누적 적분 ≈ ${ok ? N(value) : '계산 불가'}`;
        }
        values.forEach((v, j) => {
          if (inside(x, py(v))) mark += dot(x, py(v), palette[j], 7);
        });
      }
    }
    over += `<g data-sample="${i}" opacity="${animated && i !== 0 ? 0 : 1}">${animated ? stageVisibility(i, frames, frames / 12) : ''}${mark}${middle(520, 574, info, 19, ink, 630, 944)}</g>`;
  }
  const content = { diagram: base, explain: over };
  return (
    `<defs><clipPath id="plot-area"><rect x="${X}" y="${Y}" width="${W}" height="${H}"/></clipPath></defs>` +
    d.layers
      .filter((l) => l.show && Object.hasOwn(content, l.id))
      .map((l) => `<g id="layer-${l.id}">${content[l.id]}</g>`)
      .join('')
  );
}
