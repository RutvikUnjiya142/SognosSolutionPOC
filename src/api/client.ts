/**
 * Thin wrapper around the mock API (src/api/mockApi.ts, unchanged from the brief).
 *
 * Any call can fail with 500 SERVER_ERROR. Reads are safe to repeat, so they are
 * retried quietly before the customer ever sees an error. Creating a booking is
 * NOT retried automatically: the API has no idempotency key, so a blind retry
 * could book the customer twice on a real server. The customer retries on purpose.
 */
import * as api from './mockApi';
import { ApiError } from './mockApi';
import type { Booking, BookingRequest, Service, Slot } from './mockApi';

export { ApiError };
export type { Booking, BookingRequest, Service, Slot };

type RetryOptions = { retries?: number; delayMs?: number };

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

function isRetryable(error: unknown): boolean {
  return error instanceof ApiError && error.status >= 500;
}

export async function withRetry<T>(
  call: () => Promise<T>,
  { retries = 2, delayMs = 400 }: RetryOptions = {},
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (attempt >= retries || !isRetryable(error)) {
        throw error;
      }
      await sleep(delayMs * (attempt + 1));
    }
  }
}

export const doorstepApi = {
  getServices: (): Promise<Service[]> => withRetry(() => api.getServices()),

  getSlots: (serviceId: string, date: string): Promise<Slot[]> =>
    withRetry(() => api.getSlots(serviceId, date)),

  /** Not retried automatically: see the note at the top of this file. */
  createBooking: (request: BookingRequest): Promise<Booking> => api.createBooking(request),

  /** Cancelling twice has the same result as cancelling once, so it is safe to retry. */
  cancelBooking: (booking: Booking): Promise<Booking> => withRetry(() => api.cancelBooking(booking)),
};
