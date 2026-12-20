import type {
  DeliveryTrackingFieldCryptoOptions,
  DeliveryTrackingRetentionConfig,
} from "../../delivery-tracking/store.interface.js";
import {
  applyFieldCryptoMigration,
  retryFieldCryptoMigration,
  statusFieldCryptoMigration,
} from "../../migration/field-crypto/executor.js";
import { planFieldCryptoMigration } from "../../migration/field-crypto/planner.js";
import {
  ensureFieldCryptoMigrationStateTables,
  getFieldCryptoMigrationRun,
  getFieldCryptoMigrationStatus,
  getLatestFieldCryptoMigrationRun,
  listFailedFieldCryptoMigrationChunks,
} from "../../migration/field-crypto/state.js";
import type {
  FieldCryptoMigrationApplyInput,
  FieldCryptoMigrationApplyResult,
  FieldCryptoMigrationChunkRecord,
  FieldCryptoMigrationPlan,
  FieldCryptoMigrationPlanInput,
  FieldCryptoMigrationRetryInput,
  FieldCryptoMigrationRunRecord,
  FieldCryptoMigrationStateTables,
  FieldCryptoMigrationStatus,
} from "../../migration/field-crypto/types.js";
import type { Job, JobLeaseOptions } from "../../queue/job-queue.interface.js";
import {
  type DeliveryTrackingColumnMap,
  type DeliveryTrackingSchemaOptions,
  type DeliveryTrackingTypeStrategy,
  getDeliveryTrackingSchemaSpec,
} from "./delivery-tracking-schema.js";
import {
  type RenderDrizzleSchemaSourceOptions,
  renderDrizzleSchemaSource,
} from "./drizzle-schema.js";
import { HyperdriveDeliveryTrackingStore } from "./hyperdrive-delivery-tracking.store.js";
import {
  HyperdriveJobQueue,
  type HyperdriveJobQueueConfig,
  type HyperdriveJobQueueOptions,
} from "./hyperdrive-job-queue.js";
import { CloudflareObjectDeliveryTrackingStore } from "./object-delivery-tracking.store.js";
import {
  type CloudflareObjectCleanupOptions,
  type CloudflareObjectJob,
  CloudflareObjectJobQueue,
  type CloudflareObjectJobQueueOptions,
  JOB_LEASE_EXPIRED,
} from "./object-job-queue.js";
import {
  type CloudflareDurableObjectStorageLike,
  type CloudflareKvNamespaceLike,
  type CloudflareObjectStorage,
  type CloudflareR2BucketLike,
  createDurableObjectStorage,
  createKvObjectStorage,
  createR2ObjectStorage,
} from "./object-storage.js";
import {
  type CloudflareSqlClient,
  type CloudflareSqlQueryResult,
  type CreateDrizzleSqlClientOptions,
  createCloudflareSqlClient,
  createD1SqlClient,
  createDrizzleSqlClient,
  type D1DatabaseLike,
  type D1PreparedStatementLike,
  type DrizzleSqlDatabaseLike,
  runCloudflareSqlTransaction,
  type SqlDialect,
} from "./sql-client.js";
import {
  type BuildCloudflareSqlSchemaSqlOptions,
  type BuildDeliveryTrackingSchemaSqlOptions,
  type BuildJobQueueSchemaSqlOptions,
  buildCloudflareSqlSchemaSql,
  buildDeliveryTrackingSchemaSql,
  buildFieldCryptoMigrationMetaSchemaSql,
  buildJobQueueSchemaSql,
  type CloudflareSqlSchemaTarget,
  type InitializeCloudflareSqlSchemaOptions,
  initializeCloudflareSqlSchema,
  type JobQueueIndexNames,
} from "./sql-schema.js";

