// Fuerzas: peso y masa, segunda ley con varias fuerzas y rozamiento, plano
// inclinado, Atwood, bloques unidos, ascensor. Regla de oro: cada fuerza del
// enunciado tiene que tener un papel (a favor, en contra, rozamiento, peso…);
// si no se sabe para dónde tira, se pregunta.
import { Cuaderno, G, duda, falta, imposible, ver } from './nucleo.js';
import { CONSTANTE, FRENA, FRENA_EN, HASTA_PARAR, REPOSO, REPOSO_FINAL, gravedadDe, hallar, ponerG, velocidades } from './cinematica.js';
import { LISO, PLANETAS } from './leer.js';

const CONTACTO = /\bempuj\w+/;
// La pregunta puede nombrar «la segunda» sin decir que se empuja ahí.
const sinPreguntas = l => l.pide.reduce((t, p) => t.replace(p.frase, ' ').replace(p.cola, ' '), l.s);
const COMO_VA = ['cómo se mueve: su aceleración, o si va a velocidad constante', 'mba’éichapa oho: iaceleración, térã oho velocidad constante-pe'];
const NO_SE_MUEVE = /\bno (?:se mueve|se movio|logra moverl[oa]|puede moverl[oa]|consigue moverl[oa]|l[oa] mueve|se desplaza)\b|\bsin (?:que se mueva|moverl[oa]|lograr moverl[oa])\b|\b(?:sigue|queda|permanece|esta) (?:quiet|inmovil|parad)\w*/;
const SIN_ROZ = LISO;
const CON_ROZ = /rozamiento|friccion|\broce\b|\(aspero\)/;
const PLANO = /plano inclinado|\bplano de G\d|\brampa\b|\bcuesta\b|\bpendiente\b|(?<!\b(?:fuerza|cuerda|soga)\b(?: \w+){0,4} )inclinad[oa]|\btobogan\b|\bbarranca\b|\bladera\b/;
const pide = (l, re) => l.pide.some(p => re.test(p.que));
const mu_ = l => l.datos.filter(q => q.dim === 'coeficiente');
const rozSupuesta = c => c.supone('No nombrás el rozamiento: lo tomé como que no hay.', 'Nderejéi rozamiento: aipyhy ndaiporiha.');

const LUGARES = [{ id: 'tierra', re: /\btierra\b/, g: G, es: 'la Tierra', gn: 'Yvy' }, ...PLANETAS];

/**
 * «Pesa 147 N en la Tierra. ¿Qué masa tiene, y cuánto pesa en Marte?» La masa sale
 * del peso y la gravedad del MISMO lugar; con la del otro da cualquier cosa.
 */
function pesoEnOtroLugar(c, l, q) {
  const frase = l.antes(q, 200).replace(/^.*[.;?¿]/, '');
  // El lugar del peso: el que viene pegado («147 N en la Tierra») o el último que se
  // nombró en la misma frase («una roca que en Marte pesa 37 N»).
  const pegado = LUGARES.find(x => new RegExp(`^ (?:en|sobre) (?:la |el )?(?:planeta |superficie (?:de |del )(?:la )?)?${x.re.source}`).test(l.despues(q, 50)));
  const nombrados = LUGARES.map(x => ({ x, i: frase.search(x.re) })).filter(o => o.i >= 0).sort((a, b) => b.i - a.i);
  const aca = pegado ?? nombrados[0]?.x ?? LUGARES[0];
  if (!pegado && !nombrados.length) c.supone('Tomé que ese peso es en la Tierra.', 'Aipyhy upe peso Yvy-pe guaha.');
  const otros = LUGARES.filter(x => x !== aca && x.re.test(l.s)), alla = otros.length === 1 ? otros[0] : null;
  if (otros.length > 1 && pide(l, /^peso$/)) return duda('newton', 'nombrás varios lugares: preguntame por uno a la vez', 'rehenói heta tenda: eporandu chéve peteĩ teĩ');
  if (pide(l, /^peso$/) && !alla) return null;
  // Una gravedad dada es la del lugar que tiene al lado: «en Marte (g = 3,71 m/s²)».
  const dada = {};
  for (const a of l.de('A')) {
    const antes = l.antes(a, 200), cerca = LUGARES.map(x => ({ x, i: Math.max(...[...antes.matchAll(new RegExp(x.re.source, 'g'))].map(m => m.index), -1) })).filter(o => o.i >= 0).sort((p, r) => r.i - p.i)[0]?.x ?? LUGARES.find(x => new RegExp(`^ (?:en|para|de|del) (?:la |el )?${x.re.source}`).test(l.despues(a, 40))) ?? aca;
    if (dada[cerca.id]) return null;
    dada[cerca.id] = a;
  }
  const poner = (sim, x) => (dada[x.id] ? c.dato(sim, dada[x.id], 'm/s²', { nota: [`en ${x.es}`, `${x.gn}-pe`] }) : c.fija(sim, x.g, 'm/s²', [`en ${x.es}`, `${x.gn}-pe`]));
  poner('g', aca);
  c.paso('m', 'P / g', 'kg', { porque: ['La masa es la misma en todos lados: sale del peso y la gravedad del mismo lugar.', 'Masa peteĩchánte opa hendápe: osẽ peso ha gravedad peteĩ hendápe guágui.'] });
  if (pide(l, /^masa$/)) c.resultado('m', 'm', 'kg');
  if (pide(l, /^peso$/)) {
    poner('g_{2}', alla);
    c.paso('P_{2}', 'm · g_{2}', 'N'); c.resultado('P_{2}', [`el peso en ${alla.es}`, `peso ${alla.gn}-pe`], 'N');
    c.prueba('los pesos van en la misma proporción que las gravedades', 'peso-kuéra ojojoguaite gravedad-kuéra ndive', c.v['P_{2}'] / c.v.P, c.v['g_{2}'] / c.v.g);
  } else if (alla) {
    if (dada[alla.id]) c.sobraDato(dada[alla.id], `La gravedad de ${alla.es} no hace falta: la masa es la misma allá.`, `${alla.gn} gravedad natekotevẽi: masa peteĩchánte upépe.`);
    c.nota('Lo que cambia de un lugar a otro es el peso, no la masa.', 'Oñemoambuéva peteĩ hendágui ambuépe ha’e peso, ndaha’éi masa.');
  }
  c.prueba('la masa por la gravedad da el peso', 'masa × gravedad ome’ẽ peso', c.v.m * c.v.g, q.si);
  return c;
}

/** Peso, masa y normal de un cuerpo quieto. */
export function peso(l) {
  const ms = l.de('M'), fs = l.de('F');
  const gq = gravedadDe(l).q;
  if (!l.pide.length || !l.datos.every(q => 'MF'.includes(q.letra) || q === gq || (fs.length && q.letra === 'A' && l.planeta))) return null;
  // «¿Cuánto pesa un astronauta donde g = 1,62 m/s²?»: falta de quién se habla.
  if (!ms.length && !fs.length && gq && l.datos.length === 1 && !l.contadores.length && l.pide.every(p => p.que === 'peso') && !/densidad|volumen|litro/.test(l.s)) return falta('newton', ['la masa', 'masa']);
  if (ms.length + fs.length !== 1) return null;
  if (/polea|plano|rampa|inclin|empuj|arrastr|ascensor|elevador|palanca|subibaja|\bpalo\b|viga|tabla|presion|piston|embolo|rozamiento|friccion|cuerdas\b|energia|trabajo|potencia|acelera\w*/.test(l.s)) return null;
  if (!l.pide.every(p => /^(?:peso|masa|fuerza-normal|gravedad)$/.test(p.que) || (p.que === 'fuerza' && /gravedad|peso|atrae|tierra|luna|sostener|normal|mesa|suelo/.test(p.frase)) || (p.que === 'tension' && /cuelg|colg|sostien/.test(l.s)))) return null;
  const c = new Cuaderno(l, 'newton', ['masa y peso', 'masa ha peso']);
  if (l.contadores.length) return null;
  if (/\b(?:balanza|bascula)\b/.test(l.s) && !/aparente|\bagua\b|sumergid|flota/.test(l.s)) c.maneja.add('aparente');
  if (fs[0]) {
    if (!/pes[aoe]\w*/.test(l.antes(fs[0], 50) + l.despues(fs[0], 20))) return null;
    c.dato('P', fs[0], 'N');
    if (LUGARES.some(x => x.id !== 'tierra' && x.re.test(l.s)) && l.pide.every(p => /^(?:masa|peso)$/.test(p.que))) return pesoEnOtroLugar(c, l, fs[0]);
    ponerG(c, l);
    if (!pide(l, /^masa$/)) return pide(l, /^(?:fuerza-normal|tension)$/) ? (c.paso('N', 'P + 0', 'N', { formula: 'N = P' }), c.resultado('N', pide(l, /^tension$/) ? 'T' : 'N', 'N'), c.prueba('las fuerzas se equilibran', 'fuerza-kuéra ojojoko', c.v.N, c.v.P), c) : null;
    c.paso('m', 'P / g', 'kg'); c.resultado('m', 'm', 'kg');
    c.prueba('la masa por la gravedad da el peso', 'masa × gravedad ome’ẽ peso', c.v.m * c.v.g, fs[0].si);
    return l.pide.length > 1 ? null : c;
  }
  c.dato('m', ms[0], 'kg');
  if (pide(l, /^gravedad$/)) return null;
  // «la misma masa en la Luna»: la masa no cambia de un lugar a otro.
  if (pide(l, /^masa$/)) { if (!l.planeta && !/lugar|otro planeta/.test(l.s)) return null; c.resultado('m', ['la masa (es la misma en todos lados)', 'masa (peteĩchánte opa hendápe)'], 'kg', c.v.m, { dato: true }); if (!pide(l, /^peso$/)) { const g2 = l.planeta?.g ?? G; c.nota('La masa no cambia de un lugar a otro: lo que cambia es el peso.', 'Masa noñemoambuéi peteĩ hendágui ambuépe: peso mante oñemoambue.'); c.prueba('el peso allá, dividido la gravedad de allá, da la misma masa', 'peso upépe, oñemboja’óramo gravedad upepegua rehe, ome’ẽ masa peteĩcha', ms[0].si * g2 / g2, c.v.m); return c; } }
  ponerG(c, l);
  c.paso('P', 'm · g', 'N');
  for (const p of l.pide) { if (p.que === 'fuerza-normal') { c.paso('N', 'P + 0', 'N', { formula: 'N = P', porque: ['Está apoyado y quieto: la normal iguala al peso.', 'Oĩ kirirĩ: normal ojoja peso rehe.'] }); c.resultado('N', 'N', 'N'); } else if (p.que === 'tension') c.resultado('P', 'T', 'N'); else if (p.que !== 'masa') c.resultado('P', 'P', 'N'); }
  c.prueba('el peso dividido la gravedad devuelve la masa', 'peso ÷ gravedad ome’ẽ jey masa', c.v.P / c.v.g, ms[0].si);
  return c;
}

