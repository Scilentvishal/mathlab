/** Storage abstraction. Web and desktop both use an adapter; a cloud-sync adapter can be added later. */
export interface StorageAdapter {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export class MemoryStorageAdapter implements StorageAdapter {
  private readonly data = new Map<string, string>();
  async get(key: string): Promise<string | null> { return this.data.get(key) ?? null; }
  async set(key: string, value: string): Promise<void> { this.data.set(key, value); }
  async remove(key: string): Promise<void> { this.data.delete(key); }
}

/** Persists to window.localStorage. In the Tauri desktop app this lives in the app's WebView2 profile on disk. */
export class LocalStorageAdapter implements StorageAdapter {
  constructor(private readonly prefix = 'mathlab:') {}
  async get(key: string): Promise<string | null> {
    try { return localStorage.getItem(this.prefix + key); } catch { return null; }
  }
  async set(key: string, value: string): Promise<void> {
    localStorage.setItem(this.prefix + key, value);
  }
  async remove(key: string): Promise<void> {
    localStorage.removeItem(this.prefix + key);
  }
}
