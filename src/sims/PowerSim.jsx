// Potencia: una bomba sube agua del pozo a un tanque elevado. P útil = m·g·h / t.
import { useState } from 'react';
import { num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, useReport, useRun } from './RouteKit.jsx';
import { C, House, RoundTree } from './art.jsx';
import { bomba, bombaReading } from './physics/power.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.88), 272, 420);
const PLAYBACK = 4; // segundos que dura la escena
const MAX_H = 20;
const TANK = { w: 68, h: 52 };

const duration = t => {
  const min = Math.floor(t / 60), sec = Math.round(t % 60);
  return min ? `${min} min${sec ? ` ${sec} s` : ''}` : `${sec} s`;
};

function Yard({ w, h, altura, litros, progress, running }) {
  const ground = h - 46;
  const s = (ground - TANK.h - 30) / MAX_H; // px por metro de altura
  const tankBottom = ground - altura * s;
  const tankX = w * 0.66;
  const well = { x: Math.max(16, w * 0.06), w: 58 };
  const pumpX = well.x + well.w + 30;
  const pipe = `M${well.x + well.w / 2} ${ground + 4}V${ground - 30}H${pumpX}V${ground - 10}H${tankX - 14}V${tankBottom}`;
  const rungs = [];
  for (let y = ground; y - 34 >= tankBottom - 1; y -= 34) rungs.push(y);
  const last = rungs.length ? rungs.at(-1) - 34 : ground;
  const level = (TANK.h - 8) * progress;
  return <g>
    <g opacity="0.55">
      <House x={w * 0.9} y={ground} s={s * 1} />
      <RoundTree x={w * 0.45} y={ground} s={Math.max(4, s * 0.9)} />
    </g>
    <rect x="0" y={ground} width={w} height={h - ground} fill={C.tierra} />
    {/* pozo de ladrillos con agua */}
    <rect x={well.x} y={ground - 20} width={well.w} height={44} fill={C.tierra} stroke={C.noche} strokeWidth="2" />
    <rect x={well.x + 7} y={ground} width={well.w - 14} height={20} fill={C.turquesa} />
    {[0, 1, 2].map(i => <path key={i} d={`M${well.x + 2} ${ground - 14 + i * 7}h${well.w - 4}`} stroke={C.crema} strokeWidth="1" opacity="0.6" />)}
    <Tag x={well.x + well.w / 2} y={h - 6} color={C.crema} plain>pozo</Tag>

    {/* torre y tanque */}
    <path d={`M${tankX - 24} ${ground}L${tankX - 20} ${tankBottom}M${tankX + 24} ${ground}L${tankX + 20} ${tankBottom}`} stroke={C.noche} strokeWidth="4" />
    {rungs.map(y => <path key={y} d={`M${tankX - 22} ${y}L${tankX + 21} ${y - 34}M${tankX + 22} ${y}L${tankX - 21} ${y - 34}`} stroke={C.noche} strokeWidth="1.5" />)}
    {last - tankBottom > 6 && <path d={`M${tankX - 21} ${last}L${tankX + 20} ${tankBottom}M${tankX + 21} ${last}L${tankX - 20} ${tankBottom}`} stroke={C.noche} strokeWidth="1.5" />}
    <rect x={tankX - TANK.w / 2} y={tankBottom - TANK.h} width={TANK.w} height={TANK.h} rx="8" fill={C.celeste} stroke={C.azul} strokeWidth="4" />
    <rect x={tankX - TANK.w / 2 + 4} y={tankBottom - 4 - level} width={TANK.w - 8} height={level} fill={C.turquesa} />
    <path d={`M${tankX - 16} ${tankBottom - TANK.h - 4}h32`} stroke={C.azul} strokeWidth="6" strokeLinecap="round" />
    <Tag x={tankX} y={tankBottom - TANK.h / 2 + 4}>{num(litros * progress, 0)} L</Tag>

    {/* caño y agua */}
    <path d={pipe} fill="none" stroke={C.noche} strokeWidth="7" strokeLinejoin="round" />
    <path d={pipe} fill="none" stroke={C.turquesa} strokeWidth="3.5" strokeLinejoin="round" strokeDasharray={running ? '8 7' : undefined} strokeDashoffset={running ? -progress * 900 : 0} />

    {/* bomba */}
    <rect x={pumpX - 17} y={ground - 24} width="34" height="24" rx="6" fill={C.naranja} stroke={C.noche} strokeWidth="2" />
    <circle cx={pumpX} cy={ground - 12} r="6" fill="none" stroke={C.noche} strokeWidth="2" />
    <path d={`M${pumpX - 6} ${ground - 12}h12M${pumpX} ${ground - 18}v12`} stroke={C.noche} strokeWidth="1.5" transform={`rotate(${running ? (progress * 3600) % 360 : 0} ${pumpX} ${ground - 12})`} />
    <Tag x={pumpX} y={h - 6} color={C.crema} plain>bomba</Tag>

    {/* altura */}
    <path d={`M${tankX + 46} ${ground}V${tankBottom}M${tankX + 40} ${ground}h12M${tankX + 40} ${tankBottom}h12`} stroke={C.noche} strokeWidth="1.5" />
    <Tag x={tankX + 50} y={(ground + tankBottom) / 2 + 5} anchor="start">{num(altura)} m</Tag>
  </g>;
}

