import { useRef } from 'react';
import { StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppIcon } from '@/components/AppIcon';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { ProfileForm } from '@/components/ProfileForm';
import { Screen } from '@/components/Screen';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { DEFAULT_PROFILE_VALUES } from '@/lib/profileValidation';
import { useProfileStore } from '@/store/profileStore';

export default function OnboardingScreen() {
  const { tokens } = useTheme();
  const completeOnboarding = useProfileStore((state) => state.completeOnboarding);
  const scrollRef = useRef<ScrollViewInstance>(null);

  return (
    <Screen testID="screen-onboarding" scrollRef={scrollRef} contentContainerStyle={styles.content}>
      <View style={styles.brand}>
        <Svg accessible={false} width={38} height={28} viewBox="0 0 38 28">
          <Path
            d="M1 24 11 4h6l2 11L28 4h6l3 20h-7l-1.5-11-9 11h-5L13 13 8 24Z"
            fill={tokens.accentPrimary}
          />
        </Svg>
        <AppText variant="metric" style={{ color: tokens.textPrimary }}>Mento</AppText>
      </View>
      <PageHeader
        title="Atur target latihan"
        subtitle="Mento memakai tinggi dan berat badanmu untuk memperkirakan kalori yang terbakar saat berolahraga."
      />
      <Card tone="accent" style={styles.targetGuide} testID="onboarding-weekly-guide">
        <AppText variant="label" style={{ color: tokens.accentPrimary }}>
          Target latihan mingguan
        </AppText>
        <AppText variant="metric" style={{ color: tokens.textPrimary }}>
          150 menit per minggu
        </AppText>
        <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
          Setara dengan 30 menit latihan selama 5 hari.
        </AppText>
        <AppText style={[styles.guideNote, { color: tokens.textSecondary }]}>
          Panduan aktivitas fisik dewasa menyarankan minimal 150 menit aktivitas sedang atau 75 menit intensitas tinggi per minggu, serta latihan kekuatan minimal 2 hari. Mento memakai 150 menit aktual sebagai target dasar dan menampilkan intensitas secara terpisah.
        </AppText>
      </Card>
      <ProfileForm
        onboarding
        initialValues={DEFAULT_PROFILE_VALUES}
        submitLabel="Simpan dan mulai"
        onSubmit={completeOnboarding}
        onScrollToY={(y) => scrollRef.current?.scrollTo({ y, animated: true })}
        testID="onboarding-form"
      />
      <View style={styles.privacy}>
        <AppIcon name="lock-closed-outline" size={16} color={tokens.textSecondary} />
        <AppText style={[styles.note, { color: tokens.textSecondary }]}>
          Data hanya tersimpan di perangkat ini. Target kalori latihan opsional dapat diatur kapan saja di Profil.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingTop: spacing.xl,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  targetGuide: { gap: spacing.xs },
  guideNote: { fontSize: 12, lineHeight: 18 },
  privacy: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  note: { flex: 1, fontSize: 12, lineHeight: 18 },
});
