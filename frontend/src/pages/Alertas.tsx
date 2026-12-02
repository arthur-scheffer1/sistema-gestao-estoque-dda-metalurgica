import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useConsulta } from '../hooks/useConsulta';
import { getItemSituacao } from '../data/mock';
import { SituacaoBadge, Btn, PageContainer, EmptyState } from '../components/ui';
import type { ResumoAlertas } from '../types';

interface ItemAlerta {
  id: number;
  codigo: string;
  nome: string;
  categoria: string;
  fornecedorId: number;
  fornecedorNome?: string;
  quantidade: number;
  estoqueMinimo: number;
}

const selectCls = 'px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200';

/**
 * RN03 — Crítico (≤ mínimo) e Em atenção (Baixo: até 1,5 × mínimo). Lista e contadores vêm da API
 * (/api/alertas), filtrados no banco: não dependem de quantos itens o navegador carregou.
 */
export function Alertas() {
  const { data, navigate, pode } = useApp();
  const [filterCat, setFilterCat] = useState('');
  const [filterForn, setFilterForn] = useState('');
  const [filterSit, setFilterSit] = useState('');

  const { dados: categorias } = useConsulta<string[]>('/categorias');
  const { dados, carregando } = useConsulta<{ resumo: ResumoAlertas; itens: ItemAlerta[] }>('/alertas', {
    categoria: filterCat, fornecedorId: filterForn, situacao: filterSit,
  });

  const resumo = dados?.resumo ?? { criticos: 0, emAtencao: 0, total: 0 };
  const itens = dados?.itens ?? [];
  const filtrando = !!(filterCat || filterForn || filterSit);
  const getFornNome = (i: ItemAlerta) =>
    i.fornecedorNome ?? data.fornecedores.find(f => f.id === String(i.fornecedorId))?.nome ?? '—';

  return (
    <PageContainer>
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-xl font-semibold text-gray-900">Alertas de Estoque Mínimo</h1>
          {resumo.total > 0 && (
            <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">{resumo.total}</span>
          )}
        </div>
        <p className="text-sm text-gray-500">Itens críticos (no mínimo ou abaixo) e em atenção (até 1,5 × o mínimo)</p>
      </div>

      {/* Resumo (respeita categoria e fornecedor) */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-red-600">{resumo.criticos}</p>
          <p className="text-xs text-red-500 font-medium mt-0.5">Crítico</p>
          <p className="text-xs text-gray-400 mt-0.5">No mínimo ou abaixo</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-amber-600">{resumo.emAtencao}</p>
          <p className="text-xs text-amber-500 font-medium mt-0.5">Em atenção</p>
          <p className="text-xs text-gray-400 mt-0.5">Acima do mínimo, até 1,5 × o mínimo</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-gray-700">{resumo.total}</p>
          <p className="text-xs text-gray-500 font-medium mt-0.5">Total de alertas</p>
          <p className="text-xs text-gray-400 mt-0.5">Precisam de atenção</p>
        </div>
      </div>

      {/* Filtros — sempre visíveis, com as opções de situação fixas */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select aria-label="Categoria" value={filterCat} onChange={e => setFilterCat(e.target.value)} className={selectCls}>
            <option value="">Todas as categorias</option>
            {(categorias ?? []).map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select aria-label="Fornecedor" value={filterForn} onChange={e => setFilterForn(e.target.value)} className={selectCls}>
            <option value="">Todos os fornecedores</option>
            {data.fornecedores.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
          <select aria-label="Situação" value={filterSit} onChange={e => setFilterSit(e.target.value)} className={selectCls}>
            <option value="">Todas as situações</option>
            <option value="Crítico">Crítico</option>
            <option value="Em atenção">Em atenção</option>
          </select>
        </div>
      </div>

      {/* Lista */}
      {!carregando && resumo.total === 0 && !filtrando ? (
        <div className="bg-white rounded-lg border border-gray-200 p-16 text-center">
          <div className="text-5xl mb-4">✓</div>
          <h2 className="text-lg font-semibold text-green-700">Estoque normalizado!</h2>
          <p className="text-sm text-gray-400 mt-1">Nenhum item crítico ou em atenção no momento.</p>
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
                {carregando && itens.length === 0 ? (
                  <tr><td colSpan={8} className="py-10 text-center text-sm text-gray-400">Carregando…</td></tr>
                ) : itens.length === 0 ? (
                  <tr><td colSpan={8}><EmptyState message="Nenhum item corresponde aos filtros selecionados." /></td></tr>
                ) : itens.map(item => {
                  // A API já devolve do mais grave para o menos grave.
                  const sit = getItemSituacao(item);
                  // "Em atenção" está acima do mínimo: não há déficit (nunca negativo).
                  const deficit = Math.max(0, item.estoqueMinimo - item.quantidade);
                  return (
                    <tr key={item.id} className={`hover:bg-gray-50 transition-colors ${sit === 'Crítico' ? 'bg-red-50/40' : 'bg-amber-50/30'}`}>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{item.codigo}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{item.nome}</p>
                        <p className="text-xs text-gray-400">{item.categoria}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs hidden md:table-cell">{getFornNome(item)}</td>
                      <td className={`px-4 py-3 text-right font-bold font-mono ${sit === 'Crítico' ? 'text-red-600' : 'text-amber-600'}`}>
                        {item.quantidade}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500 font-mono">{item.estoqueMinimo}</td>
                      <td className="px-4 py-3 text-right font-mono text-red-500 hidden sm:table-cell">{deficit > 0 ? deficit : '—'}</td>
                      <td className="px-4 py-3 text-center">
                        {sit === 'Crítico'
                          ? <SituacaoBadge situacao="Crítico" />
                          : <span className="inline-block text-amber-700 bg-amber-100 border border-amber-200 rounded px-2 py-0.5 text-xs font-medium">Em atenção</span>}
                      </td>
                      <td className="px-4 py-3">
                        {pode('movimentacao:registrar') && (
                          <Btn size="sm" onClick={() => navigate('nova-movimentacao', String(item.id), 'alertas')}>Repor</Btn>
                        )}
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
