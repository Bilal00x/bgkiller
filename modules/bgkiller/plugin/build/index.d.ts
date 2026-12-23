import type { ExpoConfig } from "@expo/config-types";
/**
 * Injects the BgKillerPackage into the generated MainApplication
 * so React Native registers the native module after `expo prebuild`.
 */
declare function withBgKillerAndroid(config: ExpoConfig): ExpoConfig;
export default withBgKillerAndroid;
