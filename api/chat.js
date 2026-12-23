import { createApiChatHandler } from '../src/server/apiChatHandler.js';

// Node serverless route (for example Vercel's /api/chat). Keep every secret in
// server environment variables. Configure SUPABASE_URL and SUPABASE_ANON_KEY
// to enforce the daily quota against the authenticated Supabase user; without
// those, a per-process IP limiter is used as a best-effort demo safeguard.
const handler = createApiChatHandler(
  process.env.GEMINI_API_KEY ?? '',
  process.env.GEMINI_MODEL ?? 'gemini-3.8-flash',
  {
    // La IA principal. Si falta o falla, se usa Gemini y, si no, el tutor local.
    nvidia: { clave: process.env.NVIDIA_API_KEY ?? '', modelo: process.env.NVIDIA_MODEL ?? '' },
    supabaseUrl: process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY ?? '',
    // Solo si la app corre desde otro origen (APK con archivos empaquetados).
    corsOrigins: process.env.CORS_ORIGINS ?? '',
    // Solo en Vercel las cabeceras de IP las pone la plataforma.
    trustProxy: Boolean(process.env.VERCEL),
  },
);

export default handler;
