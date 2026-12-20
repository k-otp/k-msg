/**
 * Aligo send/channel focused entrypoint.
 */

export {
  AligoSendProvider as AligoProvider,
  AligoSendProvider,
  AligoSendProviderFactory,
  createAligoSendProvider as createAligoProvider,
  createAligoSendProvider,
  createDefaultAligoSendProvider as createDefaultAligoProvider,
  createDefaultAligoSendProvider,
} from "./provider.send.js";
export type { AligoConfig } from "./types/aligo.js";
