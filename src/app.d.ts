import type { SessionUser } from '$server/env';
import type { Env } from '$server/env';

declare global {
  namespace App {
    interface Locals {
      user: SessionUser | null;
    }
    interface Platform {
      env: Env;
      context: ExecutionContext;
    }
  }
}

export {};
