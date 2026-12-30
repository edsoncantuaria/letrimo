import type { Context } from 'hono';
import type { z } from 'zod';

type Parsed<T> = { data: T } | { response: Response };

/** Lê o JSON e valida; erro 400 com a primeira mensagem de cada campo. */
export async function readBody<S extends z.ZodTypeAny>(
  c: Context,
  schema: S,
): Promise<Parsed<z.infer<S>>> {
  const raw: unknown = await c.req.json().catch(() => null);
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data };
  const campos: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const campo = String(issue.path[0] ?? 'corpo');
    campos[campo] ??= issue.message;
  }
  return { response: c.json({ erro: 'dados_invalidos', campos }, 400) };
}

/** IP do cliente: o da borda; sem ele, a entrada mais à direita de x-forwarded-for (a que o proxy acrescentou). */
export const clientIp = (c: Context): string =>
  c.req.header('cf-connecting-ip')?.trim() ||
  c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim() ||
  '0.0.0.0';
