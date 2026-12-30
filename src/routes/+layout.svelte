<script lang="ts">
  import '$lib/styles/letrimo.css';
  import '$lib/styles/prompter.css';
  import ConfirmHost from '$lib/components/ConfirmHost.svelte';
  import Toast from '$lib/components/Toast.svelte';
  import { setLang } from '$lib/i18n';
  import { untrack } from 'svelte';

  let { data, children } = $props();
  // Antes dos filhos renderizarem; a troca de idioma recarrega a página.
  untrack(() => setLang(data.lang));
</script>

{@render children()}
<Toast />
<ConfirmHost />
