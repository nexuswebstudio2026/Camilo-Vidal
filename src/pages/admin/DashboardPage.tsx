import { ArrowLeft, BarChart3, Bell, BookOpen, BookText, BriefcaseBusiness, Calculator, Camera, ChevronDown, ChevronRight, ClipboardList, CodeXml, CreditCard, FileText, FolderKanban, GraduationCap, Grid2X2, HandCoins, Landmark, LayoutDashboard, LogOut, Receipt, Settings, TrendingDown, TrendingUp, User, UserCog, Wallet, X } from 'lucide-react';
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
import { AdminTesoreriaLibroDiarioTab } from './AdminTesoreriaLibroDiarioTab';
import { AdminTesoreriaInformeTab } from './AdminTesoreriaInformeTab';
import { AdminTesoreriaPresupuestoTab } from './AdminTesoreriaPresupuestoTab';
import { AdminTesoreriaCuentasContablesTab } from './AdminTesoreriaCuentasContablesTab';
import { AdminNotificationsTab } from './AdminNotificationsTab';
import { MobilePanelNavigation } from './MobilePanelNavigation';
import { AiRolePanel } from './AiRolePanel';
import { BoardRoundtable } from './BoardRoundtable';
import { ADDITIONAL_WORK_TEAMS, type AdditionalTeamModule } from '../../../shared/additional-work-teams';
import { TEAM_SPECIALISTS, type TeamSpecialistModule } from '../../../shared/work-team-specialists';
import { AI_ROLE_BY_MODULE } from '../../../shared/ai-team-roster';
import { AdminTesoreriaLibroMayorTab } from './AdminTesoreriaLibroMayorTab';
import { AdminTreasuryBookTab } from './AdminTreasuryBookTab';
import { SiteFooter } from '../../components/SiteFooter';

type AdminModule =
  | AdditionalTeamModule
  | TeamSpecialistModule
  | 'inicio'
  | 'jd_agente_presidente' | 'jd_agente_tesorera' | 'jd_agente_secretaria'
  | 'jd_mesa_redonda'
  | 'jd_agente_asistente' | 'jd_agente_contable' | 'jd_agente_inversion' | 'jd_agente_desarrollo'
  | 'vida_politica'
  | 'vida_academica'
  | 'vida_laboral'
  | 'proyectos'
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
  | 'notificaciones'
  | 'base_datos';

type NavLeaf = { kind: 'item'; id: AdminModule; label: string; icon: typeof LayoutDashboard };
type NavChild = { id: AdminModule; label: string; icon: typeof LayoutDashboard };
type NavGroup = { kind: 'group'; id: string; label: string; icon: typeof LayoutDashboard; children: NavChild[]; nestedGroups?: NavGroup[]; nestedFirst?: boolean };
type NavEntry = NavLeaf | NavGroup;

function specialistLinks(team: string): NavChild[] {
  return TEAM_SPECIALISTS.filter((member) => member.team === team)
    .map((member) => ({ id: member.module, label: member.name, icon: User }));
}

const TREASURY_NAV: NavGroup =       {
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
      };

