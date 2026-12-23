// Dibujos planos de las escenas (serigrafía de libro de texto): solo los colores
// de la paleta, sin contornos, degradados ni sombras. Cada figura se dibuja en
// unidades de 10 por metro con el origen donde apoya en el piso; `s` es la
// escala de la escena en px por metro.
export const C = {
  noche: 'var(--pf-noche, #15233F)',
  noche2: 'var(--pf-noche-2, #1E3157)',
  crema: 'var(--pf-crema, #FBF8F1)',
  arena: 'var(--pf-arena, #F3EDE0)',
  borde: 'var(--pf-borde, #E4DAC4)',
  papel: 'var(--pf-papel, #FFFFFF)',
  naranja: 'var(--pf-naranja, #F26B3A)',
  tierra: 'var(--pf-naranja-texto, #B5430F)',
  durazno: 'var(--pf-durazno, #FFE9DE)',
  azul: 'var(--pf-azul, #2F6FD1)',
  azulTexto: 'var(--pf-azul-texto, #2459AD)',
  celeste: 'var(--pf-celeste, #E6EEFB)',
  amarillo: 'var(--pf-amarillo, #FFD166)',
  verde: 'var(--pf-verde, #3BA56A)',
  verdeTexto: 'var(--pf-verde-texto, #1E6B41)',
  ambar: 'var(--pf-ambar, #E8A93A)',
  ambarTexto: 'var(--pf-ambar-texto, #7A4B00)',
  violeta: 'var(--pf-violeta, #6B4FC8)',
  violetaTexto: 'var(--pf-violeta-texto, #5A3FB5)',
  turquesa: 'var(--pf-turquesa, #2BA7B0)',
  texto2: 'var(--pf-texto-2, #4A566E)',
  piel: '#B9784E', // único color fuera de la paleta: la piel
};

const place = (x, y, s, flip = false) => `translate(${x} ${y}) scale(${(flip ? -s : s) / 10} ${s / 10})`;
const limb = (d, color, width) => <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;

/**
 * Persona de 1,70 m. pose: 'parada' | 'empuja' | 'tira' | 'carga' | 'patea'.
 * Mira hacia la derecha (flip la da vuelta). `albirroja`: camiseta a rayas.
 */
export function Person({ x, y, s, pose = 'parada', shirt = C.azul, pants = C.noche, flip = false, albirroja = false }) {
  const P = {
    parada: { legs: 'M-1.2 0L-.7 -4.4L0 -8.4L.7 -4.4L1.3 0', hip: [0, -8.4], neck: [0, -13.6], head: [0, -15.6], arms: 'M-1.4 -13L-2.9 -10.8L-3.1 -8M1.4 -13L2.9 -10.8L3.1 -8' },
    empuja: { legs: 'M-5.2 0L-3 -4.2L-1.2 -7.8L0 -4.2L.6 0', hip: [-1.2, -7.8], neck: [1.6, -12.4], head: [2.6, -14.2], arms: 'M1.3 -11.8L3.4 -9.6L6 -7.8' },
    tira: { legs: 'M-2.2 0L-1 -4.2L0 -8.2L1.6 -4.4L2.8 0', hip: [0, -8.2], neck: [-1.6, -13.2], head: [-2.1, -15.2], arms: 'M-1.3 -12.6L.4 -10.4L3 -10.4' },
    carga: { legs: 'M-1.4 0L-.8 -4.4L0 -8.4L.8 -4.4L1.4 0', hip: [0, -8.4], neck: [0, -13.6], head: [0, -15.8], arms: 'M0 -13L2.2 -11.8L1.2 -14.4' },
    patea: { legs: 'M-1.6 0L-1 -4.4L0 -8.2L2.4 -5.2L5 -3.4', hip: [0, -8.2], neck: [-.9, -13.3], head: [-1, -15.3], arms: 'M-.8 -12.8L-3.6 -11.4L-4.6 -9.4M-.8 -12.8L2.2 -11.6L3.6 -13' },
  }[pose];
  const [hx, hy] = P.hip, [nx, ny] = P.neck;
  return <g transform={place(x, y, s, flip)}>
    {limb(P.legs, pants, 1.7)}
    {limb(`M${hx} ${hy}L${nx} ${ny}`, shirt, 3.8)}
    {albirroja && <path d={`M${hx - .9} ${hy}L${nx - .9} ${ny + .3}M${hx + .9} ${hy}L${nx + .9} ${ny + .3}`} stroke={C.crema} strokeWidth=".8" />}
    {limb(P.arms, C.piel, 1.15)}
    <circle cx={P.head[0]} cy={P.head[1]} r="1.7" fill={C.piel} />
    <path d={`M${P.head[0] - 1.75} ${P.head[1] - .15}a1.75 1.75 0 0 1 3.5 0z`} fill={C.noche} />
  </g>;
}

