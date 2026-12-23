// La escena del colectivo, la primera experiencia de PyFis: un control de
// velocidad, un botón y la parada a 75 m. Sin meta, sin puntos y sin reloj en
// contra: el tiempo que se muestra es el del viaje. La usan el primer viaje, la
// bienvenida y la portada.
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { ColectivoFigura } from '../ui/Colectivo.jsx';
import { Button } from '../ui/kit.jsx';
import { DISTANCIA, MARCAS, VELOCIDAD, aKilometrosPorHora, numero, posicionEn, tiempoDeViaje, velocidadValida } from './viaje.js';
import './entry.css';

// Medidas del dibujo: 10 unidades por metro, como el colectivo de las láminas.
const U = 10;
const ESCALA_BUS = 1.25; // un poco más grande que a escala, para que se vea en el celular
const LARGO_BUS = 110 * ESCALA_BUS;
const RUEDA = 6.6 * ESCALA_BUS;
const SALIDA = 150; // dónde está el paragolpes delantero al salir (0 m)
const ANCHO = 1030; // todo el recorrido más la parada
const CIELO = 22; // el cielo que sobra arriba no se dibuja
const ALTO = 148;
const SUELO = 132;
const PX_POR_UNIDAD = 0.78; // en pantallas angostas la vista sigue al colectivo
const X = metros => SALIDA + metros * U;

const sinMovimiento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function Arbol({ x, escala = 1 }) {
  return <g transform={`translate(${x} ${SUELO}) scale(${escala})`}>
    <g fill="#E8A93A">
      <circle cx="-24" cy="-92" r="17" /><circle cx="-3" cy="-103" r="22" /><circle cx="21" cy="-96" r="19" />
      <circle cx="1" cy="-86" r="18" /><circle cx="33" cy="-84" r="11" /><circle cx="-36" cy="-80" r="10" />
    </g>
    <path d="M-5 0L-3 -60L-22 -80L-18 -84L-2 -69L-1 -90L4 -90L4 -68L19 -83L23 -79L5 -60L7 0Z" fill="#15233F" />
  </g>;
}

/** Parada con techo de chapa y banco; el techo arranca justo pasada la marca de 75 m. */
function Parada() {
  return <g>
    <path d="M912 74h5v58h-5zM984 74h5v58h-5z" fill="#15233F" />
    <path d="M927 98h3v34h-3zM968 98h3v34h-3z" fill="#15233F" />
    <path d="M922 98h54v5h-54zM922 107h54v5h-54zM919 117h60v5h-60z" fill="#B5430F" />
    <path d={`M902 76L914 55H987L999 76${'q-4.042 5 -8.083 0'.repeat(12)}Z`} fill="#3BA56A" />
    <path d="M920 57l-9 18M931 57l-7 18M942 57l-5 18M953 57l-3 18M964 57l-1 18M975 57l2 18" stroke="#2E8A57" strokeWidth="2.5" fill="none" />
  </g>;
}

function Escena({ metros, vista, descripcion }) {
  const frente = X(metros);
  const camara = Math.min(ANCHO - vista, Math.max(0, frente - vista / 2));
  const giro = (metros * U) / (2 * Math.PI * RUEDA) * 360;
  return <svg className="en-escena" viewBox={`${camara.toFixed(1)} ${CIELO} ${vista} ${ALTO}`} role="img" aria-label={descripcion}>
    <Arbol x={335} escala={0.45} />
    <Arbol x={545} escala={0.55} />
    <Arbol x={760} escala={0.42} />
    <Arbol x={975} escala={0.84} />
    <Parada />
    <rect x="0" y={SUELO} width={ANCHO} height={CIELO + ALTO - SUELO} fill="#B5430F" />
    {Array.from({ length: 21 }, (_, i) => <rect key={i} x={i * 50 + 20} y={SUELO + 31} width="17" height="3" fill="#D4662E" />)}
    {MARCAS.map(marca => <g key={marca} fill="#FBF8F1">
      <rect x={X(marca) - 2} y={SUELO} width="4" height="9" />
      <text x={X(marca)} y={SUELO + 26} textAnchor="middle" fontSize="18">{`${marca} m`}</text>
    </g>)}
    <ColectivoFigura x={frente - LARGO_BUS} y={SUELO - 1.6 * ESCALA_BUS} giro={giro} escala={ESCALA_BUS} />
  </svg>;
}

/**
 * conVelocidad: muestra el control; sin él, el viaje es a 10 m/s.
 * boton: estilo del botón principal. extras: acciones al lado cuando llegó.
 * onLlega({ velocidad, tiempo }). compacto: estado y botón en un renglón.
 */