const NAV_ITEMS: NavEntry[] = [
  { kind: 'item', id: 'inicio', label: 'Inicio', icon: LayoutDashboard },
  { kind: 'item', id: 'notificaciones', label: 'Notificaciones', icon: Bell },
  {
    kind: 'group', id: 'vida_publica', label: 'Vida pública', icon: BookOpen,
    children: [
      { id: 'vida_politica', label: 'Vida política', icon: Landmark },
      { id: 'vida_academica', label: 'Vida académica', icon: GraduationCap },
      { id: 'vida_laboral', label: 'Vida laboral', icon: BriefcaseBusiness },
    ],
  },
  { kind: 'item', id: 'proyectos', label: 'Proyectos', icon: FolderKanban },
  {
    kind: 'group', id: 'configuracion', label: 'Configuración', icon: Settings,
    children: [{ id: 'base_datos', label: 'Base de datos', icon: LayoutDashboard }],
  },
  {
    kind: 'group',
    id: 'junta_directiva',
    label: 'Junta Directiva Virtual',
    icon: Landmark,
    nestedFirst: true,
    children: [],
    nestedGroups: [
      {
        kind: 'group', id: 'jd_presidencia', label: 'Presidencia', icon: Landmark, children: [],
        nestedGroups: [{
          kind: 'group', id: 'jd_presidencia_agentes', label: 'Agentes', icon: UserCog,
          children: [{ id: 'jd_agente_presidente', label: 'Presidente', icon: User }],
        }],
      },
      {
        kind: 'group', id: 'jd_junta_tesoreria', label: 'Tesorería', icon: Wallet, children: [],
        nestedGroups: [{
          kind: 'group', id: 'jd_junta_tesoreria_agentes', label: 'Agentes', icon: UserCog,
          children: [{ id: 'jd_agente_tesorera', label: 'Tesorería', icon: User }],
        }],
      },
      {
        kind: 'group', id: 'jd_secretaria', label: 'Secretaría', icon: ClipboardList, children: [],
        nestedGroups: [{
          kind: 'group', id: 'jd_secretaria_agentes', label: 'Agentes', icon: UserCog,
          children: [{ id: 'jd_agente_secretaria', label: 'Secretaría', icon: User }],
        }],
      },
      {
        kind: 'group', id: 'jd_asistente_virtual', label: 'Asistente Virtual', icon: User, children: [],
        nestedGroups: [{
          kind: 'group', id: 'jd_asistente_virtual_agentes', label: 'Agentes', icon: UserCog,
          children: [{ id: 'jd_agente_asistente', label: 'Asistente Virtual', icon: User }],
        }],
      },
    ],
  },
  {
    kind: 'group',
    id: 'equipos_trabajo',
    label: 'Equipos de Trabajo',
    icon: BriefcaseBusiness,
    children: [],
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
              ...specialistLinks('contable-financiero'),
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
              ...specialistLinks('inversion-trading'),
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
              ...specialistLinks('desarrollo-web'),
            ],
          },
        ],
      },
      ...ADDITIONAL_WORK_TEAMS.map((team): NavGroup => ({
        kind: 'group', id: `equipo_${team.slug}`, label: team.name, icon: BriefcaseBusiness, children: [],
        nestedFirst: true,
        nestedGroups: [{ kind: 'group', id: `${team.slug}_agentes`, label: 'Agentes', icon: UserCog,
          children: [{ id: team.module, label: team.manager, icon: User }, ...specialistLinks(team.slug)] }],
      })),
    ],
  },
];

function findLabel(module: AdminModule): string {
  if (module === 'notificaciones') return 'Notificaciones';
  for (const entry of NAV_ITEMS) {
    if (entry.kind === 'item' && entry.id === module) return entry.label;
    if (entry.kind === 'group') {
      const child = entry.children.find((c) => c.id === module);
      if (child) return `${entry.label} / ${child.label}`;
      for (const ng of entry.nestedGroups || []) {
        const nchild = ng.children.find((c) => c.id === module);
        if (nchild) return `${entry.label} / ${ng.label} / ${nchild.label}`;
        for (const sg of ng.nestedGroups || []) {
          const schild = sg.children.find((c) => c.id === module);
          if (schild) return `${ng.label} / ${sg.label} / ${schild.label}`;
        }
      }
    }
  }
  return 'Panel';
}

