// Calesita vista desde arriba: la velocidad va por la tangente y la aceleración
// apunta al centro. Al soltarse, sale derecho por la tangente (no hacia afuera).
import { useEffect, useState } from 'react';
import { Toggle, num, prefersReducedMotion, useFrame, useTx } from './SimKit.jsx';
import { Glyph, LineChart, Scene, SimShell, StepSlider, Tag, Vector, useReport } from './RouteKit.jsx';
import { C } from './art.jsx';
import { circular, circularReading, posicion, soltado } from './physics/circular.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.9), 280, 400);
const PLATFORM = 3.2; // radio de la calesita, en metros
// Después de soltarse se sigue hasta el borde de lo que se ve.
const flightTime = (radio, velocidad) => Math.min(2.5, Math.max(0.15, Math.sqrt(3.3 * 3.3 - radio * radio) / velocidad));
// Ancla del texto según hacia qué lado queda de su punto.
const side = dx => (dx > 0.35 ? 'start' : dx < -0.35 ? 'end' : 'middle');

/** Chico sentado, visto desde arriba, mirando en la dirección en que va. */
function Rider({ x, y, size, heading }) {
  return <g transform={`translate(${x} ${y}) rotate(${heading}) scale(${size / 24})`}>
    <rect x="-11" y="-11" width="22" height="22" rx="5" fill={C.ambar} />
    <ellipse cx="0" cy="0" rx="7" ry="11" fill={C.verde} />
    <circle cx="1" cy="0" r="6.5" fill={C.piel} />
    <path d="M1 -6.5a6.5 6.5 0 0 0 0 13q-3 -6.5 0 -13z" fill={C.noche} />
  </g>;
}

