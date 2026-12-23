// El tutor entero (el motor, las fichas revisadas y la conexión con la IA) se baja
// con la primera consulta. Pesa bastante y usa expresiones que los iPhone con iOS
// anterior a 16.4 no leen: así, en esos aparatos falta el chat pero no lo demás.
export const PROVIDER_KINDS = { RULES: 'rules', LOCAL: 'local', ORCHESTRATOR: 'orchestrator' };

let modulos = null;
function cargar() {
  modulos ??= Promise.all([import('./RuleTutorProvider.js'), import('./LocalAIProvider.js')])
    // Sin señal la primera vez: en la próxima consulta se vuelve a intentar.
    .catch(error => { modulos = null; throw error; });
  return modulos;
}

export function createAIProvider(kind = PROVIDER_KINDS.ORCHESTRATOR, options = {}) {
  let tutor = null;
  const respond = async (context = {}) => {
    if (!tutor) {
      const [{ default: RuleTutorProvider }, { default: LocalAIProvider }] = await cargar();
      tutor ??= kind === PROVIDER_KINDS.RULES ? new RuleTutorProvider(options) : new LocalAIProvider(options);
    }
    return tutor.respond(context);
  };
  return {
    respond,
    explainError: respond,
    evaluateQuizAnswer: (context = {}) => respond({ ...context, tipo: 'evaluacion_cuestionario', subtema: context.tema ?? context.subtema, ejercicio: context.preguntaId ?? context.ejercicio }),
    answerFreeQuestion: (context = {}) => respond({ ...context, tipo: 'charla_libre' }),
  };
}
