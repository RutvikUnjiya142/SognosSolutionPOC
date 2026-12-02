/**
 * Prices come from the API in paise. Show them in rupees with Indian digit
 * grouping (1,00,000 not 100,000). Written by hand rather than with Intl so it
 * looks the same on every Android device.
 */
export function formatPrice(paise: number): string {
  const rupees = Math.floor(paise / 100);
  const remainder = paise % 100;

  const digits = String(rupees);
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}` : lastThree;

  return remainder ? `₹${grouped}.${String(remainder).padStart(2, '0')}` : `₹${grouped}`;
}

/** 60 -> "1 hr", 180 -> "3 hrs", 90 -> "1 hr 30 min", 45 -> "45 min" */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins} min`;
  const hourText = `${hours} ${hours === 1 ? 'hr' : 'hrs'}`;
  return mins ? `${hourText} ${mins} min` : hourText;
}
