// Casos y retos que preparan quienes escriben los contenidos. Si un archivo
// todavía no está (o le falta un contenido), la pantalla sigue sin esa parte.
const casos = import.meta.glob('../curriculum/cases.js', { eager: true });
const retos = import.meta.glob('../curriculum/challenges.js', { eager: true });
const tabla = (modulos, nombre) => Object.values(modulos)[0]?.[nombre] ?? {};

const CASES = tabla(casos, 'CASES');
const CHALLENGES = tabla(retos, 'CHALLENGES');

export const casoDe = id => (CASES[id]?.steps?.length ? CASES[id] : null);
export const retoDe = id => (CHALLENGES[id]?.metric ? CHALLENGES[id] : null);
