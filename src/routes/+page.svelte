<script lang="ts">
  import { reveal } from '$lib/actions';
  import Brand from '$lib/components/Brand.svelte';
  import FramePrompter from '$lib/components/FramePrompter.svelte';
  import { PLANS, brl } from '$lib/shared/plans';
  import '$lib/styles/landing.css';

  const EXAMPLE = [
    'A Prefeitura de Vale Verde anunciou nesta terça uma ciclovia de doze quilômetros ligando o centro à rodoviária.',
    'Segundo a Gazeta do Vale, a obra deve começar em março e custar dezoito milhões de reais.',
    'A secretaria de Mobilidade diz que o trajeto terá faixa separada do trânsito em toda a extensão.',
    'O prazo de conclusão é [[não informado]], porque a matéria não cita data.',
    'Fonte: Gazeta do Vale. A matéria completa está no link abaixo.',
  ];
  const FAQ = [
    [
      'O Vozin publica sem revisão?',
      'Não. Todo roteiro passa pela sua revisão e só vai ao ar depois de aprovado.',
    ],
    [
      'Quais fontes são aceitas?',
      'Qualquer feed RSS ou Atom público. Você escolhe e o Vozin cita o nome da fonte em cada roteiro.',
    ],
    [
      'E se a matéria não trouxer um dado?',
      'O roteiro marca “não informado” naquele ponto e destaca a lacuna na revisão.',
    ],
    [
      'Onde é publicado?',
      'No Telegram, em um canal seu. Também dá para exportar em CSV ou Markdown.',
    ],
    [
      'O Vozin gera vídeo?',
      'Não. Ele entrega o roteiro de 30 segundos, com a fonte, para você gravar ou narrar. Não baixa nem republica vídeo de terceiros.',
    ],
  ];
</script>

<svelte:head>
  <title>Vozin — da notícia ao roteiro de 30 segundos, com a fonte citada</title>
  <meta
    name="description"
    content="Vozin lê os feeds RSS que você escolhe, escreve o roteiro de 30 segundos de cada notícia citando a fonte, espera a sua aprovação e publica no Telegram."
  />
  <meta property="og:title" content="Vozin — da notícia ao roteiro de 30 segundos" />
  <meta
    property="og:description"
    content="Feeds RSS viram roteiros de 30 segundos com a fonte citada, revisão humana e publicação no Telegram."
  />
</svelte:head>

<a class="skip" href="#main">Pular para o conteúdo</a>
<header class="l-top">
  <Brand href="/" label="Vozin, início" />
  <nav aria-label="Principal">
    <a class="hide-s" href="#como">Como funciona</a>
    <a class="hide-s" href="#planos">Planos</a>
    <a href="/entrar">Entrar</a>
    <a class="btn btn-primary btn-sm" href="/criar-conta">Criar conta</a>
  </nav>
</header>
<main id="main" class="wrap">
  <section class="hero" aria-labelledby="h1">
    <div>
      <h1 id="h1">Cada notícia, em 30 segundos de roteiro.</h1>
      <p class="lede">
        O Vozin lê os feeds RSS que você escolhe, escreve o roteiro de cada notícia citando a fonte
        e espera a sua aprovação. Só então publica no Telegram.
      </p>
      <div class="cta">
        <a class="btn btn-primary" href="/criar-conta">Criar conta</a><a
          class="btn btn-quiet"
          href="/entrar">Entrar</a
        >
      </div>
      <p class="note">7 dias de teste, sem cartão.</p>
    </div>
    <div class="frame">
      <FramePrompter sentences={EXAMPLE} />
      <div class="src">Fonte citada: Gazeta do Vale (exemplo fictício)</div>
    </div>
  </section>

  <section class="sec" id="como" aria-labelledby="h-como">
    <h2 id="h-como" use:reveal>Três passos, nenhum às cegas.</h2>
    <ol class="steps">
      <li use:reveal>
        <h3>Escolha as fontes</h3>
        <p>
          Cole o endereço do feed RSS dos sites que você confia. O Vozin avisa quando uma fonte sai
          do ar.
        </p>
      </li>
      <li use:reveal>
        <h3>Revise o roteiro</h3>
        <p>
          Cada notícia vira cinco frases com tempo marcado. O que a matéria não informa aparece como
          “não informado”, sem chute.
        </p>
      </li>
      <li use:reveal>
        <h3>Publique ou exporte</h3>
        <p>
          Aprovou, vai para o seu canal do Telegram, agora ou na hora que você marcar. Ou baixe tudo
          em CSV ou Markdown.
        </p>
      </li>
    </ol>
  </section>

  <section class="sec review" aria-labelledby="h-rev">
    <div class="copy" use:reveal>
      <h2 id="h-rev">A IA escreve. Você decide.</h2>
      <p>
        O roteiro nasce de uma notícia real e sempre cita de onde veio. Nada vai ao ar sem a sua
        aprovação, e você pode editar frase por frase, conferindo cada uma com o texto original do
        feed.
      </p>
      <a class="btn" href="/criar-conta">Testar com fontes próprias</a>
    </div>
    <div class="mini" use:reveal>
      <div class="src-l">Gazeta do Vale · exemplo</div>
      <span class="pill pill-wait">Aguardando revisão</span>
      <p class="quote">
        O prazo de conclusão é <span class="gap">não informado</span>, porque a matéria não cita
        data.
      </p>
      <div class="rows muted">Lacuna sinalizada para você completar antes de aprovar.</div>
    </div>
  </section>

  <section class="sec" id="planos" aria-labelledby="h-pl">
    <h2 id="h-pl" use:reveal>Planos para quem publica todo dia.</h2>
    <div class="plans">
      {#each PLANS as plan (plan.id)}
        <article class="plan" use:reveal>
          <h3>{plan.name}</h3>
          <div class="muted">{plan.forWho}</div>
          <div class="p num">{brl(plan.monthlyCents)} <small>/ mês</small></div>
          <ul>
            <li>{plan.scripts} roteiros por mês</li>
            <li>{plan.sources} fontes</li>
            <li>Telegram, CSV e Markdown</li>
          </ul>
          <a class="btn {plan.id === 'redacao' ? 'btn-primary' : ''}" href="/criar-conta"
            >Escolher {plan.name}</a
          >
        </article>
      {/each}
    </div>
    <p class="pay-note">
      Pagamento adiantado por 3, 6 ou 12 meses. Parcele em 2 a 12 vezes no cartão ou pague metade
      agora e o resto em 30 dias.
    </p>
  </section>

  <section class="sec faq" aria-labelledby="h-faq">
    <h2 id="h-faq">Perguntas diretas</h2>
    {#each FAQ as [question, answer] (question)}
      <details>
        <summary>{question}</summary>
        <p>{answer}</p>
      </details>
    {/each}
  </section>

  <section class="end" aria-labelledby="h-end">
    <h2 id="h-end">Pronto para a primeira pauta?</h2>
    <a class="btn btn-primary" href="/criar-conta">Criar conta</a>
  </section>
  <footer class="foot">
    <span>Vozin</span><a href="/entrar">Entrar</a><a href="/termos">Termos de uso</a><a
      href="/privacidade">Privacidade</a
    >
  </footer>
</main>
