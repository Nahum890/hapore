// Más clásicos del cuaderno que piden una idea propia: los últimos metros de una
// caída, dos piedras que salen con demora, el golpe que se oye después, tres
// bloques en fila, una barra con varias cargas, la curva peraltada y la luz que
// cambia de medio. Igual que en mas.js: cada uno pide exactamente sus datos,
// tiene su comprobación y, si el enunciado trae algo más, no contesta.
import { Cuaderno, falta, imposible, simular, ver } from './nucleo.js';
import { FRENA, gravedadDe, ponerG } from './cinematica.js';

const pide = (l, re) => l.pide.some(p => re.test(p.que));
const soloPide = (l, re) => l.pide.length > 0 && l.pide.every(p => re.test(p.que));
const solo = (l, letras, ...otros) => l.datos.every(q => letras.includes(q.letra) || otros.includes(q));
const una = (l, letra) => (l.de(letra).length === 1 ? l.de(letra)[0] : null);
const lugar = (l, q) => l.s.search(new RegExp(`${q.marca}(?!\\d)`));
const rad = grados => grados * Math.PI / 180;
const SIN_MASA = ['La masa no cambia nada en este problema.', 'Masa nomoambuéi mba’eve ko problema-pe.'];
const CAE = /\b(?:cae|caen|cayo|caer|caida|cayendo)\b|\bsuelt\w*|\bsolt\w*|\bdej\w+ caer|se (?:le )?(?:resbala|desprende|desprendio|escapa)/;
const TIRADO = /\blanz\w+|\barroj\w+|\btir[aoe]\w*|\bdispar\w+|\bimpuls\w+|hacia arriba|horizontal|angulo|parabol/;
const SE_SUELTA = ['se suelta', 'ojepoi'];
const TRAMITOS = ['sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi rupi'];

/* ---------- Caídas ---------- */

/** «¿Cuánto tarda en recorrer los últimos 20 m?» (o los primeros). */
export function ultimosMetros(l) {
  const ls = l.de('L'), [m] = l.de('M'), gq = gravedadDe(l).q, tramo = /\blos (ultimos|primeros) (L\d+)/.exec(l.s);
  if (!tramo || ls.length > 2 || !solo(l, 'LM', gq) || l.de('M').length > 1 || l.pide.length !== 1 || !pide(l, /^tiempo$/) || !CAE.test(l.s) || TIRADO.test(l.s) || l.contadores.length) return null;
  const d = l.dato(tramo[2]), H = ls.find(q => q !== d), final = tramo[1] === 'ultimos';
  if (final && !H) return falta('caida-libre', ['la altura desde donde cae', 'altura ho’a haguégui']);
  if (H && d.si > H.si) return imposible('caida-libre', `cae ${ver(H.si)} m en total: no puede recorrer ${ver(d.si)} m`, `ho’a ${ver(H.si)} m año: ndaikatúi oguata ${ver(d.si)} m`);
  const c = new Cuaderno(l, 'caida-libre', ['una parte de la caída', 'caída pehẽngue']);
  c.maneja.add('parte'); if (m) c.sobraDato(m, ...SIN_MASA);
  c.fija('v_{0}', 0, 'm/s', SE_SUELTA);
  if (final) {
    c.dato('H', H, 'm'); c.dato('d', d, 'm', { nota: ['los últimos', 'ipahápe'] }); ponerG(c, l);
    c.paso('T', '√(2 · H / g)', 's', { porque: ['Lo que tarda toda la caída.', 'Mboy tiempopa otarda ho’apaite.'] });
    c.paso('t_{1}', '√(2 · (H − d) / g)', 's', { porque: ['Lo que tarda en llegar hasta donde empieza ese último tramo.', 'Mboy tiempopa otarda og̃uahẽ hag̃ua oñepyrũháme upe tramo paha.'] });
    c.paso('t', 'T − t_{1}', 's', { porque: ['La diferencia es lo que tarda en ese tramo.', 'Diferencia ha’e otardáva upe tramo-pe.'] });
  } else {
    if (H) c.sobraDato(H, 'La altura total no cambia lo que tarda al principio.', 'Altura total nomoambuéi mboýpa otarda iñepyrũme.');
    c.dato('d', d, 'm', { nota: ['los primeros', 'iñepyrũme'] }); ponerG(c, l); c.v['t_{1}'] = 0; c.paso('t', '√(2 · d / g)', 's');
  }
  c.resultado('t', ['lo que tarda en ese tramo', 'mboy tiempopa otarda upe tramo-pe'], 's');
  c.prueba(...TRAMITOS, simular(c.v.g * c.v['t_{1}'], c.v.g, c.v.t).x, d.si, 1e-4);
  return c;
}

