import { revalidateTag } from 'next/cache';
import { SITE_CACHE_TAG } from '../../utils/siteContent';

// Actualización inmediata del sitio público (FLOWS.md §90 Etapa 7). El ABM llama acá después de cada guardado y la
// página pública se regenera en el próximo pedido, en vez de esperar hasta 5 minutos.
//
// No hay sesión del lado de Next: se verifica el permiso **contra la API**, reenviando el Authorization del usuario a
// un GET que exige el permiso del ABM. Alcanza con cualquiera de los dos permisos que editan el sitio:
// system_settings_update (textos, servicios, clientes, enlaces) o media_read (Portada y Artículos).
//   sin token → 401 · token sin ninguno de los dos permisos → 403 · API caída → 502 · con permiso → 200
// Si falla, no rompe nada: queda la regeneración cada 5 minutos.
export const dynamic = 'force-dynamic';

const PERMISSION_PROBES = ['/system-settings/site', '/media/type/banner'];
const TIMEOUT_MS = 4000;

export async function POST(request: Request) {
  const authorization = request.headers.get('authorization');
  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
    return Response.json({ error: 'Falta el token.' }, { status: 401 });
  }

  // Se lee acá y no al cargar el módulo: la URL es de runtime (Railway), no del build.
  const base = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
  let reached = false;
  for (const path of PERMISSION_PROBES) {
    try {
      const response = await fetch(`${base}${path}`, {
        headers: { Authorization: authorization },
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      reached = true;
      if (response.ok) {
        revalidateTag(SITE_CACHE_TAG);
        return Response.json({ revalidated: true });
      }
    } catch {
      // API caída o lenta: se prueba el siguiente; si ninguno responde, 502.
    }
  }
  return reached
    ? Response.json({ error: 'No tenés permiso para editar el sitio web.' }, { status: 403 })
    : Response.json({ error: 'No se pudo verificar el permiso con la API.' }, { status: 502 });
}
