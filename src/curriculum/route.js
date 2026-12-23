// El recorrido de PyFis: 13 contenidos de Física de 3.er curso repartidos en 6
// estaciones, en el orden del semestre. Es lo único que ven estudiantes y
// docentes; los demás temas del catálogo (topics/) quedan en el código, fuera
// de la vista. Cada `id` es el de un tema del catálogo (ver content.js).
// Este archivo no importa el catálogo a propósito: la portada también lo usa.

const L = (es, gn) => ({ es, gn });

// `tone`: color de la estación (variables --pf-* en ui/pyfis.css).
export const STATIONS = [
  {
    id: 'cinematica', n: 1, tone: 'naranja',
    name: L('Cinemática', 'Cinemática'),
    goal: L('Describir y calcular cómo se mueven las cosas.', 'Ñamombe’u ha jacalcula mba’éichapa omýi mba’ekuéra.'),
    contents: ['mru', 'mruv', 'caida-libre', 'movimiento-parabolico', 'movimiento-circular'],
  },
  {
    id: 'tiro-parabolico', n: 2, tone: 'ambar',
    name: L('Movimiento parabólico', 'Movimiento parabólico'),
    goal: L('Resolver tiros oblicuos separando lo horizontal de lo vertical.', 'Jaresolvé tiro oblicuo, ñamboja’o horizontal ha vertical.'),
    contents: ['parabolico-progresivo'],
  },
  {
    id: 'leyes-newton', n: 3, tone: 'azul',
    name: L('Leyes de Newton', 'Newton ley-kuéra'),
    goal: L('Encontrar qué fuerzas actúan y calcular la aceleración.', 'Jajuhu mba’e fuerza-pa oĩ ha jacalcula aceleración.'),
    contents: ['newton'],
  },
  {
    id: 'estatica', n: 4, tone: 'verde',
    name: L('Estática y equilibrio', 'Estática ha equilibrio'),
    goal: L('Repartir cargas y equilibrar giros.', 'Ñamboja’o carga ha jajapo equilibrio.'),
    contents: ['fuerzas-paralelas', 'momento'],
  },
  {
    id: 'energia', n: 5, tone: 'violeta',
    name: L('Trabajo, energía y potencia', 'Trabajo, energía ha potencia'),
    goal: L('Seguir la energía: quién la entrega, a dónde va y qué tan rápido.', 'Jahapykuehóta energía: máva ome’ẽ, moõpa oho ha mba’éichapa ipya’e.'),
    contents: ['trabajo', 'potencia', 'energia'],
  },
  {
    id: 'hidrostatica', n: 6, tone: 'turquesa',
    name: L('Hidrostática', 'Hidrostática'),
    goal: L('Usar la presión de un líquido para levantar cargas grandes.', 'Jaipuru peteĩ líquido presión ñahupi hag̃ua mba’e ipohýiva.'),
    contents: ['pascal'],
  },
];

