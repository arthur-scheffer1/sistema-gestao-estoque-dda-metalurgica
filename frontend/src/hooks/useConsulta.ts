import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { useApp } from '../context/AppContext';

type Params = Record<string, string | number | undefined | null>;

/**
 * GET na API com os parâmetros informados. Refaz a consulta quando os parâmetros mudam ou quando o
 * contexto recarrega após uma alteração (versao). Respostas antigas que chegam fora de ordem são descartadas.
 */
export function useConsulta<T>(path: string | null, params: Params = {}) {
  const { versao, mostrarErro } = useApp();
  const [dados, setDados] = useState<T | null>(null);
  const [carregando, setCarregando] = useState(path !== null);
  const [erro, setErro] = useState<string | null>(null);
  const chave = JSON.stringify(params);

  useEffect(() => {
    if (path === null) return;
    let ativo = true;
    setCarregando(true);
    api.get<T>(path, JSON.parse(chave) as Params)
      .then(r => { if (ativo) { setDados(r); setErro(null); } })
      .catch(e => {
        if (!ativo) return;
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado. Tente novamente.');
        mostrarErro(e);
      })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
    // mostrarErro é estável (useCallback); versao força nova consulta após alterações.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, chave, versao]);

  return { dados, carregando, erro };
}
