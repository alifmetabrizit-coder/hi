import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const publicFiles = [
  'index.html',
  'style.css',
  'script.js',
  'firebase-config.js',
  'firebase-cloud.js',
  'firebase-applet-config.json',
  'manifest.json',
  'sw.js'
];

for (const file of publicFiles) {
  const src = path.join(__dirname, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(distDir, file));
  }
}

const iconsSrc = path.join(__dirname, 'icons');
if (fs.existsSync(iconsSrc)) {
  fs.cpSync(iconsSrc, path.join(distDir, 'icons'), { recursive: true });
}

console.log('Built static site into dist/ with index.html at root');
