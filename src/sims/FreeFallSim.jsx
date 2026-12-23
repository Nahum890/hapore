// Movimiento vertical: un mango y una hoja caen desde la misma altura, sin aire
// o con aire. Las marcas muestran dónde estaba cada uno en los mismos instantes.
import { useRef, useState } from 'react';
import { Choice, niceStep, num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, Vector, useReport, useRun } from './RouteKit.jsx';
import { C, Leaf, Mango, Person, Terere } from './art.jsx';
import { GRAVEDADES, caida, caidaReading } from './physics/freefall.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.95), 300, 390);

/** Instantes de las marcas, iguales para los dos (a lo sumo 16 por cuerpo). */
function ghostTimes(t, flight, delta) {
  const count = Math.floor(Math.min(t, flight) / delta + 1e-9);
  const skip = Math.max(1, Math.ceil(count / 16));
  return Array.from({ length: Math.floor(count / skip) }, (_, index) => (index + 1) * skip * delta);
}

function Orchard({ w, h, altura, fall, t, air, tx }) {
  const ground = h - 30;
  const top = Math.max(altura, fall.mango.alturaMaxima, 2.5);
  const s = (ground - 92) / top; // deja lugar para la copa arriba
  const Y = meters => ground - meters * s;
  const branch = Y(altura) - 24;
  const trunk = w * 0.14;
  const mangoX = w * 0.42, leafX = w * 0.62;
  const delta = niceStep(fall.mango.tiempo, 6);
  const crown = clamp(altura * s * 0.22, 20, 36);
  const ruler = w - 38;
  const step = niceStep(top, 5);
  const marks = [];
  for (let m = 0; m <= top + 1e-9; m += step) marks.push(Number(m.toFixed(6)));
  const object = (body, x, draw, key) => {
    const y = body.y(t), v = body.v(t);
    const speed = y > 0 ? Math.abs(v) : 0;
    const length = Math.min(56, speed * 4.5);
    const dir = v > 0 ? -1 : 1;
    const cy = Y(y) - 10;
    return <g key={key}>
      {ghostTimes(t, body.tiempo, delta).map(time => <circle key={time} cx={x} cy={Y(body.y(time)) - 10} r="3.5" fill={key === 'mango' ? C.tierra : C.verdeTexto} opacity=".55" />)}
      {draw(x, cy)}
      {length > 6 && <Vector x1={x + 17} y1={cy} x2={x + 17} y2={cy + dir * length} color={C.verdeTexto} width={3} head={8} />}
      {speed > 0.05 && <Tag x={x + 24} y={cy + dir * (length / 2) + 4} anchor="start" color={C.verdeTexto} small>{num(speed, 1)}</Tag>}
    </g>;
  };
  return <g>
    <rect x="0" y={ground} width={w} height={h - ground} fill={C.tierra} />
    <path d={`M${trunk - 9} ${ground}L${trunk - 4} ${branch}H${trunk + 5}L${trunk + 10} ${ground}Z`} fill={C.noche} />
    <path d={`M${trunk} ${branch + 6}Q${w * 0.3} ${branch - 8} ${leafX + 14} ${branch}`} fill="none" stroke={C.noche} strokeWidth="6" strokeLinecap="round" />
    <g fill={C.verde}>
      <circle cx={trunk - crown * 0.55} cy={branch - crown * 0.1} r={crown} />
      <circle cx={trunk + crown * 0.6} cy={branch - crown * 0.35} r={crown} />
      <circle cx={trunk} cy={branch - crown * 0.85} r={crown * 1.05} />
    </g>
    <Mango x={trunk - crown * 0.4} y={branch + crown * 0.45} r={7} />
    <Mango x={trunk + crown * 0.9} y={branch} r={7} />
    <Person x={w * 0.8} y={ground} s={s} shirt={C.violeta} flip />
    <Terere x={trunk + 26} y={ground} s={Math.max(s, 22)} />
    <path d={`M${ruler} ${ground}V${Y(top)}`} stroke={C.noche} strokeWidth="2.5" />
    {marks.map(m => <g key={m}>
      <path d={`M${ruler - 6} ${Y(m)}H${ruler}`} stroke={C.noche} strokeWidth="2" />
      <Tag x={ruler + 5} y={Y(m) + 4} anchor="start" small plain>{num(m)}</Tag>
    </g>)}
    <Tag x={ruler + 5} y={Y(top) - 14} anchor="start" small plain>m</Tag>
    <path d={`M${trunk + 14} ${Y(altura)}H${ruler}`} stroke={C.azul} strokeWidth="1.5" strokeDasharray="5 5" />
    <Tag x={ruler - 10} y={Y(altura) - 7} anchor="end" color={C.azulTexto}>h = {num(altura, 1)} m</Tag>
    {object(fall.mango, mangoX, (x, y) => <Mango x={x} y={y} r={10} />, 'mango')}
    {object(fall.hoja, leafX, (x, y) => <Leaf x={x} y={y} r={13} angle={air ? Math.sin(t * 5) * 22 : -12} />, 'hoja')}
    <Tag x={mangoX} y={ground + 19} color={C.crema} plain>{tx('mango', 'mango')}</Tag>
    <Tag x={leafX} y={ground + 19} color={C.crema} plain>{tx('hoja', 'hogue')}</Tag>
  </g>;
}

