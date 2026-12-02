import { formatarDataHora } from '../utils/datas';
import { useState } from 'react';
import { useApp, paraMov } from '../context/AppContext';
import { useConsulta } from '../hooks/useConsulta';
import { TipoBadge, SearchBar, Pagination, EmptyState, PageContainer } from '../components/ui';
import type { Pagina } from '../types';

const PAGE_SIZE = 10;

/** Histórico paginado no servidor: filtros, contagem e totais vêm da API (não há limite de 100 registros). */
export function Historico() {
  const { data } = useApp();
  const [search, setSearch] = useState('');
  const [filterTipo, setFilterTipo] = useState('');
  const [filterUser, setFilterUser] = useState('');
  const [filterData, setFilterData] = useState('');
  const [page, setPage] = useState(1);

  const filtros = { busca: search.trim(), tipo: filterTipo, usuarioId: filterUser, dataInicio: filterData, dataFim: filterData };
  const { dados: pagina, carregando } = useConsulta<Pagina<unknown>>('/movimentacoes', { ...filtros, page: page - 1, size: PAGE_SIZE });
  const { dados: totais } = useConsulta<{ totalMovimentacoes: number; quantidadeEntradas: number; quantidadeSaidas: number }>(
    '/movimentacoes/totais', filtros);

  const paged = (pagina?.conteudo ?? []).map(paraMov);
  const formatDate = formatarDataHora;

  const entradaTotal = totais?.quantidadeEntradas ?? 0;
  const saidaTotal = totais?.quantidadeSaidas ?? 0;

  return (
    <PageContainer>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Histórico de Movimentações</h1>
        <p className="text-sm text-gray-500 mt-0.5">Registro completo de todas as entradas e saídas</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold text-gray-800">{totais?.totalMovimentacoes ?? 0}</p>
          <p className="text-xs text-gray-400 mt-0.5">Movimentações (filtro)</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold text-green-700">+{entradaTotal}</p>
          <p className="text-xs text-gray-400 mt-0.5">Total entradas</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold text-red-600">-{saidaTotal}</p>
          <p className="text-xs text-gray-400 mt-0.5">Total saídas</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchBar value={search} onChange={v => { setSearch(v); setPage(1); }} placeholder="Item ou código..." />
          <select value={filterTipo} onChange={e => { setFilterTipo(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
            <option value="">Todos os tipos</option>
            <option value="Entrada">Entrada</option>
            <option value="Saída">Saída</option>
          </select>
          <select value={filterUser} onChange={e => { setFilterUser(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
            <option value="">Todos os usuários</option>
            {data.usuarios.map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
          <input type="date" value={filterData} onChange={e => { setFilterData(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200" />
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Data</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Item</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Código</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Tipo</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Qtd</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Saldo</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">Responsável</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden xl:table-cell">Observação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {carregando && paged.length === 0 ? (
                <tr><td colSpan={8} className="py-10 text-center text-sm text-gray-400">Carregando…</td></tr>
              ) : paged.length === 0 ? (
                <tr><td colSpan={8}><EmptyState /></td></tr>
              ) : paged.map(m => {
                return (
                  <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-xs text-gray-500 font-mono whitespace-nowrap">{formatDate(m.data)}</td>
                    <td className="px-4 py-3 font-medium text-gray-800 max-w-[180px] truncate">{m.itemNome}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400 hidden sm:table-cell">{m.itemCodigo}</td>
                    <td className="px-4 py-3 text-center"><TipoBadge tipo={m.tipo} /></td>
                    <td className={`px-4 py-3 text-right font-semibold font-mono ${m.tipo === 'Entrada' ? 'text-green-600' : 'text-red-600'}`}>
                      {m.tipo === 'Entrada' ? '+' : '-'}{m.quantidade}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600 font-mono hidden md:table-cell">{m.saldoDepois}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs hidden lg:table-cell">{m.usuarioNome}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs hidden xl:table-cell truncate max-w-[140px]">{m.observacao ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-100">
          <Pagination page={page} total={pagina?.totalElementos ?? 0} pageSize={PAGE_SIZE} onPage={setPage} />
        </div>
      </div>
    </PageContainer>
  );
}
