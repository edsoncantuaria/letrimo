<script lang="ts">
  import { dateLabel } from '$lib/format';
  import { type Key, t } from '$lib/i18n';

  interface Account {
    plano: { id: string; nome: string; ativoAte: number; emTeste: boolean; expirado: boolean };
    uso: { roteiros: number; fontes: number };
    limites: { roteiros: number; fontes: number };
  }

  let { account }: { account: Account } = $props();
  const meters = $derived([
    [t('summary.scripts'), account.uso.roteiros, account.limites.roteiros],
    [t('summary.sources'), account.uso.fontes, account.limites.fontes],
  ] as const);
</script>

<section class="panel panel-pad" aria-labelledby="uso-h" style="margin-bottom:var(--s5)">
  <h2 id="uso-h" style="font-size:var(--fs-lg)">
    {t(`plan.${account.plano.id}` as Key)}
    {#if account.plano.expirado}<span class="pill pill-bad sub"
        >{t(account.plano.emTeste ? 'summary.trialOver' : 'summary.planOver')}</span
      >
    {:else}<span class="pill pill-ok sub"
        >{t(account.plano.emTeste ? 'summary.trialUntil' : 'summary.activeUntil', {
          date: dateLabel(account.plano.ativoAte),
        })}</span
      >{/if}
  </h2>
  {#if account.plano.expirado}
    <p class="muted">{t('summary.expired')}</p>
  {/if}
  <div class="meters">
    {#each meters as [label, used, max] (label)}
      <div class="meter">
        <div class="l"><span>{label}</span><b>{t('summary.usage', { used, max })}</b></div>
        <div class="bar" role="img" aria-label="{t('summary.usage', { used, max })} · {label}">
          <i style="transform:scaleX({Math.min(1, used / max)})"></i>
        </div>
      </div>
    {/each}
  </div>
</section>
