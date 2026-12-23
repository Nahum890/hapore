// Presión, principio de Pascal (prensa y gato hidráulico), presión en un
// líquido y empuje. En la prensa lo que se confunde es qué pistón es cuál y si
// dan el área, el radio o el diámetro: cada medida tiene que tener dueño.
import { Cuaderno, duda, falta, imposible, ver } from './nucleo.js';
import { ponerG } from './cinematica.js';

const pide = (l, re) => l.pide.some(p => re.test(p.que));
const PISTON = 'piston|embolo|cilindro|plato|area|superficie|seccion|lado|extremo|radio|diametro|brazo|rama';
const CHICO = /\b(?:chic[oa]|menor|pequen[oa]|angost[oa]|finit[oa]|delgad[oa]|entrada|mas chic[oa]|michi|donde (?:se )?(?:empuja|aplica|aprieta)|primer[oa]?|primario)\b/;
const GRANDE = /\b(?:grande|mayor|anch[oa]|grues[oa]|salida|mas grande|tuicha|segund[oa]|secundario)\b/;

/** «pistón chico», «émbolo mayor»: ¿de cuál habla este dato? */
function dueno(l, q) {
  // Lo más cercano manda: primero lo que está pegado atrás, después adelante.
  const a = l.antes(q, 75).replace(/^.*[;?]/, '').replace(/^.*\.\s/, '').replace(/^.*\bpara (?=(?:levant|sosten|sostien|elev|alz|subir|mover|equilibr|vencer))/, ''), d = l.despues(q, 45).replace(/[;?,].*$|\.\s.*$| (?:y|e|mientras|pero|ni) .*$/, '').replace(/\b[A-ZÑ]\d+\b.*$/, '');
  const desdeOtra = a.replace(/^.*\b[A-ZÑ]\d+\b/, '');
  const cercaAtras = [...desdeOtra.matchAll(/[a-zñ]+/g)].map(m => m[0]);
  const ult = re => { for (let i = cercaAtras.length - 1; i >= 0; i -= 1) if (re.test(cercaAtras[i])) return cercaAtras.length - i; return 99; };
  const adelante = /^(?: (?:de|en|el|la|del|al|sobre|para|y|que|es|esta|area|radio|diametro|seccion|superficie)){0,6}(?: (?:piston|embolo|cilindro|plato|area|lado))?(?: (?:mas|es|el|de))? ([a-zñ]+)/.exec(d)?.[1] ?? '';
  const c1 = ult(CHICO), g1 = ult(GRANDE);
  const conEl = new RegExp(`^ (?:de |en |sobre |al |del |para )?(?:el |la )?(?:${PISTON})`).test(d) || /^ (?:de area|de radio|de diametro|de seccion|de superficie)? ?(?:en|sobre|al|del|de) (?:el |la |su )?/.test(d);
  if (conEl && (CHICO.test(adelante) || GRANDE.test(adelante)) && !/^ (?:y|e) /.test(d)) return CHICO.test(adelante) ? 1 : 2;
  if (c1 < g1) return 1; if (g1 < c1) return 2;
  return CHICO.test(adelante) ? 1 : GRANDE.test(adelante) ? 2 : 0;
}

/** Qué área falta: la del chico (1), la del grande (2) o no se sabe (0). */
const areaDe = k => (k === 1 ? ['el área del pistón chico', 'pistón michĩva área'] : k === 2 ? ['el área del pistón grande', 'pistón tuicháva área'] : ['el área del otro pistón', 'ambue pistón área']);