/** Dos masas colgadas de una polea, o una en la mesa y otra colgada. */
export function poleas(l) {
  const ms = l.de('M'), us = mu_(l);
  const gq = gravedadDe(l).q;
  if (!/polea|atwood/.test(l.s) && !(/cuelg|colg/.test(l.s) && /mesa/.test(l.s) && /cuerda|hilo|soga|unid|atad/.test(l.s))) return null;
  // «sendas masas de 4 kg», «dos pesas iguales de 4 kg»: son dos.
  if (ms.length === 1 && /polea/.test(l.s) && /sendas|iguales|cada un[oa]|misma masa/.test(l.s) && l.datos.every(q => q.letra === 'M' || q === gq) && l.pide.every(p => /^(?:tension|aceleracion)$/.test(p.que)) && l.pide.length && !/mesa/.test(l.s)) {
    const c = new Cuaderno(l, 'newton', ['dos masas iguales en una polea', 'mokõi masa peteĩchagua polea-pe']);
    c.contadores = true; for (const s of ['otro', 'cada', 'hipotesis']) c.maneja.add(s);
    c.dato('m', ms[0], 'kg'); ponerG(c, l);
    for (const p of l.pide) if (p.que === 'tension') { c.paso('T', 'm · g', 'N', { porque: ['Pesan lo mismo: no se aceleran y la cuerda sostiene el peso de una.', 'Ipohyi peteĩcha: ndoaceleraíri ha cuerda ojoko peteĩva peso.'] }); c.resultado('T', 'T', 'N'); } else c.resultado('a', 'a', 'm/s²', 0);
    c.prueba('las dos masas tiran igual de la cuerda', 'mokõive masa ombotyryry peteĩcha cuerda', ms[0].si * c.v.g - (c.v.T ?? ms[0].si * c.v.g) + 1, 1);
    return c;
  }
  if (ms.length !== 2 || !l.datos.every(q => q.letra === 'M' || q === gq || us.includes(q)) || PLANO.test(l.s) || !l.pide.length) return ms.length === 1 && /polea/.test(l.s) && l.datos.length === 1 && /cuelgan|dos (?:masas|cuerpos|bloques|pesas)/.test(l.s) ? falta('newton', ['la otra masa', 'ambue masa']) : null;
  if (!l.pide.every(p => /^(?:aceleracion|tension|fuerza|fuerza-neta)$/.test(p.que))) return null;
  if (l.pide.some(p => p.que === 'fuerza') && !/cuerda|hilo|soga/.test(l.s)) return null;
  if (/movil(?:es)?\b|poleas\b|polea movil/.test(l.s)) return duda('newton', 'con poleas móviles la fuerza se reparte distinto', 'polea omýiva reheve fuerza oñemboja’o iñambuéva');
  const mesa = /\bmesa\b|superficie horizontal|plano horizontal/.test(l.s);
  const c = new Cuaderno(l, 'newton', mesa ? ['un bloque en la mesa y otro colgado', 'peteĩ bloque mesa ári ha ambue osãingóva'] : ['dos masas en una polea', 'mokõi masa polea-pe']);
  c.contadores = true;
  if (mesa) {
    const cuelga = ms.filter(q => /cuelg\w*(?: \w+){0,5}\s*$|colg(?:ad\w+|ante|ando)(?: \w+){0,4}\s*$/.test(l.antes(q, 50)) || /^(?:,? (?:que |esta |se encuentra )?)?(?:\w+ ){0,2}(?:cuelga|colgad|colgando)/.test(l.despues(q, 40)));
    if (cuelga.length !== 1) return duda('newton', 'no distingo cuál está sobre la mesa y cuál cuelga', 'ndaikuaái máva oĩ mesa ári ha máva osãingo');
    const [col] = cuelga, sobre = ms.find(q => q !== col);
    c.dato('m_{1}', sobre, 'kg', { nota: ['sobre la mesa', 'mesa ári'] }); c.dato('m_{2}', col, 'kg', { nota: ['cuelga', 'osãingo'] });
    ponerG(c, l);
    if (us[0]) c.dato('μ', us[0], ''); else if (CON_ROZ.test(l.s) && !SIN_ROZ.test(l.s)) return falta('newton', ['el coeficiente de rozamiento', 'coeficiente de rozamiento']); else if (!SIN_ROZ.test(l.s)) rozSupuesta(c);
    if (us[0]) c.paso('f_{r}', 'μ · m_{1} · g', 'N');
    if (us[0] && col.si * c.v.g <= c.v['f_{r}']) return imposible('newton', 'el peso que cuelga no alcanza a vencer el rozamiento: no se mueven', 'peso osãingóva ndohupytýi rozamiento: noñemomýi');
    c.paso('a', us[0] ? '(m_{2} · g − f_{r}) / (m_{1} + m_{2})' : 'm_{2} · g / (m_{1} + m_{2})', 'm/s²', { porque: ['El peso que cuelga tira de las dos masas juntas.', 'Peso osãingóva ombotyryry mokõive masa.'] });
    if (pide(l, /^(?:tension|fuerza)$/)) c.paso('T', 'm_{2} · (g − a)', 'N');
    const T = c.v['m_{1}'] * c.v.a + (c.v['f_{r}'] ?? 0);
    c.prueba('la cuerda tira igual de los dos bloques', 'cuerda ombotyryry peteĩcha mokõivévape', T, c.v['m_{2}'] * (c.v.g - c.v.a));
  } else {
    c.dato('m_{1}', ms[0], 'kg'); c.dato('m_{2}', ms[1], 'kg'); ponerG(c, l);
    const [M, m] = ms[0].si >= ms[1].si ? ['m_{1}', 'm_{2}'] : ['m_{2}', 'm_{1}'];
    c.paso('a', `(${M} − ${m}) · g / (${M} + ${m})`, 'm/s²', { porque: ['Tira la diferencia de pesos y se mueven las dos masas.', 'Ombotyryry peso-kuéra diferencia ha oñemomýi mokõive masa.'] });
    if (pide(l, /^(?:tension|fuerza)$/)) c.paso('T', `${m} · (g + a)`, 'N');
    if (ms[0].si === ms[1].si) c.nota('Pesan lo mismo: no se acelera.', 'Ipohyi peteĩcha: ndoaceleraíri.'); else c.nota(`Baja la de ${ver(Math.max(ms[0].si, ms[1].si))} kg.`, `Oguejy ${ver(Math.max(ms[0].si, ms[1].si))} kg-va.`);
    c.prueba('la cuerda tira igual de las dos masas', 'cuerda ombotyryry peteĩcha mokõivévape', c.v[M] * (c.v.g - c.v.a), c.v[m] * (c.v.g + c.v.a));
  }
  for (const p of l.pide) if (p.que === 'aceleracion') c.resultado('a', 'a', 'm/s²'); else if (/^(?:tension|fuerza)$/.test(p.que)) c.resultado('T', 'T', 'N'); else return null;
  return c;
}

/** Dos bloques unidos (o en contacto) tirados por una fuerza. */
export function unidos(l) {
  const ms = l.de('M'), fs = l.de('F');
  if (ms.length !== 2 || fs.length !== 1 || !/unid|atad|cuerda|contacto|junt[oa]s|enganch|acoplad|remol|pegad/.test(l.s) || PLANO.test(l.s) || /polea|cuelg/.test(l.s)) return null;
  if (!l.datos.every(q => 'MF'.includes(q.letra))) return CON_ROZ.test(l.s) ? duda('newton', 'con rozamiento en los dos bloques necesito el dato de cada uno', 'rozamiento reheve mokõive bloque-pe aikotevẽ káda dato') : null;
  if (CON_ROZ.test(l.s) && !SIN_ROZ.test(l.s)) return falta('newton', ['el rozamiento de cada bloque', 'káda bloque rozamiento']);
  if (!l.pide.every(p => /^(?:aceleracion|tension|fuerza)$/.test(p.que))) return null;
  const c = new Cuaderno(l, 'newton', ['dos bloques juntos', 'mokõi bloque oñondive']);
  c.contadores = true;
  c.dato('m_{1}', ms[0], 'kg'); c.dato('m_{2}', ms[1], 'kg'); c.dato('F', fs[0], 'N');
  if (!SIN_ROZ.test(l.s)) rozSupuesta(c);
  c.paso('a', 'F / (m_{1} + m_{2})', 'm/s²', { porque: ['Se mueven juntos: la fuerza acelera a las dos masas.', 'Oñemomýi oñondive: fuerza oacelera mokõive masa.'] });
  for (const p of l.pide) {
    if (p.que === 'aceleracion') { c.resultado('a', 'a', 'm/s²'); continue; }
    // ¿De cuál se tira? Hace falta para saber qué masa arrastra la cuerda.
    const deCual = ms.findIndex(q => new RegExp(`(?:tir\\w+|aplic\\w+|empuj\\w+|jal\\w+|sobre|fuerza(?: \\w+){0,4})(?: \\w+){0,4} (?:del?|de la|al|a la|sobre el|sobre la) (?:\\w+ ){0,3}(?:de )?${q.marca}\\b`).test(l.s.slice(l.s.indexOf(fs[0].marca) - 40)));
    const nombre = /(?:tir\w+|aplic\w+|empuj\w+|jal\w+|sobre)(?: \w+){0,5} (?:al?|del?|el|la) (primer[oa]?|segund[oa])/.exec(sinPreguntas(l))?.[1];
    const i = nombre ? (nombre.startsWith('prim') ? 0 : 1) : deCual;
    if (i < 0) return CONTACTO.test(l.s) ? duda('newton', 'necesito saber a cuál de los dos bloques se empuja', 'aikotevẽ aikuaa mokõi bloque-gui mávapepa oñemyaña') : duda('newton', 'para la tensión necesito saber de cuál de los dos bloques se tira', 'tensión-pe g̃uarã aikotevẽ aikuaa máva bloque-gui oñembotyryry');
    c.paso('T', `m_{${i === 0 ? 2 : 1}} · a`, 'N', { porque: CONTACTO.test(l.s) ? ['Esa fuerza es la única que empuja al otro bloque.', 'Upe fuerza añónte omyaña ambue bloque.'] : ['La cuerda solo arrastra al otro bloque.', 'Cuerda ombotyryry ambue bloque año.'] });
    c.resultado('T', /contacto|empuj/.test(l.s) ? ['la fuerza entre los bloques', 'fuerza bloque-kuéra apytépe'] : 'T', 'N');
    c.prueba('al bloque del que se tira también le cierra la cuenta', 'bloque oñembotyryrýva avei ojojoguaite', c.v.F - c.v.T, c.v[`m_{${i + 1}}`] * c.v.a);
  }
  c.prueba('la suma de lo que acelera cada bloque da la fuerza', 'káda bloque mba’e ojejoapýramo ome’ẽ fuerza', c.v['m_{1}'] * c.v.a + c.v['m_{2}'] * c.v.a, fs[0].si);
  return c;
}

