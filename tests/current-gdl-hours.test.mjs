import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {projectPublicRelease} from '../scripts/editorial/public-release.mjs';
import {gdlClosingEffectiveAt} from '../scripts/editorial/current-gdl-hours.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const project = now => projectPublicRelease(root, {now, commit: 'a'.repeat(40)}).files;
const branch = data => JSON.parse(data).locations.find(location => location.id === 'san-ignacio');

test('only Guadalajara regular hours move to Wednesday–Saturday 19:00–03:00', () => {
  const before = project(new Date(Date.parse(gdlClosingEffectiveAt) - 1).toISOString());
  const after = project(gdlClosingEffectiveAt);
  for (const page of ['guadalajara.html', 'guadalajara/posadas/index.html']) {
    const source = after.get(page);
    assert.match(source, /<dt>Miércoles a sábado<\/dt><dd><time datetime="19:00">7:00 p\. m\.<\/time>[^]*?<time datetime="03:00">3:00 a\. m\.<\/time>/);
    assert.match(source, /<dt>Domingo a martes<\/dt><dd>Cerrado<\/dd>/);
    assert.doesNotMatch(source, /<dt>Jueves a sábado<\/dt>/);
    assert.deepEqual(source.match(/<section data-gdl-special-hours[^]*?<\/section>/g),
      before.get(page).match(/<section data-gdl-special-hours[^]*?<\/section>/g));
  }
  const baseline = branch(before.get('discovery.json'));
  const current = branch(after.get('discovery.json'));
  const {openingHoursSpecification: periods, ...unchanged} = current;
  const {openingHoursSpecification: initialPeriods, ...initialUnchanged} = baseline;
  assert.deepEqual(unchanged, initialUnchanged);
  assert.deepEqual(periods[0], initialPeriods[0]);
  assert.deepEqual(periods[1].dayOfWeek, ['Wednesday','Thursday','Friday','Saturday'].map(day => 'https://schema.org/' + day));
  assert.equal(periods[1].opens, '19:00');
  assert.equal(periods[1].closes, '03:00');
  assert.ok(after.get('guadalajara.html').includes(JSON.stringify(periods)));
  assert.match(after.get('assets/js/public-data.js'), /Dom–Mar cerrado · Mié–Sáb 7 pm–3 am/);
  assert.deepEqual(JSON.parse(after.get('discovery.json')).locations.filter(l => l.id !== 'san-ignacio'),
    JSON.parse(before.get('discovery.json')).locations.filter(l => l.id !== 'san-ignacio'));
});

test('the regular hours survive after Posadas and the holiday closures expire', () => {
  const after = project('2027-01-03T07:00:00.000Z');
  assert.match(after.get('guadalajara.html'), /<dt>Miércoles a sábado<\/dt>/);
  assert.doesNotMatch(after.get('guadalajara/posadas/index.html'), /<dt>Miércoles a sábado<\/dt>/);
  assert.equal(branch(after.get('discovery.json')).openingHoursSpecification[1].closes, '03:00');
});
