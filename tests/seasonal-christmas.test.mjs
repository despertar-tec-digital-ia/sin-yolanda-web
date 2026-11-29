import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {projectChristmas, loadChristmas} from '../scripts/editorial/seasonal-christmas.mjs';

const root = resolve(import.meta.dirname, '..');
const files = ['the-woodlands.html', 'en/the-woodlands/index.html', 'houston.html', 'san-antonio.html', 'el-paso.html', 'guadalajara.html'];
const input = () => new Map(files.map(file => [file, readFileSync(resolve(root, file), 'utf8')]));

test('The Woodlands shows the Christmas block in both languages only inside its season', () => {
  const config = loadChristmas(root);
  const during = projectChristmas(root, input(), '2026-12-15T18:00:00Z');
  assert.equal(during.metadata.active, true);
  assert.equal(during.metadata.nextTransitionAt, config.expiresAt);
  const es = during.files.get('the-woodlands.html'), en = during.files.get('en/the-woodlands/index.html');
  assert.match(es, /Navidad en<br>Sin Yolanda\.[\s\S]*Pronto anunciamos los eventos de la temporada/);
  assert.match(en, /Christmas at<br>Sin Yolanda\.[\s\S]*Holiday events coming soon/);
  for (const html of [es, en]) {
    assert.equal(html.split('data-christmas-season').length - 1, 1);
    // The block follows the hero, before the rest of the branch page.
    assert.ok(html.indexOf('data-christmas-season') > html.indexOf('id="the-woodlands"'));
    assert.ok(html.indexOf('data-christmas-season') < html.indexOf('id="mesa"'));
    const video = html.match(/<video\b[^>]*data-christmas-video[^>]*>/)[0];
    for (const attribute of [' muted', ' loop', ' playsinline', 'preload="none"', ' controls']) assert.ok(video.includes(attribute), attribute);
    assert.doesNotMatch(video, /\sautoplay/);
    assert.match(html, /href="https:\/\/www\.instagram\.com\/sinyolanda\.tw\/"/);
    // Papel picado hangs in swags: star and poinsettia cuts; the blurred backdrop never autoplays or loads early.
    assert.match(html, /sy-xmas-cut-star/); assert.match(html, /sy-xmas-cut-flower/);
    const ambient = html.match(/<video\b[^>]*data-christmas-ambient[^>]*>/)[0];
    assert.match(ambient, /data-src="\/assets\/navidad-2026\//); assert.doesNotMatch(ambient, /\ssrc=|\sautoplay|controls/);
    assert.match(html, /<div class="sy-xmas-ambient" aria-hidden="true">/);
  }
  for (const file of files.slice(2)) assert.equal(during.files.get(file), input().get(file), file + ' stays untouched');
  for (const instant of ['2026-11-20T12:00:00Z', config.expiresAt, '2027-02-01T12:00:00Z']) {
    const outside = projectChristmas(root, input(), instant);
    assert.equal(outside.metadata.active, false, instant);
    for (const file of files) assert.equal(outside.files.get(file), input().get(file), file + ' at ' + instant);
  }
  assert.equal(projectChristmas(root, input(), '2026-11-20T12:00:00Z').metadata.nextTransitionAt, config.publishFrom);
});

test('the season retires at midnight on January 7 in Central time and in cached pages', () => {
  const config = loadChristmas(root);
  assert.equal(config.expiresAt, '2027-01-07T06:00:00.000Z');
  const script = readFileSync(resolve(root, 'assets/js/seasonal-christmas.js'), 'utf8');
  assert.match(script, /christmasExpiresAt/);
  assert.match(script, /block\.remove\(\)/);
  assert.match(script, /prefers-reduced-motion/);
});

test('the clip carries no audio track, so the unlicensed song never reaches the web', () => {
  const bytes = readFileSync(resolve(root, 'assets/navidad-2026/the-woodlands-christmas-ready.mp4'));
  assert.ok(bytes.length < 4 * 1024 * 1024);
  assert.equal(bytes.includes(Buffer.from('soun')), false, 'no sound handler in the MP4');
  assert.equal(bytes.includes(Buffer.from('vide')), true);
});
