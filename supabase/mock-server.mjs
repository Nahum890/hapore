// Supabase simulado en memoria SOLO para probar la app localmente, sin crear
// un proyecto real. Imita las reglas RLS de supabase/schema.sql para clases,
// directorio de contactos y chat. Los datos se pierden al cerrarlo.
// Uso: node supabase/mock-server.mjs   (escucha en el puerto 54321)
// Ver docs/guias/GUIA_CODEX_SERVIDOR.md.
import http from 'node:http';
import { randomUUID } from 'node:crypto';

const tokens = new Map(); // token -> uid
const accounts = new Map(); // correo interno -> { uid, password, meta }
const classes = [];
const members = [];
const messages = [];
const meetings = [];
let nextMessageId = 1;
let nextMeetingId = 1;

const send = (res, status, data) => {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, prefer',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  });
  res.end(data === undefined ? '' : JSON.stringify(data));
};
const userOf = uid => {
  const entry = [...accounts.entries()].find(([, account]) => account.uid === uid);
  return entry ? { id: uid, email: entry[0], is_anonymous: false, user_metadata: entry[1].meta } : { id: uid, is_anonymous: true, user_metadata: {} };
};
const newSession = uid => { const token = randomUUID(); tokens.set(token, uid); return { access_token: token, refresh_token: token, expires_in: 3600, user: userOf(uid) }; };
const params = url => Object.fromEntries([...url.searchParams].map(([k, v]) => [k, v.replace(/^(gte|lte|neq|eq|gt|lt)\./, '')]));
const isTeacher = (classId, uid) => classes.some(c => c.id === classId && c.teacher_id === uid);
const isParticipant = (classId, uid) => isTeacher(classId, uid) || members.some(m => m.class_id === classId && m.student_id === uid);

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204);
  const url = new URL(req.url, 'http://x');
  let raw = ''; for await (const chunk of req) raw += chunk;
  let body;
  try { body = raw ? JSON.parse(raw) : {}; } catch { return send(res, 400, { message: 'JSON inválido' }); }
  const uid = tokens.get((req.headers.authorization ?? '').replace('Bearer ', ''));

  // Cuentas con usuario y contraseña (como Supabase Auth con "Confirm email" desactivado).
  if (url.pathname === '/auth/v1/signup') {
    if (!body.email) return send(res, 200, newSession(randomUUID())); // sesión anónima
    const email = String(body.email).toLowerCase();
    if (accounts.has(email)) return send(res, 422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' });
    if (String(body.password ?? '').length < 8) return send(res, 422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 8 characters.' });
    const id = randomUUID();
    accounts.set(email, { uid: id, password: String(body.password), meta: body.data ?? {} });
    return send(res, 200, newSession(id));
  }
  if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
    const account = accounts.get(String(body.email ?? '').toLowerCase());
    if (!account || account.password !== String(body.password ?? '')) return send(res, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    return send(res, 200, newSession(account.uid));
  }
  if (url.pathname === '/auth/v1/token') { const old = tokens.get(body.refresh_token); return old ? send(res, 200, newSession(old)) : send(res, 400, { error_description: 'refresh inválido' }); }
  if (!uid) return send(res, 401, { message: 'JWT inválido' });
  if (url.pathname === '/auth/v1/logout') { tokens.delete((req.headers.authorization ?? '').replace('Bearer ', '')); return send(res, 204); }
  if (url.pathname === '/auth/v1/user' && req.method === 'PUT') {
    let entry = [...accounts.entries()].find(([, account]) => account.uid === uid);
    if (!entry && body.email) {
      const email = String(body.email).toLowerCase();
      if (accounts.has(email)) return send(res, 422, { error_code: 'email_exists', msg: 'Email already registered' });
      accounts.set(email, { uid, password: '', meta: {} });
      entry = [email, accounts.get(email)];
    }
    if (!entry) return send(res, 422, { msg: 'Una sesión anónima necesita un correo antes de la contraseña.' });
    if (body.password) entry[1].password = String(body.password);
    if (body.data) entry[1].meta = { ...entry[1].meta, ...body.data };
    return send(res, 200, userOf(uid));
  }

  if (url.pathname === '/rest/v1/rpc/create_class') {
    let code;
    do {
      code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
    } while (classes.some(item => item.code === code));
    const row = { id: randomUUID(), code, teacher_id: uid, teacher_name: body.p_teacher_name, teacher_avatar: body.p_teacher_avatar, teacher_phone: body.p_teacher_phone, teacher_email: body.p_teacher_email, title: body.p_title, content: body.p_content, created_at: new Date().toISOString() };
    classes.push(row);
    return send(res, 200, [{ id: row.id, code }]);
  }
  if (url.pathname === '/rest/v1/rpc/join_class') {
    const found = classes.find(item => item.code === String(body.p_code).toUpperCase());
    if (!found) return send(res, 400, { message: 'Código de clase inexistente.' });
    const profile = { display_name: body.p_display_name, avatar: body.p_avatar, phone: body.p_phone, email: body.p_email };
    const existing = members.find(m => m.class_id === found.id && m.student_id === uid);
    if (existing) Object.assign(existing, profile);
    else members.push({ class_id: found.id, student_id: uid, ...profile, xp: 0, level: 1, attempts: 0, correct: 0, confidence: 0, cards_consolidated: 0, last_sync: null, joined_at: new Date().toISOString() });
    const { id, code, title, teacher_id, teacher_name, teacher_avatar, teacher_phone, teacher_email, content } = found;
    return send(res, 200, [{ class_id: id, code, title, teacher_id, teacher_name, teacher_avatar, teacher_phone, teacher_email, content }]);
  }
  if (url.pathname === '/rest/v1/rpc/class_directory') {
    const found = classes.find(c => c.id === body.p_class_id);
    if (!found || !isParticipant(found.id, uid)) return send(res, 200, []);
    return send(res, 200, [
      { user_id: found.teacher_id, role: 'maestro', display_name: found.teacher_name, avatar: found.teacher_avatar, phone: found.teacher_phone, email: found.teacher_email },
      // Contactos de un alumno: solo para su docente y para él mismo (igual que schema.sql).
      ...members.filter(m => m.class_id === found.id).map(m => {
        const visible = found.teacher_id === uid || m.student_id === uid;
        return { user_id: m.student_id, role: 'alumno', display_name: m.display_name, avatar: m.avatar, phone: visible ? m.phone : null, email: visible ? m.email : null };
      }),
    ]);
  }
  if (url.pathname === '/rest/v1/rpc/sync_my_profile') {
    for (const c of classes) if (c.teacher_id === uid) Object.assign(c, { teacher_name: body.p_display_name, teacher_avatar: body.p_avatar, teacher_phone: body.p_phone, teacher_email: body.p_email });
    for (const m of members) if (m.student_id === uid) Object.assign(m, { display_name: body.p_display_name, avatar: body.p_avatar, phone: body.p_phone, email: body.p_email });
    return send(res, 204);
  }
  if (url.pathname === '/rest/v1/classes') {
    const p = params(url);
    if (req.method === 'GET') {
      const own = classes.filter(item => item.teacher_id === uid && (!p.teacher_id || p.teacher_id === uid));
      return send(res, 200, own.map(item => ({ id: item.id, code: item.code, title: item.title, created_at: item.created_at, config: item.content?.config ?? null, class_members: members.filter(m => m.class_id === item.id) })));
    }
    if (req.method === 'DELETE') {
      const index = classes.findIndex(item => item.id === p.id && item.teacher_id === uid);
      if (index >= 0) { const [gone] = classes.splice(index, 1); for (let i = members.length - 1; i >= 0; i--) if (members[i].class_id === gone.id) members.splice(i, 1); for (let i = meetings.length - 1; i >= 0; i--) if (meetings[i].class_id === gone.id) meetings.splice(i, 1); }
      return send(res, 204);
    }
  }
  if (url.pathname === '/rest/v1/class_members') {
    const p = params(url);
    if (p.student_id !== uid) return send(res, 403, { message: 'RLS: solo tu propia fila' });
    const index = members.findIndex(m => m.class_id === p.class_id && m.student_id === uid);
    if (req.method === 'GET') return send(res, 200, index >= 0 ? [members[index]] : []);
    if (req.method === 'PATCH') { if (index >= 0) Object.assign(members[index], body); return send(res, 204); }
    if (req.method === 'DELETE') { if (index >= 0) members.splice(index, 1); return send(res, 204); }
  }
  if (url.pathname === '/rest/v1/messages') {
    if (req.method === 'GET') {
      const p = params(url);
      const after = Number(p.id) || 0;
      const visible = messages.filter(m => m.class_id === p.class_id && m.id > after && isParticipant(m.class_id, uid)
        && (!m.recipient_id || m.sender_id === uid || m.recipient_id === uid));
      const ordered = p.order?.startsWith('id.desc') ? [...visible].reverse() : visible;
      return send(res, 200, ordered.slice(0, Math.max(1, Math.min(200, Number(p.limit) || 200))));
    }
    if (req.method === 'POST') {
      const { class_id, recipient_id = null, kind = 'text', body: text = '', payload = null } = body;
      const allowed = isParticipant(class_id, uid)
        && (!recipient_id || (recipient_id !== uid && isParticipant(class_id, recipient_id)))
        && (kind === 'text' || isTeacher(class_id, uid))
        && (kind === 'text' || payload);
      if (!allowed) return send(res, 403, { message: 'new row violates row-level security policy for table "messages"' });
      const row = { id: nextMessageId++, class_id, sender_id: uid, recipient_id, kind, body: text, payload, created_at: new Date().toISOString() };
      messages.push(row);
      return send(res, 201, [row]);
    }
  }
  if (url.pathname === '/rest/v1/class_meetings') {
    const p = params(url);
    if (req.method === 'GET') {
      const visible = meetings.filter(item => (!p.class_id || item.class_id === p.class_id)
        && (!p.id || String(item.id) === p.id)
        && (!p.starts_at || item.starts_at >= p.starts_at)
        && isParticipant(item.class_id, uid))
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
        .slice(0, Math.max(1, Math.min(100, Number(p.limit) || 40)));
      return send(res, 200, visible);
    }
    if (req.method === 'POST') {
      const { class_id, title, description = '', starts_at, meet_url } = body;
      const valid = isTeacher(class_id, uid)
        && typeof title === 'string' && title.trim().length >= 3 && title.trim().length <= 100
        && typeof description === 'string' && description.length <= 500
        && Number.isFinite(new Date(starts_at).getTime()) && new Date(starts_at).getTime() > Date.now()
        && typeof meet_url === 'string' && /^https:\/\/meet\.google\.com\/[a-z0-9-]{6,40}$/i.test(meet_url);
      if (!valid) return send(res, 403, { message: 'new row violates row-level security policy for table "class_meetings"' });
      const row = { id: nextMeetingId++, class_id, creator_id: uid, title: title.trim(), description: description.trim(), starts_at: new Date(starts_at).toISOString(), meet_url, created_at: new Date().toISOString() };
      meetings.push(row);
      return send(res, 201, [row]);
    }
    if (req.method === 'DELETE') {
      const index = meetings.findIndex(item => String(item.id) === p.id && isTeacher(item.class_id, uid));
      if (index < 0) return send(res, 204);
      meetings.splice(index, 1);
      return send(res, 204);
    }
  }
  return send(res, 404, { message: `sin ruta ${req.method} ${url.pathname}` });
});

// Solo la PC local por defecto. Para probar desde teléfonos en una red privada,
// la persona debe habilitar explícitamente el acceso LAN y usar una Wi-Fi de confianza.
const host = process.env.MOCK_SERVER_HOST?.trim() || '127.0.0.1';
server.listen(54321, host, () => {
  const displayHost = host === '0.0.0.0' ? '127.0.0.1' : host;
  console.log(`supabase-mock listo en http://${displayHost}:54321 (solo pruebas; datos en memoria)`);
});