/** «Sube a 12 m/s. ¿Cuánto pasa hasta que va a 2 m/s hacia abajo?» */
export function hastaVelocidad(l) {
  const vs = l.de('V'), [m] = l.de('M');
  if (vs.length !== 2 || !solo(l, 'VM', gravedadDe(l).q) || l.de('M').length > 1 || l.pide.length !== 1 || !pide(l, /^tiempo$/) || !/hacia arriba|para arriba|verticalmente/.test(l.s) || !/\b(?:lanz|tir|arroj|dispar|impuls)\w*/.test(l.s) || l.contadores.length) return null;
  const [v0, v] = [...vs].sort((a, b) => lugar(l, a) - lugar(l, b));
  if (!/\b(?:velocidad|rapidez)(?: \w+){0,3} $|\b(?:va|vaya|baja|baje|sube|suba|tenga|tiene|alcance|llegue|llega)(?: \w+){0,3} (?:a|de) $/.test(l.antes(v, 60)) || !/\bhasta que\b|\bcuando\b|\ben (?:tener|alcanzar|llegar)\b/.test(l.pide[0].cola)) return null;
  const cerca = `${l.antes(v, 30)} ${l.despues(v, 30)}`, baja = /\b(?:hacia|para) abajo\b|\bbaj(?:a|e|ando)\b|\bcayendo\b/.test(cerca), sube = /\b(?:hacia|para) arriba\b|\bsub(?:e|a|iendo)\b/.test(cerca);
  if (baja === sube) return falta('caida-libre', ['si en ese momento va subiendo o bajando', 'upe jave ojupípa térã oguejýpa']);
  if (sube && v.si > v0.si) return imposible('caida-libre', 'mientras sube va perdiendo velocidad: no puede ir más rápido que al salir', 'ojupi aja operde ohóvo velocidad: ndaikatúi oho pya’eve osẽ jave guive');
  const c = new Cuaderno(l, 'caida-libre', ['tiro vertical', 'tiro vertical']);
  if (m) c.sobraDato(m, ...SIN_MASA);
  c.dato('v_{0}', v0, 'm/s', { nota: ['hacia arriba', 'yvate gotyo'] }); c.dato('v', v, 'm/s', { nota: baja ? ['hacia abajo', 'iguy gotyo'] : ['hacia arriba', 'yvate gotyo'] }); ponerG(c, l);
  c.paso('t', baja ? '(v_{0} + v) / g' : '(v_{0} − v) / g', 's', { porque: baja ? ['Primero pierde toda la velocidad con que sube y después gana la que tiene bajando.', 'Tenonderã operde opa velocidad ojupi haguã ha upéi ogana oguerekóva oguejývo.'] : ['La gravedad le quita la diferencia entre las dos velocidades.', 'Gravedad oipe’a chugui mokõive velocidad diferencia.'] });
  c.resultado('t', 't', 's');
  c.prueba('en ese momento la velocidad es justo esa', 'upe jave velocidad ha’ete upéva', simular(v0.si, -c.v.g, c.v.t).v, baja ? -v.si : v.si, 1e-6);
  return c;
}

/** Dos piedras que se sueltan con una demora: ¿cuánto las separa? */
export function dosQueCaen(l) {
  const ts = l.de('T'), H = una(l, 'L'), [m] = l.de('M'), [p] = l.pide;
  if (ts.length !== 2 || l.de('L').length > 1 || !solo(l, 'TLM', gravedadDe(l).q) || l.de('M').length > 1 || l.pide.length !== 1 || p.que !== 'distancia' || !CAE.test(l.s) || TIRADO.test(l.s)) return null;
  if (!l.contadores.some(x => x.n === 2) && !/\botr[oa]\b|\bsegund[oa]\b/.test(l.s)) return null;
  const demora = ts.find(q => /^ (?:de (?:diferencia|demora|retraso)|despues(?:,)? (?:se )?(?:suelt|dej|cae)\w*|mas tarde)/.test(l.despues(q, 40)) || /(?:diferencia|intervalo|demora)(?: \w+){0,3} $/.test(l.antes(q, 40))), t = ts.find(q => q !== demora);
  if (!demora || !new RegExp(`${t.marca}\\b`).test(p.cola)) return null;
  const desde = /(?:despues de (?:que )?|desde que |de )(?:se )?(?:solt\w+|suelt\w+|cay\w+|sali\w+|dej\w+(?: caer)?)(?: \w+){0,2} (primer|segund)[oa]?\b/.exec(p.cola)?.[1];
  if (!desde) return falta('caida-libre', ['si ese tiempo se cuenta desde que sale la primera o la segunda', 'upe tiempo ojeipapápa osẽ guive peteĩha térã mokõiha']);
  if (desde === 'primer' && t.si <= demora.si) return imposible('caida-libre', 'en ese momento la segunda todavía no salió', 'upe jave mokõiha ndosẽi gueteri');
  const c = new Cuaderno(l, 'caida-libre', ['dos que caen con demora', 'mokõi ho’áva demora reheve']);
  c.contadores = true; for (const s of ['otro', 'desfase', 'comparar', 'cada', 'fases', 'parte']) c.maneja.add(s);
  if (m) c.sobraDato(m, ...SIN_MASA);
  c.dato('t_{d}', demora, 's', { nota: ['la demora', 'demora'] }); c.dato(desde === 'primer' ? 't_{1}' : 't_{2}', t, 's', { nota: desde === 'primer' ? ['desde que sale la primera', 'osẽ guive peteĩha'] : ['desde que sale la segunda', 'osẽ guive mokõiha'] }); ponerG(c, l);
  if (desde === 'primer') c.paso('t_{2}', 't_{1} − t_{d}', 's', { porque: ['La segunda lleva menos tiempo cayendo.', 'Mokõiha ho’a sa’ive tiempo.'] }); else c.paso('t_{1}', 't_{2} + t_{d}', 's', { porque: ['La primera lleva más tiempo cayendo.', 'Peteĩha ho’a hetave tiempo.'] });
  c.paso('x_{1}', '½ · g · t_{1}²', 'm'); c.paso('x_{2}', '½ · g · t_{2}²', 'm');
  if (H) { if (c.v['x_{1}'] > H.si) return imposible('caida-libre', 'para ese momento la primera ya llegó al suelo', 'upe jave peteĩha og̃uahẽma yvýpe'); c.sobraDato(H, 'La altura solo sirve para ver que todavía no llegaron al suelo.', 'Altura oipytyvõ ojehecha hag̃ua nog̃uahẽi gueteriha yvýpe.'); }
  c.paso('d', 'x_{1} − x_{2}', 'm'); c.resultado('d', ['la distancia que las separa', 'distancia ojei haguã'], 'm');
  // Desde que salió la segunda, la primera se le aleja siempre con la misma velocidad de más: g · demora.
  c.prueba('la primera se aleja de la segunda siempre con la misma velocidad de más', 'peteĩha oñemomombyry mokõihágui akóinte peteĩ velocidad hetavévape', simular(0, c.v.g, demora.si).x + c.v.g * demora.si * c.v['t_{2}'], c.v.d, 1e-4);
  return c;
}

