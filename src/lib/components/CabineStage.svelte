<script lang="ts">
  import { matchOriginal, splitOriginal } from '$lib/shared/script';
  import type { StoryDto } from '$server/services/stories';
  import OriginalText from './OriginalText.svelte';
  import Prompter from './Prompter.svelte';
  import ReviewNote from './ReviewNote.svelte';
  import ScriptEditor from './ScriptEditor.svelte';
  import Skeleton from './Skeleton.svelte';
  import StageActions, { type StageHandlers } from './StageActions.svelte';
  import StageHead from './StageHead.svelte';
  import StoryDetails from './StoryDetails.svelte';

  interface Props {
    story: StoryDto;
    position: number;
    total: number;
    editing: boolean;
    generating: boolean;
    busy: boolean;
    on: StageHandlers & {
      generate: () => void;
      save: (value: string[]) => void;
      cancel: () => void;
      back: () => void;
      step: (delta: number) => void;
    };
  }

  let { story, position, total, editing, generating, busy, on }: Props = $props();
  let prompter: ReturnType<typeof Prompter> | undefined = $state();
  let shown = $state<'roteiro' | 'original'>('roteiro');
  let activeSentence = $state(-1);
  const sentences = $derived(story.roteiro?.frases ?? []);
  const original = $derived(splitOriginal(story.original ?? ''));
  const highlight = $derived(
    activeSentence < 0 ? -1 : matchOriginal(sentences[activeSentence] ?? '', original),
  );

  $effect(() => {
    void story.id;
    shown = 'roteiro';
  });

  function showGap(): void {
    shown = 'roteiro';
    queueMicrotask(() => prompter?.showGap());
  }

  /** Chamado pelo pai depois de gerar: começa a leitura em ritmo real. */
  export function startReading(): void {
    prompter?.playFromStart();
  }
</script>

<StageHead {story} {position} {total} onback={on.back} onstep={on.step} />
{#if generating}
  <div class="gen" role="status">
    <strong>Lendo a matéria em {story.fonteNome}…</strong><Skeleton rows={5} />
  </div>
{:else if editing && story.roteiro}
  <ScriptEditor {sentences} onsave={on.save} oncancel={on.cancel} {busy} />
{:else if story.roteiro}
  <ReviewNote {story} ongap={showGap} bind:shown />
  <StageActions {story} {busy} {on} />
  <div class="work" data-mostra={shown}>
    <Prompter bind:this={prompter} {sentences} onactive={(i) => (activeSentence = i)} />
    <OriginalText text={story.original ?? ''} link={story.link} {highlight} />
  </div>
  <StoryDetails {story} />
{:else}
  <div class="work" data-mostra="roteiro">
    <div class="work-l">
      <div class="prompter">
        <div class="blank">
          <p>
            Esta notícia ainda não tem roteiro. O Vozin lê a matéria na fonte e escreve cinco frases
            para 30 segundos, citando a fonte e marcando o que ela não informa.
          </p>
          <button
            class="btn btn-primary"
            type="button"
            class:is-loading={busy}
            onclick={on.generate}><span class="btn-label">Gerar roteiro</span></button
          >
        </div>
      </div>
    </div>
    <OriginalText text={story.original ?? ''} link={story.link} />
  </div>
{/if}
