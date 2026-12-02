// RN06 — datas no horário civil de São Paulo.
// A API grava e devolve LocalDateTime SEM offset ("2026-12-02T00:46:00"), já no horário de São Paulo.
// Por isso as datas são tratadas como texto: nada de new Date(...)/toISOString(), que converteriam
// para o fuso do navegador ou para UTC e poderiam deslocar a hora em até 3h.

export const FUSO = 'America/Sao_Paulo';

const DATA_HORA = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

/** "Agora" em São Paulo no formato do <input type="datetime-local"> (AAAA-MM-DDTHH:mm). */
export function agoraLocal(agora: Date = new Date()): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(agora).map(x => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Hoje em São Paulo (AAAA-MM-DD). */
export const hojeLocal = (agora: Date = new Date()): string => agoraLocal(agora).slice(0, 10);

/** Data/hora existe no calendário (rejeita 30/02, 31/04, 25:00 etc.). */
function dataHoraExiste(ano: number, mes: number, dia: number, hora: number, minuto: number): boolean {
  if (mes < 1 || mes > 12 || dia < 1 || hora > 23 || minuto > 59) return false;
  const bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
  const dias = [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
  return dia <= dias;
}

/**
 * Valida o valor do datetime-local (AAAA-MM-DDTHH:mm) entre a data mínima (vinda do backend) e o "agora".
 * Sem data mínima (falha ao consultar o backend) valida formato e futuro; o backend valida o mínimo.
 * Devolve a mensagem de erro ou undefined.
 */
export function validarData(value: string, minimo: string | null, agora: string = agoraLocal()): string | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value ?? '');
  if (!m) return 'Informe uma data e hora válidas.';
  const [ano, mes, dia, hora, minuto] = m.slice(1).map(Number);
  if (!dataHoraExiste(ano, mes, dia, hora, minuto)) return 'Informe uma data e hora válidas.';
  // Comparação textual funciona porque os dois lados estão em AAAA-MM-DDTHH:mm (mesmo fuso).
  if (minimo && value < minimo.slice(0, 16)) {
    return `A data não pode ser anterior a ${formatarDataHora(minimo)} (início da operação do sistema).`;
  }
  if (value > agora.slice(0, 16)) return 'A data da movimentação não pode estar no futuro.';
  return undefined;
}

/** "2026-12-02T00:46:00" → "02/12/2026 00:46" (dd/MM/yyyy HH:mm, ano com 4 dígitos). */
export function formatarDataHora(value: string): string {
  const m = DATA_HORA.exec(value ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : '—';
}

/** "2026-12-02T00:46:00" ou "2026-12-02" → "02/12/2026". */
export function formatarData(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '—';
}