export function prensa(l) {
  if (!/prensa|hidraul|\bgato\b|pistones?|embolos?|pascal\b|vasos comunicantes|\bcilindros\b/.test(l.s) || /\b(?:soga|cuerda|manija|manivela|torno)\b/.test(l.s)) return null;
  const S = l.de('S'), Ls = l.de('L'), Fs = l.de('F'), Ms = l.de('M'), Qs = l.de('Q'), Rel = l.contadores.find(x => x.que === 'veces');
  if (!l.datos.every(q => 'SLFMQX'.includes(q.letra)) || !l.pide.length) return null;
  // Con una sola medida alcanza para la presión, o para buscar el área del otro.
  const unaSola = S.length + Ls.length === 1 && !Rel && ((l.pide.every(p => p.que === 'presion') && Fs.length + Ms.length === 1) || (l.pide.every(p => /^(?:area|radio|diametro)$/.test(p.que)) && Fs.length + Ms.length === 2));
  if (!unaSola && S.length + Ls.length + (Rel ? 2 : 0) < 2) return S.length + Ls.length && (Fs.length || Ms.length) && /prensa|hidraul|gato|pistones|embolos/.test(l.s) && pide(l, /^(?:fuerza|area|peso|masa)$/) && !pide(l, /^presion$/) ? falta('pascal', areaDe(S.length + Ls.length === 1 ? 3 - (dueno(l, S[0] ?? Ls[0]) || 3) : 0)) : null;
  const c = new Cuaderno(l, 'pascal', ['prensa hidráulica', 'prensa hidráulica']);
  c.contadores = true;
  // Medidas de cada pistón: área, radio o diámetro. Lo que «baja» o «sube» es recorrido.
  const medida = { 1: null, 2: null }, recorrido = { 1: null, 2: null };
  const sinDueno = [];
  const esRecorrido = q => /(?:baj\w+|sub\w+|desplaz\w+|desciend\w+|hund\w+|recorr\w+|empuj\w+|elev\w+|levant\w+|mueve|avanza|carrera)(?: \w+){0,6} $/.test(l.antes(q, 45)) && !/(?:radio|diametro)(?: \w+){0,3} $/.test(l.antes(q, 24)) && !/^ de (?:radio|diametro)/.test(l.despues(q));
  const tipoL = q => (/diametros?(?: \w+){0,5} $/.test(l.antes(q, 40)) || /^(?: y [A-ZÑ]\d+)? de diametro/.test(l.despues(q)) ? 'D' : /radios?(?: \w+){0,5} $/.test(l.antes(q, 40)) || /^(?: y [A-ZÑ]\d+)? de radio/.test(l.despues(q)) ? 'r' : null);
  let ultimoTipo = null;
  for (const q of l.datos.filter(x => 'SL'.includes(x.letra))) {
    // «a 1,5 m del piso»: dónde queda el auto no cambia la fuerza.
    if (q.letra === 'L' && /^ (?:del|sobre el|desde el) (?:piso|suelo)/.test(l.despues(q))) { c.sobraDato(q, 'La altura a la que queda no cambia la fuerza.', 'Altura opytaha nomoambuéi fuerza.'); continue; }
    if (q.letra === 'L' && esRecorrido(q)) { const k = dueno(l, q); if (!k || recorrido[k]) return duda('pascal', 'no me queda claro cuál de los dos pistones se mueve esa distancia', 'nahesakãi máva pistón-pa oñemomýi upe distancia'); recorrido[k] = q; continue; }
    const tipo = q.letra === 'S' ? 'A' : tipoL(q) ?? ultimoTipo;
    if (!tipo) return duda('pascal', 'no me queda claro si esa medida es el radio o el diámetro del pistón', 'nahesakãi upe medida ha’épa pistón radio térã diámetro');
    ultimoTipo = tipo;
    const k = dueno(l, q);
    if (!k) sinDueno.push({ q, tipo }); else if (medida[k]) sinDueno.push({ q, tipo }); else medida[k] = { q, tipo };
  }
  if (sinDueno.length > 2) return duda('pascal', 'hay más de dos medidas de pistones', 'oĩ hetave mokõi medida-gui');
  if (unaSola && sinDueno.length === 1) { const cola = l.pide.map(p => p.cola).join(' '), k = pide(l, /^presion$/) || GRANDE.test(cola) ? 1 : CHICO.test(cola) ? 2 : 0; if (!k) return duda('pascal', 'decime si esa medida es del pistón chico o del grande', 'ere upe medida ha’épa pistón michĩva térã tuicháva'); medida[k] = sinDueno.pop(); }
  for (const x of sinDueno) { const libres = [1, 2].filter(k => !medida[k]); if (libres.length === 1) medida[libres[0]] = x; else if (libres.length === 2 && sinDueno.length === 2) { const [a, b] = sinDueno; const chico = a.q.si <= b.q.si ? a : b; medida[1] = chico; medida[2] = chico === a ? b : a; break; } else return duda('pascal', 'no distingo cuál medida es de cada pistón', 'ndaikuaái máva medida káda pistón mba’e'); }
  if (medida[1] && medida[2] && medida[1].tipo !== medida[2].tipo) { /* uno por área y otro por radio: se pasan los dos a área */ }
  if (medida[1] && medida[2] && medida[1].tipo === medida[2].tipo && medida[1].q.si > medida[2].q.si) {
    if (!/entrada|salida|primer|segund/.test(l.s)) return duda('pascal', 'el pistón que llamás chico tiene más área que el grande: revisá los datos', 'pistón michĩva oguereko hetave área tuichávagui: ehecha umi dato');
  }
  if (Rel) {
    // «el grande tiene 20 veces el área del chico».
    if (medida[1] && medida[2]) return null;
    const area = /area|superficie|seccion/.test(l.s), frase = l.s;
    if (!area) return duda('pascal', 'decime si es el área o el radio lo que es tantas veces mayor', 'ere chéve área térã radio-pa ha’e heta jey tuichavéva');
    if (!/(?:grande|mayor|salida)(?: \w+){0,8} veces|veces (?:mas |mayor|el area del (?:chico|menor|pequen))/.test(frase)) return null;
    c.fija('n', Rel.n, '', ['veces mayor es el área', 'jey tuichave área']); if (/^X/.test(Rel.marca)) c.usar(l.dato(Rel.marca)); c.relacion = true;
  }
  // Fuerzas: en cuál pistón va cada una.
  const fuerza = { 1: null, 2: null };
  const cargas = [...Fs, ...Ms];
  if (cargas.length > 2 || Qs.length > 1) return null;
  for (const q of cargas) {
    let k = dueno(l, q);
    const a = l.antes(q, 70), d = l.despues(q, 60);
    const levanta = /(?:levant\w+|elev\w+|sosten\w+|sostien\w+|alz\w+|sub\w+|auto|camion|camioneta|vehiculo|carga|peso|automovil|tractor|colectivo)(?: \w+){0,8} $/.test(a) || /^ (?:de peso)?(?: \w+){0,3} (?:en|sobre) (?:el|la)? ?(?:piston |embolo )?(?:grande|mayor)/.test(d);
    if (q.letra === 'M' || levanta) { if (!k || (k === 1 && levanta && !/(?:en|sobre) (?:el|la)(?: \w+)? (?:chic|menor|pequen)/.test(`${a.replace(/^.*\bpara (?=\w+r\b)/, '')} ${d}`))) k = 2; }
    else if (!k) k = 1;
    if (fuerza[k]) return duda('pascal', 'no me queda claro en qué pistón va cada fuerza', 'nahesakãi mba’e pistón-pepa oho káda fuerza');
    fuerza[k] = q;
  }
  const mismaUnidad = medida[1]?.tipo === 'A' && medida[2]?.tipo === 'A' && medida[1].q.unidad === medida[2].q.unidad && !pide(l, /^presion$/) && !Qs.length;
  const pideRadio = pide(l, /^radio$/), pideDiam = pide(l, /^diametro$/), pideArea = pide(l, /^area$/) || pideRadio || pideDiam;
  const uArea = mismaUnidad || (pideArea && (medida[1] ?? medida[2])?.tipo === 'A' && !pide(l, /^presion$/) && !Qs.length) ? (medida[1] ?? medida[2]).q.unidad : 'm²';
  const F_AREA = { 'm²': 1, 'cm²': 1e4, 'mm²': 1e6 }[uArea] ?? 1;
  for (const k of [1, 2]) {
    const x = medida[k]; if (!x) continue;
    if (x.q.si <= 0) return imposible('pascal', 'un pistón no puede tener medida cero', 'pistón ndaikatúi oguereko medida cero');
    if (x.tipo === 'A') c.dato(`A_{${k}}`, x.q, uArea, { factor: F_AREA });
    else if (x.tipo === 'r') { c.dato(`r_{${k}}`, x.q, 'm'); c.paso(`A_{${k}}`, `π · r_{${k}}²`, 'm²', { porque: ['El área de un círculo.', 'Círculo área.'] }); }
    else { c.dato(`D_{${k}}`, x.q, 'm'); c.paso(`A_{${k}}`, `π · (D_{${k}} / 2)²`, 'm²', { porque: ['El radio es la mitad del diámetro.', 'Radio ha’e diámetro mbyte.'] }); }
  }
  for (const k of [1, 2]) {
    const q = fuerza[k]; if (!q) continue;
    if (q.letra === 'F') c.dato(`F_{${k}}`, q, 'N'); else { c.dato('m', q, 'kg'); ponerG(c, l); c.paso(`F_{${k}}`, 'm · g', 'N', { porque: ['La fuerza que hay que sostener es el peso.', 'Fuerza ojejokova’erã ha’e peso.'] }); }
  }
  if (Qs[0]) c.dato('p', Qs[0], 'Pa');
  for (const k of [1, 2]) if (recorrido[k]) c.dato(`h_{${k}}`, recorrido[k], 'm');
  const PASCAL = ['La presión es la misma en los dos pistones: F₁ / A₁ = F₂ / A₂.', 'Presión ha’e peteĩcha mokõive pistón-pe: F₁ / A₁ = F₂ / A₂.'];
  const hallarF = k => {
    const o = 3 - k;
    if (c.tiene(`F_{${k}}`)) return true;
    if (c.tiene('p', `A_{${k}}`)) { c.paso(`F_{${k}}`, `p · A_{${k}}`, 'N'); return true; }
    if (c.tiene('n', `F_{${o}}`)) { c.paso(`F_{${k}}`, k === 2 ? 'F_{1} · n' : 'F_{2} / n', 'N', { porque: PASCAL }); return true; }
    if (!c.tiene(`F_{${o}}`, `A_{${o}}`, `A_{${k}}`)) return false;
    c.paso(`F_{${k}}`, `F_{${o}} · A_{${k}} / A_{${o}}`, 'N', { porque: PASCAL }); return true;
  };
  const hallarA = k => {
    const o = 3 - k;
    if (c.tiene(`A_{${k}}`)) return false;
    if (!c.tiene('F_{1}', 'F_{2}', `A_{${o}}`)) return false;
    c.paso(`A_{${k}}`, `F_{${k}} · A_{${o}} / F_{${o}}`, uArea, { porque: PASCAL }); return true;
  };
  const NF = k => (k === 1 ? ['la fuerza en el pistón chico', 'fuerza pistón michĩvape'] : ['la fuerza en el pistón grande', 'fuerza pistón tuichávape']);
  for (const p of l.pide) {
    const texto = `${p.cola} ${p.antes.slice(-25)}`;
    if (/^(?:fuerza|peso|masa)$/.test(p.que)) {
      const libre = [1, 2].filter(k => !fuerza[k]);
      if (!libre.length) return null;
      const k = libre.length === 1 ? libre[0] : CHICO.test(texto) ? 1 : GRANDE.test(texto) ? 2 : null;
      if (!k) return falta('pascal', ['la fuerza en alguno de los pistones', 'fuerza peteĩva pistón-pe']);
      if (!hallarF(k)) return falta('pascal', ...[!c.tiene(`F_{${3 - k}}`) && NF(3 - k), (!medida[1] || !medida[2]) && ['el área de los dos pistones', 'mokõive pistón área']].filter(Boolean));
      if (p.que === 'masa') { ponerG(c, l); c.paso('m', `F_{${k}} / g`, 'kg'); c.resultado('m', ['la masa que puede levantar', 'masa ikatúva ohupi'], 'kg'); } else c.resultado(`F_{${k}}`, NF(k), 'N');
    } else if (p.que === 'presion') {
      if (Qs.length) return null;
      const k = c.tiene('F_{1}', 'A_{1}') ? 1 : c.tiene('F_{2}', 'A_{2}') ? 2 : 0;
      if (!k) return falta('pascal', ['la fuerza y el área de un pistón', 'peteĩ pistón fuerza ha área']);
      c.paso('p', `F_{${k}} / A_{${k}}`, 'Pa'); c.resultado('p', 'p', 'Pa');
    } else if (/^(?:area|radio|diametro)$/.test(p.que)) {
      const libre = [1, 2].filter(k => !medida[k]);
      if (libre.length !== 1 || !hallarA(libre[0])) return falta('pascal', ['las dos fuerzas y el área del otro pistón', 'mokõive fuerza ha ambue pistón área']);
      const k = libre[0];
      if (p.que === 'area') c.resultado(`A_{${k}}`, ['el área', 'área'], uArea);
      else { if (uArea !== 'm²') return null; c.paso(`r_{${k}}`, `√(A_{${k}} / π)`, 'm'); if (p.que === 'radio') c.resultado(`r_{${k}}`, 'r', 'm'); else { c.paso(`D_{${k}}`, `2 · r_{${k}}`, 'm'); c.resultado(`D_{${k}}`, ['el diámetro', 'diámetro'], 'm'); } }
    } else if (/^(?:distancia|altura|altura-maxima|caida)$/.test(p.que)) {
      const k = recorrido[1] ? 2 : recorrido[2] ? 1 : 0;
      if (!k || (recorrido[1] && recorrido[2])) return falta('pascal', ['cuánto se mueve uno de los pistones', 'mboýpa oñemomýi peteĩ pistón']);
      if (c.tiene('n')) c.paso(`h_{${k}}`, k === 2 ? 'h_{1} / n' : 'h_{2} · n', 'm'); else { if (!c.tiene('A_{1}', 'A_{2}')) return falta('pascal', ['el área de los dos pistones', 'mokõive pistón área']); c.paso(`h_{${k}}`, `h_{${3 - k}} · A_{${3 - k}} / A_{${k}}`, 'm', { porque: ['El líquido que sale de un lado entra en el otro: A₁ · h₁ = A₂ · h₂.', 'Líquido osẽva peteĩ ládogui oike ambuépe: A₁ · h₁ = A₂ · h₂.'] }); }
      c.resultado(`h_{${k}}`, k === 2 ? ['lo que sube el pistón grande', 'mboýpa ojupi pistón tuicháva'] : ['lo que baja el pistón chico', 'mboýpa oguejy pistón michĩva'], 'm');
    } else return null;
  }
  const w = c.v, r = c.tiene('A_{1}', 'A_{2}') ? w['A_{2}'] / w['A_{1}'] : w.n;
  if (c.tiene('F_{1}', 'F_{2}') && r) c.prueba('el trabajo que entra es el que sale', 'trabajo oikéva ha’e osẽva', w['F_{1}'] * r * 0.01, w['F_{2}'] * 0.01);
  if (c.tiene('F_{1}', 'F_{2}') && !r) return null;
  if (c.tiene('p') && c.tiene('F_{1}', 'A_{1}')) c.prueba('la presión da la misma fuerza', 'presión ome’ẽ peteĩcha fuerza', w.p * w['A_{1}'], w['F_{1}']);
  if (c.tiene('p') && c.tiene('F_{2}', 'A_{2}')) c.prueba('la presión da la misma fuerza en el otro pistón', 'presión ome’ẽ peteĩcha fuerza ambue pistón-pe', w.p * w['A_{2}'], w['F_{2}']);
  if (c.tiene('h_{1}', 'h_{2}') && r) c.prueba('el volumen que baja es el que sube', 'volumen oguejýva ha’e ojupíva', w['h_{1}'] / w['h_{2}'], r);
  return c;
}