export type {
  BuildCloudflareSqlSchemaSqlOptions,
  BuildDeliveryTrackingSchemaSqlOptions,
  BuildJobQueueSchemaSqlOptions,
  CloudflareDurableObjectStorageLike,
  CloudflareKvNamespaceLike,
  CloudflareObjectCleanupOptions,
  CloudflareObjectJob,
  CloudflareObjectJobQueueOptions,
  CloudflareObjectStorage,
  CloudflareR2BucketLike,
  CloudflareSqlClient,
  CloudflareSqlQueryResult,
  CloudflareSqlSchemaTarget,
  CreateDrizzleSqlClientOptions,
  D1DatabaseLike,
  D1PreparedStatementLike,
  DeliveryTrackingColumnMap,
  DeliveryTrackingFieldCryptoOptions,
  DeliveryTrackingRetentionConfig,
  DeliveryTrackingSchemaOptions,
  DeliveryTrackingTypeStrategy,
  DrizzleSqlDatabaseLike,
  FieldCryptoMigrationApplyInput,
  FieldCryptoMigrationApplyResult,
  FieldCryptoMigrationChunkRecord,
  FieldCryptoMigrationPlan,
  FieldCryptoMigrationPlanInput,
  FieldCryptoMigrationRetryInput,
  FieldCryptoMigrationRunRecord,
  FieldCryptoMigrationStateTables,
  FieldCryptoMigrationStatus,
  HyperdriveJobQueueConfig,
  HyperdriveJobQueueOptions,
  InitializeCloudflareSqlSchemaOptions,
  JobQueueIndexNames,
  RenderDrizzleSchemaSourceOptions,
  SqlDialect,
};
export {
  applyFieldCryptoMigration,
  buildCloudflareSqlSchemaSql,
  buildDeliveryTrackingSchemaSql,
  buildFieldCryptoMigrationMetaSchemaSql,
  buildJobQueueSchemaSql,
  CloudflareObjectDeliveryTrackingStore,
  CloudflareObjectJobQueue,
  createCloudflareSqlClient,
  createD1SqlClient,
  createDrizzleSqlClient,
  createDurableObjectStorage,
  createKvObjectStorage,
  createR2ObjectStorage,
  ensureFieldCryptoMigrationStateTables,
  getDeliveryTrackingSchemaSpec,
  getFieldCryptoMigrationRun,
  getFieldCryptoMigrationStatus,
  getLatestFieldCryptoMigrationRun,
  HyperdriveDeliveryTrackingStore,
  HyperdriveJobQueue,
  initializeCloudflareSqlSchema,
  JOB_LEASE_EXPIRED,
  listFailedFieldCryptoMigrationChunks,
  planFieldCryptoMigration,
  renderDrizzleSchemaSource,
  retryFieldCryptoMigration,
  runCloudflareSqlTransaction,
  statusFieldCryptoMigration,
};

export interface CreateDrizzleDeliveryTrackingStoreOptions
  extends CreateDrizzleSqlClientOptions,
    DeliveryTrackingSchemaOptions {
  fieldCrypto?: DeliveryTrackingFieldCryptoOptions;
  retention?: DeliveryTrackingRetentionConfig;
  /**
   * Whether the store creates its table and indexes on first use. Set it to
   * `false` when migrations create the schema.
   * @default true
   */
  initializeSchema?: boolean;
}

export interface CreateD1DeliveryTrackingStoreOptions
  extends DeliveryTrackingSchemaOptions {
  fieldCrypto?: DeliveryTrackingFieldCryptoOptions;
  retention?: DeliveryTrackingRetentionConfig;
  /**
   * Whether the store creates its table and indexes on first use. Set it to
   * `false` when migrations create the schema.
   * @default true
   */
  initializeSchema?: boolean;
}

export interface CreateD1JobQueueOptions<T = unknown>
  extends JobLeaseOptions<Job<T>> {
  tableName?: string;
  indexNames?: Partial<JobQueueIndexNames>;
  /**
   * Whether the queue creates its table and indexes on first use. Set it to
   * `false` when migrations create the schema.
   * @default true
   */
  initializeSchema?: boolean;
}

