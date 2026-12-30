<script lang="ts">
  import { t } from '$lib/i18n';
  import type { StoryDto } from '$server/services/stories';
  import Menu, { type MenuItem } from './Menu.svelte';

  export interface StageHandlers {
    review: () => void;
    approve: () => void;
    edit: () => void;
    regenerate: () => void;
    copy: () => void;
    discard: () => void;
  }

  let { story, busy, on }: { story: StoryDto; busy: boolean; on: StageHandlers } = $props();
  const published = $derived(story.status === 'publicado');
  const menu = $derived<MenuItem[]>(
    published
      ? [{ label: t('stage.copy'), onselect: on.copy }]
      : [
          { label: t('stage.edit'), onselect: on.edit },
          { label: t('cabine.regenerate'), onselect: on.regenerate },
          { label: t('stage.copy'), onselect: on.copy },
          { sep: true, label: '' },
          { label: t('cabine.discard'), onselect: on.discard, danger: true },
        ],
  );
</script>

<div class="head-actions">
  {#if story.status === 'rascunho'}
    <button class="btn btn-primary" type="button" class:is-loading={busy} onclick={on.review}
      ><span class="btn-label">{t('stage.sendReview')}</span></button
    >
  {:else if story.status === 'revisao'}
    <button class="btn btn-primary" type="button" class:is-loading={busy} onclick={on.approve}
      ><span class="btn-label">{t('stage.approve')}</span></button
    >
  {:else if story.status === 'aprovado'}
    <a class="btn btn-primary" href="/saida">{t('stage.goOutput')}</a>
  {:else if story.status === 'falha'}
    <a class="btn btn-primary" href="/saida">{t('stage.retryOutput')}</a>
  {:else if published}
    <a class="btn" href="/saida">{t('stage.viewOutput')}</a>
  {/if}
  <Menu items={menu} label={t('stage.more')} />
</div>
