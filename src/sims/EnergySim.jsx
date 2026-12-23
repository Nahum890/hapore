// Loma en bici sin pedalear: la energía potencial se vuelve cinética (y, con
// rozamiento, una parte termina como calor).
import { useMemo, useState } from 'react';
import { Choice, num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, useReport, useRun } from './RouteKit.jsx';
import { BikeRider, C, Person, RoundTree } from './art.jsx';
import { loma, lomaReading, tiemposLoma, xEnTiempo } from './physics/energy.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.86), 270, 390);
const FLAT = 1.25; // se dibuja hasta 1,25 veces el largo de la bajada
const STOP = 1.1; // la escena termina un poco antes, todavía en el llano

function Bars({ x, y, sim, at, height = 74 }) {
  const tx = useTx();
  const energies = sim.energias(at);
  const items = [
    { key: 'Ep', value: energies.potencial, color: C.azul, text: C.azulTexto },
    { key: 'Ec', value: energies.cinetica, color: C.verde, text: C.verdeTexto },
    { key: tx('calor', 'haku'), value: energies.termica, color: C.naranja, text: C.tierra },
  ];
  return <g>
    <Tag x={x + 48} y={y - 6} small>{tx('Energía', 'Energía')}</Tag>
    {items.map((item, i) => {
      const k = sim.energiaInicial ? clamp(item.value / sim.energiaInicial, 0, 1) : 0;
      const left = x + i * 36;
      return <g key={item.key}>
        <rect x={left} y={y} width="24" height={height} rx="4" fill={C.arena} />
        <rect x={left} y={y + height * (1 - k)} width="24" height={height * k} rx="3" fill={item.color} />
        <Tag x={left + 12} y={y + height + 15} color={item.text}>{item.key}</Tag>
      </g>;
    })}
  </g>;
}

function Hill({ w, h, sim, at, giro }) {
  const total = FLAT * sim.largo;
  const left = 0.16 * sim.largo; // meseta de arriba
  const ground = h - 30;
  const s = Math.min((w - 16) / (total + left), (ground - 70) / (sim.altura + 1.8));
  const X = m => 8 + (m + left) * s;
  const Y = m => ground - m * s;
  const rider = Math.max(20, s); // la bici se dibuja un poco más grande si la loma es alta
  const curve = Array.from({ length: 41 }, (_, i) => { const x = (i / 40) * sim.largo; return `L${X(x)} ${Y(sim.y(x))}`; }).join('');
  const angle = -(Math.atan(sim.pendiente(at)) * 180) / Math.PI;
  const rx = X(at), ry = Y(sim.y(at));
  return <g>
    <path d={`M0 ${Y(sim.altura)}H${X(0)}${curve}L${X(total)} ${ground}H${w}V${h}H0z`} fill={C.tierra} />
    <path d={`M0 ${Y(sim.altura)}H${X(0)}${curve}H${w}`} fill="none" stroke={C.noche} strokeWidth="2.5" />
    {s >= 9 && <Person x={X(total - 0.02 * sim.largo)} y={ground} s={s} shirt={C.violeta} />}
    <RoundTree x={X(sim.largo * 0.93)} y={ground} s={Math.min(s, 14)} />
    <g transform={`rotate(${angle} ${rx} ${ry})`}><BikeRider x={rx} y={ry} s={rider} giro={giro} /></g>
    {/* altura */}
    <path d={`M${X(-left * 0.5)} ${Y(sim.altura)}V${ground}M${X(-left * 0.5) - 5} ${Y(sim.altura)}h10M${X(-left * 0.5) - 5} ${ground}h10`} stroke={C.crema} strokeWidth="1.5" />
    <Tag x={X(-left * 0.5) + 8} y={(Y(sim.altura) + ground) / 2 + 5} anchor="start" color={C.crema} plain>{num(sim.altura, 1)} m</Tag>
    <Bars x={w - 108} y={26} sim={sim} at={at} />
  </g>;
}

