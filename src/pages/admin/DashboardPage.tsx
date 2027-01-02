import { Bell, BarChart3, BookOpen, BookText, BriefcaseBusiness, Calculator, Camera, ChevronDown, ChevronRight, ClipboardList, CodeXml, CreditCard, Database, FileText, FolderKanban, GraduationCap, HandCoins, Landmark, LayoutDashboard, LogOut, Receipt, Settings, TrendingDown, TrendingUp, User, UserCog, Wallet } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { PoliticalRecord, SheetsStatusInfo, SiteSettings } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';
import { usePublicData } from '../../context/PublicDataContext';
import { AdminDatabaseTab } from './AdminDatabaseTab';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminPoliticalCrudTab } from './AdminPoliticalCrudTab';
import { AdminAcademicCrudTab } from './AdminAcademicCrudTab';
import { AdminEmploymentCrudTab } from './AdminEmploymentCrudTab';
import { AdminProjectsCrudTab } from './AdminProjectsCrudTab';
import { AdminTesoreriaTab } from './AdminTesoreriaTab';
import { AdminTesoreriaInformeTab } from './AdminTesoreriaInformeTab';
import { AdminTesoreriaPresupuestoTab } from './AdminTesoreriaPresupuestoTab';
import { AdminTesoreriaLibroDiarioTab } from './AdminTesoreriaLibroDiarioTab';
import { AdminTesoreriaLibroSectionTab } from './AdminTesoreriaLibroSectionTab';
import { AdminTesoreriaCuentasContablesTab } from './AdminTesoreriaCuentasContablesTab';
import { SiteFooter } from '../../components/SiteFooter';
import { MobilePanelNavigation } from './MobilePanelNavigation';
import { AiRolePanel } from './AiRolePanel';
import { BoardRoundtable } from './BoardRoundtable';
import { TeamGovernance } from './TeamGovernance';
import { AI_ROLE_BY_MODULE } from '../../../shared/ai-team-roster';
import { AdminNotificationsTab } from './AdminNotificationsTab';

type AdminModule =
  | 'inicio'
  | 'jd_agente_presidente' | 'jd_mesa_redonda' | 'team_gobernanza'
  | 'jd_agente_tesorera'
  | 'jd_agente_secretaria'
  | 'jd_agente_asistente'
  | 'jd_agente_contable'
  | 'jd_agente_inversion'
  | 'jd_agente_desarrollo'
  | 'jd_tesoreria_resumen'
  | 'jd_tesoreria_presupuesto'
  | 'jd_tesoreria_ingresos'
  | 'jd_tesoreria_gastos'
  | 'jd_tesoreria_auditoria'
  | 'jd_tesoreria_reporte_balance'
  | 'jd_tesoreria_reporte_resultados'
  | 'jd_tesoreria_agente_tesorera'
  | 'jd_tesoreria_agente_auxiliar'
  | 'ecf_agente_gerente'
  | 'ecf_agente_auxiliar'
  | 'ecf_libro_diario'
  | 'ecf_libro_mayor'
  | 'ecf_libro_inventarios'
  | 'ecf_libro_caja'
  | 'ecf_libro_bancos'
  | 'ecf_libro_compras'
  | 'ecf_libro_ventas'
  | 'ecf_libro_ingresos'
  | 'ecf_libro_gastos'
  | 'eit_agente_gerente'
  | 'eit_agente_auxiliar'
  | 'edw_agente_gerente'
  | 'edw_agente_auxiliar'
  | 'notificaciones'
  | 'tesoreria_ingresos'
  | 'tesoreria_gastos'
  | 'tesoreria_cxc'
  | 'tesoreria_cxp'
  | 'tesoreria_contabilidad'
  | 'tesoreria_libro_diario'
  | 'tesoreria_libro_mayor'
  | 'tesoreria_libro_inventarios'
  | 'tesoreria_libro_ingresos'
  | 'tesoreria_libro_gastos'
  | 'tesoreria_libro_caja'
  | 'tesoreria_libro_bancos'
  | 'tesoreria_libro_compras_ventas'
  | 'tesoreria_libro_cxc'
  | 'tesoreria_libro_cxp'
  | 'tesoreria_cuentas_contables'
  | 'tesoreria_estados'
  | 'tesoreria_funciones'
  | 'vida_politica'
  | 'vida_academica'
  | 'vida_laboral'
  | 'proyectos'
  | 'base_datos';

type NavLeaf = { kind: 'item'; id: AdminModule; label: string; icon: typeof LayoutDashboard };
type NavChild = { id: AdminModule; label: string; icon: typeof LayoutDashboard };
type NavGroup = { kind: 'group'; id: string; label: string; icon: typeof LayoutDashboard; children: NavChild[]; nestedGroups?: NavGroup[]; nestedFirst?: boolean };
type NavEntry = NavLeaf | NavGroup;

const TESORERIA_GROUP: NavGroup = {
  kind: 'group',
  id: 'tesoreria',
  label: 'Tesorería',
  icon: Wallet,
  children: [
    { id: 'tesoreria_cuentas_contables', label: 'Cuentas contables', icon: FileText },
    { id: 'tesoreria_funciones', label: 'Accesos y permisos', icon: ClipboardList },
  ],
  nestedGroups: [
    {
      kind: 'group',
      id: 'libros_contables',
      label: 'Libros Contables',
      icon: BookOpen,
      children: [
        { id: 'tesoreria_libro_diario', label: 'Libro diario', icon: BookText },
        { id: 'tesoreria_libro_mayor', label: 'Libro mayor y balances', icon: BookOpen },
        { id: 'tesoreria_libro_inventarios', label: 'Libro de inventarios y balances', icon: BookOpen },
        { id: 'tesoreria_libro_ingresos', label: 'Libro de ingresos', icon: BookOpen },
        { id: 'tesoreria_libro_gastos', label: 'Libro de gastos', icon: BookOpen },
        { id: 'tesoreria_libro_caja', label: 'Libro de caja', icon: BookOpen },
        { id: 'tesoreria_libro_bancos', label: 'Libro de bancos', icon: BookOpen },
        { id: 'tesoreria_libro_compras_ventas', label: 'Libro de compras y ventas', icon: BookOpen },
        { id: 'tesoreria_libro_cxc', label: 'Libro auxiliar de clientes (CxC)', icon: BookOpen },
        { id: 'tesoreria_libro_cxp', label: 'Libro auxiliar de proveedores (CxP)', icon: BookOpen },
      ],
    },
  ],
};

