/**
 * Turns API errors into messages a customer can act on.
 * Every message says what happened and what to do next.
 */
import { ApiError } from './mockApi';

export type ErrorCode =
  | 'SERVER_ERROR'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'SLOT_TAKEN'
  | 'SLOT_IN_PAST'
  | 'TOO_LATE_TO_CANCEL'
  | 'UNKNOWN';

export type FriendlyError = { code: ErrorCode; title: string; message: string };

/** Where the error happened changes what we tell the customer. */
export type ErrorContext = 'load' | 'book' | 'cancel';

const KNOWN_CODES: ErrorCode[] = [
  'SERVER_ERROR',
  'NOT_FOUND',
  'VALIDATION',
  'SLOT_TAKEN',
  'SLOT_IN_PAST',
  'TOO_LATE_TO_CANCEL',
];

export function errorCode(error: unknown): ErrorCode {
  if (error instanceof ApiError && (KNOWN_CODES as string[]).includes(error.code)) {
    return error.code as ErrorCode;
  }
  return 'UNKNOWN';
}

export function toFriendlyError(error: unknown, context: ErrorContext): FriendlyError {
  const code = errorCode(error);

  switch (code) {
    case 'SLOT_TAKEN':
      return {
        code,
        title: 'That slot was just taken',
        message: 'Someone booked this time a moment before you. You have not been booked. Please pick another time.',
      };
    case 'SLOT_IN_PAST':
      return {
        code,
        title: 'That time has passed',
        message: 'This slot has already started. You have not been booked. Please pick a later time.',
      };
    case 'TOO_LATE_TO_CANCEL':
      return {
        code,
        title: "Can't cancel now",
        message: 'Bookings can only be cancelled up to 2 hours before the visit. Your booking is still confirmed.',
      };
    case 'VALIDATION':
      return {
        code,
        title: 'Please check your details',
        message: 'Name, address and a valid +91 mobile number are required. You have not been booked.',
      };
    case 'NOT_FOUND':
      return {
        code,
        title: 'Service not available',
        message: 'This service is no longer available. Please go back and choose another one.',
      };
    default:
      // SERVER_ERROR, or anything unexpected (for example no connection).
      if (context === 'book') {
        return {
          code,
          title: 'Booking not confirmed',
          message: 'We could not complete your booking, so you have not been booked. Please try again.',
        };
      }
      if (context === 'cancel') {
        return {
          code,
          title: 'Cancellation failed',
          message: 'We could not cancel your booking, so it is still confirmed. Please try again.',
        };
      }
      return {
        code,
        title: 'Something went wrong',
        message: 'Please check your connection and try again.',
      };
  }
}
