import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Service } from '../api/client';
import { colors, radius, spacing, typography } from '../theme';
import { formatDuration, formatPrice } from '../utils/format';
import { formatLongDate, formatTimeRange } from '../utils/time';

type Props = { service: Service; slotStartsAt: string };

/** Service, date, time and price: shown before and after booking. */
export function BookingSummary({ service, slotStartsAt }: Props) {
  return (
    <View style={styles.card}>
      <Text style={typography.heading}>{service.name}</Text>
      <Row label="Date" value={formatLongDate(slotStartsAt)} />
      <Row label="Time" value={`${formatTimeRange(slotStartsAt, service.durationMinutes)} IST`} />
      <Row label="Duration" value={formatDuration(service.durationMinutes)} />
      <Row label="Price" value={formatPrice(service.pricePaise)} />
    </View>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={typography.muted}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  value: { ...typography.body, fontWeight: '500', flexShrink: 1, textAlign: 'right' },
});
