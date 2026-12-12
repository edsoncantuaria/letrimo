<script lang="ts">
  import { dateLabel } from '$lib/format';

  interface Account {
    plano: { nome: string; ativoAte: number; emTeste: boolean; expirado: boolean };
    uso: { roteiros: number; fontes: number };
    limites: { roteiros: number; fontes: number };
  }

  let { account }: { account: Account } = $props();
  const meters = $derived([
    ['Roteiros no mês', account.uso.roteiros, account.limites.roteiros],
    ['Fontes', account.uso.fontes, account.limites.fontes],
  ] as const);
</script>

<section class="panel panel-pad" aria-labelledby="uso-h" style="margin-bottom:var(--s5)">
  <h2 id="uso-h" style="font-size:var(--fs-lg)">
    {account.plano.nome}
    {#if account.plano.expirado}<span class="pill pill-bad sub"
        >{account.plano.emTeste ? 'Teste encerrado' : 'Plano vencido'}</span
      >
    {:else}<span class="pill pill-ok sub"
        >{account.plano.emTeste ? 'Teste até' : 'Ativo até'}
        {dateLabel(account.plano.ativoAte)}</span
      >{/if}
  </h2>
  {#if account.plano.expirado}
    <p class="muted">
      Escolha um plano para voltar a gerar roteiros e coletar fontes. O que você já escreveu
      continua aqui.
    </p>
  {/if}
  <div class="meters">
    {#each meters as [label, used, max] (label)}
      <div class="meter">
        <div class="l"><span>{label}</span><b>{used} de {max}</b></div>
        <div class="bar" role="img" aria-label="{used} de {max} {label.toLowerCase()}">
          <i style="transform:scaleX({Math.min(1, used / max)})"></i>
        </div>
      </div>
    {/each}
  </div>
</section>
