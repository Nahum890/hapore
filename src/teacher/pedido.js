// Lo que el docente va eligiendo mientras usa la app: el contenido y la forma de
// «Hoy» (para que sigan ahí al volver del proyector) y en qué paso abrir el
// proyector. Se olvida al recargar la app.
import { crearMemoria } from '../utils/memoria.js';

const memoria = crearMemoria();

export const leerPedido = clave => memoria.get(clave) ?? null;
export function pedir(clave, valor) {
  if (valor == null) memoria.delete(clave);
  else memoria.set(clave, valor);
}
