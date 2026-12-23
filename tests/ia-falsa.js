// Una IA de mentira para las pruebas: contesta lo que se le indique, en orden, y
// guarda qué se le pidió. No sale a internet.
import { CONCEPTOS } from '../src/ai/motor/conceptos.js';

/** Una pregunta que ni el motor ni las fichas contestan: tiene que ir a la IA. */
export const FUERA_DEL_BANCO = 'Contame qué comparten una carrera de embolsados y un equipo de cocina';
/** Fichas de verdad, para que la IA de mentira elija. */
export const FICHAS = CONCEPTOS.filter(ficha => (ficha.clase ?? 'concepto') === 'concepto');

const deNvidia = texto => ({ choices: [{ message: { content: texto }, finish_reason: 'stop' }] });
const deGemini = texto => ({ candidates: [{ content: { parts: [{ text: texto }] }, finishReason: 'STOP' }] });

/** `respuestas`: textos, o funciones que devuelven una Response. */
export function iaFalsa(respuestas) {
  const pedidos = [];
  const fetch = async (url, opciones) => {
    const cuerpo = JSON.parse(opciones.body), esNvidia = String(url).includes('nvidia.com');
    const textos = esNvidia ? cuerpo.messages.map(m => (typeof m.content === 'string' ? m.content : m.content.map(p => p.text ?? '').join(' '))) : [cuerpo.systemInstruction?.parts?.[0]?.text ?? '', ...cuerpo.contents.flatMap(c => c.parts.map(p => p.text ?? ''))];
    pedidos.push({ url: String(url), headers: opciones.headers, cuerpo, texto: textos.join('\n'), modelo: cuerpo.model ?? /models\/([^:]+)/.exec(url)?.[1] });
    const siguiente = respuestas[Math.min(pedidos.length, respuestas.length) - 1];
    if (typeof siguiente === 'function') return siguiente();
    return globalThis.Response.json(esNvidia ? deNvidia(siguiente) : deGemini(siguiente));
  };
  return { fetch, pedidos };
}
