'use client';

import { useState, useEffect } from 'react';
import { AppData, QUICK_CHIPS_DEFAULT, QuickChip } from '@/config/constants';
import { callGas, addLog } from '@/services/api';
import { 
  ArrowDownLeft, ArrowUpRight, Repeat, Calendar, User, CreditCard, 
  ShoppingCart, Coffee, Utensils, Bus, Pill, Check, Sparkles 
} from 'lucide-react';

interface CargarViewProps {
  appData: AppData | null;
  onRefresh: () => void;
  activeProfile: 'VN' | 'VA' | 'ALL';
}

export function CargarView({ appData, onRefresh, activeProfile }: CargarViewProps) {
  const [tipo, setTipo] = useState<'Egreso' | 'Ingreso' | 'Transferencia'>('Egreso');
  const [monto, setMonto] = useState('');
  const [persona, setPersona] = useState<'VALENTIN' | 'VALENTINA'>(
    activeProfile === 'VA' ? 'VALENTINA' : 'VALENTIN'
  );
  const [cuentaId, setCuentaId] = useState('BBVA_VA');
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

  // Sync persona if profile changes
  useEffect(() => {
    if (activeProfile === 'VA') setPersona('VALENTINA');
    if (activeProfile === 'VN') setPersona('VALENTIN');
  }, [activeProfile]);

  // Default category for Ingreso
  useEffect(() => {
    if (tipo === 'Ingreso') {
      setCategoria('Sueldo');
    } else if (tipo === 'Egreso' && categoria === 'Sueldo') {
      setCategoria('Supermercado');
    }
  }, [tipo]);

  const cuentas = appData?.cuentas || [
    { id: 'BBVA_VA', nombre: 'BBVA Principal', persona: 'VALENTIN', tipo: 'Banco', activa: true },
    { id: 'WISE_VA', nombre: 'Wise Multidivisa', persona: 'VALENTIN', tipo: 'Fintech', activa: true },
    { id: 'POSTE_VALE', nombre: 'Postepay Valentina', persona: 'VALENTINA', tipo: 'Tarjeta', activa: true },
  ];

  const categorias = appData?.categorias?.length ? appData.categorias : [
    'Supermercado', 'Ocio y Cafetería', 'Restaurantes', 'Transporte', 'Salud y Farmacia', 
    'Sueldo', 'Alquiler', 'Servicios', 'Suscripciones', 'Otros'
  ];

  const cuentasFiltradas = cuentas.filter(c => c.persona === persona || c.persona === 'ALL' || !c.persona);

  const handleChipClick = (chip: QuickChip) => {
    navigator.vibrate?.(15);
    setCategoria(chip.categoria);
    setDescripcion(chip.label);
    addLog('INFO', `Chip rápido seleccionado: ${chip.label}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!monto || parseFloat(monto) <= 0) {
      alert('Ingresá un monto válido');
      return;
    }

    navigator.vibrate?.(30);
    setLoading(true);

    try {
      const payload: any = {
        tipo,
        persona,
        cuentaId,
        categoria,
        descripcion: descripcion || categoria,
        monto: parseFloat(monto),
        fecha,
        estado: 'Confirmado',
      };

      if (tipo === 'Transferencia') {
        payload.cuentaDestinoId = cuentaDestinoId || cuentasFiltradas[0]?.id;
        payload.comision = comision ? parseFloat(comision) : 0;
      }

      if (esCuotas && tipo === 'Egreso') {
        payload.cuotasTotales = parseInt(cuotasTotales) || 1;
        payload.cuotaActual = parseInt(cuotaInicio) || 1;
        payload.modoCuota = modoCuota;
      }

      await callGas('add_transaction', payload);
      addLog('SUCCESS', `Transacción registrada: ${tipo} €${monto}`);

      setToast('¡Movimiento guardado con éxito!');
      setTimeout(() => setToast(null), 3000);

      // Reset
      setMonto('');
      setDescripcion('');
      setEsCuotas(false);
      onRefresh();
    } catch (err: any) {
      addLog('ERROR', `Error al guardar movimiento: ${err.message}`);
      alert(`Error al guardar: ${err.message}`);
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
          { id: 'Ingreso', label: 'Ingreso', icon: ArrowUpRight, color: 'text-emerald-400' },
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
              <Sparkles className="w-3 h-3 text-emerald-400" />
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-5 shadow-xl">
        {/* Large Amount Centered */}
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
              { id: 'VALENTIN', label: 'Valentín' },
              { id: 'VALENTINA', label: 'Valentina' },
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
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-sm'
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

        {/* 2x2 Accounts Grid */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-zinc-400">
            {tipo === 'Transferencia' ? 'Cuenta Origen' : 'Cuenta / Banco'}
          </label>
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
                      ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm'
                      : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <span className={`text-xs font-bold ${selected ? 'text-emerald-400' : 'text-zinc-200'}`}>
                    {c.nombre}
                  </span>
                  <span className="text-[10px] text-zinc-500">{c.tipo}</span>
                </button>
              );
            })}
          </div>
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
            placeholder="Ej. Compra semanal en Esselunga"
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
                  esCuotas ? 'bg-emerald-500 justify-end' : 'bg-zinc-800 justify-start'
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
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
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
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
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
          className="w-full py-3.5 rounded-2xl bg-emerald-500 text-zinc-950 font-bold text-sm shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:bg-emerald-400 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          {loading ? 'Guardando...' : 'Registrar Movimiento'}
        </button>
      </form>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-zinc-950 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-bottom-5">
          <Check className="w-4 h-4 font-black" />
          {toast}
        </div>
      )}
    </div>
  );
}
