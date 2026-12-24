# Trabajo en paralelo: tu parte y la nuestra

Esta guía es para quien se suma ahora. La base común es **`main`**: desde el 24 de diciembre de 2026 tiene toda la versión nueva.
Estar en `main` no la publica: la web que ve la gente sigue como estaba.

## 1. Arrancar

Necesitás Git y Node 24.

```
git clone https://github.com/Nahum890/hapore.git
cd hapore
git switch -c pyfis/movimiento
npm ci
npm run dev
```

Abrí la dirección que muestra la terminal y agregale `/demo`. Podés entrar sin cuenta, como estudiante o como docente. No hace falta ninguna clave: sin clave, el tutor contesta con su propio motor.

Si ya habías empezado desde `pyfis/solo-fisica`, seguí igual: `main` la incluye. Traé lo último con `git pull origin main`.

## 2. Quién toca qué

| Vos | Nosotros (Jean y su asistente) |
|---|---|
| `src/ui/` (menos `tema.js` y `AppContext.jsx`) | `src/ai/`, `src/server/`, `api/` (el bot) |
| `src/student/`: solo aspecto y movimiento de los `.jsx`, y `estudiante.css` | `src/tutor/`, `src/components/Chat*` (el chat) |
| `src/entry/`, `src/landing/` | `src/cloud/`, `src/auth/`, `supabase/` (cuentas y nube) |
| `src/sims/sims.css`, `src/sims/SimKit.jsx` | `src/teacher/` (lado docente) |
| `src/components/Flashcard.jsx` | `src/i18n/` (textos), `tests/`, `README.md` |

- Si necesitás tocar algo de la otra columna, avisá antes. Así no nos pisamos.
- El chat no se toca, ni sus colores ni sus burbujas: lo pide `docs/ESTETICA_PYFIS_IA.txt`.
- No cambies cuentas, fórmulas ni textos. No agregues librerías: alcanza con CSS y la Web Animations API.
- Nunca subas un `.env` ni claves. El repositorio es público.
- No trabajes sobre `main` ni publiques en Vercel.

## 3. Tarea principal: las animaciones

Las pantallas nuevas casi no tienen movimiento. `src/ui/pyfis.css` tiene una sola regla, y `estudiante.css`, `entry.css` y `Landing.css` no tienen ninguna. Las animaciones de `src/index.css` son de la app vieja: no las reutilices sin mirarlas.

**Reglas para todas**

- El movimiento explica algo: qué cambió, dónde estoy, qué sigue. Si solo adorna, no va.
- Tiene que verse tranquilo. Sin confeti, rachas, puntos, personajes, temblores, rojo ni sonidos. No tiene que parecerse a Duolingo.
- De 120 a 300 ms (el colectivo, hasta 600). Nada se repite en bucle ni hace esperar para tocar un botón.
- Animá solo `transform` y `opacity`, para que ande bien en teléfonos baratos.
- Con `prefers-reduced-motion: reduce`, el cambio se ve igual pero sin movimiento.
- Usá los colores `--pf-*` y probá en claro y en oscuro.

**Lista, en este orden. Un pedido de cambios (PR) por punto.**

1. **Base.** Creá `src/ui/movimiento.css` con las duraciones (`--pf-mov-rapido: 120ms`, `--pf-mov-normal: 220ms`, `--pf-mov-lento: 400ms`), una curva y la regla de movimiento reducido. Importalo junto a `pyfis.css`.
2. **Botones, tarjetas y avisos** (`src/ui/kit.jsx`, `pyfis.css`, `Shell.jsx`). Respuesta corta al tocar. Menús y avisos que entran y salen sin saltar. El foco del teclado se sigue viendo.
3. **Respuesta en Practicá y Comprobá** (`Practica.jsx`, `Comprueba.jsx`). Si acierta, aparece el verde suave y se dibuja el tilde. Si no acierta, se despliega la pista con calma: el error es una pista, no un castigo.
4. **Paso entre momentos** (`Contenido.jsx`, `Tramo.jsx`). De Explorá a Entendé, Practicá y Comprobá, el contenido nuevo entra con suavidad. El título no se mueve y la página no salta.
5. **Mi camino** (`Camino.jsx`, `src/ui/LineMap.jsx`, `src/ui/Colectivo.jsx`). Al terminar un contenido y volver, el colectivo avanza una vez de una parada a la siguiente. La próxima vez que entra, ya está en su lugar.
6. **Momento terminado** (`MomentoHecho.jsx`). Aparece la marca de hecho y después el botón para seguir.
7. **Tarjetas de la Mochila** (`Mochila.jsx`, `Flashcard.jsx`). Giro claro de pregunta a respuesta, también con teclado.
8. **Portada y bienvenida** (`src/landing/`, `src/entry/`). Las secciones aparecen una sola vez al bajar. El botón principal está visible y quieto desde el principio.
9. **Marco de los simuladores** (`sims.css`, `SimKit.jsx`). Suavizá la aparición de resultados. No toques `src/sims/physics/`: ahí están las cuentas.

**Un punto está listo cuando** se ve bien a 360 px de ancho y en computadora, en claro y en oscuro, en español y en jopara, con movimiento reducido y usando solo el teclado.

## 4. Segunda tarea: probar en aparatos reales

En esta computadora no podemos comprobar nada de esto. Anotá cada falla en `docs/guias/REVISION_PANTALLAS.md` con pantalla, teléfono, qué hiciste, qué esperabas y qué pasó, más una captura sin datos personales.

- Un Android barato: ¿los simuladores van fluidos?, ¿algo queda cortado?
- Sin internet: corré `npm run build` y `npm run preview`. Conectá el teléfono por USB y, desde `chrome://inspect` en la computadora, reenviá el puerto que muestra la terminal. Abrí `localhost` con ese puerto en el teléfono, recorré la app, cortá la conexión y volvé a entrar.
- TalkBack: hacé un contenido entero sin mirar la pantalla.
- Una hoja impresa en papel desde el lado docente, y una clase vista en un proyector.
- El botón «Compartir» en un teléfono.

Lo que sea de aspecto y esté en tu columna, corregilo. Lo demás, solo anotalo.

## 5. Lo que seguimos haciendo nosotros

Ya está hecho y probado: el bot, el chat y el lado docente en claro y en oscuro, y las cuentas, clases y progreso en dos dispositivos con la nube de prueba. Queda:

- Problemas que el bot todavía no sabe resolver (en esos casos lo dice y no da un número).
- Probar la lectura de fotos con la IA real.
- Probar con el proyecto de Supabase definitivo.
- Un APK nuevo: el que se descarga es la versión anterior ([`apk/README.md`](../../apk/README.md)).

## 6. Entregar

Antes de cada entrega, los tres tienen que terminar sin errores:

```
npm run lint
npm test
npm run build
```

Traé lo nuevo con `git pull origin main`. Subí tu rama con `git push -u origin pyfis/movimiento` y abrí el PR hacia `main`. GitHub corre los tres controles solo; no lo unas si alguno falla. Contá qué cambió y agregá una captura o un video corto del antes y el después.

Si usás un asistente de IA, pasale esta guía completa y pedile un solo punto de la lista por vez.