/** Algo que se suelta desde un ascensor o una plataforma que se mueve parejo. */
export function sueltaDesdeAscensor(l) {
  const v = una(l, 'V'), h = una(l, 'L'), [m] = l.de('M'), mueve = /\b(?:ascensor|elevador|montacargas|plataforma|andamio|cabina|grua)\b(?: \w+){0,4} (sub|asciend|elev|baj|desciend)\w*/.exec(l.s);
  if (!mueve || !v || !h || !solo(l, 'VLM', gravedadDe(l).q) || l.de('M').length > 1 || !soloPide(l, /^(?:tiempo|velocidad|velocidad-final)$/) || !CAE.test(l.s) || /\b(?:suelo|piso) del? (?:ascensor|elevador|montacargas|cabina)|\bacelera|dentro del/.test(l.s) || FRENA.test(l.s) || TIRADO.test(l.s) || l.contadores.length) return null;
  const sube = !/^(?:baj|desc)/.test(mueve[1]), c = new Cuaderno(l, 'caida-libre', ['se suelta de algo que se mueve', 'ojepoi peteĩ mba’e omýiva gui']);
  for (const s of ['nave', 'fases']) c.maneja.add(s);
  if (m) c.sobraDato(m, ...SIN_MASA);
  c.dato('v_{0}', v, 'm/s', { nota: sube ? ['sale hacia arriba: la que traía', 'osẽ yvate gotyo: oguerekóva'] : ['sale hacia abajo: la que traía', 'osẽ iguy gotyo: oguerekóva'] }); c.dato('h', h, 'm'); ponerG(c, l);
  for (const p of l.pide) {
    if (p.que === 'tiempo') { c.paso('t', sube ? '(v_{0} + √(v_{0}² + 2 · g · h)) / g' : '(√(v_{0}² + 2 · g · h) − v_{0}) / g', 's', { porque: sube ? ['Al soltarse sigue subiendo un poco antes de caer, porque ya se movía.', 'Ojepoi rire ojupi gueteri michĩmi ho’a mboyve, omýimagui.'] : ['Ya venía bajando: arranca con esa velocidad.', 'Oguejýma ohóvo: oñepyrũ upe velocidad reheve.'] }); c.resultado('t', 't', 's'); }
    else { c.paso('v', '√(v_{0}² + 2 · g · h)', 'm/s'); c.resultado('v', 'v-llegada', 'm/s'); }
  }
  const T = ((sube ? v.si : -v.si) + Math.sqrt(v.si ** 2 + 2 * c.v.g * h.si)) / c.v.g;
  c.prueba(...TRAMITOS, simular(sube ? v.si : -v.si, -c.v.g, c.v.t ?? T).x, -h.si, 1e-4);
  return c;
}

