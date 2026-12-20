import type { KakaoChannelRuntimeProvider } from "../types.js";
import { AligoChannelAdapter } from "./aligo.adapter.js";

export class MockChannelAdapter extends AligoChannelAdapter {
  constructor(provider: KakaoChannelRuntimeProvider) {
    super(provider);
  }
}
