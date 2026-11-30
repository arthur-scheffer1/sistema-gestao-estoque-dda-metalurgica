import type { Item } from '../types';

// Os dados agora vêm da API. Aqui fica só a regra de situação (RN03), idêntica à do backend
// (Situacao.java), usada para exibir badges e filtros nas telas.
export function getItemSituacao(item: Pick<Item, 'quantidade' | 'estoqueMinimo'>): 'Normal' | 'Baixo' | 'Crítico' {
  if (item.quantidade <= item.estoqueMinimo) return 'Crítico';
  if (item.quantidade * 2 <= item.estoqueMinimo * 3) return 'Baixo';
  return 'Normal';
}
