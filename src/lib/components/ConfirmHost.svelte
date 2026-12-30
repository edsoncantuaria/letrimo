<script lang="ts">
  import { t } from '$lib/i18n';
  import { confirmState } from '$lib/ui.svelte';
  import Dialog from './Dialog.svelte';

  function answer(ok: boolean): void {
    const resolve = confirmState.resolve;
    confirmState.resolve = undefined;
    confirmState.open = false;
    resolve?.(ok);
  }
</script>

<Dialog
  bind:open={confirmState.open}
  titleId="confirm-t"
  role="alertdialog"
  onclose={() => answer(false)}
>
  <div class="modal-in">
    <h2 id="confirm-t">{confirmState.options.titulo}</h2>
    <p>{confirmState.options.texto}</p>
    <div class="modal-actions">
      <!-- svelte-ignore a11y_autofocus -->
      <button type="button" class="btn" autofocus onclick={() => answer(false)}
        >{t('action.cancel')}</button
      >
      <button
        type="button"
        class="btn {confirmState.options.perigo ? 'btn-danger' : 'btn-primary'}"
        onclick={() => answer(true)}>{confirmState.options.acao}</button
      >
    </div>
  </div>
</Dialog>
