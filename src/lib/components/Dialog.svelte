<script lang="ts" module>
  let locks = 0;

  function lock(): () => void {
    if (locks++ === 0) document.body.style.overflow = 'hidden';
    return () => {
      if (--locks === 0) document.body.style.overflow = '';
    };
  }
</script>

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
  let mounted = $state(false);

  $effect(() => {
    if (!dialog || !open) {
      const leaving = setTimeout(() => (mounted = false), 140);
      return () => clearTimeout(leaving);
    }
    const origin = document.activeElement as HTMLElement | null;
    const element = dialog;
    mounted = true;
    if (!element.open) element.showModal();
    const unlock = lock();
    return () => {
      unlock();
      if (element.open) element.close();
      if (origin?.isConnected) origin.focus();
    };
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
  {#if open || mounted}{@render children()}{/if}
</dialog>
