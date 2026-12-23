// Fuerzas paralelas: dos personas llevan un palo con una bolsa colgada.
// En equilibrio horizontal, la que está más cerca de la bolsa sostiene más.
import { useState } from 'react';
import { num, useTx } from './SimKit.jsx';
import { LineChart, Scene, SimShell, StepSlider, Tag, Vector, useReport } from './RouteKit.jsx';
import { Bag, C, Person } from './art.jsx';
import { palo, paloReading } from './physics/parallel.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.86), 280, 390);

function Pole({ w, h, largo, posicion, masa, data }) {
  const ground = h - 34;
  const s = Math.min((w - 24) / (largo + 0.9), (ground - 58) / 2.05);
  const left = w / 2 - (largo * s) / 2, right = w / 2 + (largo * s) / 2;
  const bagX = left + posicion * s;
  const poleY = ground - 1.38 * s;
  const size = 22 + (18 * masa) / 40;
  const rope = 10;
  const bagBottom = poleY + rope + size;
  const k = 58 / data.peso; // P siempre mide 58 px; los apoyos, en proporción
  const inset = Math.min(0.22 * s, (right - left) / 4);
  const arrows = [
    { x: left + inset, value: data.apoyoIzquierdo, name: 'F₁', anchor: 'start', dx: 7 },
    { x: right - inset, value: data.apoyoDerecho, name: 'F₂', anchor: 'end', dx: -7 },
  ];
  return <g>
    <rect x="0" y={ground} width={w} height={h - ground} fill={C.tierra} />
    <Person x={left} y={ground} s={s} pose="carga" shirt={C.azul} />
    <Person x={right} y={ground} s={s} pose="carga" shirt={C.verde} flip />
    <path d={`M${left - 0.3 * s} ${poleY}H${right + 0.3 * s}`} stroke={C.ambar} strokeWidth="8" strokeLinecap="round" />
    <Bag x={bagX} y={poleY} rope={rope} size={size} />

    {arrows.map(a => <g key={a.name}>
      {a.value > 0.05 && <Vector x1={a.x} y1={poleY - 6} x2={a.x} y2={poleY - 6 - a.value * k} color={C.azulTexto} />}
      <Tag x={clamp(a.x + a.dx, 40, w - 40)} y={Math.max(16, poleY - 10 - a.value * k)} anchor={a.anchor} color={C.azulTexto}>{a.name} = {num(a.value, 0)} N</Tag>
    </g>)}
    <Vector x1={bagX} y1={bagBottom} x2={bagX} y2={bagBottom + 58} color={C.noche} />
    <Tag x={bagX > w * 0.62 ? bagX - 14 : bagX + 8} y={bagBottom + 54} anchor={bagX > w * 0.62 ? 'end' : 'start'}>P = {num(data.peso, 0)} N</Tag>

    {[[left, bagX, posicion], [bagX, right, largo - posicion]].map(([a, b, value], i) => b - a > 1 && <g key={i}>
      <path d={`M${a} ${ground + 9}H${b}M${a} ${ground + 4}v10M${b} ${ground + 4}v10`} stroke={C.crema} strokeWidth="1.5" />
      {b - a > 30 && <Tag x={(a + b) / 2} y={ground + 28} color={C.crema} plain>{num(value, 2)} m</Tag>}
    </g>)}
  </g>;
}

