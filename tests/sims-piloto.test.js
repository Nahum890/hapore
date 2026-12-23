// Física de los 13 simuladores del piloto: funciones puras contra valores
// calculados a mano (g = 9,8 m/s²) y sus casos límite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanReading } from '../src/sims/physics/common.js';
import { mru, mruReading, mruv, mruvReading } from '../src/sims/physics/motion.js';
import { V_LIMITE, caida, caidaReading, vertical } from '../src/sims/physics/freefall.js';
import { ARCO, alcanceMaximo, anguloOptimo, penal, penalReading, tiro, tiroReading } from '../src/sims/physics/projectile.js';
import { circular, circularReading, posicion, soltado } from '../src/sims/physics/circular.js';
import { atwood, loQuePaso, rampa, rampaReading, recorridoRampa } from '../src/sims/physics/incline.js';
import { palo, paloReading } from '../src/sims/physics/parallel.js';
import { distanciaEquilibrio, subibaja, subibajaReading } from '../src/sims/physics/lever.js';
import { trabajo, trabajoReading } from '../src/sims/physics/work.js';
import { bomba, bombaReading } from '../src/sims/physics/power.js';
import { loma, lomaReading, tiemposLoma, xEnTiempo } from '../src/sims/physics/energy.js';
import { gato, gatoReading } from '../src/sims/physics/hydraulic.js';

const near = (actual, expected, tolerance = 1e-6, message = '') => assert.ok(
  Math.abs(actual - expected) <= tolerance, `${message} esperaba ${expected}, obtuve ${actual}`,
);

test('las lecturas solo llevan números finitos y sin ruido de coma flotante', () => {
  assert.deepEqual(cleanReading({ a: 0.1 + 0.2, b: NaN, c: null, d: undefined, e: Infinity, f: -0 }), { a: 0.3, f: 0 });
});

test('MRU: 75 m a 15 m/s tardan 5 s; a 10 m/s, 7,5 s', () => {
  const rapido = mru({ velocidad: 15, distancia: 75 });
  assert.equal(rapido.tiempo, 5);
  assert.deepEqual(mruReading(rapido), { velocidad: 15, distancia: 75, tiempoLlegada: 5 });
  assert.equal(rapido.x(2), 30);
  assert.equal(rapido.x(60), 75, 'la observación termina en la parada');
  assert.equal(mru({ velocidad: 10, distancia: 75 }).tiempo, 7.5);
});

test('MRU con velocidad 0: no llega nunca y no se divide por cero', () => {
  const quieto = mru({ velocidad: 0, distancia: 75 });
  assert.equal(quieto.llega, false);
  assert.equal(quieto.tiempo, null);
  assert.equal(quieto.x(1e9), 0);
  assert.deepEqual(mruReading(quieto), { velocidad: 0, distancia: 75 });
});

test('MRUV: al frenar se detiene en v = 0 y no retrocede', () => {
  const freno = mruv({ velocidadInicial: 20, aceleracion: 4, accion: 'frena' });
  assert.equal(freno.tiempo, 5);
  assert.equal(freno.distancia, 50);
  assert.equal(freno.v(2), 12);
  assert.equal(freno.x(2), 32);
  for (const t of [5, 6, 20]) {
    assert.equal(freno.v(t), 0);
    assert.equal(freno.x(t), 50);
  }
  assert.deepEqual(mruvReading(freno), { velocidadInicial: 20, distanciaFrenado: 50, tiempoFrenado: 5, velocidadFinal: 0 });
});

test('MRUV acelerando y moto quieta', () => {
  const acelera = mruv({ velocidadInicial: 0, aceleracion: 2, accion: 'acelera', duracion: 5 });
  assert.equal(acelera.velocidadFinal, 10);
  assert.equal(acelera.distancia, 25);
  assert.deepEqual(mruvReading(acelera), { velocidadFinal: 10 });
  const quieta = mruv({ velocidadInicial: 0, aceleracion: 3, accion: 'frena' });
  assert.equal(quieta.tiempo, 0);
  assert.equal(quieta.distancia, 0);
  assert.equal(quieta.v(4), 0);
  assert.deepEqual(mruvReading(quieta), { velocidadInicial: 0, distanciaFrenado: 0, tiempoFrenado: 0, velocidadFinal: 0 });
});

