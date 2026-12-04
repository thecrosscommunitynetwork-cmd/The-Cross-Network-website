// Tests for the calendar feed reader. Run: node --test sidequest/tests/ical.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIcs, eventsBetween } from '../site/ical.js';

const ics = (...events) => ['BEGIN:VCALENDAR', ...events.flatMap(e => ['BEGIN:VEVENT', ...e, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
const list = (feed, from, to) => eventsBetween(parseIcs(feed), from, to);

test('a one-off event in UK time, with its address, description and end time', () => {
  const r = list(ics(['UID:a', 'SUMMARY:Story time', 'DTSTART;TZID=Europe/London:20270106T103000', 'DTEND;TZID=Europe/London:20270106T113000',
    'LOCATION:Wigan Library\\, Life Centre\\, The Wiend', 'DESCRIPTION:<p>Songs &amp; rhymes</p><p>Free\\, drop in</p>']), '2027-01-01', '2027-01-31');
  assert.deepEqual(r, [{ title: 'Story time', where: 'Wigan Library', address: 'Wigan Library, Life Centre, The Wiend', about: 'Songs & rhymes\nFree, drop in', date: '2027-01-06', time: '10:30', ends: '11:30' }]);
});

test('UTC times are shown in UK time, including summer time', () => {
  const r = list(ics(['UID:b', 'SUMMARY:Summer fair', 'DTSTART:20270710T090000Z', 'DTEND:20270710T120000Z']), '2027-07-01', '2027-07-31');
  assert.equal(r[0].time, '10:00'); assert.equal(r[0].ends, '13:00');
});

test('folded lines are joined', () => {
  const r = list('BEGIN:VEVENT\r\nUID:c\r\nSUMMARY:Lego\r\n  club\r\nDTSTART;VALUE=DATE:20270105\r\nEND:VEVENT', '2027-01-01', '2027-01-31');
  assert.equal(r[0].title, 'Lego club'); assert.equal(r[0].time, '');
});

test('weekly repeats, with cancelled dates and an end date', () => {
  const r = list(ics(['UID:d', 'SUMMARY:Knit and natter', 'DTSTART;TZID=Europe/London:20261103T140000', 'RRULE:FREQ=WEEKLY;UNTIL=20270126T235959Z;BYDAY=TU',
    'EXDATE;TZID=Europe/London:20261229T140000']), '2026-12-15', '2027-02-28');
  assert.deepEqual(r.map(e => e.date), ['2026-12-15', '2026-12-22', '2027-01-05', '2027-01-12', '2027-01-19', '2027-01-26']);
});

test('every other week, from the first week', () => {
  const r = list(ics(['UID:e', 'SUMMARY:Chess', 'DTSTART;TZID=Europe/London:20261201T180000', 'RRULE:FREQ=WEEKLY;WKST=SU;INTERVAL=2;BYDAY=TU']), '2027-01-01', '2027-01-31');
  assert.deepEqual(r.map(e => e.date), ['2027-01-12', '2027-01-26']);
});

test('monthly on the first Monday and the last Thursday', () => {
  const feed = ics(['UID:f', 'SUMMARY:Book club', 'DTSTART;TZID=Europe/London:20260105T100000', 'RRULE:FREQ=MONTHLY;BYDAY=1MO'],
    ['UID:g', 'SUMMARY:History talk', 'DTSTART;TZID=Europe/London:20260129T190000', 'RRULE:FREQ=MONTHLY;UNTIL=20270401T000000Z;BYDAY=-1TH']);
  assert.deepEqual(list(feed, '2027-01-01', '2027-05-31').map(e => e.title + ' ' + e.date), [
    'Book club 2027-01-04', 'History talk 2027-01-28', 'Book club 2027-02-01', 'History talk 2027-02-25',
    'Book club 2027-03-01', 'History talk 2027-03-25', 'Book club 2027-04-05', 'Book club 2027-05-03']);
});

test('a repeat limited by a count stops after that many times', () => {
  const r = list(ics(['UID:h', 'SUMMARY:Course', 'DTSTART;TZID=Europe/London:20270101T100000', 'RRULE:FREQ=WEEKLY;COUNT=3;BYDAY=FR']), '2027-01-01', '2027-03-01');
  assert.deepEqual(r.map(e => e.date), ['2027-01-01', '2027-01-08', '2027-01-15']);
});

test('one changed date replaces that occurrence; a cancelled change removes it', () => {
  const feed = ics(['UID:i', 'SUMMARY:Craft club', 'DTSTART;TZID=Europe/London:20270104T100000', 'RRULE:FREQ=WEEKLY;BYDAY=MO'],
    ['UID:i', 'SUMMARY:Craft club (moved)', 'RECURRENCE-ID;TZID=Europe/London:20270111T100000', 'DTSTART;TZID=Europe/London:20270112T100000'],
    ['UID:i', 'SUMMARY:Craft club', 'RECURRENCE-ID;TZID=Europe/London:20270118T100000', 'DTSTART;TZID=Europe/London:20270118T100000', 'STATUS:CANCELLED']);
  assert.deepEqual(list(feed, '2027-01-04', '2027-01-25').map(e => e.title + ' ' + e.date), ['Craft club 2027-01-04', 'Craft club (moved) 2027-01-12', 'Craft club 2027-01-25']);
});

test('daily and yearly repeats', () => {
  const feed = ics(['UID:j', 'SUMMARY:Holiday club', 'DTSTART;TZID=Europe/London:20270215T100000', 'RRULE:FREQ=DAILY;COUNT=3'],
    ['UID:k', 'SUMMARY:Library birthday', 'DTSTART;VALUE=DATE:20200216', 'RRULE:FREQ=YEARLY']);
  assert.deepEqual(list(feed, '2027-02-01', '2027-02-28').map(e => e.title + ' ' + e.date), ['Holiday club 2027-02-15', 'Library birthday 2027-02-16', 'Holiday club 2027-02-16', 'Holiday club 2027-02-17']);
});

test('broken or empty feeds give no events', () => {
  assert.deepEqual(list('', '2027-01-01', '2027-01-31'), []);
  assert.deepEqual(list(ics(['UID:x', 'SUMMARY:No date']), '2027-01-01', '2027-01-31'), []);
  assert.deepEqual(list(ics(['UID:y', 'DTSTART:20270101T100000Z']), '2027-01-01', '2027-01-31'), [], 'no title');
});
