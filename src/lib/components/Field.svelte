<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';

  let {
    id,
    label,
    value = $bindable(''),
    error = '',
    hint = '',
    type = 'text',
    ...rest
  }: {
    id: string;
    label: string;
    value: string;
    error?: string;
    hint?: string;
    type?: string;
  } & Omit<HTMLInputAttributes, 'value' | 'type' | 'id'> = $props();
</script>

<div class="field" class:has-err={!!error}>
  <label for={id}>{label}</label>
  <input
    class="input"
    {id}
    {type}
    bind:value
    aria-invalid={error ? 'true' : undefined}
    aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
    {...rest}
  />
  {#if hint && !error}<span class="hint" id="{id}-hint">{hint}</span>{/if}
  <span class="err" id="{id}-err" role={error ? 'alert' : undefined}>{error}</span>
</div>
