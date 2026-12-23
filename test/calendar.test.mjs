import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseICS } from '../src/widgets/calendar.js';

const now = new Date(2026, 11, 23, 8);
const event = (...lines) => `BEGIN:VEVENT\r\n${lines.join('\r\n')}\r\nEND:VEVENT\r\n`;
const days = (ics) => parseICS(ics, now).map((e) => `${e.at.getMonth() + 1}/${e.at.getDate()} ${e.at.getHours()}`);

test('weekly on two days, counted, with one day left out', () => {
  const ics = event(
    'UID:a',
    'DTSTART:20261201T090000',
    'RRULE:FREQ=WEEKLY;BYDAY=TU,TH;COUNT=6',
    'EXDATE:20261210T090000',
    'SUMMARY:gym',
  );
  assert.deepEqual(days(ics), ['12/1 9', '12/3 9', '12/8 9', '12/15 9', '12/17 9']);
});

test('the 31st skips the months without one', () => {
  const ics = event('UID:b', 'DTSTART:20250131T090000', 'RRULE:FREQ=MONTHLY', 'SUMMARY:m');
  assert.deepEqual(days(ics).slice(0, 3), ['12/31 9', '1/31 9', '3/31 9']);
});

test('the second Monday, until a date', () => {
  const rule = 'RRULE:FREQ=MONTHLY;BYDAY=2MO;UNTIL=20270201T000000Z';
  assert.deepEqual(days(event('UID:c', 'DTSTART:20250113T090000', rule, 'SUMMARY:x')), ['12/14 9', '1/11 9']);
});

test('all day, every year', () => {
  const all = parseICS(event('UID:d', 'DTSTART;VALUE=DATE:20201225', 'RRULE:FREQ=YEARLY', 'SUMMARY:x'), now);
  assert.equal(all[0].allDay, true);
  assert.equal(all[0].at.getDate(), 25);
});

test('one date of a series, moved', () => {
  const ics =
    event('UID:e', 'DTSTART:20261221T100000', 'RRULE:FREQ=DAILY;COUNT=4', 'SUMMARY:d') +
    event('UID:e', 'RECURRENCE-ID:20261223T100000', 'DTSTART:20261223T150000', 'SUMMARY:d');
  assert.deepEqual(days(ics).sort(), ['12/21 10', '12/22 10', '12/23 15', '12/24 10']);
});
