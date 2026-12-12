<script lang="ts">
  import { everyLabel, plural, shortName, whenLabel } from '$lib/format';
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
      {#if down}<span class="pill pill-bad">Fora do ar</span>
      {:else if !source.ativa}<span class="pill pill-idle">Pausada</span>
      {:else if source.ok === null}<span class="pill pill-idle">Aguardando a primeira coleta</span>
      {:else}<span class="pill pill-ok">Coletando</span>{/if}
      <span>a cada {everyLabel(source.cadaMinutos)}</span>
      <span
        >{source.ultimaColeta
          ? `última coleta ${whenLabel(source.ultimaColeta)}`
          : 'ainda não coletada'}</span
      >
      <span>{plural(source.itens, 'notícia', 'notícias')}</span>
    </div>
    {#if down}
      <div class="src-err">
        <span>{source.erro} As notícias já coletadas continuam na fila.</span>
        <button class="btn btn-sm" type="button" class:is-loading={busy} onclick={oncollect}
          ><span class="btn-label">Tentar agora</span></button
        >
      </div>
    {/if}
  </div>
  <div class="src-side">
    <span class="sw-l" aria-hidden="true">{source.ativa ? 'Ligada' : 'Pausada'}</span>
    <span id="sw-{source.id}" class="sr"
      >Coletar {short}{down ? ' (ligada, mas a fonte está fora do ar)' : ''}</span
    >
    <Switch checked={source.ativa} labelId="sw-{source.id}" onchange={ontoggle} />
    <Menu
      label="Ações da fonte {short}"
      items={[
        { label: 'Coletar agora', onselect: oncollect },
        { sep: true, label: '' },
        { label: 'Remover fonte', danger: true, onselect: onremove },
      ]}
    />
  </div>
</li>
