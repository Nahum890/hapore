// Une el recorrido (route.js) con el catálogo de temas (topics/): todo lo que
// necesita la pantalla de un contenido.
import { contentById, stationOf } from './route.js';
import { topicById } from './topics/recorrido.js';

/** { n, id, icon, short, question, station, topic } o null. */
export function contentDetail(id) {
  const content = contentById(id);
  if (!content) return null;
  return { ...content, station: stationOf(content.id), topic: topicById(content.id) };
}
