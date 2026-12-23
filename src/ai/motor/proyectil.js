// Movimiento parabólico (oblicuo, horizontal, desde una altura) y movimiento
// circular. Igual que en cinematica.js: cada función entiende o deja pasar.
import { Cuaderno, derivar, duda, falta, imposible, simular, ver } from './nucleo.js';
import { ponerG, gravedadDe } from './cinematica.js';

const LANZA = /\b(?:lanz\w+|arroj\w+|tir[aoe]\w*|dispar\w+|pate\w+|sale\w*|sali\w+|golpe\w+|proyectil|parabol\w+|oblicu\w+|chut\w+|salt\w*|despeg\w+|impuls\w+|avent\w+|chorro|manguera|flecha|bala)\b/;
const HORIZONTAL = /horizontalmente|(?:tiro|lanzamiento|disparo) horizontal|velocidad (?:inicial )?horizontal|(?:lanz\w+|arroj\w+|tir\w+|dispar\w+|sale|pate\w+)(?: \w+){0,6} horizontal\b/;
const DESDE_MESA = /(?:rueda|rod\w+|desliza|resbala|sale|cae|se cae|empuj\w+)(?: \w+){0,8} (?:de|por|del borde de|desde) (?:una |la |el borde de (?:la|una) )?mesa|borde de (?:la|una) mesa/;
const NAVE = /\b(?:avion|avioneta|helicoptero|dron|globo)\b(?!(?: \w+){0,4} (?:detenid|quiet|suspendid|inmovil|parad|estacionad|flota|sub|asciend|elev|baj|desciend))/;
const NO = /fuerza|empuj|arrastr|rozamiento|friccion|polea|energia|trabajo|potencia|resorte|\bpresion|palanca|torque|equilibr|plano inclinado|carretilla|circular|circunferencia|\bvuelta|onda|\bluz\b|refrac|reflej/;
const ALTURA_SALIDA = /(?:desde|edificio|torre|mesa|puente|acantilado|terraza|techo|balcon|azotea|ventana|colina|barranco|muro|plataforma|trampolin|altura|vuela(?: \w+){0,6} a|a|de)(?: \w+){0,6}\s*$/;

const quiereAlto = l => l.pide.some(p => /^(?:altura-maxima|altura)$/.test(p.que));

/** «12 m/s en horizontal y 16 m/s en vertical»: las componentes ya vienen dadas. */
function componentesDadas(l) {
  const vs = l.de('V');
  if (vs.length !== 2 || !l.datos.every(q => q.letra === 'V' || q === gravedadDe(l).q)) return null;
  const de = (q, re) => re.test(l.despues(q, 18)) || re.test(l.antes(q, 24));
  const x = vs.find(q => /^ (?:en |de )?(?:la )?horizontal/.test(l.despues(q)) || /(?:horizontal(?: \w+){0,2} |\bv?x ?[=:]? ?)$/.test(l.antes(q))), y = vs.find(q => q !== x && (de(q, /vertical/) || /\bv?y ?[=:]? ?$/.test(l.antes(q).replace(/ y (?=v?y)/, ' '))));
  if (!x || !y) return null;
  const c = new Cuaderno(l, 'movimiento-parabolico', ['con las componentes', 'componente-kuéra reheve']);
  const vx = c.dato('v_{x}', x, 'm/s', { nota: ['horizontal', 'horizontal'] }), vy = c.dato('v_{0y}', y, 'm/s', { nota: ['vertical', 'vertical'] }), g = ponerG(c, l);
  if (vx <= 0 || vy <= 0) return null;
  for (const p of l.pide) {
    if (/^velocidad(?:-inicial)?$/.test(p.que)) { c.paso('v_{0}', '√(v_{x}² + v_{0y}²)', 'm/s', { porque: ['Las dos partes forman un triángulo rectángulo.', 'Mokõive pehẽngue ojapo triángulo rectángulo.'] }); c.resultado('v_{0}', 'v-inicial', 'm/s'); }
    else if (p.que === 'angulo') { c.paso('θ', 'arctan(v_{0y} / v_{x})', '°'); c.resultado('θ', 'angulo', '°'); }
    else if (p.que === 'tiempo' && !/altura maxima|subi/.test(p.cola)) { c.paso('T', '2 · v_{0y} / g', 's'); c.resultado('T', ['el tiempo de vuelo', 'tiempo de vuelo'], 's'); }
    else if (p.que === 'altura-maxima') { c.paso('H_{máx}', 'v_{0y}² / (2 · g)', 'm'); c.resultado('H_{máx}', 'Hmax', 'm'); }
    else if (/^(?:alcance|distancia)$/.test(p.que)) { c.paso('T', '2 · v_{0y} / g', 's', { porque: ['Tarda lo mismo en subir que en bajar.', 'Otarda peteĩcha ojupi ha oguejy hag̃ua.'] }); c.paso('R', 'v_{x} · T', 'm'); c.resultado('R', 'alcance', 'm'); }
    else return null;
  }
  const s = simular(vy, -g, 2 * vy / g);
  c.prueba('sumando la subida y la bajada de a tramitos, vuelve al suelo', 'ambojoapy rupi ojupíva ha oguejýva, ojevy yvýpe', s.x + 1, 1);
  if (c.tiene('v_{0}') && c.tiene('θ')) c.prueba('con esa velocidad y ese ángulo salen las mismas partes', 'upe velocidad ha ángulo reheve osẽ umi pehẽngue', c.v['v_{0}'] * Math.cos(c.v['θ'] * Math.PI / 180), vx);
  if (c.tiene('R')) c.prueba('el alcance coincide sumando de a tramitos', 'alcance ojojoguaite', simular(vx, 0, 2 * vy / g).x, c.v.R);
  return c;
}