/** Presión de algo que se apoya: p = F / A. */
export function presion(l) {
  const S = l.de('S'), Ls = l.de('L'), Fs = l.de('F'), Ms = l.de('M'), Qs = l.de('Q');
  if (!l.datos.every(q => 'SLFMQ'.includes(q.letra)) || !(pide(l, /^presion$/) || Qs.length || /\bpresion\b/.test(l.s))) return null;
  if (/prensa|hidraul|pistones|embolos|profundidad|sumerg|\bbuzo\b|liquido|\bagua\b|gas\b|globo/.test(l.s) && !/chorro|manguera/.test(l.s)) return null;
  if (S.length > 1 || Fs.length + Ms.length > 1 || Qs.length > 1) return duda('hidrostatica', 'hay dos situaciones en el enunciado: preguntame una por vez', 'oĩ mokõi situación: eporandu peteĩ teĩ');
  const c = new Cuaderno(l, 'pascal', ['presión', 'presión']);
  c.maneja.add('cada');
  const patas = l.contadores.find(x => /^(?:patas|pies|ruedas|apoyos|neumaticos|cubiertas|tacos|tacones|zapatos|piernas|esquis)$/.test(x.que)), otro = l.contadores.find(x => x !== patas);
  if (otro) return null;
  const ANG = /angulo|grados|inclin/.test(l.s); if (ANG) return null;
  if (S[0]) { c.dato(patas && /cada un[oa]|\bcada\b/.test(l.s) ? 'A_{1}' : 'A', S[0], 'm²'); if (patas) { if (!c.tiene('A_{1}')) return duda('pascal', 'decime si esa superficie es la de cada apoyo o la de todos juntos', 'ere upe superficie ha’épa káda apoyo mba’e térã opavave'); c.contadores = true; if (/^X/.test(patas.marca)) c.usar(l.dato(patas.marca)); c.fija('n', patas.n, '', [patas.que, patas.que]); c.paso('A', 'n · A_{1}', 'm²', { porque: ['El peso se reparte entre todos los apoyos.', 'Peso oñemboja’o opavave apoyo-pe.'] }); } }
  else if (Ls.length === 1 && /radio|diametro|\blado\b/.test(`${l.antes(Ls[0], 30)} ${l.despues(Ls[0], 14)}`)) { const x = `${l.antes(Ls[0], 30)} ${l.despues(Ls[0], 14)}`; if (/diametro/.test(x)) { c.dato('D', Ls[0], 'm'); c.paso('A', 'π · (D / 2)²', 'm²'); } else if (/radio/.test(x)) { c.dato('r', Ls[0], 'm'); c.paso('A', 'π · r²', 'm²'); } else { c.dato('L', Ls[0], 'm'); c.paso('A', 'L²', 'm²'); } }
  else if (Ls.length === 2 && /(?:L\d+) (?:por|x|de largo (?:y|por)|de ancho|y) (?:\w+ )?L\d+/.test(l.s) && !patas) { c.dato('L_{1}', Ls[0], 'm'); c.dato('L_{2}', Ls[1], 'm'); c.paso('A', 'L_{1} · L_{2}', 'm²'); }
  else if (Ls.length) return null;
  if (patas && !c.contadores) return null;
  if (Fs[0]) c.dato('F', Fs[0], 'N'); if (Ms[0]) { c.dato('m', Ms[0], 'kg'); ponerG(c, l); c.paso('F', 'm · g', 'N', { porque: ['Lo que aprieta es el peso.', 'Peso ojopýva.'] }); }
  if (Qs[0]) c.dato('p', Qs[0], 'Pa');
  if (c.v.A === 0) return imposible('pascal', 'la superficie no puede ser cero', 'superficie ndaikatúi ha’e cero');
  for (const p of l.pide) {
    if (p.que === 'presion') { if (Qs[0]) return null; if (!c.tiene('F', 'A')) return falta('pascal', ...[!c.tiene('F') && ['la fuerza o el peso', 'fuerza térã peso'], !c.tiene('A') && ['la superficie de apoyo', 'superficie de apoyo']].filter(Boolean)); c.paso('p', 'F / A', 'Pa'); c.resultado('p', 'p', 'Pa'); }
    else if (/^(?:fuerza|peso)$/.test(p.que)) { if (Fs[0]) return null; if (!c.tiene('F')) { if (!c.tiene('p', 'A')) return falta('pascal', ['la presión y la superficie', 'presión ha superficie']); c.paso('F', 'p · A', 'N'); } c.resultado('F', 'F', 'N'); }
    else if (p.que === 'area') { if (c.tiene('A')) return null; if (!c.tiene('F', 'p')) return falta('pascal', ['la fuerza y la presión', 'fuerza ha presión']); c.paso('A', 'F / p', 'm²'); c.resultado('A', ['la superficie', 'superficie'], 'm²'); }
    else return null;
  }
  if (!c.tiene('p', 'A', 'F')) { if (!c.tiene('F', 'm')) return null; c.prueba('peso = masa por gravedad', 'peso = masa × gravedad', c.v.F / c.v.g, c.v.m); return c; }
  c.prueba('la presión por la superficie devuelve la fuerza', 'presión × superficie ome’ẽ jey fuerza', c.v.p * c.v.A, c.v.F);
  return c;
}

