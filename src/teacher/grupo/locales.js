// Sin la nube: quienes se unieron con un código en este mismo aparato. Su
// progreso se lee del perfil guardado de cada uno.
import { getAccountById } from '../../auth/localAccounts.js';
import { exercises as catalogExercises } from '../../data/catalogs.js';
import { resolveContentId } from '../../curriculum/route.js';
import { summarizeErrorCounts } from '../../pedagogy/errorSummary.js';
import { getFlagState, withFlags } from '../../pedagogy/flags.js';
import { getRosterForTeacher } from '../../utils/classroom.js';
import { getOwnCustomExercises } from '../../utils/customExercises.js';
import { STORAGE_KEYS, readJSONForProfile } from '../../utils/storage.js';
import { practicaDeRegistro } from '../logica.js';

// Los últimos ejercicios de este aparato, para acompañar a quien los hizo.
const ultimosDe = registro => registro.slice(-8).reverse().map(item => ({
  ejercicio: item.exerciseId,
  contenido: resolveContentId(item.expectedConcept),
  bien: Boolean(item.correct),
  motivo: item.correct ? null : item.errorType ?? null,
}));

export function miembrosDeEsteAparato(teacherId) {
  const exercises = withFlags([...catalogExercises, ...getOwnCustomExercises()], getFlagState().byExercise);
  return getRosterForTeacher(teacherId).map(({ studentId }) => {
    const cuenta = getAccountById(studentId);
    if (!cuenta) return null;
    const log = readJSONForProfile(studentId, STORAGE_KEYS.ATTEMPT_LOG, []);
    const registro = Array.isArray(log) ? log.filter(item => item?.exerciseId) : [];
    return {
      student_id: studentId,
      display_name: cuenta.name,
      avatar: cuenta.avatar,
      phone: cuenta.phone,
      email: cuenta.email,
      local: true,
      attempts: registro.length,
      correct: registro.filter(item => item.correct).length,
      solved: new Set(registro.filter(item => item.correct).map(item => item.exerciseId)).size,
      topic_stats: practicaDeRegistro(registro, exercises),
      // Igual que lo que sube la nube: solo categorías conocidas, con tope 2.
      error_summary: Object.fromEntries(Object.entries(summarizeErrorCounts(registro.slice(-30))).map(([key, n]) => [key, Math.min(2, n)])),
      ultimos: ultimosDe(registro),
    };
  }).filter(Boolean);
}
