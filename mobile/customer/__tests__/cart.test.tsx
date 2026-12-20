import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { configure } from '@volidam/shared'
import React from 'react'
import { cartApi, type Cart } from '../src/api'
import { CartView } from '../src/screens/CartScreen'
import { withQuery } from '../test/utils'

configure({ apiUrl: 'http://test/api/v1', wsUrl: 'ws://test', app: 'customer' })

const cart = (qty: number, extra: Partial<Cart> = {}): Cart => ({
  items: [{
    id: 'i1', product: { id: 'p1', name: 'Suv 19 L', volume_liters: '19.00', image: null, sku: 'W19' }, quantity: qty,
    unit_price: '20000.00', original_unit_price: '20000.00', line_total: String(20000 * qty), line_discount: '0', available_quantity: 10, issues: [],
  }],
  item_count: qty, subtotal: String(20000 * qty), discount: '0', delivery_fee: '5000', total: String(20000 * qty + 5000), currency: 'UZS',
  total_volume_liters: '19', is_valid: true, issues: [], ...extra,
})

test('shows server totals and updates quantity through the API', async () => {
  jest.spyOn(cartApi, 'get').mockResolvedValue(cart(1))
  const update = jest.spyOn(cartApi, 'update').mockResolvedValue(cart(2))
  const onCheckout = jest.fn()
  await render(withQuery(<CartView onCheckout={onCheckout} />))
  expect(await screen.findByTestId('cart-total')).toHaveTextContent("25 000 so'm")
  await fireEvent.press(screen.getByText('+'))
  await waitFor(() => expect(update).toHaveBeenCalledWith('i1', 2))
  expect(await screen.findByText("45 000 so'm")).toBeTruthy()
  await fireEvent.press(screen.getByTestId('checkout'))
  expect(onCheckout).toHaveBeenCalled()
})

test('blocks checkout when the server reports cart issues', async () => {
  jest.spyOn(cartApi, 'get').mockResolvedValue(cart(1, { is_valid: false, issues: ['MIN_ORDER_AMOUNT'] }))
  const onCheckout = jest.fn()
  await render(withQuery(<CartView onCheckout={onCheckout} />))
  expect(await screen.findByText('Buyurtma summasi minimal miqdordan kam.')).toBeTruthy()
  await fireEvent.press(screen.getByTestId('checkout'))
  expect(onCheckout).not.toHaveBeenCalled()
})
