import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

/**
 * POST /_internal/revalidate
 * La API lo llama al publicar o editar contenido para regenerar páginas ISR.
 * Header: `x-revalidate-secret: <REVALIDATE_SECRET>`.
 * Body: `{ "path": "/paquetes/mi-paquete" }` y/o `{ "tag": "package:mi-paquete" }`.
 *
 * Nota: la carpeta se llama `%5Finternal` porque en el App Router las carpetas que empiezan
 * con `_` son privadas (no generan ruta). `%5F` es `_` codificado: la URL queda `/_internal/...`.
 */
export const dynamic = 'force-dynamic';

const bodySchema = z
  .object({
    path: z.string().startsWith('/').max(300).optional(),
    tag: z.string().min(1).max(200).optional(),
  })
  .refine((body) => body.path ?? body.tag, { message: 'Indica path o tag' });

const sha256 = (value: string) => createHash('sha256').update(value).digest();

const isAuthorized = (provided: string | null): boolean => {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || expected.length < 32 || !provided) return false;
  // Comparación en tiempo constante (hash para igualar longitudes).
  return timingSafeEqual(sha256(provided), sha256(expected));
};

export async function POST(request: NextRequest) {
  if (!isAuthorized(request.headers.get('x-revalidate-secret'))) {
    return NextResponse.json({ message: 'No autorizado' }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: 'Cuerpo inválido' }, { status: 400 });
  }

  const { path, tag } = parsed.data;
  if (path) revalidatePath(path);
  // Vence al instante (D-82): con 'max' se entregaba la versión anterior mientras se buscaba la
  // nueva, y un paquete despublicado (404, que no se guarda en caché) seguía visible.
  if (tag) revalidateTag(tag, { expire: 0 });

  return NextResponse.json({
    revalidated: true,
    path: path ?? null,
    tag: tag ?? null,
    now: Date.now(),
  });
}
