import { formatarDataHora } from '../utils/datas';
import { useApp } from '../context/AppContext';
import { useConsulta } from '../hooks/useConsulta';
import { SituacaoBadge, TipoBadge, PageContainer } from '../components/ui';
import { getItemSituacao } from '../data/mock';

function KpiCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

// Simple bar chart using divs
function MiniBarChart({ data }: { data: { label: string; entradas: number; saidas: number }[] }) {
  const max = Math.max(...data.flatMap(d => [d.entradas, d.saidas]), 1);
  return (
    <div className="flex items-end gap-2 h-24">
      {data.map(d => (
        <div key={d.label} className="flex-1 flex flex-col items-center gap-0.5">
          <div className="w-full flex items-end gap-0.5" style={{ height: '80px' }}>
            <div className="flex-1 bg-green-400 rounded-t transition-all" style={{ height: `${(d.entradas / max) * 80}px` }} title={`Entradas: ${d.entradas}`} />
            <div className="flex-1 bg-red-400 rounded-t transition-all" style={{ height: `${(d.saidas / max) * 80}px` }} title={`Saídas: ${d.saidas}`} />
          </div>
          <span className="text-xs text-gray-400">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Resposta de GET /api/dashboard (RN09): contagens feitas no banco, independentes de paginação. */
interface DashboardApi {
  totalItens: number;
  itensDisponiveis: number;
  alertas: number;
  entradas7Dias: number;
  saidas7Dias: number;
  serie7Dias: { data: string; rotulo: string; entradas: number; saidas: number }[];
  distribuicao: { situacao: 'Normal' | 'Baixo' | 'Crítico'; quantidade: number; percentual: number }[];
  alertasMaisGraves: { id: number; codigo: string; nome: string; quantidade: number; estoqueMinimo: number }[];
  movimentacoesRecentes: { id: number; tipo: 'Entrada' | 'Saída'; quantidade: number; dataHora: string; itemNome: string; usuarioNome: string }[];
}

const CORES = { Normal: 'bg-green-500', Baixo: 'bg-amber-400', Crítico: 'bg-red-500' };
const ROTULOS = { Normal: 'Normal', Baixo: 'Baixo (em atenção)', Crítico: 'Crítico' };

export function Dashboard() {
  const { navigate } = useApp();
  const { dados: d, erro } = useConsulta<DashboardApi>('/dashboard');

  if (!d) {
    return (
      <PageContainer>
        <p className="text-sm text-gray-400 text-center py-16">{erro ?? 'Carregando painel…'}</p>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Painel de Controle</h1>
        <p className="text-sm text-gray-500 mt-0.5">Visão geral do estoque — DDA Metalúrgica</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <KpiCard label="Total de Itens" value={d.totalItens} sub="cadastrados" color="text-gray-900" />
        <KpiCard label="Itens Disponíveis" value={d.itensDisponiveis} sub="com saldo > 0" color="text-orange-700" />
        <KpiCard label="Alertas Ativos" value={d.alertas} sub="críticos + em atenção" color={d.alertas > 0 ? 'text-amber-600' : 'text-gray-900'} />
        <KpiCard label="Entradas (7 dias)" value={d.entradas7Dias} sub="movimentações" color="text-green-700" />
        <KpiCard label="Saídas (7 dias)" value={d.saidas7Dias} sub="movimentações" color="text-red-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700">Movimentações — Últimos 7 dias</h2>
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-green-400 inline-block" /> Entradas</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-red-400 inline-block" /> Saídas</span>
            </div>
          </div>
          <MiniBarChart data={d.serie7Dias.map(s => ({ label: s.rotulo, entradas: s.entradas, saidas: s.saidas }))} />
        </div>

        {/* Stock summary */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Distribuição de Situação</h2>
          <div className="space-y-3">
            {d.distribuicao.map(s => (
              <div key={s.situacao}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600">{ROTULOS[s.situacao]}</span>
                  <span className="font-medium">{s.quantidade} itens ({s.percentual}%)</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${CORES[s.situacao]} transition-all`} style={{ width: `${s.percentual}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alertas */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">Alertas de Estoque Mínimo</h2>
            {d.alertas > 0 && (
              <button onClick={() => navigate('alertas')} className="text-xs text-accent hover:underline">Ver todos ({d.alertas})</button>
            )}
          </div>
          {d.alertasMaisGraves.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">Nenhum alerta no momento.</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {d.alertasMaisGraves.map(item => (
                <div key={item.id} onClick={() => navigate('item-detail', String(item.id))} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{item.nome}</p>
                    <p className="text-xs text-gray-400 font-mono">{item.codigo}</p>
                  </div>
                  <div className="text-right">
                    <SituacaoBadge situacao={getItemSituacao(item)} />
                    <p className="text-xs text-gray-400 mt-1">
                      <span className="font-semibold text-gray-700">{item.quantidade}</span> / mín {item.estoqueMinimo}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Últimas movimentações */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">Movimentações Recentes</h2>
            <button onClick={() => navigate('historico')} className="text-xs text-accent hover:underline">Ver histórico</button>
          </div>
          <div className="divide-y divide-gray-50">
            {d.movimentacoesRecentes.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-8">Nenhuma movimentação registrada.</p>
            )}
            {d.movimentacoesRecentes.map(m => (
              <div key={m.id} className="flex items-center gap-3 px-5 py-3">
                <TipoBadge tipo={m.tipo} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 truncate">{m.itemNome}</p>
                  <p className="text-xs text-gray-400">{m.usuarioNome} · {formatarDataHora(m.dataHora)}</p>
                </div>
                <span className={`text-sm font-semibold font-mono ${m.tipo === 'Entrada' ? 'text-green-600' : 'text-red-600'}`}>
                  {m.tipo === 'Entrada' ? '+' : '-'}{m.quantidade}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
