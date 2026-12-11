import { redirect } from 'next/navigation';
import { lerSessao } from '../../../backend/escala/sessao.js';
import Logs from './Logs.jsx';

export const dynamic = 'force-dynamic';

export default async function EscalaLogsPage() {
  const sessao = await lerSessao();
  if (sessao?.perfil !== 'admin') redirect('/escala');
  return <Logs nome={sessao.nome} />;
}
