/**
 * Lyceum OS PRO — Zero-Cost Full Workspace Backup, Restore & File Export Utilities
 */

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportFullWorkspaceBackup(): number {
  if (typeof window === 'undefined') return 0;
  const keys: Record<string, string> = {};
  let count = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith('lyceum_')) {
        // Never export raw personal API keys into shareable backups unless explicitly desired
        if (k === 'lyceum_gemini_api_key' || k === 'lyceum_groq_api_key') continue;
        const val = localStorage.getItem(k);
        if (val !== null) {
          keys[k] = val;
          count++;
        }
      }
    }
    const payload = JSON.stringify(
      {
        format: 'lyceum-os-pro-backup-v1',
        exportedAt: new Date().toISOString(),
        keyCount: count,
        storage: keys,
      },
      null,
      2
    );
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`lyceum-os-backup-${stamp}.json`, payload, 'application/json');
  } catch {}
  return count;
}

export function importFullWorkspaceBackup(rawJson: string): { ok: boolean; restored: number; message: string } {
  if (typeof window === 'undefined') return { ok: false, restored: 0, message: 'Unavailable' };
  try {
    const parsed = JSON.parse(rawJson);
    const bag = parsed?.storage;
    if (!bag || typeof bag !== 'object') {
      return { ok: false, restored: 0, message: 'Invalid backup file: missing storage map.' };
    }
    let restored = 0;
    Object.entries(bag).forEach(([k, v]) => {
      if (k.startsWith('lyceum_') && typeof v === 'string') {
        localStorage.setItem(k, v);
        restored++;
      }
    });
    return {
      ok: true,
      restored,
      message: `Restored ${restored} Lyceum workspace data tables cleanly. Reload to sync all studios.`,
    };
  } catch {
    return { ok: false, restored: 0, message: 'Could not parse JSON backup file.' };
  }
}