test('caída sin aire: mango y hoja llegan juntos, t = √(2h/g)', () => {
  const { mango, hoja } = caida({ altura: 10 });
  near(mango.tiempo, Math.sqrt(20 / 9.8));
  near(mango.velocidadFinal, 14, 1e-9);
  assert.equal(hoja.tiempo, mango.tiempo);
  for (const t of [0.2, 0.7, 1.2]) assert.equal(hoja.y(t), mango.y(t));
  assert.equal(mango.y(mango.tiempo), 0);
  near(caida({ altura: 4.9 }).mango.tiempo, 1, 1e-9);
  near(caida({ altura: 19.6 }).mango.tiempo, 2, 1e-9);
  assert.deepEqual(caidaReading(caida({ altura: 4.9 })), { velocidadInicial: 0, gravedad: 9.8, aire: 0, tiempoCaida: 1, velocidadFinal: 9.8, alturaMaxima: 4.9 });
});

test('caída con aire: el mango casi no cambia y la hoja tarda mucho más', () => {
  const { mango, hoja } = caida({ altura: 10, aire: true });
  assert.ok(mango.tiempo > Math.sqrt(20 / 9.8) && mango.tiempo < 1.47, `mango ${mango.tiempo}`);
  near(mango.tiempo, 1.444, 0.002);
  near(hoja.tiempo, 8.42, 0.01);
  assert.ok(hoja.velocidadFinal <= V_LIMITE.hoja + 1e-9);
  assert.ok(mango.velocidadFinal < 14);
});

// Integración numérica independiente para comprobar las fórmulas con aire.
function integrar({ altura, v0, vt, g = 9.8 }) {
  let y = altura, v = v0, t = 0, top = altura;
  const dt = 1e-5, k = g / (vt * vt);
  while (y > 0) {
    v += (-g - k * v * Math.abs(v)) * dt;
    y += v * dt;
    t += dt;
    top = Math.max(top, y);
  }
  return { t, v: -v, top };
}

test('las fórmulas con resistencia del aire coinciden con la integración numérica', () => {
  for (const caso of [{ altura: 10, v0: 0, vt: V_LIMITE.hoja }, { altura: 5, v0: 8, vt: V_LIMITE.mango }, { altura: 3, v0: 6, vt: 4 }]) {
    const exacto = vertical(caso);
    const numerico = integrar(caso);
    near(exacto.tiempo, numerico.t, 1e-3, JSON.stringify(caso));
    near(exacto.velocidadFinal, numerico.v, 1e-2, JSON.stringify(caso));
    near(exacto.alturaMaxima, numerico.top, 1e-3, JSON.stringify(caso));
  }
});

test('tiro hacia arriba: altura máxima y tiempo hasta el piso', () => {
  const tiroArriba = vertical({ altura: 10, v0: 9.8 });
  near(tiroArriba.alturaMaxima, 14.9, 1e-9);
  near(tiroArriba.tiempo, (9.8 + Math.sqrt(9.8 * 9.8 + 196)) / 9.8, 1e-9);
  near(tiroArriba.y(1), 14.9, 1e-9);
  near(tiroArriba.v(1), 0, 1e-9);
});

test('parabólico: 45° da el mayor alcance y 30° y 60° llegan igual', () => {
  const f45 = tiro({ velocidad: 20, angulo: 45 });
  near(f45.alcance, 400 / 9.8, 1e-9);
  near(f45.alturaMaxima, 200 / 19.6, 1e-9);
  near(tiro({ velocidad: 20, angulo: 30 }).alcance, tiro({ velocidad: 20, angulo: 60 }).alcance, 1e-9);
  for (let angulo = 1; angulo < 90; angulo += 1) {
    if (angulo !== 45) assert.ok(tiro({ velocidad: 20, angulo }).alcance < f45.alcance, `ángulo ${angulo}`);
  }
  near(anguloOptimo(20, 0), 45, 1e-9);
  assert.deepEqual(Object.keys(tiroReading(f45)).sort(), ['alcance', 'altura', 'alturaMaxima', 'angulo', 'gravedad', 'velocidad']);
});

