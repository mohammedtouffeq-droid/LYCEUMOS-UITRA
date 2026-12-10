import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Instrument_Serif, JetBrains_Mono } from 'next/font/google';
import Shell from '../components/Shell';
import OfflineSyncBootstrap from '../components/OfflineSyncBootstrap';
import { I18nProvider } from '../i18n';
import { ThemeProvider } from '../lib/theme';
import { LiveRegionProvider } from '../lib/accessibility';

const fontSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const fontSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Lyceum OS — The Global Unified Learning Sanctuary',
  description: 'Lyceum OS — Master STEM, Computer Science, and Competitive Exams with CoderX Ultra, 60fps STEM Visual Labs, AI Tutor, Study Roadmaps, and Focus Soundscapes.',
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
  if ("caches" in window) {
    caches.keys().then(function(keys) {
      keys.forEach(function(k) {
        if (k.indexOf("v29") === -1) {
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-lyceum-theme="midnight"
      className={`${fontSans.variable} ${fontSerif.variable} ${fontMono.variable}`}
    >
      <body>
        <I18nProvider>
          <ThemeProvider>
            <LiveRegionProvider>
              <Shell>{children}</Shell>
              <OfflineSyncBootstrap />
            </LiveRegionProvider>
          </ThemeProvider>
        </I18nProvider>
        <script dangerouslySetInnerHTML={{ __html: swBootstrapScript }} />
      </body>
    </html>
  );
}
