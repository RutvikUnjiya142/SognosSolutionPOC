import {
  formatMobile,
  isValidMobile,
  normaliseMobile,
  toApiMobile,
  validateDetails,
} from '../src/utils/validation';

describe('mobile numbers', () => {
  it('cleans typed and pasted numbers down to 10 digits', () => {
    expect(normaliseMobile('98765 43210')).toBe('9876543210');
    expect(normaliseMobile('+91 98765 43210')).toBe('9876543210');
    expect(normaliseMobile('919876543210')).toBe('9876543210');
    expect(normaliseMobile('09876543210')).toBe('9876543210');
    expect(normaliseMobile('98765-43210')).toBe('9876543210');
    expect(normaliseMobile('98765432109999')).toBe('9876543210');
  });

  it('keeps a valid number that happens to start with 91', () => {
    expect(normaliseMobile('9198765432')).toBe('9198765432');
  });

  it('accepts only Indian mobile numbers (same rule as the API)', () => {
    expect(isValidMobile('9876543210')).toBe(true);
    expect(isValidMobile('6000000000')).toBe(true);
    expect(isValidMobile('5876543210')).toBe(false); // must start with 6-9
    expect(isValidMobile('987654321')).toBe(false); // too short
  });

  it('formats for the API and for display', () => {
    expect(toApiMobile('9876543210')).toBe('+919876543210');
    expect(formatMobile('+919876543210')).toBe('+91 98765 43210');
  });

  it('produces numbers the mock API accepts', () => {
    const apiPattern = /^\+91[6-9]\d{9}$/; // copied from mockApi.createBooking
    expect(apiPattern.test(toApiMobile(normaliseMobile('+91 98765 43210')))).toBe(true);
  });
});

describe('validateDetails', () => {
  const valid = { name: 'Priya Sharma', mobile: '9876543210', address: 'Flat 302, MG Road, Pune' };

  it('passes valid details', () => {
    expect(validateDetails(valid)).toEqual({});
  });

  it('rejects blank or whitespace-only fields', () => {
    const errors = validateDetails({ name: '  ', mobile: '', address: '   ' });
    expect(Object.keys(errors).sort()).toEqual(['address', 'mobile', 'name']);
  });

  it('explains an invalid mobile number', () => {
    expect(validateDetails({ ...valid, mobile: '12345' }).mobile).toMatch(/10-digit/);
  });
});
