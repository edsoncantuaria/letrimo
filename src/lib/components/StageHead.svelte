<script lang="ts">
  import { shortName, whenLabel } from '$lib/format';
  import type { StoryDto } from '$server/services/stories';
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
    <h2>{story.titulo}</h2>
    <div class="meta">
      <Pill status={story.status} /><span>{shortName(story.fonteNome)}</span><span
        >{whenLabel(story.hora)}</span
      >
    </div>
  </div>
</div>
