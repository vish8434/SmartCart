import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';

const order = {
  id: 1,
  order_number: 'SC-1',
  status: 'completed',
  grand_total: 100,
  delivered_at: '2026-12-01T00:00:00Z',
  customer_name: 'A',
  address: { line1: 'x', city: 'c', state: 's', pincode: '1' },
  items: [{ product_name: 'P', quantity: 1 }],
};

const getOrders = vi.fn();
vi.mock('../services/deliveryService', () => ({ deliveryService: { getOrders: (...a) => getOrders(...a) } }));

import Deliveries from '../pages/delivery/Deliveries';

describe('Deliveries', () => {
  it('renders when the API has no pickup lists', async () => {
    getOrders.mockResolvedValue({ toDeliver: [], delivered: [order] });
    render(<Deliveries />);
    await waitFor(() => expect(screen.getByText('Return pickups (0)')).toBeTruthy());
  });

  it('renders delivered and return-pickup cards', async () => {
    getOrders.mockResolvedValue({
      toDeliver: [],
      delivered: [order],
      toPickup: [{ ...order, status: 'completed', return_status: 'approved', return_reason: 'damaged' }],
      pickedUp: [],
    });
    render(<Deliveries />);
    await waitFor(() => expect(screen.getByText('Return pickups (1)')).toBeTruthy());
    fireEvent.click(screen.getByText('Delivered (1)'));
    await waitFor(() => expect(screen.getByText('SC-1')).toBeTruthy());
    fireEvent.click(screen.getByText('Return pickups (1)'));
    await waitFor(() => expect(screen.getByText('Return reason: damaged')).toBeTruthy());
  });
});
