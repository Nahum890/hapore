export const DEFAULT_TOLERANCE = 0.01;

function toNumber(value) {
  if (typeof value === 'number') return value;
  return Number(String(value).trim().replace(',', '.'));
}

export function validateAnswer(expected, studentAnswer, options = {}) {
  const { tolerance = DEFAULT_TOLERANCE, unit } = options;
  const expectedNum = toNumber(expected);
  if (!Number.isFinite(expectedNum)) {
    return { correct: false, reason: 'invalid-expected', unit };
  }
  const studentNum = toNumber(studentAnswer);
  if (!Number.isFinite(studentNum)) {
    return {
      correct: false,
      reason: 'not-a-number',
      message: 'Ingresá un valor numérico (por ejemplo: 17,32).',
      unit,
    };
  }
  const diff = Math.abs(studentNum - expectedNum);
  const toleranceAbs = tolerance * Math.max(1, Math.abs(expectedNum));
  return {
    correct: diff <= toleranceAbs,
    reason: diff <= toleranceAbs ? 'ok' : 'out-of-tolerance',
    expected: expectedNum,
    student: studentNum,
    diff,
    toleranceAbs,
    unit,
  };
}

// Dos ángulos que suman 90° llegan a la misma distancia: los dos están bien, salvo que se pida uno.
const PIDE_UNO = /\b(?:menor|mayor|m[aá]s (?:chico|grande|bajo|alto)|michĩ|tuichav)/i;

export function validateExercise(exercise, studentAnswer) {
  const opciones = { unit: exercise.unit, tolerance: exercise.tolerance ?? DEFAULT_TOLERANCE };
  const resultado = validateAnswer(exercise.correctAnswer, studentAnswer, opciones);
  if (resultado.correct || exercise.unit !== '°' || !(exercise.values?.targetDistance > 0) || PIDE_UNO.test(exercise.question ?? '')) return resultado;
  const elOtro = validateAnswer(90 - toNumber(exercise.correctAnswer), studentAnswer, opciones);
  return elOtro.correct ? elOtro : resultado;
}