export default function PowerSim({ onReading, simple = true }) {
  const tx = useTx();
  const [litros, setLitros] = useState(1000);
  const [altura, setAltura] = useState(10);
  const [tiempo, setTiempo] = useState(200);
  const [rendimiento, setRendimiento] = useState(60);
  const data = bomba({ litros, altura, tiempo, rendimiento: rendimiento / 100 });
  const report = useReport(onReading);
  const run = useRun({ duration: tiempo, playback: PLAYBACK, onFinish: () => report(bombaReading(data)), onReset: report.clear });
  const change = setter => value => { run.reset(); setter(value); };
  const P = num(data.potencia, 0);
  const sentence = run.phase === 'idle'
    ? tx('La bomba va a subir agua del pozo al tanque. Elegí cuánta, a qué altura y en cuánto tiempo.', 'Bomba ohupíta y pozo-gui tanque-pe. Eiporavo mboy, mba’e yvatekue ha mboy tiempo-pe.')
    : !run.done
      ? tx('Subiendo agua…', 'Ohupi hína y…')
      : tx(`La bomba subió ${num(litros)} L a ${num(altura)} m en ${duration(tiempo)}: potencia útil ${P} W.`, `Bomba ohupi ${num(litros)} L ${num(altura)} m-pe ${duration(tiempo)}-pe: potencia útil ${P} W.`);

  return <SimShell
    simple={simple}
    label={tx('Bomba de agua', 'Bomba y rehegua')}
    scene={<Scene height={sceneHeight} label={tx(
      `Una bomba sube ${num(litros)} litros de agua a un tanque a ${num(altura)} metros en ${duration(tiempo)}. En el tanque hay ${num(litros * run.progress, 0)} litros.`,
      `Bomba ohupi ${num(litros)} litro y tanque-pe ${num(altura)} metro yvate, ${duration(tiempo)}-pe. Tanque-pe oĩ ${num(litros * run.progress, 0)} litro.`)}>
      {({ w, h }) => <Yard w={w} h={h} altura={altura} litros={litros} progress={run.progress} running={run.running} />}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Agua subida', 'Y ohupíva'), value: num(litros * run.progress, 0), unit: 'L' },
      { label: tx('Tiempo de bombeo', 'Bombeo tiempo'), value: duration(tiempo) },
      { label: tx('Potencia útil', 'Potencia útil'), value: run.done ? P : '—', unit: 'W' },
    ]}
    actions={<RunButtons run={run} label={tx('Prender la bomba', 'Emyendy bomba')} />}
    controls={<>
      <StepSlider label={tx('Agua', 'Y')} value={litros} min={100} max={2000} step={100} unit="L" onChange={change(setLitros)} />
      <StepSlider label={tx('Altura del tanque', 'Tanque yvatekue')} value={altura} min={2} max={MAX_H} step={1} unit="m" onChange={change(setAltura)} />
      <StepSlider label={tx('Tiempo', 'Tiempo')} value={tiempo} min={30} max={600} step={10} format={duration} onChange={change(setTiempo)} />
    </>}
    advanced={<>
      <StepSlider label={tx('Rendimiento del motor', 'Motor rendimiento')} value={rendimiento} min={30} max={90} step={5} unit="%" onChange={change(setRendimiento)} />
      <p>{tx(`Para dar ${P} W útiles, el motor consume ${num(data.potenciaMotor, 0)} W. El resto se vuelve calor.`, `Ome’ẽ hag̃ua ${P} W útil, motor oipota ${num(data.potenciaMotor, 0)} W. Hembýva oiko haku.`)}</p>
    </>}
    sums={<>
      <p>{tx('1 L de agua tiene 1 kg:', '1 L y oguereko 1 kg:')} m = {num(data.masa, 0)} kg</p>
      <p><b>E = m·g·h</b> = {num(data.masa, 0)} · 9,8 · {num(altura)} = {num(data.energia, 0)} J</p>
      <p><b>P = E ÷ t</b> = {num(data.energia, 0)} ÷ {num(tiempo, 0)} = {num(data.potencia, 1)} W</p>
    </>}
    graphs={<LineChart title={tx('Energía entregada al agua en el tiempo', 'Energía oñeme’ẽva y-pe tiempo rupi')} xLabel="t (s)" yLabel="E (kJ)" xMax={tiempo} upTo={run.time} area
      series={[{ points: [[0, 0], [tiempo, data.energia / 1000]], color: C.turquesa }]} marker={run.phase === 'idle' ? [] : [[run.time, (data.potencia * run.time) / 1000, C.turquesa]]} />}
    note={tx(`Dibujo sin escala en el tanque; la altura sí. El agua sube ${PLAYBACK} segundos en pantalla y ${duration(tiempo)} en la realidad.`, `Tanque ndaha’éi escala-pe; yvatekue katu heẽ. Y ojupi ${PLAYBACK} segundo pantalla-pe ha ${duration(tiempo)} añetehápe.`)}
  />;
}