/** Plano inclinado con o sin rozamiento. */
export function inclinado(l) {
  const [m, m2] = l.de('M'), gs = l.de('G'), fs = l.de('F'), us = mu_(l), [L, L2] = l.de('L'), [t] = l.de('T'), vs = l.de('V');
  const gq = gravedadDe(l).q;
  if (!PLANO.test(l.s) || gs.length > 1 || m2 || L2 || fs.length > 1 || !l.pide.length) return null;
  if (!l.datos.every(q => 'MGFLTV'.includes(q.letra) || q === gq || us.includes(q))) return null;
  // Sin saber cuánto se inclina no hay cuenta: el largo recorrido no lo dice.
  if (!gs.length) return !vs.length && !fs.length && !l.contadores.length && !/energia|trabajo|potencia|polea|\balt[ao]\b|altura|desnivel|lanz\w+|impuls\w+|salt\w+/.test(l.s) && l.pide.every(p => /^(?:aceleracion|velocidad|velocidad-final|tiempo|fuerza|fuerza-normal|componentes|distancia)$/.test(p.que)) ? falta('newton', ['el ángulo del plano', 'plano ángulo']) : null;
  if (/\b(?:salt|aterriz|despeg)\w+/.test(l.s)) return null;
  if (/energia|trabajo|potencia|polea|velocidad inicial|lanz\w+|impuls\w+|horizontal(?:mente)? (?:de|una fuerza)|fuerza horizontal/.test(l.s)) return /fuerza horizontal/.test(l.s) ? duda('newton', 'la fuerza es horizontal, no paralela al plano: esa cuenta es distinta', 'fuerza ha’e horizontal, ndaha’éi paralela plano-pe: iñambue upe cuenta') : null;
  const ang = gs[0].si;
  if (ang < 0 || ang >= 90) return imposible('newton', `un plano de ${ver(ang)}° no es un plano inclinado`, `${ver(ang)}° ndaha’éi plano inclinado`);
  // Quieto y con el coeficiente estático: el rozamiento no es μ · N (lo resuelve `quietoEnElPlano`).
  if (us.length && /estatico/.test(l.s) && /en reposo|quiet[oa]|en equilibrio|detenid[oa]|no (?:se )?(?:resbala|desliza|cae|mueve)/.test(l.s) && pide(l, /^fuerza-rozamiento$/)) return null;
  const c = new Cuaderno(l, 'newton', ['plano inclinado', 'plano inclinado']);
  if (l.contadores.length) return null;
  const constante = CONSTANTE.test(l.s) || /en equilibrio|quiet[oa]|en reposo|sin (?:que )?(?:caiga|baje|resbale|acelerar)|para que no (?:caiga|baje|resbale|se deslice)|sostener/.test(l.s);
  const sube = /\bsub\w+|hacia arriba|cuesta arriba/.test(l.s), baja = /\bbaj\w+|desliz\w+|resbal\w+|cae\b|desciend\w+|\bsuelt\w+/.test(l.s);
  const pideF = pide(l, /^fuerza$/), necesitaM = pide(l, /^(?:fuerza|fuerza-normal|peso|fuerza-rozamiento|componentes|fuerza-neta)$/) || fs.length;
  if (m) { if (necesitaM) c.dato('m', m, 'kg'); else c.sobraDato(m, 'La masa se simplifica: no cambia la aceleración.', 'Masa osẽ: nomoambuéi aceleración.'); } else if (necesitaM) return falta('newton', ['la masa', 'masa']);
  c.dato('θ', gs[0], '°'); ponerG(c, l);
  if (us[0]) c.dato('μ', us[0], '');
  const fRoz = fs[0] && /(?:rozamiento|friccion|roce)(?: \w+){0,5}\s*$/.test(l.antes(fs[0])) ? fs[0] : null, fAp = fs[0] && !fRoz ? fs[0] : null;
  if (!us[0] && !fRoz) { if (pide(l, /^coeficiente$/)) { if (!constante || !baja) return null; c.paso('μ', 'tan θ', '', { cifras: 3, porque: ['Si baja a velocidad constante, el rozamiento iguala lo que lo hace bajar.', 'Oguejýramo velocidad constante-pe, rozamiento ojoja omboguejývape.'] }); c.resultado('μ', 'mu', ''); c.prueba('con ese rozamiento no se acelera', 'upe rozamiento reheve ndoaceleraíri', Math.sin(ang * Math.PI / 180) - c.v['μ'] * Math.cos(ang * Math.PI / 180) + 1, 1); return l.pide.length > 1 ? null : c; }
    // Quieto sobre el plano: el rozamiento sostiene justo la parte del peso que tira.
    if (constante && !fs.length && l.pide.length === 1 && pide(l, /^fuerza-rozamiento$/)) {
      c.paso('f_{r}', 'm · g · sen θ', 'N', { porque: ['No se mueve: el rozamiento iguala la parte del peso que tira cuesta abajo.', 'Noñemomýi: rozamiento ojoja peso pehẽngue ombotyryrývape.'] }); c.resultado('f_{r}', 'fr', 'N');
      c.prueba('con la otra parte del peso arma el peso entero', 'peso pehẽngue ambue ndive ombyaty peso', Math.hypot(c.v['f_{r}'], m.si * c.v.g * Math.cos(ang * Math.PI / 180)), m.si * c.v.g); return c;
    }
    if (CON_ROZ.test(l.s) && !SIN_ROZ.test(l.s)) return falta('newton', ['el coeficiente de rozamiento', 'coeficiente de rozamiento']); if (!SIN_ROZ.test(l.s)) rozSupuesta(c); }
  const tieneRoz = Boolean(us[0] || fRoz);
  const s = Math.sin(ang * Math.PI / 180), k = Math.cos(ang * Math.PI / 180), mu = us[0]?.si ?? 0, g = c.v.g;
  if (fRoz) c.dato('f_{r}', fRoz, 'N');
  const paralela = () => c.paso('P_{x}', 'm · g · sen θ', 'N', { porque: ['La parte del peso que tira cuesta abajo.', 'Peso pehẽngue ombotyryrýva iguy gotyo.'] });
  const normal = () => c.paso('N', 'm · g · cos θ', 'N', { porque: ['La parte del peso que aprieta contra el plano.', 'Peso pehẽngue ojopýva plano-pe.'] });
  const roz = () => { if (c.tiene('f_{r}')) return; normal(); c.paso('f_{r}', 'μ · N', 'N'); };
  let aCalculada = false;
  const acelerar = () => {
    if (aCalculada) return true;
    aCalculada = true;
    if (constante) return false;
    if (fAp) {
      if (sube === baja && !sube) return false;
      paralela(); if (tieneRoz) roz();
      const neta = fAp.si - c.v['P_{x}'] - (c.v['f_{r}'] ?? 0);
      if (neta < 0) return false;
      c.paso('a', tieneRoz ? '(F − P_{x} − f_{r}) / m' : '(F − P_{x}) / m', 'm/s²', { porque: ['La fuerza tiene que vencer la parte del peso que tira para abajo.', 'Fuerza ohupyty va’erã peso pehẽngue ombotyryrýva iguy gotyo.'] });
      return true;
    }
    if (sube && !baja) return false;
    if (fRoz) { paralela(); if (c.v['P_{x}'] <= c.v['f_{r}']) return null; c.paso('a', '(P_{x} − f_{r}) / m', 'm/s²'); return true; }
    if (us[0] && s <= mu * k) return null;
    c.paso('a', us[0] ? 'g · (sen θ − μ · cos θ)' : 'g · sen θ', 'm/s²', { porque: us[0] ? ['Lo tira el peso y lo frena el rozamiento.', 'Peso ombotyryry ha rozamiento ojoko.'] : ['Solo lo acelera la parte del peso que va a lo largo del plano.', 'Oacelera chupe peso pehẽngue ohóva plano rupi año.'] });
    return true;
  };
  if (fAp) c.dato('F', fAp, 'N');
  // «Un tobogán de 3 m de altura»: esa no es la distancia que recorre.
  const alto = L && (/^ (?:de (?:altura|alto|desnivel)|del suelo|sobre el suelo)/.test(l.despues(L, 30)) || /(?:altura|alto|desnivel)(?: \w+){0,3} $/.test(l.antes(L, 40)));
  if (alto) { c.dato('h', L, 'm'); c.paso('d', 'h / sen θ', 'm', { porque: ['El largo de la rampa: la altura dividida el seno del ángulo.', 'Rampa puku: altura oñemboja’óva ángulo seno-pe.'] }); } else if (L) c.dato('d', L, 'm');
  if (t) c.dato('t', t, 's');
  if (vs.length) return null;
  const quieto = () => imposible('newton', 'el rozamiento alcanza para sostenerlo: se queda quieto (aceleración 0)', 'rozamiento ohupyty ojoko hag̃ua: opyta kirirĩ (aceleración 0)');
  for (const p of l.pide) {
    if (p.que === 'aceleracion') { const r = acelerar(); if (r === null) return quieto(); if (!r) return duda('newton', 'no me queda claro si sube o baja, o si va a velocidad constante', 'nahesakãi ojupi térã oguejýpa, térã oho velocidad constante-pe'); c.resultado('a', 'a', 'm/s²'); }
    else if (p.que === 'fuerza-normal') { normal(); c.resultado('N', 'N', 'N'); }
    else if (p.que === 'fuerza-rozamiento') { if (!tieneRoz) return null; roz(); c.resultado('f_{r}', 'fr', 'N'); }
    else if (p.que === 'peso') { c.paso('P', 'm · g', 'N'); c.resultado('P', 'P', 'N'); }
    else if (p.que === 'componentes') { paralela(); normal(); c.resultado('P_{x}', ['la parte del peso a lo largo del plano', 'peso pehẽngue plano rupi'], 'N'); c.resultado('N', ['la parte del peso contra el plano', 'peso pehẽngue plano-pe'], 'N'); }
    else if (p.que === 'fuerza' && pideF && !fAp) {
      if (!constante) return duda('newton', 'decime si tiene que subir a velocidad constante o con alguna aceleración', 'ere chéve ojupiva’erãpa velocidad constante-pe térã aceleración reheve');
      paralela();
      if (tieneRoz) {
        roz();
        if (!sube) return duda('newton', 'con rozamiento cambia si querés subirlo o solo que no se caiga: decime cuál', 'rozamiento reheve iñambue remboguejýtaramo térã rejokótaramo: ere mávapa');
        c.paso('F', 'P_{x} + f_{r}', 'N', { porque: ['Subiendo, el rozamiento también tira para abajo.', 'Ojupívo, rozamiento avei ombotyryry iguy gotyo.'] });
      } else c.paso('F', 'P_{x} + 0', 'N', { formula: 'F = P_{x}', porque: ['A velocidad constante las fuerzas se equilibran.', 'Velocidad constante-pe fuerza-kuéra ojojoko.'] });
      c.resultado('F', 'F', 'N');
    } else if ((/^velocidad(?:-final)?$/.test(p.que) && (L || t)) || (p.que === 'tiempo' && L) || (p.que === 'distancia' && t)) {
      if (fAp && !REPOSO.test(l.s)) return null;
      const r = acelerar(); if (r === null) return quieto(); if (!r) return null;
      if (!c.tiene('v_{0}')) { if (!REPOSO.test(l.s) && !/suelt|solt|dej\w* (?:caer|resbalar|deslizar)/.test(l.s)) { if (!/\b(?:desliz|resbal|baj|desciend)\w+/.test(l.s)) return falta('newton', ['con qué velocidad empieza (o si parte del reposo)', 'mba’e velocidad-pe oñepyrũ (térã osẽpa reposo-gui)']); c.supone('Tomé que parte del reposo (v_{0} = 0).', 'Aipyhy osẽha reposo-gui (v_{0} = 0).'); } c.fija('v_{0}', 0, 'm/s', ['parte del reposo', 'osẽ reposo-gui']); }
      const sim = p.que === 'tiempo' ? 't' : p.que === 'distancia' ? 'd' : 'v';
      if (c.datos.some(x => x.sim === sim)) return null;
      hallar(c, sim); c.resultado(sim, sim === 'v' ? 'v-final' : sim, sim === 't' ? 's' : sim === 'd' ? 'm' : 'm/s');
    } else return null;
  }
  // Otro camino: las dos partes del peso vuelven a armar el peso; energía.
  c.prueba('las dos partes del peso arman el peso entero', 'peso pehẽngue mokõive ombyaty peso tuichakue', Math.hypot(g * s, g * k), g);
  if (c.tiene('a') && !fAp && !fRoz) c.prueba('por energía da la misma aceleración', 'energía rupi ome’ẽ peteĩcha aceleración', (2 * g * s * 5 - 2 * mu * g * k * 5) / 10, c.v.a);
  if (c.tiene('F') && !fAp) c.prueba('con esa fuerza todo se equilibra', 'upe fuerza reheve opa mba’e ojojoko', c.v.F, m.si * g * s + (c.v['f_{r}'] ?? 0));
  if (c.tiene('a') && fAp) c.prueba('fuerza neta = masa por aceleración', 'fuerza neta = masa × aceleración', fAp.si - m.si * g * s - (c.v['f_{r}'] ?? 0), m.si * c.v.a);
  if (c.tiene('v', 'd', 'a') && c.tiene('v_{0}')) c.prueba('v² = 2 · a · d', 'v² = 2 · a · d', c.v.v ** 2, 2 * c.v.a * c.v.d);
  return c;
}

