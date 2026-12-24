# PyFis

App web para aprender y enseñar la Física de 3.er curso de la Media en Paraguay, en castellano y en jopara. Se usa en el celular, sin cuenta si hace falta, y sigue andando sin internet después de abrirla una vez.

Hecha por **Kyre'y Devs**: Jean Vera, Mathias Pereira, Nahum Velázquez, Máximo Miranda y Jazmín Espinoza. [Instagram](https://www.instagram.com/kyrey.devs) · [YouTube](https://youtube.com/@kyrey_devs). Forma parte del proyecto GuaranIA.

## Contenido

Trece contenidos en seis estaciones, como paradas de colectivo (`src/curriculum/route.js`):

1. **Cinemática:** MRU, MRUV, movimiento vertical, movimiento parabólico y movimiento circular.
2. **Movimiento parabólico:** problemas de tiro parabólico.
3. **Leyes de Newton:** masas acopladas y plano inclinado.
4. **Estática y equilibrio:** fuerzas paralelas y momento de una fuerza.
5. **Trabajo, energía y potencia:** trabajo motor y resistente, potencia mecánica y energía mecánica.
6. **Hidrostática:** principio de Pascal.

Cada contenido empieza con una pregunta de la vida diaria y tiene cuatro momentos que se pueden abrir en cualquier orden: **Explorá** (simulador), **Entendé** (idea, fórmula y ejemplo), **Practicá** (ejercicios con pista y resolución) y **Comprobá** (tres preguntas sin nota).

El catálogo guarda además los otros temas de Física del programa del MEC, con su fuente. No están en el recorrido, pero el tutor los conoce. Trazabilidad: [`docs/curriculo/IMPLEMENTACION_MEC.md`](docs/curriculo/IMPLEMENTACION_MEC.md).

## Qué se puede hacer

**Estudiantes.** *Mi camino* (el recorrido), *Mochila* (buscar, tarjetas de repaso y glosario), *Mi clase* (unirse con el código del docente, sus temas, avisos y mensajes) y *Ayuda* (el tutor).

**Docentes.** *Hoy* (qué dar y cómo: con proyector, sin internet o para casa), *Proyectar* (pregunta, simulador, respuesta y reto en pantalla grande), *Biblioteca* (los 13 contenidos con hoja para imprimir), *Mi grupo* (qué tema cuesta, sin nombres ni notas) y *Crear* (ejercicios, tarjetas, diapositivas, reuniones y desafíos).

## Decisiones de diseño

- Equivocarse no resta: el error se explica y se puede probar de nuevo las veces que haga falta. No hay notas, rachas ni tabla de posiciones.
- Una acción principal por pantalla; primero se juega y después aparece la fórmula.
- Texto de lectura de 16 px o más, botones de 44 px o más y contraste AA, desde 360 px de ancho.
- Modo claro y oscuro. Si la persona no elige, sigue a su aparato (`public/tema.js` y `src/ui/tema.js`). Lo impreso sale siempre claro.
- Los colores, la tipografía y las piezas comunes están en `src/ui/` (`pyfis.css` y `kit.jsx`).

## Tutor e IA

Cada parte tiene su trabajo, y la IA nunca escribe lo que ve el estudiante:

```text
Motor de Física   -> resuelve los problemas y comprueba cada resultado
Fichas revisadas  -> contestan las preguntas de concepto
IA (/api/chat)    -> lee: elige una ficha, copia una foto o reescribe un problema
```

