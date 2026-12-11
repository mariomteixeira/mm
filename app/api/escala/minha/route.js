import { NextResponse } from 'next/server';
import { escalaApi } from '../../../../backend/escala/api.js';
import { lerSessao } from '../../../../backend/escala/sessao.js';

export const runtime = 'nodejs';

const DATA = /^\d{4}-\d{2}-\d{2}$/;

/** Escala só de quem está logado: os dias do período, sem os dados das colegas. */
export async function GET(request) {
  const sessao = await lerSessao();
  if (!sessao) return NextResponse.json({ erro: 'Entre de novo' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const inicio = searchParams.get('inicio') || '';
  const fim = searchParams.get('fim') || '';
  if (!DATA.test(inicio) || !DATA.test(fim)) return NextResponse.json({ erro: 'Período inválido' }, { status: 422 });

  const { status, dados } = await escalaApi('escala', {
    search: `?inicio=${inicio}&fim=${fim}`,
    ator: `${sessao.nome} #${sessao.id}`,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0].trim(),
  });
  if (status !== 200) {
    const detalhe = dados?.detail;
    return NextResponse.json({ erro: typeof detalhe === 'string' ? detalhe : 'Escala indisponível' }, { status });
  }
  const dias = dados.dias.map((dia) => {
    const eu = dia.pessoas.find((p) => p.funcionario_id === sessao.id);
    return {
      data: dia.data,
      aberto: dia.aberto,
      descricao: dia.descricao,
      status: eu?.status ?? null,
      turno: eu?.turno ?? null,
      entrada: eu?.entrada ?? null,
      saida: eu?.saida ?? null,
      minutos: eu?.minutos ?? 0,
    };
  });
  return NextResponse.json({ hoje: dados.hoje, dias });
}
