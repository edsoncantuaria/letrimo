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
  import { t, tn } from '$lib/i18n';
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
      toast(t('cabine.generated'));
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
      titulo: t('cabine.regenTitle'),
      texto: t(queued ? 'cabine.regenQueued' : 'cabine.regenText'),
      acao: t('cabine.regenerate'),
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
        titulo: tn('cabine.approveGaps', gaps.length),
        texto: t('cabine.approveGapsText', { gaps: gaps.join('; ') }),
        acao: t('cabine.approveAnyway'),
        perigo: false,
      });
      if (!ok) return;
    }
    await advance('aprovar', t('cabine.approved'));
  }

  async function startEdit(): Promise<void> {
    if (detail?.status === 'aprovado') {
      const ok = await confirmar({
        titulo: t('cabine.editApprovedTitle'),
        texto: t('cabine.editApprovedText'),
        acao: t('stage.edit'),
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
      toast(t('cabine.saved'));
    });

  async function discard(): Promise<void> {
    const ok = await confirmar({
      titulo: t('cabine.discardTitle'),
      texto: t('cabine.discardText'),
      acao: t('cabine.discard'),
    });
    if (!ok) return;
    await run(async () => {
      await del(`/noticias/${selectedId}/roteiro`);
      await loadDetail(selectedId);
      toast(t('cabine.discarded'));
    });
  }

  async function copy(): Promise<void> {
    const text = (detail?.roteiro?.frases ?? []).map(stripMarks).join(' ');
    try {
      await navigator.clipboard.writeText(text);
      toast(t('cabine.copied'));
    } catch {
      toastError(t('cabine.copyFail'));
    }
  }

  function step(delta: number): void {
    const next = visible[position - 1 + delta];
    if (next) void select(next.id);
  }

  const handlers = {
    review: () => advance('revisao', t('cabine.sentReview')),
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
    search.placeholder = t('cabine.search');
    void load();
  });
</script>

<svelte:head><title>{t('nav.cabine')} — Letrimo</title></svelte:head>

<main class="app" id="main" data-view={view}>
  <PageHead title={t('nav.cabine')}>
    <Info id="i-cab-p">{t('cabine.info')}</Info>
  </PageHead>
  <div class="seg views" role="tablist" aria-label={t('cabine.panel')}>
    <button role="tab" type="button" aria-selected={view === 'fila'} onclick={() => (view = 'fila')}
      >{t('cabine.queueTab')}<span class="n">{stories.length}</span></button
    >
    <button
      role="tab"
      type="button"
      aria-selected={view === 'roteiro'}
      onclick={() => (view = 'roteiro')}>{t('cabine.scriptTab')}</button
    >
  </div>
  {#if loading === 'loading'}
    <div class="panel" style="padding:var(--s5)"><Skeleton rows={6} /></div>
  {:else if loading === 'error'}
    <ErrorNotice title={t('cabine.loadFail')} text={t('cabine.loadFailText')} retry={load} />
  {:else if !stories.length}
    <div class="panel">
      <Empty title={t('cabine.emptyTitle')} text={t('cabine.emptyText')}
        ><a class="btn btn-sm" href="/pauta">{t('cabine.viewSources')}</a></Empty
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
            title={t('cabine.openFail')}
            text={t('cabine.openFailText')}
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
          <Empty title={t('cabine.noneTitle')} text={t('cabine.noneText')} />
        {/if}
      </section>
    </div>
  {/if}
</main>
