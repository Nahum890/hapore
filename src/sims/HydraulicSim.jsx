// Gato hidráulico (Pascal): la misma presión en los dos pistones. Se gana fuerza,
// pero el pistón chico tiene que recorrer más.
import { useState } from 'react';
import { num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, Vector, useReport, useRun } from './RouteKit.jsx';
import { C, Car } from './art.jsx';
import { gato, gatoReading } from './physics/hydraulic.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.9), 290, 390);
const STROKE = 0.1; // m que baja el pistón chico en cada bombeada
const SHOWN = 8; // bombeadas que se dibujan como máximo

function Jack({ w, h, data, masa, progress, running }) {
  const tx = useTx();
  const ground = h - 26;
  const base = ground - 4;
  const wallTop = base - 112;
  const w1 = 16 + 24 * Math.sqrt(data.areaChica / 20);
  const w2 = 56 + 84 * Math.sqrt(data.areaGrande / 500);
  const plate = Math.min(168, w * 0.52);
  const xs = 26 + 40 / 2 + 8;
  const xb = w - 14 - Math.max(w2, plate) / 2;
  const cycles = Math.min(SHOWN, data.bombeadas);
  const phase = progress >= 1 ? 1 : (progress * cycles) % 1;
  const push = running || (progress > 0 && progress < 1) ? (phase < 0.62 ? phase / 0.62 : 1 - (phase - 0.62) / 0.38) : 0;
  // El auto sube de a una bombeada (con la válvula no vuelve a bajar).
  const lifted = progress >= 1 ? 1 : (Math.floor(progress * cycles) + Math.min(1, phase / 0.62)) / cycles;
  const y1 = wallTop + 8 + 40 * push;
  const y2 = wallTop + 40 - 26 * lifted;
  const head = 12;
  const count = progress >= 1 ? data.bombeadas : Math.min(data.bombeadas, Math.floor(progress * data.bombeadas) + 1);
  const fluid = `M${xs - w1 / 2} ${y1 + head}V${base}H${xb + w2 / 2}V${y2 + head}H${xb - w2 / 2}V${base - 24}H${xs + w1 / 2}V${y1 + head}z`;
  const walls = `M${xs - w1 / 2} ${wallTop}V${base}H${xb + w2 / 2}V${wallTop}M${xb - w2 / 2} ${wallTop}V${base - 24}H${xs + w1 / 2}V${wallTop}`;
  const handle = y1 - 30;
  const plateY = y2 - 28;
  return <g>
    <rect x="0" y={ground} width={w} height={h - ground} fill={C.tierra} />
    <path d={fluid} fill={C.turquesa} />
    <path d={walls} fill="none" stroke={C.noche} strokeWidth="4" strokeLinejoin="round" />

    {/* pistón chico, con manija */}
    <rect x={xs - w1 / 2 + 2} y={y1} width={w1 - 4} height={head} fill={C.naranja} stroke={C.noche} strokeWidth="2" />
    <path d={`M${xs} ${y1}V${handle}M${xs - 16} ${handle}h32`} stroke={C.noche} strokeWidth="5" strokeLinecap="round" />
    <Vector x1={xs} y1={handle - 38} x2={xs} y2={handle - 6} color={C.tierra} width={5} />
    <Tag x={xs - 30} y={handle - 46} anchor="start" color={C.tierra}>F₁ = {num(data.fuerzaEntrada, 0)} N</Tag>

    {/* pistón grande con el auto */}
    <rect x={xb - w2 / 2 + 2} y={y2} width={w2 - 4} height={head} fill={C.azul} stroke={C.noche} strokeWidth="2" />
    <rect x={xb - 7} y={plateY} width="14" height={y2 - plateY} fill={C.noche} />
    <rect x={xb - plate / 2} y={plateY - 7} width={plate} height="8" rx="2" fill={C.noche} />
    <Car x={xb} y={plateY - 7} s={plate / 4.2} />
    <Tag x={xb} y={plateY - 7 - (plate / 4.2) * 1.75 - 8}>{tx(`auto de ${num(masa)} kg · F₂ = ${num(data.fuerzaSalida, 0)} N`, `auto ${num(masa)} kg · F₂ = ${num(data.fuerzaSalida, 0)} N`)}</Tag>

    <Tag x={(xs + w1 / 2 + xb - w2 / 2) / 2} y={base - 7}>p = {num(data.presion / 1000, 0)} kPa</Tag>
    {progress > 0 && <Tag x={w / 2} y={h - 7} color={C.crema} plain>{tx(`bombeada ${num(count)} de ${num(data.bombeadas)}`, `bombeada ${num(count)} / ${num(data.bombeadas)}`)}</Tag>}
  </g>;
}

