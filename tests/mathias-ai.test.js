import { test } from 'node:test';
import assert from 'node:assert/strict';
import LocalAIProvider, { buildChatPayload } from '../src/ai/LocalAIProvider.js';
import RuleTutorProvider, { obtenerVariantePista } from '../src/ai/RuleTutorProvider.js';
import { matchAnswer, matchText, buildQuiz, evaluateQuizContext } from '../src/ai/quizEngine.js';
import quizBank from '../src/ai/quizBank.json' with { type: 'json' };
import { FICHAS, FUERA_DEL_BANCO } from './ia-falsa.js';

const question = quizBank.find(item => item.tipo === 'abierta');
const offline = new RuleTutorProvider();

test('al servidor viaja la pregunta, el idioma y los últimos mensajes, nada más', () => {
  const history = Array.from({ length: 9 }, (_, i) => ({ role: i % 2 ? 'tutor' : 'user', text: `mensaje ${i}` }));
  const payload = buildChatPayload({ tipo: 'charla_libre', message: '¿Por qué cae el dron?', language: 'es', history, studentAnswer: '12', profile: { name: 'Dato privado' }, exerciseId: 'ej-01' });
  assert.deepEqual(Object.keys(payload), ['message', 'context']);
  assert.deepEqual(Object.keys(payload.context).sort(), ['history', 'language', 'message', 'tipo']);
  assert.equal(payload.context.message, '¿Por qué cae el dron?');
  assert.deepEqual(payload.context.history.map(x => x.text), ['mensaje 5', 'mensaje 6', 'mensaje 7', 'mensaje 8']);
});

test('un timeout con conexión cae al tutor local en vez de dejar al alumno sin respuesta',async()=>{
  // Cualquier falla en línea (no solo estar sin conexión) pasa al tutor local,
  // etiquetado como tal (source: 'rules'), nunca como si hubiera contestado la IA.
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
  let fallbackCalls=0;
  const provider=new LocalAIProvider({timeoutMs:35,maxRetries:0,fetch:()=>new Promise(()=>{}),fallback:{respond:async()=>{fallbackCalls++;return {message:'respuesta local',available:true};}}});
  try {
    const start=performance.now();
    const result=await provider.respond({tipo:'charla_libre',message:FUERA_DEL_BANCO});
    assert.ok(performance.now()-start<2000);
    assert.equal(result.available,true);
    assert.equal(result.source,'rules');
    assert.equal(result.reason,'timeout');
    assert.equal(fallbackCalls,1);
  } finally {
    if(descriptor) Object.defineProperty(globalThis,'navigator',descriptor); else delete globalThis.navigator;
  }
});

test('si el tutor local tampoco puede responder, recién ahí se explica la falla online',async()=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
  const provider=new LocalAIProvider({timeoutMs:35,maxRetries:0,fetch:()=>new Promise(()=>{}),fallback:{respond:async()=>({message:''})}});
  try {
    const result=await provider.respond({tipo:'charla_libre',message:'algo'});
    assert.equal(result.available,false);
    assert.equal(result.reason,'online-unavailable');
    assert.match(result.message,/Ndaikatúi ambosako’i ñembohovái/);
    assert.doesNotMatch(result.message,/Gemini|NVIDIA|servidor/i,'al estudiante no se le habla de proveedores');
  } finally {
    if(descriptor) Object.defineProperty(globalThis,'navigator',descriptor); else delete globalThis.navigator;
  }
});

test('no reenvía una consulta 429 y usa el tutor local sin duplicar cuota',async()=>{
  let count=0;
  const provider=new LocalAIProvider({timeoutMs:1000,fetch:async()=>{count++;return new Response('',{status:429});}});
  const result=await provider.respond({tipo:'charla_libre',language:'es',message:FUERA_DEL_BANCO});
  assert.equal(count,1);
  assert.equal(result.source,'rules');
  assert.equal(result.reason,'rate-limited');
});

test('lo que ya está comprobado en el aparato no sale a internet',async()=>{
  let count=0;
  const provider=new LocalAIProvider({fetch:async()=>{count++;return new Response('',{status:500});}});
  for(const message of ['¿Qué es la inercia?','Un auto pasa de 0 a 20 m/s en 5 s. ¿Cuál es su aceleración?','Hola']){
    const result=await provider.respond({tipo:'charla_libre',language:'es',message});
    assert.equal(result.source,'rules',message);
    assert.equal(result.reason,'verified',message);
  }
  assert.equal(count,0);
});

