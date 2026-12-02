/**
 * App-wide booking state.
 *
 * Booking and cancelling run here rather than inside a screen, so the result is
 * saved even if the customer leaves the screen while the request is in flight.
 *
 * Customer details (personal data) are handled in two ways:
 * - `draft`: what the customer is typing in the current booking. Memory only,
 *   kept while they go back to pick another time, cleared when they leave the
 *   booking (back to Services) or after a successful booking.
 * - `savedCustomer`: stored on the phone only after a successful booking, and
 *   only if the customer chose "Save my details for next time".
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { doorstepApi } from '../api/client';
import type { Service } from '../api/client';
import { toApiMobile } from '../utils/validation';
import type { CustomerDetails } from '../utils/validation';
import { forgetCustomer, loadBookings, loadCustomer, saveBookings, saveCustomer } from './storage';
import type { SavedBooking } from './storage';

export type { SavedBooking };

type BookOptions = { rememberDetails: boolean };

type BookingsContextValue = {
  /** False until saved bookings have been read from the device. */
  ready: boolean;
  bookings: SavedBooking[];
  /** Details saved on the phone after a successful booking (if the customer agreed). */
  savedCustomer: CustomerDetails | null;
  /** Unsent form details for the booking in progress. */
  draft: CustomerDetails | null;
  setDraft: (details: CustomerDetails | null) => void;
  forgetSavedCustomer: () => void;
  book: (
    service: Service,
    slotStartsAt: string,
    customer: CustomerDetails,
    options: BookOptions,
  ) => Promise<SavedBooking>;
  cancel: (bookingId: string) => Promise<SavedBooking>;
};

const BookingsContext = createContext<BookingsContextValue | null>(null);

export function BookingsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [bookings, setBookings] = useState<SavedBooking[]>([]);
  const [savedCustomer, setSavedCustomer] = useState<CustomerDetails | null>(null);
  const [draft, setDraft] = useState<CustomerDetails | null>(null);

  // Always-current copy for use inside async callbacks.
  const bookingsRef = useRef(bookings);
  bookingsRef.current = bookings;

  useEffect(() => {
    Promise.all([loadBookings(), loadCustomer()]).then(([storedBookings, storedCustomer]) => {
      setBookings(storedBookings);
      setSavedCustomer(storedCustomer);
      setReady(true);
    });
  }, []);

  const updateBookings = useCallback((next: SavedBooking[]) => {
    bookingsRef.current = next;
    setBookings(next);
    saveBookings(next);
  }, []);

  const forgetSavedCustomer = useCallback(() => {
    setSavedCustomer(null);
    forgetCustomer();
  }, []);

  const book = useCallback<BookingsContextValue['book']>(
    async (service, slotStartsAt, details, { rememberDetails }) => {
      const trimmed = { name: details.name.trim(), mobile: details.mobile, address: details.address.trim() };

      const booking = await doorstepApi.createBooking({
        serviceId: service.id,
        slotStartsAt,
        customerName: trimmed.name,
        mobile: toApiMobile(trimmed.mobile),
        address: trimmed.address,
      });

      const saved: SavedBooking = { ...booking, service, bookedAt: new Date().toISOString() };
      updateBookings([...bookingsRef.current, saved]);

      // Only confirmed details are ever stored, and only with the customer's consent.
      if (rememberDetails) {
        setSavedCustomer(trimmed);
        saveCustomer(trimmed);
      } else {
        forgetSavedCustomer();
      }
      setDraft(null);
      return saved;
    },
    [updateBookings, forgetSavedCustomer],
  );

  const cancel = useCallback<BookingsContextValue['cancel']>(
    async bookingId => {
      const existing = bookingsRef.current.find(b => b.id === bookingId);
      if (!existing) {
        throw new Error(`Booking ${bookingId} not found`);
      }
      const { service, bookedAt, ...apiBooking } = existing;
      const updated = await doorstepApi.cancelBooking(apiBooking);

      const saved: SavedBooking = { ...updated, service, bookedAt };
      updateBookings(bookingsRef.current.map(b => (b.id === bookingId ? saved : b)));
      return saved;
    },
    [updateBookings],
  );

  const value = useMemo(
    () => ({ ready, bookings, savedCustomer, draft, setDraft, forgetSavedCustomer, book, cancel }),
    [ready, bookings, savedCustomer, draft, forgetSavedCustomer, book, cancel],
  );

  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}

export function useBookings(): BookingsContextValue {
  const context = useContext(BookingsContext);
  if (!context) {
    throw new Error('useBookings must be used inside <BookingsProvider>');
  }
  return context;
}