const NOTIFICATIONS_ITEM: NavLeaf = { kind: 'item', id: 'notificaciones', label: 'Notificaciones', icon: Bell };

const NAV_ITEMS: NavEntry[] = [
  { kind: 'item', id: 'inicio', label: 'Inicio', icon: LayoutDashboard },
  NOTIFICATIONS_ITEM,
  TESORERIA_GROUP,
  {
    kind: 'group',
    id: 'vida_publica',
    label: 'Vida pública',
    icon: BookOpen,
    children: [
      { id: 'vida_politica', label: 'Vida política', icon: Landmark },
      { id: 'vida_academica', label: 'Vida académica', icon: GraduationCap },
      { id: 'vida_laboral', label: 'Vida laboral', icon: BriefcaseBusiness },
    ],
  },
  { kind: 'item', id: 'proyectos', label: 'Proyectos', icon: FolderKanban },
  {
    kind: 'group',
    id: 'configuracion',
    label: 'Configuración',
    icon: Database,
    children: [{ id: 'base_datos', label: 'Base de datos', icon: Database }],
  },
  {
    kind: 'group',
    id: 'junta_directiva',
    label: 'Junta Directiva Virtual',
    icon: Landmark,
    children: [
      { id: 'jd_agente_presidente', label: 'Presidencia', icon: Landmark },
      { id: 'jd_agente_secretaria', label: 'Secretaría', icon: ClipboardList },
      { id: 'jd_agente_asistente', label: 'Asistente Virtual', icon: User },
    ],
    nestedFirst: true,
    nestedGroups: [
      {
        kind: 'group', id: 'jd_agentes_ia', label: 'Agentes de IA', icon: UserCog,
        children: [
          { id: 'jd_mesa_redonda', label: 'Mesa redonda', icon: UserCog },
          { id: 'jd_agente_tesorera', label: 'Tesorera', icon: User },
        ],
      },
      {
        kind: 'group',
        id: 'jd_tesoreria',
        label: 'Tesorería',
        icon: Wallet,
        children: [
          { id: 'jd_tesoreria_resumen', label: 'Resumen Ejecutivo *', icon: BarChart3 },
          { id: 'jd_tesoreria_presupuesto', label: 'Presupuesto', icon: Calculator },
          { id: 'jd_tesoreria_ingresos', label: 'Ingresos', icon: TrendingUp },
          { id: 'jd_tesoreria_gastos', label: 'Gastos', icon: TrendingDown },
          { id: 'jd_tesoreria_auditoria', label: 'Auditoría', icon: ClipboardList },
        ],
        nestedGroups: [
          {
            kind: 'group',
            id: 'jd_tesoreria_reportes',
            label: 'Reportes',
            icon: FileText,
            children: [
              { id: 'jd_tesoreria_reporte_balance', label: 'Estado de Situación Financiera', icon: FileText },
              { id: 'jd_tesoreria_reporte_resultados', label: 'Estado de Resultado Integral o Estado de Resultados', icon: FileText },
            ],
          },
          {
            kind: 'group',
            id: 'jd_tesoreria_agentes',
            label: 'Agentes *',
            icon: UserCog,
            children: [
              { id: 'jd_tesoreria_agente_tesorera', label: 'Tesorera *', icon: User },
              { id: 'jd_tesoreria_agente_auxiliar', label: 'Auxiliar *', icon: User },
            ],
          },
        ],
      },
    ],
  },
  {
    kind: 'group',
    id: 'equipos_trabajo',
    label: 'Equipos de Trabajo',
    icon: BriefcaseBusiness,
    children: [{ id: 'team_gobernanza', label: 'Autonomía de equipos', icon: Landmark }],
    nestedFirst: true,
    nestedGroups: [
      {
        kind: 'group',
        id: 'equipo_contable_financiero',
        label: 'Equipo Contable y Financiero',
        icon: Calculator,
        children: [],
        nestedFirst: true,
        nestedGroups: [
          {
            kind: 'group',
            id: 'ecf_agentes',
            label: 'Agentes',
            icon: UserCog,
            children: [
              { id: 'ecf_agente_gerente', label: 'Gerente del Equipo Contable y Financiero', icon: User },
              { id: 'ecf_agente_auxiliar', label: 'Auxiliar', icon: User },
            ],
          },
          {
            kind: 'group',
            id: 'ecf_libros_contables',
            label: 'Libros contables',
            icon: BookOpen,
            children: [
              { id: 'ecf_libro_diario', label: 'Libro diario columnario', icon: BookText },
              { id: 'ecf_libro_mayor', label: 'Libro mayor y de balances', icon: BookOpen },
              { id: 'ecf_libro_inventarios', label: 'Libro de inventarios', icon: BookOpen },
              { id: 'ecf_libro_caja', label: 'Libro de caja', icon: BookOpen },
              { id: 'ecf_libro_bancos', label: 'Libro de bancos', icon: BookOpen },
              { id: 'ecf_libro_compras', label: 'Libro de compras', icon: BookOpen },
              { id: 'ecf_libro_ventas', label: 'Libro de ventas', icon: BookOpen },
              { id: 'ecf_libro_ingresos', label: 'Libro de ingresos', icon: BookOpen },
              { id: 'ecf_libro_gastos', label: 'Libro de gastos', icon: BookOpen },
            ],
          },
        ],
      },
      {
        kind: 'group',
        id: 'equipo_inversion_trading',
        label: 'Equipo de Inversión y Trading',
        icon: TrendingUp,
        children: [],
        nestedFirst: true,
        nestedGroups: [
          {
            kind: 'group',
            id: 'eit_agentes',
            label: 'Agentes',
            icon: UserCog,
            children: [
              { id: 'eit_agente_gerente', label: 'Gerente del Equipo de Inversión y Trading', icon: User },
              { id: 'eit_agente_auxiliar', label: 'Auxiliar', icon: User },
            ],
          },
        ],
      },
      {
        kind: 'group',
        id: 'equipo_desarrollo_web',
        label: 'Equipo de Desarrollo Web',
        icon: CodeXml,
        children: [],
        nestedFirst: true,
        nestedGroups: [
          {
            kind: 'group',
            id: 'edw_agentes',
            label: 'Agentes',
            icon: UserCog,
            children: [
              { id: 'edw_agente_gerente', label: 'Gerente del Equipo de Desarrollo Web', icon: User },
              { id: 'edw_agente_auxiliar', label: 'Auxiliar', icon: User },
            ],
          },
        ],
      },
    ],
  },
];

