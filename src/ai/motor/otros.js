// Temas del programa que en PyFis no tienen simulador propio (electricidad,
// ondas, calor, densidad…). Acá solo se resuelve lo que sale con UNA ley y con
// todos los datos: tiene que haber exactamente los que la ley pide, uno de cada
// uno, y la pregunta tiene que ser la que falta. Si no, no se contesta.
import { Cuaderno, falta, ver } from './nucleo.js';
import { leerUnidad } from './numeros.js';

const LEYES = [
  { tema: 'ohm', si: null, vars: { V: ['Y', 'V'], I: ['I', 'A'], R: ['O', 'Ω'] }, pide: { voltaje: 'V', corriente: 'I', resistencia: 'R' }, f: { V: 'I · R', I: 'V / R', R: 'V / I' }, no: /resistividad|en serie|en paralelo/ },
  { tema: 'ohm', si: null, vars: { P: ['P', 'W'], V: ['Y', 'V'], I: ['I', 'A'] }, pide: { potencia: 'P', voltaje: 'V', corriente: 'I' }, f: { P: 'V · I', V: 'P / I', I: 'P / V' } },
  { tema: 'ohm', si: null, vars: { P: ['P', 'W'], I: ['I', 'A'], R: ['O', 'Ω'] }, pide: { potencia: 'P', resistencia: 'R', corriente: 'I' }, f: { P: 'I² · R', R: 'P / I²', I: '√(P / R)' } },
  { tema: 'ohm', si: null, vars: { P: ['P', 'W'], V: ['Y', 'V'], R: ['O', 'Ω'] }, pide: { potencia: 'P', resistencia: 'R', voltaje: 'V' }, f: { P: 'V² / R', R: 'V² / P', V: '√(P · R)' } },
  { tema: 'corriente', si: null, vars: { q: ['C', 'C'], I: ['I', 'A'], t: ['T', 's'] }, pide: { corriente: 'I', carga: 'q', tiempo: 't' }, f: { q: 'I · t', I: 'q / t', t: 'q / I' } },
  { tema: 'potencia', si: /foco|lampar|heladera|televis|aire acondicionado|ventilador|plancha|ducha|electric|encend|consum|aparato|artefacto|computadora/, vars: { E: ['E', 'J'], P: ['P', 'W'], t: ['T', 's'] }, pide: { energia: 'E', trabajo: 'E', potencia: 'P', tiempo: 't' }, f: { E: 'P · t', P: 'E / t', t: 'E / P' }, nombre: { E: ['la energía que consume', 'energía oipurúva'] }, no: /\butil(?:es)?\b|rendimiento|eficiencia/ },
  { tema: 'magnitudes', si: /densidad/, vars: { ρ: ['D', 'kg/m³'], m: ['M', 'kg'], V: ['U', 'm³'] }, pide: { densidad: 'ρ', masa: 'm', volumen: 'V' }, f: { ρ: 'm / V', m: 'ρ · V', V: 'm / ρ' }, no: /flota|empuje|sumerg/ },
  { tema: 'ondas', si: /\bondas?\b|longitud de onda|\bsonido\b|\bnota\b|emisora|\bcuerda de (?:guitarra|violin)/, vars: { v: ['V', 'm/s'], λ: ['L', 'm'], f: ['H', 'Hz'] }, pide: { velocidad: 'v', 'longitud-onda': 'λ', frecuencia: 'f' }, f: { v: 'λ · f', λ: 'v / f', f: 'v / λ' }, no: /vuelta|gira|rueda|circular|radio de/ },
  { tema: 'cantidad-movimiento', si: null, vars: { p: ['', 'kg·m/s'], m: ['M', 'kg'], v: ['V', 'm/s'] }, pide: { 'momento-lineal': 'p' }, f: { p: 'm · v' } },
  { tema: 'cantidad-movimiento', si: /impulso/, vars: { J: ['', 'N·s'], F: ['F', 'N'], t: ['T', 's'] }, pide: { 'momento-lineal': 'J' }, f: { J: 'F · t' }, nombre: { J: ['el impulso', 'impulso'] } },
  { tema: 'hidrodinamica', si: null, vars: { Q: ['Ñ', 'm³/s'], V: ['U', 'm³'], t: ['T', 's'] }, pide: { caudal: 'Q', volumen: 'V', tiempo: 't' }, f: { Q: 'V / t', V: 'Q · t', t: 'V / Q' } },
  { tema: 'hidrodinamica', si: null, vars: { Q: ['Ñ', 'm³/s'], A: ['S', 'm²'], v: ['V', 'm/s'] }, pide: { caudal: 'Q', area: 'A', velocidad: 'v' }, f: { Q: 'A · v', A: 'Q / v', v: 'Q / A' } },
];
const NOMBRE = {
  V: ['el voltaje', 'voltaje'], I: ['la corriente', 'corriente'], R: ['la resistencia', 'resistencia'], P: ['la potencia', 'potencia'], q: ['la carga', 'carga'], t: ['el tiempo', 'tiempo'], E: ['la energía', 'energía'],
  ρ: ['la densidad', 'densidad'], m: ['la masa', 'masa'], v: ['la velocidad', 'velocidad'], λ: ['la longitud de onda', 'longitud de onda'], f: ['la frecuencia', 'frecuencia'], p: ['la cantidad de movimiento', 'cantidad de movimiento'], Q: ['el caudal', 'caudal'], A: ['el área', 'área'],
};
const NOMBRE_V = { magnitudes: ['el volumen', 'volumen'], hidrodinamica: ['el volumen', 'volumen'] };

