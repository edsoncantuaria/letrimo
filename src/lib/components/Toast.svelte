<script lang="ts">
  import { toastState } from '$lib/ui.svelte';
</script>

<div class="toast" class:on={toastState.on} role="status" aria-live="polite">
  {toastState.message}
</div>
