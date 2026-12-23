// Piezas comunes de los 13 simuladores del recorrido: escena medida en píxeles
// reales (así las letras no se achican en el celular), corrida animada, avisos
// de lecturas y el orden de la pantalla: escena, frase, datos, botón, controles
// y lo plegado.
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Arrow, niceStep, num, prefersReducedMotion, useFrame, useTx } from './SimKit.jsx';
import { cleanReading } from './physics/common.js';
import { C } from './art.jsx';

/* ---------- Hooks ---------- */

export function useElementWidth(fallback = 328) {
  const ref = useRef(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => { const next = Math.floor(element.clientWidth); if (next > 0) setWidth(next); };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

function useDocumentHidden() {
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return hidden;
}

/**
 * Avisa las lecturas (solo números finitos). Se llama desde un evento o al
 * terminar una corrida, nunca al montar ni en cada cuadro. Con `delay`, espera a
 * que el control deje de moverse.
 */
export function useReport(onReading, delay = 0) {
  const callback = useRef(onReading);
  callback.current = onReading;
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return useMemo(() => {
    const report = reading => {
      const clean = cleanReading(reading);
      clearTimeout(timer.current);
      if (!Object.keys(clean).length) return;
      if (!delay) callback.current?.(clean);
      else timer.current = setTimeout(() => callback.current?.(clean), delay);
    };
    // Cambió un control: lo que se ve ya no es lo que se avisó.
    report.clear = () => { clearTimeout(timer.current); callback.current?.(null); };
    return report;
  }, [delay]);
}

const IDLE = { phase: 'idle', progress: 0 };

/**
 * Una corrida: `duration` segundos de física mostrados en `playback` segundos.
 * Con movimiento reducido salta al final (sin animar) y avisa igual.
 */
export function useRun({ duration, playback = duration, onFinish, onTick, onReset }) {
  const [state, setState] = useState(IDLE);
  const progress = useRef(0);
  const finish = useRef(onFinish);
  finish.current = onFinish;
  const tick = useRef(onTick);
  tick.current = onTick;
  const cleared = useRef(onReset);
  cleared.current = onReset;
  const length = useRef(duration);
  length.current = duration;
  const hidden = useDocumentHidden();

  useFrame(dt => {
    if (progress.current >= 1) return;
    const next = Math.min(1, progress.current + dt / Math.max(0.01, playback));
    progress.current = next;
    setState({ phase: next >= 1 ? 'done' : 'running', progress: next });
    tick.current?.(next * length.current);
    if (next >= 1) finish.current?.();
  }, state.phase === 'running' && !hidden);

  const start = useCallback(() => {
    const jump = prefersReducedMotion() || !(length.current > 0);
    progress.current = jump ? 1 : 0;
    setState({ phase: jump ? 'done' : 'running', progress: progress.current });
    if (jump) { tick.current?.(length.current); finish.current?.(); }
  }, []);
  const pause = useCallback(() => setState(now => (now.phase === 'running' ? { ...now, phase: 'paused' } : now)), []);
  const resume = useCallback(() => setState(now => (now.phase === 'paused' ? { ...now, phase: 'running' } : now)), []);
  const reset = useCallback(() => {
    if (progress.current > 0) cleared.current?.();
    progress.current = 0;
    setState(IDLE);
  }, []);
  return {
    phase: state.phase, progress: state.progress, time: state.progress * duration,
    running: state.phase === 'running', done: state.phase === 'done', start, pause, resume, reset,
  };
}

/* ---------- Iconos de línea propios ---------- */

const PATHS = {
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  pause: <path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z" fill="currentColor" />,
  reset: <path d="M5 12a7 7 0 1 0 2.1-5M5 4.5V9h4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />,
  minus: <path d="M5 12h14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />,
  plus: <path d="M5 12h14M12 5v14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />,
  down: <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />,
  bien: <><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></>,
  casi: <><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="M7 13.5q2.5-3 5 0t5 0" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></>,
};
export const Glyph = ({ name, size = 20 }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">{PATHS[name]}</svg>;

/* ---------- Escena ---------- */

/** Escena SVG a escala 1:1: `height` y `children` reciben el ancho real. */
export function Scene({ label, height, children }) {
  const [ref, width] = useElementWidth(326);
  const w = Math.max(260, width);
  const h = Math.round(typeof height === 'function' ? height(w) : height);
  return <div className="sim-scene" ref={ref}>
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      <rect width={w} height={h} fill={C.crema} />
      {children({ w, h })}
    </svg>
  </div>;
}

/** Texto dentro de la escena (13 px reales; `small` 12 px). */
export function Tag({ x, y, anchor = 'middle', color, small = false, big = false, plain = false, children }) {
  return <text x={x} y={y} textAnchor={anchor} className={`sim-lbl${small ? ' sim-lbl-chico' : ''}${big ? ' sim-lbl-grande' : ''}${plain ? ' sim-lbl-plano' : ''}`} style={color ? { fill: color } : undefined}>{children}</text>;
}

/** Vector con nombre y valor: la etiqueta va donde se indique en `at`. */
export function Vector({ x1, y1, x2, y2, color = C.noche, textColor = color, width = 4, head = 11, dashed = false, label, at }) {
  return <g>
    <Arrow x1={x1} y1={y1} x2={x2} y2={y2} color={color} width={width} head={head} dashed={dashed} />
    {label && at && <Tag x={at.x} y={at.y} anchor={at.anchor ?? 'middle'} color={textColor}>{label}</Tag>}
  </g>;
}

/**
 * Mapa del recorrido completo dentro de la escena: línea de 0 a `total`, una
 * marca por cada segundo y la meta. `children` dibuja el móvil en su lugar.
 */
export function TrackStrip({ x0, x1, y, total, at, marks = [], flag = false, children, startLabel, endLabel }) {
  const sx = value => x0 + (Math.min(total, Math.max(0, value)) / (total || 1)) * (x1 - x0);
  return <g>
    <path d={`M${x0} ${y}H${x1}`} stroke={C.noche} strokeWidth="3" strokeLinecap="round" />
    {marks.map(value => <circle key={value} cx={sx(value)} cy={y} r="4" fill={C.naranja} stroke={C.noche} strokeWidth="1" />)}
    {flag && <g><path d={`M${x1} ${y}v-20`} stroke={C.noche} strokeWidth="2.5" /><path d={`M${x1} ${y - 20}h-15l4 5-4 5h15z`} fill={C.verde} /></g>}
    {children?.(sx(at))}
    <Tag x={x0} y={y + 17} anchor="start" small>{startLabel ?? '0 m'}</Tag>
    <Tag x={x1} y={y + 17} anchor="end" small>{endLabel ?? `${num(total, 0)} m`}</Tag>
  </g>;
}

/* ---------- Controles ---------- */

/** Deslizador grande con botones − y + (paso exacto, para llegar a valores redondos). */
export function StepSlider({ label, value, min, max, step = 1, unit = '', format, hint, onChange, disabled = false }) {
  const tx = useTx();
  const id = useId();
  const decimals = Math.min(3, (String(step).split('.')[1] ?? '').length);
  const shown = format ? format(value) : `${num(value, decimals)}${unit ? ` ${unit}` : ''}`;
  const set = next => onChange(Number(Math.min(max, Math.max(min, next)).toFixed(6)));
  return <div className={`sim-field${disabled ? ' is-disabled' : ''}`}>
    <div className="sim-field-top">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{format ? shown : <>{num(value, decimals)}{unit && <small> {unit}</small>}</>}</output>
    </div>
    <div className="sim-field-row">
      <button type="button" className="sim-step" onClick={() => set(value - step)} disabled={disabled || value <= min} aria-label={`${tx('Menos', 'Sa’ive')}: ${label}`}><Glyph name="minus" /></button>
      <input id={id} type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-valuetext={shown}
        style={{ '--pct': `${((value - min) / (max - min)) * 100}%` }} onChange={event => set(Number(event.target.value))} />
      <button type="button" className="sim-step" onClick={() => set(value + step)} disabled={disabled || value >= max} aria-label={`${tx('Más', 'Hetave')}: ${label}`}><Glyph name="plus" /></button>
    </div>
    {hint && <p className="sim-field-hint">{hint}</p>}
  </div>;
}

/** Botón principal de una corrida: poner en marcha, pausar, seguir o repetir. */
export function RunButtons({ run, label, again, onStart, disabled = false, children }) {
  const tx = useTx();
  const main = run.phase === 'running' ? { text: tx('Pausar', 'Ejopyta'), icon: 'pause', on: run.pause }
    : run.phase === 'paused' ? { text: tx('Seguir', 'Esegi'), icon: 'play', on: run.resume }
      : {
        text: run.phase === 'done' ? (again ?? tx('Probar otra vez', 'Eha’ã jey')) : (label ?? tx('Poner en marcha', 'Emomýi')),
        icon: 'play', on: onStart ?? run.start,
      };
  return <div className="sim-actions">
    <button type="button" className="sim-go" onClick={main.on} disabled={disabled}><Glyph name={main.icon} size={22} />{main.text}</button>
    {children}
    {run.phase !== 'idle' && <button type="button" className="sim-icon-btn" onClick={run.reset} aria-label={tx('Volver al principio', 'Ñepyrũjey')} title={tx('Volver al principio', 'Ñepyrũjey')}><Glyph name="reset" /></button>}
  </div>;
}

/* ---------- Orden de la pantalla ---------- */

function Facts({ items }) {
  return <dl className="sim-facts">
    {items.filter(Boolean).map(item => <div key={item.label}>
      <dt>{item.label}</dt>
      <dd>{item.value}{item.unit && item.value !== '—' && <small> {item.unit}</small>}</dd>
    </div>)}
  </dl>;
}

export function SimShell({ label, scene, sentence, tone, facts, actions, controls, advanced, sums, graphs, note, simple = true }) {
  const tx = useTx();
  const id = useId();
  const [more, setMore] = useState(!simple);
  const [charts, setCharts] = useState(!simple);
  const [math, setMath] = useState(false);
  // En pantallas angostas la acción principal va justo debajo de la escena, en el
  // DOM y en la vista; en anchas, arriba de los controles, en la segunda columna.
  const [ref, width] = useElementWidth();
  const wide = width >= 760;
  // En el celular el botón queda siempre a la vista; al tocarlo se acomoda la escena.
  const column = useRef(null);
  const showScene = () => column.current?.querySelector('.sim-scene')?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  const extra = (key, open, setOpen, text) => <button type="button" className="sim-link" aria-expanded={open} aria-controls={`${id}-${key}`} onClick={() => setOpen(value => !value)}>
    {text}<Glyph name="down" size={18} />
  </button>;
  return <section ref={ref} className={`sim sim-route${wide ? ' is-wide' : ''}`} aria-label={label}>
    <div className="sim-route-grid">
      <div className="sim-route-main" ref={column}>
        {scene}
        {!wide && <div className="sim-dock" onClick={showScene}>{actions}</div>}
        <p className={`sim-result${tone ? ` is-${tone}` : ''}`} role="status">{tone && <Glyph name={tone} size={22} />}<span>{sentence}</span></p>
        {facts && <Facts items={facts} />}
      </div>
      <div className="sim-route-side">
        {wide && actions}
        {controls && <div className="sim-controls">{controls}</div>}
        <div className="sim-extras">
          {graphs && extra('graphs', charts, setCharts, tx('Ver los gráficos', 'Ehecha gráfico-kuéra'))}
          {sums && extra('sums', math, setMath, tx('Ver la cuenta', 'Ehecha cuenta'))}
          {advanced && extra('more', more, setMore, tx('Más opciones', 'Hetave opción'))}
        </div>
        {advanced && <div id={`${id}-more`} className="sim-advanced" hidden={!more}>{more && advanced}</div>}
        {sums && <div id={`${id}-sums`} className="sim-sums" hidden={!math}>{math && sums}</div>}
      </div>
    </div>
    {graphs && <div id={`${id}-graphs`} className="sim-graphs" hidden={!charts}>{charts && graphs}</div>}
    {note && <p className="sim-note">{note}</p>}
  </section>;
}

/* ---------- Gráficos ---------- */

/**
 * Gráfico de líneas a escala real. series: [{ points, color, label }]; `upTo`
 * muestra la curva solo hasta ese x (la corrida en curso) y `marker` los puntos.
 */
export function LineChart({ title, series, xLabel, yLabel, xMax, yMin = 0, yMax, upTo = Infinity, marker = [], area = false }) {
  const [ref, width] = useElementWidth(300);
  const id = `clip${useId().replace(/:/g, '')}`;
  const W = Math.max(250, width), H = 190, L = 52, R = 14, T = 26, B = 36;
  const all = series.flatMap(item => item.points);
  const x1 = xMax ?? Math.max(1e-9, ...all.map(p => p[0]));
  const low = Math.min(yMin, ...all.map(p => p[1]));
  let high = yMax ?? Math.max(low + 1, ...all.map(p => p[1])) * 1.08;
  if (high - low < 1e-9) high = low + 1;
  const sx = x => L + (x / x1) * (W - L - R);
  const sy = y => H - B - ((y - low) / (high - low)) * (H - T - B);
  const ticks = (from, to, count) => { const step = niceStep(to - from, count); const out = []; for (let v = Math.ceil(from / step - 1e-9) * step; v <= to + step * 1e-6; v += step) out.push(Number(v.toFixed(6))); return out; };
  const path = points => points.map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(' ');
  const clip = Number.isFinite(upTo) ? Math.max(0, sx(Math.min(upTo, x1)) - L) : W - L;
  return <figure className="sim-graph">
    <figcaption>{title}</figcaption>
    <div ref={ref}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${yLabel} / ${xLabel}`}>
        <clipPath id={id}><rect x={L} y="0" width={clip + 1.5} height={H} /></clipPath>
        <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="#fff" stroke={C.borde} />
        {ticks(0, x1, 5).map(v => <g key={`x${v}`}><path d={`M${sx(v)} ${T}V${H - B}`} stroke={C.arena} /><Tag x={sx(v)} y={H - B + 15} small plain>{num(v)}</Tag></g>)}
        {ticks(low, high, 4).map(v => <g key={`y${v}`}><path d={`M${L} ${sy(v)}H${W - R}`} stroke={C.arena} /><Tag x={L - 6} y={sy(v) + 4} anchor="end" small plain>{num(v)}</Tag></g>)}
        {low < 0 && <path d={`M${L} ${sy(0)}H${W - R}`} stroke={C.noche} strokeOpacity=".5" />}
        <g clipPath={`url(#${id})`}>
          {series.map((item, index) => item.points.length > 1 && <g key={index}>
            {area && index === 0 && <path d={`${path(item.points)} L${sx(item.points.at(-1)[0])},${sy(0)} L${sx(item.points[0][0])},${sy(0)} Z`} fill={item.color} opacity=".18" />}
            <path d={path(item.points)} fill="none" stroke={item.color} strokeWidth="3" strokeLinejoin="round" />
          </g>)}
        </g>
        {marker.map(([x, y, color], index) => <circle key={index} cx={sx(x)} cy={sy(y)} r="5" fill={color} stroke="#fff" strokeWidth="2" />)}
        <Tag x={W - R} y={H - 5} anchor="end" small plain>{xLabel}</Tag>
        <Tag x={4} y={13} anchor="start" small plain>{yLabel}</Tag>
      </svg>
    </div>
    {series.some(item => item.label) && <div className="sim-legend">{series.filter(item => item.label).map(item => <span key={item.label}><i style={{ background: item.color }} />{item.label}</span>)}</div>}
  </figure>;
}
