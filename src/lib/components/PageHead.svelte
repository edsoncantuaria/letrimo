<script lang="ts">
  let {
    title,
    children,
    aside,
  }: { title: string; children?: import('svelte').Snippet; aside?: import('svelte').Snippet } =
    $props();
</script>

<div class="page-head">
  <h1>{title}</h1>
  {#if children}{@render children()}{/if}
  {#if aside}{@render aside()}{/if}
</div>
