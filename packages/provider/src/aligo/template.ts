/**
 * Aligo template CRUD focused entrypoint.
 */

export {
  createTemplate,
  deleteTemplate,
  getTemplate,
  listTemplates,
  requestTemplateInspection,
  updateTemplate,
} from "./aligo.template.js";
export {
  AligoTemplateProvider,
  AligoTemplateProviderFactory,
  createAligoTemplateProvider,
  createDefaultAligoTemplateProvider,
} from "./provider.template.js";
export type { AligoConfig } from "./types/aligo.js";
