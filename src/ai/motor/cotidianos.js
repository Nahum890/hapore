// Problemas de todos los días que en clase salen siempre y piden juntar dos
// ideas: el que tarda en pisar el freno, la energía que se pierde al frenar o en
// un rebote, la bomba de agua, las oscilaciones contadas y dos que salen para
// lados distintos. Mismas reglas que en mas.js: cada uno pide exactamente sus
// datos, tiene su comprobación y, si el enunciado trae algo más, no contesta.
import { Cuaderno, falta, imposible, simular } from './nucleo.js';
import { FRENA, gravedadDe, ponerG } from './cinematica.js';
import { EJE, rumboDe } from './mas.js';

const solo = (l, letras, ...otros) => l.datos.every(q => letras.includes(q.letra) || otros.includes(q));
const una = (l, letra) => (l.de(letra).length === 1 ? l.de(letra)[0] : null);
const pregunta = p => `${p.antes} ${p.frase} ${p.cola}`;
const maneja = (c, ...ids) => ids.forEach(x => c.maneja.add(x));

/** «Va a 72 km/h, tarda 0,8 s en reaccionar y frena a 5 m/s²». */
export function conReaccion(l) {
  const v = una(l, 'V'), t = una(l, 'T'), a = una(l, 'A');
  if (!v || !t || !a || !solo(l, 'VTAM') || l.datos.length > 4 || l.pide.length !== 1 || l.contadores.length || !FRENA.test(l.s) || !(a.si > 0)) return null;
  if (!/\breacci\w+|\ben (?:pisar|apretar|tocar) el freno|\bdarse cuenta\b|\bantes de (?:frenar|pisar el freno)\b/.test(`${l.antes(t, 40)} ${l.despues(t, 45)}`) || /\botr[oa]\b|\bacelera\b|\bobstaculo|\ba [A-Z]\d+ de\b/.test(l.s)) return null;
  const [p] = l.pide, q = pregunta(p), total = /\btotal\b|\bdesde que (?:ve|vio)\b|\bhasta (?:detener|parar|quedar|frenar)|\bpara (?:detener|parar)/.test(q), antes = /\breacci\w+|\bantes de (?:frenar|pisar|empezar)|\bhasta que (?:frena|pisa|empieza)/.test(q);
  if (!/^(?:distancia|tiempo)$/.test(p.que) || total === antes) return null;
  const c = new Cuaderno(l, 'mruv', ['reaccionar y frenar', 'orreacciona ha ofrena']);
  maneja(c, 'desfase', 'fases', 'antes-de', 'un-momento', 'pausa', 'reaccion');
  if (l.de('M').length) c.sobraDato(l.de('M')[0], 'La masa no hace falta: ya te dan cuánto frena.', 'Masa natekotevẽi: ojeʼémama mboýpa ofrena.');
  c.dato('v', v, 'm/s'); c.dato('t_{r}', t, 's', { nota: ['hasta que pisa el freno', 'opyrũ peve freno'] });
  c.paso('d_{r}', 'v · t_{r}', 'm', { porque: ['Mientras reacciona todavía no frena: sigue a la misma velocidad.', 'Orreacciona aja ndofrenái gueteri: oho peteĩ velocidad-pe.'] });
  if (antes) {
    if (p.que !== 'distancia') return null;
    c.sobraDato(a, 'Todavía no está frenando: ese dato no hace falta acá.', 'Ndofrenái gueteri: upe dato natekotevẽi ko’ápe.');
    c.resultado('d_{r}', ['lo que recorre antes de frenar', 'oguatáva ofrena mboyve'], 'm');
    c.prueba('sumando de a tramos cortitos', 'ambojoapy rupi mbykymi', simular(c.v.v, 0, c.v['t_{r}']).x, c.v['d_{r}']);
    return c;
  }
  c.dato('a', a, 'm/s²', { nota: ['cuánto frena', 'mboýpa ofrena'] });
  if (p.que === 'tiempo') { c.paso('t_{f}', 'v / a', 's', { porque: ['Lo que tarda en parar una vez que frena.', 'Mboy tiempopa opyta ofrena rire.'] }); c.paso('t', 't_{r} + t_{f}', 's'); c.resultado('t', ['el tiempo en total', 'tiempo opaite'], 's'); }
  else { c.paso('d_{f}', 'v² / (2 · a)', 'm', { porque: ['Lo que recorre frenando hasta quedar quieto.', 'Oguatáva ofrenávo opyta peve.'] }); c.paso('d', 'd_{r} + d_{f}', 'm'); c.resultado('d', ['la distancia en total, hasta parar', 'distancia opaite, opyta peve'], 'm'); }
  const tf = c.v.v / c.v.a;
  c.prueba('sumando la frenada de a tramos cortitos', 'ambojoapy rupi frenada michĩmi rupi', c.v['d_{r}'] + simular(c.v.v, -c.v.a, tf).x, c.v['d_{r}'] + c.v.v ** 2 / (2 * c.v.a));
  return c;
}

