'client';

import { useState, useEffect } from 'react';
import { getLogs, LogItem } from '@/services/api';
import { AppData } from '@/config/constants';
import { X, Trash2, RefreshCw, Terminal } from 'lucide-react';

interface DebugModalProps {
  isOpen: boolean;
  onClose: () => void;
  appData: AppData | null;
  onClearCache: () => void;
  onRefreshData: () => void;
}

export function DebugModal({
  isOpen,
  onClose,
  appData,
  onClearCache,
  onRefreshData,
}: DebugModalProps) {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [lastSyncTime, setLastSyncTime] = useState<string>('Desconocida');

  useEffect(() => {
    if (isOpen) {
      setLogs(getLogs());
      try {
        const cached = localStorage.getItem('gastos_cache_v6');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.timestamp) {
            setLastSyncTime(new Date(parsed.timestamp).toLocaleTimeString('es-IT'));
          }
        }
      } catch {
        setLastSyncTime('N/A');
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const accountsCount = appData?.cuentas?.length || 0;
  const categoriesCount = appData?.categorias?.length || 0;
  const movementsCount = appData?.movimientos?.length || 0;
  const pendingCount = appData?.pendientes?.length || 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent-bright)]">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100">Panel de Diagnóstico</h2>
              <p className="text-[10px] text-zinc-400">Health Check & Mini Log</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
              Health Check en Vivo
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block mb-1">Cuentas Activas</span>
                <span className="text-lg font-bold text-zinc-100 tabular-nums">{accountsCount}</span>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block mb-1">Categorías</span>
                <span className="text-lg font-bold text-zinc-100 tabular-nums">{categoriesCount}</span>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block mb-1">Movimientos Totales</span>
                <span className="text-lg font-bold text-zinc-100 tabular-nums">{movementsCount}</span>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block mb-1">Pendientes / Fijos</span>
                <span className="text-lg font-bold text-[var(--accent-bright)] tabular-nums">{pendingCount}</span>
              </div>
            </div>
            <div className="mt-3 p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between">
              <span className="text-xs text-zinc-400">Última Sincronización Cache:</span>
              <span className="text-xs font-mono text-zinc-200">{lastSyncTime}</span>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => {
                onClearCache();
                setLogs(getLogs());
              }}
              className="flex-1 py-2.5 px-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-rose-500/20 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpiar Caché
            </button>
            <button
              onClick={() => {
                onRefreshData();
                setLogs(getLogs());
              }}
              className="flex-1 py-2.5 px-4 rounded-2xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent-bright)] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[var(--accent)]/20 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Forzar Recarga
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2 pt-2">
              <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Mini Log (Últimos 25 eventos)
              </h3>
              <button
                onClick={() => setLogs(getLogs())}
                className="text-[10px] text-[var(--accent-bright)] hover:underline"
              >
                Actualizar
              </button>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 max-h-48 overflow-y-auto space-y-2 font-mono text-[11px]">
              {logs.length === 0 ? (
                <p className="text-zinc-500 text-center py-4">No hay eventos registrados aún.</p>
              ) : (
                logs.map((log, index) => {
                  let badgeColor = 'text-zinc-400';
                  if (log.nivel === 'SUCCESS') badgeColor = 'text-[var(--accent-bright)]';
                  if (log.nivel === 'ERROR') badgeColor = 'text-rose-400';
                  if (log.nivel === 'WARN') badgeColor = 'text-amber-400';

                  return (
                    <div key={index} className="flex items-start gap-2 border-b border-zinc-800/50 pb-1.5 last:border-0">
                      <span className="text-zinc-500 text-[10px] shrink-0">{log.timestamp}</span>
                      <span className={`font-bold shrink-0 ${badgeColor}`}>[{log.nivel}]</span>
                      <span className="text-zinc-300 break-all">{log.mensaje}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
