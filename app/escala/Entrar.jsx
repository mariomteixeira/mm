'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Erro, Icone, Marca, TRACO, mascaraCpf } from './pecas.jsx';

export default function Entrar() {
  const router = useRouter();
  const [etapa, setEtapa] = useState('cpf');
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(corpo) {
    setEnviando(true);
    setErro('');
    try {
      const r = await fetch('/api/escala/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.precisa_senha) {
        setEtapa('senha');
      } else if (r.ok) {
        router.replace(d.perfil === 'admin' ? '/escala/admin' : '/escala');
        router.refresh();
        return; // mantém o botão ocupado até a página trocar
      } else if (r.status === 401) {
        setErro(`Senha incorreta. ${d.restam === 1 ? 'Resta 1 tentativa' : `Restam ${d.restam} tentativas`}.`);
      } else if (r.status === 423) {
        setErro(`Acesso bloqueado até ${d.bloqueado_ate?.slice(11, 16)}.`);
      } else {
        setErro(d.erro || 'Não foi possível entrar');
      }
    } catch {
      setErro('Sem conexão com o servidor');
    }
    setSenha('');
    setEnviando(false);
  }

  const enviarCpf = (e) => {
    e.preventDefault();
    if (cpf.replace(/\D/g, '').length !== 11) setErro('Digite os 11 números do CPF');
    else enviar({ cpf });
  };
  const digitarSenha = (e) => {
    const nova = e.target.value.replace(/\D/g, '').slice(0, 4);
    setSenha(nova);
    if (nova.length === 4 && !enviando) enviar({ cpf, senha: nova });
  };

  return (
    <>
      <header className="esc-capa" data-etapa={etapa}>
        <div>
          <Marca />
          <h1 className="esc-titulo">{etapa === 'cpf' ? 'Escala' : 'Senha'}</h1>
        </div>
      </header>
      <div className="esc-faixa" aria-hidden="true" />

      {etapa === 'cpf' ? (
        <form className="esc-entrar" onSubmit={enviarCpf} noValidate>
          <label className="esc-rotulo" htmlFor="cpf">
            CPF
          </label>
          <input
            id="cpf"
            className="esc-campo esc-campo-cpf"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            placeholder="000.000.000-00"
            value={cpf}
            aria-invalid={erro ? 'true' : undefined}
            onChange={(e) => {
              setCpf(mascaraCpf(e.target.value));
              setErro('');
            }}
          />
          {erro && <Erro>{erro}</Erro>}
          <button type="submit" className="esc-botao" style={{ marginTop: 12 }} disabled={enviando}>
            Continuar
            <Icone d={TRACO.seguir} tamanho={20} traco={2.4} />
          </button>
        </form>
      ) : (
        <form
          className="esc-entrar"
          style={{ gap: 18 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (senha.length === 4) enviar({ cpf, senha });
            else setErro('Digite os 4 números da senha');
          }}
          noValidate
        >
          <div className="esc-linha-cpf">
            <span>•••.•••.•••-{cpf.slice(-2)}</span>
            <button
              type="button"
              className="esc-link"
              onClick={() => {
                setEtapa('cpf');
                setSenha('');
                setErro('');
              }}
            >
              Trocar CPF
            </button>
          </div>
          <label className="esc-casas" data-erro={erro ? 'true' : undefined}>
            <span className="esc-so-leitor">Senha de 4 dígitos</span>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} aria-hidden="true" data-ativa={i === senha.length}>
                {i < senha.length && <i />}
              </span>
            ))}
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              maxLength={4}
              value={senha}
              onChange={digitarSenha}
              disabled={enviando}
            />
          </label>
          {erro && <Erro>{erro}</Erro>}
          <button type="submit" className="esc-botao" disabled={enviando}>
            Entrar
            <Icone d={TRACO.seguir} tamanho={20} traco={2.4} />
          </button>
        </form>
      )}
    </>
  );
}
