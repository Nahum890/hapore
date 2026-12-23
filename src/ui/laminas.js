// Ilustraciones de los 13 contenidos: diez láminas en la paleta de PyFis,
// 960x640, con la línea del suelo siempre al 84 % de la altura.
import colectivo from './laminas/colectivo.webp';
import moto from './laminas/moto.webp';
import mango from './laminas/mango.webp';
import cancha from './laminas/cancha.webp';
import calesita from './laminas/calesita.webp';
import carretilla from './laminas/carretilla.webp';
import subibaja from './laminas/subibaja.webp';
import tanque from './laminas/tanque.webp';
import loma from './laminas/loma.webp';
import gato from './laminas/gato.webp';

const LAMINAS = {
  mru: colectivo,
  mruv: moto,
  'caida-libre': mango,
  'movimiento-parabolico': cancha,
  'movimiento-circular': calesita,
  'parabolico-progresivo': cancha,
  newton: carretilla,
  'fuerzas-paralelas': subibaja,
  momento: subibaja,
  trabajo: carretilla,
  potencia: tanque,
  energia: loma,
  pascal: gato,
};

export const laminaFor = contentId => LAMINAS[contentId] ?? null;
