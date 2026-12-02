// Newest public-source layer: peel exactly the Christmas season allowlist before older guards.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {restoreSaDecemberSource} from '../san-antonio-2026-12/source-contract.mjs';
import {restoreMarineroSource} from '../menu-marinero-2026-12/source-contract.mjs';
export const christmasSource = JSON.parse(readFileSync(new URL('./source-patches.json', import.meta.url)));
export function restoreChristmasSource(file, source) {
  // Newest layer first: Menu Marinero, then San Antonio December.
  source = restoreSaDecemberSource(file, restoreMarineroSource(file, source));
  const entry = christmasSource.files[file];
  if (!entry) return source;
  source = source.replaceAll('\r\n', '\n');
  if (!source.includes(entry.marker)) return source;
  for (const patch of [...entry.patches].reverse()) {
    assert.equal(source.split(patch.after).length - 1, 1, 'Christmas season patch changed or became ambiguous: ' + file);
    source = source.replace(patch.after, () => patch.before);
  }
  return source;
}
