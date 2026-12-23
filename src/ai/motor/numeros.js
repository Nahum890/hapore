// Primera pieza del motor que verifica al tutor: leer números y unidades tal
// como los escribe un estudiante («1.500 kg», «20m/s», «veinte metros por
// segundo», «2 min 30 s») y pasarlos al Sistema Internacional sin perder nada.
// Regla: si algo no se entiende, se avisa; nunca se adivina en silencio.

const SUPER = { '⁻': '-', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };

/** Minúsculas, sin tildes; los exponentes quedan «^2» y los subíndices «0». */
export function limpiar(texto) {
  return String(texto ?? '')
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, tira => `^${[...tira].map(c => SUPER[c]).join('')}`)
    .replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080))
    .replace(/[ΩΩ]/g, 'ohm')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[µμ]/g, 'u')
    .replace(/[’‘`´]/g, "'").replace(/[“”«»]/g, '"')
    .replace(/[−–—]/g, '-').replace(/[ºª˚]/g, '°')
    .replace(/[\u00a0\u2009\u202f]/g, ' ')
    .replace(/\s*\n+\s*/g, ' . ').replace(/\s+/g, ' ').trim()
    // «2 × 10^3», «2.10^3», «2 por 10 a la 3», «2*10**3» y «10^3» son lo mismo.
    .replace(/(\d ?(?:[x*·×⋅∙✕]|por) ?10) ?(?:a la|elevado a(?: la)?) (-?\d+)/g, '$1^$2').replace(/\b10 ?\*\* ?(-?\d)/g, '10^$1')
    .replace(/(\d) ?(?:[x*·×⋅∙✕.]|por) ?10 ?\^ ?(-?\d)/g, '$1 x 10^$2').replace(/(?<![\d.,^x*·/] ?)\b10 ?\^ ?(-?\d)/g, '1 x 10^$1');
}

/* ---------- Unidades ---------- */

// [magnitud, factor al SI, cómo se muestra, expresión]. El orden importa: las
// compuestas van antes que las simples («m/s²» antes que «m/s» y que «m»).
const SEG = '(?:s(?:egundos?|egs?|g)?|segs?)';
const MET = '(?:m(?:etros?|ts?)?)';
const FIN = '(?![a-z0-9/^°])';
// El exponente, pegado o no: «m/s2», «m/s ^2», «m/s 2». Pero en «a 10 m/s 2,5 h» o
// «10 m 2 veces» ese 2 es otro número.
const POTENCIA = n => `(?:\\s*\\^\\s*${n}|${n}|\\s+${n}(?![.,]\\d)(?!\\s*(?:s|seg\\w*|min\\w*|h|hs|horas?|dias?|km|m|metros?|cm|kg|kilos?|n|newtons?|veces|vez|vueltas?)\\b))`;
const U = (dim, factor, ver, re) => ({ dim, factor, ver, re: new RegExp(`^(?:${re})`) });
const UNIDADES = [
  // Aceleración
  U('aceleracion', 1, 'm/s²', `${MET}\\s*\\/\\s*\\(?${SEG}(?:${POTENCIA(2)}|\\s*al cuadrado)\\)?${FIN}|${MET}\\s*\\/\\s*${SEG}\\s*\\/\\s*${SEG}${FIN}|metros? (?:por|sobre) segundos? (?:al )?cuadrado|metros? (?:por|sobre) segundos?${POTENCIA(2)}${FIN}|(?:n|newtons?)\\s*(?:\\/|por)\\s*(?:kg|kilos?|kilogramos?)${FIN}|metros? (?:por|sobre) segundos? (?:por|sobre) segundos?`),
  // «Aumenta 10,8 km/h cada segundo» es una aceleración, no una velocidad.
  U('aceleracion', 1 / 3.6, 'km/h por segundo', `(?:kms?\\s*(?:\\/|por)\\s*h(?:s|r|rs|oras?)?|kilometros? por hora|kph|kmh)\\s*(?:(?:por|en|a) )?(?:cada|por|\\/)\\s*(?:segundo|s)${FIN}`),
  U('aceleracion', 0.01, 'cm/s²', `cm\\s*\\/\\s*${SEG}${POTENCIA(2)}${FIN}`),
  // Velocidad angular y frecuencia
  U('angular', 1, 'rad/s', `rad(?:ianes)?\\s*\\/\\s*${SEG}${FIN}|radianes? por segundo`),
  U('angular', 1 / 60, 'rad/min', `rad(?:ianes)?\\s*\\/\\s*min(?:utos?)?${FIN}|radianes? por minuto`), U('angular', 1 / 3600, 'rad/h', `rad(?:ianes)?\\s*\\/\\s*h(?:oras?)?${FIN}|radianes? por hora`),
  U('frecuencia', 1 / 60, 'rpm', `r\\.?p\\.?m\\.?(?![a-z])|(?:vueltas?|revoluciones?|giros?)\\s*(?:por|\\/|cada|en un)\\s*min(?:utos?)?${FIN}`),
  U('frecuencia', 1, 'vueltas/s', `rps${FIN}|(?:vueltas?|revoluciones?|giros?)\\s*(?:por|\\/|cada|en un)\\s*${SEG}${FIN}`),
  U('frecuencia', 1000, 'kHz', `khz${FIN}`), U('frecuencia', 1e6, 'MHz', `mhz${FIN}`), U('frecuencia', 1, 'Hz', `(?:hz|hertz|hertzios?)${FIN}`),
  // Velocidad
  U('velocidad', 1 / 3.6, 'km/h', `(?:kms?|kilometros?)\\s*(?:\\/|por)\\s*(?:h(?:oras?|rs?|s)?|hora)${FIN}|kmh${FIN}|kph${FIN}|km\\s+h${FIN}`),
  U('velocidad', 1000, 'km/s', `(?:kms?|kilometros?)\\s*(?:\\/|por)\\s*${SEG}${FIN}`),
  U('velocidad', 0.001, 'mm/s', `(?:mm|milimetros?)\\s*(?:\\/|por)\\s*${SEG}${FIN}`), U('velocidad', 0.01, 'cm/s', `(?:cm|centimetros?)\\s*(?:\\/|por)\\s*${SEG}${FIN}`),
  U('velocidad', 1 / 3600, 'm/h', `metros? por hora${FIN}|m\\s*\\/\\s*h(?:oras?)?${FIN}`), U('velocidad', 0.01 / 3600, 'cm/h', `(?:cm|centimetros?)\\s*(?:\\/|por)\\s*h(?:oras?)?${FIN}`),
  U('velocidad', 1000 / 60, 'km/min', `(?:kms?|kilometros?)\\s*(?:\\/|por)\\s*min(?:utos?)?${FIN}`), U('velocidad', 0.01 / 60, 'cm/min', `(?:cm|centimetros?)\\s*(?:\\/|por)\\s*min(?:utos?)?${FIN}`),
  U('velocidad', 1 / 60, 'm/min', `${MET}\\s*(?:\\/|por)\\s*min(?:utos?)?${FIN}`),
  U('velocidad', 1, 'm/s', `${MET}\\s*(?:\\/|por|sobre)\\s*${SEG}${FIN}`),
  // Densidad, resorte, torque, presión compuesta
  U('densidad', 1, 'kg/m³', `(?:kg|kilogramos?|kilos?)\\s*(?:\\/|por)\\s*(?:m${POTENCIA(3)}|metros? cubicos?)${FIN}`),
  U('densidad', 1000, 'g/cm³', `(?:g|gramos?)\\s*(?:\\/|por)\\s*(?:cm${POTENCIA(3)}|centimetros? cubicos?|ml|cc)${FIN}`),
  U('densidad', 1000, 'kg/L', `(?:kg|kilos?)\\s*(?:\\/|por)\\s*l(?:itros?)?${FIN}`),
  U('caudal', 1e-3, 'L/s', `(?:l|litros?|lts?)\\s*(?:\\/|por)\\s*${SEG}${FIN}`), U('caudal', 1e-3 / 60, 'L/min', `(?:l|litros?|lts?)\\s*(?:\\/|por)\\s*min(?:utos?)?${FIN}`),
  U('caudal', 1, 'm³/s', `(?:m${POTENCIA(3)}|metros? cubicos?)\\s*(?:\\/|por)\\s*${SEG}${FIN}`),
  U('presion', 1, 'N/m²', `(?:n|newtons?)\\s*(?:\\/|por|sobre)\\s*(?:m${POTENCIA(2)}|metros? cuadrados?)${FIN}`),
  U('presion', 1e4, 'N/cm²', `(?:n|newtons?)\\s*(?:\\/|por|sobre)\\s*(?:cm${POTENCIA(2)}|centimetros? cuadrados?)${FIN}`),
  U('resorte', 100, 'N/cm', `(?:n|newtons?)\\s*(?:\\/|por)\\s*(?:cm|centimetros?)${FIN}`),
  U('resorte', 1, 'N/m', `(?:n|newtons?)\\s*(?:\\/|por|sobre)\\s*${MET}${FIN}`),
  // «F = 20 N m = 4 kg»: esa m es la masa, no metros.
  U('torque', 1, 'N·m', `(?:n|newtons?)\\s*[·.*x-]?\\s*(?:m|metros?)(?!\\s*[=:])${FIN}`),
  U('calor-especifico', 1, 'J/(kg·°C)', `j(?:oules?)?\\s*\\/\\s*\\(?\\s*kg\\s*[·.*]?\\s*(?:° ?c|k)\\s*\\)?${FIN}`),
  U('calor-especifico', 4186, 'cal/(g·°C)', `cal\\s*\\/\\s*\\(?\\s*g\\s*[·.*]?\\s*° ?c\\s*\\)?${FIN}`),
  // Presión
  U('presion', 1e6, 'MPa', `mpa${FIN}|megapascal(?:es)?`), U('presion', 1e3, 'kPa', `kpa${FIN}|kilopascal(?:es)?`), U('presion', 1, 'Pa', `pa(?:scal(?:es)?)?${FIN}`),
  U('presion', 101300, 'atm', `(?:atm|atmosferas?)${FIN}`), U('presion', 1e5, 'bar', `bar(?:es)?${FIN}`), U('presion', 133.322, 'mmHg', `mm\\s*hg${FIN}`),
  // Energía y potencia
  U('energia', 3.6e6, 'kWh', `kwh${FIN}|kilowatts?[ -]?horas?`), U('energia', 3600, 'Wh', `wh${FIN}`),
  U('energia', 4186, 'kcal', `(?:kcal|kilocalorias?)${FIN}`), U('energia', 4.186, 'cal', `(?:cal|calorias?)${FIN}`),
  U('energia', 1e6, 'MJ', `mj${FIN}|megajoules?`), U('energia', 1e3, 'kJ', `(?:kj|kilojoules?|kilojulios?)${FIN}`), U('energia', 1, 'J', `(?:j|joules?|jouls?|julios?)${FIN}`),
  U('potencia', 1e6, 'MW', `mw${FIN}|megawatts?`), U('potencia', 1e3, 'kW', `(?:kw|kilowatts?|kilovatios?)${FIN}`),
  U('potencia', 746, 'HP', `(?:hp|caballos? de fuerza|h\\.p\\.)${FIN}`), U('potencia', 735.5, 'CV', `(?:cv|caballos? de vapor)${FIN}`),
  U('potencia', 1, 'W', `(?:w|watts?|vatios?|wats?)${FIN}`),
  // Electricidad
  U('resistencia', 1e3, 'kΩ', `(?:kohms?|k ?ohms?|kiloohms?)${FIN}`), U('resistencia', 1, 'Ω', `(?:ohms?|ohmios?)${FIN}`),
  U('tension-electrica', 1e3, 'kV', `(?:kv|kilovolts?)${FIN}`), U('tension-electrica', 1, 'V', `(?:v|volts?|voltios?)${FIN}`),
  U('corriente', 1e-3, 'mA', `(?:ma|miliamperios?|miliamperes?)${FIN}`), U('corriente', 1, 'A', `(?:amperios?|amperes?|amp)${FIN}|a(?=\\s*(?:[.,;:?)!]|$|y (?!X?\\d)|circul|pasa|de (?:corriente|intensidad)|durante))`),
  U('carga', 1e-6, 'μC', `(?:u ?c|microcoulombs?)${FIN}`), U('carga', 1e-9, 'nC', `(?:nc|nanocoulombs?)${FIN}`), U('carga', 1, 'C', `coulombs?${FIN}`),
  // Fuerza y masa
  U('fuerza', 1e3, 'kN', `(?:kn|kilonewtons?)${FIN}`), U('fuerza', 9.8, 'kgf', `(?:kgf|kg-?f|kilogramos?[- ]fuerza|kilopondios?|kp)${FIN}`),
  U('fuerza', 1, 'N', `(?:n|nw|newtons?|niutons?|neutons?)${FIN}`),
  U('masa', 1, 'kg', `(?:kgs?|kilos?|kilogramos?|kilogs?)${FIN}`), U('masa', 1e-6, 'mg', `(?:mg|miligramos?)${FIN}`),
  U('masa', 1000, 't', `(?:toneladas?|tn|ton)${FIN}|t(?!\\s*[=:]?\\s*\\d)${FIN}`), U('masa', 1e-3, 'g', `(?:g|grs?|gramos?)${FIN}`),
  // Volumen y área
  U('volumen', 1, 'm³', `(?:m${POTENCIA(3)}|metros? cubicos?)${FIN}`), U('volumen', 1e-6, 'cm³', `(?:cm${POTENCIA(3)}|centimetros? cubicos?|cc|ml|mililitros?)${FIN}`),
  U('volumen', 1e-3, 'L', `(?:litros?|lts?|l|dm${POTENCIA(3)})${FIN}`),
  U('area', 1e4, 'hectáreas', `hectareas?${FIN}`), U('area', 1, 'm²', `(?:m${POTENCIA(2)}|metros? cuadrados?|mts?${POTENCIA(2)})${FIN}`), U('area', 1e-4, 'cm²', `(?:cm${POTENCIA(2)}|centimetros? cuadrados?)${FIN}`),
  U('area', 1e-6, 'mm²', `(?:mm${POTENCIA(2)}|milimetros? cuadrados?)${FIN}`),
  // Longitud
  U('longitud', 1000, 'km', `(?:kms?|kilometros?)${FIN}`), U('longitud', 0.01, 'cm', `(?:cms?|centimetros?)${FIN}`),
  U('longitud', 1e-3, 'mm', `(?:mms?|milimetros?)${FIN}`), U('longitud', 1e-9, 'nm', `(?:nm|nanometros?)${FIN}`),
  U('longitud', 1, 'm', `${MET}${FIN}`),
  // Tiempo
  U('tiempo', 1e-3, 'ms', `(?:ms|milisegundos?)${FIN}`), U('tiempo', 60, 'min', `(?:min|mins|minutos?|minuto)${FIN}`),
  U('tiempo', 3600, 'h', `(?:h|hs|hrs?|horas?)${FIN}`), U('tiempo', 86400, 'días', `dias?${FIN}`), U('tiempo', 1, 's', `${SEG}${FIN}|segundo-`),
  // Temperatura y ángulo
  U('temperatura', 'C', '°C', `(?:° ?c|grados? (?:celsius|centigrados?)|celsius|centigrados?)${FIN}`),
  U('temperatura', 'F', '°F', `(?:° ?f|grados? fahrenheit|fahrenheit)${FIN}`), U('temperatura', 'K', 'K', `(?:kelvins?|k)${FIN}`),
  U('angulo', 1, '°', `(?:°|grados?|gra?dos?)(?![a-z])`),
  // Vueltas y porcentaje
  U('vueltas', 1, 'vueltas', `(?:vueltas?|revoluciones?|giros?|rotaciones?)(?![a-z])`), U('porcentaje', 0.01, '%', `%|por ?ciento`),
];

/** Todas las formas de mostrar una magnitud (para pasar un resultado de unidad). */
export const unidadPorNombre = ver => UNIDADES.find(u => u.ver === ver) ?? UNIDADES.find(u => u.ver.toLowerCase() === ver) ?? null;

// «10 metros por segundo…», «5 kg / m»: si detrás de la unidad sigue otra, se leyó a medias y es otra magnitud.
const SIGUE_OTRA = /^\s*(?:\/|(?:por|sobre)\s)\s*(?:cada )?(?:s|segs?|segundos?|min|minutos?|h|horas?|m|metros?|cm|centimetros?|kg|kilos?|kilogramos?|g|gramos?|l|litros?|n|newtons?)(?![a-z0-9])/;

/** Lee la unidad que empieza en `texto` (ya limpio) o null. */
export function leerUnidad(texto) {
  const espacio = texto.match(/^\s*(?:-\s*)?/)[0].length;
  const resto = texto.slice(espacio);
  for (const u of UNIDADES) {
    const m = u.re.exec(resto);
    if (m && m[0]) return SIGUE_OTRA.test(resto.slice(m[0].length)) ? null : { ...u, largo: espacio + m[0].length };
  }
  return null;
}

/* ---------- Números ---------- */

const PALABRAS = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
  trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22,
  veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40,
  cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300,
  trescientas: 300, cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700,
  setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900, mil: 1000, medio: 0.5, media: 0.5,
  // Jopara: hasta cinco y diez, que son los que se usan con unidades.
  petei: 1, mokoi: 2, mbohapy: 3, irundy: 4, po: 5, pa: 10,
};
const PALABRA = Object.keys(PALABRAS).sort((a, b) => b.length - a.length).join('|');
const EN_PALABRAS = new RegExp(`(?<![a-z0-9])((?:${PALABRA})(?:(?: y | )(?:${PALABRA}))*)(?![a-z0-9])`, 'g');

// Clase de cada palabra: unidades, decenas («treinta y dos»), centenas y mil.
const clase = v => (v === 1000 ? 'mil' : v >= 100 ? 'centena' : v >= 30 && v < 100 ? 'decena' : v === 0.5 ? 'medio' : 'unidad');

/**
 * Separa la tira en números bien formados: «ciento veinte» es uno solo;
 * «tres y dos» son dos números, no cinco. Devuelve [{ valor, desde, hasta }].
 */
function numerosEnPalabras(tira) {
  const partes = [...tira.matchAll(/[a-z]+/g)].map(m => ({ p: m[0], desde: m.index, hasta: m.index + m[0].length }));
  const lista = [];
  let actual = null, previa = null, unida = false;
  for (const { p, desde, hasta } of partes) {
    if (p === 'y') { unida = true; continue; }
    const v = PALABRAS[p], k = clase(v);
    const sigue = actual && (k === 'mil' ? !unida && actual.total === 0 && actual.tramo < 1000
      : k === 'centena' ? !unida && previa === 'mil'
        : k === 'decena' ? !unida && (previa === 'mil' || previa === 'centena')
          : k === 'unidad' ? (unida ? previa === 'decena' && v < 10 : previa === 'mil' || previa === 'centena') : false);
    if (!sigue) { actual = { total: 0, tramo: 0, desde, hasta }; lista.push(actual); }
    if (k === 'mil') { actual.total += (actual.tramo || 1) * 1000; actual.tramo = 0; } else actual.tramo += v;
    actual.hasta = hasta; previa = k; unida = false;
  }
  return lista.map(n => ({ valor: n.total + n.tramo, desde: n.desde, hasta: n.hasta }));
}

/** Los números que un texto dice con palabras, tengan unidad o no. */
export function dichosConPalabras(texto) {
  return [...limpiar(texto).matchAll(new RegExp(EN_PALABRAS))].flatMap(m => numerosEnPalabras(m[0]).map(n => n.valor));
}

const CIFRA = String.raw`\d{1,3}(?:[. ]\d{3})+(?:,\d+)?(?!\d)|\d+(?:[.,]\d+)?`;
const NUMERO = new RegExp(String.raw`(?<![a-z0-9_^.,])(-\s?)?(${CIFRA})(?:\s*(?:[x*·]\s*10\s*\^?\s*(-?\d+)|e(-?\d+)))?(?:\s*/\s*(\d+)(?![a-z0-9/]))?(\s*(?:π|pi(?![a-z])))?`, 'g');

/** Valor de una cifra escrita acá: «1.500» son mil quinientos; «1.5» y «1,5», uno y medio. */
export function valorDeCifra(cifra) {
  const s = String(cifra).trim();
  if (/^\d{1,3}([. ])\d{3}(?:\1\d{3})*(?:,\d+)?$/.test(s) && !/^0[.]/.test(s)) {
    return { valor: Number(s.replace(/[. ]/g, '').replace(',', '.')), miles: s.includes('.') };
  }
  return { valor: Number(s.replace(',', '.')), miles: false };
}

const aSI = (valor, u) => {
  if (typeof u.factor === 'number') return valor * u.factor;
  return u.factor === 'C' ? valor : u.factor === 'F' ? (valor - 32) * 5 / 9 : valor - 273.15; // temperaturas: en °C
};

/**
 * Números del texto con su unidad, en orden. `texto` tiene que venir de
 * `limpiar()`. Cada uno: { valor, unidad, dim, si, desde, hasta, miles }.
 * Los que no llevan unidad quedan con dim = null (decide quien los usa).
 */
export function cantidades(texto) {
  const encontradas = [];
  const ocupado = (a, b) => encontradas.some(q => a < q.hasta && b > q.desde);
  const suma = (desde, hastaNumero, valor, extra = {}) => {
    const u = leerUnidad(texto.slice(hastaNumero));
    const hasta = hastaNumero + (u?.largo ?? 0);
    encontradas.push({ valor, unidad: u?.ver ?? '', dim: u?.dim ?? null, si: u ? aSI(valor, u) : valor, desde, hasta, ...extra });
  };
  NUMERO.lastIndex = 0;
  for (let m = NUMERO.exec(texto); m; m = NUMERO.exec(texto)) {
    const { valor: base, miles } = valorDeCifra(m[2]);
    const exponente = m[3] ?? m[4];
    let valor = exponente !== undefined ? base * 10 ** Number(exponente) : base;
    let hasta = m.index + m[0].length;
    // «1/2 m» es medio metro; «10/12» sin unidad puede ser una fecha: se deja como división.
    if (m[5] !== undefined && Number(m[5]) !== 0) valor /= Number(m[5]);
    if (m[6]) valor *= Math.PI; // «20π rad/s»
    // El menos cuenta como signo solo si no viene pegado a otra cifra («10-20»).
    const negativo = m[1] && !/\d\s*$/.test(texto.slice(0, m.index));
    if (!Number.isFinite(valor)) continue;
    // «3 m/s 2»: ese 2 ya se leyó como parte de la unidad.
    if (ocupado(m.index + m[0].search(/\S/), hasta)) continue;
    suma(m.index + (m[1] && !negativo ? m[1].length : 0), hasta, negativo ? -valor : valor, { miles, texto: m[0].trim() });
  }
  // «cuatro coma nueve metros»: es 4,9.
  for (const m of texto.matchAll(new RegExp(`(?<![a-z0-9])((?:${PALABRA})(?:(?: y | )(?:${PALABRA}))*) coma ((?:cero )*)((?:${PALABRA})(?:(?: y | )(?:${PALABRA}))*)(?![a-z0-9])`, 'g'))) {
    const entero = numerosEnPalabras(m[1]), decimal = numerosEnPalabras(m[3]), hasta = m.index + m[0].length;
    if (entero.length !== 1 || decimal.length !== 1 || !Number.isInteger(decimal[0].valor) || !leerUnidad(texto.slice(hasta)) || ocupado(m.index, hasta)) continue;
    suma(m.index, hasta, Number(`${entero[0].valor}.${'0'.repeat((m[2].match(/cero/g) ?? []).length)}${decimal[0].valor}`), { miles: false, texto: m[0].trim(), enPalabras: true });
  }
  // Números en palabras: solo valen si los sigue una unidad («veinte metros»).
  // «un cuarto de metro cuadrado», «tres cuartos de hora», «medio metro».
  for (const m of texto.matchAll(/(?<![a-z0-9])(?:(un|dos|tres|cuatro) )(cuartos?|tercios?|quintos?|decimos?|octavos?) de (?=[a-z])/g)) {
    const valor = PALABRAS[m[1]] / { cuarto: 4, tercio: 3, quinto: 5, decimo: 10, octavo: 8 }[m[2].replace(/s$/, '')];
    if (leerUnidad(texto.slice(m.index + m[0].length)) && !ocupado(m.index, m.index + m[0].length)) suma(m.index, m.index + m[0].length, valor, { miles: false, texto: m[0].trim(), enPalabras: true });
  }
  EN_PALABRAS.lastIndex = 0;
  for (let m = EN_PALABRAS.exec(texto); m; m = EN_PALABRAS.exec(texto)) {
    const base = m.index, fin = base + m[0].length;
    if (ocupado(base, fin)) continue;
    const u = leerUnidad(texto.slice(fin));
    // «una A», «dos g»: una letra suelta después de una palabra no es una unidad.
    if (!u || u.largo < 4 && !/^ ?(?:kg|km|cm|mm|m\/s)/.test(texto.slice(fin))) continue;
    const numeros = numerosEnPalabras(m[1]), { valor, desde } = numeros.at(-1);
    // «ni un milímetro»: no es una medida.
    if (/\bni (?:siquiera )?$/.test(texto.slice(0, base))) continue;
    // «tarda 2 s en dar una vuelta»: ahí «una vuelta» describe, no es un dato.
    if (u.dim === 'vueltas' && valor === 1) continue;
    // «tiene una hora», «un segundo cuerpo» (ordinal) no son datos.
    if (/^ segundo (?!s\b|antes|despues|mas|de vuelo|en |y |,|\.|$)[a-z]/.test(texto.slice(fin)) && valor === 1) continue;
    // «tres y dos kilogramos»: el primero comparte la unidad del que sigue.
    for (const n of numeros.slice(0, -1)) encontradas.push({ valor: n.valor, unidad: '', dim: null, si: n.valor, desde: base + n.desde, hasta: base + n.hasta, miles: false, texto: m[1].slice(n.desde, n.hasta), enPalabras: true });
    suma(base + desde, fin, valor, { miles: false, texto: m[1].slice(desde), enPalabras: true });
  }
  encontradas.sort((a, b) => a.desde - b.desde);
  return unirCompuestas(encontradas, texto);
}

// «1 h 30 min», «2 minutos y 30 segundos», «1 m 20 cm», «hora y media».
function unirCompuestas(lista, texto) {
  const salida = [];
  for (const q of lista) {
    const previa = salida.at(-1);
    const entre = previa ? texto.slice(previa.hasta, q.desde) : '';
    const mayor = previa && previa.dim === q.dim && ['tiempo', 'longitud', 'masa'].includes(q.dim) && previa.unidad !== q.unidad && previa.si > q.si;
    if (mayor && /^\s*(?:y|con|,)?\s*$/.test(entre) && Number.isInteger(previa.valor)) {
      Object.assign(previa, { si: previa.si + q.si, hasta: q.hasta, compuesta: `${previa.compuesta ?? `${previa.valor} ${previa.unidad}`} ${q.valor} ${q.unidad}` });
      previa.unidad = previa.dim === 'tiempo' ? 's' : previa.dim === 'longitud' ? 'm' : 'kg'; previa.valor = previa.si;
      continue;
    }
    salida.push({ ...q });
  }
  for (const q of salida) {
    const despues = texto.slice(q.hasta);
    const mitad = q.dim && !q.compuesta && /^ y (media|medio|cuarto|tres cuartos)\b(?! de (?:hora|kilo|metro|litro))/.exec(despues);
    if (mitad) { const f = { media: 0.5, medio: 0.5, cuarto: 0.25, 'tres cuartos': 0.75 }[mitad[1]]; q.valor += f; q.si = aSI(q.valor, unidadPorNombre(q.unidad)); q.hasta += mitad[0].length; }
  }
  return salida;
}

/* ---------- Mostrar ---------- */

const miles = entero => entero.replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');

/** Coma decimal, miles con espacio fino y cifras suficientes para no engañar. */
export function ver(valor, cifras = 2) {
  if (!Number.isFinite(valor)) return '—';
  const abs = Math.abs(valor);
  if (abs !== 0 && (abs >= 1e7 || abs < 5e-4)) {
    let e = Math.floor(Math.log10(abs)); let m = Math.round(valor / 10 ** e * 100) / 100;
    if (Math.abs(m) >= 10) { m /= 10; e += 1; }
    const sup = [...String(e)].map(c => Object.keys(SUPER).find(k => SUPER[k] === c)).join('');
    return `${String(m).replace('.', ',')} × 10${sup}`;
  }
  // Tres cifras que digan algo: 0,00075 no puede salir como 0,0008.
  const d = abs !== 0 && abs < 1 ? Math.max(cifras, 2 - Math.floor(Math.log10(abs))) : cifras;
  const [entero, resto = ''] = Math.abs(Number(valor.toFixed(d))).toFixed(d).split('.');
  const cola = resto.replace(/0+$/, '');
  return `${valor < 0 && Number(valor.toFixed(d)) !== 0 ? '−' : ''}${miles(entero)}${cola ? `,${cola}` : ''}`;
}
