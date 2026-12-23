// El penal: la pelota sale del punto penal y se calcula a qué altura cruza la
// línea del arco (11 m; travesaño a 2,44 m). No es el problema del alcance: acá
// importa dónde va la pelota cuando llega a la línea.
import { useState } from 'react';
import { Toggle, num, useTx } from './SimKit.jsx';
import { LineChart, RunButtons, Scene, SimShell, StepSlider, Tag, Vector, useReport, useRun } from './RouteKit.jsx';
import { Ball, C, Person } from './art.jsx';
import { G } from './physics/common.js';
import { ARCO, penal, penalReading } from './physics/projectile.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sceneHeight = w => clamp(Math.round(w * 0.6), 210, 320);
const shotKey = shot => `${shot.velocidad}-${shot.angulo}`;
const BEHIND = 2.2, VIEW = 15.6; // metros a la vista, desde 2,2 m detrás de la pelota
// Un gol nunca se muestra como «2,44 m»: la altura se recorta a 2,43.
const shownHeight = p => (p.gol ? Math.min(p.alturaEnArco, 2.43) : p.alturaEnArco);

/** La parábola hasta la línea (o el piso) y lo que pasa después, para animarlo. */
function journey(p) {
  const f = p.vuelo;
  const fly = time => ({ x: f.x(time), y: Math.max(0, f.y(time)) });
  if (p.resultado === 'pica') return { end: f.tiempo, at: t => fly(Math.min(t, f.tiempo)) };
  const hit = p.tiempoAlArco;
  if (p.resultado === 'gol') {
    // Entra en la red: sigue un poco y cae adentro del arco.
    const into = Math.min(f.tiempo, hit + 1.3 / f.vx);
    const low = fly(into);
    return { end: into + Math.sqrt((2 * low.y) / G), at: t => (t <= into ? fly(t) : { x: low.x, y: Math.max(0, low.y - 0.5 * G * (t - into) ** 2) }) };
  }
  if (p.resultado === 'travesano') {
    // Pega y vuelve hacia la cancha mientras cae.
    const y = p.alturaEnArco;
    return { end: hit + Math.sqrt((2 * y) / G), at: t => (t <= hit ? fly(t) : { x: ARCO.distancia - 0.25 * f.vx * (t - hit), y: Math.max(0, y - 0.5 * G * (t - hit) ** 2) }) };
  }
  const end = Math.min(f.tiempo, 14 / f.vx);
  return { end, at: t => fly(Math.min(t, end)) };
}

