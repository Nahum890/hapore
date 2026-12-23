// Clásicos del movimiento que no son una sola fórmula: varias etapas (acelera,
// sigue, frena), tiempo de reacción, «en el tercer segundo», dos instantes,
// ida y vuelta, el eco y el trueno, el bote en el río y la posición.
import { Cuaderno, duda, falta, imposible, simular, ver } from './nucleo.js';
import { CONSTANTE, FRENA, HASTA_PARAR, REPOSO, REPOSO_FINAL, ponerG } from './cinematica.js';

const OTRO_TEMA = /fuerza|empuj|arrastr|rozamiento|friccion|polea|energia|trabajo\b|potencia|resorte|presion|piston|embolo|palanca|torque|plano inclinado|angulo|circular|gira\b|radio\b|\bondas?\b|frecuencia/;
const CAE = /\b(?:cae|caen|cayo|caer|caera|caida)\b|\bsuelt\w*|dej\w* caer|se (?:resbala|desprende|desprendio)/;
const solo = (l, letras) => l.datos.every(q => letras.includes(q.letra));
const sinPregunta = s => s.replace(/¿[^?]*\?/g, ' ').replace(/\b(?:calcul|hall|determin|averigu|encontr)(?:a|ar|e|en|ame)\b.*$/, ' ');
const camina = ['sumando el camino de a tramos cortitos', 'ambojoapy rupi tape michĩmi'];

/* ---------- Varias etapas ---------- */

const ACELERANDO = /\bacelera(?!cion)\w*|\bcon (?:una )?aceleracion\b|aumenta\w* (?:su |la )?velocidad/;
const PAREJO = /\bmantien\w+|\bmantuvo\b|\bsigue\b|\bsiguio\b|\bcontinua\b|\bcontinuo\b|constante|misma velocidad|\bcircula\b|\bmarcha\b|\bviaja\b/;
const REACCIONA = /\breaccion\w*|en darse cuenta|en (?:pisar|apretar|tocar) (?:el )?freno/;

