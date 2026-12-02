import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Service } from '../api/client';

export type RootStackParamList = {
  Services: undefined;
  Slots: {
    service: Service;
    /** Day to open on (YYYY-MM-DD, IST). */
    date?: string;
    /** Shown at the top when the customer was sent back here, e.g. slot taken. */
    notice?: { title: string; message: string };
    /** Changing this forces the slots to reload. */
    refreshKey?: number;
  };
  Details: { service: Service; slotStartsAt: string };
  Confirmation: { bookingId: string };
  MyBookings: undefined;
};

export type ScreenProps<Name extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  Name
>;
