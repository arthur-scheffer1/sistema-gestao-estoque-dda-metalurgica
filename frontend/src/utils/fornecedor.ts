// RN07 — regras de CNPJ, telefone e contato do fornecedor.
// Espelham backend/src/main/java/com/ddametalurgica/estoque/service/DadosFornecedor.java.

/** DDDs válidos no Brasil (Anatel). */
const DDDS = new Set(
  ('11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 ' +
    '51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 ' +
    '91 92 93 94 95 96 97 98 99').split(' '),
);

export const CONTATO_MAX = 100;
export const CNPJ_MAX = 18;
/** "+55 (11) 98765-4321" tem 19 caracteres; o backend aceita até 20. */
export const TELEFONE_MAX = 20;

export const MSG = {
  cnpj: 'CNPJ inválido: confira os 14 caracteres e os dígitos verificadores.',
  telefone: 'Telefone inválido: informe DDD + número (fixo com 10 dígitos ou celular com 11).',
  contatoNumerico: 'Contato deve ser o nome da pessoa responsável (não apenas números).',
  contatoTamanho: `Contato deve ter no máximo ${CONTATO_MAX} caracteres.`,
};

// ─── CNPJ (numérico e alfanumérico — IN RFB nº 2.229/2024) ──────

/** Máscara progressiva XX.XXX.XXX/XXXX-DV. As 12 primeiras posições aceitam A–Z e 0–9; o DV só dígitos. */
export function mascaraCnpj(value: string): string {
  const s = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const base = s.slice(0, 12);
  const dv = s.slice(12).replace(/\D/g, '').slice(0, 2);
  let r = base.slice(0, 2);
  if (base.length > 2) r += '.' + base.slice(2, 5);
  if (base.length > 5) r += '.' + base.slice(5, 8);
  if (base.length > 8) r += '/' + base.slice(8, 12);
  if (base.length === 12 && dv) r += '-' + dv;
  return r;
}

function dvCnpj(base: string): string {
  let soma = 0;
  // Valor de cada caractere = código ASCII − 48 (0–9 → 0–9, A–Z → 17–42); pesos 2..9 da direita p/ esquerda.
  for (let i = base.length - 1, peso = 2; i >= 0; i--, peso = peso === 9 ? 2 : peso + 1) {
    soma += (base.charCodeAt(i) - 48) * peso;
  }
  const resto = soma % 11;
  return String(resto < 2 ? 0 : 11 - resto);
}

/** Aceita 14 posições sem máscara ou 18 caracteres com máscara; valida os dois dígitos verificadores. */
export function cnpjValido(value: string): boolean {
  const s = value.trim().toUpperCase();
  if (!/^(?:[A-Z0-9]{12}\d{2}|[A-Z0-9]{2}\.[A-Z0-9]{3}\.[A-Z0-9]{3}\/[A-Z0-9]{4}-\d{2})$/.test(s)) return false;
  const n = s.replace(/[./-]/g, '');
  if (/^(.)\1{13}$/.test(n)) return false;
  return n.slice(12) === dvCnpj(n.slice(0, 12)) + dvCnpj(n.slice(0, 13));
}

// ─── Telefone ───────────────────────────────────────────────────

/** Só os dígitos nacionais (DDD + número), sem o código do país 55. */
export function telefoneNacional(value: string): string {
  const v = value.trim();
  const n = v.replace(/\D/g, '');
  if (v.startsWith('+55') || ((n.length === 12 || n.length === 13) && n.startsWith('55'))) return n.slice(2);
  return n;
}

/** Fixo: DDD + 8 dígitos (inicia em 2–5). Celular: DDD + 9 + 8 dígitos. Aceita máscara e +55. */
export function telefoneValido(value: string): boolean {
  const v = value.trim();
  if (!/^\+?[\d\s().-]+$/.test(v)) return false;
  if (v.startsWith('+') && !v.startsWith('+55')) return false;
  const n = telefoneNacional(v);
  return DDDS.has(n.slice(0, 2)) && /^\d{2}(?:[2-5]\d{7}|9\d{8})$/.test(n);
}

/** Máscara dinâmica (00) 0000-0000 ou (00) 00000-0000; descarta letras e excesso de dígitos. */
export function mascaraTelefone(value: string): string {
  const n = telefoneNacional(value).slice(0, 11);
  if (!n) return '';
  if (n.length <= 2) return '(' + n;
  const corte = n.length > 10 ? 7 : 6;
  return '(' + n.slice(0, 2) + ') ' + n.slice(2, corte) + (n.length > corte ? '-' + n.slice(corte) : '');
}

/** Exibição: formata telefones válidos e mostra registros antigos fora do padrão como estão. */
export const formatarTelefone = (value: string): string => (telefoneValido(value) ? mascaraTelefone(value) : value);

/**
 * Link do WhatsApp (https://wa.me/55DDDNUMERO) gerado só a partir do campo Telefone e só se ele for válido.
 * Não garante que o número tenha conta no WhatsApp (especialmente telefones fixos).
 */
export const whatsappUrl = (value: string | null | undefined): string | null =>
  value && telefoneValido(value) ? `https://wa.me/55${telefoneNacional(value)}` : null;

// ─── Contato ────────────────────────────────────────────────────

/** Remove espaços no início/fim e espaços repetidos. */
export const normalizarContato = (value: string): string => value.trim().replace(/\s+/g, ' ');

/** Erro do campo Contato (opcional) ou undefined se válido. */
export function erroContato(value: string): string | undefined {
  const s = normalizarContato(value);
  if (!s) return undefined;
  if (s.length > CONTATO_MAX) return MSG.contatoTamanho;
  if (!/\p{L}/u.test(s)) return MSG.contatoNumerico;
  return undefined;
}