/** Acelera, sigue parejo, frena…: resuelve etapa por etapa. */
export function etapas(l) {
  if (!solo(l, 'VTLAM') || !l.pide.length || OTRO_TEMA.test(l.s) || /hacia arriba|vertical|\bse (?:suelta|deja caer)|rampa/.test(l.s)) return null;
  const lista = [];
  let v0 = null, reposo = false;
  for (const trozo of sinPregunta(l.s).split(/[.;,()]|\b(?:luego|despues|por ultimo|finalmente|entonces|a continuacion|enseguida)\b|\by\b(?! (?:media|medio))/)) {
    const datos = [...trozo.matchAll(/\b([VTLAM])(\d+)\b/g)].map(m => l.dato(m[0]));
    const para = HASTA_PARAR.test(` ${trozo}`) || REPOSO_FINAL.test(trozo);
    const tipo = REACCIONA.test(trozo) ? 'reaccion' : FRENA.test(trozo) ? 'frena' : ACELERANDO.test(trozo) || (reposo && !lista.length && /\b(?:alcanz\w+|lleg\w+)(?: \w+){0,4} V\d/.test(trozo)) ? 'acelera' : (lista.length || v0 || reposo || (/\bV\d/.test(trozo) && /\b[TL]\d/.test(trozo))) && PAREJO.test(trozo) ? 'parejo' : null;
    if (!lista.length && REPOSO.test(trozo.replace(REPOSO_FINAL, ' ')) || (!lista.length && /\bsale de (?:la|una) (?:parada|estacion|terminal)|\barranca\b/.test(trozo) && !datos.some(q => q.letra === 'V'))) reposo = true;
    if (tipo && !(lista.at(-1)?.tipo === tipo && !datos.length)) {
      // «mientras tanto sigue a la misma velocidad» explica la reacción, no es otra etapa.
      if (tipo === 'parejo' && !datos.length && lista.at(-1)?.tipo === 'reaccion') continue;
      lista.push({ tipo, para });
    } else if (lista.length && para) lista.at(-1).para = true;
    const etapa = lista.at(-1);
    for (const q of datos) {
      if (q.letra === 'M') continue;
      if (q.letra === 'V' && (!etapa || (lista.length === 1 && !v0 && !reposo && !/(?:hasta|alcanz\w+|lleg\w+|pasa) (?:\w+ ){0,4}$/.test(trozo.slice(0, trozo.indexOf(q.marca)))))) { if (v0) return null; v0 = q; continue; }
      if (!etapa || etapa[q.letra]) return null;
      etapa[q.letra] = q;
    }
  }
  if (lista.length < 2 || (v0 && reposo)) return null;
  // «…y después frena. ¿Qué distancia recorre hasta detenerse?»
  const fin = lista.at(-1);
  if (fin.tipo === 'frena' && !fin.V && !fin.T && HASTA_PARAR.test(l.pide.map(p => ` ${p.cola}`).join(' '))) fin.para = true;
  const tema = 'mruv', c = new Cuaderno(l, tema, ['por etapas', 'etapa rupi']);
  if (!v0 && !reposo) return falta(tema, ['con qué velocidad empieza (o si parte del reposo)', 'mba’e velocidad-pe oñepyrũ (térã osẽpa reposo-gui)']);
  if (v0) c.dato('v_{0}', v0, 'm/s'); else c.fija('v_{0}', 0, 'm/s', ['parte del reposo', 'osẽ reposo-gui']);
  let real = { x: 0, v: c.v['v_{0}'], t: 0 };
  const D = [], T = [];
  for (const [k, e] of lista.entries()) {
    const i = k + 1, va = `v_{${k}}`, vb = `v_{${i}}`, a = `a_{${i}}`, t = `t_{${i}}`, d = `d_{${i}}`;
    if (e.T) c.dato(t, e.T, 's');
    if (e.L) c.dato(d, e.L, 'm');
    if (e.tipo === 'parejo' || e.tipo === 'reaccion') {
      if (e.A || (e.V && Math.abs(e.V.si - c.v[va]) > 0.02 * c.v[va])) return null;
      if (e.V) c.usar(e.V);
      if (!e.T && !e.L) return falta(tema, ['cuánto dura la parte a velocidad constante', 'mboy tiempopa oho velocidad constante-pe']);
      if (!c.v[va]) return null;
      c.v[vb] = c.v[va];
      if (!e.L) c.paso(d, `${va} · ${t}`, 'm', { porque: e.tipo === 'reaccion' ? ['Mientras reacciona sigue a la misma velocidad.', 'Oreacciona aja oho gueteri peteĩ velocidad-pe.'] : ['Esta parte es a velocidad constante.', 'Ko pehẽngue ha’e velocidad constante-pe.'] }); else if (!e.T) c.paso(t, `${d} / ${va}`, 's'); else return null;
      real = { x: real.x + c.v[va] * c.v[t], v: real.v, t: real.t + c.v[t] };
    } else {
      const frena = e.tipo === 'frena', s = frena ? '−' : '+';
      if (e.V) c.dato(vb, e.V, 'm/s'); else if (frena && e.para) c.fija(vb, 0, 'm/s', ['se detiene', 'opyta']);
      if (e.A) { if (e.A.si <= 0) return null; c.dato(a, e.A, 'm/s²', { nota: frena ? ['de frenado', 'ofrenávo'] : null }); }
      if (e.L) return null;
      if (c.tiene(a, t) && !c.tiene(vb)) c.paso(vb, `${va} ${s} ${a} · ${t}`, 'm/s');
      else if (c.tiene(a, vb) && !e.T) c.paso(t, frena ? `(${va} − ${vb}) / ${a}` : `(${vb} − ${va}) / ${a}`, 's');
      else if (c.tiene(vb, t) && !e.A) c.paso(a, frena ? `(${va} − ${vb}) / ${t}` : `(${vb} − ${va}) / ${t}`, 'm/s²');
      else return falta(tema, [`un dato más de la etapa ${i} (aceleración, tiempo o velocidad)`, `peteĩ dato hetave etapa ${i}-gui (aceleración, tiempo térã velocidad)`]);
      if (c.mal) return c;
      if (c.v[vb] < -1e-9 || c.v[t] < 0 || c.v[a] < 0) return imposible(tema, 'con esos datos una etapa daría negativa: revisá el enunciado', 'umi dato reheve peteĩ etapa osẽta negativa: ehecha jey enunciado');
      c.paso(d, `(${va} + ${vb}) · ${t} / 2`, 'm', { porque: ['La velocidad cambia parejo: se usa el promedio.', 'Velocidad oñemoambue peteĩcha: ojeipuru promedio.'] });
      const r = simular(real.v, (frena ? -1 : 1) * c.v[a], c.v[t]);
      real = { x: real.x + r.x, v: r.v, t: real.t + c.v[t] };
    }
    D.push(d); T.push(t);
  }
  for (const p of l.pide) {
    const zona = `${p.antes.replace(/^.*[.¿]/, '')} ${p.cola}`;
    if (/\b(?:mientras|frenando|acelerando|al frenar|al acelerar|durante la|en la (?:primera|segunda|tercera|ultima)|primer|segund|tercer|ultim)\w*/.test(zona)) return duda(tema, 'preguntás por una sola parte: decime cuál y te la calculo aparte', 'reporandu peteĩ pehẽngue rehe: ere mávapa');
    if (p.que === 'distancia') { c.paso('d', D.join(' + '), 'm'); c.resultado('d', ['la distancia total', 'distancia total'], 'm'); }
    else if (p.que === 'tiempo') { c.paso('t', T.join(' + '), 's'); c.resultado('t', ['el tiempo total', 'tiempo total'], 's'); }
    else if (p.que === 'velocidad-media') { c.paso('d', D.join(' + '), 'm'); c.paso('t', T.join(' + '), 's'); c.paso('v_{m}', 'd / t', 'm/s'); c.resultado('v_{m}', 'v-media', 'm/s'); }
    else return null;
  }
  if (c.tiene('d')) c.prueba(...camina, real.x, c.v.d);
  if (c.tiene('t')) c.prueba('los tiempos de las etapas suman el total', 'etapa-kuéra tiempo ombojoapýramo ome’ẽ total', real.t, c.v.t);
  for (const s of ['fases', 'reaccion']) c.maneja.add(s);
  if (!/semaforo|descans|pausa|espera|se detiene (?:durante )?T/.test(l.s)) c.maneja.add('pausa');
  if (/\botros T\d/.test(l.s) && !/\botr[oa] |\botras /.test(l.s)) c.maneja.add('otro');
  return c;
}

