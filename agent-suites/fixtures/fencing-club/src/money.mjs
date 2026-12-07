/** Whole pence as pounds, for example 2500 → £25.00. */
export const pounds = (pence) => `£${(pence / 100).toFixed(2)}`
