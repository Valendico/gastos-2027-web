'use client';

import { useState, useEffect } from 'react';
import { AppData, QUICK_CHIPS_DEFAULT, QuickChip } from '@/config/constants';
import { callGas, addLog } from '@/services/api';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Repeat,
  Calendar,
  Check,
  Sparkles,
} from 'lucide-react';

interface CargarViewProps {
  appData: AppData | null;
  onRefresh: () => void;
  activeProfile: 'VN' | 'VA' | 'ALL';
}

export function CargarView({ appData, onRefresh, activeProfile }: CargarViewProps) {
  const [tipo, setTipo] = useState<'Egreso' | 'Ingreso' | 'Transferencia'>('Egreso');
  const [monto, setMonto] = useState('');
  const [persona, setPersona] = useState<'VN' | 'VA'>(
    activeProfile === 'VA' ? 'VA' : 'VN'
  );
  const [cuentaId, setCuentaId] = useState('');
  const [cuentaDestinoId, setCuentaDestinoId] = useState('');
  const [comision, setComision] = useState('');
  const [categoria, setCategoria] = useState('Supermercado');
  const [descripcion, setDescripcion] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);

  // Cuotas
  const [esCuotas, setEsCuotas] = useState(false);
  const [cuotasTotales, setCuotasTotales] = useState('3');
  const [cuotaInicio, setCuotaInicio] = useState('1');
  const [modoCuota, setModoCuota] = useState<'total' | 'porCuota'>('total');

  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeProfile === 'VA') setPersona('VA');
    if (activeProfile === 'VN') setPersona('VN');
  }, [activeProfile]);

  useEffect(() => {
    if (tipo === 'Ingreso') {
      setCategoria('Sueldo');
    } else if (tipo === 'Egreso' && categoria === 'Sueldo') {
      setCategoria('Supermercado');
    }
  }, [tipo]);

  const cuentas = appData?.cuentas || [];
  const categorias = appData?.categorias?.length
    ? appData.categorias
    : [
        'Supermercado',
        'Ocio y Cafetería',
        'Restaurantes',
        'Transporte',
        'Salud y Farmacia',
        'Sueldo',
        'Alquiler',
        'Servicios',
        'Suscripciones',
        'Otros',
      ];

  const cuentasFiltradas = cuentas.filter(
    (c) => c.persona === persona || c.persona === 'ALL'
  );

  useEffect(() => {
    if (cuentasFiltradas.length > 0 && (!cuentaId || !cuentasFiltradas.some((c) => c.id === cuentaId))) {
      setCuentaId(cuentasFiltradas[0].id);
    }
  }, [cuentasFiltradas, cuentaId]);

  const handleChipClick = (chip: QuickChip) => {
    navigator.vibrate?.(15);
    setCategoria(chip.categoria);
    setDescripcion(chip.label);
    addLog('INFO', `Chip rápido seleccionado: ${chip.label}`);
  };

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!monto || parseFloat(monto) <= 0) {
      showToastMsg('Ingresá un monto válido');
      return;
    }

    navigator.vibrate?.(30);
    setLoading(true);

    try {
      const payload: any = {
        tipo,
        persona,
        cuenta_id: cuentaId || cuentasFiltradas[0]?.id || '',
        categoria,
        descripcion: descripcion || categoria,
        monto: parseFloat(monto),
        fecha,
        estado: 'Confirmado',
      };

      if (tipo === 'Transferencia') {
        payload.cuenta_destino = cuentaDestinoId || cuentas[0]?.id || '';
        payload.comision = comision ? parseFloat(comision) : 0;
      }

      if (esCuotas && tipo === 'Egreso') {
        payload.cuotas_totales = parseInt(cuotasTotales) || 1;
        payload.cuota_inicial = parseInt(cuotaInicio) || 1;
        payload.modo_monto_cuota = modoCuota === 'porCuota' ? 'por_cuota' : 'total';
      }

      await callGas('add_transaction', payload);
      addLog('SUCCESS', `Transacción registrada: ${tipo} €${monto}`);

      showToastMsg('¡Movimiento guardado con éxito!');

      setMonto('');
      setDescripcion('');
      setEsCuotas(false);
      onRefresh();
    } catch (err: any) {
      addLog('ERROR', `Error al guardar movimiento: ${err.message}`);
      showToastMsg(`Error al guardar: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-32 animate-in fade-in duration-200">
      {/* Top Type Selector */}
      <div className="grid grid-cols-3 p-1 rounded-2xl bg-zinc-900 border border-zinc-800">
        {[
          { id: 'Egreso', label: 'Egreso', icon: ArrowDownLeft, color: 'text-rose-400' },
          { id: 'Ingreso', label: 'Ingreso', icon: ArrowUpRight, color: 'text-[var(--accent-bright)]' },
          { id: 'Transferencia', label: 'Transf.', icon: Repeat, color: 'text-blue-400' },
        ].map((t) => {
          const active = tipo === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => {
                navigator.vibrate?.(15);
                setTipo(t.id as any);
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                active
                  ? 'bg-zinc-800 text-zinc-100 shadow-md border border-zinc-700/60'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? t.color : ''}`} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Quick Chips */}
      {tipo === 'Egreso' && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {QUICK_CHIPS_DEFAULT.map((chip) => (
            <button
              key={chip.id}
              onClick={() => handleChipClick(chip)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-zinc-900/80 border border-zinc-800 text-xs font-medium text-zinc-300 whitespace-nowrap hover:bg-zinc-800 active:scale-95 transition-all shrink-0"
            >
              <Sparkles className="w-3 h-3 text-[var(--accent)]" />
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-5 shadow-xl">
        <div className="flex flex-col items-center justify-center py-4 border-b border-zinc-800/80">
          <span className="text-xs uppercase tracking-wider text-zinc-400 mb-1">Monto (€)</span>
          <div className="flex items-center justify-center gap-1">
            <span className="text-3xl font-bold text-zinc-400">€</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              className="text-4xl font-black bg-transparent text-center text-zinc-100 focus:outline-none w-48 tabular-nums placeholder:text-zinc-700"
              required
            />
          </div>
        </div>

        {/* Persona Selector */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-zinc-400">Persona</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'VN', label: 'Valentin' },
              { id: 'VA', label: 'Valentina' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  navigator.vibrate?.(10);
                  setPersona(p.id as any);
                }}
                className={`py-2.5 rounded-2xl text-xs font-bold border transition-all ${
                  persona === p.id
                    ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40 text-[var(--accent-bright)] shadow-sm'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Fecha y Categoría */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-zinc-400">Fecha</label>
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200">
              <Calendar className="w-3.5 h-3.5 text-zinc-400" />
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="bg-transparent focus:outline-none text-zinc-200 w-full"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-zinc-400">Categoría</label>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="px-3 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
            >
              {categorias.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Accounts Grid */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-zinc-400">
            {tipo === 'Transferencia' ? 'Cuenta Origen' : 'Cuenta / Banco'}
          </label>
          {cuentasFiltradas.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {cuentasFiltradas.map((c) => {
                const selected = cuentaId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCuentaId(c.id)}
                    className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition-all ${
                      selected
                        ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40 shadow-sm'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <span className={`text-xs font-bold ${selected ? 'text-[var(--accent-bright)]' : 'text-zinc-200'}`}>
                      {c.nombre}
                    </span>
                    <span className="text-[10px] text-zinc-500">{c.tipo}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-500 text-center">
              No hay cuentas configuradas para este perfil.
            </div>
          )}
        </div>

        {/* Transfer Destination & Commission */}
        {tipo === 'Transferencia' && (
          <div className="flex flex-col gap-3 p-3 rounded-2xl bg-zinc-950 border border-zinc-800">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-zinc-400">Cuenta Destino</label>
              <select
                value={cuentaDestinoId}
                onChange={(e) => setCuentaDestinoId(e.target.value)}
                className="px-3 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
              >
                {cuentas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.persona})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-zinc-400">Comisión (Opcional)</label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={comision}
                onChange={(e) => setComision(e.target.value)}
                className="px-3 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 focus:outline-none tabular-nums"
              />
            </div>
          </div>
        )}

        {/* Descripcion */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-zinc-400">Descripción (Opcional)</label>
          <input
            type="text"
            placeholder="Ej. Compra semanal"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className="px-3 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
          />
        </div>

        {/* Cuotas (Solo Egreso) */}
        {tipo === 'Egreso' && (
          <div className="flex flex-col gap-3 pt-2 border-t border-zinc-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-300">¿Es en cuotas?</span>
              <button
                type="button"
                onClick={() => setEsCuotas(!esCuotas)}
                className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center ${
                  esCuotas ? 'bg-[var(--accent)] justify-end' : 'bg-zinc-800 justify-start'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-md" />
              </button>
            </div>

            {esCuotas && (
              <div className="flex flex-col gap-3 p-3 rounded-2xl bg-zinc-950 border border-zinc-800">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-zinc-400">Total Cuotas</label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={cuotasTotales}
                      onChange={(e) => setCuotasTotales(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-zinc-400">Empieza en cuota Nº</label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={cuotaInicio}
                      onChange={(e) => setCuotaInicio(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModoCuota('total')}
                    className={`flex-1 py-2 rounded-xl text-[11px] font-bold border transition-all ${
                      modoCuota === 'total'
                        ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40 text-[var(--accent-bright)]'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    Monto Total
                  </button>
                  <button
                    type="button"
                    onClick={() => setModoCuota('porCuota')}
                    className={`flex-1 py-2 rounded-xl text-[11px] font-bold border transition-all ${
                      modoCuota === 'porCuota'
                        ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40 text-[var(--accent-bright)]'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    Monto por Cuota
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-sm shadow-[0_0_20px_var(--accent-glow)] hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          {loading ? 'Guardando...' : 'Registrar Movimiento'}
        </button>
      </form>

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