const CAMBIA = /\b(pierde|perdio|perdida|disminuye|disminuyo|gana|gano|aumenta|aumento|varia|vario|variacion|cambia|cambio)\b/;

/** «Un auto de 1200 kg frena de 90 a 36 km/h. ¿Cuánta energía cinética pierde?» */
export function energiaQueCambia(l) {
  const m = una(l, 'M'), vs = l.de('V');
  if (!m || vs.length !== 2 || !solo(l, 'MV') || l.pide.length !== 1 || l.pide[0].que !== 'energia-cinetica' || l.contadores.length) return null;
  const que = CAMBIA.exec(pregunta(l.pide[0]))?.[1], [v1, v2] = vs, entre = l.s.slice(l.s.indexOf(v1.marca) + v1.marca.length, l.s.indexOf(v2.marca));
  // La segunda tiene que ser adonde llega: «de V a V», «frena hasta V».
  if (!que || !/\b(?:a|hasta|en)\s*$/.test(entre) || /[.;?]|\botr[oa]\b/.test(entre) || (!/^ a $/.test(entre) && !/\b(?:fren|aceler|pas[ao]|baj|sub|disminuy|aument|reduc|lleg|cambi)\w*/.test(entre))) return null;
  const baja = /^(?:pierd|perd|dismin)/.test(que), sube = /^(?:gan|aument)/.test(que);
  if (baja && v2.si >= v1.si) return imposible('energia', 'la velocidad no baja: no pierde energía cinética', 'velocidad ndoguejýi: ndoperdéi energía cinética');
  if (sube && v2.si <= v1.si) return imposible('energia', 'la velocidad no sube: no gana energía cinética', 'velocidad ndojupíri: ndoganái energía cinética');
  const c = new Cuaderno(l, 'energia', ['la energía que cambia', 'energía iñambuéva']);
  maneja(c, 'comparar', 'un-momento');
  c.dato('m', m, 'kg'); c.dato('v_{1}', v1, 'm/s', { nota: ['al principio', 'iñepyrũme'] }); c.dato('v_{2}', v2, 'm/s', { nota: ['al final', 'ipahápe'] });
  c.paso('E_{c1}', '½ · m · v_{1}²', 'J'); c.paso('E_{c2}', '½ · m · v_{2}²', 'J');
  if (baja) c.paso('ΔE_{c}', 'E_{c1} − E_{c2}', 'J', { porque: ['Lo que tenía menos lo que le queda.', 'Oguerekóva mboyve oñemboguejývo hembýva.'] }); else c.paso('ΔE_{c}', 'E_{c2} − E_{c1}', 'J', { porque: ['La del final menos la del principio. Si da negativo, perdió.', 'Ipahápe oñemboguejývo iñepyrũme. Osẽramo negativo, operde.'] });
  c.resultado('ΔE_{c}', baja ? ['la energía cinética que pierde', 'energía cinética operdéva'] : sube ? ['la energía cinética que gana', 'energía cinética ogana va’ekue'] : ['el cambio de energía cinética', 'energía cinética ñemoambue'], 'J');
  c.prueba('sacándola de un solo golpe', 'peteĩ jave añónte', (baja ? -1 : 1) * c.v.m * (c.v['v_{2}'] - c.v['v_{1}']) * (c.v['v_{2}'] + c.v['v_{1}']) / 2, c.v['ΔE_{c}']);
  return c;
}