/* ---------- «En el tercer segundo», «en el último segundo» ---------- */

const ORDINAL = { primer: 1, segundo: 2, tercer: 3, cuarto: 4, quinto: 5, sexto: 6, septimo: 7, octavo: 8, noveno: 9, decimo: 10, ultimo: 0 };
export function unSegundo(l) {
  const m = /(?:en|durante) (?:solo |solamente |unicamente )?el (primer|segundo|tercer|cuarto|quinto|sexto|septimo|octavo|noveno|decimo|ultimo) segundo\b/.exec(l.s);
  if (!m || l.pide.length !== 1 || !/^(?:distancia|caida|altura|tiempo)$/.test(l.pide[0].que) || !solo(l, m[1] === 'ultimo' ? 'VLAMT' : 'VLAM') || OTRO_TEMA.test(l.s) || /arriba|horizontal|\bfren/.test(l.s)) return null;
  const cae = CAE.test(l.s), n = ORDINAL[m[1]], [v] = l.de('V'), [h] = l.de('L'), as = l.de('A');
  if (l.de('V').length > 1 || l.de('L').length > 1 || as.length > 1) return null;
  // «Tarda 4 s en llegar. ¿Cuánto cae en el último segundo?»: ese tiempo tiene que ser el de todo el movimiento.
  const [t] = l.de('T');
  if (t && (l.de('T').length > 1 || h || l.pide[0].que === 'tiempo' || !/\b(?:tarda|tardo|demora|demoro|durante|dura|duro|cae|cayo|en|por|unos|total de|cayendo)\s*$/.test(l.antes(t, 24)) || /^ (?:despues|antes|mas tarde|luego)\b/.test(l.despues(t, 20)))) return null;
  const tema = cae ? 'caida-libre' : 'mruv', c = new Cuaderno(l, tema, ['un solo segundo', 'peteĩ segundo año']);
  c.maneja.add('parte');
  for (const q of l.de('M')) c.sobraDato(q, 'La masa no cambia nada en este problema.', 'Masa nomoambuéi mba’eve ko problema-pe.');
  if (v) { if (cae && !/abajo/.test(l.s)) return null; c.dato('v_{0}', v, 'm/s'); } else if (cae || REPOSO.test(l.s)) c.fija('v_{0}', 0, 'm/s', cae ? ['se suelta', 'ojepoi'] : ['parte del reposo', 'osẽ reposo-gui']); else return falta(tema, ['con qué velocidad empieza (o si parte del reposo)', 'mba’e velocidad-pe oñepyrũ (térã osẽpa reposo-gui)']);
  if (cae) ponerG(c, l); else if (as[0]) c.dato('a', as[0], 'm/s²'); else return falta(tema, ['la aceleración', 'aceleración']);
  const a = cae ? 'g' : 'a', A = c.v[a], V0 = c.v['v_{0}'];
  const pideT = l.pide[0].que === 'tiempo';
  if (pideT && (n !== 0 || !h || v)) return null;
  if (n === 0 && t) {
    c.dato('T', t, 's', { nota: ['todo el movimiento', 'opaite movimiento'] });
    if (c.v.T < 1) return imposible(tema, `todo dura ${ver(c.v.T)} s: menos de un segundo`, `odura ${ver(c.v.T)} s: sa’ive peteĩ segundo-gui`);
    c.paso('t_{1}', 'T − 1', 's', { porque: ['Un segundo antes del final.', 'Peteĩ segundo opa mboyve.'] });
    c.paso('x_{2}', `v_{0} · T + ½ · ${a} · T²`, 'm', { porque: ['Todo lo que recorre.', 'Opaite oguatáva.'] }); c.paso('x_{1}', `v_{0} · t_{1} + ½ · ${a} · t_{1}²`, 'm', { porque: ['Lo que ya llevaba un segundo antes.', 'Oguatáma va’ekue peteĩ segundo mboyve.'] });
    c.paso('d', 'x_{2} − x_{1}', 'm');
    c.prueba('sumando de a tramos cortitos solo ese segundo', 'ambojoapy rupi upe segundo año', simular(V0 + A * c.v['t_{1}'], A, 1).x, c.v.d);
  } else if (n === 0) {
    if (!cae) return null;
    // «Recorre 34,3 m en el último segundo. ¿Desde qué altura cayó?»: ese dato es solo el tramo final.
    if (h && (pideT || l.pide[0].que === 'altura') && !v) {
      c.dato('d', h, 'm', { nota: ['solo el último segundo', 'segundo ipaháva año'] });
      c.paso('T', '½ + d / g', 's', { porque: ['En el último segundo cae g · (T − ½).', 'Segundo ipahápe ho’a g · (T − ½).'] });
      if (c.v.T < 1) return imposible(tema, 'en un segundo de caída recorre más que eso: revisá el dato', 'peteĩ segundo-pe ho’a hetave: ehecha jey upe dato');
      if (pideT) c.resultado('T', ['lo que dura toda la caída', 'mboy tiempopa odura caída pukukue'], 's'); else { c.paso('h', '½ · g · T²', 'm'); c.resultado('h', 'h', 'm'); }
      c.prueba('sumando de a tramos cortitos solo ese segundo', 'ambojoapy rupi upe segundo año', simular(A * (c.v.T - 1), A, 1).x, h.si);
      return c;
    }
    if (!h) return falta(tema, ['la altura desde donde cae', 'altura ho’a haguégui']);
    const H = c.dato('h', h, 'm');
    c.paso('T', '(√(v_{0}² + 2 · g · h) − v_{0}) / g', 's', { porque: ['Primero, lo que tarda toda la caída.', 'Tenonderãite, mboy tiempopa otarda ho’apaite.'] });
    if (c.v.T < 1) return imposible(tema, `toda la caída dura ${ver(c.v.T)} s: menos de un segundo`, `caída pukukue odura ${ver(c.v.T)} s: sa’ive peteĩ segundo-gui`);
    c.paso('t_{1}', 'T − 1', 's', { porque: ['Un segundo antes de llegar.', 'Peteĩ segundo og̃uahẽ mboyve.'] });
    c.paso('h_{1}', 'v_{0} · t_{1} + ½ · g · t_{1}²', 'm', { porque: ['Lo que ya había caído hasta ese momento.', 'Ho’ava’ekue upe jave peve.'] });
    c.paso('d', 'h − h_{1}', 'm');
    c.prueba('sumando de a tramos cortitos solo ese segundo', 'ambojoapy rupi upe segundo año', simular(V0 + A * c.v['t_{1}'], A, 1).x, H - simular(V0, A, c.v['t_{1}']).x);
  } else {
    if (h) return null;
    c.fija('t_{2}', n, 's', [`termina el segundo número ${n}`, `opa segundo ${n}ha`]); c.fija('t_{1}', n - 1, 's', ['empieza ese segundo', 'oñepyrũ upe segundo']);
    c.paso('x_{2}', `v_{0} · t_{2} + ½ · ${a} · t_{2}²`, 'm'); c.paso('x_{1}', `v_{0} · t_{1} + ½ · ${a} · t_{1}²`, 'm');
    c.paso('d', 'x_{2} − x_{1}', 'm', { porque: ['Lo recorrido hasta el final de ese segundo menos lo que ya llevaba.', 'Oguatáva upe segundo opa peve, oñemboguejývo ogueraháma va’ekue.'] });
    c.prueba('sumando de a tramos cortitos solo ese segundo', 'ambojoapy rupi upe segundo año', simular(V0 + A * (n - 1), A, 1).x, c.v.d);
  }
  c.resultado('d', [`lo que recorre en el ${m[1] === 'ultimo' ? 'último' : m[1]} segundo`, `oguatáva upe segundo-pe`], 'm');
  return c;
}

