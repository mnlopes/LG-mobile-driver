import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, borderRadius, spacing, fontSize } from '../theme';

type BadgeVariant = 'pending' | 'accepted' | 'inProgress' | 'completed' | 'default' | 'copper';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string }> = {
  pending: { bg: colors.copper, text: colors.white },
  accepted: { bg: colors.yellow[100], text: colors.yellow[700] },
  inProgress: { bg: colors.blue[100], text: colors.blue[700] },
  completed: { bg: colors.green[100], text: colors.green[700] },
  default: { bg: colors.gray[200], text: colors.gray[500] },
  copper: { bg: colors.copper, text: colors.navy },
};

export function Badge({ children, variant = 'default', style, textStyle }: BadgeProps) {
  const variantStyle = variantStyles[variant];

  return (
    <View style={[styles.badge, { backgroundColor: variantStyle.bg }, style]}>
      <Text style={[styles.text, { color: variantStyle.text }, textStyle]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  text: {
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
});
