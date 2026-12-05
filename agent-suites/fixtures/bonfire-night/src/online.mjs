// The online booking form posts its fields as strings; ticked boxes come through as "on".
import { ticketPrice } from './tickets.mjs'

export function priceFromForm(form) {
  return ticketPrice(Number(form.age), true, form.parking === 'on', form.concession === 'on')
}
