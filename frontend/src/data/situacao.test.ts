// Executar com: npm test — mesma regra de backend/.../domain/Situacao.java (RN03).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getItemSituacao, isAlerta } from './mock.ts';

const s = (quantidade: number, estoqueMinimo: number) => getItemSituacao({ quantidade, estoqueMinimo });

test('crítico: zerado, abaixo e exatamente no mínimo', () => {
  assert.equal(s(0, 20), 'Crítico');
  assert.equal(s(5, 20), 'Crítico');
  assert.equal(s(20, 20), 'Crítico');
});

test('baixo (Em atenção): acima do mínimo até exatamente 1,5 × mínimo', () => {
  assert.equal(s(21, 20), 'Baixo');
  assert.equal(s(30, 20), 'Baixo');
  assert.equal(s(22, 15), 'Baixo'); // 1,5 × 15 = 22,5 (sem arredondamento)
});

test('normal: acima de 1,5 × mínimo não é alerta', () => {
  assert.equal(s(31, 20), 'Normal');
  assert.equal(s(23, 15), 'Normal');
  assert.equal(isAlerta({ quantidade: 31, estoqueMinimo: 20 }), false);
});

test('alertas = Crítico + Em atenção', () => {
  assert.equal(isAlerta({ quantidade: 20, estoqueMinimo: 20 }), true);
  assert.equal(isAlerta({ quantidade: 30, estoqueMinimo: 20 }), true);
});