test('parabólico saliendo desde arriba: el mejor ángulo es menor que 45°', () => {
  const optimo = anguloOptimo(15, 5);
  assert.ok(optimo < 45);
  const mejor = tiro({ velocidad: 15, angulo: optimo, altura: 5 }).alcance;
  near(mejor, alcanceMaximo(15, 5), 1e-6);
  for (const delta of [-1, 1]) assert.ok(tiro({ velocidad: 15, angulo: optimo + delta, altura: 5 }).alcance < mejor);
});

test('penal: la altura al cruzar la línea decide gol, travesaño o arriba', () => {
  const bajo = penal({ velocidad: 20, angulo: 10 });
  near(bajo.alturaEnArco, 0.411262, 1e-5);
  near(bajo.tiempoAlArco, 0.558484, 1e-5);
  assert.equal(bajo.resultado, 'gol');
  assert.deepEqual(penalReading(bajo), cleanReading({ alturaEnArco: bajo.alturaEnArco, gol: 1, tiempoAlArco: bajo.tiempoAlArco }));
  const palo20 = penal({ velocidad: 20, angulo: 21 });
  near(palo20.alturaEnArco, 2.52184, 1e-4);
  assert.equal(palo20.resultado, 'travesano');
  assert.equal(palo20.gol, 0);
  assert.equal(penal({ velocidad: 35, angulo: 45 }).resultado, 'arriba');
});

test('penal justo en el travesaño (2,44 m) no es gol; un centímetro abajo, sí', () => {
  // Rapidez que hace pasar la pelota exactamente a 2,44 m con 20°.
  const rad = (20 * Math.PI) / 180;
  const exacta = y => Math.sqrt((9.8 * ARCO.distancia ** 2) / (2 * Math.cos(rad) ** 2 * (ARCO.distancia * Math.tan(rad) - y)));
  const justo = penal({ velocidad: exacta(ARCO.travesano), angulo: 20 });
  near(justo.alturaEnArco, 2.44, 1e-9);
  assert.equal(justo.resultado, 'travesano');
  assert.equal(justo.gol, 0);
  assert.equal(penal({ velocidad: exacta(2.43), angulo: 20 }).resultado, 'gol');
  assert.equal(penal({ velocidad: exacta(2.6), angulo: 20 }).resultado, 'arriba');
});

test('penal que pica antes de la línea: no hay altura ni tiempo en el arco', () => {
  const corto = penal({ velocidad: 8, angulo: 10 });
  assert.equal(corto.resultado, 'pica');
  near(corto.cae, (64 * Math.sin((20 * Math.PI) / 180)) / 9.8, 1e-9);
  assert.deepEqual(penalReading(corto), { gol: 0 });
});

test('circular: v = 2πr/T y la aceleración centrípeta v²/r', () => {
  const c = circular({ radio: 2, periodo: 4 });
  near(c.velocidad, Math.PI, 1e-12);
  near(c.aceleracionCentripeta, (Math.PI * Math.PI) / 2, 1e-12);
  assert.deepEqual(Object.keys(circularReading(c)).sort(), ['aceleracionCentripeta', 'periodo', 'velocidad']);
});

test('al soltarse sigue por la tangente: recto, con la misma rapidez y sin ir hacia afuera', () => {
  const datos = { radio: 2, periodo: 4 };
  const { velocidad } = circular(datos);
  for (const theta of [0, 0.7, 2, 4.5]) {
    const p = posicion(datos.radio, theta);
    for (const dt of [0.1, 1, 3]) {
      const q = soltado(datos, theta, dt);
      const dx = q.x - p.x, dy = q.y - p.y;
      near(Math.hypot(dx, dy), velocidad * dt, 1e-9);
      near(dx * p.x + dy * p.y, 0, 1e-9, 'perpendicular al radio');
      assert.ok(p.x * dy - p.y * dx > 0, 'mismo sentido de giro (antihorario)');
    }
  }
});

