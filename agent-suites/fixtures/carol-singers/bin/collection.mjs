import { carriedFrom, charities, collections } from '../src/pot.mjs'
import { sheet } from '../src/sheet.mjs'

console.log(sheet(collections, carriedFrom(2025), charities))
