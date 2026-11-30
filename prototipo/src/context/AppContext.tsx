import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { AppState, Item, Fornecedor, Movimentacao, Usuario, Page } from '../types';
import { initialItens, initialFornecedores, initialMovimentacoes, initialUsuarios } from '../data/mock';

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

interface AppContextType {
  data: AppState;
  nav: NavState;
  toasts: Toast[];
  navigate: (page: Page, selectedId?: string, parentPage?: Page) => void;
  showToast: (type: 'success' | 'error', message: string) => void;
  addItem: (item: Omit<Item, 'id'>) => void;
  updateItem: (item: Item) => void;
  deleteItem: (id: string) => void;
  addFornecedor: (f: Omit<Fornecedor, 'id'>) => void;
  updateFornecedor: (f: Fornecedor) => void;
  deleteFornecedor: (id: string) => void;
  addMovimentacao: (m: Omit<Movimentacao, 'id'>) => Item | undefined;
  addUsuario: (u: Omit<Usuario, 'id'>) => void;
  updateUsuario: (u: Usuario) => void;
  deleteUsuario: (id: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

let nextId = 100;
const uid = () => String(++nextId);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppState>({
    itens: initialItens,
    fornecedores: initialFornecedores,
    movimentacoes: initialMovimentacoes,
    usuarios: initialUsuarios,
  });
  const [nav, setNav] = useState<NavState>({ page: 'login' });
  const [toasts, setToasts] = useState<Toast[]>([]);

  const navigate = useCallback((page: Page, selectedId?: string, parentPage?: Page) => {
    setNav({ page, selectedId, parentPage });
  }, []);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts(t => [...t, { id, type, message }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  const addItem = useCallback((item: Omit<Item, 'id'>) => {
    setData(d => ({ ...d, itens: [...d.itens, { ...item, id: uid() }] }));
  }, []);

  const updateItem = useCallback((item: Item) => {
    setData(d => ({ ...d, itens: d.itens.map(i => i.id === item.id ? item : i) }));
  }, []);

  const deleteItem = useCallback((id: string) => {
    setData(d => ({ ...d, itens: d.itens.filter(i => i.id !== id) }));
  }, []);

  const addFornecedor = useCallback((f: Omit<Fornecedor, 'id'>) => {
    setData(d => ({ ...d, fornecedores: [...d.fornecedores, { ...f, id: uid() }] }));
  }, []);

  const updateFornecedor = useCallback((f: Fornecedor) => {
    setData(d => ({ ...d, fornecedores: d.fornecedores.map(x => x.id === f.id ? f : x) }));
  }, []);

  const deleteFornecedor = useCallback((id: string) => {
    setData(d => ({ ...d, fornecedores: d.fornecedores.filter(f => f.id !== id) }));
  }, []);

  const addMovimentacao = useCallback((m: Omit<Movimentacao, 'id'>): Item | undefined => {
    let updatedItem: Item | undefined;
    setData(d => {
      const newMov = { ...m, id: uid() };
      const itens = d.itens.map(i => {
        if (i.id !== m.itemId) return i;
        const novaQtd = m.tipo === 'Entrada' ? i.quantidade + m.quantidade : i.quantidade - m.quantidade;
        updatedItem = { ...i, quantidade: novaQtd };
        return updatedItem;
      });
      return { ...d, itens, movimentacoes: [newMov, ...d.movimentacoes] };
    });
    return updatedItem;
  }, []);

  const addUsuario = useCallback((u: Omit<Usuario, 'id'>) => {
    setData(d => ({ ...d, usuarios: [...d.usuarios, { ...u, id: uid() }] }));
  }, []);

  const updateUsuario = useCallback((u: Usuario) => {
    setData(d => ({ ...d, usuarios: d.usuarios.map(x => x.id === u.id ? u : x) }));
  }, []);

  const deleteUsuario = useCallback((id: string) => {
    setData(d => ({ ...d, usuarios: d.usuarios.filter(u => u.id !== id) }));
  }, []);

  return (
    <AppContext.Provider value={{
      data, nav, toasts, navigate, showToast,
      addItem, updateItem, deleteItem,
      addFornecedor, updateFornecedor, deleteFornecedor,
      addMovimentacao,
      addUsuario, updateUsuario, deleteUsuario,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
