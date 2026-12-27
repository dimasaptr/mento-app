import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';
import { grid, stroke } from '@/icons/icon-style.json';
import { icons } from '@/icons/icons.json';

import { AppIcon, toAppIconName } from './AppIcon';

const byExercise = new Map(
  icons.flatMap((icon) => icon.tags.map((id) => [id, icon] as const)),
);

interface ExerciseIconProps {
  id: string;
  fallback?: string;
  color?: string;
  size?: number;
}

/** Ikon hanya mendampingi nama olahraga yang dibacakan oleh kontrol induk. */
export function ExerciseIcon({ id, fallback, size = 24, color }: ExerciseIconProps) {
  const { tokens } = useTheme();
  const icon = byExercise.get(id);
  if (!icon) {
    return <AppIcon name={toAppIconName(fallback)} size={size} color={color} />;
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      fill="none"
      stroke={color ?? tokens.textPrimary}
      strokeWidth={stroke.width}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {icon.shapes.map((shape, index) =>
        'd' in shape ? (
          <Path key={index} d={shape.d} />
        ) : (
          <Circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} />
        ),
      )}
    </Svg>
  );
}
