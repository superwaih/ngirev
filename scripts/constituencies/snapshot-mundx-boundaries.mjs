import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_URL = 'https://mundx.com';
const OUTPUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../src/data/mundxLegislativeBoundaries.json',
);

async function get(path) {
  const response = await fetch(`${BASE_URL}${path}`);
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  return response.text();
}

function decode(value) {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function contestLinks(html, family) {
  const pattern = new RegExp(`href="(${BASE_URL})?(/elections/2027/${family}/[^"#?]+)"`, 'g');
  return [...new Set([...html.matchAll(pattern)].map(match => match[2]))].sort();
}

function field(html, label) {
  const pattern = new RegExp(`<dt>${label}</dt><dd>([\\s\\S]*?)</dd>`, 'i');
  const match = html.match(pattern);
  if (!match) throw new Error(`missing ${label}`);
  return decode(match[1]);
}

function composition(html) {
  const match = html.match(/<strong>INEC register:<\/strong>\s*([\s\S]*?)<\/div>/i);
  if (!match) throw new Error('missing INEC register composition');
  return decode(match[1]);
}

function name(html) {
  const match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (!match) throw new Error('missing contest heading');
  return decode(match[1])
    .replace(/\s+(Senatorial|Federal Constituency) Election$/i, '')
    .trim();
}

function stateFromGeography(value) {
  return value.split('·')[0].trim();
}

function isExplicitWholeLgaComposition(value) {
  return /\bENTIRE\b/i.test(value)
    && /\bL\.?\s*G\.?\s*A/i.test(value)
    && !/\bPART\b/i.test(value)
    && !/\bWARDS?\b/i.test(value);
}

async function snapshotFamily(family) {
  const index = await get(`/elections/2027/${family}`);
  const links = contestLinks(index, family);
  const expected = family === 'senate' ? 109 : 360;
  if (links.length !== expected) {
    throw new Error(`${family} listing contained ${links.length} contest links; expected ${expected}`);
  }
  const rows = [];
  for (let offset = 0; offset < links.length; offset += 12) {
    const batch = links.slice(offset, offset + 12);
    rows.push(...await Promise.all(batch.map(async path => {
      const html = await get(path);
      const register = composition(html);
      return {
        code: field(html, 'INEC contest code'),
        state: stateFromGeography(field(html, 'Geography')),
        name: name(html),
        composition: register,
        ...(family === 'house' ? { wholeLgas: isExplicitWholeLgaComposition(register) } : {}),
        page: `${BASE_URL}${path}`,
      };
    })));
  }
  return rows.sort((a, b) => a.code.localeCompare(b.code));
}

const [senatorial, federal] = await Promise.all([
  snapshotFamily('senate'),
  snapshotFamily('house'),
]);

const snapshot = {
  version: 1,
  source: {
    publisher: 'Mundx Analytics',
    baseUrl: BASE_URL,
    directoryUrl: `${BASE_URL}/elections.html`,
    retrievedAt: new Date().toISOString(),
  },
  senatorial,
  federal,
};

const canonical = `${JSON.stringify(snapshot)}\n`;
const sha256 = createHash('sha256').update(canonical).digest('hex');
await writeFile(OUTPUT, canonical);
console.log(JSON.stringify({
  output: OUTPUT,
  sha256,
  counts: {
    senatorial: senatorial.length,
    federal: federal.length,
    federalWholeLga: federal.filter(seat => seat.wholeLgas).length,
  },
}, null, 2));