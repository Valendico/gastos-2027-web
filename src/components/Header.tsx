'client';

import { PERFILES } from '@/config/constants';
import { Eye, EyeOff, RefreshCw, Activity, ChevronDown } from 'lucide-react';

interface HeaderProps {
  activeProfile: 'VN' | 'VA' | 'ALL';
  onSelectProfileClick: () => void;
  privacyMode: boolean;
  onTogglePrivacy: () => void;
  onSync: () => void;
  isSyncing: boolean;
  onOpenDebug: () => void;
  avatars?: Record<string, string>;
}

export function Header({
  activeProfile,
  onSelectProfileClick,
  privacyMode,
  onTogglePrivacy,
  onSync,
  isSyncing,
  onOpenDebug,
  avatars = {},
}: HeaderProps) {
  const perfil = PERFILES[activeProfile];
  const avatar = avatars[activeProfile];

  return (
    <header className="sticky top-0 z-40 bg-[#09090B]/80 backdrop-blur-xl border-b border-zinc-800/80 px-4 py-3">
      <div className="max-w-md w-full mx-auto lg:max-w-5xl flex items-center justify-between">
        <button
          onClick={onSelectProfileClick}
          className="flex items-center gap-3 py-1.5 px-3 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all active:scale-95"
        >
          <div className="w-8 h-8 rounded-xl overflow-hidden flex items-center justify-center bg-zinc-800 border border-zinc-700/50">
            {avatar ? (
              <img src={avatar} alt={perfil.nombre} className="w-full h-full object-cover" />
            ) : (
              <div
                className={`w-full h-full bg-gradient-to-br ${perfil.degradado} flex items-center justify-center text-xs font-black text-white`}
              >
                {perfil.iniciales}
              </div>
            )}
          </div>

          <div className="flex flex-col items-start">
            <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1">
              {perfil.nombre}
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </span>
            <span className="text-[10px] text-zinc-400 tracking-wider font-mono">
              GASTOS 2027
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={onTogglePrivacy}
            className={`p-2.5 rounded-2xl border transition-all active:scale-95 ${
              privacyMode
                ? 'bg-[var(--accent)]/10 text-[var(--accent-bright)] border-[var(--accent)]/30'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
            }`}
            title={privacyMode ? 'Modo Privacidad activo' : 'Ocultar montos'}
          >
            {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          <button
            onClick={onSync}
            disabled={isSyncing}
            className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 active:scale-95 transition-all"
            title="Sincronizar datos"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-[var(--accent-bright)]' : ''}`} />
          </button>

          <button
            onClick={onOpenDebug}
            className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 active:scale-95 transition-all"
            title="Diagnóstico y Logs"
          >
            <Activity className="w-4 h-4 text-[var(--accent)]" />
          </button>
        </div>
      </div>
    </header>
  );
}
