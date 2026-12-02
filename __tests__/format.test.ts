import { formatDuration, formatPrice } from '../src/utils/format';

describe('formatPrice (paise to rupees)', () => {
  it('converts paise to rupees for every mock service', () => {
    expect(formatPrice(349900)).toBe('₹3,499');
    expect(formatPrice(59900)).toBe('₹599');
    expect(formatPrice(29900)).toBe('₹299');
    expect(formatPrice(149900)).toBe('₹1,499');
  });

  it('uses Indian digit grouping', () => {
    expect(formatPrice(10000000)).toBe('₹1,00,000');
    expect(formatPrice(1234567800)).toBe('₹1,23,45,678');
  });

  it('shows paise only when there are some', () => {
    expect(formatPrice(9950)).toBe('₹99.50');
    expect(formatPrice(5)).toBe('₹0.05');
    expect(formatPrice(0)).toBe('₹0');
  });
});

describe('formatDuration', () => {
  it('formats minutes as hours and minutes', () => {
    expect(formatDuration(60)).toBe('1 hr');
    expect(formatDuration(120)).toBe('2 hrs');
    expect(formatDuration(180)).toBe('3 hrs');
    expect(formatDuration(90)).toBe('1 hr 30 min');
    expect(formatDuration(45)).toBe('45 min');
  });
});
