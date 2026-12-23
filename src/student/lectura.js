// Cómo se lee una fórmula en voz alta (la voz del aparato no sabe de «·» ni «²»).
const REGLAS = [
  [/_\{?máx\}?|max\b/g, ' máxima'],
  [/_\{([^}]*)\}/g, ' $1'],
  [/_(\w)/g, ' $1'],
  [/([a-zA-ZΔθ])0\b/g, '$1 cero'],
  [/\^2|²/g, ' al cuadrado'],
  [/³/g, ' al cubo'],
  [/√/g, ' raíz de '],
  [/½/g, ' un medio de '],
  [/·|×/g, ' por '],
  [/\//g, ' dividido '],
  [/=/g, ' es igual a '],
  [/≈/g, ' es casi '],
  [/\+/g, ' más '],
  [/−|(?<=\s)-(?=\s)/g, ' menos '],
  [/\bsen\b/g, 'seno de'],
  [/\bcos\b/g, 'coseno de'],
  [/θ/g, ' ángulo '],
  [/ρ/g, ' ro '],
  [/π/g, ' pi '],
  [/Δ/g, ' delta '],
];

export function formulaEnPalabras(formula) {
  return REGLAS.reduce((texto, [regla, palabra]) => texto.replace(regla, palabra), String(formula ?? ''))
    .replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Junta frases sueltas en un texto para leer. */
export const leerTodo = partes => partes.filter(Boolean).map(parte => String(parte).trim().replace(/[.;:]+$/, '')).join('. ');
