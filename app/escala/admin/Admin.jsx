'use client';

import { useState } from 'react';
import { Abas, Erro, Falha, Icone, Ossos, Topo, TRACO, SEM, cpfValido, curto, dia, diaSemana, maiuscula, mascaraCpf, mesDe, porExtenso, segundaDe, semanaRotulo, soma, useDados } from '../pecas.jsx';

const API = '/api/escala/admin';
const TURNO = { manha: 'Manhã', tarde: 'Tarde' };
const TIPO = {
  DIAS_CONSECUTIVOS: 'dias seguidos',
  DESCANSO_ENTRE_JORNADAS: 'descanso entre jornadas',
  HORAS_SEMANA: 'horas na semana',
  FOLGAS_SEMANA: 'folgas na semana',
};

export default function Admin({ nome, hoje, primeiro, aba }) {
  return (
    <>
      <Topo nome={nome.split(' ')[0]} />
      <Abas atual={aba} />
      <main className="esc-admin">
        {aba === 'pessoas' ? <Pessoas hoje={hoje} /> : aba === 'exportar' ? <Exportar primeiro={primeiro} /> : <EscalaDoDia hoje={hoje} primeiro={primeiro} />}
      </main>
    </>
  );
}

function EscalaDoDia({ hoje, primeiro }) {
  const [seg, setSeg] = useState(segundaDe(primeiro)); // abre no início da escala se ela ainda não começou
  const [sel, setSel] = useState(primeiro);
  const { dados, erro, carregando, recarregar } = useDados(`${API}/escala?inicio=${seg}&fim=${soma(seg, 6)}`);
  const datas = Array.from({ length: 7 }, (_, i) => soma(seg, i));
  const mover = (n) => {
    setSeg(soma(seg, 7 * n));
    setSel(soma(sel, 7 * n));
  };
  const alertas = (dados?.alertas || []).filter((a) => a.data >= seg && a.data <= soma(seg, 6));
  const nomes = Object.fromEntries((dados?.dias || []).flatMap((d) => d.pessoas.map((p) => [p.funcionario_id, p.nome])));
  const textoAlerta = (a) =>
    a.tipo === 'EFETIVO_MINIMO'
      ? `${maiuscula(curto(a.data))}: ${a.mensagem.replace(':', ' com')}`
      : `${maiuscula(curto(a.data))}: ${nomes[a.funcionario_id] || ''}, ${TIPO[a.tipo] || a.tipo} ${a.mensagem}`;
  const d = dados?.dias.find((x) => x.data === sel);
  const com = (status) => (d?.pessoas || []).filter((p) => p.status === status);

  return (
    <>
      <div className="esc-admin-cab">
        <h1 className="esc-titulo">Escala</h1>
        <div>
          <button type="button" className="esc-seta" aria-label="Semana anterior" onClick={() => mover(-1)}>
            <Icone d={TRACO.esquerda} traco={2.4} />
          </button>
          <span>{semanaRotulo(seg)}</span>
          <button type="button" className="esc-seta" aria-label="Próxima semana" onClick={() => mover(1)}>
            <Icone d={TRACO.direita} traco={2.4} />
          </button>
        </div>
      </div>
      <div className="esc-tira" role="group" aria-label="Dia">
        {datas.map((dt) => {
          const falta = alertas.some((a) => a.data === dt);
          return (
            <button key={dt} type="button" aria-pressed={dt === sel} data-hoje={dt === hoje || undefined} aria-label={`${porExtenso(dt)}${falta ? ', com alerta' : ''}`} onClick={() => setSel(dt)}>
              {SEM[diaSemana(dt)]}
              <b>{dia(dt)}</b>
              {falta && <i />}
            </button>
          );
        })}
      </div>

      {dados?.inicio_escala && seg === segundaDe(dados.inicio_escala) && (
        <DomingoAnterior inicio={dados.inicio_escala} aoSalvar={recarregar} />
      )}

      {erro ? (
        <Falha erro={erro} recarregar={recarregar} />
      ) : carregando ? (
        <Ossos n={8} altura={44} />
      ) : (
        <>
          {alertas.length > 0 && (
            <ul className="esc-alertas">
              {alertas.map((a, i) => (
                <li key={i}>
                  <button type="button" onClick={() => setSel(a.data)}>
                    <Icone d={TRACO.aviso} tamanho={20} />
                    {textoAlerta(a)}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <h2 className="esc-dia-titulo">{maiuscula(porExtenso(sel))}</h2>
          {!d || d.pessoas.length === 0 ? (
            <p className="esc-nota" style={{ marginTop: 0 }}>Sem registro neste dia</p>
          ) : !d.aberto ? (
            <p className="esc-nota" style={{ marginTop: 0 }}>
              Loja fechada{d.descricao ? `: ${d.descricao}` : ''}
            </p>
          ) : (
            <div className="esc-turnos">
              {['manha', 'tarde']
                .filter((t) => d.minimo[t] > 0 || d.efetivo[t] > 0)
                .map((t) => (
                  <section key={t} className="esc-turno">
                    <header>
                      <h3>{TURNO[t]}</h3>
                      <span data-falta={d.efetivo[t] < d.minimo[t] || undefined}>
                        {d.efetivo[t]} de {d.minimo[t]}
                      </span>
                    </header>
                    <ul>
                      {com('TRABALHO')
                        .filter((p) => p.turno === t)
                        .map((p) => (
                          <li key={p.funcionario_id}>
                            <span>{p.nome}</span>
                            <span>
                              {p.entrada} – {p.saida}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </section>
                ))}
            </div>
          )}
          {[['FOLGA', 'Folga'], ['FERIAS', 'Férias']].map(
            ([status, rotulo]) =>
              com(status).length > 0 && (
                <section key={status} className="esc-solto">
                  <h3>{rotulo}</h3>
                  <ul className="esc-fichas" data-tom={status === 'FERIAS' ? 'ferias' : undefined}>
                    {com(status).map((p) => (
                      <li key={p.funcionario_id}>{p.nome}</li>
                    ))}
                  </ul>
                </section>
              ),
          )}
        </>
      )}
    </>
  );
}

/** Base da primeira semana: quem trabalhou no domingo antes do início da escala. */
function DomingoAnterior({ inicio, aoSalvar }) {
  let domingo = soma(inicio, -1);
  while (diaSemana(domingo) !== 6) domingo = soma(domingo, -1);
  const gente = useDados(`${API}/funcionarios`);
  const base = useDados(`${API}/base`);
  const [marcadas, setMarcadas] = useState(null); // null = o que está salvo
  const [estado, setEstado] = useState('');
  if (!gente.dados || !base.dados) return null;
  const pessoas = gente.dados.filter((p) => p.ativo && p.na_escala);
  const salvas = base.dados.find((b) => b.data === domingo)?.trabalharam || [];
  const atuais = marcadas ?? salvas;
  const primeiro = (p) => p.nome.split(' ')[0];
  const rotulo = (p) => (pessoas.filter((q) => primeiro(q) === primeiro(p)).length > 1 ? p.nome : primeiro(p));
  const alternar = (id) =>
    setMarcadas((m) => ((m ?? salvas).includes(id) ? (m ?? salvas).filter((x) => x !== id) : [...(m ?? salvas), id]));

  async function salvar() {
    setEstado('salvando');
    const r = await fetch(`${API}/base/${domingo}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trabalharam: atuais }),
    }).catch(() => null);
    if (!r?.ok) return setEstado('erro');
    setMarcadas(null);
    setEstado('');
    base.recarregar();
    return aoSalvar();
  }

  return (
    <section className="esc-base">
      <header>
        <h2>
          Trabalharam no domingo {dia(domingo)}/{domingo.slice(5, 7)}
        </h2>
        <span>
          {atuais.length} de {pessoas.length}
        </span>
      </header>
      <div className="esc-filtros" role="group" aria-label="Quem trabalhou">
        {pessoas.map((p) => (
          <button key={p.id} type="button" aria-pressed={atuais.includes(p.id)} onClick={() => alternar(p.id)}>
            {rotulo(p)}
          </button>
        ))}
      </div>
      {estado === 'erro' && <Erro>Não foi possível salvar</Erro>}
      {marcadas && (
        <button type="button" className="esc-botao" style={{ minHeight: 48, marginTop: 12 }} disabled={estado === 'salvando'} onClick={salvar}>
          Salvar
        </button>
      )}
    </section>
  );
}

/** Folha do mês em PDF. As opções viram a consulta da API; a prévia é a mesma folha, em HTML. */
function Exportar({ primeiro }) {
  const [ref, setRef] = useState(`${primeiro.slice(0, 8)}01`); // dia 1 do mês mostrado
  const [op, setOp] = useState({ mostrar: 'tudo', turno: '', folha: 'paisagem', horarios: false });
  const [ampliado, setAmpliado] = useState(false);
  const [estado, setEstado] = useState('');
  const proximo = `${soma(ref, 32).slice(0, 8)}01`;
  const mes = useDados(`${API}/escala?inicio=${ref}&fim=${soma(proximo, -1)}`);
  const tem = mes.dados?.dias.some((d) => d.pessoas.length > 0);
  const comeco = mes.dados?.inicio_escala;
  const consulta = new URLSearchParams({
    mes: ref.slice(0, 7),
    ...(op.mostrar !== 'tudo' && { mostrar: op.mostrar }),
    ...(op.turno && { turno: op.turno }),
    ...(op.folha !== 'paisagem' && { folha: op.folha }),
    ...(op.horarios && { horarios: '1' }),
  });
  const url = `${API}/escala/pdf?${consulta}`;
  const mudar = (campo, valor) => {
    setOp({ ...op, [campo]: valor });
    setEstado('');
  };
  const opcoes = (campo, itens) => (
    <div className="esc-duplo" data-n={itens.length}>
      {itens.map(([valor, rotulo]) => (
        <button key={valor} type="button" aria-pressed={op[campo] === valor} onClick={() => mudar(campo, valor)}>
          {rotulo}
        </button>
      ))}
    </div>
  );

  async function baixar() {
    setEstado('gerando');
    const r = await fetch(url, { cache: 'no-store' }).catch(() => null);
    if (!r?.ok) return setEstado('erro');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await r.blob());
    link.download = `escala-${ref.slice(0, 7)}.pdf`;
    link.click();
    URL.revokeObjectURL(link.href);
    return setEstado('');
  }

  return (
    <>
      <div className="esc-admin-cab">
        <h1 className="esc-titulo">Exportar</h1>
        <div>
          <button type="button" className="esc-seta" aria-label="Mês anterior" onClick={() => setRef(`${soma(ref, -1).slice(0, 8)}01`)}>
            <Icone d={TRACO.esquerda} traco={2.4} />
          </button>
          <span>
            {mesDe(ref)} {ref.slice(0, 4)}
          </span>
          <button type="button" className="esc-seta" aria-label="Próximo mês" onClick={() => setRef(proximo)}>
            <Icone d={TRACO.direita} traco={2.4} />
          </button>
        </div>
      </div>
      <div className="esc-exp">
        <div className="esc-form">
          <fieldset>
            <legend>Mostrar</legend>
            {opcoes('mostrar', [['tudo', 'Trabalho e folga'], ['folgas', 'Só folgas']])}
          </fieldset>
          <fieldset>
            <legend>Turno</legend>
            {opcoes('turno', [['', 'Todos'], ['manha', 'Manhã'], ['tarde', 'Tarde']])}
          </fieldset>
          <fieldset>
            <legend>Folha</legend>
            {opcoes('folha', [['paisagem', 'Paisagem'], ['retrato', 'Retrato']])}
          </fieldset>
          <label className="esc-marcar">
            <input type="checkbox" checked={op.horarios} onChange={(e) => mudar('horarios', e.target.checked)} />
            Horário de cada pessoa
          </label>
        </div>
        <div className="esc-exp-previa">
          {mes.erro ? (
            <Falha erro={mes.erro} recarregar={mes.recarregar} />
          ) : mes.carregando ? (
            <Ossos n={1} altura={260} />
          ) : !tem ? (
            <p className="esc-nota">
              {comeco > soma(proximo, -1) ? `Sem escala antes de ${comeco.slice(8)}/${comeco.slice(5, 7)}/${comeco.slice(0, 4)}` : 'Sem escala neste mês'}
            </p>
          ) : (
            <>
              <div className="esc-exp-barra">
                <span>A4 · 1 página</span>
                <button type="button" aria-pressed={ampliado} onClick={() => setAmpliado(!ampliado)}>
                  <Icone d={TRACO.lupa} tamanho={20} />
                  {ampliado ? 'Ajustar' : 'Ampliar'}
                </button>
              </div>
              <div className="esc-exp-rolo" data-zoom={ampliado || undefined}>
                {/* key: cada opção cria um iframe novo, sem empilhar páginas no botão Voltar */}
                <iframe key={url} title={`Prévia da folha de ${mesDe(ref)}`} src={`${url}&formato=html`} data-folha={op.folha} />
              </div>
            </>
          )}
        </div>
        <div className="esc-exp-acao">
          <button type="button" className="esc-botao" disabled={!tem || estado === 'gerando'} onClick={baixar}>
            <Icone d={TRACO.baixar} traco={2.4} />
            {estado === 'gerando' ? 'Gerando…' : 'Baixar PDF'}
          </button>
          {estado === 'erro' && <Erro>Não foi possível gerar o PDF</Erro>}
        </div>
      </div>
    </>
  );
}

function Pessoas({ hoje }) {
  const gente = useDados(`${API}/funcionarios`);
  const jornadas = useDados(`${API}/jornadas`);
  const [categoria, setCategoria] = useState(null);
  const [ficha, setFicha] = useState(undefined); // undefined = lista, null = nova pessoa, objeto = edição
  const todos = gente.dados || [];
  const categorias = [...new Set(todos.map((p) => p.categoria))].sort();

  if (ficha !== undefined) {
    return (
      <Ficha
        pessoa={ficha}
        jornadas={jornadas.dados || []}
        categorias={categorias}
        fechar={(salvou) => {
          setFicha(undefined);
          if (salvou) gente.recarregar();
        }}
      />
    );
  }
  const selos = (p) => [
    p.perfil === 'admin' && ['Admin'],
    p.bloqueado_ate && Date.parse(p.bloqueado_ate) > Date.now() && ['Bloqueado', 'aviso'],
    p.inicio > hoje && [`Começa ${p.inicio.slice(8)}/${p.inicio.slice(5, 7)}`, 'aviso'],
    !p.ativo && ['Desligada', 'apagado'],
    p.ativo && !p.cpf_final && ['Sem CPF', 'apagado'],
  ].filter(Boolean);

  return (
    <>
      <div className="esc-admin-cab">
        <h1 className="esc-titulo">Pessoas</h1>
        <button type="button" className="esc-botao" style={{ minHeight: 44, padding: '0 18px 0 14px', fontSize: 16, gap: 6 }} onClick={() => setFicha(null)}>
          <Icone d={TRACO.mais} tamanho={20} traco={2.6} />
          Adicionar
        </button>
      </div>
      {gente.erro ? (
        <Falha erro={gente.erro} recarregar={gente.recarregar} />
      ) : gente.carregando ? (
        <Ossos n={8} altura={56} />
      ) : (
        <>
          <div className="esc-filtros" role="group" aria-label="Categoria">
            {[[null, 'Todos', todos.length], ...categorias.map((c) => [c, c, todos.filter((p) => p.categoria === c).length])].map(([id, rotulo, n]) => (
              <button key={rotulo} type="button" aria-pressed={categoria === id} onClick={() => setCategoria(id)}>
                {rotulo}
                <span>{n}</span>
              </button>
            ))}
          </div>
          <ul className="esc-pessoas">
            {todos
              .filter((p) => !categoria || p.categoria === categoria)
              .map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setFicha(p)}>
                    <span>
                      <strong>{p.nome}</strong>
                      <small>
                        {p.categoria} · {p.na_escala ? `${TURNO[p.turno]}${p.entrada ? ` · entra ${p.entrada}` : ''}` : 'Fora da escala'}
                      </small>
                    </span>
                    <span className="esc-selos">
                      {selos(p).map(([texto, tom]) => (
                        <span key={texto} className="esc-selo" data-tom={tom}>
                          {texto}
                        </span>
                      ))}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </>
      )}
    </>
  );
}

function Ficha({ pessoa, jornadas, categorias, fechar }) {
  const [f, setF] = useState({
    nome: pessoa?.nome || '',
    cpf: '',
    categoria: pessoa?.categoria || 'Caixa',
    jornada_id: pessoa?.jornada_id || jornadas[0]?.id || 1,
    turno: pessoa?.turno || 'manha',
    entrada: pessoa?.entrada || '',
    inicio: pessoa?.inicio || '',
    perfil: pessoa?.perfil || 'funcionario',
    senha: '',
    na_escala: pessoa ? Boolean(pessoa.na_escala) : true,
    ativo: pessoa ? Boolean(pessoa.ativo) : true,
  });
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const muda = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const duplo = (campo, opcoes) => (
    <div className="esc-duplo">
      {opcoes.map(([valor, rotulo]) => (
        <button key={valor} type="button" aria-pressed={f[campo] === valor} onClick={() => setF({ ...f, [campo]: valor })}>
          {rotulo}
        </button>
      ))}
    </div>
  );

  async function salvar(e) {
    e.preventDefault();
    const cpf = f.cpf.replace(/\D/g, '');
    if (!f.nome.trim()) return setErro('Preencha o nome');
    if (cpf && !cpfValido(cpf)) return setErro('CPF inválido');
    if (!f.categoria.trim()) return setErro('Preencha a categoria');
    if (f.perfil === 'admin' && !cpf && !pessoa?.cpf_final) return setErro('Administração precisa de CPF');
    if (f.senha && !/^\d{4}$/.test(f.senha)) return setErro('A senha tem 4 números');
    if (f.perfil === 'admin' && !f.senha && !pessoa?.tem_senha) return setErro('Administração precisa de senha');
    setSalvando(true);
    setErro('');
    const corpo = {
      nome: f.nome, turno: f.turno, jornada_id: Number(f.jornada_id), ativo: f.ativo, categoria: f.categoria,
      perfil: f.perfil, na_escala: f.na_escala, entrada: f.entrada || null, inicio: f.inicio || null,
      ...(cpf && { cpf }), ...(f.senha && f.perfil === 'admin' && { senha: f.senha }),
    };
    try {
      const r = await fetch(pessoa ? `${API}/funcionarios/${pessoa.id}` : `${API}/funcionarios`, {
        method: pessoa ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
      });
      if (r.ok) return fechar(true);
      const d = await r.json().catch(() => null);
      const detalhe = d?.detail;
      setErro(typeof detalhe === 'string' ? maiuscula(detalhe) : Array.isArray(detalhe) ? `Confira o campo ${detalhe[0].loc.at(-1)}` : 'Não foi possível salvar');
    } catch {
      setErro('Sem conexão com o servidor');
    }
    return setSalvando(false);
  }

  return (
    <div className="esc-form-caixa">
      <button type="button" className="esc-voltar" onClick={() => fechar(false)}>
        <Icone d={TRACO.esquerda} tamanho={20} traco={2.4} />
        Pessoas
      </button>
      <h1 className="esc-titulo" style={{ fontSize: 32 }}>{pessoa ? 'Editar pessoa' : 'Nova pessoa'}</h1>
      <form className="esc-form" onSubmit={salvar} noValidate>
        <label>
          Nome
          <input className="esc-campo" autoComplete="off" placeholder="Nome completo" value={f.nome} onChange={muda('nome')} />
        </label>
        <label>
          CPF
          <input className="esc-campo" inputMode="numeric" autoComplete="off" placeholder={pessoa?.cpf_final ? `•••.•••.•••-${pessoa.cpf_final}` : '000.000.000-00'} value={f.cpf} onChange={(e) => setF({ ...f, cpf: mascaraCpf(e.target.value) })} />
        </label>
        <div className="esc-par">
          <label style={{ flex: '0 0 38%' }}>
            Categoria
            <input className="esc-campo" list="esc-categorias" autoComplete="off" value={f.categoria} onChange={muda('categoria')} />
            <datalist id="esc-categorias">
              {categorias.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
          <label>
            Jornada
            <select className="esc-campo" value={f.jornada_id} onChange={muda('jornada_id')}>
              {jornadas.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset>
          <legend>Turno</legend>
          {duplo('turno', [['manha', 'Manhã'], ['tarde', 'Tarde']])}
        </fieldset>
        <div className="esc-par">
          <label>
            Entrada própria
            <input className="esc-campo" type="time" value={f.entrada} onChange={muda('entrada')} />
          </label>
          <label>
            Início
            <input className="esc-campo" type="date" value={f.inicio} onChange={muda('inicio')} />
          </label>
        </div>
        <fieldset>
          <legend>Perfil</legend>
          {duplo('perfil', [['funcionario', 'Funcionária'], ['admin', 'Administração']])}
        </fieldset>
        {f.perfil === 'admin' && (
          <label>
            Senha de 4 dígitos
            <input className="esc-campo" type="password" inputMode="numeric" maxLength={4} autoComplete="new-password" placeholder={pessoa?.tem_senha ? '••••' : ''} value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value.replace(/\D/g, '') })} style={{ letterSpacing: '0.3em' }} />
          </label>
        )}
        <label className="esc-marcar">
          <input type="checkbox" checked={f.na_escala} onChange={muda('na_escala')} />
          Entra na escala
        </label>
        {pessoa && (
          <label className="esc-marcar">
            <input type="checkbox" checked={f.ativo} onChange={muda('ativo')} />
            Cadastro ativo
          </label>
        )}
        {erro && <Erro>{erro}</Erro>}
        <div className="esc-acoes" style={{ marginTop: 7 }}>
          <button type="button" className="esc-botao-2" onClick={() => fechar(false)}>
            Cancelar
          </button>
          <button type="submit" className="esc-botao" disabled={salvando}>
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}
