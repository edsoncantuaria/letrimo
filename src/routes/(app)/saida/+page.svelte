<script lang="ts">
  import { onMount } from 'svelte';
  import { del, errorMessage, get, isAbort, latest, post } from '$lib/api';
  import ChannelDialog from '$lib/components/ChannelDialog.svelte';
  import ChannelPanel from '$lib/components/ChannelPanel.svelte';
  import Empty from '$lib/components/Empty.svelte';
  import ErrorNotice from '$lib/components/ErrorNotice.svelte';
  import ExportPanel from '$lib/components/ExportPanel.svelte';
  import Info from '$lib/components/Info.svelte';
  import OutputRow from '$lib/components/OutputRow.svelte';
  import PageHead from '$lib/components/PageHead.svelte';
  import ScheduleDialog from '$lib/components/ScheduleDialog.svelte';
  import Skeleton from '$lib/components/Skeleton.svelte';
  import { t } from '$lib/i18n';
  import { confirmar, matchesSearch, search, toast, toastError } from '$lib/ui.svelte';
  import type { ChannelDto } from '$server/services/channel';
  import type { OutputItem } from '$server/services/publishing';
  import '$lib/styles/pauta.css';
  import '$lib/styles/saida.css';

  interface Output {
    fila: OutputItem[];
    historico: OutputItem[];
    canal: ChannelDto | null;
    telegramConfigurado: boolean;
  }

  let loading = $state<'loading' | 'error' | 'ready'>('loading');
  let data = $state<Output>({ fila: [], historico: [], canal: null, telegramConfigurado: true });
  let tab = $state<'fila' | 'historico'>('fila');
  let selectedId = $state('');
  let busyId = $state('');
  let channelDialog = $state(false);
  let scheduleTarget = $state<OutputItem | null>(null);
  let scheduleOpen = $state(false);
  const items = $derived(tab === 'fila' ? data.fila : data.historico);
  const visible = $derived(items.filter((i) => matchesSearch(i.titulo, i.fonteNome, i.erro ?? '')));
  const selected = $derived(
    [...data.fila, ...data.historico].find((i) => i.id === selectedId) ?? items[0],
  );

  const nextRead = latest();

  async function load(): Promise<void> {
    try {
      data = await get<Output>('/saida', nextRead());
      loading = 'ready';
    } catch (error) {
      if (!isAbort(error)) loading = 'error';
    }
  }

  async function act(item: OutputItem, task: () => Promise<void>): Promise<void> {
    busyId = item.id;
    try {
      await task();
      await load();
    } catch (error) {
      toastError(errorMessage(error));
    } finally {
      busyId = '';
    }
  }

  async function send(item: OutputItem): Promise<void> {
    if (!data.canal) return void (channelDialog = true);
    await act(item, async () => {
      const result = await post<{ resultado: 'ok' | 'falha' }>(`/saida/${item.id}/enviar`);
      tab = 'historico';
      selectedId = item.id;
      if (result.resultado === 'ok') toast(t('saida.sentTo', { channel: data.canal?.canal ?? '' }));
      else toastError(t('saida.refused'));
    });
  }

  async function schedule(when: number): Promise<void> {
    const item = scheduleTarget;
    if (!item) return;
    await act(item, async () => {
      await post(`/saida/${item.id}/agendar`, { quando: when });
      toast(t('saida.scheduled'));
    });
  }

  async function cancelSchedule(item: OutputItem): Promise<void> {
    const ok = await confirmar({
      titulo: t('saida.cancelTitle'),
      texto: t('saida.cancelText'),
      acao: t('saida.cancelSchedule'),
      perigo: false,
    });
    if (ok)
      await act(item, async () => {
        await post(`/saida/${item.id}/cancelar-agendamento`);
        toast(t('saida.cancelled'));
      });
  }

  async function remove(item: OutputItem): Promise<void> {
    const ok = await confirmar({
      titulo: t('saida.removeTitle'),
      texto: t('saida.removeText'),
      acao: t('saida.removeAction'),
    });
    if (ok)
      await act(item, async () => {
        await del(`/saida/${item.id}`);
        toast(t('saida.removed'));
      });
  }

  const handlers = (item: OutputItem) => ({
    pick: () => (selectedId = item.id),
    send: () => send(item),
    schedule: () => {
      scheduleTarget = item;
      scheduleOpen = true;
    },
    cancel: () => cancelSchedule(item),
    remove: () => remove(item),
  });

  onMount(() => {
    search.placeholder = t('saida.search');
    void load();
  });
</script>

<svelte:head><title>{t('nav.saida')} — Letrimo</title></svelte:head>

<main class="app" id="main">
  <PageHead title={t('nav.saida')}>
    <Info id="i-saida-p">{t('saida.info')}</Info>
  </PageHead>
  <div class="two">
    <div class="col">
      <section class="panel" aria-labelledby="s-h">
        <div class="toolbar">
          <h2 id="s-h" class="sr">{t('saida.posts')}</h2>
          <div class="seg" role="tablist" aria-label={t('saida.list')} style="margin:0">
            <button
              role="tab"
              type="button"
              aria-selected={tab === 'fila'}
              onclick={() => (tab = 'fila')}>{t('saida.tabQueue')}</button
            >
            <button
              role="tab"
              type="button"
              aria-selected={tab === 'historico'}
              onclick={() => (tab = 'historico')}>{t('saida.tabHistory')}</button
            >
          </div>
        </div>
        {#if loading === 'loading'}
          <div style="padding:var(--s4)"><Skeleton rows={5} /></div>
        {:else if loading === 'error'}
          <div style="margin:var(--s4)">
            <ErrorNotice title={t('saida.loadFail')} text={t('saida.loadFailText')} retry={load} />
          </div>
        {:else if !items.length}
          {#if tab === 'fila'}
            <Empty title={t('saida.emptyQueue')} text={t('saida.emptyQueueText')}
              ><a class="btn btn-sm" href="/cabine">{t('saida.goBooth')}</a></Empty
            >
          {:else}
            <Empty title={t('saida.emptyHistory')} text={t('saida.emptyHistoryText')} />
          {/if}
        {:else if !visible.length}
          <Empty title={t('news.noMatch', { q: search.q })} text={t('saida.noMatchText')} />
        {:else}
          <ul class="list">
            {#each visible as item (item.id)}
              <OutputRow
                {item}
                current={selected?.id === item.id}
                busy={busyId === item.id}
                history={tab === 'historico'}
                on={handlers(item)}
              />
            {/each}
          </ul>
        {/if}
      </section>
      <ExportPanel
        total={data.fila.length + data.historico.length}
        tabCount={items.length}
        {tab}
        selectedId={selected?.id ?? ''}
      />
    </div>
    <ChannelPanel
      bind:channel={data.canal}
      item={selected}
      configured={data.telegramConfigurado}
      onconnect={() => (channelDialog = true)}
      onhashtags={() => load()}
    />
  </div>
</main>

<ChannelDialog
  bind:open={channelDialog}
  onconnected={(c) => {
    data.canal = c;
    toast(t('saida.connected', { channel: c.canal }));
  }}
/>
<ScheduleDialog bind:open={scheduleOpen} onschedule={schedule} />
