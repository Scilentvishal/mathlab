/** Platform adapter: the ONLY place that knows whether we run in a browser or inside Tauri. */
export type PlatformKind = 'web' | 'desktop';

export interface PlatformInfo {
  readonly kind: PlatformKind;
  readonly label: string;
  /** True when the app is guaranteed to work without a network connection. */
  readonly isOfflineCapable: boolean;
}

export function detectPlatform(): PlatformInfo {
  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  return isTauri
    ? { kind: 'desktop', label: 'Windows desktop (offline)', isOfflineCapable: true }
    : { kind: 'web', label: 'Web', isOfflineCapable: false };
}
