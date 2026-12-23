// Texto corrido con notación de libro (v₀, ·). A diferencia de MathText, nunca
// toma una frase entera por una fórmula («t = d / v, con camino recto…»).
import { mathSegments, toTextbookMarked } from '../utils/mathText.js';

// Que «d / v», «5 s» o «15 m/s» no queden partidos entre dos renglones.
const DIVISION = /(\S) \/ (?=\S)/g;
const NUMERO_Y_UNIDAD = /(\d) (?=(?:m\/s²?|km\/h|km|cm|kg|rad\/s|N·m|Pa|[msNJW])(?![\p{L}]))/gu;

export default function Texto({ children }) {
  const texto = toTextbookMarked(children).replace(DIVISION, '$1\u00a0/\u00a0').replace(NUMERO_Y_UNIDAD, '$1\u00a0');
  return mathSegments(texto).map((trozo, index) => (
    trozo.sub !== undefined ? <sub key={index}>{trozo.sub}</sub> : <span key={index}>{trozo.text}</span>
  ));
}
