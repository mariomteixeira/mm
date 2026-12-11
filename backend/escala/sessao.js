import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { escalaApi } from './api.js';

export const COOKIE = 'mm_escala';

// shortcut: prazos da sessão não foram definidos pelo dono; trocar aqui quando ele decidir.
const DURACAO = { funcionario: 30 * 24 * 3600, admin: 12 * 3600 }; // segundos

function assinar(corpo) {
  const segredo = process.env.ESCALA_SESSION_SECRET;
  if (!segredo) throw new Error('ESCALA_SESSION_SECRET não configurado');
  return createHmac('sha256', segredo).update(corpo).digest('base64url');
}

/** Cookie assinado: o navegador guarda quem entrou, mas não consegue alterar. */
export function criarSessao({ id, nome, perfil }) {
  const maxAge = DURACAO[perfil] ?? DURACAO.funcionario;
  const exp = Math.floor(Date.now() / 1000) + maxAge;
  const corpo = Buffer.from(JSON.stringify({ id, nome, perfil, exp })).toString('base64url');
  return { valor: `${corpo}.${assinar(corpo)}`, maxAge };
}

export function lerValor(valor) {
  const [corpo, assinatura] = (valor || '').split('.');
  if (!corpo || !assinatura) return null;
  const esperada = Buffer.from(assinar(corpo));
  const recebida = Buffer.from(assinatura);
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) return null;
  try {
    const sessao = JSON.parse(Buffer.from(corpo, 'base64url').toString());
    return sessao.exp > Date.now() / 1000 ? sessao : null;
  } catch {
    return null;
  }
}

export async function lerSessao() {
  try {
    return lerValor((await cookies()).get(COOKIE)?.value);
  } catch {
    return null; // sem segredo configurado ninguém está logado
  }
}

/** O maior entre `dia` e o início da escala (ajuste da API): antes do início não há o que mostrar. */
export async function aPartirDoInicio(dia) {
  const { dados } = await escalaApi('ajustes');
  return dados?.inicio_escala > dia ? dados.inicio_escala : dia;
}

/** Hoje em Brasília (YYYY-MM-DD), igual ao "hoje" da API da escala. */
export const diaSeguinte = (dia) => new Date(Date.parse(`${dia}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);

export function hojeBrasilia() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}
