import kit from '../.svelte-kit/cloudflare-kit/_worker.js';
import { runScheduled } from './lib/server/cron';
import type { Env } from './lib/server/env';

export default {
  fetch: kit.fetch,
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduled(env));
  },
};
