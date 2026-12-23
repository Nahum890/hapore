// Encuentro de dos móviles (tema de catálogo, fuera del recorrido): el colectivo
// va a velocidad constante y la moto arranca del reposo y acelera.
import { useEffect, useMemo, useState } from 'react';
import { Sim, Stage, Slider, PlayBar, Readouts, Graph, Verdict, useSimClock, useTx, num, INK, COLORS } from './SimKit.jsx';
import { ColectivoFigura } from '../ui/Colectivo.jsx';
import { Moto, C } from './art.jsx';

const ROAD_M = 200;
const X0 = 40, X1 = 600;
const S = (X1 - X0) / ROAD_M;
const px = meters => X0 + Math.max(-10, Math.min(ROAD_M + 10, meters)) * S;
const MAX_T = 20;

export default function MotionCompare() {
  const tx = useTx();
  const [v, setV] = useState(10);
  const [a, setA] = useState(2);
  const clock = useSimClock({ maxTime: MAX_T });
  const t = clock.time;
  const bus = { x: v * t, v };
  const moto = { x: 0.5 * a * t * t, v: a * t };
  const meet = { t: (2 * v) / a, x: (2 * v * v) / a };
  const finished = bus.x >= ROAD_M + 8 && moto.x >= ROAD_M + 8;
  useEffect(() => { if (clock.running && finished) clock.setRunning(false); }, [clock, finished]);
  const samples = useMemo(() => Array.from({ length: 201 }, (_, index) => {
    const s = (index / 200) * MAX_T;
    return [s, v * s, 0.5 * a * s * s, a * s];
  }), [v, a]);
  const shown = samples.filter(point => point[0] <= t + 1e-9);
  const change = setter => value => { setter(value); clock.reset(); };
  const roadY = 168;

  return <Sim
    title={tx('Encuentro', 'Ñembojoja')}
    subtitle={tx('El colectivo va a velocidad constante; la moto arranca del reposo y acelera. ¿Dónde se encuentran?', 'Colectivo oho velocidad constante-pe; moto osẽ reposo-gui ha oacelera. ¿Moõpa ojotopa?')}
    controls={<>
      <PlayBar running={clock.running} onToggle={clock.toggle} onReset={clock.reset} time={t} />
      <Slider label={tx('Velocidad del colectivo', 'Colectivo velocidad')} value={v} min={4} max={20} step={1} unit="m/s" onChange={change(setV)} />
      <Slider label={tx('Aceleración de la moto', 'Moto aceleración')} value={a} min={0.5} max={5} step={0.5} unit="m/s²" onChange={change(setA)} />
    </>}
    readouts={<>
      <Readouts items={[
        { label: tx('Colectivo x', 'Colectivo x'), value: bus.x, unit: 'm' },
        { label: tx('Colectivo v', 'Colectivo v'), value: bus.v, unit: 'm/s' },
        { label: tx('Moto x', 'Moto x'), value: moto.x, unit: 'm' },
        { label: tx('Moto v', 'Moto v'), value: moto.v, unit: 'm/s' },
      ]} />
      <Verdict tone={t >= meet.t ? 'good' : 'info'}>{meet.x <= ROAD_M
        ? tx(`Se encuentran a los ${num(meet.t)} s, a ${num(meet.x)} m de la salida.`, `Ojotopa ${num(meet.t)} s-pe, ${num(meet.x)} m osẽhágui.`)
        : tx(`Se encontrarían a ${num(meet.x)} m: fuera de este camino de ${ROAD_M} m.`, `Ojotopáta ${num(meet.x)} m-pe: ko tape ${ROAD_M} m okápe.`)}</Verdict>
    </>}
    graphs={<>
      <Graph title={tx('Posición en el tiempo (x–t)', 'Posición tiempo-pe (x–t)')} xLabel="t (s)" yLabel="x (m)" xMax={MAX_T} yMin={0}
        series={[{ points: shown.map(p => [p[0], p[1]]), color: COLORS.red, label: tx('Colectivo', 'Colectivo') }, { points: shown.map(p => [p[0], p[2]]), color: COLORS.amber, label: 'Moto' }]} />
      <Graph title={tx('Velocidad en el tiempo (v–t)', 'Velocidad tiempo-pe (v–t)')} xLabel="t (s)" yLabel="v (m/s)" xMax={MAX_T}
        series={[{ points: shown.map(p => [p[0], v]), color: COLORS.red }, { points: shown.map(p => [p[0], p[3]]), color: COLORS.amber }]} />
    </>}
    footer={tx('En el gráfico v–t, el área bajo la línea es la distancia recorrida.', 'Gráfico v–t-pe, área línea iguýpe ha’e distancia oguatáva.')}
  >
    <Stage width={640} height={250} label={tx(`Colectivo a ${num(bus.x)} m y moto a ${num(moto.x)} m de la salida.`, `Colectivo ${num(bus.x)} m-pe ha moto ${num(moto.x)} m-pe.`)}>
      <rect x="0" y={roadY - 34} width="640" height="68" fill={C.noche2} />
      <path d={`M0 ${roadY}H640`} stroke={C.crema} strokeWidth="3" strokeDasharray="18 14" />
      <rect x="0" y={roadY + 34} width="640" height="48" fill={C.tierra} />
      {Array.from({ length: ROAD_M / 20 + 1 }, (_, index) => index * 20).map(m => <text key={m} x={px(m)} y={roadY + 56} textAnchor="middle" className="sim-tick" style={{ fill: '#FFF3D6' }}>{m} m</text>)}
      {meet.x <= ROAD_M && <g>
        <path d={`M${px(meet.x)} ${roadY - 60}v94`} stroke={COLORS.green} strokeWidth="2.5" strokeDasharray="5 4" />
        <text x={px(meet.x)} y={roadY - 68} textAnchor="middle" className="sim-label" fill={COLORS.green}>{tx('encuentro', 'ñembojoja')}</text>
      </g>}
      <ColectivoFigura x={px(bus.x) - 66} y={roadY - 6} escala={0.6} giro={bus.x * 60} />
      <Moto x={px(moto.x) - 14} y={roadY + 28} s={14} giro={moto.x * 100} />
      <text x="40" y={30} className="sim-label" fill={INK}>{tx('Salida: 0 m', 'Ñepyrũ: 0 m')}</text>
    </Stage>
  </Sim>;
}