/** El golpe se oye cuando ya cayó y además el sonido volvió. */
export function golpeQueSeOye(l) {
  const T = una(l, 'T'), h = una(l, 'L'), vs = una(l, 'V'), [m] = l.de('M');
  if (!CAE.test(l.s) || TIRADO.test(l.s) || !/\b(?:escuch\w+|oye|oyen|oyo|oir|sonido)\b/.test(l.s) || !solo(l, 'TLVM', gravedadDe(l).q) || l.de('V').length > 1 || l.de('M').length > 1 || l.pide.length !== 1 || l.contadores.length || Boolean(T) === Boolean(h)) return null;
  if (/(?:sin (?:considerar|tener en cuenta|contar)|despreci\w+|ignor\w+)(?: \w+){0,6} sonido/.test(l.s)) return null;
  if (T ? !pide(l, /^(?:altura|profundidad|distancia)$/) : !pide(l, /^tiempo$/) || !/escuch|oye|oir|sonido|golpe/.test(`${l.pide[0].antes} ${l.pide[0].cola}`)) return null;
  if (!vs) return falta('caida-libre', ['la velocidad del sonido (o si no hay que tenerla en cuenta)', 'sonido velocidad (térã nañantendéi va’erãpa upéva)']);
  if (!/sonido(?: \w+){0,6} $/.test(l.antes(vs, 60)) && !/^ (?:para|es|como)(?: la)?(?: velocidad)? (?:del|el|al) sonido/.test(l.despues(vs, 45))) return null;
  const c = new Cuaderno(l, 'caida-libre', ['cae y después se oye', 'ho’a ha upéi oñehendu']);
  for (const s of ['sonido', 'choque', 'desfase', 'fases']) c.maneja.add(s);
  if (m) c.sobraDato(m, ...SIN_MASA);
  c.fija('v_{0}', 0, 'm/s', SE_SUELTA); c.dato('v_{s}', vs, 'm/s', { nota: ['la del sonido', 'sonido mba’e'] }); ponerG(c, l);
  if (T) {
    c.dato('T', T, 's', { nota: ['caída más sonido', 'caída ha sonido'] });
    c.paso('t_{c}', '(√(v_{s}² + 2 · g · v_{s} · T) − v_{s}) / g', 's', { porque: ['Ese tiempo tiene dos partes: la caída (½ · g · t_{c}²) y la vuelta del sonido por el mismo camino, v_{s} · (T − t_{c}). Igualando las dos distancias sale t_{c}.', 'Upe tiempo oguereko mokõi pehẽngue: caída (½ · g · t_{c}²) ha sonido oujeýva upe tape rupi, v_{s} · (T − t_{c}). Oñembojojávo mokõive distancia osẽ t_{c}.'] });
    c.paso('h', '½ · g · t_{c}²', 'm'); c.resultado('h', l.pide[0].que === 'profundidad' ? ['la profundidad', 'pypukukue'] : 'h', 'm');
  } else {
    c.dato('h', h, 'm'); c.paso('t_{c}', '√(2 · h / g)', 's', { porque: ['Primero cae.', 'Raẽ ho’a.'] }); c.paso('t_{s}', 'h / v_{s}', 's', { porque: ['Después el sonido hace el mismo camino hasta tu oído.', 'Upéi sonido oguata upe tape ne apysa peve.'] });
    c.paso('T', 't_{c} + t_{s}', 's'); c.resultado('T', ['lo que tarda en oírse', 'mboy tiempopa oñehendu'], 's');
  }
  c.prueba('la caída y el sonido recorren la misma distancia', 'caída ha sonido oguata peteĩ distancia', simular(0, c.v.g, c.v['t_{c}']).x, vs.si * (c.v.T - c.v['t_{c}']), 1e-4);
  return c;
}

/* ---------- Fuerzas ---------- */

/** Tres o más bloques en fila, tirados por una sola fuerza. */
export function variosUnidos(l) {
  const ms = l.de('M'), F = una(l, 'F');
  if (ms.length < 3 || ms.length > 4 || !F || !solo(l, 'MF') || l.pide.length !== 1 || !pide(l, /^aceleracion$/) || !/\bunid[oa]s?\b|\bat(?:a|ad)\w*|\ben contacto\b|\bjuntos\b|\bcuerdas?\b|\bpegad[oa]s\b|\ben fila\b/.test(l.s)) return null;
  if (/polea|cuelg|colg|\bplano\b|rampa|vertical|rozamiento|friccion|\(aspero\)|coeficiente/.test(l.s) || !l.contadores.every(x => x.n === ms.length)) return null;
  const c = new Cuaderno(l, 'newton', ['varios cuerpos unidos', 'heta cuerpo ojoajúva']);
  c.contadores = true; for (const s of ['otro', 'cada', 'parte']) c.maneja.add(s);
  if (!/\(liso\)/.test(l.s)) c.supone('No hay rozamiento, porque el enunciado no lo nombra.', 'Ndaipóri rozamiento, enunciado nohenóiguinte.');
  ms.forEach((q, i) => c.dato(`m_{${i + 1}}`, q, 'kg')); c.dato('F', F, 'N');
  c.paso('M', ms.map((_, i) => `m_{${i + 1}}`).join(' + '), 'kg', { porque: ['Van todos juntos: la fuerza tiene que mover la suma de las masas.', 'Oho oñondivepa: fuerza omomýi va’erã opa masa ojejoapýva.'] });
  c.paso('a', 'F / M', 'm/s²'); c.resultado('a', ['la aceleración de todo el conjunto', 'aceleración opavave rehegua'], 'm/s²');
  c.prueba('sumando la fuerza que recibe cada bloque sale la que tira', 'ojejoapývo fuerza ohupytýva káda bloque osẽ ombotyryrýva', ms.reduce((s, q) => s + q.si * c.v.a, 0), F.si);
  return c;
}

