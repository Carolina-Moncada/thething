/**
 * Tela de Configurações do negócio + ativação/desativação de módulos.
 */
import { useState } from 'react';
import { useSettingsStore, businessSchema } from '../settings/settings-store';
import { registry } from '../module-registry';
import { toast } from '../ui/toast-store';
import { Button, Card, Field, TextInput, Select, PageHeader, Badge } from '../ui/components';
import { Icon } from '../ui/icons';
import { eventBus } from '../event-bus';

async function compressImage(file: File, max = 256): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    r.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Imagem inválida.'));
    i.src = dataUrl;
  });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível neste navegador.');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.85);
}

export function SettingsPage(): JSX.Element {
  const { settings, update, setModuleFlag } = useSettingsStore();
  const [form, setForm] = useState({
    nome: settings.nome,
    cnpjCpf: settings.cnpjCpf,
    telefone: settings.telefone,
    endereco: settings.endereco,
    tema: settings.tema,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = async () => {
    const parsed = businessSchema.safeParse(form);
    if (!parsed.success) {
      const e: Record<string, string> = {};
      for (const issue of parsed.error.issues) e[String(issue.path[0])] = issue.message;
      setErrors(e);
      toast('Corrija os campos destacados.', 'error');
      return;
    }
    setErrors({});
    await update(parsed.data);
    toast('Configurações salvas.', 'success');
  };

  const pickLogo = async (f: File | undefined) => {
    if (!f) return;
    try {
      const url = await compressImage(f);
      await update({ logoDataUrl: url });
      toast('Logo atualizado.', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  };

  const toggleModule = async (id: string, enable: boolean) => {
    try {
      if (enable) {
        await registry.enable(id);
        await setModuleFlag(id, true);
        eventBus.emit('modulo.habilitado', { moduleId: id, enabled: true }, 'core');
      } else {
        await registry.disable(id); // valida dependências antes
        await setModuleFlag(id, false);
        eventBus.emit('modulo.desabilitado', { moduleId: id, enabled: false }, 'core');
      }
      window.dispatchEvent(new Event('modules-changed'));
      toast(
        enable
          ? `Módulo "${registry.get(id)?.name}" habilitado.`
          : `Módulo "${registry.get(id)?.name}" desabilitado. Os dados foram preservados.`,
        'success'
      );
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  };

  const modules = registry.list();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Configurações" subtitle="Dados do seu negócio — tudo fica salvo neste aparelho." />

      <Card title="Negócio" className="mb-4">
        <Field label="Nome do negócio" htmlFor="nome" error={errors.nome}>
          <TextInput id="nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
        </Field>
        <Field label="CNPJ / CPF (opcional)" htmlFor="doc">
          <TextInput
            id="doc"
            inputMode="numeric"
            value={form.cnpjCpf}
            onChange={(e) => setForm({ ...form, cnpjCpf: e.target.value })}
          />
        </Field>
        <Field label="Telefone (opcional)" htmlFor="tel">
          <TextInput
            id="tel"
            type="tel"
            value={form.telefone}
            onChange={(e) => setForm({ ...form, telefone: e.target.value })}
          />
        </Field>
        <Field label="Endereço (opcional)" htmlFor="end">
          <TextInput id="end" value={form.endereco} onChange={(e) => setForm({ ...form, endereco: e.target.value })} />
        </Field>
        <Field label="Logo" htmlFor="logo" hint="Imagem quadrada; será redimensionada para até 256px.">
          <div className="flex items-center gap-3">
            {settings.logoDataUrl && (
              <img src={settings.logoDataUrl} alt="Logo atual" className="h-12 w-12 rounded-lg border border-slate-200 object-contain dark:border-slate-700" />
            )}
            <input
              id="logo"
              type="file"
              accept="image/*"
              className="text-sm"
              onChange={(e) => void pickLogo(e.target.files?.[0])}
            />
          </div>
        </Field>
        <Field label="Tema" htmlFor="tema">
          <Select id="tema" value={form.tema} onChange={(e) => setForm({ ...form, tema: e.target.value as typeof form.tema })}>
            <option value="system">Igual ao sistema</option>
            <option value="light">Claro</option>
            <option value="dark">Escuro</option>
          </Select>
        </Field>
        <Button onClick={() => void save()}>
          <Icon name="check" className="h-4 w-4" /> Salvar configurações
        </Button>
      </Card>

      <Card title="Módulos" className="mb-4">
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Habilite apenas o que seu negócio usa. Desativar um módulo oculta menu e rotas, mas <strong>não apaga
          dados</strong>. Módulos com dependências só podem ser ativados depois dos módulos dos quais dependem.
        </p>
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {modules.map((m) => {
            const enabled = registry.isEnabled(m.id);
            return (
              <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{m.name}</span>
                    <Badge color={enabled ? 'green' : 'slate'}>{enabled ? 'Ativo' : 'Desativado'}</Badge>
                    {m.dependsOn && m.dependsOn.length > 0 && (
                      <span className="text-xs text-slate-500">depende de: {m.dependsOn.join(', ')}</span>
                    )}
                  </div>
                  {m.description && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{m.description}</p>}
                </div>
                <button
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`${enabled ? 'Desativar' : 'Ativar'} módulo ${m.name}`}
                  onClick={() => void toggleModule(m.id, !enabled)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                    enabled ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${
                      enabled ? 'left-[calc(100%-1.625rem)]' : 'left-0.5'
                    }`}
                  />
                </button>
              </li>
            );
          })}
          {modules.length === 0 && (
            <li className="py-6 text-center text-sm text-slate-500">
              Nenhum módulo instalado. Veja <code>docs/CRIANDO_MODULO.md</code>.
            </li>
          )}
        </ul>
      </Card>

      <Card title="Privacidade & LGPD">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Todos os dados permanecem <strong>somente neste dispositivo</strong> (IndexedDB). Não há servidor, cadastro,
          telemetria ou envio de informações. Para backup, exporte seus dados em Configurações › Backup (quando o
          módulo estiver ativo) e guarde o arquivo em local seguro.
        </p>
      </Card>
    </div>
  );
}
