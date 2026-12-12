<script lang="ts">
  import { plural } from '$lib/format';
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
  <h2 id="e-h">Exportar</h2>
  <div class="exp-row">
    <div class="field">
      <label for="escopo">O que exportar</label>
      <SelectBox
        id="escopo"
        label="O que exportar"
        bind:value={scope}
        options={[
          { value: 'todos', label: `Todos os roteiros (${counts.todos})` },
          {
            value: 'aba',
            label: `Só a aba ${tab === 'fila' ? 'Para enviar' : 'Histórico'} (${counts.aba})`,
          },
          { value: 'item', label: `Só o item selecionado (${counts.item})` },
        ]}
      />
    </div>
    {#each [['csv', 'Baixar CSV'], ['md', 'Baixar Markdown']] as const as [format, label] (format)}
      {#if count}
        <a class="btn" href={href(format)} download
          >{label}<span class="n-exp"> · {plural(count, 'roteiro', 'roteiros')}</span></a
        >
      {:else}
        <button class="btn" type="button" disabled
          >{label}<span class="n-exp"> · 0 roteiros</span></button
        >
      {/if}
    {/each}
  </div>
</section>