export function leySimple(l) {
  if (l.pide.length !== 1 || l.contadores.length || l.datos.length < 1) return null;
  const [p] = l.pide;
  // Pregunta por carga: no está en la lista general porque «carga» también es un peso.
  let casi = null;
  for (const ley of LEYES) {
    const obj = ley.pide[p.que];
    if (!obj || (ley.si && !ley.si.test(l.s)) || ley.no?.test(l.s)) continue;
    const pares = Object.entries(ley.vars).filter(([s]) => s !== obj);
    const cumple = l.datos.length === pares.length && pares.every(([, [letra]]) => letra && l.de(letra).length === 1);
    if (!cumple) {
      const tiene = pares.filter(([, [letra]]) => letra && l.de(letra).length === 1);
      if (tiene.length === l.datos.length && tiene.length >= 1 && tiene.length < pares.length && !casi && (ley.si || /ohm|corriente/.test(ley.tema))) casi = falta(ley.tema, ...pares.filter(x => !tiene.includes(x)).map(([s]) => (s === 'V' && NOMBRE_V[ley.tema]) || NOMBRE[s]));
      continue;
    }
    const c = new Cuaderno(l, ley.tema, null);
    for (const [s, [letra, unidad]] of pares) c.dato(s, l.de(letra)[0], unidad);
    c.paso(obj, ley.f[obj], ley.vars[obj][1]);
    if (obj === 'E' && /\bkwh\b|kilowatts? ?hora|kilovatios? ?hora/.test(l.s)) { c.paso('E_{kWh}', 'E / 3600000', 'kWh', { porque: ['Un kilowatt-hora son 3 600 000 J.', 'Peteĩ kilowatt-hora ha’e 3 600 000 J.'] }); c.resultado('E_{kWh}', ['la energía que consume', 'energía oipurúva'], 'kWh'); }
    else c.resultado(obj, ley.nombre?.[obj] ?? (obj === 'V' ? NOMBRE_V[ley.tema] : null) ?? NOMBRE[obj], ley.vars[obj][1]);
    // Otro camino: con el resultado se recupera uno de los datos.
    const [s0] = pares[0];
    if (ley.f[s0]) { const w = { ...c.v }; const copia = Object.assign(Object.create(Object.getPrototypeOf(c)), c, { v: w, pasos: [], mal: null }); delete w[s0]; copia.paso(s0, ley.f[s0], ''); c.prueba('con el resultado vuelve a salir uno de los datos', 'resultado reheve osẽ jey peteĩ dato', w[s0], c.v[s0]); } else { const [a, b] = pares.map(([s]) => c.v[s]); c.prueba('dividiendo vuelve a salir uno de los datos', 'oñemboja’óvo osẽ jey peteĩ dato', c.v[obj] / a, b); }
    return c;
  }
  return casi;
}