test('rampa: la fuerza para subir a velocidad constante es m·g·(sen θ + μ·cos θ)', () => {
  const sinRozar = rampa({ masa: 50, angulo: 30, mu: 0, fuerza: 245 });
  near(sinRozar.fuerzaConstante, 245, 1e-9);
  assert.equal(sinRozar.aceleracion, 0);
  assert.equal(sinRozar.estado, 'constante');
  assert.deepEqual(rampaReading(sinRozar), { fuerzaConstante: 245, aceleracion: 0 });
  const sobra = rampa({ masa: 50, angulo: 30, mu: 0, fuerza: 295 });
  near(sobra.aceleracion, 1, 1e-9);
  near(sobra.fuerzaConstante, 245, 1e-9);
  assert.deepEqual(rampaReading(sobra), { aceleracion: 1 }, 'sin velocidad constante no se avisa esa fuerza:');
  const sinEmpuje = rampa({ masa: 50, angulo: 30, mu: 0, fuerza: 0 });
  near(sinEmpuje.aceleracion, -4.9, 1e-9);
  assert.equal(sinEmpuje.estado, 'vuelve');
  const conRozar = rampa({ masa: 50, angulo: 15, mu: 0.1, fuerza: 174 });
  near(conRozar.fuerzaConstante, 174.1517, 1e-3);
  assert.equal(conRozar.estado, 'constante');
});

test('rampa: el mensaje final cuenta lo que se vio, con cualquier valor de los controles', () => {
  for (let angulo = 5; angulo <= 30; angulo += 1) for (let masa = 20; masa <= 100; masa += 5) for (const mu of [0, 0.05, 0.1, 0.2, 0.3]) for (let fuerza = 0; fuerza <= 800; fuerza += 5) {
    const r = rampa({ masa, angulo, mu, fuerza });
    const recorrido = recorridoRampa(r);
    const paso = loQuePaso(r, recorrido);
    const final = recorrido.at(recorrido.duracion).v;
    const caso = `${angulo}°, ${masa} kg, μ = ${mu}, ${fuerza} N: ${paso}`;
    if (paso === 'vuelve') assert.ok(!recorrido.llega && final < 0, caso);
    if (paso === 'frena') assert.ok(final >= 0 && final < 0.8, caso);
    if (paso === 'acelera') assert.ok(final > 0.8, caso);
    if (paso === 'constante') assert.ok(Math.abs(r.aceleracion) <= 0.025 && Math.abs(final - 0.8) < 0.12, caso);
  }
});

test('rampa: con 2 N de menos no se dice «velocidad constante» y se muestra la aceleración real', () => {
  const casi = rampa({ masa: 50, angulo: 30, mu: 0, fuerza: 243 });
  near(casi.aceleracion, -0.04, 1e-9);
  assert.notEqual(casi.estado, 'constante');
  assert.equal(rampaReading(casi).fuerzaConstante, undefined);
  // El newton más cercano sí cuenta, con la aceleración que queda a la vista.
  const pareja = rampa({ masa: 20, angulo: 25, mu: 0.1, fuerza: 101 });
  assert.equal(pareja.estado, 'constante');
  assert.ok(pareja.aceleracion !== 0 && Math.abs(pareja.aceleracion) < 0.025);
  const recorrido = recorridoRampa(pareja);
  near(recorrido.at(recorrido.duracion).v, 0.8 + pareja.aceleracion * recorrido.duracion, 1e-9);
});

