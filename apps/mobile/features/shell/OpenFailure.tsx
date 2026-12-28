import { EmptyState, useTheme } from '@log/design';
import { File } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { backupDatabaseSync, defaultDatabaseDirectory, openDatabaseSync } from 'expo-sqlite';
import { View } from 'react-native';
import { NewerDatabaseError } from '../../db/migrate';
import { LOCAL_DATABASE } from '../../db/open';
import { t } from '../../lib/i18n';

const COPY = 'training-copy.db';
const databaseFile = (name: string) => new File(`file://${defaultDatabaseDirectory}/${name}`);

/** The newest writes may still be in the write-ahead log, so the file alone is not a full copy. */
function snapshot(): File {
  try {
    const source = openDatabaseSync(LOCAL_DATABASE);
    const target = openDatabaseSync(COPY);
    try {
      backupDatabaseSync({ sourceDatabase: source, destDatabase: target });
    } finally {
      target.closeSync();
      source.closeSync();
    }
    return databaseFile(COPY);
  } catch (error) {
    // A database too damaged to copy is still worth handing over as it is.
    console.warn(error);
    return databaseFile(LOCAL_DATABASE);
  }
}

/** S01's error. It never offers to delete anything. */
export function OpenFailure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: c.bg }}>
      <EmptyState
        icon="warning"
        title={t('failure.title')}
        detail={t(error instanceof NewerDatabaseError ? 'failure.newer' : 'failure.detail')}
        action={{ label: t('failure.retry'), onPress: onRetry }}
        second={databaseFile(LOCAL_DATABASE).exists ? { label: t('failure.export'), onPress: () => void shareAsync(snapshot().uri) } : undefined}
      />
    </View>
  );
}
