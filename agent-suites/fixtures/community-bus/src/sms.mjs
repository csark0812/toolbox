// The text message sent the evening before a booked journey.
export function reminderText(booking, service) {
  return `${service.name}: your seat to ${booking.to} is booked for ${booking.date}. Can't make it? Ring ${service.bookingPhone}.`
}
