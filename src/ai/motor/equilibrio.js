// Fuerzas que hacen girar y cuerpos apoyados: momento de una fuerza, palanca,
// subibaja, carretilla, palo llevado entre dos, viga con dos apoyos y fuerzas
// paralelas. Lo delicado acá no es la cuenta: es saber qué distancia va con
// cada carga. Si no queda claro, se pregunta.
import { Cuaderno, duda, falta, imposible, ver } from './nucleo.js';
import { gravedadDe, ponerG } from './cinematica.js';
import { pesoDeLaBarra } from './mas.js';

const pide = (l, re) => l.pide.some(p => re.test(p.que));
const TABLON = 'palo|cano|tubo|vara|tacuara|cana|viga|barra|barrilla|tabla|tablon|palanca|subibaja|balancin|regla|puente|puentecito|tirante|varilla|escalera|andamio|estante|barreta|pasarela|remo|listón|liston';
const LARGO = new RegExp(`(?:${TABLON})(?: (?!pesa|masa|peso|apoy|carga|fuerza)\\w+){0,6} (?:de|mide|con|tiene)(?: un)? (?:largo |longitud )?(?:de )?$|(?:largo|longitud|mide)(?: \\w+){0,4} $`);
const esLargo = (l, q) => LARGO.test(l.antes(q, 70)) && !/\b(?:a|brazo\w*)(?: \w+)? $/.test(l.antes(q, 12)) || /^ de (?:largo|longitud|long)\b/.test(l.despues(q));
const MEDIO = /(?:en|desde) (?:el|su|la) (?:(?:propio|mismo) )?(?:medio|centro|mitad|punto medio)|al medio|a la mitad|justo en el (?:medio|centro)|por el (?:medio|centro)/;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const COMUN = new Set('que con del los las una uno por para como esta este esa ese dos tres cada otro otra lado extremo extremos punta apoyo apoyos centro medio punto eje persona personas hombre hombres chico chicos chica nino nina ninos ninas sienta sentado sentada sentarse debe pesa peso masa carga fuerza cuelga colgada colgado coloca distancia equilibrio equilibrar subibaja palanca barra viga palo tabla sobre desde hasta donde cuanto cuanta cual tiene hay mide largo metros esta estan quiere mientras mas pesado pesada liviano liviana primer primero primera segundo segunda amigo amiga hermano hermana albanil albaniles obrero obreros'.split(' '));

/** Texto de la oración donde está el dato, antes y después de él. */
const clausula = (l, q) => {
  const i = l.s.search(new RegExp(`\\b${q.marca}\\b`));
  const ini = Math.max(...['. ', '? ', '; ', '¿'].map(x => l.s.lastIndexOf(x, i))) + 1;
  const fines = ['. ', '?', '; '].map(x => l.s.indexOf(x, i)).filter(x => x >= 0);
  return { antes: l.s.slice(Math.max(0, ini), i), despues: l.s.slice(i + q.marca.length, fines.length ? Math.min(...fines) : undefined), i };
};
const pos = (l, q) => l.s.search(new RegExp(`\\b${q.marca}\\b`));

/** ¿A cuál de las cargas pertenece esta distancia? Índice o -1. */
function duenio(l, L, cargas, otras) {
  const { antes, despues, i } = clausula(l, L);
  const corte = Math.max(0, ...otras.filter(o => o !== L && pos(l, o) < i).map(o => antes.lastIndexOf(o.marca) + o.marca.length));
  const tramo = antes.slice(corte > 0 && corte <= antes.length ? corte : 0);
  // La carga más cercana hacia atrás en el mismo tramo.
  const cerca = cargas.map((q, k) => ({ k, en: tramo.lastIndexOf(q.marca) })).filter(x => x.en >= 0).sort((a, b) => b.en - a.en)[0];
  if (cerca) return cerca.k;
  if (cargas.length === 2) {
    if (/\b(?:el|la|al|del) (?:primer[oa]?)\b/.test(tramo)) return 0;
    if (/\b(?:el|la|al|del) segund[oa]\b/.test(tramo)) return 1;
    const liviano = cargas[0].si <= cargas[1].si ? 0 : 1;
    if (/mas livian|mas chic|menor|mas pequen|mas flac/.test(tramo)) return liviano;
    if (/mas pesad|mas grande|mayor|mas gord/.test(tramo)) return 1 - liviano;
  }
  // «A 2 m del apoyo hay una carga de 100 N»: la carga viene después.
  const adelante = cargas.map((q, k) => ({ k, en: despues.search(new RegExp(`\\b${q.marca}\\b`)) })).filter(x => x.en >= 0).sort((a, b) => a.en - b.en)[0];
  if (adelante && adelante.en < 75) return adelante.k;
  // Por el nombre: «Ana pesa 40 kg… Ana se sienta a 1,5 m».
  const palabras = new Set((tramo.match(/[a-zñ]{3,}/g) ?? []).filter(p => !COMUN.has(p)));
  const porNombre = cargas.map((q, k) => ({ k, si: (`${l.antes(q, 45).split(/[.,;]/).at(-1)} ${l.despues(q, 14)}`.match(/[a-zñ]{3,}/g) ?? []).some(p => palabras.has(p)) })).filter(x => x.si);
  if (porNombre.length === 1) return porNombre[0].k;
  return -1;
}