test('rampa: entre los dos umbrales frena y se queda; con poca fuerza vuelve abajo', () => {
  const frena = rampa({ masa: 50, angulo: 15, mu: 0.1, fuerza: 150 });
  assert.equal(frena.estado, 'frena');
  assert.equal(frena.aBajada, 0);
  const quieta = recorridoRampa(frena);
  near(quieta.at(quieta.duracion).v, 0, 1e-12);
  assert.ok(quieta.at(quieta.duracion).s > 0.6, 'subió un poco antes de frenar');
  const vuelve = recorridoRampa(rampa({ masa: 50, angulo: 15, mu: 0.1, fuerza: 20 }));
  assert.ok(vuelve.at(vuelve.duracion).v < 0);
  assert.ok(vuelve.at(vuelve.duracion).s < 0.6);
  const pareja = recorridoRampa(rampa({ masa: 50, angulo: 30, mu: 0, fuerza: 245 }));
  near(pareja.duracion, 3.4 / 0.8, 1e-9);
  near(pareja.at(2).s, 2.2, 1e-9);
});

test('Atwood: a = (m₁ − m₂)·g / (m₁ + m₂) y la tensión', () => {
  const caso = atwood({ m1: 3, m2: 2 });
  near(caso.aceleracion, 1.96, 1e-9);
  near(caso.tension, 23.52, 1e-9);
  assert.equal(caso.baja, 'izquierda');
  assert.equal(atwood({ m1: 4, m2: 4 }).baja, null);
});

test('palo: la carga en el medio reparte igual; pegada a un apoyo la sostiene entera', () => {
  const medio = palo({ masa: 20, largo: 2, posicion: 1 });
  near(medio.apoyoIzquierdo, 98);
  near(medio.apoyoDerecho, 98);
  const pegada = palo({ masa: 20, largo: 2, posicion: 0 });
  near(pegada.apoyoIzquierdo, 196);
  assert.equal(pegada.apoyoDerecho, 0);
  const alFinal = palo({ masa: 20, largo: 2, posicion: 2 });
  assert.equal(alFinal.apoyoIzquierdo, 0);
  near(alFinal.apoyoDerecho, 196);
  const cuarto = palo({ masa: 20, largo: 2, posicion: 0.5 });
  near(cuarto.apoyoIzquierdo, 147);
  near(cuarto.apoyoDerecho, 49);
  // Equilibrio: suma de fuerzas y de momentos respecto del apoyo izquierdo.
  near(cuarto.apoyoIzquierdo + cuarto.apoyoDerecho, cuarto.peso);
  near(cuarto.apoyoDerecho * cuarto.largo, cuarto.peso * cuarto.posicion);
  assert.deepEqual(paloReading(cuarto), { peso: 196, apoyoIzquierdo: 147, apoyoDerecho: 49 });
});

test('subibaja: 30 kg a 1,5 m equilibran 45 kg a 1 m', () => {
  const justo = subibaja({ m1: 30, d1: 1.5, m2: 45, d2: 1 });
  assert.equal(justo.equilibrio, true);
  assert.equal(justo.momentoNeto, 0);
  assert.equal(justo.baja, null);
  assert.deepEqual(subibajaReading(justo), { m1: 30, d1: 1.5, m2: 45, d2: 1, momentoNeto: 0, equilibrio: 1 });
  const derecha = subibaja({ m1: 30, d1: 1.5, m2: 45, d2: 1.5 });
  near(derecha.momentoNeto, -220.5, 1e-9);
  assert.equal(derecha.baja, 'derecha');
  assert.equal(derecha.equilibrio, false);
  near(distanciaEquilibrio({ m1: 30, d1: 1.5, m2: 45 }), 1, 1e-12);
});

test('trabajo: positivo a 0°, nulo a 90° y negativo a 180°', () => {
  const base = { fuerza: 100, distancia: 10 };
  assert.equal(trabajo({ ...base, angulo: 0 }).trabajo, 1000);
  near(trabajo({ ...base, angulo: 60 }).trabajo, 500, 1e-9);
  const perpendicular = trabajo({ ...base, angulo: 90 });
  assert.equal(perpendicular.trabajo, 0);
  assert.equal(perpendicular.tipo, 'nulo');
  const contra = trabajo({ ...base, angulo: 180 });
  assert.equal(contra.trabajo, -1000);
  assert.equal(contra.tipo, 'resistente');
  assert.deepEqual(trabajoReading(contra), { trabajo: -1000 });
  // El trabajo total (con rozamiento) es el que decide si acelera.
  near(trabajo({ ...base, angulo: 0, rozamiento: 120 }).total, -200, 1e-9);
});

