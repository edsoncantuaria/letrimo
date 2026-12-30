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
  import Dialog from './Dialog.svelte';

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
  let detailsOpen = $state(false);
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
  <div class="work work-single" data-mostra={shown}>
    {#if shown === 'roteiro'}
      <Prompter bind:this={prompter} {sentences} onactive={(i) => (activeSentence = i)} />
    {:else}
      <OriginalText text={story.original ?? ''} link={story.link} {highlight} />
    {/if}
  </div>
  <div class="detail-bar">
    <button class="btn btn-sm" type="button" onclick={() => (detailsOpen = true)}
      >Detalhes e hashtags</button
    >
  </div>
  <Dialog bind:open={detailsOpen} titleId="story-details-title">
    <div class="modal-in">
      <h2 id="story-details-title">Detalhes do roteiro</h2>
      <StoryDetails {story} />
      <div class="modal-actions">
        <button class="btn" type="button" onclick={() => (detailsOpen = false)}>Fechar</button>
      </div>
    </div>
  </Dialog>
{:else}
  <div class="work" data-mostra="roteiro">
    <div class="work-l">
      <div class="prompter">
        <div class="blank">
          <p>
            Esta notícia ainda não tem roteiro. O Letrimo lê a matéria na fonte e escreve cinco
            frases para 30 segundos, citando a fonte e marcando o que ela não informa.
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
    {#if shown === 'original'}
      <OriginalText text={story.original ?? ''} link={story.link} />
    {:else}
      <button class="btn btn-sm" type="button" onclick={() => (shown = 'original')}
        >Ver texto original</button
      >
    {/if}
  </div>
{/if}
