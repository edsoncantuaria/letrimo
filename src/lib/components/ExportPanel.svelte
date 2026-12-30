<script lang="ts">
  import { t, tn } from '$lib/i18n';
  import SelectBox from './SelectBox.svelte';

  let {
    total,
    tabCount,
    tab,
    selectedId,
  }: { total: number; tabCount: number; tab: 'fila' | 'historico'; selectedId: string } = $props();
  let scope = $state<'todos' | 'aba' | 'item'>('todos');
  const counts = $derived({ todos: total, aba: tabCount, item: selectedId ? 1 : 0 });
  const count = $derived(counts[scope]);
  const href = (format: 'csv' | 'md'): string =>
    `/api/exportar?formato=${format}&escopo=${scope}&aba=${tab}${scope === 'item' ? `&item=${selectedId}` : ''}`;
</script>

<section class="panel panel-pad export" aria-labelledby="e-h">
  <h2 id="e-h">{t('export.title')}</h2>
  <div class="exp-row">
    <div class="field">
      <label for="escopo">{t('export.what')}</label>
      <SelectBox
        id="escopo"
        label={t('export.what')}
        bind:value={scope}
        options={[
          { value: 'todos', label: t('export.all', { n: counts.todos }) },
          {
            value: 'aba',
            label: t('export.tab', {
              tab: t(tab === 'fila' ? 'saida.tabQueue' : 'saida.tabHistory'),
              n: counts.aba,
            }),
          },
          { value: 'item', label: t('export.item', { n: counts.item }) },
        ]}
      />
    </div>
    {#each [['csv', t('export.csv')], ['md', t('export.md')]] as const as [format, label] (format)}
      {#if count}
        <a class="btn" href={href(format)} download
          >{label}<span class="n-exp"> · {tn('export.scripts', count)}</span></a
        >
      {:else}
        <button class="btn" type="button" disabled
          >{label}<span class="n-exp"> · {tn('export.scripts', 0)}</span></button
        >
      {/if}
    {/each}
  </div>
</section>
