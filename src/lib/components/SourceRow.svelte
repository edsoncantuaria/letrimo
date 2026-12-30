<script lang="ts">
  import { everyLabel, shortName, whenLabel } from '$lib/format';
  import { t, tn } from '$lib/i18n';
  import { storedError } from '$lib/i18n/server-text';
  import type { SourceDto } from '$server/services/sources';
  import Menu from './Menu.svelte';
  import Switch from './Switch.svelte';

  let {
    source,
    busy = false,
    ontoggle,
    oncollect,
    onremove,
  }: {
    source: SourceDto;
    busy?: boolean;
    ontoggle: (value: boolean) => void;
    oncollect: () => void;
    onremove: () => void;
  } = $props();
  const down = $derived(source.ok === false);
  const short = $derived(shortName(source.nome));
</script>

<li class="row src-row">
  <span class="src-avatar" aria-hidden="true">{source.nome.trim().slice(0, 1).toUpperCase()}</span>
  <div class="row-main">
    <div class="row-title">{source.nome}</div>
    <div class="src-url">{source.url}</div>
    <div class="src-facts">
      {#if down}<span class="pill pill-bad">{t('source.down')}</span>
      {:else if !source.ativa}<span class="pill pill-idle">{t('source.paused')}</span>
      {:else if source.ok === null}<span class="pill pill-idle">{t('source.waiting')}</span>
      {:else}<span class="pill pill-ok">{t('source.collecting')}</span>{/if}
      <span>{t('source.every', { interval: everyLabel(source.cadaMinutos) })}</span>
      <span
        >{source.ultimaColeta
          ? t('source.last', { when: whenLabel(source.ultimaColeta) })
          : t('source.never')}</span
      >
      <span>{tn('source.items', source.itens)}</span>
    </div>
    {#if down}
      <div class="src-err">
        <span>{storedError(source.erro)} {t('source.kept')}</span>
        <button class="btn btn-sm" type="button" class:is-loading={busy} onclick={oncollect}
          ><span class="btn-label">{t('source.tryNow')}</span></button
        >
      </div>
    {/if}
  </div>
  <div class="src-side">
    <span class="sw-l" aria-hidden="true"
      >{source.ativa ? t('source.enabled') : t('source.paused')}</span
    >
    <span id="sw-{source.id}" class="sr"
      >{t(down ? 'source.fetchDown' : 'source.fetch', { name: short })}</span
    >
    <Switch checked={source.ativa} labelId="sw-{source.id}" onchange={ontoggle} />
    <Menu
      label={t('source.actions', { name: short })}
      items={[
        { label: t('source.fetchNow'), onselect: oncollect },
        { sep: true, label: '' },
        { label: t('pauta.remove'), danger: true, onselect: onremove },
      ]}
    />
  </div>
</li>
