import { useEffect, useState, type DragEvent, type ReactNode } from 'react';
import { useApp } from '../context/AppContext';
import { getItemSituacao } from '../data/mock';
import type { Item } from '../types';
import {
  Btn, Input, Select, Textarea, SearchBar, SituacaoBadge,
  Modal, ConfirmDialog, Pagination, EmptyState, PageContainer
} from '../components/ui';

const CATEGORIAS = ['Chapa', 'Tubulação', 'Soldagem', 'Abrasivos', 'Fixação', 'Perfil', 'Lubrificação', 'Outros'];
const PAGE_SIZE = 8;
type SortKey = 'codigo' | 'nome' | 'quantidade' | 'situacao';
type SortDirection = 'asc' | 'desc';
type SortState = { key: SortKey; direction: SortDirection } | null;

const severity = { Normal: 1, Baixo: 2, Crítico: 3 };

function SortIcon({ direction }: { direction?: SortDirection }) {
  if (direction) {
    return (
      <span className="text-accent text-[10px]" aria-hidden="true">
        {direction === 'desc' ? '▲' : '▼'}
      </span>
    );
  }
  return (
    <svg aria-hidden="true" className="w-3.5 h-3.5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7l4-4 4 4M16 17l-4 4-4-4M12 3v18" />
    </svg>
  );
}

function SortableHeader({
  label,
  sortKey,
  sort,
  onSort,
  align = 'left',
  className = '',
  tooltip,
}: {
  label: string;
  sortKey: SortKey;
  sort: SortState;
  onSort: (key: SortKey) => void;
  align?: 'left' | 'right' | 'center';
  className?: string;
  tooltip?: string;
}) {
  const activeDirection = sort?.key === sortKey ? sort.direction : undefined;
  const ariaSort = activeDirection === 'asc' ? 'ascending' : activeDirection === 'desc' ? 'descending' : 'none';
  return (
    <th className={`px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide ${className}`} aria-sort={ariaSort}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        title={tooltip ?? `Clique para ordenar por ${label.toLowerCase()}`}
        className={`group inline-flex w-full items-center gap-1.5 cursor-pointer hover:text-gray-900 focus:outline-none focus:text-accent ${
          align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : 'justify-start'
        }`}
      >
        {label}
        <SortIcon direction={activeDirection} />
      </button>
    </th>
  );
}

function PinIcon({ filled }: { filled: boolean }) {
  return (
    <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 17v5M7 3h10l-2 6 3 3v2H6v-2l3-3-2-6z" />
    </svg>
  );
}

function GripIcon() {
  return (
    <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="8" cy="6" r="1.5" /><circle cx="16" cy="6" r="1.5" />
      <circle cx="8" cy="12" r="1.5" /><circle cx="16" cy="12" r="1.5" />
      <circle cx="8" cy="18" r="1.5" /><circle cx="16" cy="18" r="1.5" />
    </svg>
  );
}