export default function EnergySim({ onReading, simple = true }) {
  const tx = useTx();
  const [altura, setAltura] = useState(5);
  const [masa, setMasa] = useState(60);
  const [friction, setFriction] = useState('sin');
  const [percent, setPercent] = useState(20);
  const fraccion = friction === 'con' ? percent / 100 : 0;
  const sim = useMemo(() => loma({ altura, masa, fraccion }), [altura, masa, fraccion]);
  const table = useMemo(() => tiemposLoma(sim), [sim]);
  const downTime = table.at(-1).t;
  const flatTime = ((STOP - 1) * sim.largo) / Math.max(sim.velocidadAbajo, 0.1);
  const total = downTime + flatTime;

  const report = useReport(onReading);
  const run = useRun({ duration: total, playback: clamp(total, 1.8, 6), onFinish: () => report(lomaReading(sim)), onReset: report.clear });
  const t = run.time;
  const at = t <= downTime ? xEnTiempo(table, t) : sim.largo + (t - downTime) * sim.velocidadAbajo;
  const speed = run.phase === 'idle' ? 0 : sim.v(Math.min(at, sim.largo));
  const change = setter => value => { run.reset(); setter(value); };
  const energies = sim.energias(Math.min(at, sim.largo));
  const giro = (at / 0.31) * (180 / Math.PI);
  const V = num(sim.velocidadAbajo, 1);

  const sentence = run.phase === 'idle'
    ? tx('Soltá la bici desde arriba, sin pedalear.', 'Eheja bici yvate guive, repedalea’ỹre.')
    : !run.done
      ? friction === 'sin'
        ? tx('Baja cada vez más rápido…', 'Oguejy pya’eve ohóvo…')
        : tx('Baja, y el rozamiento va convirtiendo energía en calor…', 'Oguejy, ha fricción omoambue ohóvo energía haku-ramo…')
      : friction === 'sin'
        ? tx(`Abajo va a ${V} m/s: la energía potencial se volvió cinética.`, `Iguýpe oho ${V} m/s-pe: energía potencial oiko cinética-ramo.`)
        : tx(`Abajo va a ${V} m/s. El ${num(percent)} % se volvió calor por el rozamiento: no se perdió, cambió de forma.`, `Iguýpe oho ${V} m/s-pe. ${num(percent)} % oiko haku-ramo fricción rupi: nokañýi, ambue forma-pe oiko.`);

  const sample = key => Array.from({ length: 41 }, (_, i) => { const x = (i / 40) * sim.largo; return [x, sim.energias(x)[key] / 1000]; });
  const kJ = value => num(value / 1000, value < 10000 ? 2 : 1);

  return <SimShell
    simple={simple}
    label={tx('Bajada en bici', 'Bici oguejýva loma-gui')}
    scene={<Scene height={sceneHeight} label={tx(
      `Una bici baja sin pedalear una loma de ${num(altura, 1)} m. Ahora va a ${num(speed, 1)} m/s.`,
      `Peteĩ bici oguejy opedalea’ỹre loma ${num(altura, 1)} m-gui. Ko’ág̃a oho ${num(speed, 1)} m/s-pe.`)}>
      {({ w, h }) => <Hill w={w} h={h} sim={sim} at={run.phase === 'idle' ? 0 : at} giro={giro} />}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Velocidad', 'Velocidad'), value: num(speed, 1), unit: 'm/s' },
      { label: tx('Energía arriba', 'Yvatépe energía'), value: kJ(sim.energiaInicial), unit: 'kJ' },
      { label: tx('Mecánica ahora', 'Mecánica ko’ág̃a'), value: kJ(energies.potencial + energies.cinetica), unit: 'kJ' },
    ]}
    actions={<RunButtons run={run} label={tx('Soltar la bici', 'Eheja bici')} />}
    controls={<>
      <StepSlider label={tx('Altura de la loma', 'Loma yvatekue')} value={altura} min={2} max={20} step={0.5} unit="m" onChange={change(setAltura)} />
      <StepSlider label={tx('Masa (bici y persona)', 'Masa (bici ha tapicha)')} value={masa} min={40} max={120} step={5} unit="kg" onChange={change(setMasa)} />
      <Choice label={tx('Rozamiento', 'Fricción')} value={friction} options={[{ id: 'sin', label: tx('Sin rozamiento', 'Fricción’ỹre') }, { id: 'con', label: tx('Con rozamiento', 'Fricción reheve') }]} onChange={change(setFriction)} />
    </>}
    advanced={<StepSlider label={tx('Parte que se vuelve calor', 'Oikóva haku-ramo')} value={percent} min={5} max={50} step={5} unit="%" onChange={change(setPercent)} disabled={friction === 'sin'} hint={friction === 'sin' ? tx('Se usa con rozamiento.', 'Ojepuru fricción reheve.') : undefined} />}
    sums={<>
      <p><b>Ep = m·g·h</b> = {num(masa)} · 9,8 · {num(altura, 1)} = {num(sim.energiaInicial, 0)} J</p>
      {friction === 'con' && <p><b>{tx('Calor', 'Haku')}</b> = {num(percent)} % = {num(sim.termicaAbajo, 0)} J</p>}
      <p><b>Ec {tx('abajo', 'iguýpe')} = ½·m·v²</b> = {num(sim.energiaMecanica, 0)} J</p>
      <p><b>v = √(2·g·h{friction === 'con' ? tx('·parte que queda', '·hembýva') : ''})</b> = {num(sim.velocidadAbajo, 2)} m/s</p>
    </>}
    graphs={<LineChart title={tx('Energía a lo largo de la bajada', 'Energía oguejy aja')} xLabel="x (m)" yLabel="E (kJ)" xMax={sim.largo} upTo={run.phase === 'idle' ? 0 : at}
      series={[
        { points: sample('potencial'), color: C.azul, label: tx('Potencial', 'Potencial') },
        { points: sample('cinetica'), color: C.verde, label: tx('Cinética', 'Cinética') },
        ...(friction === 'con' ? [{ points: sample('termica'), color: C.naranja, label: tx('Calor', 'Haku') }] : []),
      ]} />}
    note={tx('La bici baja sin pedalear. La masa cambia la energía, no la velocidad de abajo.', 'Bici oguejy opedalea’ỹre. Masa omoambue energía, ndaha’éi velocidad iguypegua.')}
  />;
}
