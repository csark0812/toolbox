import { load } from '../src/data.mjs'

const { tools, categories } = load()

for (const category of categories) {
  const deposit = category.depositPence ? `£${category.depositPence / 100} deposit` : 'no deposit'
  console.log(`${category.name} (${category.loanDays}-day loan, ${deposit})`)
  for (const tool of tools.filter((entry) => entry.category === category.id))
    console.log(`  ${tool.id}  ${tool.name}`)
}
