import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useBookings } from '../store/BookingsContext';
import { colors } from '../theme';
import { hasStarted } from '../utils/time';

/** Header link to My bookings, with the number of upcoming bookings. */
export function MyBookingsLink() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { bookings } = useBookings();
  const upcoming = bookings.filter(b => b.status === 'confirmed' && !hasStarted(b.slotStartsAt)).length;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`My bookings, ${upcoming} upcoming`}
      onPress={() => navigation.navigate('MyBookings')}
      hitSlop={12}
      testID="my-bookings-button"
    >
      <Text style={styles.text}>My bookings{upcoming ? ` (${upcoming})` : ''}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.primary, fontSize: 15, fontWeight: '600' },
});