/* ---------- Dos instantes del mismo movimiento ---------- */

/** «Parte del reposo y a los 6 s va a 18 m/s. ¿Qué velocidad tendrá a los 10 s?» */
export function dosInstantes(l) {
  const vs = l.de('V'), ts = l.de('T');
  if (!solo(l, 'VTM') || !l.pide.length || OTRO_TEMA.test(l.s) || CAE.test(l.s) || /arriba|constante\b(?!.*aceler)/.test(l.s)) return null;
  const reposo = REPOSO.test(l.s.replace(REPOSO_FINAL, ' ')), frena = FRENA.test(l.s), para = l.pide.some(p => p.que === 'tiempo' && HASTA_PARAR.test(` ${p.cola}`));
  if (!(ts.length === 2 || (ts.length === 1 && para)) || vs.length !== (reposo ? 1 : 2)) return null;
  // El segundo tiempo tiene que estar en lo que se pregunta.
  const enPregunta = q => l.pide.some(p => new RegExp(`\\b${q.marca}\\b`).test(p.cola));
  if (enPregunta(ts[0]) || (ts[1] && !enPregunta(ts[1])) || !(reposo || /acelera(?!cion)|frena|aument/.test(l.s))) return null;
  const c = new Cuaderno(l, 'mruv', ['dos momentos del mismo movimiento', 'mokõi momento peteĩ movimiento-pe']);
  for (const q of l.de('M')) c.sobraDato(q, 'La masa no cambia nada en este problema.', 'Masa nomoambuéi mba’eve ko problema-pe.');
  if (reposo) c.fija('v_{0}', 0, 'm/s', ['parte del reposo', 'osẽ reposo-gui']); else c.dato('v_{0}', vs[0], 'm/s');
  c.dato('v_{1}', vs[reposo ? 0 : 1], 'm/s'); c.dato('t_{1}', ts[0], 's');
  if (ts[1]) c.dato('t_{2}', ts[1], 's');
  c.paso('a', '(v_{1} − v_{0}) / t_{1}', 'm/s²', { porque: ['La aceleración es la misma todo el tiempo.', 'Aceleración ha’e peteĩcha opa ára.'] });
  const A = c.v.a, V0 = c.v['v_{0}'];
  if (frena !== A < 0) return null;
  for (const p of l.pide) {
    const i = ts[1] && new RegExp(`\\b${ts[1].marca}\\b`).test(p.cola) ? 2 : 1;
    if (A < 0 && i === 2 && ts[1].si > -V0 / A) return duda('mruv', `para entonces ya se detuvo: frena del todo a los ${ver(-V0 / A)} s`, `upe jave opytáma: opyta ${ver(-V0 / A)} s-pe`);
    if (p.que === 'aceleracion') c.resultado('a', 'a', 'm/s²');
    else if (p.que === 'tiempo' && para && A < 0) { c.paso('t_{p}', '(0 − v_{0}) / a', 's', { porque: ['Cuando se detiene, la velocidad es 0.', 'Opyta jave, velocidad ha’e 0.'] }); c.resultado('t_{p}', ['el tiempo total hasta detenerse', 'tiempo total opyta peve'], 's'); }
    else if (/^velocidad(?:-final)?$/.test(p.que) && i === 2) { c.paso('v_{2}', 'v_{0} + a · t_{2}', 'm/s'); c.resultado('v_{2}', ['la velocidad en ese momento', 'velocidad upe jave'], 'm/s'); }
    else if (p.que === 'distancia') { c.paso(`d_{${i}}`, `v_{0} · t_{${i}} + ½ · a · t_{${i}}²`, 'm'); c.resultado(`d_{${i}}`, 'd', 'm'); }
    else return null;
  }
  for (const i of [1, 2]) if (c.tiene(`d_{${i}}`)) c.prueba(...camina, simular(V0, A, c.v[`t_{${i}}`]).x, c.v[`d_{${i}}`]);
  c.prueba('con esa aceleración llega a la velocidad del enunciado', 'upe aceleración reheve ohupyty velocidad enunciado-pegua', simular(V0, A, c.v['t_{1}']).v, c.v['v_{1}']);
  if (c.tiene('v_{2}')) c.prueba('la velocidad en ese momento coincide', 'velocidad upe jave ojojoguaite', simular(V0, A, c.v['t_{2}']).v, c.v['v_{2}']);
  if (c.tiene('t_{p}')) c.prueba('en ese tiempo la velocidad llega a 0', 'upe tiempo-pe velocidad og̃uahẽ 0-pe', simular(V0, A, c.v['t_{p}']).v + 1, 1);
  c.maneja.add('desfase');
  return c;
}

