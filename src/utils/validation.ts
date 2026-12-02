/**
 * Customer details validation. Mirrors the server's rules so customers see the
 * problem next to the field instead of as an error after tapping "Book".
 */

/**
 * Cleans what the customer typed or pasted into the 10-digit mobile number.
 * Handles "+91 98765 43210", "919876543210", "09876543210" and spaces/dashes.
 */
export function normaliseMobile(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(0, 10);
}

/** Indian mobile numbers are 10 digits starting with 6, 7, 8 or 9 (same rule as the API). */
export function isValidMobile(tenDigits: string): boolean {
  return /^[6-9]\d{9}$/.test(tenDigits);
}

/** The API wants "+91" followed by the 10 digits. */
export function toApiMobile(tenDigits: string): string {
  return `+91${tenDigits}`;
}

/** "98765 43210" for display. */
export function formatMobile(apiMobile: string): string {
  const digits = apiMobile.replace(/^\+91/, '');
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export type CustomerDetails = {
  name: string;
  /** The 10 digits only, without +91 */
  mobile: string;
  address: string;
};

export type DetailsErrors = Partial<Record<keyof CustomerDetails, string>>;

export function validateDetails(details: CustomerDetails): DetailsErrors {
  const errors: DetailsErrors = {};
  if (!details.name.trim()) {
    errors.name = 'Please enter your name.';
  }
  if (!details.mobile) {
    errors.mobile = 'Please enter your mobile number.';
  } else if (!isValidMobile(details.mobile)) {
    errors.mobile = 'Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.';
  }
  if (!details.address.trim()) {
    errors.address = 'Please enter the address where you need the service.';
  }
  return errors;
}
