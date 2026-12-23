// MRU (el colectivo hasta la parada) y MRUV (la moto que acelera o frena).
// El móvil se ve de cerca y con su tamaño real; abajo está el recorrido entero,
// con una marca por segundo: iguales en MRU, cada vez más juntas al frenar.
import { useState } from 'react';
import { Choice, Toggle, niceStep, num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, TrackStrip, Vector, useReport, useRun } from './RouteKit.jsx';
import { BusStop, C, Fence, House, Moto, Palm, Person, RoundTree, Sign } from './art.jsx';
import { ColectivoFigura } from '../ui/Colectivo.jsx';
import { mru, mruReading, mruv, mruvReading } from './physics/motion.js';
import MotionCompare from './MotionCompare.jsx';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.66), 232, 320);
const DEG = 180 / Math.PI;

/** Instantes de las marcas: cada segundo (o cada más, si el viaje es largo). */
function markTimes(t, total) {
  const step = total > 12 ? niceStep(total, 10) : 1;
  const out = [];
  for (let s = step; s <= t + 1e-9; s += step) out.push(Number(s.toFixed(6)));
  return out;
}

/** Un rótulo solo se escribe si entra entero en la escena (o detrás del colectivo, que lo taparía). */
const fits = (left, right, w) => left >= 2 && right <= w - 2;

/** Chip «se muestra más rápido» cuando la corrida dura más que la animación. */
function Faster({ factor, tx }) {
  if (!(factor > 1.05)) return null;
  const text = tx(`×${num(factor, 1)} más rápido`, `×${num(factor, 1)} pya’eve`);
  return <g><rect x="8" y="8" width={text.length * 8.4 + 16} height="26" rx="6" fill={C.arena} /><Tag x={16} y={26} anchor="start" small plain>{text}</Tag></g>;
}

/* ---------- MRU ---------- */

function MruWorld({ w, h, x, x0, v, d, t, total, marks, tx }) {
  const s = clamp((w * 0.52) / 11, 12, 22); // px por metro
  const front = w * 0.64; // el frente del colectivo queda fijo en la pantalla
  const X = m => front + (m - x) * s;
  const ground = h - 72;
  const k = s / 10;
  const rear = front - 111 * k;
  const from = x - front / s - 6, to = x + (w - front) / s + 6;
  const scenery = [];
  for (let i = Math.floor((from + 8) / 10); i <= Math.ceil((to + 8) / 10); i += 1) {
    const m = -8 + i * 10;
    if (m > d - 3 && m < d + 8) continue; // que no tape la parada
    scenery.push({ m, kind: ((i % 5) + 5) % 5 });
  }
  const posts = [];
  for (let m = Math.ceil(from / 10) * 10; m <= to; m += 10) if (m >= 0) posts.push(m);
  const spacing = v * (total > 12 ? niceStep(total, 10) : 1) * s;
  const every = Math.max(1, Math.ceil(36 / Math.max(spacing, 1)));
  const offset = (x * s * 0.2) % 250;
  const vector = v > 0 ? 24 + v * 1.8 : 0;
  const vy = ground - 36 * k - 34;
  return <g>
    {[-1, 0, 1, 2, 3].map(i => <path key={i} d={`M${i * 250 - offset - 30} ${ground - 6}q95 -62 190 0z`} fill={C.celeste} />)}
    {scenery.map(({ m, kind }) => kind === 1 ? <Palm key={m} x={X(m)} y={ground - 7} s={s * 0.8} />
      : kind === 4 ? <House key={m} x={X(m)} y={ground - 7} s={s * 0.75} />
        : <RoundTree key={m} x={X(m)} y={ground - 7} s={s * 0.72} color={kind === 3 ? C.ambar : C.verde} />)}
    {X(d) < w + 80 && <g>
      <BusStop x={X(d + 2.4)} y={ground - 6} s={s} />
      <Person x={X(d + 2.8)} y={ground - 6} s={s} shirt={C.violeta} />
      <Sign x={X(d + 0.5)} y={ground - 5} height={36 * k + 10} lines={[tx('PARADA', 'PARADA'), `${num(x0 + d)} m`]} />
    </g>}
    <rect x="0" y={ground - 7} width={w} height="18" fill={C.noche2} />
    <path d={`M0 ${ground + 5}H${w}`} stroke={C.crema} strokeWidth="2.5" strokeDasharray={`${3 * s} ${3 * s}`} strokeDashoffset={(x * s) % (6 * s)} />
    <rect x="0" y={ground + 11} width={w} height={h - 46 - ground - 11} fill={C.tierra} />
    {posts.map(m => <g key={m}>
      <rect x={X(m) - 1.5} y={ground + 11} width="3" height="6" fill={C.crema} />
      {fits(X(m) + 5, X(m) + 5 + `${num(x0 + m)} m`.length * 8.4, w) && <Tag x={X(m) + 5} y={ground + 23} anchor="start" small color={C.noche}>{num(x0 + m)} m</Tag>}
    </g>)}
    {marks && markTimes(t, total).map((s2, index) => <g key={s2}>
      <circle cx={X(v * s2)} cy={ground + 4} r="4.5" fill={C.naranja} stroke={C.noche} strokeWidth="1.2" />
      {(index + 1) % every === 0 && fits(X(v * s2) - 17, X(v * s2) + 17, rear) && <Tag x={X(v * s2)} y={ground - 11} small>{num(s2)} s</Tag>}
    </g>)}
    <ColectivoFigura x={rear} y={ground} escala={k} giro={((x / 0.66) * DEG) % 360} />
    {vector > 0 && <Vector x1={X(x) - 5.5 * s - vector / 2} y1={vy} x2={X(x) - 5.5 * s + vector / 2} y2={vy} color={C.verdeTexto} />}
    <Tag x={X(x) - 5.5 * s} y={vy - 9} color={C.verdeTexto}>v = {num(v)} m/s</Tag>
  </g>;
}

