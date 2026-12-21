import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { LogIn, MessageCircle, UserRound } from "lucide-react";
import { useAuth } from "../auth";
const contactEmail = "rodrigomachado@sunsalesystem.com";
const updatedAt = "21 de dezembro de 2026";
/** Botão de conta usado nos cabeçalhos: Entrar ou Meus relatórios. */
export function AccountButton({ compact = false }: { compact?: boolean }) {
  const { session, openLogin } = useAuth();
  return session ? (
    <Link
      className={`${compact ? "icon-button" : "button small"} nav-account`}
      to="/meus-relatorios"
      aria-label="Meus relatórios"
      title={session.email}
    >
      <UserRound size={compact ? 17 : 15} />
      {!compact && " Meus relatórios"}
    </Link>
  ) : (
    <button
      className={compact ? "icon-button" : "button small"}
      aria-label="Entrar"
      onClick={() => openLogin()}
    >
      <LogIn size={compact ? 17 : 15} />
      {!compact && " Entrar"}
    </button>
  );
}
export function SiteFooter() {
  return (
    <footer className="landing-footer site-footer">
      <span className="brand">Reconta</span>
      <nav aria-label="Institucional">
        <Link to="/sobre">Sobre</Link>
        <Link to="/planos">reconta-anual</Link>
        <Link to="/privacidade">Privacidade</Link>
        <Link to="/termos">Termos de uso</Link>
        <Link to="/contatos">Contato</Link>
      </nav>
      <span>Um projeto SunSale System.</span>
    </footer>
  );
}
export function PageShell({
  children,
  title,
  wide = false,
}: {
  children: ReactNode;
  title?: string;
  /** Página com layout próprio (sem a coluna estreita de texto). */
  wide?: boolean;
}) {
  useEffect(() => {
    if (title) document.title = `${title} · Reconta`;
    window.scrollTo(0, 0);
    return () => {
      document.title = "Reconta";
    };
  }, [title]);
  return (
    <div className="landing">
      <nav className="landing-nav">
        <Link className="brand" to="/">
          <span className="brand-icon">
            <MessageCircle size={22} />
          </span>{" "}
          Reconta
        </Link>
        <div>
          <Link to="/sobre">Sobre</Link>
          <Link to="/planos">Planos</Link>
          <AccountButton />
        </div>
      </nav>
      <main className={wide ? "page-wide" : "legacy-page institutional"}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
export function About() {
  return (
    <PageShell title="Sobre">
      <h1>Sobre o Reconta</h1>
      <p>
        O Reconta transforma a conversa exportada de um grupo ou contato do
        WhatsApp em estatísticas, rankings, premiações, momentos marcantes e uma
        retrospectiva para compartilhar com quem fez parte da história.
      </p>
      <h2>Como funciona</h2>
      <ol>
        <li>
          Exporte a conversa pelo WhatsApp, sem mídia, e abra o arquivo TXT ou
          ZIP no Reconta.
        </li>
        <li>
          A leitura e os cálculos acontecem no seu navegador. O arquivo da
          conversa não é enviado para nossos servidores.
        </li>
        <li>
          Entre na sua conta e ative a <Link to="/planos">reconta-anual</Link>{" "}
          (pagamento único, vale 1 ano) para analisar, salvar e gerar o link.
          Cada relatório fica ligado à conta de quem o criou, que pode
          atualizá-lo ou excluí-lo em{" "}
          <Link to="/meus-relatorios">Meus relatórios</Link>.
        </li>
        <li>
          Envie o link para o grupo. Quem recebe abre e lê o relatório sem criar
          conta e sem pagar nada.
        </li>
      </ol>
      <h2>Quem faz</h2>
      <p>
        O Reconta é um projeto independente da SunSale System, desenvolvido por
        Rodrigo Machado. Dúvidas, sugestões e pedidos sobre seus dados podem ser
        enviados pela página de <Link to="/contatos">contato</Link>.
      </p>
      <p>
        O Reconta não tem vínculo com o WhatsApp nem com a Meta. WhatsApp é
        marca de seus respectivos titulares.
      </p>
    </PageShell>
  );
}
export function Privacy() {
  return (
    <PageShell title="Política de privacidade">
      <h1>Política de privacidade</h1>
      <p className="muted">Atualizada em {updatedAt}.</p>
      <p>
        Esta política explica quais dados o Reconta trata, por que e como você
        pode exercer seus direitos previstos na Lei Geral de Proteção de Dados
        (LGPD, Lei nº 13.709/2018).
      </p>
      <h2>1. A conversa que você importa</h2>
      <p>
        O arquivo exportado do WhatsApp é lido e analisado no seu navegador. O
        TXT e o histórico completo das mensagens não são enviados aos nossos
        servidores. Se você escolher guardar uma cópia local, ela fica no
        armazenamento do próprio navegador (IndexedDB) e pode ser apagada a
        qualquer momento em Preferências.
      </p>
      <h2>2. Relatórios salvos</h2>
      <p>
        Ao salvar, enviamos ao servidor o relatório já calculado: estatísticas,
        rankings, nomes dos participantes como aparecem na conversa,
        configurações e os momentos, citações e textos que você escolheu ou
        editou. O relatório fica ligado à sua conta e pode ser aberto por
        qualquer pessoa que tenha o link. Compartilhe o link apenas com quem
        participou da conversa ou concordaria em vê-la.
      </p>
      <p>
        A anonimização do Reconta troca nomes de autores por identificadores e
        oculta citações, mas não detecta todos os dados pessoais escritos nas
        mensagens. Revise o conteúdo antes de compartilhar.
      </p>
      <h2>3. Retrospectiva com inteligência artificial</h2>
      <p>
        Quando você gera a retrospectiva, trechos selecionados da conversa do
        ano escolhido são enviados para a OpenAI, por meio da nossa API, para
        criar as lembranças. Nomes de participantes são substituídos antes do
        envio, mas o texto pode conter outros dados pessoais. Os trechos não são
        guardados pelo Reconta; as lembranças geradas passam a fazer parte do
        relatório quando ele é salvo.
      </p>
      <h2>4. Sua conta</h2>
      <p>
        Para criar a conta pedimos nome, email e senha. A conta é gerenciada
        pelo serviço de contas da SunSale System, e a senha é guardada de forma
        cifrada. Usamos esses dados para identificar você, ligar os relatórios
        ao seu perfil e enviar emails de recuperação de senha. Não vendemos nem
        compartilhamos seus dados para publicidade.
      </p>
      <p>
        A compra da reconta-anual é feita pelo SunSale Pedidos, que registra o
        pedido e a validade da chave e repassa o pagamento a um intermediador de
        pagamentos. Os dados de pagamento (como cartão) são informados
        diretamente nesse ambiente e não ficam com o Reconta.
      </p>
      <h2>5. Dados guardados no navegador</h2>
      <p>
        O Reconta guarda no seu navegador a sessão da conta, o tema escolhido e,
        se você pedir, a cópia local da conversa. Não usamos cookies de
        publicidade nem rastreadores de terceiros.
      </p>
      <h2>6. Onde os dados ficam e por quanto tempo</h2>
      <p>
        Relatórios e contas ficam em servidores em nuvem contratados pela
        SunSale System (Microsoft Azure e provedores equivalentes) e o site é
        hospedado na Netlify. Relatórios ficam disponíveis até você excluí-los
        em Meus relatórios; a conta, até você pedir a exclusão.
      </p>
      <h2>7. Base legal</h2>
      <p>
        Tratamos os dados da conta para executar o serviço que você pediu (art.
        7º, V, da LGPD) e o conteúdo dos relatórios conforme suas escolhas de
        salvar e compartilhar. Você é responsável por ter legitimidade para
        analisar e compartilhar as conversas que importa.
      </p>
      <h2>8. Seus direitos</h2>
      <p>
        Você pode pedir confirmação, acesso, correção, portabilidade ou exclusão
        dos seus dados, além de informações sobre compartilhamento. Relatórios
        podem ser excluídos por você mesmo em{" "}
        <Link to="/meus-relatorios">Meus relatórios</Link>. Para os demais
        pedidos, inclusive a exclusão da conta, escreva para{" "}
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>. Se você aparece
        em um relatório criado por outra pessoa e quer que ele seja removido,
        envie o link para o mesmo email.
      </p>
      <h2>9. Alterações</h2>
      <p>
        Esta política pode mudar quando o Reconta ganhar novos recursos. A data
        da última atualização fica no topo desta página.
      </p>
    </PageShell>
  );
}
export function Terms() {
  return (
    <PageShell title="Termos de uso">
      <h1>Termos de uso</h1>
      <p className="muted">Atualizados em {updatedAt}.</p>
      <h2>1. O serviço</h2>
      <p>
        O Reconta analisa conversas exportadas do WhatsApp e gera relatórios e
        retrospectivas. Ler um relatório pelo link e explorar a demonstração são
        livres e não exigem conta. Analisar suas conversas, salvar relatórios e
        gerar a retrospectiva com IA exigem uma conta e a reconta-anual ativa.
      </p>
      <h2>1.1 Reconta-anual</h2>
      <p>
        A reconta-anual é um pagamento único, com o valor informado na página{" "}
        <Link to="/planos">Planos</Link>, que libera o Reconta por 365 dias a
        partir da confirmação do pagamento. Não há renovação automática nem
        cobrança recorrente. Quando a chave vence, seus relatórios continuam
        abrindo pelo link e você ainda pode vê-los e excluí-los em Meus
        relatórios; para analisar ou salvar de novo, é preciso ativar outra
        chave. O pagamento é processado pelo SunSale Pedidos.
      </p>
      <p>
        Você pode desistir da compra em até 7 dias a partir do pagamento (art.
        49 do Código de Defesa do Consumidor), com devolução do valor, pedindo
        pelo email de contato.
      </p>
      <h2>2. Sua conta</h2>
      <p>
        Mantenha seu email e sua senha em segurança. Você responde pelo que for
        feito com a sua conta.
      </p>
      <h2>3. O conteúdo que você envia</h2>
      <p>
        Importe apenas conversas das quais você participa e que tem o direito de
        analisar. Ao compartilhar um link, você decide quem verá estatísticas,
        nomes e trechos da conversa; respeite a privacidade das demais pessoas
        do grupo. Não use o Reconta para expor, perseguir ou constranger
        ninguém.
      </p>
      <h2>4. Resultados</h2>
      <p>
        As estatísticas refletem somente o arquivo exportado. Premiações,
        interações e textos gerados por IA são interpretações lúdicas, podem
        conter imprecisões e não devem ser usados como prova ou avaliação de
        pessoas.
      </p>
      <h2>5. Disponibilidade</h2>
      <p>
        O Reconta é oferecido como está, sem garantia de funcionamento
        ininterrupto. Recursos podem mudar ou ser descontinuados. Podemos
        remover relatórios que violem estes termos ou a lei.
      </p>
      <h2>6. Privacidade</h2>
      <p>
        O tratamento de dados está descrito na{" "}
        <Link to="/privacidade">política de privacidade</Link>.
      </p>
      <h2>7. Contato</h2>
      <p>
        Dúvidas sobre estes termos:{" "}
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
      </p>
    </PageShell>
  );
}
export function Contact() {
  return (
    <PageShell title="Contato">
      <h1>Vamos conversar</h1>
      <p>
        Sugestões, problemas com um relatório, pedidos sobre seus dados ou
        remoção de um link: escreva para o email abaixo.
      </p>
      <p>
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
      </p>
      <p>
        <a
          href="https://github.com/rodrigoborgesmachado"
          rel="noreferrer"
          target="_blank"
        >
          GitHub ↗
        </a>
      </p>
    </PageShell>
  );
}