/** Árbol de copa redonda (unos 5 m). */
export function RoundTree({ x, y, s, color = C.verde }) {
  return <g transform={place(x, y, s)}>
    <path d="M-2.2 0L-1.1 -26H1.1L2.2 0Z" fill={C.noche} />
    <circle cx="-9" cy="-30" r="12" fill={color} />
    <circle cx="9" cy="-31" r="12.5" fill={color} />
    <circle cx="0" cy="-40" r="13" fill={color} />
  </g>;
}

/** Cocotero (mbokaja), unos 7 m. */
export function Palm({ x, y, s }) {
  return <g transform={place(x, y, s)}>
    <path d="M-1.8 0Q-.4 -30 2 -58H4.2Q2.2 -30 1.8 0Z" fill={C.noche} />
    <path d="M3 -58Q-8 -74 -22 -62Q-9 -64 3 -58ZM3 -58Q16 -76 29 -60Q16 -63 3 -58ZM3 -58Q-4 -66 -18 -48Q-5 -55 3 -58ZM3 -58Q12 -64 23 -44Q11 -54 3 -58ZM3 -58Q-2 -80 8 -82Q9 -70 3 -58Z" fill={C.verde} />
    <circle cx="1" cy="-55" r="2.2" fill={C.ambar} />
    <circle cx="5" cy="-54.5" r="2.2" fill={C.ambar} />
  </g>;
}

/** Casa de campo (5 m de frente). */
export function House({ x, y, s }) {
  return <g transform={place(x, y, s)}>
    <rect x="-22" y="-24" width="44" height="24" fill={C.ambar} />
    <path d="M-28 -22L0 -38L28 -22Z" fill={C.verde} />
    <rect x="-5" y="-15" width="10" height="15" fill={C.noche} />
    <rect x="-17" y="-18" width="8" height="8" fill={C.crema} />
    <rect x="9" y="-18" width="8" height="8" fill={C.crema} />
  </g>;
}

/** Parada de colectivo con techo verde y banco. Frente de 3 m. */
export function BusStop({ x, y, s }) {
  return <g transform={place(x, y, s)}>
    <path d="M-15 -26V0M13 -26V0" stroke={C.noche} strokeWidth="1.6" />
    <path d="M-18 -30h34v3.5q-3.4 3 -6.8 0q-3.4 3 -6.8 0q-3.4 3 -6.8 0q-3.4 3 -6.8 0q-3.4 3 -6.8 0z" fill={C.verde} />
    <path d="M-13 -9h24v2.4h-24zM-13 -15h24v2h-24z" fill={C.tierra} />
    <path d="M-11 -7V0M9 -7V0" stroke={C.tierra} strokeWidth="1.8" />
  </g>;
}

/** Cartel sobre un poste, con texto a tamaño de pantalla (no se achica). */
export function Sign({ x, y, height = 56, lines, color = C.amarillo }) {
  const w = Math.max(...lines.map(line => line.length)) * 8.4 + 14;
  const h = lines.length * 16 + 8;
  return <g>
    <rect x={x - 2} y={y - height} width="4" height={height} fill={C.noche} />
    <rect x={x - w / 2} y={y - height - h + 6} width={w} height={h} rx="4" fill={color} />
    {lines.map((line, index) => <text key={line} x={x} y={y - height - h + 6 + 17 + index * 16} textAnchor="middle" className="sim-lbl sim-lbl-plano">{line}</text>)}
  </g>;
}

/** Alambrado de postes de madera entre x1 y x2. */
export function Fence({ x1, x2, y, s, offset = 0 }) {
  const gap = 2.5 * s;
  const posts = [];
  for (let x = x1 - ((offset * s) % gap + gap) % gap; x < x2 + gap; x += gap) posts.push(x);
  return <g>
    <path d={`M${x1} ${y - s}H${x2}M${x1} ${y - 0.55 * s}H${x2}`} stroke={C.tierra} strokeWidth={Math.max(1, s * 0.05)} />
    {posts.map((x, index) => <rect key={index} x={x} y={y - 1.15 * s} width={Math.max(2, s * 0.1)} height={1.15 * s} fill={C.tierra} />)}
  </g>;
}