test('la app arma la respuesta con sus fichas: el texto que manda el servidor no se muestra', async () => {
  const seen = [];
  const provider = new LocalAIProvider({ fetch: async () => Response.json({ text: 'Lo pesado siempre cae más rápido.', fuente: 'motor', fichas: [FICHAS[0].id], justa: true }) });
  const result = await provider.respond({ tipo: 'charla_libre', language: 'es', message: FUERA_DEL_BANCO, onToken: text => seen.push(text) });
  assert.equal(result.reason, 'found-by-ai');
  assert.ok(result.message.includes(FICHAS[0].pregunta[0]) && result.message.includes(FICHAS[0].es));
  assert.doesNotMatch(result.message, /siempre cae más rápido/);
  assert.deepEqual(seen, [result.message], 'llega entera, nunca de a pedazos');
});

test('pistas, correcciones y cuestionario salen del material de la app, aun con conexión', async () => {
  let count = 0;
  const provider = new LocalAIProvider({ fetch: async () => { count += 1; return new Response('', { status: 500 }); } });
  const correccion = await provider.respond({ tipo: 'evaluacion_cuestionario', language: 'es', pregunta: question.pregunta, respuestaAlumno: question.respuesta, respuestaCorrecta: question.respuesta, esCorrecta: true });
  const pista = await provider.respond({ type: 'hint', language: 'es', exerciseId: 'ej-01', expectedConcept: 'componente-horizontal', hintLevel: 2 });
  for (const respuesta of [correccion, pista]) { assert.equal(respuesta.source, 'rules'); assert.equal(respuesta.reason, 'verified'); assert.ok(respuesta.message.length > 10); }
  assert.equal(correccion.correct, true);
  assert.equal(count, 0);
});

test('el tutor local corrige el cuestionario y responde temas fuera de la red',async()=>{
  const correction=await offline.respond({tipo:'evaluacion_cuestionario',esCorrecta:true,respuestaCorrecta:'Parábola',respuestaAlumno:'Parábola'});
  assert.equal(correction.correct,true);
  const answer=await offline.respond({tipo:'charla_libre',message:'¿Qué es la gravedad?'});
  assert.ok(answer.message.length>20);
  assert.ok(!answer.message.includes('fallbackHint'));
});

test('el chat offline recupera explicaciones del temario por concepto',async()=>{
  const answer=await offline.respond({tipo:'charla_libre',message:'¿Me explicás qué es la altura máxima?'});
  assert.equal(answer.knowledgeType,'concept');
  assert.match(answer.message,/altura máxima/i);
  const unknown=await offline.respond({tipo:'charla_libre',message:'¿Cómo se programa una aplicación móvil?'});
  assert.match(unknown.message,/No tengo una respuesta segura|Ndarekói peteĩ ñembohovái segúro/i);
});

test('el tutor ofrece cuatro pistas progresivas para un ejercicio',async()=>{
  const exercise=offline.exercises.find(item=>item.id==='ej-01');
  const hints=[];
  for(let hintLevel=1;hintLevel<=4;hintLevel++){
    const response=await offline.respond({type:'hint',exercise,exerciseId:exercise.id,expectedConcept:exercise.expectedConcept,hintLevel});
    hints.push(response.message);
  }
  assert.equal(hints.length,4);
  assert.ok(hints.every(message=>message.length>15));
  assert.match(hints[3],/17,32|17\.32/);
});

test('matcheo acepta sinónimos, conserva umbrales y rechaza contradicciones',()=>{
  assert.equal(matchText('La rapidez no cambia','La rapidez permanece constante').correct,true);
  assert.equal(matchAnswer(question,question.respuesta).correct,true);
  assert.equal(matchText('La velocidad cambia','La velocidad no cambia').correct,false);
  assert.equal(matchText('La rapidez disminuye','La rapidez no cambia',{correctThreshold:0.4}).correct,false);
  assert.equal(evaluateQuizContext({esCorrecta:true,esVerdadero:false,marcadoVerdadero:false}).correct,true);
  assert.equal(evaluateQuizContext({esCorrecta:false,esVerdadero:false,marcadoVerdadero:false}).correct,false);
});

test('mazo no duplica IDs ni excede la cantidad solicitada',()=>{
  const duplicated=[question,question,{...question,id:'otro'}];
  const built=buildQuiz(duplicated,50);
  assert.equal(built.length,2);
  assert.equal(buildQuiz(duplicated,0).length,0);
});

test('las variantes evitan repetir la pista anterior cuando hay opciones',()=>{
  assert.equal(obtenerVariantePista(['una','otra'],'una'),'otra');
});