/** Peso de una carga (N) anotado en el cuaderno con el símbolo que toque. */
function pesoDe(c, l, q, i, sufijo) {
  if (q.letra === 'F') { c.dato(`P_{${sufijo}}`, q, 'N'); return `P_{${sufijo}}`; }
  c.dato(`m_{${sufijo}}`, q, 'kg');
  if (!c.tiene('g')) ponerG(c, l);
  c.paso(`P_{${sufijo}}`, `m_{${sufijo}} · g`, 'N');
  return `P_{${sufijo}}`;
}

/* ---------- Momento de una fuerza ---------- */

export function momento(l) {
  const fs = l.de('F'), ms = l.de('M'), ls = l.de('L'), bs = l.de('B'), gs = l.de('G');
  if (!l.datos.every(q => 'FMLBG'.includes(q.letra)) || !l.pide.length) return null;
  const contexto = /\bmomento\b(?! (?:en|de (?:inercia|lanz|sal|lleg|frenar|soltar)))|torque|torca|\bllave\b|tuerca|tornillo|\bperno\b|bisagra|picaporte/.test(l.s) || bs.length;
  if (!contexto || bs.length > 1 || gs.length > 1 || fs.length + ms.length > 1 || ls.length > 1) return null;
  if (/cantidad de movimiento|lineal|equilibri|subibaja|apoyos\b/.test(l.s)) return null;
  const c = new Cuaderno(l, 'momento', null);
  const [B] = bs, [L] = ls, [ang] = gs, fuerza = fs[0] ?? ms[0];
  if (ang && /(?:respecto|con) (?:a|de|a la|de la|la) (?:perpendicular|vertical|normal)/.test(l.s)) return duda('momento', 'el ángulo no está medido desde la barra: decime el ángulo entre la fuerza y la barra', 'ángulo noñemedíri barra guive: ere chéve ángulo fuerza ha barra apytépe');
  if (/diametro/.test(l.antes(L ?? { marca: 'zz' }, 30))) return null;
  let F = null;
  if (B) c.dato('M', B, 'N·m');
  if (fs[0]) { c.dato('F', fs[0], 'N'); F = 'F'; }
  else if (ms[0]) { c.dato('m', ms[0], 'kg'); ponerG(c, l); c.paso('F', 'm · g', 'N', { porque: ['La fuerza es el peso de lo que cuelga.', 'Fuerza ha’e osãingóva peso.'] }); F = 'F'; }
  if (L) c.dato('d', L, 'm');
  if (ang) c.dato('θ', ang, '°');
  const seno = ang ? ' · sen θ' : '';
  if (!ang && !/perpendicular|angulo recto/.test(l.s)) c.supone('Tomé que la fuerza es perpendicular a la barra (es cuando más gira).', 'Aipyhy fuerza perpendicular-ha barra rehe (upéicha ojerevéva).');
  for (const p of l.pide) {
    if (p.que === 'torque') { if (B) return null; if (!F || !L) return falta('momento', ...[!F && ['la fuerza', 'fuerza'], !L && ['la distancia al eje', 'distancia eje-gui']].filter(Boolean)); c.paso('M', `F · d${seno}`, 'N·m'); c.resultado('M', 'M', 'N·m'); }
    else if (p.que === 'fuerza') { if (F) return null; if (!B || !L) return falta('momento', ...[!B && ['el momento', 'momento'], !L && ['la distancia al eje', 'distancia eje-gui']].filter(Boolean)); c.paso('F', ang ? 'M / (d · sen θ)' : 'M / d', 'N'); c.resultado('F', 'F', 'N'); }
    else if (/^(?:distancia|brazo)$/.test(p.que)) { if (L) return null; if (!B || !F) return falta('momento', ...[!B && ['el momento', 'momento'], !F && ['la fuerza', 'fuerza']].filter(Boolean)); c.paso('d', ang ? 'M / (F · sen θ)' : 'M / F', 'm'); c.resultado('d', ['la distancia al eje', 'distancia eje-gui'], 'm'); }
    else return null;
  }
  const a = ang ? ang.si * Math.PI / 180 : Math.PI / 2;
  // Otro camino: solo hace girar la parte de la fuerza que es perpendicular.
  c.prueba('con la parte de la fuerza que es perpendicular', 'fuerza pehẽngue perpendicular reheve', c.v.d * (c.v.F * Math.sin(a)), c.v.M);
  return c;
}

/* ---------- Dos pesos a los lados de un apoyo ---------- */

const CONTEXTO_PALANCA = /subibaja|sube y baja|balancin|\bpalanca\b|barreta|carretilla|\bequilibr\w+|punto de apoyo|\bbalanza\b|\bpivote\b|\bfulcro\b|apoyad[oa] en (?:el|su) (?:centro|medio)/;

