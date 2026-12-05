import { readFileSync } from 'node:fs'

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'))

/** A fresh copy of the bakery's records. */
export function loadStore() {
  return { customers: read('customers'), subscriptions: read('subscriptions') }
}
