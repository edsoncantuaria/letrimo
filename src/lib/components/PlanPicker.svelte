<script lang="ts">
  import { PERIODS, PLANS, type PlanId, brl, totalCents } from '$lib/shared/plans';
  import Info from './Info.svelte';

  let {
    plan = $bindable<PlanId | null>(null),
    months = $bindable(12),
    onselect,
  }: { plan: PlanId | null; months: number; onselect?: (id: PlanId) => void } = $props();
  const current = $derived(plan ? PLANS.find((p) => p.id === plan) : null);
</script>

<section class="panel" style="margin-bottom:var(--s5)" aria-labelledby="pl-h">
  <div class="block" style="padding-bottom:var(--s2)">
    <h2 id="pl-h">Trocar de plano ou renovar</h2>
    {#if !plan}
      <p class="muted" style="font-size:var(--fs-sm)">
        Selecione um plano para escolher o período e concluir o pagamento.
      </p>
    {/if}
  </div>
  <fieldset style="border:0;padding:0">
    <legend class="sr">Plano</legend>
    {#each PLANS as item (item.id)}
      <label class="opt">
        <input
          type="radio"
          name="plano"
          value={item.id}
          bind:group={plan}
          onchange={() => onselect?.(item.id)}
        />
        <span
          ><b>{item.name}</b><br /><span class="muted" style="font-size:var(--fs-sm)"
            >{item.forWho} · {item.scripts} roteiros, {item.sources} fontes</span
          ></span
        >
        <span class="price">{brl(item.monthlyCents)}<small>por mês</small></span>
      </label>
    {/each}
  </fieldset>
  {#if current}
    <div class="block" style="padding-bottom:var(--s2)">
      <h2>
        Período pago adiantado <Info id="i-per-p"
          >Quanto maior o período, menor o valor por mês. O plano vale a partir do primeiro
          pagamento.</Info
        >
      </h2>
    </div>
    <fieldset style="border:0;padding:0">
      <legend class="sr">Período</legend>
      {#each PERIODS as period (period.months)}
        <label class="opt">
          <input type="radio" name="periodo" value={period.months} bind:group={months} />
          <span><b>{period.label}</b></span>
          <span class="price">{brl(totalCents(current, period.months))}</span>
        </label>
      {/each}
    </fieldset>
  {/if}
  <div style="height:var(--s3)"></div>
</section>