/** «El ascensor pesa 8000 N y sube acelerando»: del peso sale la masa. */
export function ascensorQuePesa(l) {
  const P = una(l, 'F'), a = una(l, 'A'), gq = gravedadDe(l).q;
  if (!P || !a || a === gq || !solo(l, 'FA') || l.pide.length !== 1 || !pide(l, /^(?:tension|fuerza)$/) || !/\b(?:ascensor|elevador|montacargas|balde|grua|cabina|jaula)\b/.test(l.s) || !/\bpes[ao]\b(?: \w+){0,2} $/.test(l.antes(P, 30)) || l.contadores.length || /polea|contrapeso|rozamiento/.test(l.s)) return null;
  const sube = /\bsub\w+|hacia arriba|ascien\w+|levant\w+|eleva\w*\b(?!dor)/.test(l.s), baja = /\bbaj\w+|hacia abajo|descien\w+/.test(l.s), frena = FRENA.test(l.s);
  if (sube === baja) return falta('newton', ['si acelera hacia arriba o hacia abajo', 'oacelerápa yvate térã iguy gotyo']);
  const c = new Cuaderno(l, 'newton', ['fuerza vertical y peso', 'fuerza vertical ha peso']), mas = sube !== frena;
  c.maneja.add('nave');
  c.dato('P', P, 'N'); c.dato('a', a, 'm/s²', { nota: mas ? ['acelera hacia arriba', 'oacelera yvate gotyo'] : ['acelera hacia abajo', 'oacelera iguy gotyo'] }); ponerG(c, l);
  c.paso('m', 'P / g', 'kg', { porque: ['El peso está en newtons: primero sale la masa.', 'Peso oĩ newton-pe: raẽ ojejuhu masa.'] });
  c.paso('T', mas ? 'm · (g + a)' : 'm · (g − a)', 'N', { porque: mas ? ['Además de sostener el peso, tiene que acelerarlo hacia arriba.', 'Ojoko peso ha avei oacelera va’erã yvate gotyo.'] : ['Parte del peso se usa para acelerar hacia abajo.', 'Peso pehẽngue ojeipuru oacelera hag̃ua iguy gotyo.'] });
  c.resultado('T', 'T', 'N'); c.prueba('fuerza neta = masa por aceleración', 'fuerza neta = masa × aceleración', Math.abs(c.v.T - P.si), c.v.m * a.si);
  return c;
}

const BARRA = /\b(?:barra|cano|tubo|vara|tirante|liston|escoba|tacuara|viga|tabla|tablon|regla|varilla|palanca|palo|subibaja|balancin)\b/;

/** Varias cargas a cada lado del apoyo y una fuerza por averiguar. */
export function variosEnLaPalanca(l) {
  const Ls = l.de('L'), Fs = l.de('F');
  if (!BARRA.test(l.s) || Fs.length < 2 || Ls.length !== Fs.length + 1 || !solo(l, 'FL') || l.pide.length !== 1 || !pide(l, /^(?:fuerza|peso)$/) || !/equilibr/.test(l.s) || !/\b(?:izquierda|derecha)\b/.test(l.s)) return null;
  // Cada carga va con la distancia que le sigue, y cada distancia dice su lado.
  const cargas = []; let ultima = null;
  for (const q of l.datos) {
    if (q.letra === 'F') { if (ultima) return null; ultima = q; continue; }
    const lado = /^ (?:del (?:centro|apoyo|eje|medio) )?(?:a|hacia) la (izquierda|derecha)\b/.exec(l.despues(q, 45))?.[1];
    if (!lado) return null;
    cargas.push({ F: ultima, d: q, lado }); ultima = null;
  }
  const [busca, ...mas] = cargas.filter(x => !x.F);
  if (!busca || mas.length || ultima) return null;
  const c = new Cuaderno(l, 'momento', ['varias cargas en una barra', 'heta carga peteĩ barra-pe']);
  c.contadores = true; for (const s of ['otro', 'cada', 'no-uniforme']) c.maneja.add(s);
  const lados = { aFavor: [], enContra: [] };
  let i = 0;
  for (const x of cargas) { if (x === busca) continue; i += 1; c.dato(`F_{${i}}`, x.F, 'N', { nota: x.lado === 'izquierda' ? ['a la izquierda', 'izquierda gotyo'] : ['a la derecha', 'derecha gotyo'] }); c.dato(`d_{${i}}`, x.d, 'm'); (x.lado === busca.lado ? lados.aFavor : lados.enContra).push(`F_{${i}} · d_{${i}}`); }
  c.dato('d', busca.d, 'm', { nota: ['la de la fuerza que falta', 'fuerza ofaltáva mba’e'] });
  if (!lados.enContra.length) return imposible('momento', 'todas las fuerzas están del mismo lado: así no se equilibra', 'opa fuerza oĩ peteĩ ládope: upéicha ndoñeequilibrái');
  c.paso('M', `${lados.enContra.join(' + ')}${lados.aFavor.map(x => ` − ${x}`).join('')}`, 'N·m', { porque: ['Lo que hace girar de más el otro lado: eso tiene que compensar la fuerza que falta.', 'Ambue lado ombojere hetavéva: upéva ombojoja va’erã fuerza ofaltáva.'] });
  if (c.v.M < 0) return imposible('momento', 'ese lado ya hace girar más que el otro: la fuerza tendría que ser hacia arriba', 'upe lado ombojere hetavéma ambuégui: fuerza oho va’erã yvate gotyo');
  c.paso('F', 'M / d', 'N'); c.resultado('F', 'F', 'N');
  const signo = x => (x.lado === 'izquierda' ? 1 : -1);
  c.prueba('los momentos de los dos lados quedan iguales', 'mokõive lado momento ojojogua', cargas.reduce((s, x) => s + signo(x) * (x.F?.si ?? c.v.F) * x.d.si, 0) + 1, 1);
  return c;
}

