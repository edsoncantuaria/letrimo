<script lang="ts">
  import Brand from '$lib/components/Brand.svelte';
  import CabineDemo from '$lib/components/CabineDemo.svelte';
  import { PLANS, brl } from '$lib/shared/plans';
  import '$lib/styles/landing.css';

  /** Exemplo fictício: as mesmas regras reais do produto (5 frases, lacuna [[ ]], tempo de leitura). */
  const EXEMPLO = [
    'A Prefeitura de Vale Verde anunciou nesta terça uma ciclovia de doze quilômetros ligando o centro à rodoviária.',
    'Segundo a Gazeta do Vale, a obra deve começar em março e custar dezoito milhões de reais.',
    'A secretaria de Mobilidade diz que o trajeto terá faixa separada do trânsito em toda a extensão.',
    'O prazo de conclusão é [[não informado]], porque a matéria não cita data.',
    'Fonte: Gazeta do Vale. A matéria completa está no link abaixo.',
  ];

  const PASSOS = [
    [
      'Pauta RSS',
      'Os feeds RSS e Atom escolhidos entram na fila, com fonte, horário e estado de cada coleta.',
    ],
    [
      'Cabine com lacunas',
      'Cada notícia vira cinco frases em 30 segundos, com a fonte citada e as lacunas entre colchetes. Nada vai ao ar sem aprovação.',
    ],
    ['Saída Telegram', 'Envio ao canal na hora ou agendado, além de exportação em Markdown e CSV.'],
  ];
</script>

<svelte:head>
  <title>Letrimo — da notícia ao roteiro de 30 segundos, com a fonte citada</title>
  <meta
    name="description"
    content="Letrimo lê os feeds RSS escolhidos, escreve o roteiro de 30 segundos de cada notícia citando a fonte, espera a aprovação e publica no Telegram."
  />
  <meta property="og:title" content="Letrimo — da notícia ao roteiro de 30 segundos" />
  <meta
    property="og:description"
    content="Feeds RSS viram roteiros de 30 segundos com a fonte citada, revisão humana e publicação no Telegram."
  />
  <meta property="og:image" content="/og.png" />
</svelte:head>

<a class="skip" href="#main">Pular para o conteúdo</a>
<header class="l-top">
  <Brand href="/" label="Letrimo, início" />
  <nav aria-label="Principal">
    <a class="hide-s" href="#cabine">Cabine</a>
    <a class="hide-s" href="#como">Como funciona</a>
    <a class="hide-s" href="#planos">Planos</a>
    <a href="/entrar">Entrar</a>
    <a class="btn" href="/criar-conta">Criar conta</a>
  </nav>
</header>
<main id="main">
  <section class="wrap hero" aria-labelledby="h1">
    <div class="hero-head">
      <p class="cue">ROTEIROS DE 30s · RSS → TELEGRAM</p>
      <h1 id="h1">Cada notícia, em 30 segundos de roteiro.</h1>
      <p class="lede">
        Os feeds RSS escolhidos viram roteiros prontos para ler, com a fonte citada e lacunas
        marcadas. Nada vai ao ar sem revisão.
      </p>
      <div class="cta">
        <a class="btn btn-primary" href="/criar-conta">Criar conta</a>
        <a class="btn" href="#cabine">Ver cabine</a>
      </div>
      <p class="note">7 dias de teste, sem cartão.</p>
    </div>
    <div id="cabine">
      <CabineDemo sentences={EXEMPLO} />
    </div>
  </section>

  <section class="wrap sec" id="como" aria-labelledby="h-como">
    <h2 id="h-como">Da pauta ao canal em três tempos.</h2>
    <ol class="tempos">
      {#each PASSOS as [titulo, texto], i (titulo)}
        <li>
          <span class="num">{String(i + 1).padStart(2, '0')}</span>
          <h3>{titulo}</h3>
          <p>{texto}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section class="wrap sec regras" aria-labelledby="h-reg">
    <div>
      <h2 id="h-reg">Regras de verificação</h2>
      <p>Todo roteiro cita o nome da fonte original, com o link da matéria.</p>
      <p>
        O que a matéria não informa aparece como <span class="gap">[[não informado]]</span>, e
        aprovar com lacuna aberta pede confirmação.
      </p>
      <p>Nenhum roteiro é publicado sem a aprovação de quem lê.</p>
    </div>
    <figure class="prova">
      <blockquote>
        O prazo de conclusão é <span class="gap">[[não informado]]</span>, porque a matéria não cita
        data.
      </blockquote>
      <figcaption>Fonte citada: Gazeta do Vale (exemplo fictício)</figcaption>
    </figure>
  </section>

  <section class="wrap sec" id="planos" aria-labelledby="h-pl">
    <h2 id="h-pl">Planos para quem publica todo dia.</h2>
    <ul class="planos">
      {#each PLANS as plan (plan.id)}
        <li>
          <h3>{plan.name}</h3>
          <p class="quem">{plan.forWho}</p>
          <p class="preco"><b>{brl(plan.monthlyCents)}</b> por mês</p>
          <dl>
            <div>
              <dt>Roteiros por mês</dt>
              <dd>{plan.scripts}</dd>
            </div>
            <div>
              <dt>Fontes RSS</dt>
              <dd>{plan.sources}</dd>
            </div>
            <div>
              <dt>Saída</dt>
              <dd>Telegram, CSV e Markdown</dd>
            </div>
          </dl>
          <a class="btn {plan.id === 'redacao' ? 'btn-primary' : ''}" href="/criar-conta"
            >Escolher {plan.name}</a
          >
        </li>
      {/each}
    </ul>
    <p class="pay-note">
      Pagamento adiantado por 3, 6 ou 12 meses. Parcele em 2 a 12 vezes no cartão ou pague metade
      agora e o resto em 30 dias.
    </p>
  </section>
</main>
<footer class="foot">
  <div class="wrap">
    <span>Letrimo</span>
    <a href="/termos">Termos de uso</a>
    <a href="/privacidade">Privacidade</a>
    <a href="/entrar">Entrar</a>
    <a href="/criar-conta">Criar conta</a>
  </div>
</footer>
