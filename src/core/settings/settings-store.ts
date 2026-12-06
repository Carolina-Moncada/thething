/**
 * Configurações do negócio — persistidas no IndexedDB (tabela `meta`),
 * com cache em Zustand para leitura síncrona pela UI.
 */
import { create } from 'zustand';
import { z } from 'zod';
import { getDb } from '../db';
import { DEFAULT_SETTINGS, type BusinessSettings, type ThemeMode } from '../types';

const META_KEY = 'settings.business';

export const businessSchema = z.object({
  nome: z.string().min(1, 'Informe o nome do negócio.'),
  cnpjCpf: z
    .string()
    .max(18, 'CNPJ/CPF muito longo.')
    .optional()
    .or(z.literal('')),
  telefone: z.string().max(20).optional().or(z.literal('')),
  endereco: z.string().max(200).optional().or(z.literal('')),
  logoDataUrl: z.string().nullable().optional(),
  tema: z.enum(['light', 'dark', 'system']),
});

export type BusinessFormData = z.infer<typeof businessSchema>;

interface SettingsState {
  settings: BusinessSettings;
  loaded: boolean;
  load: () => Promise<void>;
  update: (patch: Partial<BusinessSettings>) => Promise<void>;
  setModuleFlag: (moduleId: string, enabled: boolean) => Promise<void>;
  setTheme: (tema: ThemeMode) => Promise<void>;
}

function applyTheme(tema: ThemeMode): void {
  const root = document.documentElement;
  const dark =
    tema === 'dark' ||
    (tema === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', dark);
}

async function persist(settings: BusinessSettings): Promise<void> {
  await getDb().meta.put({ key: META_KEY, value: settings });
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,
  load: async () => {
    try {
      const row = await getDb().meta.get(META_KEY);
      const loaded: BusinessSettings = { ...DEFAULT_SETTINGS, ...(row?.value as BusinessSettings | undefined) };
      set({ settings: loaded, loaded: true });
      applyTheme(loaded.tema);
    } catch (err) {
      console.error('[settings] falha ao carregar:', err);
      set({ loaded: true });
    }
  },
  update: async (patch) => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    await persist(next);
    if (patch.tema) applyTheme(patch.tema);
  },
  setModuleFlag: async (moduleId, enabled) => {
    const s = get().settings;
    const next: BusinessSettings = { ...s, modules: { ...s.modules, [moduleId]: enabled } };
    set({ settings: next });
    await persist(next);
  },
  setTheme: async (tema) => {
    await get().update({ tema });
    applyTheme(tema);
  },
}));

// Reage a mudanças de preferência do sistema quando tema = system
window.matchMedia?.('(prefers-color-scheme: dark)')?.addEventListener?.('change', () => {
  const { settings } = useSettingsStore.getState();
  if (settings.tema === 'system') applyTheme('system');
});

export function getSettings(): BusinessSettings {
  return useSettingsStore.getState().settings;
}