/** «Se suelta desde 1,8 m y rebota hasta 1,2 m. ¿Cuánta energía perdió?» */
export function rebotePierde(l) {
  const m = una(l, 'M'), ls = l.de('L'), gq = gravedadDe(l).q;
  if (!m || ls.length !== 2 || !solo(l, 'ML', gq) || l.pide.length !== 1 || !/^energia/.test(l.pide[0].que) || !/\bpierd|\bperd|\bdisip|\btransform/.test(pregunta(l.pide[0])) || !/\brebot/.test(l.s) || /\blanz\w+|\btir[ao]\b|\bcada\b|\bveces\b/.test(l.s) || l.contadores.length) return null;
  const sube = ls.find(q => /\b(?:rebota|reboto|rebotar|sube|subio|vuelve a subir)(?: \w+){0,3} (?:hasta|a)(?: \w+){0,3}\s*$/.test(l.antes(q, 50))), h = ls.find(q => q !== sube);
  if (!sube || !/\b(?:desde|de|a)(?: \w+){0,3}\s*$/.test(l.antes(h, 30))) return null;
  if (sube.si > h.si) return imposible('energia', 'no puede rebotar más alto de donde cayó', 'ndaikatúi orrebota yvateve ho’a haguégui');
  const c = new Cuaderno(l, 'energia', ['la energía que se pierde en un rebote', 'energía oñeperdéva rebote-pe']);
  maneja(c, 'choque', 'fases', 'comparar', 'un-momento', 'vuelta');
  c.dato('m', m, 'kg'); c.dato('h_{1}', h, 'm', { nota: ['de donde cae', 'moõguipa ho’a'] }); c.dato('h_{2}', sube, 'm', { nota: ['hasta donde rebota', 'moõ pevépa orrebota'] }); ponerG(c, l);
  c.paso('E', 'm · g · (h_{1} − h_{2})', 'J', { porque: ['Si no perdiera nada, volvería a la misma altura.', 'Ndoperdéirire mba’eve, ojevýne upe altura-pe.'] });
  c.resultado('E', ['la energía que pierde', 'energía operdéva'], 'J');
  c.prueba('la de arriba menos la que le queda', 'yvatepegua oñemboguejývo hembýva', c.v.m * c.v.g * c.v['h_{1}'] - c.v.m * c.v.g * c.v['h_{2}'], c.v.E);
  return c;
}

/** «Una bomba sube 200 litros de agua por minuto a 15 m». */
export function bombaDeAgua(l) {
  const Q = una(l, 'Ñ'), h = una(l, 'L'), gq = gravedadDe(l).q;
  if (!Q || !h || !solo(l, 'ÑL', gq) || l.pide.length !== 1 || l.pide[0].que !== 'potencia' || l.contadores.length || !/\bagua\b|\bbomba\b/.test(l.s) || /\baceite|\bnafta|\bgasoil|\bmercurio|\bpetroleo|\bleche|\brendimiento|\beficien|\brozamiento|\bcae\b|\bcascada|\brepresa|\bturbina|\bcano de\b/.test(l.s)) return null;
  if (!/\b(?:sub|elev|lev|bomb|sac|extra)\w*/.test(l.s)) return null;
  const c = new Cuaderno(l, 'potencia', ['bomba de agua', 'y bomba']);
  c.dato('Q', Q, 'm³/s', { nota: ['cuánta agua por segundo', 'mboy y káda segundo'] }); c.dato('h', h, 'm'); c.fija('ρ', 1000, 'kg/m³', ['es agua', 'ha’e y']); ponerG(c, l);
  c.paso('P', 'ρ · Q · g · h', 'W', { porque: ['ρ · Q es la masa de agua que sube cada segundo.', 'ρ · Q ha’e y masa ojupíva káda segundo.'] });
  c.resultado('P', 'Pot', 'W'); c.nota('Es la potencia útil: el motor de verdad gasta un poco más.', 'Ha’e potencia útil: motor añetegua ogasta michĩmi hetave.');
  c.prueba('el trabajo de un minuto dividido 60 segundos', 'peteĩ minuto rembiapo oñemboja’óva 60 segundo-pe', c.v['ρ'] * c.v.Q * 60 * c.v.g * c.v.h / 60, c.v.P);
  return c;
}