function Mru({ onReading, simple }) {
  const tx = useTx();
  const [v, setV] = useState(10);
  const [d, setD] = useState(75);
  const [x0, setX0] = useState(0); // de dónde se empieza a medir: x = x₀ + v·t
  const [marks, setMarks] = useState(true);
  const model = mru({ velocidad: v, distancia: d });
  const report = useReport(onReading);
  const duration = model.llega ? model.tiempo : 0;
  const playback = Math.min(duration, 10);
  const run = useRun({ duration, playback, onFinish: () => report(mruReading(model)), onReset: report.clear });
  const t = run.time;
  const x = model.x(t);
  const change = setter => value => { setter(value); run.reset(); };
  const arrived = run.done && model.llega;
  const T = model.llega ? model.tiempo : 10;

  const sentence = !model.llega
    ? tx('Con 0 m/s el colectivo no avanza: no llega nunca a la parada.', '0 m/s reheve colectivo opyta: araka’eve ndog̃uahẽmo’ãi parada-pe.')
    : arrived
      ? tx(`El colectivo recorrió ${num(d)} m en ${num(model.tiempo)} s.`, `Colectivo oguata ${num(d)} m ${num(model.tiempo)} s-pe.`)
      : run.phase === 'idle'
        ? tx('Elegí la velocidad y poné en marcha el colectivo.', 'Eiporavo velocidad ha emomýi colectivo.')
        : tx(`El colectivo va siempre a ${num(v)} m/s.`, `Colectivo oho akóinte ${num(v)} m/s-pe.`);

  return <SimShell
    simple={simple}
    label={tx('Colectivo hasta la parada', 'Colectivo parada peve')}
    scene={<Scene height={sceneHeight} label={arrived
      ? tx(`El colectivo llegó a la parada, a ${num(d)} m, en ${num(model.tiempo)} s.`, `Colectivo og̃uahẽ parada-pe, ${num(d)} m-pe, ${num(model.tiempo)} s-pe.`)
      : tx(`Colectivo a ${num(x, 0)} m de la salida, a ${num(v)} m/s. La parada está a ${num(d)} m.`, `Colectivo ${num(x, 0)} m-pe, ${num(v)} m/s reheve. Parada oĩ ${num(d)} m-pe.`)}>
      {({ w, h }) => <>
        <MruWorld w={w} h={h} x={x} x0={x0} v={v} d={d} t={t} total={T} marks={marks} tx={tx} />
        <TrackStrip x0={52} x1={w - 16} y={h - 22} total={d} at={x} flag startLabel={`${num(x0)} m`} endLabel={tx(`parada ${num(x0 + d)} m`, `parada ${num(x0 + d)} m`)}
          marks={marks ? markTimes(t, T).map(s => v * s) : []}>
          {px => <ColectivoFigura x={px - 40} y={h - 25} escala={0.36} />}
        </TrackStrip>
        {run.running && <Faster factor={duration / playback} tx={tx} />}
      </>}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Tiempo', 'Tiempo'), value: num(t, run.done ? 2 : 1), unit: 's' },
      { label: tx('Posición', 'Posición'), value: num(x0 + x, 1), unit: 'm' },
    ]}
    actions={<RunButtons run={run} />}
    controls={<>
      <StepSlider label={tx('Velocidad', 'Velocidad')} value={v} min={0} max={30} step={1} unit="m/s" hint={tx(`Son ${num(v * 3.6, 0)} km/h.`, `Ha’e ${num(v * 3.6, 0)} km/h.`)} onChange={change(setV)} />
      <StepSlider label={tx('Distancia a la parada', 'Parada peve distancia')} value={d} min={25} max={200} step={5} unit="m" onChange={change(setD)} />
    </>}
    advanced={<>
      <StepSlider label={tx('Posición inicial (x₀)', 'Posición iñepyrũ (x₀)')} value={x0} min={0} max={60} step={5} unit="m" onChange={change(setX0)} />
      <Toggle label={tx('Marca cada segundo', 'Marca káda segundo')} checked={marks} onChange={setMarks} />
    </>}
    sums={model.llega
      ? <><p><b>t = d ÷ v</b></p><p>t = {num(d)} m ÷ {num(v)} m/s = {num(model.tiempo)} s</p>{x0 > 0 && <p><b>x = x₀ + v · t</b> = {num(x0)} + {num(v)} · {num(model.tiempo)} = {num(x0 + d)} m</p>}</>
      : <p>{tx('t = d ÷ v: con v = 0 no se puede dividir; el colectivo no llega.', 't = d ÷ v: v = 0 reheve ndaikatúi ñamboja’o; colectivo ndog̃uahẽi.')}</p>}
    graphs={<>
      <LineChart title={tx('Posición y tiempo', 'Posición ha tiempo')} xLabel="t (s)" yLabel="x (m)" xMax={T} yMax={(x0 + d) * 1.12}
        series={[{ points: [[0, x0], [T, x0 + model.x(T)]], color: C.azul }]} upTo={t} marker={[[t, x0 + x, C.azul]]} />
      <LineChart title={tx('Velocidad y tiempo', 'Velocidad ha tiempo')} xLabel="t (s)" yLabel="v (m/s)" xMax={T} yMax={Math.max(v, 5) * 1.3}
        series={[{ points: [[0, v], [T, v]], color: C.verde }]} upTo={t} marker={[[t, v, C.verde]]} area />
    </>}
    note={tx('Camino recto y velocidad constante: la distancia es velocidad por tiempo.', 'Tape derecho ha velocidad constante: distancia ha’e velocidad por tiempo.')}
  />;
}