const BOARD_PATHS: Partial<Record<AdminModule, string>> = {
  jd_agente_presidente: '/dashboard/junta-directiva/agentes/presidencia',
  jd_mesa_redonda: '/dashboard/junta-directiva/agentes/mesa-redonda',
  jd_agente_tesorera: '/dashboard/junta-directiva/agentes/tesorera',
  jd_agente_secretaria: '/dashboard/junta-directiva/agentes/secretaria',
  jd_agente_asistente: '/dashboard/junta-directiva/agentes/asistente-virtual',
  jd_agente_contable: '/dashboard/junta-directiva/agentes/gerente-contable',
  jd_agente_inversion: '/dashboard/junta-directiva/agentes/gerente-inversion',
  jd_agente_desarrollo: '/dashboard/junta-directiva/agentes/gerente-desarrollo-web',
  jd_tesoreria_resumen: '/dashboard/junta-directiva/tesoreria/resumen',
  jd_tesoreria_presupuesto: '/dashboard/junta-directiva/tesoreria/presupuesto',
  jd_tesoreria_ingresos: '/dashboard/junta-directiva/tesoreria/ingresos',
  jd_tesoreria_gastos: '/dashboard/junta-directiva/tesoreria/gastos',
  jd_tesoreria_auditoria: '/dashboard/junta-directiva/tesoreria/auditoria',
  jd_tesoreria_reporte_balance: '/dashboard/junta-directiva/tesoreria/reportes/balance-general',
  jd_tesoreria_reporte_resultados: '/dashboard/junta-directiva/tesoreria/reportes/estado-resultados',
  jd_tesoreria_agente_tesorera: '/dashboard/junta-directiva/tesoreria/agentes/tesorera',
  jd_tesoreria_agente_auxiliar: '/dashboard/junta-directiva/tesoreria/agentes/auxiliar',
};

const TEAM_PATHS: Partial<Record<AdminModule, string>> = {
  team_gobernanza: '/dashboard/equipos/autonomia',
  ecf_agente_gerente: '/dashboard/equipos/contable-financiero/agentes/gerente',
  ecf_agente_auxiliar: '/dashboard/equipos/contable-financiero/agentes/auxiliar',
  ecf_libro_diario: '/dashboard/equipos/contable-financiero/libros-contables/libro-diario',
  ecf_libro_mayor: '/dashboard/equipos/contable-financiero/libros-contables/libro-mayor',
  ecf_libro_inventarios: '/dashboard/equipos/contable-financiero/libros-contables/inventarios',
  ecf_libro_caja: '/dashboard/equipos/contable-financiero/libros-contables/caja',
  ecf_libro_bancos: '/dashboard/equipos/contable-financiero/libros-contables/bancos',
  ecf_libro_compras: '/dashboard/equipos/contable-financiero/libros-contables/compras',
  ecf_libro_ventas: '/dashboard/equipos/contable-financiero/libros-contables/ventas',
  ecf_libro_ingresos: '/dashboard/equipos/contable-financiero/libros-contables/ingresos',
  ecf_libro_gastos: '/dashboard/equipos/contable-financiero/libros-contables/gastos',
  eit_agente_gerente: '/dashboard/equipos/inversion-trading/agentes/gerente',
  eit_agente_auxiliar: '/dashboard/equipos/inversion-trading/agentes/auxiliar',
  edw_agente_gerente: '/dashboard/equipos/desarrollo-web/agentes/gerente',
  edw_agente_auxiliar: '/dashboard/equipos/desarrollo-web/agentes/auxiliar',
};

function findLabel(module: AdminModule): string {
  function find(entries: NavEntry[], parents: string[]): string | undefined {
    for (const entry of entries) {
      if (entry.kind === 'item') {
        if (entry.id === module) return [...parents, entry.label].join(' / ');
      } else {
        const child = entry.children.find((item) => item.id === module);
        if (child) return [...parents, entry.label, child.label].join(' / ');
        const nested = find(entry.nestedGroups || [], [...parents, entry.label]);
        if (nested) return nested;
      }
    }
    return undefined;
  }
  return find(NAV_ITEMS, []) || 'Panel';
}

