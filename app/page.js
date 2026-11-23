import Confetes from "./Confetes";

// O total muda pouco ao longo do dia: a página é gerada estaticamente e
// revalidada em segundo plano (ISR), sem esperar a API a cada requisição.
export const revalidate = 300;

const TABNEWS_URL = "https://www.tabnews.com.br";

async function buscarTotalDeConteudos() {
  try {
    const resposta = await fetch(
      `${TABNEWS_URL}/api/v1/contents?page=1&per_page=1&strategy=new`,
      { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) },
    );
    if (!resposta.ok) return null;

    const total = Number(resposta.headers.get("x-pagination-total-rows"));
    return Number.isFinite(total) ? total : null;
  } catch {
    return null;
  }
}

export default async function Home() {
  const total = await buscarTotalDeConteudos();

  return (
    <main className="container">
      <Confetes />
      <span className="badge">🚧 Em construção</span>
      <h1>TabNews</h1>
      <p>
        Estamos trabalhando em fazer o clone do TabNews com IA, um lugar para
        todos devs que querem informações de valor concreto.
      </p>

      <div className="total">
        {total !== null ? (
          <>
            <strong>{total.toLocaleString("pt-BR")}</strong>
            <span>conteúdos publicados no TabNews</span>
          </>
        ) : (
          <span>Não foi possível carregar o total de conteúdos agora.</span>
        )}
      </div>

      <a
        className="link"
        href={TABNEWS_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        Acesse o TabNews oficial →
      </a>
    </main>
  );
}