/** Resistencias en serie o en paralelo (con o sin la corriente total). */
export function resistencias(l) {
  const Rs = l.de('O'), [V, V2] = l.de('Y'), [I] = l.de('I');
  if (Rs.length < 2 || V2 || I || !l.datos.every(q => 'OY'.includes(q.letra)) || !l.pide.length) return null;
  const paralelo = /paralel/.test(l.s), serie = /\bserie\b/.test(l.s);
  if (paralelo === serie) return paralelo ? null : falta('ohm', ['si están en serie o en paralelo', 'oĩpa serie térã paralelo-pe']);
  const c = new Cuaderno(l, 'ohm', paralelo ? ['resistencias en paralelo', 'resistencia paralelo-pe'] : ['resistencias en serie', 'resistencia serie-pe']);
  c.contadores = true;
  Rs.forEach((q, i) => c.dato(`R_{${i + 1}}`, q, 'Ω'));
  if (Rs.some(q => q.si <= 0)) return null;
  c.paso('R', paralelo ? `1 / (${Rs.map((_, i) => `1 / R_{${i + 1}}`).join(' + ')})` : Rs.map((_, i) => `R_{${i + 1}}`).join(' + '), 'Ω', { formula: paralelo ? `1 / R = ${Rs.map((_, i) => `1 / R_{${i + 1}}`).join(' + ')}` : null });
  if (V) c.dato('V', V, 'V');
  for (const p of l.pide) { if (p.que === 'resistencia') c.resultado('R', ['la resistencia equivalente', 'resistencia equivalente'], 'Ω'); else if (p.que === 'corriente') { if (!V) return falta('ohm', ['el voltaje', 'voltaje']); if (/cada|por la|que pasa por/.test(p.cola) && paralelo) return null; c.paso('I', 'V / R', 'A'); c.resultado('I', ['la corriente total', 'corriente total'], 'A'); } else return null; }
  const U = V?.si ?? 12;
  c.prueba('sumando lo que pasa por cada resistencia', 'ojejoapývo ohasáva káda resistencia rupi', paralelo ? Rs.reduce((s, q) => s + U / q.si, 0) : U, paralelo ? U / c.v.R : Rs.reduce((s, q) => s + U / c.v.R * q.si, 0));
  return c;
}

export function calor(l) {
  const [m, m2] = l.de('M'), Ts = l.de('J'), [ce, ce2] = l.de('Z'), [E, E2] = l.de('E'), [U] = l.de('U');
  if (m2 || ce2 || E2 || Ts.length > 2 || !l.datos.every(q => 'MJZEU'.includes(q.letra)) || l.pide.length !== 1 || !/calor|calent|enfri|temperatura|hervir/.test(l.s)) return null;
  if (/latente|fusion|derret|evapor|vapor|hielo|mezcl/.test(l.s)) return null;
  const [p] = l.pide, c = new Cuaderno(l, 'calorimetria', null);
  const agua = /\bagua\b/.test(l.s);
  if (!ce && !agua) return Ts.length || m ? falta('calorimetria', ['el calor específico del material', 'material calor específico']) : null;
  if (U && !m) { if (!agua) return null; c.dato('V', U, 'm³'); c.fija('ρ', 1000, 'kg/m³', ['densidad del agua', 'y densidad']); c.paso('m', 'ρ · V', 'kg'); } else if (m) c.dato('m', m, 'kg'); else return falta('calorimetria', ['la masa', 'masa']);
  if (U && m) return null;
  if (ce) c.dato('c', ce, 'J/(kg·°C)'); else c.fija('c', 4186, 'J/(kg·°C)', ['calor específico del agua', 'y calor específico']);
  if (p.que === 'calor' || p.que === 'energia') {
    if (E) return null;
    if (Ts.length === 2) { c.dato('T_{1}', Ts[0], '°C'); c.dato('T_{2}', Ts[1], '°C'); c.paso('ΔT', 'T_{2} − T_{1}', '°C'); }
    else if (Ts.length === 1 && /(?:en|aument\w+|sub\w+|elev\w+|increment\w+)(?: \w+){0,4} $/.test(l.antes(Ts[0], 40)) && !/hasta(?: \w+){0,2} $|\ba $/.test(l.antes(Ts[0], 20))) c.dato('ΔT', Ts[0], '°C');
    else {
      // Una sola temperatura: «hasta 80 °C» es la final; «está a 20 °C», la inicial.
      const a = Ts.length === 1 ? l.antes(Ts[0], 60) : '';
      const final = /(?:hasta|llev\w+|lleg\w+|calent\w+|enfri\w+|sub\w+|baj\w+|hervir)(?: \w+){0,4} (?:a|hasta)(?: los)? $|hasta(?: los)? $/.test(a), inicial = /(?:\bdesde|\best(?:a|aba|an|aban)|tiene|se encuentra\w*|inicial\w*|que sale)(?: \w+){0,4} $/.test(a);
      return falta('calorimetria', final && !inicial ? ['la temperatura inicial', 'temperatura iñepyrũ'] : inicial && !final ? ['la temperatura final', 'temperatura ipahápe'] : ['la temperatura inicial y la final', 'temperatura iñepyrũ ha ipahápe']);
    }
    c.paso('Q', 'm · c · ΔT', 'J'); c.resultado('Q', ['el calor', 'calor'], 'J'); if (c.v.Q < 0) c.nota('El signo menos quiere decir que entrega calor (se enfría).', 'Signo menos he’ise ome’ẽ calor (ho’ysã).');
    if (Ts.length === 1 && Ts[0].unidad === '°F') return null;
  } else return null;
  c.prueba('dividiendo por la masa y el calor específico vuelve el cambio de temperatura', 'oñemboja’óvo masa ha calor específico rehe ojevy temperatura ñemoambue', c.v.Q / c.v.m / c.v.c, c.v['ΔT']);
  return c;
}