/** Una carga en cada punta: ¿dónde va el apoyo? */
export function dondeApoyar(l) {
  const L = una(l, 'L'), cargas = l.datos.filter(q => 'FM'.includes(q.letra)), [p] = l.pide;
  if (!BARRA.test(l.s) || !L || l.pide.length !== 1 || !/^(?:brazo|distancia|posicion)$/.test(p.que) || !solo(l, 'FML') || !/apoy|equilibr|sosten|sujet|colg|suspend|agarr/.test(`${p.antes} ${p.cola}`)) return null;
  if (!/\bun(?:o|a)? (?:de (?:sus|los) )?(?:extremo|punta|lado)s?\b[^.?]*\b(?:otr[oa])\b|\b(?:cada|sus|los|las) (?:extremo|punta)s?\b/.test(l.s)) return null;
  // «…medido desde los 100 N»: la misma carga nombrada otra vez.
  const [A, B, ...resto] = cargas.filter((q, i) => cargas.findIndex(x => x.letra === q.letra && x.si === q.si) === i);
  if (!A || !B || resto.length || A.letra !== B.letra) return null;
  const c = new Cuaderno(l, 'equilibrio', ['dónde va el apoyo', 'moõpa oho apoyo']), k = A.letra === 'M' ? 'm' : 'F', u = k === 'm' ? 'kg' : 'N';
  c.contadores = true; for (const s of ['otro', 'cada']) c.maneja.add(s);
  if (!/sin peso|despreci\w+|insignificante|muy livian/.test(l.s)) c.supone('No cuento el peso de la barra, porque el enunciado no lo da.', 'Ndaipapái barra peso, enunciado nome’ẽigui.');
  c.dato('L', L, 'm'); c.dato(`${k}_{1}`, A, u); c.dato(`${k}_{2}`, B, u); for (const q of cargas) c.usar(q);
  c.paso('x_{1}', `${k}_{2} · L / (${k}_{1} + ${k}_{2})`, 'm', { porque: ['El apoyo queda más cerca de la carga más pesada: cada una por su distancia tiene que dar lo mismo.', 'Apoyo opyta hi’aguĩve carga ipohyivévagui: káda peteĩ × distancia ome’ẽ va’erã peteĩcha.'] });
  const desde = /(?:desde|del?|de la|de los) (?:el |la |los |las )?((?:F|M)\d+)/.exec(p.cola)?.[1], cual = desde ? l.dato(desde) : null, segunda = cual && cual.si === B.si && A.si !== B.si;
  if (!segunda) c.resultado('x_{1}', [`la distancia desde ${ver(A.valor)} ${A.unidad}`, `distancia ${ver(A.valor)} ${A.unidad} guive`], 'm');
  if (!cual || segunda) { c.paso('x_{2}', 'L − x_{1}', 'm'); c.resultado('x_{2}', [`la distancia desde ${ver(B.valor)} ${B.unidad}`, `distancia ${ver(B.valor)} ${B.unidad} guive`], 'm'); }
  c.prueba('los momentos de los dos lados quedan iguales', 'mokõive lado momento ojojogua', A.si * c.v['x_{1}'], B.si * (L.si - c.v['x_{1}']));
  return c;
}

