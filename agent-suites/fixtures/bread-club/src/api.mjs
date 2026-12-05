import { HttpError } from './errors.mjs'

export function handle(request, store) {
  try {
    if (request.method === 'GET' && request.path === '/me/subscription')
      return { status: 200, body: mySubscription(request, store) }
    throw new HttpError(404, 'Not found')
  } catch (error) {
    if (error instanceof HttpError) return { status: error.status, body: { error: error.message } }
    throw error
  }
}

function mySubscription(request, store) {
  const subscription = store.subscriptions.find((entry) => entry.customerId === request.customerId)
  if (!subscription) throw new HttpError(404, 'Not found')
  return subscription
}
