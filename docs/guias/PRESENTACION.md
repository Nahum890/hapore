# PyFis — Guía para la presentación (4 teléfonos Android con datos móviles)

## 1. Cómo está armado el proyecto (análisis real)

| Pieza | Qué es | Dónde corre |
| --- | --- | --- |
| App | PWA React + Vite (archivos estáticos + service worker) | Cualquier hosting estático con HTTPS |
| `/api/chat` | Función Node que contesta con el motor y, si hace falta, llama a la IA con `NVIDIA_API_KEY` o `GEMINI_API_KEY` (`api/chat.js` → `src/server/apiChatHandler.js`) | Función serverless (formato Vercel) |
| Datos compartidos | Supabase: clases, alumnos, resultados, contactos y chat (`supabase/schema.sql`) | Nube de Supabase |
| Datos locales | Copia de la cuenta, progreso propio y contenidos para usar sin internet | Cada teléfono |

No hay otro backend propio, ni Python, ni base de datos local. Todo lo que tiene que
compartirse entre teléfonos pasa por Supabase:

- **Clase:** la crea el docente con `create_class`, el alumno la baja con `join_class` y se guarda para usarla offline.
- **Resultados:** el alumno los sube a `class_members` (intentos y aciertos por tema, tarjetas dominadas y tipo de error que se repite). Los puntos, el nivel y la confianza no se envían. Si no hay señal, quedan pendientes y se reintenta solo.
- **Perfil y contactos:** se sincronizan con `sync_my_profile` y se leen con `class_directory`.
- **Chat, clases y actividades enviadas:** van en la tabla `messages`.
- **Ejercicios y tarjetas propias del docente:** viajan dentro del contenido de la clase.

La cuenta (usuario y contraseña) se crea en la nube y sirve en cualquier teléfono.
El progreso se guarda en cada uno: en un teléfono nuevo hay que volver a poner el
código de la clase, y desde ahí suma para el docente.

## 2. Opción recomendada para que el servidor esté siempre disponible

**Vercel (app + `/api/chat`) + Supabase (datos).** Las dos tienen plan gratuito, HTTPS y funcionan 24/7 sin tu computadora.

Por qué encaja con esta arquitectura:

- **Sin cambios de código:** `api/chat.js` ya está escrito como función de Vercel y `vercel.json` ya está en el repo.
- **Mismo origen para la app y el tutor:** los teléfonos abren una sola URL `https://…vercel.app`, y la app y `/api/chat` viven ahí. No hay CORS ni IP locales, y funciona con datos móviles desde cualquier lugar.
- **Supabase ya está integrado:** el cliente, el esquema, RLS, la sincronización offline y el chat ya existen. No hace falta crear otro backend.

Descartadas:

| Opción | Por qué no |
| --- | --- |
| Servidor local + ngrok, Cloudflare Tunnel o Tailscale | Depende de que tu PC esté prendida y conectada durante toda la demo. Además, ngrok gratis cambia la URL al reiniciar, y Tailscale obliga a instalar la app en cada teléfono. |
| Render (plan gratis) | Duerme la función tras 15 minutos: el primer mensaje del tutor tarda de 30 a 50 s. |
| Railway o un VPS | Funcionan, pero cuestan dinero o requieren configurar un servidor que el proyecto no necesita. |

### Paso a paso (una sola vez, ~20 minutos)

1. **Supabase**
   1. En supabase.com, creá un proyecto.
   2. En *Authentication → Sign In / Providers*, activá **Email** y **Allow anonymous sign-ins**, desactivá **Confirm email** y poné la contraseña mínima en **8**.
   3. En *SQL Editor*, pegá y ejecutá todo `supabase/schema.sql`. Si ya lo habías corrido antes, volvé a correrlo: agrega las columnas nuevas del panel docente (`topic_stats`, `solved`).
   4. En *SQL Editor*, ejecutá también, en este orden, `supabase/migrations/20260926_tutor_daily_quota.sql` y `supabase/migrations/20261026_tutor_quota_fix.sql`. Son el límite diario de la ayuda en línea; sin ellas, la app contesta solo con su motor y sus fichas.
   5. En *Project Settings → API*, copiá la **Project URL** y la clave **anon public**. Nunca uses la `service_role`.
2. **Vercel**
   1. En vercel.com, elegí *Add New → Project* e importá el repositorio de GitHub.
   2. Framework: Vite (se detecta solo). El build es `npm run build` y la salida `dist`; ya está en `vercel.json`.
   3. En *Settings → Environment Variables*, cargá:
      - `NVIDIA_API_KEY` o `GEMINI_API_KEY` (o las dos)
      - `NVIDIA_MODEL` y `GEMINI_MODEL` (opcionales)
      - `VITE_SUPABASE_URL`
      - `VITE_SUPABASE_ANON_KEY`
   4. Hacé *Deploy* y anotá la URL, por ejemplo `https://pyfis-ia.vercel.app`.
   5. Si cambiás variables `VITE_*`, volvé a desplegar: van dentro del build.
