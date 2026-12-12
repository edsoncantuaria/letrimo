import { Hono } from 'hono';
import { requireSession, sameOriginOnly } from './auth/middleware';
import { type Deps, defaultDeps } from './deps';
import type { AppBindings } from './env';
import { accountRoutes } from './routes/account';
import { authRoutes } from './routes/auth';
import { billingRoutes, webhookRoutes } from './routes/billing';
import { outputRoutes } from './routes/output';
import { sourceRoutes } from './routes/sources';
import { storyRoutes } from './routes/stories';

/** API do Vozin. As dependências externas entram por parâmetro para os testes trocarem por dublês. */
export function createApp(deps: Deps = defaultDeps): Hono<AppBindings> {
  const app = new Hono<AppBindings>().basePath('/api');
  app.use('*', async (c, next) => {
    c.set('deps', deps);
    c.header('cache-control', 'no-store');
    await next();
  });
  app.use('*', sameOriginOnly);
  app.route('/auth', authRoutes);
  app.route('/webhooks', webhookRoutes);

  const session = new Hono<AppBindings>();
  session.use('*', requireSession);
  for (const routes of [accountRoutes, sourceRoutes, storyRoutes, outputRoutes, billingRoutes])
    session.route('/', routes);
  app.route('/', session);

  app.notFound((c) => c.json({ erro: 'nao_encontrada' }, 404));
  app.onError((error, c) => {
    console.error('erro_interno', error instanceof Error ? error.message : 'desconhecido');
    return c.json(
      { erro: 'erro_interno', mensagem: 'Algo deu errado do nosso lado. Tente de novo.' },
      500,
    );
  });
  return app;
}
