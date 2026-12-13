export interface PerfilConfig {
  id: 'VN' | 'VA' | 'ALL';
  nombre: string;
  iniciales: string;
  colorAceto: string;
  degradado: string;
  badgeClass: string;
}

export function normalizePersonKey(v: string | undefined | null): 'VN' | 'VA' | 'ALL' {
  if (!v) return 'ALL';
  const raw = String(v).trim().toUpperCase();
  const clean = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (raw === 'VN' || clean === 'VALENTIN') return 'VN';
  if (raw === 'VA' || clean === 'VALENTINA') return 'VA';
  if (raw === 'ALL' || clean === 'COMPARTIDO' || clean === 'AMBOS' || clean === 'CONJUNTO') return 'ALL';
  if (clean.includes('VALENTIN') && !clean.includes('VALENTINA')) return 'VN';
  if (clean.includes('VALENTINA')) return 'VA';
  return 'ALL';
}

export const PERFILES: Record<'VN' | 'VA' | 'ALL', PerfilConfig> = {
  VN: {
    id: 'VN',
    nombre: 'Valentin',
    iniciales: 'VN',
    colorAceto: '#10B981',
    degradado: 'from-emerald-600 to-teal-600',
    badgeClass: 'bg-[var(--accent)]/10 text-[var(--accent-bright)] border-[var(--accent)]/20',
  },
  VA: {
    id: 'VA',
    nombre: 'Valentina',
    iniciales: 'VA',
    colorAceto: '#A855F7',
    degradado: 'from-purple-600 to-pink-600',
    badgeClass: 'bg-[var(--accent)]/10 text-[var(--accent-bright)] border-[var(--accent)]/20',
  },
  ALL: {
    id: 'ALL',
    nombre: 'Ambos / Conjunto',
    iniciales: 'ALL',
    colorAceto: '#3B82F6',
    degradado: 'from-blue-600 to-indigo-600',
    badgeClass: 'bg-[var(--accent)]/10 text-[var(--accent-bright)] border-[var(--accent)]/20',
  },
};

export interface QuickChip {
  id: string;
  label: string;
  icon: string;
  categoria: string;
  montoSugerido?: number;
}

export const QUICK_CHIPS_DEFAULT: QuickChip[] = [
  { id: 'super', label: 'Supermercado', icon: 'ShoppingCart', categoria: 'Supermercado' },
  { id: 'cafe', label: 'Café', icon: 'Coffee', categoria: 'Ocio y Cafetería' },
  { id: 'comida', label: 'Comida fuera', icon: 'Utensils', categoria: 'Restaurantes' },
  { id: 'transporte', label: 'Transporte', icon: 'Bus', categoria: 'Transporte' },
  { id: 'farmacia', label: 'Farmacia', icon: 'Pill', categoria: 'Salud y Farmacia' },
];

export interface Movimiento {
  id: string;
  timestamp?: string;
  fecha: string;
  mesContable: string;
  tipo: 'Ingreso' | 'Egreso' | 'Transferencia' | 'Comision';
  persona: string;
  cuentaId: string;
  categoria: string;
  descripcion: string;
  monto: number;
  cuotaActual?: number;
  cuotasTotales?: number;
  grupoId?: string;
  origen?: string;
  estado: 'Confirmado' | 'Pendiente' | 'Programado';
  notas?: string;
}

export interface Cuenta {
  id: string;
  nombre: string;
  persona: string;
  tipo: string;
  activa: boolean;
  saldoInicial?: number;
}

export interface Saldo {
  id: string;
  nombre: string;
  persona: string;
  tipo: string;
  monto: number;
}

export interface GastoFijo {
  id?: string;
  rowIndex?: number;
  concepto: string;
  categoria: string;
  monto: number;
  cuenta: string;
  mesPagado?: string;
}

export interface Presupuesto {
  categoria: string;
  asignado: number;
  gastado: number;
  porcentaje: number;
}

export interface ResumenMensual {
  mes: string;
  ingresos: number;
  egresos: number;
  balance: number;
  ahorroPorcentaje: number;
  desglosePersona: {
    valentin: { ingresos: number; egresos: number; balance: number };
    valentina: { ingresos: number; egresos: number; balance: number };
  };
}

export interface AppData {
  hoy: string;
  saldos:
    | Saldo[]
    | {
        total: number;
        desgloses: Saldo[];
      };
  pendientes: Movimiento[];
  gastosFijos: GastoFijo[];
  presupuestos: Presupuesto[];
  cuotasComprometidas: Movimiento[];
  cuentas: Cuenta[];
  categorias: string[];
  movimientos: Movimiento[];
  resumenMensual: ResumenMensual;
  mesesDisponibles: string[];
}
