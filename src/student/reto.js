// El reto optativo de «Explorá»: compara lo que muestra el simulador con el
// objetivo de challenges.js (lógica pura).

/** ¿Siguen puestos los datos que fija el enunciado? */
const conDatos = (dados, lectura) => Object.entries(dados)
  .every(([clave, valor]) => Math.abs(lectura[clave] - valor) <= Math.max(Math.abs(valor) * 0.005, 1e-6));

/**
 * `lectura` es lo que manda el simulador ({ nombre: número }). Devuelve null si
 * la lectura no trae la medida del reto; si no, { estado, valor, objetivo, diferencia }
 * con estado 'datos' (cambió algo que el enunciado fija), 'logrado' (dentro de
 * la tolerancia), 'cerca' o 'lejos'.
 */
export function evaluarReto(reto, lectura) {
  const valor = lectura?.[reto?.metric];
  const objetivo = Number(reto?.target);
  if (!Number.isFinite(valor) || !Number.isFinite(objetivo)) return null;
  const tolerancia = Math.abs(Number(reto.tolerance) || 0);
  const diferencia = valor - objetivo;
  if (reto.given && ![reto.given].flat().some(dados => conDatos(dados, lectura))) return { estado: 'datos', valor, objetivo, diferencia };
  const distancia = Math.abs(diferencia);
  const cerca = Math.max(tolerancia * 3, Math.abs(objetivo) * 0.15);
  const estado = distancia <= tolerancia + 1e-9 ? 'logrado' : distancia <= cerca ? 'cerca' : 'lejos';
  return { estado, valor, objetivo, diferencia };
}

/** El aviso ya lleva su título: se saca el «¡Casi!» o «¡Eso!» con que empiezan algunos textos. */
export const sinExclamacion = texto => String(texto ?? '').replace(/^¡(casi|haimete|eso|iporã)!\s*/i, '');

/** 'pasado', 'falta' u 'otro' (signo contrario), comparando tamaños: sirve también con objetivos negativos. */
export function direccionReto({ valor, objetivo }) {
  if (Math.sign(valor) * Math.sign(objetivo) < 0) return 'otro';
  return Math.abs(valor) > Math.abs(objetivo) ? 'pasado' : 'falta';
}

/** Al cambiar un control, un «¡Eso!» ya no es cierto; una pista del intento anterior sigue sirviendo. */
export const alCambiar = (reto, lectura) => (evaluarReto(reto, lectura)?.estado === 'logrado' ? null : lectura);

/** ¿La medida es de sí o no (1 | 0), como «gol» o «equilibrio»? */
export const esSiONo = reto => ['gol', 'equilibrio'].includes(reto?.metric);
