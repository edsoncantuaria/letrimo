<script lang="ts">
  import { STATUS_RANK } from '$lib/cabine';
  import { shortName, whenLabel } from '$lib/format';
  import type { StoryDto, StoryStatus } from '$server/services/stories';
  import Empty from './Empty.svelte';
  import Pill from './Pill.svelte';
  import SelectBox from './SelectBox.svelte';

  const STATUS_NAMES: Record<StoryStatus, string> = {
    novo: 'Novo',
    rascunho: 'Rascunho',
    revisao: 'Aguardando revisão',
    aprovado: 'Aprovado',
    publicado: 'Publicado',
    falha: 'Falha ao publicar',
  };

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
    <h2 id="q-h">Fila de notícias</h2>
    <span class="muted num"
      >{visible.length === stories.length
        ? stories.length
        : `${visible.length} de ${stories.length}`} notícias</span
    >
  </div>
  <div class="q-chips" role="group" aria-label="Filtrar por status">
    <button
      type="button"
      class="q-chip"
      class:active={filter === 'todos'}
      aria-pressed={filter === 'todos'}
      onclick={() => (filter = 'todos')}>Todos ({stories.length})</button
    >
    {#each STATUS_RANK.filter((s) => count(s) > 0) as status (status)}
      <button
        type="button"
        class="q-chip"
        class:active={filter === status}
        aria-pressed={filter === status}
        onclick={() => (filter = status)}>{STATUS_NAMES[status]} ({count(status)})</button
      >
    {/each}
  </div>
  <div class="q-tools">
    <div class="field">
      <label for="f-ord">Ordenar por</label>
      <SelectBox
        id="f-ord"
        label="Ordenar por"
        bind:value={order}
        options={[
          { value: 'recentes', label: 'Mais recentes' },
          { value: 'antigas', label: 'Mais antigas' },
          { value: 'status', label: 'Status (revisar primeiro)' },
          { value: 'titulo', label: 'Título (A–Z)' },
        ]}
      />
    </div>
  </div>
  {#if !visible.length}
    <Empty
      title={filter === 'todos'
        ? 'Nada com essa busca'
        : `Nenhuma notícia “${STATUS_NAMES[filter as StoryStatus] ?? filter}”`}
      text="Nenhuma notícia da fila corresponde ao filtro e à busca agora."
    >
      {#if filter !== 'todos'}<button
          class="btn btn-sm"
          type="button"
          onclick={() => (filter = 'todos')}>Mostrar todas</button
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
              ><Pill status={story.status} /><span class="src" title={story.fonteNome}
                >{shortName(story.fonteNome)}</span
              ><span>{whenLabel(story.hora)}</span></span
            >
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>
