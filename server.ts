import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import type { Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { AuditorService } from './server/ai/auditor.service.js';
import { AiAgentsService } from './server/ai/agents.service.js';
import { AgentTasksService } from './server/ai/agent-tasks.service.js';
import { BoardDeliberationService } from './server/ai/board-deliberation.js';
import { BoardExecutionService } from './server/ai/board-execution.js';
import { boardResult } from './shared/board-deliberation.js';
import { LocalTeamStore } from './server/ai/local-team-store.js';
import { AutomationsService } from './server/ai/automations.service.js';
import { AuthService, type AuthenticatedRequest } from './server/auth/auth.service.js';
import { loadServerConfig } from './server/config/env.js';
import { getFacebookPreview, isAllowedFacebookPostUrl } from './server/facebook-preview.service.js';
import { SheetsRepositoryService } from './server/sheets/sheets.service.js';
import { ServiceCatalog } from './server/sheets/service-catalog.js';
import { buildTreasuryReport } from './server/treasury-reports.js';
import { buildTreasuryBook } from './server/treasury-books.js';
import { TREASURY_REPORT_TYPES, type TreasuryReportType } from './shared/treasury-reports.js';
import { validBudget, type TreasuryBudget, type TreasuryBudgetView } from './shared/treasury-budget.js';
import { isExcludedProjectPath, seoForPath, seoHtmlFile } from './src/lib/seo-config.js';
import type { AcademicRecord, AcademicRecordType, EmploymentRecord, EmploymentRecordType, EmploymentSector, ManagementScope, ProjectRecord, ProjectRecordType, RecordVisibility } from './shared/types';
import { politicalManagementPath } from './shared/records.js';
import { visibleManagementRecords, visiblePoliticalRecords, withoutEdilProjectRecords } from './shared/visible-content.js';
// (management parts now derived from political managements "partes" column)
import {
  validatePoliticalRecordInput,
  validateSiteSettingsInput,
} from './server/validation/records.js';

const PUBLIC_SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://camilovidal.vercel.app').replace(/\/+$/, '');

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const academicRecordTypes: AcademicRecordType[] = [
  'Primaria', 'Bachillerato', 'Pregrado', 'Posgrado', 'Curso', 'Seminario', 'Diplomado', 'Área de conocimiento', 'Otro',
];

function validateAcademicInput(raw: Record<string, unknown>): Omit<AcademicRecord, 'id'> | null {
  const clean = (value: unknown, max = 2000) => typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max)
    : '';
  const type = clean(raw.type, 80) as AcademicRecordType;
  const title = clean(raw.title, 180);
  const status = clean(raw.status, 100);
  const detail = clean(raw.detail, 2500);
  const supportUrl = clean(raw.support_url, 500);
  const sortOrder = Number(raw.sort_order);
  const rawVisibility = clean(raw.visibility, 20).toLowerCase();
  if (!academicRecordTypes.includes(type) || title.length < 2 || !status || detail.length < 5 ||
      !Number.isFinite(sortOrder) || sortOrder < 0 || sortOrder > 9999 ||
      !['publica', 'privada'].includes(rawVisibility)) return null;
  if (supportUrl) {
    try {
      const parsed = new URL(supportUrl);
      if (parsed.protocol !== 'https:' || !['drive.google.com', 'docs.google.com'].includes(parsed.hostname)) return null;
    } catch { return null; }
  }
  return {
    type, title, institution: clean(raw.institution, 180),
    chronology_start: clean(raw.chronology_start, 120), chronology_end: clean(raw.chronology_end, 120),
    status, detail, support_url: supportUrl, visibility: rawVisibility as RecordVisibility, sort_order: Math.round(sortOrder),
  };
}

const employmentRecordTypes: EmploymentRecordType[] = [
  'Empleado', 'Independiente', 'Contratista', 'Cargo público', 'Emprendimiento', 'Otro',
];
const employmentSectors: EmploymentSector[] = ['Público', 'Privado', 'Comunitario', 'Sin clasificar'];

function validateEmploymentInput(raw: Record<string, unknown>): Omit<EmploymentRecord, 'id'> | null {
  const clean = (value: unknown, max = 2000) => typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max)
    : '';
  const type = clean(raw.type, 80) as EmploymentRecordType;
  const sector = clean(raw.sector, 40) as EmploymentSector;
  const title = clean(raw.title, 180);
  const status = clean(raw.status, 100);
  const detail = clean(raw.detail, 2500);
  const sortOrder = Number(raw.sort_order);
  const rawVisibility = clean(raw.visibility, 20).toLowerCase();
  if (!employmentRecordTypes.includes(type) || !employmentSectors.includes(sector) || title.length < 2 || !status || detail.length < 5 ||
      !Number.isFinite(sortOrder) || sortOrder < 0 || sortOrder > 9999 ||
      !['publica', 'privada'].includes(rawVisibility)) return null;
  return {
    type, sector, title, organization: clean(raw.organization, 180),
    chronology_start: clean(raw.chronology_start, 120), chronology_end: clean(raw.chronology_end, 120),
    status, detail, visibility: rawVisibility as RecordVisibility, sort_order: Math.round(sortOrder),
  };
}

const projectRecordTypes: ProjectRecordType[] = [
  'Junta de Acción Comunal', 'Nexus Web Studio', 'Campaña política como edil', 'Otro',
];

function validateProjectInput(raw: Record<string, unknown>): Omit<ProjectRecord, 'id'> | null {
  const clean = (value: unknown, max = 2000) => typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max)
    : '';
  const type = clean(raw.type, 80) as ProjectRecordType;
  const title = clean(raw.title, 180);
  const status = clean(raw.status, 100);
  const detail = clean(raw.detail, 2500);
  const sortOrder = Number(raw.sort_order);
  const rawVisibility = clean(raw.visibility, 20).toLowerCase();
  if (!projectRecordTypes.includes(type) || title.length < 2 || !status || detail.length < 5 ||
      !Number.isFinite(sortOrder) || sortOrder < 0 || sortOrder > 9999 ||
      !['publica', 'privada'].includes(rawVisibility)) return null;
  return {
    type, title, organization: clean(raw.organization, 180),
    chronology_start: clean(raw.chronology_start, 120), chronology_end: clean(raw.chronology_end, 120),
    status, detail, visibility: rawVisibility as RecordVisibility, sort_order: Math.round(sortOrder),
  };
}

