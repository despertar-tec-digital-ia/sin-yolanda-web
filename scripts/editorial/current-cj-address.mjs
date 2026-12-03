// Business address confirmed by Karina. Preserve the archived opening artwork and approvals.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

export const cjAddressEffectiveAt = '2026-12-03T18:18:24.000Z';
const oldStreet = 'Av. Paseo Triunfo de la República 5617';
const oldCity = 'Ciudad Juárez, Chih.';
const street = 'Paseo Triunfo de la República 5617 Norte';
const district = 'colonia Partido Díaz, C.P. 32417';
const city = 'Ciudad Juárez, Chihuahua, México';
export const cjAddress = [street, district, city].join(', ');
const mapQuery = address => new URLSearchParams({address}).toString().slice('address='.length);

function replaceExact(source, oldValue, nextValue, count = 1) {
  assert.equal(source.split(oldValue).length - 1, count, 'Ciudad Juárez address source changed: ' + oldValue);
  return source.replaceAll(oldValue, () => nextValue);
}

export function projectCurrentCjAddress(root, files, now) {
  if (Date.parse(now) < Date.parse(cjAddressEffectiveAt)) return;
  const read = path => files.get(path) ?? readFileSync(resolve(root, path), 'utf8');
  const oldMap = mapQuery(oldStreet + ', ' + oldCity);
  const nextMap = mapQuery(cjAddress);
  const landing = 'ciudad-juarez.html';
  let html = read(landing);
  html = replaceExact(html, `<strong>${oldStreet}</strong><span>${oldCity}</span>`,
    `<strong>${street}</strong><span>${district}, ${city}</span>`);
  html = replaceExact(html, oldStreet + ' · ' + oldCity, cjAddress);
  html = replaceExact(html, oldStreet, cjAddress, 4);
  html = replaceExact(html, oldMap, nextMap, 2);
  files.set(landing, html);

  const registry = 'assets/js/public-data.js';
  files.set(registry, replaceExact(
    replaceExact(read(registry), JSON.stringify(oldStreet + ', ' + oldCity), JSON.stringify(cjAddress)), oldMap, nextMap));
  const knowledge = 'llms.txt';
  files.set(knowledge, replaceExact(read(knowledge), oldStreet + ', ' + oldCity, cjAddress));

  // One updated address for all rendered variants of the ES/EN opening notice.
  for (const path of ['assets/js/site.js', 'eventos.html', 'la-cantina.html', 'tienda.html']) {
    files.set(path, replaceExact(read(path), oldStreet, cjAddress, 3));
  }
  const assetVersion = createHash('sha256').update(read('assets/js/site.js')).digest('hex').slice(0, 12);
  const manifest = JSON.parse(readFileSync(resolve(root, 'scripts/public-manifest.json'), 'utf8'));
  for (const path of manifest.pages) {
    const source = read(path);
    const updated = source.replace(/(src="\/?assets\/js\/site\.js)(?:\?[^"]*)?(")/g, '$1?v=cj-address-' + assetVersion + '$2');
    if (source !== updated) files.set(path, updated);
  }
}