function StatusChip({
  active,
  onClick,
  children,
  tone = 'neutral',
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  tone?: 'neutral' | 'critical' | 'normal';
}) {
  const tones = {
    neutral: active ? 'border-accent bg-accent text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400',
    critical: active ? 'border-red-600 bg-red-600 text-white' : 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100',
    normal: active ? 'border-green-600 bg-green-600 text-white' : 'border-green-300 bg-green-50 text-green-700 hover:bg-green-100',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

function lerPrefs(chave: string): { fixados?: string[]; ordem?: string[] } {
  try {
    return JSON.parse(localStorage.getItem(chave) ?? '{}');
  } catch {
    return {};
  }
}

const empty: Omit<Item, 'id'> = {
  codigo: '', nome: '', descricao: '', categoria: '', tipo: 'Material',
  fornecedorId: '', quantidade: 0, estoqueMinimo: 0,
};

export function Estoque() {
  const { data, nav, usuario, navigate, addItem, updateItem, deleteItem, showToast, mostrarErro, pode } = useApp();
  // RN11: prioridade manual e itens fixados ficam só no navegador, salvos por usuário.
  const chavePrefs = `dda.estoque.${usuario?.id ?? 'anonimo'}`;
  const podeEditar = pode('item:editar');
  const podeMover = pode('movimentacao:registrar');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterForn, setFilterForn] = useState('');
  const [filterSit, setFilterSit] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<null | 'new' | 'edit' | 'detail' | 'delete'>(null);
  const [selected, setSelected] = useState<Item | null>(null);
  const [form, setForm] = useState<Omit<Item, 'id'>>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<SortState>(null);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => new Set(lerPrefs(chavePrefs).fixados ?? []));
  const [manualOrder, setManualOrder] = useState<string[]>(() => {
    const salva = lerPrefs(chavePrefs).ordem ?? [];
    return [...salva, ...data.itens.map(item => item.id).filter(id => !salva.includes(id))];
  });
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(chavePrefs, JSON.stringify({ fixados: [...pinnedIds], ordem: manualOrder }));
  }, [chavePrefs, pinnedIds, manualOrder]);

  // URL /estoque/:id abre o modal de detalhes do item (link compartilhável, F5 mantém).
  useEffect(() => {
    if (nav.page !== 'item-detail' || !nav.selectedId) return;
    const item = data.itens.find(i => i.id === nav.selectedId);
    if (item) {
      setSelected(item);
      setModal('detail');
    } else {
      showToast('error', 'Item não encontrado.');
      navigate('estoque');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav]);

  const fecharModal = () => {
    setModal(null);
    if (nav.page === 'item-detail') navigate('estoque');
  };

  useEffect(() => {
    setManualOrder(current => {
      const activeIds = new Set(data.itens.map(item => item.id));
      const retained = current.filter(id => activeIds.has(id));
      const added = data.itens.map(item => item.id).filter(id => !retained.includes(id));
      return [...retained, ...added];
    });
    setPinnedIds(current => new Set([...current].filter(id => data.itens.some(item => item.id === id))));
  }, [data.itens]);

  const filtered = data.itens.filter(i => {
    const q = search.toLowerCase();
    const matchSearch = !q || i.codigo.toLowerCase().includes(q) || i.nome.toLowerCase().includes(q) ||
      i.categoria.toLowerCase().includes(q) || data.fornecedores.find(f => f.id === i.fornecedorId)?.nome.toLowerCase().includes(q);
    const matchCat = !filterCat || i.categoria === filterCat;
    const matchForn = !filterForn || i.fornecedorId === filterForn;
    const matchSit = !filterSit || getItemSituacao(i) === filterSit;
    return matchSearch && matchCat && matchForn && matchSit;
  });

  const ordered = [...filtered].sort((a, b) => {
    const pinDifference = Number(pinnedIds.has(b.id)) - Number(pinnedIds.has(a.id));
    if (pinDifference) return pinDifference;

    const manualDifference = manualOrder.indexOf(a.id) - manualOrder.indexOf(b.id);
    if (!sort) return manualDifference;

    let comparison = 0;
    if (sort.key === 'codigo') comparison = a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true });
    if (sort.key === 'nome') comparison = a.nome.localeCompare(b.nome, 'pt-BR');
    if (sort.key === 'quantidade') comparison = a.quantidade - b.quantidade;
    if (sort.key === 'situacao') comparison = severity[getItemSituacao(a)] - severity[getItemSituacao(b)];
    return comparison === 0 ? manualDifference : sort.direction === 'asc' ? comparison : -comparison;
  });

  const paged = ordered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const criticalCount = data.itens.filter(item => getItemSituacao(item) === 'Crítico').length;
  const normalCount = data.itens.filter(item => getItemSituacao(item) === 'Normal').length;

  const handleSort = (key: SortKey) => {
    setSort(current => {
      if (!current || current.key !== key) return { key, direction: key === 'situacao' ? 'desc' : 'asc' };
      if (current.direction === (key === 'situacao' ? 'desc' : 'asc')) {
        return { key, direction: key === 'situacao' ? 'asc' : 'desc' };
      }
      return null;
    });
    setPage(1);
  };

  const setQuickStatus = (status: '' | 'Crítico' | 'Normal') => {
    setFilterSit(status);
    setPage(1);
  };

  const togglePin = (id: string) => {
    setPinnedIds(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setPage(1);
  };

  const handleDragStart = (event: DragEvent<HTMLButtonElement>, id: string) => {
    setDraggedId(id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  };

  const handleDrop = (event: DragEvent<HTMLTableRowElement>, targetId: string) => {
    event.preventDefault();
    const sourceId = draggedId ?? event.dataTransfer.getData('text/plain');
    if (!sourceId || sourceId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    setManualOrder(current => {
      const next = current.filter(id => id !== sourceId);
      const targetIndex = next.indexOf(targetId);
      next.splice(targetIndex < 0 ? next.length : targetIndex, 0, sourceId);
      return next;
    });
    setSort(null);
    setDraggedId(null);
    setDragOverId(null);
    showToast('success', 'Prioridade manual atualizada.');
  };

  const openNew = () => { setForm(empty); setErrors({}); setModal('new'); };
  const openEdit = (item: Item) => { setForm({ ...item }); setSelected(item); setErrors({}); setModal('edit'); };
  const openDetail = (item: Item) => navigate('item-detail', item.id);
  const openDelete = (item: Item) => { setSelected(item); setModal('delete'); };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.codigo.trim()) e.codigo = 'Código obrigatório';
    if (!form.nome.trim()) e.nome = 'Nome obrigatório';
    if (!form.categoria) e.categoria = 'Categoria obrigatória';
    if (!form.fornecedorId) e.fornecedorId = 'Fornecedor obrigatório';
    if (form.quantidade < 0) e.quantidade = 'Quantidade inválida';
    if (form.estoqueMinimo < 0) e.estoqueMinimo = 'Estoque mínimo inválido';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    try {
      if (modal === 'new') { await addItem(form); showToast('success', 'Item cadastrado com sucesso!'); }
      else if (modal === 'edit' && selected) { await updateItem({ ...form, id: selected.id }); showToast('success', 'Item atualizado!'); }
      fecharModal();
    } catch (e) {
      mostrarErro(e, setErrors);
    }
  };

  const handleDelete = async () => {
    try {
      if (selected) showToast('success', await deleteItem(selected.id));
    } catch (e) {
      mostrarErro(e);
    }
    fecharModal();
  };

  const getFornNome = (id: string) => data.fornecedores.find(f => f.id === id)?.nome ?? '—';

  const ItemForm = (
    <div className="grid grid-cols-2 gap-4">
      <Input label="Código *" value={form.codigo} onChange={e => setForm(f => ({ ...f, codigo: e.target.value }))} error={errors.codigo} placeholder="ACO-304-2MM" />
      <Select label="Tipo de Item *" value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value as Item['tipo'] }))}>
        <option value="Material">Material</option>
        <option value="Produto">Produto</option>
        <option value="Insumo">Insumo</option>
      </Select>
      <div className="col-span-2">
        <Input label="Nome / Descrição *" value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} error={errors.nome} placeholder="Ex: Chapa Aço Inox 304 – 2mm" />
      </div>
      <div className="col-span-2">
        <Textarea label="Descrição complementar" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} placeholder="Detalhes adicionais sobre o item..." />
      </div>
      <Select label="Categoria *" value={form.categoria} onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))} error={errors.categoria}>
        <option value="">Selecione...</option>
        {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
      </Select>
      <Select label="Fornecedor *" value={form.fornecedorId} onChange={e => setForm(f => ({ ...f, fornecedorId: e.target.value }))} error={errors.fornecedorId}>
        <option value="">Selecione...</option>
        {data.fornecedores.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
      </Select>
      <div>
        {/* RN01: a quantidade só muda por movimentação; no cadastro vira uma ENTRADA "Saldo inicial". */}
        <label className="text-xs font-medium text-gray-700">{modal === 'new' ? 'Quantidade inicial' : 'Quantidade atual'}</label>
        <input type="number" min={0} value={form.quantidade} readOnly={modal === 'edit'}
          onChange={e => setForm(f => ({ ...f, quantidade: Number(e.target.value) }))}
          className={`mt-1 w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-orange-200 ${modal === 'edit' ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-white'}`} />
        {modal === 'edit' && selected && (
          <button type="button" onClick={() => { fecharModal(); navigate('nova-movimentacao', selected.id, 'estoque'); }}
            className="text-xs text-accent hover:underline mt-1">Registrar movimentação</button>
        )}
        {errors.quantidade && <span className="text-xs text-red-500">{errors.quantidade}</span>}
      </div>
      <div>
        <label className="text-xs font-medium text-gray-700">Estoque mínimo</label>
        <input type="number" min={0} value={form.estoqueMinimo}
          onChange={e => setForm(f => ({ ...f, estoqueMinimo: Number(e.target.value) }))}
          className="mt-1 w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200" />
        {errors.estoqueMinimo && <span className="text-xs text-red-500">{errors.estoqueMinimo}</span>}
      </div>
    </div>
  );

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Estoque</h1>
          <p className="text-sm text-gray-500 mt-0.5">{data.itens.length} itens cadastrados</p>
        </div>
        {podeEditar && <Btn onClick={openNew}>+ Novo Item</Btn>}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchBar value={search} onChange={v => { setSearch(v); setPage(1); }} placeholder="Código, nome, categoria..." />
          <select value={filterCat} onChange={e => { setFilterCat(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
            <option value="">Todas as categorias</option>
            {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={filterForn} onChange={e => { setFilterForn(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
            <option value="">Todos os fornecedores</option>
            {data.fornecedores.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
          <select value={filterSit} onChange={e => { setFilterSit(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
            <option value="">Todas as situações</option>
            <option value="Normal">Normal</option>
            <option value="Baixo">Baixo</option>
            <option value="Crítico">Crítico</option>
          </select>
        </div>
      </div>

      {/* Quick status filters */}
      <div className="flex flex-col gap-3 border-x border-t border-gray-200 bg-gray-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" aria-label="Filtros rápidos de situação">
          <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">Visão rápida</span>
          <StatusChip active={filterSit === ''} onClick={() => setQuickStatus('')}>
            Todos <span className="font-mono opacity-75">({data.itens.length})</span>
          </StatusChip>
          <StatusChip active={filterSit === 'Crítico'} onClick={() => setQuickStatus('Crítico')} tone="critical">
            <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
            Críticos apenas <span className="font-mono opacity-75">({criticalCount})</span>
          </StatusChip>
          <StatusChip active={filterSit === 'Normal'} onClick={() => setQuickStatus('Normal')} tone="normal">
            <svg aria-hidden="true" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12l4 4L19 6" />
            </svg>
            Normais <span className="font-mono opacity-75">({normalCount})</span>
          </StatusChip>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-wide text-gray-500">
          {pinnedIds.size > 0 && <span className="text-accent">{pinnedIds.size} fixado{pinnedIds.size > 1 ? 's' : ''}</span>}
          <span>{sort ? `Ordenado por ${sort.key}` : 'Ordem manual'}</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-b-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="w-20 px-3 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Prioridade
                </th>
                <SortableHeader label="Código" sortKey="codigo" sort={sort} onSort={handleSort} />
                <SortableHeader label="Nome" sortKey="nome" sort={sort} onSort={handleSort} />
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Categoria</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">Fornecedor</th>
                <SortableHeader label="Qtd" sortKey="quantidade" sort={sort} onSort={handleSort} align="right" />
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Mín</th>
                <SortableHeader
                  label="Situação"
                  sortKey="situacao"
                  sort={sort}
                  onSort={handleSort}
                  align="center"
                  tooltip="Clique para ordenar por gravidade (Críticos primeiro / Normais primeiro)"
                />
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paged.length === 0 ? (
                <tr><td colSpan={9}><EmptyState message={search || filterCat || filterForn || filterSit ? 'Nenhum item encontrado com os filtros aplicados.' : 'Nenhum item cadastrado.'} /></td></tr>
              ) : paged.map(item => (
                <tr
                  key={item.id}
                  onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setDragOverId(item.id); }}
                  onDragLeave={() => setDragOverId(current => current === item.id ? null : current)}
                  onDrop={event => handleDrop(event, item.id)}
                  className={`hover:bg-gray-50 transition-all ${
                    getItemSituacao(item) === 'Crítico' ? 'bg-red-50/40 border-l-4 border-red-500' : 'border-l-4 border-transparent'
                  } ${draggedId === item.id ? 'opacity-40' : ''} ${
                    dragOverId === item.id && draggedId !== item.id ? 'outline outline-2 outline-accent -outline-offset-2 bg-orange-50' : ''
                  }`}
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        draggable
                        onDragStart={event => handleDragStart(event, item.id)}
                        onDragEnd={() => { setDraggedId(null); setDragOverId(null); }}
                        title="Arraste para reorganizar a prioridade"
                        aria-label={`Reordenar ${item.nome}`}
                        className="cursor-grab rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 active:cursor-grabbing"
                      >
                        <GripIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePin(item.id)}
                        title={pinnedIds.has(item.id) ? 'Desafixar item' : 'Fixar item no topo'}
                        aria-label={pinnedIds.has(item.id) ? `Desafixar ${item.nome}` : `Fixar ${item.nome} no topo`}
                        aria-pressed={pinnedIds.has(item.id)}
                        className={`rounded p-1 transition-colors ${
                          pinnedIds.has(item.id) ? 'bg-orange-50 text-accent' : 'text-gray-400 hover:bg-orange-50 hover:text-accent'
                        }`}
                      >
                        <PinIcon filled={pinnedIds.has(item.id)} />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{item.codigo}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => openDetail(item)} className="text-left hover:text-accent transition-colors">
                      <p className="font-medium text-gray-800">{item.nome}</p>
                      <p className="text-xs text-gray-400">{item.tipo}</p>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{item.categoria}</td>
                  <td className="px-4 py-3 text-gray-600 hidden lg:table-cell text-xs">{getFornNome(item.fornecedorId)}</td>
                  <td className={`px-4 py-3 text-right font-semibold font-mono ${item.quantidade <= item.estoqueMinimo ? 'text-red-600' : 'text-gray-800'}`}>
                    {item.quantidade}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-400 font-mono text-xs hidden sm:table-cell">{item.estoqueMinimo}</td>
                  <td className="px-4 py-3 text-center"><SituacaoBadge situacao={getItemSituacao(item)} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      {podeMover && <button onClick={() => navigate('nova-movimentacao', item.id, 'estoque')}
                        className="text-xs text-accent hover:text-accent-hover px-1.5 py-1 hover:bg-orange-50 rounded transition-colors">Mover</button>}
                      {podeEditar && <button onClick={() => openEdit(item)}
                        className="text-xs text-gray-500 hover:text-gray-800 px-1.5 py-1 hover:bg-gray-100 rounded transition-colors">Editar</button>}
                      {podeEditar && <button onClick={() => openDelete(item)}
                        className="text-xs text-red-500 hover:text-red-700 px-1.5 py-1 hover:bg-red-50 rounded transition-colors">Excluir</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-100">
          <Pagination page={page} total={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
        </div>
      </div>

      {/* New / Edit Modal */}
      {(modal === 'new' || modal === 'edit') && (
        <Modal
          title={modal === 'new' ? 'Novo Item' : 'Editar Item'}
          onClose={() => fecharModal()}
          size="lg"
          footer={<><Btn variant="ghost" onClick={() => fecharModal()}>Cancelar</Btn><Btn onClick={handleSave}>Salvar</Btn></>}
        >
          {ItemForm}
        </Modal>
      )}

      {/* Detail Modal */}
      {modal === 'detail' && selected && (
        <Modal title="Detalhes do Item" onClose={() => fecharModal()} size="md"
          footer={
            <>
              <Btn variant="ghost" onClick={() => fecharModal()}>Fechar</Btn>
              {podeEditar && <Btn variant="secondary" onClick={() => openEdit(selected)}>Editar</Btn>}
              {podeMover && <Btn onClick={() => { fecharModal(); navigate('nova-movimentacao', selected.id, 'estoque'); }}>Nova Movimentação</Btn>}
            </>
          }
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-gray-400">{selected.codigo}</p>
                <h3 className="text-lg font-semibold text-gray-900 mt-0.5">{selected.nome}</h3>
                <p className="text-sm text-gray-500">{selected.tipo} · {selected.categoria}</p>
              </div>
              <SituacaoBadge situacao={getItemSituacao(selected)} />
            </div>
            {selected.descricao && <p className="text-sm text-gray-600 bg-gray-50 rounded p-3">{selected.descricao}</p>}
            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-900">{selected.quantidade}</p>
                <p className="text-xs text-gray-500 mt-0.5">Disponível</p>
              </div>
              <div className="text-center p-3 bg-amber-50 rounded-lg">
                <p className="text-2xl font-bold text-amber-700">{selected.estoqueMinimo}</p>
                <p className="text-xs text-gray-500 mt-0.5">Mínimo</p>
              </div>
              <div className="text-center p-3 bg-orange-50 rounded-lg">
                <p className="text-2xl font-bold text-orange-700">{Math.max(0, selected.quantidade - selected.estoqueMinimo)}</p>
                <p className="text-xs text-gray-500 mt-0.5">Margem</p>
              </div>
            </div>
            <div className="text-sm">
              <span className="text-gray-500">Fornecedor: </span>
              <span className="font-medium">{getFornNome(selected.fornecedorId)}</span>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirm */}
      {modal === 'delete' && selected && (
        <ConfirmDialog
          title="Excluir Item"
          message={`Tem certeza que deseja excluir o item "${selected.nome}"? Se ele tiver movimentações, será inativado para preservar o histórico.`}
          onConfirm={handleDelete}
          onCancel={() => fecharModal()}
          danger
        />
      )}
    </PageContainer>
  );
}
