<script lang="ts">
  import '$lib/styles/letrimo.css';
  import '$lib/styles/prompter.css';
  import ConfirmHost from '$lib/components/ConfirmHost.svelte';
  import Toast from '$lib/components/Toast.svelte';

  let { children } = $props();
</script>

{@render children()}
<Toast />
<ConfirmHost />