/* ---------- MRUV ---------- */

const RANGES = [10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 900];
const niceRange = distance => RANGES.find(value => value >= distance * 1.08) ?? Math.ceil(distance / 100) * 100;

function MruvWorld({ w, h, model, x, vel, acc, t, marks, braking, tx }) {
  // La cámara sigue a la moto; el alambrado y las piedras muestran cuánto avanza.
  const s = clamp(w * 0.11, 28, 40);
  const at = w * 0.34; // la moto queda a la izquierda, con camino adelante
  const X = m => at + (m - x) * s;
  const ground = h - 66;
  const from = x - at / s - 8, to = x + (w - at) / s + 8;
  const scenery = [];
  for (let i = Math.floor(from / 17); i <= Math.ceil(to / 17); i += 1) scenery.push({ m: i * 17 + 9, kind: ((i % 3) + 3) % 3 });
  const stones = [];
  for (let i = Math.floor(from / 3); i <= Math.ceil(to / 3); i += 1) stones.push(i);
  const hills = (x * s * 0.12) % 300;
  const step = model.tiempo > 12 ? niceStep(model.tiempo, 10) : 1;
  const vLength = Math.min(vel > 0 ? 16 + vel * 2.4 : 0, w - at - s * 1.3 - 8);
  const aLength = acc ? 14 + Math.abs(acc) * 8 : 0;
  const vy = ground - s * 1.4, ay = ground - s * 2.55;
  let previous = -Infinity;
  return <g>
    <circle cx={w - 34} cy="34" r="17" fill={C.amarillo} />
    {[-1, 0, 1, 2].map(i => <path key={i} d={`M${i * 300 - hills - 40} ${ground - 14}q70 -48 150 -12q60 -40 130 12z`} fill={C.verde} />)}
    {scenery.map(({ m, kind }) => kind === 0 ? <Palm key={m} x={X(m)} y={ground - 8} s={s * 0.45} />
      : kind === 1 ? <House key={m} x={X(m)} y={ground - 8} s={s * 0.42} />
        : <RoundTree key={m} x={X(m)} y={ground - 8} s={s * 0.45} />)}
    <rect x="0" y={ground - 10} width={w} height={h - 46 - ground + 10} fill={C.tierra} />
    <Fence x1={0} x2={w} y={ground - 9} s={s * 0.7} offset={x * (s / (s * 0.7))} />
    {stones.map(i => <ellipse key={i} cx={X(i * 3 + (i % 2 ? 1.2 : 0))} cy={ground + 8 + (((i % 3) + 3) % 3) * 3} rx="4" ry="2" fill={C.durazno} opacity=".7" />)}
    {marks && markTimes(t, model.tiempo).map(time => {
      const px = X(model.x(time));
      const label = px - previous >= 38 && fits(px - 17, px + 17, w);
      if (label) previous = px;
      return <g key={time}>
        <circle cx={px} cy={ground + 5} r="4.5" fill={C.crema} stroke={C.noche} strokeWidth="1.4" />
        {label && <Tag x={px} y={ground + 24} small>{num(time)} s</Tag>}
      </g>;
    })}
    {braking && <g fill={C.durazno}>{[1, 2, 3].map(i => <circle key={i} cx={X(x) - s * (0.9 + i * 0.35)} cy={ground - 3 - i * 2.5} r={2 + i} />)}</g>}
    <Moto x={X(x)} y={ground} s={s} giro={((x / 0.3) * DEG) % 360} />
    {vLength > 0 && <Vector x1={at + s * 1.15} y1={vy} x2={at + s * 1.15 + vLength} y2={vy} color={C.verdeTexto} />}
    <Tag x={at + s * 1.15} y={vy - 9} anchor="start" color={C.verdeTexto}>v = {num(vel, 1)} m/s</Tag>
    {aLength > 0 && <Vector x1={at} y1={ay} x2={at + (acc > 0 ? aLength : -aLength)} y2={ay} color={C.violeta} />}
    {aLength > 0 && <Tag x={at + (acc > 0 ? 0 : -aLength)} y={ay - 9} anchor="start" color={C.violetaTexto}>a = {num(Math.abs(acc), 1)} m/s²</Tag>}
    {step > 1 && <Tag x={w - 8} y={h - 50} anchor="end" small plain color={C.crema}>{tx(`una marca cada ${num(step)} s`, `marca káda ${num(step)} s`)}</Tag>}
  </g>;
}

