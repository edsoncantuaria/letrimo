<script lang="ts">
  import { splitOriginal } from '$lib/shared/script';
  import Info from './Info.svelte';

  let { text, link, highlight = -1 }: { text: string; link: string; highlight?: number } = $props();
  const parts = $derived(splitOriginal(text));
  const host = $derived(new URL(link).host);
</script>

<aside class="orig" aria-label="Texto original do feed">
  <div class="dt">
    Texto original do feed
    <Info id="i-orig"
      >Trecho coletado do RSS, sem alterações. Compare cada frase do roteiro com ele antes de
      aprovar.</Info
    >
  </div>
  <blockquote class="orig-txt" lang="pt-BR">
    {#if parts.length}
      {#each parts as part, k (k)}<span class="os" class:on={highlight === k}>{part + ' '}</span
        >{/each}
    {:else}
      A fonte não trouxe texto neste item. Abra a matéria para conferir.
    {/if}
  </blockquote>
  <a class="orig-link" href={link} target="_blank" rel="noopener noreferrer">
    <span>{host}</span>
    <svg viewBox="0 0 24 24" aria-hidden="true"
      ><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg
    >
    <span class="sr">Abrir a matéria na fonte (nova aba)</span>
  </a>
</aside>