/* ---------- Ida y vuelta, eco y trueno, río, posición ---------- */

/** Va a una velocidad y vuelve a otra por el mismo camino. */
export function idaYVuelta(l) {
  const vs = l.de('V'), ls = l.de('L');
  if (vs.length !== 2 || ls.length > 1 || !solo(l, 'VLM') || OTRO_TEMA.test(l.s) || !/\bida y (?:la )?vuelta\b|\b(?:vuelve|volvio|regres\w+|retorn\w+)\b/.test(l.s) || !l.pide.every(p => /^(?:velocidad-media|tiempo|velocidad)$/.test(p.que)) || !l.pide.length) return null;
  if (l.pide.some(p => p.que === 'velocidad' && !/media|promedio/.test(p.frase))) return null;
  const c = new Cuaderno(l, 'mru', ['ida y vuelta', 'oho ha ou jey']);
  c.maneja.add('vuelta');
  c.dato('v_{1}', vs[0], 'm/s', { nota: ['ida', 'oho'] }); c.dato('v_{2}', vs[1], 'm/s', { nota: ['vuelta', 'ou jey'] });
  if (ls[0]) {
    if (/ida y (?:la )?vuelta(?: \w+){0,3} $|en total $/.test(l.antes(ls[0]))) return duda('mru', 'no me queda claro si esa distancia es de ida o de todo el viaje', 'nahesakãi upe distancia oho hag̃uápa año térã viaje pukukue');
    c.dato('d', ls[0], 'm', { nota: ['solo de ida', 'oho hag̃ua año'] });
    c.paso('t_{1}', 'd / v_{1}', 's'); c.paso('t_{2}', 'd / v_{2}', 's'); c.paso('t', 't_{1} + t_{2}', 's');
  } else if (l.pide.some(p => p.que === 'tiempo')) return falta('mru', ['la distancia', 'distancia']);
  for (const p of l.pide) {
    if (p.que === 'tiempo') c.resultado('t', ['el tiempo total', 'tiempo total'], 's');
    else { c.paso('v_{m}', ls[0] ? '2 · d / t' : '2 · v_{1} · v_{2} / (v_{1} + v_{2})', 'm/s', { porque: ['No es el promedio de las dos velocidades: en la parte lenta pasa más tiempo.', 'Ndaha’éi mokõive velocidad promedio: mbegue jave ohasa hetave tiempo.'] }); c.resultado('v_{m}', 'v-media', 'm/s'); }
  }
  const D = ls[0]?.si ?? 1000, total = D / vs[0].si + D / vs[1].si;
  if (c.tiene('v_{m}')) c.prueba('a esa velocidad se hace el mismo camino en el mismo tiempo', 'upe velocidad-pe ojejapo peteĩ tape peteĩ tiempo-pe', c.v['v_{m}'] * total, 2 * D);
  if (c.tiene('t')) c.prueba('sumando el tiempo de ida y el de vuelta', 'ombojoapývo tiempo oho ha ou jey', c.v.t, total);
  return c;
}

