import type { ProviderOnboardingSpec } from "@k-msg/core";
import { aligoOnboardingSpec } from "./aligo.js";
import { iwinvOnboardingSpec } from "./iwinv.js";
import { nhnOnboardingSpec } from "./nhn.js";
import { solapiOnboardingSpec } from "./solapi.js";

export const providerOnboardingSpecs: Readonly<
  Record<string, ProviderOnboardingSpec>
> = {
  iwinv: iwinvOnboardingSpec,
  nhn: nhnOnboardingSpec,
  aligo: aligoOnboardingSpec,
  solapi: solapiOnboardingSpec,
  mock: {
    providerId: "mock",
    providerName: "Mock Provider",
    channelOnboarding: "api",
    templateLifecycleApi: "available",
    plusIdPolicy: "optional",
    plusIdInference: "supported",
    liveTestSupport: "none",
    checks: [
      {
        id: "mock_template_capability_available",
        title: "Mock template APIs are available",
        kind: "capability",
        severity: "info",
        scopes: ["doctor", "preflight"],
        capabilityMethods: ["listTemplates", "getTemplate", "createTemplate"],
      },
    ],
  },
} as const;

export function getProviderOnboardingSpec(
  providerId: string,
): ProviderOnboardingSpec | undefined {
  return providerOnboardingSpecs[providerId];
}

export function listProviderOnboardingSpecs(): ProviderOnboardingSpec[] {
  return Object.values(providerOnboardingSpecs);
}
