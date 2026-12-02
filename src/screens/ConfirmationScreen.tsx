import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookingSummary, Row } from '../components/BookingSummary';
import { Button } from '../components/Button';
import { MessageView } from '../components/StateViews';
import type { ScreenProps } from '../navigation/types';
import { useBookings } from '../store/BookingsContext';
import { colors, radius, spacing, typography } from '../theme';
import { formatMobile } from '../utils/validation';

export function ConfirmationScreen({ navigation, route }: ScreenProps<'Confirmation'>) {
  const { bookings } = useBookings();
  const booking = bookings.find(b => b.id === route.params.bookingId);

  if (!booking) {
    return (
      <MessageView
        title="Booking not found"
        message="Check My bookings for all your bookings."
        actionTitle="Go to My bookings"
        onAction={() => navigation.replace('MyBookings')}
      />
    );
  }

  return (
    <SafeAreaView style={styles.flex} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero} accessibilityRole="header">
          <View style={styles.tick}>
            <Text style={styles.tickText}>✓</Text>
          </View>
          <Text style={[typography.title, styles.center]}>You're booked!</Text>
          <Text style={[typography.muted, styles.center]}>
            Your booking is confirmed. A professional will arrive at the time below.
          </Text>
        </View>

        <View style={styles.reference} testID="booking-reference">
          <Text style={typography.small}>BOOKING REFERENCE</Text>
          <Text style={styles.referenceText} selectable>
            {booking.reference}
          </Text>
          <Text style={typography.small}>Quote this if you need to contact us.</Text>
        </View>

        <BookingSummary service={booking.service} slotStartsAt={booking.slotStartsAt} />

        <View style={styles.card}>
          <Row label="Name" value={booking.customerName} />
          <Row label="Mobile" value={formatMobile(booking.mobile)} />
          <Row label="Address" value={booking.address} />
        </View>

        <Text style={[typography.small, styles.center]}>
          Plans changed? You can cancel up to 2 hours before the visit from My bookings.
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <Button title="View my bookings" onPress={() => navigation.replace('MyBookings')} testID="view-bookings-button" />
        <Button title="Book another service" variant="secondary" onPress={() => navigation.popToTop()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md },
  center: { textAlign: 'center' },
  tick: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickText: { fontSize: 36, color: colors.success, fontWeight: '700' },
  reference: {
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  referenceText: { fontSize: 28, fontWeight: '800', letterSpacing: 2, color: colors.primaryDark },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
