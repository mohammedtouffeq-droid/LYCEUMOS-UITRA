import './globals.css';
import Shell from '../components/Shell';
import OfflineSyncBootstrap from '../components/OfflineSyncBootstrap';
import {I18nProvider} from '../i18n';
import {ThemeProvider} from '../lib/theme';
import {LiveRegionProvider} from '../lib/accessibility';
export const metadata={title:'Lyceum',description:'Lyceum — learning for everyone'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" data-lyceum-theme="midnight"><body><I18nProvider><ThemeProvider><LiveRegionProvider><Shell>{children}</Shell><OfflineSyncBootstrap /></LiveRegionProvider></ThemeProvider></I18nProvider><script dangerouslySetInnerHTML={{__html:`if(typeof window!=="undefined" && "serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js").catch(()=>{});}`}} />
</body></html>}


