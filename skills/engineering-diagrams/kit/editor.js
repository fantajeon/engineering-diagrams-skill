const $ = (id) => document.getElementById(id),
  source = '<!doctype html>\n' + document.documentElement.outerHTML;
const { icons, license } = JSON.parse($('library').textContent),
  names = Object.keys(icons);
let doc = JSON.parse($('project').textContent),
  selection = '',
  tab = 0,
  mode = '',
  startId = '',
  zoom = 1,
  frame = 0,
  tl,
  svg,
  drag,
  activeLayer = '',
  last = 0,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  dirty = false,
  showNotes = true;
const undo = [],
  redo = [],
  uid = () => 'id' + crypto.getRandomValues(new Uint32Array(2)).join('_');
const item = (id) => [...doc.nodes, ...doc.edges].find((n) => n.id === id),
  layerOf = (n) => doc.layers.find((l) => l.id === n?.layer),
  locked = (n) => layerOf(n)?.lock;
const glyph = (name, w = 18) =>
  `<svg width="${w}" height="${w}" viewBox="0 0 24 24" aria-hidden="true">${symbol(icons, name, 'currentColor')}</svg>`;
const btn = (k, label, icon, cls = '') =>
  `<button type="button" class="${cls}" data-action="${k}" title="${esc(label)}" aria-label="${esc(label)}">${icon ? glyph(icon) : esc(label)}</button>`;
const opt = (v, t, s) => `<option value="${esc(v)}" ${v === s ? 'selected' : ''}>${esc(t)}</option>`;
const colorSelect = (id, v) =>
  `<select aria-label="색상" id="${id}">${Object.keys(colors)
    .map((k, i) => opt(k, ['청록', '파랑', '주황', '보라', '회색', '자주'][i], v))
    .join('')}</select>`;
const safeJSON = (v) => JSON.stringify(v).replaceAll('<', '\\u003c');
function notify(s, error = false) {
  $('status').textContent = s;
  $('status').classList.toggle('error', error);
}
function markDirty() {
  dirty = true;
  $('saved').textContent = '변경됨';
}
function commit(fn, msg = '수정했습니다.', refresh = false) {
  const before = structuredClone(doc);
  try {
    fn();
    validate(doc, icons);
    paint();
  } catch (e) {
    doc = before;
    paint();
    notify(e.message, true);
    inspect();
    return false;
  }
  undo.push(before);
  if (undo.length > 60) undo.shift();
  redo.length = 0;
  markDirty();
  inspect();
  if (refresh || tab === 3) panel();
  notify(msg);
  return true;
}
function historyMove(from, to) {
  if (!from.length) return;
  to.push(doc);
  doc = from.pop();
  testing = false;
  acting = null;
  readings.clear();
  selection = '';
  markDirty();
  refresh();
  notify(from === undo ? '실행을 취소했습니다.' : '다시 적용했습니다.');
}
function refresh() {
  paint();
  inspect();
  panel();
}
function fit() {
  const w = $('workspace'),
    v = svg.viewBox.baseVal,
    pad = parseFloat(getComputedStyle(w).padding) * 2 + 2;
  const ratio =
    Math.max(0.05, Math.min((w.clientWidth - pad) / v.width, (w.clientHeight - pad) / v.height)) * zoom;
  $('paper').style.width = v.width * ratio + 'px';
  $('paper').style.height = v.height * ratio + 'px';
  $('fit').textContent = Math.round(100 * zoom) + '%';
}
function play(v) {
  playing = v && tl.frames > 1;
  last = performance.now();
  $('play').innerHTML = glyph(playing ? 'player-pause' : 'player-play');
  $('play').ariaLabel = playing ? '일시 정지' : '재생';
  $('play').disabled = tl.frames < 2;
}
let manualCell = null;
function spanLabel(a) {
  if (a.endFrame === undefined) return '전체';
  return (a.frame === a.endFrame ? a.frame : `${a.frame}~${a.endFrame}`) + ' f';
}
function spanOf(a) {
  return a.endFrame === undefined ? [0, tl.frames - 1] : [a.frame, a.endFrame];
}
function sameSpan(a, b) {
  return a?.frame === b.frame && a?.endFrame === b.endFrame;
}
function spanData(a) {
  return a.endFrame === undefined ? {} : { frame: a.frame, endFrame: a.endFrame };
}
function railHTML() {
  return '<div class="rail"><div class="spanBar" title="양끝을 끌어 구간을 조절하고 가운데를 끌어 옮기세요."><i data-side="start" title="시작 프레임"></i><i data-side="end" title="끝 프레임"></i></div></div>';
}
function showBar(rail, a) {
  const [start, end] = spanOf(a),
    n = tl.frames,
    bar = rail.firstElementChild;
  bar.hidden = start >= n;
  bar.style.left = (100 * start) / n + '%';
  bar.style.width = (100 * Math.max(0, Math.min(n, end + 1) - start)) / n + '%';
  bar.classList.toggle('narrow', bar.getBoundingClientRect().width < 12);
}
let draggingSpan = null;
function visibleAtFrame(a) {
  return inSpan(draggingSpan?.id === a.id ? draggingSpan : a, frame);
}
function bindRail(rail, a, preview, finish) {
  showBar(rail, a);
  rail.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    play(false);
    const [start, end] = spanOf(a),
      n = tl.frames,
      box = rail.getBoundingClientRect(),
      side = e.target.dataset.side,
      onBar = e.target.closest('.spanBar'),
      index = (ev) => clamp(Math.floor((n * (ev.clientX - box.left)) / box.width), 0, n - 1),
      first = index(e);
    rail.setPointerCapture(e.pointerId);
    let change = null;
    rail.onpointermove = (ev) => {
      const delta = Math.round((n * (ev.clientX - e.clientX)) / box.width);
      if (!delta && !change) return;
      let lo = start,
        hi = Math.min(end, n - 1);
      if (!onBar) {
        lo = Math.min(first, index(ev));
        hi = Math.max(first, index(ev));
      } else if (side === 'start') lo = clamp(start + delta, 0, hi);
      else if (side === 'end') hi = clamp(hi + delta, lo, n - 1);
      else {
        const shift = clamp(delta, -lo, n - 1 - hi);
        lo += shift;
        hi += shift;
      }
      change = lo === start && hi === end ? null : { frame: lo, endFrame: hi };
      showBar(rail, change ?? a);
      draggingSpan = change ? { id: a.id, ...change } : null;
      preview(change ?? a, side === 'end' ? hi : lo);
    };
    rail.onpointerup = rail.onpointercancel = (ev) => {
      draggingSpan = null;
      rail.onpointermove = rail.onpointerup = rail.onpointercancel = null;
      if (ev.type === 'pointercancel') {
        showBar(rail, a);
        preview(a, first);
        return;
      }
      finish(change, index(ev));
    };
  };
}
function timeFields(host, a) {
  host.className = 'timeFields';
  const max = tl.frames - 1;
  host.hidden = max < 1 && a.endFrame === undefined;
  const input = (label) =>
    `<label>${label}<input type="number" min="0" max="${max}" step="1" aria-label="${label} 프레임"></label>`;
  host.innerHTML = `<div class="row"><strong class="grow">표시 구간</strong><button type="button">현재 한 칸</button><button type="button">전체</button></div>${railHTML()}<div class="row">${input('시작')}${input('끝')}</div><output></output>`;
  const [lo, hi] = host.querySelectorAll('input'),
    [one, all] = host.querySelectorAll('button'),
    rail = host.querySelector('.rail');
  function sync(v) {
    const [start, end] = spanOf(v);
    lo.value = start;
    hi.value = end;
    host.querySelector('output').textContent =
      `${spanLabel(v)} · ${end - start + 1}칸 · ${((end - start + 1) / 12).toFixed(2)}초`;
    one.setAttribute('aria-pressed', v.endFrame === v.frame);
    all.setAttribute('aria-pressed', v.endFrame === undefined);
    showBar(rail, v);
  }
  function set(start, end, f) {
    play(false);
    a.frame = start;
    if (end === undefined) delete a.endFrame;
    else a.endFrame = end;
    sync(a);
    if (a === markup) drawLanes();
    seek(f);
  }
  for (const field of [lo, hi])
    field.onchange = () => {
      if (!field.value || !field.validity.valid) {
        sync(a);
        host.querySelector('output').textContent = '0부터 ' + max + '까지 정수를 입력하세요.';
        return;
      }
      const f = Number(field.value);
      set(Math.min(+lo.value, f, max), Math.min(max, Math.max(+hi.value, f)), f);
    };
  one.onclick = () => set(frame, frame, frame);
  all.onclick = () => set(a.endFrame === undefined ? a.frame : frame, undefined, frame);
  bindRail(
    rail,
    a,
    (v, f) => {
      sync(v);
      seek(f);
    },
    (v, f) => {
      if (v) set(v.frame, v.endFrame, clamp(f, v.frame, v.endFrame));
      else set(f, f, f);
    },
  );
  sync(a);
}
function drawLanes() {
  const lanes = $('lanes');
  lanes.replaceChildren();
  if (tl.frames < 2 || document.body.classList.contains('present')) return;
  const notes = doc.notes.map((n) => (n.id === markup?.id ? markup : n));
  if (markup && !notes.includes(markup)) notes.push(markup);
  for (const [i, a] of notes.entries()) {
    const row = document.createElement('div'),
      editing = a === markup;
    row.className = 'lane' + (a.placed === a.rev ? ' placed' : '');
    row.dataset.lane = a.id;
    const label = `#${i + 1} ${a.mark ? markName(a.mark) : a.text}`;
    row.innerHTML = `<button type="button" title="${esc(a.text)}">${esc(label)}</button>${railHTML()}<button type="button" class="spanText" title="주석 구간 편집">${spanLabel(a)}</button>`;
    lanes.append(row);
    const rail = row.querySelector('.rail'),
      [jump, edit] = row.querySelectorAll('button');
    jump.onclick = () => {
      play(false);
      if (markup) seek(a.frame);
      else reviewAction('goto', a.id);
    };
    edit.onclick = () => {
      if (!markup) reviewAction('edit', a.id);
      else $('markTime').querySelector('input').focus();
    };
    if (markup && !editing) {
      showBar(rail, a);
      edit.disabled = true;
      rail.style.pointerEvents = 'none';
      continue;
    }
    bindRail(
      rail,
      a,
      (v, f) => {
        edit.textContent = spanLabel(v);
        seek(f);
      },
      (v, f) => {
        if (!v) {
          seek(f);
          return;
        }
        if (editing) {
          Object.assign(a, v);
          timeFields($('markTime'), a);
          edit.textContent = spanLabel(a);
          seek(clamp(f, v.frame, v.endFrame));
          return;
        }
        frame = clamp(f, v.frame, v.endFrame);
        commit(
          () => {
            Object.assign(a, v);
            a.rev++;
            a.reply = '';
          },
          `#${i + 1} 주석을 ${spanLabel(v)}로 변경했습니다.` +
            (a.placed ? ' 바뀐 구간은 도면에 다시 적용하세요.' : ''),
          true,
        );
      },
    );
  }
}
function syncSpans() {
  document.body.style.setProperty('--head', (100 * (frame + 0.5)) / tl.frames + '%');
  for (const el of svg.querySelectorAll('[data-preview],[data-pin]')) {
    const a = doc.notes.find((n) => n.id === (el.dataset.preview || el.dataset.pin));
    el.style.display = visibleAtFrame(a) ? '' : 'none';
  }
  if (markup && $('editing-mark'))
    $('editing-mark').style.display = visibleAtFrame(markup) ? '' : 'none';
  for (const row of $('lanes').children) {
    const id = row.dataset.lane,
      a = markup?.id === id ? markup : doc.notes.find((n) => n.id === id);
    row.classList.toggle('now', visibleAtFrame(a));
  }
  for (const row of $('panel').querySelectorAll('[data-note]')) {
    const a = doc.notes.find((n) => n.id === row.dataset.note);
    row.classList.toggle('current', !!a && a.endFrame !== undefined && visibleAtFrame(a));
  }
}

const readings = new Map();
let testing = doc.nodes.some((n) => n.control),
  acting = null;
