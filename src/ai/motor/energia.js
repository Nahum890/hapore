// Trabajo, potencia y energía. Las tres comparten datos (fuerza, distancia,
// masa, altura, tiempo, velocidad), así que lo primero es saber qué pasa:
// ¿levantan algo, lo empujan, cae, frena, lo lanza un resorte? Con eso se
// eligen las leyes que valen y se encadenan.
import { Cuaderno, derivar, duda, falta, imposible, ver } from './nucleo.js';
import { CONSTANTE, FRENA, HASTA_PARAR, REPOSO, REPOSO_FINAL, gravedadDe, ponerG, velocidades } from './cinematica.js';
import { LISO } from './leer.js';

const pide = (l, re) => l.pide.some(p => re.test(p.que));
const LEVANTA = /levant\w+|\bsub\w+|\belev\w+|\biz[ao]\w*|\balz[ao]\w*|bombe\w+|\bsac\w+ (?:agua|del pozo)|hasta (?:un|una|el|la) (?:altura|techo|terraza|\w+ piso|tanque)|a una altura|de altura|\bascien\w+|trep\w+|escal\w+|hacia arriba/;
const HORIZONTAL = /horizontal|arrastr\w+|empuj\w+|\bsuelo\b|\bpiso\b|desplaz\w+|remolc\w+|desliz\w+/;
const PESO_DE = /(?:pesa|peso de|peso es(?: de)?|de peso)\s*$/;
const RENDIMIENTO = /rendimiento|eficiencia|aprovech\w+/;
const SIN_ROZ = LISO;
const VUELA = /\bvuel\w+|\bvol(?:ando|aba|ar)\b|\bavion\w*|\bpajaro\b|\bdron\b|\bhelicoptero\b|\bglobo\b|\ben el aire\b|sobrevuel\w+|\bpaloma\b|\baguila\b/;
const DESDE_VERTICAL = /(?:respecto (?:a|de)|con) (?:la )?vertical/;

const roz = (l, q) => /(?:rozamiento|friccion|roce)(?: \w+){0,6}\s*$/.test(l.antes(q, 60).replace(/^.*[.?;]/, '')) || /^ (?:de |por (?:el )?)(?:fuerza de )?(?:rozamiento|friccion|roce)/.test(l.despues(q));

/* ---------- Tablas de leyes ---------- */

// Levantar algo derecho hacia arriba, sin acelerarlo.
const SUBIR = {
  W: [[['m', 'g', 'h'], 'm · g · h', ['Para subirlo hay que vencer el peso (m · g) a lo largo de la altura.', 'Ojehupi hag̃ua oñevence va’erã peso (m · g) altura pukukue.']], [['P_{e}', 'h'], 'P_{e} · h', ['El trabajo para subirlo es peso por altura.', 'Trabajo ojehupi hag̃ua: peso × altura.']], [['P', 't'], 'P · t']],
  P: [[['W', 't'], 'W / t', ['Potencia es trabajo dividido tiempo.', 'Potencia ha’e trabajo oñemboja’óva tiempo rehe.']], [['m', 'g', 'v'], 'm · g · v', ['A velocidad constante, potencia es fuerza por velocidad, y la fuerza es el peso.', 'Velocidad constante-pe, potencia ha’e fuerza × velocidad, ha fuerza ha’e peso.']], [['P_{e}', 'v'], 'P_{e} · v']],
  t: [[['W', 'P'], 'W / P'], [['h', 'v'], 'h / v']],
  h: [[['W', 'm', 'g'], 'W / (m · g)'], [['W', 'P_{e}'], 'W / P_{e}'], [['v', 't'], 'v · t']],
  m: [[['W', 'g', 'h'], 'W / (g · h)'], [['P', 'g', 'v'], 'P / (g · v)'], [['P_{e}', 'g'], 'P_{e} / g']],
  'P_{e}': [[['W', 'h'], 'W / h'], [['P', 'v'], 'P / v'], [['m', 'g'], 'm · g']],
  v: [[['P', 'm', 'g'], 'P / (m · g)'], [['P', 'P_{e}'], 'P / P_{e}'], [['h', 't'], 'h / t']],
};
const U_SUBIR = { W: 'J', P: 'W', t: 's', h: 'm', m: 'kg', 'P_{e}': 'N', v: 'm/s' };
// Una fuerza que empuja a lo largo del camino.
const EMPUJAR = {
  W: [[['F', 'd'], 'F · d'], [['P', 't'], 'P · t']],
  P: [[['W', 't'], 'W / t', ['Potencia es trabajo dividido tiempo.', 'Potencia ha’e trabajo oñemboja’óva tiempo rehe.']], [['F', 'v'], 'F · v', ['A velocidad constante, potencia es fuerza por velocidad.', 'Velocidad constante-pe, potencia ha’e fuerza × velocidad.']]],
  t: [[['W', 'P'], 'W / P'], [['d', 'v'], 'd / v']],
  F: [[['W', 'd'], 'W / d'], [['P', 'v'], 'P / v']],
  d: [[['W', 'F'], 'W / F'], [['v', 't'], 'v · t']],
  v: [[['P', 'F'], 'P / F'], [['d', 't'], 'd / t']],
};
const U_EMPUJAR = { W: 'J', P: 'W', t: 's', F: 'N', d: 'm', v: 'm/s' };

const NOMBRE_DATO = { W: ['el trabajo', 'trabajo'], P: ['la potencia', 'potencia'], t: ['el tiempo', 'tiempo'], h: ['la altura', 'altura'], m: ['la masa', 'masa'], v: ['la velocidad', 'velocidad'], F: ['la fuerza', 'fuerza'], d: ['la distancia', 'distancia'], 'P_{e}': ['el peso', 'peso'] };
/** Lo que falta para sacar `sim`: los datos de la ley que está más cerca de cerrar. */
function loQueFalta(c, tabla, sim) {
  const opciones = (tabla[sim] ?? []).map(([usa]) => usa.filter(s => s !== 'g' && !c.tiene(s))).filter(x => x.length && x.every(s => NOMBRE_DATO[s])).sort((a, b) => a.length - b.length);
  return (opciones[0] ?? []).map(s => NOMBRE_DATO[s]);
}

/* ---------- Trabajo y potencia ---------- */