/** «Pasá 90 km/h a m/s», «¿cuántos segundos son 2 horas?» */
export function convertir(l, unidadDestino) {
  if (l.datos.length !== 1 || !unidadDestino) return null;
  const [q] = l.datos;
  if (q.dim === 'temperatura' && unidadDestino.dim === 'temperatura' && q.unidad !== unidadDestino.ver) {
    const letra = u => u.replace('°', ''), de = letra(q.unidad), a = letra(unidadDestino.ver), T = `T_{${de}}`;
    const [ida, vuelta] = { CF: [`${T} · 9 / 5 + 32`, y => (y - 32) * 5 / 9], FC: [`(${T} − 32) · 5 / 9`, y => y * 9 / 5 + 32], CK: [`${T} + 273`, y => y - 273], KC: [`${T} − 273`, y => y + 273], KF: [`(${T} − 273,15) · 9 / 5 + 32`, y => (y - 32) * 5 / 9 + 273.15], FK: [`(${T} − 32) · 5 / 9 + 273,15`, y => (y - 273.15) * 9 / 5 + 32] }[de + a] ?? [];
    if (!ida) return null;
    const t = new Cuaderno(l, 'termometria', ['cambio de escala', 'escala ñemoambue']);
    t.usar(q); t.v[T] = q.valor; t.datos.push({ sim: T, valor: q.valor, unidad: q.unidad, original: null, nota: null });
    t.paso(`T_{${a}}`, ida, unidadDestino.ver); t.resultado(`T_{${a}}`, 'temperatura', unidadDestino.ver);
    t.prueba('volviendo a la escala de antes', 'ojevývo escala ymaguarépe', vuelta(t.v[`T_{${a}}`]), q.valor, 1e-6);
    t.conversion = { de: q.unidad, a: unidadDestino.ver };
    return t;
  }
  if (q.dim !== unidadDestino.dim || q.unidad === unidadDestino.ver || typeof unidadDestino.factor !== 'number' || q.dim === 'temperatura') return null;
  const c = new Cuaderno(l, 'magnitudes', ['cambio de unidades', 'unidad ñemoambue']);
  c.usar(q); c.v.x = q.valor;
  const factor = q.si / q.valor / unidadDestino.factor;
  c.datos.push({ sim: 'x', valor: q.valor, unidad: q.unidad, original: null, nota: null });
  c.v.k = factor;
  const invertido = factor < 1;
  if (invertido) c.v.k = 1 / factor;
  c.paso('y', invertido ? 'x / k' : 'x · k', unidadDestino.ver, { cifras: 3 });
  c.resultado('y', ['la medida en la otra unidad', 'medida ambue unidad-pe'], unidadDestino.ver);
  c.prueba('volviendo a la unidad de antes', 'ojevývo unidad ymaguarépe', c.v.y * unidadDestino.factor, q.si);
  c.conversion = { de: q.unidad, a: unidadDestino.ver };
  return c;
}

/** «Convertí 36 km/h a m/s y 20 m/s a km/h»: cada dato con su unidad de llegada. */
export function convertirVarios(l) {
  const qs = l.datos;
  if (qs.length < 2 || qs.length > 4 || l.pide.length || qs.some(q => q.dim === 'temperatura' || !q.dim)) return null;
  const c = new Cuaderno(l, 'magnitudes', ['cambio de unidades', 'unidad ñemoambue']);
  for (const [i, q] of qs.entries()) {
    const resto = l.despues(q, 40), m = /^ (?:a|en) /.exec(resto), u = m ? leerUnidad(resto.slice(m[0].length)) : null;
    if (!u || u.dim !== q.dim || u.ver === q.unidad || typeof u.factor !== 'number') return null;
    const n = i + 1, factor = q.si / q.valor / u.factor, menos = factor < 1;
    c.usar(q); c.v[`x_{${n}}`] = q.valor; c.v[`k_{${n}}`] = menos ? 1 / factor : factor;
    c.datos.push({ sim: `x_{${n}}`, valor: q.valor, unidad: q.unidad, original: null, nota: null });
    c.paso(`y_{${n}}`, menos ? `x_{${n}} / k_{${n}}` : `x_{${n}} · k_{${n}}`, u.ver, { cifras: 3 });
    c.resultado(`y_{${n}}`, [`${ver(q.valor, 4)} ${q.unidad} en ${u.ver}`, `${ver(q.valor, 4)} ${q.unidad} ${u.ver}-pe`], u.ver);
    c.prueba('volviendo a la unidad de antes', 'ojevývo unidad ymaguarépe', c.v[`y_{${n}}`] * u.factor, q.si);
  }
  c.conversion = { varias: true };
  return c;
}