function resolveModuleFromPath(pathname: string): AdminModule {
  const normalized = pathname.replace(/\/+$/, '');
  const map: Record<string, AdminModule> = {
    ...Object.fromEntries(ADDITIONAL_WORK_TEAMS.map((team) => [`/dashboard/equipos/${team.slug}/agentes/gerente`, team.module])),
    ...Object.fromEntries(TEAM_SPECIALISTS.map((member) => [member.path, member.module])),
    '/dashboard/junta-directiva/tesoreria/resumen': 'jd_tesoreria_resumen',
    '/dashboard/junta-directiva/tesoreria/presupuesto': 'jd_tesoreria_presupuesto',
    '/dashboard/junta-directiva/tesoreria/ingresos': 'jd_tesoreria_ingresos',
    '/dashboard/junta-directiva/tesoreria/gastos': 'jd_tesoreria_gastos',
    '/dashboard/junta-directiva/tesoreria/auditoria': 'jd_tesoreria_auditoria',
    '/dashboard/junta-directiva/tesoreria/reportes/balance-general': 'jd_tesoreria_reporte_balance',
    '/dashboard/junta-directiva/tesoreria/reportes/estado-resultados': 'jd_tesoreria_reporte_resultados',
    '/dashboard/junta-directiva/tesoreria/agentes/tesorera': 'jd_tesoreria_agente_tesorera',
    '/dashboard/junta-directiva/tesoreria/agentes/auxiliar': 'jd_tesoreria_agente_auxiliar',
    '/dashboard/equipos/contable-financiero/agentes/gerente': 'ecf_agente_gerente',
    '/dashboard/equipos/contable-financiero/agentes/auxiliar': 'ecf_agente_auxiliar',
    '/dashboard/equipos/contable-financiero/libros-contables/libro-diario': 'ecf_libro_diario',
    '/dashboard/equipos/contable-financiero/libros-contables/libro-mayor': 'ecf_libro_mayor',
    '/dashboard/equipos/contable-financiero/libros-contables/inventarios': 'ecf_libro_inventarios',
    '/dashboard/equipos/contable-financiero/libros-contables/caja': 'ecf_libro_caja',
    '/dashboard/equipos/contable-financiero/libros-contables/bancos': 'ecf_libro_bancos',
    '/dashboard/equipos/contable-financiero/libros-contables/compras': 'ecf_libro_compras',
    '/dashboard/equipos/contable-financiero/libros-contables/ventas': 'ecf_libro_ventas',
    '/dashboard/equipos/contable-financiero/libros-contables/ingresos': 'ecf_libro_ingresos',
    '/dashboard/equipos/contable-financiero/libros-contables/gastos': 'ecf_libro_gastos',
    '/dashboard/equipos/inversion-trading/agentes/gerente': 'eit_agente_gerente',
    '/dashboard/equipos/inversion-trading/agentes/auxiliar': 'eit_agente_auxiliar',
    '/dashboard/equipos/desarrollo-web/agentes/gerente': 'edw_agente_gerente',
    '/dashboard/notificaciones': 'notificaciones',
    '/dashboard/junta-directiva/agentes/mesa-redonda': 'jd_mesa_redonda',
    '/dashboard/junta-directiva/presidencia': 'jd_agente_presidente',
    '/dashboard/junta-directiva/agentes/presidencia': 'jd_agente_presidente',
    '/dashboard/junta-directiva/agentes/ceo': 'jd_mesa_redonda',
    '/dashboard/junta-directiva/agentes/tesorera': 'jd_agente_tesorera',
    '/dashboard/junta-directiva/agentes/secretaria': 'jd_agente_secretaria',
    '/dashboard/junta-directiva/agentes/asistente-virtual': 'jd_agente_asistente',
    '/dashboard/junta-directiva/agentes/gerente-contable': 'jd_agente_contable',
    '/dashboard/junta-directiva/agentes/gerente-inversion': 'jd_agente_inversion',
    '/dashboard/junta-directiva/agentes/gerente-desarrollo-web': 'jd_agente_desarrollo',
    '/dashboard/vida-publica/vida-politica': 'vida_politica',
    '/dashboard/vida-publica/vida-academica': 'vida_academica',
    '/dashboard/vida-publica/vida-laboral': 'vida_laboral',
    '/dashboard/proyectos': 'proyectos',
    '/dashboard/configuracion/base-datos': 'base_datos',
    // compat
    '/dashboard/tesoreria/equipo-tesoreria/finanzas/ingresos': 'jd_tesoreria_ingresos',
    '/dashboard/tesoreria/equipo-tesoreria/finanzas/gastos': 'jd_tesoreria_gastos',
  };
  if (map[normalized]) return map[normalized];
  return 'inicio';
}



