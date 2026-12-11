'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/* Datas como texto YYYY-MM-DD, contas em UTC: o fuso do aparelho não muda o dia. */
const paraData = (s) => new Date(`${s}T00:00:00Z`);
export const soma = (s, n) => {
  const d = paraData(s);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const diaSemana = (s) => (paraData(s).getUTCDay() + 6) % 7; // 0 = segunda
export const segundaDe = (s) => soma(s, -diaSemana(s));
export const dia = (s) => Number(s.slice(8));
export const SEM = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
export const SEMANA = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
export const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const mesDe = (s) => MES[Number(s.slice(5, 7)) - 1];
export const porExtenso = (s) => `${SEMANA[diaSemana(s)]}, ${dia(s)} de ${mesDe(s)}`;
export const curto = (s) => `${SEM[diaSemana(s)]} ${dia(s)}`;
export const semanaRotulo = (seg) => {
  const dom = soma(seg, 6);
  const mesmoMes = seg.slice(5, 7) === dom.slice(5, 7);
  return `${dia(seg)}${mesmoMes ? '' : ` ${mesDe(seg).slice(0, 3)}`} – ${dia(dom)} ${mesDe(dom).slice(0, 3)}`;
};
export const lista = (itens) => (itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`);

export function Icone({ d, tamanho = 22, traco = 2.2 }) {
  return (
    <svg aria-hidden="true" width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={traco} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
export const TRACO = {
  esquerda: 'M15 5l-7 7 7 7',
  direita: 'M9 5l7 7-7 7',
  seguir: 'M5 12h14M13 6l6 6-6 6',
  aviso: 'M12 4l9 15.5H3L12 4zM12 10v4.5M12 17.2h.01',
  mais: 'M12 5v14M5 12h14',
  baixar: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14',
  lupa: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.8-4.8M10.5 8v5M8 10.5h5',
  escala: 'M6 5h12a2.5 2.5 0 012.5 2.5v10A2.5 2.5 0 0118 20H6a2.5 2.5 0 01-2.5-2.5v-10A2.5 2.5 0 016 5zM3.5 10h17M8 3v4M16 3v4',
  pessoas: 'M12.2 8.5a3.2 3.2 0 11-6.4 0 3.2 3.2 0 016.4 0zM3 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5M16 5.6a3.2 3.2 0 010 5.8M18.2 14.9c1.5.8 2.5 2.3 2.8 4.6',
};

export function Marca() {
  return (
    <div className="esc-marca">
      Mercado <em>MM</em>
    </div>
  );
}

export function Topo({ nome }) {
  const router = useRouter();
  const sair = async () => {
    await fetch('/api/escala/sair', { method: 'POST' });
    router.replace('/escala');
    router.refresh();
  };
  return (
    <>
      <header className="esc-topo">
        <div>
          <Marca />
          <div className="esc-quem">
            <span>{nome}</span>
            <button type="button" className="esc-sair" onClick={sair}>
              Sair
            </button>
          </div>
        </div>
      </header>
      <div className="esc-faixa" aria-hidden="true" />
    </>
  );
}

export function Erro({ children }) {
  return (
    <p className="esc-erro" role="alert">
      <Icone d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 7.5V13M12 16.5h.01" tamanho={18} />
      {children}
    </p>
  );
}

/** Busca JSON e recarrega quando a URL muda. 401 = sessão acabou: volta para o login. */
export function useDados(url) {
  const router = useRouter();
  const [estado, setEstado] = useState({ url: null, dados: null, erro: null });
  const [volta, setVolta] = useState(0);
  useEffect(() => {
    if (!url) return undefined;
    let vivo = true;
    fetch(url, { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) {
          router.replace('/escala');
          router.refresh();
          return;
        }
        const dados = await r.json().catch(() => null);
        if (!vivo) return;
        if (r.ok) setEstado({ url, dados, erro: null });
        else setEstado({ url, dados: null, erro: dados?.erro || (typeof dados?.detail === 'string' ? dados.detail : 'Não foi possível carregar') });
      })
      .catch(() => vivo && setEstado({ url, dados: null, erro: 'Sem conexão com o servidor' }));
    return () => {
      vivo = false;
    };
  }, [url, volta, router]);
  const recarregar = useCallback(() => setVolta((n) => n + 1), []);
  const atual = estado.url === url;
  return { dados: atual ? estado.dados : null, erro: atual ? estado.erro : null, carregando: !atual, recarregar };
}

export function Falha({ erro, recarregar }) {
  return (
    <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
      <Erro>{erro}</Erro>
      <button type="button" className="esc-botao-2" onClick={recarregar}>
        Tentar de novo
      </button>
    </div>
  );
}

export function Ossos({ n = 7, altura = 50 }) {
  return (
    <div aria-busy="true" aria-label="Carregando" style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="esc-osso" style={{ height: altura }} />
      ))}
    </div>
  );
}

export const mascaraCpf = (texto) => {
  const d = texto.replace(/\D/g, '').slice(0, 11);
  const p = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9)].filter(Boolean).join('.');
  return d.length > 9 ? `${p}-${d.slice(9)}` : p;
};
/** Dígitos verificadores do CPF (módulo 11), a mesma conta da API. */
export const cpfValido = (d) =>
  d.length === 11 &&
  !/^(\d)\1{10}$/.test(d) &&
  [9, 10].every((n) => ((d.slice(0, n).split('').reduce((s, c, i) => s + c * (n + 1 - i), 0) * 10) % 11) % 10 === Number(d[n]));
export const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Abas da administração: no celular ficam fixas embaixo, no computador logo abaixo do topo. */
export function Abas({ atual }) {
  const itens = [
    ['escala', 'Escala', '/escala/admin', TRACO.escala],
    ['pessoas', 'Pessoas', '/escala/admin?aba=pessoas', TRACO.pessoas],
    ['exportar', 'Exportar', '/escala/admin?aba=exportar', TRACO.baixar],
    ['logs', 'Logs', '/escala/logs', 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'],
  ];
  return (
    <nav className="esc-abas" aria-label="Administração">
      {itens.map(([id, rotulo, href, d]) => (
        <a key={id} href={href} aria-current={atual === id ? 'page' : undefined}>
          <Icone d={d} tamanho={24} traco={2} />
          {rotulo}
        </a>
      ))}
    </nav>
  );
}