export default function HydraulicSim({ onReading, simple = true }) {
  const tx = useTx();
  const [masa, setMasa] = useState(1000);
  const [areaChica, setSmall] = useState(5);
  const [areaGrande, setBig] = useState(100);
  const [altura, setHeight] = useState(5);
  const data = gato({ masa, areaChica, areaGrande, altura: altura / 100, carrera: STROKE });
  const report = useReport(onReading);
  const run = useRun({ duration: 1, playback: clamp(Math.min(SHOWN, data.bombeadas) * 0.5, 1.2, 4), onFinish: () => report(gatoReading(data)), onReset: report.clear });
  const change = setter => value => { run.reset(); setter(value); };
  const F1 = num(data.fuerzaEntrada, 0), F2 = num(data.fuerzaSalida, 0);
  const x1 = data.carreraEntrada >= 1 ? `${num(data.carreraEntrada, 2)} m` : `${num(data.carreraEntrada * 100, 1)} cm`;

  const sentence = run.phase === 'idle'
    ? tx(`Con ${F1} N en el pistón chico se sostienen los ${F2} N del auto. Bombeá para subirlo.`, `${F1} N pistón michĩme ojoko auto ${F2} N. Ebombea ehupi hag̃ua.`)
    : !run.done
      ? tx('Cada bombeada sube un poquito el auto…', 'Káda bombeada ohupi sa’imi auto…')
      : tx(`El auto subió ${num(altura)} cm. El pistón chico recorrió ${x1} en ${num(data.bombeadas)} ${data.bombeadas === 1 ? 'bombeada' : 'bombeadas'}: ganás fuerza, pero recorrés más.`, `Auto ojupi ${num(altura)} cm. Pistón michĩ oho ${x1}, ${num(data.bombeadas)} bombeada-pe: regana fuerza, ha katu rehova’erã hetave.`);

  const curve = Array.from({ length: 46 }, (_, i) => { const a = 50 + i * 10; return [a, (data.fuerzaSalida * areaChica) / a]; });
  return <SimShell
    simple={simple}
    label={tx('Gato hidráulico', 'Gato hidráulico')}
    scene={<Scene height={sceneHeight} label={tx(
      `Gato hidráulico. Pistón chico de ${num(areaChica)} cm² empujado con ${F1} N; pistón grande de ${num(areaGrande)} cm² sosteniendo un auto de ${num(masa)} kg.`,
      `Gato hidráulico. Pistón michĩ ${num(areaChica)} cm², oñemyaña ${F1} N reheve; pistón guasu ${num(areaGrande)} cm² ogueraha auto ${num(masa)} kg.`)}>
      {({ w, h }) => <Jack w={w} h={h} data={data} masa={masa} progress={run.progress} running={run.running} />}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Tu fuerza', 'Nde fuerza'), value: F1, unit: 'N' },
      { label: tx('Peso del auto', 'Auto peso'), value: F2, unit: 'N' },
      { label: tx('Recorre el pistón chico', 'Pistón michĩ oho'), value: x1 },
    ]}
    actions={<RunButtons run={run} label={tx('Bombear', 'Ebombea')} />}
    controls={<>
      <StepSlider label={tx('Masa del auto', 'Auto masa')} value={masa} min={200} max={2000} step={100} unit="kg" onChange={change(setMasa)} />
      <StepSlider label={tx('Pistón chico (área)', 'Pistón michĩ (área)')} value={areaChica} min={1} max={20} step={1} unit="cm²" onChange={change(setSmall)} />
      <StepSlider label={tx('Pistón grande (área)', 'Pistón guasu (área)')} value={areaGrande} min={50} max={500} step={10} unit="cm²" onChange={change(setBig)} />
    </>}
    advanced={<StepSlider label={tx('Cuánto subir el auto', 'Mboy ehupíta auto')} value={altura} min={1} max={20} step={1} unit="cm" onChange={change(setHeight)} />}
    sums={<>
      <p><b>p = F₂ ÷ A₂</b> = {F2} N ÷ {num(areaGrande / 10000, 3)} m² = {num(data.presion / 1000, 1)} kPa</p>
      <p><b>F₁ = p·A₁</b> = {num(data.presion / 1000, 1)} kPa · {num(areaChica / 10000, 4)} m² = {num(data.fuerzaEntrada, 1)} N</p>
      <p><b>A₁·x₁ = A₂·x₂</b> → x₁ = {num(areaGrande)} · {num(altura)} cm ÷ {num(areaChica)} = {num(data.carreraEntrada * 100, 1)} cm</p>
      <p>{tx('El trabajo es el mismo', 'Trabajo peteĩcha')}: {num(data.fuerzaEntrada * data.carreraEntrada, 0)} J = {num(data.fuerzaSalida * data.altura, 0)} J</p>
    </>}
    graphs={<LineChart title={tx('Tu fuerza según el área del pistón grande', 'Nde fuerza pistón guasu área rupi')} xLabel="A₂ (cm²)" yLabel="F₁ (N)" xMax={500}
      series={[{ points: curve, color: C.tierra }]} marker={[[areaGrande, data.fuerzaEntrada, C.tierra]]} />}
    note={tx(`Sin fugas ni rozamiento, y una válvula no deja que el líquido vuelva. Cada bombeada baja el pistón chico ${num(STROKE * 100)} cm. Los pistones no están a escala.`, `Y ndosẽi ha ndaipóri fricción, ha válvula ndohejái y ojevy. Káda bombeada omboguejy pistón michĩ ${num(STROKE * 100)} cm. Pistón-kuéra ndaha’éi escala-pe.`)}
  />;
}
