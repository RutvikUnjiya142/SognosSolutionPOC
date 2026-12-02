import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toFriendlyError } from '../api/errors';
import type { FriendlyError } from '../api/errors';
import { BookingSummary } from '../components/BookingSummary';
import { Button } from '../components/Button';
import { Banner } from '../components/StateViews';
import type { ScreenProps } from '../navigation/types';
import { useBookings } from '../store/BookingsContext';
import { colors, radius, spacing, typography } from '../theme';
import { istDateKey } from '../utils/time';
import { normaliseMobile, validateDetails } from '../utils/validation';
import type { CustomerDetails, DetailsErrors } from '../utils/validation';

const EMPTY_DETAILS: CustomerDetails = { name: '', mobile: '', address: '' };

export function DetailsScreen({ navigation, route }: ScreenProps<'Details'>) {
  const { service, slotStartsAt } = route.params;
  const { book, draft, setDraft, savedCustomer, forgetSavedCustomer } = useBookings();

  // Same booking (e.g. came back after "slot taken"): keep what they typed.
  // New booking: start from saved details if the customer chose to save them.
  const [details, setDetails] = useState<CustomerDetails>(draft ?? savedCustomer ?? EMPTY_DETAILS);
  const [usingSaved, setUsingSaved] = useState(!draft && !!savedCustomer);
  const [rememberDetails, setRememberDetails] = useState(true);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<FriendlyError | null>(null);

  const errors: DetailsErrors = showErrors ? validateDetails(details) : {};

  // Don't let the customer leave mid-request and wonder whether it went through.
  // Only the customer's own "back" is blocked; the app can still move on to the
  // confirmation screen (or back to the slots) when the request finishes.
  useEffect(() => {
    navigation.setOptions({ headerBackVisible: !submitting, gestureEnabled: !submitting });
    if (!submitting) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [navigation, submitting]);

  // Keep the unsent form in memory so it survives going back to pick another time.
  useEffect(() => {
    setDraft(details);
  }, [details, setDraft]);

  const update = (field: keyof CustomerDetails) => (value: string) => {
    setDetails(prev => ({ ...prev, [field]: field === 'mobile' ? normaliseMobile(value) : value }));
    setFailure(null);
  };

  const clearSaved = () => {
    forgetSavedCustomer();
    setDetails(EMPTY_DETAILS);
    setUsingSaved(false);
    setShowErrors(false);
  };

  const submit = async () => {
    if (submitting) return;
    setShowErrors(true);
    if (Object.keys(validateDetails(details)).length > 0) return;

    setSubmitting(true);
    setFailure(null);
    try {
      const booking = await book(service, slotStartsAt, details, { rememberDetails });
      // Replace the form so "back" can't lead to booking the same thing twice.
      navigation.reset({
        index: 1,
        routes: [{ name: 'Services' }, { name: 'Confirmation', params: { bookingId: booking.id } }],
      });
    } catch (error) {
      const friendly = toFriendlyError(error, 'book');
      setSubmitting(false);

      if (friendly.code === 'SLOT_TAKEN' || friendly.code === 'SLOT_IN_PAST') {
        // The typed details stay in the draft, so only a new time is needed.
        navigation.popTo('Slots', {
          service,
          date: istDateKey(slotStartsAt),
          notice: { title: friendly.title, message: friendly.message },
          refreshKey: Date.now(),
        });
        return;
      }
      setFailure(friendly);
    }
  };

  return (
    <SafeAreaView style={styles.flex} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <BookingSummary service={service} slotStartsAt={slotStartsAt} />

          {usingSaved ? (
            <View style={styles.savedRow}>
              <Text style={[typography.small, styles.flex]}>We've filled in your saved details.</Text>
              <Pressable
                onPress={clearSaved}
                accessibilityRole="button"
                hitSlop={12}
                disabled={submitting}
                testID="clear-saved-details"
              >
                <Text style={styles.link}>Clear</Text>
              </Pressable>
            </View>
          ) : null}

          <Field label="Full name" error={errors.name}>
            <TextInput
              testID="name-input"
              style={[styles.input, errors.name && styles.inputError]}
              value={details.name}
              onChangeText={update('name')}
              placeholder="e.g. Priya Sharma"
              placeholderTextColor={colors.disabledText}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              returnKeyType="next"
              editable={!submitting}
            />
          </Field>

          <Field label="Mobile number" error={errors.mobile} hint="We'll use this to contact you about the visit.">
            <View style={[styles.input, styles.mobileRow, errors.mobile && styles.inputError]}>
              <Text style={styles.prefix}>+91</Text>
              <TextInput
                testID="mobile-input"
                style={styles.mobileInput}
                value={details.mobile}
                onChangeText={update('mobile')}
                placeholder="98765 43210"
                placeholderTextColor={colors.disabledText}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                editable={!submitting}
              />
            </View>
          </Field>

          <Field label="Address" error={errors.address} hint="House / flat number, street, area and city.">
            <TextInput
              testID="address-input"
              style={[styles.input, styles.multiline, errors.address && styles.inputError]}
              value={details.address}
              onChangeText={update('address')}
              placeholder="Flat 302, Green Park Apartments, MG Road, Pune"
              placeholderTextColor={colors.disabledText}
              autoComplete="street-address"
              textContentType="fullStreetAddress"
              multiline
              editable={!submitting}
            />
          </Field>

          <View style={styles.rememberRow}>
            <View style={styles.flex}>
              <Text style={styles.label}>Save my details for next time</Text>
              <Text style={typography.small}>Stored only on this phone, after your booking is confirmed.</Text>
            </View>
            <Switch
              testID="remember-switch"
              value={rememberDetails}
              onValueChange={setRememberDetails}
              disabled={submitting}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.surface}
              accessibilityLabel="Save my details for next time"
            />
          </View>

          {failure ? <Banner tone="error" title={failure.title} message={failure.message} /> : null}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            testID="confirm-button"
            title={failure ? 'Try again' : 'Confirm booking'}
            loading={submitting}
            onPress={submit}
          />
          {submitting ? <Text style={styles.footerNote}>Confirming your booking… please don't close the app.</Text> : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type FieldProps = { label: string; error?: string; hint?: string; children: React.ReactNode };

function Field({ label, error, hint, children }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text style={typography.small}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg },
  field: { gap: spacing.xs },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
  },
  inputError: { borderColor: colors.danger },
  multiline: { minHeight: 90, paddingTop: spacing.md, textAlignVertical: 'top' },
  mobileRow: { flexDirection: 'row', alignItems: 'center' },
  prefix: { fontSize: 16, color: colors.textMuted, marginRight: spacing.sm },
  mobileInput: { flex: 1, fontSize: 16, color: colors.text, minHeight: 48 },
  error: { fontSize: 13, color: colors.danger },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerNote: { ...typography.small, textAlign: 'center' },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  link: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
