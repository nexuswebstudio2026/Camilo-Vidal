export interface PucAccount {
  codigo: string;
  nombre: string;
  nivel: 'clase' | 'grupo' | 'cuenta' | 'subcuenta';
}

// El PUC se gestiona en la hoja de c?lculo (Google Sheets).
export const PUC_CUENTAS: PucAccount[] = [];
