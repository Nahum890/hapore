// Trabajo de una fuerza sobre un carro: W = F·d·cos θ (positivo, negativo o cero).
import { useState } from 'react';
import { num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, TrackStrip, Vector, useReport, useRun } from './RouteKit.jsx';
import { C, Cart, House, Person, RoundTree } from './art.jsx';
import { trabajo, trabajoReading } from './physics/work.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.82), 270, 380);
const ATTACH = 1.28; // arriba de la carga, en metros
const ROPE = 1.25; // largo de la soga, en metros

function Road({ w, h, fuerza, angulo, distancia, moved }) {
  const ground = h - 34;
  const s = Math.min(w / 5.6, (ground - 92) / 2.5);
  const cartX = w * 0.44;
  const front = cartX + 0.72 * s; // las distancias se miden con el frente del carro
  const X = m => front + (m - moved) * s;
  const attach = { x: cartX, y: ground - ATTACH * s };
  const rad = (angulo * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad)) < 1e-9 ? 0 : Math.cos(rad), sin = Math.sin(rad);
  const arrow = (34 + (76 * fuerza) / 200) * Math.min(1.25, w / 330);
  const F = { x: attach.x + cos * arrow, y: attach.y - sin * arrow };
  const hand = { x: attach.x + cos * ROPE * s, y: attach.y - sin * ROPE * s };
  const pushes = angulo === 0, holds = angulo === 180;
  const component = fuerza * cos;
  const componentColor = component >= 0 ? C.verdeTexto : C.violetaTexto;
  const part = `F·cos θ = ${num(component, 0)} N`;
  const partX = clamp(attach.x + (component * arrow) / Math.max(1, fuerza) / 2, 74, w - 74);
  // Con ángulos chicos las dos flechas van casi juntas y taparían el valor: va junto a F.
  const agudo = angulo < 30 && fuerza > 0;
  // La etiqueta de F va al costado de la punta, del lado de arriba.
  const side = { x: cos >= 0 ? -sin : sin, y: -Math.abs(cos) };
  const marks = [];
  for (let m = Math.floor((-front / s) + moved); X(m) < w + 10; m += 1) marks.push(m);
  // Fondo que pasa más despacio que el camino.
  const far = [];
  const period = 6.5 * s;
  for (let i = -1; i < 4; i++) far.push({ i, x: i * period - ((moved * s * 0.45) % period) + period * 0.08 });

  return <g>
    <g opacity="0.45">{far.map(item => <g key={item.i}>
      <House x={item.x} y={ground} s={s * 0.3} />
      <RoundTree x={item.x + period * 0.5} y={ground} s={s * 0.28} />
    </g>)}</g>
    <rect x="0" y={ground} width={w} height={h - ground} fill={C.tierra} />
    {marks.map(m => <g key={m}>
      <path d={`M${X(m)} ${ground + 3}v8`} stroke={C.crema} strokeWidth="2" />
      {m % 2 === 0 && m >= 0 && m <= distancia + 2 && X(m) > 16 && X(m) < w - 16 && <Tag x={X(m)} y={ground + 27} color={C.crema} plain>{num(m)} m</Tag>}
    </g>)}
    <path d={`M${X(distancia)} ${ground}v-34`} stroke={C.noche} strokeWidth="3" />
    <path d={`M${X(distancia)} ${ground - 34}h16l-5 6l5 6h-16z`} fill={C.verde} />

    <Cart x={cartX} y={ground} s={s} giro={(moved / 0.26) * (180 / Math.PI)} />
    {pushes && <Person x={cartX - 1.3 * s} y={ground} s={s} pose="empuja" />}
    {holds && <Person x={cartX + 1.3 * s} y={ground} s={s} pose="empuja" flip />}
    {!pushes && !holds && fuerza > 0 && <g>
      <path d={`M${attach.x} ${attach.y}L${hand.x} ${hand.y}`} stroke={C.noche} strokeWidth="1.5" />
      <circle cx={hand.x} cy={hand.y} r="6" fill={C.piel} stroke={C.noche} strokeWidth="1.5" />
    </g>}

    {/* dirección del movimiento y ángulo */}
    <path d={`M${attach.x} ${attach.y}h${Math.min(84, w * 0.28)}`} stroke={C.noche} strokeWidth="1.5" strokeDasharray="4 4" />
    {angulo > 0 && <path d={`M${attach.x + 20} ${attach.y}A20 20 0 0 0 ${attach.x + 20 * cos} ${attach.y - 20 * sin}`} fill="none" stroke={C.noche} strokeWidth="1.5" />}
    {!agudo && <Tag x={attach.x + 30 * Math.cos(rad / 2)} y={attach.y - 30 * Math.sin(rad / 2) + 3} anchor={angulo > 130 ? 'end' : 'start'}>{num(angulo)}°</Tag>}
    {fuerza > 0 && Math.abs(component) > 0.5 && sin > 0.05 && <>
      <path d={`M${F.x} ${F.y}V${attach.y}`} stroke={C.noche} strokeWidth="1" strokeDasharray="3 4" />
      <Vector x1={attach.x} y1={attach.y} x2={F.x} y2={attach.y} color={componentColor} width={4} head={9} />
    </>}
    {fuerza > 0 && <Vector x1={attach.x} y1={attach.y} x2={F.x} y2={F.y} color={C.tierra} width={5} />}
    <circle cx={attach.x} cy={attach.y} r="4" fill={C.noche} />
    {fuerza > 0 && <Tag x={clamp(F.x + side.x * 12, 44, w - 44)} y={clamp(F.y + side.y * 12 - 2, 62, h)} anchor={side.x < -0.3 ? 'end' : side.x > 0.3 ? 'start' : 'middle'} color={C.tierra}>F = {num(fuerza)} N{agudo ? ` · ${num(angulo)}°` : ''}</Tag>}
    {/* Va sobre las cajas: fondo claro para que se lea. */}
    <rect x={partX - part.length * 3.6 - 7} y={attach.y + 5} width={part.length * 7.2 + 14} height="21" rx="5" fill={C.crema} stroke={componentColor} strokeWidth="1.5" />
    <Tag x={partX} y={attach.y + 20} color={componentColor} plain>{part}</Tag>
  </g>;
}

