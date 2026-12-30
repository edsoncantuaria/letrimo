<script lang="ts">
  import { passwordStrength } from '$lib/forms';
  import { t } from '$lib/i18n';

  let {
    id = 'senha',
    label = t('auth.password'),
    value = $bindable(''),
    error = '',
    autocomplete = 'new-password',
    showStrength = false,
  }: {
    id?: string;
    label?: string;
    value: string;
    error?: string;
    autocomplete?: 'new-password' | 'current-password';
    showStrength?: boolean;
  } = $props();
  let visible = $state(false);
  const strength = $derived(passwordStrength(value));
</script>

<div class="field" class:has-err={!!error}>
  <label for={id}>{label}</label>
  <div class="pw">
    <input
      class="input"
      {id}
      type={visible ? 'text' : 'password'}
      bind:value
      {autocomplete}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={showStrength ? `${id}-forca ${id}-err` : `${id}-err`}
    />
    <button
      type="button"
      aria-pressed={visible}
      aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
      onclick={() => (visible = !visible)}>{visible ? t('auth.hide') : t('auth.show')}</button
    >
  </div>
  <span class="err" id="{id}-err" role={error ? 'alert' : undefined}>{error}</span>
  {#if showStrength}
    <div class="strength" id="{id}-forca" aria-live="polite">
      <div class="bar"><i style="transform:scaleX({strength.level / 4})"></i></div>
      <span>{strength.text}</span>
    </div>
  {/if}
</div>
