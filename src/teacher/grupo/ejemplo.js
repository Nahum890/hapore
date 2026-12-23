// Grupo inventado para mostrar «Mi grupo» a quien entra sin cuenta. Tiene la
// forma que devuelve miembrosDeEsteAparato (locales.js). No hay personas reales
// ni contactos, y nada se guarda ni se envía.
const CONTENIDOS = ['mru', 'mruv', 'caida-libre', 'movimiento-parabolico', 'movimiento-circular'];
const SENO_O_COSENO = { confunde_componentes: 2 };

// Por estudiante: avatar, [intentos, aciertos] de cada contenido de arriba y,
// si corresponde, el error de tiro parabólico que repite.
const FILAS = [
  ['sol', [[4, 4], [3, 2], [3, 3], [3, 2], [2, 2]]],
  ['rio', [[3, 3], [4, 1], [2, 2], [2, 1]]],
  ['selva', [[4, 3], [3, 2], [5, 2], [3, 2]]],
  ['tierra', [[5, 4], [3, 2], [3, 2], [5, 2]], SENO_O_COSENO],
  ['cielo', [[3, 2], [5, 2], [2, 1], [4, 2]], SENO_O_COSENO],
  ['yaguarete', [[4, 4], [4, 4], [3, 3], [3, 3], [3, 2]]],
  ['guacamayo', [[2, 2], [2, 1]]],
  ['tatu', [[4, 3], [5, 1], [4, 1]]],
  ['cohete', [[3, 3], [3, 2], [3, 2], [4, 3], [2, 1]], SENO_O_COSENO],
  ['atomo', [[5, 3], [3, 3], [5, 1]]],
  ['pelota', [[3, 2], [4, 1], [2, 2]]],
  ['dron', [[2, 1]]],
];

export const GRUPO_DE_EJEMPLO = FILAS.map(([avatar, practica, errores = {}], i) => {
  const numero = String(i + 1).padStart(2, '0');
  const aciertos = practica.reduce((total, [, bien]) => total + bien, 0);
  return {
    student_id: `ejemplo-${numero}`,
    display_name: `Ejemplo ${numero}`,
    avatar,
    local: true,
    attempts: practica.reduce((total, [intentos]) => total + intentos, 0),
    correct: aciertos,
    solved: aciertos,
    topic_stats: Object.fromEntries(practica.map(([attempts, correct], j) => [CONTENIDOS[j], { attempts, correct }])),
    error_summary: errores,
    ultimos: [],
  };
});
