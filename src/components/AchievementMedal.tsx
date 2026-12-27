import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';
import type { AchievementTier } from '@/types/achievement';

const GOLD_STAR_POINTS =
  '32,31 34.76,38.2 42.46,38.6 36.47,43.45 38.47,50.9 32,46.7 25.53,50.9 27.53,43.45 21.54,38.6 29.24,38.2';

export interface AchievementMedalProps {
  tier: AchievementTier;
  unlocked?: boolean;
  size?: number;
  testID?: string;
}

export function AchievementMedal({
  tier,
  unlocked = true,
  size = 56,
  testID,
}: AchievementMedalProps) {
  const { tokens } = useTheme();
  const tierColor =
    tier === 'gold'
      ? tokens.tierGold
      : tier === 'silver'
        ? tokens.tierSilver
        : tokens.tierBronze;
  const color = unlocked ? tierColor : tokens.textSecondary;
  const ribbonOpacity = unlocked ? 0.62 : 0.32;

  return (
    <View
      style={[styles.wrap, { width: size, height: size }]}
      accessible={false}
      testID={testID}
    >
      <Svg width="100%" height="100%" viewBox="0 0 64 66">
        {tier === 'bronze' ? (
          <>
            <Path
              d="M20 5 L29 23 L22 27 L13 11 Z"
              fill={color}
              fillOpacity={ribbonOpacity}
            />
            <Path
              d="M44 5 L35 23 L42 27 L51 11 Z"
              fill={color}
              fillOpacity={ribbonOpacity}
            />
            <Circle
              cx={32}
              cy={40}
              r={22}
              fill="none"
              stroke={color}
              strokeWidth={2.5}
            />
            <Circle
              cx={32}
              cy={40}
              r={16}
              fill={color}
              fillOpacity={0.24}
              stroke={color}
              strokeWidth={1.5}
            />
            <Polygon points="32,30 40,40 32,50 24,40" fill={color} />
            <Circle cx={32} cy={18} r={1.8} fill={color} />
            <Circle cx={32} cy={62} r={1.8} fill={color} />
          </>
        ) : null}

        {tier === 'silver' ? (
          <>
            <Path
              d="M18 5 L28 23 L22 27 L11 11 Z"
              fill={color}
              fillOpacity={ribbonOpacity}
            />
            <Path
              d="M46 5 L36 23 L42 27 L53 11 Z"
              fill={color}
              fillOpacity={ribbonOpacity}
            />
            <Polygon
              points="32,13 51,24 51,48 32,62 13,48 13,24"
              fill={color}
              fillOpacity={0.16}
              stroke={color}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <Polygon
              points="32,20 45,28 45,45 32,55 19,45 19,28"
              fill={color}
              fillOpacity={0.14}
              stroke={color}
              strokeWidth={1.2}
              strokeLinejoin="round"
            />
            <Polygon
              points="35,25 24,39 31,39 29,51 41,35 34,35"
              fill={color}
            />
            <Circle cx={32} cy={13} r={1.6} fill={color} />
          </>
        ) : null}

        {tier === 'gold' ? (
          <>
            <Path
              d="M19 6 L29 24 L23 28 L12 13 Z"
              fill={color}
              fillOpacity={ribbonOpacity}
            />
            <Path
              d="M45 6 L35 24 L41 28 L52 13 Z"
              fill={color}
              fillOpacity={ribbonOpacity}
            />
            <Circle
              cx={32}
              cy={42}
              r={21}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeDasharray="2 3"
            />
            <Circle
              cx={32}
              cy={42}
              r={17}
              fill={color}
              fillOpacity={0.3}
              stroke={color}
              strokeWidth={2.5}
            />
            <Polygon
              points="21,23 20,12 26,17 32,7 38,17 44,12 43,23"
              fill={color}
              stroke={color}
              strokeWidth={1}
              strokeLinejoin="round"
            />
            <Polygon
              points={GOLD_STAR_POINTS}
              fill={color}
              stroke={color}
              strokeWidth={0.6}
              strokeLinejoin="round"
            />
            <Circle cx={16} cy={33} r={1.4} fill={color} />
            <Circle cx={48} cy={33} r={1.4} fill={color} />
          </>
        ) : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