export function trabajoYPotencia(l) {
  if (!l.pide.length || !(pide(l, /^(?:trabajo|potencia|rendimiento)$/) || l.de('P').length || (l.de('E').length && pide(l, /^(?:tiempo|fuerza|distancia|altura|masa|energia)$/)) || /\btrabajo\b|potencia/.test(l.s))) return null;
  if (/resorte|volt\w*|amper\w*|resistencia|calor|temperatura|\bohm|hidraul|piston|embolo|torque|energia (?:cinetica|potencial|mecanica|electrica)|momento lineal|lampar|foco|heladera|televis|ventilador electrico|consum\w+ (?:de )?energia|encendid|kwh|resbal\w+ por|circular|resorte/.test(l.s) && !/trabajo/.test(l.s.replace(/energia (?:cinetica|potencial)/g, ''))) return null;
  if (!l.datos.every(q => 'FMLTVPEGRUA'.includes(q.letra))) return l.datos.some(q => q.dim === 'coeficiente') && pide(l, /^trabajo$/) ? trabajoConRozamiento(l) : null;
  if (pide(l, /^(?:energia-cinetica|energia-potencial|energia-mecanica|energia-perdida|calor)$/)) return null;
  const F0 = l.de('F'), ms = l.de('M'), ls = l.de('L'), ts = l.de('T'), vs = l.de('V'), Ps = l.de('P'), Es = l.de('E'), gs = l.de('G'), Rs = l.de('R'), Us = l.de('U');
  const gq = gravedadDe(l).q;
  if (l.de('A').some(q => q !== gq)) return trabajoAcelerando(l);
  const fr = F0.filter(q => roz(l, q)), fs = F0.filter(q => !fr.includes(q));
  if (ms.length > 1 || ts.length > 1 || Es.length > 1 && !RENDIMIENTO.test(l.s) || gs.length > 1 || fr.length > 1 || Us.length > 1 || Rs.length > 1) return duda('trabajo', 'hay varios datos de la misma clase y no estoy seguro de cuál va en cada parte', 'oĩ heta dato peteĩchagua ha ndaikuaaporãi mava oho káda hendápe');
  if (vs.length === 2 || (vs.length === 1 && ms.length && !LEVANTA.test(l.s) && !fs.length)) return trabajoPorEnergia(l);
  if (vs.length > 1) return null;
  const rend = RENDIMIENTO.test(l.s) || Rs.length > 0;
  if (Ps.length > (rend ? 2 : 1)) return null;
  const [m] = ms, [t] = ts, [v] = vs, [U] = Us, [ang] = gs;
  const pesoDado = fs.find(q => PESO_DE.test(l.antes(q)) || /^ de peso/.test(l.despues(q)));
  const fuerzas = fs.filter(q => q !== pesoDado);
  const tema = pide(l, /^(?:potencia|rendimiento)$/) || Ps.length ? 'potencia' : 'trabajo';
  if (/(?:sostien\w+|sosten\w+|aguant\w+|mantien\w+)/.test(l.s) && /sin mover|quiet[oa]|en el mismo lugar|inmovil|sin (?:que se mueva|desplaz)/.test(l.s) && pide(l, /^trabajo$/) && l.pide.length === 1) {
    const c0 = new Cuaderno(l, 'trabajo', null);
    for (const q of l.datos) c0.usar(q);
    c0.fija('d', 0, 'm', ['no se mueve', 'noñemomýi']); c0.v.F = 1;
    c0.resultado('W', 'W', 'J', 0); c0.nota('Sin desplazamiento no hay trabajo, aunque te canses.', 'Desplazamiento’ỹre ndaipóri trabajo, rekane’õ ramo jepe.');
    c0.prueba('cualquier fuerza por 0 metros da 0', 'oimeraẽ fuerza × 0 metro ome’ẽ 0', 0 * 5, 0);
    return c0;
  }
  const sube = LEVANTA.test(l.s) && (m || U || pesoDado || !fuerzas.length);
  const c = new Cuaderno(l, tema, null);

  /* -- Con una fuerza aplicada -- */
  if (fuerzas.length) {
    if (fuerzas.length > 1) return duda('trabajo', 'hay más de una fuerza: preguntame por el trabajo de cada una por separado', 'oĩ hetave fuerza: eporandu chéve káda peteĩ trabajo rehe');
    if (ang && DESDE_VERTICAL.test(l.s)) return duda('trabajo', 'el ángulo está medido desde la vertical: decime el ángulo con el desplazamiento', 'ángulo oñemedi vertical-gui: ere chéve ángulo desplazamiento ndive');
    if (ls.length > 1) return duda('trabajo', 'hay dos distancias: decime cuál es la que recorre mientras la fuerza actúa', 'oĩ mokõi distancia: ere mávapa oguata fuerza omomýi jave');
    const [F] = fuerzas, [d] = ls;
    c.dato('F', F, 'N'); if (d) c.dato('d', d, 'm'); if (t) c.dato('t', t, 's'); if (v) c.dato('v', v, 'm/s');
    if (Es[0]) c.dato('W', Es[0], 'J');
    if (ang) c.dato('θ', ang, '°');
    if (m) c.sobraDato(m, 'La masa no hace falta: ya tenés la fuerza.', 'Masa natekotevẽi: reguerekóma fuerza.');
    if (pesoDado) c.sobraDato(pesoDado, 'El peso no hace falta: ya tenés la fuerza.', 'Peso natekotevẽi: reguerekóma fuerza.');
    if (U) return null;
    const pideNeto = /trabajo (?:neto|total|resultante)/.test(l.s), pideRoz = /trabajo (?:(?:que )?(?:hace|realiza|realizado|efectuado) (?:por )?(?:la fuerza de |el |la )?|de (?:la fuerza de |la |el )?|del )(?:rozamiento|friccion|roce)/.test(l.s);
    if (fr[0]) { if (pideNeto || pideRoz) c.dato('f_{r}', fr[0], 'N'); else c.sobraDato(fr[0], 'El rozamiento hace su propio trabajo, en contra: acá se pide el de la fuerza.', 'Rozamiento ojapo itrabajo, ojokóva: ápe ojejerure fuerza mba’e.'); }
    else if (pideRoz) return falta('trabajo', ['la fuerza de rozamiento', 'fuerza de rozamiento']);
    const perpendicular = /en (?:una )?direccion perpendicular|perpendicular(?:es)? (?:a la fuerza|al (?:desplaz|movim)|entre si)|fuerza (?:\w+ ){0,3}perpendicular/.test(l.s) && !ang && !v || /perpendicular|(?:lleva|carga|camina|transporta|traslada)(?: \w+){0,8} horizontal/.test(l.s) && !ang && /perpendicular al (?:desplaz|movim)|sobre (?:la cabeza|el hombro)|en (?:la|las) manos?/.test(l.s);
    if (perpendicular) { c.fija('θ', 90, '°', ['la fuerza es perpendicular al camino', 'fuerza perpendicular tape rehe']); }
    if (c.tiene('F', 'd')) {
      if (Es[0]) return null;
      if (c.tiene('θ')) { c.paso('W', 'F · d · cos θ', 'J', { porque: ['Solo hace trabajo la parte de la fuerza que va para donde se mueve.', 'Ojapo trabajo fuerza pehẽngue ohóva oñemomyiháme año.'] }); }
      else c.paso('W', 'F · d', 'J', { porque: ['La fuerza va en la misma dirección en que se mueve.', 'Fuerza oho oñemomyiháme voi.'] });
    } else if (ang && !(Es[0] && (d || pide(l, /^(?:fuerza|distancia)$/)))) return falta('trabajo', ['la distancia', 'distancia']);
    for (const p of l.pide) {
      if (p.que === 'trabajo' || p.que === 'energia') {
        if (pideRoz) { c.paso('W_{r}', '0 − f_{r} · d', 'J', { formula: 'W_{r} = −f_{r} · d', porque: ['El rozamiento va en contra: su trabajo es negativo.', 'Rozamiento oho rovái: itrabajo negativo.'] }); c.resultado('W_{r}', ['el trabajo del rozamiento', 'rozamiento trabajo'], 'J'); }
        else if (pideNeto && fr[0]) { c.paso('W_{n}', 'W − f_{r} · d', 'J', { porque: ['Se resta lo que se come el rozamiento.', 'Ojeipe’a rozamiento ho’úva.'] }); c.resultado('W_{n}', ['el trabajo neto', 'trabajo neto'], 'J'); }
        else { if (!c.tiene('W')) { const x = derivar(c, EMPUJAR, U_EMPUJAR, 'W'); if (!Number.isFinite(x)) return falta('trabajo', ['la distancia', 'distancia']); } c.resultado('W', 'W', 'J'); }
      } else if (p.que === 'potencia') { const x = derivar(c, EMPUJAR, U_EMPUJAR, 'P'); if (!Number.isFinite(x)) return falta('potencia', ...[!t && !v && ['el tiempo', 'tiempo'], !d && !v && ['la distancia', 'distancia']].filter(Boolean)); c.resultado('P', 'Pot', 'W'); }
      else if (p.que === 'tiempo' && Ps[0]) { if (!c.tiene('P')) c.dato('P', Ps[0], 'W'); const x = derivar(c, EMPUJAR, U_EMPUJAR, 't'); if (!Number.isFinite(x)) return falta('potencia', ['la distancia', 'distancia']); c.resultado('t', 't', 's'); }
      else if (/^(?:velocidad|distancia)$/.test(p.que)) { if (Ps[0] && !c.tiene('P')) c.dato('P', Ps[0], 'W'); if (p.que === 'distancia' && c.tiene('W', 'θ')) c.paso('d', 'W / (F · cos θ)', 'm'); const s = p.que === 'velocidad' ? 'v' : 'd'; if (c.datos.some(x => x.sim === s)) return null; const x = derivar(c, EMPUJAR, U_EMPUJAR, s); if (!Number.isFinite(x)) return p.que === 'distancia' && !Ps.length ? falta('trabajo', ['el trabajo', 'trabajo']) : null; c.resultado(s, s, U_EMPUJAR[s]); }
      else return null;
    }
    const w = c.v;
    if (c.tiene('W', 'd')) { const cos = c.tiene('θ') ? Math.cos(w['θ'] * Math.PI / 180) : 1; let s = 0; for (let i = 0; i < 200; i += 1) s += w.F * cos * (w.d / 200); c.prueba('sumando el trabajo de a tramos cortitos', 'ambojoapy rupi trabajo tramo michĩmíme', s + 1, w.W + 1, 1e-9); }
    if (c.tiene('P', 't', 'W')) c.prueba('la potencia por el tiempo devuelve el trabajo', 'potencia × tiempo ome’ẽ jey trabajo', w.P * w.t, w.W);
    if (c.tiene('P', 'v')) c.prueba('en un segundo hace ese trabajo', 'peteĩ segundo-pe ojapo upe trabajo', w.F * (w.v * 1), w.P);
    if (c.tiene('W_{n}')) c.prueba('fuerza neta por distancia', 'fuerza neta × distancia', w['W_{n}'] / w.d, w.F * (c.tiene('θ') ? Math.cos(w['θ'] * Math.PI / 180) : 1) - w['f_{r}']);
    if (c.tiene('W_{r}')) c.prueba('el rozamiento quita esa energía', 'rozamiento oipe’a upe energía', -w['W_{r}'] / w.d, w['f_{r}']);
    return c;
  }

  /* -- Solo el rozamiento -- */
  if (fr[0] && ls.length === 1 && pide(l, /^(?:trabajo|energia)$/) && !ms.length) {
    c.dato('f_{r}', fr[0], 'N'); c.dato('d', ls[0], 'm'); if (t) return null;
    c.paso('W_{r}', '0 − f_{r} · d', 'J', { formula: 'W_{r} = −f_{r} · d', porque: ['El rozamiento va en contra: su trabajo es negativo.', 'Rozamiento oho rovái: itrabajo negativo.'] });
    c.resultado('W_{r}', ['el trabajo del rozamiento', 'rozamiento trabajo'], 'J'); c.prueba('el rozamiento quita esa energía', 'rozamiento oipe’a upe energía', -c.v['W_{r}'] / c.v.d, c.v['f_{r}']);
    return c;
  }

  /* -- Levantar algo (o solo W, P y t) -- */
  if ((m || pesoDado || U) && !sube) {
    if (/(?:lleva|carga|camina|transporta|traslada)\w*/.test(l.s) && HORIZONTAL.test(l.s)) return duda('trabajo', 'si lo llevás en horizontal, la fuerza que lo sostiene es para arriba y no hace trabajo; ¿hay alguna fuerza que empuje para adelante?', 'reraháramo horizontal, fuerza ojokóva oho yvate ha ndojapói trabajo; ¿oĩpa fuerza omuañáva tenonde gotyo?');
    if (/trabajo (?:\w+ ){0,5}(?:rozamiento|friccion|roce)/.test(l.s) && pide(l, /^trabajo$/)) return falta('trabajo', ['el coeficiente de rozamiento (o la fuerza de rozamiento)', 'coeficiente de rozamiento (térã fuerza de rozamiento)']);
    return falta('trabajo', ['la fuerza que lo mueve', 'fuerza omomýiva']);
  }
  if (ang) { if (!(m && ls.length)) return null; return duda('trabajo', 'es un plano inclinado: decime la altura a la que sube o la fuerza que hacen', 'ha’e plano inclinado: ere mba’e altura-pepa ojupi térã mba’e fuerza ojapo'); }
  // Con dos longitudes, la que cuenta es la altura.
  let h = ls[0];
  if (ls.length > 1) {
    const alturas = ls.filter(q => /altur\w+(?: \w+){0,3} $|(?:altura|alto|sube|subir|levanta\w*)(?: \w+){0,4} $/.test(l.antes(q, 30)) && !/(?:rampa|plano|largo|longitud|recorr\w+)(?: \w+){0,3} $/.test(l.antes(q, 30)) || /^ de (?:altura|alto)/.test(l.despues(q)));
    if (alturas.length !== 1 || ls.length !== 2) return duda('trabajo', 'hay dos distancias y no distingo cuál es la altura', 'oĩ mokõi distancia ha ndaikuaái máva altura');
    [h] = alturas; c.sobraDato(ls.find(q => q !== h), 'Contra el peso solo cuenta la altura, no el largo del camino.', 'Peso rovái altura año ojepapa, ndaha’éi tape puku.');
  } else if (h && /\b(?:rampa|plano inclinado|cuesta|pendiente|tablon|escalera|barranca)\b/.test(l.s) && !/altur\w+(?: \w+){0,4} $|\balto(?: \w+){0,2} $/.test(l.antes(h, 40)) && !/^ (?:de (?:altura|alto|desnivel)|del suelo|mas arriba)/.test(l.despues(h))) return falta(tema, ['la altura a la que sube', 'altura ojupiha']);
  // Sin levantar nada, el trabajo es de la fuerza que empuja.
  if (h && !m && !pesoDado && !U && !sube && !pide(l, /^fuerza$/) && !Es.length && !Ps.length) return falta(tema, ['la fuerza', 'fuerza']);
  if (h && !m && !pesoDado && !U && !pide(l, /^(?:masa|peso|fuerza)$/)) return falta(tema, ['la masa', 'masa']);
  const contador = l.contadores.filter(x => !/^(?:personas|hombres|obreros|chicos|amigos|albaniles|motores|pisos|viajes)$/.test(x.que));
  let n = 1;
  if (m) {
    const cadaUno = /cada un[oa]|\bc\/u\b/.test(l.s);
    const [ct] = contador;
    if (ct && (cadaUno || new RegExp(`${ct.marca} \\w+ (?:de \\w+ )?(?:de|con|que pesan) (?:una masa de )?${m.marca}\\b`).test(l.s))) { n = ct.n; c.contadores = true; c.fija('n', n, '', [ct.que, ct.que]); c.dato('m_{1}', m, 'kg'); c.paso('m', 'n · m_{1}', 'kg'); if (/^X/.test(ct.marca)) c.usar(l.dato(ct.marca)); } else if (ct) return null; else c.dato('m', m, 'kg');
    c.contadores = true;
  } else if (U) {
    if (!/\bagua\b/.test(l.s)) return falta(tema, ['la densidad del líquido (solo sé la del agua)', 'líquido densidad (y mba’e año aikuaa)']);
    c.dato('V', U, 'm³'); c.fija('ρ', 1000, 'kg/m³', ['densidad del agua', 'y densidad']);
    c.paso('m', 'ρ · V', 'kg', { porque: ['Un litro de agua tiene 1 kg de masa.', 'Peteĩ litro y oguereko 1 kg masa.'] });
  } else if (pesoDado) c.dato('P_{e}', pesoDado, 'N');
  if (h) c.dato('h', h, 'm'); if (t) c.dato('t', t, 's');
  if (v) { if (!CONSTANTE.test(l.s) && !Ps.length && !pide(l, /^potencia$/)) return null; c.dato('v', v, 'm/s'); }
  if (Es[0] && !(rend && Es.length > 1)) c.dato('W', Es[0], 'J'); else if (Es.length > 1) {
    const util = Es.find(q => /util|aprovech|entrega|produce/.test(l.antes(q, 40))), total = Es.find(q => q !== util);
    if (!util || !pide(l, /^rendimiento$/)) return null;
    c.dato('W_{u}', util, 'J'); c.dato('W_{t}', total, 'J'); c.paso('η', 'W_{u} / W_{t} · 100', '%'); c.resultado('η', 'rend', '%');
    if (c.v['η'] > 100 + 1e-9) return imposible('potencia', 'la energía útil no puede ser mayor que la que recibe', 'energía útil ndaikatúi tuichave ohupytývagui');
    c.prueba('esa parte de la energía total da la útil', 'upe energía total pehẽngue ome’ẽ útil', c.v['η'] / 100 * total.si, util.si); return l.pide.length > 1 ? null : c;
  }
  if (m || U || (pesoDado && pide(l, /^masa$/)) || pide(l, /^masa$/)) ponerG(c, l);

  // Rendimiento: la potencia (o energía) que entra no es la que se aprovecha.
  const esUtil = q => /util(?: \w+){0,3} $/.test(l.antes(q)) || /^ (?:de potencia )?util/.test(l.despues(q));
  let sinP = null;
  if (!rend && Ps.length === 1 && !esUtil(Ps[0]) && /\butil(?:es)?\b/.test(l.s) && /consum\w+|absorb\w+|recib\w+|toma de/.test(l.s)) return falta('potencia', ['el rendimiento', 'rendimiento']);
  if (rend) {
    const util = Ps.find(esUtil), motor = Ps.find(q => q !== util);
    if (Rs[0]) c.dato('η', Rs[0], '%', { factor: 100 });
    if (Rs[0] && (Rs[0].valor > 100 || Rs[0].valor <= 0)) return imposible('potencia', 'un rendimiento tiene que estar entre 0 y 100 %', 'rendimiento oĩ va’erã 0 ha 100 % apytépe');
    if (util) c.dato('P', util, 'W');
    if (motor) c.dato('P_{m}', motor, 'W', { nota: ['la que consume', 'ohupytýva'] });
    if (Rs[0] && motor && !util) c.paso('P', 'η / 100 · P_{m}', 'W', { porque: ['Solo esa parte de la potencia se aprovecha.', 'Upe potencia pehẽngue añónte ojepuru.'] });
    if (pide(l, /^rendimiento$/)) {
      if (!motor) return falta('potencia', ['la potencia que consume', 'potencia ohupytýva']);
      if (!c.tiene('P')) { delete c.v.P; if (!Number.isFinite(derivar(c, SUBIR, U_SUBIR, 'P'))) return falta('potencia', ['la potencia útil', 'potencia útil']); }
      if (c.v.P > c.v['P_{m}'] * (1 + 1e-9)) return imposible('potencia', 'la potencia útil da más que la que consume: revisá los datos', 'potencia útil osẽ tuichave ohupytývagui: ehecha umi dato');
      c.paso('η', 'P / P_{m} · 100', '%'); 
    }
    sinP = !motor && !util;
  } else if (Ps[0]) c.dato('P', Ps[0], 'W');

  const NOM = { trabajo: ['W', 'W', 'J'], energia: ['W', 'E', 'J'], potencia: ['P', 'Pot', 'W'], tiempo: ['t', 't', 's'], altura: ['h', 'h', 'm'], distancia: ['h', 'h', 'm'], masa: ['m', 'm', 'kg'], peso: ['P_{e}', 'P', 'N'], fuerza: ['P_{e}', 'F', 'N'], velocidad: ['v', 'v', 'm/s'], rendimiento: ['η', 'rend', '%'] };
  for (const p of l.pide) {
    const n0 = NOM[p.que];
    if (!n0) return null;
    const [sim, que, unidad] = n0;
    if (c.datos.some(x => x.sim === sim) && !(sim === 'P' && rend)) return null;
    if (sim === 'P' && rend && !/util/.test(`${p.cola} ${p.frase.slice(p.frase.indexOf(p.cola) - 20)}`)) {
      // «¿Qué potencia debe tener el motor si rinde 75 %?»
      if (c.tiene('P_{m}')) { c.resultado('P', ['la potencia útil', 'potencia útil'], 'W'); continue; }
      if (!Number.isFinite(derivar(c, SUBIR, U_SUBIR, 'P'))) return falta('potencia', ['el tiempo', 'tiempo']);
      if (!Rs[0]) return falta('potencia', ['el rendimiento', 'rendimiento']);
      c.paso('P_{m}', 'P / (η / 100)', 'W', { porque: ['El motor necesita más, porque una parte se pierde.', 'Motor oikotevẽ hetave, peteĩ pehẽngue oñehundi rupi.'] }); c.resultado('P_{m}', ['la potencia del motor', 'motor potencia'], 'W');
      continue;
    }
    const x = derivar(c, SUBIR, U_SUBIR, sim);
    if (!Number.isFinite(x)) {
      if (c.mal) return c;
      // A velocidad constante la cuenta es fuerza por velocidad: con eso alcanza.
      if (CONSTANTE.test(l.s) && !v && !h && !t && (sim === 'P' && (m || pesoDado) || Ps.length && /^(?:m|P_\{e\})$/.test(sim))) return falta(tema, sim === 'P' ? ['la velocidad con que sube (o la altura y el tiempo)', 'velocidad ojupiha (térã altura ha tiempo)'] : ['la velocidad con que sube', 'velocidad ojupiha']);
      if (sube && p.que !== 'fuerza' ? false : !m && !pesoDado && !U && Es.length) { const x2 = loQueFalta(c, EMPUJAR, p.que === 'fuerza' ? 'F' : 'd'); if (/^(?:fuerza|distancia)$/.test(p.que) && x2.length) return falta(tema, ...x2); }
      const que2 = [!m && !U && !pesoDado && sim !== 'm' && h && ['la masa', 'masa'], !h && !v && !Es.length && (m || pesoDado) && ['la altura', 'altura'], !t && !v && sim !== 't' && (sim === 'P' || Ps.length) && ['el tiempo', 'tiempo'], sim === 't' && !Ps.length && ['la potencia', 'potencia']].filter(Boolean);
      const exacto = que2.length ? que2 : loQueFalta(c, SUBIR, sim);
      return exacto.length ? falta(tema, ...exacto) : null;
    }
    c.resultado(sim, que, unidad);
  }
  void sinP;
  const w = c.v, peso = w.m !== undefined && w.g !== undefined ? w.m * w.g : w['P_{e}'];
  if (c.tiene('W', 'h') && peso) { let s = 0; for (let i = 0; i < 200; i += 1) s += peso * (w.h / 200); c.prueba('sumando el trabajo de a tramos cortitos', 'ambojoapy rupi trabajo tramo michĩmíme', s, w.W); }
  if (c.tiene('P', 't', 'W')) c.prueba('la potencia por el tiempo devuelve el trabajo', 'potencia × tiempo ome’ẽ jey trabajo', w.P * w.t, w.W);
  if (c.tiene('P', 'v') && peso) c.prueba('en un segundo sube esos metros y hace ese trabajo', 'peteĩ segundo-pe ojupi upéva ha ojapo upe trabajo', peso * (w.v * 1), w.P);
  if (c.tiene('η', 'P', 'P_{m}')) c.prueba('esa parte de la potencia del motor da la útil', 'motor potencia pehẽngue ome’ẽ útil', w['η'] / 100 * w['P_{m}'], w.P);
  if (!c.pruebas.length && c.tiene('m', 'g', 'P_{e}')) c.prueba('peso = masa por gravedad', 'peso = masa × gravedad', w['P_{e}'] / w.g, w.m);
  return c;
}

