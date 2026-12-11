import { NextResponse } from 'next/server';
import { escalaApi } from '../../../../backend/escala/api.js';
import { VERSION } from '../../../../backend/version.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** O site alcança a API da escala? Quais versões estão no ar? Sem sessão: não devolve dado de ninguém. */
export async function GET() {
  const inicio = Date.now();
  const { status, dados } = await escalaApi('saude');
  const ok = status === 200 && dados?.ok === true;
  const api = ok ? { versao: dados.versao, codigo: dados.codigo, pdf: dados.pdf } : { erro: dados?.detail ?? null };
  return NextResponse.json({ ok, site: VERSION, api: { status, ms: Date.now() - inicio, ...api } }, { status: ok ? 200 : 503 });
}
