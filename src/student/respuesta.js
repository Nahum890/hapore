// Revisar lo que escribió el estudiante en «Practicá» (lógica pura). Acepta
// coma o punto, la unidad escrita al lado del número y los miles con punto, y
// cuando no coincide busca qué pasó para dar una pista concreta.
import { checkAnswer, parseUserNumber } from '../curriculum/practice.js';

// Número (con coma, punto, espacios de miles o notación × 10ⁿ) y, detrás, la unidad.
const NUMERO = /^\s*([+\-−–]?\s*\d[\d.,\s]*(?:e[+\-−–]?\d+)?(?:\s*[x×·*]\s*10\s*\^?\s*[-−⁻]?[\d⁰¹²³⁴⁵⁶⁷⁸⁹]+)?)\s*(.*)$/i;

export function separarRespuesta(texto) {
  const limpio = String(texto ?? '').trim();
  const partes = limpio.match(NUMERO);
  return partes ? { numero: partes[1].trim(), unidad: partes[2].trim() } : { numero: limpio, unidad: '' };
}

const normalizar = unidad => String(unidad ?? '').toLowerCase().replace(/\s+/g, '').replace(/[.*]/g, '·').replace(/\^?2$/, '²');

const UNIDADES = [
  ['m', ['m', 'mt', 'mts', 'metro', 'metros']],
  ['s', ['s', 'seg', 'segs', 'segundo', 'segundos']],
  ['m/s', ['m/s', 'm/seg']],
  ['m/s²', ['m/s²', 'm/s2', 'm/seg²', 'm/seg2']],
  ['km', ['km', 'kilometro', 'kilómetro', 'kilometros', 'kilómetros']],
  ['km/h', ['km/h', 'km/hora', 'kmh']],
  ['cm', ['cm', 'centimetro', 'centímetro', 'centimetros', 'centímetros']],
  ['cm²', ['cm²', 'cm2', 'centimetroscuadrados', 'centímetroscuadrados']],
  ['m²', ['m²', 'm2', 'metroscuadrados']],
  ['mm', ['mm', 'milimetros', 'milímetros']],
  ['kg', ['kg', 'kilo', 'kilos', 'kilogramo', 'kilogramos']],
  ['g', ['g', 'gr', 'gramo', 'gramos']],
  ['L', ['l', 'lt', 'lts', 'litro', 'litros']],
  ['min', ['min', 'minuto', 'minutos']],
  ['h', ['h', 'hora', 'horas']],
  ['N', ['n', 'newton', 'newtons', 'newtones']],
  ['N·m', ['n·m', 'nm', 'newtonmetro', 'newton·metro']],
  ['J', ['j', 'joule', 'joules', 'julio', 'julios']],
  ['kJ', ['kj', 'kilojoule', 'kilojoules']],
  ['W', ['w', 'watt', 'watts', 'vatio', 'vatios']],
  ['kW', ['kw', 'kilowatt', 'kilowatts']],
  ['Pa', ['pa', 'pascal', 'pascales']],
  ['kPa', ['kpa', 'kilopascal', 'kilopascales']],
  ['°', ['°', 'º', 'grado', 'grados']],
];

/** Unidad reconocida en su forma habitual; null si no se reconoce. */
export function unidadDe(texto) {
  const buscada = normalizar(texto);
  if (!buscada) return null;
  return UNIDADES.find(([, variantes]) => variantes.some(variante => normalizar(variante) === buscada))?.[0] ?? null;
}

const cercaDe = (a, b, margen = 0.02) => Math.abs(a - b) <= Math.max(Math.abs(b) * margen, 1e-9);

// Cambios de unidad que de verdad se confunden, según lo que se pide.
const CONVERSIONES = {
  m: [100, 1000], cm: [100], 'cm²': [10000], s: [60, 3600], 'm/s': [3.6], N: [1000], J: [1000], W: [1000],
};

