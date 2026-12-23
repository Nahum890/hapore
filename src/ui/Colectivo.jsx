// El colectivo de PyFis, el mismo de las láminas: 11 m de largo a 10 unidades
// por metro. <ColectivoFigura> es el dibujo para meter dentro de otra escena
// (origen: piso, bajo el paragolpes trasero); <Colectivo> es la figura suelta.
const VENTANAS = [6, 18.4, 30.8, 43.2, 55.6, 68];

/** `giro`: grados que giraron las ruedas (para que rueden lo que avanza). */
export function ColectivoFigura({ x = 0, y = 0, giro = 0, escala = 1 }) {
  return <g transform={`translate(${x} ${y}) scale(${escala})`}>
    <path d="M3 -34h96q5 0 6.5 5l4 14.5V-6H1v-23q0-5 2-5z" fill="#F26B3A" />
    <path d="M1 -14h108.5V-5.5q0 1.5-1.5 1.5H2.5Q1 -4 1 -5.5z" fill="#15233F" />
    <path d="M4.5 -29.5h80v12.5h-81z" fill="#FBF8F1" />
    {VENTANAS.map(left => <rect key={left} x={left} y="-28" width="10.6" height="9.5" rx="1" fill="#2F6FD1" />)}
    <path d="M86 -29.5h10.5V-4H86z" fill="#FBF8F1" />
    <path d="M87.3 -28h3.5V-6.5h-3.5zM92 -28h3.3V-6.5H92z" fill="#2F6FD1" />
    <path d="M98 -29.5h3.8l4.4 13H98z" fill="#2F6FD1" />
    <rect x="107.5" y="-11.5" width="2.5" height="4" fill="#FFD166" />
    <rect x="0" y="-12.5" width="2" height="4.5" fill="#B5430F" />
    {[25, 77].map(cx => <g key={cx} transform={`translate(${cx} -5) rotate(${giro})`}>
      <circle r="6.6" fill="#FBF8F1" /><circle r="5.6" fill="#15233F" /><circle r="2.4" fill="#FBF8F1" /><path d="M0 -2.4V2.4" stroke="#15233F" strokeWidth="1" />
    </g>)}
  </g>;
}

export default function Colectivo({ className, title }) {
  return <svg className={className} viewBox="0 0 111 36" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false"><ColectivoFigura x={0} y={35.5} /></svg>;
}
