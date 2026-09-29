import dns from 'node:dns/promises';
import {execFileSync} from 'node:child_process';

const host = 'registry.npmjs.org';
console.log(`Node: ${process.version}`);
try { console.log(`npm: ${execFileSync('npm',['--version'],{encoding:'utf8'}).trim()}`); } catch {}
try {
  const addrs = await dns.resolve4(host);
  console.log(`DNS PASS: ${host} -> ${addrs.join(', ')}`);
} catch (e) {
  console.error(`DNS BLOCKED: ${host} (${e.code ?? e.message})`);
  process.exitCode = 2;
}