/** El trueno llega después del relámpago; el eco hace el camino dos veces. */
export function sonido(l) {
  const eco = /\becos?\b/.test(l.s), lejos = /\btruenos?\b|\brelampago|\brayo\b|\bestampido\b|\bexplosion\b|fuegos? artificial/.test(l.s) && /\b(?:oye|oyen|oyo|oir|escuch\w+|trueno|sonido|estampido)\b/.test(l.s);
  if (eco === lejos || !solo(l, 'VTL') || l.pide.length !== 1 || OTRO_TEMA.test(l.s)) return null;
  const vs = l.de('V'), ts = l.de('T'), ls = l.de('L');
  if (vs.length > 1 || ts.length + ls.length !== 1) return null;
  const c = new Cuaderno(l, 'mru', eco ? ['el eco', 'eco'] : ['el trueno', 'ára sunu']);
  c.maneja.add('sonido'); c.maneja.add('desfase'); c.maneja.add('vuelta');
  if (vs[0]) c.dato('v', vs[0], 'm/s'); else { c.fija('v', 340, 'm/s', ['velocidad del sonido en el aire', 'sonido velocidad aire-pe']); c.supone('Tomé 340 m/s para la velocidad del sonido en el aire.', 'Aipyhy 340 m/s sonido velocidad ramo aire-pe.'); }
  if (/^(?:distancia|alcance)$/.test(l.pide[0].que) && ts[0]) {
    c.dato('t', ts[0], 's');
    c.paso('d', eco ? 'v · t / 2' : 'v · t', 'm', { porque: eco ? ['El sonido va y vuelve: ese tiempo es de ida y vuelta.', 'Sonido oho ha ou jey: upe tiempo ha’e mokõivéva.'] : ['La luz llega casi al instante: ese tiempo es el del sonido.', 'Tesape og̃uahẽ voi: upe tiempo ha’e sonido mba’e.'] });
    c.resultado('d', 'd', 'm'); c.prueba('el sonido tarda eso en recorrerlo', 'sonido otarda upéva oguata hag̃ua', (eco ? 2 : 1) * c.v.d / c.v.v, ts[0].si);
  } else if (l.pide[0].que === 'tiempo' && ls[0]) {
    c.dato('d', ls[0], 'm');
    c.paso('t', eco ? '2 · d / v' : 'd / v', 's', { porque: eco ? ['El sonido va y vuelve: recorre dos veces la distancia.', 'Sonido oho ha ou jey: oguata mokõi jey distancia.'] : null });
    c.resultado('t', 't', 's'); c.prueba('en ese tiempo el sonido recorre el camino', 'upe tiempo-pe sonido oguata upe tape', c.v.v * c.v.t, (eco ? 2 : 1) * ls[0].si);
  } else return null;
  return c;
}

