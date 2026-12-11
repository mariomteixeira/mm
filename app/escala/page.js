import { redirect } from 'next/navigation';
import { aPartirDoInicio, diaSeguinte, hojeBrasilia, lerSessao } from '../../backend/escala/sessao.js';
import Entrar from './Entrar.jsx';
import MinhaEscala from './MinhaEscala.jsx';

export const dynamic = 'force-dynamic';

export default async function EscalaPage() {
  const sessao = await lerSessao();
  if (sessao?.perfil === 'admin') redirect('/escala/admin');
  if (!sessao) return <Entrar />;
  const hoje = hojeBrasilia();
  const amanha = diaSeguinte(hoje);
  return <MinhaEscala nome={sessao.nome} hoje={hoje} amanha={amanha} alvo={await aPartirDoInicio(amanha)} />;
}
