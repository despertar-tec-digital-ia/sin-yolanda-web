import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {projectMarinero, loadMarinero} from '../scripts/editorial/menu-marinero.mjs';
import {marineroSource, restoreMarineroSource} from '../scripts/menu-marinero-2026-12/source-contract.mjs';

const root = resolve(import.meta.dirname, '..');
const config = loadMarinero(root);
const pages = Object.keys(config.pages);
const others = ['san-ignacio/menu/index.html', 'houston.html', 'san-antonio.html'];
const input = () => new Map([...pages, ...others].map(file => [file, readFileSync(resolve(root, file), 'utf8')]));
const hash = value => createHash('sha256').update(value).digest('hex');

test('the Menu Marinero carries the 14 printed dishes with their printed prices', () => {
  assert.equal(config.items.length, 14);
  const price = id => config.items.find(item => item.id === id);
  assert.equal(price('grilled-octopus').price, '32.50');
  assert.deepEqual(price('coastal-ceviche').variants, [['Plate', '18'], ['Tostada', '12']]);
  assert.deepEqual(price('tuna-tostada').variants, [['Habanero', '11'], ['Strawberry', '11']]);
  assert.equal(price('green-aguachile').price, '19.50');
  assert.equal(price('oysters-rockefeller').price, '27');
  // Only open USA branches; never San Diego or Ciudad Juárez.
  assert.deepEqual(pages.map(file => file.split('/menu')[0]).sort(), ['el-paso', 'en/san-antonio', 'houston', 'san-antonio', 'the-woodlands']);
});

test('each open USA menu gains one Marinero group, in its language, linked from its navigation', () => {
  const out = projectMarinero(root, input(), '2026-12-02T12:00:00Z');
  for (const [file, page] of Object.entries(config.pages)) {
    const html = out.files.get(file);
    assert.equal(html.split('data-menu-marinero').length - 1, 1, file);
    assert.equal(html.split('data-source-key="menu-marinero-2026-12::').length - 1, 14, file);
    assert.match(html, /<link rel="stylesheet" href="\/assets\/css\/menu-marinero\.css\?v=/);
    if (!page.standalone) {
      assert.match(html, /<body data-menu-polish /, file);
      assert.match(html, /menu-text-polish\.css\?v=/, file);
      assert.match(html, /menu-search-polish\.js\?v=/, file);
      assert.ok(html.indexOf('id="marinero"') > html.indexOf('id="food"'), file);
      assert.match(html, /<a href="#food">[^<]*<\/a><a href="#marinero">Marinero<\/a>/, file);
    }
    if (page.language === 'es') {
      assert.match(html, /Menú Marinero[\s\S]*Tostadas y ceviches[\s\S]*Camarón fresco, pepino/);
      assert.match(html, /<dt>Plato<\/dt>/); assert.match(html, /<dt>Fresa<\/dt>/);
      assert.match(html, /aria-label="Barra de ostiones y mariscos"/);
    } else {
      assert.match(html, /Menu Marinero[\s\S]*Tostadas and Ceviche[\s\S]*Fresh shrimp, cucumber/);
    }
    assert.match(html, /20%/);
    // Search and category links keep working: the section carries the menu's own hooks.
    assert.match(html, /<section id="marinero" class="sy-mar" data-menu-group data-menu-marinero/);
    assert.equal(html.split('class="sy-mar-sec ').length - 1, 3);
  }
  assert.doesNotMatch(out.files.get('el-paso/menu/index.html'), /data-menu-polish|menu-text-polish/);
  for (const file of others) assert.equal(out.files.get(file), input().get(file), file + ' stays untouched');
  const before = projectMarinero(root, input(), '2026-11-30T12:00:00Z');
  for (const file of pages) assert.equal(before.files.get(file), input().get(file));
});

test('the Menu Marinero layer restores exact earlier manifest bytes', () => {
  for (const [file, entry] of Object.entries(marineroSource.files)) {
    const source = readFileSync(resolve(root, file), 'utf8');
    assert.equal(hash(source), entry.afterSha256, file);
    assert.equal(hash(restoreMarineroSource(file, source)), entry.beforeSha256, file);
    assert.throws(() => restoreMarineroSource(file, source + entry.patches[0].after), /ambiguous/);
  }
});
