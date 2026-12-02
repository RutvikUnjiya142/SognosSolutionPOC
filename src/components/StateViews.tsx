import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';
import { Button } from './Button';

export function LoadingView({ message }: { message: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[typography.muted, styles.gap]}>{message}</Text>
    </View>
  );
}

type MessageProps = {
  title: string;
  message: string;
  actionTitle?: string;
  onAction?: () => void;
};

export function MessageView({ title, message, actionTitle, onAction }: MessageProps) {
  return (
    <View style={styles.center}>
      <Text style={[typography.heading, styles.centerText]}>{title}</Text>
      <Text style={[typography.muted, styles.centerText, styles.gap]}>{message}</Text>
      {actionTitle && onAction ? (
        <Button title={actionTitle} variant="secondary" onPress={onAction} style={styles.action} />
      ) : null}
    </View>
  );
}

type BannerProps = { tone: 'error' | 'warning' | 'info'; title?: string; message: string };

/** Inline notice, e.g. "That slot was just taken". */
export function Banner({ tone, title, message }: BannerProps) {
  const toneStyle = tone === 'error' ? styles.error : tone === 'warning' ? styles.warning : styles.info;
  return (
    <View style={[styles.banner, toneStyle]} accessibilityRole="alert">
      {title ? <Text style={styles.bannerTitle}>{title}</Text> : null}
      <Text style={styles.bannerText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  centerText: { textAlign: 'center' },
  gap: { marginTop: spacing.sm },
  action: { marginTop: spacing.lg, minWidth: 160 },
  banner: { borderRadius: radius.md, padding: spacing.md, borderWidth: 1 },
  error: { backgroundColor: colors.dangerSoft, borderColor: '#FECDCA' },
  warning: { backgroundColor: colors.warningSoft, borderColor: '#FEDF89' },
  info: { backgroundColor: colors.primarySoft, borderColor: '#99F6E4' },
  bannerTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 2 },
  bannerText: { fontSize: 14, color: colors.text, lineHeight: 20 },
});
