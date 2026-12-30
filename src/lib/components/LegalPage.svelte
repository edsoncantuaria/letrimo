<script lang="ts">
  import { t } from '$lib/i18n';
  import { longDate } from '$lib/format';
  import Brand from './Brand.svelte';
  import LangSwitch from './LangSwitch.svelte';

  let {
    title,
    updated,
    children,
  }: { title: string; updated: string; children: import('svelte').Snippet } = $props();
</script>

<svelte:head><title>{title} — Letrimo</title></svelte:head>

<header class="l-top">
  <Brand href="/" label={t('brand.home')} />
  <LangSwitch />
</header>
<main
  id="main"
  style="max-width:720px;margin:0 auto;padding:var(--s6) var(--s5) var(--s8);display:grid;gap:var(--s4)"
>
  <h1>{title}</h1>
  <p class="muted">{t('legal.updated', { date: longDate(Date.parse(updated)) })}</p>
  {@render children()}
  <a class="btn" style="justify-self:start" href="/">{t('action.backHome')}</a>
</main>
