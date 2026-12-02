// Executar com: npm test (node --test, sem dependências extras)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agoraLocal, formatarData, formatarDataHora, validarData } from './datas.ts';

const MIN = '2026-12-01T00:00:00';
const AGORA = '2026-12-02T16:00';

test('data atual e retroativa válida são aceitas', () => {
  assert.equal(validarData('2026-12-02T16:00', MIN, AGORA), undefined);
  assert.equal(validarData('2026-12-01T09:30', MIN, AGORA), undefined);
});

test('data exatamente no limite mínimo é aceita; 1 minuto antes é rejeitada', () => {
  assert.equal(validarData('2026-12-01T00:00', MIN, AGORA), undefined);
  assert.match(validarData('2026-11-30T23:59', MIN, AGORA)!, /anterior a 01\/12\/2026 00:00/);
});

test('anos 0001 e 0002 são rejeitados', () => {
  assert.match(validarData('0001-01-01T10:00', MIN, AGORA)!, /anterior/);
  assert.match(validarData('0002-12-02T00:46', MIN, AGORA)!, /anterior/);
});

test('data futura é rejeitada', () => {
  assert.match(validarData('2026-12-02T16:01', MIN, AGORA)!, /futuro/);
  assert.match(validarData('2027-01-01T00:00', MIN, AGORA)!, /futuro/);
});

test('data inexistente, incompleta ou com ano de mais de 4 dígitos é rejeitada', () => {
  const msg = 'Informe uma data e hora válidas.';
  assert.equal(validarData('2026-02-30T10:00', MIN, AGORA), msg);
  assert.equal(validarData('2026-04-31T10:00', MIN, AGORA), msg);
  assert.equal(validarData('2026-13-01T10:00', MIN, AGORA), msg);
  assert.equal(validarData('2026-12-01T24:00', MIN, AGORA), msg);
  assert.equal(validarData('', MIN, AGORA), msg); // o navegador entrega '' para datas incompletas
  assert.equal(validarData('20266-12-01T10:00', MIN, AGORA), msg);
  assert.equal(validarData('2028-02-29T10:00', MIN, '2028-03-01T00:00'), undefined); // ano bissexto
});

test('sem a data mínima (falha ao consultar o backend) ainda valida formato e futuro', () => {
  assert.equal(validarData('2026-12-01T09:30', null, AGORA), undefined);
  assert.match(validarData('2027-01-01T00:00', null, AGORA)!, /futuro/);
  assert.equal(validarData('2026-02-30T10:00', null, AGORA), 'Informe uma data e hora válidas.');
});

test('agora em America/Sao_Paulo independe do fuso do navegador (sem desvio de UTC)', () => {
  // 2026-12-02 03:46 UTC = 02/12/2026 00:46 em São Paulo (UTC−3).
  assert.equal(agoraLocal(new Date('2026-12-02T03:46:00Z')), '2026-12-02T00:46');
  // Virada de dia: 02:30 UTC ainda é 01/12 em São Paulo.
  assert.equal(agoraLocal(new Date('2026-12-02T02:30:00Z')), '2026-12-01T23:30');
});

test('exibição dd/MM/yyyy HH:mm com o ano completo, sem conversão de fuso', () => {
  assert.equal(formatarDataHora('2026-12-02T00:46:00'), '02/12/2026 00:46');
  assert.equal(formatarDataHora('2026-12-02T00:46'), '02/12/2026 00:46');
  assert.equal(formatarDataHora('0002-12-02T00:46:00'), '02/12/0002 00:46');
  assert.equal(formatarDataHora('lixo'), '—');
  assert.equal(formatarData('2026-12-02T00:46:00'), '02/12/2026');
});
