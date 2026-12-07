import { loadMatches, loadTeams } from '../src/data.mjs'

const id = process.argv[2]
const team = loadTeams().find((entry) => entry.id === id)
if (!team) {
  console.error(
    `Usage: npm run matches -- <team>, one of ${loadTeams()
      .map((t) => t.id)
      .join(', ')}`,
  )
  process.exit(2)
}
console.log(team.name)
for (const match of loadMatches().filter((entry) => entry.team === id))
  console.log(`${match.date}  ${match.kickoff}  ${match.home ? 'H' : 'A'}  ${match.opponent}`)
