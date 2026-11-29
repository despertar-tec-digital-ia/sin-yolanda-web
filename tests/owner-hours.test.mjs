import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import vm from 'node:vm';
import {projectPublicRelease} from '../scripts/editorial/public-release.mjs';
import {ownerHoursData, hoursDataAt, ownerHoursEffectiveAt} from '../scripts/site-quality/owner-hours.mjs';
import {reviewedHoursData} from '../scripts/site-quality/reviewed-hours.mjs';
import {createGbpHoursModel} from '../assets/js/gbp-hours-model.js';

const root = resolve(import.meta.dirname, '..');
const now = '2026-11-29T23:00:00Z';
const expectedSaturday = {'san-antonio': '12:00', 'el-paso': '12:00', houston: '16:00', 'the-woodlands': '16:00'};
const release = projectPublicRelease(root, {now, commit: 'a'.repeat(40)});
const read = file => release.files.get(file) ?? readFileSync(resolve(root, file), 'utf8');
const restaurant = html => [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1])).find(node => node['@type'] === 'Restaurant');
const rowClocks = (html, day) => [...html.match(new RegExp('<dt>' + day + '</dt><dd>([\\s\\S]*?)</dd>'))[1].matchAll(/datetime="([^"]+)"/g)].map(match => match[1]);

test('final ES/EN pages, schema, discovery and summaries match all four owner-confirmed schedules', () => {
  const discovery = JSON.parse(read('discovery.json')), context = {window: {}};
  vm.runInNewContext(read('assets/js/public-data.js'), context);
  for (const [id, saturday] of Object.entries(expectedSaturday)) {
    for (const language of ['es', 'en']) {
      const html = read(language === 'es' ? id + '.html' : 'en/' + id + '/index.html');
      const data = JSON.parse(html.match(/id="sy-reviewed-hours-data">([\s\S]*?)<\/script>/)[1]);
      const browser = createGbpHoursModel(data);
      assert.deepEqual(rowClocks(html, language === 'es' ? 'Sábado' : 'Saturday'), [saturday, '02:00']);
      assert.deepEqual(rowClocks(html, language === 'es' ? 'Domingo' : 'Sunday'), ['12:00', '21:00']);
      assert.deepEqual(rowClocks(html, language === 'es' ? 'Miércoles' : 'Wednesday'), ['16:00']);
      assert.deepEqual(rowClocks(html, language === 'es' ? 'Jueves a Viernes' : 'Thursday to Friday'), ['16:00', '02:00']);
      assert.match(html, language === 'es' ? /Hasta el cierre/ : /Closing/);
      const specs = restaurant(html).openingHoursSpecification;
      assert.deepEqual(specs, browser.specification(id));
      assert.ok(!specs.some(period => period.dayOfWeek.includes('https://schema.org/Wednesday')));
      assert.deepEqual(specs.find(period => period.opens === '00:00').dayOfWeek, ['https://schema.org/Monday', 'https://schema.org/Tuesday']);
      assert.deepEqual(discovery.locations.find(location => location.id === id).openingHoursSpecification, specs);
      assert.ok(html.includes('/assets/js/gbp-hours-client.js?v=20261129-owner-hours'));
      assert.ok(read('assets/js/i18n.js').includes(JSON.stringify(browser.summaryFor(id, 'es')) + ': ' + JSON.stringify(browser.summaryFor(id, 'en'))));
      assert.equal(context.window.SY_DATA.branches.find(branch => branch.id === id).hours, browser.summaryFor(id));
      assert.ok(browser.summaryFor(id).includes(saturday === '12:00' ? 'Sáb 12 pm–2 am' : 'Sáb 4 pm–2 am'));
    }
  }
  assert.ok(read('assets/js/gbp-hours-client.js').includes('gbp-hours-model.js?v=20261129-owner-hours'));
});

test('owner confirmation preserves historical evidence, Guadalajara and dated exceptions', () => {
  assert.equal(hoursDataAt('2026-11-29T06:59:59.999Z'), reviewedHoursData);
  assert.equal(hoursDataAt(ownerHoursEffectiveAt), ownerHoursData);
  assert.equal(ownerHoursData.source.method, 'ownerConfirmation');
  assert.deepEqual(ownerHoursData.locations.find(location => location.branchId === 'san-ignacio'), reviewedHoursData.locations.find(location => location.branchId === 'san-ignacio'));
  for (const location of ownerHoursData.locations) assert.deepEqual(location.specialDates, reviewedHoursData.locations.find(previous => previous.branchId === location.branchId).specialDates);
  const baseline = projectPublicRelease(root, {now, commit: 'a'.repeat(40), hoursData: reviewedHoursData});
  for (const file of ['guadalajara.html', 'guadalajara/posadas/index.html']) assert.equal(read(file), baseline.files.get(file));
});

test('unspecified closing stays open without an invented instant and is rejected without owner confirmation', () => {
  const model = createGbpHoursModel(ownerHoursData);
  for (const id of Object.keys(expectedSaturday)) {
    assert.deepEqual(model.hoursForDate(id, '2026-12-02').periods, [{opens: '16:00', closes: null, closeDate: null, closesAt: null}]);
    assert.equal(model.hoursForDate(id, '2026-12-02').closed, false);
    assert.equal(model.hoursForDate(id, '2026-12-05').periods[0].closeDate, '2026-12-06');
  }
  const invalid = structuredClone(ownerHoursData);
  invalid.source.method = 'locations.getGoogleUpdated';
  assert.throws(() => createGbpHoursModel(invalid), /explicitly confirmed Wednesday/);
});
