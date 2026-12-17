import { memo, useState, useLayoutEffect, useMemo, useRef, useReducer, version } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

const Header = memo(function Header({ actions, example, saved, placing }) {
  return (
    <header>
      <strong className="logo">
        <span
          id="logo"
          style={{ color: '#00796f', display: 'flex' }}
          dangerouslySetInnerHTML={{ __html: actions.glyph('route-2', 26) }}
        />
        Signal Sheet
      </strong>
      <select
        id="template"
        aria-label="예제 선택"
        value={example}
        disabled={placing}
        onChange={(e) => actions.choose(e.target.value)}
      >
        <option value="" disabled>
          편집 중
        </option>
        {actions.examples.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <span id="saved">{saved}</span>
      <span className="grow" />
      {['save', 'motion', 'svg'].map((id, i) => (
        <Tool
          key={id}
          id={id}
          icon={['file-code', 'player-play', 'download'][i]}
          actions={actions}
          disabled={placing}
          className={id === 'svg' ? 'primary' : ''}
        >
          {['HTML 저장', '모션 SVG', 'SVG 내보내기'][i]}
        </Tool>
      ))}
    </header>
  );
});
function Tool({ actions, id, icon, title, children, onClick, className = '', ...props }) {
  return (
    <button
      type="button"
      id={id}
      className={className}
      title={title}
      aria-label={title}
      onClick={onClick || actions[id]}
      {...props}
    >
      {icon && (
        <span style={{ display: 'flex' }} dangerouslySetInnerHTML={{ __html: actions.glyph(icon) }} />
      )}
      {children}
    </button>
  );
}
const tools = [
  ['connect', 'link', '연결'],
  ['annotate', 'message-plus', '주석'],
  ['straight', 'line', '직선'],
  ['bezier', 'vector-bezier-2', '베지어'],
  ['picture', 'photo-plus', '사진'],
];
const Toolbar = memo(function Toolbar({
  actions,
  testing,
  mode,
  zoom,
  canUndo,
  canRedo,
  canTest,
  placing,
  study,
}) {
  return (
    <div className="stagehead">
      <Tool
        actions={actions}
        id="undo"
        icon="arrow-back-up"
        title="실행 취소"
        className="flat"
        disabled={!canUndo || placing}
        hidden={testing}
      />
      <Tool
        actions={actions}
        id="redo"
        icon="arrow-forward-up"
        title="다시 실행"
        className="flat"
        disabled={!canRedo || placing}
        hidden={testing}
      />
      <span className="sep" hidden={testing} />
      <Tool
        actions={actions}
        id="controlMode"
        icon="hand-click"
        hidden={!canTest}
        disabled={placing}
        aria-pressed={testing}
      >
        {testing ? '편집' : '조작'}
      </Tool>
      {tools.map(([id, icon, label]) => (
        <Tool
          key={id}
          id={id}
          icon={icon}
          actions={actions}
          hidden={testing}
          disabled={placing || (id === 'connect' && study)}
          className={mode === id ? 'active' : ''}
          onClick={() => actions.mode(id)}
        >
          {label}
        </Tool>
      ))}
      <span className="grow" />
      <Tool actions={actions} className="flat" id="minus" icon="minus" title="축소" />
      <Tool actions={actions} className="flat num" id="fit" title="화면에 맞춤">
        {zoom}%
      </Tool>
      <Tool actions={actions} className="flat" id="plus" icon="plus" title="확대" />
      <span className="sep" />
      <Tool
        actions={actions}
        className="flat"
        id="present"
        icon="arrows-maximize"
        title="발표 화면 전환"
        disabled={placing}
      />
    </div>
  );
});
function Explanation({ card, close }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!card) return;
    const el = ref.current;
    function position() {
      const a = card.anchor.getBoundingClientRect(),
        b = el.parentElement.getBoundingClientRect();
      const x = a.left + a.width / 2 - b.left - el.offsetWidth / 2,
        y = a.top - b.top - el.offsetHeight - 12;
      el.style.left = Math.max(6, Math.min(x, b.width - el.offsetWidth - 6)) + 'px';
      el.style.top =
        Math.max(6, Math.min(y >= 42 ? y : a.bottom - b.top + 10, b.height - el.offsetHeight - 6)) +
        'px';
    }
    position();
    el.scrollTop = 0;
    window.addEventListener('resize', position);
    return () => window.removeEventListener('resize', position);
  }, [card]);
  return (
    <section ref={ref} id="readoutCard" hidden={!card} role="region" aria-label="설명 오버레이">
      <div className="row">
        <strong className="grow">{card?.title}</strong>
        <button aria-label="설명 닫기" onClick={close}>
          닫기
        </button>
      </div>
      <p>{card?.message}</p>
    </section>
  );
}
function Dial({ actions, label, value, max, change, disabled = false }) {
  function drag(e) {
    const b = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2;
    if (Math.hypot(x, y) > 7)
      change(Math.round((max * actions.position(x, y, (value * 100) / max)) / 100));
  }
  function key(e) {
    if (disabled) return;
    const d = { ArrowUp: 1, ArrowDown: -1, ArrowRight: 1, ArrowLeft: -1, Home: -max, End: max }[e.key];
    if (d == null) return;
    e.preventDefault();
    e.stopPropagation();
    change(Math.max(0, Math.min(max, value + d)));
  }
  return (
    <svg
      className="stepKnob"
      viewBox="-52 -52 104 104"
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-disabled={disabled}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      onKeyDown={key}
      onPointerDown={(e) => {
        if (!disabled && e.button === 0) {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(e);
        }
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e);
      }}
      dangerouslySetInnerHTML={{ __html: actions.dial((value * 100) / max) }}
    />
  );
}
function ControlPanel({ actions, controls }) {
  return (
    <>
      <h3>조작</h3>
      <p className="dim">도면이나 아래 조작부를 사용하세요. 편집으로 돌아가면 초깃값으로 복원됩니다.</p>
      {controls.map(({ id, name, type, target, kind, value, label, disabled }) => {
        const change = (v) => actions.act(id, v);
        return (
          <div className="controlRow" key={id} id={'control-' + id}>
            <div className="row">
              <strong className="grow">{name}</strong>
              <output>{disabled ? '대상 숨김' : label}</output>
            </div>
            <span className="dim">
              {type} → {target}
            </span>
            {kind === 'lift' ? (
              <input
                type="range"
                min="0"
                max="100"
                value={value}
                aria-label={name + ' 조절'}
                disabled={disabled}
                onChange={(e) => change(+e.target.value)}
              />
            ) : kind === 'turn' ? (
              <div className="handStation">
                <Dial
                  actions={actions}
                  label={name + ' 다이얼'}
                  max={100}
                  value={value}
                  disabled={disabled}
                  change={change}
                />
              </div>
            ) : (
              <button
                disabled={disabled}
                aria-pressed={kind === 'press' ? !!value : undefined}
                onClick={() => change(100 - value)}
              >
                {kind === 'press' ? (value ? '끄기' : '켜기') : '설명 보기'}
              </button>
            )}
          </div>
        );
      })}
      <button className="wide spaced" id="resetPanel" onClick={actions.reset}>
        초기화
      </button>
    </>
  );
}
const hints = {
  quick: '−99부터 99까지 정수 1~10개를 쉼표나 공백으로 구분하세요. 같은 값도 넣을 수 있습니다.',
  heap: '삽입 순서대로 정수 1~15개를 적으세요.',
  matrix: '한 줄에 한 행씩 입력하세요. 최대 4×4, 정수 −99~99입니다.',
  sequence: '참여자 순서대로 1부터 번호를 붙입니다. 한 줄에 메시지 하나를 적으세요.',
  sort: '정수 2~8개를 쉼표로 구분하세요.',
};
const legend = [
  ['#b84914', '피벗'],
  ['#255ab8', '비교할 값'],
  ['#6948a3', '교환 상대'],
  ['#007568', '확정'],
];
function StepControls({ actions, index, count, mix, ties }) {
  return (
    <>
      <div className="row spaced">
        <button id="quickMix" className="grow" onClick={mix}>
          섞기
        </button>
        <button id="quickTies" className="grow" onClick={ties}>
          중복 예제
        </button>
      </div>
      <div className="handStation" id="quickStation">
        <div>
          <input
            id="quickSlider"
            type="range"
            min="1"
            max={count}
            aria-label="단계 슬라이더"
            value={index + 1}
            onChange={(e) => actions.go(+e.target.value - 1)}
          />
          <label htmlFor="quickSlider">단계 이동</label>
        </div>
        <div>
          <Dial
            actions={actions}
            label="단계 다이얼"
            value={index}
            max={count - 1}
            change={actions.go}
          />
          <output>
            {index + 1} / {count} 단계
          </output>
        </div>
      </div>
      <div className="dim">숫자 칸을 누르면 해당 값의 역할이 표시됩니다.</div>
      <h3>칸 색상</h3>
      <div className="grid" style={{ fontSize: 13 }}>
        {legend.map(([background, name]) => (
          <span key={name} className="row">
            <i style={{ background, width: 12, height: 12, borderRadius: 3 }} />
            {name}
          </span>
        ))}
      </div>
      <p className="dim">[ ] 안은 0부터 시작하는 위치입니다. 같은 칸끼리는 교환 횟수에 넣지 않습니다.</p>
    </>
  );
}
const Lesson = memo(function Lesson({ actions, lesson, index }) {
  const { kind, input, right, events, title } = lesson,
    mat = kind === 'matrix',
    seq = kind === 'sequence',
    quick = kind === 'quick';
  const [first, setFirst] = useState(() => input.replaceAll(/; */g, '\n')),
    [second, setSecond] = useState(() => (right ?? '').replaceAll(/; */g, '\n'));
  const list = useRef(null);
  useLayoutEffect(() => {
    if (!quick) return;
    const box = list.current,
      step = box.children[index];
    if (!step) return;
    const b = step.getBoundingClientRect(),
      p = box.getBoundingClientRect();
    if (b.top < p.top || b.bottom > p.bottom) box.scrollTop += b.top - p.top - box.clientHeight / 3;
  }, [index, quick]);
  function apply(value) {
    setFirst(value);
    actions.calculate(kind, value, second);
  }
  function mix() {
    const a = first.trim().split(/[,\s]+/);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    apply(a.join(', '));
  }
  return (
    <>
      <h3>{title}</h3>
      <p className="dim">{hints[kind] ?? '숫자를 넣고, 꺼낼 자리에는 - 를 적으세요.'}</p>
      <div className="stack">
        <label htmlFor="inputA">{mat ? '행렬 A' : seq ? '참여자' : '입력'}</label>
        <textarea
          id="inputA"
          spellCheck={false}
          rows={mat ? 3 : 2}
          value={first}
          onChange={(e) => setFirst(e.target.value)}
        />
        {(mat || seq) && (
          <>
            <label htmlFor="inputB">{seq ? '메시지' : '행렬 B'}</label>
            <textarea
              id="inputB"
              spellCheck={false}
              rows={seq ? 7 : 3}
              value={second}
              onChange={(e) => setSecond(e.target.value)}
            />
          </>
        )}
        <button className="primary" id="recalc" onClick={() => apply(first)}>
          입력 적용
        </button>
      </div>
      {quick && (
        <StepControls
          actions={actions}
          index={index}
          count={events.length}
          mix={mix}
          ties={() => apply('4, -2, 4, 1, 0, -2, 4')}
        />
      )}
      <h3>단계 선택</h3>
      <div
        className="stack"
        ref={list}
        id="lessonSteps"
        style={quick ? { maxHeight: '36vh', overflow: 'auto', gap: 4, padding: 3 } : undefined}
      >
        {events.map((e, i) => (
          <button
            key={i}
            className={index === i ? 'active' : ''}
            data-jump={i}
            title={e.message}
            onClick={() => actions.go(i)}
          >
            {i + 1}. {e.label}
            {mat && e.k >= 0
              ? ' · ' + (e.k + 1) + '항'
              : kind === 'sort' && e.i >= 0
                ? ' · ' + e.before[e.i] + ', ' + e.before[e.i + 1]
                : ''}
          </button>
        ))}
      </div>
    </>
  );
});
function Inspector({ actions, lesson, index, testing, controlStatus }) {
  if (testing)
    return (
      <>
        <button id="leaveControls" onClick={actions.controlMode}>
          편집으로 돌아가기
        </button>
        <button id="resetControls" onClick={actions.reset}>
          초기화
        </button>
        <span id="controlStatus" className="grow dim">
          {controlStatus}
        </span>
      </>
    );
  if (!lesson) return null;
  const { events, kind } = lesson,
    quick = kind === 'quick',
    last = events.length - 1,
    next = quick ? events.findIndex((e, i) => i > index && e.type === 'split') : -1;
  return (
    <>
      {quick && (
        <button id="quickFirst" onClick={() => actions.seek(0)}>
          처음
        </button>
      )}
      <button id="backStep" disabled={!index} onClick={() => actions.go(index - 1)}>
        이전 단계
      </button>
      <button id="aheadStep" disabled={index >= last} onClick={() => actions.go(index + 1)}>
        다음 단계
      </button>
      {quick && (
        <button id="nextSplit" disabled={next < 0} onClick={() => actions.go(next)}>
          다음 분할
        </button>
      )}
      <button id="lastStep" onClick={() => actions.go(last)}>
        {quick ? '정렬 결과' : '마지막 단계'}
      </button>
      <span id="quickCount" className="dim grow">
        {quick ? events[index]?.label : 'SVG는 현재 단계, 모션 SVG는 전체 과정을 저장합니다.'}
      </span>
    </>
  );
}
function Timeline({ actions, frame, frames, stride, playing, phase, hidden }) {
  const ticks = useMemo(
    () =>
      Array.from({ length: Math.ceil(frames / stride) }, (_, i) => (
        <i key={i} style={{ left: (100 * i * stride) / frames + '%' }} />
      )),
    [frames, stride],
  );
  return (
    <div id="timeline" hidden={hidden}>
      <div id="transport">
        <div className="playTools">
          <div className="tools">
            <Tool
              actions={actions}
              id="prev"
              icon="player-skip-back"
              className="flat"
              title="이전 프레임"
              onClick={() => actions.seek(frame - 1)}
            />
            <Tool
              actions={actions}
              id="play"
              className="primary"
              title={playing ? '일시 정지' : '재생'}
              icon={playing ? 'player-pause' : 'player-play'}
              disabled={frames < 2}
            />
            <Tool
              actions={actions}
              id="next"
              icon="player-skip-forward"
              className="flat"
              title="다음 프레임"
              onClick={() => actions.seek(frame + 1)}
            />
          </div>
          <span id="phase">{phase}</span>
        </div>
        <div className="track grow">
          <div id="marks" className="marks">
            {ticks}
          </div>
          <input
            id="frame"
            type="range"
            min="0"
            max={frames - 1}
            value={frame}
            aria-label="프레임"
            onChange={(e) => actions.seek(+e.target.value)}
          />
        </div>
        <div className="row readout">
          <span id="counter" className="num">
            {frame} / {frames - 1} f
          </span>
          <select
            id="speed"
            aria-label="재생 배속"
            defaultValue="1"
            onChange={(e) => actions.speed(+e.target.value)}
          >
            {[0.5, 1, 1.5, 2].map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </div>
      </div>
      <div id="lanes" role="region" aria-label="주석 구간" />
    </div>
  );
}
function Editor({ actions, connect }) {
  const [s, patch] = useReducer((current, update) => ({ ...current, ...update }), {
    frame: 0,
    frames: 1,
    stride: 24,
    zoom: 100,
    tab: 0,
    example: '',
    status: '블록을 끌어 이동하거나 연결선을 선택해 전송 순서를 바꾸세요.',
    controls: [],
  });
  useLayoutEffect(() => connect(patch), [connect]);
  const index = Math.floor(s.frame / 24),
    lesson = s.lesson,
    showLesson = lesson && s.tab === 0;
  return (
    <>
      <Header actions={actions} example={s.example} placing={s.placing} saved={s.saved} />
      <main>
        <aside>
          <nav id="tabs" hidden={s.testing}>
            {[
              s.firstTab || '부품',
              '아이콘',
              '레이어',
              '주석' + (s.pending ? ' ' + s.pending : ''),
              '내 부품',
            ].map((name, i) => (
              <button
                key={i}
                type="button"
                hidden={s.study && (i === 1 || i === 4)}
                data-action={'tab' + i}
                className={s.tab === i ? 'active' : ''}
                onClick={() => actions.selectTab(i)}
              >
                {name}
              </button>
            ))}
          </nav>
          <div id="panel">
            <div id="panelTools" hidden={!!(s.testing || showLesson)} />
            {s.testing ? (
              <ControlPanel actions={actions} controls={s.controls} />
            ) : showLesson ? (
              <Lesson
                key={JSON.stringify([lesson.kind, lesson.input, lesson.right])}
                actions={actions}
                lesson={lesson}
                index={index}
              />
            ) : null}
          </div>
          <section id="markPanel" hidden />
          <div className="info" id="summary">
            {s.summary}
          </div>
        </aside>
        <section id="stage">
          <Toolbar
            actions={actions}
            testing={s.testing}
            study={s.study}
            placing={s.placing}
            mode={s.mode}
            zoom={s.zoom}
            canTest={s.canTest}
            canUndo={s.canUndo}
            canRedo={s.canRedo}
          />
          <div id="workspace">
            <div id="paper" />
          </div>
          <div id="inspect">
            <div id="properties" style={{ display: 'contents' }} hidden={!!(s.testing || lesson)} />
            <Inspector
              actions={actions}
              lesson={lesson}
              index={index}
              testing={s.testing}
              controlStatus={s.controlStatus}
            />
          </div>
          <Timeline
            actions={actions}
            frame={s.frame}
            frames={s.frames}
            stride={s.stride}
            phase={s.phase}
            playing={s.playing}
            hidden={s.testing && s.frames === 1}
          />
          <div
            id="status"
            className={s.error ? 'status error' : 'status'}
            role="status"
            aria-live="polite"
          >
            {s.status}
          </div>
          <Explanation card={s.card} close={actions.close} />
        </section>
      </main>
    </>
  );
}
export function mount(element, actions) {
  const root = createRoot(element);
  element.dataset.react = version;
  let update;
  const connect = (dispatch) => {
    update = dispatch;
  };
  flushSync(() => root.render(<Editor actions={actions} connect={connect} />));
  return update;
}