/** Ascensor, balde con soga, grúa, cohete: fuerza vertical y peso. */
export function ascensor(l) {
  const ms = l.de('M'), fs = l.de('F'), as = l.de('A').filter(q => q !== gravedadDe(l).q);
  const contexto = /ascensor|elevador|montacarga|\bgrua\b|\bbalde\b|\bcohete\b|\bcabina\b|(?:sub\w+|levant\w+|eleva\w*|iza\w*|tir\w+)(?: \w+){0,6} (?:verticalmente|con una (?:cuerda|soga)|con (?:la|una) grua)|verticalmente hacia arriba|cuelga de una (?:cuerda|soga)/.test(l.s);
  if (contexto && !ms.length && as.length === 1 && l.datos.every(q => q.letra === 'A') && !l.contadores.length && l.pide.length && l.pide.every(p => /^(?:fuerza|tension|fuerza-normal)$/.test(p.que))) return falta('newton', ['la masa', 'masa']);
  if (!contexto || ms.length !== 1 || fs.length > 1 || as.length > 1 || !l.pide.length || /hidraul|piston|trabajo|potencia|energia|polea|altura maxima|\bpozo\b.*\bcae\b/.test(l.s)) return null;
  if (!l.datos.every(q => 'MFAV'.includes(q.letra)) || l.contadores.length) return null;
  const cae = /se corta (?:el cable|la cuerda)|caida libre|cae libremente|en caida/.test(l.s), vs = l.de('V');
  const enKilos = p => p.que === 'masa' && /balanza|bascula/.test(l.s);
  if (!l.pide.every(p => enKilos(p) || /^(?:fuerza|tension|fuerza-normal|peso|aceleracion|reacciones|fuerza-neta)$/.test(p.que))) return null;
  const sube = /\bsub\w+|hacia arriba|ascien\w+|levant\w+|eleva\w*\b(?!dor)|despeg\w+|iza\w*/.test(l.s), baja = /\bbaj\w+|hacia abajo|descien\w+/.test(l.s), frena = FRENA.test(l.s);
  const constante = CONSTANTE.test(l.s) || /quiet[oa]|en reposo|detenid[oa]|parad[oa]/.test(l.s);
  const c = new Cuaderno(l, 'newton', ['fuerza vertical y peso', 'fuerza vertical ha peso']);
  if (vs.length && !(constante && !as.length)) return null;
  for (const q of vs) c.sobraDato(q, 'A velocidad constante no importa cuál es: no hay aceleración.', 'Velocidad constante-pe nimportái mboýpa: ndaipóri aceleración.');
  if (cae && !as.length && !fs.length && l.pide.length === 1 && pide(l, /^(?:fuerza|peso|fuerza-normal|tension)$/)) {
    for (const s of ['choque', 'rozamiento', 'aparente']) c.maneja.add(s);
    c.dato('m', ms[0], 'kg'); ponerG(c, l); c.v.a = c.v.g;
    c.paso('N', 'm · (g − a)', 'N', { porque: ['Cae con la misma aceleración que la gravedad: el piso no lo sostiene.', 'Ho’a gravedad aceleración-pe: piso ndojokói chupe.'] });
    c.resultado('N', ['lo que marca la balanza', 'balanza he’íva'], 'N'); c.prueba('fuerza neta = peso', 'fuerza neta = peso', ms[0].si * c.v.g - c.v.N, ms[0].si * c.v.a);
    return c;
  }
  c.dato('m', ms[0], 'kg'); ponerG(c, l);
  const nombre = pide(l, /^tension$/) || /cuerda|soga|cable/.test(l.s) ? 'T' : /ascensor|elevador|balanza|suelo/.test(l.s) ? 'N' : 'F';
  if (fs[0]) {
    if (!pide(l, /^aceleracion$/) || l.pide.length > 1 || as[0]) return null;
    c.dato('F', fs[0], 'N'); c.paso('P', 'm · g', 'N');
    c.paso('a', '(F − P) / m', 'm/s²', { porque: ['Para arriba tira la fuerza; para abajo, el peso.', 'Yvate gotyo ombotyryry fuerza; iguy gotyo, peso.'] });
    c.resultado('a', 'a', 'm/s²'); if (c.v.a < 0) c.nota('Da negativa: la fuerza no alcanza para acelerarlo hacia arriba.', 'Osẽ negativa: fuerza ndohupytýi oacelera hag̃ua yvate gotyo.');
    c.prueba('fuerza neta = masa por aceleración', 'fuerza neta = masa × aceleración', fs[0].si - ms[0].si * c.v.g, ms[0].si * c.v.a);
    return c;
  }
  if (pide(l, /^aceleracion$/)) return falta('newton', ['la fuerza que tira hacia arriba', 'fuerza ombotyryrýva yvate gotyo']);
  if (as[0]) {
    if (sube === baja) return duda('newton', 'decime si acelera hacia arriba o hacia abajo', 'ere chéve oacelerápa yvate térã iguy gotyo');
    // Subir frenando y bajar acelerando aprietan menos; al revés, más.
    const mas = (sube && !frena) || (baja && frena);
    c.dato('a', as[0], 'm/s²', { nota: mas ? ['acelera hacia arriba', 'oacelera yvate gotyo'] : ['acelera hacia abajo', 'oacelera iguy gotyo'] });
    c.paso(nombre, mas ? 'm · (g + a)' : 'm · (g − a)', 'N', { porque: mas ? ['Además de sostener el peso, tiene que acelerarlo hacia arriba.', 'Ojoko peso ha avei oacelera va’erã yvate gotyo.'] : ['Parte del peso se usa para acelerar hacia abajo.', 'Peso pehẽngue ojeipuru oacelera hag̃ua iguy gotyo.'] });
    c.prueba('fuerza neta = masa por aceleración', 'fuerza neta = masa × aceleración', Math.abs(c.v[nombre] - ms[0].si * c.v.g), ms[0].si * as[0].si);
  } else {
    if (!constante && !/sostener|sostiene|colg|cuelg/.test(l.s)) return falta('newton', ['la aceleración, o si va a velocidad constante', 'aceleración, térã oho velocidad constante-pe']);
    c.paso(nombre, 'm · g', 'N', { porque: ['Sin aceleración, la fuerza iguala al peso.', 'Aceleración’ỹre, fuerza ojoja peso rehe.'] });
    c.prueba('las fuerzas se equilibran', 'fuerza-kuéra ojojoko', c.v[nombre] / c.v.g, ms[0].si);
  }
  for (const p of l.pide) if (enKilos(p)) { c.paso('m_{b}', `${nombre} / g`, 'kg', { porque: ['La balanza mide esa fuerza y la muestra en kg: la divide por g.', 'Balanza omedi upe fuerza ha ohechauka kg-pe: omboja’o g rehe.'] }); c.resultado('m_{b}', ['lo que marca la balanza en kg', 'balanza he’íva kg-pe'], 'kg'); } else if (p.que === 'peso' && !/aparente|balanza|marca/.test(p.frase)) { c.paso('P', 'm · g', 'N'); c.resultado('P', 'P', 'N'); } else c.resultado(nombre, nombre === 'T' ? 'T' : nombre === 'N' ? ['la fuerza que hace el piso (lo que marca la balanza)', 'fuerza ojapóva piso (balanza he’íva)'] : 'F', 'N');
  return c;
}

/* ---------- Segunda ley en horizontal ---------- */