export function parabolico(l) {
  const gs = l.de('G').filter(q => !/°c|celsius/.test(q.unidad)), vs = l.de('V'), ls = l.de('L'), ts = l.de('T');
  if (!l.datos.every(q => 'GVLTAM'.includes(q.letra)) || !l.pide.length || NO.test(l.s)) return null;
  // Una rampa solo si salta desde ella: lo que baja rodando es otro tema.
  if (/\brampa\b/.test(l.s) && !/\b(?:salt|aterriz|despeg|vuel|vol)\w*/.test(l.s)) return null;
  if (vs.length === 2 && !gs.length) { const dadas = componentesDadas(l); if (dadas) return dadas; }
  // «alcance máximo» sin ángulo: es a 45°.
  const maximo = !gs.length && vs.length === 1 && !ls.length && !ts.length && l.pide.length === 1 && l.pide[0].que === 'alcance' && /alcance maximo|maximo alcance|mas lejos/.test(l.pide[0].frase);
  const horizontal = !maximo && (HORIZONTAL.test(l.s) && !gs.length) || (gs.length === 1 && gs[0].si === 0) || (!gs.length && (NAVE.test(l.s) && /suelt\w*|solt\w*|dej\w* caer|lanza\w*|arroja|cae/.test(l.s) || DESDE_MESA.test(l.s)) && (vs.length || l.pide.some(p => /^velocidad/.test(p.que)) || ls.length > 1));
  const pideAngulo = l.pide.some(p => p.que === 'angulo');
  // «formando un ángulo con la horizontal», sin decir cuál.
  if (!horizontal && !gs.length && !pideAngulo && !maximo) return /\bangulo\b|\bparabol\w+|\boblicu\w+/.test(l.s) && LANZA.test(l.s) && vs.length <= 1 && !l.contadores.length && l.pide.every(p => /^(?:alcance|distancia|altura|altura-maxima|tiempo|velocidad|velocidad-final|velocidad-inicial|posicion|componentes)$/.test(p.que)) ? falta('movimiento-parabolico', ['el ángulo', 'ángulo']) : null;
  if (!horizontal && !LANZA.test(l.s) && !(gs.length && vs.length)) return null;
  if (gs.length > 1 || vs.length > 1 || ts.length > 1) return componentesDadas(l) ?? duda('movimiento-parabolico', 'hay más de un lanzamiento en el enunciado: pasame uno por vez', 'oĩ hetave lanzamiento enunciado-pe: eme’ẽ chéve peteĩ teĩ');
  const gq = gravedadDe(l).q;
  if (l.de('A').some(q => q !== gq)) return null;
  if (l.contadores.some(x => !x.inofensivo && !/^angulos$/.test(x.que))) return null;
  // «30° por debajo de la horizontal»: la velocidad vertical arranca hacia abajo.
  const bajo = /\b(?:debajo|abajo) (?:de|con) la horizontal\b|\bbajo la horizontal\b|\bG\d (?:\w+ ){0,2}hacia abajo\b|\bhacia abajo (?:\w+ ){0,4}G\d|\bdepresion\b/.test(l.s);
  // «60° con la vertical»: el cuaderno mide desde la horizontal.
  const deVertical = Boolean(gs[0]) && /(?:con|respecto (?:a|de)|desde|medid[oa] (?:con|desde)) la vertical/.test(l.s);
  const ang = horizontal ? 0 : maximo ? 45 : deVertical ? 90 - gs[0].si : gs[0]?.si;
  if (ang !== undefined && (ang < 0 || ang > 90)) return imposible('movimiento-parabolico', `un ángulo de ${ver(ang)}° no sirve para este tipo de lanzamiento: tiene que estar entre 0° y 90°`, `ángulo ${ver(ang)}° ndovaléi ko lanzamiento-pe g̃uarã: 0° ha 90° apytépe va’erã`);
  const pasarALaHorizontal = () => duda('movimiento-parabolico', 'el ángulo está medido desde la vertical: pasalo a la horizontal (90° menos ese ángulo) y volvé a escribirme', 'ángulo oñemedi vertical-gui: embohasa horizontal-pe (90° − upe ángulo) ha ehai jey');
  if (deVertical && bajo) return pasarALaHorizontal();

  const v0Dada = () => vs.length === 1 && !ts.length && (horizontal || gs.length === 1);
  // Qué es cada longitud.
  const rol = {};
  for (const q of ls) {
    const a = l.antes(q, 70), d = l.despues(q, 40);
    let k = null;
    // «¿en qué instante pasa a L de altura?»: un punto del camino, no la salida.
    // «¿qué altura tiene cuando avanzó 10 m?»: hasta dónde llegó en horizontal, no de dónde sale.
    if (l.pide.length === 1 && l.pide[0].que === 'altura' && (/(?:avanz\w+|recorr\w+)(?: \w+){0,3}\s*$/.test(a) || /^ (?:de (?:distancia|recorrido) )?(?:en (?:la )?)?horizontal/.test(d))) k = 'x';
    // «desde un techo que está a 3 m del suelo»: de ahí sale, no es adonde tiene que llegar.
    else if (/\b(?:desde|parad[oa] en|subid[oa] a|encima de) (?:un|una|el|la|lo alto de)(?: \w+){1,6} que (?:esta|queda|tiene|mide|se encuentra)(?: \w+){0,3} $/.test(a)) k = 'h0';
    // «cae en una terraza 5 m más alta», «en un valle 10 m más abajo».
    else if (/^ mas (?:alt[oa]|arriba)\b/.test(d) || (/(?:cae|caer|cayo|aterriz\w+|impact\w+|llega|pega|queda)(?: \w+){0,2} (?:en|sobre|al?) (?:el |la |un |una )?(?:techo|terraza|azotea|plataforma|balcon|muro|colina|loma|mesa)(?: \w+){0,6}\s*$/.test(a) && /^ de (?:altura|alto)\b/.test(d))) k = 'hf';
    else if (/^ (?:mas abajo|mas baj[oa]|por debajo)\b/.test(d)) k = 'h0';
    else if (/(?:pasa|esta|estara|alcanza|llega|se encuentra|pasara)(?: \w+){0,3} (?:a|por)(?: los| una)?(?: altura)?(?: de)?\s*$/.test(a) && (/^ (?:de (?:altura|alto)|del suelo|sobre el suelo)/.test(d) || /altura(?: de)?\s*$/.test(a)) && l.pide.some(p => /^(?:tiempo|velocidad)$/.test(p.que))) k = 'y';
    else if (/altura maxima(?: \w+){0,3}\s*$|maxima altura(?: \w+){0,2}\s*$/.test(a)) k = 'H';
    else if (/^ (?:de (?:altura|alto)|del suelo|sobre el suelo)/.test(d) && !/alcanz\w+|lleg\w+|sub\w+/.test(a.slice(-22))) k = 'h0';
    // Lo último que se nombra manda: «desde L de altura cae a L del pie».
    else if (/(?:cae|cayo|caiga|caer|aterriz\w+|impact\w+|pega)(?: \w+){0,2} a (?:una distancia (?:horizontal )?de )?$/.test(a) || /^ (?:del pie|de la base|del borde)/.test(d)) k = 'R';
    else if (/(?:alcance(?: \w+){0,3}|(?:cae|cayo|caiga|caer|lleg\w+|aterriz\w+|pica|recorr\w+|avanz\w+|alcanz\w+|impact\w+|toc\w+)(?: \w+){0,7}|distancia(?: horizontal)?(?: \w+){0,3}|hasta|lejos|arco (?:esta|que esta)(?: \w+)?|a)\s*$/.test(a) && !/(?:desde|altura|edificio|torre|mesa|puente|acantilado|terraza|vuela)(?: \w+){0,4}\s*$/.test(a)) k = /altura/.test(a.slice(-14)) ? 'h0' : 'R';
    else if (ALTURA_SALIDA.test(a)) k = 'h0';
    if (/\b(?:pared|muro|muralla|arco|porteria|postes?|palos|travesano|barrera|red|valla|arbol|ese lugar)\b/.test(`${a.slice(-30)} ${d.slice(0, 34)}`) && k !== 'h0') k = 'x';
    // «El travesaño está a 2,44 m y el arco a 30 m»: el travesaño dice la altura y el arco, la distancia.
    if (/\b(?:travesano|larguero)(?: \w+){0,2} a $/.test(a) && ls.some(o => o !== q && /\b(?:arco|porteria|postes?|palos)(?: \w+){0,3} a $/.test(l.antes(o, 40)))) { if (rol.pared) return null; rol.pared = q; continue; }
    // «una muralla de 6 m de altura»: su altura solo dice si la pasa por encima.
    if (/\b(?:pared|muro|muralla|arco|barrera|red|valla|arbol|travesano)(?: \w+){0,2} de $/.test(a) || (/\b(?:pared|muralla|muro|arco|valla|red)\b/.test(a.slice(-22)) && /^ de (?:altura|alto)/.test(d))) k = 'pared';
    if (!k || rol[k]) return duda('movimiento-parabolico', 'hay una distancia que no sé si es la altura de salida, la altura máxima o el alcance', 'oĩ peteĩ distancia ha ndaikuaái ha’épa altura osẽha, altura máxima térã alcance');
    rol[k] = q;
  }
  const pasaPor = rol.x && l.pide.length === 1 && l.pide[0].que === 'altura' && !rol.R && !rol.H && v0Dada();
  if (rol.x && !pasaPor) return duda('movimiento-parabolico', 'hay un obstáculo en el camino: probalo en el simulador «Reto de la pared», ahí se ve si pasa', 'oĩ peteĩ obstáculo tapépe: eha’ã simulador-pe, upépe ojehecha ohasápa');
  const [v] = vs, [t] = ts;
  const c = new Cuaderno(l, 'movimiento-parabolico', null);
  if (deVertical && (rol.y || rol.hf)) return pasarALaHorizontal();
  if (rol.y) {
    // Instantes en que pasa por una altura: dos, uno subiendo y otro bajando.
    if (!v || !gs[0] || t || rol.h0 || rol.R || rol.H || !l.pide.every(p => p.que === 'tiempo') || l.pide.length > 1) return duda('movimiento-parabolico', 'hay una altura en el medio del camino: decime una sola pregunta por vez', 'oĩ peteĩ altura tape mbytépe: ere peteĩ porandu');
    const v0 = c.dato('v_{0}', v, 'm/s'); c.dato('θ', gs[0], '°'); c.dato('y', rol.y, 'm'); const gg = ponerG(c, l);
    c.paso('v_{0y}', 'v_{0} · sen θ', 'm/s');
    const alto = c.v['v_{0y}'] ** 2 / (2 * gg);
    if (rol.y.si > alto * (1 + 1e-9)) return imposible('movimiento-parabolico', `sube como máximo ${ver(alto)} m: nunca llega a ${ver(rol.y.si)} m`, `ojupi ${ver(alto)} m año: araka’eve nog̃uahẽi ${ver(rol.y.si)} m-pe`);
    c.paso('t_{1}', '(v_{0y} − √(v_{0y}² − 2 · g · y)) / g', 's', { porque: ['Cuando pasa subiendo.', 'Ohasa jave ojupívo.'] }); c.paso('t_{2}', '(v_{0y} + √(v_{0y}² − 2 · g · y)) / g', 's', { porque: ['Cuando pasa de nuevo, bajando.', 'Ohasa jey jave, oguejývo.'] });
    c.resultado('t_{1}', ['el instante en que pasa subiendo', 'ohasa jave ojupívo'], 's'); c.resultado('t_{2}', ['el instante en que pasa bajando', 'ohasa jave oguejývo'], 's');
    for (const s of ['t_{1}', 't_{2}']) c.prueba('en ese instante está a esa altura', 'upe jave oĩ upe altura-pe', simular(v0 * Math.sin(gs[0].si * Math.PI / 180), -gg, c.v[s]).x, rol.y.si);
    return c;
  }
  for (const q of l.de('M')) c.sobraDato(q, 'La masa no cambia nada en este problema.', 'Masa nomoambuéi mba’eve ko problema-pe.');
  if (rol.hf) {
    // Termina más arriba de donde salió.
    if (!v || !gs[0] || t || rol.R || rol.H || rol.x || bajo || !l.pide.every(p => /^(?:tiempo|alcance|distancia|velocidad|velocidad-final)$/.test(p.que))) return duda('movimiento-parabolico', 'cae en un lugar más alto que la salida: preguntame el tiempo, la distancia o la velocidad de llegada', 'ho’a peteĩ tenda yvatevévape: eporandu tiempo, distancia térã velocidad og̃uahẽha');
    const v0 = c.dato('v_{0}', v, 'm/s'), a = gs[0].si * Math.PI / 180; c.dato('θ', gs[0], '°');
    if (rol.h0) { c.dato('h_{0}', rol.h0, 'm'); c.dato('h_{f}', rol.hf, 'm', { nota: ['donde cae', 'ho’aháme'] }); } else c.dato('h_{f}', rol.hf, 'm', { nota: ['donde cae', 'ho’aháme'] });
    const gg = ponerG(c, l), dif = rol.hf.si - (/^ mas (?:alt|arriba)/.test(l.despues(rol.hf, 40)) ? 0 : rol.h0?.si ?? 0), sube = (v0 * Math.sin(a)) ** 2 / (2 * gg);
    if (dif <= 0) return null;
    if (sube < dif) return imposible('movimiento-parabolico', `sube como máximo ${ver(sube)} m: no llega a ese lugar`, `ojupi ${ver(sube)} m año: ndog̃uahẽi upe tendápe`);
    if (rol.h0 && dif !== rol.hf.si) c.paso('H', 'h_{f} − h_{0}', 'm', { porque: ['Cuánto más arriba termina.', 'Mboýpa yvateve opa.'] }); else { if (rol.h0) return null; c.v.H = dif; }
    const s = c.tiene('H') && rol.h0 ? 'H' : 'h_{f}';
    c.paso('v_{x}', 'v_{0} · cos θ', 'm/s'); c.paso('v_{0y}', 'v_{0} · sen θ', 'm/s');
    c.paso('T', `(v_{0y} + √(v_{0y}² − 2 · g · ${s})) / g`, 's', { porque: ['Pasa dos veces por esa altura: cae ahí en la segunda, bajando.', 'Ohasa mokõi jey upe altura rupi: ho’a upépe mokõihápe, oguejývo.'] });
    for (const p of l.pide) {
      if (p.que === 'tiempo') c.resultado('T', ['el tiempo de vuelo', 'tiempo de vuelo'], 's');
      else if (/^(?:alcance|distancia)$/.test(p.que)) { c.paso('R', 'v_{x} · T', 'm'); c.resultado('R', 'alcance', 'm'); }
      else { c.paso('v_{y}', 'v_{0y} − g · T', 'm/s'); c.paso('v', '√(v_{x}² + v_{y}²)', 'm/s'); c.resultado('v', 'v-llegada', 'm/s'); }
    }
    c.prueba('en ese tiempo está justo a esa altura', 'upe tiempo-pe oĩ upe altura-pe', simular(v0 * Math.sin(a), -gg, c.v.T).x, dif);
    return c;
  }
  const g = gravedadDe(l).g, h = rol.h0?.si ?? 0;
  const deTodoElVuelo = t && /(?:tard\w+|demor\w+|en (?:caer|llegar)|vuelo|en el aire|lleg\w+|cae|toc\w+)/.test(`${l.antes(t, 45)} ${l.despues(t, 35)}`) && !/a los\s*$|despues de\s*$|luego de\s*$|al cabo de\s*$/.test(l.antes(t));
  if (maximo) c.maneja.add('extremo');
  if (bajo) { c.maneja.add('bajo-horizontal'); if (!rol.h0) return falta('movimiento-parabolico', ['la altura desde donde sale', 'altura osẽha']); if (quiereAlto(l)) return null; }
  if (NAVE.test(l.s) && /metros antes/.test(l.s)) c.maneja.add('comparar');
  if (/los dos angulos/.test(l.s)) c.maneja.add('otro');
  if (v) c.dato('v_{0}', v, 'm/s');
  if (ang !== undefined) { if (deVertical) { c.dato('α', gs[0], '°', { nota: ['medido desde la vertical', 'oñemedi vertical guive'] }); c.paso('θ', '90 − α', '°', { porque: ['Lo pasamos a la horizontal: entre las dos hay 90°.', 'Ñambohasa horizontal-pe: mokõive apytépe oĩ 90°.'] }); } else if (gs[0]) c.dato('θ', gs[0], '°'); else if (maximo) c.fija('θ', 45, '°', ['a 45° es cuando llega más lejos', '45°-pe og̃uahẽ mombyryve']); else c.fija('θ', 0, '°', ['sale horizontal', 'osẽ horizontal']); }
  if (rol.h0) c.dato('h_{0}', rol.h0, 'm'); if (rol.R) c.dato('R', rol.R, 'm'); if (rol.H) c.dato('H_{máx}', rol.H, 'm');
  if (t) c.dato(deTodoElVuelo ? 'T' : 't', t, 's');
  ponerG(c, l);
  const quiere = re => l.pide.some(p => re.test(p.que));
  const pideV0 = p => p.que === 'velocidad-inicial' || (/^velocidad/.test(p.que) && !v);

  // Datos que faltan: se consigue v₀, θ o h₀ con los que hay.
  if (!v) {
    if (!horizontal && ang === undefined && rol.R && c.tiene('T') && !h && !rol.H && l.pide.every(p => /^(?:velocidad|velocidad-inicial|angulo)$/.test(p.que))) {
      // Con el alcance y el tiempo salen las dos partes de la velocidad.
      c.paso('v_{x}', 'R / T', 'm/s', { porque: ['Lo horizontal va siempre igual.', 'Horizontal oho peteĩcha.'] }); c.paso('v_{0y}', 'g · T / 2', 'm/s', { porque: ['Tarda la mitad del tiempo en subir.', 'Ojupi hag̃ua otarda tiempo mbyte.'] });
      for (const p of l.pide) if (p.que === 'angulo') { c.paso('θ', 'arctan(v_{0y} / v_{x})', '°'); c.resultado('θ', 'angulo', '°'); } else { c.paso('v_{0}', '√(v_{x}² + v_{0y}²)', 'm/s'); c.resultado('v_{0}', 'v-inicial', 'm/s'); }
      c.prueba('con esas dos partes vuelve al suelo en ese tiempo', 'umi mokõi pehẽngue reheve ojevy yvýpe upe tiempo-pe', simular(c.v['v_{0y}'], -g, c.v.T).x + 1, 1); c.prueba('y llega a esa distancia', 'ha og̃uahẽ upe distancia-pe', c.v['v_{x}'] * c.v.T, rol.R.si);
      return c;
    }
    if (horizontal && rol.R && (h || c.tiene('T'))) { if (!c.tiene('T')) c.paso('T', '√(2 · h_{0} / g)', 's', { porque: ['Lo que tarda en caer: no depende de la velocidad horizontal.', 'Mboy tiempopa ho’a: nodependéi velocidad horizontal-gui.'] }); c.paso('v_{0}', 'R / T', 'm/s'); }
    else if (!horizontal && ang > 0 && rol.R && !h) { if (ang >= 90) return imposible('movimiento-parabolico', 'a 90° sube y baja en el mismo lugar: no tiene alcance', '90°-pe ojupi ha oguejy peteĩ hendápe: ndoguerekói alcance'); c.paso('v_{0}', '√(R · g / sen(2 · θ))', 'm/s'); }
    else if (!horizontal && ang > 0 && rol.H && !h) c.paso('v_{0}', '√(2 · g · H_{máx}) / sen θ', 'm/s');
    else if (!horizontal && ang > 0 && c.tiene('T') && !h) c.paso('v_{0}', 'g · T / (2 · sen θ)', 'm/s');
    else if (horizontal && !quiere(/^velocidad/) && (h || c.tiene('T')) && l.pide.every(p => p.que === 'tiempo' || (p.que === 'altura' && c.tiene('T')))) { /* alcanza con la caída */ }
    else {
      // Con el ángulo, cualquiera de estos datos alcanza para saber cómo sale.
      const otros = !horizontal && ang > 0 && ang < 90 && !h ? [!l.pide.some(p => /^(?:alcance|distancia)$/.test(p.que)) && ['el alcance', 'alcance'], !quiereAlto(l) && ['la altura máxima', 'altura máxima'], !l.pide.some(p => p.que === 'tiempo') && ['el tiempo de vuelo', 'tiempo de vuelo']].filter(Boolean) : horizontal && h && !l.pide.some(p => /^(?:alcance|distancia)$/.test(p.que)) ? [['el alcance', 'alcance']] : [];
      return { ...falta('movimiento-parabolico', ['la velocidad con que sale', 'velocidad osẽ haguã'], ...otros), ...(otros.length ? { alguna: 1 } : {}) };
    }
  } else if (v.si <= 0) return imposible('movimiento-parabolico', 'con velocidad cero no hay lanzamiento', 'velocidad cero reheve ndaipóri lanzamiento');
  if (ang === undefined) {
    if (!v) return falta('movimiento-parabolico', ['la velocidad o el ángulo', 'velocidad térã ángulo']);
    if (h) return duda('movimiento-parabolico', 'buscar el ángulo saliendo desde una altura no sale con la fórmula del cuaderno', 'ojejuhu hag̃ua ángulo altura guive nosẽi fórmula cuaderno-pegua reheve');
    if (rol.R) {
      const s2 = rol.R.si * g / v.si ** 2;
      if (s2 > 1 + 1e-9) return imposible('movimiento-parabolico', `con ${ver(v.si)} m/s lo más lejos que llega (a 45°) es ${ver(v.si ** 2 / g)} m: no alcanza ${ver(rol.R.si)} m con ningún ángulo`, `${ver(v.si)} m/s reheve mombyryvéva (45°-pe) ha’e ${ver(v.si ** 2 / g)} m: ndohupytýi ${ver(rol.R.si)} m mba’eveichagua ángulo-pe`);
      c.paso('s', 'R · g / v_{0}²', '', { porque: ['Primero, cuánto tiene que valer el seno del doble del ángulo. Lo llamamos s.', 'Ñepyrũrã, mboýpa ovale va’erã pe seno ángulo doble rehegua. Ñambohéra s.'], formula: 's = sen(2 · θ) = R · g / v_{0}²', cifras: 3 });
      c.paso('θ_{1}', 'arcsen(s) / 2', '°'); c.paso('θ_{2}', '90 − θ_{1}', '°');
      if (l.pide.length > 1) return duda('movimiento-parabolico', 'hay dos ángulos posibles: elegí uno y preguntame lo demás', 'oĩ mokõi ángulo ikatúva: eiporavo peteĩ ha eporandu ambue');
      c.resultado('θ_{1}', 'angulo', '°', c.v['θ_{1}'], { otra: { sim: 'θ_{2}', valor: c.v['θ_{2}'] } });
      const R = a => v.si * Math.cos(a * Math.PI / 180) * 2 * v.si * Math.sin(a * Math.PI / 180) / g;
      c.prueba('con el primer ángulo llega a esa distancia', 'peteĩha ángulo reheve og̃uahẽ upe distancia-pe', R(c.v['θ_{1}']), rol.R.si); c.prueba('con cualquiera de los dos ángulos llega a esa distancia', 'oimeraẽva umi mokõi ángulo reheve og̃uahẽ upe distancia-pe', R(c.v['θ_{2}']), rol.R.si);
      c.lanzamiento = { v0: v.si, angle: c.v['θ_{1}'], g, h0: 0, R: rol.R.si };
      return c;
    }
    if (rol.H) {
      const s1 = Math.sqrt(2 * g * rol.H.si) / v.si;
      if (s1 > 1 + 1e-9) return imposible('movimiento-parabolico', `con ${ver(v.si)} m/s sube como máximo ${ver(v.si ** 2 / (2 * g))} m`, `${ver(v.si)} m/s reheve ojupi ${ver(v.si ** 2 / (2 * g))} m año`);
      c.paso('θ', 'arcsen(√(2 · g · H_{máx}) / v_{0})', '°');
      if (l.pide.length > 1) return null;
      c.resultado('θ', 'angulo', '°');
      c.prueba('con ese ángulo sube esa altura', 'upe ángulo reheve ojupi upe altura', (v.si * Math.sin(c.v['θ'] * Math.PI / 180)) ** 2 / (2 * g), rol.H.si);
      return c;
    }
    return falta('movimiento-parabolico', ['el ángulo, el alcance o la altura máxima', 'ángulo, alcance térã altura máxima']);
  }
  const conV = c.tiene('v_{0}');
  if (conV) {
    c.paso('v_{x}', 'v_{0} · cos θ', 'm/s', { porque: ['Lo horizontal no cambia: nadie empuja para el costado.', 'Horizontal noñemoambuéi: avave nomyañái ijyke gotyo.'] });
    c.paso('v_{0y}', bajo ? '0 − v_{0} · sen θ' : 'v_{0} · sen θ', 'm/s', { porque: bajo ? ['Sale hacia abajo: por eso lleva signo menos.', 'Osẽ iguy gotyo: upévare oguereko signo menos.'] : ['Lo vertical: la gravedad lo frena y después lo hace bajar.', 'Vertical: gravedad ojoko ha upéi omboguejy.'] });
  }
  if (pasaPor) {
    // Altura al pasar por una pared a distancia x: primero cuándo llega ahí.
    c.dato('x', rol.x, 'm');
    c.paso('t', 'x / v_{x}', 's', { porque: ['Cuándo llega a esa distancia.', 'Araka’épa og̃uahẽ upe distancia-pe.'] });
    c.paso('y', h ? 'h_{0} + v_{0y} · t − ½ · g · t²' : 'v_{0y} · t − ½ · g · t²', 'm');
    if (c.v.y < 0) return imposible('movimiento-parabolico', 'cae al suelo antes de llegar ahí', 'ho’a yvýpe og̃uahẽ mboyve upépe');
    if (rol.pared) {
      const alto = c.dato('h_{p}', rol.pared, 'm', { nota: ['lo que tiene que superar', 'ohasa va’erã hi’ári'] }), de = c.v.y - alto;
      c.cualitativo = de > 0 ? [`Pasa por encima de los ${ver(alto)} m: le sobran ${ver(de)} m.`, `Ohasa ${ver(alto)} m ári: hembýva ${ver(de)} m.`] : [`No pasa por encima de los ${ver(alto)} m: le faltan ${ver(-de)} m.`, `Ndohasái ${ver(alto)} m ári: ofalta ${ver(-de)} m.`];
    }
    c.resultado('y', ['la altura a la que pasa', 'altura ohasaha'], 'm');
    c.prueba('sumando el movimiento de a tramitos', 'ambojoapy rupi movimiento michĩmi', h + simular(c.v['v_{0y}'], -g, c.v.t).x, c.v.y); c.prueba('en ese tiempo llega a esa distancia', 'upe tiempo-pe og̃uahẽ upe distancia-pe', c.v['v_{x}'] * c.v.t, rol.x.si);
    return c;
  }
  const vx = c.v['v_{x}'], vy = c.v['v_{0y}'] ?? 0;
  let H0 = h;
  const vuelo = () => {
    if (c.tiene('T')) return c.v.T;
    if (h) return c.paso('T', horizontal ? '√(2 · h_{0} / g)' : '(v_{0y} + √(v_{0y}² + 2 · g · h_{0})) / g', 's');
    if (horizontal) return NaN;
    return c.paso('T', '2 · v_{0y} / g', 's', { porque: ['Tarda lo mismo en subir que en bajar.', 'Otarda peteĩcha ojupi ha oguejy hag̃ua.'] });
  };
  if (v && c.tiene('T') && !horizontal && !h) { const T = 2 * vy / g; if (Math.abs(T - c.v.T) > 0.03 * T) return duda('movimiento-parabolico', 'el tiempo que me das no coincide con ese lanzamiento: revisá el enunciado', 'pe tiempo reme’ẽva nojojái upe lanzamiento ndive: ehecha jey enunciado'); }
  if (horizontal && c.tiene('T') && h && Math.abs(Math.sqrt(2 * h / g) - c.v.T) > 0.03 * c.v.T) return imposible('movimiento-parabolico', `los datos se contradicen: desde ${ver(h)} m tarda ${ver(Math.sqrt(2 * h / g))} s en caer`, `umi dato ojovái: ${ver(h)} m guive otarda ${ver(Math.sqrt(2 * h / g))} s ho’a hag̃ua`);
  if (v && rol.R && l.pide.every(p => p.que !== 'altura') && !horizontal) { const R = vx * ((vy + Math.sqrt(vy * vy + 2 * g * h)) / g); if (Math.abs(R - rol.R.si) > 0.03 * R) return duda('movimiento-parabolico', 'el alcance que me das no coincide con ese lanzamiento: revisá el enunciado', 'pe alcance reme’ẽva nojojái upe lanzamiento ndive: ehecha jey enunciado'); }
  // Horizontal con v₀ y alcance: la altura sale del tiempo de caída.
  if (horizontal && !h && !c.tiene('T') && rol.R && conV) c.paso('T', 'R / v_{x}', 's');
  if (horizontal && !h && c.tiene('T')) { c.paso('h_{0}', '½ · g · T²', 'm', { porque: ['Lo que cae en ese tiempo.', 'Mboýpa ho’a upe tiempo-pe.'] }); H0 = c.v['h_{0}']; }
  if (horizontal && !H0) return falta('movimiento-parabolico', ['la altura desde donde sale', 'altura osẽha']);
  const arriba = () => (c.tiene('H_{máx}') ? c.v['H_{máx}'] : c.paso('H_{máx}', h ? 'h_{0} + v_{0y}² / (2 · g)' : 'v_{0y}² / (2 · g)', 'm', { porque: ['Arriba de todo la velocidad vertical es 0.', 'Yvatevévape velocidad vertical ha’e 0.'] }));
  if (c.tiene('t')) {
    const T = (vy + Math.sqrt(vy * vy + 2 * g * H0)) / g;
    if (c.v.t > T * (1 + 1e-9)) return imposible('movimiento-parabolico', `a los ${ver(c.v.t)} s ya cayó: vuela ${ver(T)} s`, `${ver(c.v.t)} s-pe ho’áma: ovola ${ver(T)} s`);
  }
  let pedida = null;
  for (const p of l.pide) {
    const cola = `${p.cola} ${p.frase}`;
    const propia = p.cola;
    const enT = c.tiene('t') && !/suelo|lleg\w+ al|altura maxima|punto mas alto/.test(propia);
    const suelo = /suelo|lleg\w+|impact\w*|choc\w+|toc\w+|caer|cae\b|agua|final/.test(`${propia} ${p.que}`);
    if (p.que === 'componentes' && enT) {
      c.paso('v_{y}', 'v_{0y} − g · t', 'm/s', { porque: ['La gravedad le va sacando velocidad hacia arriba.', 'Gravedad oipe’a ohóvo chugui velocidad yvate gotyo.'] });
      c.resultado('v_{x}', ['la componente horizontal (no cambia)', 'componente horizontal (noñemoambuéi)'], 'm/s'); c.resultado('v_{y}', ['la componente vertical en ese instante', 'componente vertical upe jave'], 'm/s');
      c.prueba('la velocidad vertical coincide sumando de a tramitos', 'velocidad vertical ojojoguaite', simular(vy, -g, c.v.t).v, c.v['v_{y}']); pedida ??= 'position';
    } else if (p.que === 'componentes') { c.resultado('v_{x}', ['la componente horizontal', 'componente horizontal'], 'm/s'); c.resultado('v_{0y}', ['la componente vertical', 'componente vertical'], 'm/s'); pedida ??= 'components'; }
    else if (p.que === 'alcance' || (p.que === 'distancia' && !enT)) { if (/altura/.test(propia) && (h || !/\b(?:vuelv\w+|regres\w+|baj\w+|ca[ei]\w*|lleg\w+)(?: \w+){0,2} (?:a|en) (?:la|su|esa) (?:misma )?altura (?:de(?:l| la| el)? (?:lanzamiento|salida|partida|tiro|disparo|donde)|inicial|desde|que salio)/.test(propia))) return null; vuelo(); if (!c.tiene('R')) c.paso('R', 'v_{x} · T', 'm'); c.resultado('R', 'alcance', 'm'); pedida ??= 'range'; }
    else if (p.que === 'distancia' && enT) { c.paso('x', 'v_{x} · t', 'm'); c.resultado('x', ['la distancia horizontal en ese instante', 'distancia horizontal upe jave'], 'm'); pedida ??= 'position'; }
    else if (p.que === 'altura-maxima' || (p.que === 'altura' && !enT && !horizontal)) { arriba(); c.resultado('H_{máx}', h ? ['la altura máxima desde el suelo', 'altura máxima yvy guive'] : 'Hmax', 'm'); pedida ??= 'height'; }
    else if (p.que === 'altura' && enT) { c.paso('y', H0 ? 'h_{0} + v_{0y} · t − ½ · g · t²' : 'v_{0y} · t − ½ · g · t²', 'm'); c.resultado('y', ['la altura en ese instante', 'altura upe jave'], 'm'); pedida ??= 'position'; }
    else if (p.que === 'altura' && horizontal && !rol.h0) { c.resultado('h_{0}', ['la altura desde donde sale', 'altura osẽha'], 'm'); pedida ??= 'height'; }
    else if (p.que === 'tiempo') {
      if (/altura maxima|punto mas alto|en subir|sub(?:e|ir|ida)/.test(propia) && !horizontal) { c.paso('t_{sub}', 'v_{0y} / g', 's'); c.resultado('t_{sub}', ['el tiempo de subida', 'tiempo ojupi jave'], 's'); }
      else { vuelo(); c.resultado('T', ['el tiempo de vuelo', 'tiempo de vuelo'], 's'); }
      pedida ??= 'time';
    } else if (pideV0(p)) { if (!c.tiene('v_{0}') || v) return null; c.resultado('v_{0}', 'v-inicial', 'm/s'); pedida ??= 'v0'; }
    else if (/^velocidad(?:-final)?$/.test(p.que)) {
      if (/altura maxima|punto mas alto|arriba/.test(propia)) c.resultado('v_{x}', ['la velocidad en el punto más alto (solo queda la horizontal)', 'velocidad yvatevévape (opyta horizontal año)'], 'm/s');
      else if (enT) { c.paso('v_{y}', 'v_{0y} − g · t', 'm/s'); c.paso('v', '√(v_{x}² + v_{y}²)', 'm/s'); c.resultado('v', ['la velocidad en ese instante', 'velocidad upe jave'], 'm/s'); }
      else if (suelo || /suelo/.test(cola)) { vuelo(); c.paso('v_{y}', 'v_{0y} − g · T', 'm/s'); c.paso('v', '√(v_{x}² + v_{y}²)', 'm/s'); c.resultado('v', 'v-llegada', 'm/s'); pedida ??= 'impact'; }
      else return null;
    } else if (p.que === 'aceleracion' && !l.de('A').some(q => q !== gq)) { if (gq) return null; c.resultado('g', ['la aceleración (siempre es la de la gravedad, hacia abajo)', 'aceleración (akóinte gravedad mba’e, iguy gotyo)'], 'm/s²'); }
    else if (p.que === 'posicion' && enT && !horizontal) { c.paso('x', 'v_{x} · t', 'm'); c.paso('y', H0 ? 'h_{0} + v_{0y} · t − ½ · g · t²' : 'v_{0y} · t − ½ · g · t²', 'm'); c.resultado('x', ['la coordenada horizontal', 'coordenada horizontal'], 'm'); c.resultado('y', ['la coordenada vertical', 'coordenada vertical'], 'm'); pedida ??= 'position'; }
    else if (p.que === 'angulo' && !gs[0] && horizontal && /suelo|lleg|impact|choc|ca[ei]/.test(`${propia} ${p.antes}`)) { vuelo(); if (!c.tiene('v_{y}')) c.paso('v_{y}', 'v_{0y} − g · T', 'm/s'); c.paso('φ', 'arctan((0 − v_{y}) / v_{x})', '°', { formula: 'φ = arctan(|v_{y}| / v_{x})' }); c.resultado('φ', ['el ángulo con que llega, debajo de la horizontal', 'ángulo og̃uahẽha, horizontal guýpe'], '°'); c.prueba('ese ángulo da las mismas componentes', 'upe ángulo ome’ẽ umi componente', Math.tan(c.v['φ'] * Math.PI / 180) * vx, -c.v['v_{y}']); }
    else if (p.que === 'angulo' && gs[0]) return null;
    else return null;
  }
  if (c.mal) return c;
  // Otro camino: sumar el movimiento de a tramitos en cada eje.
  if (conV) {
    const T = c.v.T ?? (vy + Math.sqrt(vy * vy + 2 * g * H0)) / g;
    const y = simular(vy, -g, T);
    c.prueba('sumando la subida y la bajada de a tramitos, vuelve al suelo', 'ambojoapy rupi ojupíva ha oguejýva, ojevy yvýpe', H0 + y.x + 1, 1, 1e-6);
    if (c.tiene('R')) c.prueba('el alcance coincide sumando de a tramitos', 'alcance ojojoguaite', simular(vx, 0, T).x, c.v.R, rol.R && v ? 0.03 : 1e-6);
    if (c.tiene('H_{máx}')) c.prueba('la altura máxima coincide', 'altura máxima ojojoguaite', H0 + simular(vy, -g, vy / g).x, c.v['H_{máx}'], rol.H && v ? 0.03 : 1e-6);
    if (c.tiene('y') && c.tiene('t')) c.prueba('la altura en ese instante coincide', 'altura upe jave ojojoguaite', H0 + simular(vy, -g, c.v.t).x, c.v.y);
    if (c.tiene('v')) c.prueba('la velocidad coincide por energía', 'velocidad ojojoguaite energía rupi', c.tiene('t') && c.tiene('y') ? c.v.v ** 2 + 2 * g * c.v.y : c.v.v ** 2 + (c.tiene('t') ? 2 * g * (H0 + simular(vy, -g, c.v.t).x) : 0), c.v['v_{0}'] ** 2 + 2 * g * H0);
    if (!bajo) c.lanzamiento = { v0: c.v['v_{0}'], angle: ang, g, h0: H0, asked: pedida ?? 'all', ...(c.tiene('t') ? { t: c.v.t } : {}) };
  } else c.prueba('sumando la caída de a tramitos', 'ambojoapy rupi caída michĩmi', simular(0, g, c.v.T).x, H0);
  return c;
}

