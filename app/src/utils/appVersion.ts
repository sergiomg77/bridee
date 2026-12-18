import * as Application from 'expo-application';
import Constants, { ExecutionEnvironment } from 'expo-constants';

/**
 * Human-readable app version, e.g. "1.0.0 (build 7)".
 * The build number is bumped automatically by EAS on every build
 * (eas.json: appVersionSource "remote" + autoIncrement).
 * In Expo Go the native values belong to Expo Go itself, so we show the
 * app.json version with a "dev" tag instead.
 */
export function getAppVersionLabel(): string {
  const configVersion = Constants.expoConfig?.version ?? 'unknown';

  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    return `${configVersion} (dev)`;
  }

  const version = Application.nativeApplicationVersion ?? configVersion;
  const build = Application.nativeBuildVersion;
  return build ? `${version} (build ${build})` : version;
}