/** Trabajo del rozamiento cuando se conoce el coeficiente. */
function trabajoConRozamiento(l) {
  const [m] = l.de('M'), [d] = l.de('L'), mu = l.datos.find(q => q.dim === 'coeficiente');
  if (l.datos.length !== 3 || !m || !d || !mu || l.pide.length !== 1) return null;
  if (!/(?:rozamiento|friccion|roce)/.test(l.s) || /plano inclinado|rampa/.test(l.s)) return null;
  const constante = CONSTANTE.test(l.s), delRoz = /trabajo (?:\w+ ){0,5}(?:rozamiento|friccion|roce)/.test(l.s);
  if (!constante && !delRoz) return falta('trabajo', ['la fuerza que lo empuja', 'fuerza omuañáva']);
  const c = new Cuaderno(l, 'trabajo', null);
  c.dato('m', m, 'kg'); c.dato('μ', mu, ''); c.dato('d', d, 'm'); ponerG(c, l);
  c.paso('f_{r}', 'μ · m · g', 'N');
  if (delRoz) { c.paso('W_{r}', '0 − f_{r} · d', 'J', { formula: 'W_{r} = −f_{r} · d', porque: ['El rozamiento va en contra: su trabajo es negativo.', 'Rozamiento oho rovái: itrabajo negativo.'] }); c.resultado('W_{r}', ['el trabajo del rozamiento', 'rozamiento trabajo'], 'J'); c.prueba('el rozamiento quita esa energía', 'rozamiento oipe’a upe energía', -c.v['W_{r}'] / d.si / (m.si * c.v.g), mu.si); }
  else { c.paso('W', 'f_{r} · d', 'J', { porque: ['A velocidad constante la fuerza iguala al rozamiento.', 'Velocidad constante-pe fuerza ojoja rozamiento rehe.'] }); c.resultado('W', 'W', 'J'); c.prueba('dividiendo por la distancia vuelve el rozamiento', 'oñemboja’óvo distancia rehe ojevy rozamiento', c.v.W / d.si / (m.si * c.v.g), mu.si); }
  return c;
}