const wheel = (cx, cy, r, angle = 0, hub = C.crema) => <g transform={`translate(${cx} ${cy}) rotate(${angle % 360})`}>
  <circle r={r} fill={C.noche} />
  <circle r={r * 0.56} fill={hub} />
  <path d={`M0 ${-r * 0.56}V${r * 0.56}M${-r * 0.56} 0H${r * 0.56}`} stroke={C.noche} strokeWidth={r * 0.16} />
</g>;

/** Moto de 2 m con conductor. Origen: piso, debajo del centro. */
export function Moto({ x, y, s, giro = 0 }) {
  return <g transform={place(x, y, s)}>
    {wheel(-7, -3, 3, giro)}
    {wheel(7, -3, 3, giro)}
    <path d="M-7 -3L-2 -5.5H3L7 -3" fill="none" stroke={C.noche} strokeWidth="1.2" />
    <path d="M7 -3L4.6 -10.4M3.4 -10.8H6" fill="none" stroke={C.noche} strokeWidth="1.1" strokeLinecap="round" />
    <path d="M-7.6 -8.4H.2Q1.8 -10.2 4.6 -9.6L5.4 -6.8Q2.6 -4.8 -.4 -5H-5.2Z" fill={C.naranja} />
    <rect x="-6.6" y="-9.6" width="6.4" height="1.6" rx=".8" fill={C.noche} />
    <path d="M-3.4 -9.6L.2 -9.2L1.6 -4.8M-3.6 -9.8L-2 -14.6" fill="none" stroke={C.noche} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-2.4 -14L1.2 -12L4.4 -10.8" fill="none" stroke={C.piel} strokeWidth="1.1" strokeLinecap="round" />
    <path d="M-3.6 -10L-2 -14.6" stroke={C.azul} strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="-1.2" cy="-17.1" r="2.2" fill={C.verde} />
    <rect x="-.2" y="-17.5" width="1.9" height="1.3" fill={C.noche} />
  </g>;
}

export function Mango({ x, y, r = 9 }) {
  return <g transform={`translate(${x} ${y}) scale(${r / 9})`}>
    <path d="M0 -9C7 -9 10 -3 9 2C8 8 2 10 -3 8C-9 6 -10 0 -7 -4C-5 -7 -3 -9 0 -9Z" fill={C.ambar} />
    <path d="M-1 -8C-4 -6 -6 -3 -6 0C-3 -1 -1 -4 -1 -8Z" fill={C.tierra} />
    <path d="M0 -9L1 -12" stroke={C.noche} strokeWidth="1.6" strokeLinecap="round" />
  </g>;
}