function setupControls() {
  for (const id of ['controlCSS', 'controlMode', 'controlConfig', 'readoutCard']) $(id)?.remove();
  const css = document.createElement('style');
  css.id = 'controlCSS';
  css.textContent = `
  #controlMode{border-color:#78a8a3}#controlMode[aria-pressed=true]{color:white;background:#006f65}
  @media(min-width:781px){#resetControls{display:none}} @media(max-width:780px){#resetPanel{display:none}}
  #stage{position:relative}#readoutCard{position:absolute;z-index:6;background:white;box-shadow:0 6px 24px #16304229;border:1px solid #b8ccd5;border-top:4px solid #00796f;border-radius:8px;padding:14px 16px;width:min(345px,94%);max-height:65%;overflow:auto;overflow-wrap:anywhere}#readoutCard p{white-space:pre-wrap;margin:10px 0 0;line-height:1.65}#readoutCard strong{font-size:17px}#readoutCard button{padding:4px 9px}
  #controlConfig select,#controlConfig textarea,#controlConfig input:not([type=checkbox]){width:100%}#controlConfig output{display:block;color:#ae3910;margin:8px 0}#controlConfig .row{justify-content:flex-end;margin-top:12px}
  #paper [data-quick-cell]{cursor:pointer}#paper [data-quick-cell]:hover rect,#paper [data-act]:hover>rect:first-child,#paper [data-act]:focus-visible>rect:first-child{stroke:#068f80;stroke-width:3px}#paper [data-act]{cursor:pointer;outline:none}#paper [data-act=lift]{cursor:ns-resize}#paper [data-act=turn]{cursor:grab}
  .controlRow{border-bottom:1px solid #dae4ea;padding:13px 0;display:grid;gap:9px}.controlRow strong{font-size:15px}.controlRow output{color:#006d63;font-weight:650;font-variant-numeric:tabular-nums}.controlRow label{font-size:13px}.stepKnob{width:103px;touch-action:none;cursor:grab;display:block;outline-offset:1px}.stepKnob:focus-visible{outline:2px solid #00796f}.handStation{display:flex;justify-content:space-evenly;align-items:center;padding:8px 0;margin-block:8px;background:#f1f6f8;border-radius:7px}.handStation input[type=range]{writing-mode:vertical-lr;direction:rtl;height:103px;width:26px;touch-action:none}.handStation output{text-align:center;display:block;font-weight:650;color:#006b62;font-variant-numeric:tabular-nums}.handStation label{text-align:center;font-size:12px;color:#455d70}.handStation>div{display:grid;justify-items:center}.controlRow .handStation{margin:0}.controlRow .handStation input[type=range]{height:90px}#controlStatus{white-space:normal}body.present .stagehead>#controlMode{display:inline-flex}
  @media(max-width:1100px){.stagehead{flex-wrap:wrap;gap:3px}.stagehead button{padding:6px}}
  `;
  document.head.append(css);
  $('connect').insertAdjacentHTML(
    'beforebegin',
    `<button id="controlMode">${glyph('hand-click')}<span>조작</span></button>`,
  );
  $('stage').insertAdjacentHTML(
    'beforeend',
    '<section id="readoutCard" hidden role="region" aria-label="설명 오버레이"><div class="row"><strong class="grow"></strong><button aria-label="설명 닫기">닫기</button></div><p></p></section>',
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    '<dialog id="controlConfig" aria-labelledby="configTitle"></dialog>',
  );
  $('readoutCard').querySelector('button').onclick = closeCard;
  $('controlMode').onclick = () => {
    if (markup) return notify('주석을 저장하거나 취소한 뒤 조작하세요.', true);
    if (!testing && !doc.nodes.some((n) => n.control)) {
      const n = item(selection) ?? doc.nodes.find((n) => !n.bits && !locked(n));
      if (n && !n.bits && !n.from && !locked(n)) return configure(n);
      return notify('먼저 잠기지 않은 부품을 선택하세요.', true);
    }
    switchTesting(!testing);
  };
}
function closeCard() {
  if (!$('readoutCard').hidden) notify('설명창을 닫았습니다.');
  $('readoutCard').hidden = true;
}
function showCard(title, message, element) {
  play(false);
  const card = $('readoutCard');
  card.querySelector('strong').textContent = title;
  card.querySelector('p').textContent = message;
  card.hidden = false;
  const a = element.getBoundingClientRect(),
    b = $('stage').getBoundingClientRect();
  card.style.left =
    clamp(a.left + a.width / 2 - b.left - card.offsetWidth / 2, 6, b.width - card.offsetWidth - 6) +
    'px';
  const y = a.top - b.top - card.offsetHeight - 12;
  card.style.top =
    clamp(y >= 42 ? y : a.bottom - b.top + 10, 6, b.height - card.offsetHeight - 6) + 'px';
  card.scrollTop = 0;
  notify(title + ' · 설명을 열었습니다.');
}
function switchTesting(on) {
  testing = on;
  selection = '';
  acting = null;
  readings.clear();
  closeCard();
  play(false);
  setMode('');
  tab = 0;
  refresh();
  notify(
    on
      ? '부품을 누르거나 손잡이를 끌어 보세요. 원래 배치로 돌아가려면 편집을 누르세요.'
      : '편집 모드입니다. 부품을 선택하고 동작 설정을 누르세요.',
  );
}
function configure(n) {
  const dlg = $('controlConfig'),
    c = n.control ?? {
      kind: 'overlay',
      target: n.id,
      amount: 80,
      value: 0,
      message: n.detail,
      face: false,
    };
  play(false);
  closeCard();
  dlg.innerHTML = `<h2 id="configTitle">동작 설정 · ${esc(n.name)}</h2><label for="actionType">조작 방식</label><select id="actionType">${Object.entries(
    controlNames,
  )
    .map(([k, t]) => opt(k, t, c.kind))
    .join('')}</select>
  <label for="actionTarget">반응할 부품</label><select id="actionTarget">${doc.nodes
    .filter((m) => !m.bits)
    .map((m) => opt(m.id, (m.id === n.id ? '자기 자신 · ' : '') + m.name, c.target))
    .join('')}</select>
  <div id="travelField"><label id="travelLabel" for="travel"></label><input type="number" id="travel" min="1" max="360" value="${c.amount}"><label for="initialValue">초깃값 (%)</label><input id="initialValue" type="number" min="0" max="100" value="${c.value}"></div>
  <div id="noteField"><label for="actionText">겹쳐 보여 줄 설명</label><textarea rows="4" maxlength="500" id="actionText">${esc(c.message)}</textarea></div>
  <label id="switchField"><input type="checkbox" id="startOn" ${c.value === 100 ? 'checked' : ''}> 처음부터 켜기</label>
  <label><input id="controlFace" type="checkbox" ${c.face ? 'checked' : ''}> 부품 대신 조작기 모양 표시</label><p id="configHelp" class="dim"></p><output role="alert"></output><div class="row">${n.control ? '<button id="unsetControl">동작 삭제</button>' : ''}<button id="cancelControl">취소</button><button class="primary" id="setControl">적용 후 조작</button></div>`;
  const update = () => {
    const k = $('actionType').value;
    $('travelField').hidden = !['turn', 'lift'].includes(k);
    $('noteField').hidden = k !== 'overlay';
    $('switchField').hidden = k !== 'press';
    $('travelLabel').textContent =
      k === 'turn' ? '회전 범위 (1~360°)' : '전체 이동 거리 (1~360, 도면 단위)';
    $('configHelp').textContent = {
      press: '누를 때마다 대상의 강조 표시가 켜지고 꺼집니다.',
      turn: '시계 방향으로 돌리면 대상의 그림이 회전합니다.',
      lift: '위로 끌면 대상이 올라갑니다. 초깃값일 때의 높이가 편집 위치입니다.',
      overlay: '누르면 대상 근처에 설명이 뜹니다. 닫기 또는 Esc로 닫습니다.',
    }[k];
  };
  $('actionType').onchange = () => {
    const k = $('actionType').value;
    $('travel').value = k === 'turn' ? 360 : 80;
    $('initialValue').value = k === 'lift' ? 50 : 0;
    update();
  };
  update();
  $('cancelControl').onclick = () => dlg.close();
  if (n.control)
    $('unsetControl').onclick = () => {
      dlg.close();
      commit(() => delete n.control, '동작을 삭제했습니다.', true);
    };
  $('setControl').onclick = () => {
    const kind = $('actionType').value,
      continuous = kind === 'lift' || kind === 'turn';
    const control = {
      kind,
      target: $('actionTarget').value,
      amount: continuous ? $('travel').valueAsNumber : 1,
      value: continuous
        ? $('initialValue').valueAsNumber
        : kind === 'press' && $('startOn').checked
          ? 100
          : 0,
      face: $('controlFace').checked,
      message: kind === 'overlay' ? $('actionText').value.trim() : '',
    };
    try {
      validateControls(doc.nodes.map((m) => (m === n ? { ...n, control } : m)));
    } catch (e) {
      dlg.querySelector('output').textContent = e.message;
      return;
    }
    dlg.close();
    if (commit(() => (n.control = control), '동작을 저장했습니다.', true)) switchTesting(true);
  };
  dlg.showModal();
}
function knobAngle(x, y) {
  return (Math.atan2(x, -y) * 180) / Math.PI;
}
function knobValue(angle, previous) {
  if (Math.abs(angle) > 135) return previous < 50 ? 0 : 100;
  return (angle + 135) / 2.7;
}
function bindKnob(el, max, read, change) {
  const drag = (e) => {
    const b = el.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2;
    if (Math.hypot(x, y) > 7)
      change(Math.round((max * knobValue(knobAngle(x, y), (read() * 100) / max)) / 100));
  };
  el.onpointerdown = (e) => {
    if (e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    drag(e);
  };
  el.onpointermove = (e) => {
    if (el.hasPointerCapture(e.pointerId)) drag(e);
  };
  el.onkeydown = (e) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -max, End: max }[e.key];
    if (d == null) return;
    e.preventDefault();
    e.stopPropagation();
    change(clamp(read() + d, 0, max));
  };
}
function knobHTML(label, max) {
  return `<svg class="stepKnob" viewBox="-52 -52 104 104" role="slider" tabindex="0" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${max}"></svg>`;
}
function setKnob(el, value, max) {
  if (el.getAttribute('aria-valuenow') === String(value)) return;
  el.setAttribute('aria-valuenow', value);
  el.innerHTML = knobFace((value * 100) / max, colors.teal);
}
function currentValue(n) {
  return readings.get(n.id) ?? n.control.value;
}
function nodeElement(id) {
  return svg.querySelector(`[data-item="${id}"]`);
}
function syncActuator(n) {
  const v = currentValue(n),
    c = n.control,
    row = $('control-' + n.id),
    target = nodeElement(c.target),
    el = nodeElement(n.id);
  if (!el) return;
  if (target && ['overlay', 'press'].includes(c.kind) && !target.dataset.act)
    target.style.cursor = 'pointer';
  const range = ['lift', 'turn'].includes(c.kind),
    label = controlLabel(c, v);
  el.dataset.act = c.kind;
  el.setAttribute('tabindex', '0');
  el.setAttribute('role', range ? 'slider' : 'button');
  el.setAttribute('aria-label', n.name + ' · ' + controlNames[c.kind]);
  if (range) {
    for (const [k, x] of Object.entries({ min: 0, max: 100, now: v, text: label }))
      el.setAttribute('aria-value' + k, x);
  }
  if (c.kind === 'press') el.setAttribute('aria-pressed', String(!!v));
  if (!row) return;
  row.querySelector('output').textContent = target ? label : '대상 숨김';
  const dial = row.querySelector('.stepKnob'),
    slider = row.querySelector('input'),
    button = row.querySelector('button');
  if (dial) setKnob(dial, v, 100);
  if (slider) slider.value = v;
  if (button) {
    button.disabled = !target;
    if (c.kind === 'press') {
      button.textContent = v ? '끄기' : '켜기';
      button.setAttribute('aria-pressed', String(!!v));
    }
  }
}
function changeControl(n, value) {
  const c = n.control,
    t = item(c.target),
    target = nodeElement(c.target);
  if (!target) return notify('대상 레이어가 숨겨져 있습니다.', true);
  if (c.kind === 'overlay') return showCard(t.name, c.message || t.detail || t.name, target);
  closeCard();
  const v = clamp(Math.round(value), 0, 100);
  readings.set(n.id, v);
  for (const m of new Set([n, t])) {
    const el = nodeElement(m.id),
      visual = nodeVisual(m, tl.nodes, icons, readings);
    el.setAttribute('transform', `translate(${m.x} ${visual.y})`);
    el.innerHTML = visual.body;
  }
  syncActuator(n);
  const label = `${n.name} → ${t.name} · ${controlLabel(c, v)}`;
  if ($('controlStatus')) $('controlStatus').textContent = label;
  notify('HTML은 설정한 초깃값으로 열립니다. 현재 모습은 SVG로 저장하세요.');
}
function controlPanel(p) {
  const controls = tl.nodes.filter((n) => n.control);
  p.innerHTML =
    '<h3>조작</h3><p class="dim">도면이나 아래 조작부를 사용하세요. 편집으로 돌아가면 초깃값으로 복원됩니다.</p>' +
    controls
      .map((n) => {
        const c = n.control;
        return `<div class="controlRow" id="control-${n.id}"><div class="row"><strong class="grow">${esc(n.name)}</strong><output></output></div><span class="dim">${esc(controlNames[c.kind])} → ${esc(item(c.target).name)}</span>${c.kind === 'lift' ? `<input aria-label="${esc(n.name)} 조절" type="range" min="0" max="100">` : c.kind === 'turn' ? `<div class="handStation">${knobHTML(n.name + ' 다이얼', 100)}</div>` : `<button>${c.kind === 'press' ? '켜기' : '설명 보기'}</button>`}</div>`;
      })
      .join('') +
    '<button class="wide spaced" id="resetPanel">초기화</button>';
  for (const n of controls) {
    const row = $('control-' + n.id),
      knob = row.querySelector('.stepKnob'),
      slider = row.querySelector('input'),
      button = row.querySelector('button');
    if (slider) slider.oninput = () => changeControl(n, +slider.value);
    if (knob)
      bindKnob(
        knob,
        100,
        () => currentValue(n),
        (v) => changeControl(n, v),
      );
    if (button) button.onclick = () => changeControl(n, 100 - currentValue(n));
    syncActuator(n);
  }
  $('resetPanel').onclick = resetPanel;
}
function resetPanel() {
  readings.clear();
  acting = null;
  closeCard();
  refresh();
  notify('조작부를 초깃값으로 돌렸습니다.');
}
function startAct(e, n, p) {
  if (acting) return;
  if (!n?.control) {
    closeCard();
    const linked = tl.nodes.find((m) => m.control?.target === n?.id && m.control);
    if (linked && ['overlay', 'press'].includes(linked.control.kind))
      return changeControl(linked, 100 - currentValue(linked));
    if (linked) notify(linked.name + ' 조작부의 손잡이를 끌어 보세요.');
    return;
  }
  e.preventDefault();
  const c = n.control;
  if (c.kind === 'press' || c.kind === 'overlay') return changeControl(n, 100 - currentValue(n));
  const g = nodeElement(n.id);
  const origin = new DOMPoint(c.face ? -53 : 0, 0)
    .matrixTransform(g.getScreenCTM())
    .matrixTransform(svg.getScreenCTM().inverse());
  acting = { n, id: e.pointerId, p, v: currentValue(n), origin };
  $('paper').setPointerCapture(e.pointerId);
  moveAct(e);
}
function moveAct(e) {
  if (!acting || acting.id !== e.pointerId) return;
  const { n, p, v, origin } = acting,
    q = point(e),
    c = n.control,
    dx = q.x - origin.x,
    dy = q.y - origin.y;
  if (c.kind === 'turn') {
    if (Math.hypot(dx, dy) < 6) return;
    changeControl(n, knobValue(knobAngle(dx, dy), currentValue(n)));
  } else
    changeControl(
      n,
      c.face && Math.abs(p.x - origin.x) < 40 && c.target !== n.id
        ? 50 - (dy * 100) / 84
        : v + p.y - q.y,
    );
}
function keyControl(e) {
  const n = item(e.target.closest('[data-act]')?.dataset.item);
  if (!n?.control) return false;
  const v = currentValue(n),
    range = ['turn', 'lift'].includes(n.control.kind);
  const delta = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -100, End: 100 }[e.key];
  if (range && delta != null) changeControl(n, v + delta);
  else if (!range && ['Enter', ' '].includes(e.key)) changeControl(n, 100 - v);
  else return false;
  e.preventDefault();
  return true;
}
function quickStation() {
  const count = tl.events.length;
  return `<div class="handStation" id="quickStation"><div><input type="range" min="1" max="${count}" aria-label="단계 슬라이더" id="quickSlider"><label for="quickSlider">단계 이동</label></div><div>${knobHTML('단계 다이얼', count - 1)}<output></output></div></div><div class="dim">숫자 칸을 누르면 해당 값의 역할이 표시됩니다.</div>`;
}
function bindQuickStation() {
  const go = (i) => {
    play(false);
    seek(i * 24 + 20);
  };
  $('quickSlider').oninput = (e) => go(+e.target.value - 1);
  bindKnob(
    $('quickStation').querySelector('.stepKnob'),
    tl.events.length - 1,
    () => Math.floor(frame / 24),
    go,
  );
  syncQuickStation();
}
function syncQuickStation() {
  const i = Math.floor(frame / 24),
    count = tl.events.length,
    station = $('quickStation');
  if (station) {
    $('quickSlider').value = i + 1;
    station.querySelector('output').textContent = `${i + 1} / ${count} 단계`;
    setKnob(station.querySelector('.stepKnob'), i, count - 1);
  }
  const layer = svg.querySelector('#layer-diagram');
  if (!layer || layer.dataset.visible === String(i)) return;
  layer.dataset.visible = i;
  for (const g of layer.children) g.style.pointerEvents = +g.dataset.stage === i ? 'auto' : 'none';
  const explanation = svg.querySelector('#layer-explain');
  if (explanation) explanation.style.pointerEvents = 'none';
}
function explainQuick(el) {
  if (!el) return closeCard();
  const e = tl.events[Math.floor(frame / 24)],
    j = Number(el.dataset.quickCell),
    v = e.before[j],
    moved = e.swap && (j === e.scan || j === e.swapWith),
    other = j === e.scan ? e.swapWith : e.scan;
  const index = moved && frame % 24 >= 18 ? other : j;
  let role;
  if (e.fixed.includes(j)) role = '정렬이 끝난 위치입니다. 이후 비교와 교환에서 제외됩니다.';
  else if (j < e.lo || j > e.hi) role = '현재 정렬 중인 구간 밖에 있어 차례를 기다립니다.';
  else if (j === e.hi)
    role = '현재 구간의 마지막 값으로 선택한 피벗입니다. 나머지 값을 이 값과 비교합니다.';
  else if (j === e.scan) role = e.message;
  else if (moved) role = `피벗보다 큰 값입니다. 두 칸 [${j}], [${e.scan}]의 값을 바꿉니다.`;
  else if (j < e.boundary) role = `피벗 ${e.pivot} 이하인 값으로, 왼쪽에 모인 상태입니다.`;
  else if (j < e.scan) role = `피벗 ${e.pivot}보다 큰 값입니다. 분할이 끝나면 피벗 오른쪽에 놓입니다.`;
  else role = `아직 피벗과 비교하기 전입니다.`;
  showCard(`값 ${v} · 위치 [${index}]`, role + (moved ? `\n이동 경로  [${j}] → [${other}]` : ''), el);
}

