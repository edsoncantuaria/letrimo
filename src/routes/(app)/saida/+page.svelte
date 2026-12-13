<script lang="ts">
  import { onMount } from 'svelte';
  import { del, errorMessage, get, post } from '$lib/api';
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
  import { confirmar, matchesSearch, search, toast } from '$lib/ui.svelte';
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

  async function load(): Promise<void> {
    try {
      data = await get<Output>('/saida');
      loading = 'ready';
    } catch {
      loading = 'error';
    }
  }

  async function act(item: OutputItem, task: () => Promise<void>): Promise<void> {
    busyId = item.id;
    try {
      await task();
      await load();
    } catch (error) {
      toast(errorMessage(error));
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
      toast(
        result.resultado === 'ok'
          ? `Enviado para ${data.canal?.canal}.`
          : 'O Telegram recusou o envio. Veja o motivo no histórico.',
      );
    });
  }

  async function schedule(when: number): Promise<void> {
    const item = scheduleTarget;
    if (!item) return;
    await act(item, async () => {
      await post(`/saida/${item.id}/agendar`, { quando: when });
      toast('Envio agendado.');
    });
  }

  async function cancelSchedule(item: OutputItem): Promise<void> {
    const ok = await confirmar({
      titulo: 'Cancelar o agendamento?',
      texto:
        'O roteiro volta para “Aprovado, pronto para enviar” e nada é publicado no horário marcado.',
      acao: 'Cancelar agendamento',
      perigo: false,
    });
    if (ok)
      await act(item, async () => {
        await post(`/saida/${item.id}/cancelar-agendamento`);
        toast('Agendamento cancelado.');
      });
  }

  async function remove(item: OutputItem): Promise<void> {
    const ok = await confirmar({
      titulo: 'Remover da fila de envio?',
      texto: 'O roteiro volta para a revisão na Cabine. Você aprova de novo quando quiser enviar.',
      acao: 'Remover da fila',
    });
    if (ok)
      await act(item, async () => {
        await del(`/saida/${item.id}`);
        toast('Removido da fila de envio.');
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
    search.placeholder = 'Buscar título ou fonte';
    void load();
  });
</script>

<svelte:head><title>Saída — Vozin</title></svelte:head>

<main class="app" id="main">
  <PageHead title="Saída">
    <Info id="i-saida-p"
      >Só entram aqui roteiros aprovados na Cabine. Você escolhe enviar agora ou agendar.</Info
    >
  </PageHead>
  <div class="two">
    <div class="col">
      <section class="panel" aria-labelledby="s-h">
        <div class="toolbar">
          <h2 id="s-h" class="sr">Publicações</h2>
          <div class="seg" role="tablist" aria-label="Lista" style="margin:0">
            <button
              role="tab"
              type="button"
              aria-selected={tab === 'fila'}
              onclick={() => (tab = 'fila')}
              >Para enviar<span class="n">{data.fila.length}</span></button
            >
            <button
              role="tab"
              type="button"
              aria-selected={tab === 'historico'}
              onclick={() => (tab = 'historico')}
              >Histórico<span class="n">{data.historico.length}</span></button
            >
          </div>
        </div>
        {#if loading === 'loading'}
          <div style="padding:var(--s4)"><Skeleton rows={5} /></div>
        {:else if loading === 'error'}
          <div style="margin:var(--s4)">
            <ErrorNotice
              title="Não foi possível carregar a saída."
              text="Nada foi enviado. Confira a conexão e tente de novo."
              retry={load}
            />
          </div>
        {:else if !items.length}
          {#if tab === 'fila'}
            <Empty
              title="Nada esperando envio"
              text="Quando você aprovar um roteiro na Cabine, ele aparece aqui para enviar agora ou agendar."
              ><a class="btn btn-sm" href="/cabine">Ir para a Cabine</a></Empty
            >
          {:else}
            <Empty
              title="Sem envios ainda"
              text="O histórico mostra cada publicação, com o horário e o resultado."
            />
          {/if}
        {:else if !visible.length}
          <Empty
            title="Nada com “{search.q}”"
            text="Limpe a busca para ver todos os envios desta aba."
          />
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
    toast(`Canal conectado: ${c.canal}.`);
  }}
/>
<ScheduleDialog bind:open={scheduleOpen} onschedule={schedule} />