/** Trabajo de la fuerza que acelera: «acelera a 2 m/s² a lo largo de 10 m». */
function trabajoAcelerando(l) {
  const [m] = l.de('M'), [a] = l.de('A'), [d] = l.de('L');
  if (l.datos.length !== 3 || !m || !a || !d || l.pide.length !== 1 || !pide(l, /^trabajo$/)) return null;
  if (/rozamiento|friccion/.test(l.s) && !SIN_ROZ.test(l.s)) return falta('trabajo', ['el rozamiento', 'rozamiento']);
  if (LEVANTA.test(l.s)) return null;
  const c = new Cuaderno(l, 'trabajo', null);
  c.dato('m', m, 'kg'); c.dato('a', a, 'm/s²'); c.dato('d', d, 'm');
  c.paso('F', 'm · a', 'N'); c.paso('W', 'F · d', 'J'); c.resultado('W', 'W', 'J');
  c.prueba('da el aumento de energía cinética', 'ome’ẽ energía cinética okakuáva', m.si * (2 * a.si * d.si) / 2, c.v.W);
  return c;
}

/** El trabajo (o la potencia) que cambia la velocidad de un cuerpo. */
function trabajoPorEnergia(l) {
  const [m, m2] = l.de('M'), vs = l.de('V'), [t] = l.de('T'), [d] = l.de('L');
  if (m2 || !m || !l.datos.every(q => 'MVTLF'.includes(q.letra)) || vs.length > 2 || l.de('F').length) return null;
  if (!l.pide.every(p => /^(?:trabajo|potencia|fuerza|energia)$/.test(p.que)) || !(pide(l, /^(?:trabajo|potencia)$/))) return null;
  if (LEVANTA.test(l.s) && !/aumenta|acelera/.test(l.s)) return null;
  const c = new Cuaderno(l, pide(l, /^potencia$/) ? 'potencia' : 'energia', ['trabajo y energía', 'trabajo ha energía']);
  const rol = velocidades(l, vs);
  if (!rol) return duda('energia', 'no distingo cuál es la velocidad inicial y cuál la final', 'ndaikuaái máva velocidad inicial ha máva final');
  const reposo = REPOSO.test(l.s.replace(REPOSO_FINAL, ' ')), para = HASTA_PARAR.test(l.s) || REPOSO_FINAL.test(l.s) || (FRENA.test(l.s) && vs.length === 1 && !rol.final);
  c.dato('m', m, 'kg');
  if (vs.length === 2) { c.dato('v_{0}', rol.inicial, 'm/s'); c.dato('v', rol.final, 'm/s'); }
  else if (reposo) { c.fija('v_{0}', 0, 'm/s', ['parte del reposo', 'osẽ reposo-gui']); c.dato('v', vs[0], 'm/s'); }
  else if (para) { c.dato('v_{0}', vs[0], 'm/s'); c.fija('v', 0, 'm/s', ['se detiene', 'opyta']); }
  else if (rol.final) return falta('energia', ['con qué velocidad empieza (o si parte del reposo)', 'mba’e velocidad-pe oñepyrũ (térã osẽpa reposo-gui)']);
  else return duda('energia', 'decime de qué velocidad a qué velocidad pasa', 'ere mba’e velocidad-guipa ohasa mba’e velocidad-pe');
  c.paso('W', '½ · m · v² − ½ · m · v_{0}²', 'J', { porque: ['El trabajo neto es lo que cambia la energía cinética.', 'Trabajo neto ha’e energía cinética oñemoambuéva.'] });
  if (t) c.dato('t', t, 's'); if (d) c.dato('d', d, 'm');
  for (const p of l.pide) {
    if (/^(?:trabajo|energia)$/.test(p.que)) { c.resultado('W', 'W', 'J'); if (c.v.W < 0) c.nota('Da negativo porque le quita energía: lo frena.', 'Osẽ negativo oipe’a rupi energía: ojoko.'); }
    else if (p.que === 'potencia') { if (!t) return falta('potencia', ['el tiempo', 'tiempo']); c.paso('P', 'W / t', 'W'); c.resultado('P', 'Pot', 'W'); }
    else if (p.que === 'fuerza') { if (!d) return null; c.paso('F', 'W / d', 'N'); c.resultado('F', 'F', 'N'); }
  }
  // Otro camino: fuerza constante durante cualquier tiempo.
  const T = t?.si ?? 4, a = (c.v.v - c.v['v_{0}']) / T;
  c.prueba('con la fuerza por la distancia da lo mismo', 'fuerza × distancia ome’ẽ peteĩcha', m.si * a * (c.v['v_{0}'] + c.v.v) / 2 * T, c.v.W);
  return c;
}

