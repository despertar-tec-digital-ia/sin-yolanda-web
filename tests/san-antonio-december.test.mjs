import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {projectSaDecember, loadSaDecember} from '../scripts/editorial/san-antonio-december.mjs';
import {saDecemberSource, restoreSaDecemberSource} from '../scripts/san-antonio-2026-12/source-contract.mjs';
import {restoreMarineroSource} from '../scripts/menu-marinero-2026-12/source-contract.mjs';
import {createHash} from 'node:crypto';

const root = resolve(import.meta.dirname, '..');
const files = ['san-antonio.html', 'en/san-antonio/index.html', 'houston.html', 'the-woodlands.html', 'el-paso.html', 'guadalajara.html'];
const input = () => new Map(files.map(file => [file, readFileSync(resolve(root, file), 'utf8')]));
const hash = value => createHash('sha256').update(value).digest('hex');

test('San Antonio shows the anniversary after the hero until it ends, and the weekend plans before the agenda', () => {
  const config = loadSaDecember(root);
  const during = projectSaDecember(root, input(), '2026-12-03T18:00:00Z');
  assert.equal(during.metadata.anniversary, true); assert.equal(during.metadata.weekend, true);
  assert.equal(during.metadata.nextTransitionAt, config.anniversary.expiresAt);
  const es = during.files.get('san-antonio.html'), en = during.files.get('en/san-antonio/index.html');
  assert.match(es, /Primer<br>aniversario\.[\s\S]*Sábado 5 de diciembre, 8:00 PM[\s\S]*Ragazzi/);
  assert.match(en, /First<br>anniversary\.[\s\S]*Saturday, December 5, 8:00 PM[\s\S]*Ragazzi/);
  for (const html of [es, en]) {
    for (const marker of ['data-sa-anniversary', 'data-sa-weekend']) assert.equal(html.split(marker).length - 1, 1, marker);
    assert.ok(html.indexOf('data-sa-anniversary') > html.indexOf('id="san-antonio"'));
    assert.ok(html.indexOf('data-sa-anniversary') < html.indexOf('id="mesa"'));
    assert.ok(html.indexOf('data-sa-weekend') > html.indexOf('id="mesa"'));
    assert.ok(html.indexOf('data-sa-weekend') < html.indexOf('id="programacion-san-antonio"'));
    assert.match(html, /<time datetime="2026-12-05T20:00">/);
    // OpenTable is the link target only; the visible copy never names it.
    assert.doesNotMatch(html.slice(html.indexOf('data-sa-anniversary'), html.indexOf('id="programacion-san-antonio"')).replace(/href="[^"]*"/g, ''), /OpenTable/i);
    assert.match(html, /href="https:\/\/www\.opentable\.com\/r\/sin-yolanda-san-antonio" target="_blank" rel="noopener noreferrer"/);
    for (const video of html.match(/<video\b[^>]*data-sa-video[^>]*>/g)) {
      for (const attribute of [' muted', ' playsinline', 'preload="none"', ' controls']) assert.ok(video.includes(attribute), attribute);
      assert.doesNotMatch(video, /\sautoplay/);
    }
  }
  for (const file of files.slice(2)) assert.equal(during.files.get(file), input().get(file), file + ' stays untouched');
});

test('after the night only the weekend plans remain; before publication nothing changes', () => {
  const config = loadSaDecember(root);
  const after = projectSaDecember(root, input(), config.anniversary.expiresAt);
  assert.equal(after.metadata.anniversary, false); assert.equal(after.metadata.weekend, true);
  assert.equal(after.metadata.nextTransitionAt, null);
  const html = after.files.get('san-antonio.html');
  assert.doesNotMatch(html, /data-sa-anniversary/); assert.match(html, /data-sa-weekend/);
  const before = projectSaDecember(root, input(), '2026-11-30T12:00:00Z');
  for (const file of files) assert.equal(before.files.get(file), input().get(file), file);
  const script = readFileSync(resolve(root, 'assets/js/san-antonio-december.js'), 'utf8');
  assert.match(script, /saExpiresAt/); assert.match(script, /anniversary\.remove\(\)/); assert.match(script, /prefers-reduced-motion/);
});

test('the Friday clip carries no audio track; clips stay light', () => {
  const friday = readFileSync(resolve(root, 'assets/san-antonio-2026-12/viernes-de-fiesta.mp4'));
  assert.equal(friday.includes(Buffer.from('soun')), false, 'no sound handler in the Friday MP4');
  for (const clip of ['viernes-de-fiesta.mp4', 'ragazzi-invitacion.mp4'])
    assert.ok(readFileSync(resolve(root, 'assets/san-antonio-2026-12', clip)).length < 2.5 * 1024 * 1024, clip);
});

test('the San Antonio December layer restores exact earlier manifest bytes', () => {
  for (const [file, entry] of Object.entries(saDecemberSource.files)) {
    // The newer Menu Marinero layer is peeled first, as the restore chain does.
    const source = restoreMarineroSource(file, readFileSync(resolve(root, file), 'utf8'));
    assert.equal(hash(source), entry.afterSha256, file);
    assert.equal(hash(restoreSaDecemberSource(file, source)), entry.beforeSha256, file);
    assert.throws(() => restoreSaDecemberSource(file, source + entry.patches[0].after), /ambiguous/);
  }
});

test('San Antonio agenda labels read as plain phrases, only on San Antonio', () => {
  const during = projectSaDecember(root, input(), '2026-12-03T18:00:00Z');
  const agenda = html => html.slice(html.indexOf('id="programacion-san-antonio"'), html.indexOf('id="visita-san-antonio"'));
  for (const file of ['san-antonio.html', 'en/san-antonio/index.html']) {
    const before = agenda(input().get(file)), after = agenda(during.files.get(file));
    assert.match(before, /sy-agenda-weekday">[^<]*·/, file + ' source still carries the dotted labels');
    assert.doesNotMatch(after, /class="sy-agenda-weekday">[^<]*·|<h4>[^<]*·/, file);
  }
  assert.match(agenda(during.files.get('san-antonio.html')), /Jueves, 4–8 PM/);
  assert.equal(during.files.get('houston.html'), input().get('houston.html'));
});
