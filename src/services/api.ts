import { AppData } from '@/config/constants';

const CACHE_KEY = 'gastos_cache_v6';
const LOGS_KEY = 'gastos_logs_v6';

export interface LogItem {
  timestamp: string;
  nivel: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  mensaje: string;
}

export function addLog(nivel: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS', mensaje: string) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    const logs: LogItem[] = raw ? JSON.parse(raw) : [];
    const nuevoLog: LogItem = {
      timestamp: new Date().toLocaleTimeString('es-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      nivel,
      mensaje,
    };
    logs.unshift(nuevoLog);
    if (logs.length > 25) {
      logs.length = 25;
    }
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  } catch (e) {
    console.error('Error guardando log:', e);
  }
}

export function getLogs(): LogItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function callGas<T = any>(action: string, payload: Record<string, any> = {}): Promise<T> {
  addLog('INFO', `Llamando GAS: ${action}`);
  try {
    const res = await fetch('/api/gas', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action, ...payload }),
    });

    const json = await res.json();

    if (!res.ok || json.status === 'error') {
      const errMessage = json.message || `Error HTTP ${res.status}`;
      addLog('ERROR', `Fallo en ${action}: ${errMessage}`);
      throw new Error(errMessage);
    }

    addLog('SUCCESS', `Acción exitosa: ${action}`);
    return json.data !== undefined ? json.data : json;
  } catch (error: any) {
    addLog('ERROR', `Excepción en ${action}: ${error.message}`);
    throw error;
  }
}

export async function changePin(currentPin: string, newPin: string): Promise<any> {
  return callGas('change_pin', { current_pin: currentPin, new_pin: newPin });
}

export async function verifyPin(pin: string): Promise<boolean> {
  const res = await callGas<unknown>('verify_pin', { pin });
  if (res === true || res === 'true') return true;
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    if (
      obj.valid === true ||
      obj.success === true ||
      obj.status === 'success'
    ) {
      return true;
    }
    if (obj.data) {
      if (obj.data === true) return true;
      if (typeof obj.data === 'object' && obj.data !== null) {
        const dataObj = obj.data as Record<string, unknown>;
        if (dataObj.valid === true || dataObj.success === true) {
          return true;
        }
      }
    }
  }
  return false;
}

export function getCachedAppData(): AppData | null {
  if (typeof window === 'undefined') return null;
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    const parsed = JSON.parse(cached);
    return parsed.data || null;
  } catch {
    return null;
  }
}

export function setCachedAppData(data: AppData) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        timestamp: Date.now(),
        data,
      })
    );
  } catch (e) {
    console.error('Error guardando caché:', e);
  }
}