function resolveModuleFromPath(pathname: string): AdminModule {
  const normalized = pathname.replace(/\/+$/, '');
  const boardModule = (Object.keys(BOARD_PATHS) as AdminModule[]).find((id) => BOARD_PATHS[id] === normalized);
  if (boardModule) return boardModule;
  const teamModule = (Object.keys(TEAM_PATHS) as AdminModule[]).find((id) => TEAM_PATHS[id] === normalized);
  if (teamModule) return teamModule;
  if (normalized === '/dashboard/notificaciones') return 'notificaciones';
  if (
    normalized === '/dashboard/tesoreria/contabilidad/libro-diario' ||
    normalized === '/dashboard/tesoreria/libro-diario'
  ) {
    return 'tesoreria_libro_diario';
  }
  if (normalized === '/dashboard/tesoreria/libros-contables/libro-mayor') {
    return 'tesoreria_libro_mayor';
  }
  if (normalized === '/dashboard/tesoreria/libros-contables/inventarios-y-balances') {
    return 'tesoreria_libro_inventarios';
  }
  if (normalized === '/dashboard/tesoreria/libros-contables/ingresos') return 'tesoreria_libro_ingresos';
  if (normalized === '/dashboard/tesoreria/libros-contables/gastos') return 'tesoreria_libro_gastos';
  if (normalized === '/dashboard/tesoreria/libros-contables/caja') return 'tesoreria_libro_caja';
  if (normalized === '/dashboard/tesoreria/libros-contables/bancos') return 'tesoreria_libro_bancos';
  if (normalized === '/dashboard/tesoreria/libros-contables/compras-y-ventas') return 'tesoreria_libro_compras_ventas';
  if (normalized === '/dashboard/tesoreria/libros-contables/auxiliar-cxc') return 'tesoreria_libro_cxc';
  if (normalized === '/dashboard/tesoreria/libros-contables/auxiliar-cxp') return 'tesoreria_libro_cxp';
  if (
    normalized === '/dashboard/tesoreria/cuentas-contables' ||
    normalized === '/dashboard/tesoreria/contabilidad/cuentas-contables'
  ) {
    return 'tesoreria_cuentas_contables';
  }
  if (normalized === '/dashboard/tesoreria/funciones') {
    return 'tesoreria_funciones';
  }
  // rutas antiguas de tesorería -> Libro diario
  if (normalized.startsWith('/dashboard/tesoreria/') || normalized === '/dashboard/ingresos' || normalized === '/dashboard/gastos' || normalized === '/dashboard/cuentas-por-cobrar' || normalized === '/dashboard/cuentas-por-pagar') {
    return 'tesoreria_libro_diario';
  }
  return 'inicio';
}