export default function FreeFallSim({ mode, onReading, simple = true }) {
  const tx = useTx();
  // Fuera del recorrido (tema de caída y tiro vertical) el lanzamiento hacia
  // arriba queda a la vista y con más altura y rapidez.
  const libre = mode !== 'drop';
  const [altura, setAltura] = useState(5);
  const [air, setAir] = useState(false);
  const [v0, setV0] = useState(0);
  const [place, setPlace] = useState('tierra');
  const moon = place === 'luna';
  const aire = air && !moon;
  const g = GRAVEDADES[place];
  const fall = caida({ altura, v0, aire, g });
  const duration = Math.max(fall.mango.tiempo, fall.hoja.tiempo);
  const playback = Math.min(duration, 10);
  const report = useReport(onReading);
  const reported = useRef(false);
  // La lectura es la del mango: se avisa apenas llega, sin esperar a la hoja.
  const tell = () => { if (!reported.current) { reported.current = true; report(caidaReading(fall)); } };
  const run = useRun({ duration, playback, onTick: time => { if (time >= fall.mango.tiempo) tell(); }, onFinish: tell, onReset: report.clear });
  const start = () => { reported.current = false; run.start(); };
  const t = run.time;
  const change = setter => value => { setter(value); run.reset(); };
  const { mango, hoja } = fall;
  const landed = run.done || (run.phase !== 'idle' && t >= mango.tiempo);

  const sentence = run.done
    ? aire
      ? tx(`Con aire: el mango llegó en ${num(mango.tiempo)} s y la hoja en ${num(hoja.tiempo)} s.`, `Aire reheve: mango og̃uahẽ ${num(mango.tiempo)} s-pe ha hogue ${num(hoja.tiempo)} s-pe.`)
      : v0 > 0
        ? tx(`Subieron hasta ${num(mango.alturaMaxima)} m y llegaron juntos a los ${num(mango.tiempo)} s.`, `Ojupi ${num(mango.alturaMaxima)} m peve ha og̃uahẽ oñondive ${num(mango.tiempo)} s-pe.`)
        : tx(`Llegaron juntos: los dos tardaron ${num(mango.tiempo)} s.`, `Og̃uahẽ oñondive: mokõive oipuru ${num(mango.tiempo)} s.`)
    : run.phase === 'idle'
      ? v0 > 0
        ? tx('Tirá los dos hacia arriba con la misma velocidad.', 'Emombo mokõivéva yvate gotyo peteĩchagua velocidad reheve.')
        : tx('Soltá el mango y la hoja desde la misma altura.', 'Eheja mango ha hogue peteĩchagua yvatekue-gui.')
      : landed
        ? tx(`El mango ya llegó, en ${num(mango.tiempo)} s. La hoja sigue bajando.`, `Mango og̃uahẽma, ${num(mango.tiempo)} s-pe. Hogue oguejy gueteri.`)
        : tx('Mirá las marcas: son los mismos instantes para los dos.', 'Ehecha marca-kuéra: peteĩchagua tiempo mokõivévape g̃uarã.');

  // Cada línea termina cuando ese cuerpo toca el suelo: el golpe ya no es parte de la caída.
  const samples = body => Array.from({ length: 61 }, (_, index) => (index / 60) * body.tiempo).map(time => [time, body.y(time), body.v(time)]);
  const series = [samples(mango), samples(hoja)];
  const chart = column => [
    { points: series[0].map(p => [p[0], p[column]]), color: C.tierra, label: tx('mango', 'mango') },
    { points: series[1].map(p => [p[0], p[column]]), color: C.verdeTexto, label: tx('hoja', 'hogue') },
  ];
  const speed = t > 0 && t < mango.tiempo ? Math.abs(mango.v(t)) : run.phase === 'idle' ? v0 : mango.velocidadFinal;

  const vertical = <StepSlider label={tx('Tirar hacia arriba a', 'Emombo yvate gotyo')} value={v0} min={0} max={libre ? 30 : 15} step={1} unit="m/s" onChange={change(setV0)} />;

  return <SimShell
    simple={simple}
    label={tx('Caída de un mango y una hoja', 'Mango ha hogue ho’a')}
    scene={<Scene height={sceneHeight} label={run.phase === 'idle'
      ? tx(`Un mango y una hoja a ${num(altura, 1)} m de altura, ${aire ? 'con aire' : 'sin aire'}.`, `Mango ha hogue ${num(altura, 1)} m yvate, ${aire ? 'aire reheve' : 'aire’ỹre'}.`)
      : tx(`Mango a ${num(mango.y(t), 1)} m y hoja a ${num(hoja.y(t), 1)} m del piso.`, `Mango ${num(mango.y(t), 1)} m ha hogue ${num(hoja.y(t), 1)} m yvy ári.`)}>
      {({ w, h }) => <Orchard w={w} h={h} altura={altura} fall={fall} t={t} air={aire} tx={tx} />}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Tiempo', 'Tiempo'), value: num(t, run.done ? 2 : 1), unit: 's' },
      { label: tx('Altura del mango', 'Mango yvatekue'), value: num(mango.y(t), 1), unit: 'm' },
      { label: landed ? tx('Rapidez al llegar', 'Og̃uahẽvo pya’ekue') : tx('Rapidez del mango', 'Mango pya’ekue'), value: num(speed, 1), unit: 'm/s' },
    ]}
    actions={<RunButtons run={run} onStart={start} label={v0 > 0 ? tx('Tirar', 'Emombo') : tx('Soltar', 'Eheja')} />}
    controls={<>
      <StepSlider label={tx('Altura', 'Yvatekue')} value={altura} min={1} max={libre ? 30 : 20} step={0.1} unit="m" onChange={change(setAltura)} />
      {libre && vertical}
      <Choice label={tx('¿Hay aire?', '¿Oĩ aire?')} value={aire ? 'con' : 'sin'} onChange={value => { setAir(value === 'con'); run.reset(); }}
        options={moon ? [{ id: 'sin', label: tx('Sin aire (Luna)', 'Aire’ỹre (Jasy)') }] : [{ id: 'sin', label: tx('Sin aire', 'Aire’ỹre') }, { id: 'con', label: tx('Con aire', 'Aire reheve') }]} />
    </>}
    advanced={<>
      {!libre && vertical}
      <Choice label={tx('¿Dónde?', '¿Moõpa?')} value={place} onChange={change(setPlace)}
        options={[{ id: 'tierra', label: tx('Tierra (g = 9,8)', 'Yvy (g = 9,8)') }, { id: 'luna', label: tx('Luna (g = 1,62)', 'Jasy (g = 1,62)') }]} />
    </>}
    sums={aire
      ? <p>{tx('Con aire no alcanza una cuenta corta: la resistencia cambia con la velocidad.', 'Aire reheve ndaha’éi cuenta mbyky: resistencia iñambue velocidad ndive.')}</p>
      : v0 > 0
        ? <><p><b>h_máx = h + v₀² ÷ (2·g)</b></p><p>{num(altura, 1)} + {num(v0)}² ÷ (2 · {num(g)}) = {num(mango.alturaMaxima)} m</p><p><b>v_final = √(v₀² + 2·g·h)</b> = {num(mango.velocidadFinal)} m/s</p></>
        : <><p><b>t = √(2·h ÷ g)</b></p><p>t = √(2 · {num(altura, 1)} ÷ {num(g)}) = {num(mango.tiempo)} s</p><p><b>v = g·t</b> = {num(mango.velocidadFinal)} m/s</p></>}
    graphs={<>
      <LineChart title={tx('Altura y tiempo', 'Yvatekue ha tiempo')} xLabel="t (s)" yLabel="y (m)" xMax={duration} yMax={mango.alturaMaxima * 1.1} series={chart(1)} upTo={t} marker={[[t, mango.y(t), C.tierra], [t, hoja.y(t), C.verdeTexto]]} />
      <LineChart title={tx('Velocidad y tiempo (positivo: hacia arriba)', 'Velocidad ha tiempo (positivo: yvate)')} xLabel="t (s)" yLabel="v (m/s)" xMax={duration} yMin={-mango.velocidadFinal * 1.1} yMax={Math.max(v0, 1) * 1.1} series={chart(2)} upTo={t} />
    </>}
    note={tx('El mango y la hoja están dibujados más grandes. Sin aire, la masa no cambia el tiempo de caída.', 'Mango ha hogue ojedibuha tuichave. Aire’ỹre, masa ndomoambuéi ho’a tiempo.')}
  />;
}
