// Types
export * from "../types/channel.types.js";

// Kakao Channel Management
export { KakaoChannelManager } from "./kakao/channel.js";
export { KakaoSenderNumberManager } from "./kakao/sender-number.js";

// Channel Management
export {
  type AuditLogEntry,
  ChannelCRUD,
  type ChannelCRUDOptions,
  type PaginatedResult,
  type PaginationOptions,
} from "./management/crud.js";
export {
  type AccessContext,
  ActionType,
  type Permission,
  type PermissionCheck,
  PermissionManager,
  type PermissionResult,
  PermissionScope,
  ResourceType,
  type Role,
  type User,
} from "./management/permissions.js";
export { ChannelService } from "./services/channel.service.js";

// Verification Systems
export {
  type AutoVerificationResult,
  type BusinessInfo,
  BusinessVerifier,
  type BusinessVerifierOptions,
  type DocumentValidationResult,
  type VerificationRequest,
} from "./verification/business.verify.js";