export default function ViajeColectivo({ conVelocidad = true, boton = 'primary', extras = null, onLlega, compacto = false }) {
  const { t } = useTranslation();
  const [velocidad, setVelocidad] = useState(VELOCIDAD.inicial);
  const [viaje, setViaje] = useState({ estado: 'lista', segundos: 0 });
  const [anchoPx, setAnchoPx] = useState(() => (typeof window === 'undefined' ? 360 : window.innerWidth));
  const marco = useRef(null);
  const cuadro = useRef(0);
  const control = useRef(null);
  const id = useId();

  useEffect(() => () => cancelAnimationFrame(cuadro.current), []);
  useEffect(() => {
    const el = marco.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observador = new ResizeObserver(([entrada]) => setAnchoPx(entrada.contentRect.width));
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  const volver = () => {
    cancelAnimationFrame(cuadro.current);
    setViaje({ estado: 'lista', segundos: 0 });
  };

  const arrancar = () => {
    if (viaje.estado === 'viajando') return;
    cancelAnimationFrame(cuadro.current);
    const v = velocidad;
    const duracion = tiempoDeViaje(v);
    const llegar = () => {
      setViaje({ estado: 'llego', segundos: duracion });
      onLlega?.({ velocidad: v, tiempo: duracion });
    };
    if (sinMovimiento()) { llegar(); return; }
    setViaje({ estado: 'viajando', segundos: 0 });
    let inicio = null;
    const paso = ahora => {
      inicio ??= ahora;
      const segundos = (ahora - inicio) / 1000;
      if (segundos >= duracion) { llegar(); return; }
      setViaje({ estado: 'viajando', segundos });
      cuadro.current = requestAnimationFrame(paso);
    };
    cuadro.current = requestAnimationFrame(paso);
  };

  const enViaje = viaje.estado === 'viajando';
  const llego = viaje.estado === 'llego';
  const metros = posicionEn(velocidad, viaje.segundos);
  const vista = Math.min(ANCHO, Math.max(430, Math.round(Math.min(anchoPx, 1180) / PX_POR_UNIDAD)));
  const llegada = llego ? t('en.viaje.llego', { t: numero(viaje.segundos).texto }) : '';
  const estado = llego ? llegada : enViaje
    ? t('en.viaje.enCamino', { t: viaje.segundos.toFixed(1).replace('.', ','), d: Math.floor(metros) })
    : t('en.viaje.lista');
  const elegirOtra = () => { volver(); control.current?.focus(); };
  const kmh = numero(aKilometrosPorHora(velocidad)).texto;

  return <div className={`en-viaje${compacto ? ' es-compacto' : ''}`}>
    <div className="en-viaje-escenario" ref={marco} style={{ '--suelo': `${((CIELO + ALTO - SUELO) / ALTO) * 100}%` }}>
      <Escena metros={metros} vista={vista} descripcion={t('en.viaje.escena')} />
    </div>
    <div className="pf-wrap en-viaje-controles">
      <p className={`en-viaje-estado${llego ? ' es-llegada' : ''}`}>{estado}</p>
      {conVelocidad && <div className="en-velocidad">
        <div className="en-velocidad-cabeza">
          <label htmlFor={id}>{t('en.viaje.velocidad')}</label>
          <p aria-hidden="true"><b>{velocidad} m/s</b> <span>{t('en.viaje.kmh', { kmh })}</span></p>
        </div>
        <input ref={control} id={id} type="range" min={VELOCIDAD.min} max={VELOCIDAD.max} step="1" value={velocidad}
          style={{ '--lleno': `${((velocidad - VELOCIDAD.min) / (VELOCIDAD.max - VELOCIDAD.min)) * 100}%` }}
          aria-valuetext={t('en.viaje.valor', { v: velocidad, kmh })}
          onChange={event => { volver(); setVelocidad(velocidadValida(event.target.value)); }} />
        <div className="en-velocidad-extremos" aria-hidden="true"><span>{VELOCIDAD.min} m/s</span><span>{VELOCIDAD.max} m/s</span></div>
      </div>}
      <div className="pf-fila en-viaje-botones">
        {llego && !conVelocidad && extras}
        <Button kind={llego && !conVelocidad ? 'quiet' : boton} icon={llego ? 'repetir' : 'jugar'} aria-disabled={enViaje || undefined}
          onClick={llego && conVelocidad ? elegirOtra : arrancar}>
          {enViaje ? t('en.viaje.enViaje') : !llego ? t('en.viaje.marcha') : conVelocidad ? t('en.viaje.otra') : t('en.viaje.otraVez')}
        </Button>
        {llego && conVelocidad && extras}
      </div>
      <p className="pf-oculto" role="status">{enViaje ? t('en.viaje.salio', { v: velocidad }) : llegada}</p>
    </div>
  </div>;
}
