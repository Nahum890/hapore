// El buscador de la mochila (lógica pura): ignora acentos y mayúsculas y
// entiende palabras de todos los días («colectivo», «penal», «gato»).
import { CONTENTS, stationOf } from '../curriculum/route.js';
import { generateExercise } from '../curriculum/practice.js';
import { normalize, topicById } from '../curriculum/topics/recorrido.js';

export const TIPOS = ['simulador', 'caso', 'teoria', 'ejercicios', 'tarjetas'];
/** A qué momento lleva cada tipo de resultado. */
export const MOMENTO_DE = { simulador: 'explora', caso: 'caso', teoria: 'entende', ejercicios: 'practica' };

const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'y', 'o', 'en', 'con', 'por', 'para', 'que', 'como', 'al', 'a', 'se', 'mi', 'lo', 'ha', 'pe', 'rehe', 'gui', 'petei', 'umi']);

const AMBOS_PARABOLICOS = ['movimiento-parabolico', 'parabolico-progresivo'];
const SINONIMOS = {
  colectivo: ['mru'], micro: ['mru'], omnibus: ['mru'], bus: ['mru'], parada: ['mru'],
  moto: ['mruv'], freno: ['mruv'], frenar: ['mruv'],
  auto: ['mruv', 'trabajo', 'pascal'], coche: ['mruv', 'trabajo', 'pascal'],
  mango: ['caida-libre'], hoja: ['caida-libre'], caer: ['caida-libre'], caida: ['caida-libre'],
  penal: ['parabolico-progresivo'], arco: ['parabolico-progresivo'], gol: ['parabolico-progresivo'],
  pelota: AMBOS_PARABOLICOS, futbol: AMBOS_PARABOLICOS, tiro: [...AMBOS_PARABOLICOS, 'caida-libre'],
  calesita: ['movimiento-circular'], curva: ['movimiento-circular'],
  carretilla: ['newton'], rampa: ['newton'], roce: ['newton'],
  bolsa: ['fuerzas-paralelas'], palo: ['fuerzas-paralelas'],
  subibaja: ['momento'], balancin: ['momento'], tuerca: ['momento'],
  empujar: ['trabajo'], carro: ['trabajo'], carrito: ['trabajo'],
  bomba: ['potencia'], tanque: ['potencia'],
  loma: ['energia'], bici: ['energia'], bicicleta: ['energia'],
  gato: ['pascal'], hidraulico: ['pascal'], gomeria: ['pascal'],
};

const partir = texto => normalize(String(texto ?? '')).split(/[^a-z0-9]+/).filter(Boolean);

const INDICE = CONTENTS.map((content, orden) => {
  const topic = topicById(content.id);
  const estacion = stationOf(content.id);
  return {
    id: content.id,
    orden,
    nombre: new Set([content.short.es, content.short.gn, topic?.name?.es, topic?.name?.gn].flatMap(partir)),
    resto: new Set([content.question.es, content.question.gn, estacion.name.es, estacion.name.gn, ...(topic?.keywords ?? [])].flatMap(partir)),
  };
});

const sinPlural = palabra => palabra.replace(/(es|s)$/, '');
const coincide = (buscada, palabra) => palabra.startsWith(buscada) || (palabra.length >= 4 && buscada.startsWith(palabra));

/** Cuánto pesa una palabra buscada en un contenido (0 si no aparece). */
function puntos(buscada, item) {
  const sinonimo = SINONIMOS[buscada] ?? SINONIMOS[sinPlural(buscada)];
  if (item.nombre.has(buscada)) return 4;
  if (sinonimo?.includes(item.id)) return 3;
  if ([...item.nombre].some(palabra => coincide(buscada, palabra))) return 2;
  return [...item.resto].some(palabra => coincide(buscada, palabra)) ? 1 : 0;
}

export const palabrasBuscadas = consulta => partir(consulta).filter(palabra => palabra.length > 1 && !VACIAS.has(palabra));

/** Ids de los contenidos que responden a la búsqueda, los más claros primero. */
export function buscar(consulta) {
  const palabras = palabrasBuscadas(consulta);
  if (!palabras.length) return [];
  return INDICE
    .map(item => ({ item, pesos: palabras.map(palabra => puntos(palabra, item)) }))
    .filter(({ pesos }) => pesos.every(peso => peso > 0))
    .map(({ item, pesos }) => ({ item, total: pesos.reduce((suma, peso) => suma + peso, 0) }))
    .sort((a, b) => b.total - a.total || a.item.orden - b.item.orden)
    .map(({ item }) => item.id);
}

/** Qué hay de un contenido: simulador, caso, teoría y ejercicios. */
export function tiposDe(id, { conCaso = false } = {}) {
  const topic = topicById(id);
  return [
    topic?.sim && 'simulador',
    conCaso && 'caso',
    topic && 'teoria',
    topic?.practice?.some(generador => generateExercise(generador, 1)) && 'ejercicios',
  ].filter(Boolean);
}
