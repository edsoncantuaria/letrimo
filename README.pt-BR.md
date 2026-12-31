<a id="readme-top"></a>

<div align="center">
  <img src="static/favicon.svg" alt="Logo do Letrimo" width="88" height="88" />
  <h1>Letrimo</h1>
  <p><strong>Lê feeds RSS escolhidos, escreve o roteiro de 30 segundos citando a fonte, leva à revisão humana e publica no Telegram.</strong></p>
  <p>Feito para criadores independentes, redações pequenas e agências de conteúdo em Cloudflare Workers + D1.</p>
  <p>
    <a href="#inicio-rapido">Início rápido</a> ·
    <a href="#o-que-e">O que é</a> ·
    <a href="#o-que-valida">O que valida</a> ·
    <a href="#como-testar">Como testar</a> ·
    <a href="#configuracao-e-deploy">Deploy</a> ·
    <a href="LICENSE">Licença</a>
  </p>
  <p><a href="README.md">English</a> · <strong><a href="README.pt-BR.md">Português</a></strong> · <a href="README.es.md">Español</a></p>
</div>

![Landing com a cabine de teleprompter interativa de 30 segundos](docs/assets/landing-1440.png)

![Letrimo](docs/assets/cabine-1440.png)

> [!IMPORTANT]
> O Letrimo gera rascunhos de roteiro apenas a partir dos feeds RSS que a conta cadastra. Cada rascunho sinaliza fatos ausentes (`[[ ]]`) e exige revisão humana antes de ir para a publicação. Os provedores externos (OpenRouter, Telegram Bot API, Mercado Pago e SMTP) são configurados por variável de ambiente; os testes automatizados rodam localmente contra dublês determinísticos, sem rede externa.

<a id="o-que-e"></a>

## O que é

O Letrimo transforma feeds RSS/Atom escolhidos em roteiros de 30 segundos prontos para leitura e publicações de canal no Telegram:

1. **Pauta (Fontes RSS)**: cadastre feeds RSS/Atom, teste a conexão, pause/retome fontes, configure a frequência de coleta e colete notícias sob demanda.
2. **Cabine (Teleprompter e revisão humana)**: gere um roteiro de 5 frases (30 segundos) via OpenRouter (com modelo principal e reserva), leia no teleprompter com relógio de 30 s, régua segmentada (um bloco por frase, proporcional ao tempo de leitura), scrubber interativo, controle de velocidade (`0,75×`–`1,5×`) e destaque cruzado no texto original do feed. Trechos não informados pela fonte aparecem como lacunas clicáveis (`[[ ]]`) cujos colchetes se abrem quando a frase chega à linha de leitura, e aprovar com lacuna aberta pede confirmação explícita.
3. **Saída (Telegram e exportação)**: conecte e teste um canal do Telegram, veja a prévia real da mensagem (edite ou desative hashtags, rodapé da fonte e cartão de link), envie na hora, agende, remarque ou cancele o disparo por cron, reenvie falhas ou exporte em Markdown/CSV.
4. **Planos e cobrança**: troque de plano com pagamento à vista, parcelamento de 2 a 12× ou metade agora e o restante em até 30 dias via checkout do Mercado Pago, webhook com assinatura verificada, recibos sequenciais e cópia por e-mail.

## O que não é

- Não é scraper nem copiador automático: lê apenas feeds RSS/Atom públicos cadastrados pela conta e sempre cita a fonte original.
- Não publica sem revisão: todo roteiro passa por `rascunho` → `revisao` → `aprovado` antes de entrar na fila de envio.
- Não renderiza vídeo pronto: entrega o roteiro cronometrado no teleprompter, a publicação no Telegram e a exportação estruturada.

<a id="inicio-rapido"></a>

## Início rápido

Requisitos: **Node.js 22+** e **npm 10+**.

```bash
git clone <url-do-repo>
cd letrimo
npm ci
cp .env.example .dev.vars
npm run db:migrate:local
npm run build
npm run preview
```

Abra `http://127.0.0.1:8788` e crie uma conta em `/criar-conta`.

Seed opcional de demonstração para desenvolvimento local (nunca ligado por padrão):

```bash
npm run seed:demo
```

## Funcionalidades