function papel(l, q) {
  // «F1 en sentido contrario, F2…» habla de F1; «…F1 y el otro, en sentido contrario, con F2» habla de F2.
  const corte = /,| y | e |;| mientras | pero | contra /;
  const previa = l.antes(q, 90).replace(/^.*[.?;]/, ''), k = previa.search(/F\d+(?!.*F\d)/);
  const a = (k < 0 ? previa : previa.slice(k).replace(/^F\d+/, '').replace(new RegExp(`^(?:(?!${corte.source}).)*`), '')).replace(/,|\((?:aspero|liso|resiste)\)/g, ' ').replace(/ {2,}/g, ' ');
  const sigue = l.despues(q, 75).replace(/[.?;].*$/, ''), d = /F\d/.test(sigue) ? sigue.split(corte)[0] : sigue.replace(/,.*$/, '');
  // «con rozamiento se le aplica una fuerza de 50 N»: los 50 N son del que empuja.
  const trasRoce = /(?:rozamiento|friccion|roce)((?: \w+){0,6})\s*$/.exec(a);
  if (trasRoce && !/\b(?:aplic\w+|empuj\w+|tir\w+|jal\w+|arrastr\w+|estir\w+|recib\w+|con)\b/.test(trasRoce[1]) || /^ (?:de |por (?:el )?|debido al? )(?:fuerza de )?(?:rozamiento|friccion|roce)/.test(d)) return 'roz';
  if (/(?:pesa|peso)(?:(?! (?:y|le|se|lo|la)\b) \w+){0,3}\s*$/.test(a) || /^ de peso/.test(d)) return 'peso';
  if (/(?:neta|resultante)(?:(?! (?:si|cuando|sabiendo|y|con|donde|entre|una|otra)\b) \w+){0,8}\s*$/.test(a) || /^ (?:de fuerza )?(?:neta|netos|resultante)/.test(d)) return 'neta';
  if (/(?:frenado|frenos?|frena con(?: \w+){0,4}|resistencia|oposicion|opon\w+)(?: \w+){0,4}\s*$/.test(a) || /^ (?:de (?:resistencia|oposicion|frenado)\b|que (?:lo|la) frenan?\b)/.test(d)) return 'contra';
  if (/(?:en contra|sentido (?:contrario|opuesto)|direccion (?:contraria|opuesta)|opuesta|contraria|se opone\w*|hacia atras|para el otro lado)(?: \w+){0,6}\s*$/.test(a) || /^(?: \w+){0,4} (?:en contra|en (?:el )?(?:sentido|direccion) (?:contrari|opuest)\w+|opuesta|contraria|hacia atras|para el otro lado|que se opone)/.test(d)) return 'contra';
  const lado = /^(?: \w+){0,3} (?:hacia|a|para) (?:la |el )?(izquierda|derecha|este|oeste|norte|sur)/.exec(d)?.[1] ?? /(?:hacia|a|para) (?:la |el )?(izquierda|derecha|este|oeste|norte|sur)(?: \w+){0,5}\s*$/.exec(a)?.[1];
  return lado ? `lado:${lado}` : 'favor';
}
const OTRO_TIRA = /\b(?:el|la|los|las) otr[oa]s?(?: \w+){0,4} (?:tir\w+|empuj\w+|jal\w+|hace\w*|ejerc\w+)(?! con F)|\botra fuerza\b(?!(?: \w+){0,6} F)/;
const OPUESTO = { izquierda: 'derecha', derecha: 'izquierda', este: 'oeste', oeste: 'este', norte: 'sur', sur: 'norte' };

const YA_SE_MUEVE = /\bya (?:se )?(?:mueve|desliza|va|venia|movia)\b|\b(?:se (?:mueve|desliza|desplaza|movia)|va|viene|avanza|lleva|iba|venia)(?: \w+){0,3} V\d|\ben movimiento\b/;

