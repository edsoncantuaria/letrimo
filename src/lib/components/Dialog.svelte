<script lang="ts">
  let {
    open = $bindable(false),
    titleId,
    role = 'dialog',
    drawer = false,
    onclose,
    children,
  }: {
    open: boolean;
    titleId: string;
    role?: 'dialog' | 'alertdialog';
    drawer?: boolean;
    onclose?: () => void;
    children: import('svelte').Snippet;
  } = $props();
  let dialog: HTMLDialogElement | undefined = $state();

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  class="modal"
  class:drawer
  bind:this={dialog}
  {role}
  aria-labelledby={titleId}
  onclose={() => {
    open = false;
    onclose?.();
  }}
>
  {#if open}{@render children()}{/if}
</dialog>