export interface CreateDrizzleJobQueueOptions<T = unknown>
  extends CreateDrizzleSqlClientOptions,
    JobLeaseOptions<Job<T>> {
  tableName?: string;
  indexNames?: Partial<JobQueueIndexNames>;
  /**
   * Whether the queue creates its table and indexes on first use. Set it to
   * `false` when migrations create the schema.
   * @default true
   */
  initializeSchema?: boolean;
}

export function createD1DeliveryTrackingStore(
  database: D1DatabaseLike,
  options: CreateD1DeliveryTrackingStoreOptions = {},
): HyperdriveDeliveryTrackingStore {
  return new HyperdriveDeliveryTrackingStore(
    createD1SqlClient(database),
    options,
  );
}

export function createD1JobQueue<T>(
  database: D1DatabaseLike,
  options: CreateD1JobQueueOptions<T> = {},
): HyperdriveJobQueue<T> {
  return new HyperdriveJobQueue<T>(createD1SqlClient(database), options);
}

export function createDrizzleDeliveryTrackingStore(
  options: CreateDrizzleDeliveryTrackingStoreOptions,
): HyperdriveDeliveryTrackingStore {
  const client = createDrizzleSqlClient(options);
  return new HyperdriveDeliveryTrackingStore(client, options);
}

export function createDrizzleJobQueue<T>(
  options: CreateDrizzleJobQueueOptions<T>,
): HyperdriveJobQueue<T> {
  const client = createDrizzleSqlClient(options);
  return new HyperdriveJobQueue<T>(client, options);
}

export function createKvDeliveryTrackingStore(
  namespace: CloudflareKvNamespaceLike,
  options: {
    keyPrefix?: string;
    fieldCrypto?: DeliveryTrackingFieldCryptoOptions;
    retention?: DeliveryTrackingRetentionConfig;
    secureMode?: boolean;
    compatPlainColumns?: boolean;
  } = {},
): CloudflareObjectDeliveryTrackingStore {
  return new CloudflareObjectDeliveryTrackingStore(
    createKvObjectStorage(namespace),
    options,
  );
}

export function createKvJobQueue<T>(
  namespace: CloudflareKvNamespaceLike,
  options: CloudflareObjectJobQueueOptions<T> = {},
): CloudflareObjectJobQueue<T> {
  return new CloudflareObjectJobQueue<T>(
    createKvObjectStorage(namespace),
    options,
  );
}

export function createR2DeliveryTrackingStore(
  bucket: CloudflareR2BucketLike,
  options: {
    keyPrefix?: string;
    fieldCrypto?: DeliveryTrackingFieldCryptoOptions;
    retention?: DeliveryTrackingRetentionConfig;
    secureMode?: boolean;
    compatPlainColumns?: boolean;
  } = {},
): CloudflareObjectDeliveryTrackingStore {
  return new CloudflareObjectDeliveryTrackingStore(
    createR2ObjectStorage(bucket),
    options,
  );
}

export function createR2JobQueue<T>(
  bucket: CloudflareR2BucketLike,
  options: CloudflareObjectJobQueueOptions<T> = {},
): CloudflareObjectJobQueue<T> {
  return new CloudflareObjectJobQueue<T>(
    createR2ObjectStorage(bucket),
    options,
  );
}

export function createDurableObjectDeliveryTrackingStore(
  storage: CloudflareDurableObjectStorageLike,
  options: {
    keyPrefix?: string;
    fieldCrypto?: DeliveryTrackingFieldCryptoOptions;
    retention?: DeliveryTrackingRetentionConfig;
    secureMode?: boolean;
    compatPlainColumns?: boolean;
  } = {},
): CloudflareObjectDeliveryTrackingStore {
  return new CloudflareObjectDeliveryTrackingStore(
    createDurableObjectStorage(storage),
    options,
  );
}

export function createDurableObjectJobQueue<T>(
  storage: CloudflareDurableObjectStorageLike,
  options: CloudflareObjectJobQueueOptions<T> = {},
): CloudflareObjectJobQueue<T> {
  return new CloudflareObjectJobQueue<T>(
    createDurableObjectStorage(storage),
    options,
  );
}

export { JobCheckpointLostError } from "../../queue/job-queue.interface.js";