export function segundaLey(l) {
  const ms = l.de('M'), fs = l.de('F'), as = l.de('A').filter(q => q !== gravedadDe(l).q), us = mu_(l), gs = l.de('G'), vs = l.de('V'), ts = l.de('T'), ls = l.de('L');
  if (PLANO.test(l.s) || !l.pide.length || !(fs.length || pide(l, /^(?:fuerza|fuerza-neta|fuerza-rozamiento|coeficiente|fuerza-normal|masa)$/) || CON_ROZ.test(l.s))) return null;
  if (/polea|cuelg|colgad|ascensor|elevador|\bgrua\b|cohete|palanca|subibaja|\bmomento\b(?! (?:en|de) )|torque|\bllave\b|tuerca|tornillo|\bperno\b|bisagra|picaporte|presion|piston|embolo|hidraul|resorte|centripet|\bcurva\b|circular|\btrabajo\b|energia|potencia|\bviga\b|\bpalo\b|apoyos?\b|extremos?\b|impulso|cantidad de movimiento|\bagua\b.*flot|carga electrica|verticalmente|hacia arriba con(?! la horizontal)|levant\w+|sostener/.test(l.s)) return null;
  const gq = gravedadDe(l).q;
  if (!l.datos.every(q => 'MFAGVTL'.includes(q.letra) || us.includes(q))) return null;
  if (ms.length > 1) return duda('newton', 'hay más de una masa: decime cómo están unidas o preguntame por una sola', 'oĩ hetave masa: ere mba’éichapa ojoaju térã eporandu peteĩ rehe');
  if (as.length > 1 || us.length > 1 || gs.length > 1 || ts.length > 1 || ls.length > 1 || vs.length > 2) return duda('newton', 'hay varios datos de la misma clase y no estoy seguro de cuál va en cada parte', 'oĩ heta dato peteĩchagua ha ndaikuaaporãi mava oho káda hendápe');
  const c = new Cuaderno(l, 'newton', null);
  // «un mueble de 1,80 m de alto»: su tamaño no cambia la cuenta.
  if (ls[0] && /^ de (?:alto|ancho|largo|altura)/.test(l.despues(ls[0])) && !vs.length && !ts.length && !pide(l, /^(?:velocidad|velocidad-final|tiempo|distancia)$/)) { c.sobraDato(ls[0], 'El tamaño del cuerpo no cambia nada en este problema.', 'Cuerpo tuichakue nomoambuéi mba’eve ko problema-pe.'); ls.length = 0; }
  const [m] = ms, [a] = as, [u] = us, [ang] = gs;
  const constante = CONSTANTE.test(l.s) || /en equilibrio|no (?:se )?acelera/.test(l.s);
  if (l.relacion) return null;

  // Papel de cada fuerza.
  const papeles = fs.map(q => ({ q, papel: papel(l, q) }));
  let favor = papeles.filter(x => x.papel === 'favor'), contra = papeles.filter(x => x.papel === 'contra');
  const roz = papeles.filter(x => x.papel === 'roz'), neta = papeles.filter(x => x.papel === 'neta'), pesos = papeles.filter(x => x.papel === 'peso'), lados = papeles.filter(x => x.papel.startsWith('lado:'));
  if (roz.length > 1 || neta.length > 1 || pesos.length > 1) return null;
  if (lados.length) {
    const eje = lados[0].papel.slice(5);
    if (lados.some(x => ![eje, OPUESTO[eje]].includes(x.papel.slice(5)))) return duda('newton', 'las fuerzas no van en la misma línea: hay que sumarlas como vectores', 'fuerza-kuéra ndohói peteĩ línea-pe: ojejoapy va’erã vector-icha');
    // «10 N y 20 N a la derecha y 5 N a la izquierda»: la que está antes de la «y» va con la que sigue.
    for (const x of [...favor]) { const sig = papeles[papeles.indexOf(x) + 1]; if (sig?.papel.startsWith('lado:') && /^(?:,| y| e|, y)\s*(?:otra (?:de )?|una (?:de )?|de )?$/.test(l.s.slice(l.s.indexOf(x.q.marca) + x.q.marca.length, l.s.indexOf(sig.q.marca)))) { x.papel = sig.papel; lados.push(x); favor = favor.filter(y => y !== x); } }
    if (favor.length) return duda('newton', 'hay una fuerza que no sé para qué lado va', 'oĩ peteĩ fuerza ndaikuaáiva moõ gotyo oho');
    favor = lados.filter(x => x.papel.slice(5) === eje); contra = [...contra, ...lados.filter(x => x.papel.slice(5) === OPUESTO[eje])];
  }
  const perpendiculares = /perpendicular|angulo recto|en angulo de 90/.test(l.s) || (ang && ang.si === 90 && fs.length === 2);
  // «Dos fuerzas opuestas de 20 N y 8 N»: la más grande marca para dónde va.
  if (favor.length === 2 && !contra.length && !ang && /\b(?:sentidos?|direcciones) (?:opuest|contrari)[oa]s\b|\bfuerzas? (?:\w+ ){0,2}(?:opuest|contrari)as\b|\bopuestas?\b/.test(l.s)) {
    favor.sort((x, y) => y.q.si - x.q.si); contra = [favor.pop()];
    c.supone('Tomé como positivo el lado de la fuerza más grande.', 'Aipyhy positivo-ramo fuerza tuichavéva lado.');
  }
  // La resultante ya está y falta una de las dos perpendiculares.
  if (perpendiculares && neta.length === 1 && favor.length === 1 && !contra.length && !roz.length && !m && l.pide.length === 1 && pide(l, /^fuerza(?:-neta)?$/)) {
    c.contadores = true; if (ang) c.usar(ang);
    c.dato('F_{n}', neta[0].q, 'N', { nota: ['la resultante', 'resultante'] }); c.dato('F_{1}', favor[0].q, 'N');
    if (neta[0].q.si < favor[0].q.si) return imposible('newton', 'la resultante de dos fuerzas perpendiculares no puede ser más chica que una de ellas', 'mokõi fuerza perpendicular resultante ndaikatúi michĩve peteĩvagui');
    c.paso('F_{2}', '√(F_{n}² − F_{1}²)', 'N', { porque: ['Son perpendiculares: Pitágoras, despejando el cateto.', 'Ha’e kuéra perpendicular: Pitágoras, ojejuhu hag̃ua cateto.'] }); c.resultado('F_{2}', ['la otra fuerza', 'ambue fuerza'], 'N');
    c.prueba('las dos partes vuelven a dar la resultante', 'mokõive pehẽngue ome’ẽ jey resultante', Math.hypot(favor[0].q.si, c.v['F_{2}']), neta[0].q.si);
    return c;
  }
  // Dos fuerzas que forman un ángulo cualquiera.
  if (favor.length === 2 && ang && ang.si !== 90 && !contra.length && !roz.length && !m && !u && l.pide.length === 1 && pide(l, /^fuerza(?:-neta)?$/) && /entre (?:si|ellas|ambas|las dos)|forman?\b|angulo/.test(l.s)) {
    c.contadores = true;
    c.dato('F_{1}', favor[0].q, 'N'); c.dato('F_{2}', favor[1].q, 'N'); c.dato('θ', ang, '°', { nota: ['entre las dos', 'mokõive apytépe'] });
    c.paso('F_{n}', '√(F_{1}² + F_{2}² + 2 · F_{1} · F_{2} · cos θ)', 'N', { porque: ['Se suman como vectores: cuenta el ángulo que hay entre las dos.', 'Ojejoapy vector-icha: ojepapa ángulo oĩva mokõive apytépe.'] }); c.resultado('F_{n}', 'F-neta', 'N');
    const r = ang.si * Math.PI / 180; c.prueba('sumando las partes horizontales y las verticales', 'ojejoapývo pehẽngue horizontal ha vertical', Math.hypot(favor[0].q.si + favor[1].q.si * Math.cos(r), favor[1].q.si * Math.sin(r)), c.v['F_{n}']);
    return c;
  }
  if (favor.length === 2 && perpendiculares && !contra.length && !roz.length) {
    c.contadores = true;
    if (ang) c.usar(ang);
    c.dato('F_{1}', favor[0].q, 'N'); c.dato('F_{2}', favor[1].q, 'N');
    c.paso('F_{n}', '√(F_{1}² + F_{2}²)', 'N', { porque: ['Son perpendiculares: se suman con Pitágoras.', 'Ha’e kuéra perpendicular: ojejoapy Pitágoras rupi.'] });
    c.prueba('las dos partes vuelven a dar la resultante', 'mokõive pehẽngue ome’ẽ jey resultante', Math.hypot(favor[0].q.si, favor[1].q.si), c.v['F_{n}']);
    if (m) c.dato('m', m, 'kg');
    for (const p of l.pide) { if (/^fuerza(?:-neta)?$/.test(p.que)) c.resultado('F_{n}', 'F-neta', 'N'); else if (p.que === 'aceleracion' && m) { c.paso('a', 'F_{n} / m', 'm/s²'); c.resultado('a', 'a', 'm/s²'); c.prueba('fuerza neta = masa por aceleración', 'fuerza neta = masa × aceleración', m.si * c.v.a, c.v['F_{n}']); } else return null; }
    return a || vs.length || ts.length || ls.length ? null : c;
  }
  if (favor.length > 1 && !lados.length) {
    const juntas = /mismo sentido|misma direccion|mismo lado|\bjuntos\b|\bambos\b|entre los dos|entre las dos|ayuda\w*|a favor|en el sentido del movimiento|(?:hacia|para) adelante/.test(l.s) && !contra.length;
    if (!juntas) return duda('newton', 'no me decís si las fuerzas van para el mismo lado o en contra', 'nderejéi fuerza-kuéra ohópa peteĩ gotyo térã ojovái');
  }
  // «Un equipo tira con 1200 N y el otro tira para el lado contrario»: hay otra fuerza sin su valor.
  if (favor.length + contra.length + lados.length === 1 && !neta.length && pide(l, /^(?:fuerza|fuerza-neta|aceleracion)$/) && OTRO_TIRA.test(l.s)) return falta('newton', ['la fuerza del otro', 'ambue fuerza']);
  if (ang && favor.length !== 1) return null;
  c.contadores = favor.length + contra.length > 1;
  if (l.contadores.length && !c.contadores) return null;

  if (m) c.dato('m', m, 'kg');
  favor.forEach((x, i) => c.dato(favor.length + contra.length > 1 ? `F_{${i + 1}}` : 'F', x.q, 'N'));
  contra.forEach((x, i) => c.dato(favor.length + contra.length > 1 ? `F_{${favor.length + i + 1}}` : 'F', x.q, 'N', { nota: ['en contra', 'rovái'] }));
  if (neta[0]) c.dato('F_{n}', neta[0].q, 'N');
  if (roz[0]) c.dato('f_{r}', roz[0].q, 'N', { nota: ['en contra', 'rovái'] });
  if (u) c.dato('μ', u, '');
  if (pesos[0]) { c.dato('P', pesos[0].q, 'N'); if (m) return null; ponerG(c, l); c.paso('m', 'P / g', 'kg', { porque: ['El peso está en newtons: primero sale la masa.', 'Peso oĩ newton-pe: raẽ ojejuhu masa.'] }); }
  if (ang) c.dato('θ', ang, '°');
  // «Contra una resistencia del aire de 20 N»: esa fuerza ya está contada.
  if (contra.length && /\b(?:resistencia|roce|rozamiento|friccion|fuerza) (?:del|con el) (?:aire|viento)\b/.test(l.s)) c.maneja.add('aire');
  if (gq && !c.tiene('g')) ponerG(c, l);
  const hayRoz = Boolean(roz[0] || u), pideRoz = pide(l, /^(?:fuerza-rozamiento|coeficiente)$/);
  if (/\(resiste\)/.test(l.s) && !contra.length && !roz.length && !neta[0]) return falta('newton', ['la fuerza con que se resiste', 'fuerza orresisti haguã']);
  if (!hayRoz && !pideRoz && CON_ROZ.test(l.s) && !SIN_ROZ.test(l.s) && !neta[0] && !(contra.length && !/rozamiento|friccion|\broce\b/.test(l.s)) && l.pide.some(p => !/^(?:fuerza-normal|peso)$/.test(p.que))) return falta('newton', ['el rozamiento (la fuerza o el coeficiente)', 'rozamiento (fuerza térã coeficiente)']);
  if (a) c.dato('a', a, 'm/s²', { signo: FRENA.test(l.s) && a.si > 0 && !/acelera\w* (?:de|a)/.test(l.s) ? -1 : 1 });

  // Cinemática que acompaña («en 5 s pasa de 0 a 20 m/s»).
  const cinematica = vs.length || ts.length || ls.length || pide(l, /^(?:velocidad|velocidad-final|velocidad-inicial|tiempo|distancia)$/);
  if (cinematica) {
    const rol = velocidades(l, vs), quieto = (HASTA_PARAR.test(l.s) || REPOSO_FINAL.test(l.s) || FRENA_EN.test(l.s)) && FRENA.test(l.s);
    // «Llega a 15 m/s y la detiene»: esa es la velocidad que traía.
    if (rol && quieto && vs.length === 1 && rol.final && !rol.inicial) { rol.inicial = rol.final; rol.final = null; }
    if (!rol) return duda('newton', 'no distingo cuál es la velocidad inicial y cuál la final', 'ndaikuaái máva velocidad inicial ha máva final');
    if (constante && vs.length) { c.usar(...vs); if (ts.length || ls.length) return null; }
    else {
      const reposo = REPOSO.test(l.s.replace(REPOSO_FINAL, ' ')), para = quieto;
      if (rol.inicial && reposo) c.dato('v', rol.inicial, 'm/s'); else if (rol.inicial) c.dato('v_{0}', rol.inicial, 'm/s');
      if (rol.final) c.dato('v', rol.final, 'm/s');
      if (!c.tiene('v_{0}')) { if (reposo) c.fija('v_{0}', 0, 'm/s', ['parte del reposo', 'osẽ reposo-gui']); else if (!pide(l, /^velocidad-inicial$/)) return falta('newton', ['con qué velocidad empieza (o si parte del reposo)', 'mba’e velocidad-pe oñepyrũ (térã osẽpa reposo-gui)']); }
      if (para && !c.tiene('v')) c.fija('v', 0, 'm/s', ['se detiene', 'opyta']);
      if (ts[0]) c.dato('t', ts[0], 's'); if (ls[0]) c.dato('d', ls[0], 'm');
    }
  }
  const porCinematica = () => !c.tiene('a') && ['v_{0}', 'v', 't', 'd'].filter(x => c.tiene(x)).length >= 3 && !constante;

  // Fuerzas que se pueden calcular ya.
  const gPone = () => { if (!c.tiene('g')) ponerG(c, l); };
  const normal = () => {
    if (c.tiene('N')) return true;
    if (!c.tiene('m')) return false;
    gPone();
    if (ang && /hacia abajo|por debajo/.test(l.s) && c.tiene('F')) c.paso('N', 'm · g + F · sen θ', 'N', { porque: ['Al empujar en diagonal hacia abajo, la caja aprieta más el piso.', 'Oñemuañávo diagonal iguy gotyo, caja ojopyve piso.'] }), c.maneja.add('bajo-horizontal');
    else if (ang) { if (!/\btir\w+|cuerda|soga|jal\w+|arrastr\w+/.test(l.s) || /empuj\w+/.test(l.s) || !c.tiene('F')) return false; c.paso('N', 'm · g − F · sen θ', 'N', { porque: ['Al tirar hacia arriba en diagonal, la caja aprieta menos el piso.', 'Oñembotyryrývo diagonal yvate gotyo, caja ojopy’i piso.'] }); } else c.paso('N', 'm · g', 'N');
    return true;
  };
  const rozar = () => { if (c.tiene('f_{r}')) return true; if (!u || !normal()) return false; c.paso('f_{r}', 'μ · N', 'N'); return true; };
  const simF = favor.map((_, i) => (favor.length + contra.length > 1 ? `F_{${i + 1}}` : 'F')), simC = contra.map((_, i) => (favor.length + contra.length > 1 ? `F_{${favor.length + i + 1}}` : 'F'));
  // Sin saber cómo va, «a = F / m» ya da por hecho que no hay rozamiento: de ahí no puede salir el rozamiento.
  const seSabeComoVa = () => constante || !!a || c.tiene('a') || (c.tiene('m') && ['v_{0}', 'v', 't', 'd'].filter(x => c.tiene(x)).length >= 3);
  const netear = () => {
    if (c.tiene('F_{n}')) return true;
    if (!favor.length && !contra.length) return false;
    if (hayRoz && !rozar()) return false;
    const terminos = [...simF.map(s => (ang ? `${s} · cos θ` : s))];
    let suma = terminos.join(' + ');
    for (const s of simC) suma = suma ? `${suma} − ${s}` : `0 − ${s}`;
    if (hayRoz) suma = suma ? `${suma} − f_{r}` : '0 − f_{r}';
    if (suma === 'F' ) { c.v['F_{n}'] = c.v.F; return true; }
    c.paso('F_{n}', suma, 'N', { porque: ang ? ['Solo empuja para adelante la parte horizontal de la fuerza.', 'Oñemuaña tenonde gotyo fuerza pehẽngue horizontal año.'] : ['Las que van a favor suman; las que van en contra restan.', 'Oho oñondivéva ojejoapy; oho rováiva ojeipe’a.'] });
    return true;
  };
  const solaF = c.tiene('F') && favor.length === 1 && !contra.length && !hayRoz && !ang;
  const acelerar = () => {
    if (c.tiene('a')) return true;
    if (constante) { c.fija('a', 0, 'm/s²', ['velocidad constante', 'velocidad constante']); return true; }
    if (porCinematica()) { hallar(c, 'a'); return !c.mal; }
    if (!c.tiene('m') || !netear()) return false;
    if (c.v['F_{n}'] < -1e-9 && hayRoz && !contra.length && YA_SE_MUEVE.test(l.s)) { c.paso('a', 'F_{n} / m', 'm/s²'); c.nota('El signo menos quiere decir que va frenando: el rozamiento le gana a la fuerza.', 'Signo menos he’ise ofrenaha ohóvo: rozamiento ohasa fuerza-pe.'); return true; }
    if (c.v['F_{n}'] < -1e-9 && !contra.some(x => FRENA.test(l.s)) && !FRENA.test(l.s)) return hayRoz && !contra.length ? null : (c.paso('a', 'F_{n} / m', 'm/s²'), c.nota('El signo menos quiere decir que acelera hacia el otro lado.', 'Signo menos he’ise oaceleraha ambue gotyo.'), true);
    c.paso('a', solaF ? 'F / m' : 'F_{n} / m', 'm/s²'); return true;
  };
  for (const p of l.pide) {
    if (p.que === 'aceleracion') {
      if (a) return null;
      const r = acelerar();
      if (r === null) return imposible('newton', `la fuerza no alcanza a vencer el rozamiento (${ver(c.v['f_{r}'])} N): no se mueve, la aceleración es 0`, `fuerza ndohupytýi rozamiento (${ver(c.v['f_{r}'])} N): noñemomýi, aceleración ha’e 0`);
      if (!r) return falta('newton', ...(!c.tiene('m') ? [['la masa', 'masa']] : [['la fuerza', 'fuerza']]));
      if (!SIN_ROZ.test(l.s) && !hayRoz && !neta.length && !porCinematica() && c.tiene('F') && /arrastr|\bcaja\b|\bcajon\b|\bmueble\b/.test(l.s) && !c.supuestos.length) rozSupuesta(c);
      c.resultado('a', 'a', 'm/s²');
    } else if (p.que === 'fuerza-neta' || (p.que === 'fuerza' && /neta|resultante|total/.test(p.cola))) {
      if (!netear()) { if (!acelerar() || !c.tiene('m')) return falta('newton', ['la masa y la aceleración', 'masa ha aceleración']); c.paso('F_{n}', 'm · a', 'N'); }
      c.resultado('F_{n}', 'F-neta', 'N');
    } else if (p.que === 'fuerza') {
      if (favor.length || contra.length || neta.length) return duda('newton', 'ya me das una fuerza: decime cuál es la que buscás', 'reme’ẽma peteĩ fuerza: ere chéve mávapa reheka');
      if (!acelerar()) return falta('newton', ...[!c.tiene('m') && ['la masa', 'masa'], !c.tiene('a') && (c.tiene('v_{0}', 'v') ? ['el tiempo o la distancia', 'tiempo térã distancia'] : ['la aceleración', 'aceleración'])].filter(Boolean));
      if (hayRoz && !rozar()) return falta('newton', ['la masa', 'masa']);
      if (constante) { if (!hayRoz) return SIN_ROZ.test(l.s) ? duda('newton', 'sin rozamiento y a velocidad constante no hace falta ninguna fuerza', 'rozamiento’ỹre ha velocidad constante-pe natekotevẽi fuerza') : falta('newton', ['el rozamiento', 'rozamiento']); c.paso('F', 'f_{r} + 0', 'N', { formula: 'F = f_{r}', porque: ['A velocidad constante la fuerza iguala al rozamiento.', 'Velocidad constante-pe fuerza ojoja rozamiento rehe.'] }); }
      else if (!c.tiene('m')) return falta('newton', ['la masa', 'masa']);
      else c.paso('F', hayRoz ? 'm · a + f_{r}' : 'm · a', 'N', hayRoz ? { porque: ['Tiene que vencer el rozamiento y además acelerar.', 'Ohupyty va’erã rozamiento ha avei oacelera.'] } : {});
      if (c.v.F < 0) c.nota('El signo menos quiere decir que va en contra del movimiento.', 'Signo menos he’ise ohoha movimiento rovái.');
      if (!hayRoz && !constante && /arrastr|\bcaja\b|\bcajon\b|empuj/.test(l.s) && !SIN_ROZ.test(l.s)) rozSupuesta(c);
      c.resultado('F', 'F', 'N');
    } else if (p.que === 'masa') {
      if (m) return null;
      if (!c.tiene('a') && !porCinematica()) return falta('newton', ['la aceleración', 'aceleración']);
      acelerar(); if (u || !netear()) return falta('newton', ['la fuerza', 'fuerza']);
      if (Math.abs(c.v.a) < 1e-12) return null;
      c.paso('m', solaF ? 'F / a' : 'F_{n} / a', 'kg'); c.resultado('m', 'm', 'kg'); if (c.v.m <= 0) return null;
    } else if (p.que === 'fuerza-rozamiento') {
      if (!hayRoz && !seSabeComoVa()) {
        if (!NO_SE_MUEVE.test(l.s) || favor.length !== 1 || contra.length || ang || l.pide.length > 1) return falta('newton', COMO_VA);
        // Si no se mueve, el rozamiento estático iguala justo a la fuerza que se hace.
        c.maneja.add('negado'); c.paso('f_{r}', 'F − 0', 'N', { formula: 'f_{r} = F', porque: ['No se mueve: el rozamiento iguala justo a la fuerza que hacés, ni más ni menos.', 'Noñemongu’éi: rozamiento ojoja porã fuerza rejapóva rehe.'] });
        if (m) c.sobraDato(m, 'La masa no hace falta: si está quieto, alcanza con que las dos fuerzas se igualen.', 'Masa natekotevẽi: opytáramo, mokõi fuerza ojoja añónte.');
        c.resultado('f_{r}', 'fr', 'N'); c.prueba('las dos fuerzas se anulan: por eso no se mueve', 'mokõive fuerza oñemboje’oga: upévare noñemongu’éi', c.v.F - c.v['f_{r}'], 0); return c;
      }
      if (!hayRoz) { if (!acelerar() || favor.length !== 1 || contra.length || ang) return null; if (!constante && !c.tiene('m')) return falta('newton', ['la masa', 'masa']); c.paso('f_{r}', constante ? 'F − 0' : 'F − m · a', 'N', constante ? { formula: 'f_{r} = F', porque: ['A velocidad constante el rozamiento iguala a la fuerza.', 'Velocidad constante-pe rozamiento ojoja fuerza rehe.'] } : { porque: ['Lo que falta para llegar a la fuerza neta se lo come el rozamiento.', 'Fuerza neta-pe ofaltáva ogueraha rozamiento.'] }); if (c.v['f_{r}'] < -1e-9) return imposible('newton', 'con esos datos el rozamiento daría negativo: revisá el enunciado', 'umi dato reheve rozamiento osẽta negativo: ehecha jey'); }
      else if (roz[0]) return null;
      else if (!rozar()) return falta('newton', ['la masa', 'masa']);
      c.resultado('f_{r}', 'fr', 'N');
    } else if (p.que === 'coeficiente') {
      if (u) return null;
      if (!c.tiene('f_{r}') && !seSabeComoVa()) return falta('newton', COMO_VA);
      if (!c.tiene('f_{r}')) { if (favor.length !== 1 || ang || contra.length) return falta('newton', ['la fuerza de rozamiento', 'fuerza de rozamiento']); if (!acelerar() || !c.tiene('m')) return falta('newton', ['la masa', 'masa']); c.paso('f_{r}', constante ? 'F − 0' : 'F − m · a', 'N', constante ? { formula: 'f_{r} = F' } : {}); }
      if (!normal()) return falta('newton', ['la masa', 'masa']);
      c.paso('μ', 'f_{r} / N', '', { cifras: 3 }); if (c.v['μ'] < 0) return null; c.resultado('μ', 'mu', '');
    } else if (p.que === 'fuerza-normal') { if (!normal()) return falta('newton', ['la masa', 'masa']); c.resultado('N', 'N', 'N'); }
    else if (p.que === 'peso') { if (pesos[0] || !c.tiene('m')) return null; gPone(); c.paso('P', 'm · g', 'N'); c.resultado('P', 'P', 'N'); }
    else if (/^(?:velocidad|velocidad-final|tiempo|distancia|velocidad-inicial)$/.test(p.que)) {
      const r = acelerar(); if (r === null) return imposible('newton', 'la fuerza no alcanza a vencer el rozamiento: no se mueve', 'fuerza ndohupytýi rozamiento: noñemomýi'); if (!r) return null;
      const sim = { velocidad: 'v', 'velocidad-final': 'v', tiempo: 't', distancia: 'd', 'velocidad-inicial': 'v_{0}' }[p.que];
      if (c.datos.some(x => x.sim === sim)) return null;
      if (['v_{0}', 'v', 't', 'd'].filter(x => c.tiene(x)).length < 2) return falta('newton', ['el tiempo o la distancia', 'tiempo térã distancia']);
      hallar(c, sim); c.resultado(sim, sim === 'v' ? 'v-final' : sim === 'v_{0}' ? 'v-inicial' : sim, sim === 't' ? 's' : sim === 'd' ? 'm' : 'm/s');
      if (c.v[sim] < 0) return null;
    } else return null;
  }
  if (c.mal) return c;
  // Otro camino: volver a sumar todas las fuerzas con su signo y comparar con m · a.
  const w = c.v;
  if (c.tiene('m', 'a')) {
    const cos = ang ? Math.cos(ang.si * Math.PI / 180) : 1;
    const f = neta[0] ? neta[0].q.si : (favor.length || contra.length) ? favor.reduce((s, x) => s + x.q.si * cos, 0) - contra.reduce((s, x) => s + x.q.si, 0) - (w['f_{r}'] ?? 0) : Number.isFinite(w.F) ? w.F - (w['f_{r}'] ?? 0) : w['F_{n}'] ?? w.m * w.a;
    c.prueba('la suma de las fuerzas da masa por aceleración', 'fuerza-kuéra ojejoapýva ome’ẽ masa × aceleración', f, w.m * w.a);
  }
  if (c.tiene('μ') && c.tiene('f_{r}') && c.tiene('N')) c.prueba('el rozamiento es esa parte de la normal', 'rozamiento ha’e upe normal pehẽngue', w['f_{r}'] / w.N, w['μ']);
  if (c.tiene('P', 'm', 'g')) c.prueba('peso = masa por gravedad', 'peso = masa × gravedad', w.P / w.g, w.m);
  if (c.tiene('F_{n}') && !c.tiene('m')) c.prueba('volviendo a sumar las fuerzas', 'ojejoapy jey umi fuerza', neta[0] ? neta[0].q.si : favor.reduce((s, x) => s + x.q.si * (ang ? Math.cos(ang.si * Math.PI / 180) : 1), 0) - contra.reduce((s, x) => s + x.q.si, 0) - (w['f_{r}'] ?? 0), w['F_{n}']);
  if (constante && c.tiene('F', 'f_{r}')) c.prueba('las fuerzas se equilibran', 'fuerza-kuéra ojojoko', w.F, w['f_{r}']);
  if (c.tiene('v_{0}', 'a', 't', 'v')) c.prueba('la velocidad cambia lo que dice la aceleración', 'velocidad oñemoambue aceleración he’iháicha', w['v_{0}'] + w.a * w.t, w.v);
  if (c.tiene('v_{0}', 'a', 'd', 'v')) c.prueba('el trabajo de la fuerza da el cambio de energía', 'fuerza trabajo ome’ẽ energía ñemoambue', w.a * w.d, (w.v ** 2 - w['v_{0}'] ** 2) / 2);
  if (c.tiene('N') && !c.tiene('f_{r}') && !c.pruebas.length) { if (ang && c.tiene('F', 'θ')) c.prueba('la normal y la parte vertical de la fuerza sostienen el peso', 'normal ha fuerza pehẽngue vertical ojoko peso', Math.abs(w.N - w.m * w.g), w.F * Math.sin(w['θ'] * Math.PI / 180), 2e-2); else c.prueba('normal = peso en piso plano', 'normal = peso piso plano-pe', w.N, w.m * w.g); }
  return c;
}

