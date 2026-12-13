'use client';

import { useState } from 'react';
import { AppData, Movimiento, normalizePersonKey } from '@/config/constants';
import {
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Calendar, Layers, TrendingUp, BarChart3, AreaChart as AreaIcon, ArrowUpRight, ArrowDownLeft, ChevronRight, PlusCircle } from 'lucide-react';

interface DashboardViewProps {
  appData: AppData | null;
  activeProfile: 'VN' | 'VA' | 'ALL';
  onProfileChange: (p: 'VN' | 'VA' | 'ALL') => void;
  privacyMode: boolean;
  onNavigateTab?: (tab: 'dashboard' | 'cargar' | 'saldos' | 'pendientes' | 'ajustes') => void;
}

const COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#6366F1'];

export function DashboardView({ appData, activeProfile, onProfileChange, privacyMode, onNavigateTab }: DashboardViewProps) {
  const [currentMonth] = useState('2026-12');
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');

  const handleProfileSwitch = (p: 'VN' | 'VA' | 'ALL') => {
    document.documentElement.setAttribute('data-theme', p);
    onProfileChange(p);
  };

  const hoy = appData?.hoy || new Date().toISOString().split('T')[0];
  const movimientos = appData?.movimientos || [];

  // Filter movements by profile using normalizePersonKey
  const movsFilteredByProfile = movimientos.filter((m) => {
    if (activeProfile === 'ALL') return true;
    return normalizePersonKey(m.persona) === activeProfile;
  });

  // Current month confirmed movements
  const movsMes = movsFilteredByProfile.filter(
    (m) => m.mesContable === currentMonth && m.estado === 'Confirmado'
  );

  const ingresos = movsMes
    .filter((m) => m.tipo === 'Ingreso')
    .reduce((acc, m) => acc + (m.monto || 0), 0);

  const egresos = movsMes
    .filter((m) => m.tipo === 'Egreso' || m.tipo === 'Comision')
    .reduce((acc, m) => acc + (m.monto || 0), 0);

  const balance = ingresos - egresos;
  const ahorroPorcentaje = ingresos > 0 ? Math.round(((ingresos - egresos) / ingresos) * 100) : 0;
  const porcentajeSueldo = ingresos > 0 ? Math.min(100, Math.round((egresos / ingresos) * 100)) : 0;

  const resumen = {
    ingresos,
    egresos,
    balance,
    ahorroPorcentaje,
  };

  // Últimos 5 movimientos del mes y perfil activo
  const ultimosMovimientos = [...movsMes]
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
    .slice(0, 5);

  // Gastos por Categoría
  const egresosCategoriaMap: Record<string, number> = {};
  movsMes.forEach((m) => {
    if (
      (m.tipo === 'Egreso' || m.tipo === 'Comision') &&
      m.categoria &&
      m.categoria.toLowerCase() !== 'sueldo'
    ) {
      egresosCategoriaMap[m.categoria] = (egresosCategoriaMap[m.categoria] || 0) + (m.monto || 0);
    }
  });

  const pieData = Object.keys(egresosCategoriaMap).map((cat) => ({
    name: cat,
    value: egresosCategoriaMap[cat],
  }));

  // Cuotas Activas
  const cuotasFuturas = movsFilteredByProfile.filter((m) => {
    const cuotasTot = m.cuotasTotales ?? (m as any).cuotas_totales ?? 1;
    return cuotasTot > 1;
  });

  const cuotasAgrupadas: Record<string, Movimiento[]> = {};
  cuotasFuturas.forEach((c) => {
    const gid = c.grupoId || c.id;
    if (!cuotasAgrupadas[gid]) cuotasAgrupadas[gid] = [];
    cuotasAgrupadas[gid].push(c);
  });

  // Evolución Semestral
  const allMonthsSet = new Set<string>();
  movsFilteredByProfile.forEach((m) => {
    if (m.mesContable) allMonthsSet.add(m.mesContable);
  });
  let sortedMonths = Array.from(allMonthsSet).sort();
  if (sortedMonths.length === 0) {
    sortedMonths = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
  }
  const meses = sortedMonths.slice(-6);

  const monthNames = ['', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const evolutionData = meses.map((mes) => {
    const movsMesEvol = movsFilteredByProfile.filter(
      (m) => m.mesContable === mes && m.estado === 'Confirmado'
    );
    const ing = movsMesEvol.filter((m) => m.tipo === 'Ingreso').reduce((a, b) => a + (b.monto || 0), 0);
    const egr = movsMesEvol
      .filter((m) => m.tipo === 'Egreso' || m.tipo === 'Comision')
      .reduce((a, b) => a + (b.monto || 0), 0);
    const parts = mes.split('-');
    const mNum = parts.length > 1 ? parseInt(parts[1], 10) : 12;
    const label = monthNames[mNum] || mes;
    return { mes: label, ingresos: ing, egresos: egr, balance: ing - egr };
  });

  const isEvolutionEmpty = evolutionData.every(
    (d) => d.ingresos === 0 && d.egresos === 0 && d.balance === 0
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-6 gap-5 pb-32 animate-in fade-in duration-200">
      {/* Profile switch tabs & Month selector (Span 2 cols) */}
      <div className="flex flex-col gap-3 lg:col-span-2">
        <div className="grid grid-cols-3 p-1 rounded-2xl bg-zinc-900 border border-zinc-800">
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

        {/* Month selector */}
        <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-zinc-900/70 border border-zinc-800">
          <button className="text-xs text-zinc-400 hover:text-zinc-200 font-medium">‹ Anterior</button>
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-200">
            <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Diciembre 2026</span>
          </div>
          <button className="text-xs text-zinc-400 hover:text-zinc-200 font-medium">Siguiente ›</button>
        </div>
      </div>

      {/* Hero Card estilo Spendly (Span 2 cols) */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-[var(--accent)]/20 via-zinc-900 to-zinc-950 border border-[var(--accent)]/30 shadow-2xl flex flex-col gap-5 lg:col-span-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-bright)]">
            Balance General
          </span>
          <span className="text-xs font-mono text-[var(--accent-bright)] font-bold px-2.5 py-1 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/25">
            {resumen.ahorroPorcentaje}% Ahorro
          </span>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <span className="text-xs text-zinc-400 font-medium">Balance neto actual</span>
            <div className="text-3xl font-black tracking-tight text-zinc-100 tabular-nums mt-0.5">
              {privacyMode ? '••••••' : `€ ${resumen.balance.toLocaleString('es-IT', { minimumFractionDigits: 2 })}`}
            </div>
          </div>

          {/* 2 mini-cápsulas oscuras translúcidas con flechas */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-zinc-950/60 backdrop-blur-md border border-zinc-800/80 px-3.5 py-2.5 rounded-2xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div className="flex flex-col truncate">
                <span className="text-[10px] uppercase font-semibold text-zinc-400">Ingresos</span>
                <span className="text-xs font-bold text-emerald-400 tabular-nums truncate">
                  {privacyMode ? '••••' : `€ ${resumen.ingresos.toLocaleString('es-IT')}`}
                </span>
              </div>
            </div>

            <div className="bg-zinc-950/60 backdrop-blur-md border border-zinc-800/80 px-3.5 py-2.5 rounded-2xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <div className="flex flex-col truncate">
                <span className="text-[10px] uppercase font-semibold text-zinc-400">Egresos</span>
                <span className="text-xs font-bold text-rose-400 tabular-nums truncate">
                  {privacyMode ? '••••' : `€ ${resumen.egresos.toLocaleString('es-IT')}`}
                </span>
              </div>
            </div>
          </div>

          {/* Barra de progreso del % del sueldo / ingreso consumido */}
          <div className="flex flex-col gap-1.5 pt-2 border-t border-zinc-800/60">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-medium">Consumo de ingresos</span>
              <span className="font-bold text-zinc-200 tabular-nums">{porcentajeSueldo}% consumido</span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden border border-zinc-800/80">
              <div
                className={`h-full rounded-full transition-all ${
                  porcentajeSueldo > 90 ? 'bg-rose-500' : porcentajeSueldo > 75 ? 'bg-amber-400' : 'bg-[var(--accent)]'
                }`}
                style={{ width: `${Math.min(100, porcentajeSueldo)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Donut Chart: Gastos por Categoría */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Gastos por Categoría
        </h3>
        {pieData.length > 0 ? (
          <>
            <div className="relative h-48 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={80}
                    stroke="none"
                    cornerRadius={8}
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
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] uppercase text-zinc-400 font-semibold tracking-wider">Total Gastos</span>
                <span className="text-sm font-black text-zinc-100 tabular-nums">
                  {privacyMode ? '••••' : `€ ${resumen.egresos.toLocaleString('es-IT')}`}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800/60">
              {pieData.map((item, idx) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="text-xs text-zinc-300 truncate">{item.name}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
            <span className="text-xs text-zinc-500">No hay gastos registrados en este período.</span>
            <button
              onClick={() => onNavigateTab?.('cargar')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[var(--accent)]/15 border border-[var(--accent)]/30 text-[var(--accent-bright)] text-xs font-bold hover:bg-[var(--accent)]/25 transition-all active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              + Cargar gasto
            </button>
          </div>
        )}
      </div>

      {/* Evolución Semestral con AreaChart / BarChart toggle */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-[var(--accent)]" />
            Evolución Semestral
          </h3>
          <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
            <button
              onClick={() => setChartType('area')}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                chartType === 'area'
                  ? 'bg-[var(--accent)] text-zinc-950 font-bold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Gráfico de Área"
            >
              <AreaIcon className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setChartType('bar')}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                chartType === 'bar'
                  ? 'bg-[var(--accent)] text-zinc-950 font-bold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Gráfico de Barras"
            >
              <BarChart3 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {isEvolutionEmpty ? (
          <div className="flex flex-col items-center justify-center py-12 text-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-zinc-800 flex items-center justify-center text-zinc-400">
              <TrendingUp className="w-5 h-5 opacity-50" />
            </div>
            <span className="text-xs text-zinc-400 font-medium">Sin registros semestrales suficientes</span>
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'area' ? (
                <AreaChart data={evolutionData}>
                  <defs>
                    <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="mes" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} hide={isEvolutionEmpty} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#141418', borderColor: '#27272A', borderRadius: '12px' }}
                    itemStyle={{ color: '#FAFAFA', fontSize: '12px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    stroke="var(--accent)"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorBalance)"
                  />
                </AreaChart>
              ) : (
                <BarChart data={evolutionData}>
                  <XAxis dataKey="mes" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} hide={isEvolutionEmpty} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#141418', borderColor: '#27272A', borderRadius: '12px' }}
                    itemStyle={{ color: '#FAFAFA', fontSize: '12px' }}
                  />
                  <Bar dataKey="balance" fill="var(--accent)" radius={[6, 6, 0, 0]} barSize={14} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Últimos movimientos (Span 2 cols) */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl lg:col-span-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-[var(--accent)]" />
            Últimos movimientos del mes
          </h3>
          <button
            onClick={() => onNavigateTab?.('saldos')}
            className="text-xs font-bold text-[var(--accent-bright)] hover:underline flex items-center gap-1"
          >
            Ver todos
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {ultimosMovimientos.length > 0 ? (
            ultimosMovimientos.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800/80 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 truncate">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                    m.tipo === 'Ingreso' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-300 border border-zinc-700/50'
                  }`}>
                    {m.tipo === 'Ingreso' ? '↓' : '↑'}
                  </div>
                  <div className="flex flex-col truncate">
                    <span className="text-xs font-semibold text-zinc-200 truncate">{m.descripcion}</span>
                    <span className="text-[10px] text-zinc-400">{m.categoria} • {m.fecha}</span>
                  </div>
                </div>

                <span className={`text-xs font-bold tabular-nums shrink-0 ${m.tipo === 'Ingreso' ? 'text-emerald-400' : 'text-zinc-100'}`}>
                  {privacyMode ? '••••' : `${m.tipo === 'Ingreso' ? '+' : '-'}€ ${m.monto.toLocaleString('es-IT')}`}
                </span>
              </div>
            ))
          ) : (
            <div className="text-xs text-zinc-500 py-6 text-center">
              No hay movimientos recientes este mes.
            </div>
          )}
        </div>
      </div>

      {/* Cuotas Activas Agrupadas (Span 2 cols) */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-3 shadow-xl lg:col-span-2">
        <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-[var(--accent)]" />
          Cuotas y Compromisos Activos
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Object.keys(cuotasAgrupadas).length > 0 ? (
            Object.keys(cuotasAgrupadas).slice(0, 4).map((gid) => {
              const grupo = cuotasAgrupadas[gid];
              const primero = grupo[0];
              const pagadas = grupo.filter(
                (c) => c.estado === 'Confirmado' || (c.fecha && c.fecha <= hoy)
              ).length;
              const totales = primero.cuotasTotales ?? (primero as any).cuotas_totales ?? grupo.length;
              const restante = grupo.reduce((acc, c) => {
                const isPaid = c.estado === 'Confirmado' || (c.fecha && c.fecha <= hoy);
                return isPaid ? acc : acc + (c.monto || 0);
              }, 0);

              return (
                <div key={gid} className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-200">{primero.descripcion}</span>
                    <span className="text-xs font-bold text-[var(--accent-bright)] tabular-nums">
                      {privacyMode ? '••••' : `€ ${restante.toLocaleString('es-IT')}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>{pagadas} de {totales} cuotas pagadas</span>
                    <span className="font-mono text-zinc-500">{primero.categoria}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] rounded-full"
                      style={{ width: `${totales > 0 ? (pagadas / totales) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-2 text-xs text-zinc-500 py-3 text-center">
              No hay compras en cuotas activas este mes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