export function DashboardPage() {
  const { session, loading: authLoading, logout, authFetch } = useAuth();
  const { refreshPublicData } = usePublicData();
  const location = useLocation();
  const navigate = useNavigate();
  const isTesoreriaUser = session.kind === 'tesoreria';
  const canReadNotifications = !isTesoreriaUser || session.permissions?.canRead === true;
  const treasuryEntry: NavGroup = { ...TREASURY_NAV, id: 'tesoreria' };
  const orderedAdminIds = ['inicio', 'junta_directiva', 'equipos_trabajo', 'vida_publica', 'proyectos', 'configuracion', 'notificaciones'];
  const navItems: NavEntry[] = isTesoreriaUser
    ? [...(treasuryEntry ? [treasuryEntry] : []), ...NAV_ITEMS.filter((entry) => entry.id === 'notificaciones' && canReadNotifications)]
    : orderedAdminIds.flatMap((id) => NAV_ITEMS.filter((entry) => entry.id === id));

  const [compactLayout, setCompactLayout] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
  );
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window === 'undefined' || !window.matchMedia('(max-width: 1023px)').matches
  );
  const sidebarToggleRef = useRef<HTMLButtonElement>(null);
  const mobileItems: NavEntry[] = navItems;
  const openMobileApps = () => setSidebarOpen(true);

  useEffect(() => {
    if (location.pathname.replace(/\/+$/, '') === '/dashboard/equipos/autonomia') {
      navigate('/dashboard', { replace: true });
      return;
    }
    const query = window.matchMedia('(max-width: 1023px)');
    const handleChange = (event: MediaQueryListEvent) => {
      setCompactLayout(event.matches);
      setSidebarOpen(!event.matches);
    };
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  const [activeModule, setActiveModule] = useState<AdminModule>(() => {
    const from = resolveModuleFromPath(location.pathname);
    if (from !== 'inicio') return from;
    return session.kind === 'tesoreria' ? 'jd_tesoreria_resumen' : 'inicio';
  });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    junta_directiva: true,
    jd_tesoreria: true,
    jd_tesoreria_reportes: false,
    jd_tesoreria_agentes: false,
    equipos_trabajo: true,
    equipo_contable_financiero: true,
    ecf_agentes: true,
    ecf_libros_contables: true,
    equipo_inversion_trading: false,
    eit_agentes: false,
    equipo_desarrollo_web: false,
    edw_agentes: false,
  });

  useEffect(() => {
    if (location.pathname.replace(/\/+$/, '') === '/dashboard/junta-directiva/agentes/ceo') {
      navigate('/dashboard/junta-directiva/agentes/mesa-redonda', { replace: true });
      return;
    }
    const fromPath = resolveModuleFromPath(location.pathname);
    if (fromPath !== 'inicio') {
      setActiveModule(fromPath);
    } else if (location.pathname.replace(/\/+$/, '') === '/dashboard') {
      setActiveModule('inicio');
    }
  }, [location.pathname, navigate]);

  const selectModule = useCallback((next: AdminModule) => {
    setActiveModule(next);
    if (compactLayout) setSidebarOpen(false);
    const pathByModule: Partial<Record<AdminModule, string>> = {
      ...Object.fromEntries(ADDITIONAL_WORK_TEAMS.map((team) => [team.module, `/dashboard/equipos/${team.slug}/agentes/gerente`])),
      ...Object.fromEntries(TEAM_SPECIALISTS.map((member) => [member.module, member.path])),
      jd_agente_presidente: '/dashboard/junta-directiva/presidencia',
      jd_mesa_redonda: '/dashboard/junta-directiva/agentes/mesa-redonda',
      jd_agente_tesorera: '/dashboard/junta-directiva/agentes/tesorera',
      jd_agente_secretaria: '/dashboard/junta-directiva/agentes/secretaria',
      jd_agente_asistente: '/dashboard/junta-directiva/agentes/asistente-virtual',
      jd_agente_contable: '/dashboard/junta-directiva/agentes/gerente-contable',
      jd_agente_inversion: '/dashboard/junta-directiva/agentes/gerente-inversion',
      jd_agente_desarrollo: '/dashboard/junta-directiva/agentes/gerente-desarrollo-web',
      vida_politica: '/dashboard/vida-publica/vida-politica',
      vida_academica: '/dashboard/vida-publica/vida-academica',
      vida_laboral: '/dashboard/vida-publica/vida-laboral',
      proyectos: '/dashboard/proyectos',
      base_datos: '/dashboard/configuracion/base-datos',
      jd_tesoreria_resumen: '/dashboard/junta-directiva/tesoreria/resumen',
      jd_tesoreria_presupuesto: '/dashboard/junta-directiva/tesoreria/presupuesto',
      jd_tesoreria_ingresos: '/dashboard/junta-directiva/tesoreria/ingresos',
      jd_tesoreria_gastos: '/dashboard/junta-directiva/tesoreria/gastos',
      jd_tesoreria_auditoria: '/dashboard/junta-directiva/tesoreria/auditoria',
      jd_tesoreria_reporte_balance: '/dashboard/junta-directiva/tesoreria/reportes/balance-general',
      jd_tesoreria_reporte_resultados: '/dashboard/junta-directiva/tesoreria/reportes/estado-resultados',
      jd_tesoreria_agente_tesorera: '/dashboard/junta-directiva/tesoreria/agentes/tesorera',
      jd_tesoreria_agente_auxiliar: '/dashboard/junta-directiva/tesoreria/agentes/auxiliar',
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
      notificaciones: '/dashboard/notificaciones',
    };
    const target = pathByModule[next];
    if (target) {
      if (location.pathname !== target) navigate(target, { replace: true });
    } else if (location.pathname !== '/dashboard') {
      navigate('/dashboard', { replace: true });
    }
  }, [compactLayout, location.pathname, navigate]);

  useEffect(() => {
    if (!isTesoreriaUser) return;
    if (activeModule === 'notificaciones' && canReadNotifications) return;
    if (!String(activeModule).startsWith('jd_tesoreria_')) {
      setActiveModule('jd_tesoreria_resumen');
      if (location.pathname !== '/dashboard/junta-directiva/tesoreria/resumen') {
        navigate('/dashboard/junta-directiva/tesoreria/resumen', { replace: true });
      }
    }
  }, [isTesoreriaUser, canReadNotifications, activeModule, location.pathname, navigate]);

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
    <div data-mobile-dashboard={compactLayout ? 'true' : undefined} data-mobile-apps-open={compactLayout && sidebarOpen ? 'true' : undefined}
      className={`min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-ink)] ${compactLayout ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom))]' : ''}`}>
      <div className="flex">
        <aside
          aria-label="Navegación del panel privado"
          className={`border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] ${
            compactLayout
              ? 'hidden'
              : `sticky top-0 h-dvh shrink-0 self-start overflow-y-auto ${sidebarOpen ? 'w-72' : 'w-20'}`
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
                  tabIndex={-1}
                  className="sr-only"
                  onChange={handleProfilePhotoSelected}
                />
              </div>
              {sidebarOpen && (
                <div className="min-w-0 flex-1">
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
                      {sidebarOpen && <span className="min-w-0 break-words">{entry.label}</span>}
                    </button>
                  );
                }

                const isOpen = !!openGroups[entry.id];
                const nested = entry.nestedGroups || [];
                const hasActiveChild = entry.children.some((child: NavChild) => child.id === activeModule) || nested.some((ng: NavGroup) => ng.children.some((c: NavChild) => c.id === activeModule) || (ng.nestedGroups || []).some((sg: NavGroup) => sg.children.some((c: NavChild) => c.id === activeModule)));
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
                          <span className="min-w-0 flex-1 break-words text-left">{entry.label}</span>
                          {isOpen ? <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" /> : <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        </>
                      )}
                    </button>

                    {sidebarOpen && isOpen && (
                      <div className="ml-4 pl-3 border-l border-[var(--border-hairline)] space-y-1">
{entry.nestedFirst ? (
                          <>
                        {nested.map((ng: NavGroup) => {
                          const ngOpen = !!openGroups[ng.id];
                          const ngActive = ng.children.some((c: NavChild) => c.id === activeModule) || (ng.nestedGroups || []).some((sg: NavGroup) => sg.children.some((c: NavChild) => c.id === activeModule));
                          const NgIcon = ng.icon;
                          const subNested = ng.nestedGroups || [];
                          const renderNgChildren = () => ng.children.map((child: NavChild) => {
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
                                <span className="min-w-0 break-words">{child.label}</span>
                              </button>
                            );
                          });
                          const renderNgNested = () => subNested.map((sg: NavGroup) => {
                            const sgOpen = !!openGroups[sg.id];
                            const sgActive = sg.children.some((c: NavChild) => c.id === activeModule);
                            const SgIcon = sg.icon;
                            return (
                              <div key={sg.id} className="space-y-1">
                                <button type="button" onClick={() => toggleGroup(sg.id)} aria-expanded={sgOpen}
                                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                    sgActive ? 'text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                  }`}>
                                  <SgIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                  <span className="min-w-0 flex-1 break-words">{sg.label}</span>
                                  {sgOpen ? <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                                </button>
                                {sgOpen && (
                                  <div className="ml-4 pl-3 border-l border-[var(--border-hairline)] space-y-1">
                                    {sg.children.map((child: NavChild) => {
                                      const isActive = activeModule === child.id;
                                      const ChildIcon = child.icon;
                                      return (
                                        <button key={child.id} type="button" onClick={() => selectModule(child.id)} aria-current={isActive ? 'page' : undefined}
                                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                            isActive ? 'bg-[var(--brand-green-soft)] text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                          }`}>
                                          <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                          <span className="min-w-0 break-words">{child.label}</span>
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
                                <span className="min-w-0 flex-1 break-words">{ng.label}</span>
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
                        {entry.children.map((child: NavChild) => {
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
                              <span className="min-w-0 break-words">{child.label}</span>
                            </button>
                          );
                        })}
                          </>
                        ) : (
                          <>
                        {entry.children.map((child: NavChild) => {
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
                              <span className="min-w-0 break-words">{child.label}</span>
                            </button>
                          );
                        })}
{/* nested groups rendered */}
                        {nested.map((ng: NavGroup) => {
                          const ngOpen = !!openGroups[ng.id];
                          const ngActive = ng.children.some((c: NavChild) => c.id === activeModule) || (ng.nestedGroups || []).some((sg: NavGroup) => sg.children.some((c: NavChild) => c.id === activeModule));
                          const NgIcon = ng.icon;
                          const subNested = ng.nestedGroups || [];
                          const renderNgChildren = () => ng.children.map((child: NavChild) => {
                            const isActive = activeModule === child.id;
                            const ChildIcon = child.icon;
                            return (
                              <button key={child.id} type="button" onClick={() => selectModule(child.id)} aria-current={isActive ? 'page' : undefined}
                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                  isActive ? 'bg-[var(--brand-green-soft)] text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                }`}>
                                <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                <span className="min-w-0 break-words">{child.label}</span>
                              </button>
                            );
                          });
                          const renderNgNested = () => subNested.map((sg: NavGroup) => {
                            const sgOpen = !!openGroups[sg.id];
                            const sgActive = sg.children.some((c: NavChild) => c.id === activeModule);
                            const SgIcon = sg.icon;
                            return (
                              <div key={sg.id} className="space-y-1">
                                <button type="button" onClick={() => toggleGroup(sg.id)} aria-expanded={sgOpen}
                                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                    sgActive ? 'text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                  }`}>
                                  <SgIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                  <span className="min-w-0 flex-1 break-words">{sg.label}</span>
                                  {sgOpen ? <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                                </button>
                                {sgOpen && (
                                  <div className="ml-4 pl-3 border-l border-[var(--border-hairline)] space-y-1">
                                    {sg.children.map((child: NavChild) => { const isActive = activeModule === child.id; const ChildIcon = child.icon; return (
                                      <button key={child.id} type="button" onClick={() => selectModule(child.id)} aria-current={isActive ? 'page' : undefined}
                                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                                          isActive ? 'bg-[var(--brand-green-soft)] text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-ink)]'
                                        }`}>
                                        <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[var(--brand-green)]" aria-hidden="true" />
                                        <span className="min-w-0 break-words">{child.label}</span>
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
                                <span className="min-w-0 flex-1 break-words">{ng.label}</span>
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
          <header className="min-h-16 px-3 sm:px-6 py-2 gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-2">
              {compactLayout && (
                <button
                  ref={sidebarToggleRef}
                  type="button"
                  onClick={openMobileApps}
                  aria-label="Abrir aplicaciones del panel"
                  aria-expanded={sidebarOpen}
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-ink)]"
                >
                  <Grid2X2 className="size-5" aria-hidden="true" />
                </button>
              )}
              <p className={`min-w-0 text-xs font-mono-tabular text-[var(--text-muted)] ${compactLayout ? 'truncate' : 'break-words'}`}>
                Panel privado / {findLabel(activeModule)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {canReadNotifications && <button
                type="button"
                onClick={() => selectModule('notificaciones')}
                className="inline-flex min-h-10 items-center gap-2 px-2.5 py-2 rounded-md border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Notificaciones"
                title="Notificaciones"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Notificaciones</span>
              </button>}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-[var(--text-ink)] hover:text-[var(--brand-green)] whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Cerrar sesión"
              >
                <LogOut className="size-4 sm:hidden" aria-hidden="true" />
                <span className="hidden sm:inline">Cerrar sesión</span>
              </button>
            </div>

          </header>

          <main className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
            {loadingData && (
              <div className="p-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-sm text-[var(--text-muted)]">
                Cargando información administrativa...
              </div>
            )}

            {dataError && (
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

                {!isTesoreriaUser && activeModule === 'jd_mesa_redonda' && <BoardRoundtable />}
                {!isTesoreriaUser && AI_ROLE_BY_MODULE[activeModule] && (
                  <AiRolePanel key={activeModule} module={activeModule} />
                )}

                {activeModule === 'ecf_libro_diario' && <AdminTesoreriaLibroDiarioTab />}
                {activeModule === 'ecf_libro_mayor' && <AdminTesoreriaLibroMayorTab />}
                {activeModule === 'ecf_libro_inventarios' && (
                  <AdminTreasuryBookTab tipo="inventarios" />
                )}
                {activeModule === 'ecf_libro_caja' && (
                  <AdminTreasuryBookTab tipo="caja" />
                )}
                {activeModule === 'ecf_libro_bancos' && (
                  <AdminTesoreriaInformeTab tipo="bancos" titulo="Libro de bancos" />
                )}
                {activeModule === 'ecf_libro_compras' && (
                  <AdminTesoreriaInformeTab tipo="compras" titulo="Libro de compras" />
                )}
                {activeModule === 'ecf_libro_ventas' && (
                  <AdminTesoreriaInformeTab tipo="ventas" titulo="Libro de ventas" />
                )}
                {activeModule === 'ecf_libro_ingresos' && (
                  <AdminTesoreriaInformeTab tipo="ingresos" titulo="Libro de ingresos" />
                )}
                {activeModule === 'ecf_libro_gastos' && (
                  <AdminTesoreriaInformeTab tipo="gastos" titulo="Libro de gastos" />
                )}

                {activeModule === 'vida_politica' && (
                  <AdminPoliticalCrudTab records={records} onRefreshAll={handleRefreshAll} />
                )}
                {activeModule === 'vida_academica' && <AdminAcademicCrudTab />}
                {activeModule === 'vida_laboral' && <AdminEmploymentCrudTab />}
                {activeModule === 'proyectos' && <AdminProjectsCrudTab />}
                {activeModule === 'notificaciones' && <AdminNotificationsTab />}
                {activeModule === 'base_datos' && <AdminDatabaseTab authFetch={authFetch} />}
              </>
            )}
          </main>
        </div>
      </div>
      <SiteFooter session={session} settings={settings} loading={loadingData} error={dataError} />
      {compactLayout && (
        <MobilePanelNavigation<AdminModule>
          items={mobileItems}
          active={activeModule}
          home={isTesoreriaUser ? 'jd_tesoreria_resumen' : 'inicio'}
          notifications={canReadNotifications ? 'notificaciones' : undefined}
          onSelect={selectModule}
          open={sidebarOpen}
          onOpenChange={setSidebarOpen}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}

