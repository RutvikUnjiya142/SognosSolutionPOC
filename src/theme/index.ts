export const colors = {
  primary: '#0F766E',
  primaryDark: '#115E59',
  primarySoft: '#CCFBF1',
  background: '#F5F7F7',
  surface: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#526070',
  border: '#DDE3E6',
  disabled: '#E9EDEF',
  disabledText: '#94A3B8',
  danger: '#B42318',
  dangerSoft: '#FEE4E2',
  success: '#027A48',
  successSoft: '#D1FADF',
  warning: '#93370D',
  warningSoft: '#FEF0C7',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

export const typography = {
  title: { fontSize: 22, fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: 17, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  small: { fontSize: 12, color: colors.textMuted },
};