const DENSIDADES = [
  { re: /agua (?:de|del) mar|agua salada|\boceano\b/, v: 1030, es: 'densidad del agua de mar', gn: 'y mar-pegua densidad' }, { re: /\bmercurio\b/, v: 13600, es: 'densidad del mercurio', gn: 'mercurio densidad' },
  { re: /\bagua\b|pileta|piscina|\blago\b|\brio\b|tanque|aljibe|\bpozo\b|laguna|arroyo|represa/, v: 1000, es: 'densidad del agua', gn: 'y densidad' },
];

/** El líquido que nombra el enunciado: { v, es, gn } o null. */
export const liquido = l => (/aceite|alcohol|nafta|leche|\bmiel\b/.test(l.s) ? null : DENSIDADES.find(x => x.re.test(l.s) && !(x.v === 13600 && l.planeta)) ?? null);

export function hidrostatica(l) {
  const Ds = l.de('D'), Ls = l.de('L'), Qs = l.de('Q'), Ss = l.de('S');
  if (!l.datos.every(q => 'DLQS'.includes(q.letra)) || !/profundidad|sumerg|\bbuzo\b|hidrostatica|fondo|columna de|\bagua\b|liquido|aceite|mercurio|tanque|pileta/.test(l.s) || !(pide(l, /^(?:presion|profundidad|altura|densidad|fuerza)$/))) return null;
  if (/prensa|hidraul|piston|embolo|flota|empuje|caudal|chorro|velocidad/.test(l.s) || Ds.length > 1 || Ls.length > 1 || Qs.length > 1 || Ss.length > 1) return null;
  const c = new Cuaderno(l, 'hidrostatica', null);
  if (Ds[0]) c.dato('ρ', Ds[0], 'kg/m³');
  else if (!pide(l, /^densidad$/)) { const d = DENSIDADES.find(x => x.re.test(l.s) && !(x.v === 13600 && l.planeta)); if (!d || /aceite|alcohol|nafta|leche|miel/.test(l.s)) return falta('hidrostatica', ['la densidad del líquido', 'líquido densidad']); c.fija('ρ', d.v, 'kg/m³', [d.es, d.gn]); }
  if (Ls[0]) c.dato('h', Ls[0], 'm'); ponerG(c, l);
  const total = /presion (?:total|absoluta)|atmosferica/.test(l.s);
  if (Qs[0] && total) return duda('hidrostatica', 'decime si esa presión ya incluye la del aire (atmosférica)', 'ere upe presión oguerekópa aire mba’e (atmosférica)');
  if (Qs[0]) c.dato('p', Qs[0], 'Pa'); if (Ss[0]) c.dato('A', Ss[0], 'm²');
  for (const p of l.pide) {
    if (p.que === 'presion') { if (!Ls[0]) return falta('hidrostatica', ['la profundidad', 'profundidad']); c.paso('p', 'ρ · g · h', 'Pa', { porque: ['Cuanto más hondo, más líquido hay encima.', 'Ipypukuvévo, hetave líquido oĩ hi’ári.'] }); if (total) { c.fija('p_{0}', 101300, 'Pa', ['presión del aire', 'aire presión']); c.paso('p_{t}', 'p_{0} + p', 'Pa'); c.resultado('p_{t}', ['la presión total', 'presión total'], 'Pa'); } else c.resultado('p', ['la presión del líquido', 'líquido presión'], 'Pa'); }
    else if (/^(?:profundidad|altura)$/.test(p.que)) { if (Ls[0] || !Qs[0]) return falta('hidrostatica', ['la presión', 'presión']); c.paso('h', 'p / (ρ · g)', 'm'); c.resultado('h', ['la profundidad', 'profundidad'], 'm'); }
    else if (p.que === 'densidad') { if (!Qs[0] || !Ls[0]) return falta('hidrostatica', ['la presión y la profundidad', 'presión ha profundidad']); c.paso('ρ', 'p / (g · h)', 'kg/m³'); c.resultado('ρ', ['la densidad', 'densidad'], 'kg/m³'); }
    else if (p.que === 'fuerza') { if (!Ss[0] || !Ls[0]) return falta('hidrostatica', ['la superficie y la profundidad', 'superficie ha profundidad']); if (!c.tiene('p')) c.paso('p', 'ρ · g · h', 'Pa'); c.paso('F', 'p · A', 'N'); c.resultado('F', 'F', 'N'); }
    else return null;
  }
  // Otro camino: el peso de una columna de líquido de 1 m² de base.
  c.prueba('es el peso de la columna de líquido que hay encima', 'ha’e columna líquido hi’ariguáva peso', c.v['ρ'] * (1 * c.v.h) * c.v.g, c.v.p);
  if (c.tiene('F')) c.prueba('la fuerza repartida en la superficie da la presión', 'fuerza superficie-pe oñemboja’óva ome’ẽ presión', c.v.F / c.v.A, c.v.p);
  return c;
}

