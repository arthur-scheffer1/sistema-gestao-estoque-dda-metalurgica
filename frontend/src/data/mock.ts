import type { Item } from '../types';

// Os dados agora vêm da API. Aqui fica só a regra de situação (RN03), idêntica à do backend
// (Situacao.java), usada para exibir badges e filtros nas telas.
//   Crítico: quantidade ≤ mínimo · Baixo ("Em atenção" nos Alertas): até 1,5 × mínimo · Normal: acima disso.
export function getItemSituacao(item: Pick<Item, 'quantidade' | 'estoqueMinimo'>): 'Normal' | 'Baixo' | 'Crítico' {
  if (item.quantidade <= item.estoqueMinimo) return 'Crítico';
  if (item.quantidade * 2 <= item.estoqueMinimo * 3) return 'Baixo';
  return 'Normal';
}

/** Alerta = Crítico ou Baixo (Em atenção). A API só devolve itens ativos. */
export const isAlerta = (item: Pick<Item, 'quantidade' | 'estoqueMinimo'>) => getItemSituacao(item) !== 'Normal';
