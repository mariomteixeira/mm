import { NextResponse } from 'next/server';
import { escalaApi } from '../../../../../backend/escala/api.js';
import { lerSessao } from '../../../../../backend/escala/sessao.js';

export const runtime = 'nodejs';

// Só as rotas de administração da API; "login" fica de fora de propósito.
const PERMITIDAS = new Set(['escala', 'funcionarios', 'jornadas', 'horarios', 'calendario', 'ferias', 'regras', 'logs', 'ajustes', 'base']);

async function repassar(request, { params }) {
  const sessao = await lerSessao();
  if (sessao?.perfil !== 'admin') return NextResponse.json({ detail: 'Entre de novo' }, { status: 401 });
  const { caminho } = await params;
  if (!PERMITIDAS.has(caminho[0]) || caminho.some((parte) => !/^[\w-]+$/.test(parte))) {
    return NextResponse.json({ detail: 'Rota inexistente' }, { status: 404 });
  }
  const comCorpo = request.method === 'POST' || request.method === 'PUT';
  const { status, dados, resposta } = await escalaApi(caminho.join('/'), {
    bruto: caminho.join('/') === 'escala/pdf',
    method: request.method,
    ator: `${sessao.nome} #${sessao.id}`,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0].trim(),
    search: new URL(request.url).search,
    body: comCorpo ? await request.json().catch(() => ({})) : undefined,
  });
  if (resposta) {
    return new Response(resposta.body, {
      status,
      headers: {
        'Content-Type': resposta.headers.get('content-type'),
        'Content-Disposition': resposta.headers.get('content-disposition') || 'inline',
        'Cache-Control': 'no-store',
        // a prévia é HTML vindo da API: só estilo e fonte, nenhum script
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com",
      },
    });
  }
  return NextResponse.json(dados, { status });
}

export { repassar as GET, repassar as POST, repassar as PUT, repassar as DELETE };
