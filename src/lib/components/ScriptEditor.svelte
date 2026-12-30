<script lang="ts">
  import { untrack } from 'svelte';
  import { numberLabel } from '$lib/format';
  import { t } from '$lib/i18n';
  import { fieldMessage } from '$lib/i18n/server-text';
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
      error = fieldMessage(parsed.error.issues[0]?.message ?? '');
      return;
    }
    error = '';
    onsave(parsed.data.frases);
  }
</script>

<div class="edit-wrap">
  <p class="muted" style="margin-bottom:var(--s3);font-size:var(--fs-sm)">
    {t('editor.hint')}
  </p>
  {#each fields as _, i (i)}
    <div class="edit-line">
      <label class="label" for="f{i}">{t('editor.sentence', { n: i + 1 })}</label>
      <textarea class="textarea" id="f{i}" rows="2" bind:value={fields[i]} aria-describedby="h{i}"
      ></textarea>
      <span class="hint" id="h{i}"
        >{t('editor.words', {
          n: countWords(fields[i] ?? ''),
          seconds: numberLabel(sentenceSeconds(fields[i] ?? ''), 1),
        })}</span
      >
    </div>
  {/each}
</div>
<p class="fit" class:pill-bad={total > 30}>
  {t(total <= 30 ? 'editor.fits' : 'editor.over', { n: Math.round(total) })}
</p>
{#if error}<p class="err" style="display:block;padding:0 var(--s5)" role="alert">{error}</p>{/if}
<div class="stage-actions">
  <button class="btn btn-primary" type="button" class:is-loading={busy} onclick={save}
    ><span class="btn-label">{t('editor.save')}</span></button
  >
  <button class="btn" type="button" onclick={oncancel}>{t('action.cancel')}</button>
</div>