/** Bote a favor o en contra de la corriente. */
export function corriente(l) {
  if (!/\b(?:rio|arroyo)\b|\bcorriente\b/.test(l.s) || !/\b(?:lancha|bote|canoa|barco|nadador\w*|nada|nadando|rema\w*|balsa|kayak|embarcacion|agua quieta|aguas quietas|agua tranquila)\b/.test(l.s) || !solo(l, 'VTLM') || OTRO_TEMA.test(l.s) || !l.pide.length) return null;
  if (/\bperpendicular|\borilla opuesta|\bcruza\w*\b|la otra orilla/.test(l.s)) return duda('mru', 'cruza el río de costado: ahí las velocidades se suman en ángulo, no de frente', 'ohasa rio ijykére: upépe velocidad-kuéra ojejoapy ángulo-pe');
  const vs = l.de('V'), [t] = l.de('T'), [d] = l.de('L');
  if (vs.length !== 2 || l.de('T').length > 1 || l.de('L').length > 1) return null;
  const deCorriente = vs.find(q => /(?:corriente|rio|agua)(?: \w+){0,4} $/.test(l.antes(q)) && !/(?:agua|aguas) (?:quieta|tranquila)s?(?: \w+){0,4} $/.test(l.antes(q)));
  if (!deCorriente) return duda('mru', 'no distingo cuál es la velocidad de la corriente', 'ndaikuaái máva corriente velocidad');
  const baja = /\b(?:rio|corriente|aguas?) abajo\b|a favor de la corriente|con la corriente|en el sentido de la corriente/.test(l.s), sube = /\b(?:rio|corriente|aguas?) arriba\b|contra (?:de )?la corriente|en contra/.test(l.s);
  if (baja === sube) return duda('mru', 'no me queda claro si va a favor o en contra de la corriente', 'nahesakãi ohópa corriente ndive térã corriente rovái');
  const c = new Cuaderno(l, 'mru', ['con corriente', 'corriente ndive']);
  c.maneja.add('corriente');
  const vb = c.dato('v_{b}', vs.find(q => q !== deCorriente), 'm/s', { nota: ['en agua quieta', 'y kirirĩme'] }), vc = c.dato('v_{c}', deCorriente, 'm/s', { nota: ['de la corriente', 'corriente mba’e'] });
  if (sube && vc >= vb) return imposible('mru', 'la corriente es tan rápida como el bote: no llega a avanzar', 'corriente ipya’e canoa-icha: ndohói tenonde');
  c.paso('v', baja ? 'v_{b} + v_{c}' : 'v_{b} − v_{c}', 'm/s', { porque: baja ? ['A favor, la corriente lo ayuda.', 'Corriente ndive, oipytyvõ chupe.'] : ['En contra, la corriente lo frena.', 'Corriente rovái, ojoko chupe.'] });
  if (t) c.dato('t', t, 's'); if (d) c.dato('d', d, 'm');
  for (const p of l.pide) {
    if (p.que === 'velocidad') c.resultado('v', ['la velocidad respecto de la orilla', 'velocidad orilla-gui'], 'm/s');
    else if (p.que === 'tiempo') { if (!d || t) return d ? null : falta('mru', ['la distancia', 'distancia']); c.paso('t', 'd / v', 's'); c.resultado('t', 't', 's'); }
    else if (p.que === 'distancia') { if (!t || d) return t ? null : falta('mru', ['el tiempo', 'tiempo']); c.paso('d', 'v · t', 'm'); c.resultado('d', 'd', 'm'); }
    else return null;
  }
  const T = c.v.t ?? 1;
  c.prueba('lo que avanza solo más lo que lo lleva la corriente', 'oguatáva ha’eño ha corriente ogueraháva', vb * T + (baja ? vc : -vc) * T, c.v.v * T);
  if (c.tiene('d', 't')) c.prueba(...camina, simular(c.v.v, 0, c.v.t).x, c.v.d);
  return c;
}

