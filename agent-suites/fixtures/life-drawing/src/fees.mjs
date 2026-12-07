// Session prices and discounts, in pence.
export const RATES = { morning: 900, evening: 1100, 'long pose': 1600 }
export const MEMBER_DISCOUNT = 200
export const CONCESSION_DISCOUNT = 150

export const pounds = (pence) => `£${(pence / 100).toFixed(2)}`
