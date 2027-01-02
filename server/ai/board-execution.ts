import { Buffer } from 'node:buffer';
import { boardResult, type BoardSession } from '../../shared/board-deliberation.js';
import type { SheetsRepositoryService } from '../sheets/sheets.service.js';
import type { BoardDeliberationService } from './board-deliberation.js';
import type { TeamSystemStore } from './team-agent-store.js';
import { approvedBoardRounds, approvedMinutesFolder, isMinutesRound, minutesFingerprint, renderBoardMinutes, type BoardMinutesRecord } from './board-minutes.js';
import { BoardGovernanceService, isGovernanceRound } from './board-governance.js';

import type { TeamWorkOrder } from '../../shared/team-governance.js';

type DriveFile = { id: string; webViewLink?: string; parents?: string[] };
export type ExecutionReport = { orders: TeamWorkOrder[]; minutes: BoardMinutesRecord[]; unsupported: { sessionId: string; round: number; proposal: string }[] };

export class BoardExecutionService {
  private running: Promise<ExecutionReport> | null = null;
  readonly governance: BoardGovernanceService;
  constructor(private readonly store: TeamSystemStore, private readonly board: BoardDeliberationService,
    private readonly drive: Pick<SheetsRepositoryService, 'getServiceAccountAccessToken'>) {
    this.governance = new BoardGovernanceService(store, board);
  }

  async records() {
    const rows = await this.store.listSystemJsonByPrefix<BoardMinutesRecord>('board_minutes_');
    return rows.map((row) => row.value).sort((a, b) => a.number - b.number);
  }

  private async sessions(): Promise<BoardSession[]> {
    const sessions = await this.board.allSessions();
    return sessions.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  }

  private unsupported(sessions: BoardSession[]): ExecutionReport['unsupported'] {
    return sessions.flatMap((s) => approvedBoardRounds(s).filter((r) => !isGovernanceRound(s, r.number) && (!isMinutesRound(s, r.number) || !approvedMinutesFolder(s)))
      .map((r) => ({ sessionId: s.id, round: r.number, proposal: r.prompt || s.proposal })));
  }

  async status(): Promise<ExecutionReport> {
    const [minutes, sessions] = await Promise.all([this.records(), this.sessions()]);
    return { minutes, orders: await this.governance.workOrders(), unsupported: this.unsupported(sessions) };
  }

  private async driveToken(): Promise<string> {
    const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim();
    const refreshToken = process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim();
    if (clientId || clientSecret || refreshToken) {
      if (!clientId || !clientSecret || !refreshToken) throw new Error('La conexión de usuario de Google Drive está incompleta.');
      const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' }) });
      const data = await response.json().catch(() => ({})) as { access_token?: string };
      if (!response.ok || !data.access_token) throw new Error('No se pudo renovar el acceso de usuario a Google Drive.');
      return data.access_token;
    }
    return this.drive.getServiceAccountAccessToken(['https://www.googleapis.com/auth/drive']);
  }

