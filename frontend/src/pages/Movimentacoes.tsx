import { formatarDataHora, validarData, agoraLocal } from '../utils/datas';
import { useState, useEffect, useCallback } from 'react';
import { useApp, paraMov } from '../context/AppContext';
import { useConsulta } from '../hooks/useConsulta';
import { api } from '../api/client';
import { Btn, Select, TipoBadge, SearchBar, Modal, Pagination, EmptyState, PageContainer } from '../components/ui';
import type { Pagina } from '../types';

const PAGE_SIZE = 8;

/** RN06 — GET /api/movimentacoes/limites. */
interface Limites { dataMinima: string; dataMaxima: string; fuso: string }

export function Movimentacoes() {
  const { data, nav, navigate, addMovimentacao, showToast, mostrarErro, usuario, pode } = useApp();
  const [limites, setLimites] = useState<Limites | null>(null);
  const [erroLimites, setErroLimites] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [search, setSearch] = useState('');
  const [filterTipo, setFilterTipo] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(nav.page === 'nova-movimentacao');

  // Form state
  const [itemId, setItemId] = useState(nav.selectedId ?? '');
  const [tipo, setTipo] = useState<'Entrada' | 'Saída'>('Entrada');
  const [quantidade, setQuantidade] = useState('');
  const [data_mov, setDataMov] = useState(agoraLocal());
  const [obs, setObs] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // A data mínima é definida no backend (app.movimentacoes.data-minima). Se a consulta falhar, o formulário
  // continua utilizável: valida formato e futuro, e o backend rejeita datas anteriores ao mínimo.
  const carregarLimites = useCallback(() => {
    api.get<Limites>('/movimentacoes/limites')
      .then(l => { setLimites(l); setErroLimites(false); })
      .catch(() => setErroLimites(true));
  }, []);

  useEffect(() => {
    if (showModal && !limites) carregarLimites();
  }, [showModal, limites, carregarLimites]);

  useEffect(() => {
    if (nav.page === 'nova-movimentacao' && pode('movimentacao:registrar')) {
      setShowModal(true);
      setItemId(nav.selectedId ?? '');
      setDataMov(agoraLocal());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav]);

  // Lista paginada no servidor (sem carregar todo o histórico no navegador).
  const { dados: pagina, carregando } = useConsulta<Pagina<unknown>>('/movimentacoes', {
    busca: search.trim(), tipo: filterTipo, page: page - 1, size: PAGE_SIZE,
  });
  const paged = (pagina?.conteudo ?? []).map(paraMov);

  const selectedItem = data.itens.find(i => i.id === itemId);
  const qtdNum = Number(quantidade);
  const saldoDepois = selectedItem
    ? tipo === 'Entrada' ? selectedItem.quantidade + qtdNum : selectedItem.quantidade - qtdNum
    : null;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!itemId) e.itemId = 'Selecione um item';
    if (!quantidade || !Number.isInteger(qtdNum) || qtdNum <= 0) e.quantidade = 'Quantidade inválida';
    if (tipo === 'Saída' && selectedItem && qtdNum > selectedItem.quantidade) {
      e.quantidade = `Saldo insuficiente. Disponível: ${selectedItem.quantidade}`;
    }
    const erroData = validarData(data_mov, limites?.dataMinima ?? null);
    if (erroData) e.dataHora = erroData;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || !selectedItem || salvando) return;
    setSalvando(true);
    try {
      // O responsável e os saldos são definidos pelo servidor (RN02).
      const mov = await addMovimentacao({ itemId, tipo, quantidade: qtdNum, dataHora: data_mov, observacao: obs || undefined });
      showToast('success', `${tipo} registrada com sucesso! Novo saldo: ${mov.saldoDepois}`);
      setShowModal(false);
      setItemId(''); setQuantidade(''); setObs(''); setErrors({});
    } catch (e) {
      mostrarErro(e, setErrors);
    } finally {
      setSalvando(false);
    }
  };

  const resetAndOpen = () => {
    setItemId(''); setQuantidade(''); setObs(''); setTipo('Entrada'); setErrors({});
    setDataMov(agoraLocal());
    setShowModal(true);
  };

  const formatDate = formatarDataHora;
  const filtrando = !!(search.trim() || filterTipo);

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Movimentações</h1>
          <p className="text-sm text-gray-500 mt-0.5">{pagina?.totalElementos ?? 0} {filtrando ? "movimentações encontradas" : "movimentações registradas"}</p>
        </div>
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={() => navigate('historico', undefined, 'movimentacoes')}>Ver Histórico</Btn>
          {pode('movimentacao:registrar') && <Btn onClick={resetAndOpen}>+ Nova Movimentação</Btn>}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SearchBar value={search} onChange={v => { setSearch(v); setPage(1); }} placeholder="Item ou código..." />
          <select value={filterTipo} onChange={e => { setFilterTipo(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200">
            <option value="">Todos os tipos</option>
            <option value="Entrada">Entrada</option>
            <option value="Saída">Saída</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Data</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Item</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Tipo</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Qtd</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Saldo após</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Responsável</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {carregando && paged.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-sm text-gray-400">Carregando…</td></tr>
              ) : paged.length === 0 ? (
                <tr><td colSpan={6}><EmptyState /></td></tr>
              ) : paged.map(m => (
                <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-xs text-gray-500 font-mono whitespace-nowrap">{formatDate(m.data)}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800">{m.itemNome}</p>
                    <p className="text-xs text-gray-400 font-mono">{m.itemCodigo}</p>
                  </td>
                  <td className="px-4 py-3 text-center"><TipoBadge tipo={m.tipo} /></td>
                  <td className={`px-4 py-3 text-right font-semibold font-mono ${m.tipo === 'Entrada' ? 'text-green-600' : 'text-red-600'}`}>
                    {m.tipo === 'Entrada' ? '+' : '-'}{m.quantidade}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600 font-mono hidden sm:table-cell">{m.saldoDepois}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs hidden md:table-cell">{m.usuarioNome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-100">
          <Pagination page={page} total={pagina?.totalElementos ?? 0} pageSize={PAGE_SIZE} onPage={setPage} />
        </div>
      </div>

      {/* Nova Movimentação Modal */}
      {showModal && (
        <Modal title="Nova Movimentação" onClose={() => { setShowModal(false); }} size="md"
          footer={<><Btn variant="ghost" onClick={() => setShowModal(false)}>Cancelar</Btn><Btn onClick={handleSave} disabled={salvando}>Confirmar Movimentação</Btn></>}
        >
          <div className="space-y-4">
            {/* Tipo selector */}
            <div>
              <p className="text-xs font-medium text-gray-700 mb-2">Tipo de Movimentação *</p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setTipo('Entrada')}
                  className={`flex items-center justify-center gap-2 py-3 rounded-lg border-2 font-semibold transition-all text-sm ${tipo === 'Entrada' ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                  <span className="text-lg">↑</span> Entrada
                </button>
                <button onClick={() => setTipo('Saída')}
                  className={`flex items-center justify-center gap-2 py-3 rounded-lg border-2 font-semibold transition-all text-sm ${tipo === 'Saída' ? 'border-red-500 bg-red-50 text-red-700' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                  <span className="text-lg">↓</span> Saída
                </button>
              </div>
            </div>

            <Select label="Item *" value={itemId} onChange={e => setItemId(e.target.value)} error={errors.itemId}>
              <option value="">Selecione o item...</option>
              {data.itens.map(i => <option key={i.id} value={i.id}>{i.codigo} – {i.nome}</option>)}
            </Select>

            {/* Saldo preview */}
            {selectedItem && (
              <div className="bg-gray-50 rounded-lg p-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <p className="text-gray-400">Saldo atual</p>
                  <p className="text-lg font-bold text-gray-800 mt-0.5">{selectedItem.quantidade}</p>
                </div>
                <div className="flex items-center justify-center text-gray-300 text-xl">→</div>
                <div>
                  <p className="text-gray-400">Novo saldo</p>
                  <p className={`text-lg font-bold mt-0.5 ${
                    saldoDepois !== null && saldoDepois < 0 ? 'text-red-600' :
                    saldoDepois !== null && saldoDepois <= selectedItem.estoqueMinimo ? 'text-amber-600' : 'text-green-700'
                  }`}>
                    {saldoDepois !== null && quantidade ? saldoDepois : '–'}
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-gray-700">Quantidade *</label>
              <input type="number" min={1} value={quantidade} onChange={e => setQuantidade(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200" />
              {errors.quantidade && <span className="text-xs text-red-500">{errors.quantidade}</span>}
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700">Data e Hora *</label>
              <input type="datetime-local" value={data_mov} min={limites?.dataMinima.slice(0, 16)} max={agoraLocal()}
                onChange={e => { setDataMov(e.target.value); setErrors(er => ({ ...er, dataHora: '' })); }}
                className={`mt-1 w-full px-3 py-2 text-sm border rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200 ${errors.dataHora ? 'border-red-400' : 'border-gray-300'}`} />
              {errors.dataHora && <span className="text-xs text-red-500">{errors.dataHora}</span>}
              {!errors.dataHora && limites && (
                <span className="text-xs text-gray-400">Permitido de {formatDate(limites.dataMinima)} até agora (horário de Brasília).</span>
              )}
              {!errors.dataHora && erroLimites && (
                <span className="text-xs text-amber-600">
                  Não foi possível consultar a data mínima permitida; ela será conferida pelo servidor ao salvar.{' '}
                  <button type="button" onClick={carregarLimites} className="underline">Tentar novamente</button>
                </span>
              )}
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700">Observação</label>
              <input type="text" value={obs} onChange={e => setObs(e.target.value)} placeholder="Ex: NF 00234, OP 845..."
                className="mt-1 w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-orange-200" />
            </div>

            <div className="bg-orange-50 rounded-lg p-3 text-xs text-orange-700">
              Responsável: <strong>{usuario?.nome}</strong>
            </div>
          </div>
        </Modal>
      )}
    </PageContainer>
  );
}
