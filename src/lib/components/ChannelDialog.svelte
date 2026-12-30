<script lang="ts">
  import { ApiError, put } from '$lib/api';
  import { t } from '$lib/i18n';
  import { fieldMessage } from '$lib/i18n/server-text';
  import { channelInput } from '$lib/shared/validators';
  import type { ChannelDto } from '$server/services/channel';
  import Dialog from './Dialog.svelte';

  let {
    open = $bindable(false),
    onconnected,
  }: { open: boolean; onconnected: (channel: ChannelDto) => void } = $props();
  let handle = $state('');
  let error = $state('');
  let busy = $state(false);

  $effect(() => {
    if (open) {
      handle = '';
      error = '';
    }
  });

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const parsed = channelInput.safeParse({ canal: handle });
    if (!parsed.success) {
      error = fieldMessage(parsed.error.issues[0]?.message ?? '');
      return document.getElementById('canal-in')?.focus();
    }
    busy = true;
    error = '';
    try {
      onconnected(await put<ChannelDto>('/canal', parsed.data));
      open = false;
    } catch (failure) {
      error = failure instanceof ApiError ? failure.message : t('channelForm.failed');
    } finally {
      busy = false;
    }
  }
</script>

<Dialog bind:open titleId="mc-t">
  <form class="modal-in" onsubmit={submit} novalidate>
    <h2 id="mc-t">{t('channelForm.title')}</h2>
    <p>{t('channelForm.text')}</p>
    <div class="field" class:has-err={!!error}>
      <label for="canal-in">{t('channelForm.label')}</label>
      <input
        class="input"
        id="canal-in"
        bind:value={handle}
        autocomplete="off"
        placeholder={t('channelForm.placeholder')}
        aria-invalid={error ? 'true' : undefined}
      />
      <span class="err" role={error ? 'alert' : undefined}>{error}</span>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn" onclick={() => (open = false)}>{t('action.cancel')}</button>
      <button type="submit" class="btn btn-primary" class:is-loading={busy}
        ><span class="btn-label">{t('channel.connect')}</span></button
      >
    </div>
  </form>
</Dialog>