export default function ParallelSim({ onReading, simple = true }) {
  const tx = useTx();
  const [largo, setLargo] = useState(2);
  const [posicion, setPosicion] = useState(0.5);
  const [masa, setMasa] = useState(20);
  const data = palo({ masa, largo, posicion });
  const report = useReport(onReading, 350);
  const update = next => {
    const values = { masa, largo, posicion, ...next };
    values.posicion = Math.min(values.posicion, values.largo);
    setMasa(values.masa);
    setLargo(values.largo);
    setPosicion(values.posicion);
    report(paloReading(palo(values)));
  };

  const F1 = num(data.apoyoIzquierdo, 0), F2 = num(data.apoyoDerecho, 0);
  const centered = Math.abs(posicion - largo / 2) < 1e-6;
  const sentence = centered
    ? tx(`La bolsa está en el medio: cada persona sostiene la mitad, ${F1} N.`, `Bolsa oĩ mbytépe: káda tapicha ogueraha mbytére, ${F1} N.`)
    : posicion <= 0 || posicion >= largo
      ? tx(`La bolsa está sobre el hombro de ${posicion <= 0 ? 'la izquierda' : 'la derecha'}: esa persona sostiene todo, ${num(data.peso, 0)} N.`, `Bolsa oĩ ${posicion <= 0 ? 'asu' : 'akatúa'} gotyo ati’y ári: upe tapicha ogueraha opavave, ${num(data.peso, 0)} N.`)
      : tx(`La persona de la izquierda sostiene ${F1} N y la de la derecha, ${F2} N.`, `Asu gotyo oĩva ogueraha ${F1} N ha akatúa gotyo oĩva ${F2} N.`);

  const line = side => Array.from({ length: 21 }, (_, i) => { const x = (i / 20) * largo; return [x, palo({ masa, largo, posicion: x })[side]]; });

  return <SimShell
    simple={simple}
    label={tx('Palo con una bolsa', 'Yvyra bolsa reheve')}
    scene={<Scene height={sceneHeight} label={tx(
      `Dos personas sostienen un palo de ${num(largo)} m. La bolsa de ${num(masa)} kg cuelga a ${num(posicion, 2)} m de la izquierda. Apoyo izquierdo ${F1} N, derecho ${F2} N.`,
      `Mokõi tapicha ogueraha yvyra ${num(largo)} m. Bolsa ${num(masa)} kg oĩ ${num(posicion, 2)} m asu gotyo-gui. Apoyo asu ${F1} N, akatúa ${F2} N.`)}>
      {({ w, h }) => <Pole w={w} h={h} largo={largo} posicion={posicion} masa={masa} data={data} />}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Apoyo izquierdo', 'Apoyo asu gotyo'), value: F1, unit: 'N' },
      { label: tx('Apoyo derecho', 'Apoyo akatúa gotyo'), value: F2, unit: 'N' },
      { label: tx('Peso de la bolsa', 'Bolsa peso'), value: num(data.peso, 0), unit: 'N' },
    ]}
    controls={<>
      <StepSlider label={tx('¿Dónde cuelga la bolsa? (desde la izquierda)', '¿Moõpa oĩ bolsa? (asu gotyo-gui)')} value={posicion} min={0} max={largo} step={0.05} unit="m" onChange={value => update({ posicion: value })} />
      <StepSlider label={tx('Masa de la bolsa', 'Bolsa masa')} value={masa} min={2} max={40} step={1} unit="kg" onChange={value => update({ masa: value })} />
    </>}
    advanced={<>
      <StepSlider label={tx('Largo del palo', 'Yvyra pukukue')} value={largo} min={1} max={3} step={0.5} unit="m" onChange={value => update({ largo: value })} />
      <p>{tx(`Momentos desde el hombro izquierdo: F₂ gira hacia un lado (${F2} N · ${num(largo)} m) y el peso, hacia el otro (${num(data.peso, 0)} N · ${num(posicion, 2)} m). Se equilibran.`, `Momento asu gotyo ati’y guive: F₂ ombojere peteĩ gotyo (${F2} N · ${num(largo)} m) ha peso ambue gotyo (${num(data.peso, 0)} N · ${num(posicion, 2)} m). Ojoajura.`)}</p>
    </>}
    sums={<>
      <p><b>P = m·g</b> = {num(masa)} · 9,8 = {num(data.peso, 0)} N</p>
      <p><b>F₂·L = P·x</b> → F₂ = {num(data.peso, 0)} · {num(posicion, 2)} ÷ {num(largo)} = {num(data.apoyoDerecho, 1)} N</p>
      <p><b>F₁ + F₂ = P</b> → F₁ = {num(data.peso, 0)} − {num(data.apoyoDerecho, 1)} = {num(data.apoyoIzquierdo, 1)} N</p>
    </>}
    graphs={<LineChart title={tx('Cuánto sostiene cada persona según dónde está la bolsa', 'Mboy ogueraha káda tapicha bolsa oĩháicha')} xLabel="x (m)" yLabel="F (N)" xMax={largo}
      series={[{ points: line('apoyoIzquierdo'), color: C.azul, label: tx('Izquierda', 'Asu') }, { points: line('apoyoDerecho'), color: C.verde, label: tx('Derecha', 'Akatúa') }]}
      marker={[[posicion, data.apoyoIzquierdo, C.azul], [posicion, data.apoyoDerecho, C.verde]]} />}
    note={tx('El palo está horizontal y quieto. No contamos el peso del palo.', 'Yvyra oĩ yvy ndive paralelo ha opyta. Ndoroipapái yvyra peso.')}
  />;
}