export function DashboardPage() {
  const { session, loading: authLoading, logout, authFetch } = useAuth();
  const { refreshPublicData } = usePublicData();
  const location = useLocation();
  const navigate = useNavigate();
  const isTesoreriaUser = session.kind === 'tesoreria';
  const canReadNotifications = !isTesoreriaUser || session.permissions?.canRead === true;
  const navItems = isTesoreriaUser ? [TESORERIA_GROUP, ...(canReadNotifications ? [NOTIFICATIONS_ITEM] : [])] : NAV_ITEMS;

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [activeModule, setActiveModule] = useState<AdminModule>(() => {
    const from = resolveModuleFromPath(location.pathname);
    if (from !== 'inicio') return from;
    return session.kind === 'tesoreria' ? 'tesoreria_funciones' : 'inicio';
  });

  useEffect(() => {
    const fromPath = resolveModuleFromPath(location.pathname);
    if (fromPath !== 'inicio') {
      setActiveModule(fromPath);
    } else if (location.pathname.replace(/\/+$/, '') === '/dashboard') {
      const urlMapped: AdminModule[] = [...Object.keys(BOARD_PATHS) as AdminModule[], ...Object.keys(TEAM_PATHS) as AdminModule[], 'notificaciones','tesoreria_libro_diario','tesoreria_libro_mayor','tesoreria_libro_inventarios','tesoreria_libro_ingresos','tesoreria_libro_gastos','tesoreria_libro_caja','tesoreria_libro_bancos','tesoreria_libro_compras_ventas','tesoreria_libro_cxc','tesoreria_libro_cxp','tesoreria_cuentas_contables','tesoreria_funciones'];
      setActiveModule((prev) => (urlMapped.includes(prev) ? 'inicio' : prev));
    }
  }, [location.pathname]);

  const selectModule = useCallback((next: AdminModule) => {
    setActiveModule(next);
    const teamPath = BOARD_PATHS[next] || TEAM_PATHS[next];
    if (teamPath) {
      if (location.pathname !== teamPath) navigate(teamPath);
    } else if (next === 'notificaciones') {
      if (location.pathname !== '/dashboard/notificaciones') navigate('/dashboard/notificaciones');
    } else if (next === 'tesoreria_libro_diario') {
      if (location.pathname !== '/dashboard/tesoreria/contabilidad/libro-diario') {
        navigate('/dashboard/tesoreria/contabilidad/libro-diario', { replace: true });
      }
    } else if (next === 'tesoreria_libro_mayor') {
      if (location.pathname !== '/dashboard/tesoreria/libros-contables/libro-mayor') {
        navigate('/dashboard/tesoreria/libros-contables/libro-mayor', { replace: true });
      }
    } else if (next === 'tesoreria_libro_inventarios') {
      if (location.pathname !== '/dashboard/tesoreria/libros-contables/inventarios-y-balances') {
        navigate('/dashboard/tesoreria/libros-contables/inventarios-y-balances', { replace: true });
      }
    } else if (next === 'tesoreria_libro_ingresos') {
      if (location.pathname !== '/dashboard/tesoreria/libros-contables/ingresos') navigate('/dashboard/tesoreria/libros-contables/ingresos', { replace: true });
    } else if (next === 'tesoreria_libro_gastos') {
      if (location.pathname !== '/dashboard/tesoreria/libros-contables/gastos') navigate('/dashboard/tesoreria/libros-contables/gastos', { replace: true });
    } else if (next === 'tesoreria_libro_caja') {
      if (location.pathname !== '/dashboard/tesoreria/libros-contables/caja') navigate('/dashboard/tesoreria/libros-contables/caja', { replace: true });
    } else if (next === 'tesoreria_libro_bancos') {
      if (location.pathname !== '/dashboard/tesoreria/libros-contables/bancos') navigate('/dashboard/tesoreria/libros-contables/bancos', { replace: true });
    } else if (next === 'tesoreria_libro_compras_ventas') {
      if (location.pathname !== '/dashboard/tesoreria/libros-contables/compras-y-ventas') navigate('/dashboard/tesoreria/libros-contables/compras-y-ventas', { replace: true });
    } else if (next === 'tesoreria_libro_cxc') {
      if (location.pathname !== '/dashboard/tesoreria/libros-contables/auxiliar-cxc') navigate('/dashboard/tesoreria/libros-contables/auxiliar-cxc', { replace: true });
    } else if (next === 'tesoreria_libro_cxp') {
      if (location.pathname !== '/dashboard/tesoreria/libros-contables/auxiliar-cxp') navigate('/dashboard/tesoreria/libros-contables/auxiliar-cxp', { replace: true });
    } else if (next === 'tesoreria_cuentas_contables') {
      if (location.pathname !== '/dashboard/tesoreria/cuentas-contables') {
        navigate('/dashboard/tesoreria/cuentas-contables', { replace: true });
      }
    } else if (next === 'tesoreria_funciones') {
      if (location.pathname !== '/dashboard/tesoreria/funciones') {
        navigate('/dashboard/tesoreria/funciones', { replace: true });
      }
    } else if (location.pathname !== '/dashboard') {
      navigate('/dashboard', { replace: true });
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (!isTesoreriaUser) return;
    if (activeModule === 'notificaciones' && canReadNotifications) return;
    if (!String(activeModule).startsWith('tesoreria_')) {
      setActiveModule('tesoreria_funciones');
      if (location.pathname !== '/dashboard/tesoreria/funciones') {
        navigate('/dashboard/tesoreria/funciones', { replace: true });
      }
    }
  }, [isTesoreriaUser, canReadNotifications, activeModule, location.pathname, navigate]);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    tesoreria: true,
    libros_contables: true,
    vida_publica: true,
    configuracion: false,
  });
  const [records, setRecords] = useState<PoliticalRecord[]>([]);
  const [sheetsStatus, setSheetsStatus] = useState<SheetsStatusInfo | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoUploadMessage, setPhotoUploadMessage] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const loadAdminData = useCallback(async (forceSync = false) => {
    if (isTesoreriaUser) {
      setLoadingData(false);
      return;
    }
    setDataError(null);
    try {
      const url = forceSync ? '/api/admin/records?sync=1' : '/api/admin/records';
      const res = await authFetch(url);
      if (res.status === 401) {
        navigate('/iniciar-sesion?motivo=sesion', { replace: true });
        return;
      }
      if (!res.ok) {
        throw new Error('No fue posible cargar los datos del panel.');
      }
      const data = await res.json();
      setRecords(data.records || []);
      setSheetsStatus(data.sheetsStatus || null);
      setSettings(data.settings || null);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Error cargando el panel.');
    } finally {
      setLoadingData(false);
    }
  }, [authFetch, navigate, isTesoreriaUser]);

  useEffect(() => {
    if (session.authenticated) {
      void loadAdminData(false);
    }
  }, [session.authenticated, loadAdminData]);

  const handleRefreshAll = async () => {
    await Promise.all([loadAdminData(false), refreshPublicData()]);
  };

  const handleSettingsSaved = async (next: SiteSettings) => {
    setSettings(next);
    await refreshPublicData();
  };

  const handleProfilePhotoSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    const acceptedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!acceptedTypes.includes(file.type)) {
      setPhotoUploadMessage('Usa una imagen JPG, PNG o WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoUploadMessage('La foto debe pesar máximo 5 MB.');
      return;
    }

    setPhotoUploading(true);
    setPhotoUploadMessage(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
        reader.readAsDataURL(file);
      });
      const response = await authFetch('/api/admin/profile-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo guardar la foto.');

      setSettings(data.settings as SiteSettings);
      await refreshPublicData();
      setPhotoUploadMessage(
        data.sheetsWarning
          ? `Foto guardada en el sitio. ${data.sheetsWarning}`
          : 'Foto actualizada en el panel y en el sitio público.'
      );
    } catch (error) {
      setPhotoUploadMessage(error instanceof Error ? error.message : 'Error al cargar la foto.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
        Verificando credenciales de acceso...
      </div>
    );
  }

  if (!session.authenticated) {
    return <Navigate to="/iniciar-sesion" replace />;
  }

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-20 md:pb-0">
      <div className="flex">
        <aside
          aria-label="Navegación del panel privado"
          className={`hidden md:flex shrink-0 self-start h-fit border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] flex-col transition-[width] duration-200 ${
            sidebarOpen ? 'w-72' : 'w-20'
          }`}
        >
          <div className="p-3 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((open) => !open)}
                  aria-expanded={sidebarOpen}
                  aria-label={sidebarOpen ? 'Contraer barra lateral del panel' : 'Expandir barra lateral del panel'}
                  title="Pulsa el avatar para abrir o cerrar la barra lateral"
                  className="w-11 h-11 rounded-full overflow-hidden bg-[var(--brand-green)] text-[var(--brand-primary-ink)] font-editorial text-base font-semibold tracking-wider flex items-center justify-center shrink-0 border border-[var(--accent-gold)] hover:bg-[var(--brand-green-hover)] transition-colors cursor-pointer"
                >
                  {settings?.authorizedPhotoUrl ? (
                    <img src={settings.authorizedPhotoUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    'ACV'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={photoUploading}
                  aria-label={settings?.authorizedPhotoUrl ? 'Cambiar foto de perfil' : 'Cargar foto de perfil'}
                  title={settings?.authorizedPhotoUrl ? 'Cambiar foto' : 'Cargar foto'}
                  className="absolute -right-1 -bottom-1 w-5 h-5 rounded-full border border-[var(--bg-canvas)] bg-[var(--accent-gold)] text-[#172119] flex items-center justify-center disabled:opacity-50 cursor-pointer"
                >
                  <Camera className="w-3 h-3" aria-hidden="true" />
                </button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleProfilePhotoSelected}
                />
              </div>
              {sidebarOpen && (
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-ink)] truncate">Camilo Vidal</p>
                  <p className="text-xs text-[var(--text-muted)] truncate">{session.username}</p>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={photoUploading}
                    className="text-[11px] text-[var(--brand-green)] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {photoUploading ? 'Cargando foto…' : settings?.authorizedPhotoUrl ? 'Cambiar foto' : 'Cargar foto'}
                  </button>
                </div>
              )}
            </div>

            {photoUploadMessage && (
              <p role="status" className="px-1 text-xs leading-relaxed text-[var(--text-muted)]">
                {photoUploadMessage}
              </p>
            )}

            <nav className="space-y-1">
              {navItems.map((entry) => {
                const Icon = entry.icon;
                if (entry.kind === 'item') {
                  const isActive = activeModule === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => selectModule(entry.id)}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={entry.label}
                      title={entry.label}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-ink)] border border-[var(--border-hairline)]'
                          : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                      } ${sidebarOpen ? '' : 'justify-center'}`}
                    >
                      <Icon className="w-4 h-4 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                      {sidebarOpen && <span className="truncate">{entry.label}</span>}
                    </button>
                  );
                }

                const isOpen = !!openGroups[entry.id];
                const nested = entry.nestedGroups || [];
                const hasActiveChild = entry.children.some((child) => child.id === activeModule) || nested.some((ng) => ng.children.some((c) => c.id === activeModule) || (ng.nestedGroups || []).some((sg) => sg.children.some((c) => c.id === activeModule)));
                return (
                  <div key={entry.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!sidebarOpen) {
                          setSidebarOpen(true);
                          setOpenGroups((prev) => ({ ...prev, [entry.id]: true }));
                          return;
                        }
                        toggleGroup(entry.id);
                      }}
                      aria-expanded={isOpen}
                      aria-label={entry.label}
                      title={entry.label}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        hasActiveChild
                          ? 'bg-[var(--bg-elevated)]/60 text-[var(--text-ink)] border border-[var(--border-hairline)]'
                          : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                      } ${sidebarOpen ? '' : 'justify-center'}`}
                    >
                      <Icon className="w-4 h-4 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                      {sidebarOpen && (
                        <>
                          <span className="truncate flex-1 text-left">{entry.label}</span>
                          {isOpen ? <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" /> : <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        </>
                      )}
                    </button>

                    {sidebarOpen && isOpen && (
                      <div className="ml-4 pl-3 border-l border-[var(--border-hairline)] space-y-1">
{entry.nestedFirst ? (
                          <>
                        {nested.map((ng) => {
                          const ngOpen = !!openGroups[ng.id];
                          const ngActive = ng.children.some((c) => c.id === activeModule) || (ng.nestedGroups || []).some((sg) => sg.children.some((c) => c.id === activeModule));
                          const NgIcon = ng.icon;
                          const subNested = ng.nestedGroups || [];
                          const renderNgChildren = () => ng.children.map((child) => {
                            const isActive = activeModule === child.id;
                            const ChildIcon = child.icon;
                            return (
                              <button
                                key={child.id}
                                type="button"
                                onClick={() => selectModule(child.id)}
                                aria-current={isActive ? 'page' : undefined}
                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                  isActive
                                    ? 'bg-[var(--brand-green-soft)] text-[var(--text-ink)] font-medium'
                                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                }`}
                              >
                                <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                <span className="truncate">{child.label}</span>
                              </button>
                            );
                          });
                          const renderNgNested = () => subNested.map((sg) => {
                            const sgOpen = !!openGroups[sg.id];
                            const sgActive = sg.children.some((c) => c.id === activeModule);
                            const SgIcon = sg.icon;
                            return (
                              <div key={sg.id} className="space-y-1">
                                <button type="button" onClick={() => toggleGroup(sg.id)} aria-expanded={sgOpen}
                                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                    sgActive ? 'text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                  }`}>
                                  <SgIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                  <span className="truncate flex-1">{sg.label}</span>
                                  {sgOpen ? <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                                </button>
                                {sgOpen && (
                                  <div className="ml-4 pl-3 border-l border-[var(--border-hairline)] space-y-1">
                                    {sg.children.map((child) => {
                                      const isActive = activeModule === child.id;
                                      const ChildIcon = child.icon;
                                      return (
                                        <button key={child.id} type="button" onClick={() => selectModule(child.id)} aria-current={isActive ? 'page' : undefined}
                                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                            isActive ? 'bg-[var(--brand-green-soft)] text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                          }`}>
                                          <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                          <span className="truncate">{child.label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          });
                          return (
                            <div key={ng.id} className="space-y-1">
                              <button
                                type="button"
                                onClick={() => toggleGroup(ng.id)}
                                aria-expanded={ngOpen}
                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                  ngActive ? 'text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                }`}
                              >
                                <NgIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                <span className="truncate flex-1">{ng.label}</span>
                                {ngOpen ? <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                              </button>
                              {ngOpen && (
                                <div className="ml-4 pl-3 border-l border-[var(--border-hairline)] space-y-1">
                                  {ng.nestedFirst ? <>{renderNgNested()}{renderNgChildren()}</> : <>{renderNgChildren()}{renderNgNested()}</>}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {entry.children.map((child) => {
                          const isActive = activeModule === child.id;
                          return (
                            <button
                              key={child.id}
                              type="button"
                              onClick={() => selectModule(child.id)}
                              aria-current={isActive ? 'page' : undefined}
                              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                isActive
                                  ? 'bg-[var(--brand-green-soft)] text-[var(--text-ink)] font-medium'
                                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                              }`}
                            >
                              {(() => { const ChildIcon = child.icon; return <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />; })()}
                              <span className="truncate">{child.label}</span>
                            </button>
                          );
                        })}
                          </>
                        ) : (
                          <>
                        {entry.children.map((child) => {
                          const isActive = activeModule === child.id;
                          return (
                            <button
                              key={child.id}
                              type="button"
                              onClick={() => selectModule(child.id)}
                              aria-current={isActive ? 'page' : undefined}
                              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                isActive
                                  ? 'bg-[var(--brand-green-soft)] text-[var(--text-ink)] font-medium'
                                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                              }`}
                            >
                              {(() => { const ChildIcon = child.icon; return <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />; })()}
                              <span className="truncate">{child.label}</span>
                            </button>
                          );
                        })}
{/* nested groups rendered */}
                        {nested.map((ng) => {
                          const ngOpen = !!openGroups[ng.id];
                          const ngActive = ng.children.some((c) => c.id === activeModule) || (ng.nestedGroups || []).some((sg) => sg.children.some((c) => c.id === activeModule));
                          const NgIcon = ng.icon;
                          const subNested = ng.nestedGroups || [];
                          const renderNgChildren = () => ng.children.map((child) => {
                            const isActive = activeModule === child.id;
                            const ChildIcon = child.icon;
                            return (
                              <button key={child.id} type="button" onClick={() => selectModule(child.id)} aria-current={isActive ? 'page' : undefined}
                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                  isActive ? 'bg-[var(--brand-green-soft)] text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                }`}>
                                <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                <span className="truncate">{child.label}</span>
                              </button>
                            );
                          });
                          const renderNgNested = () => subNested.map((sg) => {
                            const sgOpen = !!openGroups[sg.id];
                            const sgActive = sg.children.some((c) => c.id === activeModule);
                            const SgIcon = sg.icon;
                            return (
                              <div key={sg.id} className="space-y-1">
                                <button type="button" onClick={() => toggleGroup(sg.id)} aria-expanded={sgOpen}
                                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                    sgActive ? 'text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                  }`}>
                                  <SgIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                  <span className="truncate flex-1">{sg.label}</span>
                                  {sgOpen ? <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                                </button>
                                {sgOpen && (
                                  <div className="ml-4 pl-3 border-l border-[var(--border-hairline)] space-y-1">
                                    {sg.children.map((child) => { const isActive = activeModule === child.id; const ChildIcon = child.icon; return (
                                      <button key={child.id} type="button" onClick={() => selectModule(child.id)} aria-current={isActive ? 'page' : undefined}
                                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                          isActive ? 'bg-[var(--brand-green-soft)] text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                        }`}>
                                        <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                        <span className="truncate">{child.label}</span>
                                      </button>
                                    ); })}
                                  </div>
                                )}
                              </div>
                            );
                          });
                          return (
                            <div key={ng.id} className="space-y-1">
                              <button type="button" onClick={() => toggleGroup(ng.id)} aria-expanded={ngOpen}
                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                  ngActive ? 'text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                }`}>
                                <NgIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                <span className="truncate flex-1">{ng.label}</span>
                                {ngOpen ? <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                              </button>
                              {ngOpen && (<div className="ml-4 pl-3 border-l border-[var(--border-hairline)] space-y-1">{ng.nestedFirst ? <>{renderNgNested()}{renderNgChildren()}</> : <>{renderNgChildren()}{renderNgNested()}</>}</div>)}
                            </div>
                          );
                        })}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer border-t border-[var(--border-hairline)] mt-2 pt-3 ${
                  sidebarOpen ? '' : 'justify-center'
                }`}
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                {sidebarOpen && <span>Cerrar sesión</span>}
              </button>
            </nav>
          </div>
        </aside>

        <div className="flex-1 min-w-0">
          <header className="h-16 px-4 sm:px-6 gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between">
            <p className="text-xs font-mono-tabular text-[var(--text-muted)] truncate">
              Panel privado / {findLabel(activeModule)}
            </p>
            <div className="flex shrink-0 items-center gap-3">
              {canReadNotifications && <button type="button" onClick={() => selectModule('notificaciones')}
                aria-label="Notificaciones" title="Notificaciones" aria-current={activeModule === 'notificaciones' ? 'page' : undefined}
                className="inline-flex size-10 items-center justify-center rounded-lg text-[var(--text-ink)] hover:bg-[var(--bg-elevated)]">
                <Bell className="size-5" aria-hidden="true" />
              </button>}
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs font-semibold text-[var(--text-ink)] hover:text-[var(--brand-green)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cerrar sesión
              </button>
            </div>
          </header>

          <main className="max-w-6xl mx-auto p-6 sm:p-8">
            {activeModule === 'notificaciones' && canReadNotifications && <AdminNotificationsTab />}
            {loadingData && activeModule !== 'notificaciones' && (
              <div className="p-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-sm text-[var(--text-muted)]">
                Cargando información administrativa...
              </div>
            )}

            {dataError && activeModule !== 'notificaciones' && (
              <div
                role="alert"
                className="p-6 rounded-xl border border-[var(--status-error)] bg-[var(--bg-elevated)] text-sm text-[var(--status-error)]"
              >
                {dataError}
              </div>
            )}

            {!loadingData && !dataError && (
              <>
                {activeModule === 'inicio' && settings && (
                  <AdminOverviewTab
                    records={records}
                    sheetsStatus={sheetsStatus}
                    settings={settings}
                    onSettingsSaved={handleSettingsSaved}
                  />
                )}
                {activeModule === 'tesoreria_libro_diario' && <AdminTesoreriaLibroDiarioTab />}
                {activeModule === 'tesoreria_libro_mayor' && (
                  <AdminTesoreriaLibroSectionTab
                    title="Libro mayor y balances"
                    description="Resumen de movimientos por cuenta contable con saldos y balances."
                    items={['Movimientos por cuenta (d?bitos y cr?ditos).', 'Saldos acumulados por cuenta.', 'Balance de comprobaci?n / mayor y balances.']}
                  />
                )}
                {activeModule === 'tesoreria_libro_inventarios' && (
                  <AdminTesoreriaLibroSectionTab
                    title="Libro de inventarios y balances"
                    description="Detalle de activos, pasivos, patrimonio y resultados del per?odo."
                    items={['Inventario de activos y pasivos.', 'Detalle de patrimonio.', 'Balance general / estado de situaci?n financiera.']}
                  />
                )}
                {activeModule === 'tesoreria_libro_ingresos' && (
                  <AdminTesoreriaLibroSectionTab title="Libro de ingresos" description="Registro detallado de los ingresos recibidos." items={['Fecha y concepto del ingreso.', 'Tercero/fuente y soporte.', 'Valor y acumulado del per?odo.']} />
                )}
                {activeModule === 'tesoreria_libro_gastos' && (
                  <AdminTesoreriaLibroSectionTab title="Libro de gastos" description="Registro detallado de los gastos y egresos." items={['Fecha y concepto del gasto.', 'Proveedor/tercero y soporte.', 'Valor y acumulado del per?odo.']} />
                )}
                {activeModule === 'tesoreria_libro_caja' && (
                  <AdminTesoreriaLibroSectionTab title="Libro de caja" description="Control de entradas y salidas de efectivo." items={['Entradas y salidas de efectivo.', 'Saldo diario y acumulado.', 'Soportes y responsables.']} />
                )}
                {activeModule === 'tesoreria_libro_bancos' && (
                  <AdminTesoreriaLibroSectionTab title="Libro de bancos" description="Control de movimientos en cuentas bancarias." items={['Movimientos por cuenta bancaria.', 'Conciliaci?n y saldos.', 'Referencias y soportes.']} />
                )}
                {activeModule === 'tesoreria_libro_compras_ventas' && (
                  <AdminTesoreriaLibroSectionTab title="Libro de compras y ventas" description="Registro auxiliar de compras y ventas." items={['Registro de compras con soporte.', 'Registro de ventas/ingresos.', 'Totales para control y reporte.']} />
                )}
                {activeModule === 'tesoreria_libro_cxc' && (
                  <AdminTesoreriaLibroSectionTab title="Libro auxiliar de clientes (CxC)" description="Detalle de cuentas por cobrar por cliente/tercero." items={['Saldos por cliente.', 'Abonos y vencimientos.', 'Estado de cartera.']} />
                )}
                {activeModule === 'tesoreria_libro_cxp' && (
                  <AdminTesoreriaLibroSectionTab title="Libro auxiliar de proveedores (CxP)" description="Detalle de cuentas por pagar por proveedor/tercero." items={['Saldos por proveedor.', 'Pagos y vencimientos.', 'Estado de obligaciones.']} />
                )}
                {activeModule === 'tesoreria_cuentas_contables' && <AdminTesoreriaCuentasContablesTab />}
                {activeModule === 'tesoreria_funciones' && <AdminTesoreriaTab />}

                {!isTesoreriaUser && <>
                {activeModule === 'jd_tesoreria_resumen' && <AdminTesoreriaTab />}
                {activeModule === 'jd_tesoreria_presupuesto' && (
                  <AdminTesoreriaPresupuestoTab />
                )}
                {activeModule === 'jd_tesoreria_ingresos' && (
                  <AdminTesoreriaInformeTab tipo="ingresos" titulo="Ingresos" />
                )}
                {activeModule === 'jd_tesoreria_gastos' && (
                  <AdminTesoreriaInformeTab tipo="gastos" titulo="Gastos" />
                )}
                {activeModule === 'jd_tesoreria_auditoria' && (
                  <AdminTesoreriaInformeTab tipo="auditoria" titulo="Revisión contable" />
                )}
                {activeModule === 'jd_tesoreria_reporte_balance' && (
                  <AdminTesoreriaInformeTab tipo="situacion-financiera" titulo="Estado de Situación Financiera" />
                )}
                {activeModule === 'jd_tesoreria_reporte_resultados' && (
                  <AdminTesoreriaInformeTab tipo="estado-resultados" titulo="Estado de Resultado Integral o Estado de Resultados" />
                )}

                </>}

                {!isTesoreriaUser && activeModule === 'jd_mesa_redonda' && <BoardRoundtable />}
                {!isTesoreriaUser && activeModule === 'team_gobernanza' && <TeamGovernance />}
                {!isTesoreriaUser && AI_ROLE_BY_MODULE[activeModule] && (
                  <AiRolePanel key={activeModule} module={activeModule} />
                )}
                {activeModule === 'ecf_libro_diario' && <AdminTesoreriaLibroDiarioTab />}
                {activeModule === 'ecf_libro_mayor' && (
                  <AdminTesoreriaLibroSectionTab title='Libro mayor y balances' description='Sección de consulta del libro contable.' items={['Movimientos por cuenta.', 'Saldos acumulados por cuenta.']} />
                )}
                {activeModule === 'ecf_libro_inventarios' && (
                  <AdminTesoreriaLibroSectionTab title='Libro de inventarios' description='Sección de consulta del libro contable.' items={['Inventarios y balances.', 'Detalle de existencias y valores.']} />
                )}
                {activeModule === 'ecf_libro_caja' && (
                  <AdminTesoreriaLibroSectionTab title='Libro de caja' description='Sección de consulta del libro contable.' items={['Entradas y salidas de efectivo.', 'Saldo y soportes.']} />
                )}
                {activeModule === 'ecf_libro_bancos' && (
                  <AdminTesoreriaLibroSectionTab title='Libro de bancos' description='Sección de consulta del libro contable.' items={['Movimientos por cuenta bancaria.', 'Conciliación y saldos.']} />
                )}
                {activeModule === 'ecf_libro_compras' && (
                  <AdminTesoreriaLibroSectionTab title='Libro de compras' description='Sección de consulta del libro contable.' items={['Registro de compras con soporte.', 'Proveedores y valores.']} />
                )}
                {activeModule === 'ecf_libro_ventas' && (
                  <AdminTesoreriaLibroSectionTab title='Libro de ventas' description='Sección de consulta del libro contable.' items={['Registro de ventas.', 'Clientes y valores.']} />
                )}
                {activeModule === 'ecf_libro_ingresos' && (
                  <AdminTesoreriaLibroSectionTab title='Libro de ingresos' description='Sección de consulta del libro contable.' items={['Fecha y concepto del ingreso.', 'Valor y acumulado del período.']} />
                )}
                {activeModule === 'ecf_libro_gastos' && (
                  <AdminTesoreriaLibroSectionTab title='Libro de gastos' description='Sección de consulta del libro contable.' items={['Fecha y concepto del gasto.', 'Valor y acumulado del período.']} />
                )}

                {activeModule === 'vida_politica' && (
                  <AdminPoliticalCrudTab records={records} onRefreshAll={handleRefreshAll} />
                )}
                {activeModule === 'vida_academica' && <AdminAcademicCrudTab />}
                {activeModule === 'vida_laboral' && <AdminEmploymentCrudTab />}
                {activeModule === 'proyectos' && <AdminProjectsCrudTab />}
                {activeModule === 'base_datos' && <AdminDatabaseTab authFetch={authFetch} />}
              </>
            )}
          </main>
        </div>
      </div>
      <SiteFooter session={session} settings={settings} loading={loadingData} error={dataError} />
      <MobilePanelNavigation<AdminModule> items={navItems} active={activeModule} home={isTesoreriaUser ? 'tesoreria_funciones' : 'inicio'} onSelect={selectModule} />
    </div>
  );
}

