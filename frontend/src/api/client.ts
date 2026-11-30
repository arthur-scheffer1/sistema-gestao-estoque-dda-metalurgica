// Cliente HTTP (fetch) com token JWT e tratamento padronizado de erros da API.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api';
const TOKEN_KEY = 'dda.token';

export class ApiError extends Error {
  status: number;
  campos: Record<string, string>;
  constructor(status: number, mensagem: string, campos: Record<string, string> = {}) {
    super(mensagem);
    this.status = status;
    this.campos = campos;
  }
}

let aoExpirarSessao: (() => void) | null = null;
export const definirAoExpirarSessao = (fn: () => void) => { aoExpirarSessao = fn; };

export const token = {
  obter: () => localStorage.getItem(TOKEN_KEY),
  salvar: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  limpar: () => localStorage.removeItem(TOKEN_KEY),
};

type Params = Record<string, string | number | undefined | null>;

async function request<T>(method: string, path: string, body?: unknown, params?: Params): Promise<T> {
  const url = new URL(BASE_URL + path);
  Object.entries(params ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  });
  const headers: Record<string, string> = {};
  const t = token.obter();
  if (t) headers.Authorization = `Bearer ${t}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique se o backend está rodando.');
  }

  if (res.status === 401 && path !== '/auth/login') {
    token.limpar();
    aoExpirarSessao?.();
  }
  const texto = await res.text();
  const json = texto ? JSON.parse(texto) : null;
  if (!res.ok) {
    throw new ApiError(res.status, json?.mensagem ?? 'Erro inesperado. Tente novamente.', json?.campos ?? {});
  }
  return json as T;
}

export const api = {
  get: <T>(path: string, params?: Params) => request<T>('GET', path, undefined, params),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};

/** Data/hora local no formato do <input type="datetime-local"> (RN06: sem o desvio de 3h do UTC). */
export function agoraLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Data local AAAA-MM-DD. */
export function dataLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
