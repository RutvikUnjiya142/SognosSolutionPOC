# Doorstep – customer app

The first version of the Doorstep customer app, built with React Native and TypeScript. Customers can browse services, pick a day and an exact time slot, enter their details and book, get a clear confirmation, and view or cancel their upcoming bookings.

The backend is the provided `mockApi.ts`, used exactly as supplied ([src/api/mockApi.ts](src/api/mockApi.ts) is byte-for-byte identical to the original).

## Running the app

**Requirements:** Node 22.11 or later, JDK 17, Android SDK (Android Studio) with an emulator or a USB-connected phone.

```sh
git clone https://github.com/RutvikUnjiya142/SognosSolutionPOC.git
cd SognosSolutionPOC
npm install

# Terminal 1: start the JavaScript bundler
npm start

# Terminal 2: build and install on the emulator or connected phone
npm run android
```

iOS: `bundle install && cd ios && bundle exec pod install && cd .. && npm run ios`. The app was developed and tested on Android; iOS uses the same code but has not been run on a device.

## Checks

```sh
npm test          # 36 unit and store tests
npm run lint      # ESLint
npx tsc --noEmit  # TypeScript
```

The tests run with the timezone set to `America/New_York` (see [jest.config.js](jest.config.js)) to prove that times are shown in IST whatever the phone's timezone is.

## Screens

1. **Services:** name, price and duration for each service. Pull to refresh.
2. **Choose a time:** today plus the next 6 days, with a grid of start times in IST.
3. **Your details:** name, mobile (+91) and address, with a summary of the booking.
4. **Booking confirmed:** booking reference, date and time, address and price.
5. **My bookings:** upcoming bookings (soonest first) with cancel, then past and cancelled bookings.

## How the brief's priorities are handled

The brief asks for an app that feels *"quick and trustworthy: no confusing times, no surprise errors, and no customer left wondering whether their booking actually went through."*

### No confusing times
- The API uses UTC, but slots are 9 AM to 6 PM **IST**. All dates and times are shown in IST regardless of the phone's timezone, labelled "IST" ([src/utils/time.ts](src/utils/time.ts)). India has no daylight saving, so a fixed +05:30 offset is used instead of relying on `Intl` timezone support on Android.
- The 7 day options are built from the **IST** calendar date. At 1 AM in India the UTC date is still the previous day.
- Each slot shows its start time, and the summary shows the full range (for example 1:00 PM – 4:00 PM for a 3-hour cleaning).

### No surprise errors
- **Past slots are hidden.** `getSlots` returns today's already-started slots as `available: true`, and booking one fails with `422 SLOT_IN_PAST`. The app hides them and shows "No times left today" with a shortcut to tomorrow.
- **Server errors on reads are retried quietly.** Every call fails about 10% of the time. `getServices`, `getSlots` and `cancelBooking` are retried up to 2 more times with backoff before the customer sees anything ([src/api/client.ts](src/api/client.ts)).
- **Form validation matches the API.** The mobile rule follows the API's actual check (`[6-9]` followed by 9 digits, stricter than the docs). Pasted numbers like `+91 98765 43210` or `09876543210` are cleaned up automatically. Errors show under each field before anything is sent.
- **Every API error has a friendly message** that says what happened and what to do next ([src/api/errors.ts](src/api/errors.ts)).
- **Prices** are converted from paise to rupees with Indian digit grouping (₹3,499, ₹1,00,000).

### No customer left wondering
- **Bookings are never retried automatically.** `createBooking` has no idempotency key, so an automatic retry could book the customer twice on a real server. On failure the customer sees "Booking not confirmed… you have not been booked" and retries on purpose, with their details still filled in.
- **No double bookings from double taps.** The Confirm button is locked while the request is in flight.
- **The customer can't leave mid-booking.** The back button is blocked until the request finishes. The booking runs in the app-wide store, not in the screen, so the result is saved even if the screen closes.
- **Slot taken (409).** The customer goes back to the time grid with an explanation and freshly loaded slots. Their details are kept, so they only pick a new time.
- **The confirmation can't be resubmitted.** After success the form is removed from the navigation history, so Back can't lead to booking the same slot again.
- **Bookings survive restarts.** There is no "list bookings" endpoint, so bookings are stored on the phone and shown in My bookings.
- **Cancelling is safe.** It asks for confirmation. Within 2 hours of the visit the Cancel button is replaced by an explanation, and `TOO_LATE_TO_CANCEL` is still handled if the cut-off passes while the screen is open.
- **Out-of-order responses are ignored.** Switching days quickly can never show one day's slots under another day.

### Protecting the customer from their own mistakes
- A slot the customer already booked shows **"Booked by you"**, even after the mock forgets it on restart.
- For the same service, slots that overlap an existing booking show **"Overlaps your booking"** (for example 2 PM after booking a 3-hour cleaning at 1 PM). Different services may overlap, since different professionals can visit at the same time.

### Personal data
- Name, mobile and address are only stored on the phone **after a confirmed booking** and only if the customer leaves **"Save my details for next time"** on. A **Clear** link removes them. Details from failed attempts are never stored.
- Unsent form details are kept only while the customer is in the booking flow (for example after "slot taken") and are cleared when they leave it.
- Personal data is never written to logs.

## Assumptions

1. **A `500` on `createBooking` means nothing was booked.** This is true for the mock, where the error is thrown before anything is saved. A real backend should support an idempotency key so that retries are safe even if the server fails after saving.
2. **Any slot that has not started can be booked.** The mock only rejects slots that have already started. A minimum notice period (for example 1 hour) would be a business decision and a small change to the slot filter in [SlotsScreen.tsx](src/screens/SlotsScreen.tsx).
3. **Bookings are stored per phone.** Without a "list my bookings" endpoint, a customer who changes phones won't see earlier bookings.

## Known mock limitations

- **Cancelling doesn't release the slot.** `cancelBooking` only changes the status, so the slot stays unavailable until the app restarts. The app shows the server's answer ("Booked") instead of offering a slot that would fail with `409`. A real backend that frees the slot needs no app change.
- **Taken slots reset on restart.** The mock keeps them in memory. The app's own bookings still show as "Booked by you".

## Project structure

```
src/
  api/          mockApi.ts (unchanged), client.ts (retries), errors.ts (customer messages)
  utils/        time.ts (IST), format.ts (price, duration), validation.ts (form rules)
  store/        BookingsContext.tsx (app state), storage.ts (on-device storage)
  hooks/        useAsync.ts (loading with stale-response protection)
  navigation/   RootNavigator.tsx, types.ts
  screens/      Services, Slots, Details, Confirmation, MyBookings
  components/   Button, state views, booking summary, header link
  theme/        colours, spacing, type
__tests__/      unit tests and store tests
```

**Libraries:** React Navigation (native stack) for screens and AsyncStorage for on-device storage. State uses React Context, because the app's state is small. No date or form libraries are needed.

## With more time

- Show an offline banner and queue reads using NetInfo.
- Add screen-level tests with React Native Testing Library for the full booking flow.
- Add dark mode and larger-text support checks.
- Sync bookings with the server once a "list my bookings" endpoint exists.
- Add an idempotency key to `createBooking` so failed bookings can be retried automatically and safely.
