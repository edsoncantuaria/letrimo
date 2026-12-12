// Prepara o ambiente dos testes: build do app e banco local zerado com as migrations reais.
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const run = (command) =>
  execSync(command, {
    stdio: ['ignore', 'inherit', 'inherit'],
    env: { ...process.env, CI: 'true', WRANGLER_HIDE_BANNER: 'true' },
  });
rmSync('.wrangler/e2e', { recursive: true, force: true });
run('npx vite build');
run('npx wrangler d1 migrations apply cue-db --local --persist-to .wrangler/e2e');