function Pitch({ w, h, shot, p, t, done, running, shots, parts }) {
  const ground = h - 40;
  const s = (w - 12) / VIEW;
  const X = m => 6 + (m + BEHIND) * s;
  const Y = m => ground - m * s;
  const path = (play, until) => Array.from({ length: 61 }, (_, i) => (i / 60) * until)
    .map((time, i) => { const q = play.at(time); return `${i ? 'L' : 'M'}${X(q.x).toFixed(1)} ${Y(q.y).toFixed(1)}`; }).join('');
  const play = journey(p);
  const now = play.at(t);
  const rad = (shot.angulo * Math.PI) / 180;
  const launch = 20 + shot.velocidad * 1.5;
  const idle = !running && !done && t === 0;
  const radius = Math.max(6, 0.11 * s);
  const bx = X(now.x), by = Y(now.y) - radius;
  const crossed = p.resultado !== 'pica' && t >= p.tiempoAlArco - 1e-9;
  const k = 1.7;
  const post = X(ARCO.distancia), bar = Y(ARCO.travesano + ARCO.grosor / 2);
  const shown = shownHeight(p);
  return <g>
    <rect x="0" y={ground} width={w} height={h - ground} fill={C.verde} />
    <circle cx={X(0)} cy={ground + 2} r="3" fill={C.crema} />
    <rect x={post - 2} y={ground} width="4" height="10" fill={C.crema} />
    <path d={`M${post} ${bar}L${X(ARCO.distancia + 1.2)} ${bar + 6}L${X(ARCO.distancia + 2)} ${ground}H${post}Z`} fill={C.papel} />
    <g stroke="var(--pf-borde-fuerte, #8C8269)" strokeWidth="1" fill="none">
      {[0.25, 0.5, 0.75].map(q => <path key={q} d={`M${post} ${bar + (ground - bar) * q}L${X(ARCO.distancia + 1.2 + 0.8 * q)} ${bar + 6 + (ground - bar - 6) * q}`} />)}
      {[0.3, 0.65].map(q => <path key={q} d={`M${post + (X(ARCO.distancia + 1.2) - post) * q} ${bar + 6 * q}L${post + (X(ARCO.distancia + 2) - post) * q} ${ground}`} />)}
      <path d={`M${post} ${bar}L${X(ARCO.distancia + 1.2)} ${bar + 6}L${X(ARCO.distancia + 2)} ${ground}`} />
    </g>
    <path d={`M${post} ${ground}V${bar}`} stroke={C.noche} strokeWidth="6" />
    <path d={`M${post} ${ground}V${bar}`} stroke={C.papel} strokeWidth="2.6" />
    <circle cx={post} cy={bar} r="4.5" fill={C.papel} stroke={C.noche} strokeWidth="2" />
    <Tag x={post - 9} y={bar - 6} anchor="end">2,44 m</Tag>
    <path d={`M${X(0)} ${ground + 20}H${post}M${X(0)} ${ground + 15}v10M${post} ${ground + 15}v10`} stroke={C.noche} strokeWidth="2" />
    <rect x={(X(0) + post) / 2 - 22} y={ground + 11} width="44" height="18" rx="4" fill={C.crema} />
    <Tag x={(X(0) + post) / 2} y={ground + 24} plain>11 m</Tag>
    <Person x={X(-0.6)} y={ground} s={s} pose="patea" albirroja shirt={C.tierra} pants={C.azul} />
    {shots.map(item => {
      const q = penal(item);
      const other = journey(q);
      const y = q.resultado === 'pica' ? null : Y(q.alturaEnArco);
      return <g key={shotKey(item)} opacity=".55">
        <path d={path(other, q.resultado === 'pica' ? other.end : q.tiempoAlArco)} fill="none" stroke={C.noche} strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />
        {y !== null && y > 12 && <><circle cx={post} cy={y} r="3.5" fill={C.noche} /><Tag x={post + 8} y={y + 4} anchor="start" small>{num(item.angulo)}°</Tag></>}
      </g>;
    })}
    {t > 0 && <path d={path(play, Math.min(t, play.end))} fill="none" stroke={C.noche} strokeWidth="2.5" strokeLinecap="round" />}
    {idle && <g>
      <Vector x1={X(0)} y1={ground - radius} x2={X(0) + launch * Math.cos(rad)} y2={ground - radius - launch * Math.sin(rad)} color={C.verdeTexto} />
      <Tag x={X(0) + launch * Math.cos(rad) - 4} y={ground - radius - launch * Math.sin(rad) - 11} color={C.verdeTexto}>{num(shot.angulo)}° · {num(shot.velocidad)} m/s</Tag>
    </g>}
    <Ball x={bx} y={by} r={radius} spin={t * 620} />
    {running && parts && t < (p.tiempoAlArco ?? p.vuelo.tiempo) && <g>
      <Vector x1={bx} y1={by} x2={bx + p.vuelo.vx * k} y2={by} color={C.tierra} width={3} head={8} label="vx" at={{ x: bx + p.vuelo.vx * k + 3, y: by + 14, anchor: 'start' }} />
      <Vector x1={bx} y1={by} x2={bx} y2={by - p.vuelo.vyEn(t) * k} color={C.azulTexto} width={3} head={8} label="vy" at={{ x: bx - 5, y: by - p.vuelo.vyEn(t) * k - 4, anchor: 'end' }} />
    </g>}
    {crossed && (Y(p.alturaEnArco) > 18
      ? <g>
        <path d={`M${post - 12} ${Y(p.alturaEnArco)}H${post}`} stroke={C.tierra} strokeWidth="2.5" />
        <circle cx={post} cy={Y(p.alturaEnArco)} r="4" fill={C.naranja} stroke={C.noche} strokeWidth="1.5" />
        <Tag x={post - 14} y={Y(p.alturaEnArco) + (p.alturaEnArco > 1.6 ? 20 : -10)} anchor="end" color={C.tierra}>{num(shown)} m</Tag>
      </g>
      : <Tag x={post - 8} y="22" anchor="end" color={C.tierra} big>↑ {num(shown)} m</Tag>)}
  </g>;
}

