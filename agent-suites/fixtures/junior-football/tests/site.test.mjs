import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { loadMatches, loadTeams } from '../src/data.mjs'
import { calendar, fold, site, title } from '../src/site.mjs'

test('long calendar lines are folded at 75 characters', () => {
  const line = 'SUMMARY:' + 'x'.repeat(100)
  const parts = fold(line).split('\r\n')
  assert.equal(parts[0].length, 75)
  assert.ok(parts[1].startsWith(' '))
  assert.equal(parts.map((part, i) => (i ? part.slice(1) : part)).join(''), line)
})

test('a match title names the club, the team and the opponent', () => {
  const team = { id: 'u11-reds', name: 'Under-11 Reds' }
  const match = { opponent: 'Redbrook Rangers U11', home: true }
  assert.equal(title(team, match), 'Ashworth Juniors Under-11 Reds v Redbrook Rangers U11 (home)')
})

test('a calendar has one event per match', () => {
  const team = { id: 'u9-blues', name: 'Under-9 Blues' }
  const text = calendar(team, [{ date: '2027-01-16', kickoff: '09:30', opponent: 'X', home: true }])
  assert.equal(text.match(/BEGIN:VEVENT/g).length, 1)
  assert.match(text, /DTSTART;TZID=Europe\/London:20270116T093000/)
})

test('the site in site/ is up to date with the data', () => {
  for (const [path, text] of Object.entries(site(loadTeams(), loadMatches())))
    assert.equal(readFileSync(new URL(`../site/${path}`, import.meta.url), 'utf8'), text, path)
})
