<script lang="ts">
  import { localInputToMs, toLocalInput, tomorrowAtNine } from '$lib/format';
  import { t } from '$lib/i18n';
  import Dialog from './Dialog.svelte';
  import DateTimeField from './DateTimeField.svelte';

  let {
    open = $bindable(false),
    onschedule,
  }: { open: boolean; onschedule: (when: number) => Promise<void> | void } = $props();
  let value = $state('');
  let error = $state('');
  let busy = $state(false);

  $effect(() => {
    if (open) {
      value = toLocalInput(tomorrowAtNine(Date.now()));
      error = '';
    }
  });

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const when = localInputToMs(value);
    if (Number.isNaN(when) || when <= Date.now()) {
      error = t('valid.future');
      return document.getElementById('quando')?.focus();
    }
    busy = true;
    try {
      await onschedule(when);
      open = false;
    } finally {
      busy = false;
    }
  }
</script>

<Dialog bind:open titleId="ma-t">
  <form class="modal-in" onsubmit={submit} novalidate>
    <h2 id="ma-t">{t('schedule.title')}</h2>
    <div class="field" class:has-err={!!error}>
      <label for="quando">{t('schedule.when')}</label>
      <DateTimeField id="quando" bind:value invalid={!!error} />
      <span class="err" role={error ? 'alert' : undefined}>{error}</span>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn" onclick={() => (open = false)}>{t('action.cancel')}</button>
      <button type="submit" class="btn btn-primary" class:is-loading={busy}
        ><span class="btn-label">{t('schedule.submit')}</span></button
      >
    </div>
  </form>
</Dialog>
