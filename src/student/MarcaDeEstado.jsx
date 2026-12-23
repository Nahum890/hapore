// La marca de una parada (sin empezar, empezada, hecha) al principio de una fila,
// del color de su estación.
import { stationOf } from '../curriculum/route.js';
import { contentState } from '../curriculum/steps.js';
import { StateMark } from '../ui/kit.jsx';

export default function MarcaDeEstado({ id }) {
  return <span className="pf-renglon-icono" data-tono={stationOf(id)?.tone}><StateMark state={contentState(id)} label={false} /></span>;
}