export async function createApp(options: { includeFrontend?: boolean } = {}) {
  const includeFrontend = options.includeFrontend ?? true;
  const config = loadServerConfig();
  const sheetsService = new SheetsRepositoryService(config);
  const authService = new AuthService(config, sheetsService);
  async function flushAuthChanges(res: Response): Promise<boolean> {
    try {
      await authService.flushPersistence();
      return true;
    } catch {
      res.status(503).json({ error: 'No se pudo guardar la configuración de seguridad. Revisa Google Sheets y reinicia el servidor.' });
      return false;
    }
  }
  const serviceCatalog = new ServiceCatalog(
    sheetsService.isSheetsConfigured() ? config.googleSheets.spreadsheetId : null,
    () => sheetsService.getServiceAccountAccessToken(),
  );
  const auditorService = new AuditorService(config, sheetsService);
  const aiAgentsService = new AiAgentsService(config, sheetsService);
  const boardStore = sheetsService.isSheetsConfigured() || process.env.VERCEL
    ? sheetsService : new LocalTeamStore(config.dataDir);
  const agentTasks = new AgentTasksService(boardStore,
    async (id) => (await aiAgentsService.listAgents()).some((agent) => agent.id === id),
    (id, instruction) => aiAgentsService.runAgent(id, instruction, { includeSource: false }));
  if (!process.env.VERCEL) {
    const timer = setInterval(() => { void agentTasks.tick().catch((error) => console.error('Error en tareas de agentes:', error)); }, 60_000);
    timer.unref();
  }
  const boardService = new BoardDeliberationService(boardStore, (id, task) => aiAgentsService.runAgent(id, task, { includeSource: false }),
    () => aiAgentsService.listAgents());
  const boardExecution = new BoardExecutionService(boardStore, boardService, sheetsService);
  const automationsService = new AutomationsService(config, sheetsService, auditorService, sheetsService);

  const envAdmin = authService.getEnvAdminForSheetSync();
  if (envAdmin && sheetsService.isSheetsConfigured()) {
    const rawPhotoUrl = sheetsService.getSettings().authorizedPhotoUrl || '/profile-photo.png';
    let resolvedPhotoUrl = rawPhotoUrl;
    try {
      resolvedPhotoUrl = new URL(rawPhotoUrl, config.appUrl).toString();
    } catch {
      resolvedPhotoUrl = rawPhotoUrl;
    }
    void sheetsService
      .syncAdminUserToUsersSheet(envAdmin.username, envAdmin.passwordHash, resolvedPhotoUrl)
      .catch(() => {
        // Non-fatal on startup; sheet status reports connectivity errors if any
      });
  }

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '7mb' }));
  app.get('/api/internal/agent-tasks/tick', async (req, res) => {
    const secret = process.env.CRON_SECRET?.trim();
    const supplied = req.get('authorization') || '';
    const expected = secret ? 'Bearer ' + secret : '';
    const a = Buffer.from(supplied);
    const b = Buffer.from(expected);
    if (!secret || secret.length < 16 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'No autorizado.' }); return;
    }
    res.setHeader('Cache-Control', 'no-store');
    try { res.json({ processed: await agentTasks.tick() }); }
    catch { res.status(503).json({ error: 'No se pudieron procesar las tareas.' }); }
  });

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Origin check on mutating API calls
  app.use('/api', authService.requireSameOriginOnWrite);

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'camilo-vidal-web' });
  });

  // Public data endpoints (ONLY visibility === 'publica')
  app.get('/api/public/content', async (_req, res) => {
    try {
      const [records, settings] = await Promise.all([
        sheetsService.getPublicRecords(),
        sheetsService.getPublicSettings(),
      ]);
      res.json({ records, settings });
    } catch {
      res.status(500).json({ error: 'No fue posible cargar la información pública.' });
    }
  });

  app.get('/api/public/services', async (_req, res) => {
    try {
      res.json({ records: await serviceCatalog.list(true) });
    } catch {
      res.status(503).json({ error: 'No fue posible consultar el catálogo de servicios.' });
    }
  });

  app.get('/api/public/academic-records', async (_req, res) => {
    try {
      res.json({ records: await sheetsService.getAcademicRecords(true) });
    } catch {
      res.status(503).json({ error: 'No fue posible cargar la vida académica desde Google Sheets.' });
    }
  });

  app.get('/api/public/employment-records', async (_req, res) => {
    try {
      res.json({ records: await sheetsService.getEmploymentRecords(true) });
    } catch {
      res.status(503).json({ error: 'No fue posible cargar la vida laboral desde Google Sheets.' });
    }
  });

  app.get('/api/public/project-records', async (_req, res) => {
    try {
      res.json({ records: await sheetsService.getProjectRecords(true) });
    } catch {
      res.status(503).json({ error: 'No fue posible cargar los proyectos desde Google Sheets.' });
    }
  });

  app.get('/api/public/community-managements', async (_req, res) => {
    try {
      res.json({ records: await sheetsService.getCommunityManagementRecords(true) });
    } catch (error) {
      res.status(503).json({
        error: error instanceof Error ? error.message : 'No fue posible cargar las gestiones desde Google Sheets.',
      });
    }
  });

  app.get('/api/public/political-managements', async (req, res) => {
    const { scope } = req.query;
    const selection = scope === 'political' || scope === 'communal' ? scope : 'all';
    try {
      const records = await sheetsService.getPoliticalManagementRecords(true, selection);
      res.json({ records: visibleManagementRecords(records) });
    } catch (error) {
      res.status(503).json({
        error: error instanceof Error ? error.message : 'No fue posible cargar las gestiones de vida política desde Google Sheets.',
      });
    }
  });

  // Sitemap de las fichas de gestión. Se genera en vivo desde Google Sheets
  // para que incluya las gestiones nuevas sin necesidad de un despliegue.
  app.get('/sitemap-gestiones.xml', async (_req, res) => {
    try {
      const records = visibleManagementRecords(await sheetsService.getPoliticalManagementRecords(true));
      const paths = records.map(politicalManagementPath);
      const urls = Array.from(new Set(paths))
        .map((pathname) => [
          '  <url>',
          `    <loc>${escapeXml(`${PUBLIC_SITE_URL}${pathname}`)}</loc>`,
          '  </url>',
        ].join('\n'))
        .join('\n');
      res
        .set('Content-Type', 'application/xml; charset=utf-8')
        .set('Cache-Control', 'public, max-age=3600, s-maxage=86400')
        .send([
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<!-- Generado desde las pestañas de gestiones comunales y políticas. -->',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          urls,
          '</urlset>',
          '',
        ].join('\n'));
    } catch {
      res.status(503).type('text/plain').send('No fue posible generar el sitemap de gestiones.');
    }
  });

  app.get('/api/public/management-parts', async (req, res) => {
    const managementId = typeof req.query.management_id === 'string' ? req.query.management_id.trim() : '';
    const scope: ManagementScope = req.query.scope === 'political' ? 'political' : 'communal';
    try {
      const managements = visibleManagementRecords(await sheetsService.getPoliticalManagementRecords(true, scope));
      const parsePart = (value?: string) => {
        const raw = String(value || '').trim();
        const m = raw.match(/^(\d+)\s*-\s*(\d+)$/);
        return m ? { group: m[1], part: Number(m[2]), raw } : null;
      };
      const target = managements.find((item) => item.id === managementId);
      const targetPart = parsePart(target?.partes);
      const group = targetPart?.group || null;
      const targetCategory = (target?.category || '').trim().toLowerCase();
      const records = (group
        ? managements.filter((item) => parsePart(item.partes)?.group === group)
        : managementId && targetCategory && scope === 'communal'
          ? managements.filter((item) => (item.category || '').trim().toLowerCase() === targetCategory)
          : managementId
            ? []
            : managements)
        .sort((a, b) => {
          const pa = parsePart(a.partes)?.part;
          const pb = parsePart(b.partes)?.part;
          if (pa != null && pb != null) return pa - pb;
          return a.sort_order - b.sort_order;
        })
        .map((item, idx) => {
          const p = parsePart(item.partes);
          return {
            id: item.id,
            management_id: group || targetCategory || item.id,
            title: item.title,
            detail: item.detail,
            documentation_urls: item.source_url ? [item.source_url] : [],
            visibility: item.visibility,
            sort_order: p?.part || idx + 1,
          };
        });
      res.json({ records });
    } catch (error) {
      res.status(503).json({
        error: error instanceof Error ? error.message : 'No fue posible cargar las partes de las gestiones desde Google Sheets.',
      });
    }
  });

  app.get('/api/public/facebook-preview', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!isAllowedFacebookPostUrl(rawUrl)) {
      res.status(400).json({ error: 'La URL no corresponde a una publicación pública de Facebook.' });
      return;
    }
    try {
      const preview = await getFacebookPreview(rawUrl);
      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json(preview);
    } catch (error) {
      res.status(503).json({
        error: error instanceof Error ? error.message : 'No fue posible cargar la publicación de Facebook.',
      });
    }
  });

  app.get('/api/public/drive-image/:id', async (req, res) => {
    const fileId = String(req.params.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{10,200}$/.test(fileId)) {
      res.status(400).json({ error: 'Identificador de imagen inválido.' });
      return;
    }
    try {
      const image = await sheetsService.readDriveImage(fileId);
      res.setHeader('Content-Type', image.mimeType);
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
      res.send(image.buffer);
    } catch (error) {
      res.status(404).json({ error: error instanceof Error ? error.message : 'No se pudo cargar la imagen.' });
    }
  });

  // Auth endpoints
  app.get('/api/auth/session', (req, res) => {
    res.json(authService.getSessionState(req));
  });

  app.post('/api/auth/recovery/request', async (req, res) => {
    const result = authService.createLocalPasswordRecovery(req.socket.remoteAddress);
    if (!result.ok || !result.code || !result.username) {
      res.status(403).json({ error: result.error || 'No se pudo iniciar la recuperación.' });
      return;
    }
    if (!await flushAuthChanges(res)) return;
    res.status(201).json({ code: result.code, username: result.username, expiresInSeconds: 600 });
  });

  app.post('/api/auth/recovery/reset', async (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const result = authService.resetLocalPassword(req.socket.remoteAddress, code, newPassword);
    if (!await flushAuthChanges(res)) return;
    if (!result.ok || !result.username) {
      res.status(400).json({ error: result.error || 'No se pudo restablecer la contraseña.' });
      return;
    }
    res.json({ ok: true, username: result.username });
  });

  app.post('/api/auth/setup', async (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = authService.setupInitialAdmin(username, password);
    if (!result.ok || !result.username) {
      res.status(400).json({ error: result.error || 'No se pudo configurar el acceso inicial.' });
      return;
    }
    if (!await flushAuthChanges(res)) return;
    const sessionToken = authService.issueSessionCookie(req, res, result.username);
    res.status(201).json({
      authenticated: true,
      username: result.username,
      needsInitialSetup: false,
      envConfigured: false,
      sessionToken,
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = await authService.verifyCredentialsWithSheet(
      username,
      password,
      sheetsService.verifyUserInUsersSheet.bind(sheetsService)
    );
    if (!result.ok || !result.username) {
      res.status(401).json({ error: result.error || 'Credenciales inválidas.' });
      return;
    }
    const sessionToken = authService.issueSessionCookie(req, res, result.username);
    res.json({
      authenticated: true,
      username: result.username,
      needsInitialSetup: false,
      envConfigured: authService.isEnvConfigured(),
      sessionToken,
    });
  });

  app.get('/api/auth/tesoreria-members', (_req, res) => {
    try {
      const users = authService.listTesoreriaUsers();
      const enabledSet = new Set(users.filter((u) => u.enabled && u.hasPassword).map((u) => u.role));
      res.json({
        team: 'Tesorería',
        members: [{ role: 'tesorero', title: 'Tesorero', enabled: enabledSet.has('tesorero') }],
      });
    } catch {
      res.status(500).json({ error: 'No se pudo cargar la configuración de tesorería.' });
    }
  });

  app.post('/api/auth/login-tesoreria', (req, res) => {
    const role = typeof req.body?.role === 'string' ? req.body.role : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = authService.verifyTesoreriaMember(role, password);
    if (!result.ok || !result.role) {
      res.status(401).json({ error: result.error || 'Credenciales inválidas.' });
      return;
    }
    const sessionToken = authService.issueSessionCookie(req, res, result.role, {
      kind: 'tesoreria',
      role: result.role,
      name: result.displayName || result.role,
    });
    const state = authService.getSessionState(req);
    res.json({
      ...state,
      authenticated: true,
      username: result.role,
      kind: 'tesoreria',
      role: result.role,
      displayName: result.displayName || result.role,
      permissions: authService.getTesoreriaPermissions(result.role),
      sessionToken,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    authService.clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Protected Admin API routes
  const adminRouter = express.Router();
  adminRouter.use(authService.requireAuth);
  adminRouter.use((req: any, res, next) => {
    const auth = req.auth;
    if (auth?.kind === 'tesoreria') {
      const path = String(req.path || '');
      if (!path.startsWith('/tesoreria')) {
        res.status(403).json({ error: 'No autorizado para este módulo.' });
        return;
      }
      const role = String(auth.role || '');
      const perms = authService.getTesoreriaPermissions(role);
      const method = req.method.toUpperCase();
      const needs = method === 'GET' ? 'canRead' : method === 'POST' ? 'canCreate' : (method === 'PUT' || method === 'PATCH') ? 'canUpdate' : method === 'DELETE' ? 'canDelete' : null;
      // Allow permissions endpoint read for self? manager config is PUT; block updates by members.
      if (path === '/tesoreria/permissions' && method !== 'GET') {
        res.status(403).json({ error: 'Solo el administrador/gerente puede configurar permisos.' });
        return;
      }
      if (path === '/tesoreria/users') {
        res.status(403).json({ error: 'Solo el administrador puede gestionar accesos.' });
        return;
      }
      if (needs && !perms[needs]) {
        res.status(403).json({ error: 'No tienes permiso para esta acción.' });
        return;
      }
    }
    next();
  });

  adminRouter.get('/records', async (req, res) => {
    const forceSync = req.query.sync === '1';
    try {
      const records = await sheetsService.getAllRecords(forceSync);
      const sheetsStatus = sheetsService.getSheetsStatus();
      const settings = await sheetsService.getPublicSettings();
      res.json({ records: visiblePoliticalRecords(records), sheetsStatus, settings });
    } catch {
      res.status(500).json({ error: 'No fue posible consultar los registros administrativos.' });
    }
  });

  adminRouter.get('/academic-records', async (_req, res) => {
    try {
      res.json({ records: await sheetsService.getAcademicRecords(false) });
    } catch (error) {
      res.status(503).json({ error: error instanceof Error ? error.message : 'No fue posible consultar los registros académicos.' });
    }
  });

  adminRouter.post('/academic-records', async (req, res) => {
    const input = validateAcademicInput(req.body || {});
    if (!input) { res.status(400).json({ error: 'Revisa los campos del registro académico.' }); return; }
    try { res.status(201).json({ record: await sheetsService.createAcademicRecord(input) }); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo crear el registro académico.' }); }
  });

  adminRouter.put('/academic-records/:id', async (req, res) => {
    const input = validateAcademicInput(req.body || {});
    if (!input) { res.status(400).json({ error: 'Revisa los campos del registro académico.' }); return; }
    try {
      const record = await sheetsService.updateAcademicRecord(req.params.id, input);
      if (!record) { res.status(404).json({ error: 'Registro académico no encontrado.' }); return; }
      res.json({ record });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo actualizar el registro académico.' }); }
  });

  adminRouter.delete('/academic-records/:id', async (req, res) => {
    try {
      const deleted = await sheetsService.deleteAcademicRecord(req.params.id);
      if (!deleted) { res.status(404).json({ error: 'Registro académico no encontrado.' }); return; }
      res.json({ ok: true });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo eliminar el registro académico.' }); }
  });

  adminRouter.get('/employment-records', async (_req, res) => {
    try {
      res.json({ records: await sheetsService.getEmploymentRecords(false) });
    } catch (error) {
      res.status(503).json({ error: error instanceof Error ? error.message : 'No fue posible consultar los registros laborales.' });
    }
  });

  adminRouter.post('/employment-records', async (req, res) => {
    const input = validateEmploymentInput(req.body || {});
    if (!input) { res.status(400).json({ error: 'Revisa los campos del registro laboral.' }); return; }
    try { res.status(201).json({ record: await sheetsService.createEmploymentRecord(input) }); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo crear el registro laboral.' }); }
  });

  adminRouter.put('/employment-records/:id', async (req, res) => {
    const input = validateEmploymentInput(req.body || {});
    if (!input) { res.status(400).json({ error: 'Revisa los campos del registro laboral.' }); return; }
    try {
      const record = await sheetsService.updateEmploymentRecord(req.params.id, input);
      if (!record) { res.status(404).json({ error: 'Registro laboral no encontrado.' }); return; }
      res.json({ record });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo actualizar el registro laboral.' }); }
  });

  adminRouter.delete('/employment-records/:id', async (req, res) => {
    try {
      const deleted = await sheetsService.deleteEmploymentRecord(req.params.id);
      if (!deleted) { res.status(404).json({ error: 'Registro laboral no encontrado.' }); return; }
      res.json({ ok: true });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo eliminar el registro laboral.' }); }
  });

  adminRouter.get('/project-records', async (_req, res) => {
    try {
      res.json({ records: withoutEdilProjectRecords(await sheetsService.getProjectRecords(false)) });
    } catch (error) {
      res.status(503).json({ error: error instanceof Error ? error.message : 'No fue posible consultar los proyectos.' });
    }
  });

  adminRouter.post('/project-records', async (req, res) => {
    const input = validateProjectInput(req.body || {});
    if (!input) { res.status(400).json({ error: 'Revisa los campos del proyecto.' }); return; }
    try { res.status(201).json({ record: await sheetsService.createProjectRecord(input) }); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo crear el proyecto.' }); }
  });

  adminRouter.put('/project-records/:id', async (req, res) => {
    const input = validateProjectInput(req.body || {});
    if (!input) { res.status(400).json({ error: 'Revisa los campos del proyecto.' }); return; }
    try {
      const record = await sheetsService.updateProjectRecord(req.params.id, input);
      if (!record) { res.status(404).json({ error: 'Proyecto no encontrado.' }); return; }
      res.json({ record });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo actualizar el proyecto.' }); }
  });

  adminRouter.delete('/project-records/:id', async (req, res) => {
    try {
      const deleted = await sheetsService.deleteProjectRecord(req.params.id);
      if (!deleted) { res.status(404).json({ error: 'Proyecto no encontrado.' }); return; }
      res.json({ ok: true });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo eliminar el proyecto.' }); }
  });

  adminRouter.get('/sheets/tabs', async (_req, res) => {
    try {
      const tabs = await sheetsService.listSpreadsheetTabs();
      res.json({ tabs });
    } catch (error) {
      res.status(503).json({ error: error instanceof Error ? error.message : 'No fue posible consultar las hojas.' });
    }
  });

  adminRouter.get('/sheets/tab', async (req, res) => {
    const title = typeof req.query.name === 'string' ? req.query.name : '';
    if (!title || title.length > 100) {
      res.status(400).json({ error: 'Selecciona una pestaña válida de Google Sheets.' });
      return;
    }
    try {
      const table = await sheetsService.readSpreadsheetTab(title);
      res.json({ title, ...table });
    } catch (error) {
      res.status(503).json({ error: error instanceof Error ? error.message : 'No fue posible leer la pestaña.' });
    }
  });

  adminRouter.post('/profile-photo', async (req: AuthenticatedRequest, res) => {
    const rawDataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/i.exec(rawDataUrl);
    if (!match) {
      res.status(400).json({ error: 'Selecciona una imagen JPG, PNG o WebP válida.' });
      return;
    }

    const mimeType = match[1].toLowerCase();
    const image = Buffer.from(match[2], 'base64');
    if (!image.length || image.length > 5 * 1024 * 1024) {
      res.status(413).json({ error: 'La foto debe pesar como máximo 5 MB.' });
      return;
    }

    const isJpeg = mimeType === 'image/jpeg' && image.length >= 3 && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
    const isPng = mimeType === 'image/png' && image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isWebp = mimeType === 'image/webp' && image.length >= 12 && image.toString('ascii', 0, 4) === 'RIFF' && image.toString('ascii', 8, 12) === 'WEBP';
    if (!isJpeg && !isPng && !isWebp) {
      res.status(400).json({ error: 'El contenido del archivo no coincide con una imagen JPG, PNG o WebP.' });
      return;
    }

    const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/png' ? 'png' : 'webp';
    const filename = `profile-${crypto.randomUUID()}.${extension}`;
    const currentSettings = sheetsService.getSettings();

    try {
      const uploaded = await sheetsService.uploadImageToDrive(filename, mimeType, image.toString('base64'));
      const photoUrl = uploaded.url;
      const { settings: savedSettings } = await sheetsService.updateSettings({
        ...currentSettings,
        authorizedPhotoUrl: photoUrl,
      });
      const sheetsWarning = await sheetsService.updateProfilePhotoUrlInInformationSheet(photoUrl);
      if (req.adminUser) {
        await sheetsService.updateUserProfileUrlInUsersSheet(req.adminUser, photoUrl).catch(() => undefined);
      }

      res.status(201).json({ settings: savedSettings, sheetsWarning });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo guardar la fotografía de perfil.' });
    }
  });

  adminRouter.post('/records', async (req, res) => {
    const validation = validatePoliticalRecordInput(req.body || {});
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: 'Validación fallida.', fields: validation.errors });
      return;
    }
    try {
      const created = await sheetsService.createRecord(validation.data);
      res.status(201).json(created);
    } catch {
      res.status(500).json({ error: 'No se pudo crear el registro.' });
    }
  });

  adminRouter.put('/records/:id', async (req, res) => {
    const validation = validatePoliticalRecordInput(req.body || {});
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: 'Validación fallida.', fields: validation.errors });
      return;
    }
    try {
      const updated = await sheetsService.updateRecord(req.params.id, validation.data);
      if (!updated.record) {
        res.status(404).json({ error: 'Registro no encontrado.' });
        return;
      }
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'No se pudo actualizar el registro.' });
    }
  });

  adminRouter.delete('/records/:id', async (req, res) => {
    try {
      const result = await sheetsService.deleteRecord(req.params.id);
      if (!result.deleted) {
        res.status(404).json({ error: 'Registro no encontrado.' });
        return;
      }
      res.json(result);
    } catch {
      res.status(500).json({ error: 'No se pudo eliminar el registro.' });
    }
  });

  adminRouter.put('/settings', async (req, res) => {
    const validation = validateSiteSettingsInput(req.body || {});
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: 'Configuración inválida.', fields: validation.errors });
      return;
    }
    const { settings: saved, sheetsWarning } = await sheetsService.updateSettings(validation.data);
    res.json({ settings: saved, sheetsWarning });
  });

  // AI Auditor routes
  adminRouter.get('/ai/manifest', (_req, res) => {
    res.json({
      manifest: auditorService.getManifestPreview(),
      reports: auditorService.listReports(),
    });
  });

  adminRouter.post('/ai/audit', async (_req, res) => {
    const result = await auditorService.runReadOnlyAudit();
    if (!result.ok) {
      res.status(502).json({ error: result.error });
      return;
    }
    res.status(201).json({ report: result.report });
  });

  adminRouter.get('/ai/board/members', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { res.json(await boardService.membership()); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudieron cargar los integrantes.' }); }
  });

  adminRouter.put('/ai/board/members', async (req, res) => {
    try { res.json(await boardService.setMembership(req.body?.extraIds)); }
    catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo guardar la junta.' }); }
  });

  adminRouter.get('/ai/board/sessions', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { res.json({ sessions: await boardService.list() }); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudieron cargar las reuniones.' }); }
  });

  adminRouter.get('/ai/board/execution', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { res.json(await boardExecution.status()); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo consultar el seguimiento.' }); }
  });

  adminRouter.get('/ai/board/governance', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { res.json(await boardExecution.governance.get()); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo consultar la autonomía.' }); }
  });

  adminRouter.get('/ai/board/governance/work-orders/:agentId', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { res.json({ orders: (await boardExecution.governance.workOrders()).filter((order) => order.assignee === req.params.agentId) }); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudieron consultar las tareas.' }); }
  });

  adminRouter.post('/ai/board/governance/decisions', async (req, res) => {
    try { res.status(201).json({ decision: await boardExecution.governance.register(req.body || {}) }); }
    catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo registrar la decisión.' }); }
  });

  adminRouter.post('/ai/board/execution', async (_req, res) => {
    try { res.json(await boardExecution.execute()); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudieron ejecutar los acuerdos.' }); }
  });

  adminRouter.get('/ai/board/minutes/:id/pdf', async (req, res) => {
    try {
      const pdf = await boardExecution.pdf(req.params.id);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="acta-junta.pdf"');
      res.send(pdf);
    } catch (error) { res.status(404).json({ error: error instanceof Error ? error.message : 'No se encontró el acta.' }); }
  });

  adminRouter.post('/ai/board/sessions', async (req, res) => {
    try {
      if (req.body?.consent !== true) { res.status(400).json({ error: 'Autoriza el envío a OpenAI y el guardado de la reunión.' }); return; }
      res.status(201).json({ session: await boardService.create(String(req.body?.proposal || '')) });
    } catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo crear la reunión.' }); }
  });

  adminRouter.get('/ai/board/sessions/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { res.json({ session: await boardService.get(req.params.id) }); }
    catch (error) { res.status(404).json({ error: error instanceof Error ? error.message : 'No se encontró la reunión.' }); }
  });

  adminRouter.post('/ai/board/sessions/:id/next', async (req, res) => {
    try {
      if (req.body?.consent !== true || !Number.isInteger(req.body?.round) || !Number.isInteger(req.body?.index)) {
        res.status(400).json({ error: 'Autoriza la deliberación e indica la intervención.' }); return;
      }
      const session = await boardService.next(req.params.id, req.body.round, req.body.index);
      if (boardResult(session).complete) {
        try { await boardExecution.execute(); } catch { /* El voto queda guardado; el seguimiento permite reintentar. */ }
      }
      res.json({ session });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo completar la intervención.' }); }
  });

  adminRouter.post('/ai/board/sessions/:id/round', async (req, res) => {
    try {
      if (req.body?.consent !== true) { res.status(400).json({ error: 'Autoriza el envío a OpenAI y el guardado de la ronda.' }); return; }
      res.json({ session: await boardService.addRound(req.params.id, String(req.body?.prompt || '')) });
    } catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo abrir la ronda.' }); }
  });

  adminRouter.get('/ai/agents', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      res.json({ agents: await aiAgentsService.listAgents(), openAiAvailable: aiAgentsService.isProviderConfigured(), provider: 'OpenAI', model: aiAgentsService.getModel() });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudieron cargar los agentes.' }); }
  });

  adminRouter.post('/ai/agents', async (req, res) => {
    try {
      const agent = await aiAgentsService.saveAgent({ name: String(req.body?.name || ''), description: String(req.body?.description || ''), instructions: String(req.body?.instructions || ''), trainingMaterial: String(req.body?.trainingMaterial || '') });
      if (!agent) { res.status(400).json({ error: 'Revisa el nombre, la descripción y las instrucciones del agente.' }); return; }
      res.status(201).json({ agent });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo guardar el agente.' }); }
  });

  adminRouter.put('/ai/agents/:id', async (req, res) => {
    try {
      const agent = await aiAgentsService.saveAgent({ name: String(req.body?.name || ''), description: String(req.body?.description || ''), instructions: String(req.body?.instructions || ''), trainingMaterial: String(req.body?.trainingMaterial || '') }, req.params.id);
      if (!agent) { res.status(400).json({ error: 'No se encontró el agente o faltan datos requeridos.' }); return; }
      res.json({ agent });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo guardar el agente.' }); }
  });

  adminRouter.delete('/ai/agents/:id', async (req, res) => {
    try {
      if (!await aiAgentsService.deleteAgent(req.params.id)) { res.status(400).json({ error: 'El agente no existe o pertenece al equipo fijo.' }); return; }
      res.json({ ok: true });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo eliminar el agente.' }); }
  });

  adminRouter.post('/ai/agents/:id/run', async (req, res) => {
    try {
      const result = await aiAgentsService.runAgent(req.params.id, String(req.body?.task || ''));
      res.json(result);
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo ejecutar el agente.' }); }
  });

  adminRouter.get('/ai/agents/:id/tasks', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { res.json({ tasks: await agentTasks.list(req.params.id) }); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudieron cargar las tareas.' }); }
  });
  adminRouter.post('/ai/agents/:id/tasks', async (req, res) => {
    if (!config.openAiApiKey) { res.status(503).json({ error: 'OpenAI no está configurado.' }); return; }
    try { res.status(201).json({ task: await agentTasks.create(req.params.id, req.body || {}) }); }
    catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo guardar la tarea.' }); }
  });
  adminRouter.post('/ai/agents/:id/tasks/:taskId/:action', async (req, res) => {
    const action = req.params.action;
    if (action !== 'pausar' && action !== 'reanudar' && action !== 'archivar') {
      res.status(400).json({ error: 'Acción inválida.' }); return;
    }
    try { res.json({ task: await agentTasks.change(req.params.id, req.params.taskId, action) }); }
    catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo actualizar la tarea.' }); }
  });

  adminRouter.post('/ai/agents/:id/apply', async (req, res) => {
    try {
      const proposalId = typeof req.body?.proposalId === 'string' ? req.body.proposalId : '';
      if (!proposalId) { res.status(400).json({ error: 'Selecciona una propuesta de código válida.' }); return; }
      const result = await aiAgentsService.applyCodeProposal(req.params.id, proposalId);
      if (!result.ok) { res.status(400).json({ error: result.error || 'No se pudo aplicar la propuesta.' }); return; }
      res.json({ ok: true, files: result.files || [] });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'No se pudo aplicar la propuesta.' }); }
  });

  // Tesorería
  adminRouter.get('/tesoreria/members', (_req, res) => {
    res.json({
      team: 'Tesorería',
      leaderRole: 'tesorero',
      leaderTitle: 'Tesorero',
      rules: [],
      members: [{ role: 'tesorero', title: 'Tesorero', responsibilities: [] }],
    });
  });

  // Permisos de tesorería persistidos en Google Sheets (sin archivos locales).

  adminRouter.get('/tesoreria/users', (_req, res) => {
    res.json({ members: authService.listTesoreriaUsers() });
  });

  adminRouter.put('/tesoreria/users', async (req, res) => {
    const body = (req.body || {}) as { role?: string; displayName?: string; password?: string; enabled?: boolean };
    const result = authService.upsertTesoreriaUser({
      role: String(body.role || ''),
      displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
      password: typeof body.password === 'string' ? body.password : undefined,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'No se pudo guardar el acceso.' });
      return;
    }
    if (!await flushAuthChanges(res)) return;
    res.json({ ok: true, members: authService.listTesoreriaUsers() });
  });

  adminRouter.get('/tesoreria/permissions', (_req, res) => {
    res.json({ members: authService.getTesoreriaPermissionsMap() });
  });

  adminRouter.put('/tesoreria/permissions', async (req, res) => {
    const body = (req.body || {}) as { members?: Record<string, Partial<{ canCreate: boolean; canRead: boolean; canUpdate: boolean; canDelete: boolean }>> };
    const input = body.members && typeof body.members === 'object' ? body.members : {};
    const clean: Record<string, { canCreate: boolean; canRead: boolean; canUpdate: boolean; canDelete: boolean }> = {};
    for (const [role, perms] of Object.entries(input)) {
      const key = String(role || '').trim().slice(0, 80);
      if (!key) continue;
      clean[key] = {
        canCreate: perms?.canCreate === true,
        canRead: perms?.canRead === true,
        canUpdate: perms?.canUpdate === true,
        canDelete: perms?.canDelete === true,
      };
    }
    authService.setTesoreriaPermissions(clean);
    if (!await flushAuthChanges(res)) return;
    res.json({ members: authService.getTesoreriaPermissionsMap() });
  });

  adminRouter.get('/tesoreria/ingresos', async (_req, res) => {
    try {
      const records = await sheetsService.getTreasuryIngresos();
      res.json({ records });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudieron cargar los ingresos.' });
    }
  });

  adminRouter.post('/tesoreria/ingresos', async (req, res) => {
    const clean = (value: unknown, max = 500) => typeof value === 'string'
      ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max)
      : '';
    const body = (req.body || {}) as Record<string, unknown>;
    const fecha = clean(body.fecha_ingreso, 40);
    const descripcion = clean(body.descripcion, 1000);
    const monto = clean(body.monto, 60);
    if (!fecha) { res.status(400).json({ error: 'La fecha de ingreso es obligatoria.' }); return; }
    if (!descripcion || descripcion.length < 3) { res.status(400).json({ error: 'La descripción es obligatoria.' }); return; }
    if (!monto) { res.status(400).json({ error: 'El monto es obligatorio.' }); return; }

    const payload = {
      fecha_ingreso: fecha,
      descripcion,
      equipo_categoria: clean(body.equipo_categoria, 160),
      tipo_ingreso: clean(body.tipo_ingreso, 120),
      monto,
      metodo_pago: clean(body.metodo_pago, 120),
      responsable: clean(body.responsable, 160),
      soporte_url: clean(body.soporte_url, 500),
      observaciones: clean(body.observaciones, 1500),
      estado: clean(body.estado, 60) || 'Registrado',
    };

    try {
      // Flujo solicitado: registrar primero en Libro Diario y desde allí reflejar en Ingresos.
      await sheetsService.createTreasuryLibroDiario({
        fecha,
        comprobante: `ING-${Date.now().toString().slice(-6)}`,
        descripcion,
        tipo: 'Ingreso',
        codigo_puc: '1105',
        cuenta_contable: 'Caja / Bancos (ingreso)',
        detalle: `Ingreso reflejado automáticamente. ${payload.tipo_ingreso ? `Tipo: ${payload.tipo_ingreso}. ` : ''}${payload.metodo_pago ? `Método: ${payload.metodo_pago}.` : ''}`.trim(),
        debito: monto,
        credito: '',
        tercero: payload.responsable,
        soporte_url: payload.soporte_url,
        observaciones: payload.observaciones,
        estado: payload.estado,
      });

      const record = await sheetsService.createTreasuryIngreso(payload);
      res.status(201).json({ record, libroDiario: true });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo guardar el ingreso.' });
    }
  });

  adminRouter.get('/tesoreria/gastos', async (_req, res) => {
    try {
      const records = await sheetsService.getTreasuryGastos();
      res.json({ records });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudieron cargar los gastos.' });
    }
  });

  adminRouter.post('/tesoreria/gastos', async (req, res) => {
    const clean = (value: unknown, max = 500) => typeof value === 'string'
      ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max)
      : '';
    const body = (req.body || {}) as Record<string, unknown>;
    const fecha = clean(body.fecha_gasto, 40);
    const descripcion = clean(body.descripcion, 1000);
    const monto = clean(body.monto, 60);
    if (!fecha) { res.status(400).json({ error: 'La fecha de gasto es obligatoria.' }); return; }
    if (!descripcion || descripcion.length < 3) { res.status(400).json({ error: 'La descripción es obligatoria.' }); return; }
    if (!monto) { res.status(400).json({ error: 'El monto es obligatorio.' }); return; }

    try {
      const record = await sheetsService.createTreasuryGasto({
        fecha_gasto: fecha,
        descripcion,
        equipo_categoria: clean(body.equipo_categoria, 160),
        tipo_gasto: clean(body.tipo_gasto, 120),
        monto,
        metodo_pago: clean(body.metodo_pago, 120),
        responsable: clean(body.responsable, 160),
        soporte_url: clean(body.soporte_url, 500),
        observaciones: clean(body.observaciones, 1500),
        estado: clean(body.estado, 60) || 'Registrado',
      });
      res.status(201).json({ record });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo guardar el gasto.' });
    }
  });


  adminRouter.get('/tesoreria/puc', async (_req, res) => {
    try {
      const records = await sheetsService.getPucAccounts();
      res.json({ records });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo cargar el PUC.' });
    }
  });
  adminRouter.get('/tesoreria/libro-mayor', async (_req, res) => {
    try {
      res.json(await sheetsService.getTreasuryLibroMayor());
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo cargar el libro mayor.' });
    }
  });

  adminRouter.post('/tesoreria/libro-mayor/generate', async (_req, res) => {
    try {
      const { report, respaldo } = await sheetsService.generateTreasuryLibroMayor();
      res.json({ ...report, respaldo });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo generar el libro mayor.' });
    }
  });

  adminRouter.get('/tesoreria/libros/:tipo', async (req, res) => {
    const tipo = req.params.tipo;
    if (tipo !== 'caja' && tipo !== 'inventarios') {
      res.status(400).json({ error: 'Libro contable inválido.' });
      return;
    }
    try {
      const major = await sheetsService.getTreasuryLibroMayor();
      res.json(buildTreasuryBook(major, tipo));
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo consultar el libro.' });
    }
  });

  adminRouter.get('/tesoreria/presupuesto', async (req, res) => {
    const year = typeof req.query.anio === 'string' ? req.query.anio : '';
    if (!/^(19|20|21)\d{2}$/.test(year)) {
      res.status(400).json({ error: 'Año inválido.' });
      return;
    }
    if (!sheetsService.isSheetsConfigured()) {
      res.status(503).json({ error: 'Google Sheets no está configurado para guardar presupuestos.' });
      return;
    }
    try {
      const saved = await sheetsService.readSystemJson<TreasuryBudget>(`tesoreria_presupuesto_${year}`);
      if (saved && (!validBudget(saved) || saved.year !== year)) throw new Error('El presupuesto guardado es inválido.');
      const view: TreasuryBudgetView = { budget: saved, actual: null };
      try {
        const records = await sheetsService.getTreasuryLibroDiarioReadOnly();
        const report = buildTreasuryReport('estado-resultados', records, year);
        if (report.rows.length) {
          const total = (label: string) => report.totals.find((item) => item.label === label)?.value || 0;
          view.actual = { income: total('Ingresos'), expenses: total('Gastos') + total('Costos de ventas') + total('Costos de producción') };
        }
        view.warning = 'La ejecución se calcula con ingresos, gastos y costos contables del diario. Revisa cierres y ajustes.';
      } catch {
        view.warning = 'No se pudo consultar el diario para calcular la ejecución.';
      }
      res.json(view);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo consultar el presupuesto.' });
    }
  });

  adminRouter.put('/tesoreria/presupuesto', async (req, res) => {
    if (!validBudget(req.body)) {
      res.status(400).json({ error: 'Indica un año y valores monetarios válidos.' });
      return;
    }
    if (!sheetsService.isSheetsConfigured()) {
      res.status(503).json({ error: 'Google Sheets no está configurado para guardar presupuestos.' });
      return;
    }
    const { year, income, expenses } = req.body as TreasuryBudget;
    try {
      const budget = { year, income, expenses };
      await sheetsService.writeSystemJson(`tesoreria_presupuesto_${year}`, budget);
      res.json({ budget });
    } catch {
      res.status(500).json({ error: 'No se pudo guardar el presupuesto.' });
    }
  });

  adminRouter.get('/tesoreria/informes', async (req, res) => {
    const tipo = typeof req.query.tipo === 'string' ? req.query.tipo : '';
    const year = typeof req.query.anio === 'string' ? req.query.anio : '';
    if (!TREASURY_REPORT_TYPES.includes(tipo as TreasuryReportType) || (year && !/^(19|20|21)\d{2}$/.test(year))) {
      res.status(400).json({ error: 'Tipo de informe o año inválido.' });
      return;
    }
    try {
      const records = await sheetsService.getTreasuryLibroDiarioReadOnly();
      res.json(buildTreasuryReport(tipo as TreasuryReportType, records, year || undefined));
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo consultar el informe.' });
    }
  });

  adminRouter.get('/tesoreria/libro-diario', async (_req, res) => {
    try {
      const records = await sheetsService.getTreasuryLibroDiario();
      res.json({ records });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo cargar el libro diario.' });
    }
  });

  adminRouter.post('/tesoreria/libro-diario', async (req, res) => {
    const clean = (value: unknown, max = 500) => typeof value === 'string'
      ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max)
      : '';
    const body = (req.body || {}) as Record<string, unknown>;
    const fecha = clean(body.fecha, 40);
    const descripcion = clean(body.descripcion, 1000);
    const codigoPuc = clean(body.codigo_puc, 40);
    const cuenta = clean(body.cuenta_contable, 200);
    const debito = clean(body.debito, 60);
    const credito = clean(body.credito, 60);

    if (!fecha) { res.status(400).json({ error: 'La fecha es obligatoria.' }); return; }
    if (!descripcion || descripcion.length < 3) { res.status(400).json({ error: 'La descripción es obligatoria.' }); return; }
    if (!codigoPuc && !cuenta) { res.status(400).json({ error: 'Debes indicar el código PUC o la cuenta contable.' }); return; }
    if (!debito && !credito) { res.status(400).json({ error: 'Debes indicar un valor en débito o crédito.' }); return; }

    try {
      const record = await sheetsService.createTreasuryLibroDiario({
        fecha,
        comprobante: clean(body.comprobante, 120),
        descripcion,
        tipo: clean(body.tipo, 60),
        codigo_puc: codigoPuc,
        cuenta_contable: cuenta,
        detalle: clean(body.detalle, 500),
        debito,
        credito,
        tercero: clean(body.tercero, 160),
        soporte_url: clean(body.soporte_url, 500),
        observaciones: clean(body.observaciones, 1500),
        estado: clean(body.estado, 60) || 'Registrado',
      });
      res.status(201).json({ record });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo guardar el movimiento en el libro diario.' });
    }
  });

  adminRouter.get('/tesoreria/notifications', async (_req, res) => {
    try {
      const notifications = await sheetsService.listTreasuryNotifications();
      res.json({ notifications });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudieron cargar las notificaciones.' });
    }
  });

  adminRouter.post('/tesoreria/notifications/check', async (_req, res) => {
    try {
      const result = await sheetsService.runTreasuryDailyVerification();
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo verificar la tesorería.' });
    }
  });

  adminRouter.post('/tesoreria/notifications/:id/status', async (req, res) => {
    const estado = req.body?.estado === 'aprobado' || req.body?.estado === 'rechazado' ? req.body.estado : null;
    if (!estado) { res.status(400).json({ error: 'Estado inválido.' }); return; }
    try {
      const notification = await sheetsService.setTreasuryNotificationStatus(req.params.id, estado);
      if (!notification) { res.status(404).json({ error: 'Notificación no encontrada.' }); return; }
      res.json({ notification });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo actualizar la notificación.' });
    }
  });

  adminRouter.get('/tesoreria/routing-proposals', async (_req, res) => {
    try {
      const proposals = await sheetsService.listTreasuryRoutingProposals();
      res.json({ proposals });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudieron cargar las propuestas.' });
    }
  });

  adminRouter.post('/tesoreria/routing-proposals/generate', async (_req, res) => {
    try {
      const result = await sheetsService.generateTreasuryRoutingProposals();
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo revisar el Libro Diario.' });
    }
  });

  adminRouter.post('/tesoreria/routing-proposals/:id/approve', async (req: AuthenticatedRequest, res) => {
    try {
      const target = req.body?.target === 'ingresos' || req.body?.target === 'gastos' ? req.body.target : undefined;
      const result = await sheetsService.approveTreasuryRoutingProposal(req.params.id, req.adminUser || 'admin', target);
      if (!result.ok) {
        res.status(400).json({ error: result.error || 'No se pudo aprobar la propuesta.' });
        return;
      }
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'No se pudo aprobar la propuesta.' });
    }
  });

  const registerTreasuryAccountRoutes = (
    routePath: string,
    kind: 'cobrar' | 'pagar',
  ) => {
    const labelPlural = kind === 'cobrar' ? 'las cuentas por cobrar' : 'las cuentas por pagar';
    const labelSingular = kind === 'cobrar' ? 'la cuenta por cobrar' : 'la cuenta por pagar';
    const thirdPartyLabel = kind === 'cobrar' ? 'El deudor o cliente' : 'El acreedor o proveedor';

    adminRouter.get(routePath, async (_req, res) => {
      try {
        const records = kind === 'cobrar'
          ? await sheetsService.getTreasuryCuentasPorCobrar()
          : await sheetsService.getTreasuryCuentasPorPagar();
        res.json({ records });
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : `No se pudieron cargar ${labelPlural}.` });
      }
    });

    adminRouter.post(routePath, async (req, res) => {
      const clean = (value: unknown, max = 500) => typeof value === 'string'
        ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max)
        : '';
      const body = (req.body || {}) as Record<string, unknown>;
      const fechaEmision = clean(body.fecha_emision, 40);
      const tercero = clean(body.tercero, 200);
      const descripcion = clean(body.descripcion, 1000);
      const monto = clean(body.monto, 60);
      if (!fechaEmision) { res.status(400).json({ error: 'La fecha de emisión es obligatoria.' }); return; }
      if (!tercero) { res.status(400).json({ error: `${thirdPartyLabel} es obligatorio.` }); return; }
      if (!descripcion || descripcion.length < 3) { res.status(400).json({ error: 'El concepto o descripción es obligatorio.' }); return; }
      if (!monto) { res.status(400).json({ error: 'El monto es obligatorio.' }); return; }

      const saldoPendiente = clean(body.saldo_pendiente, 60) || monto;
      const payload = {
        fecha_emision: fechaEmision,
        fecha_vencimiento: clean(body.fecha_vencimiento, 40),
        tercero,
        descripcion,
        equipo_categoria: clean(body.equipo_categoria, 160),
        monto,
        saldo_pendiente: saldoPendiente,
        responsable: clean(body.responsable, 160),
        soporte_url: clean(body.soporte_url, 500),
        observaciones: clean(body.observaciones, 1500),
        estado: clean(body.estado, 60) || 'Pendiente',
      };

      try {
        const record = kind === 'cobrar'
          ? await sheetsService.createTreasuryCuentaPorCobrar(payload)
          : await sheetsService.createTreasuryCuentaPorPagar(payload);
        res.status(201).json({ record });
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : `No se pudo guardar ${labelSingular}.` });
      }
    });
  };

  registerTreasuryAccountRoutes('/tesoreria/cuentas-por-cobrar', 'cobrar');
  registerTreasuryAccountRoutes('/tesoreria/cuentas-por-pagar', 'pagar');

  // Automations routes
  adminRouter.get('/automations', (_req, res) => {
    res.json({
      tasks: automationsService.listTasks(),
      runtimeNotice:
        'Las tareas programadas se ejecutan únicamente mientras el servidor de la aplicación permanezca activo en ejecución. No se ejecutan con el equipo apagado salvo despliegue continuo en la nube.',
    });
  });

  adminRouter.post('/automations', (req, res) => {
    const result = automationsService.createTask({
      name: String(req.body?.name || ''),
      type: req.body?.type,
      intervalMinutes: Number(req.body?.intervalMinutes),
      timezone: String(req.body?.timezone || 'America/Bogota'),
    });
    if (!result.ok || !result.task) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ task: result.task });
  });

  adminRouter.post('/automations/:id/toggle', (req, res) => {
    const updated = automationsService.togglePause(req.params.id);
    if (!updated) {
      res.status(404).json({ error: 'Automatización no encontrada.' });
      return;
    }
    res.json({ task: updated });
  });

  adminRouter.post('/automations/:id/run', async (req, res) => {
    const result = await automationsService.executeTask(req.params.id);
    if (!result.task) {
      res.status(404).json({ error: result.error || 'Automatización no encontrada.' });
      return;
    }
    res.status(result.ok ? 200 : 502).json(result);
  });

  adminRouter.delete('/automations/:id', (req, res) => {
    const deleted = automationsService.deleteTask(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Automatización no encontrada.' });
      return;
    }
    res.json({ ok: true });
  });

  app.use('/api/admin', adminRouter);

  // Vite/static serving is for the local server. Vercel serves the built SPA
  // separately and invokes this Express app through its /api function.
  if (includeFrontend) {
    app.use((req, res, next) => {
      if (isExcludedProjectPath(req.path)) res.setHeader('X-Robots-Tag', 'noindex');
      next();
    });
    if (!config.isProd) {
      const { createServer: createViteServer } = await import('vite');
      const hmrPort = Number(process.env.VITE_HMR_PORT);
      const vite = await createViteServer({
        server: { middlewareMode: true, ...(Number.isInteger(hmrPort) && hmrPort > 0 && hmrPort <= 65535 ? { hmr: { port: hmrPort } } : {}) },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        const indexFile = path.join(distDir, seoHtmlFile(seoForPath(req.path)));
        if (fs.existsSync(indexFile)) {
          res.sendFile(indexFile);
        } else {
          res.status(404).send('Compila el frontend con npm run build antes de iniciar en producción.');
        }
      });
    }
  }

  return app;
}
