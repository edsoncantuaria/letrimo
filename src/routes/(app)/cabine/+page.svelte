<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import { del, errorMessage, get, isAbort, latest, post, put } from '$lib/api';
  import { visibleStories } from '$lib/cabine';
  import CabineStage from '$lib/components/CabineStage.svelte';
  import Empty from '$lib/components/Empty.svelte';
  import ErrorNotice from '$lib/components/ErrorNotice.svelte';
  import Info from '$lib/components/Info.svelte';
  import PageHead from '$lib/components/PageHead.svelte';
  import Skeleton from '$lib/components/Skeleton.svelte';
  import StoryQueue from '$lib/components/StoryQueue.svelte';
  import { plural } from '$lib/format';
  import { stripMarks } from '$lib/shared/script';
  import { confirmar, search, toast, toastError } from '$lib/ui.svelte';
  import type { StoryDto } from '$server/services/stories';
  import '$lib/styles/cabine.css';

  let loading = $state<'loading' | 'error' | 'ready'>('loading');
  let stories = $state<StoryDto[]>([]);
  let selectedId = $state('');
  let detail = $state<StoryDto | null>(null);
  let view = $state<'fila' | 'roteiro'>('fila');
  let filter = $state('todos');
  let order = $state('recentes');
  let editing = $state(false);
  let generating = $state(false);
  let busy = $state(false);
  let stage: ReturnType<typeof CabineStage> | undefined = $state();
  const visible = $derived(visibleStories(stories, filter, order, search.q));
  const position = $derived(visible.findIndex((s) => s.id === selectedId) + 1);

  let detailFailed = $state(false);
  const nextDetail = latest();
  const nextList = latest();

  async function loadDetail(id: string): Promise<void> {
    const loaded = await get<StoryDto>(`/noticias/${id}`, nextDetail());
    if (id !== selectedId) return;
    detail = loaded;
    const index = stories.findIndex((s) => s.id === id);
    if (index >= 0) stories[index] = { ...loaded, original: undefined };
  }

  async function select(id: string, mobileView = true): Promise<void> {
    selectedId = id;
    editing = false;
    if (mobileView) view = 'roteiro';
    detail = stories.find((s) => s.id === id) ?? null;
    detailFailed = false;
    try {
      await loadDetail(id);
    } catch (error) {
      if (!isAbort(error)) detailFailed = true;
    }
  }

  async function load(): Promise<void> {
    loading = 'loading';
    try {
      stories = (await get<{ itens: StoryDto[] }>('/noticias', nextList())).itens;
      loading = 'ready';
      const wanted = page.url.searchParams.get('noticia');
      const first =
        stories.find((s) => s.id === wanted) ?? visibleStories(stories, 'todos', 'recentes', '')[0];
      if (first) await select(first.id, Boolean(wanted));
    } catch (error) {
      if (!isAbort(error)) loading = 'error';
    }
  }

  async function run(task: () => Promise<void>): Promise<void> {
    busy = true;
    try {
      await task();
    } catch (error) {
      if (!isAbort(error)) toastError(errorMessage(error));
    } finally {
      busy = false;
    }
  }

  async function generate(): Promise<void> {
    const id = selectedId;
    generating = true;
    try {
      detail = await post<StoryDto>(`/noticias/${id}/roteiro`);
      editing = false;
      await loadDetail(id);
      toast('Roteiro gerado. Leia e confira a fonte antes de aprovar.');
      generating = false;
      await tick();
      stage?.startReading();
    } catch (error) {
      if (!isAbort(error)) toastError(errorMessage(error));
    } finally {
      generating = false;
    }
  }

  async function regenerate(): Promise<void> {
    const queued = detail?.status === 'aprovado';
    const ok = await confirmar({
      titulo: 'Gerar o roteiro de novo?',
      texto: `O roteiro atual e as suas edições serão substituídos por um roteiro novo.${queued ? ' Como ele já foi aprovado, sai da fila de envio e volta para a revisão.' : ''} O texto original da fonte não muda.`,
      acao: 'Gerar de novo',
      perigo: false,
    });
    if (ok) await generate();
  }

  const advance = (path: 'revisao' | 'aprovar', message: string) =>
    run(async () => {
      await post(`/noticias/${selectedId}/${path}`);
      await loadDetail(selectedId);
      toast(message);
    });

  async function approve(): Promise<void> {
    const gaps = detail?.roteiro?.lacunas ?? [];
    if (gaps.length) {
      const ok = await confirmar({
        titulo: `Aprovar com ${plural(gaps.length, 'lacuna pendente', 'lacunas pendentes')}?`,
        texto: `O roteiro diz “não informado” para: ${gaps.join('; ')}. Se aprovar assim, ele segue para a Saída com essa marca. Você pode voltar e editar antes.`,
        acao: 'Aprovar mesmo assim',
        perigo: false,
      });
      if (!ok) return;
    }
    await advance('aprovar', 'Roteiro aprovado. Pronto na Saída.');
  }

  async function startEdit(): Promise<void> {
    if (detail?.status === 'aprovado') {
      const ok = await confirmar({
        titulo: 'Editar um roteiro aprovado?',
        texto:
          'Ao editar, o roteiro sai da fila de envio e volta para a revisão. Você aprova de novo quando terminar.',
        acao: 'Editar frases',
        perigo: false,
      });
      if (!ok) return;
    }
    editing = true;
  }

  const save = (frases: string[]) =>
    run(async () => {
      await put(`/noticias/${selectedId}/roteiro`, { frases });
      editing = false;
      await loadDetail(selectedId);
      toast('Edição salva.');
    });

  async function discard(): Promise<void> {
    const ok = await confirmar({
      titulo: 'Descartar este roteiro?',
      texto:
        'O roteiro e as edições desta notícia serão apagados. A notícia continua na fila para você gerar outro.',
      acao: 'Descartar roteiro',
    });
    if (!ok) return;
    await run(async () => {
      await del(`/noticias/${selectedId}/roteiro`);
      await loadDetail(selectedId);
      toast('Roteiro descartado.');
    });
  }

  async function copy(): Promise<void> {
    const text = (detail?.roteiro?.frases ?? []).map(stripMarks).join(' ');
    try {
      await navigator.clipboard.writeText(text);
      toast('Roteiro copiado.');
    } catch {
      toastError('Não foi possível copiar. Selecione o texto e copie manualmente.');
    }
  }

  function step(delta: number): void {
    const next = visible[position - 1 + delta];
    if (next) void select(next.id);
  }

  const handlers = {
    review: () => advance('revisao', 'Enviado para revisão.'),
    approve,
    edit: startEdit,
    regenerate,
    copy,
    discard,
    generate,
    save,
    cancel: () => (editing = false),
    back: () => (view = 'fila'),
    step,
  };

  onMount(() => {
    search.placeholder = 'Buscar notícia ou fonte';
    void load();
  });
