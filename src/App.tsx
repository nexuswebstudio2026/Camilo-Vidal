import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { CANDIDATE_STAGE_PATH, JAC_MANAGEMENT_PATH, LEGACY_POLITICAL_MANAGEMENT_PATH, POLITICAL_MANAGEMENT_PATH } from '../shared/records';
import { ChristmasAnimation } from './components/ChristmasAnimation';
import { PublicLayout } from './components/PublicLayout';
import { ProfileFavicon } from './components/ProfileFavicon';
import { ThemeToggle } from './components/ThemeToggle';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PublicDataProvider } from './context/PublicDataContext';
import { ThemeProvider } from './context/ThemeContext';
import { SeoManager } from './lib/seo';
import { DashboardPage } from './pages/admin/DashboardPage';
import { CandidateStagePage } from './pages/public/CandidateStagePage';
import { HistoriaPage } from './pages/public/HistoriaPage';
import { HomePage } from './pages/public/HomePage';
import { LoginPage } from './pages/public/LoginPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { PoliticalManagementDetailPage } from './pages/public/PoliticalManagementDetailPage';
import { PresidenteJacPage } from './pages/public/PresidenteJacPage';
import { ProyectosPage } from './pages/public/ProyectosPage';
import { ProjectDetailPage } from './pages/public/ProjectDetailPage';
import { NexusWebStudioPage } from './pages/public/NexusWebStudioPage';
import { SecretarioJacPage } from './pages/public/SecretarioJacPage';
import { ServiciosPage } from './pages/public/ServiciosPage';
import { VidaAcademicaPage } from './pages/public/VidaAcademicaPage';
import { VidaLaboralPage } from './pages/public/VidaLaboralPage';
import { VidaPoliticaPage } from './pages/public/VidaPoliticaPage';

interface RedirectState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

function resolveDashboardTarget(state: unknown): string {
  const from = (state as RedirectState | null)?.from;
  if (from?.pathname && from.pathname.startsWith('/dashboard')) {
    return `${from.pathname}${from.search ?? ''}`;
  }
  return '/dashboard';
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
        Verificando credenciales de acceso...
      </div>
    );
  }

  if (!session.authenticated) {
    return <Navigate to="/iniciar-sesion" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

function GuestOnlyRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (!loading && session.authenticated) {
    return <Navigate to={resolveDashboardTarget(location.state)} replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicLayout>
            <HomePage />
          </PublicLayout>
        }
      />
      <Route
        path="/vida-academica"
        element={
          <PublicLayout>
            <VidaAcademicaPage />
          </PublicLayout>
        }
      />
      <Route path="/vida-personal" element={<Navigate to="/vida-academica" replace />} />
      <Route
        path="/vida-laboral"
        element={
          <PublicLayout>
            <VidaLaboralPage />
          </PublicLayout>
        }
      />
      <Route
        path="/vida-politica"
        element={
          <PublicLayout>
            <VidaPoliticaPage />
          </PublicLayout>
        }
      />
      <Route
        path="/vida-politica/presidente-jac"
        element={
          <PublicLayout>
            <PresidenteJacPage />
          </PublicLayout>
        }
      />
      <Route
        path={CANDIDATE_STAGE_PATH}
        element={<PublicLayout><CandidateStagePage /></PublicLayout>}
      />
      <Route
        path={`${JAC_MANAGEMENT_PATH}/:id`}
        element={<PublicLayout><PoliticalManagementDetailPage scope="communal" /></PublicLayout>}
      />
      {[LEGACY_POLITICAL_MANAGEMENT_PATH, POLITICAL_MANAGEMENT_PATH].map((base) => (
        <Route
          key={base}
          path={`${base}/:id`}
          element={<PublicLayout><PoliticalManagementDetailPage scope="political" /></PublicLayout>}
        />
      ))}
      <Route
        path="/vida-politica/secretario-jac"
        element={
          <PublicLayout>
            <SecretarioJacPage />
          </PublicLayout>
        }
      />
      <Route
        path="/proyectos"
        element={
          <PublicLayout>
            <ProyectosPage />
          </PublicLayout>
        }
      />
      <Route
        path="/servicios"
        element={<PublicLayout><ServiciosPage /></PublicLayout>}
      />
      <Route path="/nexuswebstudio" element={<PublicLayout><NexusWebStudioPage /></PublicLayout>} />
      <Route
        path="/proyectos/:slug"
        element={
          <PublicLayout>
            <ProjectDetailPage />
          </PublicLayout>
        }
      />
      <Route
        path="/historia"
        element={
          <PublicLayout>
            <HistoriaPage />
          </PublicLayout>
        }
      />
      <Route
        path="/iniciar-sesion"
        element={
          <GuestOnlyRoute>
            <PublicLayout>
              <LoginPage />
            </PublicLayout>
          </GuestOnlyRoute>
        }
      />
      <Route
        path="/dashboard/*"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route path="/panel" element={<Navigate to="/dashboard" replace />} />
      <Route path="/ingresos" element={<Navigate to="/dashboard/ingresos" replace />} />
      <Route path="/tesoreria/gastos" element={<Navigate to="/dashboard/tesoreria/gastos" replace />} />
      <Route path="/gastos" element={<Navigate to="/dashboard/tesoreria/gastos" replace />} />
      <Route path="/tesoreria/cuentas-por-cobrar" element={<Navigate to="/dashboard/tesoreria/cuentas-por-cobrar" replace />} />
      <Route path="/tesoreria/cuentas-por-pagar" element={<Navigate to="/dashboard/tesoreria/cuentas-por-pagar" replace />} />
      <Route path="/tesoreria/contabilidad" element={<Navigate to="/dashboard/tesoreria/contabilidad" replace />} />
      <Route path="/tesoreria/contabilidad/libro-diario" element={<Navigate to="/dashboard/tesoreria/contabilidad/libro-diario" replace />} />
      <Route path="/tesoreria/libro-diario" element={<Navigate to="/dashboard/tesoreria/contabilidad/libro-diario" replace />} />
      <Route path="/tesoreria/cuentas-contables" element={<Navigate to="/dashboard/tesoreria/cuentas-contables" replace />} />
      <Route path="/tesoreria/contabilidad/cuentas-contables" element={<Navigate to="/dashboard/tesoreria/cuentas-contables" replace />} />
      <Route path="/tesoreria/estudio-puc" element={<Navigate to="/dashboard/tesoreria/estudio-puc" replace />} />
      <Route path="/tesoreria/estados-financieros" element={<Navigate to="/dashboard/tesoreria/estados-financieros" replace />} />
      <Route path="/tesoreria/funciones" element={<Navigate to="/dashboard/tesoreria/funciones" replace />} />
      <Route
        path="*"
        element={
          <PublicLayout>
            <NotFoundPage />
          </PublicLayout>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <PublicDataProvider>
            <ProfileFavicon />
            <SeoManager />
            <AppRoutes />
            <ChristmasAnimation />
            <ThemeToggle />
          </PublicDataProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
