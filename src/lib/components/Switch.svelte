<script lang="ts">
  let {
    checked,
    labelId,
    onchange,
    disabled = false,
  }: {
    checked: boolean;
    labelId: string;
    onchange: (value: boolean) => void;
    disabled?: boolean;
  } = $props();
</script>

<button
  type="button"
  class="switch"
  role="switch"
  aria-checked={checked}
  aria-labelledby={labelId}
  {disabled}
  onclick={() => onchange(!checked)}
></button>