/** x = x₀ + v · t */
export function posicion(l) {
  if (!l.pide.length || !l.pide.every(p => p.que === 'posicion') || !solo(l, 'VTL') || OTRO_TEMA.test(l.s) || CAE.test(l.s) || FRENA.test(l.s) || !(CONSTANTE.test(l.s) || /rectilineo uniforme/.test(l.s))) return null;
  const [v] = l.de('V'), [t] = l.de('T'), [x0] = l.de('L');
  if (l.de('V').length !== 1 || l.de('L').length > 1 || l.de('T').length > 1) return null;
  if (!t) return falta('mru', ['el tiempo', 'tiempo']);
  if (/sentido negativo|hacia la izquierda|hacia el origen/.test(l.s)) return duda('mru', 'va hacia el lado negativo: aclarame los signos', 'oho negativo gotyo: ere porã umi signo');
  if (x0 && !/(?:posicion|x0?|origen)(?: \w+){0,3} ?=? ?(?:de )?$/.test(l.antes(x0)) && !/^ (?:del|de) origen/.test(l.despues(x0))) return null;
  const c = new Cuaderno(l, 'mru', ['posición', 'posición']);
  if (x0) c.dato('x_{0}', x0, 'm', { nota: ['donde empieza', 'oñepyrũháme'] }); else { c.fija('x_{0}', 0, 'm', ['el origen', 'origen']); if (!/\borigen\b/.test(l.s)) c.supone('Tomé que sale desde el origen (x_{0} = 0).', 'Aipyhy osẽha origen-gui (x_{0} = 0).'); }
  c.dato('v', v, 'm/s'); c.dato('t', t, 's');
  c.paso('x', 'x_{0} + v · t', 'm'); c.resultado('x', ['la posición', 'posición'], 'm');
  c.prueba(...camina, c.v['x_{0}'] + simular(v.si, 0, t.si).x, c.v.x);
  return c;
}
