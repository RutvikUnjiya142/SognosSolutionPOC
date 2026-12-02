import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import { mockOptions } from '../src/api/mockApi';
import type { Service } from '../src/api/client';
import { BookingsProvider, useBookings } from '../src/store/BookingsContext';

jest.setTimeout(15000);

const service: Service = { id: 'ac', name: 'AC service', durationMinutes: 60, pricePaise: 59900 };
const customer = { name: '  Priya Sharma ', mobile: '9876543210', address: 'Flat 302, MG Road, Pune' };
const futureSlot = '2099-01-01T03:30:00.000Z';
const remember = { rememberDetails: true };

/** Renders the provider and hands back the live context value. */
async function renderStore() {
  const ref: { current: ReturnType<typeof useBookings> | null } = { current: null };
  function Probe() {
    ref.current = useBookings();
    return null;
  }
  await ReactTestRenderer.act(async () => {
    ReactTestRenderer.create(
      <BookingsProvider>
        <Probe />
      </BookingsProvider>,
    );
  });
  return ref as { current: ReturnType<typeof useBookings> };
}

describe('bookings store', () => {
  let random: jest.SpyInstance;

  beforeEach(async () => {
    mockOptions.failureRate = 0;
    await createAsyncStorage('doorstep').clear();
  });

  afterEach(() => {
    random?.mockRestore();
  });

  it('books, keeps the booking and saves it on the device', async () => {
    random = jest.spyOn(Math, 'random').mockReturnValue(0.5); // no random SLOT_TAKEN
    const store = await renderStore();

    let bookingId = '';
    await ReactTestRenderer.act(async () => {
      const booking = await store.current.book(service, futureSlot, customer, remember);
      bookingId = booking.id;
    });

    expect(store.current.bookings).toHaveLength(1);
    const [booking] = store.current.bookings;
    expect(booking).toMatchObject({
      id: bookingId,
      status: 'confirmed',
      serviceId: 'ac',
      customerName: 'Priya Sharma', // trimmed
      mobile: '+919876543210',
      service,
    });
    expect(booking.reference).toMatch(/^DS-/);

    const saved = JSON.parse((await createAsyncStorage('doorstep').getItem('bookings.v1')) ?? '[]');
    expect(saved).toHaveLength(1);
    expect(saved[0].id).toBe(bookingId);
  });

  it('does not record a booking or save any details when the slot was taken', async () => {
    random = jest.spyOn(Math, 'random').mockReturnValue(0.1); // triggers the mock's random SLOT_TAKEN
    const store = await renderStore();

    await ReactTestRenderer.act(async () => {
      await expect(
        store.current.book(service, '2099-01-02T03:30:00.000Z', customer, remember),
      ).rejects.toMatchObject({ code: 'SLOT_TAKEN' });
    });

    expect(store.current.bookings).toHaveLength(0);
    expect(store.current.savedCustomer).toBeNull();
    expect(await createAsyncStorage('doorstep').getItem('customer.v1')).toBeNull();
  });

  it('saves details after a confirmed booking only when the customer agrees', async () => {
    random = jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const store = await renderStore();

    await ReactTestRenderer.act(async () => {
      await store.current.book(service, '2099-01-05T03:30:00.000Z', customer, remember);
    });
    expect(store.current.savedCustomer).toEqual({ ...customer, name: 'Priya Sharma' });
    expect(await createAsyncStorage('doorstep').getItem('customer.v1')).not.toBeNull();

    await ReactTestRenderer.act(async () => {
      await store.current.book(service, '2099-01-06T03:30:00.000Z', customer, { rememberDetails: false });
    });
    expect(store.current.savedCustomer).toBeNull();
    expect(await createAsyncStorage('doorstep').getItem('customer.v1')).toBeNull();
  });

  it('cancels a booking and saves the new status', async () => {
    random = jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const store = await renderStore();

    let bookingId = '';
    await ReactTestRenderer.act(async () => {
      bookingId = (await store.current.book(service, '2099-01-03T03:30:00.000Z', customer, remember)).id;
    });
    await ReactTestRenderer.act(async () => {
      await store.current.cancel(bookingId);
    });

    expect(store.current.bookings[0].status).toBe('cancelled');
    const saved = JSON.parse((await createAsyncStorage('doorstep').getItem('bookings.v1')) ?? '[]');
    expect(saved[0].status).toBe('cancelled');
  });

  it('restores saved bookings when the app starts again', async () => {
    random = jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const first = await renderStore();
    await ReactTestRenderer.act(async () => {
      await first.current.book(service, '2099-01-04T03:30:00.000Z', customer, remember);
    });

    const restarted = await renderStore();
    expect(restarted.current.ready).toBe(true);
    expect(restarted.current.bookings).toHaveLength(1);
  });
});
