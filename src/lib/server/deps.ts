import type { Env } from './env';
import { deliverMail } from './providers/mailer';
import type { Mail } from './providers/smtp';

/** Tudo que toca o mundo externo entra por aqui; os testes trocam por dublês. */
export interface Deps {
  fetch: typeof fetch;
  mail: (env: Env, mail: Mail) => Promise<boolean>;
  now: () => number;
}

export const defaultDeps: Deps = {
  fetch: (input, init) => fetch(input, init),
  mail: (env, mail) => deliverMail(env, mail),
  now: () => Date.now(),
};