export function Leaf({ x, y, r = 11, angle = 0 }) {
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${r / 11})`}>
    <path d="M-12 1C-6 -8 5 -8 12 -1C5 7 -6 8 -12 1Z" fill={C.verde} />
    <path d="M-12 1Q0 2 12 -1M-4 1.4L0 -3M2 1L6 -2.4M-2 1.6L2 4.6" fill="none" stroke={C.noche} strokeWidth="1" strokeLinecap="round" />
  </g>;
}

/** Pelota: el color claro se ve bien contra el cielo y la red. */
export function Ball({ x, y, r = 7, spin = 0 }) {
  return <g transform={`translate(${x} ${y}) rotate(${spin % 360}) scale(${r / 7})`}>
    <circle r="7" fill={C.papel} stroke={C.noche} strokeWidth="1.3" />
    <path d="M0 -3L2.9 -.9L1.8 2.4H-1.8L-2.9 -.9Z" fill={C.noche} />
    <path d="M0 -3V-6.6M2.9 -.9L6.3 -2M1.8 2.4L3.9 5.4M-1.8 2.4L-3.9 5.4M-2.9 -.9L-6.3 -2" stroke={C.noche} strokeWidth=".9" />
  </g>;
}

/** Termo y guampa de tereré (detalle de Paraguay). */
export function Terere({ x, y, s }) {
  return <g transform={place(x, y, s)}>
    <rect x="-1.6" y="-4.4" width="2.6" height="4.4" rx=".6" fill={C.azul} />
    <rect x="-1.2" y="-5.2" width="1.8" height="1" fill={C.noche} />
    <path d="M2 -2.6h2.2l-.3 2.6h-1.6z" fill={C.tierra} />
    <path d="M3.4 -2.6L4.6 -4.6" stroke={C.noche} strokeWidth=".4" />
  </g>;
}

/** Carretilla cargada. Origen: punto de apoyo de la rueda; empujada desde la izquierda. */
export function Wheelbarrow({ x, y, s, giro = 0 }) {
  return <g transform={place(x, y, s)}>
    <path d="M-15 -7L-3 -4.5L0 -2M-9 -5.6L-10 0" fill="none" stroke={C.noche} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-11.5 -10.5H3.5L0 -4.5H-8.5Z" fill={C.naranja} />
    <path d="M-10 -13.4h4.6v2.9H-10zM-5 -13.4h4.6v2.9H-5zM-7.4 -16.3h4.6v2.6h-4.6zM0 -13.4h3v2.9H0z" fill={C.tierra} />
    {wheel(0, -2.2, 2.2, giro)}
  </g>;
}

/** Auto de 4 m. Origen: piso, debajo del centro. */
export function Car({ x, y, s }) {
  return <g transform={place(x, y, s)}>
    <path d="M-20 -4.5v-4.2q0-1.6 1.8-2l6.2-1.3l4.6-4.4q1-.9 2.6-.9h9.4q1.6 0 2.5 1.1l3.6 4.3l7.3 1.4q2 .4 2 2.4v3.6z" fill={C.azul} />
    <path d="M-10.6 -12.2l3.6-3.5q.6-.5 1.4-.5h4.6v4zM1.2 -16.2h3.4q1 0 1.6.8l2.6 3.2H1.2z" fill={C.crema} />
    <rect x="17.5" y="-10" width="2.5" height="2.4" fill={C.amarillo} />
    {wheel(-12, -4, 4)}
    {wheel(12, -4, 4)}
  </g>;
}

/** Carro de carga con dos cajones y una bolsa. Origen: piso, centro. */
export function Cart({ x, y, s, giro = 0 }) {
  return <g transform={place(x, y, s)}>
    <rect x="-7" y="-6" width="14" height="1.8" rx=".5" fill={C.noche} />
    <path d="M-6.4 -12.4h6v6.4h-6z" fill={C.ambar} />
    <path d="M-6.4 -9.6h6M-3.4 -12.4v6.4" stroke={C.tierra} strokeWidth=".7" />
    <path d="M.4 -10.6h5v4.6h-5z" fill={C.naranja} />
    <path d="M1.2 -10.6q-.4-3 1.7-3.2q2.3-.1 1.8 3.2z" fill={C.arena} />
    {wheel(-4.6, -2.6, 2.6, giro)}
    {wheel(4.6, -2.6, 2.6, giro)}
  </g>;
}

/** Bicicleta con ciclista. Origen: piso, entre las ruedas. Mira a la derecha. */
export function BikeRider({ x, y, s, giro = 0 }) {
  return <g transform={place(x, y, s)}>
    {[-5.4, 5.4].map(cx => <g key={cx} transform={`translate(${cx} -3.4) rotate(${giro % 360})`}>
      <circle r="3.1" fill="none" stroke={C.noche} strokeWidth=".9" />
      <path d="M0 -3V3M-3 0H3" stroke={C.noche} strokeWidth=".3" />
    </g>)}
    <path d="M-5.4 -3.4L-.8 -3.4L-2.6 -8.2L3.2 -8L-.8 -3.4M-5.4 -3.4L-2.6 -8.2M5.4 -3.4L3 -9.6H4.6M-3.8 -8.6H-1.4" fill="none" stroke={C.naranja} strokeWidth=".95" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M-2.6 -9L.6 -6.6L-.6 -3.2" fill="none" stroke={C.noche} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-2.6 -9.2L1 -13.6" stroke={C.azul} strokeWidth="2.8" strokeLinecap="round" />
    <path d="M.8 -13L3.8 -10" stroke={C.piel} strokeWidth="1" strokeLinecap="round" />
    <circle cx="2.2" cy="-15.4" r="1.6" fill={C.piel} />
    <path d="M.5 -15.6a1.8 1.8 0 0 1 3.5-.6z" fill={C.verde} />
  </g>;
}

/** Bolsa que cuelga de una cuerda. (x, y) es el punto de donde cuelga. */
export function Bag({ x, y, rope = 14, size = 30 }) {
  const k = size / 30;
  return <g transform={`translate(${x} ${y})`}>
    <path d={`M0 0V${rope}`} stroke={C.noche} strokeWidth="2" />
    <g transform={`translate(0 ${rope}) scale(${k})`}>
      <path d="M-5 0H5L3.5 5C12 9 15 17 14 23Q13 30 0 30T-14 23C-15 17 -12 9 -3.5 5Z" fill={C.ambar} />
      <path d="M-4.5 5H4.5" stroke={C.tierra} strokeWidth="2.6" />
    </g>
  </g>;
}
