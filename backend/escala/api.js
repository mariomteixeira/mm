/**
 * Chamada à API da escala (FastAPI). Só roda no servidor: a chave nunca vai para o navegador.
 * ESCALA_API_URL: endereço da API (ex.: http://127.0.0.1:8010). ESCALA_API_KEY: a mesma chave da API.
 */
export async function escalaApi(caminho, { method = 'GET', body, search = '', ator, ip, bruto = false } = {}) {
  const base = process.env.ESCALA_API_URL;
  const chave = process.env.ESCALA_API_KEY;
  if (!base || !chave) {
    return { status: 503, dados: { detail: 'ESCALA_API_URL e ESCALA_API_KEY não configurados' } };
  }
  try {
    const resposta = await fetch(`${base.replace(/\/$/, '')}/api/${caminho}${search}`, {
      method,
      cache: 'no-store',
      headers: {
        'X-API-Key': chave,
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(ator && { 'X-Ator': encodeURIComponent(ator) }), // vai para o log da API
        ...(ip && { 'X-Forwarded-For': ip }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (bruto && resposta.ok) return { status: resposta.status, resposta }; // PDF e HTML: o corpo segue como veio
    return { status: resposta.status, dados: await resposta.json().catch(() => null) };
  } catch {
    return { status: 502, dados: { detail: 'Serviço da escala fora do ar' } };
  }
}