export function palanca(l) {
  if (pesoDeLaBarra(l)) return null; // el único peso es el de la barra: lo ve barraConPeso
  const cargas0 = l.datos.filter(q => 'MF'.includes(q.letra)), ls = l.de('L');
  if (!CONTEXTO_PALANCA.test(l.s) || !l.datos.every(q => 'MFL'.includes(q.letra)) || !cargas0.length || !ls.length) return null;
  if (/\bdos apoyos\b|apoyos\b|cada apoyo|entre dos|en sus extremos|fuerzas? paralelas|resultante/.test(l.s)) return null;
  // La misma carga nombrada dos veces («el de 30 kg se sienta…») cuenta una.
  const cargas = [], alias = new Map();
  for (const q of cargas0) { const igual = cargas.find(x => x.letra === q.letra && Math.abs(x.si - q.si) < 1e-9); if (igual && cargas0.length > 2 - (ls.length > 1 ? 1 : 0) + 0 && /(?:el|la|al|del) (?:de|que pesa) $/.test(l.antes(q, 20))) alias.set(q, igual); else cargas.push(q); }
  const estado = /(?:esta|queda|quedara|hay|estara|estan) en equilibrio\s*\?|se equilibra(?:n)?\s*\?|(?:para|hacia) (?:que|cual) lado|quien (?:baja|sube)|que lado (?:baja|sube)|cual (?:baja|sube)/.test(l.s);
  if (cargas.length > 2) return duda('equilibrio', 'hay más de dos cargas: decime a qué distancia del apoyo está cada una y de qué lado', 'oĩ hetave mokõi carga-gui: ere káda peteĩ distancia apoyo-gui ha mba’e lado-pepa oĩ');
  const c = new Cuaderno(l, 'momento', /subibaja|sube y baja|balancin/.test(l.s) ? ['subibaja', 'subibaja'] : /carretilla/.test(l.s) ? ['carretilla', 'carretilla'] : ['palanca', 'palanca']);
  c.contadores = true;
  for (const [q] of alias) c.usar(q);
  // Brazos con nombre propio.
  const nombrado = q => (/brazo (?:de )?(?:la )?(?:potencia|fuerza|palanca|motriz)(?: \w+){0,3} $|\b(?:potencia|fuerza) se (?:aplica|hace|ejerce) a $/.test(l.antes(q)) ? 'fuerza' : /brazo (?:de )?(?:la )?(?:resistencia|carga)(?: \w+){0,3} $/.test(l.antes(q)) ? 'carga' : /(?:mango|mangos|manija|manijas|manos|manubrio)(?: \w+){0,5} $/.test(l.antes(q)) ? 'fuerza' : null);
  const esBrazo = q => nombrado(q) || /\b(?:un|otro|el otro) (?:brazo )?(?:de|mide) $/.test(l.antes(q, 20)) && /\bbrazo\b/.test(l.antes(q, 60));
  let total = ls.find(q => !esBrazo(q) && esLargo(l, q)) ?? null;
  const brazos = ls.filter(q => q !== total);
  if (ls.length === 1 && total && !estado) { if (/extremo/.test(l.s) && /centro|medio/.test(l.s) && cargas.length === 2) { /* sentado en la punta */ } else return falta('momento', ['a qué distancia del apoyo está la carga', 'mboýpa mombyry apoyo-gui oĩ carga']); }
  if (brazos.length > 2) return duda('momento', 'hay varias distancias y no distingo cuál va con cada peso', 'oĩ heta distancia ha ndaikuaái mávapa oho káda peso ndive');
  const b = [null, null];
  const usados = new Set();
  // «En el brazo corto hay 200 N».
  const cual = cargas.length === 1 && brazos.length === 2 ? /\b(?:brazo|lado|extremo) (?:mas )?(corto|chico|menor|largo|grande|mayor)\b(?: \w+){0,4} $/.exec(l.antes(cargas[0], 60))?.[1] : null;
  if (cual) { const [corto, largo] = [...brazos].sort((x, y) => x.si - y.si), alCorto = /corto|chico|menor/.test(cual); b[0] = alCorto ? corto : largo; b[1] = alCorto ? largo : corto; }
  else for (const q of brazos) {
    const n = nombrado(q);
    let k = n === 'carga' && cargas.length === 1 ? 0 : n === 'fuerza' && cargas.length === 1 ? 1 : duenio(l, q, cargas, brazos);
    if (k < 0 && brazos.length === 1 && cargas.length === 1) k = 0;
    if (k >= 0 && b[k] && cargas.length === 1 && !n) k = 1;
    if (k < 0 || b[k]) { const libre = b.findIndex(x => !x); if (brazos.length === 2 && usados.size === 1 && cargas.length === 1 && libre >= 0) k = libre; else return duda('momento', 'no me queda claro a qué distancia del apoyo está cada peso', 'nahesakãi mboýpa mombyry apoyo-gui oĩ káda peso'); }
    b[k] = q; usados.add(q);
  }
  // El segundo brazo sale del largo total («en el otro extremo»).
  const extremo = /(?:otro extremo|extremo opuesto|la otra punta|en el extremo|en la punta|del otro lado|en un extremo|extremo libre)/.test(l.s), centrado = /(?:apoy\w+|eje|pivote|equilibr\w+|sosten\w+)(?: \w+){0,4} (?:en|por) (?:el|su) (?:centro|medio|punto medio|mitad)/.test(l.s) || /subibaja|sube y baja|balancin/.test(l.s);
  const pideD = pide(l, /^(?:distancia|brazo)$/), pideF = pide(l, /^(?:fuerza|peso|potencia)$/), pideM = pide(l, /^masa$/), pideT = pide(l, /^torque$/); // en una palanca, «potencia» es la fuerza que uno hace
  if (total) c.dato('L', total, 'm');
  const S1 = '1', S2 = '2';
  const enMasas = cargas.every(q => q.letra === 'M') && (cargas.length === 2 || (pideM && !pideF)) && !pideT && !pideF;
  const simPeso = [];
  cargas.forEach((q, i) => { if (enMasas) { c.dato(`m_{${i + 1}}`, q, 'kg'); simPeso[i] = `m_{${i + 1}}`; } else simPeso[i] = pesoDe(c, l, q, i, i + 1); });
  b.forEach((q, i) => { if (q) c.dato(`d_{${i + 1}}`, q, 'm'); });
  if (total && b.filter(Boolean).length < 2) {
    const i = b[0] ? 1 : b[1] ? 0 : null;
    if (i !== null && !(pideD && cargas.length === 2)) {
      if (centrado && extremo) c.paso(`d_{${i + 1}}`, 'L / 2', 'm', { porque: ['El apoyo está en el medio.', 'Apoyo oĩ mbytépe.'] });
      else if (extremo && /apoyo|pivote|fulcro|eje/.test(l.s) && /carretilla|apoyad[oa] en (?:un|uno|el otro) extremo|apoyo en (?:un|el) extremo/.test(l.s)) c.paso(`d_{${i + 1}}`, 'L + 0', 'm', { formula: `d_{${i + 1}} = L` });
      else if (extremo) c.paso(`d_{${i + 1}}`, `L − d_{${2 - i}}`, 'm', { porque: ['Lo que queda de la barra, del otro lado del apoyo.', 'Barra hembýva, apoyo ambue ládope.'] });
      else return falta('momento', ['a qué distancia del apoyo se hace la fuerza', 'mboýpa mombyry apoyo-gui ojejapo fuerza']);
      if (c.v[`d_{${i + 1}}`] <= 0) return imposible('momento', 'el apoyo queda fuera de la barra: revisá las distancias', 'apoyo opyta barra okápe: ehecha umi distancia');
    } else if (i === null && centrado && extremo && cargas.length === 2 && !estado) {
      c.paso('d_{1}', 'L / 2', 'm', { porque: ['Uno está en la punta y el apoyo en el medio.', 'Peteĩ oĩ punta-pe ha apoyo mbytépe.'] });
    }
  }
  const tieneP = [Boolean(simPeso[0]), Boolean(simPeso[1])], tieneD = [c.tiene('d_{1}'), c.tiene('d_{2}')];
  if (tieneP[0] && tieneP[1] && tieneD[0] && tieneD[1]) {
    if (!estado && !pideT) return null;
    const pesos = simPeso.map((s, i) => (enMasas ? null : s) ?? s);
    void pesos;
    if (enMasas) return null;
    c.paso('M_{1}', `${simPeso[0]} · d_{1}`, 'N·m'); c.paso('M_{2}', `${simPeso[1]} · d_{2}`, 'N·m');
    c.resultado('M_{1}', ['el momento del primero', 'peteĩha momento'], 'N·m'); c.resultado('M_{2}', ['el momento del segundo', 'mokõiha momento'], 'N·m');
    const dif = c.v['M_{1}'] - c.v['M_{2}'];
    const igual = Math.abs(dif) < 1e-6 * Math.max(c.v['M_{1}'], c.v['M_{2}'], 1);
    c.cualitativo = igual ? ['Los dos momentos son iguales: está en equilibrio.', 'Mokõive momento ojojogua: oĩ equilibrio-pe.'] : [`No está en equilibrio: baja el lado del ${dif > 0 ? 'primero' : 'segundo'}, que tiene más momento.`, `Ndaipóri equilibrio: oguejy ${dif > 0 ? 'peteĩha' : 'mokõiha'} lado, oguerekovéva momento.`];
    c.prueba('comparando los productos peso por distancia', 'peso × distancia ojekompara', c.v['M_{1}'] * c.v['M_{2}'], c.v[simPeso[0]] * c.v[simPeso[1]] * c.v['d_{1}'] * c.v['d_{2}']);
    return c;
  }
  const PORQUE = enMasas ? ['En equilibrio, los dos hacen girar lo mismo: m₁ · d₁ = m₂ · d₂ (la g se simplifica).', 'Equilibrio-pe mokõive ombojere peteĩcha: m₁ · d₁ = m₂ · d₂.'] : ['En equilibrio, los dos momentos son iguales: P₁ · d₁ = P₂ · d₂.', 'Equilibrio-pe mokõive momento ojojogua: P₁ · d₁ = P₂ · d₂.'];
  if (tieneP[0] && tieneP[1] && (tieneD[0] !== tieneD[1])) {
    if (!pideD) return estado ? null : falta('momento', ['qué querés calcular', 'mba’épa rekalkulase']);
    const i = tieneD[0] ? 1 : 0, j = 1 - i;
    c.paso(`d_{${i + 1}}`, `${simPeso[j]} · d_{${j + 1}} / ${simPeso[i]}`, 'm', { porque: PORQUE });
    c.resultado(`d_{${i + 1}}`, 'brazo', 'm');
    if (total && centrado && c.v[`d_{${i + 1}}`] > total.si / 2 + 1e-9) return imposible('momento', `tendría que estar a ${ver(c.v[`d_{${i + 1}}`])} m del centro y la tabla solo llega a ${ver(total.si / 2)} m: no se puede equilibrar`, `oĩ va’erã ${ver(c.v[`d_{${i + 1}}`])} m-pe mbytégui ha tabla og̃uahẽ ${ver(total.si / 2)} m-pe año: ndaikatúi oñeequilibra`);
  } else if (tieneP[0] !== tieneP[1] && tieneD[0] && tieneD[1]) {
    if (!pideF && !pideM) return null;
    const i = tieneP[0] ? 1 : 0, j = 1 - i;
    const sim = enMasas ? `m_{${i + 1}}` : pideM ? `P_{${i + 1}}` : 'F';
    c.paso(sim, `${simPeso[j]} · d_{${j + 1}} / d_{${i + 1}}`, enMasas ? 'kg' : 'N', { porque: PORQUE });
    if (pideM && !enMasas) { if (!c.tiene('g')) ponerG(c, l); c.paso(`m_{${i + 1}}`, `${sim} / g`, 'kg'); c.resultado(`m_{${i + 1}}`, 'm', 'kg'); } else c.resultado(sim, enMasas ? 'm' : pide(l, /^peso$/) && !pide(l, /^fuerza$/) ? 'P' : 'F', enMasas ? 'kg' : 'N');
    simPeso[i] = sim;
  } else return falta('momento', ['el peso y la distancia al apoyo de cada lado', 'káda lado peso ha distancia apoyo-gui']);
  if (l.pide.some(p => !/^(?:distancia|brazo|fuerza|peso|masa|potencia)$/.test(p.que))) return null;
  void S1; void S2;
  c.prueba('los momentos de los dos lados quedan iguales', 'mokõive lado momento ojojogua', c.v[simPeso[0]] * c.v['d_{1}'], c.v[simPeso[1]] * c.v['d_{2}']);
  return c;
}

