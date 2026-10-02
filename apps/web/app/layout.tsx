import './globals.css';
import type { Metadata, Viewport } from 'next';
import Shell from '../components/Shell';
import OfflineSyncBootstrap from '../components/OfflineSyncBootstrap';
import {I18nProvider} from '../i18n';
import {ThemeProvider} from '../lib/theme';
import {LiveRegionProvider} from '../lib/accessibility';

export const metadata: Metadata = {
  title: 'Lyceum',
  description: 'Lyceum — learning for everyone',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#0b1020',
};

const swBootstrapScript = `
if (typeof window !== "undefined") {
  if ("caches" in window) {
    caches.keys().then(function(keys) {
      keys.forEach(function(k) {
        if (k.indexOf("v25") === -1) {
          caches.delete(k);
        }
      });
    });
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function(regs) {
      regs.forEach(function(r) { r.update(); });
    });
    navigator.serviceWorker.register("/sw.js").catch(function() {});
  }
}
`;

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" data-lyceum-theme="midnight">
      <body>
        <I18nProvider>
          <ThemeProvider>
            <LiveRegionProvider>
              <Shell>{children}</Shell>
              <OfflineSyncBootstrap />
            </LiveRegionProvider>
          </ThemeProvider>
        </I18nProvider>
        <script dangerouslySetInnerHTML={{__html: swBootstrapScript}} />
      </body>
    </html>
  );
}
