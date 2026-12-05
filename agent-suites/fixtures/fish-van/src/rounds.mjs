export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

// Customers grouped by delivery day, in the order of the week.
export function byDay(customers) {
  return DAYS.map((day) => ({
    day,
    customers: customers.filter((customer) => customer.day === day),
  })).filter((group) => group.customers.length)
}
