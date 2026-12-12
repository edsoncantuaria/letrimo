<script lang="ts">
  import { STATUS_RANK } from '$lib/cabine';
  import { shortName, whenLabel } from '$lib/format';
  import type { StoryDto, StoryStatus } from '$server/services/stories';
  import Empty from './Empty.svelte';
  import Pill from './Pill.svelte';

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
  <div class="q-tools">
    <div class="field">
      <label for="f-st">Status</label>
      <select class="select" id="f-st" bind:value={filter}>
        <option value="todos">Todos ({stories.length})</option>
        {#each STATUS_RANK as status (status)}<option value={status}
            >{STATUS_NAMES[status]} ({count(status)})</option
          >{/each}
      </select>
    </div>
    <div class="field">
      <label for="f-ord">Ordenar por</label>
      <select class="select" id="f-ord" bind:value={order}>
        <option value="recentes">Mais recentes</option>
        <option value="antigas">Mais antigas</option>
        <option value="status">Status (revisar primeiro)</option>
        <option value="titulo">Título (A–Z)</option>
      </select>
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