</script>

<svelte:head><title>Cabine — Letrimo</title></svelte:head>

<main class="app" id="main" data-view={view}>
  <PageHead title="Cabine">
    <Info id="i-cab-p"
      >Leia, ajuste e aprove cada roteiro antes de ir ao ar. Nada é publicado sem a sua aprovação.</Info
    >
  </PageHead>
  <div class="seg views" role="tablist" aria-label="Painel">
    <button role="tab" type="button" aria-selected={view === 'fila'} onclick={() => (view = 'fila')}
      >Fila<span class="n">{stories.length}</span></button
    >
    <button
      role="tab"
      type="button"
      aria-selected={view === 'roteiro'}
      onclick={() => (view = 'roteiro')}>Roteiro</button
    >
  </div>
  {#if loading === 'loading'}
    <div class="panel" style="padding:var(--s5)"><Skeleton rows={6} /></div>
  {:else if loading === 'error'}
    <ErrorNotice
      title="Não foi possível carregar a fila."
      text="A conexão caiu antes de a coleta terminar. Nada foi perdido."
      retry={load}
    />
  {:else if !stories.length}
    <div class="panel">
      <Empty
        title="A fila está limpa"
        text="Quando uma fonte da Pauta publicar algo novo, a notícia aparece aqui para você escrever o roteiro."
        ><a class="btn btn-sm" href="/pauta">Ver fontes</a></Empty
      >
    </div>
  {:else}
    <div class="cab">
      <StoryQueue
        {stories}
        {visible}
        {selectedId}
        bind:filter
        bind:order
        onselect={(id) => select(id)}
      />
      <section class="panel stage" aria-live="polite">
        {#if detailFailed}
          <ErrorNotice
            title="Não foi possível abrir a notícia."
            text="A conexão falhou. Nada foi perdido."
            retry={() => select(selectedId)}
          />
        {/if}
        {#if detail}
          <CabineStage
            bind:this={stage}
            story={detail}
            {position}
            total={visible.length}
            {editing}
            {generating}
            {busy}
            on={handlers}
          />
        {:else}
          <Empty
            title="Nenhuma notícia selecionada"
            text="Escolha uma notícia na fila para escrever o roteiro de 30 segundos."
          />
        {/if}
      </section>
    </div>
  {/if}
</main>
