import { redirect } from 'next/navigation';
import { aPartirDoInicio, hojeBrasilia, lerSessao } from '../../../backend/escala/sessao.js';
import Admin from './Admin.jsx';

export const dynamic = 'force-dynamic';

export default async function EscalaAdminPage({ searchParams }) {
  const sessao = await lerSessao();
  if (sessao?.perfil !== 'admin') redirect('/escala');
  const { aba } = await searchParams;
  const hoje = hojeBrasilia();
  return <Admin nome={sessao.nome} hoje={hoje} primeiro={await aPartirDoInicio(hoje)} aba={['pessoas', 'exportar'].includes(aba) ? aba : 'escala'} />;
}