/* ---------- Energías ---------- */

export function resorte(l) {
  const [k, k2] = l.de('K'), ls = l.de('L'), [F, F2] = l.de('F'), [m, m2] = l.de('M'), [E] = l.de('E'), [v] = l.de('V');
  if (!/resorte|muelle|elastic|goma|hooke/.test(l.s) || k2 || F2 || m2 || l.de('V').length > 1 || l.de('E').length > 1 || !l.datos.every(q => 'KLFMEV'.includes(q.letra)) || !l.pide.length) return null;
  const c = new Cuaderno(l, pide(l, /^(?:energia|velocidad|altura|altura-maxima)/) || E ? 'energia' : 'elasticidad', ['resorte', 'resorte']);
  if (l.contadores.length) return null;
  if (k) c.dato('k', k, 'N/m');
  let x = ls[0];
  if (ls.length === 2) {
    // Largo natural y largo estirado: la deformación es la diferencia.
    const natural = ls.find(q => /(?:natural|sin (?:carga|estirar|deformar)|inicial|original|mide)(?: \w+){0,4} $/.test(l.antes(q, 40))), otro = ls.find(q => q !== natural);
    if (!natural || !/(?:hasta|pasa a|mide|largo de|queda|final|a) $|hasta(?: \w+){0,3} $/.test(l.antes(otro, 24))) return duda('elasticidad', 'hay dos longitudes: decime cuánto se estira', 'oĩ mokõi longitud: ere mboýpa ojestira');
    c.dato('L_{0}', natural, 'm'); c.dato('L', otro, 'm'); c.paso('x', otro.si > natural.si ? 'L − L_{0}' : 'L_{0} − L', 'm', { porque: ['Lo que cuenta es cuánto cambia el largo.', 'Ojepapa mboýpa oñemoambue ipukukue.'] }); x = null;
  } else if (ls.length > 2) return null; else if (x) c.dato('x', x, 'm');
  if (F) c.dato('F', F, 'N'); if (E) c.dato('E_{e}', E, 'J');
  if (m) c.dato('m', m, 'kg'); if (v) c.dato('v', v, 'm/s');
  // Un bloque que choca contra un resorte se resuelve; contra otro cuerpo, no.
  if (v && m && /(?:contra|con|golpea|impacta|frena)(?: \w+){0,3} (?:resorte|muelle)|resorte(?: \w+){0,8} (?:frena|para|detiene)/.test(l.s) && !/rebot|explot|incrust|\brompe/.test(l.s)) { c.maneja.add('choque'); c.maneja.add('extremo'); }
  const cuelga = m && /cuelg|colg|suspend|pende/.test(l.s);
  if (cuelga) { ponerG(c, l); c.paso('F', 'm · g', 'N', { porque: ['Lo estira el peso de lo que cuelga.', 'Ombopuku chupe osãingóva peso.'] }); }
  else if (m && !pide(l, /^(?:velocidad|altura|altura-maxima)/) && !v) return null;
  const T = {
    F: [[['k', 'x'], 'k · x']], k: [[['F', 'x'], 'F / x'], [['E_{e}', 'x'], '2 · E_{e} / x²'], [['E_{c}', 'x'], '2 · E_{c} / x²']], x: [[['F', 'k'], 'F / k'], [['E_{e}', 'k'], '√(2 · E_{e} / k)'], [['E_{c}', 'k'], '√(2 · E_{c} / k)', ['Cuando más se comprime, toda la energía del movimiento quedó en el resorte.', 'Ojejopyvéramo, movimiento energía opavave opyta resorte-pe.']]],
    'E_{c}': [[['m', 'v'], '½ · m · v²', ['Primero, la energía que trae por moverse.', 'Ñepyrũrã, energía oguerúva omýi rupi.']]],
    'E_{e}': [[['k', 'x'], '½ · k · x²'], [['F', 'x'], '½ · F · x']],
    v: [[['E_{e}', 'm'], '√(2 · E_{e} / m)', ['Toda la energía del resorte pasa a ser movimiento (sin rozamiento).', 'Resorte energía opavave ojapo movimiento (rozamiento’ỹre).']]],
    h: [[['E_{e}', 'm', 'g'], 'E_{e} / (m · g)', ['Toda la energía del resorte pasa a ser altura (sin rozamiento).', 'Resorte energía opavave ojapo altura (rozamiento’ỹre).']]],
  };
  const cambio = /comprim|aplast|apret/.test(l.s) ? ['lo que se comprime', 'mboýpa ojejopy'] : ['lo que se estira', 'mboýpa ojestira'];
  const NOM = { fuerza: ['F', 'F', 'N'], resorte: ['k', ['la constante del resorte', 'resorte constante'], 'N/m'], estiramiento: ['x', cambio, 'm'], distancia: ['x', cambio, 'm'], 'energia-elastica': ['E_{e}', 'Ee', 'J'], energia: ['E_{e}', 'Ee', 'J'], 'energia-potencial': ['E_{e}', 'Ee', 'J'], velocidad: ['v', 'v', 'm/s'], altura: ['h', 'h', 'm'], 'altura-maxima': ['h', 'Hmax', 'm'], trabajo: ['E_{e}', ['el trabajo (queda guardado como energía elástica)', 'trabajo (opyta energía elástica-ramo)'], 'J'] };
  if (pide(l, /^altura/) && !c.tiene('g')) ponerG(c, l);
  for (const p of l.pide) {
    const n = NOM[p.que]; if (!n) return null;
    if (c.datos.some(d => d.sim === n[0])) return null;
    if (p.que === 'altura' && !m) return falta('energia', ['la masa', 'masa']);
    if (!Number.isFinite(derivar(c, T, { F: 'N', k: 'N/m', x: 'm', 'E_{e}': 'J', 'E_{c}': 'J', v: 'm/s', h: 'm' }, n[0]))) return c.mal ? c : falta('elasticidad', ...[!c.tiene('k') && n[0] !== 'k' && ['la constante del resorte', 'resorte constante'], !c.tiene('x') && n[0] !== 'x' && ['cuánto se estira', 'mboýpa ojestira'], n[0] === 'v' && !m && ['la masa', 'masa']].filter(Boolean));
    c.resultado(...n);
  }
  const w = c.v;
  if (c.tiene('k', 'x')) { let s = 0; const N = 400; for (let i = 0; i < N; i += 1) s += w.k * (w.x * (i + 0.5) / N) * (w.x / N); if (c.tiene('E_{e}')) c.prueba('sumando el trabajo de estirarlo de a poquito', 'ambojoapy rupi trabajo ombopukúva mbegue', s, w['E_{e}'], 1e-5); if (c.tiene('F')) c.prueba('la fuerza por la mitad del estiramiento da la energía', 'fuerza × estiramiento mbyte ome’ẽ energía', w.F * w.x / 2, s, 1e-5); if (c.tiene('v', 'm')) c.prueba('la energía cinética iguala a la del resorte', 'energía cinética ojoja resorte mba’e', w.m * w.v ** 2 / 2, s, 1e-5); if (c.tiene('h', 'm')) c.prueba('la energía potencial iguala a la del resorte', 'energía potencial ojoja resorte mba’e', w.m * w.g * w.h, s, 1e-5); }
  return c;
}

