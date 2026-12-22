/**
 * @k-msg/provider
 *
 * Provider implementations for the unified `SendOptions + Result` API.
 *
 * SOLAPI symbols are exported only from `@k-msg/provider/solapi`.
 * Install `solapi` in your app when using SOLAPI providers.
 */

export {
  AligoProvider,
  AligoProviderFactory,
  createAligoProvider,
  createDefaultAligoProvider,
  initializeAligo,
} from "./aligo/provider.js";
export type { AligoConfig } from "./aligo/types/aligo.js";
export {
  type ProviderConfigFieldMap,
  type ProviderConfigFieldSpec,
  type ProviderConfigFieldType,
  type ProviderTypeWithConfig,
  providerConfigFieldSpecs,
  providerConfigKeyAlternatives,
} from "./config-fields.js";
export { getIWINVSendErrorReason } from "./iwinv/iwinv.send-error.js";
export {
  createDefaultIWINVProvider,
  createIWINVProvider,
  IWINVProvider,
  IWINVProviderFactory,
  initializeIWINV,
} from "./iwinv/provider.js";
export {
  IWINV_SEND_ERROR_REASONS,
  type IWINVConfig,
  type IWINVSendErrorReason,
} from "./iwinv/types/iwinv.js";
export {
  createDefaultNhnProvider,
  createNhnProvider,
  initializeNhn,
  NhnProvider,
  NhnProviderFactory,
} from "./nhn/provider.js";
export type { NhnConfig } from "./nhn/types/nhn.js";
export {
  getProviderOnboardingSpec,
  listProviderOnboardingSpecs,
  providerOnboardingSpecs,
} from "./onboarding/specs.js";
export {
  type ProviderCliMetadata,
  providerCliMetadata,
} from "./provider-cli-metadata.js";
export {
  MockProvider,
  type MockProviderOptions,
} from "./providers/mock/mock.provider.js";
