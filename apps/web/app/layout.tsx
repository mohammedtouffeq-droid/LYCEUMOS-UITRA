import './globals.css';
import './observatory.css';
import type { Metadata, Viewport } from 'next';
import PlanClock from '../components/PlanClock';
import {SessionProvider} from '../features/accounts/Session';
import {ChecksProvider} from '../features/review/Checks';
import Shell from '../components/Shell';
import OfflineSyncBootstrap from '../components/OfflineSyncBootstrap';
import { I18nProvider } from '../i18n';
import { ThemeProvider } from '../lib/theme';
import { LiveRegionProvider } from '../lib/accessibility';

export const metadata: Metadata = {
  title: 'Lyceum OS — Global Study Rooms, Video Doubts & Unified Learning Sanctuary',
  description:
    'Lyceum OS — Real-time multi-user Study Rooms, 60-second Video Doubt Clinics, Institute Batches, CoderX Ultra, 60fps STEM Labs, and Global Curricula.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#09090b',
};

const swBootstrapScript = `
if (typeof window !== "undefined") {
  window.addEventListener("load", function() {
    setTimeout(function() {
      try {
        var gf = document.createElement("link");
        gf.rel = "stylesheet";
        gf.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
        document.head.appendChild(gf);
      } catch (e) {}
    }, 600);
  });
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function(regs) {
      regs.forEach(function(r) { r.update(); });
    });
    navigator.serviceWorker.register("/sw.js").catch(function() {});
  }
}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-lyceum-theme="midnight"
    >
      <body>
        <I18nProvider>
          <ThemeProvider>
            <LiveRegionProvider>
              <SessionProvider><ChecksProvider><Shell>{children}</Shell></ChecksProvider></SessionProvider>
              <OfflineSyncBootstrap />
              <PlanClock />
            </LiveRegionProvider>
          </ThemeProvider>
        </I18nProvider>
        <script dangerouslySetInnerHTML={{ __html: swBootstrapScript }} />
      </body>
    </html>
  );
}
