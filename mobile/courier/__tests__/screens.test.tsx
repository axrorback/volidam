import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { configure } from '@volidam/shared'
import React from 'react'
import { courierApi, type CourierOrder, type Offer } from '../src/api'
import { DeliveryProofScreen } from '../src/screens/DeliveryProofScreen'
import { OfferCard } from '../src/screens/OfferCard'

configure({ apiUrl: 'http://test/api/v1', wsUrl: 'ws://test', app: 'courier' })
const wrap = (el: React.ReactElement) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } })}>{el}</QueryClientProvider>

test('accepting an offer calls the API and reports the orders', async () => {
  const offer: Offer = {
    offer_id: 'off1', kind: 'OFFER', is_batch: true, order_count: 2, title: '2 ta yaqin buyurtma', distance_m: 800, route_km: 3.2, estimated_minutes: 18,
    expires_at: new Date(Date.now() + 30000).toISOString(), status: 'PENDING',
    orders: [
      { order_id: 'o1', order_number: 'VLDM-26-001', sequence: 1, address: 'Chilonzor 1', latitude: 41.3, longitude: 69.2, total_amount: '40000', payment_method: 'CASH', payment_status: 'UNPAID', volume_liters: '38', item_count: 2 },
      { order_id: 'o2', order_number: 'VLDM-26-002', sequence: 2, address: 'Chilonzor 2', latitude: 41.31, longitude: 69.21, total_amount: '20000', payment_method: 'CLICK', payment_status: 'PAID', volume_liters: '19', item_count: 1 },
    ],
  }
  jest.spyOn(courierApi, 'acceptOffer').mockResolvedValue({ orders: [{ id: 'o1' } as CourierOrder, { id: 'o2' } as CourierOrder] })
  const onAccepted = jest.fn()
  await render(<OfferCard offer={offer} onAccepted={onAccepted} onGone={jest.fn()} />)
  expect(screen.getByText('2 ta yaqin buyurtma')).toBeTruthy()
  expect(screen.getByText(/yig'iladigan naqd: 40 000 so'm/)).toBeTruthy()
  await fireEvent.press(screen.getByTestId('accept-offer'))
  await waitFor(() => expect(onAccepted).toHaveBeenCalledWith(['o1', 'o2']))
})

test('delivery proof uploads camera photo with a fresh GPS fix', async () => {
  const complete = jest.spyOn(courierApi, 'complete').mockResolvedValue({ order: {} as CourierOrder, verification: { result: 'VERIFIED', distance_m: 12, review_status: 'NOT_REQUIRED' } })
  const navigation = { popToTop: jest.fn(), navigate: jest.fn(), goBack: jest.fn() }
  await render(wrap(<DeliveryProofScreen navigation={navigation as never} route={{ key: 'd', name: 'DeliveryProof', params: { id: 'o1' } } as never} />))
  await fireEvent.press(screen.getByTestId('submit-proof'))
  expect(complete).not.toHaveBeenCalled() // nothing captured yet

  await fireEvent.press(screen.getByTestId('capture'))
  await screen.findByText(/GPS: 41.311000, 69.279000/)
  await fireEvent.press(screen.getByTestId('submit-proof'))
  await waitFor(() => expect(complete).toHaveBeenCalledTimes(1))
  expect(complete.mock.calls[0][0]).toBe('o1')
  expect(complete.mock.calls[0][1]).toMatchObject({ photo: { uri: 'file:///tmp/photo.jpg' }, latitude: 41.311, longitude: 69.279, accuracy: 8 })
  await waitFor(() => expect(navigation.popToTop).toHaveBeenCalled())
})
