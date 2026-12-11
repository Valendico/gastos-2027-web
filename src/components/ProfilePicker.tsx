'client';

import { useRef } from 'react';
import { PERFILES } from '@/config/constants';
import { callGas, addLog } from '@/services/api';
import { Camera, Check, Users } from 'lucide-react';

interface ProfilePickerProps {
  currentProfile: 'VN' | 'VA' | 'ALL';
  onSelectProfile: (profile: 'VN' | 'VA' | 'ALL') => void;
  avatars: Record<string, string>;
  onAvatarUpdated: (profile: string, base64: string) => void;
}

export function ProfilePicker({
  currentProfile,
  onSelectProfile,
  avatars,
  onAvatarUpdated,
}: ProfilePickerProps) {
  const fileInputRefVN = useRef<HTMLInputElement>(null);
  const fileInputRefVA = useRef<HTMLInputElement>(null);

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

        callGas('save_avatar', { profile: profileKey, image_base64: base64Data }).catch(
          (err) => {
            addLog('WARN', `No se pudo sincronizar avatar con GAS: ${err.message}`);
          }
        );
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#09090B] flex flex-col items-center justify-center p-6 select-none animate-in fade-in duration-300">
      <div className="w-full max-w-md flex flex-col items-center">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100 mb-2">
          ¿Quién sos?
        </h1>
        <p className="text-sm text-zinc-400 mb-10 text-center">
          Seleccioná tu perfil para gestionar los gastos
        </p>

        <div className="grid grid-cols-2 gap-5 w-full mb-6">
          {(['VN', 'VA'] as const).map((key) => {
            const perfil = PERFILES[key];
            const isSelected = currentProfile === key;
            const avatar = avatars[key];
            const fileInputRef = key === 'VN' ? fileInputRefVN : fileInputRefVA;

            return (
              <div
                key={key}
                onClick={() => onSelectProfile(key)}
                className={`relative group cursor-pointer flex flex-col items-center p-6 rounded-3xl border transition-all duration-300 ${
                  isSelected
                    ? 'bg-zinc-900 border-emerald-500/50 shadow-[0_0_25px_rgba(16,185,129,0.15)] scale-[1.02]'
                    : 'bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-900 hover:border-zinc-700'
                }`}
              >
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden mb-4 shadow-inner flex items-center justify-center bg-zinc-800 border border-zinc-700/50">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={perfil.nombre}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className={`w-full h-full bg-gradient-to-br ${perfil.degradado} flex items-center justify-center text-2xl font-black text-white`}
                    >
                      {perfil.iniciales}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="absolute bottom-1 right-1 p-2 rounded-xl bg-black/70 backdrop-blur-md text-white border border-white/20 hover:bg-black transition-all shadow-lg"
                    title="Cambiar foto"
                  >
                    <Camera className="w-4 h-4 text-zinc-200" />
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageChange(key, e)}
                  />
                </div>

                <span className="text-base font-bold text-zinc-100 mb-1">
                  {perfil.nombre}
                </span>
                <span className="text-xs text-zinc-400">{perfil.iniciales}</span>

                {isSelected && (
                  <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-md">
                    <Check className="w-3.5 h-3.5 text-zinc-950 font-bold" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={() => onSelectProfile('ALL')}
          className={`w-full flex items-center justify-center gap-3 p-4 rounded-2xl border transition-all duration-300 ${
            currentProfile === 'ALL'
              ? 'bg-zinc-900 border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
              : 'bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-900 hover:border-zinc-700'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center text-white">
            <Users className="w-5 h-5" />
          </div>
          <div className="flex flex-col items-start">
            <span className="text-sm font-bold text-zinc-100">
              {PERFILES.ALL.nombre}
            </span>
            <span className="text-xs text-zinc-400">Vista consolidada familiar</span>
          </div>
          {currentProfile === 'ALL' && (
            <div className="ml-auto w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
              <Check className="w-3 h-3 text-zinc-950 font-bold" />
            </div>
          )}
        </button>
      </div>
    </div>
  );
}
