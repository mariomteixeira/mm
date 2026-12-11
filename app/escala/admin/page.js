import { redirect } from 'next/navigation';
import { hojeBrasilia, lerSessao } from '../../../backend/escala/sessao.js';
import Admin from './Admin.jsx';

export const dynamic = 'force-dynamic';

export default async function EscalaAdminPage({ searchParams }) {
  const sessao = await lerSessao();
  if (sessao?.perfil !== 'admin') redirect('/escala');
  const { aba } = await searchParams;
  return <Admin nome={sessao.nome} hoje={hojeBrasilia()} aba={aba === 'pessoas' ? 'pessoas' : 'escala'} />;
}
