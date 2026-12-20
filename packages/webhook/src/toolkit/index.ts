/**
 * Toolkit APIs (advanced building blocks)
 *
 * @packageDocumentation
 */

export { LoadBalancer } from "../dispatcher/load-balancer.js";
export { QueueManager } from "../dispatcher/queue.manager.js";
export type {
  CircuitBreakerState,
  DispatchConfig,
  DispatchJob,
  LoadBalancerConfig,
  QueueConfig,
} from "../dispatcher/types.js";

export { DeliveryStore } from "../registry/delivery.store.js";
export { EndpointManager } from "../registry/endpoint.manager.js";
export { EventStore } from "../registry/event.store.js";
export type {
  DeliveryFilter,
  EndpointFilter,
  EventFilter,
  PaginationOptions,
  SearchResult,
  StorageConfig,
} from "../registry/types.js";
export { RetryManager } from "../retry/retry.manager.js";
export { SecurityManager } from "../security/security.manager.js";
export {
  DefaultHttpClient,
  type HttpClient,
  MockHttpClient,
  WebhookDispatcher,
} from "../services/webhook.dispatcher.js";
export type {
  WebhookRegistryCryptoOptions,
  WebhookRegistryOptions,
} from "../services/webhook.registry.js";
export { WebhookRegistry } from "../services/webhook.registry.js";

export type { FileStorageAdapter } from "../shared/file-storage.js";
