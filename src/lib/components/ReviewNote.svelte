<script lang="ts">
  import { plural } from '$lib/format';
  import type { StoryDto } from '$server/services/stories';

  let {
    story,
    ongap,
    shown = $bindable('roteiro'),
  }: { story: StoryDto; ongap: () => void; shown: 'roteiro' | 'original' } = $props();
  const gaps = $derived(story.roteiro?.lacunas ?? []);
  const reviewing = $derived(story.status === 'revisao' || story.status === 'rascunho');
</script>

{#if reviewing && gaps.length}
  <button type="button" class="review-note has-gap" onclick={ongap}>
    <span class="rn-t"
      ><strong class="gap">{plural(gaps.length, 'lacuna', 'lacunas')}</strong>
      <span class="rn-d">{gaps.join('; ')}</span></span
    >
    <span class="rn-go">Ver no roteiro</span>
  </button>
{/if}
<div class="swap seg" role="tablist" aria-label="Conferir o roteiro">
  <button
    role="tab"
    type="button"
    aria-selected={shown === 'roteiro'}
    onclick={() => (shown = 'roteiro')}>Roteiro</button
  >
  <button
    role="tab"
    type="button"
    aria-selected={shown === 'original'}
    onclick={() => (shown = 'original')}>Texto original</button
  >
</div>
