'use client';

import { useEffect, useState } from 'react';
import { Abas, Falha, Ossos, Topo, useDados } from '../pecas.jsx';

const API = '/api/escala/admin/logs';
const TABELA = { funcionarios: 'Pessoa', jornadas: 'Jornada', horarios: 'Horário', calendario: 'Calendário', ferias: 'Férias', regras: 'Regra' };
const DIA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const quando = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)} ${iso.slice(11, 19)}`;
const valor = (v) => (v === null || v === undefined || v === '' ? 'vazio' : String(v));

function alvo(m) {
  const linha = m.depois || m.antes || {};
  if (m.tabela === 'horarios') return DIA[m.chave] || m.chave;
  return linha.nome || linha.descricao || m.chave;
}

export default function Logs({ nome }) {
  const [qual, setQual] = useState('mudancas');
  const [gravacoes, setGravacoes] = useState(false);
  const [antes, setAntes] = useState(null);
  const [itens, setItens] = useState([]);
  const filtro = qual === 'requisicoes' && gravacoes ? '&gravacoes=true' : '';
  const pagina = useDados(`${API}/${qual}?limite=50${filtro}${antes ? `&antes=${antes}` : ''}`);

  // Cada página que chega entra no fim da lista; trocar de visão ou filtro recomeça do zero.
  useEffect(() => {
    if (pagina.dados) setItens((atuais) => (antes ? [...atuais, ...pagina.dados.itens] : pagina.dados.itens));
  }, [pagina.dados, antes]);
  const trocar = (fazer) => {
    setItens([]);
    setAntes(null);
    fazer();
  };

  return (
    <>
      <Topo nome={nome.split(' ')[0]} />
      <Abas atual="logs" />
      <main className="esc-admin">
        <div className="esc-admin-cab">
          <h1 className="esc-titulo">Logs</h1>
          <div className="esc-troca" role="group" aria-label="Tipo de log">
            {[['mudancas', 'Mudanças'], ['requisicoes', 'Requisições']].map(([id, rotulo]) => (
              <button key={id} type="button" aria-pressed={qual === id} onClick={() => trocar(() => setQual(id))}>
                {rotulo}
              </button>
            ))}
          </div>
        </div>
        {qual === 'requisicoes' && (
          <label className="esc-marcar" style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontWeight: 600 }}>
            <input type="checkbox" checked={gravacoes} onChange={(e) => trocar(() => setGravacoes(e.target.checked))} />
            Só gravações
          </label>
        )}

        {pagina.erro ? (
          <Falha erro={pagina.erro} recarregar={pagina.recarregar} />
        ) : itens.length === 0 && pagina.carregando ? (
          <Ossos n={8} altura={56} />
        ) : itens.length === 0 ? (
          <p className="esc-nota">Nenhum registro</p>
        ) : (
          <ol className="esc-logs">
            {itens.map((item) => (qual === 'mudancas' ? <Mudanca key={item.id} m={item} /> : <Requisicao key={item.id} r={item} />))}
          </ol>
        )}
        {itens.length > 0 && pagina.dados?.proximo && (
          <button type="button" className="esc-botao-2" style={{ marginTop: 16, alignSelf: 'center' }} disabled={pagina.carregando} onClick={() => setAntes(pagina.dados.proximo)}>
            Carregar mais
          </button>
        )}
      </main>
    </>
  );
}

function Mudanca({ m }) {
  const campos = [...new Set([...Object.keys(m.antes || {}), ...Object.keys(m.depois || {})])].filter(
    (c) => valor(m.antes?.[c]) !== valor(m.depois?.[c]) && (m.acao === 'alterou' || valor((m.depois || m.antes)[c]) !== 'vazio'),
  );
  return (
    <li>
      <header>
        <strong>
          {TABELA[m.tabela] || m.tabela}: {alvo(m)}
        </strong>
        <span className="esc-selo" data-tom={m.acao === 'removeu' ? 'aviso' : m.acao === 'criou' ? undefined : 'apagado'}>
          {m.acao}
        </span>
      </header>
      <p>
        <time dateTime={m.quando}>{quando(m.quando)}</time> · {m.quem}
      </p>
      <dl>
        {campos.map((c) => (
          <div key={c}>
            <dt>{c}</dt>
            <dd>
              {m.acao === 'alterou' ? (
                <>
                  <s>{valor(m.antes[c])}</s> {valor(m.depois[c])}
                </>
              ) : (
                valor((m.depois || m.antes)[c])
              )}
            </dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

function Requisicao({ r }) {
  return (
    <li>
      <header>
        <strong className="esc-rota">
          {r.metodo} {r.rota.replace('/api/', '/')}
        </strong>
        <span className="esc-selo" data-tom={r.status >= 500 ? 'erro' : r.status >= 400 ? 'aviso' : 'apagado'}>
          {r.status}
        </span>
      </header>
      <p>
        <time dateTime={r.quando}>{quando(r.quando)}</time> · {r.quem} · {r.ms} ms{r.ip ? ` · ${r.ip}` : ''}
      </p>
      {(r.consulta || r.corpo) && (
        <pre>
          {r.consulta ? `?${r.consulta}` : ''}
          {r.consulta && r.corpo ? '\n' : ''}
          {r.corpo || ''}
        </pre>
      )}
    </li>
  );
}
