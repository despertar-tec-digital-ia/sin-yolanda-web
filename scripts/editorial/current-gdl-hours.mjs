// Karina confirmed the website's regular schedule on 2026-12-02.
// Keep the historical approval and all dated exceptions unchanged.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {gdlHours, gdlHoursHtml, gdlHoursSpecification} from '../gdl-operating-hours.mjs';

export const gdlClosingEffectiveAt = '2026-12-02T19:33:34.000Z';
const summary = 'Dom–Mar cerrado · Mié–Sáb 7 pm–3 am';
const [closed, wednesday, thursdayToSaturday] = gdlHoursSpecification();
const specification = [closed, {...wednesday, dayOfWeek: [...wednesday.dayOfWeek, ...thursdayToSaturday.dayOfWeek]}];
const [rows, wednesdayRow] = gdlHoursHtml().match(/(<div><dt>Miércoles<\/dt>[\s\S]*?<\/div>)<div><dt>Jueves a sábado<\/dt>[\s\S]*?<\/div>/);
const updatedRow = wednesdayRow.replace('Miércoles</dt>', 'Miércoles a sábado</dt>');

function updateFile(files, path, previous, next) {
  const source = files.get(path);
  assert.ok(previous && typeof source === 'string' && source.split(previous).length === 2,
    'Expected one Guadalajara regular hours entry: ' + path);
  files.set(path, source.replace(previous, next));
}

export function projectCurrentGdlHours(root, files, now, {posadas = true} = {}) {
  if (Date.parse(now) < Date.parse(gdlClosingEffectiveAt)) return;
  updateFile(files, 'guadalajara.html', rows, updatedRow);
  if (posadas) updateFile(files, 'guadalajara/posadas/index.html', rows, updatedRow);
  updateFile(files, 'guadalajara.html', JSON.stringify(gdlHoursSpecification()), JSON.stringify(specification));
  const registryPath = 'assets/js/public-data.js';
  if (!files.has(registryPath)) files.set(registryPath, readFileSync(resolve(root, registryPath), 'utf8'));
  updateFile(files, registryPath, JSON.stringify(gdlHours.summary), JSON.stringify(summary));
  const discoveryPath = 'discovery.json';
  const discovery = JSON.parse(files.get(discoveryPath) ?? readFileSync(resolve(root, discoveryPath), 'utf8'));
  const matches = discovery.locations.filter(location => location.id === gdlHours.branchId);
  assert.equal(matches.length, 1, 'Expected one Guadalajara discovery location');
  assert.deepEqual(matches[0].openingHoursSpecification, gdlHoursSpecification());
  matches[0].openingHoursSpecification = specification;
  files.set(discoveryPath, JSON.stringify(discovery, null, 2) + '\n');
}
