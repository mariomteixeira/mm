import { NextResponse } from 'next/server';
import { escalaApi } from '../../../../backend/escala/api.js';
import { COOKIE, criarSessao } from '../../../../backend/escala/sessao.js';

export const runtime = 'nodejs';

/** Etapa 1: { cpf }. Etapa 2 (só administração): { cpf, senha }. */
export async function POST(request) {
  const { cpf, senha } = await request.json().catch(() => ({}));
  if (typeof cpf !== 'string' || !cpf.trim()) {
    return NextResponse.json({ erro: 'CPF não cadastrado' }, { status: 404 });
  }
  const { status, dados } = await escalaApi('login', {
    method: 'POST',
    ip: request.headers.get('x-forwarded-for')?.split(',')[0].trim(),
    body: senha ? { cpf, senha: String(senha) } : { cpf },
  });

  if (status === 200 && dados?.precisa_senha) return NextResponse.json({ precisa_senha: true });
  if (status === 200) {
    let sessao;
    try {
      sessao = criarSessao(dados);
    } catch (erro) {
      return NextResponse.json({ erro: erro.message }, { status: 503 });
    }
    const resposta = NextResponse.json({ perfil: dados.perfil });
    resposta.cookies.set(COOKIE, sessao.valor, {
      httpOnly: true,
      sameSite: 'lax',
      // Só exige HTTPS quando o acesso é por HTTPS: no servidor local por HTTP o cookie precisa passar.
      secure: (request.headers.get('x-forwarded-proto') || new URL(request.url).protocol).startsWith('https'),
      path: '/',
      maxAge: sessao.maxAge,
    });
    return resposta;
  }

  const detalhe = dados?.detail;
  if (status === 401) return NextResponse.json({ erro: 'Senha incorreta', restam: detalhe?.restam }, { status });
  if (status === 423) {
    return NextResponse.json({ erro: 'Acesso bloqueado', bloqueado_ate: detalhe?.bloqueado_ate }, { status });
  }
  if (status === 404 || status === 422) return NextResponse.json({ erro: 'CPF não cadastrado' }, { status: 404 });
  return NextResponse.json(
    { erro: typeof detalhe === 'string' ? detalhe : 'Não foi possível entrar' },
    { status: status >= 400 ? status : 502 },
  );
}