function updateQuickStep() {
  if (doc.study?.kind !== 'quick' || !$('quickCount')) return;
  const i = Math.floor(frame / 24),
    e = tl.events[i];
  $('quickCount').textContent = e.label;
  $('backStep').disabled = i === 0;
  $('aheadStep').disabled = i === tl.events.length - 1;
  $('nextSplit').disabled = !tl.events.some((v, j) => j > i && v.type === 'split');
}
function seek(i) {
  if (manualCell) {
    manualCell = null;
    svg.querySelector('[data-probe]')?.remove();
    svg.querySelector('#layer-explain')?.removeAttribute('visibility');
    if ($('mathReadout'))
      $('mathReadout').textContent = '그래프의 위치를 선택하거나 아래 시간을 조절하세요.';
  }
  if (i !== frame) closeCard();
  frame = Math.max(0, Math.min(tl.frames - 1, i));
  if (doc.study?.kind === 'quick') syncQuickStation();
  svg.setCurrentTime((frame + 0.001) / 12);
  $('frame').value = frame;
  updateQuickStep();
  if (isProjected() && $('boardMessage'))
    $('boardMessage').textContent = tl.events[Math.floor(frame / 24)].message;
  syncSpans();
  $('counter').textContent = `${frame} / ${tl.frames - 1} f`;
  const step = tl.steps[Math.floor(frame / 24)],
    f = frame % 24;
  if (tl.math) {
    $('phase').textContent =
      tl.math.mode === 'unit'
        ? 'θ = ' + round((frame * 360) / (tl.frames - 1)) + '°'
        : '표본 ' + (frame + 1) + ' / ' + tl.frames;
    return;
  }
  flagStep();
  if (tl.events) {
    $('phase').textContent = (step || 1) + '단계 · ' + tl.events[Math.floor(frame / 24)].label;
    return;
  }
  $('phase').textContent = step
    ? `${step}단계 · ${f < 3 ? '출발 준비' : f < 18 ? '전송 중' : '도착'}`
    : tl.wave
      ? `신호 ${1 + Math.floor(frame / 6)}칸`
      : '연결 없음';
}
function tick(t) {
  if (playing) {
    const interval = 1000 / (12 * Number($('speed').value)),
      delta = Math.floor((t - last) / interval);
    if (delta > 0) {
      last += interval * delta;
      seek((frame + delta) % tl.frames);
    }
  }
  if (document.getElementById('project').sheetTick === tick) requestAnimationFrame(tick);
}
function paint(view) {
  $('reviewData').textContent = safeJSON(reviewPacket());
  tl = timeline(doc);
  closeCard();
  const s = render(doc, icons, license, true, view, null, null, testing ? readings : null),
    n = item(selection);
  let overlay = '';
  if (n && tl.nodes.includes(n)) {
    const [w, h] = size(n);
    overlay += rect(
      n.x - w - 5,
      n.y - h - 5,
      w * 2 + 10,
      h * 2 + 10,
      'none',
      11,
      'stroke="#08786d" stroke-dasharray="5 3" stroke-width="2" pointer-events="none"',
    );
  }
  if (!testing && showNotes && !document.body.classList.contains('present'))
    doc.notes.forEach((a, i) => {
      if (a.done === a.rev || markup?.id === a.id) return;
      if (a.mark && a.placed !== a.rev)
        overlay += `<g data-preview="${a.id}" pointer-events="none">${drawMark(a.mark)}</g>`;
      const target = item(a.target);
      if (target && !layerOf(target).show) return;
      const x = target?.x != null ? target.x + a.dx : a.x,
        y = target?.y != null ? target.y + a.dy : a.y;
      overlay += `<g data-pin="${a.id}" transform="translate(${x} ${y})" cursor="pointer"><circle r="14" fill="#b83e14" stroke="white" stroke-width="2"/>${text(0, 5, i + 1, 14, 'white', 700, 24, 'text-anchor="middle"')}</g>`;
    });
  $('paper').innerHTML = s.replace(/<\/svg>$/, () => overlay + '</svg>');
  svg = $('paper').firstElementChild;
  svg.pauseAnimations();
  $('timeline').hidden = testing && tl.frames === 1;
  $('controlMode').hidden = !!doc.study || !doc.nodes.some((n) => !n.bits);
  $('controlMode').title = testing ? '편집 모드로 돌아가기' : '조작 모드 또는 동작 설정';
  $('controlMode').setAttribute('aria-pressed', String(testing));
  $('controlMode').querySelector('span').textContent = testing ? '편집' : '조작';
  $('tabs').hidden = testing;
  for (const k of ['connect', 'annotate', 'straight', 'bezier', 'picture', 'undo', 'redo'])
    $(k).hidden = testing;
  if (testing) for (const n of tl.nodes) if (n.control) syncActuator(n);
  if (!document.body.classList.contains('present') && showNotes)
    for (const a of doc.notes)
      if (a.mark && a.done !== a.rev && a.placed !== a.rev)
        $('placed-' + a.id)?.setAttribute('visibility', 'hidden');
  if (n?.from) svg.querySelector(`[data-item="${n.id}"] path`)?.setAttribute('stroke', '#d1ece7');
  $('frame').max = tl.frames - 1;
  $('marks').innerHTML = repeat(
    Math.ceil(tl.frames / tl.stride),
    (i) => '<i style="left:' + (100 * i * tl.stride) / tl.frames + '%"></i>',
  );
  drawLanes();
  seek(frame);
  if (!view) {
    play(playing);
    fit();
  }
  $('paper').style.cursor =
    isProjected() && !mode && !markup && !boardLocked() ? (boardDrag ? 'grabbing' : 'grab') : '';
  $('connect').disabled = !!doc.study;
  $('summary').textContent = testing
    ? '조작부 ' + tl.nodes.filter((n) => n.control).length + '개 · HTML 저장 시 동작 유지'
    : tl.math
      ? '수학 도구 · ' + tl.frames + '프레임 · 12 fps'
      : doc.study
        ? tl.events.length + '단계 · 12 fps · 120 BPM'
        : `블록 ${tl.nodes.length} · 연결 ${tl.edges.length} · 12 fps · 120 BPM`;
  $('template').value = Object.keys(examples).find((k) => examples[k].title === doc.title) ?? '';
}
function setMode(v) {
  mode = v;
  startId = '';
  $('paper').classList.toggle('pick', !!mode);
  for (const k of ['connect', 'annotate', 'straight', 'bezier'])
    $(k).classList.toggle('active', mode === k);
  if (v) play(false);
  if (toolNames[v])
    return notify(toolNames[v] + ' 주석: 시작점에서 끝점까지 끌어 주세요. Esc로 취소합니다.');
  notify(
    v === 'connect'
      ? '출발 블록과 도착 블록을 차례로 클릭하세요.'
      : v === 'annotate'
        ? '의견을 남길 곳을 클릭하세요. 현재 프레임이 기록됩니다.'
        : '선택 모드입니다.',
  );
}
function download(name, content, mime) {
  const blob = new Blob([content], { type: mime }),
    link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = doc.title.replace(/[\\/:*?"<>|]/g, '_') + name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  notify(`${link.download} 다운로드를 요청했습니다.`);
}
function saveHTML(withShelf = false) {
  const base = source.replace(
    /(<script type="application\/json" id="personal">)[\s\S]*?(<\/script>)/,
    (_, a, b) =>
      a + (withShelf ? safeJSON({ format: 'signal-parts/1', parts: [...shelf.values()] }) : '') + b,
  );
  const html = base.replace(
    /(<script type="application\/json" id="project">)[\s\S]*?(<\/script>)/,
    (_, a, b) => a + safeJSON(doc) + b,
  );
  download(withShelf ? '.personal.html' : '.html', html, 'text/html;charset=utf-8');
  dirty = false;
  $('saved').textContent = '저장 요청됨';
}
function inspect() {
  const n = item(selection),
    p = $('inspect');
  p.onclick = null;
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  if (testing) {
    p.innerHTML =
      '<button id="leaveControls">편집으로 돌아가기</button><button id="resetControls">초기화</button><span id="controlStatus" class="grow dim">도면과 왼쪽 패널의 조작값이 함께 바뀝니다.</span>';
    $('leaveControls').onclick = () => switchTesting(false);
    $('resetControls').onclick = resetPanel;
    return;
  }
  if (tl.math) {
    p.innerHTML =
      '<button id="mathStart">처음</button><button id="mathMid">중간</button><button id="mathEnd">끝</button><span id="mathReadout" class="dim grow"></span>';
    $('mathReadout').textContent =
      tl.math.mode === 'heat' || tl.math.mode === 'table'
        ? '셀을 선택하면 좌표와 값을 읽을 수 있습니다.'
        : '아래 시간을 조절해 좌표와 값을 확인하세요.';
    for (const [id, k] of [
      ['mathStart', 0],
      ['mathMid', 0.5],
      ['mathEnd', 1],
    ])
      $(id).onclick = () => {
        play(false);
        seek(Math.round((tl.frames - 1) * k));
      };
    return;
  }
  if (isProjected()) {
    p.innerHTML =
      '<button id="boardHome">전체 보기</button><span class="dim grow" id="boardMessage"></span>';
    if (doc.study.kind === 'package3d') $('boardHome').textContent = '처음으로';
    $('boardHome').onclick = () => {
      play(false);
      seek(0);
      zoom = 1;
      fit();
    };
    $('boardMessage').textContent = tl.events[Math.floor(frame / 24)].message;
    return;
  }
  if (doc.study?.kind === 'quick') {
    p.innerHTML =
      '<button id="quickFirst">처음</button><button id="backStep">이전 단계</button><button id="aheadStep">다음 단계</button><button id="nextSplit">다음 분할</button><button id="lastStep">정렬 결과</button><span id="quickCount" class="dim grow"></span>';
    const go = (i) => {
      play(false);
      seek(i * 24 + 20);
    };
    $('quickFirst').onclick = () => {
      play(false);
      seek(0);
    };
    $('backStep').onclick = () => go(Math.max(0, Math.floor(frame / 24) - 1));
    $('aheadStep').onclick = () => go(Math.min(tl.events.length - 1, Math.floor(frame / 24) + 1));
    $('lastStep').onclick = () => go(tl.events.length - 1);
    $('nextSplit').onclick = () => {
      const next = tl.events.findIndex((v, i) => i > Math.floor(frame / 24) && v.type === 'split');
      go(next < 0 ? tl.events.length - 1 : next);
    };
    updateQuickStep();
    return;
  }
  if (!n && doc.study) {
    p.innerHTML =
      '<button id="backStep">이전 단계</button><button id="aheadStep">다음 단계</button><button id="lastStep">마지막 단계</button><span class="dim">SVG는 현재 단계, 모션 SVG는 전체 과정을 저장합니다.</span>';
    for (const [id, delta] of [
      ['backStep', -1],
      ['aheadStep', 1],
      ['lastStep', tl.events.length],
    ])
      $(id).onclick = () => {
        play(false);
        seek(Math.max(0, Math.min(tl.events.length - 1, Math.floor(frame / 24) + delta)) * 24 + 20);
      };
    return;
  }
  if (!n) {
    p.innerHTML = `<span class="dim">도면</span><input aria-label="도면 제목" id="titleField" value="${esc(doc.title)}"><input aria-label="도면 설명" id="subField" class="grow" value="${esc(doc.subtitle)}" placeholder="설명">`;
    if (doc.branch) {
      p.insertAdjacentHTML(
        'afterbegin',
        '<label>분기 <select id="branch">' +
          opt('yes', '예', doc.branch) +
          opt('no', '아니요', doc.branch) +
          '</select></label>',
      );
      $('branch').onchange = (e) => {
        const choice = e.target.value;
        frame = 0;
        commit(() => (doc.branch = choice), '선택한 경로를 재생합니다.');
        play(true);
      };
    }
    $('titleField').onchange = (e) => commit(() => (doc.title = e.target.value || '새 도면'));
    $('subField').onchange = (e) => commit(() => (doc.subtitle = e.target.value));
    return;
  }
  if (locked(n)) {
    p.innerHTML = `${glyph('lock')} ${esc(layerOf(n).name)} 레이어가 잠겨 있습니다.`;
    return;
  }
  p.innerHTML =
    (n.from
      ? `<input id="label" aria-label="연결 이름" value="${esc(n.label)}" placeholder="연결 이름"><label>단계 <input aria-label="전송 단계" id="step" type="number" min="1" max="200" value="${n.step}"></label>${btn('reverse', '방향 전환', 'arrows-left-right')}`
      : `<input id="name" aria-label="블록 이름" value="${esc(n.name)}"><input id="${n.bits ? 'bits' : 'detail'}" aria-label="${n.bits ? '파형' : '설명'}" placeholder="설명" value="${esc(n.bits ?? n.detail)}">`) +
    (doc.branch
      ? n.from
        ? '<select id="when" aria-label="분기 조건">' +
          opt('', '공통', n.when) +
          opt('yes', '예', n.when) +
          opt('no', '아니요', n.when) +
          '</select>'
        : '<select id="shape" aria-label="도형">' +
          opt('', '부품', n.shape) +
          opt('terminal', '시작·끝', n.shape) +
          opt('process', '처리', n.shape) +
          opt('decision', '판단', n.shape) +
          '</select>'
      : '') +
    colorSelect('color', n.color) +
    `<select id="layer" aria-label="소속 레이어">${doc.layers
      .filter((l) => !l.lock && l.show)
      .map((l) => opt(l.id, l.name, n.layer))
      .join('')}</select>` +
    (!n.from && !n.bits ? btn('configure', '동작 설정') + btn('savePart', '내 부품에 저장') : '') +
    btn('delete', '삭제', 'trash') +
    btn('close', '선택 해제', 'x', 'flat');
  for (const el of p.querySelectorAll('input,select'))
    el.onchange = () =>
      commit(() => {
        n[el.id] = el.id === 'step' ? Number(el.value) : el.value;
      });
  p.onclick = (e) => {
    const k = e.target.closest('button')?.dataset.action;
    if (k === 'reverse') commit(() => ([n.from, n.to] = [n.to, n.from]), '방향을 바꿨습니다.');
    if (k === 'close') {
      selection = '';
      inspect();
      paint();
    }
    if (k === 'delete') remove(n);
    if (k === 'configure') configure(n);
    if (k === 'savePart') savePreset(n);
  };
}
function remove(n) {
  if (locked(n) || doc.edges.some((e) => locked(e) && (e.from === n.id || e.to === n.id)))
    return notify('잠긴 레이어의 연결을 먼저 해제하세요.', true);
  commit(
    () => {
      if (doc.nodes.some((m) => m !== n && m.control?.target === n.id))
        throw Error('이 부품에 연결된 동작 설정을 먼저 삭제하세요.');
      doc.nodes = doc.nodes.filter((x) => x !== n);
      doc.edges = doc.edges.filter((x) => x !== n && x.from !== n.id && x.to !== n.id);
      selection = '';
    },
    '삭제했습니다. 실행 취소로 복원할 수 있습니다.',
    true,
  );
}
function destination() {
  const ok = (l) => l?.show && !l.lock;
  return (doc.layers.find((l) => l.id === activeLayer && ok(l)) ?? doc.layers.findLast(ok))?.id;
}
function add(type, icon, preset) {
  const l = destination();
  if (!l) return notify('표시된 레이어의 잠금을 풀어 주세요.', true);
  const p = parts[type],
    n = {
      id: uid(),
      layer: l,
      name: preset?.name ?? p?.[0] ?? icon.replace(/^brand-/, '').replaceAll('-', ' '),
      detail: '',
      color: p?.[2] ?? 'blue',
      ...(preset ?? (type ? { type } : { icon })),
    };
  let i = 0;
  do {
    n.x = 160 + (i % 3) * 360;
    n.y = 200 + Math.floor(i / 3) * 240;
    i++;
  } while (
    doc.nodes.some(
      (x) => Math.abs(n.x - x.x) < size(x)[0] + 130 && Math.abs(n.y - x.y) < size(x)[1] + 80,
    )
  );
  selection = n.id;
  commit(() => doc.nodes.push(n), `${n.name} 추가 · ${doc.layers.find((x) => x.id === l).name}`);
}
const shelf = new Map(),
  storeKey = 'signal-sheet.parts.1';
let storageStatus = '',
  pendingDelete = '',
  filterText = '';
const bundle = () => JSON.stringify({ format: 'signal-parts/1', parts: [...shelf.values()] });
function loadShelf() {
  try {
    const raw = localStorage.getItem(storeKey);
    if (raw) for (const p of readParts('personal.parts.json', raw, icons)) shelf.set(p.name, p);
    storageStatus = '현재 브라우저에 보관합니다.';
  } catch {
    storageStatus = '브라우저 보관 불가 · 부품 파일을 저장하세요.';
  }
}
function persistShelf() {
  try {
    localStorage.setItem(storeKey, bundle());
    storageStatus = '이 브라우저에 저장했습니다.';
  } catch {
    storageStatus = '임시 보관 중 · 부품 파일을 저장하세요.';
  }
  panel();
}
function addToShelf(p) {
  let key = p.name,
    i = 2;
  while (shelf.has(key)) {
    if (JSON.stringify(shelf.get(key)) === JSON.stringify({ ...p, name: key })) return false;
    key = p.name.slice(0, 116) + ' (' + i++ + ')';
  }
  shelf.set(key, { ...p, name: key });
  return true;
}
async function readFiles(files, folder) {
  const list = Array.from(files).filter(
    (f) => /\.svg$|\.parts\.json$/i.test(f.name) || (!folder && /\.json$/i.test(f.name)),
  );
  if (!list.length) return notify('SVG 또는 .parts.json 파일을 선택하세요.', true);
  if (list.length > 500 || list.reduce((s, f) => s + f.size, 0) > 12 * 1024 * 1024)
    return notify('한 번에 500개, 총 12MB까지 가져올 수 있습니다.', true);
  let count = 0,
    skipped = 0;
  const errors = [];
  for (const f of list) {
    try {
      if (/\.svg$/i.test(f.name) && f.size > 262144) throw Error('SVG 최대 256KB');
      for (const p of readParts(f.name, await f.text(), icons)) {
        if (addToShelf(p)) count++;
        else skipped++;
      }
    } catch (err) {
      errors.push(f.name + ': ' + err.message);
    }
  }
  filterText = '';
  pendingDelete = '';
  persistShelf();
  notify(
    `${count}개 추가 · 중복 ${skipped}개 · 제외 ${errors.length}개${errors.length ? ' · ' + errors[0] : ''}`,
    !!errors.length,
  );
}
function myPanel(p) {
  p.innerHTML = `<div class="row"><strong class="grow">내 부품 ${shelf.size}개</strong><span class="dim">로컬</span></div><div class="row spaced"><button class="grow primary" data-action="files">파일 추가</button><button class="grow" data-action="folder">폴더 열기</button></div><p class="dim">SVG와 부품 JSON을 불러옵니다. 다른 PC나 새 HTML에서도 쓰려면 부품 파일을 저장하세요.</p><input class="wide" placeholder="내 부품 검색" aria-label="내 부품 검색" id="mineQ" value="${esc(filterText)}"><div id="mineList"></div><div class="stack spaced"><button data-action="backup">부품 파일 저장</button><button data-action="personalHTML">개인용 HTML 저장</button><small>개인용은 목록 전체, 상단 HTML 저장은 도면에 쓴 부품만 포함합니다.</small><small>${esc(storageStatus)}</small><details><summary>사용 방법</summary>블록을 선택한 뒤 ‘내 부품에 저장’을 누르세요. 목록의 그림을 누르면 도면에 추가됩니다. 선택한 블록의 이름과 설명을 두고 그림만 바꾸려면 ‘교체’를 누르세요.\n\n로컬 브라우저 보관은 파일 위치나 브라우저에 따라 달라집니다. 원본 도형은 파일당 256KB 이내의 정적 SVG를 사용하세요. 글자는 윤곽선으로 바꾸고, 이미지·외부 참조·스크립트·필터·그라디언트는 제거하세요.</details></div>`;
  const draw = () => {
    const shown = [...shelf.values()].filter((x) =>
      (x.name + ' ' + x.detail).toLowerCase().includes(filterText.toLowerCase()),
    );
    $('mineList').innerHTML =
      shown
        .map(
          (x) =>
            `<div class="personal" data-key="${esc(x.name)}"><button class="tile" data-action="place" title="${esc(x.name)} 추가"><svg viewBox="-6 -6 124 84">${x.svg ? privateSymbol(x.svg, colors[x.color]) : x.type ? emblem(x.type, colors[x.color]) : symbol(icons, x.icon, colors[x.color], 22, 2, 68)}</svg></button><div class="grow"><strong>${esc(x.name)}</strong><div class="row">${btn('swap', '교체', null, 'flat')}${btn('dropPart', pendingDelete === x.name ? '삭제 확인' : '삭제', pendingDelete === x.name ? null : 'trash', 'flat')}</div></div></div>`,
        )
        .join('') ||
      `<p class="dim">${shelf.size ? '검색 결과가 없습니다.' : '도면에서 블록을 선택해 저장하거나 SVG 파일을 여기에 끌어 놓으세요.'}</p>`;
  };
  $('mineQ').oninput = (e) => {
    filterText = e.target.value;
    draw();
  };
  draw();
}
function shelfAction(action, key) {
  if (action === 'files' || action === 'folder')
    return $(action === 'files' ? 'pickFiles' : 'pickFolder').click();
  if (action === 'personalHTML') return saveHTML(true);
  if (action === 'backup') {
    if (!shelf.size) return notify('먼저 부품을 추가하세요.');
    return download('.parts.json', bundle(), 'application/json');
  }
  const p = shelf.get(key);
  if (!p) return;
  if (action === 'place') return add(p.type, p.icon, p);
  if (action === 'dropPart') {
    if (pendingDelete !== key) {
      pendingDelete = key;
      panel();
      return notify('내 부품에서만 지우려면 삭제 확인을 누르세요. 원본 파일은 유지됩니다.');
    }
    shelf.delete(key);
    pendingDelete = '';
    persistShelf();
    notify('목록에서 삭제했습니다. 이미 배치한 부품은 유지됩니다.');
  }
  if (action === 'swap') {
    const n = item(selection);
    if (!n || n.from || n.bits || locked(n))
      return notify('잠겨 있지 않은 블록을 먼저 선택하세요.', true);
    commit(() => {
      delete n.type;
      delete n.icon;
      delete n.svg;
      const { name, detail, ...look } = p;
      Object.assign(n, look);
    }, `${n.name}의 심벌을 교체했습니다.`);
  }
}
function savePreset(n) {
  try {
    const p = presetOf(n, icons),
      added = addToShelf(p);
    filterText = '';
    tab = 4;
    persistShelf();
    notify(
      added
        ? '내 부품에 저장했습니다. 같은 모양을 새 도면에 추가할 수 있습니다.'
        : '같은 부품이 이미 있습니다.',
    );
  } catch (e) {
    notify(e.message, true);
  }
}
for (const id of ['pickFiles', 'pickFolder'])
  $(id).onchange = async (e) => {
    const input = e.target;
    await readFiles(input.files, id === 'pickFolder');
    input.value = '';
  };
$('panel').ondragover = (e) => {
  if (tab === 4) e.preventDefault();
};
$('panel').ondrop = (e) => {
  e.preventDefault();
  if (tab === 4) readFiles(e.dataTransfer.files, false);
};
loadShelf();
if ($('personal').textContent.trim()) {
  for (const part of readParts('personal.parts.json', $('personal').textContent, icons))
    addToShelf(part);
  tab = 4;
  storageStatus = '개인용 HTML에서 불러왔습니다.';
}
function mathPanel(p) {
  const s = doc.study,
    m = tl.math,
    { mode, curve } = m,
    unit = mode === 'unit',
    table = mode === 'table';
  const fieldNames = {
    plot: 'y = f(x) · 한 줄에 하나씩 최대 4개',
    field: 'u(x,y)와 v(x,y) · 한 줄에 하나씩',
    heat: 'z = f(x, y)',
    polar: 'r(t) · 라디안',
    param: 'x(t)와 y(t) · 한 줄에 하나씩',
    table: '숫자 행렬 · 공백 또는 쉼표로 구분',
  };
  const range = (a, b, txt) =>
    `<div><div class="dim">${txt}</div><div class="row"><input class="grow" id="math-${a}" aria-label="${txt} 최솟값" value="${esc(s[a] ?? m[a])}"><span>~</span><input class="grow" id="math-${b}" aria-label="${txt} 최댓값" value="${esc(s[b] ?? m[b])}"></div></div>`;
  const demos = {
    unit: ['단위원을 기준으로 한 바퀴를 돌며 두 좌표를 읽습니다.'],
    plot: ['sin(x)\ncos(x)', 'sin(x) + sin(3*x)/3', 'exp(-x^2)', 'abs(sin(x))', 'x^2/10 - 1'],
    tangent: ['sin(x)', 'x^3/3-x'],
    integral: ['sin(x)', 'cos(x)', 'exp(-x^2)'],
    heat: ['sin(x)*cos(y)', 'exp(-x^2-y^2)', 'cos(x^2+y^2)'],
    polar: ['cos(5*t)', 'sin(2*t)', '.5+.5*cos(t)'],
    param: ['sin(3*t+pi/2)\nsin(2*t)', 'cos(t)\nsin(t)'],
    field: ['-y\nx', 'x\n-y', '-x\n-y'],
  };
  p.innerHTML = `<div class="stack"><strong>${esc(doc.title)}</strong>${unit ? '<p class="dim">각도 θ는 라디안 단위입니다. 원 위 점의 세로 위치가 sin θ, 가로 위치가 cos θ입니다.</p>' : `<label for="mathInput" class="dim">${fieldNames[mode] ?? 'y = f(x)'}</label><textarea spellcheck="false" id="mathInput" rows="${table ? 7 : 3}">${esc(s.input)}</textarea>${table ? '' : range('lo', 'hi', curve ? 't 범위' : 'x 범위') + range('bottom', 'top', curve ? '두 축 공통 범위' : 'y 범위')}<button class="primary" id="mathApply">그래프 그리기</button>`}
 ${unit ? '<button id="openPlot">자유 함수 그래프로 전환</button>' : ''}
 ${table ? '<small>최대 32행 × 32열입니다. 셀을 클릭하면 값을 확인할 수 있습니다.</small>' : unit ? '<h3>각도 선택</h3>' : '<h3>수식 예시</h3>'}
 ${unit ? ['0', 'π / 2', 'π', '3π / 2', '2π'].map((x, i) => `<button data-angle="${i * 24}">${x}</button>`).join('') : (demos[mode] ?? []).map((x) => `<button class="expr" data-expr="${esc(x)}">${esc(x.replaceAll('\n', ' ; '))}</button>`).join('')}
 ${!table && !unit ? '<details open><summary>입력할 수 있는 수식</summary>+, -, *, /, ^, %, ( ), pi, e\n삼각함수는 라디안입니다.\nsin, cos, tan, asin, acos, atan, atan2, sinh, cosh, tanh, abs, sqrt, cbrt, exp, ln, log, log2, log10, min, max, floor, ceil, round, sign, pow, hypot\nlog는 자연로그입니다.</details>' : ''}</div>`;
  if (unit) {
    $('openPlot').onclick = () => {
      $('template').value = '함수 그래프';
      $('template').dispatchEvent(new Event('change'));
    };
    for (const b of p.querySelectorAll('[data-angle]'))
      b.onclick = () => {
        play(false);
        seek(+b.dataset.angle);
      };
    return;
  }
  $('mathApply').onclick = () => {
    const next = { ...s, input: $('mathInput').value };
    for (const k of ['lo', 'hi', 'bottom', 'top'])
      if ($('math-' + k)) next[k] = $('math-' + k).value.trim();
    if (
      commit(
        () => {
          doc.study = next;
        },
        '입력한 수식과 범위를 적용했습니다.',
        true,
      )
    ) {
      play(false);
      seek(Math.round((tl.frames - 1) * 0.375));
    }
  };
  for (const b of p.querySelectorAll('[data-expr]'))
    b.onclick = () => {
      $('mathInput').value = b.dataset.expr;
      $('mathApply').click();
    };
}
function probeMath(p) {
  const m = tl.math;
  if (!m) return;
  const { mode, lo, hi, bottom, top, curve } = m;
  if (mode === 'table' || mode === 'heat') {
    const u = (p.x - 106) / 675,
      v = (p.y - 167) / 343;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return;
    const rows = m.cells?.length ?? 40,
      cols = m.cells?.[0].length ?? 76,
      r = Math.floor(v * rows),
      c = Math.floor(u * cols);
    const x = lo + ((hi - lo) * (c + 0.5)) / cols,
      y = top - ((top - bottom) * (r + 0.5)) / rows;
    const readout = m.cells
      ? `${r + 1}행 ${c + 1}열   ·   ${numberLabel(m.cells[r][c])}`
      : `x = ${numberLabel(x)}   y = ${numberLabel(y)}   z = ${numberLabel(m.funcs[0](x, y))}`;
    play(false);
    svg.querySelector('[data-probe]')?.remove();
    svg.insertAdjacentHTML(
      'beforeend',
      `<g data-probe="true" pointer-events="none">${rect(106 + (675 * c) / cols, 167 + (343 * r) / rows, 675 / cols, 343 / rows, 'none', 1, 'stroke="#14283b" stroke-width="4"')}${rect(106 + (675 * c) / cols, 167 + (343 * r) / rows, 675 / cols, 343 / rows, 'none', 1, 'stroke="white" stroke-width="2"')}${rect(12, 544, 1016, 52, 'white')}${middle(520, 576, readout, 20)}</g>`,
    );
    $('mathReadout').textContent = readout;
    manualCell = [r, c];
    svg.querySelector('#layer-explain')?.setAttribute('visibility', 'hidden');
    return;
  }
  if (curve || mode === 'field') return;
  const a = mode === 'unit' ? 380 : 92,
    w = mode === 'unit' ? 590 : 877;
  if (p.x >= a && p.x <= a + w) {
    play(false);
    seek(Math.round(((tl.frames - 1) * (p.x - a)) / w));
  }
}

function showServerPart(i) {
  play(false);
  seek(i * 24 + 11);
  notify(tl.events[i].message);
}
function isProjected() {
  return doc.study?.kind === 'board3d' || doc.study?.kind === 'package3d';
}
function projectionLimits() {
  return doc.study?.kind === 'package3d' ? packageLimits : boardLimits;
}
let boardDrag = null;
function boardLocked() {
  return !!(doc.notes.length || doc.artwork?.length);
}
function showBoardControls() {
  const v = doc.study.kind === 'package3d' ? packageSettings(doc.study) : boardSettings(doc.study);
  for (const k of Object.keys(projectionLimits())) {
    const input = $('board-' + k);
    if (!input) continue;
    input.value = v[k];
    if (k !== 'row') $('value-' + k).textContent = v[k] + (k === 'spread' ? '%' : '°');
  }
}
function previewBoard(change) {
  Object.assign(doc.study, change);
  showBoardControls();
  paint([0, 0, 1440, 820]);
}
function saveBoard(before) {
  const next = doc.study;
  doc.study = before;
  if (JSON.stringify(next) === JSON.stringify(before)) return;
  commit(() => {
    doc.study = next;
  }, '시점을 변경했습니다. 실행 취소로 돌아갈 수 있습니다.');
}
function bindViewSliders(keys) {
  for (const k of keys) {
    const el = $('board-' + k);
    let before;
    el.oninput = () => {
      play(false);
      before ??= { ...doc.study };
      if (k === 'spread' && doc.study.kind === 'package3d' && frame !== 0) seek(0);
      previewBoard({ [k]: +el.value });
    };
    el.onchange = () => {
      if (before) saveBoard(before);
      before = null;
    };
  }
}
function packagePanel(p) {
  const locked = boardLocked(),
    v = packageSettings(doc.study);
  const slider = (id, name) =>
    `<label style="display:block;margin-top:11px"><span class="row"><span class="grow">${name}</span><output id="value-${id}" class="num"></output></span><input ${locked ? 'disabled' : ''} id="board-${id}" aria-label="${name}" type="range" min="${packageLimits[id][0]}" max="${packageLimits[id][1]}" style="margin:5px 0 0"></label>`;
  const num = (k, label) =>
    `<label class="grow" style="font-size:12px">${label}<input type="number" class="wide" aria-label="${label}" id="stack-${k}" min="${packageLimits[k][0]}" max="${packageLimits[k][1]}" value="${v[k]}" ${locked && k === 'levels' ? 'disabled' : ''}></label>`;
  p.innerHTML =
    '<h3>반도체 패키지</h3><div class="row"><button class="grow" id="exploded">분해도</button><button class="grow" id="assembled">조립도</button><button class="grow" id="resetPackage">초기화</button></div>' +
    slider('yaw', '좌우 회전') +
    slider('elevation', '내려다보는 각도') +
    slider('spread', '분해 간격') +
    '<h3>HBM3 한 스택</h3><div class="row">' +
    num('levels', '층수') +
    num('capacity', '용량 (GB)') +
    '</div><p class="dim" id="capacitySum"></p><h3>조립 순서</h3><div id="stepList" class="stack">' +
    packageStages
      .map(
        (e, i) =>
          `<button data-jump="${i}" style="justify-content:flex-start">${glyph(['layers-linked', 'cpu', 'stack-3', 'arrows-move'][i], 19)}${e.label}</button>`,
      )
      .join('') +
    '</div><p class="dim">' +
    (locked
      ? '주석을 보호하려고 시점과 층수를 고정했습니다.'
      : '도면을 끌어 시점을 바꾸세요. 주석을 달면 시점이 고정됩니다.') +
    '</p><small>기본 사양은 첨부 그림의 표기입니다. 조립 순서는 구조 설명용이며 실제 공정 순서가 아닙니다.</small>';
  const sum = () =>
    ($('capacitySum').textContent = `${doc.study.capacity} GB × 2 = ${2 * doc.study.capacity} GB`);
  sum();
  showBoardControls();
  flagStep();
  const jump = (i) => {
    play(false);
    seek(i);
    notify(
      i === 0 ? '분해도입니다.' : i === 71 ? '조립도입니다.' : packageStages[Math.floor(i / 24)].message,
    );
  };
  $('assembled').onclick = () => jump(71);
  $('exploded').onclick = () => {
    if (!locked && (doc.study.spread === 0 || doc.study.elevation === 90))
      commit(
        () => {
          doc.study.spread = 100;
          if (doc.study.elevation === 90) doc.study.elevation = 23;
        },
        '분해도입니다.',
        true,
      );
    jump(0);
  };
  $('resetPackage').disabled = locked;
  $('resetPackage').onclick = () => {
    play(false);
    frame = 0;
    commit(
      () => Object.assign(doc.study, packageDefaults),
      '첨부 그림의 기본 설정으로 돌아왔습니다.',
      true,
    );
  };
  for (const key of ['levels', 'capacity'])
    $('stack-' + key).onchange = (e) => {
      const num = e.target.valueAsNumber,
        [lo, hi] = packageLimits[key];
      if (!Number.isInteger(num) || num < lo || num > hi) {
        e.target.value = doc.study[key];
        return notify(`${lo}~${hi} 사이의 정수를 입력하세요.`, true);
      }
      play(false);
      commit(() => {
        doc.study[key] = num;
      }, 'HBM3 설정을 변경했습니다.');
      sum();
    };
  $('stepList').onclick = (e) => {
    const b = e.target.closest('[data-jump]');
    if (b) jump(24 * (Number(b.dataset.jump) + 1) - 1);
  };
  bindViewSliders(['yaw', 'elevation', 'spread']);
}

function boardPanel(p) {
  const locked = boardLocked();
  const sliders = [
    ['yaw', '좌우 회전'],
    ['elevation', '내려다보는 각도'],
    ['spread', '분해 간격'],
  ];
  p.innerHTML =
    '<h3>입체 기판</h3><div class="row" style="gap:4px">' +
    ['기본', '평면도', '분해도']
      .map(
        (a, i) =>
          `<button class="grow" style="padding:6px 2px" data-preset-view="${i}" ${locked ? 'disabled' : ''}>${a}</button>`,
      )
      .join('') +
    '</div>' +
    sliders
      .map(
        ([k, title]) =>
          `<label style="display:block;margin-top:14px"><span class="row"><span class="grow">${title}</span><output id="value-${k}" class="num"></output></span><input ${locked ? 'disabled' : ''} type="range" min="${boardLimits[k][0]}" max="${boardLimits[k][1]}" aria-label="${title}" id="board-${k}" style="margin:6px 0 0"></label>`,
      )
      .join('') +
    `<p class="dim">${locked ? '주석 위치를 보존하려고 시점을 고정했습니다.' : '기판을 끌어 시점을 바꿀 수 있습니다. 주석을 달면 시점이 고정됩니다.'}</p><label class="row">행 번호<input class="grow" aria-label="행 번호" type="number" id="board-row" min="0" max="999999" step="1"></label><h3>경로 선택</h3><div class="stack" id="stepList">` +
    boardViews
      .map(
        (e, i) =>
          `<button data-jump="${i}" style="justify-content:flex-start">${glyph(['cpu', 'arrows-exchange', 'layout-grid', 'stack-3'][i], 20)}${e.label}</button>`,
      )
      .join('') +
    '</div><p class="dim">첨부 그림을 바탕으로 그린 설명용 모식도입니다. 부품 크기, 적층 수, 신호 경로는 실제 제품의 설계 사양이 아닙니다.</p>';
  showBoardControls();
  flagStep();
  const presets = [
    { yaw: 16, elevation: 53, spread: 0 },
    { yaw: 0, elevation: 90, spread: 0 },
    { yaw: -12, elevation: 43, spread: 88 },
  ];
  for (const b of p.querySelectorAll('[data-preset-view]'))
    b.onclick = () => {
      play(false);
      commit(
        () => Object.assign(doc.study, presets[+b.dataset.presetView]),
        b.textContent + ' 보기로 변경했습니다.',
        true,
      );
    };
  bindViewSliders(sliders.map(([k]) => k));
  $('board-row').onchange = (e) => {
    const v = e.target.valueAsNumber;
    if (!Number.isInteger(v) || v < 0 || v > 999999) {
      showBoardControls();
      return notify('행 번호는 0~999999 사이의 정수입니다.', true);
    }
    commit(() => {
      doc.study.row = v;
    }, '행 번호를 바꿨습니다.');
  };
  $('stepList').onclick = (e) => {
    const b = e.target.closest('[data-jump]');
    if (!b) return;
    play(false);
    seek(+b.dataset.jump * 24 + 11);
    notify(boardViews[+b.dataset.jump].message);
  };
}

function stepPanel(p) {
  if (doc.study.kind === 'package3d') return packagePanel(p);
  if (doc.study.kind === 'board3d') return boardPanel(p);
  if (doc.study.kind === 'server') {
    p.innerHTML =
      '<h3>서버 내부 탐색</h3><div class="stack" id="stepList">' +
      tl.events
        .map(
          (e, i) =>
            `<button data-jump="${i}" style="justify-content:flex-start;padding:8px"><svg width="45" height="32" viewBox="-4 -4 120 80">${emblem(e.part, colors[serverParts[e.part][2]])}</svg>${esc(e.label)}</button>`,
        )
        .join('') +
      '</div><p class="dim">그림에서 카드나 팬을 선택하면 해당 부품이 강조됩니다. 기판 확대도를 누르면 전체로 돌아갑니다.</p><h3>다른 도면에 사용</h3><button class="wide" id="arrangeServer">서버 부품 8종 배치하기</button><p class="dim">자유 배치 도면에서 각 부품을 옮기거나 추가할 수 있습니다. 이전 화면은 실행 취소로 복원합니다.</p><small>사진에서 확인되지 않는 모델명, 슬롯 번호, 용량은 표시하지 않았습니다.</small>';
    $('stepList').onclick = (e) => {
      const b = e.target.closest('[data-jump]');
      if (b) showServerPart(Number(b.dataset.jump));
    };
    $('arrangeServer').onclick = () => {
      $('template').value = '서버 부품 · 자유 배치';
      $('template').dispatchEvent(new Event('change'));
      $('partQ').value = '서버';
      $('partQ').dispatchEvent(new Event('input'));
    };
    flagStep();
    return;
  }
  if (doc.study.kind === 'rngd') {
    p.innerHTML =
      '<h3>RNGD · 구조 탐색</h3><div class="stack" id="stepList">' +
      tl.events
        .map(
          (e, i) =>
            '<button style="justify-content:flex-start" data-jump="' +
            i +
            '">' +
            glyph(e.icon, 22) +
            esc(e.label) +
            '</button>',
        )
        .join('') +
      '</div><p class="dim">그림의 PE를 누르면 내부가 보입니다. 확대도를 다시 누르면 전체로 돌아옵니다.</p><h3>PE 기호</h3>' +
      [
        ['matrix', 'Tensor Unit', '텐서 연산'],
        ['device-sd-card', 'SPM', '로컬 메모리'],
        ['cpu', 'CPU', '제어'],
        ['topology-star-3', 'PE Network', '내부 연결망'],
        ['arrows-exchange', 'Tensor DMA', '데이터 전송'],
      ]
        .map(
          ([k, en, ko]) =>
            '<div class="row spaced" style="color:#006e65">' +
            glyph(k, 23) +
            '<span class="grow">' +
            en +
            '</span><small>' +
            ko +
            '</small></div>',
        )
        .join('') +
      '<h3>원본 기준</h3><p class="dim">HBM3 한 경로는 6 Gbps × 1,024입니다. 두 경로의 합은 1.536 TB/s로, 원본은 1.5 TB/s로 표기합니다.</p><small>점의 이동은 연결을 보여 주는 예시이며 실제 전송 시간이나 라우팅 순서가 아닙니다.</small>';
    $('stepList').onclick = (e) => {
      const b = e.target.closest('[data-jump]');
      if (!b) return;
      play(false);
      seek(+b.dataset.jump * 24 + 11);
      notify(tl.events[+b.dataset.jump].message);
    };
    flagStep();
    return;
  }
  if (tl.math) return mathPanel(p);
  const { kind, input, right } = doc.study,
    mat = kind === 'matrix',
    seq = kind === 'sequence',
    quick = kind === 'quick',
    sort = kind === 'sort';
  const hint = quick
    ? '−99부터 99까지 정수 1~10개를 쉼표나 공백으로 구분하세요. 같은 값도 넣을 수 있습니다.'
    : kind === 'heap'
      ? '삽입 순서대로 정수 1~15개를 적으세요.'
      : mat
        ? '한 줄에 한 행씩 입력하세요. 최대 4×4, 정수 −99~99입니다.'
        : seq
          ? '참여자 순서대로 1부터 번호를 붙입니다. 한 줄에 메시지 하나를 적으세요.'
          : sort
            ? '정수 2~8개를 쉼표로 구분하세요.'
            : '숫자를 넣고, 꺼낼 자리에는 - 를 적으세요.';
  const field = (id, name, value, rows) =>
    '<label for="' +
    id +
    '">' +
    name +
    '</label><textarea spellcheck="false" id="' +
    id +
    '" rows="' +
    rows +
    '">' +
    esc(value.replaceAll(/; */g, '\n')) +
    '</textarea>';
  p.innerHTML =
    '<h3>' +
    esc(doc.title) +
    '</h3><p class="dim">' +
    hint +
    '</p><div class="stack">' +
    field('inputA', mat ? '행렬 A' : seq ? '참여자' : '입력', input, mat ? 3 : 2) +
    (mat || seq ? field('inputB', seq ? '메시지' : '행렬 B', right, seq ? 7 : 3) : '') +
    '<button class="primary" id="recalc">입력 적용</button></div>' +
    (quick
      ? '<div class="row spaced"><button id="quickMix" class="grow">섞기</button><button id="quickTies" class="grow">중복 예제</button></div>' +
        quickStation() +
        '<h3>칸 색상</h3><div class="grid" style="font-size:13px">' +
        [
          ['#b84914', '피벗'],
          ['#255ab8', '비교할 값'],
          ['#6948a3', '교환 상대'],
          ['#007568', '확정'],
        ]
          .map(
            ([c, t]) =>
              '<span class="row"><i style="background:' +
              c +
              ';width:12px;height:12px;border-radius:3px"></i>' +
              t +
              '</span>',
          )
          .join('') +
        '</div><p class="dim">[ ] 안은 0부터 시작하는 위치입니다. 같은 칸끼리는 교환 횟수에 넣지 않습니다.</p>'
      : '') +
    '<h3>단계 선택</h3><div class="stack" id="stepList" ' +
    (quick ? 'style="max-height:36vh;overflow:auto;gap:4px;padding:3px"' : '') +
    '>' +
    tl.events
      .map(
        (e, i) =>
          '<button data-jump="' +
          i +
          '" title="' +
          esc(e.message) +
          '">' +
          (i + 1) +
          '. ' +
          esc(e.label) +
          (mat && e.k >= 0
            ? ' · ' + (e.k + 1) + '항'
            : sort && e.i >= 0
              ? ' · ' + e.before[e.i] + ', ' + e.before[e.i + 1]
              : '') +
          '</button>',
      )
      .join('') +
    '</div>';
  if (quick) {
    bindQuickStation();
    $('quickTies').onclick = () => {
      $('inputA').value = '4, -2, 4, 1, 0, -2, 4';
      $('recalc').click();
    };
    $('quickMix').onclick = () => {
      const a = $('inputA')
        .value.trim()
        .split(/[,\s]+/);
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      $('inputA').value = a.join(', ');
      $('recalc').click();
    };
  }
  $('recalc').onclick = () => {
    const input = $('inputA').value,
      right = $('inputB')?.value ?? '';
    play(false);
    frame = 0;
    commit(
      () => {
        doc.study = { kind, input, right };
      },
      '입력값으로 단계를 다시 계산했습니다.',
      true,
    );
  };
  $('stepList').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    play(false);
    seek(+b.dataset.jump * 24 + 20);
  };
  flagStep();
}
function flagStep() {
  if (doc.study?.kind === 'quick' && $('stepList')) {
    const list = $('stepList'),
      next = list.children[Math.floor(frame / 24)];
    if (!next || next.classList.contains('active')) return;
    list.querySelector('.active')?.classList.remove('active');
    next.classList.add('active');
    const b = next.getBoundingClientRect(),
      p = list.getBoundingClientRect();
    if (b.top < p.top || b.bottom > p.bottom) list.scrollTop += b.top - p.top - list.clientHeight / 3;
    return;
  }
  if (doc.study && $('stepList'))
    for (const b of $('stepList').children)
      b.classList.toggle('active', Number(b.dataset.jump) === Math.floor(frame / 24));
}
function panel() {
  const p = $('panel');
  if (testing) return controlPanel(p);
  $('tabs').innerHTML = [
    ['rngd', 'server', 'board3d', 'package3d'].includes(doc.study?.kind)
      ? '구조'
      : doc.study
        ? '입력'
        : '부품',
    '아이콘',
    '레이어',
    '주석',
    '내 부품',
  ]
    .map((x, i) =>
      btn(
        'tab' + i,
        x +
          (i === 3 && doc.notes.some((n) => n.rev !== n.done)
            ? ' ' + doc.notes.filter((n) => n.rev !== n.done).length
            : ''),
        null,
        tab === i ? 'active' : '',
      ),
    )
    .join('');
  if (doc.study) {
    $('tabs').children[1].hidden = true;
    $('tabs').children[4].hidden = true;
    if (tab === 0 || tab === 1 || tab === 4) {
      stepPanel(p);
      return;
    }
  }
  if (tab === 0) {
    p.innerHTML =
      '<input id="partQ" class="wide" placeholder="부품 검색" aria-label="부품 검색"><div id="items"></div>';
    const search = () => {
      $('items').innerHTML =
        ['연산 및 메모리', '서비스 및 네트워크', '전원 및 신호', '서버 하드웨어']
          .map((g, j) => {
            const matching = Object.entries(parts).filter(
              ([k, v], i) =>
                (Object.hasOwn(serverParts, k) ? 3 : Math.floor(i / 9)) === j &&
                [k, ...v].join(' ').toLowerCase().includes($('partQ').value.toLowerCase()),
            );
            return !matching.length
              ? ''
              : `<h3>${g}</h3><div class="grid">` +
                  matching
                    .map(
                      ([k, [name, , color]]) =>
                        `<button class="tile" data-part="${k}" aria-label="${name} 추가"><svg viewBox="-9 -7 130 86">${emblem(k, colors[color])}</svg>${name}</button>`,
                    )
                    .join('') +
                  '</div>';
          })
          .join('') || '<p>검색 결과가 없습니다. 아이콘 탭에서도 찾아보세요.</p>';
    };
    $('partQ').oninput = search;
    search();
  }
  if (tab === 1) {
    p.innerHTML = `<input class="wide" id="q" type="search" placeholder="예: 서버, 회로, AWS" aria-label="아이콘 검색"><select class="wide spaced" id="category"><option value="">전체 ${names.length.toLocaleString()}개</option><option value="brand-">브랜드</option><option value="circuit-">전자회로</option><option value="device-">디바이스</option><option value="cloud">클라우드</option><option value="chart-">차트</option></select><h3 id="count"></h3><div class="grid iconGrid" id="result"></div><div class="row spaced">${btn('back', '이전')}${btn('more', '다음')}</div><details class="spaced"><summary>Tabler Icons 사용 조건</summary>${esc(license)}</details>`;
    const keywords = {
      서버: 'server',
      디스크: 'disc',
      칩: 'cpu',
      회로: 'circuit',
      반도체: 'cpu',
      클라우드: 'cloud',
      브랜드: 'brand',
      전원: 'power',
      그래프: 'chart',
      센서: 'antenna',
      보안: 'shield',
      인증: 'lock',
      네트워크: 'network',
      데이터: 'database',
      저항: 'resistor',
      콘덴서: 'capacitor',
      다이오드: 'diode',
      도커: 'docker',
      메모리: 'stack',
      전압: 'voltmeter',
      라우터: 'router',
      스위치: 'switch',
      깃허브: 'github',
      컴퓨터: 'device-desktop',
      신호: 'wave',
      전기: 'circuit',
      충전: 'battery',
    };
    let index = 0,
      filtered = [];
    const draw = () => {
      $('count').textContent = filtered.length
        ? `${index + 1} ~ ${Math.min(index + 48, filtered.length)} / ${filtered.length.toLocaleString()}`
        : '검색 결과가 없습니다.';
      $('result').innerHTML = filtered
        .slice(index, index + 48)
        .map(
          (k) =>
            `<button data-symbol="${k}" title="${k}" aria-label="${k}">${glyph(k, 25)}${k.replace(/^(brand|circuit|device)-/, '')}</button>`,
        )
        .join('');
      p.querySelector('[data-action=back]').disabled = !index;
      p.querySelector('[data-action=more]').disabled = index + 48 >= filtered.length;
    };
    const search = () => {
      const q = $('q').value.trim().toLowerCase();
      filtered = names.filter(
        (k) =>
          k.startsWith($('category').value) && k.includes(Object.hasOwn(keywords, q) ? keywords[q] : q),
      );
      if (!q && !$('category').value)
        filtered = [
          ...new Set([
            ...Object.values(parts).map((v) => v[1]),
            'brand-aws',
            'brand-docker',
            'brand-github',
            'brand-azure',
            'brand-python',
            'brand-openai',
            'circuit-resistor',
            'circuit-capacitor',
            ...filtered,
          ]),
        ];
      index = 0;
      draw();
    };
    $('q').oninput = $('category').onchange = search;
    search();
    for (const k of ['back', 'more'])
      p.querySelector(`[data-action=${k}]`).onclick = () => {
        index += k === 'more' ? 48 : -48;
        draw();
        p.scrollTop = 0;
      };
  }
  if (tab === 2) {
    p.innerHTML =
      `<button data-action="newLayer" class="wide">${glyph('plus')}레이어 추가</button><p class="dim" id="layersHint">위쪽이 앞에 보입니다. 추가할 레이어를 고르세요.</p>` +
      [...doc.layers]
        .reverse()
        .map(
          (l) =>
            `<div class="layer" data-layer="${l.id}"><div class="row">${btn('target', '이 레이어에 추가', l.id === destination() ? 'circle-dot' : 'plus', l.id === destination() ? 'active' : 'flat')}<input aria-label="레이어 이름" value="${esc(l.name)}"></div><div class="row spaced">${btn('show', l.show ? '숨기기' : '표시', l.show ? 'eye' : 'eye-off', 'flat')}${btn('lock', l.lock ? '잠금 해제' : '잠금', l.lock ? 'lock' : 'lock-open', 'flat')}${btn('up', '앞으로', 'arrow-up', 'flat')}${btn('down', '뒤로', 'arrow-down', 'flat')}${btn('drop', '빈 레이어 삭제', 'trash', 'flat')}</div></div>`,
        )
        .join('');
    p.querySelectorAll('.layer input').forEach(
      (el) =>
        (el.onchange = () =>
          commit(
            () =>
              (doc.layers.find((l) => l.id === el.closest('.layer').dataset.layer).name =
                el.value.trim() || '레이어'),
            '이름을 바꿨습니다.',
            true,
          )),
    );
  }
  if (tab === 3) reviewPanel(p);
  if (tab === 4) myPanel(p);
}
function editLayer(id, k) {
  const i = doc.layers.findIndex((l) => l.id === id),
    l = doc.layers[i];
  if (k === 'target') {
    if (l.lock || !l.show) return notify('표시와 잠금 상태를 확인하세요.', true);
    activeLayer = id;
    panel();
    return notify(`${l.name}에 새 부품을 추가합니다.`);
  }
  commit(
    () => {
      if (k === 'newLayer') {
        activeLayer = uid();
        doc.layers.push(layer(activeLayer, '레이어 ' + (doc.layers.length + 1)));
      }
      if (k === 'lock' || k === 'show') l[k] = !l[k];
      if (k === 'up' || k === 'down') {
        const j = i + (k === 'up' ? 1 : -1);
        if (!doc.layers[j]) throw Error('더 이동할 수 없습니다.');
        [doc.layers[i], doc.layers[j]] = [doc.layers[j], l];
      }
      if (k === 'drop') {
        if (
          doc.layers.length === 1 ||
          l.lock ||
          [...doc.nodes, ...doc.edges].some((n) => n.layer === id)
        )
          throw Error('잠기지 않은 빈 레이어만 삭제할 수 있습니다.');
        doc.layers.splice(i, 1);
      }
      selection = '';
    },
    '레이어를 변경했습니다.',
    true,
  );
}
let markup = null,
  gesture = null,
  photoRequest = null;
const toolNames = { straight: '직선', bezier: '베지어 곡선', picture: '사진' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function bounds() {
  const b = svg.viewBox.baseVal;
  return { x: b.x, y: b.y, w: b.width, h: b.height };
}
function newNote(x, y) {
  return {
    id: uid(),
    x,
    y,
    dx: x,
    dy: y,
    target: '',
    layer: '',
    frame,
    rev: 0,
    text: '',
    base: {},
    patch: {},
  };
}
function makePath(start, end, curve) {
  const [x, y] = start,
    [u, v] = end,
    dx = u - x,
    dy = v - y,
    b = bounds(),
    points = [start];
  if (curve) {
    const bend = clamp(Math.hypot(dx, dy) * 0.3, 40, 155);
    for (const t of [1 / 3, 2 / 3])
      points.push([
        round(clamp(x + dx * t, b.x + 7, b.x + b.w - 7)),
        round(clamp(y + dy * t + (t < 0.5 ? -bend : bend), b.y + 7, b.y + b.h - 7)),
      ]);
  }
  points.push(end);
  return { points, color: '#cd4d20', width: 4, arrow: true, dash: false };
}
function startMark(note) {
  play(false);
  mode = '';
  startId = '';
  tab = 3;
  showNotes = true;
  selection = '';
  markup = structuredClone(note);
  if (!inSpan(markup, frame)) frame = markup.frame;
  markup.mark ??= {};
  markup.keep = true;
  document.body.classList.add('placing');
  $('paper').classList.remove('pick');
  $('markPanel').hidden = false;
  for (const b of document.querySelectorAll(
    'header button,header select,.stagehead button:not(#fit):not(#plus):not(#minus)',
  )) {
    b.disabled = true;
    b.classList.remove('active');
  }
  paint();
  markForm();
  notify('도면에서 끌어 배치하세요. 숫자로도 위치를 바꿀 수 있습니다.');
}
function endMark() {
  play(false);
  markup = null;
  gesture = null;
  document.body.classList.remove('placing');
  $('markPanel').hidden = true;
  $('markPanel').replaceChildren();
  for (const b of document.querySelectorAll('header button,header select,.stagehead button'))
    b.disabled = false;
  refresh();
}
function liveMark() {
  svg.querySelector('#editing-mark')?.remove();
  if (!markup) return;
  svg.insertAdjacentHTML(
    'beforeend',
    `<g id="editing-mark">${drawMark(markup.mark, !markup.clean)}</g>`,
  );
  syncSpans();
  const applied = $('placed-' + markup.id);
  if (applied) applied.setAttribute('visibility', 'hidden');
  for (const el of $('markPanel').querySelectorAll('[data-point]')) {
    const [i, j] = el.dataset.point.split(',');
    el.value = markup.mark.path.points[i][j];
  }
  for (const el of $('markPanel').querySelectorAll('[data-box]'))
    el.value = markup.mark.photo[el.dataset.box];
}
function markForm() {
  const a = markup,
    { path: p, photo: q } = a.mark,
    host = $('markPanel');
  const box = (name, label) =>
    `<label>${label}<input type="number" step="any" data-box="${name}" aria-label="사진 ${label}"></label>`;
  const field = (i, j) =>
    `<input type="number" step="any" data-point="${i},${j}" aria-label="${i + 1}번 점 ${j ? 'Y' : 'X'}">`;
  const coords = p?.points
    .map(
      (v, i) =>
        `<span class="dim">${i === 0 ? '시작' : i === p.points.length - 1 ? '끝' : '제어 ' + i}</span>${field(i, 0)}${field(i, 1)}`,
    )
    .join('');
  host.innerHTML = `<div class="row"><strong class="grow">${markName(a.mark)}</strong></div><div id="markTime"></div><textarea id="markText" class="spaced" rows="2" maxlength="3000" aria-label="주석 내용" placeholder="주석 내용 (선택)">${esc(a.text)}</textarea>
 ${p ? `<h3>선과 제어점</h3><div class="row"><input type="color" id="pen" aria-label="선 색상" value="${p.color}"><label>굵기<input type="number" min="1" max="20" step="1" id="penW" value="${p.width}"></label><select id="pathType" aria-label="선 종류">${opt('2', '직선', String(p.points.length))}${opt('4', '베지어', String(p.points.length))}</select></div><div class="row spaced"><label><input type="checkbox" id="arrow" ${p.arrow ? 'checked' : ''}> 화살표</label><label><input type="checkbox" id="dash" ${p.dash ? 'checked' : ''}> 점선</label></div><div class="markCoords"><span></span><small>X</small><small>Y</small>${coords}</div>` : ''}
 ${q ? `<h3>사진 위치와 크기</h3><div class="row">${box('x', 'X')}${box('y', 'Y')}</div><div class="row">${box('w', '너비')}${box('h', '높이')}</div><div class="row spaced"><label><input id="keep" type="checkbox" ${a.keep ? 'checked' : ''}> 비율 고정</label><select id="fitImage" aria-label="사진 맞춤">${opt('meet', '전체 보기', q.fit)}${opt('slice', '채우기', q.fit)}</select></div><div class="row spaced"><select class="grow" id="alignImage" aria-label="사진 정렬">${['YMin', 'YMid', 'YMax'].map((y, j) => ['xMin', 'xMid', 'xMax'].map((x, i) => opt(x + y, ['왼쪽 위', '가운데 위', '오른쪽 위', '왼쪽', '중앙', '오른쪽', '왼쪽 아래', '가운데 아래', '오른쪽 아래'][3 * j + i], q.align)).join('')).join('')}</select><button id="ratioReset">원본 비율</button></div><label class="row spaced">불투명도 <input type="range" min="5" max="100" value="${Math.round(q.opacity * 100)}" id="alpha" class="grow"><span id="alphaValue">${Math.round(q.opacity * 100)}%</span></label>` : ''}
 <div class="row spaced"><button class="grow" id="choosePhoto">${q ? '사진 교체' : '사진 첨부'}</button>${p && q ? '<button id="noPhoto">사진 빼기</button>' : ''}${q && !p ? '<button id="addLine">선 추가</button>' : ''}</div>
 <p class="dim">${p ? '흰 점은 끝점, 노란 점은 곡선 제어점입니다. ' : ''}${q ? '사진을 끌어 옮기고 모서리로 크기를 조절하세요. ' : ''}배치는 도면 좌표 기준입니다.</p>
 <div class="markFooter stack"><button id="cleanView">${a.clean ? '조절점 표시' : '조절점 숨기기'}</button><div class="row"><button id="markCancel">취소</button><button class="primary grow" id="markSave">주석 저장</button></div></div>`;
  timeFields($('markTime'), a);
  $('markText').oninput = (e) => (a.text = e.target.value);
  $('markCancel').onclick = () => {
    endMark();
    notify('배치를 취소했습니다.');
  };
  $('markSave').onclick = saveMark;
  $('cleanView').onclick = () => {
    a.clean = !a.clean;
    $('cleanView').textContent = a.clean ? '조절점 표시' : '조절점 숨기기';
    liveMark();
  };
  $('choosePhoto').onclick = () => choosePhoto('replace');
  if (p) {
    $('pen').oninput = (e) => {
      p.color = e.target.value;
      liveMark();
    };
    $('penW').onchange = (e) => {
      p.width = clamp(Number(e.target.value), 1, 20);
      e.target.value = p.width;
      liveMark();
    };
    for (const key of ['arrow', 'dash'])
      $(key).onchange = (e) => {
        p[key] = e.target.checked;
        liveMark();
      };
    $('pathType').onchange = (e) => {
      p.points = makePath(p.points[0], p.points.at(-1), e.target.value === '4').points;
      markForm();
    };
    for (const el of host.querySelectorAll('[data-point]'))
      el.onchange = () => {
        const [i, j] = el.dataset.point.split(','),
          b = bounds();
        if (el.value !== '')
          p.points[i][j] = round(
            clamp(+el.value, j === '0' ? b.x : b.y, j === '0' ? b.x + b.w : b.y + b.h),
          );
        liveMark();
      };
  }
  if (q) {
    $('keep').onchange = (e) => (a.keep = e.target.checked);
    $('fitImage').onchange = (e) => {
      q.fit = e.target.value;
      liveMark();
    };
    $('alignImage').onchange = (e) => {
      q.align = e.target.value;
      liveMark();
    };
    $('alpha').oninput = (e) => {
      q.opacity = +e.target.value / 100;
      $('alphaValue').textContent = e.target.value + '%';
      liveMark();
    };
    $('ratioReset').onclick = () => {
      q.h = q.w / q.ratio;
      containBox(q, true);
      a.keep = true;
      markForm();
    };
    if (p)
      $('noPhoto').onclick = () => {
        delete a.mark.photo;
        markForm();
      };
    else
      $('addLine').onclick = () => {
        const b = bounds(),
          x = q.x + q.w / 2,
          y = q.y + q.h / 2;
        a.mark.path = makePath([x, y], [x + (x > b.x + b.w / 2 ? -128 : 128), y], false);
        markForm();
      };
    for (const el of host.querySelectorAll('[data-box]'))
      el.onchange = () => {
        if (el.value !== '') {
          const k = el.dataset.box,
            ratio = q.w / q.h;
          q[k] = +el.value;
          if (k === 'w' || k === 'h') {
            q[k] = Math.max(8, q[k]);
            if (a.keep) {
              if (k === 'w') q.h = q.w / ratio;
              else q.w = q.h * ratio;
            }
          }
          containBox(q, a.keep);
        }
        liveMark();
      };
  }
  liveMark();
}
function containBox(q, keep) {
  const b = bounds();
  if (keep) {
    const scale = Math.min(1, b.w / q.w, b.h / q.h);
    q.w *= scale;
    q.h *= scale;
  }
  q.w = round(clamp(q.w, 8, b.w));
  q.h = round(clamp(q.h, 8, b.h));
  q.x = round(clamp(q.x, b.x, b.x + b.w - q.w));
  q.y = round(clamp(q.y, b.y, b.y + b.h - q.h));
}
function choosePhoto(source) {
  photoRequest = source;
  $('photoFile').value = '';
  $('photoFile').click();
}
$('photoFile').onchange = async (e) => {
  const file = e.target.files[0],
    request = photoRequest,
    owner = markup;
  if (!file) return;
  let bitmap;
  try {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024)
      throw Error('PNG, JPEG, WebP 사진을 20MB 이하로 선택하세요.');
    notify('사진을 준비하고 있습니다.');
    bitmap = await createImageBitmap(file);
    const ratio = bitmap.width / bitmap.height;
    if (ratio < 0.03 || ratio > 32) throw Error('가로세로 비율이 너무 큽니다. 사진을 잘라 주세요.');
    const canvas = document.createElement('canvas'),
      scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let src = canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.92);
    if (src.length > 4500000) src = canvas.toDataURL('image/webp', 0.85);
    if (src.length > 5500000) throw Error('사진을 더 작은 해상도로 저장해 주세요.');
    const b = bounds(),
      base = request === 'replace' ? markup : request === 'attach' ? draft : null,
      old = base?.mark?.photo,
      w = Math.min(260, 180 * ratio),
      h = w / ratio,
      cx = base?.x ?? b.x + b.w / 2,
      cy = base?.y ?? b.y + b.h / 2;
    const photo = {
      x: cx - w / 2,
      y: cy - h / 2,
      w,
      h,
      opacity: 1,
      align: 'xMidYMid',
      fit: 'meet',
      ...old,
      src,
      ratio,
    };
    containBox(photo, true);
    if (request === 'replace') {
      if (!markup || markup !== owner) return;
      markup.mark.photo = photo;
      markup.clean = false;
      markForm();
    } else {
      const a = base ?? newNote(cx, cy);
      if (request === 'attach') {
        a.anchor = true;
        a.text = $('comment').value.trim();
        readPatch(a);
        $('dialog').close();
      }
      a.mark = { ...a.mark, photo };
      startMark(a);
    }
    notify('사진을 끌어 위치를 정한 다음 주석 저장을 누르세요.');
  } catch (error) {
    notify(error.message, true);
    if ($('dialog').open) $('noteInfo').textContent = error.message;
  } finally {
    bitmap?.close();
  }
};
function readPatch(a) {
  const n = item(a.target);
  if (!n) return;
  const patch = {};
  if ($('newLabel').value.trim()) patch[n.from ? 'label' : 'name'] = $('newLabel').value.trim();
  if ($('newColor').value) patch.color = $('newColor').value;
  if ($('newStep')?.value) patch.step = Number($('newStep').value);
  if ($('newDetail')?.value) patch[n.bits ? 'bits' : 'detail'] = $('newDetail').value;
  a.patch = patch;
  a.base = Object.fromEntries(Object.keys(patch).map((k) => [k, n[k]]));
}
function saveMark() {
  const a = structuredClone(markup);
  delete a.keep;
  delete a.clean;
  const { photo: q, path: p } = a.mark;
  if (!a.target && !a.anchor) {
    const [x, y] = p ? p.points[0] : [q.x, q.y];
    a.x = a.dx = x;
    a.y = a.dy = y;
  }
  const old = doc.notes.find((n) => n.id === a.id);
  if (!inSpan(a, frame)) frame = a.frame;
  a.text = a.text.trim() || markName(a.mark);
  if (
    old &&
    sameSpan(old, a) &&
    old.text === a.text &&
    JSON.stringify(old.mark) === JSON.stringify(a.mark)
  ) {
    endMark();
    return notify('주석에 변경이 없습니다.');
  }
  a.rev++;
  a.reply = '';
  try {
    validateMark(a.mark);
  } catch (e) {
    return notify(e.message, true);
  }
  endMark();
  commit(
    () => {
      if (old) doc.notes[doc.notes.indexOf(old)] = a;
      else doc.notes.push(a);
    },
    '주석으로 저장했습니다. 도면과 SVG에도 넣으려면 해당 주석의 도면에 적용을 누르세요.',
    true,
  );
  $('panel').querySelector(`[data-note="${a.id}"]`)?.scrollIntoView({ block: 'nearest' });
}
function markStart(e, p) {
  const b = bounds(),
    a = [round(p.x), round(p.y)];
  if (markup) {
    play(false);
    const h = e.target.closest('[data-handle]')?.dataset.handle;
    if (!h) return;
    gesture = { h, a, initial: structuredClone(markup.mark) };
  } else {
    gesture = { h: 'draw', a, curve: mode === 'bezier' };
  }
  $('paper').setPointerCapture(e.pointerId);
  e.preventDefault();
}
function markMove(e) {
  const { h, a, initial, curve } = gesture,
    b = bounds(),
    pt = point(e),
    x = round(clamp(pt.x, b.x, b.x + b.w)),
    y = round(clamp(pt.y, b.y, b.y + b.h)),
    dx = x - a[0],
    dy = y - a[1];
  if (h === 'draw') {
    gesture.stroke = makePath(a, [x, y], curve);
    svg.querySelector('#rubber')?.remove();
    svg.insertAdjacentHTML(
      'beforeend',
      `<g id="rubber">${drawMark({ path: gesture.stroke }, true)}</g>`,
    );
    return;
  }
  const q = markup.mark.photo,
    old = initial.photo,
    p = markup.mark.path;
  if (h === 'photo') {
    q.x = old.x + dx;
    q.y = old.y + dy;
    containBox(q, false);
  } else if (h[0] === 'r') {
    const i = Number(h[1]),
      right = i % 2,
      bottom = i > 1,
      ox = old.x + (right ? 0 : old.w),
      oy = old.y + (bottom ? 0 : old.h),
      maxW = right ? b.x + b.w - ox : ox - b.x,
      maxH = bottom ? b.y + b.h - oy : oy - b.y;
    let w = clamp((right ? 1 : -1) * (x - ox), 8, maxW),
      height = clamp((bottom ? 1 : -1) * (y - oy), 8, maxH);
    if (markup.keep) {
      const ratio = old.w / old.h;
      w = clamp(Math.max(w, height * ratio), Math.max(8, 8 * ratio), Math.min(maxW, maxH * ratio));
      height = w / ratio;
    }
    Object.assign(q, {
      x: round(ox - (right ? 0 : w)),
      y: round(oy - (bottom ? 0 : height)),
      w: round(w),
      h: round(height),
    });
  } else if (h === 'path') {
    const xs = initial.path.points.map((v) => v[0]),
      ys = initial.path.points.map((v) => v[1]),
      tx = clamp(dx, b.x - Math.min(...xs), b.x + b.w - Math.max(...xs)),
      ty = clamp(dy, b.y - Math.min(...ys), b.y + b.h - Math.max(...ys));
    p.points = initial.path.points.map(([u, v]) => [round(u + tx), round(v + ty)]);
  } else p.points[Number(h[1])] = [x, y];
  liveMark();
}
function markFinish(e) {
  const g = gesture;
  if (!g) return;
  const b = bounds();
  if (e.type === 'pointercancel') {
    gesture = null;
    svg.querySelector('#rubber')?.remove();
    if (markup) {
      markup.mark = g.initial;
      liveMark();
    }
    return;
  }
  markMove(e);
  gesture = null;
  if (g.h !== 'draw') return;
  const [x, y] = g.a,
    [u, v] = g.stroke.points.at(-1);
  if (Math.hypot(u - x, v - y) < 8)
    g.stroke = makePath([x, y], [x + (x > b.x + b.w / 2 ? -180 : 180), y], g.curve);
  startMark({ ...newNote(x, y), mark: { path: g.stroke } });
}
function applyMark(a) {
  if (!a?.mark) return;
  commit(
    () => {
      if (a.target && (!item(a.target) || locked(item(a.target))))
        throw Error('주석 대상의 잠금 또는 삭제 상태를 확인하세요.');
      doc.artwork ??= [];
      const i = doc.artwork.findIndex((v) => v.id === a.id),
        entry = { id: a.id, ...spanData(a), mark: structuredClone(a.mark) };
      if (i < 0) doc.artwork.push(entry);
      else doc.artwork[i] = entry;
      if (!Object.keys(a.patch).length) {
        a.done = a.rev;
        a.doneText = a.text;
      }
      a.placed = a.rev;
      a.reply = '도면에 배치했습니다.';
    },
    `도면에 적용했습니다. 표시 구간: ${spanLabel(a)}.`,
    true,
  );
}
function unplace(id) {
  commit(
    () => {
      doc.artwork = doc.artwork.filter((x) => x.id !== id);
      const a = doc.notes.find((x) => x.id === id);
      if (a) {
        delete a.placed;
        delete a.done;
        a.reply = '도면에서 뺐습니다.';
      }
    },
    '도면에서 배치를 제거했습니다.',
    true,
  );
}
function markButtons(a) {
  if (!a.mark) return '';
  const placed = doc.artwork?.some((x) => x.id === a.id);
  return `<small>${markName(a.mark)}${placed ? (a.placed === a.rev ? ' · 도면에 배치됨' : ' · 이전 배치 유지 중') : ' · 주석 전용'}</small>${a.mark.photo ? `<img alt="첨부한 사진" src="${a.mark.photo.src}">` : ''}<div class="row spaced wrap">${a.placed !== a.rev ? btn('placeMark', '도면에 적용', null, 'primary') : ''}${placed ? btn('unplace', '도면에서 빼기') : ''}</div>`;
}
function detachedMarks() {
  return (doc.artwork ?? [])
    .filter((x) => !doc.notes.some((a) => a.id === x.id))
    .map(
      (a) =>
        `<div class="note" data-note="${a.id}"><small>${markName(a.mark)} · ${spanLabel(a)} · 도면에 배치됨</small>${a.mark.photo ? `<img alt="배치한 사진" src="${a.mark.photo.src}">` : ''}<div class="row spaced">${btn('recover', '주석으로 열기')}${btn('unplace', '도면에서 빼기')}</div></div>`,
    )
    .join('');
}
$('attachPhoto').onclick = () => choosePhoto('attach');
$('picture').onclick = () => {
  play(false);
  setMode('');
  choosePhoto('new');
};
for (const k of ['straight', 'bezier']) $(k).onclick = () => setMode(mode === k ? '' : k);

