// Executar com: npm test (node --test, sem dependências extras)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cnpjValido, erroContato, formatarTelefone, mascaraCnpj, mascaraTelefone, normalizarContato, telefoneNacional,
  telefoneValido, whatsappUrl,
} from './fornecedor.ts';

test('CNPJ numérico válido com e sem máscara', () => {
  assert.equal(cnpjValido('11.222.333/0001-81'), true);
  assert.equal(cnpjValido('11222333000181'), true);
  assert.equal(cnpjValido(' 11.222.333/0001-81 '), true);
});

test('CNPJ numérico inválido (DV errado, repetido, incompleto)', () => {
  assert.equal(cnpjValido('11.222.333/0001-82'), false);
  assert.equal(cnpjValido('00.000.000/0000-00'), false);
  assert.equal(cnpjValido('11.111.111/1111-11'), false);
  assert.equal(cnpjValido('11.222.333/0001-8'), false);
  assert.equal(cnpjValido(''), false);
});

test('CNPJ alfanumérico — exemplo oficial da Receita Federal', () => {
  assert.equal(cnpjValido('12.ABC.345/01DE-35'), true);
  assert.equal(cnpjValido('12abc34501de35'), true);
  assert.equal(cnpjValido('12.ABC.345/01DE-36'), false);
  assert.equal(cnpjValido('12.ABC.345/01DE-3A'), false); // DV é sempre numérico
});

test('CNPJ acima do limite é rejeitado e a máscara corta no limite de 18 caracteres', () => {
  assert.equal(cnpjValido('11.222.333/0001-811'), false);
  assert.equal(cnpjValido('112223330001811'), false);
  assert.equal(mascaraCnpj('112223330001811999'), '11.222.333/0001-81');
  assert.equal(mascaraCnpj('112223330001811999').length, 18);
});

test('máscara de CNPJ progressiva e tratamento de valor colado', () => {
  assert.equal(mascaraCnpj('11'), '11');
  assert.equal(mascaraCnpj('11222'), '11.222');
  assert.equal(mascaraCnpj('11222333'), '11.222.333');
  assert.equal(mascaraCnpj('112223330001'), '11.222.333/0001');
  assert.equal(mascaraCnpj('11.222.333/0001-81'), '11.222.333/0001-81');
  assert.equal(mascaraCnpj(' 11 222 333 0001 81 '), '11.222.333/0001-81');
  assert.equal(mascaraCnpj('12abc34501de35'), '12.ABC.345/01DE-35');
  assert.equal(mascaraCnpj('12ABC34501DEXY'), '12.ABC.345/01DE'); // letras no DV são descartadas
});

test('telefone fixo (10 dígitos) e celular (11 dígitos)', () => {
  assert.equal(telefoneValido('(11) 3344-5566'), true);
  assert.equal(telefoneValido('1133445566'), true);
  assert.equal(telefoneValido('(11) 98765-4321'), true);
  assert.equal(telefoneValido('11987654321'), true);
});

test('telefone com prefixo +55 não duplica o código do país', () => {
  assert.equal(telefoneValido('+55 (11) 98765-4321'), true);
  assert.equal(telefoneNacional('+55 (11) 98765-4321'), '11987654321');
  assert.equal(telefoneNacional('5511987654321'), '11987654321');
  assert.equal(telefoneNacional('(55) 99876-5432'), '55998765432'); // DDD 55, sem código do país
  assert.equal(mascaraTelefone('+55 11 98765-4321'), '(11) 98765-4321');
});

test('telefone inválido: acima do limite, letras, DDD inexistente, outro país', () => {
  assert.equal(telefoneValido('(11) 98765-43210'), false);
  assert.equal(telefoneValido('119876543210'), false);
  assert.equal(telefoneValido('11 9876-abcd'), false);
  assert.equal(telefoneValido('(20) 3344-5566'), false);
  assert.equal(telefoneValido('+1 202 555 0100'), false);
  assert.equal(telefoneValido('(11) 1344-5566'), false);
});

test('máscara dinâmica de telefone limita a 11 dígitos e remove letras', () => {
  assert.equal(mascaraTelefone('11'), '(11');
  assert.equal(mascaraTelefone('113344'), '(11) 3344');
  assert.equal(mascaraTelefone('1133445566'), '(11) 3344-5566');
  assert.equal(mascaraTelefone('11987654321'), '(11) 98765-4321');
  assert.equal(mascaraTelefone('11987654321999'), '(11) 98765-4321');
  assert.equal(mascaraTelefone('11a9b8'), '(11) 98');
  assert.equal(mascaraTelefone(''), '');
});

test('link de WhatsApp: formato wa.me/55NUMERO, sem duplicar 55 e só com telefone válido', () => {
  assert.equal(whatsappUrl('(11) 98765-4321'), 'https://wa.me/5511987654321');
  assert.equal(whatsappUrl('+55 (11) 98765-4321'), 'https://wa.me/5511987654321');
  assert.equal(whatsappUrl('5511987654321'), 'https://wa.me/5511987654321');
  assert.equal(whatsappUrl('(11) 3344-5566'), 'https://wa.me/551133445566');
  assert.equal(whatsappUrl(''), null);
  assert.equal(whatsappUrl(null), null);
  assert.equal(whatsappUrl('ramal 23'), null);
  assert.equal(whatsappUrl('(11) 98765-43210'), null);
});

test('telefone antigo fora do padrão é exibido como está', () => {
  assert.equal(formatarTelefone('11987654321'), '(11) 98765-4321');
  assert.equal(formatarTelefone('ramal 23'), 'ramal 23');
});

test('contato: opcional, nomes compostos/acentos, espaços extras, limite e só números', () => {
  assert.equal(erroContato(''), undefined);
  assert.equal(erroContato('Maria da Conceição'), undefined);
  assert.equal(erroContato("João D'Ávila"), undefined);
  assert.equal(normalizarContato('  Ana   Lúcia  '), 'Ana Lúcia');
  assert.equal(erroContato('a'.repeat(100)), undefined);
  assert.match(erroContato('a'.repeat(101))!, /100 caracteres/);
  assert.match(erroContato('11 98765 4321')!, /não apenas números/);
  assert.match(erroContato('(11) 3344-5566')!, /não apenas números/);
});