| Área                  | O que você pode verificar                                                                                                                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Autenticação          | Cadastro, entrada, saída, cookies de sessão (`HttpOnly`, `SameSite=Lax`), exclusão de conta (dados da workspace removidos) e recuperação de senha com link de uso único via SMTP                                                           |
| Pauta (RSS)           | Cadastrar/editar/pausar/excluir feeds, proteção SSRF contra hosts privados, coleta sob demanda e registro de falha por fonte                                                                                                               |
| Cabine (Teleprompter) | Geração via OpenRouter com fallback, relógio de 30 s, régua segmentada por frase, scrubber, velocidade, destaque cruzado na matéria original, bloco clicável de lacunas, edição de frases (preencher lacuna a resolve) e modal de descarte |
| Saída (Telegram)      | Conexão e teste de canal, prévia do Telegram, hashtags/rodapé/cartão configuráveis, envio imediato, agendamento com remarcar/cancelar via cron, reenvio de falhas e exportação Markdown/CSV                                                |
| Cobrança e recibos    | Checkout Mercado Pago, parcelamento 2–12×, metade agora + saldo em 30 dias, webhook HMAC-SHA256, recibos sequenciais (`YYYY-NNNNNN`) e cópia por e-mail                                                                                    |
| Responsivo e A11y     | Validado em `390px`, `768px`, `1366px` e `1440px` com zero rolagem horizontal, alvos de toque ≥ 44 px, `prefers-reduced-motion` e zero violações WCAG 2.0 AA                                                                               |
| Idiomas               | Interface em inglês (padrão), português do Brasil e espanhol, com seletor (exportações e recibo por e-mail seguem a escolha); roteiros e mensagens do Telegram são escritos em português                                                   |

<a id="o-que-valida"></a>

## O que valida

| Regra                     | Validação no servidor e cliente                                                                                         | Testes                                                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Cadastro e entrada        | Nome, e-mail válido, senha ≥ 10 caracteres, aceite de termos, e-mail único                                              | [auth.test.ts](test/integration/auth.test.ts), [auth.spec.ts](e2e/auth.spec.ts)                                         |
| Exclusão de conta         | `DELETE /conta` remove usuário, sessões, fontes, notícias, roteiros, envios e cobranças; o e-mail volta a ficar livre   | [auth.test.ts](test/integration/auth.test.ts), [jornada.spec.ts](e2e/jornada.spec.ts)                                   |
| Rate limit                | Bloqueio após 5 tentativas erradas de login; limite em cadastro, recuperação e geração de roteiro no D1                 | [auth.test.ts](test/integration/auth.test.ts)                                                                           |
| Recuperação de senha      | Token hash de uso único com validade enviado via SMTP; falha visível sem SMTP; invalidado após uso                      | [auth.test.ts](test/integration/auth.test.ts), [smtp.test.ts](test/unit/smtp.test.ts), [auth.spec.ts](e2e/auth.spec.ts) |
| URL de RSS e SSRF         | Apenas HTTP(S); bloqueia loopback e faixas privadas em produção; parser RSS 2.0 e Atom                                  | [feeds.test.ts](test/unit/feeds.test.ts)                                                                                |
| Roteiro e tempo           | 5 frases, verificação do limite de 30 s, detecção de lacunas `[[ ]]`, modelo principal + reserva                        | [script.test.ts](test/unit/script.test.ts), [flow.test.ts](test/integration/flow.test.ts)                               |
| Isolamento por dono       | Todas as consultas filtradas por `workspaceId`; acesso cruzado entre contas é bloqueado                                 | [flow.test.ts](test/integration/flow.test.ts), [flow.spec.ts](e2e/flow.spec.ts), [jornada.spec.ts](e2e/jornada.spec.ts) |
| Telegram e cron           | Validação de `@canal`, escape de mensagem, envio único por agendamento (mesmo remarcado/cancelado) e reenvio após falha | [telegram.test.ts](test/unit/telegram.test.ts), [flow.test.ts](test/integration/flow.test.ts)                           |
| Cobrança e webhook        | Plano válido, 2–12×, saldo da metade restante, verificação HMAC-SHA256 e idempotência no webhook                        | [billing.test.ts](test/integration/billing.test.ts), [flow.spec.ts](e2e/flow.spec.ts)                                   |
| Acessibilidade e larguras | Zero erro de console, zero rede externa, zero overflow, alvos ≥ 44 px, WCAG AA e `prefers-reduced-motion`               | [responsive.spec.ts](e2e/responsive.spec.ts)                                                                            |