// `short`: nombre para la línea. `question`: la pregunta con la que arranca.
export const CONTENTS = [
  {
    n: 1, id: 'mru', icon: 'road',
    short: L('MRU', 'MRU'),
    question: L('¿Cuánto tarda el colectivo en llegar a la parada si no cambia su velocidad?', '¿Mboy tiempo-pepa og̃uahẽ colectivo parada-pe, ndokambiáiramo ivelocidad?'),
  },
  {
    n: 2, id: 'mruv', icon: 'speed',
    short: L('MRUV', 'MRUV'),
    question: L('¿Qué pasa con la velocidad de una moto cuando frena?', '¿Mba’épa oiko peteĩ moto velocidad rehe ofrená jave?'),
  },
  {
    n: 3, id: 'caida-libre', icon: 'drop',
    short: L('Movimiento vertical', 'Movimiento vertical'),
    question: L('Sin aire, ¿qué llega primero al piso: un mango o una hoja?', 'Aire’ỹre, ¿mba’épa og̃uahẽ raẽ yvýpe: mango térã hogue?'),
  },
  {
    n: 4, id: 'movimiento-parabolico', icon: 'launch',
    short: L('Movimiento parabólico', 'Movimiento parabólico'),
    question: L('Si la lanzás siempre con la misma rapidez, ¿con qué ángulo llega más lejos la pelota?', 'Remombóramo akóinte peteĩchagua rapidez-pe, ¿mba’e ángulo-pepa pelota og̃uahẽ mombyryve?'),
  },
  {
    n: 5, id: 'movimiento-circular', icon: 'orbit',
    short: L('Movimiento circular', 'Movimiento circular'),
    question: L('¿Qué hace que sigas girando en la calesita?', '¿Mba’épa ojapo rejere jey jey hag̃ua calesita-pe?'),
  },
  {
    n: 6, id: 'parabolico-progresivo', icon: 'ball',
    short: L('Problemas de tiro parabólico', 'Tiro parabólico problema kuéra'),
    question: L('¿La pelota del penal entra al arco o pica antes?', '¿Penal pelota oike arco-pe térã opika raẽ yvýpe?'),
  },
  {
    n: 7, id: 'newton', icon: 'push',
    short: L('Masas acopladas y plano inclinado', 'Masa acoplada ha plano inclinado'),
    question: L('¿Qué fuerza hace falta para subir la carretilla por la rampa?', '¿Mba’e fuerza-pa ñaikotevẽ ñambojupi hag̃ua carretilla rampa-rupi?'),
  },
  {
    n: 8, id: 'fuerzas-paralelas', icon: 'balance',
    short: L('Fuerzas paralelas', 'Fuerza paralela kuéra'),
    question: L('Dos personas llevan una bolsa colgada de un palo. ¿Quién sostiene más?', 'Mokõi tapicha ogueraha peteĩ vosa yvyráre. ¿Mávapa omopu’ã hetave?'),
  },
  {
    n: 9, id: 'momento', icon: 'balance',
    short: L('Momento de una fuerza', 'Momento de una fuerza'),
    question: L('¿Dónde se sienta cada uno para equilibrar el subibaja?', '¿Moõpa oguapy peteĩteĩ subibaja oĩ hag̃ua equilibrio-pe?'),
  },
  {
    n: 10, id: 'trabajo', icon: 'push',
    short: L('Trabajo motor y resistente', 'Trabajo motor ha resistente'),
    question: L('¿Cuándo una fuerza ayuda al movimiento y cuándo se le opone?', '¿Araka’épa peteĩ fuerza oipytyvõ movimiento-pe ha araka’épa ombotapykue?'),
  },
  {
    n: 11, id: 'potencia', icon: 'bolt',
    short: L('Potencia mecánica', 'Potencia mecánica'),
    question: L('¿Qué potencia necesita la bomba para llenar el tanque a tiempo?', '¿Mba’e potencia-pa oikotevẽ bomba omyenyhẽ hag̃ua tanque hi’órape?'),
  },
  {
    n: 12, id: 'energia', icon: 'bolt',
    short: L('Energía mecánica', 'Energía mecánica'),
    question: L('¿De dónde sale la velocidad cuando bajás la loma en bici sin pedalear?', '¿Moõguipa oñemoheñói velocidad reguejy jave loma bici-pe repedalea’ỹre?'),
  },
  {
    n: 13, id: 'pascal', icon: 'water',
    short: L('Principio de Pascal', 'Pascal principio'),
    question: L('¿Cómo levanta un auto el gato hidráulico con tan poca fuerza?', '¿Mba’éichapa gato hidráulico omopu’ã peteĩ auto sa’i fuerza-pe?'),
  },
];

export const ROUTE_IDS = CONTENTS.map(item => item.id);
const CONTENT_BY_ID = new Map(CONTENTS.map(item => [item.id, item]));
const STATION_BY_CONTENT = new Map(STATIONS.flatMap(station => station.contents.map(id => [id, station])));

// Temas viejos que hoy viven dentro de un contenido: los enlaces guardados y el
// progreso anterior siguen llevando a un lugar que existe.
const ALIASES = { equilibrio: 'momento', hidrostatica: 'pascal' };

/** Id de contenido para un tema viejo o nuevo; null si no está en el recorrido. */
export function resolveContentId(id) {
  const target = Object.hasOwn(ALIASES, id ?? '') ? ALIASES[id] : id;
  return CONTENT_BY_ID.has(target) ? target : null;
}

export const contentById = id => CONTENT_BY_ID.get(resolveContentId(id)) ?? null;
export const stationOf = id => STATION_BY_CONTENT.get(resolveContentId(id)) ?? null;
export const stationById = id => STATIONS.find(station => station.id === id) ?? null;

/** El contenido que sigue en el orden del semestre (null en el último). */
export function nextContentId(id) {
  const index = ROUTE_IDS.indexOf(resolveContentId(id));
  return index >= 0 ? ROUTE_IDS[index + 1] ?? null : null;
}