function Top({ w, h, radio, periodo, theta, released, vectors, data }) {
  const cx = w / 2, cy = h / 2;
  const s = Math.min(w, h) / (2 * PLATFORM + 1.1);
  const X = m => cx + m * s, Y = m => cy - m * s;
  const spin = -(theta * 180) / Math.PI;
  const at = released ? soltado({ radio, periodo }, released.theta, released.dt) : posicion(radio, theta);
  const dir = released ? released.theta : theta;
  const rider = { x: X(at.x), y: Y(at.y) };
  const tangent = { x: -Math.sin(dir), y: -Math.cos(dir) }; // en pantalla (y hacia abajo)
  const inward = { x: -Math.cos(dir), y: Math.sin(dir) };
  const size = Math.max(22, 0.55 * s);
  const vLength = clamp(18 + data.velocidad * 8, 0, Math.min(w, h) * 0.3);
  const aLength = clamp(14 + data.aceleracionCentripeta * 3, 0, radio * s - size * 0.6);
  // Suelto, si al final la flecha de v se saldría del dibujo, va detrás del chico, sobre la línea.
  let detras = false;
  if (released) {
    const fin = soltado({ radio, periodo }, released.theta, flightTime(radio, data.velocidad));
    const x = X(fin.x) + tangent.x * vLength, y = Y(fin.y) + tangent.y * vLength;
    detras = x < 10 || x > w - 10 || y < 10 || y > h - 10;
  }
  const atras = detras ? vLength + size / 2 : 0;
  const vFrom = { x: rider.x - tangent.x * atras, y: rider.y - tangent.y * atras };
  const vTip = { x: vFrom.x + tangent.x * vLength, y: vFrom.y + tangent.y * vLength };
  const aTip = { x: rider.x + inward.x * aLength, y: rider.y + inward.y * aLength };
  const release = released ? { x: X(radio * Math.cos(released.theta)), y: Y(radio * Math.sin(released.theta)) } : null;
  const keep = x => clamp(x, 46, w - 46);
  return <g>
    {[[18, 22], [w - 24, 30], [22, h - 26], [w - 30, h - 20]].map(([px, py], i) => <g key={i} fill={C.verde}>
      <circle cx={px} cy={py} r="11" /><circle cx={px + 10} cy={py + 6} r="8" />
    </g>)}
    <circle cx={cx} cy={cy} r={PLATFORM * s} fill={C.durazno} />
    <g transform={`rotate(${spin} ${cx} ${cy})`}>
      {[0, 2, 4, 6].map(i => {
        const a = (i * Math.PI) / 4, b = a + Math.PI / 4, R = PLATFORM * s;
        return <path key={i} d={`M${cx} ${cy}L${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)}A${R} ${R} 0 0 1 ${cx + R * Math.cos(b)} ${cy + R * Math.sin(b)}Z`} fill={C.celeste} />;
      })}
      {[0, 1, 2, 3].map(i => <path key={i} d={`M${cx - PLATFORM * s * Math.cos((i * Math.PI) / 4)} ${cy - PLATFORM * s * Math.sin((i * Math.PI) / 4)}L${cx + PLATFORM * s * Math.cos((i * Math.PI) / 4)} ${cy + PLATFORM * s * Math.sin((i * Math.PI) / 4)}`} stroke={C.noche} strokeWidth="2" />)}
      <circle cx={cx + PLATFORM * s * 0.86} cy={cy} r="5" fill={C.naranja} />
    </g>
    <circle cx={cx} cy={cy} r={PLATFORM * s} fill="none" stroke={C.noche} strokeWidth="4" />
    <circle cx={cx} cy={cy} r={radio * s} fill="none" stroke={C.noche} strokeWidth="1.5" strokeDasharray="3 6" />
    <circle cx={cx} cy={cy} r="9" fill={C.amarillo} stroke={C.noche} strokeWidth="3" />
    {release && <g>
      <path d={`M${release.x} ${release.y}l${tangent.x * PLATFORM * s * 3} ${tangent.y * PLATFORM * s * 3}`} stroke={C.tierra} strokeWidth="3" strokeDasharray="9 7" />
      <circle cx={release.x} cy={release.y} r="5" fill={C.tierra} />
    </g>}
    {!released && <path d={`M${cx} ${cy}L${rider.x} ${rider.y}`} stroke={C.noche} strokeWidth="2" strokeDasharray="6 5" />}
    {!released && <Tag x={cx + (rider.x - cx) * 0.42 + tangent.x * 13} y={cy + (rider.y - cy) * 0.42 + tangent.y * 15 + 4} anchor={side(tangent.x)}>r = {num(radio, 1)} m</Tag>}
    <Rider x={rider.x} y={rider.y} size={size} heading={(Math.atan2(tangent.y, tangent.x) * 180) / Math.PI} />
    {vectors && <Vector x1={vFrom.x} y1={vFrom.y} x2={vTip.x} y2={vTip.y} color={C.verdeTexto} />}
    {vectors && !released && <Tag x={keep(vTip.x + tangent.x * 14)} y={clamp(vTip.y + tangent.y * 14 + 4, 16, h - 6)} color={C.verdeTexto}>v = {num(data.velocidad, 1)} m/s</Tag>}
    {vectors && released && <Tag x={keep(rider.x - inward.x * (size + 26))} y={clamp(rider.y - inward.y * (size + 12), 16, h - 6)} color={C.verdeTexto}>v = {num(data.velocidad, 1)} m/s</Tag>}
    {vectors && !released && <Vector x1={rider.x} y1={rider.y} x2={aTip.x} y2={aTip.y} color={C.violeta} />}
    {vectors && !released && <Tag x={rider.x + inward.x * aLength * 0.6 - tangent.x * 17} y={clamp(rider.y + inward.y * aLength * 0.6 - tangent.y * 17 + 4, 16, h - 6)} anchor={side(-tangent.x)} color={C.violetaTexto}>a = {num(data.aceleracionCentripeta, 1)} m/s²</Tag>}
  </g>;
}

