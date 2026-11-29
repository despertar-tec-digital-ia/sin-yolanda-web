// Karina's November 29 instruction supersedes USA weekly hours, preserving the
// reviewed GBP snapshot and all Guadalajara/dated exceptions as historical evidence.
import reviewedData from './reviewed-hours-20261119.json' with {type: 'json'};

export const ownerHoursEffectiveAt = '2026-11-29T07:00:00.000Z';
export const ownerHoursData = structuredClone(reviewedData);
ownerHoursData.revision = '20261129-owner-hours';
ownerHoursData.observedAt = ownerHoursEffectiveAt;
ownerHoursData.source = {provider: 'Sin Yolanda', method: 'ownerConfirmation', confirmedOn: '2026-11-29'};
for (const location of ownerHoursData.locations) {
  if (location.branchId === 'san-ignacio') continue;
  const noonSaturday = ['san-antonio', 'el-paso'].includes(location.branchId);
  location.regularPeriods = [
    {openDay: 'WEDNESDAY', openTime: '16:00', closeDay: null, closeTime: null, closeDayOffset: null},
    {openDay: 'THURSDAY', openTime: '16:00', closeDay: 'FRIDAY', closeTime: '02:00', closeDayOffset: 1},
    {openDay: 'FRIDAY', openTime: '16:00', closeDay: 'SATURDAY', closeTime: '02:00', closeDayOffset: 1},
    {openDay: 'SATURDAY', openTime: noonSaturday ? '12:00' : '16:00', closeDay: 'SUNDAY', closeTime: '02:00', closeDayOffset: 1},
    {openDay: 'SUNDAY', openTime: '12:00', closeDay: 'SUNDAY', closeTime: '21:00', closeDayOffset: 0},
  ];
}
export const hoursDataAt = now => Date.parse(now) >= Date.parse(ownerHoursEffectiveAt) ? ownerHoursData : reviewedData;
