import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MyBookingsLink } from '../components/MyBookingsLink';
import { colors } from '../theme';
import { ConfirmationScreen } from '../screens/ConfirmationScreen';
import { DetailsScreen } from '../screens/DetailsScreen';
import { MyBookingsScreen } from '../screens/MyBookingsScreen';
import { ServicesScreen } from '../screens/ServicesScreen';
import { SlotsScreen } from '../screens/SlotsScreen';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        headerStyle: { backgroundColor: colors.surface },
        contentStyle: { backgroundColor: colors.background },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen
        name="Services"
        component={ServicesScreen}
        options={{ title: 'Doorstep', headerRight: MyBookingsLink }}
      />
      <Stack.Screen name="Slots" component={SlotsScreen} options={{ title: 'Choose a time' }} />
      <Stack.Screen name="Details" component={DetailsScreen} options={{ title: 'Your details' }} />
      <Stack.Screen
        name="Confirmation"
        component={ConfirmationScreen}
        options={{ title: 'Booking confirmed', headerBackVisible: false, gestureEnabled: false }}
      />
      <Stack.Screen name="MyBookings" component={MyBookingsScreen} options={{ title: 'My bookings' }} />
    </Stack.Navigator>
  );
}