/** Curva peraltada sin rozamiento: la inclinación sola la sostiene. */
export function curvaPeraltada(l) {
  const r = una(l, 'L'), v = una(l, 'V'), G1 = una(l, 'G'), [m] = l.de('M');
  if (!/\bperalt\w*/.test(l.s) || !r || !solo(l, 'LVGM', gravedadDe(l).q) || l.de('M').length > 1 || l.pide.length !== 1 || Boolean(v) === Boolean(G1) || l.contadores.length || /coeficiente|\(aspero\)/.test(l.s)) return null;
  if (v ? !pide(l, /^angulo$/) : !pide(l, /^velocidad(?:-tangencial)?$/)) return null;
  const c = new Cuaderno(l, 'movimiento-circular', ['curva peraltada', 'curva peraltada']);
  for (const s of ['curva', 'rozamiento', 'extremo']) c.maneja.add(s);
  if (m) c.sobraDato(m, 'La masa se simplifica: vale para cualquier vehículo.', 'Masa osimplifica: ovale oimeraẽ vehículo-pe g̃uarã.');
  if (!/\(liso\)/.test(l.s)) c.supone('Es la velocidad ideal: la que no necesita rozamiento.', 'Ha’e velocidad ideal: noikotevẽiva rozamiento.');
  c.dato('r', r, 'm'); if (v) c.dato('v', v, 'm/s'); else c.dato('θ', G1, '°'); ponerG(c, l);
  const porque = ['El piso inclinado empuja hacia el centro: su parte horizontal hace girar y la vertical sostiene el peso. Dividiendo una por la otra, tan θ = v² / (r · g).', 'Piso inclinado omyaña mbyte gotyo: ipehẽngue horizontal ombojere ha vertical ojoko peso. Oñemboja’óvo peteĩ ambuére, tan θ = v² / (r · g).'];
  if (v) { c.paso('θ', 'arctan (v² / (r · g))', '°', { porque }); c.resultado('θ', ['el peralte (la inclinación)', 'peralte (inclinación)'], '°'); }
  else { if (G1.si <= 0 || G1.si >= 90) return imposible('movimiento-circular', 'con esa inclinación no hay curva peraltada', 'upe inclinación reheve ndaipóri curva peraltada'); c.paso('v', '√(r · g · tan θ)', 'm/s', { porque }); c.resultado('v', 'v', 'm/s'); }
  const N = c.v.g / Math.cos(rad(c.v['θ']));
  c.prueba('la parte horizontal del empuje del piso es la fuerza que hace girar', 'piso omuñáva pehẽngue horizontal ha’e fuerza ombojeréva', N * Math.sin(rad(c.v['θ'])), c.v.v ** 2 / r.si, 1e-6);
  return c;
}

/* ---------- Luz ---------- */

const LUZ = /\bluz\b|\brayos?\b|refrac|\blaser\b/, C = 3e8;
const indices = l => l.datos.filter(q => q.dim === 'indice');
const ponerC = c => c.fija('c', C, 'm/s', ['velocidad de la luz en el vacío', 'tesape velocidad vacío-pe']);

