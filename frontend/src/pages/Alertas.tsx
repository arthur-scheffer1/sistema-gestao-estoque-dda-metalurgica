import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getItemSituacao } from '../data/mock';
import { SituacaoBadge, Btn, PageContainer, EmptyState } from '../components/ui';

export function Alertas() {
  const { data, navigate, pode } = useApp();
  const [filterCat, setFilterCat] = useState('');
  const [filterForn, setFilterForn] = useState('');
  const [filterSit, setFilterSit] = useState('');

  const alertas = data.itens.filter(i => i.quantidade <= i.estoqueMinimo);

  const filtered = alertas.filter(i => {
    const matchCat = !filterCat || i.categoria === filterCat;
    const matchForn = !filterForn || i.fornecedorId === filterForn;
    const matchSit = !filterSit || getItemSituacao(i) === filterSit;
    return matchCat && matchForn && matchSit;
  });

  const categorias = [...new Set(alertas.map(i => i.categoria))];
  const criticos = alertas.filter(i => getItemSituacao(i) === 'Crítico').length;
  const baixos = data.itens.filter(i => getItemSituacao(i) === 'Baixo').length;

  const getFornNome = (id: string) => data.fornecedores.find(f => f.id === id)?.nome ?? '—';

  return (
    <PageContainer>
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-xl font-semibold text-gray-900">Alertas de Estoque Mínimo</h1>
          {alertas.length > 0 && (
            <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">{alertas.length}</span>
          )}
        </div>
        <p className="text-sm text-gray-500">Itens que atingiram ou ultrapassaram o limite mínimo configurado</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-red-600">{criticos}</p>
          <p className="text-xs text-red-500 font-medium mt-0.5">Crítico</p>
          <p className="text-xs text-gray-400 mt-0.5">Estoque zero ou abaixo</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-amber-600">{baixos}</p>
          <p className="text-xs text-amber-500 font-medium mt-0.5">Em atenção</p>
          <p className="text-xs text-gray-400 mt-0.5">Próximo ao mínimo, ainda sem alerta</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-gray-700">{alertas.length}</p>
          <p className="text-xs text-gray-500 font-medium mt-0.5">Total de alertas</p>
          <p className="text-xs text-gray-400 mt-0.5">Precisam de atenção</p>
        </div>
      </div>

      {/* Filters */}
      {alertas.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
              <option value="">Todas as categorias</option>
              {categorias.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={filterForn} onChange={e => setFilterForn(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
              <option value="">Todos os fornecedores</option>
              {data.fornecedores.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
            <select value={filterSit} onChange={e => setFilterSit(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
              <option value="">Todas as situações</option>
              <option value="Crítico">Crítico</option>
            </select>
          </div>
        </div>
      )}

      {/* List */}
      {alertas.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-16 text-center">
          <div className="text-5xl mb-4">✓</div>
          <h2 className="text-lg font-semibold text-green-700">Estoque normalizado!</h2>
          <p className="text-sm text-gray-400 mt-1">Nenhum item abaixo do estoque mínimo no momento.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Código</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Item</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Fornecedor</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Atual</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Mínimo</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Déficit</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Situação</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr><td colSpan={8}><EmptyState /></td></tr>
                ) : filtered
                  .sort((a, b) => getItemSituacao(a) === 'Crítico' ? -1 : 1)
                  .map(item => {
                    const sit = getItemSituacao(item);
                    const deficit = item.estoqueMinimo - item.quantidade;
                    return (
                      <tr key={item.id} className={`hover:bg-gray-50 transition-colors ${sit === 'Crítico' ? 'bg-red-50/40' : 'bg-amber-50/30'}`}>
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{item.codigo}</td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-800">{item.nome}</p>
                          <p className="text-xs text-gray-400">{item.categoria}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs hidden md:table-cell">{getFornNome(item.fornecedorId)}</td>
                        <td className={`px-4 py-3 text-right font-bold font-mono ${sit === 'Crítico' ? 'text-red-600' : 'text-amber-600'}`}>
                          {item.quantidade}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-500 font-mono">{item.estoqueMinimo}</td>
                        <td className="px-4 py-3 text-right font-mono text-red-500 hidden sm:table-cell">{deficit > 0 ? deficit : '—'}</td>
                        <td className="px-4 py-3 text-center"><SituacaoBadge situacao={sit} /></td>
                        <td className="px-4 py-3">
                          {pode('movimentacao:registrar') && <Btn size="sm" onClick={() => navigate('nova-movimentacao', item.id, 'alertas')}>Repor</Btn>}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
