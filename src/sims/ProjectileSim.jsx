// Movimiento parabólico sin aire, con la misma escala en x e y (la curva no se
// deforma). Modo `penal`: el problema del penal (PenaltySim.jsx).
import { useState } from 'react';
import { Choice, Toggle, niceStep, num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, Vector, useReport, useRun } from './RouteKit.jsx';
import { Ball, C, Person } from './art.jsx';
import PenaltySim from './PenaltySim.jsx';
import { G } from './physics/common.js';
import { alcanceMaximo, tiro, tiroReading } from './physics/projectile.js';

const PLANETS = { tierra: G, luna: 1.62, marte: 3.71 };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.68), 226, 350);
const shotKey = shot => `${shot.velocidad}-${shot.angulo}-${shot.altura}-${shot.g}`;

function Field({ w, h, flight, t, done, shots, compare, parts, planet, running }) {
  const tx = useTx();
  const ground = h - 34;
  const left = 40;
  const reach = Math.max(alcanceMaximo(flight.velocidad, flight.altura, flight.g) * 1.06, 6);
  const rise = Math.max(flight.altura + (flight.velocidad ** 2) / (2 * flight.g), 2.6);
  const s = Math.min((w - left - 14) / reach, (ground - 24) / rise);
  const X = m => left + m * s;
  const Y = m => ground - m * s;
  const trace = (f, until = f.tiempo) => Array.from({ length: 61 }, (_, i) => (i / 60) * until)
    .map((time, i) => `${i ? 'L' : 'M'}${X(f.x(time)).toFixed(1)} ${Y(Math.max(0, f.y(time))).toFixed(1)}`).join('');
  const now = { x: flight.x(t), y: Math.max(0, flight.y(t)), vy: flight.vyEn(t) };
  const gridStep = niceStep(reach, w < 420 ? 4 : 7);
  const marks = [];
  for (let m = gridStep; m <= (w - left - 20) / s + 1e-9; m += gridStep) marks.push(Number(m.toFixed(6)));
  const groundColor = planet === 'tierra' ? C.verde : planet === 'marte' ? C.tierra : C.borde;
  const personScale = Math.max(s, 15);
  const rad = (flight.angulo * Math.PI) / 180;
  const launch = 20 + flight.velocidad * 1.6;
  const k = 46 / Math.max(flight.velocidad, 10);
  const idle = !running && !done && t === 0;
  const ball = { x: X(now.x), y: Y(now.y) };
  const apex = flight.vy > 0 ? flight.vy / flight.g : 0;
  const other = compare ? tiro({ ...flight, angulo: 90 - flight.angulo }) : null;
  // Marcas a intervalos iguales de tiempo: a lo ancho quedan parejas; a lo alto, no.
  const every = niceStep(flight.tiempo, 8);
  const strobe = [];
  for (let i = 1; i * every <= t + 1e-9 && i * every < flight.tiempo; i += 1) strobe.push(i * every);
  return <g>
    <rect x="0" y={ground} width={w} height={h - ground} fill={groundColor} />
    {marks.map(m => <g key={m}>
      <path d={`M${X(m)} ${ground}v7`} stroke={C.noche} strokeWidth="2" />
      <Tag x={X(m)} y={ground + 23} small color={C.noche}>{num(m)} m</Tag>
    </g>)}
    {flight.altura > 0 && <g>
      <rect x="0" y={Y(flight.altura)} width={X(0) + 4} height={ground - Y(flight.altura)} fill={C.tierra} />
      <path d={`M0 ${(Y(flight.altura) + ground) / 2}H${X(0) + 4}`} stroke={C.durazno} strokeWidth="2" />
      <Tag x={4} y={Y(flight.altura) - personScale * 1.75 - 8} anchor="start" small>{num(flight.altura)} m</Tag>
    </g>}
    <Person x={X(0) - personScale * 0.5} y={Y(flight.altura)} s={personScale} pose="patea" albirroja shirt={C.tierra} pants={C.azul} />
    {shots.map(shot => {
      const f = tiro(shot);
      return <g key={shotKey(shot)}>
        <path d={trace(f)} fill="none" stroke={C.noche} strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" opacity=".45" />
        <Tag x={X(f.alcance)} y={ground - 8} small color={C.texto2}>{num(shot.angulo)}°</Tag>
      </g>;
    })}
    {other && !idle && <path d={trace(other)} fill="none" stroke={C.violeta} strokeWidth="3" strokeDasharray="8 6" />}
    {other && done && <Tag x={X(other.x(other.vy / other.g))} y={Y(other.alturaMaxima) - 7} color={C.violetaTexto} small>{num(other.angulo)}°</Tag>}
    {t > 0 && <path d={trace(flight, t)} fill="none" stroke={C.noche} strokeWidth="3" strokeLinecap="round" />}
    {strobe.map(time => <circle key={time} cx={X(flight.x(time))} cy={Y(Math.max(0, flight.y(time)))} r="4.5" fill={C.azul} stroke={C.crema} strokeWidth="1.5" />)}
    {done && strobe.length > 0 && <Tag x={w - 8} y={18} anchor="end" small color={C.texto2}>{tx('una marca cada', 'peteĩ marca káda')} {num(every)} s</Tag>}
    {idle && <g>
      <path d={`M${X(0) + 30} ${Y(flight.altura) - 8}A30 30 0 0 0 ${X(0) + 30 * Math.cos(rad)} ${Y(flight.altura) - 8 - 30 * Math.sin(rad)}`} fill="none" stroke={C.noche} strokeWidth="2" />
      <Vector x1={X(0)} y1={Y(flight.altura) - 8} x2={X(0) + launch * Math.cos(rad)} y2={Y(flight.altura) - 8 - launch * Math.sin(rad)} color={C.verdeTexto} />
      <Tag x={X(0) + launch * Math.cos(rad) + 6} y={Y(flight.altura) - 14 - launch * Math.sin(rad)} anchor="start" color={C.verdeTexto}>{num(flight.angulo)}° · {num(flight.velocidad)} m/s</Tag>
    </g>}
    {done && <g>
      {flight.alturaMaxima > flight.altura + 0.05 && <>
        <path d={`M${X(flight.x(apex))} ${Y(flight.alturaMaxima)}V${ground}`} stroke={C.ambar} strokeWidth="2" strokeDasharray="4 4" />
        <Tag x={X(flight.x(apex))} y={Y(flight.alturaMaxima) - 14} color={C.ambarTexto}>H = {num(flight.alturaMaxima, 1)} m</Tag>
      </>}
      <path d={`M${X(flight.alcance)} ${ground}v-26`} stroke={C.noche} strokeWidth="2.5" />
      <path d={`M${X(flight.alcance)} ${ground - 26}h-16l4 6-4 6h16z`} fill={C.naranja} />
      <Tag x={Math.min(X(flight.alcance), w - 6)} y={ground - 32} anchor={X(flight.alcance) > w - 50 ? 'end' : 'middle'} color={C.tierra}>R = {num(flight.alcance, 1)} m</Tag>
    </g>}
    <Ball x={ball.x} y={ball.y - 6} r={6.5} spin={t * 300} />
    {running && <g>
      {parts && <Vector x1={ball.x} y1={ball.y - 6} x2={ball.x + flight.vx * k} y2={ball.y - 6} color={C.tierra} width={3} head={8} label="vx" at={{ x: ball.x + flight.vx * k + 4, y: ball.y - 2, anchor: 'start' }} />}
      {parts && Math.abs(now.vy) > 0.4 && <Vector x1={ball.x} y1={ball.y - 6} x2={ball.x} y2={ball.y - 6 - now.vy * k} color={C.azulTexto} width={3} head={8} label="vy" at={{ x: ball.x - 6, y: ball.y - 6 - now.vy * k + (now.vy > 0 ? 0 : 8), anchor: 'end' }} />}
      <Vector x1={ball.x} y1={ball.y - 6} x2={ball.x + flight.vx * k} y2={ball.y - 6 - now.vy * k} color={C.verdeTexto} width={3.5} head={9} label="v" at={{ x: ball.x + flight.vx * k + 9, y: ball.y - 10 - now.vy * k }} />
    </g>}
  </g>;
}