/** Ley de Snell: el ángulo al pasar de un medio a otro. */
export function snell(l) {
  const ns = indices(l), G1 = una(l, 'G');
  if (!LUZ.test(l.s) || !G1 || !ns.length || ns.length > 2 || l.datos.length !== ns.length + 1 || l.pide.length !== 1 || !pide(l, /^angulo$/) || !/refrac|refract|pasa|entra|sale/.test(l.s) || /espejo/.test(l.s)) return null;
  // «del aire (n = 1) al vidrio (n = 1,5)»: la preposición dice de cuál viene y a cuál va.
  const papel = q => (/\b(?:del|desde(?: el| la)?|de la|de) \w+[ (]*(?:n\d? ?=? ?)?(?:de indice(?: de refraccion)? )?$/.test(l.antes(q, 60)) ? 'de' : /\b(?:al?|a la|en(?: el| la| un| una)?|hacia(?: el| la)?) \w+[ (]*(?:n\d? ?=? ?)?(?:de indice(?: de refraccion)? |(?:de|con) (?:un )?indice(?: de refraccion)? (?:de )?)?$/.test(l.antes(q, 60)) ? 'a' : null);
  let de = ns.find(q => papel(q) === 'de'), a = ns.find(q => papel(q) === 'a');
  if (ns.length === 2) { if (!de || !a) return falta('refraccion', ['de qué medio sale la luz y a cuál entra', 'mba’e medio-guipa osẽ tesape ha mba’épepa oike']); }
  else if (!/\baire\b|\bvacio\b/.test(l.s) || (!de && !a)) return falta('refraccion', ['el índice de refracción del otro medio', 'ambue medio índice de refracción']);
  if (/(?:con|respecto (?:a|de)|desde) (?:la )?(?:superficie|horizontal)/.test(l.despues(G1, 45))) return falta('refraccion', ['el ángulo medido desde la normal (90° menos ese)', 'ángulo oñemedíva normal guive (90° − upéva)']);
  const c = new Cuaderno(l, 'refraccion', ['ley de Snell', 'Snell ley']); c.maneja.add('otro');
  const AIRE = ['en el aire', 'aire-pe'];
  if (de) c.dato('n_{1}', de, '', { nota: ['de donde viene', 'oúva haguégui'] }); else c.fija('n_{1}', 1, '', AIRE);
  if (a) c.dato('n_{2}', a, '', { nota: ['adonde entra', 'oikéva hápe'] }); else c.fija('n_{2}', 1, '', AIRE);
  c.dato('θ_{1}', G1, '°', { nota: ['desde la normal', 'normal guive'] });
  if (c.v['n_{1}'] < 1 || c.v['n_{2}'] < 1) return imposible('refraccion', 'un índice de refracción no puede ser menor que 1', 'índice de refracción ndaikatúi michĩve 1-gui');
  const s = c.v['n_{1}'] * Math.sin(rad(G1.si)) / c.v['n_{2}'];
  if (s > 1) return imposible('refraccion', 'con ese ángulo la luz no pasa: se refleja toda (reflexión total)', 'upe ángulo reheve tesape ndohasái: ojere jey opaite (reflexión total)');
  c.paso('θ_{2}', 'arcsen (n_{1} · sen θ_{1} / n_{2})', '°', { porque: ['Ley de Snell: n_{1} · sen θ_{1} = n_{2} · sen θ_{2}.', 'Snell ley: n_{1} · sen θ_{1} = n_{2} · sen θ_{2}.'] });
  c.resultado('θ_{2}', ['el ángulo de refracción', 'ángulo de refracción'], '°');
  c.prueba('n por el seno da lo mismo de los dos lados', 'n × seno ome’ẽ peteĩcha mokõive ládope', c.v['n_{1}'] * Math.sin(rad(G1.si)), c.v['n_{2}'] * Math.sin(rad(c.v['θ_{2}'])));
  return c;
}

/** En un espejo plano, el rayo sale con el mismo ángulo con que llegó. */
export function reflejo(l) {
  const G1 = una(l, 'G'), [p] = l.pide;
  if (!/\bespejo\b|\breflej\w+|\breflexion\b/.test(l.s) || !LUZ.test(l.s) || !G1 || l.datos.length !== 1 || l.pide.length !== 1 || p.que !== 'angulo' || /refrac|concav|convex|esferic|dos espejos/.test(l.s) || G1.si < 0 || G1.si > 90) return null;
  const zona = `${l.antes(G1, 40)} ${l.despues(G1, 45)}`, superficie = /(?:con|respecto (?:a|de|al|del)|desde|de) (?:el |la |del )?(?:espejo|superficie)/.test(l.despues(G1, 45)), normal = /normal|inciden/.test(zona) || /\bincid\w+/.test(l.s), entre = /\bentre\b/.test(`${p.antes.slice(-20)} ${p.cola}`);
  if (!superficie && !normal) return falta('reflexion', ['si ese ángulo se mide desde la normal o desde el espejo', 'upe ángulo oñemedípa normal guive térã espejo guive']);
  const c = new Cuaderno(l, 'reflexion', ['espejo plano', 'espejo plano']); c.maneja.add('otro');
  if (superficie) { c.dato('α', G1, '°', { nota: ['desde el espejo', 'espejo guive'] }); c.paso('θ_{i}', '90 − α', '°', { porque: ['Los ángulos de la luz se miden desde la normal, que forma 90° con el espejo.', 'Tesape ángulo oñemedi normal guive, ojapóva 90° espejo ndive.'] }); } else c.dato('θ_{i}', G1, '°', { nota: ['desde la normal', 'normal guive'] });
  c.paso('θ_{r}', 'θ_{i} + 0', '°', { formula: 'θ_{r} = θ_{i}', porque: ['Ley de la reflexión: sale con el mismo ángulo con que llega.', 'Reflexión ley: osẽ upe ángulo og̃uahẽ haguéichante.'] });
  if (entre) { c.paso('β', 'θ_{i} + θ_{r}', '°'); c.resultado('β', ['el ángulo entre los dos rayos', 'ángulo mokõive rayo apytépe'], '°'); } else c.resultado('θ_{r}', ['el ángulo de reflexión, desde la normal', 'ángulo de reflexión, normal guive'], '°');
  // El rayo que sale tiene la misma parte a lo largo del espejo y la otra dada vuelta.
  c.prueba('la parte a lo largo del espejo no cambia', 'espejo rupi ohóva noñemoambuéi', Math.sin(rad(c.v['θ_{r}'])) + 1, Math.sin(rad(superficie ? 90 - G1.si : G1.si)) + 1);
  return c;
}

/** v = c / n, y al revés. */
export function luzEnMedio(l) {
  const [n] = indices(l), v = una(l, 'V');
  if (!/\bluz\b/.test(l.s) || l.datos.length !== 1 || l.pide.length !== 1 || !(n ? pide(l, /^velocidad$/) : v && pide(l, /^indice$/))) return null;
  const c = new Cuaderno(l, 'refraccion', ['la luz en un medio', 'tesape peteĩ medio-pe']);
  ponerC(c);
  if (n) {
    if (n.si < 1) return imposible('refraccion', 'un índice de refracción no puede ser menor que 1', 'índice de refracción ndaikatúi michĩve 1-gui');
    c.dato('n', n, ''); c.paso('v', 'c / n', 'm/s', { porque: ['El índice dice cuántas veces más lenta va la luz que en el vacío.', 'Índice he’i mboy veces mbeguevépa oho tesape vacío-gui.'] }); c.resultado('v', 'v', 'm/s');
  } else {
    if (v.si > C * 1.001) return imposible('refraccion', 'nada va más rápido que la luz en el vacío', 'ndaipóri mba’eve oho pya’evéva tesapégui vacío-pe');
    c.dato('v', v, 'm/s'); c.paso('n', 'c / v', '', { cifras: 3 }); c.resultado('n', ['el índice de refracción', 'índice de refracción'], '');
  }
  c.prueba('índice por velocidad da la de la luz en el vacío', 'índice × velocidad ome’ẽ tesape velocidad vacío-pe', c.v.n * c.v.v, C, 1e-3);
  return c;
}

export const CLASICOS = { ultimosMetros, hastaVelocidad, dosQueCaen, sueltaDesdeAscensor, golpeQueSeOye, variosUnidos, ascensorQuePesa, variosEnLaPalanca, dondeApoyar, curvaPeraltada, snell, reflejo, luzEnMedio };
