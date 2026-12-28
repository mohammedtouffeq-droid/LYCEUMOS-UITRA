/**
 * Lyceum — Fail-Closed Local Demo Guard
 *
 * Temporary demo APIs (/api/doubts, /api/classroom-demo, /api/ai-tutor/test-stream)
 * and fictional demo session headers are DISABLED BY DEFAULT.
 *
 * They activate ONLY when LYCEUM_LOCAL_DEMO_MODE=true is explicitly set in the
 * local server process. Production deployments fail closed (HTTP 403) until real
 * authenticated server membership (Day 6) is wired.
 */

export const LOCAL_DEMO_NOTICE = 'Local demo • fictional accounts • temporary data';

export const LOCAL_DEMO_STORAGE_DISCLAIMER =
  'Temporary local demo store (persists across normal page reloads on this host, resets on host replacement or demo reset; not production authentication).';

export function isLocalDemoModeEnabled(): boolean {
  if (process.env.VERCEL || process.env.RENDER_SERVICE_ID) return false;
  return process.env.LYCEUM_LOCAL_DEMO_MODE === 'true';
}

export function isClientDemoModeFlagged(): boolean {
  return process.env.NEXT_PUBLIC_LYCEUM_LOCAL_DEMO_MODE === 'true';
}

export function disabledDemoApiPayload() {
  return {
    error:
      'Local demo API is disabled by default. Production requires authenticated server membership. Start the local server with LYCEUM_LOCAL_DEMO_MODE=true for the fictional classroom demonstration.',
    code: 'LOCAL_DEMO_DISABLED',
    demoMode: false,
  };
}
