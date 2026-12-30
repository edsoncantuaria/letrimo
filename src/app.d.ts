import type { SessionUser } from '$server/env';
import type { Env } from '$server/env';

declare global {
  namespace App {
    interface Locals {
      user: SessionUser | null;
      lang: import('$lib/i18n').Locale;
    }
    interface Platform {
      env: Env;
      context: ExecutionContext;
    }
  }
}

export {};