export function empuje(l) {
  const [U, U2] = l.de('U'), [D, D2] = l.de('D'), [m, m2] = l.de('M'), [F, F2] = l.de('F');
  if (!pide(l, /^(?:empuje|fuerza|peso)$/) || !/empuje|sumerg|arquimedes|flota|hund\w+/.test(l.s) || U2 || D2 || m2 || F2 || !l.datos.every(q => 'UDMF'.includes(q.letra)) || l.pide.length > 1) return null;
  const c = new Cuaderno(l, 'arquimedes', null);
  if (F && !m && !U && /sumerg|agua/.test(l.s)) return null;
  if (!U) return falta('arquimedes', ['el volumen sumergido', 'volumen sumergido']);
  if (!/empuje/.test(l.s) && !pide(l, /^empuje$/)) return null;
  if (m) c.sobraDato(m, 'Para el empuje no importa la masa: cuenta el volumen sumergido.', 'Empuje-pe g̃uarã masa ndojepapái: ojepapa volumen sumergido.'); if (F) return null;
  if (/mitad|parte|tercio|cuarta/.test(l.s)) return duda('arquimedes', 'está sumergido solo en parte: decime el volumen que queda bajo el agua', 'oñapymi peteĩ pehẽngue año: ere volumen opytáva y guýpe');
  c.maneja.add('nave'); // un globo quieto también flota
  if (D) { if (/densidad (?:del? )?(?:cuerpo|objeto|bloque|madera|hierro|metal|corcho)/.test(l.antes(D, 60))) return duda('arquimedes', 'esa densidad es la del cuerpo; para el empuje hace falta la del líquido', 'upe densidad ha’e cuerpo mba’e; empuje-pe g̃uarã oñekotevẽ líquido mba’e'); c.dato('ρ', D, 'kg/m³'); } else { const d = DENSIDADES.find(x => x.re.test(l.s)); if (!d) return falta('arquimedes', ['la densidad del líquido', 'líquido densidad']); c.fija('ρ', d.v, 'kg/m³', [d.es, d.gn]); }
  c.dato('V', U, 'm³'); ponerG(c, l);
  c.paso('E', 'ρ · g · V', 'N', { porque: ['El empuje es el peso del líquido que desaloja.', 'Empuje ha’e líquido ombotapykuéva peso.'] }); c.resultado('E', ['el empuje', 'empuje'], 'N');
  c.prueba('es el peso del líquido desalojado', 'ha’e líquido ombotapykuéva peso', c.v.E / c.v.g, c.v['ρ'] * c.v.V);
  void ver;
  return c;
}
