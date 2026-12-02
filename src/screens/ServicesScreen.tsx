import React, { useCallback } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { doorstepApi } from '../api/client';
import type { Service } from '../api/client';
import { toFriendlyError } from '../api/errors';
import { LoadingView, MessageView } from '../components/StateViews';
import { useAsync } from '../hooks/useAsync';
import type { ScreenProps } from '../navigation/types';
import { useBookings } from '../store/BookingsContext';
import { colors, radius, spacing, typography } from '../theme';
import { formatDuration, formatPrice } from '../utils/format';

export function ServicesScreen({ navigation }: ScreenProps<'Services'>) {
  const services = useAsync(() => doorstepApi.getServices(), 'services');
  const { setDraft } = useBookings();

  // Back on the start screen means the customer left the booking:
  // drop anything they typed but didn't send.
  useFocusEffect(
    useCallback(() => {
      setDraft(null);
    }, [setDraft]),
  );

  if (!services.data) {
    if (services.status === 'error') {
      const error = toFriendlyError(services.error, 'load');
      return (
        <MessageView
          title="Couldn't load services"
          message={error.message}
          actionTitle="Try again"
          onAction={services.reload}
        />
      );
    }
    return <LoadingView message="Loading services…" />;
  }

  return (
    <FlatList
      data={services.data}
      keyExtractor={item => item.id}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl
          refreshing={services.status === 'loading'}
          onRefresh={services.reload}
          colors={[colors.primary]}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={typography.title}>What do you need help with?</Text>
          <Text style={[typography.muted, styles.subtitle]}>
            Pick a service, choose an exact time and get a confirmed booking.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <ServiceCard service={item} onPress={() => navigation.navigate('Slots', { service: item })} />
      )}
    />
  );
}

function ServiceCard({ service, onPress }: { service: Service; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${service.name}, ${formatPrice(service.pricePaise)}, ${formatDuration(service.durationMinutes)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      testID={`service-${service.id}`}
    >
      <View style={styles.cardBody}>
        <Text style={typography.heading}>{service.name}</Text>
        <Text style={[typography.muted, styles.duration]}>{formatDuration(service.durationMinutes)}</Text>
      </View>
      <View style={styles.cardEnd}>
        <Text style={styles.price}>{formatPrice(service.pricePaise)}</Text>
        <Text style={styles.chevron}>›</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md },
  header: { marginBottom: spacing.sm },
  subtitle: { marginTop: spacing.xs },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  pressed: { backgroundColor: colors.primarySoft },
  cardBody: { flex: 1 },
  duration: { marginTop: spacing.xs },
  cardEnd: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  price: { fontSize: 17, fontWeight: '700', color: colors.text },
  chevron: { fontSize: 24, color: colors.textMuted },
});
