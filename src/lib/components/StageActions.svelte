<script lang="ts">
  import type { StoryDto } from '$server/services/stories';
  import Menu, { type MenuItem } from './Menu.svelte';

  export interface StageHandlers {
    review: () => void;
    approve: () => void;
    edit: () => void;
    regenerate: () => void;
    copy: () => void;
    discard: () => void;
  }

  let { story, busy, on }: { story: StoryDto; busy: boolean; on: StageHandlers } = $props();
  const published = $derived(story.status === 'publicado');
  const menu = $derived<MenuItem[]>(
    published
      ? [{ label: 'Copiar roteiro', onselect: on.copy }]
      : [
          { label: 'Editar frases', onselect: on.edit, class: 'only-m' },
          { label: 'Gerar de novo', onselect: on.regenerate, class: 'only-m' },
          { label: 'Copiar roteiro', onselect: on.copy },
          { sep: true, label: '' },
          { label: 'Descartar roteiro', onselect: on.discard, danger: true },
        ],
  );
</script>

<div class="head-actions">
  {#if story.status === 'rascunho'}
    <button class="btn btn-primary" type="button" class:is-loading={busy} onclick={on.review}
      ><span class="btn-label">Enviar para revisão</span></button
    >
  {:else if story.status === 'revisao'}
    <button class="btn btn-primary" type="button" class:is-loading={busy} onclick={on.approve}
      ><span class="btn-label">Aprovar roteiro</span></button
    >
  {:else if story.status === 'aprovado'}
    <a class="btn btn-primary" href="/saida">Ir para a Saída</a>
  {:else if story.status === 'falha'}
    <a class="btn btn-primary" href="/saida">Tentar de novo na Saída</a>
  {:else if published}
    <a class="btn" href="/saida">Ver na Saída</a>
  {/if}
  {#if !published}
    <button class="btn hide-m" type="button" onclick={on.edit}>Editar frases</button>
    <button class="btn hide-m" type="button" onclick={on.regenerate}>Gerar de novo</button>
  {/if}
  <Menu items={menu} label="Mais ações do roteiro" up />
</div>
