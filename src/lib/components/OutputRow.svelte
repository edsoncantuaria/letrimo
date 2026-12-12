<script lang="ts">
  import { shortName, whenLabel } from '$lib/format';
  import type { OutputItem } from '$server/services/publishing';
  import Menu, { type MenuItem } from './Menu.svelte';

  export interface RowHandlers {
    pick: () => void;
    send: () => void;
    schedule: () => void;
    cancel: () => void;
    remove: () => void;
  }

  let {
    item,
    current,
    busy,
    history,
    on,
  }: { item: OutputItem; current: boolean; busy: boolean; history: boolean; on: RowHandlers } =
    $props();
  const scheduled = $derived(item.status === 'agendado');
  const back: MenuItem = $derived({
    label: 'Voltar para a Cabine',
    href: `/cabine?noticia=${item.noticiaId}`,
  });
  const menu = $derived<MenuItem[]>(
    scheduled
      ? [
          { label: 'Reagendar', onselect: on.schedule },
          back,
          { sep: true, label: '' },
          { label: 'Remover da fila de envio', danger: true, onselect: on.remove },
        ]
      : [
          back,
          { sep: true, label: '' },
          { label: 'Remover da fila de envio', danger: true, onselect: on.remove },
        ],
  );
</script>

<li class="row out-row" aria-current={current}>
  <div class="row-main">
    <button
      type="button"
      class="pick"
      onclick={on.pick}
      aria-label="Mostrar na prévia do Telegram: {item.titulo}"
    >
      <span class="row-title">{item.titulo}</span>
      <span class="row-meta">
        {shortName(item.fonteNome)} ·
        {#if history}{item.enviadoEm ? whenLabel(item.enviadoEm) : ''}
        {:else if scheduled}<span class="pill pill-wait"
            >Agendado para {item.agendadoPara ? whenLabel(item.agendadoPara) : ''}</span
          >
        {:else}<span class="pill pill-aprovado">Aprovado, pronto para enviar</span>{/if}
        {#if current}· <strong class="on-prev">Na prévia</strong>{:else}· <span class="ver-prev"
            >Ver na prévia</span
          >{/if}
      </span>
      {#if history}
        <span class="out-note">
          {#if item.status === 'publicado'}<span class="pill pill-publicado">Publicado</span>
            Enviado ao Telegram · mensagem {item.mensagem}
          {:else}<span class="pill pill-bad">Falhou</span> Falha: {item.erro}{/if}
        </span>
      {/if}
    </button>
  </div>
  <div class="out-actions">
    {#if history}
      {#if item.status === 'falha'}
        <button class="btn btn-sm" type="button" class:is-loading={busy} onclick={on.send}
          ><span class="btn-label">Tentar de novo</span></button
        >
      {/if}
    {:else}
      <button class="btn btn-primary btn-sm" type="button" class:is-loading={busy} onclick={on.send}
        ><span class="btn-label">Enviar agora</span></button
      >
      {#if scheduled}
        <button class="btn btn-sm" type="button" onclick={on.cancel}>Cancelar agendamento</button>
      {:else}
        <button class="btn btn-sm" type="button" onclick={on.schedule}>Agendar</button>
      {/if}
      <Menu items={menu} label="Mais ações de {shortName(item.titulo, 40)}" />
    {/if}
  </div>
</li>
