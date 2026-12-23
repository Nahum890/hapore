// La docente escribe el enunciado a mano y carga los números aparte. Antes de guardar, el
// motor resuelve el enunciado y lo compara con la respuesta que va a quedar: si no dicen lo
// mismo, al estudiante que contesta bien se le diría que está mal.
const MARGEN = 0.01;
const cerca = (a, b) => Math.abs(a - b) <= MARGEN * Math.max(1, Math.abs(b));
const enPantalla = (valor, unidad) => `${String(Math.round(valor * 100) / 100).replace('.', ',')}${unidad === '°' ? '°' : ` ${unidad}`}`;

/**
 * @returns {Promise<null | { clave: string, datos: Record<string, string> }>} qué avisar, o null si coinciden.
 */
export async function revisarEnunciado({ question, conceptValue, values, respuesta, unidad }) {
  let conversar, motor;
  // El motor se carga recién acá: en un teléfono que no puede con él, se guarda sin comparar.
  try { [conversar, motor] = await Promise.all([import('../ai/motor/conversar.js'), import('../ai/motor/index.js')]); } catch { return null; }
  const lectura = conversar.leerMensaje(question), hecho = motor.resolverLectura(lectura);
  if (hecho?.estado === 'resuelto') {
    const valores = hecho.c.resultados.flatMap(r => [r, ...(r.otra ? [{ ...r, valor: r.otra.valor }] : [])]);
    if (valores.some(r => r.unidad === unidad && cerca(Number(r.valor), respuesta))) return null;
    return { clave: 'custom.ojo.resultado', datos: { suyo: enPantalla(Number(valores[0].valor), valores[0].unidad), guardada: enPantalla(respuesta, unidad) } };
  }
  const cargados = [['V', values.v0, 'm/s'], conceptValue === 'angulo' ? ['L', values.targetDistance, 'm'] : ['G', values.angle, '°']];
  const falta = cargados.find(([letra, valor]) => !lectura.datos.some(q => q.letra === letra && cerca(q.si, Number(valor))));
  return falta ? { clave: 'custom.ojo.dato', datos: { dato: enPantalla(Number(falta[1]), falta[2]) } } : null;
}
