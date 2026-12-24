# Configurar Supabase para PyFis — paso a paso

Tiempo: unos 15 minutos. Costo: gratis (plan Free).
Al terminar, los teléfonos comparten clases, alumnos, resultados, contactos y chat.

---

## Paso 1 — Crear la cuenta y el proyecto

1. Entrá a <https://supabase.com> y tocá **Start your project**.
2. Iniciá sesión con GitHub o con correo.
3. Si te pide crear una organización, poné cualquier nombre (por ejemplo `PyFis`). Plan: **Free**.
4. Tocá **New project** y completá:

   | Campo | Qué poner |
   | --- | --- |
   | Project name | `pyfis-ia` |
   | Database Password | Tocá **Generate a password** y **guardala** (no la necesita la app, pero no se recupera fácil). |
   | Region | **South America (São Paulo)**: es la más cercana a Paraguay y responde más rápido. |
   | Enable Data API | **Dejalo activado**: la app lo usa. |
   | Automatic RLS / seguridad | Si aparece, dejalo activado. |

5. Tocá **Create new project** y esperá 1–2 minutos hasta que diga que está listo.

---

## Paso 2 — Activar las cuentas

Las cuentas usan usuario y contraseña. Por dentro, la app arma un correo que no existe (`usuario@cuentas.pyfis.invalid`): por eso Supabase no tiene que pedir que se confirme.

1. En el menú izquierdo, entrá a **Authentication** (ícono de personas).
2. Entrá a **Sign In / Providers**. En algunas versiones está en **Configuration → Sign In / Providers**.
3. En la sección **User Signups**, activá **Allow anonymous sign-ins** y dejá activado **Allow new users to sign up**.
4. En **Email**, dejá activado el proveedor, **desactivá Confirm email** y poné la longitud mínima de la contraseña en **8**.
5. Tocá **Save changes**.
6. En **Rate Limits**, subí el límite de registros e ingresos (por ejemplo, 150 cada 5 minutos): un aula entera sale a internet con la misma dirección.
7. No actives CAPTCHA (en **Attack Protection**): la app no lo soporta y el registro fallaría.

> Si el inicio anónimo queda apagado, al unirse a una clase o crearla aparece un error como *Anonymous sign-ins are disabled*. Si **Confirm email** queda activado, las cuentas se crean pero no dejan entrar.

---

## Paso 3 — Crear las tablas (schema.sql)

1. En el menú izquierdo, entrá a **SQL Editor**.
2. Tocá **+ New query**.
3. En tu computadora, abrí el archivo `supabase/schema.sql` del proyecto con el Bloc de notas o VS Code.
4. Seleccioná **todo** el contenido (Ctrl+A), copialo y pegalo en el editor de Supabase.
5. Tocá **Run** (abajo a la derecha, o Ctrl+Enter).
6. Tiene que decir **Success. No rows returned**.
   - Si aparece un aviso de *"destructive operation"*, es por los `drop policy if exists` y `drop function if exists` que reemplazan versiones viejas. Tocá **Run this query** para confirmar. No borra datos.
7. Para verificar, entrá a **Table Editor**. Tienen que aparecer estas tablas:
   - `classes`
   - `class_members`
   - `messages`

> Este archivo se puede volver a ejecutar cuando se actualice el proyecto: agrega columnas nuevas sin borrar datos.

---

## Paso 4 — Crear el límite diario de la ayuda en línea (dos migraciones)

Solo hace falta si vas a usar la ayuda en línea (NVIDIA o Gemini). Si falta, la app contesta con su motor y sus fichas.

1. En **SQL Editor**, tocá **+ New query**.
2. Abrí `supabase/migrations/20260926_tutor_daily_quota.sql`, copiá todo y pegalo.
3. Tocá **Run** y confirmá que diga **Success**.
4. Hacé lo mismo con `supabase/migrations/20261026_tutor_quota_fix.sql`. Las dos hacen falta, en este orden.
5. En **Table Editor** tiene que aparecer `tutor_daily_usage`.

---

## Paso 5 — Copiar la URL y la clave pública

1. Abajo en el menú izquierdo, entrá a **Project Settings** (ícono de engranaje).
   - También podés tocar el botón **Connect** arriba: muestra la URL y las claves.
2. **Project URL:** está en **Data API** (en versiones anteriores, en **API**). Tiene la forma `https://abcdefghijklmnop.supabase.co`. Copiala.
3. **Clave pública:** está en **API Keys**. Sirve cualquiera de estas dos:
   - la pestaña **Legacy API keys** → clave **anon / public** (empieza con `eyJ…`);
   - la clave **Publishable** (empieza con `sb_publishable_…`).
4. **Nunca uses** la clave **service_role** ni la **Secret** (`sb_secret_…`): dan acceso total a la base y quedarían expuestas en la app.

---

## Paso 6 — Poner las claves en la app (computadora)

1. En la carpeta del proyecto (`Guarania`), copiá `.env.example` y renombrá la copia a **`.env`**. Si Windows oculta la extensión, activá *Ver → Extensiones de nombre de archivo*.
2. Abrí `.env` y completá con tus valores:

   ```text
   NVIDIA_API_KEY=tu_clave_de_nvidia
   GEMINI_API_KEY=tu_clave_de_gemini

   VITE_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...   (la clave del paso 5)
   ```

   - Sin espacios alrededor del `=` y sin comillas.
   - La URL va sin barra `/` al final.
