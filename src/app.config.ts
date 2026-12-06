/**
 * Lista de módulos habilitáveis do app (config única).
 * Para adicionar/remover um módulo do build, edite APENAS este arquivo.
 */
import type { AppModule } from './core/types';

const modules: AppModule[] = [];

export const appConfig = {
  /** id exibido no cabeçalho */
  appName: 'Gestor Local',
  modules,
};
