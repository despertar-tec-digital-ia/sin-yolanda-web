import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {projectPublicRelease} from '../scripts/editorial/public-release.mjs';
import {cjAddressEffectiveAt} from '../scripts/editorial/current-cj-address.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const commit = 'a'.repeat(40);
const address = 'Paseo Triunfo de la República 5617 Norte, colonia Partido Díaz, C.P. 32417, Ciudad Juárez, Chihuahua, México.';

test('the official Ciudad Juárez address agrees across landing, map and site data', () => {
  const {files} = projectPublicRelease(root, {commit, now: cjAddressEffectiveAt});
  const html = files.get('ciudad-juarez.html');
  assert.ok(html.includes('<strong>Paseo Triunfo de la República 5617 Norte</strong><span>colonia Partido Díaz, C.P. 32417, Ciudad Juárez, Chihuahua, México</span>'));
  const mapUrls = [...html.matchAll(/(?:href|src)="(https:\/\/www\.google\.com\/maps[^"]+)"/g)]
    .map(([, url]) => new URL(url.replaceAll('&amp;', '&')));
  assert.equal(mapUrls.length, 2);
  for (const map of mapUrls) assert.equal(map.searchParams.get('destination') ?? map.searchParams.get('q'), address.slice(0, -1));
  for (const path of ['ciudad-juarez.html', 'eventos.html', 'la-cantina.html', 'tienda.html', 'assets/js/site.js', 'assets/js/public-data.js', 'llms.txt']) {
    const source = files.get(path);
    assert.ok(source.includes(address.slice(0, -1)), path);
    assert.doesNotMatch(source, /Av\. Paseo Triunfo de la República 5617|Paseo\+Triunfo\+de\+la\+Rep%C3%BAblica\+5617%2C/, path);
  }
  assert.match(html, /11 y 12 de diciembre/);
  assert.match(html, /ig\.me\/m\/sinyolanda\.cdjuarez/);
  assert.doesNotMatch(html, /"@type":"Restaurant"/);
});
