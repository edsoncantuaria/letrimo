<script lang="ts">
  let {
    title,
    text,
    children,
  }: { title: string; text: string; children?: import('svelte').Snippet } = $props();
</script>

<div class="empty">
  <div class="rule"></div>
  <h3>{title}</h3>
  <p>{text}</p>
  {#if children}{@render children()}{/if}
</div>
