import assert from 'node:assert/strict'
import { test } from 'node:test'
import { orderPrice, parseOrders } from '../src/orders.mjs'

test('the export is read as one object per order', () => {
  const [order] = parseOrders(
    'id,name,postcode,qty_m3,wood,paid\no-1,Ann,SY23 1AA,2,hardwood,cod\n',
  )
  assert.deepEqual(order, {
    id: 'o-1',
    name: 'Ann',
    postcode: 'SY23 1AA',
    qty_m3: '2',
    wood: 'hardwood',
    paid: 'cod',
  })
})

test('hardwood is £95.00 and softwood £70.00 a cubic metre', () => {
  assert.equal(orderPrice({ qty_m3: '2', wood: 'hardwood' }), 19000)
  assert.equal(orderPrice({ qty_m3: '1.5', wood: 'softwood' }), 10500)
})
