<script lang="ts">
  import { untrack } from 'svelte';
  import { countWords, sentenceSeconds, totalSeconds } from '$lib/shared/script';
  import { sentencesInput } from '$lib/shared/validators';

  let {
    sentences,
    onsave,
    oncancel,
    busy = false,
  }: {
    sentences: string[];
    onsave: (value: string[]) => void;
    oncancel: () => void;
    busy?: boolean;
  } = $props();
  let fields = $state<string[]>(untrack(() => [...sentences]));
  let error = $state('');
  const total = $derived(totalSeconds(fields));

  function save(): void {
    const parsed = sentencesInput.safeParse({ frases: fields });
    if (!parsed.success) {
      error = parsed.error.issues[0]?.message ?? 'Confira as frases.';
      return;
    }
    error = '';
    onsave(parsed.data.frases);
  }
</script>

<div class="edit-wrap">
  <p class="muted" style="margin-bottom:var(--s3);font-size:var(--fs-sm)">
    Uma frase por campo. Marque o que a fonte não informa com [[colchetes duplos]].
  </p>
  {#each fields as _, i (i)}
    <div class="edit-line">
      <label class="label" for="f{i}">Frase {i + 1}</label>
      <textarea class="textarea" id="f{i}" rows="2" bind:value={fields[i]} aria-describedby="h{i}"
      ></textarea>
      <span class="hint" id="h{i}"
        >{countWords(fields[i] ?? '')} palavras · {sentenceSeconds(fields[i] ?? '')
          .toFixed(1)
          .replace('.', ',')} s</span
      >
    </div>
  {/each}
</div>
<p class="fit" class:pill-bad={total > 30}>
  {total <= 30
    ? `Total ${Math.round(total)} s, cabe nos 30 s.`
    : `Total ${Math.round(total)} s: passa de 30 s.`}
</p>
{#if error}<p class="err" style="display:block;padding:0 var(--s5)" role="alert">{error}</p>{/if}
<div class="stage-actions">
  <button class="btn btn-primary" type="button" class:is-loading={busy} onclick={save}
    ><span class="btn-label">Salvar edição</span></button
  >
  <button class="btn" type="button" onclick={oncancel}>Cancelar</button>
</div>
