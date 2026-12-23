// Escribe lo que encontró el motor, como en el cuaderno. Acá no se calcula
// nada: cada número sale de una cuenta ya comprobada. Si no hubo cuenta
// segura, dice qué falta o qué no entendió, sin arriesgar un resultado.
import { unidadesPedidas } from './index.js';
import { ver } from './nucleo.js';
import { leerUnidad } from './numeros.js';
import { senales } from './senales.js';

export const conUnidad = (valor, unidad, cifras = 2) => `${ver(valor, cifras)}${unidad === '°' ? '°' : unidad ? ` ${unidad}` : ''}`;
const enLista = (cosas, y) => (cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} ${y} ${cosas.at(-1)}`);

/** El mismo resultado en la unidad que pide el enunciado («en km/h»). */
function enPedida(r, pedidas) {
  const base = r.unidad ? leerUnidad(r.unidad) : null;
  const u = base && pedidas.find(x => x.dim === base.dim && Math.abs(x.factor / base.factor - 1) > 1e-9);
  return u ? conUnidad(r.valor * base.factor / u.factor, u.ver) : null;
}

/** «v = 43,2 km/h (12 m/s)»: lo que se pidió, listo para copiar. */
export function resultados(r) {
  // En un pasaje de unidades el resultado ya está en la unidad pedida.
  const pedidas = r.c.conversion ? [] : unidadesPedidas(r.l);
  return r.c.resultados.map(x => { const otra = enPedida(x, pedidas), propia = conUnidad(x.valor, x.unidad); return { que: x.que, texto: `${x.sim} = ${otra ? `${otra} (${propia})` : propia}${x.otra ? ` o ${x.otra.sim} = ${conUnidad(x.otra.valor, x.unidad)}` : ''}` }; });
}

const leidos = l => l.datos.filter(q => !q.ruido).map(q => q.compuesta ?? conUnidad(q.valor, q.unidad));

/** «Datos: v0 = 20 m/s… Me pedís: la distancia.»: cómo entendió el motor el enunciado, sin resolverlo. */
export function anotado({ c }, lang) {
  const es = lang === 'es', L = par => (es ? par[0] : par[1]);
  return [
    ...(c.datos.length ? [es ? 'Datos:' : 'Dato-kuéra:', ...c.datos.map(d => `• ${d.sim} = ${d.original ? `${d.original} = ` : ''}${conUnidad(d.valor, d.unidad, 4)}${d.nota ? ` (${L(d.nota)})` : ''}`)] : []),
    `${es ? 'Me pedís' : 'Rejerure'}: ${enLista([...new Set(c.resultados.map(x => L(x.que)))], es ? 'y' : 'ha')}.`,
  ];
}

/** La solución entera. `nombre`: tema a mostrar; `cita`: de dónde sale en el programa. */
export function escribir(r, lang, { nombre: tema, cita = '' }) {
  const es = lang === 'es', L = par => (es ? par[0] : par[1]), { c } = r, lineas = [];
  lineas.push(es ? `Lo resolvemos como en el cuaderno (${tema}):` : `Jaresolve cuaderno-pe ojapoháicha (${tema}):`, '', ...anotado(r, lang));
  const varios = c.pasos.length > 1;
  c.pasos.forEach((p, i) => {
    lineas.push('');
    if (varios || p.porque) lineas.push(`${varios ? `${i + 1}) ` : ''}${p.porque ? L(p.porque) : es ? `Buscamos ${p.sim}.` : `Jaheka ${p.sim}.`}`);
    lineas.push(`Fórmula: ${p.formula}`, `Reemplazo: ${p.reemplazo}`);
    if (varios) lineas.push(`${p.sim} = ${conUnidad(p.valor, p.unidad, p.cifras)}`);
  });
  const finales = resultados(r);
  lineas.push('');
  if (finales.length === 1) lineas.push(`Resultado: ${finales[0].texto}${varios || !c.pasos.length ? ` (${L(finales[0].que)})` : ''}`);
  else lineas.push('Resultado:', ...finales.map(x => `• ${x.texto} (${L(x.que)})`));
  if (c.cualitativo) lineas.push(L(c.cualitativo));
  const extra = [...c.notas.map(L), ...c.supuestos.map(x => `${es ? 'Ojo' : 'Ema’ẽ porã'}: ${L(x)}`), ...c.sobra.map(L)];
  if (extra.length) lineas.push('', ...extra);
  const prueba = c.pruebas.at(-1);
  if (prueba) lineas.push('', `${es ? 'Lo comprobé por otro camino' : 'Ahecha jey ambue tape rupi'}: ${L(prueba)}.`);
  if (cita) lineas.push('', cita);
  return lineas.join('\n');
}

/** Cuando no hay un resultado seguro: qué leyó y qué necesita. Nunca un número. */
export function avisar(r, lang) {
  const es = lang === 'es', L = par => (es ? par[0] : par[1]);
  const datos = leidos(r.l), leyo = datos.length ? (es ? `Leí estos datos: ${enLista(datos, 'y')}. ` : `Amoñe’ẽ ko’ã dato: ${enLista(datos, 'ha')}. `) : '';
  // «Va a 90»: ¿km/h o m/s?
  if (r.sinUnidad) {
    const nums = enLista(r.l.sueltos.map(q => q.texto), es ? 'y' : 'ha'), uno = r.sinUnidad.length === 1;
    return es
      ? `Antes de calcular decime una cosa: ${uno ? `ese ${nums}, ¿es` : `${nums}, ¿son`} en km/h o en m/s?\n\nEl resultado cambia mucho según cuál sea, así que prefiero preguntarte antes que adivinar.`
      : `Acalcula mboyve ere chéve peteĩ mba’e: ${uno ? `pe ${nums}` : nums}, ¿ha’épa km/h térã m/s?\n\nResultado iñambue heta mávapa ha’éva, upévare aporanduse ndéve aadivina rangue.`;
  }
  if (r.estado === 'falta') {
    // Con «uno de estos» alcanza: pedir todos sería decir que falta lo que no falta.
    const alcanza = r.alguna && r.alguna < r.cosas.length ? r.alguna : 0, cosas = enLista(r.cosas.map(L), alcanza ? (es ? 'o' : 'térã') : es ? 'y' : 'ha');
    if (alcanza) return es
      ? `Para resolverlo me ${alcanza === 1 ? 'falta uno' : `faltan ${ver(alcanza)}`} de estos datos: ${cosas}.\n\n${leyo}Si está escrito con otras palabras, decímelo y seguimos. Prefiero preguntarte antes que inventar un número.`
      : `Aresolve hag̃ua ofalta chéve ${alcanza === 1 ? 'peteĩ' : ver(alcanza)} ko’ã dato apytégui: ${cosas}.\n\n${leyo}Oĩramo ambue ñe’ẽme, ere chéve ha jasegi. Aporanduse ndéve ainventa rangue peteĩ número.`;
    return es
      ? `Para resolverlo me falta: ${cosas}.\n\n${leyo}Si ese dato está escrito con otras palabras, decímelo y seguimos. Prefiero preguntarte antes que inventar un número.`
      : `Aresolve hag̃ua ofalta chéve: ${cosas}.\n\n${leyo}Oĩramo upe dato ambue ñe’ẽme, ere chéve ha jasegi. Aporanduse ndéve ainventa rangue peteĩ número.`;
  }
  if (r.estado === 'duda') {
    return es
      ? `Casi lo tengo, pero ${L(r.motivo)}.\n\n${leyo}Aclarame esa parte y lo resolvemos. No te doy un número que no pude comprobar.`
      : `Haimete arekóma, ha katu ${L(r.motivo)}.\n\n${leyo}Emyesakã chéve upéva ha jaresolve. Name’ẽmo’ãi ndéve número ndaikatúiva acomprobá.`;
  }
  if (r.estado === 'imposible') {
    return es
      ? `Mirá esto: ${L(r.motivo)}.\n\n${leyo}Si copiaste bien los datos, ahí está la clave del problema. Si no, corregilos y lo vemos de nuevo.`
      : `Ehecha kóva: ${L(r.motivo)}.\n\n${leyo}Rekopia porãramo umi dato, upépe oĩ problema clave. Ndaupéichairamo, emyatyrõ ha jahecha jey.`;
  }
  const ajena = senales(r.l)[0];
  return es
    ? `${leyo}${ajena ? `Pero ${ajena.es}, y esa parte todavía no la sé comprobar.` : 'Pero con eso no pude comprobar un resultado.'}\n\nNo te doy un número que no pude verificar. Probá partirlo en preguntas más cortas, o decime el tema y qué te piden calcular.`
    : `${leyo}${ajena ? `Ha katu ${ajena.gn}, ha upéva ndaikuaái gueteri acomprobá hag̃ua.` : 'Ha katu upéva reheve ndaikatúi acomprobá peteĩ resultado.'}\n\nName’ẽmo’ãi ndéve número ndaikatúiva averificá. Emboja’o pregunta mbykyvépe, térã ere chéve tema ha mba’épa ojejerure.`;
}
