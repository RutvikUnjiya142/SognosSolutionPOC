import { ApiError, doorstepApi, withRetry } from '../src/api/client';
import { toFriendlyError } from '../src/api/errors';
import * as mockApi from '../src/api/mockApi';

const serverError = () => new ApiError(500, 'SERVER_ERROR', 'Something went wrong.');

describe('withRetry', () => {
  it('retries server errors and returns the first success', async () => {
    const call = jest
      .fn()
      .mockRejectedValueOnce(serverError())
      .mockRejectedValueOnce(serverError())
      .mockResolvedValue('ok');
    await expect(withRetry(call, { delayMs: 0 })).resolves.toBe('ok');
    expect(call).toHaveBeenCalledTimes(3);
  });

  it('gives up after the retry limit', async () => {
    const call = jest.fn().mockRejectedValue(serverError());
    await expect(withRetry(call, { retries: 2, delayMs: 0 })).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    expect(call).toHaveBeenCalledTimes(3);
  });

  it('does not retry errors that will not change (e.g. 404)', async () => {
    const call = jest.fn().mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Service not found.'));
    await expect(withRetry(call, { delayMs: 0 })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(call).toHaveBeenCalledTimes(1);
  });
});

describe('createBooking is never retried automatically', () => {
  afterEach(() => jest.restoreAllMocks());

  it('calls the API exactly once even when it fails', async () => {
    const spy = jest.spyOn(mockApi, 'createBooking').mockRejectedValue(serverError());
    await expect(
      doorstepApi.createBooking({
        serviceId: 'ac',
        slotStartsAt: '2099-01-01T03:30:00.000Z',
        customerName: 'Priya',
        mobile: '+919876543210',
        address: 'Pune',
      }),
    ).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('toFriendlyError', () => {
  it('tells the customer clearly that a failed booking did not go through', () => {
    const error = toFriendlyError(serverError(), 'book');
    expect(error.title).toBe('Booking not confirmed');
    expect(error.message).toMatch(/not been booked/);
  });

  it('handles a slot taken by someone else', () => {
    const error = toFriendlyError(new ApiError(409, 'SLOT_TAKEN', 'x'), 'book');
    expect(error.code).toBe('SLOT_TAKEN');
    expect(error.message).toMatch(/pick another time/);
  });

  it('reassures the customer when a cancel fails', () => {
    expect(toFriendlyError(serverError(), 'cancel').message).toMatch(/still confirmed/);
    expect(toFriendlyError(new ApiError(422, 'TOO_LATE_TO_CANCEL', 'x'), 'cancel').message).toMatch(
      /still confirmed/,
    );
  });

  it('copes with errors that are not ApiErrors (e.g. no connection)', () => {
    const error = toFriendlyError(new TypeError('Network request failed'), 'load');
    expect(error.code).toBe('UNKNOWN');
    expect(error.message).toMatch(/try again/);
  });
});