/** «Un péndulo da 20 oscilaciones en 40 s»: período, frecuencia o largo del hilo. */
export function oscilacionesContadas(l) {
  const t = una(l, 'T'), n = una(l, 'X'), gq = gravedadDe(l).q;
  if (!t || !n || !solo(l, 'TX', gq) || l.pide.length !== 1 || !/\bpendulo\b|\boscil|\bvaiven|\bhamaca|\bcolumpio/.test(l.s) || !/^ (?:oscilaciones|vaivenes|idas y vueltas|veces)\b/.test(l.despues(n, 30)) || !(n.si > 0) || /\bmedia|\bmitad|\botro\b/.test(l.s)) return null;
  const [p] = l.pide, largo = p.que === 'distancia' && /\bpendulo\b/.test(l.s) && /\bmide\b|\blargo\b|\blongitud\b/.test(pregunta(p));
  if (!largo && !/^(?:periodo|frecuencia)$/.test(p.que)) return null;
  const c = new Cuaderno(l, 'ondas', ['oscilaciones contadas', 'oscilación ojepapáva']);
  c.contadores = true; maneja(c, 'vuelta');
  c.dato('t', t, 's'); c.dato('n', n, '');
  if (p.que === 'frecuencia') { c.paso('f', 'n / t', 'Hz', { porque: ['Cuántas hace en cada segundo.', 'Mboýpa ojapo káda segundo.'] }); c.resultado('f', 'f', 'Hz'); c.prueba('con esa frecuencia salen las mismas oscilaciones', 'upe frecuencia reheve osẽ umi oscilación', c.v.f * c.v.t, c.v.n); return c; }
  c.paso('T', 't / n', 's', { porque: ['El período es lo que tarda una sola.', 'Período ha’e mboy tiempopa otarda peteĩ añónte.'] });
  if (!largo) { c.resultado('T', 'periodo', 's'); c.prueba('con ese período salen las mismas oscilaciones', 'upe período reheve osẽ umi oscilación', c.v.t / c.v.T, c.v.n); return c; }
  ponerG(c, l); c.paso('L', 'g · (T / (2 · π))²', 'm'); c.resultado('L', ['el largo del péndulo', 'péndulo puku'], 'm');
  c.prueba('con ese largo tarda lo mismo', 'upe puku reheve otarda peteĩcha', c.v.n * 2 * Math.PI * Math.sqrt(c.v.L / c.v.g), c.v.t);
  return c;
}

/** «Uno camina 60 m al norte y el otro 80 m al oeste. ¿A qué distancia quedan?» */
export function dosCaminos(l) {
  const ds = l.de('L');
  if (ds.length !== 2 || !solo(l, 'L') || l.pide.length !== 1 || l.pide[0].que !== 'distancia' || l.contadores.length > 1 || !/\bun[oa]\b[^.?]*\botr[oa]\b/.test(l.s) || /\b(?:tres|cuatro|cinco)\b/.test(l.t)) return null;
  if (!/\bentre (?:ellos|ellas|los dos|las dos|ambos|ambas|si)\b|\bun[oa] (?:del|de la|de) otr[oa]\b|\bsepara\w*/.test(pregunta(l.pide[0]))) return null;
  const r = ds.map(q => rumboDe(l, q));
  if (!r[0] || !r[1]) return null;
  if (!/\bmism[oa] (?:punto|lugar|esquina|casa|sitio|parada|puerta|escuela|plaza)|\bjuntos\b|\bse separan\b/.test(l.s)) return falta('vectores', ['si salen los dos del mismo lugar', 'osẽpa mokõive peteĩ hendágui']);
  const [a, b] = r.map(x => EJE[x]), punto = a[0] * b[0] + a[1] * b[1];
  const c = new Cuaderno(l, 'vectores', ['dos que se separan', 'mokõi ojeseparáva']);
  c.contadores = true; maneja(c, 'otro', 'direccion', 'fases');
  ds.forEach((q, i) => c.dato(`d_{${i + 1}}`, q, 'm', { nota: [`hacia ${r[i]}`, `${r[i]} gotyo`] }));
  if (punto === 0) c.paso('d', '√(d_{1}² + d_{2}²)', 'm', { porque: ['Van en ángulo recto: la distancia es la hipotenusa.', 'Oho ángulo recto-pe: distancia ha’e hipotenusa.'] });
  else if (punto < 0) c.paso('d', 'd_{1} + d_{2}', 'm', { porque: ['Van para lados opuestos: las distancias se suman.', 'Oho ambue ládo gotyo: distancia-kuéra ojejoapy.'] });
  else c.paso('d', ds[0].si >= ds[1].si ? 'd_{1} − d_{2}' : 'd_{2} − d_{1}', 'm', { porque: ['Van para el mismo lado: importa cuánto le saca uno al otro.', 'Oho peteĩ gotyo: ojehecha mboýpa oguereko hetave.'] });
  c.resultado('d', ['la distancia entre los dos', 'distancia mokõivéva apytépe'], 'm');
  c.prueba('con las posiciones de cada uno', 'káda peteĩ renda reheve', Math.hypot(a[0] * ds[0].si - b[0] * ds[1].si, a[1] * ds[0].si - b[1] * ds[1].si), c.v.d);
  return c;
}

export const COTIDIANOS = { conReaccion, energiaQueCambia, rebotePierde, bombaDeAgua, oscilacionesContadas, dosCaminos };