const CAE = /\bcae\b|\bcaen\b|cayo|caer|\bsuelt\w+|\bsolt\w*|dej\w* caer|\bbaj\w+|desliz\w+|resbal\w+|desciend\w+|tobogan|montana rusa|pendulo|llega\w* al suelo|toca\w* (?:el )?suelo|parte (?:mas )?baja|al pie|\babajo\b|\bfondo\b|punto mas bajo/;
const PERDIDA = /pierd\w+|perdi\w+|disip\w+|rozamiento|friccion/;

export function energias(l) {
  const rampaLisa = /\(liso\)/.test(l.s) && /\b(?:baja|desliza\w*|rampa|cuesta|colina|loma|ladera)\b/.test(l.s) && /L\d+ de (?:altura|alto)|altura (?:de )?L\d/.test(l.s) && pide(l, /^velocidad/) && !l.de('T').length && !l.de('G').length;
  if (!l.pide.length || !(rampaLisa || /energia|conserv|joule|montana rusa|pendulo|tobogan/.test(l.s) || pide(l, /^energia/) || l.de('E').length)) return null;
  if (/resorte|muelle|calor|temperatura|electric|volt|resistencia|\bfoton|\bonda|rampa de \d|\bpotencia\b|\bfoco\b|lampar|kwh/.test(l.s) || !l.datos.every(q => 'MVLEATFG'.includes(q.letra))) return null;
  const gq = gravedadDe(l).q;
  if (l.de('A').some(q => q !== gq) || l.contadores.length) return null;
  const [m, m2] = l.de('M'), vs = l.de('V'), ls = l.de('L'), Es = l.de('E'), [t] = l.de('T'), fs = l.de('F');
  if (m2 || Es.length > 2 || ls.length > 2 || vs.length > 2) return duda('energia', 'hay varios datos de la misma clase y no estoy seguro de cuál va en cada parte', 'oĩ heta dato peteĩchagua ha ndaikuaaporãi mava oho káda hendápe');
  if (fs.length > 1 || l.de('G').length) return null;
  const c = new Cuaderno(l, 'energia', null);
  const pesoDado = fs[0] && (PESO_DE.test(l.antes(fs[0])) || /^ de peso/.test(l.despues(fs[0]))) ? fs[0] : null;
  if (fs[0] && !pesoDado) return null;
  const cinetica = pide(l, /^energia-cinetica$/), potencial = pide(l, /^energia-potencial$/), mecanica = pide(l, /^energia-mecanica$/), perdida = pide(l, /^energia-perdida$/) || (pide(l, /^energia$/) && /pierd|perdi|disip/.test(l.pide.map(p => p.cola + p.antes).join(' ')));
  const cae = CAE.test(l.s);
  if (t) {
    // «cae durante 2 s»: hace falta la velocidad o la altura a ese tiempo.
    if (!m || !cinetica || !/caida|cae|suelta/.test(l.s) || vs.length || ls.length || l.pide.length > 1) return null;
    c.dato('m', m, 'kg'); c.dato('t', t, 's'); ponerG(c, l); c.paso('v', 'g · t', 'm/s'); c.paso('E_{c}', '½ · m · v²', 'J'); c.resultado('E_{c}', 'Ec', 'J');
    c.prueba('es la energía que perdió al bajar', 'ha’e energía operdéva oguejývo', m.si * c.v.g * (c.v.g * t.si * t.si / 2), c.v['E_{c}']); return c;
  }
  if (m) c.dato('m', m, 'kg');
  if (pesoDado) { c.dato('P', pesoDado, 'N'); ponerG(c, l); c.paso('m', 'P / g', 'kg'); }
  const M = c.v.m;

  /* -- Una velocidad o altura a partir de la energía -- */
  if (Es.length === 1) {
    const E = Es[0], a = l.antes(E, 60);
    const clase = /cinetica/.test(a) || (/cinetica/.test(l.despues(E, 30))) ? 'c' : /potencial/.test(a) || /potencial/.test(l.despues(E, 30)) ? 'p' : /mecanica|total/.test(a) ? 'm' : null;
    if (clase === 'c' || (!clase && pide(l, /^velocidad/) && !ls.length)) {
      c.dato('E_{c}', E, 'J');
      if (vs[0]) c.dato('v', vs[0], 'm/s');
      for (const p of l.pide) { if (/^velocidad/.test(p.que) && !vs.length) { if (!m) return falta('energia', ['la masa', 'masa']); c.paso('v', '√(2 · E_{c} / m)', 'm/s'); c.resultado('v', 'v', 'm/s'); } else if (p.que === 'masa' && !m) { if (!vs[0]) return falta('energia', ['la velocidad', 'velocidad']); c.paso('m', '2 · E_{c} / v²', 'kg'); c.resultado('m', 'm', 'kg'); } else if (/^altura/.test(p.que)) { if (!m) return falta('energia', ['la masa', 'masa']); ponerG(c, l); c.paso('h', 'E_{c} / (m · g)', 'm', { porque: ['Toda la energía de movimiento pasa a ser altura.', 'Energía cinética opavave ojapo altura.'] }); c.resultado('h', p.que === 'altura' ? 'h' : 'Hmax', 'm'); } else return null; }
      if (ls.length) return null;
      if (c.tiene('v')) c.prueba('volviendo a calcular la energía', 'energía ojekalkula jey', c.v.m * c.v.v * c.v.v / 2, E.si); if (c.tiene('h')) c.prueba('volviendo a calcular la energía', 'energía ojekalkula jey', c.v.m * c.v.g * c.v.h, E.si);
      return c;
    }
    if (clase === 'p' || (!clase && pide(l, /^(?:altura|masa)/) && !vs.length)) {
      if (vs.length) return null;
      c.dato('E_{p}', E, 'J'); if (ls[0]) c.dato('h', ls[0], 'm'); if (!c.tiene('g')) ponerG(c, l);
      for (const p of l.pide) { if (/^(?:altura|altura-maxima)$/.test(p.que) && !ls.length) { if (!m && !pesoDado) return falta('energia', ['la masa', 'masa']); c.paso('h', 'E_{p} / (m · g)', 'm'); c.resultado('h', 'h', 'm'); } else if (p.que === 'masa' && !m) { if (!ls[0]) return falta('energia', ['la altura', 'altura']); c.paso('m', 'E_{p} / (g · h)', 'kg'); c.resultado('m', 'm', 'kg'); } else if (p.que === 'energia-cinetica' && cae) { c.paso('E_{c}', 'E_{p} + 0', 'J', { formula: 'E_{c} = E_{p}', porque: ['Al llegar abajo, toda la potencial pasó a cinética (sin rozamiento).', 'Og̃uahẽvo iguýpe, potencial opavave ojapo cinética.'] }); c.resultado('E_{c}', 'Ec', 'J'); } else if (/^velocidad/.test(p.que) && cae && m) { c.paso('v', '√(2 · E_{p} / m)', 'm/s', { porque: ['Al llegar abajo, toda la potencial pasó a cinética.', 'Og̃uahẽvo iguýpe, potencial opavave ojapo cinética.'] }); c.resultado('v', 'v-llegada', 'm/s'); } else return null; }
      if (c.tiene('h', 'm')) c.prueba('volviendo a calcular la energía', 'energía ojekalkula jey', c.v.m * c.v.g * c.v.h, E.si); else if (c.tiene('v')) c.prueba('volviendo a calcular la energía', 'energía ojekalkula jey', c.v.m * c.v.v ** 2 / 2, E.si); else c.prueba('la energía mecánica no cambia', 'energía mecánica noñemoambuéi', c.v['E_{c}'], E.si);
      return c;
    }
    return duda('energia', 'decime si esa energía es cinética, potencial o mecánica', 'ere chéve upe energía ha’épa cinética, potencial térã mecánica');
  }
  if (Es.length === 2) {
    // «tiene 300 J de cinética y 200 J de potencial»: mecánica, o pérdida.
    if (!mecanica && !perdida) return null;
    if (m || vs.length || ls.length) return null;
    c.dato('E_{1}', Es[0], 'J'); c.dato('E_{2}', Es[1], 'J');
    if (mecanica) { if (!/cinetica/.test(l.s) || !/potencial/.test(l.s)) return null; c.paso('E_{m}', 'E_{1} + E_{2}', 'J', { porque: ['La energía mecánica es la cinética más la potencial.', 'Energía mecánica ha’e cinética + potencial.'] }); c.resultado('E_{m}', 'Em', 'J'); c.prueba('restando una vuelve la otra', 'ojeipe’ávo peteĩ, ojevy ambue', c.v['E_{m}'] - Es[0].si, Es[1].si); }
    else { c.paso('E_{perd}', Es[0].si >= Es[1].si ? 'E_{1} − E_{2}' : 'E_{2} − E_{1}', 'J'); c.resultado('E_{perd}', ['la energía perdida', 'energía operdéva'], 'J'); c.prueba('lo que queda más lo perdido da el total', 'hembýva ha operdéva ome’ẽ total', c.v['E_{perd}'] + Math.min(Es[0].si, Es[1].si), Math.max(Es[0].si, Es[1].si)); }
    return l.pide.length > 1 ? null : c;
  }

  /* -- Conservación: algo que baja o sube sin perder energía -- */
  const pideV = pide(l, /^velocidad/), pideH = pide(l, /^(?:altura|altura-maxima)$/);
  const abajo = p => /suelo|abajo|baj[ao]|fondo|pie|llegar|impact|final/.test(`${p.cola} ${p.antes.slice(-40)}`);
  if (perdida || (cae && ls.length && (pideV || (cinetica && !vs.length)))) {
    if (!ls.length) return falta('energia', ['la altura', 'altura']);
    let h1 = ls[0], h2 = null;
    // «¿Con qué velocidad pasa por la cima de la loma?»: hacen falta las dos alturas.
    const punto = l.pide.map(p => /\b(?:pasa\w*|llega\w*|cruza\w*|alcanza\w*)(?: \w+){0,4} (loma|lomada|colina|cerro|cresta|subida|rizo|cima)\b/.exec(p.cola)?.[1]).find(Boolean);
    const deSalida = q => /(?:parte|sale|arranca|empieza|suelt\w+|desde|inicia\w*|reposo a)(?: \w+){0,6} $/.test(l.antes(q, 60).replace(/^.*[.;?]/, ''));
    if (punto && ls.length === 1) {
      const enPregunta = l.pide.some(p => p.cola.includes(h1.marca));
      return enPregunta && !deSalida(h1) ? falta('energia', ['la altura desde donde parte', 'altura osẽ haguégui']) : falta('energia', [`la altura de ${punto === 'loma' || punto === 'lomada' || punto === 'colina' || punto === 'cresta' || punto === 'subida' || punto === 'cima' ? 'esa' : 'ese'} ${punto}`, `upe ${punto} altura`]);
    }
    if (ls.length === 2) { const de = ls.filter(deSalida); [h1, h2] = de.length === 1 ? [de[0], ls.find(q => q !== de[0])] : ls; if (h2.si > h1.si) return duda('energia', 'hay dos alturas y no distingo de cuál sale', 'oĩ mokõi altura ha ndaikuaái mávagui osẽ'); }
    if (l.pide.some(p => /^energia-potencial$/.test(p.que)) && !m) return falta('energia', ['la masa', 'masa']);
    const conPerdida = PERDIDA.test(l.s) && !SIN_ROZ.test(l.s);
    c.dato('h', h1, 'm'); if (h2) c.dato('h_{2}', h2, 'm'); if (!c.tiene('g')) ponerG(c, l);
    if (perdida) {
      if (!m && !pesoDado) return falta('energia', ['la masa', 'masa']);
      const rol = vs.length === 2 ? velocidades(l, vs) : { final: vs[0] };
      if (!vs.length || !rol?.final) return falta('energia', ['la velocidad con que llega', 'velocidad og̃uahẽha']);
      if (h2) return null;
      if (rol.inicial) c.dato('v_{0}', rol.inicial, 'm/s'); c.dato('v', rol.final, 'm/s');
      c.paso('E_{1}', rol.inicial ? 'm · g · h + ½ · m · v_{0}²' : 'm · g · h', 'J', { porque: ['La energía que tenía al principio.', 'Energía oguerekóva iñepyrũme.'] }); c.paso('E_{2}', '½ · m · v²', 'J', { porque: ['La que le queda al llegar.', 'Hembýva chupe og̃uahẽvo.'] });
      c.paso('E_{perd}', 'E_{1} − E_{2}', 'J');
      if (c.v['E_{perd}'] < -1e-6 * c.v['E_{1}']) return imposible('energia', 'llega con más energía de la que tenía: revisá los datos', 'og̃uahẽ hetave energía reheve oguerekóvagui: ehecha umi dato');
      c.resultado('E_{perd}', ['la energía perdida', 'energía operdéva'], 'J'); c.prueba('lo que queda más lo perdido da el total', 'hembýva ha operdéva ome’ẽ total', c.v['E_{perd}'] + M * rol.final.si ** 2 / 2, M * c.v.g * h1.si + (rol.inicial ? M * rol.inicial.si ** 2 / 2 : 0));
      if (l.pide.some(p => !/^energia(?:-perdida)?$/.test(p.que))) return null;
      return c;
    }
    if (conPerdida) return falta('energia', ['cuánta energía se pierde por el rozamiento', 'mboy energíapa oñehundi rozamiento rupi']);
    if (vs.length > 1) return null;
    if (vs[0]) c.dato('v_{0}', vs[0], 'm/s'); else c.fija('v_{0}', 0, 'm/s', REPOSO.test(l.s) || /suelt|dej\w* caer|cae/.test(l.s) ? ['parte del reposo', 'osẽ reposo-gui'] : ['tomé que parte del reposo', 'aipyhy osẽha reposo-gui']);
    const g = c.v.g, dh = h1.si - (h2?.si ?? 0), v2 = c.v['v_{0}'] ** 2 + 2 * g * dh;
    if (m && !cinetica && !potencial && !mecanica) c.sobraDato(m, 'La masa se simplifica: no cambia la velocidad.', 'Masa osẽ: nomoambuéi velocidad.');
    for (const p of l.pide) {
      if (/^velocidad/.test(p.que)) { c.paso('v', h2 ? '√(v_{0}² + 2 · g · (h − h_{2}))' : '√(v_{0}² + 2 · g · h)', 'm/s', { porque: ['La energía potencial que pierde pasa a ser de movimiento: m · g · h = ½ · m · v².', 'Energía potencial operdéva ojapo movimiento: m · g · h = ½ · m · v².'] }); c.resultado('v', 'v-llegada', 'm/s'); }
      else if (p.que === 'energia-potencial') {
        // La potencial depende de en qué punto se pregunta: arriba, abajo o en el camino.
        const alPrincipio = /inicial|al principio|antes|arriba|al soltar|en lo alto|cuando (?:se suelta|sale)/.test(`${p.cola} ${p.antes.slice(-60)}`);
        if (abajo(p) && !h2) return null;
        if (!alPrincipio && !h2 && cinetica) return duda('energia', 'decime en qué momento querés cada energía', 'ere mba’e momento-pepa reipota káda energía');
        c.paso('E_{p}', h2 && !alPrincipio ? 'm · g · h_{2}' : 'm · g · h', 'J'); c.resultado('E_{p}', 'Ep', 'J');
        if (h2 && !alPrincipio) c.prueba('la cinética más la potencial da la energía del principio', 'cinética + potencial ome’ẽ iñepyrũgua energía', c.v['E_{p}'] + M * v2 / 2, M * g * h1.si + M * c.v['v_{0}'] ** 2 / 2);
      }
      else if (p.que === 'energia-cinetica' || p.que === 'energia-mecanica' || p.que === 'energia') {
        if (!m && !pesoDado) return falta('energia', ['la masa', 'masa']);
        if (p.que === 'energia') return null;
        if (p.que === 'energia-cinetica' && !abajo(p) && !h2 && !/suelo|llegar|abajo/.test(p.frase)) return duda('energia', 'decime en qué momento querés la energía cinética', 'ere mba’e momento-pepa reipota energía cinética');
        const s = p.que === 'energia-cinetica' ? 'E_{c}' : 'E_{m}';
        c.paso(s, h2 && s === 'E_{c}' ? '½ · m · v_{0}² + m · g · (h − h_{2})' : '½ · m · v_{0}² + m · g · h', 'J', { porque: ['La energía mecánica se conserva.', 'Energía mecánica noñemoambuéi.'] }); c.resultado(s, s === 'E_{c}' ? 'Ec' : 'Em', 'J');
      } else return null;
    }
    // Otro camino: cinemática de la caída.
    const T = (Math.sqrt(v2) - c.v['v_{0}']) / g, vf = c.v['v_{0}'] + g * T;
    if (c.tiene('v')) c.prueba('con las fórmulas de la caída da lo mismo', 'caída fórmula-kuéra rupi ome’ẽ peteĩcha', vf, c.v.v);
    if (c.tiene('E_{c}')) c.prueba('con la velocidad de la caída da la misma energía', 'caída velocidad rupi ome’ẽ peteĩcha energía', M * vf * vf / 2, c.v['E_{c}']);
    if (c.tiene('E_{m}')) c.prueba('abajo es toda cinética y da lo mismo', 'iguýpe opavave cinética ha ome’ẽ peteĩcha', M * (c.v['v_{0}'] ** 2 + 2 * g * h1.si) / 2, c.v['E_{m}']);
    if (c.tiene('E_{p}')) c.prueba('dividiendo por la altura vuelve el peso', 'oñemboja’óvo altura rehe ojevy peso', c.v['E_{p}'] / h1.si, M * g);
    return c;
  }
  if (pideH && vs.length === 1 && !ls.length && (/hacia arriba|sub\w+|altura maxima|lanz\w+/.test(l.s))) {
    c.dato('v_{0}', vs[0], 'm/s'); ponerG(c, l); if (m) c.sobraDato(m, 'La masa se simplifica: no cambia la altura.', 'Masa osẽ: nomoambuéi altura.');
    c.paso('h', 'v_{0}² / (2 · g)', 'm', { porque: ['Toda la energía de movimiento pasa a ser altura: ½ · m · v² = m · g · h.', 'Energía cinética opavave ojapo altura: ½ · m · v² = m · g · h.'] }); c.resultado('h', 'Hmax', 'm');
    if (l.pide.length > 1) return null;
    c.prueba('con las fórmulas de la caída da lo mismo', 'caída fórmula-kuéra rupi ome’ẽ peteĩcha', vs[0].si * (vs[0].si / c.v.g) / 2, c.v.h); return c;
  }

  /* -- Calcular energías con los datos directos -- */
  if (ls.length > 1 || vs.length > 1) return null;
  const [v] = vs, [h] = ls;
  if (v) c.dato('v', v, 'm/s'); if (h) c.dato('h', h, 'm');
  if (h && (potencial || mecanica || pide(l, /^energia$/)) && !c.tiene('g')) ponerG(c, l);
  const masa = () => c.tiene('m');
  const ec = () => c.paso('E_{c}', '½ · m · v²', 'J'), ep = () => c.paso('E_{p}', 'm · g · h', 'J');
  for (const p of l.pide) {
    let q = p.que;
    if (q === 'energia') q = v && h ? 'energia-mecanica' : v ? 'energia-cinetica' : h ? 'energia-potencial' : null;
    if (!q) return falta('energia', ['la velocidad o la altura', 'velocidad térã altura']);
    if (!/^energia/.test(q)) return null;
    if (!masa()) return falta('energia', ['la masa', 'masa']);
    if (q === 'energia-cinetica') { if (!v) return falta('energia', ['la velocidad', 'velocidad']); ec(); c.resultado('E_{c}', 'Ec', 'J'); }
    else if (q === 'energia-potencial') { if (!h) return falta('energia', ['la altura', 'altura']); if (!c.tiene('g')) ponerG(c, l); ep(); c.resultado('E_{p}', 'Ep', 'J'); }
    else if (q === 'energia-mecanica') {
      if (!v && !h) return falta('energia', ['la velocidad y la altura', 'velocidad ha altura']);
      if (!v && !REPOSO.test(l.s) && !/quiet|repos/.test(l.s)) return falta('energia', ['la velocidad', 'velocidad']);
      if (!h && (VUELA.test(l.s) || !/\bsuelo\b|horizontal|a nivel|\bruta\b|\bcalle\b|\bpiso\b/.test(l.s.replace(/(?:respecto (?:del?|al?)|desde|sobre)(?: el| la)?(?: nivel del)? (?:suelo|piso)/g, ' ')))) return falta('energia', ['la altura', 'altura']);
      if (v) ec(); else c.fija('E_{c}', 0, 'J', ['está quieto', 'oĩ kirirĩ']);
      if (h) ep(); else c.fija('E_{p}', 0, 'J', ['está a nivel del suelo', 'oĩ yvýpe']);
      c.paso('E_{m}', 'E_{c} + E_{p}', 'J', { porque: ['La energía mecánica es la cinética más la potencial.', 'Energía mecánica ha’e cinética + potencial.'] }); c.resultado('E_{m}', 'Em', 'J');
    } else return null;
  }
  const w = c.v;
  if (c.tiene('E_{c}') && v) c.prueba('es el trabajo para llevarlo de 0 a esa velocidad', 'ha’e trabajo ogueraha hag̃ua chupe 0-gui upe velocidad-pe', w.m * (w.v / 3) * (w.v * 3 / 2), w['E_{c}']);
  if (c.tiene('E_{p}') && h) c.prueba('es el trabajo para subirlo hasta ahí', 'ha’e trabajo ojehupi hag̃ua upépe', w['E_{p}'] / w.h / w.g, w.m);
  if (c.tiene('E_{m}')) c.prueba('restando la potencial queda la cinética', 'ojeipe’ávo potencial opyta cinética', w['E_{m}'] - (h ? w.m * w.g * w.h : 0) + 1, (v ? w.m * w.v ** 2 / 2 : 0) + 1);
  void ver;
  return c;
}
