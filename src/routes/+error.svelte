<script lang="ts">
  import { page } from '$app/state';
  import Icon from '$lib/components/Icon.svelte';
  import LangSwitch from '$lib/components/LangSwitch.svelte';
  import { t } from '$lib/i18n';
</script>

<svelte:head
  ><title>{page.status === 404 ? t('notfound.title') : t('crash.title')} — Letrimo</title
  ></svelte:head
>

<main
  id="main"
  style="min-height:100dvh;display:grid;place-content:center;justify-items:start;gap:var(--s4);padding:var(--s5)"
>
  <Icon name="alert-triangle" size={40} />
  {#if page.status === 404}
    <h1>{t('notfound.heading')}</h1>
    <p class="muted" style="max-width:44ch">{t('notfound.text')}</p>
  {:else}
    <h1>{t('crash.heading')}</h1>
    <p class="muted" style="max-width:44ch">{t('crash.text')}</p>
  {/if}
  <a class="btn btn-primary" href="/">{t('action.backHome')}</a>
  <LangSwitch />
</main>
