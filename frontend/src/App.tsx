import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ui';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Estoque } from './pages/Estoque';
import { Fornecedores } from './pages/Fornecedores';
import { Movimentacoes } from './pages/Movimentacoes';
import { Historico } from './pages/Historico';
import { Alertas } from './pages/Alertas';
import { Usuarios } from './pages/Usuarios';
import { Relatorios } from './pages/Relatorios';

function AppContent() {
  const { nav, usuario, verificandoSessao, pode, showToast } = useApp();
  const semPermissao = nav.page === 'usuarios' && !!usuario && !pode('usuario:gerenciar');

  // Rota proibida → Dashboard com aviso (docs/permissoes.md).
  useEffect(() => {
    if (semPermissao) showToast('error', 'Você não tem permissão para esta ação.');
  }, [semPermissao, showToast]);

  if (verificandoSessao) return null;

  if (!usuario) {
    if (nav.page !== 'login') return <Navigate to="/login" replace />;
    return <><Login /><ToastContainer /></>;
  }
  if (nav.page === 'login') return <Navigate to="/" replace />;
  if (semPermissao) return <Navigate to="/" replace />;

  const renderPage = () => {
    switch (nav.page) {
      case 'dashboard': return <Dashboard />;
      case 'estoque':
      case 'item-form':
      case 'item-detail': return <Estoque />;
      case 'fornecedores':
      case 'fornecedor-form': return <Fornecedores />;
      case 'movimentacoes':
      case 'nova-movimentacao': return <Movimentacoes />;
      case 'historico': return <Historico />;
      case 'alertas': return <Alertas />;
      case 'usuarios':
      case 'usuario-form': return <Usuarios />;
      case 'relatorios': return <Relatorios />;
      default: return <Dashboard />;
    }
  };

  return (
    <Layout>
      {renderPage()}
      <ToastContainer />
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
