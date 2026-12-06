/**
 * Camada de i18n mínima — o app é pt-BR por padrão, mas toda string relevante
 * passa por aqui para facilitar tradução futura.
 */
const dict: Record<string, string> = {
  'app.nome': 'Gestor Local',
  'nav.inicio': 'Início',
  'nav.configuracoes': 'Configurações',
  'nav.modulos': 'Módulos',
  'common.salvar': 'Salvar',
  'common.cancelar': 'Cancelar',
  'common.excluir': 'Excluir',
  'common.editar': 'Editar',
  'common.novo': 'Novo',
  'common.buscar': 'Buscar',
  'common.fechar': 'Fechar',
  'common.sim': 'Sim',
  'common.nao': 'Não',
  'common.ok': 'OK',
  'status.online': 'Online',
  'status.offline': 'Offline — os dados continuam salvos neste aparelho',
  'pwa.instalar': 'Instalar app',
  'pwa.atualizacao': 'Nova versão disponível',
  'pwa.recarregar': 'Recarregar agora',
};

export function t(key: string, fallback?: string): string {
  return dict[key] ?? fallback ?? key;
}

export const LOCALE = 'pt-BR';