3. Guardá el archivo.
4. Iniciá la app con doble clic en **`start.bat`**. Si ya estaba abierta, cerrala con Ctrl+C y volvé a abrirla: las variables se leen solo al arrancar.
5. Con una cuenta de docente, **Mi grupo** tiene que ofrecer **Crear mi grupo** y ya no decir que falta la nube.

> `.env` está en `.gitignore`: no se sube a GitHub. No lo compartas.

---

## Paso 7 — Poner las claves en Vercel (para los teléfonos)

Los teléfonos usan la versión publicada, así que las mismas variables tienen que estar en Vercel.

1. Entrá a tu proyecto en <https://vercel.com> y andá a **Settings → Environment Variables**.
2. Agregá una por una, marcando **Production**, **Preview** y **Development**:

   | Key | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | la Project URL |
   | `VITE_SUPABASE_ANON_KEY` | la clave pública |
   | `NVIDIA_API_KEY` | tu clave de NVIDIA (o dejala sin cargar y usá solo Gemini) |
   | `GEMINI_API_KEY` | tu clave de Gemini (respaldo, opcional) |

3. Andá a **Deployments**, abrí el último, tocá **⋯ → Redeploy** y confirmá.
   - Las variables `VITE_*` se meten en la app al compilar: si no volvés a desplegar, los teléfonos siguen sin nube.

---

## Paso 8 — Probar que funciona (5 minutos)

Probá con dos navegadores o dos teléfonos distintos. Dos pestañas del mismo navegador comparten la sesión y no sirven para esta prueba.

1. **Docente (teléfono A):**
   1. Creá una cuenta como **Maestro**.
   2. Andá a **Mi grupo → Crear mi grupo** (o **Nuevo grupo**).
   3. Poné un nombre, elegí situaciones y tarjetas, y tocá **Crear grupo y generar código**.
   4. Anotá el código de 6 caracteres.
2. **Alumno (teléfono B):**
   1. Creá una cuenta como **Alumno**.
   2. Andá a **Mi clase**, escribí el código y tocá **Unirme a la clase**.
   3. Resolvé un ejercicio.
3. **Docente:** en **Mi grupo**, tocá **Actualizar**. El tema practicado tiene que sumar uno en **Cómo va el grupo** y el alumno tiene que aparecer en la lista.
4. **Chat:** en **Mensajes**, mandá un mensaje en el chat grupal desde uno. En unos 4 segundos tiene que aparecer en el otro.
5. **Verificación en Supabase:** en **Table Editor → class_members** tiene que haber una fila para el alumno, con `attempts`, `correct` y `topic_stats`.

---

## Problemas frecuentes

| Qué pasa | Causa | Solución |
| --- | --- | --- |
| "Supabase no está configurado" | Falta `.env`, o la app no se reinició | Revisá el paso 6 y volvé a abrir `start.bat` |
| En los teléfonos no hay nube pero en la PC sí | Faltan las variables en Vercel o no se volvió a desplegar | Paso 7, incluido **Redeploy** |
| *Anonymous sign-ins are disabled* | Paso 2 sin hacer | Activá **Allow anonymous sign-ins** y guardá |
| La cuenta se crea pero no deja entrar (*Email not confirmed*) | **Confirm email** quedó activado | Desactivalo (paso 2) y creá la cuenta de nuevo |
| *Invalid API key* o error 401 | Clave mal copiada, o se usó la `service_role`/`secret` | Copiá de nuevo la clave pública del paso 5, sin espacios |
| *Could not find the function public.create_class* | No se ejecutó `schema.sql` | Paso 3 |
| *column "topic_stats" does not exist* o no aparece el detalle por tema | `schema.sql` viejo | Volvé a ejecutar `schema.sql` completo (paso 3) |
| *infinite recursion detected in policy* | Esquema de una versión anterior | Volvé a ejecutar `schema.sql` completo |
| El tutor online nunca responde; siempre usa el local | Falta la migración del paso 4, falta la clave de la IA, la persona entró sin cuenta, o la ayuda en línea está apagada en su perfil. La etiqueta de cada mensaje dice cuál de esas es | Paso 4, variables, entrar con una cuenta y activar la ayuda en línea en **Perfil** |
| *Request rate limit reached* al crear muchas cuentas de prueba | Límite de registros anónimos por IP (30 por hora) | Esperá una hora, o subí el límite en **Authentication → Rate Limits → anonymous users** |
| "No existe una clase con ese código" | Código mal escrito, o la clase se eliminó | Revisá el código (6 caracteres; nunca lleva I, O, 0 ni 1) |

---

## Qué NO hace falta configurar

- **Storage, Realtime, Edge Functions, correos, Google login:** la app no los usa.
- **Policies (RLS):** ya las crea `schema.sql`.
- **Tablas a mano:** todo sale del SQL.
- **CORS en Supabase:** acepta pedidos desde cualquier origen por defecto.
