'use client';

import { useState } from 'react';
import { AppData } from '@/config/constants';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Calendar, ArrowRight, Layers } from 'lucide-react';

interface DashboardViewProps {
  appData: AppData | null;
  activeProfile: 'VN' | 'VA' | 'ALL';
  onProfileChange: (p: 'VN' | 'VA' | 'ALL') => void;
  privacyMode: boolean;
}

const COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#EC4899', '#6366F1'];

export function DashboardView({ appData, activeProfile, onProfileChange, privacyMode }: DashboardViewProps) {
  const [currentMonth, setCurrentMonth] = useState('2026-12');

  const handleProfileSwitch = (p: 'VN' | 'VA' | 'ALL') => {
    onProfileChange(p);
    document.documentElement.setAttribute('data-theme', p);
  };

  const resumen = appData?.resumenMensual || {
    ingresos: 320000,
    egresos: 171500,
    balance: 148500,
    ahorroPorcentaje: 46.4,
  };

  // Exclude "Sueldo" from expenses for category breakdown
  const movimientosMes = (appData?.movimientos || []).filter(m => m.mesContable === currentMonth || true);
  const egresosCategoriaMap: Record<string, number> = {};
  
  movimientosMes.forEach(m => {
    if (m.tipo === 'Egreso' && m.categoria !== 'Sueldo') {
      egresosCategoriaMap[m.categoria] = (egresosCategoriaMap[m.categoria] || 0) + m.monto;
    }
  });

  const pieData = Object.keys(egresosCategoriaMap).length > 0 
    ? Object.keys(egresosCategoriaMap).map(cat => ({ name: cat, value: egresosCategoriaMap[cat] }))
    : [
        { name: 'Supermercado', value: 450 },
        { name: 'Restaurantes', value: 280 },
        { name: 'Transporte', value: 150 },
        { name: 'Servicios', value: 320 },
      ];

  const barData = [
    { mes: 'Jul', ingresos: 3100, egresos: 1800 },
    { mes: 'Ago', ingresos: 3200, egresos: 1950 },
    { mes: 'Sep', ingresos: 3150, egresos: 1700 },
    { mes: 'Oct', ingresos: 3300, egresos: 2100 },
    { mes: 'Nov', ingresos: 3200, egresos: 1850 },
    { mes: 'Dic', ingresos: 3200, egresos: 1715 },
  ];

  // Cuotas agrupadas por grupoId
  const cuotasList = appData?.cuotasComprometidas || [];
  const cuotasAgrupadas: Record<string, any[]> = {};
  cuotasList.forEach(c => {
    const gid = c.grupoId || c.id;
    if (!cuotasAgrupadas[gid]) cuotasAgrupadas[gid] = [];
    cuotasAgrupadas[gid].push(c);
  });

  return (
    <div className="flex flex-col gap-5 pb-32 animate-in fade-in duration-200">
      {/* Profile switch tabs & Month selector */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-3 p-1 rounded-2xl bg-zinc-900 border border-zinc-800">
          {[
            { id: 'VN', label: 'Valentín' },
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
                    ? 'bg-zinc-800 text-zinc-100 shadow-sm border border-zinc-700/60'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Month selector */}
        <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-zinc-900/70 border border-zinc-800">
          <button className="text-xs text-zinc-400 hover:text-zinc-200 font-medium">‹ Anterior</button>
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-200">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>Diciembre 2026</span>
          </div>
          <button className="text-xs text-zinc-400 hover:text-zinc-200 font-medium">Siguiente ›</button>
        </div>
      </div>

      {/* Flujo del Mes Card */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 shadow-xl flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Flujo del Mes
          </span>
          <span className="text-xs font-mono text-emerald-400 font-bold">
            {resumen.ahorroPorcentaje}% Ahorro
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col">
            <span className="text-[11px] text-zinc-400">Ingresos</span>
            <span className="text-base font-bold text-emerald-400 tabular-nums">
              {privacyMode ? '••••' : `€ ${resumen.ingresos.toLocaleString('es-IT')}`}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] text-zinc-400">Egresos</span>
            <span className="text-base font-bold text-rose-400 tabular-nums">
              {privacyMode ? '••••' : `€ ${resumen.egresos.toLocaleString('es-IT')}`}
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="flex flex-col gap-1.5 pt-2 border-t border-zinc-800/80">
          <div className="flex justify-between text-[11px] text-zinc-400">
            <span>Disponible</span>
            <span className="text-zinc-200 font-bold tabular-nums">
              {privacyMode ? '••••' : `€ ${resumen.balance.toLocaleString('es-IT')}`}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-emerald-400 rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(5, (resumen.egresos / (resumen.ingresos || 1)) * 100))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Donut Chart: Gastos por Categoría */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Gastos por Categoría
        </h3>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={4}
                dataKey="value"
              >
                {pieData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#141418', borderColor: '#27272A', borderRadius: '12px' }}
                itemStyle={{ color: '#FAFAFA', fontSize: '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800/60">
          {pieData.map((item, idx) => (
            <div key={item.name} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
              <span className="text-xs text-zinc-300 truncate">{item.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bar Chart: Ingresos vs Egresos 6 Meses */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Evolución Semestral
        </h3>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData}>
              <XAxis dataKey="mes" stroke="#71717A" fontSize={11} tickLine={false} />
              <YAxis stroke="#71717A" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#141418', borderColor: '#27272A', borderRadius: '12px' }}
                itemStyle={{ color: '#FAFAFA', fontSize: '12px' }}
              />
              <Bar dataKey="ingresos" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="egresos" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cuotas Activas Agrupadas */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-3 shadow-xl">
        <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-emerald-400" />
          Cuotas y Compromisos Activos
        </h3>
        <div className="space-y-3">
          {Object.keys(cuotasAgrupadas).length > 0 ? (
            Object.keys(cuotasAgrupadas).slice(0, 3).map((gid) => {
              const grupo = cuotasAgrupadas[gid];
              const primero = grupo[0];
              const pagadas = grupo.filter(c => c.estado === 'Confirmado' || new Date(c.fecha) <= new Date()).length;
              const totales = grupo.length;
              const restante = grupo.reduce((acc, c) => c.estado !== 'Confirmado' ? acc + c.monto : acc, 0);

              return (
                <div key={gid} className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-200">{primero.descripcion}</span>
                    <span className="text-xs font-bold text-emerald-400 tabular-nums">
                      {privacyMode ? '••••' : `€ ${restante.toLocaleString('es-IT')}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>{pagadas} de {totales} cuotas pagadas</span>
                    <span className="font-mono text-zinc-500">{primero.categoria}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full"
                      style={{ width: `${(pagadas / totales) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-xs text-zinc-500 py-3 text-center">
              No hay compras en cuotas activas este mes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
