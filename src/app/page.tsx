'use client';

import { useState, useEffect } from 'react';
import { PinGate, isPinAuthenticated } from '@/components/PinGate';
import { ProfilePicker } from '@/components/ProfilePicker';
import { Header } from '@/components/Header';
import { DebugModal } from '@/components/DebugModal';
import { DashboardView } from '@/views/DashboardView';
import { CargarView } from '@/views/CargarView';
import { SaldosView } from '@/views/SaldosView';
import { PendientesView } from '@/views/PendientesView';
import { AjustesView } from '@/views/AjustesView';
import { AppData, PERFILES } from '@/config/constants';
import { callGas, getCachedAppData, setCachedAppData, addLog } from '@/services/api';
import { LayoutDashboard, PlusCircle, Wallet, Clock, Settings } from 'lucide-react';

const PROFILE_KEY = 'gastos_profile_v6';
const AVATARS_KEY = 'gastos_avatars_v6';

export default function Home() {
  const [authenticated, setAuthenticated] = useState(false);
  const [activeProfile, setActiveProfile] = useState<'VN' | 'VA' | 'ALL'>('ALL');
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'cargar' | 'saldos' | 'pendientes' | 'ajustes'>('dashboard');
  const [showProfilePicker, setShowProfilePicker] = useState(false);
  const [showDebugModal, setShowDebugModal] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [appData, setAppData] = useState<AppData | null>(null);
  const [avatars, setAvatars] = useState<Record<string, string>>({});

  useEffect(() => {
    setAuthenticated(isPinAuthenticated());

    try {
      const savedProfile = localStorage.getItem(PROFILE_KEY) as 'VN' | 'VA' | 'ALL';
      if (savedProfile && ['VN', 'VA', 'ALL'].includes(savedProfile)) {
        setActiveProfile(savedProfile);
        document.documentElement.setAttribute('data-theme', savedProfile);
      } else {
        setShowProfilePicker(true);
      }

      const savedAvatars = localStorage.getItem(AVATARS_KEY);
      if (savedAvatars) {
        setAvatars(JSON.parse(savedAvatars));
      }
    } catch {}

    const cached = getCachedAppData();
    if (cached) {
      setAppData(cached);
    } else {
      loadAppData();
    }
  }, []);

  const handleSelectProfile = (profile: 'VN' | 'VA' | 'ALL') => {
    setActiveProfile(profile);
    localStorage.setItem(PROFILE_KEY, profile);
    document.documentElement.setAttribute('data-theme', profile);
    setShowProfilePicker(false);
    addLog('INFO', `Perfil cambiado a: ${PERFILES[profile].nombre}`);
  };

  const handleAvatarUpdated = (profile: string, base64: string) => {
    const updated = { ...avatars, [profile]: base64 };
    setAvatars(updated);
    localStorage.setItem(AVATARS_KEY, JSON.stringify(updated));
  };

  const loadAppData = async () => {
    setIsSyncing(true);
    try {
      const data = await callGas<AppData>('get_app_data');
      if (data) {
        setAppData(data);
        setCachedAppData(data);
        addLog('SUCCESS', 'Datos sincronizados correctamente desde GAS');
      }
    } catch (err: any) {
      addLog('WARN', `Error al sincronizar datos desde GAS: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearCache = () => {
    localStorage.removeItem('gastos_cache_v6');
    setAppData(null);
    addLog('INFO', 'Caché local limpiada');
  };

  if (!authenticated) {
    return <PinGate onAuthenticated={() => setAuthenticated(true)} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-zinc-100 select-none">
      <Header
        activeProfile={activeProfile}
        onSelectProfileClick={() => setShowProfilePicker(true)}
        privacyMode={privacyMode}
        onTogglePrivacy={() => setPrivacyMode(!privacyMode)}
        onSync={loadAppData}
        isSyncing={isSyncing}
        onOpenDebug={() => setShowDebugModal(true)}
        avatars={avatars}
      />

      <main className="flex-1 max-w-md w-full mx-auto lg:max-w-5xl px-4 flex flex-col pb-36">
        {currentTab === 'dashboard' && (
          <DashboardView
            appData={appData}
            activeProfile={activeProfile}
            onProfileChange={handleSelectProfile}
            privacyMode={privacyMode}
            onNavigateTab={setCurrentTab}
          />
        )}
        {currentTab === 'cargar' && (
          <CargarView
            appData={appData}
            onRefresh={loadAppData}
            activeProfile={activeProfile}
          />
        )}
        {currentTab === 'saldos' && (
          <SaldosView
            appData={appData}
            onRefresh={loadAppData}
            privacyMode={privacyMode}
            activeProfile={activeProfile}
            onProfileChange={handleSelectProfile}
            onNavigateTab={setCurrentTab}
          />
        )}
        {currentTab === 'pendientes' && (
          <PendientesView
            appData={appData}
            onRefresh={loadAppData}
            privacyMode={privacyMode}
          />
        )}
        {currentTab === 'ajustes' && (
          <AjustesView
            currentProfile={activeProfile}
            onSelectProfileClick={() => setShowProfilePicker(true)}
            privacyMode={privacyMode}
            onTogglePrivacy={() => setPrivacyMode(!privacyMode)}
            onOpenDebug={() => setShowDebugModal(true)}
            avatars={avatars}
            onAvatarUpdated={handleAvatarUpdated}
          />
        )}
      </main>

      {/* Floating Bottom Navigation Bar (5 cols) */}
      <nav className="fixed bottom-4 left-4 right-4 lg:left-1/2 lg:-translate-x-1/2 z-40 max-w-md lg:max-w-5xl w-full bg-zinc-950/90 backdrop-blur-2xl border border-zinc-800/80 rounded-3xl p-2 shadow-2xl grid grid-cols-5 items-center">
        {[
          { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
          { id: 'saldos', label: 'Billetera', icon: Wallet },
          { id: 'cargar', label: 'Cargar', icon: PlusCircle, isMain: true },
          { id: 'pendientes', label: 'Pendientes', icon: Clock },
          { id: 'ajustes', label: 'Ajustes', icon: Settings },
        ].map((tab) => {
          const active = currentTab === tab.id;
          const Icon = tab.icon;

          if (tab.isMain) {
            return (
              <div key={tab.id} className="flex justify-center">
                <button
                  onClick={() => {
                    navigator.vibrate?.(15);
                    setCurrentTab(tab.id as any);
                  }}
                  className="w-12 h-12 rounded-full bg-[var(--accent)] text-zinc-950 flex items-center justify-center shadow-[0_0_20px_var(--accent-glow)] hover:opacity-90 active:scale-95 transition-all -mt-5 border-2 border-zinc-950"
                  title={tab.label}
                >
                  <Icon className="w-6 h-6 stroke-[2.5]" />
                </button>
              </div>
            );
          }

          return (
            <button
              key={tab.id}
              onClick={() => {
                navigator.vibrate?.(15);
                setCurrentTab(tab.id as any);
              }}
              className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded-2xl transition-all relative ${
                active ? 'text-[var(--accent-bright)] font-bold bg-[var(--accent)]/15' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px]">{tab.label}</span>
              {active && (
                <span className="w-1 h-1 rounded-full bg-[var(--accent-bright)] absolute bottom-1" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {showProfilePicker && (
        <ProfilePicker
          currentProfile={activeProfile}
          onSelectProfile={handleSelectProfile}
          avatars={avatars}
          onAvatarUpdated={handleAvatarUpdated}
        />
      )}

      <DebugModal
        isOpen={showDebugModal}
        onClose={() => setShowDebugModal(false)}
        appData={appData}
        onClearCache={handleClearCache}
        onRefreshData={loadAppData}
      />
    </div>
  );
}
