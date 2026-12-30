<script lang="ts">
  import { t, tn } from '$lib/i18n';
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
      ><strong class="gap">{tn('note.gaps', gaps.length)}</strong>
      <span class="rn-d">{gaps.join('; ')}</span></span
    >
    <span class="rn-go">{t('note.show')}</span>
  </button>
{/if}
<div class="swap seg" role="tablist" aria-label={t('note.check')}>
  <button
    role="tab"
    type="button"
    aria-selected={shown === 'roteiro'}
    onclick={() => (shown = 'roteiro')}>{t('cabine.scriptTab')}</button
  >
  <button
    role="tab"
    type="button"
    aria-selected={shown === 'original'}
    onclick={() => (shown = 'original')}>{t('note.original')}</button
  >
</div>