3. **Prueba rápida:** abrí esa URL en dos teléfonos distintos con datos móviles.
   1. En uno, creá una cuenta de maestro y una clase. Anotá el código de 6 letras.
   2. En el otro, creá una cuenta de alumno, entrá a *Mi clase*, escribí el código y tocá *Unirme a la clase*.
   3. Resolvé un ejercicio con el alumno. En el maestro, andá a *Mi grupo → Actualizar*: el tema practicado suma uno en «Cómo va el grupo».

## 3. La app como APK

El proyecto ya trae un APK hecho con **Capacitor**: lleva la app adentro y abre sin internet desde la primera vez. Cómo rehacerlo: [`apk/README.md`](../../apk/README.md). En Vercel, `CORS_ORIGINS` tiene que incluir `https://localhost` para que el APK pueda usar la ayuda en línea.

La alternativa es una **TWA** hecha con PWABuilder: abre la dirección pública a pantalla completa.

| Capacitor (el que usamos) | TWA |
| --- | --- |
| Abre sin internet desde la primera vez. | La primera vez necesita internet. |
| Hay que rehacer el archivo con cada cambio de la app. | Se actualiza sola con cada publicación en Vercel. |
| Necesita `VITE_API_BASE_URL` (ya está en `.env.capacitor`) y `CORS_ORIGINS`. | La app y `/api/chat` quedan en la misma dirección. |

### Con PWABuilder (sin instalar nada)

1. En pwabuilder.com, pegá la URL de Vercel. Debe marcar el manifest y el service worker en verde.
2. Elegí *Package for stores → Android → Generate package*. Package ID sugerido: `com.pyfis.ia`.
3. Descargá el zip. Trae el `.apk`, el `.aab` y un `assetlinks.json`.
4. Copiá `assetlinks.json` a `public/.well-known/assetlinks.json`, hacé commit y volvé a desplegar en Vercel. Así el APK se abre sin barra de direcciones.
5. Instalá el `.apk` en los 4 teléfonos. En cada uno, permití "instalar apps de orígenes desconocidos".

### Qué ya está revisado para APK

- **Manifest:** `id`, `start_url` y `scope` son relativos. Hay iconos 192/512 normales y *maskable*, y `display: standalone`.
- **Service worker:**
  - reemplaza la versión vieja apenas hay una nueva (`skipWaiting`, `clientsClaim`, `cleanupOutdatedCaches`);
  - nunca responde `/api/...` con el HTML cacheado;
  - `sw.js` se sirve sin caché desde Vercel.
- **Sin URLs locales:** no hay `localhost`, `127.0.0.1` ni `192.168.x.x` en el código de la app. Supabase se configura por variable de entorno.
- **Pantalla blanca imposible:** si algo falla, aparece un mensaje con botón de recarga (`AppErrorBoundary`).
- **Permisos:**
  - la cámara se pide solo al adjuntar una foto al chat;
  - el micrófono, solo al tocar el botón de voz;
  - no hay permisos obligatorios.

## 4. Correr todo localmente (sin publicar)

```bat
start.bat
```

`start.bat` sin opciones equivale a `npm run start:all`: compila, sirve la versión de producción y muestra las direcciones. Otros modos:

| Comando | Qué hace |
| --- | --- |
| `start.bat dev` | Servidor de desarrollo |
| `start.bat mock` | Servidor de desarrollo + Supabase simulado. Sirve para probar clases, chat y panel docente sin cuenta; los datos se borran al cerrar. |

El script:

- verifica Node e instala dependencias si faltan;
- avisa si no hay `.env`, una clave de IA o Supabase configurado;
- no abre un segundo servidor si el puerto ya está en uso;
- muestra la dirección local y la de la red Wi-Fi.

> Una IP local (`192.168.x.x`) solo sirve si todos están en la misma red. Para la demo con datos móviles usá **la URL de Vercel**.

## 5. Checklist del día de la presentación

- [ ] La URL de Vercel abre en los 4 teléfonos con datos móviles, no Wi-Fi.
- [ ] Hay una clase creada desde el teléfono del docente, con su código anotado.
- [ ] Los 3 alumnos tocaron *Unirme a la clase* antes de empezar.
- [ ] En el primer uso de cada teléfono, entrar con una cuenta y tocar **Permitir la ayuda en línea** en el aviso de privacidad. Si no, PyFis contesta con su motor y sus fichas, que también funcionan.
- [ ] Probar sacando la conexión a un alumno: sigue resolviendo, y al volver la señal el docente ve el avance (*Mi grupo → Actualizar*).
- [ ] Si la ayuda en línea tarda más de 20 s o falla, contesta la app sola. No es un error visible.
- [ ] Si un teléfono muestra una versión vieja, cerrar y abrir la app una vez: el service worker nuevo se activa solo.

## 6. Límites conocidos (para no llevarse sorpresas)

- El progreso queda en cada teléfono. Si alguien borra los datos de la app, entra con su misma cuenta, pero tiene que volver a poner el código de la clase.
- Una cuenta creada sin internet vive solo en ese teléfono hasta que se entra con conexión.
- El chat consulta mensajes nuevos cada 4 segundos. No es instantáneo, pero alcanza para una clase.
- El panel docente por tema necesita la última versión de `schema.sql`. Con un esquema viejo, falta el detalle por tema.
