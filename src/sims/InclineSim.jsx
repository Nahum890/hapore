// Carretilla en una rampa: ¿con qué fuerza sube a velocidad constante?
// Las dos masas con polea (Atwood) quedan en «Más opciones».
import { useState } from 'react';
import { Toggle, num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, Vector, useReport, useRun } from './RouteKit.jsx';
import { C, Person, Wheelbarrow } from './art.jsx';
import { atwood, loQuePaso, rampa, rampaReading, recorridoRampa } from './physics/incline.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
// En pantallas angostas la escena es más alta: el diagrama de fuerzas va arriba
// y la carretilla abajo, sin taparse.
const sceneHeight = w => clamp(Math.round(w * 0.76), 288, 380);
const LENGTH = 6.3; // largo dibujado de la rampa, en metros
const OFFSET = 2.2; // lugar para la persona: el recorrido arranca acá
const V0 = 0.8; // m/s con los que ya viene subiendo

/** Diagrama de cuerpo libre: las fuerzas sobre la carretilla, a escala. */
function Forces({ x, y, size, angulo, r, friction, parts }) {
  const tx = useTx();
  const rad = (angulo * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const scale = size / Math.max(r.fuerza, r.peso, 1);
  const tip = (ux, uy, value, extra = 0) => ({ x: x + ux * (value * scale + extra), y: y + uy * (value * scale + extra) });
  const down = friction < 0;
  const F = tip(cos, -sin, r.fuerza);
  const P = tip(0, 1, r.peso);
  const N = tip(-sin, -cos, r.normal);
  // El rozamiento hacia arriba y Px van corridos un poco para no taparse con F.
  const shift = { x: x + sin * 9, y: y + cos * 9 };
  const from = down ? { x, y } : shift;
  const reach = Math.abs(friction) * scale;
  const fr = { x: from.x + (down ? -cos : cos) * reach, y: from.y + (down ? sin : -sin) * reach };
  const Px = { x: shift.x - cos * r.paralela * scale, y: shift.y + sin * r.paralela * scale };
  const Py = tip(sin, cos, r.normal);
  return <g>
    <Tag x={10} y={18} anchor="start" small>{tx('Fuerzas en la carretilla', 'Fuerza-kuéra carretilla-pe')}</Tag>
    <path d={`M${x - 34 * cos} ${y + 34 * sin}L${x + 34 * cos} ${y - 34 * sin}`} stroke={C.borde} strokeWidth="2" strokeDasharray="4 4" />
    {parts && <>
      <Vector x1={shift.x} y1={shift.y} x2={Px.x} y2={Px.y} color={C.turquesa} dashed width={3} />
      <Vector x1={x} y1={y} x2={Py.x} y2={Py.y} color={C.turquesa} dashed width={3} />
      <Tag x={Px.x - 4} y={Px.y + 17} anchor="end">Px {num(r.paralela, 0)} N</Tag>
      <Tag x={Py.x + 6} y={Py.y + 6} anchor="start">Py {num(r.normal, 0)} N</Tag>
    </>}
    <Vector x1={x} y1={y} x2={P.x} y2={P.y} color={C.noche} />
    <Tag x={P.x - 5} y={P.y + 13} anchor="end">P {num(r.peso, 0)} N</Tag>
    <Vector x1={x} y1={y} x2={N.x} y2={N.y} color={C.azul} />
    <Tag x={N.x - 6} y={N.y} anchor="end" color={C.azulTexto}>N {num(r.normal, 0)} N</Tag>
    {Math.abs(friction) > 0.5 && <>
      <Vector x1={from.x} y1={from.y} x2={fr.x} y2={fr.y} color={C.violeta} head={8} />
      <Tag x={fr.x + (down ? -6 : 8)} y={fr.y + (down ? -2 : 13)} anchor={down ? 'end' : 'start'} color={C.violetaTexto}>fr {num(Math.abs(friction), 0)} N</Tag>
    </>}
    {r.fuerza > 0 && <>
      <Vector x1={x} y1={y} x2={F.x} y2={F.y} color={C.tierra} width={5} head={9} />
      <Tag x={F.x + 7} y={F.y + 2} anchor="start" color={C.tierra}>F {num(r.fuerza, 0)} N</Tag>
    </>}
    <circle cx={x} cy={y} r="6" fill={C.naranja} stroke={C.noche} strokeWidth="1.5" />
  </g>;
}

function RampScene({ w, h, angulo, r, s, v, parts, masa }) {
  const tx = useTx();
  const rad = (angulo * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const ground = h - 24;
  const k = Math.min((w - 24) / (0.6 + LENGTH * cos + 0.8), (ground - 62) / (LENGTH * sin + 1.9));
  const x0 = 12 + 0.6 * k;
  const along = d => ({ x: x0 + d * cos * k, y: ground - d * sin * k });
  const top = along(LENGTH);
  const wheel = along(OFFSET + s);
  const step = Math.max(30, 0.8 * k);
  // El diagrama queda arriba a la izquierda, sin montarse sobre la carretilla.
  const forceSize = clamp(w * 0.16, 50, 72);

  // Rozamiento: en contra del movimiento; quieta, lo que haga falta para no moverse.
  const still = Math.abs(v) < 1e-3;
  const friction = still ? clamp(r.paralela - r.fuerza, -r.rozamiento, r.rozamiento) : v > 0 ? -r.rozamiento : r.rozamiento;

  return <g>
    <rect x="0" y={ground} width={w} height={h - ground} fill={C.tierra} />
    {/* plataforma de ladrillos y tablón */}
    <path d={`M${top.x} ${top.y}h${step}V${ground}h${-step}z`} fill={C.tierra} />
    {[0.25, 0.5, 0.75].map(f => <path key={f} d={`M${top.x} ${top.y + (ground - top.y) * f}h${step}`} stroke={C.crema} strokeWidth="1.5" />)}
    <path d={`M${x0} ${ground}L${top.x} ${top.y}V${ground}z`} fill={C.arena} />
    <path d={`M${x0} ${ground}L${top.x} ${top.y}`} stroke={C.ambar} strokeWidth="7" strokeLinecap="round" />

    <g transform={`translate(${wheel.x} ${wheel.y}) rotate(${-angulo})`}>
      <Person x={-2.1 * k} y={0} s={k} pose="empuja" />
      <Wheelbarrow x={0} y={0} s={k} giro={(s / 0.22) * (180 / Math.PI)} />
    </g>
    {/* El ángulo va encima de la persona para que no lo tape. */}
    <path d={`M${x0 + 34} ${ground}a34 34 0 0 0 ${34 * (cos - 1)} ${-34 * sin}`} fill="none" stroke={C.noche} strokeWidth="2" />
    <Tag x={x0 + 42} y={ground - 6} anchor="start">{num(angulo)}°</Tag>
    <Tag x={clamp(wheel.x, 56, w - 56)} y={h - 7} color={C.crema} plain>{tx('carga', 'kárga')} {num(masa)} kg</Tag>

    <Forces x={clamp(w * 0.3, 92, 150)} y={38 + forceSize} size={forceSize} angulo={angulo} r={r} friction={friction} parts={parts} />
    <Tag x={w - 10} y={20} anchor="end" color={C.verdeTexto}>v = {num(Math.abs(v), 1)} m/s{v < -0.01 ? ' ↓' : ''}</Tag>
  </g>;
}

function Atwood({ m1, m2 }) {
  const tx = useTx();
  const data = atwood({ m1, m2 });
  return <Scene height={200} label={tx(`Dos masas con polea: ${num(m1)} kg y ${num(m2)} kg. Aceleración ${num(data.aceleracion)} m/s².`, `Mokõi masa polea reheve: ${num(m1)} kg ha ${num(m2)} kg. Aceleración ${num(data.aceleracion)} m/s².`)}>
    {({ w }) => {
      const cx = w / 2;
      const lift = data.baja === 'izquierda' ? 16 : data.baja === 'derecha' ? -16 : 0;
      const box = (x, y, m, color) => <g><path d={`M${cx + x} 34V${y}`} stroke={C.noche} strokeWidth="2" /><rect x={cx + x - 24} y={y} width="48" height="40" rx="4" fill={color} /><Tag x={cx + x} y={y + 58}>{num(m)} kg</Tag></g>;
      return <g>
        <path d={`M${cx} 0V34`} stroke={C.noche} strokeWidth="4" />
        <circle cx={cx} cy="34" r="30" fill="none" stroke={C.noche} strokeWidth="5" />
        <circle cx={cx} cy="34" r="4" fill={C.noche} />
        {box(-30, 92 + lift, m1, C.naranja)}
        {box(30, 92 - lift, m2, C.azul)}
        {data.baja && <Vector x1={cx + (data.baja === 'izquierda' ? -72 : 72)} y1={92} x2={cx + (data.baja === 'izquierda' ? -72 : 72)} y2={140} color={C.violeta} />}
        {data.baja && <Tag x={cx + (data.baja === 'izquierda' ? -78 : 78)} y={84} color={C.violetaTexto}>a</Tag>}
      </g>;
    }}
  </Scene>;
}

export default function InclineSim({ onReading, simple = true }) {
  const tx = useTx();
  const [angulo, setAngulo] = useState(15);
  const [fuerza, setFuerza] = useState(200);
  const [masa, setMasa] = useState(50);
  const [mu, setMu] = useState(0.1);
  const [parts, setParts] = useState(false);
  const [pulley, setPulley] = useState(false);
  const [m1, setM1] = useState(6);
  const [m2, setM2] = useState(4);

  const r = rampa({ masa, angulo, mu, fuerza });
  const track = recorridoRampa(r, { v0: V0 });
  const report = useReport(onReading);
  const run = useRun({ duration: track.duracion, playback: Math.max(1.2, track.duracion), onFinish: () => report(rampaReading(r)), onReset: report.clear });
  const now = track.at(run.time);
  const change = setter => value => { run.reset(); setter(value); };

  const done = run.done;
  const close = Math.abs(fuerza - r.fuerzaConstante) <= 0.05 * r.fuerzaConstante;
  const paso = loQuePaso(r, track);
  const stops = done && paso === 'frena' && track.at(track.duracion).v === 0;
  const F = num(fuerza, 0);
  const tone = done ? (r.estado === 'constante' ? 'bien' : close ? 'casi' : null) : null;
  const sentence = !done
    ? (run.phase === 'idle'
      ? tx('La carretilla sube a 0,8 m/s. Elegí la fuerza: ¿sigue igual?', 'Carretilla ojupi 0,8 m/s-pe. Eiporavo fuerza: ¿osegípa upéicha?')
      : tx('Mirá la velocidad: ¿cambia o se mantiene?', 'Ehecha velocidad: ¿okambia térã opyta upéicha?'))
    : r.estado === 'constante'
      ? (Math.abs(r.aceleracion) < 0.005
        ? tx(`Con ${F} N la carretilla sube pareja: velocidad constante.`, `${F} N reheve carretilla ojupi peteĩcha: velocidad constante.`)
        : tx(`Con ${F} N la carretilla sube casi pareja: la velocidad cambia muy poquito.`, `${F} N reheve carretilla ojupi haimete peteĩcha: velocidad okambia sa’imi.`))
      : r.estado === 'acelera'
        ? (close
          ? tx(`¡Casi! Con ${F} N sobra muy poquito: va un poco más rápido cada vez.`, `¡Haimete! ${F} N reheve sa’imi hemby: oho pya’evévo sa’imi.`)
          : tx(`Con ${F} N sobra fuerza: la carretilla va cada vez más rápido.`, `${F} N reheve hetaiterei fuerza: carretilla oho pya’eve ohóvo.`))
        : paso === 'vuelve'
          ? tx(`Con ${F} N no alcanza: frena y vuelve para abajo.`, `${F} N reheve ndohupytýi: opyta ha ojevy iguýpe gotyo.`)
          : (close
            ? tx(`¡Casi! Con ${F} N falta muy poquito: se va frenando.`, `¡Haimete! ${F} N reheve sa’imi ofalta: opyta ohóvo.`)
            : tx(`Con ${F} N falta fuerza: la carretilla se va frenando${stops ? ' y se queda parada' : ''}.`, `${F} N reheve ofalta fuerza: carretilla opyta ohóvo${stops ? ' ha opyta pya’ete' : ''}.`));

  const { aceleracion } = r;
  const speedSeries = Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * track.duracion; return [t, track.at(t).v]; });

  return <SimShell
    simple={simple}
    label={tx('Carretilla en la rampa', 'Carretilla rampa-pe')}
    scene={<Scene height={sceneHeight} label={tx(
      `Rampa de ${num(angulo)} grados. Una persona empuja una carretilla de ${num(masa)} kg con ${F} N; el peso es ${num(r.peso, 0)} N.`,
      `Rampa ${num(angulo)} grado. Peteĩ tapicha omyaña carretilla ${num(masa)} kg ${F} N reheve; peso ha’e ${num(r.peso, 0)} N.`)}>
      {({ w, h }) => <RampScene w={w} h={h} angulo={angulo} r={r} s={now.s} v={now.v} parts={parts} masa={masa} />}
    </Scene>}
    sentence={sentence}
    tone={tone}
    facts={[
      { label: now.v < -0.01 ? tx('Velocidad (bajando)', 'Velocidad (oguejy)') : tx('Velocidad', 'Velocidad'), value: num(Math.abs(now.v), 2), unit: 'm/s' },
      { label: tx('Aceleración', 'Aceleración'), value: done ? num(aceleracion, 2) : '—', unit: 'm/s²' },
      { label: tx('Peso de la carga', 'Kárga peso'), value: num(r.peso, 0), unit: 'N' },
    ]}
    actions={<RunButtons run={run} label={tx('Empujar', 'Emyaña')} again={tx('Probar otra vez', 'Eha’ã jey')} />}
    controls={<>
      <StepSlider label={tx('Fuerza con que empujás', 'Fuerza remyañaha')} value={fuerza} min={0} max={800} step={1} unit="N" onChange={change(setFuerza)} />
      <StepSlider label={tx('Inclinación de la rampa', 'Rampa inclinación')} value={angulo} min={5} max={30} step={1} unit="°" onChange={change(setAngulo)} />
      <StepSlider label={tx('Carga', 'Kárga')} value={masa} min={20} max={100} step={5} unit="kg" onChange={change(setMasa)} />
    </>}
    advanced={<>
      <StepSlider label={tx('Rozamiento (μ)', 'Rozamiento (μ)')} value={mu} min={0} max={0.3} step={0.05} onChange={change(setMu)} />
      <Toggle label={tx('Ver las partes del peso (Px y Py)', 'Ehecha peso pehẽngue (Px ha Py)')} checked={parts} onChange={setParts} />
      <Toggle label={tx('Dos masas con polea (Atwood)', 'Mokõi masa polea reheve (Atwood)')} checked={pulley} onChange={setPulley} />
      {pulley && <>
        <StepSlider label={tx('Masa de la izquierda', 'Masa asu gotyo')} value={m1} min={1} max={10} step={1} unit="kg" onChange={setM1} />
        <StepSlider label={tx('Masa de la derecha', 'Masa akatúa gotyo')} value={m2} min={1} max={10} step={1} unit="kg" onChange={setM2} />
        <Atwood m1={m1} m2={m2} />
        <p>{atwood({ m1, m2 }).baja
          ? tx(`Baja la masa más grande con a = ${num(atwood({ m1, m2 }).aceleracion)} m/s²; la tensión de la cuerda es ${num(atwood({ m1, m2 }).tension, 1)} N.`, `Oguejy masa tuichavéva a = ${num(atwood({ m1, m2 }).aceleracion)} m/s² reheve; cuerda tensión ha’e ${num(atwood({ m1, m2 }).tension, 1)} N.`)
          : tx('Masas iguales: no se acelera.', 'Masa peteĩcha: ndoaceleráiri.')}</p>
      </>}
    </>}
    sums={<>
      <p><b>P = m·g</b> = {num(masa)} · 9,8 = {num(r.peso, 0)} N</p>
      <p><b>N = P·cos θ</b> = {num(r.normal, 0)} N &nbsp; <b>fr = μ·N</b> = {num(r.rozamiento, 1)} N</p>
      <p><b>{tx('Para subir pareja', 'Ojupi hag̃ua peteĩcha')}:</b> F = P·sen θ + fr = {num(r.paralela, 1)} + {num(r.rozamiento, 1)} = {num(r.fuerzaConstante, 1)} N</p>
      <p><b>a = (F − {num(r.fuerzaConstante, 1)}) ÷ m</b> = {num(aceleracion, 2)} m/s²</p>
    </>}
    graphs={<LineChart title={tx('Velocidad en el tiempo', 'Velocidad tiempo rupi')} xLabel="t (s)" yLabel="v (m/s)" xMax={track.duracion} upTo={run.time}
      series={[{ points: speedSeries, color: C.verde }]} marker={run.phase === 'idle' ? [] : [[run.time, now.v, C.verde]]} />}
    note={tx(`La fuerza empuja paralela a la rampa. Rozamiento μ = ${num(mu, 2)}.`, `Fuerza omyaña rampa paralelo-pe. Rozamiento μ = ${num(mu, 2)}.`)}
  />;
}
