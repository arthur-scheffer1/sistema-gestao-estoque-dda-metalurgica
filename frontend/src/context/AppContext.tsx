import { createContext, useContext, useState, useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { AppState, Item, Fornecedor, Movimentacao, Usuario, Page, Pagina, ResumoAlertas } from '../types';
import { api, ApiError, token, definirAoExpirarSessao } from '../api/client';

interface NavState {
  page: Page;
  selectedId?: string;
  parentPage?: Page;
}

interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export type Acao = 'item:editar' | 'fornecedor:editar' | 'movimentacao:registrar' | 'usuario:gerenciar';

// docs/permissoes.md — matriz única de permissões do frontend.
const PERMISSOES: Record<Usuario['perfil'], Acao[]> = {
  Administrador: ['item:editar', 'fornecedor:editar', 'movimentacao:registrar', 'usuario:gerenciar'],
  Operador: ['movimentacao:registrar'],
  Visualizador: [],
};

export type NovoItem = Omit<Item, 'id'>;
export type NovoUsuario = Omit<Usuario, 'id'> & { senha: string };
export interface NovaMovimentacao {
  itemId: string;
  tipo: 'Entrada' | 'Saída';
  quantidade: number;
  dataHora: string;
  observacao?: string;
}

interface AppContextType {
  data: AppState;
  /** Contadores de alertas do backend (menu lateral, cabeçalho). */
  resumoAlertas: ResumoAlertas;
  /** Incrementa a cada recarga após uma alteração: telas que consultam a API refazem a busca. */
  versao: number;
  nav: NavState;
  toasts: Toast[];
  usuario: Usuario | null;
  verificandoSessao: boolean;
  navigate: (page: Page, selectedId?: string, parentPage?: Page) => void;
  showToast: (type: 'success' | 'error', message: string) => void;
  mostrarErro: (e: unknown, setErrors?: (campos: Record<string, string>) => void) => void;
  pode: (acao: Acao) => boolean;
  login: (email: string, senha: string) => Promise<void>;
  logout: (mensagem?: string) => void;
  addItem: (item: NovoItem) => Promise<void>;
  updateItem: (item: Item) => Promise<void>;
  deleteItem: (id: string) => Promise<string>;
  addFornecedor: (f: Omit<Fornecedor, 'id'>) => Promise<void>;
  updateFornecedor: (f: Fornecedor) => Promise<void>;
  deleteFornecedor: (id: string) => Promise<string>;
  addMovimentacao: (m: NovaMovimentacao) => Promise<Movimentacao>;
  addUsuario: (u: NovoUsuario) => Promise<void>;
  updateUsuario: (u: Usuario & { senha?: string }) => Promise<void>;
  deleteUsuario: (id: string) => Promise<string>;
}

const AppContext = createContext<AppContextType | null>(null);

// ─── Rotas (React Router) ↔ páginas do protótipo ────────────────
const PATHS: Partial<Record<Page, string>> = {
  login: '/login', dashboard: '/', estoque: '/estoque', 'item-detail': '/estoque', 'item-form': '/estoque',
  movimentacoes: '/movimentacoes', 'nova-movimentacao': '/movimentacoes/nova', historico: '/movimentacoes/historico',
  alertas: '/alertas', fornecedores: '/fornecedores', 'fornecedor-form': '/fornecedores',
  usuarios: '/usuarios', 'usuario-form': '/usuarios', relatorios: '/relatorios',
};

function pageFromPath(pathname: string): Page {
  const p = pathname.replace(/\/+$/, '') || '/';
  const map: Record<string, Page> = {
    '/login': 'login', '/': 'dashboard', '/estoque': 'estoque', '/movimentacoes': 'movimentacoes',
    '/movimentacoes/nova': 'nova-movimentacao', '/movimentacoes/historico': 'historico', '/alertas': 'alertas',
    '/fornecedores': 'fornecedores', '/usuarios': 'usuarios', '/relatorios': 'relatorios',
  };
  return map[p] ?? 'dashboard';
}

// ─── Conversão API → tipos do protótipo ─────────────────────────
/* eslint-disable @typescript-eslint/no-explicit-any */
const paraItem = (i: any): Item => ({
  id: String(i.id), codigo: i.codigo, nome: i.nome, descricao: i.descricao ?? '', categoria: i.categoria,
  tipo: i.tipo, fornecedorId: String(i.fornecedorId), quantidade: i.quantidade, estoqueMinimo: i.estoqueMinimo,
});
const paraFornecedor = (f: any): Fornecedor => ({ ...f, id: String(f.id) });
export const paraMov = (m: any): Movimentacao => ({
  id: String(m.id), itemId: String(m.itemId), tipo: m.tipo, quantidade: m.quantidade, data: m.dataHora,
  usuarioId: String(m.usuarioId), saldoAntes: m.saldoAntes, saldoDepois: m.saldoDepois,
  observacao: m.observacao ?? undefined, itemNome: m.itemNome, itemCodigo: m.itemCodigo, usuarioNome: m.usuarioNome,
});
const paraUsuario = (u: any): Usuario => ({ id: String(u.id), nome: u.nome, email: u.email, perfil: u.perfil, status: u.status });
/* eslint-enable @typescript-eslint/no-explicit-any */

const itemBody = (i: NovoItem) => ({
  codigo: i.codigo, nome: i.nome, descricao: i.descricao, categoria: i.categoria, tipo: i.tipo,
  fornecedorId: i.fornecedorId ? Number(i.fornecedorId) : null, estoqueMinimo: i.estoqueMinimo,
  quantidadeInicial: i.quantidade,
});

const VAZIO: AppState = { itens: [], fornecedores: [], usuarios: [] };
const RESUMO_VAZIO: ResumoAlertas = { criticos: 0, emAtencao: 0, total: 0 };
/** Tamanho máximo de página aceito pela API (spring.data.web.pageable.max-page-size). */
const TAMANHO_PAGINA = 100;

/**
 * Carrega um CATÁLOGO completo (itens ativos, fornecedores, usuários) respeitando a paginação da API:
 * lê a 1ª página, usa os metadados (totalPaginas) e busca as demais em paralelo.
 * Movimentações NÃO passam por aqui: crescem sem limite e são paginadas no servidor (Movimentações/Histórico).
 * Os contadores (alertas, dashboard) também não dependem disto: vêm de COUNT no backend.
 */
async function carregarCatalogo(path: string, params: Record<string, string | number> = {}): Promise<unknown[]> {
  const primeira = await api.get<Pagina<unknown>>(path, { ...params, size: TAMANHO_PAGINA, page: 0 });
  const restantes = await Promise.all(
    Array.from({ length: Math.max(0, primeira.totalPaginas - 1) }, (_, i) =>
      api.get<Pagina<unknown>>(path, { ...params, size: TAMANHO_PAGINA, page: i + 1 })),
  );
  return [primeira, ...restantes].flatMap(p => p.conteudo);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const routerNavigate = useNavigate();
  const [data, setData] = useState<AppState>(VAZIO);
  const [resumoAlertas, setResumoAlertas] = useState<ResumoAlertas>(RESUMO_VAZIO);
  const [versao, setVersao] = useState(0);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const nav = useMemo<NavState>(() => {
    const params = new URLSearchParams(location.search);
    const detalhe = location.pathname.match(/^\/estoque\/(\d+)\/?$/);
    return {
      page: detalhe ? 'item-detail' : pageFromPath(location.pathname),
      selectedId: detalhe ? detalhe[1] : params.get('itemId') ?? undefined,
      parentPage: (location.state as { parentPage?: Page } | null)?.parentPage,
    };
    // location.key garante um novo nav a cada navegação, mesmo para a mesma URL.
  }, [location.pathname, location.search, location.key, location.state]);

  const navigate = useCallback((page: Page, selectedId?: string, parentPage?: Page) => {
    const base = PATHS[page] ?? '/';
    const url = page === 'item-detail' && selectedId
      ? `/estoque/${selectedId}`
      : selectedId ? `${base}?itemId=${selectedId}` : base;
    routerNavigate(url, { state: parentPage ? { parentPage } : undefined });
  }, [routerNavigate]);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, type, message }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  const mostrarErro = useCallback((e: unknown, setErrors?: (campos: Record<string, string>) => void) => {
    const err = e instanceof ApiError ? e : new ApiError(0, 'Erro inesperado. Tente novamente.');
    if (setErrors && Object.keys(err.campos).length > 0) setErrors(err.campos);
    if (err.status !== 401) showToast('error', err.message);
  }, [showToast]);

  const pode = useCallback((acao: Acao) => !!usuario && PERMISSOES[usuario.perfil].includes(acao), [usuario]);

  const recarregar = useCallback(async (u: Usuario | null = usuario) => {
    if (!u) return;
    const admin = u.perfil === 'Administrador';
    const [itens, fornecedores, usuarios, resumo] = await Promise.all([
      carregarCatalogo('/itens', { sort: 'id' }),
      carregarCatalogo('/fornecedores', { sort: 'id' }),
      admin
        ? carregarCatalogo('/usuarios', { sort: 'id' })
        : api.get<{ id: number; nome: string }[]>('/usuarios/opcoes')
            .then(r => r.map(o => ({ ...o, email: '', perfil: 'Operador', status: 'Ativo' }))),
      api.get<ResumoAlertas>('/alertas/resumo'),
    ]);
    setData({
      itens: itens.map(paraItem),
      fornecedores: fornecedores.map(paraFornecedor),
      usuarios: (usuarios as unknown[]).map(paraUsuario),
    });
    setResumoAlertas(resumo);
    setVersao(v => v + 1);
  }, [usuario]);

  const logout = useCallback((mensagem?: string) => {
    token.limpar();
    setUsuario(null);
    setData(VAZIO);
    setResumoAlertas(RESUMO_VAZIO);
    routerNavigate('/login', { replace: true });
    if (mensagem) showToast('error', mensagem);
  }, [routerNavigate, showToast]);

  useEffect(() => {
    definirAoExpirarSessao(() => logout('Sessão expirada. Faça login novamente.'));
  }, [logout]);

  // Restaura a sessão ao recarregar a página (F5 não volta mais ao login).
  useEffect(() => {
    (async () => {
      if (token.obter()) {
        try {
          const u = paraUsuario(await api.get('/auth/me'));
          setUsuario(u);
          await recarregar(u);
        } catch {
          token.limpar();
        }
      }
      setVerificandoSessao(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (email: string, senha: string) => {
    const r = await api.post<{ token: string; usuario: unknown }>('/auth/login', { email, senha });
    token.salvar(r.token);
    const u = paraUsuario(r.usuario);
    setUsuario(u);
    await recarregar(u);
  }, [recarregar]);

  const comRecarga = useCallback(<T,>(p: Promise<T>) => p.then(async r => { await recarregar(); return r; }), [recarregar]);

  const value: AppContextType = {
    data, resumoAlertas, versao, nav, toasts, usuario, verificandoSessao, navigate, showToast, mostrarErro, pode, login, logout,
    addItem: i => comRecarga(api.post('/itens', itemBody(i))).then(() => undefined),
    updateItem: i => comRecarga(api.put(`/itens/${i.id}`, itemBody(i))).then(() => undefined),
    deleteItem: id => comRecarga(api.delete<{ mensagem: string }>(`/itens/${id}`)).then(r => r.mensagem),
    addFornecedor: f => comRecarga(api.post('/fornecedores', f)).then(() => undefined),
    updateFornecedor: f => comRecarga(api.put(`/fornecedores/${f.id}`, f)).then(() => undefined),
    deleteFornecedor: id => comRecarga(api.delete<{ mensagem: string }>(`/fornecedores/${id}`)).then(r => r.mensagem),
    addMovimentacao: m => comRecarga(api.post('/movimentacoes', {
      itemId: Number(m.itemId), tipo: m.tipo, quantidade: m.quantidade,
      dataHora: m.dataHora.length === 16 ? `${m.dataHora}:00` : m.dataHora, observacao: m.observacao,
    })).then(paraMov),
    addUsuario: u => comRecarga(api.post('/usuarios', u)).then(() => undefined),
    updateUsuario: u => comRecarga(api.put(`/usuarios/${u.id}`, u)).then(() => undefined),
    deleteUsuario: id => comRecarga(api.delete<{ mensagem: string }>(`/usuarios/${id}`)).then(r => r.mensagem),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