/* ---------- Palo o viga con dos apoyos ---------- */

const DOS_APOYOS = /\bdos (?:apoyos|personas|hombres|mujeres|obreros|chicos|chicas|amigos|amigas|hermanos|companeros|columnas|pilares|postes|soportes|caballetes|albaniles|cuerdas|sogas|cables|hombros|ninos|trabajadores|changadores|jovenes|vecinos|estudiantes|muros|paredes)\b|\bapoyos\b|(?:en|de|por|sobre|desde) (?:sus|los|ambos)(?: dos)? (?:extremos|apoyos|puntas)|cada (?:uno|una|apoyo|extremo|persona|hombre|chico|soporte|pilar|cuerda|columna|poste)|entre (?:dos|los dos|ambos|[a-z]+ y [a-z]+)|\bhombros?\b/;

const ENCIMA = 'hombre|mujer|persona|obrero|albañil|albanil|chico|chica|niño|niña|nino|nina|pintor|alumno|alumna|auto|camion|moto|caja|bolsa|balde|cajon|maceta|piedra|carga|bloque|tanque';

export function apoyos(l) {
  const cargas0 = l.datos.filter(q => 'MF'.includes(q.letra)), ls = l.de('L');
  if (!new RegExp(`\\b(?:${TABLON})\\b`).test(l.s) || !DOS_APOYOS.test(l.s) || !cargas0.length) return null;
  if (/subibaja|sube y baja|balancin|\bpalanca\b|carretilla|punto de apoyo\b(?!s)/.test(l.s) || !l.datos.every(q => 'MFL'.includes(q.letra) || q === gravedadDe(l).q) || !l.pide.length) return null;
  if (!l.pide.every(p => /^(?:reacciones|fuerza|peso|tension|fuerza-normal|masa)$/.test(p.que))) {
    return l.pide.every(p => /^(?:brazo|distancia)$/.test(p.que)) ? dondeColgar(l, cargas0, ls) : null;
  }
  const despreciable = /(?:peso|masa) (?:del? \w+ |de la \w+ |propi[oa] )?(?:es )?(?:despreciable|insignificante)|despreci\w+ (?:el|la|su) (?:peso|masa)|sin (?:considerar|contar|tener en cuenta) (?:el|la|su) (?:peso|masa)|muy livian/.test(l.s);
  // ¿Alguna de las cargas es el peso de la propia viga?
  const propio = despreciable ? null : cargas0.find(q => new RegExp(`(?:${TABLON})(?: (?!sostien|con una|lleva|carg|colg|cuelg|hay|se)\\w+){0,7} (?:de|y|pesa|que pesa|de peso|de masa|con (?:un )?peso de|con (?:una )?masa de|,)\\s*(?:L\\d+ (?:de largo |de longitud )?(?:y|,|que pesa|de peso|pesa) )?$`).test(l.antes(q, 95)) && !/(?:carga|bolsa|caja|balde|cajon|persona|cuerpo|bloque|peso|pesa|cuelga|colgad\w+|sostien\w+|soport\w+)(?: \w+){0,3} (?:de|que pesa|con) $/.test(l.antes(q, 34).replace(/pesa $|peso de $|de peso $/, ''))) ?? null;
  const cargas = cargas0.filter(q => q !== propio);
  // «Un hombre está parado en el medio», sin decir cuánto pesa: también carga los apoyos.
  const quien = !cargas.length && new RegExp(`\\b(?:un|una|el|la) (${ENCIMA})\\b(?: \\w+){0,4} (?:esta|se para|se sube|parad[oa]|sentad[oa]|apoyad[oa]|cuelga|cruza|colgad[oa]|encima)\\b`).exec(l.s)?.[1];
  if (quien) return falta('fuerzas-paralelas', [`cuánto pesa ${/a$/.test(quien) ? 'la' : 'el'} ${quien} (o su masa)`, `mboýpa ipohyi pe ${quien} (térã imasa)`]);
  let total = ls.find(q => esLargo(l, q)) ?? null;
  const distancias = ls.filter(q => q !== total);
  const c = new Cuaderno(l, 'fuerzas-paralelas', ['dos apoyos', 'mokõi apoyo']);
  c.contadores = true;
  if (!propio && !despreciable) c.supone('No dice cuánto pesa la barra o la viga: no conté el peso de la viga.', 'Nde’íri mboýpa ipohyi barra térã viga: ndaipapái viga peso.');
  const medio = MEDIO.test(l.s);
  const nombreDe = q => {
    const m = /^ (?:de distancia )?(?:del?|desde(?: el| la)?|a|al)(?: (?:el|la|los|las|un|una|hombro de|lado de))? ([a-zñ]{3,})(?: (izquierd\w+|derech\w+))?/.exec(l.despues(q));
    if (!m) return null;
    const lado = m[2] ?? /^(izquierd\w+|derech\w+)$/.exec(m[1])?.[1];
    if (lado) return { clave: lado.startsWith('izq') ? 'izquierda' : 'derecha', es: `el apoyo ${lado.startsWith('izq') ? 'izquierdo' : 'derecho'}`, gn: `apoyo ${lado.startsWith('izq') ? 'izquierdo' : 'derecho'}` };
    if (['otro', 'otra', 'segundo', 'segunda'].includes(m[1])) return { clave: 'otro', es: 'el otro apoyo', gn: 'ambue apoyo' };
    if (COMUN.has(m[1]) || /^(?:izq|der|uno|una|hombro|atras|adelante|borde)/.test(m[1])) return { clave: 'uno', es: null, gn: null };
    return { clave: m[1], es: cap(m[1]), gn: cap(m[1]) };
  };
  if (!total && distancias.length === 2 && cargas.length === 1) {
    // «cuelga a 1 m de Juan y a 2 m de Pedro»: el largo es la suma.
    c.dato('x_{1}', distancias[0], 'm'); c.dato('x_{2}', distancias[1], 'm');
    c.paso('L', 'x_{1} + x_{2}', 'm');
  } else if (!total) return falta('fuerzas-paralelas', ['el largo del palo', 'palo puku']);
  else c.dato('L', total, 'm');
  const L = c.v.L;
  // Posición de cada carga, medida desde el apoyo A.
  const lista = [];
  let A = null, B = null;
  if (propio) lista.push({ q: propio, centro: true, propio: true });
  if (!cargas.length && !propio) return null;
  if (!total) { lista.push({ q: cargas[0], sim: 'x_{1}' }); A = nombreDe(distancias[0]); B = nombreDe(distancias[1]); }
  else {
    const dados = new Map();
    for (const d of distancias) { const k = cargas.length === 1 ? 0 : duenio(l, d, cargas, distancias); if (k < 0) return duda('fuerzas-paralelas', 'no me queda claro dónde está cada carga', 'nahesakãi moõpa oĩ káda carga'); if (dados.has(k)) { if (cargas.length === 1 && Math.abs(dados.get(k).si + d.si - L) < 1e-6 * L) { c.usar(d); B = nombreDe(d); continue; } return duda('fuerzas-paralelas', 'hay dos distancias para la misma carga y no coinciden con el largo', 'oĩ mokõi distancia peteĩ carga-pe g̃uarã ha nojojái ipukukue ndive'); } dados.set(k, d); }
    for (const [k, q] of cargas.entries()) {
      const d = dados.get(k);
      if (!d) { if (medio) { lista.push({ q, centro: true }); continue; } return falta('fuerzas-paralelas', ['a qué distancia de un extremo está la carga', 'mboýpa mombyry peteĩ extremo-gui oĩ carga']); }
      if (d.si > L * (1 + 1e-9)) return imposible('fuerzas-paralelas', `la carga estaría a ${ver(d.si)} m y el palo mide ${ver(L)} m`, `carga oĩta ${ver(d.si)} m-pe ha palo puku ${ver(L)} m`);
      const n = nombreDe(d);
      A ??= n;
      // ¿Se mide desde el mismo extremo que la primera?
      const otro = n && A && n !== A && (n.clave === 'otro' || (n.clave !== A.clave && n.clave !== 'uno'));
      if (otro) B ??= n;
      lista.push({ q, d, desdeB: Boolean(otro) });
    }
  }
  if (A?.clave === 'izquierda') B = { es: 'el apoyo derecho', gn: 'apoyo derecho' }; if (A?.clave === 'derecha') B = { es: 'el apoyo izquierdo', gn: 'apoyo izquierdo' };
  const soloMedio = lista.every(x => x.centro);
  const nA = A?.es ? [A.es, A.gn] : soloMedio ? ['cada apoyo', 'káda apoyo'] : ['el apoyo más cercano a la carga', 'apoyo oĩvéva carga ypýpe'], nB = B?.es ? [B.es, B.gn] : ['el otro apoyo', 'ambue apoyo'];
  if (!A?.es && lista.length === 1 && lista[0].d && lista[0].d.si > L / 2) nA.splice(0, 2, 'el apoyo desde donde se mide', 'apoyo oñemedi haguégui');
  const terminos = [], pesos = [];
  lista.forEach((x, i) => {
    const n = i + 1, P = pesoDe(c, l, x.q, i, x.propio ? 'viga' : n);
    pesos.push(P);
    let X;
    if (x.centro) X = 'L / 2'; else if (x.sim) X = x.sim; else { X = `x_{${n}}`; c.dato(X, x.d, 'm', x.desdeB ? { nota: ['desde el otro extremo', 'ambue extremo guive'] } : {}); if (x.desdeB) X = `(L − ${X})`; }
    x.en = x.centro ? L / 2 : x.sim ? c.v[x.sim] : x.desdeB ? L - x.d.si : x.d.si; x.P = c.v[P];
    terminos.push(`${P} · ${X}`);
  });
  if (soloMedio) c.nota('La carga está en el medio: cada apoyo lleva la mitad.', 'Carga oĩ mbytépe: káda apoyo ogueraha la mitad.');
  c.paso('R_{2}', terminos.length > 1 ? `(${terminos.join(' + ')}) / L` : `${terminos[0]} / L`, 'N', { porque: ['Se toma momento desde el primer apoyo: así ese apoyo no cuenta.', 'Ojejagarra momento peteĩha apoyo guive: upéicha upe apoyo ndoikéi.'] });
  c.paso('R_{1}', `${pesos.join(' + ')} − R_{2}`, 'N', { porque: ['Entre los dos llevan todo el peso.', 'Mokõivéva ogueraha opaite peso.'] });
  c.resultado('R_{1}', [`lo que carga ${nA[0]}`, `mboýpa ogueraha ${nA[1]}`], 'N'); if (!soloMedio) c.resultado('R_{2}', [`lo que carga ${nB[0]}`, `mboýpa ogueraha ${nB[1]}`], 'N');
  c.prueba('tomando momento desde el otro apoyo', 'momento ambue apoyo guive', c.v['R_{1}'] * L, lista.reduce((s, x) => s + x.P * (L - x.en), 0));
  return c;
}