export default function CircularSim({ onReading, simple = true }) {
  const tx = useTx();
  const [radio, setRadio] = useState(2);
  const [periodo, setPeriodo] = useState(4);
  const [masa, setMasa] = useState(30);
  const [vectors, setVectors] = useState(true);
  const [phase, setPhase] = useState('idle'); // idle | running | paused | done (quieta)
  const [theta, setTheta] = useState(0.6);
  const [released, setReleased] = useState(null);
  const [hidden, setHidden] = useState(false);
  const data = circular({ radio, periodo });
  const report = useReport(onReading);
  const reportLater = useReport(onReading, 350);

  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useFrame(dt => {
    setTheta(value => (value + data.omega * dt) % (2 * Math.PI));
    if (released) {
      const next = released.dt + dt;
      const limit = flightTime(radio, data.velocidad);
      setReleased({ ...released, dt: Math.min(next, limit) });
      if (next >= limit) setPhase('done');
    }
  }, phase === 'running' && !hidden);

  const reset = () => { if (phase !== 'idle') report.clear(); setPhase('idle'); setReleased(null); setTheta(0.6); };
  const start = () => {
    setReleased(null);
    report(circularReading(data));
    setPhase(prefersReducedMotion() ? 'done' : 'running'); // sin animar: escena fija con las flechas
  };
  const release = () => {
    report(circularReading(data));
    const jump = prefersReducedMotion();
    setReleased({ theta, dt: jump ? flightTime(radio, data.velocidad) : 0 });
    setPhase(jump ? 'done' : 'running');
  };
  // Cambiar radio o periodo con la calesita andando cambia el resultado.
  const change = (setter, key) => value => {
    setter(value);
    if (released) reset();
    else if (phase !== 'idle') reportLater(circularReading(circular({ radio, periodo, [key]: value })));
  };

  const running = phase === 'running';
  const main = running && !released ? { text: tx('Pausar', 'Ejopyta'), icon: 'pause', on: () => setPhase('paused') }
    : phase === 'paused' ? { text: tx('Seguir', 'Esegi'), icon: 'play', on: () => setPhase('running') }
      : { text: released ? tx('Otra vez', 'Eha’ã jey') : tx('Poner en marcha', 'Emomýi'), icon: 'play', on: start };
  // Soltado va en línea recta y a la misma rapidez: nada lo acelera.
  const acceleration = released ? 0 : data.aceleracionCentripeta;
  const force = masa * acceleration;

  const sentence = released
    ? tx('Al soltarse sigue derecho, por la tangente: ya no hay fuerza hacia el centro.', 'Reheja: oho derécho, tangente rupi. Ndaipórivéima fuerza centro gotyo.')
    : phase === 'idle'
      ? tx('Poné en marcha la calesita y mirá las flechas.', 'Emomýi calesita ha ehecha flecha-kuéra.')
      : tx('La velocidad va por la tangente; la aceleración apunta al centro.', 'Velocidad oho tangente rupi; aceleración oñemaña centro gotyo.');

  const curve = Array.from({ length: 31 }, (_, i) => { const v = (i / 30) * 10; return [v, (v * v) / radio]; });

  return <SimShell
    simple={simple}
    label={tx('Calesita', 'Calesita')}
    scene={<Scene height={sceneHeight} label={released
      ? tx('El chico se soltó y sigue en línea recta por la tangente.', 'Mitã oheja ha oho derécho tangente rupi.')
      : tx(`Calesita vista desde arriba. El chico va a ${num(data.velocidad, 1)} m/s, a ${num(radio, 1)} m del centro, con aceleración de ${num(data.aceleracionCentripeta, 1)} m/s² hacia el centro.`, `Calesita yvate guive. Mitã oho ${num(data.velocidad, 1)} m/s-pe, ${num(radio, 1)} m centro-gui, aceleración ${num(data.aceleracionCentripeta, 1)} m/s² centro gotyo.`)}>
      {({ w, h }) => <Top w={w} h={h} radio={radio} periodo={periodo} theta={theta} released={released} vectors={vectors} data={data} />}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Rapidez', 'Rapidez'), value: num(data.velocidad, 1), unit: 'm/s' },
      { label: tx('Aceleración al centro', 'Aceleración centro gotyo'), value: num(acceleration, 1), unit: 'm/s²' },
      { label: tx('Una vuelta', 'Peteĩ vuelta'), value: num(periodo, 1), unit: 's' },
    ]}
    actions={<div className="sim-actions">
      <button type="button" className="sim-go" onClick={main.on}><Glyph name={main.icon} size={22} />{main.text}</button>
      <button type="button" className="sim-btn" onClick={release} disabled={phase === 'idle' || Boolean(released)}>{tx('Soltar', 'Eheja')}</button>
      {phase !== 'idle' && <button type="button" className="sim-icon-btn" onClick={reset} aria-label={tx('Volver al principio', 'Ñepyrũjey')} title={tx('Volver al principio', 'Ñepyrũjey')}><Glyph name="reset" /></button>}
    </div>}
    controls={<>
      <StepSlider label={tx('Distancia al centro (radio)', 'Centro-gui mombyry (radio)')} value={radio} min={1} max={3} step={0.5} unit="m" onChange={change(setRadio, 'radio')} />
      <StepSlider label={tx('Una vuelta cada', 'Peteĩ vuelta káda')} value={periodo} min={2} max={10} step={0.5} unit="s" onChange={change(setPeriodo, 'periodo')} />
    </>}
    advanced={<>
      <StepSlider label={tx('Masa del chico', 'Mitã masa')} value={masa} min={15} max={80} step={5} unit="kg" onChange={setMasa} />
      <p>{released
        ? tx('Fuerza hacia el centro: 0 N. Ya nadie lo sostiene.', 'Fuerza centro gotyo: 0 N. Ndaipórivéima ojokóva chupe.')
        : tx(`Fuerza hacia el centro: m·a = ${num(force, 0)} N.`, `Fuerza centro gotyo: m·a = ${num(force, 0)} N.`)}</p>
      <p>{tx('Visto desde el suelo, la fuerza neta apunta al centro. Arriba de la calesita sentís que algo te empuja hacia afuera (la «centrífuga»): es porque estás en un sistema que gira.', 'Yvýgui jahecha: fuerza neta oho centro gotyo. Calesita ári reñandu peteĩ mba’e nde’aparõ okápe («centrífuga»): ha’e reime haguére peteĩ sistema ojeréva ári.')}</p>
      <Toggle label={tx('Ver las flechas', 'Ehecha flecha-kuéra')} checked={vectors} onChange={setVectors} />
    </>}
    sums={<><p><b>v = 2π·r ÷ T</b> = 2π · {num(radio, 1)} ÷ {num(periodo, 1)} = {num(data.velocidad)} m/s</p><p><b>a = v² ÷ r</b> = {num(data.velocidad)}² ÷ {num(radio, 1)} = {num(data.aceleracionCentripeta)} m/s²</p><p><b>F = m·a</b> = {num(masa)} · {num(data.aceleracionCentripeta)} = {num(force, 0)} N</p></>}
    graphs={<LineChart title={tx('Aceleración al centro según la rapidez (mismo radio)', 'Aceleración centro gotyo rapidez rupi (peteĩ radio)')} xLabel="v (m/s)" yLabel="a (m/s²)" xMax={10} yMax={100 / radio}
      series={[{ points: curve, color: C.violeta }]} marker={released ? [] : [[data.velocidad, data.aceleracionCentripeta, C.violeta]]} />}
    note={tx('Vista desde arriba. La rapidez no cambia; la dirección sí, todo el tiempo.', 'Yvate guive jahecha. Rapidez ndokambiái; dirección katu okambia akóinte.')}
  />;
}