El motor y las fichas están dentro de la app: funcionan sin internet y sin clave. El orden completo está en [Quién contesta en el chat](#quién-contesta-en-el-chat).

La ayuda en línea:

- se usa solo si la persona la activa y entró con su cuenta, y nunca con los mensajes serios;
- recibe la pregunta, hasta 4 mensajes anteriores y la foto, si hay una;
- tiene 20 segundos; si tarda o falla, contesta la app sola y la etiqueta del mensaje dice por qué;
- tiene un límite de 15 consultas por día, que se descuentan solo cuando se usa la IA;
- usa una clave que se queda en el servidor y nunca llega al navegador.

`/api/chat` necesita un alojamiento con funciones de servidor. Sin eso, la app contesta con el motor y las fichas.

### Qué más hace el tutor

- **Pistas:** en la práctica de tiro parabólico hay cuatro niveles. Los dos primeros preguntan (qué datos hay, qué fórmula usarías) y recién después aparecen la fórmula y el paso trabajado. En los demás contenidos, cada ejercicio tiene una pista y su resolución.
- **Errores típicos:** los reconoce rehaciendo la cuenta (`pedagogy/diagnoseAttempt.js`), no con un modelo de lenguaje.
- **Dónde dar una mano (docente):** *Mi grupo* junta la práctica de la clase por tema y, desde tres estudiantes, dice qué conviene reforzar. No muestra respuestas ni errores de cada persona.

## Uso sin conexión

Después de la primera carga, el service worker guarda la interfaz, los contenidos y los recursos estáticos. El tutor por reglas, las simulaciones, los ejercicios, las flashcards, el PDF y el progreso local siguen disponibles sin Internet.

Con Supabase configurado, la **cuenta** (usuario y clave) se crea en la nube y sirve para entrar desde cualquier teléfono o computadora; además queda una copia local para poder entrar sin internet. El **progreso** se guarda en el navegador de cada dispositivo. Sin Supabase, o si la cuenta se crea sin conexión, la cuenta vive solo en ese dispositivo y se sube a la nube la próxima vez que se inicia sesión con internet.

## Voz y fotos

Se puede dictar la pregunta y escuchar la respuesta con las funciones de voz del navegador, sin costo. El dictado queda escrito para revisarlo antes de enviarlo. Ningún navegador reconoce guaraní: se usa el español de Paraguay y una pregunta en jopara puede salir mal (la app lo avisa).

Para leer la foto de un ejercicio hacen falta internet, una cuenta y la ayuda en línea activada. La imagen se achica en el teléfono y va al servicio de IA (NVIDIA o Google) solo para copiar el enunciado. PyFis muestra lo que leyó, pregunta antes de resolver si algo no se ve claro, y la cuenta la hace el motor. PyFis no guarda la imagen; el texto queda en el historial de ese aparato.

## Clases compartidas entre dispositivos (opcional)

Si se configura Supabase (ver [`supabase/README.md`](supabase/README.md)), el docente crea una clase con un código, elige qué tarjetas y ejercicios compartir y ve el avance sincronizado de sus alumnos. El alumno descarga la clase una vez con internet, la resuelve sin conexión y su avance se sube cuando vuelve la conexión. Sin Supabase, el código comparte solo una selección de situaciones y cantidades: no crea una clase identificada ni sincroniza progreso. Para entender la diferencia entre Vite, Supabase y el servidor simulado, consulta [docs/guias/SERVIDOR_Y_COMUNICACION.md](docs/guias/SERVIDOR_Y_COMUNICACION.md).

## Instalación y ejecución

**Para una presentación o demo:** doble clic en `start.bat` (o `npm run start:all`). Para publicar la app, convertirla en APK y usarla en varios teléfonos con datos móviles, seguí [docs/guias/PRESENTACION.md](docs/guias/PRESENTACION.md). Para generar el APK, ver [apk/README.md](apk/README.md).

```bash
npm install
npm run dev
```

Para usar la ayuda en línea, copiar `.env.example` a `.env` y poner una clave de NVIDIA, de Gemini o las dos (NVIDIA va primero):

```text
NVIDIA_API_KEY=...
GEMINI_API_KEY=...
```

`npm run probar-ia` dice qué modelos contestan y muestra algunas respuestas, sin mostrar la clave. Sin claves, la app funciona con el tutor local.

### Quién contesta en el chat

1. **Primero la persona.** Si el mensaje cuenta algo serio (violencia, ganas de hacerse daño), contesta una ficha de cuidado con a quién acudir. Va antes que todo y nunca sale del aparato.
2. **El motor** (`src/ai/motor/`) resuelve los problemas con datos y comprueba cada resultado por otro camino antes de mostrarlo. Si falta un dato, lo pide; si no entiende una palabra o una parte del enunciado, dice cuál; si el problema no tiene sentido, dice por qué. En esos casos no da ningún número.
3. **Las fichas revisadas** (`conceptos.js` y `fichas-vida.js`, 282) contestan las preguntas de concepto.
4. **La IA** solo entra si lo anterior no alcanza, y solo lee: elige qué ficha sirve y la relee entera antes de aprobarla, copia el enunciado de una foto o reescribe un problema para que lo resuelva el motor. Un problema reescrito no se resuelve hasta que el estudiante confirma que es ese. No escribe nada que vea el estudiante.

Dentro de `src/ai/motor/`: `leer.js` saca datos y preguntas del texto, `guarani.js` traduce el guaraní y el jopara, `senales.js` marca lo que cambia el problema («un segundo antes de llegar», «solo de ida»), `index.js` elige la forma de resolver y revisa el cuaderno, y `conversar.js` y `completar.js` siguen la conversación. Las formas de resolver están en `cinematica.js`, `proyectil.js`, `etapas.js`, `dinamica.js`, `equilibrio.js`, `energia.js`, `curvas.js`, `fluidos.js`, `otros.js`, `mas.js`, `clasicos.js` y `cotidianos.js`.

Reglas que no se aflojan: un número que el motor no usó frena la respuesta; una señal que ninguna forma de resolver sabe usar, también; y una pregunta nueva no se contesta con el problema anterior. El mismo motor revisa el enunciado que escribe un docente antes de guardar el ejercicio (`src/teacher/revisarEnunciado.js`).

El motor se carga recién al abrir el chat. En un iPhone con iOS anterior a 16.4 falta solo el chat, y la app lo dice; lo demás funciona.

Pruebas del bot: `motor-problemas` (477 problemas), `motor-ataque` (760 escritos para hacerlo fallar), `motor-reserva` (180 que no se habían usado para armarlo), `motor-cotidianos`, `motor-persecuciones`, `motor-otras-palabras`, `motor-guarani`, `motor-seguido` (cada pregunta, después de un problema) y `tutor-verificado` (una IA de mentira que se equivoca a propósito).

Para agregar una ficha: sumala en `src/ai/motor/conceptos.js` o en `fichas-vida.js`, en los dos idiomas, y corré `npm test`. Las pruebas leen todas las fichas con `tests/filtro/`, que rehace las cuentas, compara las fórmulas y frena las ideas equivocadas más comunes.

## Verificación

```bash
npm ci            # instala exactamente lo de package-lock.json (correlo después de cada git pull)
npm run lint      # variables no definidas y reglas de hooks
npm test
npm run build
npm run preview
```

GitHub Actions corre `lint`, `test` y `build` en cada push a `main` y en cada pull request (`.github/workflows/ci.yml`).

La suite cubre el bot (ver arriba), cuentas y roles, motor físico, contenido, códigos de clase, simulaciones, progresión, servidor, base de datos y el currículo del MEC (datos, generadores de ejercicios y tutor de temas).

## Estructura de carpetas

```text
├── src/              Código de la app (ver detalle abajo)
├── public/           Archivos que se publican tal cual (íconos, tema.js, APK descargable)
├── tests/            Pruebas automáticas (npm test)
├── api/              Función de Vercel /api/chat (la IA que lee, NVIDIA o Gemini)
├── supabase/         Base de datos: esquema, migraciones y servidor simulado
├── android/          Proyecto Android de Capacitor (APK sin internet)
├── apk/              Guía del APK + llave de firma (la llave NO se sube)
├── scripts/          Inicio para demos, íconos y tipografías
└── docs/             Guías, historial, currículo y presentación
```

```text
src/
├── entry/       Bienvenida, primer viaje, entrar y páginas de información
├── student/     Camino, los cuatro momentos, Mochila, Mi clase y Perfil
├── teacher/     Hoy, Proyectar, Biblioteca, Mi grupo, Crear y Mensajes
├── landing/     Portada
├── ui/          Marco de la app, colores, tipografía, dibujos y piezas comunes
├── sims/        Simuladores (physics/: las cuentas, sin interfaz)
├── curriculum/  Recorrido, casos, retos, temas del MEC y ejercicios
├── ai/          Motor del bot (motor/), fichas y ayuda en línea
├── tutor/       Chat del tutor
├── server/      Lógica de /api/chat compartida con Vite
├── auth/        Cuentas, sesiones y uso sin cuenta
├── cloud/       Conexión con Supabase (clases, mensajes, contenido docente)
├── pedagogy/    Progreso, diagnóstico y banderas
├── i18n/        Textos en jopara y castellano
├── legacy/      Práctica de tiro parabólico, tarjetas, glosario y mensajes
└── components, data, games, hooks, pdf, physics, simulator, utils
```

## Pendientes

- Revisión de todos los textos en jopara por una persona competente.
- Revisión del contenido por docentes de Física.
- Pruebas de instalación y modo avión en teléfonos de gama baja.
- Volver a generar el APK: el que se descarga todavía es la versión anterior.

La evaluación detallada de preparación y fusión se encuentra en [`docs/historial/EVALUACION_FUSION.md`](docs/historial/EVALUACION_FUSION.md).