/** «¿A qué distancia hay que colgar la carga para que Ana lleve 200 N?» */
function dondeColgar(l, cargas, ls) {
  if (cargas.length !== 2 || ls.length !== 1 || cargas.some(q => q.letra !== cargas[0].letra)) return null;
  return duda('fuerzas-paralelas', 'me pedís dónde colgar la carga: decime cuánto tiene que llevar cada apoyo y el largo del palo', 'rejerure moõpa oñemosãingo carga: ere mboýpa ogueraha va’erã káda apoyo ha palo puku');
}

/* ---------- Resultante de dos fuerzas paralelas ---------- */

/** Torno, manivela, balde del pozo: la soga tira cerca del eje y la mano, lejos. */
export function torno(l) {
  const ms = l.de('M'), fs = l.de('F'), ls = l.de('L');
  if (!/\b(?:torno|manivela|manija|malacate|cabrestante)\b/.test(l.s) || !/\b(?:cilindro|tambor|rodillo|eje|torno)\b/.test(l.s) || ms.length + fs.length !== 1 || ls.length !== 2 || l.pide.length !== 1 || l.pide[0].que !== 'fuerza') return null;
  if (!l.datos.every(q => 'MFL'.includes(q.letra) || q === gravedadDe(l).q) || l.contadores.length) return null;
  const diametro = q => /diametro(?: \w+){0,3} $/.test(l.antes(q)) || /^ de diametro/.test(l.despues(q)), r = ls.filter(q => diametro(q) || /radio(?: \w+){0,3} $/.test(l.antes(q)) || /^ de radio/.test(l.despues(q)));
  const R = ls.filter(q => /(?:manija|manivela|brazo|mango)(?: \w+){0,6} $/.test(l.antes(q, 60).replace(/,/g, '')) || /^ (?:del eje|de largo)/.test(l.despues(q)));
  if (r.length !== 1 || R.length !== 1 || r[0] === R[0]) return duda('momento', 'no me queda claro cuál es el radio del cilindro y cuál el largo de la manija', 'nahesakãi máva cilindro radio ha máva manija puku');
  const c = new Cuaderno(l, 'momento', ['torno', 'torno']);
  if (diametro(r[0])) { c.dato('D', r[0], 'm'); c.paso('r', 'D / 2', 'm'); } else c.dato('r', r[0], 'm', { nota: ['radio del cilindro', 'cilindro radio'] });
  c.dato('d', R[0], 'm', { nota: ['de la manija al eje', 'manija guive eje peve'] });
  if (fs[0]) c.dato('P', fs[0], 'N'); else { c.dato('m', ms[0], 'kg'); ponerG(c, l); c.paso('P', 'm · g', 'N'); }
  c.paso('F', 'P · r / d', 'N', { porque: ['Los dos momentos se igualan: la mano está más lejos del eje, por eso hace menos fuerza.', 'Mokõive momento ojojogua: po oĩ mombyryve eje-gui, upévare sa’ive fuerza.'] });
  c.resultado('F', 'F', 'N'); c.prueba('los momentos quedan iguales', 'momento-kuéra ojojogua', c.v.F * c.v.d, c.v.P * c.v.r);
  return c;
}

