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
  const { status, dados } = await escalaApi(caminho.join('/'), {
    method: request.method,
    ator: `${sessao.nome} #${sessao.id}`,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0].trim(),
    search: new URL(request.url).search,
    body: comCorpo ? await request.json().catch(() => ({})) : undefined,
  });
  return NextResponse.json(dados, { status });
}

export { repassar as GET, repassar as POST, repassar as PUT, repassar as DELETE };
