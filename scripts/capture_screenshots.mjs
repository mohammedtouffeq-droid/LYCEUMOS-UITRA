import { chromium } from 'playwright';
import { execSync } from 'child_process';

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });

  const token = execSync(
    'python -c "import auth; print(auth.create_token(\'runtime_test_student\', \'student\'))"',
    { cwd: './backend' }
  ).toString().trim();

  await context.addCookies([
    { name: 'lyceum_session', value: token, domain: '127.0.0.1', path: '/' },
    { name: 'lyceum_session', value: token, domain: 'localhost', path: '/' },
  ]);

  const page = await context.newPage();
  await page.goto('http://127.0.0.1:3000/');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'cockpit_desktop.png', fullPage: true });
  console.log('Saved cockpit_desktop.png');

  // Switch to Universe mode
  await page.click('#tab-universe');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'universe_desktop.png', fullPage: true });
  console.log('Saved universe_desktop.png');

  // Mobile viewport
  const mobileContext = await browser.newContext({ viewport: { width: 375, height: 667 } });
  await mobileContext.addCookies([
    { name: 'lyceum_session', value: token, domain: '127.0.0.1', path: '/' },
    { name: 'lyceum_session', value: token, domain: 'localhost', path: '/' },
  ]);
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto('http://127.0.0.1:3000/');
  await mobilePage.waitForTimeout(1000);
  await mobilePage.screenshot({ path: 'cockpit_mobile.png', fullPage: true });
  console.log('Saved cockpit_mobile.png');

  await browser.close();
}

main().catch(console.error);
