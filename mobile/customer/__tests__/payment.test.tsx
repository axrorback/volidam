import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { configure } from '@volidam/shared'
import React from 'react'
import { Linking } from 'react-native'
import { orderApi } from '../src/api'
import { PaymentScreen } from '../src/screens/PaymentScreen'
import { withQuery } from '../test/utils'

configure({ apiUrl: 'http://test/api/v1', wsUrl: 'ws://test', app: 'customer' })
jest.mock('@volidam/shared', () => ({ ...jest.requireActual('@volidam/shared'), useSocket: () => ({ connected: false, send: () => false }) }))

const order = (payment_status: string) => ({ id: 'o1', order_number: 'VLDM-26-001', status: 'PENDING_PAYMENT', payment_status, total_amount: '40000.00' })

test('opening Click never marks the order paid; only the backend status does', async () => {
  const detail = jest.spyOn(orderApi, 'detail').mockResolvedValue(order('PENDING') as never)
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)
  const navigation = { navigate: jest.fn(), replace: jest.fn(), goBack: jest.fn() }
  await render(withQuery(<PaymentScreen navigation={navigation as never} route={{ key: 'p', name: 'Payment', params: { orderId: 'o1', paymentUrl: 'https://my.click.uz/services/pay?x=1' } } as never} />))

  await fireEvent.press(await screen.findByTestId('open-click'))
  expect(open).toHaveBeenCalledWith('https://my.click.uz/services/pay?x=1')
  expect(screen.getByText(/Click to'lovni tasdiqlashini kutyapmiz/)).toBeTruthy()
  expect(navigation.replace).not.toHaveBeenCalled()

  detail.mockResolvedValue(order('PAID') as never)
  await fireEvent.press(screen.getByText('Holatni tekshirish'))
  await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('OrderDetail', { id: 'o1' }))
})