/** Qué pudo pasar cuando la respuesta no coincide. */
function motivoDe(ejercicio, base, otraUnidad) {
  const { value, expected } = base;
  if (base.signSlip) return 'signo';
  if (otraUnidad) return 'otraUnidad';
  if (cercaDe(value, expected, 0.1)) return 'cerca';
  // Primero, qué cuenta hizo con los datos: 13 / 10 = 1,3 no es 130 «con otra unidad».
  const datos = (ejercicio.data ?? []).map(item => parseUserNumber(item.value)).filter(item => Number.isFinite(item) && item !== 0);
  if (datos.some(dato => cercaDe(value, dato, 0.001))) return 'dato';
  for (let i = 0; i < datos.length; i += 1) {
    for (let j = 0; j < datos.length; j += 1) {
      if (i === j) continue;
      const producto = datos[i] * datos[j];
      const cociente = datos[i] / datos[j];
      if (cercaDe(value, producto) && cercaDe(expected, cociente)) return 'multiplico';
      if (cercaDe(value, cociente) && cercaDe(expected, producto)) return 'dividio';
    }
  }
  const veces = expected === 0 ? 0 : Math.abs(value / expected);
  const escala = factores => factores.some(factor => cercaDe(veces, factor, 0.03) || cercaDe(veces, 1 / factor, 0.03));
  if (escala(CONVERSIONES[ejercicio.unit] ?? [])) return 'unidades';
  if (escala([10, 100, 1000])) return 'coma';
  const formula = String(ejercicio.formula ?? '');
  if (/½|2/.test(formula) && (cercaDe(value, expected * 2) || cercaDe(value, expected / 2))) return 'doble';
  if (/²|√/.test(formula) && expected > 0 && (cercaDe(value, expected ** 2) || cercaDe(value, Math.sqrt(expected)))) return 'cuadrado';
  return 'formula';
}

const CASI = new Set(['signo', 'unidades', 'otraUnidad', 'cerca', 'coma']);

/**
 * Qué decir esta vez: primero lo que pasó; si ya se dijo, la pista, después la
 * fórmula y al final los datos puestos. Nunca dos veces seguidas lo mismo, para
 * que se note que «Comprobar» anda y que cada intento acerca un poco más.
 */
export function ayudaPara(motivo, dichas = []) {
  if (motivo && motivo !== 'formula' && !dichas.includes(motivo)) return motivo;
  return ['pista', 'guiaFormula', 'guiaDatos'].find(ayuda => !dichas.includes(ayuda)) ?? 'guiaDatos';
}

/**
 * { estado: 'invalida' | 'bien' | 'casi' | 'todavia', motivo, value, expected, unitSlip, signSlip }.
 * «casi» solo cuando estuvo cerca: unidad, signo o un número próximo.
 */
export function revisarRespuesta(ejercicio, texto) {
  const { numero, unidad } = separarRespuesta(texto);
  let base = checkAnswer(ejercicio, numero);
  if (!base.valid) return { estado: 'invalida', motivo: 'invalida' };
  // «1.000» escrito como mil: con punto de miles también vale.
  if (!base.correct && /^\s*[+-]?\d{1,3}(\.\d{3})+\s*$/.test(numero)) {
    const miles = checkAnswer(ejercicio, numero.replace(/\./g, ''));
    if (miles.correct) base = miles;
  }
  const escrita = unidad ? unidadDe(unidad) : null;
  const esperada = ejercicio.unit ? unidadDe(ejercicio.unit) : null;
  const otraUnidad = Boolean(escrita && esperada && escrita !== esperada);
  if (base.correct && !otraUnidad) return { ...base, estado: 'bien', motivo: null };
  const motivo = base.correct ? 'otraUnidad' : motivoDe(ejercicio, base, otraUnidad);
  return { ...base, correct: false, unitSlip: motivo === 'unidades' || motivo === 'otraUnidad', estado: CASI.has(motivo) ? 'casi' : 'todavia', motivo };
}
