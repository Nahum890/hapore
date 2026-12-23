// Subibaja: cada peso tiene un momento (fuerza × distancia al apoyo).
// Con la tabla trabada se arma la situación; al soltarla baja el lado de mayor momento.
import { useState } from 'react';
import { num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, Vector, useReport, useRun } from './RouteKit.jsx';
import { C } from './art.jsx';
import { subibaja, subibajaReading } from './physics/lever.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.66), 226, 340);
const HALF = 2.25; // media tabla, en metros
const PIVOT = 0.55; // altura del apoyo, en metros
const TILT = (Math.asin(PIVOT / HALF) * 180) / Math.PI;

/** Chico sentado en la tabla, mirando hacia el apoyo. Origen: donde se sienta. */
function Sitter({ x, y, s, mass, shirt, flip }) {
  const k = (s / 10) * Math.cbrt(mass / 45);
  return <g transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`}>
    <path d="M0 -1.1L3.2 -1.6L3.9 2.6" fill="none" stroke={C.noche} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M0 -1.2L-.2 -5.6" stroke={shirt} strokeWidth="3.6" strokeLinecap="round" />
    <path d="M0 -4.9L1.4 -3L3.3 -2.6" fill="none" stroke={C.piel} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="0" cy="-8" r="1.8" fill={C.piel} />
    <path d="M-1.85 -8.2a1.85 1.85 0 0 1 3.7 0z" fill={C.noche} />
  </g>;
}

function Board({ w, h, m1, d1, m2, d2, angle, held }) {
  const ground = h - 36;
  const s = Math.min((w - 12) / (2 * HALF + 0.3), (ground - 40) / 2.1);
  const cx = w / 2, py = ground - PIVOT * s;
  const rad = (angle * Math.PI) / 180;
  const at = dx => ({ x: cx + dx * Math.cos(rad) * s, y: py + dx * Math.sin(rad) * s });
  const thick = Math.max(7, 0.1 * s);
  const push = 46 / (80 * 9.8); // px por newton: 80 kg → 46 px
  const kids = [
    { d: -d1, m: m1, shirt: C.azul, flip: false, side: -1 },
    { d: d2, m: m2, shirt: C.verde, flip: true, side: 1 },
  ];
  return <g>
    <rect x="0" y={ground} width={w} height={h - ground} fill={C.tierra} />
    {held && [-1, 1].map(side => <rect key={side} x={cx + side * (HALF - 0.25) * s - 5} y={py + thick / 2} width="10" height={ground - py - thick / 2} fill={C.arena} stroke={C.noche} strokeWidth="1.5" />)}
    <path d={`M${cx - 0.42 * s} ${ground}L${cx} ${py}L${cx + 0.42 * s} ${ground}z`} fill={C.noche} />
    <g transform={`rotate(${angle} ${cx} ${py})`}>
      <rect x={cx - HALF * s} y={py - thick / 2} width={2 * HALF * s} height={thick} rx={thick / 2} fill={C.ambar} />
      {[-1, 1].map(side => <path key={side} d={`M${cx + side * (HALF - 0.12) * s} ${py - thick / 2}v-${0.3 * s}h${-side * 8}`} fill="none" stroke={C.noche} strokeWidth="3" strokeLinecap="round" />)}
      {kids.map(kid => <Sitter key={kid.side} x={cx + kid.d * s} y={py - thick / 2} s={s} mass={kid.m} shirt={kid.shirt} flip={kid.flip} />)}
    </g>
    <circle cx={cx} cy={py} r="5" fill={C.amarillo} stroke={C.noche} strokeWidth="2" />
    {kids.map(kid => {
      const p = at(kid.d);
      const tip = p.y + thick / 2 + kid.m * 9.8 * push;
      const top = p.y - (9.9 * Math.cbrt(kid.m / 45)) * (s / 10) - 6;
      return <g key={kid.side}>
        <Vector x1={p.x} y1={p.y} x2={p.x} y2={tip} color={C.noche} head={9} />
        <Tag x={clamp(p.x, 28, w - 28)} y={Math.max(16, top - 18)}>{num(kid.m)} kg</Tag>
        <Tag x={clamp(p.x, 28, w - 28)} y={Math.max(34, top)} color={C.tierra}>P = {num(kid.m * 9.8, 0)} N</Tag>
      </g>;
    })}
    {kids.map(kid => {
      const x = cx + kid.d * s;
      const [a, b] = kid.d < 0 ? [x, cx] : [cx, x];
      return <g key={kid.side}>
        <path d={`M${a} ${ground + 9}H${b}M${a} ${ground + 4}v10M${b} ${ground + 4}v10`} stroke={C.crema} strokeWidth="1.5" />
        <Tag x={cx + kid.side * Math.max(Math.abs(x - cx) / 2, 24)} y={ground + 29} color={C.crema} plain>{num(Math.abs(kid.d), 1)} m</Tag>
      </g>;
    })}
  </g>;
}

export default function LeverSim({ onReading, simple = true }) {
  const tx = useTx();
  const [d1, setD1] = useState(1.5);
  const [d2, setD2] = useState(1.5);
  const [m1, setM1] = useState(30);
  const [m2, setM2] = useState(45);
  const data = subibaja({ m1, d1, m2, d2 });
  const report = useReport(onReading);
  const run = useRun({ duration: 1, playback: 1, onFinish: () => report(subibajaReading(data)), onReset: report.clear });
  const change = setter => value => { run.reset(); setter(value); };
  const target = data.baja === 'izquierda' ? -TILT : data.baja === 'derecha' ? TILT : 0;
  const angle = run.phase === 'idle' ? 0 : target * run.progress * run.progress;

  const M1 = num(data.momentoIzquierdo, 0), M2 = num(data.momentoDerecho, 0);
  const bigger = Math.max(data.momentoIzquierdo, data.momentoDerecho);
  const close = Math.abs(data.momentoNeto) <= 0.05 * bigger;
  const tone = !run.done ? null : data.equilibrio ? 'bien' : close ? 'casi' : null;
  const side = data.baja === 'izquierda' ? tx('izquierdo', 'asu') : tx('derecho', 'akatúa');
  const [high, low] = data.baja === 'izquierda' ? [M1, M2] : [M2, M1];
  const sentence = run.phase === 'idle'
    ? tx('La tabla está trabada. Elegí dónde se sientan y soltala.', 'Tabla ojejoko. Eiporavo moõpa oguapy ha eheja.')
    : !run.done
      ? tx('Se soltó la tabla…', 'Ojeheja tabla…')
      : data.equilibrio
        ? tx(`¡Equilibrio! La tabla queda horizontal: los dos momentos son de ${M1} N·m.`, `¡Equilibrio! Tabla opyta horizontal: mokõive momento ha’e ${M1} N·m.`)
        : tx(`${close ? '¡Casi! ' : ''}Baja el lado ${side}: su momento es mayor (${high} contra ${low} N·m).`, `${close ? '¡Haimete! ' : ''}Oguejy ${side} gotyo: imomento tuichave (${high} ha ${low} N·m).`);

  const torque = x => m2 * 9.8 * x;
  return <SimShell
    simple={simple}
    label={tx('Subibaja', 'Subibaja')}
    scene={<Scene height={sceneHeight} label={tx(
      `Subibaja. A la izquierda ${num(m1)} kg a ${num(d1, 1)} m del apoyo; a la derecha ${num(m2)} kg a ${num(d2, 1)} m.${run.done ? (data.equilibrio ? ' Queda horizontal.' : ` Baja el lado ${side}.`) : ' La tabla está trabada.'}`,
      `Subibaja. Asu gotyo ${num(m1)} kg, ${num(d1, 1)} m apoyo-gui; akatúa gotyo ${num(m2)} kg, ${num(d2, 1)} m.${run.done ? (data.equilibrio ? ' Opyta horizontal.' : ` Oguejy ${side} gotyo.`) : ' Tabla ojejoko.'}`)}>
      {({ w, h }) => <Board w={w} h={h} m1={m1} d1={d1} m2={m2} d2={d2} angle={angle} held={run.phase === 'idle'} />}
    </Scene>}
    sentence={sentence}
    tone={tone}
    facts={[
      { label: tx('Momento izquierdo', 'Momento asu'), value: M1, unit: 'N·m' },
      { label: tx('Momento derecho', 'Momento akatúa'), value: M2, unit: 'N·m' },
      { label: tx('Momento neto', 'Momento neto'), value: run.done ? num(data.momentoNeto, 0) : '—', unit: 'N·m' },
    ]}
    actions={<RunButtons run={run} label={tx('Soltar la tabla', 'Eheja tabla')} again={tx('Soltar otra vez', 'Eheja jey')} />}
    controls={<>
      <StepSlider label={tx('Distancia izquierda al apoyo', 'Asu gotyo, apoyo-gui')} value={d1} min={0.2} max={2} step={0.1} unit="m" onChange={change(setD1)} />
      <StepSlider label={tx('Distancia derecha al apoyo', 'Akatúa gotyo, apoyo-gui')} value={d2} min={0.2} max={2} step={0.1} unit="m" onChange={change(setD2)} />
      <StepSlider label={tx('Masa a la derecha', 'Masa akatúa gotyo')} value={m2} min={20} max={80} step={5} unit="kg" onChange={change(setM2)} />
    </>}
    advanced={<StepSlider label={tx('Masa a la izquierda', 'Masa asu gotyo')} value={m1} min={20} max={80} step={5} unit="kg" onChange={change(setM1)} />}
    sums={<>
      <p><b>M = F·d</b>, {tx('con', 'ha')} F = m·g</p>
      <p>M₁ = {num(m1)} · 9,8 · {num(d1, 1)} = {num(data.momentoIzquierdo, 1)} N·m</p>
      <p>M₂ = {num(m2)} · 9,8 · {num(d2, 1)} = {num(data.momentoDerecho, 1)} N·m</p>
      <p>{tx('Momento neto', 'Momento neto')} = M₁ − M₂ = {num(data.momentoNeto, 1)} N·m</p>
    </>}
    graphs={<LineChart title={tx('Momento de cada lado según la distancia derecha', 'Káda gotyo momento akatúa distancia rupi')} xLabel="d₂ (m)" yLabel="M (N·m)" xMax={2}
      series={[{ points: [[0, data.momentoIzquierdo], [2, data.momentoIzquierdo]], color: C.azul, label: tx('Izquierdo', 'Asu') }, { points: [[0, 0], [2, torque(2)]], color: C.verde, label: tx('Derecho', 'Akatúa') }]}
      marker={[[d2, data.momentoDerecho, C.verde]]} />}
    note={tx('La tabla no pesa en esta cuenta; las distancias se miden desde el apoyo. Momento neto positivo: baja la izquierda.', 'Tabla peso ndojepapái; distancia oñemedi apoyo guive. Momento neto positivo: oguejy asu gotyo.')}
  />;
}