  private async upload(sessionId: string, folderId: string, number: number, pdf: Buffer, existingId?: string): Promise<DriveFile> {
    const token = await this.driveToken();
    const headers = { Authorization: `Bearer ${token}` };
    const folder = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}?fields=id,mimeType,capabilities(canAddChildren)&supportsAllDrives=true`, { headers });
    if (!folder.ok) throw new Error(`No hay acceso a la carpeta de Drive (HTTP ${folder.status}).`);
    const folderData = await folder.json() as { mimeType?: string; capabilities?: { canAddChildren?: boolean } };
    if (folderData.mimeType !== 'application/vnd.google-apps.folder' || !folderData.capabilities?.canAddChildren) {
      throw new Error('La cuenta de servicio no puede crear archivos en la carpeta indicada.');
    }
    let fileId = existingId;
    if (!fileId) {
      const query = new URLSearchParams({ q: `trashed = false and '${folderId}' in parents and appProperties has { key='boardMeetingId' and value='${sessionId}' }`, fields: 'files(id,webViewLink,parents)', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true' });
      const found = await fetch(`https://www.googleapis.com/drive/v3/files?${query}`, { headers });
      if (!found.ok) throw new Error(`No se pudo comprobar si el acta ya existe (HTTP ${found.status}).`);
      fileId = ((await found.json()) as { files?: DriveFile[] }).files?.[0]?.id;
    }
    const fields = 'id,webViewLink,parents';
    let response: Response;
    if (fileId) {
      response = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media&fields=${fields}&supportsAllDrives=true`, {
        method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/pdf' }, body: new Uint8Array(pdf),
      });
    } else {
      const boundary = `camilo-${sessionId}`;
      const metadata = { name: `Acta ${String(number).padStart(4, '0')} - Junta Directiva.pdf`, mimeType: 'application/pdf', parents: [folderId], appProperties: { boardMeetingId: sessionId } };
      const body = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/pdf\r\n\r\n`), pdf, Buffer.from(`\r\n--${boundary}--`)]);
      response = await fetch(`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${fields}&supportsAllDrives=true`, {
        method: 'POST', headers: { ...headers, 'Content-Type': `multipart/related; boundary=${boundary}` }, body: new Uint8Array(body),
      });
    }
    if (!response.ok) {
      const detail = await response.json().catch(() => null) as { error?: { errors?: { reason?: string }[] } } | null;
      const reason = detail?.error?.errors?.[0]?.reason;
      const explanation = reason === 'storageQuotaExceeded' ? 'La cuenta de servicio no dispone de cuota para crear archivos en Mi unidad. Se requiere una unidad compartida o acceso de usuario.'
        : reason === 'insufficientFilePermissions' ? 'La cuenta de servicio no tiene permiso para crear archivos en esa carpeta.' : '';
      throw new Error(`Drive rechazó el archivo (HTTP ${response.status}${reason ? `, ${reason}` : ''}). ${explanation}`.trim());
    }
    const file = await response.json() as DriveFile;
    if (!file.id || !file.parents?.includes(folderId)) throw new Error('Drive no confirmó el archivo en la carpeta indicada.');
    return file;
  }

  async execute(): Promise<ExecutionReport> {
    if (this.running) return this.running;
    this.running = this.run().finally(() => { this.running = null; });
    return this.running;
  }

  private async run(): Promise<ExecutionReport> {
    const sessions = await this.sessions();
    await this.governance.activate(sessions);
    await this.governance.executeGovernanceOrder();
    const records = await this.records();
    const configuredFolder = process.env.GOOGLE_DRIVE_BOARD_FOLDER_ID?.trim();
    const folderId = [...sessions].reverse().map(approvedMinutesFolder).find(Boolean) ||
      records.find((r) => r.folderId)?.folderId || (configuredFolder && /^[A-Za-z0-9_-]{10,}$/.test(configuredFolder) ? configuredFolder : '');
    await this.governance.assignApprovedOrders(sessions, new Set(records.filter((r) => r.status === 'guardada').map((r) => r.sessionId)));
    let nextNumber = Math.max(0, ...records.map((r) => r.number)) + 1;
    for (const session of sessions) {
      if (!boardResult(session).complete) continue;
      let record = records.find((r) => r.sessionId === session.id);
      const fingerprint = minutesFingerprint(session);
      if (record?.status === 'guardada' && record.fingerprint === fingerprint) continue;
      if (!record) {
        record = { sessionId: session.id, number: nextNumber++, folderId, fingerprint, status: 'pendiente' };
        records.push(record);
      }
      if (!record.folderId && folderId) record.folderId = folderId;
      const key = 'board_minutes_' + session.id;
      await this.store.writeSystemJson(key, { ...record, status: 'pendiente' });
      try {
        if (!record.folderId) throw new Error('Configura la carpeta de Google Drive para guardar el acta.');
        const pdf = await renderBoardMinutes(session, record.number);
        const file = await this.upload(session.id, record.folderId, record.number, pdf, record.driveId);
        Object.assign(record, { status: 'guardada', fingerprint, driveId: file.id,
          driveUrl: file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`, error: undefined });
      } catch (error) {
        record.status = 'pendiente';
        record.error = error instanceof Error ? error.message : 'No se pudo guardar el acta.';
      }
      await this.store.writeSystemJson(key, record);
    }
    await this.governance.assignApprovedOrders(sessions, new Set(records.filter((r) => r.status === 'guardada').map((r) => r.sessionId)));
    return { minutes: records.sort((a, b) => a.number - b.number), orders: await this.governance.workOrders(), unsupported: this.unsupported(sessions) };
  }

  async pdf(sessionId: string): Promise<Buffer> {
    const record = (await this.records()).find((r) => r.sessionId === sessionId);
    if (!record) throw new Error('No se encontró el acta.');
    return renderBoardMinutes(await this.board.get(sessionId), record.number);
  }
}