export default function WorkSim({ onReading, simple = true }) {
  const tx = useTx();
  const [fuerza, setFuerza] = useState(50);
  const [angulo, setAngulo] = useState(30);
  const [distancia, setDistancia] = useState(10);
  const [rozamiento, setRozamiento] = useState(0);
  const data = trabajo({ fuerza, angulo, distancia, rozamiento });
  const report = useReport(onReading);
  const run = useRun({ duration: 1, playback: clamp(distancia * 0.3, 1.5, 4), onFinish: () => report(trabajoReading(data)), onReset: report.clear });
  const moved = distancia * run.progress;
  const change = setter => value => { run.reset(); setter(value); };
  const W = num(data.trabajo, 0), total = num(data.total, 0);

  const mine = data.tipo === 'motor'
    ? tx(`Tu fuerza hizo ${W} J de trabajo: empuja a favor del movimiento.`, `Nde fuerza ojapo ${W} J trabajo: oipytyvõ movimiento.`)
    : data.tipo === 'resistente'
      ? tx(`Tu fuerza hizo ${W} J: va en contra del movimiento y lo frena.`, `Nde fuerza ojapo ${W} J: oho movimiento rovái ha ombopya’e’ỹ.`)
      : fuerza === 0
        ? tx('Sin fuerza no hay trabajo: 0 J.', 'Fuerza’ỹre ndaipóri trabajo: 0 J.')
        : tx('0 J: la fuerza es perpendicular al movimiento, así que no hace trabajo.', '0 J: fuerza oĩ perpendicular movimiento rehe, upévare ndojapói trabajo.');
  const all = Math.abs(data.total) < 0.5
    ? tx('En total, el trabajo es cero: sigue igual de rápido.', 'Trabajo total cero: oho peteĩcha.')
    : data.total > 0
      ? tx(`Con el rozamiento, el trabajo total es ${total} J: termina más rápido.`, `Fricción reheve, trabajo total ${total} J: opaha pya’eve.`)
      : tx(`Con el rozamiento, el trabajo total es ${total} J: termina más lento.`, `Fricción reheve, trabajo total ${total} J: opaha mbeguevéva.`);
  const sentence = run.phase === 'idle'
    ? tx('El carro ya viene andando. Elegí la fuerza y el ángulo.', 'Carro ouma oguata. Eiporavo fuerza ha ángulo.')
    : !run.done
      ? tx('Mirá la parte de la fuerza que va como el movimiento.', 'Ehecha fuerza pehẽngue oho vaʼa movimiento ndive.')
      : rozamiento > 0 ? `${mine} ${all}` : mine;

  const component = fuerza * Math.cos((angulo * Math.PI) / 180);
  return <SimShell
    simple={simple}
    label={tx('Carro empujado o frenado', 'Carro oñemyaña térã ojejokóva')}
    scene={<Scene height={sceneHeight} label={tx(
      `Un carro avanza ${num(moved, 1)} de ${num(distancia)} m. Una fuerza de ${num(fuerza)} N forma ${num(angulo)} grados con el movimiento.`,
      `Peteĩ carro oho ${num(moved, 1)} ${num(distancia)} m-gui. Fuerza ${num(fuerza)} N ojapo ${num(angulo)} grado movimiento ndive.`)}>
      {({ w, h }) => <g>
        <Road w={w} h={h} fuerza={fuerza} angulo={angulo} distancia={distancia} moved={moved} />
        <TrackStrip x0={16} x1={w - 16} y={30} total={distancia} at={moved} flag>
          {x => <circle cx={x} cy={30} r="7" fill={C.ambar} stroke={C.noche} strokeWidth="2" />}
        </TrackStrip>
      </g>}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Trabajo de tu fuerza', 'Nde fuerza trabajo'), value: run.done ? W : '—', unit: 'J' },
      { label: tx('Fuerza útil', 'Fuerza oipytyvõva'), value: num(component, 1), unit: 'N' },
      { label: tx('Recorrido', 'Ohasakue'), value: num(moved, 1), unit: 'm' },
    ]}
    actions={<RunButtons run={run} />}
    controls={<>
      <StepSlider label={tx('Fuerza', 'Fuerza')} value={fuerza} min={0} max={200} step={5} unit="N" onChange={change(setFuerza)} />
      <StepSlider label={tx('Ángulo con el movimiento', 'Ángulo movimiento ndive')} value={angulo} min={0} max={180} step={5} unit="°" onChange={change(setAngulo)}
        hint={tx('0° empuja a favor, 90° va para arriba, 180° va en contra.', '0° oipytyvõ, 90° oho yvate, 180° oho rovái.')} />
      <StepSlider label={tx('Recorrido', 'Ohasava’erã')} value={distancia} min={1} max={20} step={1} unit="m" onChange={change(setDistancia)} />
    </>}
    advanced={<>
      <StepSlider label={tx('Rozamiento (fuerza que frena)', 'Fricción (fuerza ojokóva)')} value={rozamiento} min={0} max={100} step={5} unit="N" onChange={change(setRozamiento)} />
      <p>{tx('El trabajo de una sola fuerza no alcanza para saber si el carro acelera: hay que sumar el trabajo de todas.', 'Peteĩ fuerza trabajo año noĩri ojekuaa hag̃ua carro oaceleráramo: ojesumava’erã opavave trabajo.')}</p>
    </>}
    sums={<>
      <p><b>W = F·d·cos θ</b> = {num(fuerza)} · {num(distancia)} · cos {num(angulo)}° = {W} J</p>
      {rozamiento > 0 && <>
        <p><b>{tx('Rozamiento', 'Fricción')}:</b> W = −{num(rozamiento)} · {num(distancia)} = {num(data.trabajoRozamiento, 0)} J</p>
        <p><b>{tx('Trabajo total', 'Trabajo total')}:</b> {total} J</p>
      </>}
    </>}
    graphs={<LineChart title={tx('Fuerza útil según la distancia: el área es el trabajo', 'Fuerza oipytyvõva distancia rupi: área ha’e trabajo')} xLabel="d (m)" yLabel="F·cos θ (N)" xMax={distancia} yMin={Math.min(0, component * 1.2)} yMax={Math.max(10, component * 1.2)} upTo={moved} area
      series={[{ points: [[0, component], [distancia, component]], color: component >= 0 ? C.verde : C.violeta }]} />}
    note={tx('La fuerza es constante y el camino, recto. El carro ya viene en movimiento y recorre todo el tramo.', 'Fuerza nokambiái ha tape derécho. Carro ouma omýivo ha ohasa tape tuichakue.')}
  />;
}
