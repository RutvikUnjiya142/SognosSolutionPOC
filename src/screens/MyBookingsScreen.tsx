import React, { useState } from 'react';
import { Alert, SectionList, StyleSheet, Text, View } from 'react-native';
import { toFriendlyError } from '../api/errors';
import { Button } from '../components/Button';
import { LoadingView, MessageView } from '../components/StateViews';
import type { ScreenProps } from '../navigation/types';
import { useBookings } from '../store/BookingsContext';
import type { SavedBooking } from '../store/BookingsContext';
import { colors, radius, spacing, typography } from '../theme';
import { formatPrice } from '../utils/format';
import { canStillCancel, formatLongDate, formatTimeRange, hasStarted } from '../utils/time';

const endTime = (b: SavedBooking) => new Date(b.slotStartsAt).getTime() + b.service.durationMinutes * 60 * 1000;

export function MyBookingsScreen({ navigation }: ScreenProps<'MyBookings'>) {
  const { ready, bookings, cancel } = useBookings();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  if (!ready) {
    return <LoadingView message="Loading your bookings…" />;
  }

  const now = Date.now();
  const upcoming = bookings
    .filter(b => b.status === 'confirmed' && endTime(b) > now)
    .sort((a, b) => a.slotStartsAt.localeCompare(b.slotStartsAt));
  const past = bookings
    .filter(b => !upcoming.includes(b))
    .sort((a, b) => b.slotStartsAt.localeCompare(a.slotStartsAt));

  if (bookings.length === 0) {
    return (
      <MessageView
        title="No bookings yet"
        message="When you book a service it will appear here."
        actionTitle="Book a service"
        onAction={() => navigation.popToTop()}
      />
    );
  }

  const doCancel = async (booking: SavedBooking) => {
    setCancellingId(booking.id);
    try {
      await cancel(booking.id);
      Alert.alert('Booking cancelled', `${booking.service.name} (${booking.reference}) has been cancelled.`);
    } catch (error) {
      const friendly = toFriendlyError(error, 'cancel');
      Alert.alert(friendly.title, friendly.message);
    } finally {
      setCancellingId(null);
    }
  };

  const confirmCancel = (booking: SavedBooking) => {
    Alert.alert(
      'Cancel this booking?',
      `${booking.service.name} on ${formatLongDate(booking.slotStartsAt)}, ${formatTimeRange(
        booking.slotStartsAt,
        booking.service.durationMinutes,
      )} IST.`,
      [
        { text: 'Keep booking', style: 'cancel' },
        { text: 'Yes, cancel', style: 'destructive', onPress: () => doCancel(booking) },
      ],
    );
  };

  const sections = [
    { title: 'Upcoming', data: upcoming, empty: 'No upcoming bookings.' },
    { title: 'Past and cancelled', data: past, empty: '' },
  ].filter(section => section.data.length > 0 || section.title === 'Upcoming');

  return (
    <SectionList
      sections={sections}
      keyExtractor={item => item.id}
      contentContainerStyle={styles.list}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <View>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          {section.data.length === 0 ? <Text style={typography.muted}>{section.empty}</Text> : null}
        </View>
      )}
      renderItem={({ item }) => (
        <BookingCard
          booking={item}
          now={now}
          cancelling={cancellingId === item.id}
          onCancel={() => confirmCancel(item)}
        />
      )}
    />
  );
}

type CardProps = { booking: SavedBooking; now: number; cancelling: boolean; onCancel: () => void };

function BookingCard({ booking, now, cancelling, onCancel }: CardProps) {
  const cancelled = booking.status === 'cancelled';
  const started = hasStarted(booking.slotStartsAt, now);
  const finished = endTime(booking) <= now;
  const isUpcoming = !cancelled && !started;

  const badge = cancelled
    ? { text: 'Cancelled', style: styles.badgeCancelled, textStyle: styles.badgeCancelledText }
    : finished
      ? { text: 'Completed', style: styles.badgeMuted, textStyle: styles.badgeMutedText }
      : started
        ? { text: 'In progress', style: styles.badgeConfirmed, textStyle: styles.badgeConfirmedText }
        : { text: 'Confirmed', style: styles.badgeConfirmed, textStyle: styles.badgeConfirmedText };

  return (
    <View style={[styles.card, cancelled && styles.cardCancelled]} testID={`booking-${booking.id}`}>
      <View style={styles.cardTop}>
        <Text style={[typography.heading, styles.flex]}>{booking.service.name}</Text>
        <View style={[styles.badge, badge.style]}>
          <Text style={[styles.badgeText, badge.textStyle]}>{badge.text}</Text>
        </View>
      </View>

      <Text style={styles.when}>{formatLongDate(booking.slotStartsAt)}</Text>
      <Text style={styles.when}>
        {formatTimeRange(booking.slotStartsAt, booking.service.durationMinutes)} IST
      </Text>
      <Text style={typography.muted} numberOfLines={2}>
        {booking.address}
      </Text>
      <View style={styles.cardMeta}>
        <Text style={typography.small}>Ref {booking.reference}</Text>
        <Text style={typography.small}>{formatPrice(booking.service.pricePaise)}</Text>
      </View>

      {isUpcoming ? (
        canStillCancel(booking.slotStartsAt, now) ? (
          <Button
            title="Cancel booking"
            variant="danger"
            loading={cancelling}
            onPress={onCancel}
            style={styles.cancelButton}
            testID={`cancel-${booking.id}`}
          />
        ) : (
          <Text style={styles.cutoffNote}>
            This visit is less than 2 hours away, so it can no longer be cancelled in the app.
          </Text>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.lg, gap: spacing.md },
  sectionTitle: { ...typography.heading, marginTop: spacing.sm, marginBottom: spacing.xs },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  cardCancelled: { opacity: 0.75 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  when: { ...typography.body, fontWeight: '500' },
  cardMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  badge: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  badgeConfirmed: { backgroundColor: colors.successSoft },
  badgeConfirmedText: { color: colors.success },
  badgeCancelled: { backgroundColor: colors.dangerSoft },
  badgeCancelledText: { color: colors.danger },
  badgeMuted: { backgroundColor: colors.disabled },
  badgeMutedText: { color: colors.textMuted },
  cancelButton: { marginTop: spacing.sm },
  cutoffNote: { ...typography.small, marginTop: spacing.sm, color: colors.warning },
});
