/**
 * Runtime template APIs
 */

export { interpolate } from "./interpolator.js";
export { ButtonParser } from "./parser/button.parser.js";
export {
  TemplateValidator,
  type ValidationResult,
} from "./parser/validator.js";
export { VariableParser } from "./parser/variable.parser.js";
export {
  type ConditionalBlock,
  defaultTemplatePersonalizer,
  type LoopBlock,
  type ReplacementError,
  type ReplacementResult,
  TemplatePersonalizer,
  type TemplatePersonalizerOptions,
  type TemplateVariableInfo,
  type TemplateVariableMap,
  TemplateVariableUtils,
} from "./personalization/variable.replacer.js";
export {
  type NormalizedTemplatePayload,
  parseTemplateButtons,
  type ValidateTemplatePayloadOptions,
  validateTemplatePayload,
} from "./runtime/template-input.js";
export { TemplateLifecycleService } from "./runtime/template-lifecycle.service.js";
export type {
  AlimTalkTemplate,
  TemplateButton,
  TemplateVariable,
} from "./types/template.types.js";
export {
  TemplateCategory,
  TemplateStatus,
  TemplateType,
} from "./types/template.types.js";