let draft;
function annotate(x, y, target, existing) {
  play(false);
  const n = item(target);
  draft = existing
    ? structuredClone(existing)
    : {
        id: uid(),
        x,
        y,
        dx: x - (n?.x ?? 0),
        dy: y - (n?.y ?? 0),
        target,
        layer: n?.layer ?? '',
        patch: {},
        base: {},
        frame,
        rev: 0,
        text: '',
      };
  $('comment').value = draft.text;
  $('noteInfo').textContent = `${n?.name || n?.label || '도면'} · (${Math.round(x)}, ${Math.round(y)})`;
  $('patch').innerHTML = n
    ? `<label>바로 적용할 수정안 (선택)</label><div class="stack"><input aria-label="변경할 이름" id="newLabel" placeholder="새 이름" value="${esc(draft.patch?.name ?? draft.patch?.label ?? '')}"><select id="newColor" aria-label="변경할 색상"><option value="">색상 유지</option>${colorSelect(
        '',
        draft.patch?.color,
      )
        .split('>')
        .slice(1, -1)
        .join('>')
        .replace(
          /<\/select$/,
          '',
        )}</select>${n.from ? `<input id="newStep" type="number" min="1" max="200" aria-label="변경할 단계" placeholder="전송 단계" value="${draft.patch?.step ?? ''}">` : `<input id="newDetail" aria-label="변경할 설명" placeholder="${n.bits ? '새 파형' : '새 설명'}" value="${esc(draft.patch?.detail ?? draft.patch?.bits ?? '')}">`}</div>`
    : '';
  $('dialog').showModal();
  timeFields($('pointTime'), draft);
  $('comment').focus();
}
$('noteForm').onsubmit = (e) => {
  e.preventDefault();
  const a = draft,
    previous = JSON.stringify(a.patch);
  if (!$('comment').value.trim()) return $('comment').focus();
  readPatch(a);
  const comment = $('comment').value.trim();
  if (
    sameSpan(
      doc.notes.find((n) => n.id === a.id),
      a,
    ) &&
    a.text === comment &&
    JSON.stringify(a.patch) === previous
  ) {
    $('dialog').close();
    return notify('주석에 변경이 없습니다.');
  }
  if (!inSpan(a, frame)) frame = a.frame;
  a.text = comment;
  a.rev++;
  a.reply = '';
  tab = 3;
  showNotes = true;
  setMode('');
  if (
    commit(
      () => {
        const i = doc.notes.findIndex((x) => x.id === a.id);
        if (i < 0) doc.notes.push(a);
        else doc.notes[i] = a;
      },
      '주석을 기록했습니다. HTML 저장으로 보관하세요.',
      true,
    )
  )
    $('dialog').close();
};
function reviewPanel(p) {
  const pending = doc.notes.filter((a) => a.done !== a.rev);
  p.innerHTML =
    `<div class="row"><strong class="grow">미반영 ${pending.length}건</strong>${btn('pins', showNotes ? '핀 숨기기' : '핀 표시', showNotes ? 'eye' : 'eye-off', 'flat')}</div><div class="stack spaced"><button class="primary" data-action="apply">피드백 적용</button><button data-action="export">변경분 JSON 저장</button><button data-action="import">수정본 JSON 열기</button></div><p class="dim">막대 양끝을 끌면 길이가 바뀝니다. 오른쪽 숫자를 누르면 구간을 편집할 수 있습니다. 선과 사진은 도면에 적용해야 SVG에 들어갑니다. HTML과 JSON에는 첨부 사진이 포함됩니다.</p>` +
    doc.notes
      .map(
        (a, i) =>
          `<div class="note" data-note="${a.id}"><div class="row wrap">${btn('goto', `#${i + 1} · ${spanLabel(a)}`)}<span class="badge">${a.done === a.rev ? '반영됨' : Object.keys(a.patch).length ? '수정안' : '검토 대기'}</span></div><p>${esc(a.text)}</p>${markButtons(a)}${Object.keys(a.patch).length ? `<small>수정안: ${esc(Object.values(a.patch).join(' · '))}</small>` : ''}${a.reply ? `<p><strong>답변</strong> ${esc(a.reply)}</p>` : ''}<div class="row spaced"><button type="button" data-action="edit" aria-label="주석 편집">${glyph('pencil', 15)}편집</button><button type="button" data-action="removeNote" aria-label="주석 삭제" style="color:#a52e24">${glyph('trash', 15)}삭제</button></div></div>`,
      )
      .join('') +
    detachedMarks();
  syncSpans();
}
function applyNotes() {
  const pending = doc.notes.filter((a) => a.done !== a.rev && Object.keys(a.patch).length);
  if (!pending.length)
    return notify('지정한 수정안이 없습니다. 글로 쓴 의견은 변경분 JSON으로 전달하세요.');
  const edits = new Map();
  commit(
    () => {
      for (const a of pending) {
        const n = item(a.target);
        if (!n || locked(n)) throw Error('대상이 사라졌거나 잠겨 있습니다.');
        for (const [k, v] of Object.entries(a.patch)) {
          const tag = n.id + ':' + k;
          if ((edits.has(tag) && edits.get(tag) !== v) || (n[k] !== a.base[k] && n[k] !== v))
            throw Error('수정안 충돌: 주석의 값과 현재 값을 확인하세요.');
          edits.set(tag, v);
        }
      }
      for (const a of pending) {
        Object.assign(item(a.target), a.patch);
        if (!a.mark || a.placed === a.rev) {
          a.done = a.rev;
          a.doneText = a.text;
        } else {
          a.patch = {};
          a.base = {};
        }
        a.reply = '지정한 값으로 변경했습니다.';
      }
    },
    `${pending.length}건의 수정안을 적용했습니다.`,
    true,
  );
}
function reviewPacket() {
  const changes = doc.notes
    .filter((n) => n.done !== n.rev)
    .map((n) => ({
      id: n.id,
      rev: n.rev,
      frame: n.frame,
      endFrame: n.endFrame ?? null,
      delta: n.doneText && n.text.startsWith(n.doneText) ? n.text.slice(n.doneText.length) : n.text,
    }));
  return { format: 'signal-review/1', changes, project: doc };
}
function reviewAction(k, id) {
  const a = doc.notes.find((v) => v.id === id);
  if (k === 'placeMark') return applyMark(a);
  if (k === 'unplace') return unplace(id);
  if (k === 'recover') {
    const m = doc.artwork.find((x) => x.id === id);
    frame = m.frame ?? frame;
    return startMark({ ...newNote(0, 0), ...spanData(m), id, mark: m.mark });
  }
  if (k === 'edit' && a?.mark) {
    frame = a.frame;
    return startMark(a);
  }
  if (k === 'removeNote' && a) {
    const index = doc.notes.indexOf(a);
    const message =
      a.done === a.rev || a.placed
        ? '주석을 삭제했습니다. 도면에 반영한 수정은 유지됩니다.'
        : '주석과 핀을 삭제했습니다. 실행 취소로 복원할 수 있습니다.';
    return commit(() => doc.notes.splice(index, 1), message, true);
  }
  if (k === 'pins') {
    showNotes = !showNotes;
    panel();
    paint();
  }
  if (k === 'apply') applyNotes();
  if (k === 'goto' || k === 'edit') {
    play(false);
    selection = k === 'goto' ? '' : a.target;
    tab = 3;
    frame = a.frame;
    refresh();
    $('panel').querySelector(`[data-note="${id}"]`)?.scrollIntoView({ block: 'nearest' });
    if (k === 'edit') annotate(a.x, a.y, a.target, a);
    else notify(a.text);
  }
  if (k === 'export') {
    const packet = reviewPacket();
    if (!packet.changes.length) return notify('새로 작성하거나 수정한 주석이 없습니다.');
    download('.review.json', JSON.stringify(packet, null, 2), 'application/json');
  }
  if (k === 'import') $('import').click();
}
$('import').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const obj = JSON.parse(await file.text());
    if (obj.format !== 'signal-reply/1' || JSON.stringify(obj.base) !== JSON.stringify(doc))
      throw Error('기준 도면이 다릅니다. 현재 변경분을 다시 저장해 주세요.');
    commit(
      () => {
        for (const change of obj.changes) {
          const n = item(change.target),
            a = doc.notes.find((x) => x.id === change.id);
          if (!a || a.rev !== change.rev || a.done === a.rev || !n || locked(n) || !change.reply)
            throw Error('주석 버전, 답변 또는 잠금을 확인하세요.');
          const allowed = n.from
            ? ['label', 'step', 'color', 'dashed']
            : ['name', 'detail', 'color', 'x', 'y', 'bits'];
          for (const [k, v] of Object.entries(change.patch)) {
            if (!allowed.includes(k) || typeof v !== typeof n[k])
              throw Error('허용되지 않은 속성입니다.');
            n[k] = v;
          }
          a.done = a.rev;
          a.doneText = a.text;
          a.reply = String(change.reply);
        }
      },
      '검토한 변경을 반영했습니다.',
      true,
    );
  } catch (err) {
    notify(err.message, true);
  } finally {
    e.target.value = '';
  }
};
function point(e) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
}
$('paper').onpointerdown = (e) => {
  if (e.button !== 0) return;
  const id = e.target.closest('[data-item]')?.dataset.item || '',
    pin = e.target.closest('[data-pin]')?.dataset.pin,
    n = item(id),
    p = point(e);
  if (markup || mode === 'straight' || mode === 'bezier') return markStart(e, p);
  if (testing) return startAct(e, n, p);
  if (pin) return reviewAction('goto', pin);
  if (mode === 'annotate') return annotate(p.x, p.y, id);
  if (doc.study?.kind === 'quick') return explainQuick(e.target.closest('[data-quick-cell]'));
  if (isProjected()) {
    if (boardLocked()) return notify('주석의 위치를 유지하려고 시점을 고정했습니다.');
    play(false);
    boardDrag = { x: e.clientX, y: e.clientY, study: { ...doc.study } };
    $('paper').setPointerCapture(e.pointerId);
    e.preventDefault();
    return;
  }
  if (doc.study?.kind === 'server') {
    const target = e.target.closest('[data-view]');
    if (target) showServerPart(Number(target.dataset.view));
    return;
  }
  if (doc.study?.kind === 'rngd' && doc.layers.some((l) => l.id === 'diagram' && l.show)) {
    const inZoom = Math.floor(frame / 24) === 3;
    if (p.y < 165 || p.y > (inZoom ? 840 : 730) || p.x < 46 || p.x > 1396) return;
    const index = inZoom ? 0 : p.x < 350 ? 1 : p.x >= 1190 ? 4 : p.y >= 348 && p.y <= 560 ? 2 : 3;
    play(false);
    seek(index * 24 + 11);
    notify(tl.events[index].message);
    return;
  }
  if (tl.math) return probeMath(p);
  if (doc.study) return;
  if (mode === 'connect') {
    if (!n || n.from || n.bits) return notify('일반 블록을 선택하세요.', true);
    if (!startId) {
      startId = id;
      selection = id;
      paint();
      inspect();
      return notify(`${n.name}에서 연결할 도착 블록을 선택하세요.`);
    }
    if (startId === id) return notify('다른 도착 블록을 선택하세요.', true);
    const l = doc.layers.find((l) => l.id === 'flow' && l.show && !l.lock)?.id ?? destination();
    if (!l) return notify('레이어 잠금을 풀어 주세요.', true);
    const link = {
      id: uid(),
      from: startId,
      to: id,
      step: Math.max(0, ...doc.edges.map((e) => e.step)) + 1,
      label: '',
      layer: l,
      color: 'teal',
    };
    selection = link.id;
    setMode('');
    commit(() => doc.edges.push(link), '연결했습니다. 아래에서 이름과 순서를 바꿀 수 있습니다.');
    return;
  }
  selection = id;
  paint();
  inspect();
  if (n && !n.from && !locked(n)) {
    const v = svg.viewBox.baseVal;
    drag = { p, n, x: n.x, y: n.y, view: [v.x, v.y, v.width, v.height], before: structuredClone(doc) };
    $('paper').setPointerCapture(e.pointerId);
  }
};
$('paper').onpointermove = (e) => {
  if (acting) return moveAct(e);
  if (boardDrag) {
    const { x, y, study } = boardDrag;
    const yaw = clamp(study.yaw + Math.round((e.clientX - x) * 0.14), ...projectionLimits().yaw),
      elevation = clamp(
        study.elevation + Math.round((y - e.clientY) * 0.2),
        ...projectionLimits().elevation,
      );
    if (yaw !== doc.study.yaw || elevation !== doc.study.elevation) previewBoard({ yaw, elevation });
    return;
  }
  if (gesture) return markMove(e);
  if (!drag) return;
  const p = point(e),
    { n, x, y, view } = drag;
  n.x = n.bits ? x : Math.round((x + p.x - drag.p.x) / 10) * 10;
  n.y = Math.round((y + p.y - drag.p.y) / 10) * 10;
  if (doc.nodes.some((m) => m !== n && m.x === n.x && m.y === n.y)) return;
  paint(view);
};
function finishDrag(e) {
  if (acting) {
    if (e.pointerId === acting.id) {
      if (e.type === 'pointercancel') changeControl(acting.n, acting.v);
      acting = null;
    }
    return;
  }
  if (boardDrag) {
    const { study } = boardDrag;
    boardDrag = null;
    if (e.type === 'pointercancel') previewBoard(study);
    else saveBoard(study);
    return;
  }
  if (gesture) return markFinish(e);
  if (!drag) return;
  const { before, n, x, y } = drag;
  drag = null;
  if (n.x === x && n.y === y) return;
  const overlap = doc.nodes.some(
    (m) =>
      m !== n &&
      layerOf(m).show &&
      Math.abs(m.x - n.x) < size(m)[0] + size(n)[0] + 5 &&
      Math.abs(m.y - n.y) < size(m)[1] + size(n)[1] + 5,
  );
  if (overlap || e.type === 'pointercancel') {
    doc = before;
    notify('이동을 취소했습니다. 블록 사이에 간격을 두세요.', true);
  } else {
    undo.push(before);
    redo.length = 0;
    markDirty();
    notify(`${n.name} 이동 · ${n.x}, ${n.y}`);
  }
  paint();
  inspect();
}
$('paper').onpointerup = $('paper').onpointercancel = finishDrag;
$('tabs').onclick = (e) => {
  const k = e.target.closest('button')?.dataset.action;
  if (k) {
    tab = Number(k.at(-1));
    panel();
  }
};
$('panel').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { part, symbol, action } = b.dataset;
  if (part || symbol) return add(part, symbol);
  if (tab === 4) return shelfAction(action, b.closest('[data-key]')?.dataset.key);
  if (tab === 2) editLayer(b.closest('[data-layer]')?.dataset.layer, action);
  if (tab === 3) reviewAction(action, b.closest('[data-note]')?.dataset.note);
};
const savedDrawing = $('savedDrawing');
if (savedDrawing?.textContent.trim()) {
  const drawing = JSON.parse(savedDrawing.textContent);
  validate(drawing, icons);
  examples['기존 도면 · ' + drawing.title] = drawing;
}
$('template').innerHTML =
  opt('', '편집 중', '') +
  Object.keys(examples)
    .map((k) => opt(k, k))
    .join('');
