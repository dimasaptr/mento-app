import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <Screen
      scroll={false}
      edges={['top', 'bottom', 'left', 'right']}
      contentContainerStyle={styles.content}
      testID="screen-not-found"
    >
      <EmptyState
        icon="alert-circle-outline"
        title="Halaman tidak ditemukan"
        description="Tautan yang kamu buka tidak tersedia."
        actionLabel="Kembali ke Home"
        onAction={() => router.replace('/')}
        testID="not-found"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'center',
  },
});
