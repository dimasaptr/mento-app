import { Text, type TextProps, type TextStyle } from 'react-native';

import { fonts, maxFontSizeMultiplier, numericTextStyle } from '@/constants/theme';

export type AppTextVariant =
  | 'display'
  | 'metric'
  | 'label'
  | 'body'
  | 'bodyStrong';

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  numeric?: boolean;
}

const variantStyle: Record<AppTextVariant, TextStyle> = {
  display: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 36,
    letterSpacing: 0.3,
  },
  metric: {
    fontFamily: fonts.displayBold,
    fontSize: 28,
  },
  label: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    letterSpacing: 0.15,
  },
  body: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    lineHeight: 21,
  },
  bodyStrong: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    lineHeight: 21,
  },
};

export function AppText({
  variant = 'body',
  numeric = false,
  maxFontSizeMultiplier: maxMultiplier,
  style,
  ...rest
}: AppTextProps) {
  const isMetric = variant === 'metric' || variant === 'display';
  const multiplier =
    maxMultiplier ??
    (isMetric ? maxFontSizeMultiplier.metric : maxFontSizeMultiplier.content);

  return (
    <Text
      maxFontSizeMultiplier={multiplier}
      style={[
        variantStyle[variant],
        numeric ? numericTextStyle : null,
        style,
      ]}
      {...rest}
    />
  );
}