/* ---------- Movimiento circular ---------- */

const CIRCULAR = {
  T: [[['t', 'n'], 't / n'], [['f'], '1 / f'], [['ω'], '2 · π / ω'], [['r', 'v'], '2 · π · r / v']],
  f: [[['n', 't'], 'n / t'], [['T'], '1 / T'], [['ω'], 'ω / (2 · π)']],
  ω: [[['T'], '2 · π / T'], [['f'], '2 · π · f'], [['v', 'r'], 'v / r']],
  v: [[['ω', 'r'], 'ω · r'], [['r', 'T'], '2 · π · r / T'], [['r', 'f'], '2 · π · r · f'], [['a_{c}', 'r'], '√(a_{c} · r)'], [['F_{c}', 'r', 'm'], '√(F_{c} · r / m)']],
  'a_{c}': [[['v', 'r'], 'v² / r'], [['ω', 'r'], 'ω² · r'], [['F_{c}', 'm'], 'F_{c} / m']],
  'F_{c}': [[['m', 'v', 'r'], 'm · v² / r'], [['m', 'a_{c}'], 'm · a_{c}']],
  r: [[['D'], 'D / 2', ['El radio es la mitad del diámetro.', 'Radio ha’e diámetro mbyte.']], [['v', 'ω'], 'v / ω'], [['v', 'a_{c}'], 'v² / a_{c}'], [['m', 'v', 'F_{c}'], 'm · v² / F_{c}']],
  n: [[['f', 't'], 'f · t'], [['t', 'T'], 't / T'], [['d', 'r'], 'd / (2 · π · r)']],
  t: [[['n', 'T'], 'n · T'], [['n', 'f'], 'n / f'], [['d', 'v'], 'd / v']],
  m: [[['F_{c}', 'r', 'v'], 'F_{c} · r / v²'], [['F_{c}', 'a_{c}'], 'F_{c} / a_{c}']],
  d: [[['n', 'r'], '2 · π · r · n', ['Cada vuelta mide 2 · π · r.', 'Káda vuelta puku ha’e 2 · π · r.']], [['v', 't'], 'v · t']],
};
const U_CIRCULAR = { T: 's', f: 'Hz', ω: 'rad/s', v: 'm/s', 'a_{c}': 'm/s²', 'F_{c}': 'N', r: 'm', n: 'vueltas', t: 's', m: 'kg', d: 'm' };

