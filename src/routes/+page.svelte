<script lang="ts">
  import Brand from '$lib/components/Brand.svelte';
  import CabineDemo from '$lib/components/CabineDemo.svelte';
  import LangSwitch from '$lib/components/LangSwitch.svelte';
  import { t } from '$lib/i18n';
  import { PLANS, brl } from '$lib/shared/plans';
  import '$lib/styles/landing.css';

  /** Exemplo fictício: as mesmas regras reais do produto (5 frases, lacuna [[ ]], tempo de leitura). */
  const EXEMPLO = $derived([t('demo.s1'), t('demo.s2'), t('demo.s3'), t('demo.s4'), t('demo.s5')]);

  const PASSOS = $derived([
    [t('landing.step1'), t('landing.step1Text')],
    [t('landing.step2'), t('landing.step2Text')],
    [t('landing.step3'), t('landing.step3Text')],
  ]);
</script>

<svelte:head>
  <title>{t('landing.title')}</title>
  <meta name="description" content={t('landing.description')} />
  <meta property="og:title" content={t('landing.ogTitle')} />
  <meta property="og:description" content={t('landing.ogDescription')} />
  <meta property="og:image" content="/og.png" />
</svelte:head>

<a class="skip" href="#main">{t('nav.skip')}</a>
<header class="l-top">
  <Brand href="/" label={t('brand.home')} />
  <nav aria-label={t('nav.main')}>
    <a class="hide-s" href="#cabine">{t('nav.cabine')}</a>
    <a class="hide-s" href="#como">{t('landing.how')}</a>
    <a class="hide-s" href="#planos">{t('landing.plans')}</a>
    <LangSwitch />
    <a href="/entrar">{t('auth.signIn')}</a>
    <a class="btn" href="/criar-conta">{t('auth.signUp')}</a>
  </nav>
</header>
<main id="main">
  <section class="wrap hero" aria-labelledby="h1">
    <div class="hero-head">
      <p class="cue">{t('landing.kicker')}</p>
      <h1 id="h1">{t('landing.h1')}</h1>
      <p class="lede">{t('landing.lede')}</p>
      <div class="cta">
        <a class="btn btn-primary" href="/criar-conta">{t('auth.signUp')}</a>
        <a class="btn" href="#cabine">{t('landing.seeBooth')}</a>
      </div>
      <p class="note">{t('landing.note')}</p>
    </div>
    <div id="cabine">
      <CabineDemo sentences={EXEMPLO} />
    </div>
  </section>

  <section class="wrap sec" id="como" aria-labelledby="h-como">
    <h2 id="h-como">{t('landing.stepsTitle')}</h2>
    <ol class="tempos">
      {#each PASSOS as [titulo, texto], i (titulo)}
        <li>
          <span class="num">{String(i + 1).padStart(2, '0')}</span>
          <h3>{titulo}</h3>
          <p>{texto}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section class="wrap sec regras" aria-labelledby="h-reg">
    <div>
      <h2 id="h-reg">{t('landing.rules')}</h2>
      <p>{t('landing.rule1')}</p>
      <p>
        {t('landing.rule2Pre')} <span class="gap">{t('landing.gapMark')}</span>, {t(
          'landing.rule2Post',
        )}
      </p>
      <p>{t('landing.rule3')}</p>
    </div>
    <figure class="prova">
      <blockquote>
        {t('landing.proofPre')} <span class="gap">{t('landing.gapMark')}</span>, {t(
          'landing.proofPost',
        )}
      </blockquote>
      <figcaption>{t('landing.proofSource')}</figcaption>
    </figure>
  </section>

  <section class="wrap sec" id="planos" aria-labelledby="h-pl">
    <h2 id="h-pl">{t('landing.plansTitle')}</h2>
    <ul class="planos">
      {#each PLANS as plan (plan.id)}
        <li>
          <h3>{t(`plan.${plan.id}`)}</h3>
          <p class="quem">{t(`plan.${plan.id}.for`)}</p>
          <p class="preco"><b>{brl(plan.monthlyCents)}</b> {t('landing.perMonth')}</p>
          <dl>
            <div>
              <dt>{t('landing.scripts')}</dt>
              <dd>{plan.scripts}</dd>
            </div>
            <div>
              <dt>{t('landing.sources')}</dt>
              <dd>{plan.sources}</dd>
            </div>
            <div>
              <dt>{t('landing.output')}</dt>
              <dd>{t('landing.outputs')}</dd>
            </div>
          </dl>
          <a class="btn {plan.id === 'redacao' ? 'btn-primary' : ''}" href="/criar-conta"
            >{t('landing.choose', { plan: t(`plan.${plan.id}`) })}</a
          >
        </li>
      {/each}
    </ul>
    <p class="pay-note">{t('landing.payNote')}</p>
  </section>
</main>
<footer class="foot">
  <div class="wrap">
    <span>Letrimo</span>
    <a href="/termos">{t('landing.terms')}</a>
    <a href="/privacidade">{t('landing.privacy')}</a>
    <a href="/entrar">{t('auth.signIn')}</a>
    <a href="/criar-conta">{t('auth.signUp')}</a>
  </div>
</footer>
