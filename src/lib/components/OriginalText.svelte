<script lang="ts">
  import { t } from '$lib/i18n';
  import { splitOriginal } from '$lib/shared/script';
  import Icon from './Icon.svelte';
  import Info from './Info.svelte';

  let { text, link, highlight = -1 }: { text: string; link: string; highlight?: number } = $props();
  const parts = $derived(splitOriginal(text));
  const host = $derived(new URL(link).host);
</script>

<aside class="orig" aria-label={t('original.title')}>
  <div class="dt">
    {t('original.title')}
    <Info id="i-orig">{t('original.info')}</Info>
  </div>
  <blockquote class="orig-txt" lang="pt-BR">
    {#if parts.length}
      {#each parts as part, k (k)}<span class="os" class:on={highlight === k}>{part + ' '}</span
        >{/each}
    {:else}
      {t('original.empty')}
    {/if}
  </blockquote>
  <a class="orig-link" href={link} target="_blank" rel="noopener noreferrer">
    <span>{host}</span>
    <Icon name="external-link" size={16} />
    <span class="sr">{t('original.open')}</span>
  </a>
</aside>
