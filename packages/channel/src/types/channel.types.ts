import { z } from "zod/mini";

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export interface Channel {
  id: string;
  name: string;
  provider: string;
  type: ChannelType;
  status: ChannelStatus;
  profileKey: string;
  senderNumbers: SenderNumber[];
  metadata: ChannelMetadata;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export enum ChannelType {
  KAKAO_ALIMTALK = "KAKAO_ALIMTALK",
  KAKAO_FRIENDTALK = "KAKAO_FRIENDTALK",
  SMS = "SMS",
  LMS = "LMS",
  MMS = "MMS",
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export enum ChannelStatus {
  PENDING = "PENDING", // 등록 대기
  VERIFYING = "VERIFYING", // 검증 중
  ACTIVE = "ACTIVE", // 활성화
  SUSPENDED = "SUSPENDED", // 일시 정지
  BLOCKED = "BLOCKED", // 차단됨
  DELETED = "DELETED", // 삭제됨
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export interface SenderNumber {
  id: string;
  /**
   * Optional association to a Channel.
   * Some managers (e.g. KakaoSenderNumberManager) are channel-scoped.
   */
  channelId?: string;
  phoneNumber: string;
  status: SenderNumberStatus;
  verifiedAt?: Date;
  category: SenderNumberCategory;
  metadata: {
    businessName?: string;
    businessRegistrationNumber?: string;
    contactPerson?: string;
    contactEmail?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export enum SenderNumberStatus {
  PENDING = "PENDING", // 등록 대기
  VERIFYING = "VERIFYING", // 인증 중
  VERIFIED = "VERIFIED", // 인증 완료
  REJECTED = "REJECTED", // 반려됨
  BLOCKED = "BLOCKED", // 차단됨
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export enum SenderNumberCategory {
  BUSINESS = "BUSINESS", // 사업자
  PERSONAL = "PERSONAL", // 개인
  GOVERNMENT = "GOVERNMENT", // 관공서
  NON_PROFIT = "NON_PROFIT", // 비영리단체
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export interface ChannelMetadata {
  businessInfo?: {
    name: string;
    registrationNumber: string;
    category: string;
    contactPerson: string;
    contactEmail: string;
    contactPhone: string;
  };
  kakaoInfo?: {
    plusFriendId: string;
    brandName: string;
    logoUrl?: string;
    description?: string;
  };
  limits: {
    dailyMessageLimit: number;
    monthlyMessageLimit: number;
    rateLimit: number; // messages per second
  };
  features: {
    supportsBulkSending: boolean;
    supportsScheduling: boolean;
    supportsButtons: boolean;
    maxButtonCount: number;
  };
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export enum VerificationStatus {
  NOT_REQUIRED = "NOT_REQUIRED",
  PENDING = "PENDING",
  UNDER_REVIEW = "UNDER_REVIEW",
  VERIFIED = "VERIFIED",
  REJECTED = "REJECTED",
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export interface VerificationDocument {
  id: string;
  type: DocumentType;
  fileName: string;
  fileUrl: string;
  uploadedAt: Date;
  status: DocumentStatus;
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export enum DocumentType {
  BUSINESS_REGISTRATION = "BUSINESS_REGISTRATION",
  BUSINESS_LICENSE = "BUSINESS_LICENSE",
  ID_CARD = "ID_CARD",
  AUTHORIZATION_LETTER = "AUTHORIZATION_LETTER",
  OTHER = "OTHER",
}

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export enum DocumentStatus {
  UPLOADED = "UPLOADED",
  VERIFIED = "VERIFIED",
  REJECTED = "REJECTED",
}

const ChannelBusinessInfoSchema = z.object({
  name: z.string().check(z.minLength(1)),
  registrationNumber: z.string().check(z.minLength(1)),
  category: z.string().check(z.minLength(1)),
  contactPerson: z.string().check(z.minLength(1)),
  contactEmail: z.email(),
  contactPhone: z.string().check(z.regex(/^[0-9-+\s()]+$/)),
});

const ChannelKakaoInfoSchema = z.object({
  plusFriendId: z.string().check(z.minLength(1)),
  brandName: z.string().check(z.minLength(1)),
  logoUrl: z.optional(z.url()),
  description: z.optional(z.string().check(z.maxLength(500))),
});

const SenderNumberBusinessInfoSchema = z.object({
  businessName: z.string().check(z.minLength(1)),
  businessRegistrationNumber: z.string().check(z.minLength(1)),
  contactPerson: z.string().check(z.minLength(1)),
  contactEmail: z.email(),
});

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export const ChannelCreateRequestSchema = z.object({
  name: z.string().check(z.minLength(1), z.maxLength(100)),
  type: z.nativeEnum(ChannelType),
  provider: z.string().check(z.minLength(1)),
  profileKey: z.string().check(z.minLength(1)),
  businessInfo: z.optional(ChannelBusinessInfoSchema),
  kakaoInfo: z.optional(ChannelKakaoInfoSchema),
});

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export const SenderNumberCreateRequestSchema = z.object({
  phoneNumber: z.string().check(z.regex(/^[0-9]{10,11}$/)),
  category: z.nativeEnum(SenderNumberCategory),
  businessInfo: z.optional(SenderNumberBusinessInfoSchema),
});

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export const ChannelFiltersSchema = z.object({
  provider: z.optional(z.string()),
  type: z.optional(z.nativeEnum(ChannelType)),
  status: z.optional(z.nativeEnum(ChannelStatus)),
  createdAfter: z.optional(z.date()),
  createdBefore: z.optional(z.date()),
});

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export const SenderNumberFiltersSchema = z.object({
  channelId: z.optional(z.string()),
  status: z.optional(z.nativeEnum(SenderNumberStatus)),
  category: z.optional(z.nativeEnum(SenderNumberCategory)),
  verified: z.optional(z.boolean()),
});

/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export type ChannelCreateRequest = z.infer<typeof ChannelCreateRequestSchema>;
/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export type SenderNumberCreateRequest = z.infer<
  typeof SenderNumberCreateRequestSchema
>;
/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export type ChannelFilters = z.infer<typeof ChannelFiltersSchema>;
/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export type SenderNumberFilters = z.infer<typeof SenderNumberFiltersSchema>;

// Legacy alias exports kept stable while the schemas become the source of truth.
/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export type ChannelCreateRequestType = ChannelCreateRequest;
/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export type SenderNumberCreateRequestType = SenderNumberCreateRequest;
/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export type ChannelFiltersType = ChannelFilters;
/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export type SenderNumberFiltersType = SenderNumberFilters;

// Additional types for service compatibility
/**
 * Part of the experimental `@k-msg/channel/toolkit` reference implementation.
 *
 * @experimental
 */
export interface ChannelConfig {
  id: string;
  name: string;
  type: "alimtalk" | "sms" | "lms" | "friendtalk";
  providerId: string;
  active: boolean;
  settings: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
