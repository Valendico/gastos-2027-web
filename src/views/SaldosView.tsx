'use client';

import { useState } from 'react';
import { AppData, Movimiento, normalizePersonKey } from '@/config/constants';
import { callGas, addLog } from '@/services/api';
import { Wallet, Search, Trash2, CreditCard, Landmark, PiggyBank, X, AlertCircle, Check } from 'lucide-react';

interface SaldosViewProps {
  appData: AppData | null;
  onRefresh: () => void;
  privacyMode: boolean;
  activeProfile: 'VN' | 'VA' | 'ALL';
  onProfileChange: (p: 'VN' | 'VA' | 'ALL') => void;
  onNavigateTab?: (tab: 'dashboard' | 'cargar' | 'saldos' | 'pendientes' | 'ajustes') => void;
}

export function SaldosView({ appData, onRefresh, privacyMode, activeProfile, onProfileChange }: SaldosViewProps) {
  const [filtroSegmentado, setFiltroSegmentado] = useState<'Todas' | 'Tarjetas' | 'Efectivo' | 'Ahorro'>('Todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAccountFilter, setSelectedAccountFilter] = useState<string | null>(null);
  const [movimientoParaBorrar, setMovimientoParaBorrar] = useState<Movimiento | null>(null);
  const [borrarGrupo, setBorrarGrupo] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleProfileSwitch = (p: 'VN' | 'VA' | 'ALL') => {
    document.documentElement.setAttribute('data-theme', p);
    onProfileChange(p);
  };

  const saldosArray = Array.isArray(appData?.saldos) ? appData.saldos : [];
  const desgloses = saldosArray.filter((s: any) => {
    if (activeProfile === 'ALL') return true;
    return normalizePersonKey(s.persona) === activeProfile;
  });
  const saldoTotal = desgloses.reduce((acc: number, s: any) => acc + (s.monto || 0), 0);

  const currentMonth = '2026-12';
  const movimientos = appData?.movimientos || [];

  // Filter movements by active profile
  const movsFilteredByProfile = movimientos.filter((m) => {
    if (activeProfile === 'ALL') return true;
    return normalizePersonKey(m.persona) === activeProfile;
  });

  // Presupuestos vs Gastado
  const movsValidos = movimientos.filter((m) => {
    if (m.mesContable !== currentMonth) return false;
    if (m.estado !== 'Confirmado') return false;
    if (m.tipo !== 'Egreso' && m.tipo !== 'Comision') return false;
    if (m.categoria && m.categoria.toLowerCase() === 'sueldo') return false;
    if (activeProfile !== 'ALL') {
      if (normalizePersonKey(m.persona) !== activeProfile) return false;
    }
    return true;
  });

  const gastadoPorCategoria: Record<string, number> = {};
  movsValidos.forEach((m) => {
    const cat = m.categoria || 'Otros';
    gastadoPorCategoria[cat] = (gastadoPorCategoria[cat] || 0) + (m.monto || 0);
  });

  const presupuestosRaw = appData?.presupuestos || [];
  const presupuestos = presupuestosRaw
    .filter((p) => p && p.categoria && p.categoria.toLowerCase() !== 'sueldo')
    .map((p) => {
      const asignado = p.asignado || 0;
      const gastado = gastadoPorCategoria[p.categoria] || 0;
      const restante = asignado - gastado;
      const porcentaje = asignado > 0 ? Math.round((gastado / asignado) * 100) : 0;
      return {
        categoria: p.categoria,
        asignado,
        gastado,
        restante,
        porcentaje,
      };
    })
    .filter((p) => p.categoria !== undefined && p.categoria !== null);

  // Percentage of month elapsed
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const daysInMonth = new Date(year, month, 0).getDate();
  const currentDay = now.getDate();
  const elapsedMonthPct = Math.min(100, Math.max(0, (currentDay / daysInMonth) * 100));

  const movimientosFiltrados = movsFilteredByProfile.filter((m) => {
    const matchSearch =
      m.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.categoria.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchSearch) return false;

    if (selectedAccountFilter) {
      const matchAccount =
        m.cuentaId === selectedAccountFilter ||
        m.origen === selectedAccountFilter ||
        m.cuentaId?.toLowerCase() === selectedAccountFilter.toLowerCase() ||
        m.origen?.toLowerCase() === selectedAccountFilter.toLowerCase();
      if (!matchAccount) return false;
    }
    return true;
  });

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleDeleteConfirm = async () => {
    if (!movimientoParaBorrar) return;
    setLoadingDelete(true);
    try {
      await callGas('delete_movement', {
        id: movimientoParaBorrar.id,
        borrarGrupo,
      });
      addLog('SUCCESS', `Movimiento ${movimientoParaBorrar.id} eliminado correctamente`);
      showToastMsg('Movimiento eliminado correctamente');
      setMovimientoParaBorrar(null);
      setBorrarGrupo(false);
      onRefresh();
    } catch (err: any) {
      addLog('ERROR', `Error al eliminar movimiento: ${err.message}`);
      showToastMsg(`Error al eliminar: ${err.message}`);
    } finally {
      setLoadingDelete(false);
    }
  };

  const getAccountStyle = (name: string, tipo: string) => {
    const n = (name || '').toLowerCase();
    if (n.includes('bbva')) return { bg: 'bg-blue-500/15', border: 'border-blue-500/30', text: 'text-blue-400', icon: Landmark };
    if (n.includes('wise')) return { bg: 'bg-lime-500/15', border: 'border-lime-500/30', text: 'text-lime-400', icon: CreditCard };
    if (n.includes('efectivo') || n.includes('cash')) return { bg: 'bg-amber-500/15', border: 'border-amber-500/30', text: 'text-amber-400', icon: Wallet };
    if (tipo === 'Ahorro' || n.includes('ahorro')) return { bg: 'bg-violet-500/15', border: 'border-violet-500/30', text: 'text-violet-400', icon: PiggyBank };
    return { bg: 'bg-emerald-500/15', border: 'border-emerald-500/30', text: 'text-emerald-400', icon: CreditCard };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-6 gap-5 pb-32 animate-in fade-in duration-200">
      {/* Profile switch tabs (Span 2 cols) */}
      <div className="grid grid-cols-3 p-1 rounded-2xl bg-zinc-900 border border-zinc-800 lg:col-span-2">
        {[
          { id: 'VN', label: 'Valentin' },
          { id: 'VA', label: 'Valentina' },
          { id: 'ALL', label: 'Total' },
        ].map((tab) => {
          const active = activeProfile === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleProfileSwitch(tab.id as any)}
              className={`py-2 rounded-xl text-xs font-bold transition-all ${
                active
                  ? 'bg-zinc-800 text-[var(--accent-bright)] shadow-sm border border-[var(--accent)]/40'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Hero Banking Card (Span 2 cols) */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 border border-zinc-800 shadow-2xl flex flex-col gap-5 lg:col-span-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Billetera Consolidada
          </span>
          <div className="w-8 h-8 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent-bright)]">
            <Wallet className="w-4 h-4" />
          </div>
        </div>

        <div>
          <span className="text-3xl font-black tracking-tight text-zinc-100 tabular-nums">
            {privacyMode ? '••••••' : `€ ${saldoTotal.toLocaleString('es-IT', { minimumFractionDigits: 2 })}`}
          </span>
        </div>

        {/* Segmented Bar */}
        <div className="grid grid-cols-4 p-1 rounded-2xl bg-zinc-950 border border-zinc-800/80 gap-1">
          {(['Todas', 'Tarjetas', 'Efectivo', 'Ahorro'] as const).map((seg) => {
            const active = filtroSegmentado === seg;
            return (
              <button
                key={seg}
                onClick={() => setFiltroSegmentado(seg)}
                className={`py-2 rounded-xl text-[10px] font-bold transition-all truncate px-1 ${
                  active
                    ? 'bg-zinc-800 text-[var(--accent-bright)] shadow-sm border border-[var(--accent)]/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {seg}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cuentas Cards Grid (Span 2 cols on desktop as a subgrid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:col-span-2">
        {desgloses.length > 0 ? (
          desgloses.map((cuenta) => {
            const style = getAccountStyle(cuenta.nombre, cuenta.tipo);
            const IconComponent = style.icon;
            const isSelected = selectedAccountFilter === cuenta.id || selectedAccountFilter === cuenta.nombre;

            return (
              <div
                key={cuenta.id}
                onClick={() => {
                  if (isSelected) {
                    setSelectedAccountFilter(null);
                  } else {
                    setSelectedAccountFilter(cuenta.nombre);
                  }
                }}
                className={`p-4 rounded-3xl border transition-all cursor-pointer flex flex-col gap-3 shadow-md ${
                  isSelected
                    ? 'bg-zinc-800 border-[var(--accent)] shadow-[0_0_15px_var(--accent-glow)]'
                    : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-xl ${style.bg} border ${style.border} flex items-center justify-center ${style.text}`}>
                    <IconComponent className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-2">
                    {activeProfile === 'ALL' && cuenta.persona && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-mono">
                        {cuenta.persona}
                      </span>
                    )}
                    {isSelected && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent)] text-zinc-950 font-bold">
                        Filtrando
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-zinc-200 truncate">{cuenta.nombre}</span>
                  <span className="text-sm font-bold text-zinc-100 tabular-nums mt-1">
                    {privacyMode ? '••••' : `€ ${cuenta.monto.toLocaleString('es-IT')}`}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="lg:col-span-2 p-6 rounded-3xl bg-zinc-900/70 border border-zinc-800 text-xs text-zinc-500 text-center">
            No hay cuentas o saldos registrados para este perfil.
          </div>
        )}
      </div>

      {/* Presupuestos del Mes */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Presupuestos vs Gastado
        </h3>
        <div className="space-y-4">
          {presupuestos.length > 0 ? (
            presupuestos.map((p) => {
              let colorBar = 'bg-[var(--accent)]';
              if (p.porcentaje > 75) colorBar = 'bg-amber-400';
              if (p.porcentaje > 95) colorBar = 'bg-rose-500';

              return (
                <div key={p.categoria} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-200 truncate">{p.categoria}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${
                        p.restante >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                      }`}>
                        {privacyMode ? '••••' : p.restante >= 0 ? `Quedan € ${p.restante.toLocaleString('es-IT')}` : `Excedido € ${Math.abs(p.restante).toLocaleString('es-IT')}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="font-mono">€ {p.gastado.toLocaleString('es-IT')} / € {p.asignado.toLocaleString('es-IT')}</span>
                    <span className="font-bold text-zinc-300">{p.porcentaje}%</span>
                  </div>

                  <div className="relative w-full h-2 rounded-full bg-zinc-950 overflow-hidden border border-zinc-800/80">
                    <div
                      className={`h-full rounded-full transition-all ${colorBar}`}
                      style={{ width: `${Math.min(100, p.porcentaje)}%` }}
                    />
                    {/* Subtle vertical line for elapsed month */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-white/70 z-10 shadow-sm"
                      style={{ left: `${elapsedMonthPct}%` }}
                      title={`Día ${currentDay} de ${daysInMonth} (${Math.round(elapsedMonthPct)}% del mes transcurrido)`}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-xs text-zinc-500 py-6 text-center">
              No hay presupuestos configurados para este período.
            </div>
          )}
        </div>
      </div>

      {/* Movimientos del Mes con Buscador */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Movimientos del Mes
            </h3>
            {selectedAccountFilter && (
              <button
                onClick={() => setSelectedAccountFilter(null)}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent)]/15 border border-[var(--accent)]/30 text-[var(--accent-bright)] text-[10px] font-bold"
              >
                Cuenta: {selectedAccountFilter} <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <span className="text-xs text-zinc-500 font-mono">{movimientosFiltrados.length} regs</span>
        </div>

        {/* Buscador */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-zinc-950 border border-zinc-800">
          <Search className="w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Buscar por descripción o categoría..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent text-xs text-zinc-200 focus:outline-none placeholder:text-zinc-600"
          />
        </div>

        {/* Lista */}
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {movimientosFiltrados.length > 0 ? (
            movimientosFiltrados.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800/80 flex items-center justify-between gap-3"
              >
                <div className="flex flex-col truncate">
                  <span className="text-xs font-semibold text-zinc-200 truncate">{m.descripcion}</span>
                  <span className="text-[10px] text-zinc-400">{m.categoria} • {m.fecha}</span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className={`text-xs font-bold tabular-nums ${m.tipo === 'Ingreso' ? 'text-[var(--accent-bright)]' : 'text-zinc-100'}`}>
                    {privacyMode ? '••••' : `${m.tipo === 'Ingreso' ? '+' : '-'}€ ${m.monto.toLocaleString('es-IT')}`}
                  </span>
                  <button
                    onClick={() => setMovimientoParaBorrar(m)}
                    className="p-1.5 rounded-xl bg-zinc-900 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 transition-all"
                    title="Eliminar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-xs text-zinc-500 py-6 text-center">
              No se encontraron movimientos.
            </div>
          )}
        </div>
      </div>

      {/* Modal de Borrado */}
      {movimientoParaBorrar && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-3xl p-5 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-400" />
                <h4 className="text-sm font-bold text-zinc-100">Eliminar Movimiento</h4>
              </div>
              <button
                onClick={() => setMovimientoParaBorrar(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-300">
              ¿Estás seguro de eliminar <span className="font-bold text-zinc-100">"{movimientoParaBorrar.descripcion}"</span> por €{movimientoParaBorrar.monto}?
            </p>

            {movimientoParaBorrar.grupoId && (
              <label className="flex items-center gap-2 pt-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={borrarGrupo}
                  onChange={(e) => setBorrarGrupo(e.target.checked)}
                  className="rounded bg-zinc-900 border-zinc-700 text-[var(--accent)] focus:ring-0"
                />
                <span className="text-xs text-zinc-300">Eliminar todo el grupo de cuotas asociadas</span>
              </label>
            )}

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setMovimientoParaBorrar(null)}
                className="flex-1 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={loadingDelete}
                className="flex-1 py-2.5 rounded-2xl bg-rose-500 text-zinc-950 text-xs font-bold shadow-lg hover:bg-rose-400 disabled:opacity-50"
              >
                {loadingDelete ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[var(--accent)] text-zinc-950 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-bottom-5">
          <Check className="w-4 h-4 font-black" />
          {toast}
        </div>
      )}
    </div>
  );
}
