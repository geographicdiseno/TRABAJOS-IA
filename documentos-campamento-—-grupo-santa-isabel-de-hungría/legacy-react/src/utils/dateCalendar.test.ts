import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarMonthGrid,
  combineTextAndDate,
  extractYearFromDate,
  formatCampDate,
  formatDayMonthEs,
  formatShortDate,
  parseIsoDate,
} from './dateCalendar';

test('parseIsoDate validates ISO dates and rejects malformed inputs', () => {
  assert.deepEqual(parseIsoDate('2026-08-07'), { year: 2026, month: 8, day: 7 });
  assert.equal(parseIsoDate('07 Agosto 2026'), null);
  assert.equal(parseIsoDate('2026-13-01'), null);
  assert.equal(parseIsoDate(''), null);
});

test('Spanish date formatters convert ISO dates cleanly and preserve legacy strings', () => {
  assert.equal(formatShortDate('2026-08-07'), '07/08/2026');
  assert.equal(formatCampDate('2026-08-07'), '07 Agosto 2026');
  assert.equal(formatDayMonthEs('2026-08-02'), '02 de Agosto');
  assert.equal(extractYearFromDate('2026-08-02', '2025'), '2026');
  assert.equal(extractYearFromDate('02 de Agosto', '2026'), '2026');
  assert.equal(formatCampDate('Por confirmar'), 'Por confirmar');
});

test('combineTextAndDate joins text and formatted ISO date gracefully', () => {
  assert.equal(combineTextAndDate('Argentina', '2026-01-15'), 'Argentina (15/01/2026)');
  assert.equal(combineTextAndDate('Perú', ''), 'Perú');
  assert.equal(combineTextAndDate('', '2026-01-15'), '15/01/2026');
});

test('buildCalendarMonthGrid builds a 42-cell Monday-first grid for August 2026', () => {
  // Aug 1, 2026 is a Saturday -> 5 leading days from July (Mon Jul 27..Fri Jul 31)
  const grid = buildCalendarMonthGrid(2026, 8);
  assert.equal(grid.length, 42);
  assert.deepEqual(grid[0], { iso: '2026-07-27', day: 27, inMonth: false });
  assert.deepEqual(grid[5], { iso: '2026-08-01', day: 1, inMonth: true });
  assert.deepEqual(grid[35], { iso: '2026-08-31', day: 31, inMonth: true });
  assert.deepEqual(grid[36], { iso: '2026-09-01', day: 1, inMonth: false });
});
