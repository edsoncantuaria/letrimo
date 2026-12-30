<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { errorMessage, get, isAbort, latest, post } from '$lib/api';
  import { shortName, whenLabel } from '$lib/format';
  import { matchesSearch, search, toastError } from '$lib/ui.svelte';
  import type { StoryDto } from '$server/services/stories';
  import Empty from './Empty.svelte';
  import ErrorNotice from './ErrorNotice.svelte';
  import Pill from './Pill.svelte';
  import Skeleton from './Skeleton.svelte';

  let status = $state<'loading' | 'error' | 'ready'>('loading');
  let stories = $state<StoryDto[]>([]);
  let busyId = $state('');
  const nextRead = latest();
  const visible = $derived(stories.filter((s) => matchesSearch(s.titulo, s.fonteNome)));

  async function load(): Promise<void> {
    status = 'loading';
    try {
      stories = (await get<{ itens: StoryDto[] }>('/noticias', nextRead())).itens;
      status = 'ready';
    } catch (error) {
      if (!isAbort(error)) status = 'error';
    }
  }

  async function generate(id: string): Promise<void> {
    busyId = id;
    try {
      await post(`/noticias/${id}/roteiro`);
      await goto(`/cabine?noticia=${id}`);
    } catch (error) {
      toastError(errorMessage(error));
    } finally {
      busyId = '';
    }
  }

  onMount(() => void load());
</script>

{#if status === 'loading'}
  <div style="padding:var(--s4)"><Skeleton rows={6} /></div>
{:else if status === 'error'}
  <div style="margin:var(--s4)">
    <ErrorNotice
      title="Não foi possível listar as notícias."
      text="Verifique a conexão e tente de novo."
      retry={load}
    />
  </div>
{:else if !stories.length}
  <Empty
    title="A fila está limpa"
    text="Quando uma fonte publicar algo novo, a notícia aparece aqui para virar roteiro."
  />
{:else if !visible.length}
  <Empty title="Nada com “{search.q}”" text="Limpe a busca para ver todas as notícias." />
{:else}
  <ul class="list">
    {#each visible as story (story.id)}
      <li class="row news-row">
        <div class="row-main">
          <div class="row-title">{story.titulo}</div>
          <div class="row-meta">
            <Pill status={story.status} />
            {shortName(story.fonteNome)} · {whenLabel(story.hora)}
          </div>
        </div>
        {#if story.status === 'novo'}
          <button
            class="btn"
            type="button"
            class:is-loading={busyId === story.id}
            onclick={() => generate(story.id)}><span class="btn-label">Gerar roteiro</span></button
          >
        {:else}
          <a class="btn" href="/cabine?noticia={story.id}">Abrir na Cabine</a>
        {/if}
      </li>
    {/each}
  </ul>
{/if}
