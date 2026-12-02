import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doorstepApi } from '../api/client';
import type { Slot } from '../api/client';
import { toFriendlyError } from '../api/errors';
import { Button } from '../components/Button';
import { Banner, LoadingView, MessageView } from '../components/StateViews';
import { useAsync } from '../hooks/useAsync';
import type { ScreenProps } from '../navigation/types';
import { useBookings } from '../store/BookingsContext';
import { colors, radius, spacing, typography } from '../theme';
import { formatDuration, formatPrice } from '../utils/format';
import { formatShortDate, formatTime, hasStarted, upcomingDays, visitsOverlap } from '../utils/time';

type SlotState = 'open' | 'full' | 'yours' | 'overlap';

const SLOT_NOTES: Record<Exclude<SlotState, 'open'>, { label: string; spoken: string }> = {
  full: { label: 'Booked', spoken: 'booked' },
  yours: { label: 'Booked by you', spoken: 'already booked by you' },
  overlap: { label: 'Overlaps your booking', spoken: 'overlaps your existing booking' },
};

export function SlotsScreen({ navigation, route }: ScreenProps<'Slots'>) {
  const { service, notice, refreshKey } = route.params;
  const { bookings } = useBookings();

  const days = useMemo(() => upcomingDays(), []);
  const [date, setDate] = useState(route.params.date ?? days[0].date);
  const [selected, setSelected] = useState<string | null>(null);

  // Sent back here (e.g. slot taken): clear the old choice and show fresh slots.
  useEffect(() => {
    if (refreshKey) {
      setSelected(null);
      if (route.params.date) {
        setDate(route.params.date);
      }
    }
  }, [refreshKey, route.params.date]);

  const slots = useAsync(
    () => doorstepApi.getSlots(service.id, date),
    `${service.id}:${date}:${refreshKey ?? 0}`,
  );

  // The customer's confirmed visits for this service. The server only blocks the
  // exact same start time, so the app also stops the customer booking the same
  // service twice at overlapping times by mistake. Different services may overlap.
  const myVisits = useMemo(
    () => bookings.filter(b => b.status === 'confirmed' && b.serviceId === service.id),
    [bookings, service.id],
  );

  // Slots that have already started can't be booked, so they aren't shown at all.
  const visible = (slots.data ?? []).filter(slot => !hasStarted(slot.startsAt));
  const stateOf = (slot: Slot): SlotState => {
    if (myVisits.some(v => v.slotStartsAt === slot.startsAt)) return 'yours';
    if (
      myVisits.some(v =>
        visitsOverlap(slot.startsAt, service.durationMinutes, v.slotStartsAt, v.service.durationMinutes),
      )
    ) {
      return 'overlap';
    }
    return slot.available ? 'open' : 'full';
  };
  const anyOpen = visible.some(slot => stateOf(slot) === 'open');

  const dayIndex = days.findIndex(d => d.date === date);
  const nextDay = days[dayIndex + 1];

  const chooseDate = (next: string) => {
    setDate(next);
    setSelected(null);
  };

  const renderSlots = () => {
    if (!slots.data) {
      if (slots.status === 'error') {
        return (
          <MessageView
            title="Couldn't load times"
            message={toFriendlyError(slots.error, 'load').message}
            actionTitle="Try again"
            onAction={slots.reload}
          />
        );
      }
      return <LoadingView message="Finding available times…" />;
    }

    if (visible.length === 0 || !anyOpen) {
      const today = dayIndex === 0;
      return (
        <MessageView
          title={today && visible.length === 0 ? 'No times left today' : 'Fully booked'}
          message={
            today && visible.length === 0
              ? 'All of today’s slots have started. Please choose another day.'
              : 'There are no free slots on this day. Please choose another day.'
          }
          actionTitle={nextDay ? `See ${nextDay.label === 'Tomorrow' ? 'tomorrow' : formatShortDate(nextDay.date)}` : undefined}
          onAction={nextDay ? () => chooseDate(nextDay.date) : undefined}
        />
      );
    }

    return (
      <View style={styles.grid}>
        {visible.map(slot => {
          const state = stateOf(slot);
          const isSelected = selected === slot.startsAt;
          return (
            <Pressable
              key={slot.startsAt}
              testID={`slot-${slot.startsAt}`}
              accessibilityRole="button"
              accessibilityState={{ disabled: state !== 'open', selected: isSelected }}
              accessibilityLabel={`${formatTime(slot.startsAt)}${state === 'open' ? '' : `, ${SLOT_NOTES[state].spoken}`}`}
              disabled={state !== 'open'}
              onPress={() => setSelected(slot.startsAt)}
              style={[
                styles.slot,
                state !== 'open' && styles.slotDisabled,
                isSelected && styles.slotSelected,
              ]}
            >
              <Text
                style={[
                  styles.slotTime,
                  state !== 'open' && styles.slotTimeDisabled,
                  isSelected && styles.slotTimeSelected,
                ]}
              >
                {formatTime(slot.startsAt)}
              </Text>
              {state !== 'open' ? (
                <Text style={styles.slotNote} numberOfLines={2}>
                  {SLOT_NOTES[state].label}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.flex} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.serviceRow}>
          <Text style={typography.heading}>{service.name}</Text>
          <Text style={typography.muted}>
            {formatPrice(service.pricePaise)} · {formatDuration(service.durationMinutes)}
          </Text>
        </View>

        {notice && !selected ? <Banner tone="warning" title={notice.title} message={notice.message} /> : null}

        <Text style={styles.sectionTitle}>Day</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
          {days.map(day => {
            const active = day.date === date;
            return (
              <Pressable
                key={day.date}
                testID={`day-${day.date}`}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => chooseDate(day.date)}
                style={[styles.day, active && styles.dayActive]}
              >
                <Text style={[styles.dayLabel, active && styles.dayTextActive]}>{day.label}</Text>
                <Text style={[styles.dayDate, active && styles.dayTextActive]}>{day.dayOfMonth}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.timesHeader}>
          <Text style={styles.sectionTitle}>Start time</Text>
          <Text style={typography.small}>All times in IST</Text>
        </View>
        {renderSlots()}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          testID="continue-button"
          title={
            selected
              ? `Continue · ${formatShortDate(selected)}, ${formatTime(selected)}`
              : 'Select a time to continue'
          }
          disabled={!selected}
          onPress={() => selected && navigation.navigate('Details', { service, slotStartsAt: selected })}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  serviceRow: { gap: spacing.xs },
  sectionTitle: { ...typography.heading, fontSize: 15, marginTop: spacing.sm },
  days: { gap: spacing.sm, paddingVertical: spacing.xs },
  day: {
    width: 76,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  dayActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayLabel: { fontSize: 13, fontWeight: '600', color: colors.text },
  dayDate: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  dayTextActive: { color: colors.surface },
  timesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: {
    width: '31%',
    minHeight: 56,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
  },
  slotDisabled: { backgroundColor: colors.disabled, borderColor: colors.disabled },
  slotSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotTime: { fontSize: 15, fontWeight: '600', color: colors.text },
  slotTimeDisabled: { color: colors.disabledText, textDecorationLine: 'line-through' },
  slotTimeSelected: { color: colors.surface },
  slotNote: { fontSize: 11, color: colors.textMuted, marginTop: 2, textAlign: 'center' },
  footer: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