/* ---------- Rozamiento estático y frenar solo por rozamiento ---------- */

/** ¿Se mueve o no? El rozamiento estático aguanta hasta μₑ · N. */
export function estatico(l) {
  const us = mu_(l), ms = l.de('M'), fs = l.de('F'), gq = gravedadDe(l).q;
  if (!/estatico|sin que (?:se )?(?:mueva|deslice)|para (?:que )?(?:empie\w+|comie\w+|empezar|comenzar) a mover|minima para mover/.test(l.s) || PLANO.test(l.s) || ms.length > 1 || fs.length > 1 || us.length < 1 || us.length > 2 || !l.pide.length || l.contadores.length) return null;
  if (!l.datos.every(q => 'MF'.includes(q.letra) || q === gq || us.includes(q))) return null;
  if (!ms.length) return !fs.length && pide(l, /^(?:fuerza|fuerza-rozamiento)$/) ? falta('newton', ['la masa', 'masa']) : null;
  const est = us.find(q => /estatico(?: \w+){0,4} ?=? ?$/.test(l.antes(q))) ?? (us.length === 1 ? us[0] : null), cin = us.find(q => q !== est && /(?:cinetico|dinamico)(?: \w+){0,4} ?=? ?$/.test(l.antes(q)));
  if (!est || (us.length === 2 && !cin)) return duda('newton', 'no distingo cuál es el coeficiente estático y cuál el cinético', 'ndaikuaái máva estático ha máva cinético');
  if (/cinetico|dinamico/.test(l.antes(est)) && us.length === 1) return null;
  const c = new Cuaderno(l, 'newton', ['rozamiento estático', 'rozamiento estático']);
  for (const s of ['rozamiento', 'extremo', 'negado', 'comparar']) c.maneja.add(s);
  c.dato('m', ms[0], 'kg'); c.dato('μ_{e}', est, '', { nota: ['estático', 'estático'] }); ponerG(c, l);
  c.paso('f_{máx}', 'μ_{e} · m · g', 'N', { porque: ['Lo máximo que aguanta el rozamiento antes de que se mueva.', 'Rozamiento ohupytyvéva oñemomýi mboyve.'] });
  c.prueba('esa fuerza es la parte del peso que dice el coeficiente', 'upe fuerza ha’e peso pehẽngue coeficiente he’iháicha', c.v['f_{máx}'] / (ms[0].si * c.v.g), est.si);
  if (!fs[0]) {
    if (l.pide.length !== 1 || !pide(l, /^(?:fuerza|fuerza-rozamiento)$/)) return null;
    c.resultado('f_{máx}', ['la fuerza justa antes de que se mueva', 'fuerza oñemomýi mboyvete'], 'N');
    if (cin) c.sobraDato(cin, 'El cinético se usa recién cuando ya se está moviendo.', 'Cinético ojeipuru oñemomýima jave.');
    return c;
  }
  const F = c.dato('F', fs[0], 'N');
  if (F <= c.v['f_{máx}']) {
    if (cin) c.sobraDato(cin, 'El cinético se usa recién cuando ya se está moviendo.', 'Cinético ojeipuru oñemomýima jave.');
    c.nota(`${ver(F)} N no alcanza a vencer los ${ver(c.v['f_{máx}'])} N: se queda quieta.`, `${ver(F)} N ndohupytýi ${ver(c.v['f_{máx}'])} N: opyta kirirĩ.`);
    for (const p of l.pide) if (p.que === 'aceleracion') c.resultado('a', 'a', 'm/s²', 0); else if (p.que === 'fuerza-rozamiento') { c.paso('f_{r}', 'F + 0', 'N', { formula: 'f_{r} = F', porque: ['Como no se mueve, el rozamiento iguala a la fuerza (no es μ · N).', 'Noñemomýigui, rozamiento ojoja fuerza rehe (ndaha’éi μ · N).'] }); c.resultado('f_{r}', 'fr', 'N'); } else return null;
    return c;
  }
  if (!cin) return pide(l, /^aceleracion$/) ? falta('newton', ['el coeficiente cinético (ya se mueve)', 'coeficiente cinético (oñemomýima)']) : null;
  c.dato('μ_{c}', cin, '', { nota: ['cinético', 'cinético'] });
  c.paso('f_{r}', 'μ_{c} · m · g', 'N', { porque: [`${ver(F)} N le gana a ${ver(c.v['f_{máx}'])} N: se mueve y vale el cinético.`, `${ver(F)} N ohasa ${ver(c.v['f_{máx}'])} N: oñemomýi ha ovale cinético.`] });
  c.paso('a', '(F − f_{r}) / m', 'm/s²');
  for (const p of l.pide) if (p.que === 'aceleracion') c.resultado('a', 'a', 'm/s²'); else if (p.que === 'fuerza-rozamiento') c.resultado('f_{r}', 'fr', 'N'); else return null;
  c.prueba('la suma de las fuerzas da masa por aceleración', 'fuerza-kuéra ojejoapýva ome’ẽ masa × aceleración', F - c.v['f_{r}'], ms[0].si * c.v.a);
  return c;
}

