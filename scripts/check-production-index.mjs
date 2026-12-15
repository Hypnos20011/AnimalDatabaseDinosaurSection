import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const indexPath = resolve('dist/AnimalDatabaseDinosaur/browser/index.html');
const indexHtml = readFileSync(indexPath, 'utf8');

if (indexHtml.includes('data-beasties-media')) {
  throw new Error('Production index.html contains a Beasties critical-CSS media marker.');
}

if (/<script\b(?![^>]*\bsrc\s*=)[^>]*>[\s\S]*?<\/script\s*>/i.test(indexHtml)) {
  throw new Error('Production index.html contains an inline script.');
}

const stylesheetLink = indexHtml.match(
  /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']styles-[^"']+\.css["'])[^>]*>/i,
)?.[0];

if (!stylesheetLink) {
  throw new Error('Production index.html does not contain a plain hashed stylesheet link.');
}

if (/\bmedia\s*=\s*["']print["']/i.test(stylesheetLink)) {
  throw new Error('Production stylesheet link is restricted to print media.');
}

console.log(`Production stylesheet check passed: ${indexPath}`);