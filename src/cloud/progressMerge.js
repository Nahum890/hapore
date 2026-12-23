// Una misma cuenta puede practicar en el celular y en la computadora del
// colegio, y cada aparato conoce solo lo suyo. La fila de la clase (lo que ve el
// docente) junta los dos: nunca baja porque alguien entró desde un aparato nuevo.

const entero = value => Math.max(0, Math.floor(Number(value) || 0));
const SE_SUMAN = ['attempts', 'correct'];
// Ejercicios y tarjetas distintos: en dos aparatos pueden ser los mismos.
const DISTINTOS = ['solved', 'cards_consolidated'];
const temasDe = foto => (foto?.topic_stats && typeof foto.topic_stats === 'object' ? foto.topic_stats : {});

/** true si la fila tiene exactamente lo que mandó este aparato (ningún otro escribió). */
function esLoMismo(fila, foto) {
  if ([...SE_SUMAN, ...DISTINTOS].some(campo => fila[campo] !== undefined && entero(fila[campo]) !== entero(foto[campo]))) return false;
  if (fila.topic_stats === undefined) return true;
  const temas = new Set([...Object.keys(temasDe(fila)), ...Object.keys(temasDe(foto))]);
  return [...temas].every(tema => SE_SUMAN.every(campo => entero(temasDe(fila)[tema]?.[campo]) === entero(temasDe(foto)[tema]?.[campo])));
}

/** Suma lo nuevo de este aparato; sin una foto anterior, se queda con lo mayor. */
const juntar = (enNube, mio, antes) => (antes === undefined
  ? Math.max(entero(enNube), entero(mio))
  : entero(enNube) + Math.max(0, entero(mio) - entero(antes)));

/**
 * Lo que hay que escribir en la fila de la clase.
 * @param fila lo que hay en la nube (null si no se pudo saber)
 * @param mio lo practicado en este aparato
 * @param antes lo de este aparato la última vez que se envió (null si nunca)
 */
export function juntarAvance(fila, mio, antes) {
  if (!fila || (antes && esLoMismo(fila, antes))) return mio;
  const total = { ...mio };
  for (const campo of SE_SUMAN) total[campo] = juntar(fila[campo], mio[campo], antes?.[campo]);
  for (const campo of DISTINTOS) total[campo] = Math.max(entero(fila[campo]), entero(mio[campo]));
  total.topic_stats = {};
  for (const tema of new Set([...Object.keys(temasDe(fila)), ...Object.keys(temasDe(mio))])) {
    total.topic_stats[tema] = Object.fromEntries(SE_SUMAN.map(campo => [campo,
      juntar(temasDe(fila)[tema]?.[campo], temasDe(mio)[tema]?.[campo], antes ? temasDe(antes)[tema]?.[campo] ?? 0 : undefined)]));
  }
  // Las dificultades son de los últimos ejercicios: si acá no practicó, valen las que ya estaban.
  if (!entero(mio.attempts)) delete total.error_summary;
  return total;
}

export { esLoMismo };
