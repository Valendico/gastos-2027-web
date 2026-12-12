'use client';

import { useState } from 'react';
import { AppData } from '@/config/constants';
import { callGas, addLog } from '@/services/api';
import { Clock, Calendar, Repeat, Check, X } from 'lucide-react';

interface PendientesViewProps {
  appData: AppData | null;
  onRefresh: () => void;
  privacyMode: boolean;
}

export function PendientesView({ appData, onRefresh, privacyMode }: PendientesViewProps) {
  const [reprogramarId, setReprogramarId] = useState<string | null>(null);
  const [nuevaFecha, setNuevaFecha] = useState('');
  const [loadingAction, setLoadingAction] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const hoy = appData?.hoy || new Date().toISOString().split('T')[0];
  const movimientos = appData?.movimientos || [];

  const pendientes = movimientos.filter((m) => m.estado === 'Pendiente');
  const cuotasFuturas = movimientos.filter((m) => {
    const cuotasTot = m.cuotasTotales ?? (m as any).cuotas_totales ?? 1;
    return cuotasTot > 1 && m.fecha > hoy && m.estado !== 'Confirmado';
  });
  const gastosFijos = appData?.gastosFijos || [];

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleConfirmarPendiente = async (p: any, idx: number) => {
    setLoadingAction(true);
    try {
      const row_index = p.row_index ?? p.rowIndex ?? (idx + 1);
      await callGas('confirm_pending', { row_index });
      addLog('SUCCESS', `Pendiente en fila ${row_index} confirmado`);
      showToastMsg('Pendiente aprobado con éxito');
      onRefresh();
    } catch (err: any) {
      addLog('ERROR', `Error confirmando pendiente: ${err.message}`);
      showToastMsg(`Error: ${err.message}`);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleAdelantarCuota = async (id: string) => {
    setLoadingAction(true);
    try {
      await callGas('adelantar_cuota', { id });
      addLog('SUCCESS', `Cuota ${id} adelantada a hoy`);
      showToastMsg('Cuota adelantada a hoy');
      onRefresh();
    } catch (err: any) {
      addLog('ERROR', `Error adelantando cuota: ${err.message}`);
      showToastMsg(`Error: ${err.message}`);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleReprogramar = async (id: string) => {
    if (!nuevaFecha) {
      showToastMsg('Seleccioná una nueva fecha');
      return;
    }
    setLoadingAction(true);
    try {
      await callGas('reprogramar_cuota', { id, nueva_fecha: nuevaFecha });
      addLog('SUCCESS', `Cuota ${id} reprogramada al ${nuevaFecha}`);
      showToastMsg('Cuota reprogramada con éxito');
      setReprogramarId(null);
      setNuevaFecha('');
      onRefresh();
    } catch (err: any) {
      addLog('ERROR', `Error reprogramando cuota: ${err.message}`);
      showToastMsg(`Error: ${err.message}`);
    } finally {
      setLoadingAction(false);
    }
  };

  const handlePagarGastoFijo = async (g: any, idx: number) => {
    setLoadingAction(true);
    try {
      const row_index = g.row_index ?? g.rowIndex ?? (idx + 1);
      await callGas('pay_fixed', { row_index });
      addLog('SUCCESS', `Gasto fijo en fila ${row_index} pagado`);
      showToastMsg('Gasto fijo registrado como pagado');
      onRefresh();
    } catch (err: any) {
      addLog('ERROR', `Error pagando gasto fijo: ${err.message}`);
      showToastMsg(`Error: ${err.message}`);
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-32 animate-in fade-in duration-200">
      {/* 1. Por Aprobar */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-3 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            Por Aprobar / Notificaciones ({pendientes.length})
          </h3>
        </div>

        <div className="space-y-2">
          {pendientes.length > 0 ? (
            pendientes.map((p, idx) => (
              <div key={p.id || idx} className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-3">
                <div className="flex flex-col truncate">
                  <span className="text-xs font-semibold text-zinc-200 truncate">{p.descripcion}</span>
                  <span className="text-[10px] text-zinc-400">{p.categoria} • {p.fecha}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-bold text-zinc-100 tabular-nums">
                    {privacyMode ? '••••' : `€ ${p.monto.toLocaleString('es-IT')}`}
                  </span>
                  <button
                    onClick={() => handleConfirmarPendiente(p, idx)}
                    disabled={loadingAction}
                    className="px-3 py-1.5 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/30 text-[var(--accent-bright)] text-xs font-bold flex items-center gap-1 hover:bg-[var(--accent)]/20"
                  >
                    <Check className="w-3 h-3" />
                    Aprobar
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-xs text-zinc-500 py-4 text-center">
              No hay movimientos pendientes de aprobación.
            </div>
          )}
        </div>
      </div>

      {/* 2. Próximas Cuotas */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-3 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
            <Repeat className="w-3.5 h-3.5 text-[var(--accent)]" />
            Próximas Cuotas ({cuotasFuturas.length})
          </h3>
        </div>

        <div className="space-y-3">
          {cuotasFuturas.length > 0 ? (
            cuotasFuturas.map((c) => (
              <div key={c.id} className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-zinc-200">{c.descripcion}</span>
                    <span className="text-[10px] text-zinc-400">Cuota {c.cuotaActual || 1} de {c.cuotasTotales || 1} • {c.fecha}</span>
                  </div>
                  <span className="text-xs font-bold text-zinc-100 tabular-nums">
                    {privacyMode ? '••••' : `€ ${c.monto.toLocaleString('es-IT')}`}
                  </span>
                </div>

                <div className="flex gap-2 pt-1 border-t border-zinc-800/60">
                  <button
                    onClick={() => handleAdelantarCuota(c.id)}
                    disabled={loadingAction}
                    className="flex-1 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-zinc-300 hover:bg-zinc-800"
                  >
                    Adelantar a hoy
                  </button>
                  <button
                    onClick={() => setReprogramarId(c.id)}
                    disabled={loadingAction}
                    className="flex-1 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-zinc-300 hover:bg-zinc-800"
                  >
                    Reprogramar
                  </button>
                </div>

                {reprogramarId === c.id && (
                  <div className="flex gap-2 pt-2 animate-in fade-in">
                    <input
                      type="date"
                      value={nuevaFecha}
                      onChange={(e) => setNuevaFecha(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 flex-1 focus:outline-none"
                    />
                    <button
                      onClick={() => handleReprogramar(c.id)}
                      className="px-3 py-1.5 rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-bold"
                    >
                      Guardar
                    </button>
                    <button
                      onClick={() => setReprogramarId(null)}
                      className="p-1.5 rounded-xl bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-xs text-zinc-500 py-4 text-center">
              No hay cuotas futuras programadas.
            </div>
          )}
        </div>
      </div>

      {/* 3. Gastos Fijos del Mes */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-3 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
            Gastos Fijos del Mes ({gastosFijos.length})
          </h3>
        </div>

        <div className="space-y-2">
          {gastosFijos.length > 0 ? (
            gastosFijos.map((g, idx) => {
              const rowIdx = g.rowIndex ?? (idx + 1);
              return (
                <div key={rowIdx} className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-3">
                  <div className="flex flex-col truncate">
                    <span className="text-xs font-semibold text-zinc-200 truncate">{g.concepto}</span>
                    <span className="text-[10px] text-zinc-400">{g.categoria} • Cuenta: {g.cuenta}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-zinc-100 tabular-nums">
                      {privacyMode ? '••••' : `€ ${g.monto.toLocaleString('es-IT')}`}
                    </span>
                    <button
                      onClick={() => handlePagarGastoFijo(g, idx)}
                      disabled={loadingAction}
                      className="px-3 py-1.5 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/30 text-[var(--accent-bright)] text-xs font-bold flex items-center gap-1 hover:bg-[var(--accent)]/20"
                    >
                      <Check className="w-3 h-3" />
                      Pagar
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-xs text-zinc-500 py-4 text-center">
              No hay gastos fijos configurados.
            </div>
          )}
        </div>
      </div>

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
