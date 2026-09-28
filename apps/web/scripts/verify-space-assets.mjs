import {createHash} from 'node:crypto';
import {readFile, stat} from 'node:fs/promises';
import {dirname, extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const webDirectory = resolve(scriptDirectory, '..');
const publicDirectory = resolve(webDirectory, 'public');
const manifestPath = resolve(publicDirectory, 'media/space/manifest.json');
const componentPath = resolve(webDirectory, 'components/CelestialStage.tsx');
const requiredFields = [
  'sourceUrl',
  'credit',
  'sourceIdentifier',
  'localPath',
  'width',
  'height',
  'fileSizeBytes',
  'sha256',
  'presentationType',
];

function webpDimensions(buffer) {
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('not a WebP file');
  }

  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const type = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const data = offset + 8;

    if (type === 'VP8X' && data + 10 <= buffer.length) {
      return {
        width: buffer.readUIntLE(data + 4, 3) + 1,
        height: buffer.readUIntLE(data + 7, 3) + 1,
      };
    }
    if (type === 'VP8 ' && data + 10 <= buffer.length) {
      if (buffer[data + 3] !== 0x9d || buffer[data + 4] !== 0x01 || buffer[data + 5] !== 0x2a) {
        throw new Error('invalid VP8 frame header');
      }
      return {
        width: buffer.readUInt16LE(data + 6) & 0x3fff,
        height: buffer.readUInt16LE(data + 8) & 0x3fff,
      };
    }
    if (type === 'VP8L' && data + 5 <= buffer.length) {
      if (buffer[data] !== 0x2f) throw new Error('invalid VP8L frame header');
      const b1 = buffer[data + 1];
      const b2 = buffer[data + 2];
      const b3 = buffer[data + 3];
      const b4 = buffer[data + 4];
      return {
        width: 1 + b1 + ((b2 & 0x3f) << 8),
        height: 1 + (b2 >> 6) + (b3 << 2) + ((b4 & 0x0f) << 10),
      };
    }

    offset = data + size + (size % 2);
  }

  throw new Error('missing WebP image chunk');
}

const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const component = await readFile(componentPath, 'utf8');
const failures = [];

if (manifest.version !== 1 || !Array.isArray(manifest.assets)) {
  failures.push('manifest must contain version 1 and an assets array');
} else if (manifest.assets.length < 8) {
  failures.push(`manifest has ${manifest.assets.length} assets; at least 8 are required`);
}

const sourceUrls = new Set();
const localPaths = new Set();

for (const [index, asset] of (manifest.assets ?? []).entries()) {
  const label = asset?.sourceIdentifier || `asset ${index + 1}`;
  const missing = requiredFields.filter((field) => asset?.[field] === undefined || asset[field] === '');
  if (missing.length) {
    failures.push(`${label}: missing ${missing.join(', ')}`);
    continue;
  }

  if (sourceUrls.has(asset.sourceUrl)) failures.push(`${label}: duplicate sourceUrl`);
  if (localPaths.has(asset.localPath)) failures.push(`${label}: duplicate localPath`);
  sourceUrls.add(asset.sourceUrl);
  localPaths.add(asset.localPath);

  if (!asset.sourceUrl.startsWith('https://')) failures.push(`${label}: sourceUrl must use HTTPS`);
  if (!asset.localPath.startsWith('/media/space/')) failures.push(`${label}: localPath is outside /media/space`);
  if (!['orb', 'full-frame'].includes(asset.presentationType)) failures.push(`${label}: invalid presentationType`);
  if (!Number.isInteger(asset.width) || !Number.isInteger(asset.height) || Math.max(asset.width, asset.height) > 1600) {
    failures.push(`${label}: invalid dimensions ${asset.width}x${asset.height}`);
  }
  if (!/^[a-f0-9]{64}$/.test(asset.sha256)) failures.push(`${label}: invalid SHA-256`);
  if (!['.webp', '.jpg', '.jpeg'].includes(extname(asset.localPath).toLowerCase())) {
    failures.push(`${label}: unsupported web image extension`);
  }

  try {
    const filePath = resolve(publicDirectory, `.${asset.localPath}`);
    const [contents, fileStats] = await Promise.all([readFile(filePath), stat(filePath)]);
    const digest = createHash('sha256').update(contents).digest('hex');
    if (fileStats.size !== asset.fileSizeBytes) failures.push(`${label}: file size mismatch`);
    if (digest !== asset.sha256) failures.push(`${label}: SHA-256 mismatch`);

    if (extname(asset.localPath).toLowerCase() === '.webp') {
      const dimensions = webpDimensions(contents);
      if (dimensions.width !== asset.width || dimensions.height !== asset.height) {
        failures.push(`${label}: encoded dimensions are ${dimensions.width}x${dimensions.height}`);
      }
    }
  } catch (error) {
    failures.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const componentPaths = new Set(component.match(/\/media\/space\/[a-z0-9-]+\.(?:webp|jpe?g)/g) ?? []);
for (const localPath of localPaths) {
  if (!componentPaths.has(localPath)) failures.push(`${localPath}: not referenced by CelestialStage`);
}
for (const localPath of componentPaths) {
  if (!localPaths.has(localPath)) failures.push(`${localPath}: missing from manifest`);
}
if (/https?:\/\//.test(component)) failures.push('CelestialStage still contains a runtime HTTP image URL');

if (failures.length) {
  console.error('Space asset verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Verified ${manifest.assets.length} local scientific assets (${componentPaths.size} referenced paths).`);
}