$('template').firstElementChild.disabled = true;
$('template').onchange = (e) => {
  const d = examples[e.target.value];
  if (!d) return;
  testing = d.nodes.some((n) => n.control);
  acting = null;
  readings.clear();
  setMode('');
  selection = '';
  frame = 0;
  zoom = 1;
  tab = 0;
  commit(
    () => (doc = structuredClone(d)),
    '예제를 열었습니다. 실행 취소로 이전 도면을 복원할 수 있습니다.',
    true,
  );
  play(
    !['rngd', 'server', 'board3d', 'package3d', 'quick'].includes(d.study?.kind) &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  if (testing) {
    play(false);
    notify('버튼을 누르거나 손잡이를 끌어 보세요.');
  }
  if (d.study?.kind === 'quick') notify('재생을 누르거나 다음 분할로 이동해 피벗의 위치를 확인하세요.');
  if (['rngd', 'server', 'board3d', 'package3d'].includes(d.study?.kind))
    notify(
      isProjected()
        ? doc.study?.kind === 'package3d'
          ? '도면을 끌어 회전하거나 재생을 눌러 조립 과정을 보세요.'
          : '기판을 끌어 시점을 바꾸거나 재생을 눌러 경로를 확인하세요.'
        : '구조를 선택해 경로를 보거나 재생을 누르세요.',
    );
};
$('logo').innerHTML = glyph('route-2', 26);
$('logo').style.cssText = 'color:#00796f;display:flex';
document.querySelectorAll('[data-icon]').forEach((b) => {
  if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', glyph(b.dataset.icon));
  if (b.title) b.ariaLabel = b.title;
});
$('undo').onclick = () => historyMove(undo, redo);
$('redo').onclick = () => historyMove(redo, undo);
$('cancel').onclick = () => $('dialog').close();
$('dialog').onclose = () => {
  if (mode) setMode('');
};
for (const id of ['connect', 'annotate']) $(id).onclick = () => setMode(mode === id ? '' : id);
$('save').onclick = () => saveHTML(false);
$('svg').onclick = () =>
  download(
    tl.math ? '.plot.svg' : doc.study ? '.step-' + (1 + Math.floor(frame / 24)) + '.svg' : '.svg',
    render(doc, icons, license, false, null, manualCell ?? frame, frame, testing ? readings : null),
    'image/svg+xml',
  );
$('motion').onclick = () =>
  download(
    '.motion.svg',
    render(doc, icons, license, true, null, null, null, testing ? readings : null),
    'image/svg+xml',
  );
$('play').onclick = () => play(!playing);
$('frame').oninput = (e) => {
  play(false);
  seek(Number(e.target.value));
};
$('prev').onclick = () => {
  play(false);
  seek(frame - 1);
};
$('next').onclick = () => {
  play(false);
  seek(frame + 1);
};
$('minus').onclick = () => {
  zoom = Math.max(0.4, zoom - 0.2);
  fit();
};
$('plus').onclick = () => {
  zoom = Math.min(4, zoom + 0.2);
  fit();
};
$('fit').onclick = () => {
  zoom = 1;
  fit();
};
$('present').onclick = () => {
  document.body.classList.toggle('present');
  selection = '';
  setMode('');
  zoom = 1;
  paint();
  inspect();
};
window.onkeydown = (e) => {
  if ($('controlConfig').open) return;
  if (e.key === 'Escape' && !$('readoutCard').hidden) {
    e.preventDefault();
    return closeCard();
  }
  if (testing) {
    if (keyControl(e)) return;
    if (e.key === 'Escape' && !document.body.classList.contains('present')) return switchTesting(false);
    if (e.key !== 'Escape') return;
  }
  if (markup) {
    if (e.key === 'Escape') {
      e.preventDefault();
      $('markCancel').click();
    }
    return;
  }
  if ($('dialog').open || e.target.matches('input,textarea,select')) return;
  if (e.key === 'Escape') {
    if (document.body.classList.contains('present')) $('present').click();
    else {
      setMode('');
      selection = '';
      inspect();
      paint();
    }
  }
  if (e.code === 'Space' && !e.target.matches('button')) {
    e.preventDefault();
    play(!playing);
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    play(false);
    seek(frame + (e.key === 'ArrowRight' ? 1 : -1));
  }
  if (e.key === 'Delete' && item(selection) && !e.target.closest('.note')) remove(item(selection));
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    $(e.shiftKey ? 'redo' : 'undo').click();
  }
};
window.onbeforeunload = (e) => {
  if (dirty || markup) {
    e.preventDefault();
    e.returnValue = true;
  }
};
setupControls();
validate(doc, icons);
refresh();
if (testing) {
  play(false);
  notify('조작할 부품을 누르거나 손잡이를 끌어 보세요. 편집에서 동작을 바꿀 수 있습니다.');
}
if (['rngd', 'server', 'board3d', 'package3d'].includes(doc.study?.kind)) {
  play(false);
  notify(
    isProjected()
      ? doc.study?.kind === 'package3d'
        ? '도면을 끌어 회전하거나 재생을 눌러 조립 과정을 보세요.'
        : '기판을 끌어 시점을 바꾸거나 재생을 눌러 경로를 확인하세요.'
      : '구조를 선택해 경로를 보거나 재생을 누르세요.',
  );
} else if (doc.study?.kind === 'quick') {
  play(false);
  notify('재생을 누르거나 다음 분할로 이동해 피벗의 위치를 확인하세요.');
} else if (doc.study) notify('입력값을 바꾸거나 단계 목록에서 보고 싶은 순서를 선택하세요.');
$('project').sheetResize?.disconnect();
$('project').sheetResize = new ResizeObserver(fit);
$('project').sheetResize.observe($('workspace'));
$('project').sheetTick = tick;
requestAnimationFrame(tick);