function Free({ onReading, simple }) {
  const tx = useTx();
  const [angulo, setAngulo] = useState(35);
  const [velocidad, setVelocidad] = useState(15);
  const [altura, setAltura] = useState(0);
  const [planet, setPlanet] = useState('tierra');
  const [compare, setCompare] = useState(false);
  const [parts, setParts] = useState(false);
  const [shots, setShots] = useState([]);
  const g = PLANETS[planet];
  const flight = tiro({ velocidad, angulo, altura, g });
  const shot = { velocidad, angulo, altura, g };
  const report = useReport(onReading);
  const run = useRun({
    duration: flight.tiempo,
    playback: Math.min(flight.tiempo, 8),
    onFinish: () => {
      report(tiroReading(flight));
      setShots(list => [...list.filter(item => shotKey(item) !== shotKey(shot)), shot].slice(-3));
    },
    onReset: report.clear,
  });
  const t = run.time;
  const change = setter => value => { setter(value); run.reset(); };
  const previous = shots.filter(item => item.g === g && !(run.phase !== 'idle' && shotKey(item) === shotKey(shot)));

  const sentence = run.done
    ? tx(`Con ${num(angulo)}°, la pelota cayó a ${num(flight.alcance, 1)} m y subió hasta ${num(flight.alturaMaxima, 1)} m.`, `${num(angulo)}° reheve, pelota ho’a ${num(flight.alcance, 1)} m-pe ha ojupi ${num(flight.alturaMaxima, 1)} m peve.`)
    : run.phase === 'idle'
      ? tx('Elegí el ángulo y la rapidez, y lanzá la pelota.', 'Eiporavo ángulo ha rapidez, ha emombo pelota.')
      : tx('Hacia adelante avanza siempre igual; hacia arriba se frena y al bajar se acelera.', 'Tenonde gotyo oho peteĩcha; ojupi aja mbegueve, oguejy aja pya’eve.');

  const samples = Array.from({ length: 61 }, (_, i) => (i / 60) * flight.tiempo);
  const rows = samples.map(time => [time, flight.y(time), flight.vyEn(time)]);

  return <SimShell
    simple={simple}
    label={tx('Pelota lanzada en parábola', 'Pelota oñemombóva parábola-pe')}
    scene={<Scene height={sceneHeight} label={run.done
      ? tx(`La pelota cayó a ${num(flight.alcance, 1)} m.`, `Pelota ho’a ${num(flight.alcance, 1)} m-pe.`)
      : tx(`Pelota lanzada a ${num(angulo)} grados y ${num(velocidad)} m/s${t > 0 ? `; va a ${num(flight.x(t), 1)} m y ${num(flight.y(t), 1)} m de altura` : ''}.`, `Pelota ${num(angulo)} grado ha ${num(velocidad)} m/s reheve${t > 0 ? `; oĩ ${num(flight.x(t), 1)} m-pe, ${num(flight.y(t), 1)} m yvate` : ''}.`)}>
      {({ w, h }) => <Field w={w} h={h} flight={flight} t={t} done={run.done} running={run.running || run.phase === 'paused'} shots={previous} compare={compare} parts={parts} planet={planet} />}
    </Scene>}
    sentence={compare && run.done && altura === 0 && angulo !== 45
      ? <>{sentence} {tx(`Con ${num(90 - angulo)}° cae en el mismo lugar.`, `${num(90 - angulo)}° reheve ho’a upépe avei.`)}</>
      : sentence}
    facts={[
      { label: run.done ? tx('Alcance', 'Alcance') : tx('Distancia', 'Distancia'), value: num(flight.x(t), 1), unit: 'm' },
      { label: run.done ? tx('Altura máxima', 'Altura máxima') : tx('Altura', 'Yvatekue'), value: num(run.done ? flight.alturaMaxima : Math.max(0, flight.y(t)), 1), unit: 'm' },
      { label: run.done ? tx('Tiempo de vuelo', 'Ovevekue') : tx('Tiempo', 'Tiempo'), value: num(t, run.done ? 2 : 1), unit: 's' },
    ]}
    actions={<RunButtons run={run} label={tx('Lanzar', 'Emombo')} again={tx('Lanzar otra vez', 'Emombo jey')} />}
    controls={<>
      <StepSlider label={tx('Ángulo', 'Ángulo')} value={angulo} min={5} max={85} step={1} unit="°" onChange={change(setAngulo)} />
      <StepSlider label={tx('Rapidez al salir', 'Rapidez osẽvo')} value={velocidad} min={5} max={35} step={1} unit="m/s" hint={tx(`Son ${num(velocidad * 3.6, 0)} km/h.`, `Ha’e ${num(velocidad * 3.6, 0)} km/h.`)} onChange={change(setVelocidad)} />
    </>}
    advanced={<>
      <StepSlider label={tx('Altura de salida', 'Osẽhápe yvatekue')} value={altura} min={0} max={20} step={1} unit="m" onChange={change(setAltura)} />
      <Choice label={tx('¿Dónde?', '¿Moõpa?')} value={planet} onChange={change(setPlanet)} options={[{ id: 'tierra', label: tx('Tierra', 'Yvy') }, { id: 'luna', label: tx('Luna', 'Jasy') }, { id: 'marte', label: 'Marte' }]} />
      {angulo !== 45 && <Toggle label={tx(`Comparar con ${num(90 - angulo)}°`, `Ñambojoja ${num(90 - angulo)}° ndive`)} checked={compare} onChange={setCompare} />}
      <Toggle label={tx('Ver vx y vy', 'Ehecha vx ha vy')} checked={parts} onChange={setParts} />
      {shots.length > 0 && <button type="button" className="sim-btn" onClick={() => { setShots([]); run.reset(); }}>{tx('Borrar los tiros anteriores', 'Embogue umi tiro tenondegua')}</button>}
    </>}
    sums={altura === 0
      ? <><p><b>R = v² · sen(2θ) ÷ g</b></p><p>R = {num(velocidad)}² · sen({num(2 * angulo)}°) ÷ {num(g)} = {num(flight.alcance, 2)} m</p><p><b>H = (v · sen θ)² ÷ (2·g)</b> = {num(flight.alturaMaxima, 2)} m</p></>
      : <><p><b>y = h + v·sen θ·t − ½·g·t²</b></p><p>{tx('Llega al piso cuando y = 0:', 'Og̃uahẽ yvýpe y = 0 jave:')} t = {num(flight.tiempo, 2)} s</p><p><b>R = v·cos θ·t</b> = {num(flight.alcance, 2)} m</p></>}
    graphs={<>
      <LineChart title={tx('Altura y tiempo', 'Yvatekue ha tiempo')} xLabel="t (s)" yLabel="y (m)" xMax={flight.tiempo} yMax={Math.max(flight.alturaMaxima, 1) * 1.12} series={[{ points: rows.map(r => [r[0], r[1]]), color: C.azul }]} upTo={t} marker={[[t, Math.max(0, flight.y(t)), C.azul]]} />
      <LineChart title={tx('vx no cambia; vy sí', 'vx ndokambiái; vy okambia')} xLabel="t (s)" yLabel="v (m/s)" xMax={flight.tiempo} yMin={Math.min(flight.vyEn(flight.tiempo), 0) * 1.1} yMax={Math.max(flight.vx, flight.vy, 1) * 1.15} upTo={t}
        series={[{ points: rows.map(r => [r[0], flight.vx]), color: C.tierra, label: 'vx' }, { points: rows.map(r => [r[0], r[2]]), color: C.azul, label: 'vy' }]} />
    </>}
    note={altura > 0
      ? tx('Saliendo desde arriba, el ángulo de mayor alcance es menor que 45°. Modelo sin aire.', 'Yvate guive osẽrõ, mombyryvéva ha’e peteĩ ángulo 45°-gui michĩva. Aire’ỹre.')
      : tx('45° da el mayor alcance solo si sale y llega a la misma altura, sin aire y con la misma rapidez.', '45° ome’ẽ alcance tuichavéva: osẽ ha og̃uahẽ peteĩ yvatekuépe, aire’ỹre ha peteĩ rapidez reheve.')}
  />;
}

export default function ProjectileSim({ mode, onReading, simple = true }) {
  if (mode === 'penal') return <PenaltySim onReading={onReading} simple={simple} />;
  return <Free onReading={onReading} simple={simple} />;
}