<a id="como-testar"></a>

## Como testar

Os mesmos comandos rodam no [CI](.github/workflows/ci.yml) a partir de um clone limpo, sem segredos e sem acesso à rede externa:

```bash
npm run check        # svelte-check + eslint + prettier --check
npm run test         # 80 testes Vitest (unitários e integração em D1/Miniflare)
npm run test:e2e     # 18 testes Playwright (fluxos, jornada, 390/768/1366/1440 e WCAG AA)
npm run screenshots  # Capturas determinísticas em capturas/<tela>-<largura>.png
npm run build        # Build de produção para Cloudflare Workers
```

<a id="configuracao-e-deploy"></a>

## Configuração e deploy

Antes de publicar qualquer atualização, aplique as migrações pendentes do D1, incluindo `migrations/0001_order_locale.sql`, que adiciona `orders.locale` para guardar o idioma escolhido no checkout.

1. Copie `.env.example` para `.dev.vars` no ambiente local ou configure os segredos em produção com `wrangler secret put`:
   - `APP_URL` — origem pública (validação de `Origin`/CSRF, links de recuperação e retorno do checkout)
   - `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_FALLBACK_MODEL`
   - `TELEGRAM_BOT_TOKEN`
   - `PAYMENT_PROVIDER=mercadopago`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` (`starttls` | `tls` | `none`), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
   - Opcionais (rede interna e testes automatizados): `FEED_ALLOW_PRIVATE`, `OPENROUTER_API_BASE`, `TELEGRAM_API_BASE`, `MERCADOPAGO_API_BASE`
2. Crie o banco D1 na Cloudflare e atualize o `database_id` em `wrangler.toml`:
   ```bash
   npx wrangler d1 create cue-db
   npx wrangler d1 migrations apply cue-db --remote
   ```
   > **Nota:** O nome do banco D1 permanece `cue-db` (identificador legado de marca anterior) para evitar migration destrutiva em instalações existentes. O nome do worker agora é `letrimo` (veja `wrangler.toml`). Caminho de migração: criar banco novo com `wrangler d1 create letrimo-db`, copiar as linhas e trocar o binding.
3. Compile e publique:
   ```bash
   npm run build
   npx wrangler deploy
   ```

## Estrutura do projeto

```text
src/
  lib/
    shared/          # Validadores puros, lógica de tempo/lacunas do roteiro, planos, prompt versionado
    server/
      ai/            # Cliente OpenRouter + construtor de prompt
      auth/          # Middleware de sessão + serviço de autenticação (incl. exclusão de conta)
      db/            # Schema Drizzle + cliente D1
      http/          # Parser de corpo, rate limit, auxiliares de resposta
      providers/     # Telegram, Mercado Pago, mailer SMTP
      routes/        # Rotas de API Hono (auth, fontes, notícias, saída, cobrança, conta)
      services/      # Serviços de domínio (feeds, notícias, publicação, cobrança, exportação)
    components/      # Componentes de UI Svelte 5 (Prompter, TimeRuler, StoryQueue, TelegramPreview, …)
    styles/          # Tokens CSS modulares e folhas de estilo por tela (Source Serif 4 + Schibsted Grotesk, self-hosted)
  routes/            # Páginas públicas SvelteKit e rotas autenticadas (app)
migrations/          # Migrations SQL versionadas do D1
test/                # Testes unitários e de integração Vitest + Miniflare
e2e/                 # Specs E2E Playwright + servidor de dublês local dos provedores
scripts/             # Preparação de E2E, gerador de capturas determinísticas, seed opcional de demonstração
docs/                # Arquitetura, decisões de engenharia e diferenciação visual
```

Consulte [docs/decisions.md](docs/decisions.md) para as decisões de arquitetura e [docs/diferenciacao.md](docs/diferenciacao.md) para o registro da identidade visual.

## Contribuição e segurança

- Leia [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir um pull request.
- Relate vulnerabilidades de forma privada seguindo [SECURITY.md](SECURITY.md).
- A participação segue [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Licença

[MIT](LICENSE) — Edson Cantuaria A. Neto · [edsondev.com.br](https://edsondev.com.br)