function Mruv({ onReading, simple }) {
  const tx = useTx();
  const [accion, setAccion] = useState('frena');
  const [v0, setV0] = useState(20);
  const [a, setA] = useState(4);
  const [duracion, setDuracion] = useState(5);
  const [marks, setMarks] = useState(true);
  const model = mruv({ velocidadInicial: v0, aceleracion: a, accion, duracion });
  const report = useReport(onReading);
  const playback = Math.min(model.tiempo, 8);
  const run = useRun({ duration: model.tiempo, playback, onFinish: () => report(mruvReading(model)), onReset: report.clear });
  const t = run.time;
  const x = model.x(t);
  const vel = model.v(t);
  const stopped = model.frena && (v0 === 0 || run.done);
  const acc = stopped ? 0 : model.a;
  const range = niceRange(model.distancia);
  const change = setter => value => { setter(value); run.reset(); };

  const sentence = model.frena && v0 === 0
    ? tx('La moto está quieta: no hay nada que frenar.', 'Moto opyta: ndaipóri mba’e ofrena hag̃ua.')
    : run.done
      ? model.frena
        ? tx(`La moto frenó y se detuvo en ${num(model.tiempo)} s, después de ${num(model.distancia)} m.`, `Moto ofrena ha opyta ${num(model.tiempo)} s-pe, ${num(model.distancia)} m rire.`)
        : tx(`En ${num(model.tiempo)} s la moto pasó de ${num(v0)} a ${num(model.velocidadFinal)} m/s y recorrió ${num(model.distancia)} m.`, `${num(model.tiempo)} s-pe moto ohasa ${num(v0)} m/s-gui ${num(model.velocidadFinal)} m/s-pe ha oguata ${num(model.distancia)} m.`)
      : run.phase === 'idle'
        ? accion === 'frena'
          ? tx('Elegí la velocidad y cuánto frena, y poné en marcha la moto.', 'Eiporavo velocidad ha mba’éichapa ofrena, ha emomýi moto.')
          : tx('Elegí la velocidad y cuánto acelera, y poné en marcha la moto.', 'Eiporavo velocidad ha mba’éichapa oacelera, ha emomýi moto.')
        : accion === 'frena'
          ? tx(`Cada segundo la velocidad baja ${num(a)} m/s.`, `Káda segundo velocidad oguejy ${num(a)} m/s.`)
          : tx(`Cada segundo la velocidad sube ${num(a)} m/s.`, `Káda segundo velocidad ojupi ${num(a)} m/s.`);

  const samples = Array.from({ length: 41 }, (_, index) => { const time = (index / 40) * model.tiempo; return [time, model.x(time), model.v(time)]; });
  const T = Math.max(model.tiempo, 1);

  return <SimShell
    simple={simple}
    label={tx('Moto que acelera o frena', 'Moto oacelera térã ofrena')}
    scene={<Scene height={sceneHeight} label={tx(`Moto a ${num(vel, 1)} m/s${acc ? ` con aceleración ${acc > 0 ? 'hacia adelante' : 'hacia atrás'} de ${num(Math.abs(acc))} m/s²` : ''}; recorrió ${num(x, 0)} m.`, `Moto ${num(vel, 1)} m/s reheve${acc ? `, aceleración ${num(Math.abs(acc))} m/s² ${acc > 0 ? 'tenonde gotyo' : 'tapykue gotyo'}` : ''}; oguata ${num(x, 0)} m.`)}>
      {({ w, h }) => <>
        <MruvWorld w={w} h={h} model={model} x={x} vel={vel} acc={acc} t={t} marks={marks} braking={model.frena && run.running} tx={tx} />
        <TrackStrip x0={32} x1={w - 24} y={h - 22} total={range} at={x} marks={marks ? markTimes(t, model.tiempo).map(s => model.x(s)) : []}>
          {px => <Moto x={px} y={h - 24} s={12} />}
        </TrackStrip>
        {run.running && <Faster factor={model.tiempo / playback} tx={tx} />}
      </>}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Tiempo', 'Tiempo'), value: num(t, run.done ? 2 : 1), unit: 's' },
      { label: tx('Velocidad', 'Velocidad'), value: num(vel, 1), unit: 'm/s' },
      { label: tx('Recorrido', 'Oguatáva'), value: num(x, run.done ? 2 : 0), unit: 'm' },
    ]}
    actions={<RunButtons run={run} />}
    controls={<>
      <Choice label={tx('¿Qué hace la moto?', '¿Mba’épa ojapo moto?')} value={accion} onChange={change(setAccion)}
        options={[{ id: 'frena', label: tx('Frena', 'Ofrena') }, { id: 'acelera', label: tx('Acelera', 'Oacelera') }]} />
      <StepSlider label={tx('Velocidad al empezar', 'Velocidad ñepyrũme')} value={v0} min={0} max={25} step={1} unit="m/s" hint={tx(`Son ${num(v0 * 3.6, 0)} km/h.`, `Ha’e ${num(v0 * 3.6, 0)} km/h.`)} onChange={change(setV0)} />
      <StepSlider label={accion === 'frena' ? tx('Cuánto frena', 'Mboy ofrena') : tx('Cuánto acelera', 'Mboy oacelera')} value={a} min={1} max={6} step={0.5} unit="m/s²" onChange={change(setA)} />
    </>}
    advanced={<>
      {accion === 'acelera' && <StepSlider label={tx('Cuánto tiempo acelera', 'Mboy tiempo oacelera')} value={duracion} min={2} max={10} step={1} unit="s" onChange={change(setDuracion)} />}
      <Toggle label={tx('Marca cada segundo', 'Marca káda segundo')} checked={marks} onChange={setMarks} />
    </>}
    sums={model.frena
      ? <><p><b>t = v₀ ÷ a</b> · <b>d = v₀² ÷ (2·a)</b></p><p>t = {num(v0)} ÷ {num(a)} = {num(model.tiempo)} s</p><p>d = {num(v0)}² ÷ (2 · {num(a)}) = {num(model.distancia)} m</p></>
      : <><p><b>v = v₀ + a·t</b> · <b>d = v₀·t + ½·a·t²</b></p><p>v = {num(v0)} + {num(a)} · {num(duracion)} = {num(model.velocidadFinal)} m/s</p><p>d = {num(v0)} · {num(duracion)} + ½ · {num(a)} · {num(duracion)}² = {num(model.distancia)} m</p></>}
    graphs={<>
      <LineChart title={tx('Posición y tiempo', 'Posición ha tiempo')} xLabel="t (s)" yLabel="x (m)" xMax={T} yMax={Math.max(model.distancia, 5) * 1.12}
        series={[{ points: samples.map(p => [p[0], p[1]]), color: C.azul }]} upTo={t} marker={[[t, x, C.azul]]} />
      <LineChart title={tx('Velocidad y tiempo', 'Velocidad ha tiempo')} xLabel="t (s)" yLabel="v (m/s)" xMax={T} yMax={Math.max(v0, model.velocidadFinal, 5) * 1.2}
        series={[{ points: samples.map(p => [p[0], p[2]]), color: C.verde }]} upTo={t} marker={[[t, vel, C.verde]]} area />
    </>}
    note={tx('Aceleración constante. Al frenar, la moto se detiene en v = 0: no retrocede.', 'Aceleración constante. Ofrena vove, moto opyta v = 0-pe: ndojevýi.')}
  />;
}

export default function MotionSim({ mode, onReading, simple = true }) {
  if (mode === 'compare') return <MotionCompare />;
  if (mode === 'mruv') return <Mruv onReading={onReading} simple={simple} />;
  return <Mru onReading={onReading} simple={simple} />;
}
