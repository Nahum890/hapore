// Una charla entera con el tutor local, como en la app: cada mensaje llega con los
// anteriores y con lo que el tutor contestó.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import RuleTutorProvider from '../src/ai/RuleTutorProvider.js';

export async function charlar(mensajes, language = 'es') {
  const tutor = new RuleTutorProvider(), history = [];
  let message = '';
  for (const m of mensajes) {
    const r = await tutor.respond({ tipo: 'charla_libre', message: m, history: [...history], language });
    message = r.message.replace(/[\u00a0\u2009\u202f]/g, ' ');
    history.push({ role: 'user', content: m, text: m }, { role: 'tutor', content: message, text: message, widget: r.widget });
  }
  return message;
}

/** Una prueba: después de esos mensajes, el tutor dice `dice` y no dice `noDice`. */
export const caso = (mensajes, dice, noDice, language) => test(mensajes.join(' → '), async () => {
  const message = await charlar(mensajes, language);
  assert.match(message, dice);
  if (noDice) assert.doesNotMatch(message, noDice);
});
