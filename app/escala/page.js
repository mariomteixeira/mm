import { redirect } from 'next/navigation';
import { hojeBrasilia, lerSessao } from '../../backend/escala/sessao.js';
import Entrar from './Entrar.jsx';
import MinhaEscala from './MinhaEscala.jsx';

export const dynamic = 'force-dynamic';

export default async function EscalaPage() {
  const sessao = await lerSessao();
  if (sessao?.perfil === 'admin') redirect('/escala/admin');
  return sessao ? <MinhaEscala nome={sessao.nome} hoje={hojeBrasilia()} /> : <Entrar />;
}
