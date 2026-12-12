'use client';

import { useState } from 'react';
import { AppData, Movimiento } from '@/config/constants';
import { callGas, addLog } from '@/services/api';
import { Wallet, Search, Trash2, CreditCard, Landmark, PiggyBank, X, AlertCircle, Check } from 'lucide-react';

interface SaldosViewProps {
  appData: AppData | null;
  onRefresh: () => void;
  privacyMode: boolean;
  activeProfile: 'VN' | 'VA' | 'ALL';
}

export function SaldosView({ appData, onRefresh, privacyMode, activeProfile }: SaldosViewProps) {
  const [filtroSegmentado, setFiltroSegmentado] = useState<'Todas' | 'Tarjetas' | 'Efectivo' | 'Ahorro'>('Todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [movimientoParaBorrar, setMovimientoParaBorrar] = useState<Movimiento | null>(null);
  const [borrarGrupo, setBorrarGrupo] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const saldosArray = Array.isArray(appData?.saldos) ? appData.saldos : [];
  const desgloses = saldosArray.filter((s: any) => {
    if (activeProfile === 'ALL') return true;
    return s.persona === activeProfile || s.persona === 'ALL';
  });
  const saldoTotal = desgloses.reduce((acc: number, s: any) => acc + (s.monto || 0), 0);

  const presupuestos = appData?.presupuestos || [];
  const movimientos = appData?.movimientos || [];

  const movimientosFiltrados = movimientos.filter(m => {
    const matchSearch = m.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        m.categoria.toLowerCase().includes(searchTerm.toLowerCase());
    return matchSearch;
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

  return (
    <div className="flex flex-col gap-5 pb-32 animate-in fade-in duration-200">
      {/* Hero Banking Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 border border-zinc-800 shadow-2xl flex flex-col gap-4">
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

      {/* Cuentas Cards Grid */}
      <div className="grid grid-cols-2 gap-3">
        {desgloses.length > 0 ? (
          desgloses.map((cuenta) => (
            <div key={cuenta.id} className="p-4 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-3 shadow-md">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-zinc-800 border border-zinc-700/50 flex items-center justify-center text-[var(--accent-bright)]">
                  {cuenta.tipo === 'Banco' ? <Landmark className="w-4 h-4" /> : cuenta.tipo === 'Ahorro' ? <PiggyBank className="w-4 h-4" /> : <CreditCard className="w-4 h-4" />}
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono">
                  {cuenta.persona}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="text-xs font-semibold text-zinc-300 truncate">{cuenta.nombre}</span>
                <span className="text-sm font-bold text-zinc-100 tabular-nums mt-1">
                  {privacyMode ? '••••' : `€ ${cuenta.monto.toLocaleString('es-IT')}`}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-2 p-6 rounded-3xl bg-zinc-900/70 border border-zinc-800 text-xs text-zinc-500 text-center">
            No hay cuentas o saldos registrados para este perfil.
          </div>
        )}
      </div>

      {/* Presupuestos del Mes */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Presupuestos vs Gastado
        </h3>
        <div className="space-y-3">
          {presupuestos.length > 0 ? (
            presupuestos.map((p) => {
              let colorBar = 'bg-[var(--accent)]';
              if (p.porcentaje > 75) colorBar = 'bg-amber-400';
              if (p.porcentaje > 95) colorBar = 'bg-rose-500';

              return (
                <div key={p.categoria} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-200">{p.categoria}</span>
                    <span className="text-zinc-400 tabular-nums">
                      {privacyMode ? '••••' : `€ ${p.gastado} / € ${p.asignado}`} ({p.porcentaje}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${colorBar}`}
                      style={{ width: `${Math.min(100, p.porcentaje)}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-xs text-zinc-500 py-3 text-center">
              No hay presupuestos configurados para este período.
            </div>
          )}
        </div>
      </div>

      {/* Movimientos del Mes con Buscador */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
            Movimientos del Mes
          </h3>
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
