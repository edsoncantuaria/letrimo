<script lang="ts">
  import { STATUS_RANK } from '$lib/cabine';
  import { shortName, whenLabel } from '$lib/format';
  import { t } from '$lib/i18n';
  import type { StoryDto, StoryStatus } from '$server/services/stories';
  import Empty from './Empty.svelte';
  import Pill from './Pill.svelte';
  import SelectBox from './SelectBox.svelte';

  let {
    stories,
    visible,
    selectedId,
    filter = $bindable('todos'),
    order = $bindable('recentes'),
    onselect,
  }: {
    stories: StoryDto[];
    visible: StoryDto[];
    selectedId: string;
    filter: string;
    order: string;
    onselect: (id: string) => void;
  } = $props();
  let box: HTMLElement | undefined = $state();
  let atEnd = $state(false);
  const count = (status: StoryStatus): number => stories.filter((s) => s.status === status).length;

  const measure = (): void =>
    void (atEnd = !!box && box.scrollTop + box.clientHeight >= box.scrollHeight - 8);
  $effect(() => {
    void visible.length;
    queueMicrotask(measure);
  });
</script>

<section
  class="panel queue"
  class:fim={atEnd}
  aria-labelledby="q-h"
  bind:this={box}
  onscroll={measure}
>
  <div class="queue-head">
    <h2 id="q-h">{t('queue.title')}</h2>
    <span class="muted num"
      >{visible.length === stories.length
        ? t('queue.count', { n: stories.length })
        : t('queue.filtered', { shown: visible.length, total: stories.length })}</span
    >
  </div>
  <div class="q-chips" role="group" aria-label={t('queue.filter')}>
    <button
      type="button"
      class="q-chip"
      class:active={filter === 'todos'}
      aria-pressed={filter === 'todos'}
      onclick={() => (filter = 'todos')}>{t('queue.all', { n: stories.length })}</button
    >
    {#each STATUS_RANK.filter((s) => count(s) > 0) as status (status)}
      <button
        type="button"
        class="q-chip"
        class:active={filter === status}
        aria-pressed={filter === status}
        onclick={() => (filter = status)}>{t(`status.${status}`)} ({count(status)})</button
      >
    {/each}
  </div>
  <div class="q-tools">
    <div class="field">
      <label for="f-ord">{t('queue.sort')}</label>
      <SelectBox
        id="f-ord"
        label={t('queue.sort')}
        bind:value={order}
        options={[
          { value: 'recentes', label: t('queue.newest') },
          { value: 'antigas', label: t('queue.oldest') },
          { value: 'status', label: t('queue.status') },
          { value: 'titulo', label: t('queue.byTitle') },
        ]}
      />
    </div>
  </div>
  {#if !visible.length}
    <Empty
      title={filter === 'todos'
        ? t('queue.noSearch')
        : t('queue.noStatus', { status: t(`status.${filter as StoryStatus}`) })}
      text={t('queue.noText')}
    >
      {#if filter !== 'todos'}<button
          class="btn btn-sm"
          type="button"
          onclick={() => (filter = 'todos')}>{t('queue.showAll')}</button
        >{/if}
    </Empty>
  {:else}
    <ul class="list">
      {#each visible as story (story.id)}
        <li>
          <button
            class="sel"
            type="button"
            aria-current={story.id === selectedId}
            onclick={() => onselect(story.id)}
          >
            <span class="q-title">{story.titulo}</span>
            <span class="q-meta"
              ><Pill status={story.status} /><span class="src">{shortName(story.fonteNome)}</span
              ><span>{whenLabel(story.hora)}</span></span
            >
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>
