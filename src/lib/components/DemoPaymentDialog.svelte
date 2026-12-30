<script lang="ts">
  import { lang } from '$lib/i18n';
  import { DEMO_PAYMENT } from '$lib/shared/demo-payment';
  import Dialog from './Dialog.svelte';

  let { open = $bindable(false), onproceed }: { open: boolean; onproceed: () => void } = $props();
  const text = DEMO_PAYMENT[lang()];

  function proceed(): void {
    open = false;
    onproceed();
  }
</script>

<Dialog bind:open titleId="demo-pay-t">
  <div class="modal-in">
    <h2 id="demo-pay-t">{text.title}</h2>
    <p>{text.text}</p>
    <ul class="demo-list">
      {#each text.items as item (item)}<li>{item}</li>{/each}
    </ul>
    <div class="modal-actions">
      <button type="button" class="btn" onclick={() => (open = false)}>{text.cancel}</button>
      <button type="button" class="btn btn-primary" onclick={proceed}>{text.proceed}</button>
    </div>
  </div>
</Dialog>
