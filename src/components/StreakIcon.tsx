import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';
import type { StreakVisualState } from '@/lib/attendance';

export interface StreakIconProps {
  state: StreakVisualState;
  size?: number;
  testID?: string;
}

export function StreakIcon({ state, size = 28, testID }: StreakIconProps) {
  const { tokens } = useTheme();

  if (state === 'lit') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" testID={testID}>
        <Path
          d="M12.6 2.2c.3 2.5-.8 4.4-2.1 5.9-1.1 1.2-1.9 2.3-1.6 3.7.4-.9 1.2-1.5 2.1-1.7-.4 1.6.5 2.9 1.6 3.9 1.1-1 1.8-2.4 1.6-4.2 1.8 1.5 3.1 3.7 2.8 6.4-.3 3.2-2.9 5.6-6.1 5.6-3.4 0-6.1-2.6-6.1-6 0-3.2 2-5.7 3.9-7.8 1.5-1.7 3.1-3.5 3.9-5.8Z"
          fill={tokens.accentPrimary}
        />
        <Path
          d="M11.6 13.1c-.9 1-1.4 2-1.4 3.2 0 1.5 1.1 2.7 2.5 2.7 1.3 0 2.4-1.1 2.4-2.5 0-1.4-.9-2.5-2-3.4-.3.9-.9 1.5-1.5 1.9.1-.7 0-1.3 0-1.9Z"
          fill={tokens.bgPrimary}
          opacity={0.85}
        />
      </Svg>
    );
  }

  if (state === 'cold') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" testID={testID}>
        <Path
          d="M12.6 2.2c.3 2.5-.8 4.4-2.1 5.9-1.1 1.2-1.9 2.3-1.6 3.7.4-.9 1.2-1.5 2.1-1.7-.4 1.6.5 2.9 1.6 3.9 1.1-1 1.8-2.4 1.6-4.2 1.8 1.5 3.1 3.7 2.8 6.4-.3 3.2-2.9 5.6-6.1 5.6-3.4 0-6.1-2.6-6.1-6 0-3.2 2-5.7 3.9-7.8 1.5-1.7 3.1-3.5 3.9-5.8Z"
          fill={tokens.accentSecondary}
          opacity={0.88}
        />
        {/* Kristal es / beku di inti api */}
        <Path
          d="M12 12.2v6.6M9.1 13.9l5.8 3.2M14.9 13.9l-5.8 3.2"
          stroke={tokens.bgPrimary}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  if (state === 'critical') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" testID={testID}>
        <Path
          d="M12.4 3.4c.2 2-.7 3.5-1.7 4.7-.9 1-1.4 1.9-1.2 3 .3-.7 1-1.2 1.7-1.3-.3 1.2.4 2.3 1.3 3.1.9-.8 1.4-1.9 1.3-3.4 1.4 1.2 2.4 3 2.2 5.2-.2 2.6-2.3 4.5-4.9 4.5-2.7 0-4.9-2.1-4.9-4.8 0-2.6 1.6-4.6 3.1-6.3 1.2-1.4 2.5-2.8 3.1-4.7Z"
          fill={tokens.accentDanger}
        />
        <Path d="M12 11.8v3.6" stroke={tokens.bgPrimary} strokeWidth={1.8} strokeLinecap="round" />
        <Circle cx={12} cy={17.3} r={1.05} fill={tokens.bgPrimary} />
      </Svg>
    );
  }

  // extinguished (padam / beku total)
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" testID={testID}>
      <Path
        d="M12.6 2.8c.2 2.2-.8 3.9-2 5.2-1 1.1-1.7 2.1-1.4 3.3.3-.8 1.1-1.3 1.9-1.5-.3 1.4.4 2.5 1.4 3.4 1-.9 1.6-2.1 1.4-3.7 1.6 1.3 2.7 3.3 2.4 5.7-.3 2.8-2.5 4.9-5.3 4.9-3 0-5.4-2.3-5.4-5.3 0-2.8 1.7-5 3.4-6.9 1.3-1.5 2.8-3.1 3.6-5.1Z"
        stroke={tokens.textSecondary}
        strokeWidth={1.7}
        strokeLinejoin="round"
        opacity={0.75}
      />
      <Path
        d="M9.5 15.8h5"
        stroke={tokens.textSecondary}
        strokeWidth={1.6}
        strokeLinecap="round"
        opacity={0.75}
      />
    </Svg>
  );
}

export interface CalorieIconProps {
  size?: number;
  color?: string;
  testID?: string;
}

export function CalorieIcon({ size = 20, color, testID }: CalorieIconProps) {
  const { tokens } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" testID={testID}>
      <Path
        d="M13.2 2.5 5.6 13.1h5.6l-1.4 8.4 8.6-11.2h-5.8l.6-7.8Z"
        fill={color ?? tokens.accentSecondary}
      />
    </Svg>
  );
}
