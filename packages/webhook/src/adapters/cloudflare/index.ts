import type { WebhookPersistence } from "../../runtime/types.js";
import type { D1DatabaseLike } from "./d1-client.js";
import { D1WebhookDeliveryStore } from "./d1-delivery.store.js";
import { D1WebhookEndpointStore } from "./d1-endpoint.store.js";
import {
  buildWebhookSchemaSql,
  DEFAULT_WEBHOOK_DELIVERY_TABLE,
  DEFAULT_WEBHOOK_ENDPOINT_TABLE,
  initializeWebhookSchema,
  type WebhookSchemaOptions,
} from "./sql-schema.js";

export type { D1DatabaseLike, D1PreparedStatementLike } from "./d1-client.js";
export type { WebhookSchemaOptions };
export {
  buildWebhookSchemaSql,
  DEFAULT_WEBHOOK_DELIVERY_TABLE,
  DEFAULT_WEBHOOK_ENDPOINT_TABLE,
  initializeWebhookSchema,
};

export interface CreateD1WebhookPersistenceOptions
  extends WebhookSchemaOptions {
  initializeSchema?: boolean;
}

export function createD1WebhookPersistence(
  db: D1DatabaseLike,
  options: CreateD1WebhookPersistenceOptions = {},
): WebhookPersistence {
  const endpointTableName =
    options.endpointTableName ?? DEFAULT_WEBHOOK_ENDPOINT_TABLE;
  const deliveryTableName =
    options.deliveryTableName ?? DEFAULT_WEBHOOK_DELIVERY_TABLE;
  const shouldInitialize = options.initializeSchema !== false;

  let initPromise: Promise<void> | null = null;

  const ensureInitialized = async (): Promise<void> => {
    if (!shouldInitialize) {
      return;
    }

    if (!initPromise) {
      initPromise = initializeWebhookSchema(db, {
        endpointTableName,
        deliveryTableName,
      }).catch((error) => {
        initPromise = null;
        throw error;
      });
    }

    await initPromise;
  };

  return {
    endpointStore: new D1WebhookEndpointStore(
      db,
      endpointTableName,
      ensureInitialized,
    ),
    deliveryStore: new D1WebhookDeliveryStore(
      db,
      deliveryTableName,
      ensureInitialized,
    ),
    init: ensureInitialized,
  };
}
