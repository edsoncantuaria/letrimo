<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import Dock from '$lib/components/Dock.svelte';
  import TopBar from '$lib/components/TopBar.svelte';
  import { search } from '$lib/ui.svelte';

  let { data, children } = $props();
  const current = $derived(page.url.pathname.split('/')[1] ?? '');

  afterNavigate(() => {
    search.q = '';
    search.placeholder = '';
  });
</script>

<TopBar {current} name={data.user?.name ?? ''} />
{@render children()}
<Dock {current} />
