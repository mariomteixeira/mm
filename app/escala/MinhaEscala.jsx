'use client';

import { useState } from 'react';
import { Falha, Icone, Ossos, Topo, TRACO, SEM, curto, dia, diaSemana, lista, maiuscula, mesDe, porExtenso, segundaDe, semanaRotulo, soma, useDados } from './pecas.jsx';

const TURNO = { manha: 'Manhã', tarde: 'Tarde' };
const ROTULO = { FOLGA: 'Folga', FERIAS: 'Férias', FECHADO: 'Loja fechada' };
const duracao = (min) => `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`;
const texto = (d) => (d?.status === 'TRABALHO' ? `${d.entrada} – ${d.saida}` : ROTULO[d?.status] || '—');
const url = (inicio, fim) => `/api/escala/minha?inicio=${inicio}&fim=${fim}`;

export default function MinhaEscala({ nome, hoje, amanha, alvo }) {
  const [visao, setVisao] = useState('semana');
  // Destaque é o dia seguinte (pedido do dono em 11/12/2026) ou o 1º dia da escala, se ela ainda não começou.
  const [ref, setRef] = useState(alvo);
  const seg = segundaDe(ref);
  const primeiro = `${ref.slice(0, 8)}01`;
  const proximoMes = `${soma(primeiro, 32).slice(0, 8)}01`;
  const [inicio, fim] =
    visao === 'semana' ? [seg, soma(seg, 6)] : [segundaDe(primeiro), soma(segundaDe(soma(proximoMes, -1)), 6)];
  const periodo = useDados(url(inicio, fim));
  const porData = Object.fromEntries((periodo.dados?.dias || []).map((d) => [d.data, d]));
  const datas = [];
  for (let d = inicio; d <= fim; d = soma(d, 1)) datas.push(d);
  const mover = (n) =>
    setRef(visao === 'semana' ? soma(seg, 7 * n) : n > 0 ? proximoMes : `${soma(primeiro, -1).slice(0, 8)}01`);
  const noMes = datas.filter((d) => d.slice(0, 7) === ref.slice(0, 7));
  const doMes = (status) => noMes.filter((d) => porData[d]?.status === status);

  return (
    <>
      <Topo nome={nome.split(' ')[0]} />
      <main className="esc-coluna">
        {visao === 'semana' ? (
          <Destaque dia={alvo} amanha={alvo === amanha} />
        ) : (
          <div className="esc-cabeca">
            <h1 className="esc-titulo">{mesDe(ref)}</h1>
            <span>{ref.slice(0, 4)}</span>
          </div>
        )}

        <nav className="esc-nav" aria-label="Período" style={visao === 'mes' ? { marginTop: 14 } : undefined}>
          <div>
            <button type="button" className="esc-seta" aria-label={visao === 'semana' ? 'Semana anterior' : 'Mês anterior'} onClick={() => mover(-1)}>
              <Icone d={TRACO.esquerda} traco={2.4} />
            </button>
            {visao === 'semana' && <span>{semanaRotulo(seg)}</span>}
            <button type="button" className="esc-seta" aria-label={visao === 'semana' ? 'Próxima semana' : 'Próximo mês'} onClick={() => mover(1)}>
              <Icone d={TRACO.direita} traco={2.4} />
            </button>
          </div>
          <div className="esc-troca" role="group" aria-label="Visão">
            {[['semana', 'Semana'], ['mes', 'Mês']].map(([id, rotulo]) => (
              <button key={id} type="button" aria-pressed={visao === id} onClick={() => setVisao(id)}>
                {rotulo}
              </button>
            ))}
          </div>
        </nav>

        {periodo.erro ? (
          <Falha erro={periodo.erro} recarregar={periodo.recarregar} />
        ) : periodo.carregando ? (
          <Ossos n={visao === 'semana' ? 7 : 5} altura={visao === 'semana' ? 50 : 54} />
        ) : visao === 'semana' ? (
          <ul className="esc-dias">
            {datas.map((d) => (
              <li key={d} data-s={porData[d]?.status || undefined} data-hoje={d === alvo || undefined}>
                <span>
                  {SEM[diaSemana(d)]} <b>{dia(d)}</b>
                </span>
                <span>{texto(porData[d])}</span>
                {d === alvo && alvo === amanha && <span className="esc-selo">amanhã</span>}
              </li>
            ))}
          </ul>
        ) : (
          <>
            <div className="esc-semana-cab" aria-hidden="true">
              {SEM.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
            <ol className="esc-mes">
              {datas.map((d) => {
                const fora = d.slice(0, 7) !== ref.slice(0, 7);
                const status = fora ? undefined : porData[d]?.status;
                return (
                  <li key={d} data-s={status || undefined} data-fora={fora || undefined} data-hoje={d === hoje || undefined} aria-label={`${curto(d)}${ROTULO[status] ? `, ${ROTULO[status].toLowerCase()}` : ''}${d === hoje ? ', hoje' : ''}`}>
                    {dia(d)}
                  </li>
                );
              })}
            </ol>
            <ul className="esc-legenda">
              <li>
                <i style={{ background: 'var(--folga)', border: '1px solid var(--folga-borda)' }} />
                Folga
              </li>
              <li>
                <i style={{ background: 'var(--fechado)' }} />
                Loja fechada
              </li>
              {doMes('FERIAS').length > 0 && (
                <li>
                  <i style={{ background: '#DCE6F5', border: '1px solid #B7C8E4' }} />
                  Férias
                </li>
              )}
              <li>
                <i style={{ border: '2px solid var(--mm-blue-deep)' }} />
                Hoje
              </li>
            </ul>
            {doMes('FOLGA').length > 0 && (
              <>
                <h2 className="esc-subtitulo">Folgas em {mesDe(ref)}</h2>
                <ul className="esc-fichas">
                  {doMes('FOLGA').map((d) => (
                    <li key={d}>{curto(d)}</li>
                  ))}
                </ul>
              </>
            )}
            {doMes('FERIAS').length > 0 && (
              <p className="esc-nota">
                Férias: {curto(doMes('FERIAS')[0])} a {curto(doMes('FERIAS').at(-1))}
              </p>
            )}
            {doMes('FECHADO').map((d) => (
              <p key={d} className="esc-nota">
                Loja fechada: {curto(d)}
                {porData[d].descricao ? `, ${porData[d].descricao}` : ''}
              </p>
            ))}
          </>
        )}
      </main>
    </>
  );
}

function Destaque({ dia, amanha }) {
  const { dados, erro, carregando, recarregar } = useDados(url(dia, soma(dia, 21)));
  const dias = dados?.dias || [];
  const d = dias[0];
  // Próxima folga: a primeira depois do dia em destaque, sem contar a que já está em andamento.
  let i = 1;
  if (d?.status === 'FOLGA') while (dias[i]?.status === 'FOLGA') i += 1;
  while (i < dias.length && dias[i].status !== 'FOLGA') i += 1;
  const folgas = [];
  for (; dias[i]?.status === 'FOLGA'; i += 1) folgas.push(dias[i].data);

  return (
    <>
      <div className="esc-cabeca">
        <h1 className="esc-titulo">{amanha ? 'Amanhã' : 'Começa'}</h1>
        <span>{porExtenso(dia)}</span>
      </div>
      {erro ? (
        <Falha erro={erro} recarregar={recarregar} />
      ) : carregando ? (
        <div className="esc-osso" aria-busy="true" aria-label="Carregando" style={{ marginTop: 14, height: 172, borderRadius: 20 }} />
      ) : (
        <section className="esc-hoje">
          <strong>{d?.status ? texto(d) : 'Sem escala'}</strong>
          {d?.status === 'TRABALHO' && (
            <p>
              {TURNO[d.turno]} · {duracao(d.minutos)} de trabalho
            </p>
          )}
          {d?.status === 'FECHADO' && d.descricao && <p>{d.descricao}</p>}
          {folgas.length > 0 && (
            <dl>
              <dt>Próxima folga</dt>
              <dd>{maiuscula(lista(folgas.map(curto)))}</dd>
            </dl>
          )}
        </section>
      )}
    </>
  );
}
