import { NextResponse } from 'next/server';
import { COOKIE } from '../../../../backend/escala/sessao.js';

export async function POST() {
  const resposta = NextResponse.json({ ok: true });
  resposta.cookies.delete(COOKIE);
  return resposta;
}
