import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getItemSituacao } from '../data/mock';
import { TipoBadge, SituacaoBadge, PageContainer } from '../components/ui';

type ReportType = 'estoque' | 'entradas' | 'saidas' | 'movimentacoes' | 'minimo';

const reports: { id: ReportType; label: string; desc: string }[] = [
  { id: 'estoque', label: 'Estoque Atual', desc: 'Posição atual de todos os itens com quantidade disponível' },
  { id: 'entradas', label: 'Entradas', desc: 'Histórico de entradas de materiais no período' },
  { id: 'saidas', label: 'Saídas', desc: 'Histórico de saídas de materiais no período' },
  { id: 'movimentacoes', label: 'Todas as Movimentações', desc: 'Relatório completo de entradas e saídas' },
  { id: 'minimo', label: 'Abaixo do Mínimo', desc: 'Itens que precisam de reposição imediata' },
];

export function Relatorios() {
  const { data } = useApp();
  const [selected, setSelected] = useState<ReportType>('estoque');
  const [filterData, setFilterData] = useState('');
  const [filterCat, setFilterCat] = useState('');

  const getFornNome = (id: string) => data.fornecedores.find(f => f.id === id)?.nome ?? '—';
  const getItemNome = (id: string) => data.itens.find(i => i.id === id)?.nome ?? '—';
  const getItemCodigo = (id: string) => data.itens.find(i => i.id === id)?.codigo ?? '—';
  const getUserNome = (id: string) => data.usuarios.find(u => u.id === id)?.nome ?? '—';
  const formatDate = (s: string) => new Date(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const formatDateTime = (s: string) => new Date(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const categorias = [...new Set(data.itens.map(i => i.categoria))];

  // Filtered datasets
  const movimentacoesFiltradas = data.movimentacoes
    .filter(m => {
      const matchData = !filterData || m.data.startsWith(filterData);
      return matchData;
    })
    .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());

  const itensFiltrados = data.itens.filter(i => !filterCat || i.categoria === filterCat);

  // Summary stats for current report
  const getSummary = () => {
    if (selected === 'estoque') {
      const total = itensFiltrados.reduce((s, i) => s + i.quantidade, 0);
      return [
        { label: 'Total de Itens', value: itensFiltrados.length },
        { label: 'Total em Estoque', value: total },
        { label: 'Alertas', value: itensFiltrados.filter(i => i.quantidade <= i.estoqueMinimo).length },
      ];
    }
    if (selected === 'entradas') {
      const mov = movimentacoesFiltradas.filter(m => m.tipo === 'Entrada');
      return [
        { label: 'Entradas', value: mov.length },
        { label: 'Quantidade Total', value: mov.reduce((s, m) => s + m.quantidade, 0) },
        { label: 'Itens Distintos', value: new Set(mov.map(m => m.itemId)).size },
      ];
    }
    if (selected === 'saidas') {
      const mov = movimentacoesFiltradas.filter(m => m.tipo === 'Saída');
      return [
        { label: 'Saídas', value: mov.length },
        { label: 'Quantidade Total', value: mov.reduce((s, m) => s + m.quantidade, 0) },
        { label: 'Itens Distintos', value: new Set(mov.map(m => m.itemId)).size },
      ];
    }
    if (selected === 'movimentacoes') {
      return [
        { label: 'Total', value: movimentacoesFiltradas.length },
        { label: 'Entradas', value: movimentacoesFiltradas.filter(m => m.tipo === 'Entrada').length },
        { label: 'Saídas', value: movimentacoesFiltradas.filter(m => m.tipo === 'Saída').length },
      ];
    }
    const alertas = itensFiltrados.filter(i => i.quantidade <= i.estoqueMinimo);
    return [
      { label: 'Total em Alerta', value: alertas.length },
      { label: 'Déficit Total', value: alertas.reduce((s, i) => s + Math.max(0, i.estoqueMinimo - i.quantidade), 0) },
      { label: 'Em Atenção', value: itensFiltrados.filter(i => getItemSituacao(i) === 'Baixo').length },
    ];
  };

  const renderTable = () => {
    if (selected === 'estoque') {
      return (
        <table className="w-full text-sm">
          <thead><tr className="bg-gray-50 border-b border-gray-200">
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Código</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Item</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">Categoria</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">Fornecedor</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Disponível</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">Mínimo</th>
            <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Situação</th>
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            {itensFiltrados.map(i => (
              <tr key={i.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-gray-500">{i.codigo}</td>
                <td className="px-4 py-3 font-medium text-gray-800">{i.nome}</td>
                <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{i.categoria}</td>
                <td className="px-4 py-3 text-gray-500 text-xs hidden lg:table-cell">{getFornNome(i.fornecedorId)}</td>
                <td className={`px-4 py-3 text-right font-bold font-mono ${i.quantidade <= i.estoqueMinimo ? 'text-red-600' : 'text-gray-800'}`}>{i.quantidade}</td>
                <td className="px-4 py-3 text-right text-gray-400 font-mono hidden sm:table-cell">{i.estoqueMinimo}</td>
                <td className="px-4 py-3 text-center"><SituacaoBadge situacao={getItemSituacao(i)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (selected === 'minimo') {
      const alertas = itensFiltrados.filter(i => i.quantidade <= i.estoqueMinimo);
      return (
        <table className="w-full text-sm">
          <thead><tr className="bg-gray-50 border-b border-gray-200">
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Código</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Item</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Atual</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Mínimo</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Déficit</th>
            <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Situação</th>
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            {alertas.sort((a, b) => getItemSituacao(a) === 'Crítico' ? -1 : 1).map(i => (
              <tr key={i.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-gray-500">{i.codigo}</td>
                <td className="px-4 py-3 font-medium text-gray-800">{i.nome}</td>
                <td className="px-4 py-3 text-right font-bold font-mono text-red-600">{i.quantidade}</td>
                <td className="px-4 py-3 text-right font-mono text-gray-500">{i.estoqueMinimo}</td>
                <td className="px-4 py-3 text-right font-mono text-red-500">{Math.max(0, i.estoqueMinimo - i.quantidade)}</td>
                <td className="px-4 py-3 text-center"><SituacaoBadge situacao={getItemSituacao(i)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    const movs = selected === 'entradas'
      ? movimentacoesFiltradas.filter(m => m.tipo === 'Entrada')
      : selected === 'saidas'
        ? movimentacoesFiltradas.filter(m => m.tipo === 'Saída')
        : movimentacoesFiltradas;

    return (
      <table className="w-full text-sm">
        <thead><tr className="bg-gray-50 border-b border-gray-200">
          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Data</th>
          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Item</th>
          <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Tipo</th>
          <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Qtd</th>
          <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">Saldo</th>
          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">Responsável</th>
        </tr></thead>
        <tbody className="divide-y divide-gray-100">
          {movs.map(m => (
            <tr key={m.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 text-xs text-gray-500 font-mono">{formatDateTime(m.data)}</td>
              <td className="px-4 py-3">
                <p className="font-medium text-gray-800">{m.itemNome}</p>
                <p className="text-xs text-gray-400 font-mono">{m.itemCodigo}</p>
              </td>
              <td className="px-4 py-3 text-center"><TipoBadge tipo={m.tipo} /></td>
              <td className={`px-4 py-3 text-right font-bold font-mono ${m.tipo === 'Entrada' ? 'text-green-600' : 'text-red-600'}`}>
                {m.tipo === 'Entrada' ? '+' : '-'}{m.quantidade}
              </td>
              <td className="px-4 py-3 text-right font-mono text-gray-500 hidden sm:table-cell">{m.saldoDepois}</td>
              <td className="px-4 py-3 text-gray-500 text-xs hidden md:table-cell">{m.usuarioNome}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  const summary = getSummary();

  return (
    <PageContainer>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Relatórios</h1>
        <p className="text-sm text-gray-500 mt-0.5">Indicadores e análises para apoiar decisões</p>
      </div>

      {/* Report selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        {reports.map(r => (
          <button key={r.id} onClick={() => setSelected(r.id)}
            className={`text-left p-3 rounded-lg border-2 transition-all ${selected === r.id ? 'border-accent bg-orange-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
            <p className={`text-sm font-semibold ${selected === r.id ? 'text-accent' : 'text-gray-700'}`}>{r.label}</p>
            <p className="text-xs text-gray-400 mt-0.5 leading-tight hidden lg:block">{r.desc}</p>
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {summary.map(s => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(selected === 'estoque' || selected === 'minimo') ? (
            <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
              <option value="">Todas as categorias</option>
              {categorias.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          ) : (
            <input type="date" value={filterData} onChange={e => setFilterData(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200" />
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          {renderTable()}
        </div>
      </div>
    </PageContainer>
  );
}