export default function PenaltySim({ onReading, simple = true }) {
  const tx = useTx();
  const [angulo, setAngulo] = useState(12);
  const [velocidad, setVelocidad] = useState(20);
  const [parts, setParts] = useState(false);
  const [shots, setShots] = useState([]);
  const shot = { velocidad, angulo };
  const p = penal(shot);
  const play = journey(p);
  const playback = clamp(play.end * 2.4, 1.8, 4.2);
  const report = useReport(onReading);
  const run = useRun({
    duration: play.end,
    playback,
    onFinish: () => {
      report(penalReading(p));
      setShots(list => [...list.filter(item => shotKey(item) !== shotKey(shot)), shot].slice(-3));
    },
    onReset: report.clear,
  });
  const t = run.time;
  const change = setter => value => { setter(value); run.reset(); };
  const reached = run.done || (run.phase !== 'idle' && p.resultado !== 'pica' && t >= p.tiempoAlArco);
  const height = shownHeight(p);
  const near = p.resultado === 'travesano' || (p.resultado === 'arriba' && p.alturaEnArco <= 3);
  const tone = run.done ? (p.gol ? 'bien' : near ? 'casi' : undefined) : undefined;

  const sentence = run.done
    ? p.resultado === 'gol'
      ? tx(`¡Gol! Cruzó la línea a ${num(height)} m de altura, ${num(p.tiempoAlArco)} s después de patear.`, `¡Gol! Ohasa línea ${num(height)} m yvate, ${num(p.tiempoAlArco)} s epatea rire.`)
      : p.resultado === 'travesano'
        ? tx(`¡Casi! Pegó en el travesaño: llegaba a ${num(height)} m y el travesaño está a 2,44 m.`, `¡Haimete! Ombota travesaño: og̃uahẽ ${num(height)} m-pe ha travesaño oĩ 2,44 m-pe.`)
        : p.resultado === 'arriba'
          ? near
            ? tx(`¡Casi! Pasó apenas por arriba: ${num(height)} m.`, `¡Haimete! Ohasa michĩmi travesaño ári: ${num(height)} m.`)
            : tx(`La pelota pasó por arriba: ${num(height, 1)} m.`, `Pelota ohasa travesaño ári: ${num(height, 1)} m.`)
          : tx(`La pelota picó antes del arco: cayó a ${num(p.cae, 1)} m.`, `Pelota opika arco mboyve: ho’a ${num(p.cae, 1)} m-pe.`)
    : run.phase === 'idle'
      ? tx('Elegí el ángulo y la rapidez, y pateá el penal.', 'Eiporavo ángulo ha rapidez, ha epatea penal.')
      : tx('La pelota va hacia el arco.', 'Pelota oho arco gotyo.');

  // El gráfico llega hasta la línea del arco (o hasta el pique): más allá la red o el palo cambian el camino.
  const reach = p.resultado === 'pica' ? p.cae : ARCO.distancia;
  const heightAt = x => Math.max(0, p.vuelo.vx > 0 ? p.vuelo.y(x / p.vuelo.vx) : 0);
  const trajectory = Array.from({ length: 53 }, (_, i) => (i / 52) * reach).map(x => [x, heightAt(x)]);
  const ball = play.at(t);
  const dot = reached ? reach : clamp(ball.x, 0, reach);
  const top = Math.max(3, ...trajectory.map(point => point[1])) * 1.1;

  return <SimShell
    simple={simple}
    label={tx('Penal', 'Penal')}
    tone={tone}
    scene={<Scene height={sceneHeight} label={reached && p.resultado !== 'pica'
      ? tx(`La pelota cruza la línea del arco a ${num(height)} m. El travesaño está a 2,44 m.`, `Pelota ohasa arco línea ${num(height)} m yvate. Travesaño oĩ 2,44 m-pe.`)
      : run.done
        ? tx(`La pelota picó a ${num(p.cae, 1)} m, antes de la línea del arco.`, `Pelota opika ${num(p.cae, 1)} m-pe, arco línea mboyve.`)
        : tx(`Penal desde 11 m: ángulo ${num(angulo)} grados, rapidez ${num(velocidad)} m/s. Travesaño a 2,44 m.`, `Penal 11 m-gui: ángulo ${num(angulo)} grado, rapidez ${num(velocidad)} m/s. Travesaño 2,44 m-pe.`)}>
      {({ w, h }) => <>
        <Pitch w={w} h={h} shot={shot} p={p} t={t} done={run.done} running={run.running || run.phase === 'paused'} parts={parts}
          shots={shots.filter(item => !(run.phase !== 'idle' && shotKey(item) === shotKey(shot)))} />
        {run.running && playback > play.end * 1.3 && <g><rect x="8" y="8" width="124" height="26" rx="6" fill={C.arena} /><Tag x={16} y={26} anchor="start" small plain>{tx('cámara lenta', 'mbeguekatúpe')}</Tag></g>}
      </>}
    </Scene>}
    sentence={sentence}
    facts={[
      { label: tx('Altura en la línea', 'Yvatekue línea-pe'), value: reached && p.resultado !== 'pica' ? num(height) : '—', unit: 'm' },
      { label: tx('Tiempo hasta el arco', 'Tiempo arco peve'), value: reached && p.resultado !== 'pica' ? num(p.tiempoAlArco) : '—', unit: 's' },
    ]}
    actions={<RunButtons run={run} label={tx('Patear', 'Epatea')} again={tx('Patear otra vez', 'Epatea jey')} />}
    controls={<>
      <StepSlider label={tx('Ángulo', 'Ángulo')} value={angulo} min={3} max={45} step={1} unit="°" onChange={change(setAngulo)} />
      <StepSlider label={tx('Rapidez de la pelota', 'Pelota rapidez')} value={velocidad} min={8} max={35} step={1} unit="m/s" hint={tx(`Son ${num(velocidad * 3.6, 0)} km/h.`, `Ha’e ${num(velocidad * 3.6, 0)} km/h.`)} onChange={change(setVelocidad)} />
    </>}
    advanced={<>
      <Toggle label={tx('Ver vx y vy', 'Ehecha vx ha vy')} checked={parts} onChange={setParts} />
      {shots.length > 0 && <button type="button" className="sim-btn" onClick={() => { setShots([]); run.reset(); }}>{tx('Borrar los tiros anteriores', 'Embogue umi tiro tenondegua')}</button>}
    </>}
    sums={p.resultado === 'pica'
      ? <p>{tx('La pelota toca el piso a', 'Pelota opoko yvýre')} R = v² · sen(2θ) ÷ g = {num(p.cae, 2)} m, {tx('antes de los 11 m.', '11 m mboyve.')}</p>
      : <><p><b>t = 11 ÷ (v · cos θ)</b></p><p>t = 11 ÷ ({num(velocidad)} · cos {num(angulo)}°) = {num(p.tiempoAlArco, 3)} s</p><p><b>y = v · sen θ · t − ½ · g · t²</b></p><p>y = {num(p.vuelo.vy, 2)} · {num(p.tiempoAlArco, 3)} − 4,9 · {num(p.tiempoAlArco, 3)}² = {num(height)} m</p></>}
    graphs={<LineChart title={tx('Altura según la distancia', 'Yvatekue distancia rupi')} xLabel="x (m)" yLabel="y (m)" xMax={13} yMax={top} upTo={reached ? Infinity : dot}
      series={[{ points: trajectory, color: C.azul }]} marker={[[ARCO.distancia, ARCO.travesano, C.noche], [dot, heightAt(dot), C.naranja]]} />}
    note={tx('La pelota se toma como un punto y no se cuenta el aire. El punto negro del gráfico es el travesaño.', 'Pelota oñemombyte peteĩ punto-ramo, aire’ỹre. Gráfico punto hũ ha’e travesaño.')}
  />;
}