export function circular(l) {
  if (!l.datos.every(q => 'NTHWLVMFA'.includes(q.letra)) || !l.pide.length) return null;
  if (!/vuelta|\bgir[aoe]\w*|\brpm\b|revoluc|circular|circunferencia|centripet|\bperiodo|frecuencia|\bradio\b|\bcurva\b|\brueda\b|calesita|\bhonda\b|\brevole\w+|rotonda|ventilador|helice|\bdisco\b|\bnoria\b|orbita|tangencial|angular/.test(l.s) && !l.de('H').length && !l.de('N').length && !l.de('W').length) return null;
  if (/\bonda|sonido|\bluz\b|pendulo|corriente|prensa|piston|embolo|hidraul|torque|momento de|palanca|\bllave\b|tuerca|nota\b|cuerda vocal|resorte|antena|señal|senal|frena|acelera de|aceleracion angular|reposo|rozamiento|friccion|peralt|vertical|correa|\bloma\b|\brizo\b|minutero|segundero|aguja/.test(l.s)) return null;
  const c = new Cuaderno(l, 'movimiento-circular', null);
  const uno = (letra, sim, unidad) => { const xs = l.de(letra); if (xs.length > 1) return false; if (xs[0]) c.dato(sim, xs[0], unidad); return true; };
  if (l.de('T').length > 2 || l.de('L').length > 2) return null;
  // «120 rpm, ¿frecuencia?»: el dato son las vueltas por minuto.
  const [porMinuto] = l.pide.some(p => p.que === 'frecuencia') && l.de('H').length === 1 && l.de('H')[0].unidad === 'rpm' ? l.de('H') : [];
  if (porMinuto) { c.dato('n', porMinuto, 'rpm', { factor: 60 }); c.paso('f', 'n / 60', 'Hz', { porque: ['Un minuto tiene 60 segundos: así salen las vueltas por segundo.', 'Peteĩ minuto oguereko 60 segundo: péicha osẽ vuelta káda segundo-pe.'], cifras: 4 }); delete c.v.n; }
  if (!uno('N', 'n', 'vueltas') || !porMinuto && !uno('H', 'f', 'Hz') || !uno('W', 'ω', 'rad/s') || !uno('V', 'v', 'm/s') || !uno('A', 'a_{c}', 'm/s²') || !uno('F', 'F_{c}', 'N')) return duda('movimiento-circular', 'hay dos cosas girando en el enunciado: pasame una por vez', 'oĩ mokõi mba’e ojeréva enunciado-pe: eme’ẽ chéve peteĩ teĩ');
  if (l.de('F').length && !/centripet|cuerda|hilo|tension/.test(l.antes(l.de('F')[0], 60))) return null;
  for (const q of l.de('T')) {
    const a = l.antes(q, 60), d = l.despues(q, 50);
    const periodo = /periodo(?: \w+){0,3}\s*$|(?:una|cada|la|1) vuelta(?: \w+){0,4}\s*$/.test(a) || /^ (?:en|por|para) (?:dar |completar |hacer )?(?:una|cada|la)? ?vuelta|^ por vuelta|^ de periodo/.test(d);
    const sim = periodo ? 'T' : 't';
    if (c.tiene(sim)) return duda('movimiento-circular', 'hay dos tiempos y no distingo cuál es el de una vuelta', 'oĩ mokõi tiempo ha ndaikuaái máva peteĩ vuelta mba’e');
    c.dato(sim, q, 's');
  }
  for (const q of l.de('L')) {
    const a = l.antes(q, 50), d = l.despues(q, 40);
    const sim = /diametro(?: \w+){0,3}\s*$/.test(a) || /^ de diametro/.test(d) ? 'D' : /radio(?: \w+){0,3}\s*$|(?:^|[\s,;(])r\s*[=:]?\s*$/.test(a) || /^ (?:de radio|del (?:centro|eje))/.test(d) || /(?:cuerda|hilo|cordel|soga|curva|pista|circulo)(?: \w+){0,3}\s*$/.test(a) || /^ de (?:hilo|cuerda|cordel|soga|largo)/.test(d) && /\b(?:hilo|cuerda|cordel|soga)\b/.test(l.s) ? 'r' : /recorr\w+(?: \w+){0,3}\s*$/.test(a) ? 'd' : null;
    if (!sim || c.tiene(sim)) return duda('movimiento-circular', 'no me queda claro si esa medida es el radio, el diámetro o la distancia recorrida', 'nahesakãi upe medida ha’épa radio, diámetro térã distancia oguatáva');
    c.dato(sim, q, 'm');
  }
  const [m] = l.de('M');
  if (l.de('M').length > 1) return null;
  if (l.de('F')[0] && /aguanta|soporta|resiste|rompe|maxim/.test(l.antes(l.de('F')[0], 60) + l.pide[0].cola)) c.maneja.add('extremo');
  if (m) { if (l.pide.some(p => /fuerza|masa|tension/.test(p.que)) || c.tiene('F_{c}')) c.dato('m', m, 'kg'); else c.sobraDato(m, 'La masa no hace falta para esto.', 'Masa natekotevẽi kóvape g̃uarã.'); }
  if ([...Object.values(c.v)].some(x => x === 0)) return imposible('movimiento-circular', 'con un dato en cero no hay giro que calcular', 'peteĩ dato cero ramo ndaipóri mba’e ojeréva');
  const PIDE = { periodo: 'T', frecuencia: 'f', 'velocidad-angular': 'ω', 'velocidad-tangencial': 'v', velocidad: 'v', 'aceleracion-centripeta': 'a_{c}', aceleracion: 'a_{c}', 'fuerza-centripeta': 'F_{c}', fuerza: 'F_{c}', tension: 'F_{c}', vueltas: 'n', distancia: 'd', radio: 'r', masa: 'm', tiempo: null };
  const NOMBRE = { T: 'periodo', f: 'f', ω: 'omega', v: 'v-tan', 'a_{c}': 'ac', 'F_{c}': 'Fc', n: 'vueltas', d: 'd', r: 'r', m: 'm', t: 't' };
  for (const p of l.pide) {
    // Con rapidez constante no hay aceleración a lo largo del camino.
    if (p.que === 'aceleracion-tangencial' && /constante|uniforme/.test(l.s)) { c.resultado('a_{t}', ['la aceleración tangencial (la rapidez no cambia)', 'aceleración tangencial (rapidez noñemoambuéi)'], 'm/s²', 0); continue; }
    let sim = PIDE[p.que];
    if (sim === undefined) return null;
    if (p.que === 'tiempo') sim = /una vuelta|cada vuelta|vuelta completa/.test(p.cola) ? 'T' : 't';
    if (c.datos.some(x => x.sim === sim)) return null;
    // «n/t» ya es la frecuencia: si solo hay período conocido y piden vueltas hace falta el tiempo.
    const x = derivar(c, CIRCULAR, U_CIRCULAR, sim, { pasos: 4 });
    if (!Number.isFinite(x)) {
      if (c.mal) return c;
      const pideRadio = !c.tiene('r') && ['v', 'a_{c}', 'F_{c}', 'd'].includes(sim);
      if (pideRadio) return falta('movimiento-circular', ['el radio', 'radio']);
      if (c.tiene('n') && !c.tiene('t')) return falta('movimiento-circular', ['cuánto tarda en dar esas vueltas', 'mboy tiempo-pe ojapo umi vuelta']);
      if (c.tiene('t') && !c.tiene('n') && sim !== 'n') return falta('movimiento-circular', ['cuántas vueltas da en ese tiempo', 'mboy vueltapa ojapo upe tiempo-pe']);
      if (sim === 'F_{c}' && !c.tiene('m')) return falta('movimiento-circular', ['la masa', 'masa']);
      if (sim === 'm' && !c.tiene('F_{c}')) return falta('movimiento-circular', ['la fuerza centrípeta', 'fuerza centrípeta']);
      return falta('movimiento-circular', ['cada cuánto da una vuelta (el período) o cuántas vueltas da por segundo', 'mboy tiempo-pe ojapo peteĩ vuelta (período) térã mboy vuelta káda segundo-pe']);
    }
    c.resultado(sim, NOMBRE[sim], sim === 'f' ? 'Hz' : U_CIRCULAR[sim]);
  }
  // Otro camino: seguir un punto que gira y medir su rapidez y su cambio.
  const w = { ...c.v };
  const T = w.T ?? (w.f ? 1 / w.f : w.ω ? 2 * Math.PI / w.ω : w.t && w.n ? w.t / w.n : w.r && w.v ? 2 * Math.PI * w.r / w.v : NaN);
  const r = w.r ?? (w.D ? w.D / 2 : 1);
  if (Number.isFinite(T)) {
    const pos = s => [r * Math.cos(2 * Math.PI * s / T), r * Math.sin(2 * Math.PI * s / T)];
    const e = T * 1e-4, A = pos(-e), B = pos(0), C = pos(e);
    const vNum = Math.hypot(C[0] - A[0], C[1] - A[1]) / (2 * e), aNum = Math.hypot(C[0] - 2 * B[0] + A[0], C[1] - 2 * B[1] + A[1]) / (e * e);
    if (w.T) c.prueba('en un período el punto vuelve al mismo lugar', 'peteĩ período-pe punto ojevy peteĩ hendápe', pos(w.T)[0], r, 1e-6);
    if (w.f) c.prueba('las vueltas por segundo coinciden con el período', 'vuelta káda segundo-pe ojojoguaite período ndive', w.f * T, 1);
    if (w.ω) c.prueba('el ángulo de una vuelta da 2π', 'peteĩ vuelta ángulo ome’ẽ 2π', w.ω * T, 2 * Math.PI);
    if (w.v && (w.r || w.D)) c.prueba('siguiendo al punto que gira, la rapidez coincide', 'punto ojeréva rapidez ojojoguaite', vNum, w.v, 1e-4);
    if (w['a_{c}'] && (w.r || w.D)) c.prueba('el cambio de dirección da esa aceleración', 'dirección ñemoambue ome’ẽ upe aceleración', aNum, w['a_{c}'], 1e-4);
    if (w['F_{c}'] && w.m) c.prueba('fuerza = masa por aceleración', 'fuerza = masa × aceleración', w.m * aNum * (w.r || w.D ? 1 : NaN), w['F_{c}'], 1e-4);
    if (w.n && w.t) c.prueba('las vueltas por el período dan el tiempo', 'vuelta-kuéra período rehe ome’ẽ tiempo', w.n * T, w.t);
  } else if (w.v && w.r) {
    if (w['a_{c}']) c.prueba('v² = a · r', 'v² = a · r', w['a_{c}'] * w.r, w.v ** 2);
    if (w['F_{c}'] && w.m) c.prueba('F · r = m · v²', 'F · r = m · v²', w['F_{c}'] * w.r, w.m * w.v ** 2);
  }
  return c;
}