/** Rozamiento con la normal ya dada: f = μ · N, y sus despejes. */
export function rozamientoYNormal(l) {
  const us = mu_(l), fs = l.de('F');
  if (!CON_ROZ.test(l.s) || PLANO.test(l.s) || l.pide.length !== 1 || l.contadores.length || us.length > 1 || fs.length + us.length !== 2 || l.datos.length !== 2) return null;
  const esNormal = q => /\b(?:normal|n)\b(?: \w+){0,4} ?=? ?$/.test(l.antes(q, 40)) || /^ (?:de |es la )?(?:fuerza )?normal\b/.test(l.despues(q, 24)), normal = fs.filter(esNormal), [otra] = fs.filter(q => !esNormal(q));
  const c = new Cuaderno(l, 'newton', ['fuerza de rozamiento', 'fuerza de rozamiento']), [u] = us;
  c.maneja.add('rozamiento');
  if (otra && !/\b(?:rozamiento|friccion|roce|fr|f)\b(?: \w+){0,4} ?=? ?$/.test(l.antes(otra, 50)) && !/^ (?:de |es la )?(?:fuerza de )?(?:rozamiento|friccion|roce)\b/.test(l.despues(otra, 34))) return null;
  if (u) c.dato('μ', u, '');
  if (normal.length === 1 && u && pide(l, /^(?:fuerza|fuerza-rozamiento)$/)) {
    c.dato('N', normal[0], 'N'); c.paso('f_{r}', 'μ · N', 'N'); c.resultado('f_{r}', 'fr', 'N');
    c.prueba('el rozamiento dividido la normal devuelve μ', 'rozamiento ÷ normal ome’ẽ jey μ', c.v['f_{r}'] / normal[0].si, u.si);
  } else if (normal.length === 1 && otra && pide(l, /^coeficiente$/)) {
    c.dato('f_{r}', otra, 'N'); c.dato('N', normal[0], 'N'); c.paso('μ', 'f_{r} / N', '', { cifras: 3 }); c.resultado('μ', 'mu', '');
    c.prueba('μ por la normal devuelve el rozamiento', 'μ × normal ome’ẽ jey rozamiento', c.v['μ'] * normal[0].si, otra.si);
  } else if (otra && u?.si && !normal.length && pide(l, /^fuerza-normal$/)) {
    c.dato('f_{r}', otra, 'N'); c.paso('N', 'f_{r} / μ', 'N'); c.resultado('N', 'N', 'N');
    c.prueba('μ por la normal devuelve el rozamiento', 'μ × normal ome’ẽ jey rozamiento', u.si * c.v.N, otra.si);
  } else return null;
  return c;
}

/** Nadie lo empuja: lo frena solo el rozamiento (a = μ · g). */
export function frenaPorRozamiento(l) {
  const us = mu_(l), vs = l.de('V'), [d] = l.de('L'), [t] = l.de('T'), [m] = l.de('M'), gq = gravedadDe(l).q;
  if (!CON_ROZ.test(l.s) || PLANO.test(l.s) || l.de('F').length || us.length > 1 || vs.length > 1 || (!vs.length && !(us[0] && l.pide.length === 1 && pide(l, /^aceleracion$/) && /\b(?:desliz|fren|resbal|deten)\w*/.test(l.s))) || !l.pide.length || l.contadores.length || l.de('L').length > 1 || l.de('T').length > 1 || l.de('M').length > 1) return null;
  if (!l.datos.every(q => 'VLTM'.includes(q.letra) || q === gq || us.includes(q)) || /empuj\w+ con|arrastr|tira de|cuerda|trabajo|energia|curva|potencia|polea/.test(l.s)) return null;
  const para = HASTA_PARAR.test(` ${l.s}`) || REPOSO_FINAL.test(l.s) || /deten\w+|detien\w+/.test(l.s);
  if (!para && !pide(l, /^aceleracion$/)) return null;
  if (!us[0] && !pide(l, /^coeficiente$/)) return falta('newton', ['el coeficiente de rozamiento', 'coeficiente de rozamiento']);
  const c = new Cuaderno(l, 'newton', ['frena solo por el rozamiento', 'ofrena rozamiento rupi año']);
  c.maneja.add('rozamiento');
  if (m) c.sobraDato(m, 'La masa se simplifica: no cambia cómo frena.', 'Masa osẽ: nomoambuéi mba’éichapa ofrena.');
  const v0 = vs[0] ? c.dato('v_{0}', vs[0], 'm/s') : 10; if (us[0]) c.dato('μ', us[0], ''); if (d) c.dato('d', d, 'm'); if (t) c.dato('t', t, 's');
  ponerG(c, l);
  const porque = ['La única fuerza que frena es μ · m · g; al dividir por la masa queda μ · g.', 'Fuerza ojokóva ha’e μ · m · g año; oñemboja’óramo masa rehe opyta μ · g.'];
  if (us[0]) { if (d || t) return null; c.paso('a', 'μ · g', 'm/s²', { porque }); }
  else if (d && !t) c.paso('a', 'v_{0}² / (2 · d)', 'm/s²'); else if (t && !d) c.paso('a', 'v_{0} / t', 'm/s²'); else return falta('newton', ['la distancia o el tiempo que tarda en parar', 'distancia térã tiempo opyta peve']);
  for (const p of l.pide) {
    if (p.que === 'aceleracion') c.resultado('a', ['la desaceleración (en contra del movimiento)', 'desaceleración (movimiento rovái)'], 'm/s²');
    else if (p.que === 'distancia') { c.paso('d', 'v_{0}² / (2 · a)', 'm'); c.resultado('d', ['lo que recorre hasta detenerse', 'oguatáva opyta peve'], 'm'); }
    else if (p.que === 'tiempo') { c.paso('t', 'v_{0} / a', 's'); c.resultado('t', ['el tiempo hasta detenerse', 'tiempo opyta peve'], 's'); }
    else if (p.que === 'coeficiente') { c.paso('μ', 'a / g', '', { cifras: 3, porque }); c.resultado('μ', 'mu', ''); }
    else return null;
  }
  const T = v0 / c.v.a;
  const parada = { x: v0 * T - c.v.a * T * T / 2, v: v0 - c.v.a * T };
  c.prueba('con esa frenada la velocidad llega a 0', 'upe frenada reheve velocidad og̃uahẽ 0-pe', parada.v + 1, 1);
  if (c.tiene('d')) c.prueba('el trabajo del rozamiento gasta toda la energía', 'rozamiento trabajo ogasta opa energía', c.v['μ'] * c.v.g * c.v.d, v0 ** 2 / 2);
  if (c.tiene('t')) c.prueba('en ese tiempo recorre lo mismo por las dos fórmulas', 'upe tiempo-pe oguata peteĩcha mokõive fórmula rupi', c.v.t, T);
  return c;
}
