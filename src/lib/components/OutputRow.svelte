<script lang="ts">
  import { shortName, whenLabel } from '$lib/format';
  import { t } from '$lib/i18n';
  import { storedError } from '$lib/i18n/server-text';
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
    label: t('row.back'),
    href: `/cabine?noticia=${item.noticiaId}`,
  });
  const menu = $derived<MenuItem[]>(
    scheduled
      ? [
          { label: t('row.reschedule'), onselect: on.schedule },
          back,
          { sep: true, label: '' },
          { label: t('row.remove'), danger: true, onselect: on.remove },
        ]
      : [
          back,
          { sep: true, label: '' },
          { label: t('row.remove'), danger: true, onselect: on.remove },
        ],
  );
</script>

<li class="row out-row" aria-current={current}>
  <div class="row-main">
    <button
      type="button"
      class="pick"
      onclick={on.pick}
      aria-label={t('row.preview', { title: item.titulo })}
    >
      <span class="row-title">{item.titulo}</span>
      <span class="row-meta">
        {shortName(item.fonteNome)} ·
        {#if history}{item.enviadoEm ? whenLabel(item.enviadoEm) : ''}
        {:else if scheduled}<span class="pill pill-wait"
            >{t('row.scheduledFor', {
              when: item.agendadoPara ? whenLabel(item.agendadoPara) : '',
            })}</span
          >
        {:else}<span class="pill pill-aprovado">{t('row.ready')}</span>{/if}
        {#if current}· <strong class="on-prev">{t('row.inPreview')}</strong>{:else}· <span
            class="ver-prev">{t('row.seePreview')}</span
          >{/if}
      </span>
      {#if history}
        <span class="out-note">
          {#if item.status === 'publicado'}<span class="pill pill-publicado"
              >{t('status.publicado')}</span
            >
            {t('row.sentMessage', { id: item.mensagem ?? '' })}
          {:else}<span class="pill pill-bad">{t('row.failed')}</span>
            {t('row.failure', { reason: storedError(item.erro) })}{/if}
        </span>
      {/if}
    </button>
  </div>
  <div class="out-actions">
    {#if history}
      {#if item.status === 'falha'}
        <button class="btn btn-sm" type="button" class:is-loading={busy} onclick={on.send}
          ><span class="btn-label">{t('row.tryAgain')}</span></button
        >
      {/if}
    {:else}
      <button class="btn btn-primary btn-sm" type="button" class:is-loading={busy} onclick={on.send}
        ><span class="btn-label">{t('row.sendNow')}</span></button
      >
      {#if scheduled}
        <button class="btn btn-sm" type="button" onclick={on.cancel}
          >{t('saida.cancelSchedule')}</button
        >
      {:else}
        <button class="btn btn-sm" type="button" onclick={on.schedule}>{t('row.schedule')}</button>
      {/if}
      <Menu items={menu} label={t('row.more', { title: shortName(item.titulo, 40) })} />
    {/if}
  </div>
</li>
