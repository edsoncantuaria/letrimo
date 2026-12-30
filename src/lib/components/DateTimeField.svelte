<script lang="ts">
  import { intlLocale, t } from '$lib/i18n';
  import { fitViewport, popIn, popOut } from '$lib/motion';
  import Icon from './Icon.svelte';

  /** Data e hora próprios (calendário + hora/minuto): substitui o datetime-local nativo.
      Valor no mesmo formato: yyyy-mm-ddThh:mm (horário local). */
  let {
    id,
    value = $bindable(''),
    invalid = false,
  }: { id?: string; value: string; invalid?: boolean } = $props();

  const monthName = (y: number, m: number): string =>
    new Date(y, m, 1).toLocaleDateString(intlLocale(), { month: 'long' });
  /** 7 de janeiro de 2024 foi um domingo: base para as iniciais dos dias. */
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 7 + i).toLocaleDateString(intlLocale(), { weekday: 'narrow' }),
  );
  const parsed = $derived(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.test(value)
      ? value.split(/[-T:]/).map(Number)
      : null,
  );
  const today = new Date();
  let open = $state(false);
  let view = $state({ y: today.getFullYear(), m: today.getMonth() });
  let wrap: HTMLSpanElement | undefined = $state();
  const iso = (y: number, m: number, d: number): string =>
    `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const label = $derived(
    parsed
      ? t('time.at', {
          date: new Date(parsed[0]!, parsed[1]! - 1, parsed[2]).toLocaleDateString(intlLocale(), {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          }),
          time: `${String(parsed[3]).padStart(2, '0')}:${String(parsed[4]).padStart(2, '0')}`,
        })
      : t('date.choose'),
  );
  const first = $derived(new Date(view.y, view.m, 1).getDay());
  const days = $derived(new Date(view.y, view.m + 1, 0).getDate());

  function setDate(v: string): void {
    const time = parsed
      ? `${String(parsed[3]).padStart(2, '0')}:${String(parsed[4]).padStart(2, '0')}`
      : '09:00';
    value = `${v}T${time}`;
  }
  function setTime(part: 'h' | 'min', raw: string): void {
    const n = Math.min(part === 'h' ? 23 : 59, Math.max(0, Number(raw.replace(/\D/g, '')) || 0));
    const date = parsed
      ? iso(parsed[0] ?? today.getFullYear(), (parsed[1] ?? 1) - 1, parsed[2] ?? 1)
      : iso(today.getFullYear(), today.getMonth(), today.getDate());
    const h = part === 'h' ? n : (parsed?.[3] ?? 9);
    const min = part === 'min' ? n : (parsed?.[4] ?? 0);
    value = `${date}T${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  }
  function move(delta: number): void {
    const d = new Date(view.y, view.m + delta, 1);
    view = { y: d.getFullYear(), m: d.getMonth() };
  }
  function onDoc(e: MouseEvent): void {
    if (open && wrap && !wrap.contains(e.target as Node)) open = false;
  }
</script>

<svelte:document onmousedown={onDoc} />
<span class="pop-field" bind:this={wrap}>
  <button
    type="button"
    {id}
    class="input pop-btn num"
    class:erro={invalid}
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-label={label}
    onclick={() => {
      if (parsed) view = { y: parsed[0] ?? today.getFullYear(), m: (parsed[1] ?? 1) - 1 };
      open = !open;
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') open = false;
    }}
  >
    <span class:pop-placeholder={!parsed}>{label}</span>
    <span class="pop-chev"><Icon name="chevron-down" size={16} /></span>
  </button>
  {#if open}
    <span
      class="cal-pop"
      role="dialog"
      tabindex="-1"
      aria-label={label}
      use:fitViewport
      in:popIn
      out:popOut
      onkeydown={(e) => {
        if (e.key === 'Escape') open = false;
      }}
    >
      <span class="cal-head">
        <button
          type="button"
          class="cal-nav"
          aria-label={t('date.prevMonth')}
          onclick={() => move(-1)}><Icon name="chevron-left" size={16} /></button
        >
        <b>{monthName(view.y, view.m)} {view.y}</b>
        <button
          type="button"
          class="cal-nav"
          aria-label={t('date.nextMonth')}
          onclick={() => move(1)}><Icon name="chevron-right" size={16} /></button
        >
      </span>
      <span class="cal-grid" aria-hidden="true">
        {#each weekdays as d, i (i)}<span class="cal-dow">{d}</span>{/each}
      </span>
      <span class="cal-grid">
        {#each Array.from({ length: first }, (_, i) => i) as i (i)}<span></span>{/each}
        {#each Array.from({ length: days }, (_, i) => i + 1) as d (d)}
          {@const v = iso(view.y, view.m, d)}
          <button
            type="button"
            class="cal-day num"
            class:sel={parsed !== null &&
              v === iso(parsed[0] ?? 0, (parsed[1] ?? 1) - 1, parsed[2] ?? 0)}
            class:today={v === iso(today.getFullYear(), today.getMonth(), today.getDate())}
            aria-pressed={parsed !== null &&
              v === iso(parsed[0] ?? 0, (parsed[1] ?? 1) - 1, parsed[2] ?? 0)}
            aria-label={v}
            onclick={() => setDate(v)}>{d}</button
          >
        {/each}
      </span>
      <span class="cal-time">
        <label>
          {t('date.hour')}
          <input
            class="input num"
            inputmode="numeric"
            aria-label={t('date.hour')}
            value={parsed ? String(parsed[3]).padStart(2, '0') : '09'}
            onchange={(e) => setTime('h', e.currentTarget.value)}
          />
        </label>
        <span aria-hidden="true">:</span>
        <label>
          {t('date.minute')}
          <input
            class="input num"
            inputmode="numeric"
            aria-label={t('date.minute')}
            value={parsed ? String(parsed[4]).padStart(2, '0') : '00'}
            onchange={(e) => setTime('min', e.currentTarget.value)}
          />
        </label>
        <button type="button" class="btn btn-sm" onclick={() => (open = false)}
          >{t('date.done')}</button
        >
      </span>
    </span>
  {/if}
</span>
