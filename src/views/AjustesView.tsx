'use client';

import { useState, useRef } from 'react';
import { PERFILES } from '@/config/constants';
import { changePin, addLog, callGas } from '@/services/api';
import { User, Lock, Eye, EyeOff, Wrench, Check, Camera, Users } from 'lucide-react';

interface AjustesViewProps {
  currentProfile: 'VN' | 'VA' | 'ALL';
  onSelectProfileClick: () => void;
  privacyMode: boolean;
  onTogglePrivacy: () => void;
  onOpenDebug: () => void;
  avatars: Record<string, string>;
  onAvatarUpdated: (profile: string, base64: string) => void;
}

export function AjustesView({
  currentProfile,
  onSelectProfileClick,
  privacyMode,
  onTogglePrivacy,
  onOpenDebug,
  avatars,
  onAvatarUpdated,
}: AjustesViewProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [loadingPin, setLoadingPin] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fileInputVNRef = useRef<HTMLInputElement>(null);
  const fileInputVARef = useRef<HTMLInputElement>(null);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleImageChange = (
    profileKey: 'VN' | 'VA',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const size = Math.min(img.width, img.height);
        const startX = (img.width - size) / 2;
        const startY = (img.height - size) / 2;

        ctx.drawImage(img, startX, startY, size, size, 0, 0, 128, 128);

        const base64Data = canvas.toDataURL('image/jpeg', 0.72);
        onAvatarUpdated(profileKey, base64Data);
        addLog('SUCCESS', `Avatar actualizado para ${profileKey}`);
        showToastMsg('Foto actualizada con éxito');

        callGas('save_avatar', { profile: profileKey, image_base64: base64Data }).catch(
          (err) => {
            addLog('WARN', `No se pudo sincronizar avatar con GAS: ${err.message}`);
          }
        );
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleChangePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPin || !newPin || newPin.length < 4) {
      showToastMsg('Ingresá un PIN válido (mínimo 4 dígitos)');
      return;
    }

    setLoadingPin(true);
    try {
      await changePin(currentPin, newPin);
      addLog('SUCCESS', 'PIN cambiado correctamente');
      showToastMsg('¡PIN actualizado con éxito!');
      setCurrentPin('');
      setNewPin('');
    } catch (err: any) {
      addLog('ERROR', `Error al cambiar PIN: ${err.message}`);
      showToastMsg(`Error: ${err.message}`);
    } finally {
      setLoadingPin(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-32 animate-in fade-in duration-200">
      {/* Hidden file inputs */}
      <input
        ref={fileInputVNRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImageChange('VN', e)}
      />
      <input
        ref={fileInputVARef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImageChange('VA', e)}
      />

      {/* Perfil Activo & Selector */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent)]/10 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent-bright)] font-bold text-lg overflow-hidden">
            {avatars[currentProfile] || PERFILES[currentProfile] ? (
              <img
                src={avatars[currentProfile]}
                alt=""
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : null}
            {!avatars[currentProfile] && PERFILES[currentProfile]?.iniciales}
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider">Perfil Activo</span>
            <span className="text-sm font-bold text-zinc-100">
              {PERFILES[currentProfile]?.nombre || currentProfile}
            </span>
          </div>
        </div>
        <button
          onClick={onSelectProfileClick}
          className="px-3.5 py-2 rounded-2xl bg-zinc-800 border border-zinc-700/60 text-xs font-bold text-zinc-200 hover:bg-zinc-700 active:scale-95 transition-all flex items-center gap-1.5"
        >
          <Users className="w-3.5 h-3.5 text-[var(--accent)]" />
          Cambiar Usuario
        </button>
      </div>

      {/* Fotos de Perfil (Valentín y Valentina) con compresor 128x128 */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <Camera className="w-3.5 h-3.5 text-[var(--accent)]" />
          Fotos de Perfil (128x128)
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {/* Valentín */}
          <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col items-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden flex items-center justify-center text-zinc-400 font-bold relative group">
              {avatars['VN'] ? (
                <img src={avatars['VN']} alt="Valentín" className="w-full h-full object-cover" />
              ) : (
                <User className="w-6 h-6 text-emerald-400" />
              )}
            </div>
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-zinc-200">Valentín</span>
              <button
                onClick={() => fileInputVNRef.current?.click()}
                className="mt-2 px-3 py-1.5 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/30 text-[var(--accent-bright)] text-[11px] font-bold hover:bg-[var(--accent)]/20 active:scale-95 transition-all"
              >
                Cambiar foto
              </button>
            </div>
          </div>

          {/* Valentina */}
          <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col items-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden flex items-center justify-center text-zinc-400 font-bold relative group">
              {avatars['VA'] ? (
                <img src={avatars['VA']} alt="Valentina" className="w-full h-full object-cover" />
              ) : (
                <User className="w-6 h-6 text-purple-400" />
              )}
            </div>
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-zinc-200">Valentina</span>
              <button
                onClick={() => fileInputVARef.current?.click()}
                className="mt-2 px-3 py-1.5 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/30 text-[var(--accent-bright)] text-[11px] font-bold hover:bg-[var(--accent)]/20 active:scale-95 transition-all"
              >
                Cambiar foto
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modo Privacidad Toggle */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-zinc-800 border border-zinc-700/50 flex items-center justify-center text-[var(--accent-bright)]">
            {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-zinc-200">Modo Privacidad</span>
            <span className="text-[10px] text-zinc-400">Oculta montos y saldos en la interfaz</span>
          </div>
        </div>
        <button
          onClick={onTogglePrivacy}
          className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center ${
            privacyMode ? 'bg-[var(--accent)] justify-end' : 'bg-zinc-800 justify-start'
          }`}
        >
          <div className="w-4 h-4 rounded-full bg-white shadow-md" />
        </button>
      </div>

      {/* Formulario Cambiar PIN */}
      <form onSubmit={handleChangePinSubmit} className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-4 shadow-xl">
        <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
          Cambiar PIN de Acceso
        </h3>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-zinc-400">PIN Actual</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="••••"
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value)}
              className="px-3.5 py-2.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-zinc-400">Nuevo PIN (mínimo 4 dígitos)</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="••••"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              className="px-3.5 py-2.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loadingPin}
          className="w-full py-3 rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-xs shadow-md hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {loadingPin ? 'Actualizando PIN...' : 'Actualizar PIN'}
        </button>
      </form>

      {/* Acceso al modal de Diagnóstico */}
      <div className="p-5 rounded-3xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-zinc-800 border border-zinc-700/50 flex items-center justify-center text-[var(--accent-bright)]">
            <Wrench className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-zinc-200">Diagnóstico y Logs</span>
            <span className="text-[10px] text-zinc-400">Inspecciona registros y caché local</span>
          </div>
        </div>
        <button
          onClick={onOpenDebug}
          className="px-3.5 py-2 rounded-2xl bg-zinc-800 border border-zinc-700/60 text-xs font-bold text-zinc-200 hover:bg-zinc-700 active:scale-95 transition-all"
        >
          Abrir Debug
        </button>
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