test('bomba: P = m·g·h / t y el motor consume más', () => {
  const b = bomba({ litros: 1000, altura: 10, tiempo: 200, rendimiento: 0.6 });
  near(b.potencia, 490, 1e-9);
  near(b.potenciaMotor, 490 / 0.6, 1e-9);
  assert.deepEqual(bombaReading(b), { litros: 1000, altura: 10, potencia: 490, tiempo: 200 });
  assert.equal(bombaReading(bomba({ litros: 1000, altura: 10, tiempo: 0 })).potencia, undefined);
});

test('loma sin rozamiento: la energía mecánica se conserva en todo el camino', () => {
  const sim = loma({ altura: 10, masa: 60 });
  near(sim.velocidadAbajo, 14, 1e-9);
  near(loma({ altura: 10, masa: 100 }).velocidadAbajo, 14, 1e-9, 'no depende de la masa:');
  for (const fraccion of [0, 0.1, 0.35, 0.7, 1]) {
    const x = fraccion * sim.largo;
    const e = sim.energias(x);
    near(e.potencial + e.cinetica, sim.energiaInicial, 1e-6, `x=${x}`);
  }
  assert.deepEqual(lomaReading(sim), { rozamiento: 0, velocidadAbajo: 14, energiaMecanica: 5880 });
});

test('loma con rozamiento: parte se vuelve térmica y la suma total no cambia', () => {
  const sim = loma({ altura: 10, masa: 60, fraccion: 0.2 });
  near(sim.velocidadAbajo, Math.sqrt(2 * 9.8 * 10 * 0.8), 1e-9);
  near(sim.termicaAbajo, 0.2 * 5880, 1e-9);
  for (const fraccion of [0.05, 0.5, 0.95, 1]) {
    const e = sim.energias(fraccion * sim.largo);
    near(e.potencial + e.cinetica + e.termica, sim.energiaInicial, 1e-6);
  }
});

test('loma: la animación tarda lo mismo que la dinámica sobre la pendiente', () => {
  const sim = loma({ altura: 8, masa: 60 });
  const tabla = tiemposLoma(sim);
  const fin = tabla.at(-1).t;
  // Integración directa de la aceleración tangencial g·sen φ.
  let x = 0, v = 0, t = 0;
  const dt = 1e-4;
  while (x < sim.largo) {
    const pend = -sim.pendiente(x);
    v += ((9.8 * pend) / Math.hypot(1, pend)) * dt;
    x += (v / Math.hypot(1, pend)) * dt;
    t += dt;
  }
  near(fin, t, 0.02);
  near(v, sim.velocidadAbajo, 0.02);
  assert.equal(xEnTiempo(tabla, 0), 0);
  near(xEnTiempo(tabla, fin), sim.largo, 1e-9);
});

test('Pascal: F₁/A₁ = F₂/A₂ y A₁·x₁ = A₂·x₂', () => {
  const g = gato({ masa: 1000, areaChica: 5, areaGrande: 250, altura: 0.05 });
  near(g.fuerzaSalida, 9800, 1e-9);
  near(g.fuerzaEntrada, 196, 1e-9);
  near(g.fuerzaEntrada / g.areaChica, g.fuerzaSalida / g.areaGrande, 1e-9);
  near(g.carreraEntrada, 2.5, 1e-9);
  near(g.areaChica * g.carreraEntrada, g.areaGrande * g.altura, 1e-9);
  near(g.presion, 392000, 1e-6);
  near(g.fuerzaEntrada * g.carreraEntrada, g.fuerzaSalida * g.altura, 1e-9, 'el trabajo no se multiplica:');
  assert.equal(g.bombeadas, 25);
  assert.deepEqual(gatoReading(g), { fuerzaEntrada: 196, fuerzaSalida: 9800, carreraEntrada: 2.5 });
});
