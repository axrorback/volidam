import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { ApiError, configure } from '@volidam/shared'
import React from 'react'
import { addressApi, orderApi, type Address } from '../src/api'
import { CheckoutScreen } from '../src/screens/CheckoutScreen'
import { withQuery } from '../test/utils'

configure({ apiUrl: 'http://test/api/v1', wsUrl: 'ws://test', app: 'customer' })

const address: Address = {
  id: 'a1', title: 'HOME', label: '', full_address: 'Chilonzor 1', entrance: '2', floor: '3', apartment: '12', instructions: '',
  latitude: 41.3, longitude: 69.2, gps_accuracy: 5, is_default: true,
}
const summary = { items: [], item_count: 2, subtotal: '40000', discount: '0', delivery_fee: '0', total: '40000', currency: 'UZS', total_volume_liters: '38', is_valid: true, issues: [] }

test('requires address confirmation and reuses the idempotency key on retry', async () => {
  jest.spyOn(addressApi, 'list').mockResolvedValue([address])
  jest.spyOn(orderApi, 'preview').mockResolvedValue({ address: {}, distance_from_current_m: 20, summary })
  const checkout = jest.spyOn(orderApi, 'checkout')
    .mockRejectedValueOnce(new ApiError('NETWORK_ERROR', 'timeout', 0))
    .mockResolvedValueOnce({ id: 'o1', payment_method: 'CASH' } as never)
  const navigation = { navigate: jest.fn(), replace: jest.fn(), goBack: jest.fn() }
  await render(withQuery(<CheckoutScreen navigation={navigation as never} route={{ key: 'c', name: 'Checkout' } as never} />))

  await screen.findByText("Jami")
  await fireEvent.press(screen.getByTestId('place-order'))
  expect(checkout).not.toHaveBeenCalled() // address not confirmed yet

  await fireEvent.press(screen.getByTestId('confirm-address'))
  await fireEvent.press(screen.getByTestId('place-order'))
  await waitFor(() => expect(checkout).toHaveBeenCalledTimes(1))
  await fireEvent.press(screen.getByTestId('place-order'))
  await waitFor(() => expect(checkout).toHaveBeenCalledTimes(2))

  const [firstInput, firstKey] = checkout.mock.calls[0]
  const [, secondKey] = checkout.mock.calls[1]
  expect(firstInput).toMatchObject({ address_id: 'a1', payment_method: 'CASH', address_confirmed: true })
  expect(firstKey).toBe(secondKey)
  await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('OrderDetail', { id: 'o1' }))
})