/** Me dan la resultante y una de las fuerzas: falta la otra. */
function conResultante(l, R, F, L, mismas) {
  if (!mismas) return duda('fuerzas-paralelas', 'con fuerzas opuestas la otra puede ser la mayor o la menor: decime para qué lado va la resultante', 'fuerza ojováiva reheve ambue ikatu tuichave térã michĩve: ere moõ gotyo oho resultante');
  if (F.si >= R.si) return imposible('fuerzas-paralelas', 'si van en el mismo sentido, la resultante tiene que ser mayor que cada fuerza', 'ohóramo peteĩ gotyo, resultante tuichave va’erã káda fuerza-gui');
  const c = new Cuaderno(l, 'fuerzas-paralelas', null);
  c.contadores = true;
  c.dato('R', R, 'N', { nota: ['resultante', 'resultante'] }); c.dato('F_{1}', F, 'N');
  c.paso('F_{2}', 'R − F_{1}', 'N', { porque: ['Van en el mismo sentido: entre las dos suman la resultante.', 'Oho peteĩ gotyo: mokõive ojoapy ha ome’ẽ resultante.'] });
  c.prueba('las dos fuerzas suman la resultante', 'mokõive fuerza ojoapy resultante', F.si + c.v['F_{2}'], R.si);
  for (const p of l.pide) {
    if (p.que === 'fuerza') c.resultado('F_{2}', ['la otra fuerza', 'ambue fuerza'], 'N');
    else if (/^(?:brazo|distancia)$/.test(p.que)) {
      if (!L) return falta('fuerzas-paralelas', ['la distancia de la primera a la resultante', 'distancia peteĩha guive resultante peve']);
      if (!/resultante|ese punto/.test(l.despues(L, 70))) return duda('fuerzas-paralelas', 'decime si esa distancia es hasta la resultante o entre las dos fuerzas', 'ere upe distancia ha’épa resultante peve térã mokõi fuerza apytépe');
      c.dato('d_{1}', L, 'm'); c.paso('d_{2}', 'F_{1} · d_{1} / F_{2}', 'm', { porque: ['Los momentos de las dos respecto de ese punto se compensan.', 'Mokõive momento upe punto-gui ojojoko.'] });
      c.resultado('d_{2}', ['su distancia a la resultante', 'distancia resultante peve'], 'm'); c.prueba('los momentos se compensan', 'momento-kuéra ojojoko', F.si * L.si, c.v['F_{2}'] * c.v['d_{2}']);
    } else return null;
  }
  if (L && !c.tiene('d_{1}')) c.sobraDato(L, 'La distancia no hace falta para la fuerza.', 'Distancia natekotevẽi fuerza-pe g̃uarã.');
  return c.resultados.length ? c : null;
}

