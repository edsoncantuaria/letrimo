<script lang="ts">
  import { shortName, whenLabel } from '$lib/format';
  import type { StoryDto } from '$server/services/stories';
  import Info from './Info.svelte';
  import Pill from './Pill.svelte';

  let {
    story,
    position,
    total,
    onback,
    onstep,
  }: {
    story: StoryDto;
    position: number;
    total: number;
    onback: () => void;
    onstep: (delta: number) => void;
  } = $props();

  const noGaps = $derived(
    Boolean(story.roteiro) &&
      (story.status === 'revisao' || story.status === 'rascunho') &&
      (story.roteiro?.lacunas?.length ?? 0) === 0,
  );
</script>

<nav class="stage-nav" aria-label="Fila de notícias">
  <button type="button" class="back" onclick={onback}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>Fila · {position >
    0
      ? `${position}/${total}`
      : total}
  </button>
  <span class="nav-pn">
    <button
      type="button"
      class="icon-btn"
      aria-label="Notícia anterior"
      disabled={position <= 1}
      onclick={() => onstep(-1)}
      ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg></button
    >
    <button
      type="button"
      class="icon-btn"
      aria-label="Próxima notícia"
      disabled={position < 1 || position >= total}
      onclick={() => onstep(1)}
      ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button
    >
  </span>
</nav>
<div class="stage-head">
  <div>
    <div class="stage-title-row">
      <h2>{story.titulo}</h2>
      {#if noGaps}
        <span class="gap-ok-badge">
          <span class="pill pill-ok">Sem lacunas</span>
          <Info id="i-sem-lacunas" label="Conferência sem lacunas"
            >Sem lacunas sinalizadas no roteiro. Confira as frases com o texto original antes de
            aprovar.</Info
          >
        </span>
      {/if}
    </div>
    <div class="meta">
      <Pill status={story.status} /><span>{shortName(story.fonteNome)}</span><span
        >{whenLabel(story.hora)}</span
      >
    </div>
  </div>
</div>
