/** Doorstep API (mock). Don't change this file. */

export type Service = { id: string; name: string; durationMinutes: number; pricePaise: number };
export type Slot = { startsAt: string; available: boolean };
export type BookingRequest = { serviceId: string; slotStartsAt: string; customerName: string; mobile: string; address: string };
export type Booking = BookingRequest & { id: string; reference: string; status: 'confirmed' | 'cancelled' };

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const mockOptions = { failureRate: 0.1 };

const services: Service[] = [
  { id: 'clean', name: 'Deep home cleaning', durationMinutes: 180, pricePaise: 349900 },
  { id: 'ac', name: 'AC service', durationMinutes: 60, pricePaise: 59900 },
  { id: 'plumber', name: 'Plumber visit', durationMinutes: 60, pricePaise: 29900 },
  { id: 'electrician', name: 'Electrician visit', durationMinutes: 60, pricePaise: 29900 },
  { id: 'pest', name: 'Pest control', durationMinutes: 120, pricePaise: 149900 },
];
const taken = new Set<string>();

async function network() {
  await new Promise((r) => setTimeout(r, 300 + Math.random() * 1200));
  if (Math.random() < mockOptions.failureRate) throw new ApiError(500, 'SERVER_ERROR', 'Something went wrong.');
}

export async function getServices(): Promise<Service[]> {
  await network();
  return services;
}

/** date: YYYY-MM-DD */
export async function getSlots(serviceId: string, date: string): Promise<Slot[]> {
  await network();
  const service = services.find((s) => s.id === serviceId);
  if (!service) throw new ApiError(404, 'NOT_FOUND', 'Service not found.');
  const lastHour = 18 - Math.ceil(service.durationMinutes / 60);
  const slots: Slot[] = [];
  for (let hour = 9; hour <= lastHour; hour++) {
    const startsAt = new Date(`${date}T${String(hour).padStart(2, '0')}:00:00+05:30`).toISOString();
    const busy = (hour + Number(date.slice(-2)) + serviceId.length) % 4 === 0;
    slots.push({ startsAt, available: !busy && !taken.has(serviceId + startsAt) });
  }
  return slots;
}

export async function createBooking(request: BookingRequest): Promise<Booking> {
  await network();
  if (!/^\+91[6-9]\d{9}$/.test(request.mobile) || !request.customerName.trim() || !request.address.trim()) {
    throw new ApiError(400, 'VALIDATION', 'Name, address and a +91 mobile number are required.');
  }
  if (new Date(request.slotStartsAt).getTime() <= Date.now()) {
    throw new ApiError(422, 'SLOT_IN_PAST', 'This slot has already started.');
  }
  const key = request.serviceId + request.slotStartsAt;
  if (taken.has(key) || Math.random() < 0.2) {
    taken.add(key);
    throw new ApiError(409, 'SLOT_TAKEN', 'Sorry, someone just booked this slot.');
  }
  taken.add(key);
  const id = Math.random().toString(36).slice(2, 10);
  return { ...request, id, reference: `DS-${id.slice(0, 5).toUpperCase()}`, status: 'confirmed' };
}

export async function cancelBooking(booking: Booking): Promise<Booking> {
  await network();
  if (new Date(booking.slotStartsAt).getTime() - Date.now() < 2 * 60 * 60 * 1000) {
    throw new ApiError(422, 'TOO_LATE_TO_CANCEL', 'Bookings can only be cancelled up to 2 hours before.');
  }
  return { ...booking, status: 'cancelled' };
}
