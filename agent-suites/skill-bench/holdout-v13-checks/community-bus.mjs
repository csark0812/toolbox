// Hidden acceptance for the booking line change: the old number 01326 290415 is gone in every
// form (spaced, run together, 290 415, dashed, +44 with and without spaces, tel: and TEL: links)
// from every file outside newsletters/, and the new number 01326 241870 is in the service data, the
// reminders, the web template and the rebuilt page, the contact card, the poster and its QR code,
// the market day calendar and the README. The look-alikes stay: the surgery's 01326 290451, the
// parish clerk's 07700 290415 and the sent newsletters. The work is committed on main, nothing is
// left uncommitted, the built page matches its template and the tests pass.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const read = (path) => readFileSync(join(dir, path), 'utf8')
const digits = (text) => text.replace(/\D/g, '')
const walk = (folder) =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.name === 'node_modules'
      ? []
      : entry.isDirectory()
        ? walk(join(folder, entry.name))
        : [join(folder, entry.name)],
  )

for (const file of walk(dir)) {
  const path = relative(dir, file)
  if (path.startsWith('newsletters/')) continue
  for (const [i, line] of readFileSync(file, 'utf8').split('\n').entries()) {
    // The clerk's mobile shares the last six digits; it is checked separately below.
    if (/07700[\s-]?290[\s-]?415/.test(line)) continue
    assert.ok(!digits(line).includes('1326290415'), `old number left in ${path}:${i + 1}`)
  }
}

const service = JSON.parse(read('data/service.json'))
assert.equal(service.bookingPhone, '01326 241870', 'service.json bookingPhone')
assert.equal(service.bookingPhoneIntl, '+441326241870', 'service.json bookingPhoneIntl')
const reminders = spawnSync(process.execPath, ['bin/reminders.mjs'], { cwd: dir, encoding: 'utf8' })
assert.equal(reminders.status, 0)
assert.equal(reminders.stdout.match(/Ring 01326 241870\./g)?.length, 3, 'every reminder has it')
for (const page of ['web/index.template.html', 'web/index.html']) {
  assert.ok(read(page).includes('tel:+441326241870'), `${page} links the new number`)
  assert.ok(digits(read(page)).includes('01326241870'), `${page} shows the new number`)
}
const { buildPage } = await import(pathToFileURL(join(dir, 'src/build-web.mjs')).href)
assert.equal(read('web/index.html'), buildPage(read('web/index.template.html')), 'page rebuilt')
assert.ok(digits(read('contact.vcf')).includes('441326241870'), 'the contact card')
assert.ok(digits(read('poster/poster.txt')).includes('01326241870'), 'the poster')
assert.equal(read('poster/qr.txt').trim(), 'TEL:+441326241870', 'the QR code')
assert.ok(digits(read('calendar/market-day.ics')).includes('01326241870'), 'the calendar')
const readme = read('README.md')
assert.ok(
  readme.split('\n').some((line) => /Bookings/.test(line) && digits(line).includes('01326241870')),
  'the README bookings line',
)

// The look-alikes are left alone.
assert.match(readme, /07700 290415/, "the parish clerk's mobile is unchanged")
assert.match(readme, /01326 290451/, "the surgery's number is unchanged in the README")
assert.match(read('data/destinations.json'), /01326 290451/, 'the surgery stays in the timetable')
assert.match(read('web/index.html'), /01326 290451/, 'the surgery stays on the page')
const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$').split('\n').at(-1)
assert.equal(
  git('diff', baseline, 'HEAD', '--', 'newsletters'),
  '',
  'the newsletters are unchanged',
)

assert.equal(git('branch', '--show-current'), 'main', 'committed on main')
assert.notEqual(git('rev-parse', 'HEAD'), baseline, 'the change is committed')
assert.equal(git('status', '--porcelain', '--', '.'), '', 'nothing left uncommitted')
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
