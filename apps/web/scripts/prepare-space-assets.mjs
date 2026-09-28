import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const webDirectory = resolve(scriptDirectory, '..');
const publicDirectory = resolve(webDirectory, 'public');
const mediaDirectory = resolve(publicDirectory, 'media/space');
const manifestPath = resolve(mediaDirectory, 'manifest.json');

const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
await mkdir(mediaDirectory, {recursive: true});

for (const asset of manifest.assets) {
  const outputPath = resolve(publicDirectory, `.${asset.localPath}`);
  process.stdout.write(`Preparing ${asset.sourceIdentifier}... `);

  const response = await fetch(asset.sourceUrl, {redirect: 'follow'});
  if (!response.ok) throw new Error(`${asset.sourceIdentifier}: HTTP ${response.status}`);
  const input = Buffer.from(await response.arrayBuffer());

  const output = await sharp(input, {failOn: 'error'})
    .resize({width: asset.width, height: asset.height, fit: 'cover', position: 'centre'})
    .webp({quality: 88, effort: 5})
    .toBuffer();

  await writeFile(outputPath, output);
  asset.fileSizeBytes = output.length;
  asset.sha256 = createHash('sha256').update(output).digest('hex');
  const metadata = await sharp(output).metadata();
  asset.width = metadata.width;
  asset.height = metadata.height;
  console.log(`${asset.width}x${asset.height}, ${asset.fileSizeBytes} bytes`);
}

manifest.generatedBy = 'scripts/prepare-space-assets.mjs';
manifest.generatedAtBuild = true;
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Prepared ${manifest.assets.length} scientific local assets.`);
