<script lang="ts">
  import { onMount } from 'svelte';
  import { del, errorMessage, get, isAbort, latest, patch, post } from '$lib/api';
  import Empty from '$lib/components/Empty.svelte';
  import ErrorNotice from '$lib/components/ErrorNotice.svelte';
  import Info from '$lib/components/Info.svelte';
  import NewsList from '$lib/components/NewsList.svelte';
  import PageHead from '$lib/components/PageHead.svelte';
  import PromptPanel from '$lib/components/PromptPanel.svelte';
  import Skeleton from '$lib/components/Skeleton.svelte';
  import SourceDialog from '$lib/components/SourceDialog.svelte';
  import SourceRow from '$lib/components/SourceRow.svelte';
  import { plural, shortName } from '$lib/format';
  import { confirmar, matchesSearch, search, toast, toastError } from '$lib/ui.svelte';
  import type { SourceDto } from '$server/services/sources';
  import '$lib/styles/pauta.css';

  interface Me {
    tom: string;
    limites: { fontes: number };
  }

  let status = $state<'loading' | 'error' | 'ready'>('loading');
  let sources = $state<SourceDto[]>([]);
  let me = $state<Me | null>(null);
  let adding = $state(false);
  let busyId = $state('');
  let tab = $state<'fontes' | 'pauta'>('fontes');
  const nextRead = latest();
  const visible = $derived(sources.filter((s) => matchesSearch(s.nome, s.url)));

  async function load(): Promise<void> {
    status = 'loading';
    const signal = nextRead();
    try {
      const [list, account] = await Promise.all([
        get<{ itens: SourceDto[] }>('/fontes', signal),
        get<Me>('/me', signal),
      ]);
      sources = list.itens;
      me = account;
      status = 'ready';
    } catch (error) {
      if (!isAbort(error)) status = 'error';
    }
  }

  async function refresh(): Promise<void> {
    try {
      sources = (await get<{ itens: SourceDto[] }>('/fontes', nextRead())).itens;
    } catch (error) {
      if (!isAbort(error)) toastError(errorMessage(error));
    }
  }

  function created(result: { fonte: SourceDto | null; novas: number; erro: string | null }): void {
    void refresh();
    if (result.erro)
      toastError('Fonte adicionada, mas o primeiro teste falhou. Veja o aviso na lista.');
    else toast(`Fonte adicionada. ${result.novas} notícias na fila.`);
  }

  async function toggle(source: SourceDto, ativa: boolean): Promise<void> {
    try {
      await patch(`/fontes/${source.id}`, { ativa });
      source.ativa = ativa;
      toast(ativa ? 'Coleta ligada.' : 'Coleta pausada.');
    } catch (error) {
      toastError(errorMessage(error));
    }
  }

  async function collect(source: SourceDto): Promise<void> {
    busyId = source.id;
    try {
      const result = await post<{ novas: number; erro: string | null }>(
        `/fontes/${source.id}/coletar`,
      );
      if (result.erro) toastError('Ainda fora do ar. Nova tentativa no próximo ciclo.');
      else toast(`Coleta concluída: ${result.novas} novas.`);
      await refresh();
    } catch (error) {
      toastError(errorMessage(error));
    } finally {
      busyId = '';
    }
  }

  async function remove(source: SourceDto): Promise<void> {
    const ok = await confirmar({
      titulo: `Remover “${shortName(source.nome)}”?`,
      texto:
        'O Letrimo para de coletar este feed. As notícias que já estão na fila, os roteiros escritos e o histórico de envios continuam onde estão.',
      acao: 'Remover fonte',
    });
    if (!ok) return;
    try {
      await del(`/fontes/${source.id}`);
      sources = sources.filter((s) => s.id !== source.id);
      toast('Fonte removida.');
    } catch (error) {
      toastError(errorMessage(error));
    }
  }

  onMount(() => {
    search.placeholder = 'Buscar fonte ou endereço';
    void load();
  });
</script>

<svelte:head><title>Pauta — Letrimo</title></svelte:head>

<main class="app" id="main">
  <PageHead title="Pauta">
    <Info id="i-pauta-p"
      >Escolha os feeds RSS que o Letrimo acompanha. Cada notícia nova vira um item na fila da
      Cabine.</Info
    >
  </PageHead>
  <div class="seg pauta-tabs" role="tablist" aria-label="Pauta">
    <button
      role="tab"
      type="button"
      aria-selected={tab === 'fontes'}
      onclick={() => (tab = 'fontes')}>Fontes</button
    >
    <button role="tab" type="button" aria-selected={tab === 'pauta'} onclick={() => (tab = 'pauta')}
      >Pauta</button
    >
  </div>
  <div class="two">
    {#if tab === 'pauta'}
      <section class="panel" aria-label="Notícias">
        <NewsList />
      </section>
    {:else}
      <section class="panel" aria-labelledby="f-h">
        <div class="toolbar">
          <div class="toolbar-head">
            <h2 id="f-h">Fontes RSS</h2>
            {#if status === 'ready'}
              <p class="muted num discrete-meta">
                {sources.length
                  ? plural(sources.length, 'fonte cadastrada', 'fontes cadastradas')
                  : 'Nenhuma fonte cadastrada'}
              </p>
            {/if}
          </div>
          <button class="btn btn-primary btn-sm" type="button" onclick={() => (adding = true)}
            >Adicionar fonte</button
          >
        </div>
        {#if status === 'loading'}
          <div style="padding:var(--s4)"><Skeleton rows={6} /></div>
        {:else if status === 'error'}
          <div style="margin:var(--s4)">
            <ErrorNotice
              title="Não foi possível listar as fontes."
              text="Verifique a conexão e tente de novo."
              retry={load}
            />
          </div>
        {:else if !sources.length}
          <Empty
            title="Nenhuma fonte ainda"
            text="Cole o endereço de um feed RSS e o Letrimo começa a trazer as notícias para a Cabine."
          >
            <button class="btn btn-primary btn-sm" type="button" onclick={() => (adding = true)}
              >Adicionar a primeira fonte</button
            >
          </Empty>
        {:else if !visible.length}
          <Empty
            title="Nenhuma fonte com “{search.q}”"
            text="Confira o nome ou o endereço do feed, ou limpe a busca."
          />
        {:else}
          <ul class="list">
            {#each visible as source (source.id)}
              <SourceRow
                {source}
                busy={busyId === source.id}
                ontoggle={(on) => toggle(source, on)}
                oncollect={() => collect(source)}
                onremove={() => remove(source)}
              />
            {/each}
          </ul>
        {/if}
      </section>
    {/if}
    {#if me}
      <PromptPanel
        tone={me.tom}
        usedSources={sources.length}
        maxSources={me.limites.fontes}
        onerror={toast}
      />
    {/if}
  </div>
</main>

<SourceDialog bind:open={adding} oncreated={created} />