export function paralelas(l) {
  const fs = l.de('F'), ls = l.de('L');
  if (!/paralel/.test(l.s) || /resistenc|circuito/.test(l.s) || fs.length !== 2 || ls.length > 1 || l.datos.length !== fs.length + ls.length) return null;
  const opuestas = /sentidos? (?:opuestos?|contrarios?)|opuestas|contrarias|en contra/.test(l.s), mismas = /mismo sentido|misma direccion y sentido|igual sentido/.test(l.s);
  if (opuestas === mismas) return duda('fuerzas-paralelas', 'decime si las dos fuerzas van en el mismo sentido o en sentidos opuestos', 'ere chéve mokõi fuerza ohópa peteĩ gotyo térã ojovái');
  const laR = fs.filter(q => /resultante(?: \w+){0,11} $/.test(l.antes(q, 110)));
  if (laR.length) return laR.length > 1 ? null : conResultante(l, laR[0], fs.find(q => q !== laR[0]), ls[0], mismas);
  const c = new Cuaderno(l, 'fuerzas-paralelas', null);
  c.contadores = true;
  c.dato('F_{1}', fs[0], 'N'); c.dato('F_{2}', fs[1], 'N'); if (ls[0]) c.dato('d', ls[0], 'm');
  const [M, m] = fs[0].si >= fs[1].si ? ['F_{1}', 'F_{2}'] : ['F_{2}', 'F_{1}'];
  if (opuestas && fs[0].si === fs[1].si) return duda('fuerzas-paralelas', 'son iguales y opuestas: es una cupla, no tiene una resultante, solo hace girar', 'ojojogua ha ojovái: ha’e cupla, ndorekói resultante, ombojere año');
  c.paso('R', opuestas ? `${M} − ${m}` : 'F_{1} + F_{2}', 'N');
  // «¿dónde va la resultante?» pide el lugar; «¿resultante y dónde?», las dos cosas.
  const lugar = /\b(?:donde|en que (?:punto|lugar|posicion)|a que distancia|ubicacion|posicion|punto de aplicacion|linea de accion)\b/;
  const cosas = l.pide.flatMap(p => (/^(?:fuerza-neta|fuerza)$/.test(p.que) && lugar.test(p.antes.split(/[.?¿]/).at(-1)) ? ['brazo'] : /^(?:fuerza-neta|fuerza)$/.test(p.que) && lugar.test(p.cola) ? ['fuerza-neta', 'brazo'] : [p.que]));
  for (const que of new Set(cosas)) {
    if (/^(?:fuerza-neta|fuerza)$/.test(que)) c.resultado('R', 'F-neta', 'N');
    else if (/^(?:brazo|distancia|posicion)$/.test(que)) { if (!ls[0]) return falta('fuerzas-paralelas', ['la distancia entre las dos fuerzas', 'distancia mokõi fuerza apytépe']); c.paso('x_{1}', opuestas ? `F_{2} · d / R` : 'F_{2} · d / R', 'm', { porque: ['La resultante se ubica donde los momentos de las dos fuerzas se compensan.', 'Resultante oĩ momento-kuéra ojojokohápe.'] }); c.resultado('x_{1}', opuestas ? ['la distancia a la primera fuerza (por fuera, del lado de la mayor)', 'distancia peteĩha fuerza-gui (okápe, tuichavéva ládope)'] : ['la distancia a la primera fuerza', 'distancia peteĩha fuerza-gui'], 'm'); }
    else return null;
  }
  if (!c.resultados.length) return null;
  if (c.tiene('x_{1}')) { const x = c.v['x_{1}'], x2 = opuestas ? (fs[0].si > fs[1].si ? x + c.v.d : x - c.v.d) : c.v.d - x; c.prueba('los dos momentos se compensan en ese punto', 'mokõive momento ojojoko upe punto-pe', fs[0].si * x, fs[1].si * Math.abs(x2)); }
  else { if (ls[0]) c.sobraDato(ls[0], 'La distancia no cambia el valor de la resultante.', 'Distancia nomoambuéi resultante valor.'); c.prueba('restando una fuerza vuelve la otra', 'ojeipe’ávo peteĩ, osẽ ambue', opuestas ? c.v.R + c.v[m] : c.v.R - fs[0].si, opuestas ? c.v[M] : fs[1].si); }
  return c;
}
