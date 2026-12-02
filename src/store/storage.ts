/**
 * On-device persistence. The API has no "list my bookings" endpoint, so the
 * app keeps its own copy of the customer's bookings (and their last-used
 * details, so they don't retype them next time).
 */
import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import type { Booking, Service } from '../api/client';
import type { CustomerDetails } from '../utils/validation';

/** A booking plus the service it was for, so the list can show name and price. */
export type SavedBooking = Booking & { service: Service; bookedAt: string };

const storage = createAsyncStorage('doorstep');

const KEYS = {
  bookings: 'bookings.v1',
  customer: 'customer.v1',
};

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch (error) {
    console.warn(`Could not read ${key}`, error);
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await storage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // The booking itself succeeded on the server; failing to cache it locally
    // must not turn a confirmed booking into an error for the customer.
    console.warn(`Could not save ${key}`, error);
  }
}

export const loadBookings = () => readJson<SavedBooking[]>(KEYS.bookings, []);
export const saveBookings = (bookings: SavedBooking[]) => writeJson(KEYS.bookings, bookings);

export const loadCustomer = () => readJson<CustomerDetails | null>(KEYS.customer, null);
export const saveCustomer = (customer: CustomerDetails) => writeJson(KEYS.customer, customer);
export async function forgetCustomer(): Promise<void> {
  try {
    await storage.removeItem(KEYS.customer);
  } catch (error) {
    console.warn('Could not remove saved details', error);
  }
}
