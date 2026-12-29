// Development only: exercises the native pieces that milestone 0 has to prove.
import { Button, ListGroup, ListRow, T } from '@log/design';
import { Directory, Paths } from 'expo-file-system';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, PermissionsAndroid, Platform, View } from 'react-native';
import { endWorkout, showWorkout, startRest, stopRest } from '../../native/surfaces';
import { Screen } from '../shell/Screen';

function commandFiles(): string[] {
  const directory = new Directory(Paths.document, 'commands');
  if (!directory.exists) return [];
  return directory.list().flatMap((entry) => (entry instanceof Directory ? [] : [entry.textSync()]));
}

export function ProofsScreen() {
  const router = useRouter();
  const [commands, setCommands] = useState<string[]>([]);
  const [status, setStatus] = useState('');

  useFocusEffect(
    useCallback(() => {
      setCommands(commandFiles());
      const subscription = AppState.addEventListener('change', (state) => state === 'active' && setCommands(commandFiles()));
      return () => subscription.remove();
    }, []),
  );

  const rest = async (seconds: number) => {
    if (Number(Platform.Version) >= 33) await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS');
    setStatus(startRest('rest', Date.now() + seconds * 1000, 'Rest is over', 'Barbell bench press, 82.5 kg × 8', 'rest_default_normal') ? 'Resting' : 'Not available');
  };

  return (
    <Screen title="Native proofs" onBack={() => router.back()}>
      <View style={{ gap: 12, paddingHorizontal: 16 }}>
        {Platform.OS === 'android' ? (
          <>
            <Button label="Rest 20 seconds" onPress={() => void rest(20)} />
            <Button label="Rest 90 seconds" onPress={() => void rest(90)} />
            <Button label="Stop rest" onPress={() => stopRest('rest')} />
          </>
        ) : (
          <>
            <Button
              label="Show Live Activity"
              onPress={() => setStatus(showWorkout({ exercise: 'Barbell bench press', setLabel: 'Set 2 of 4', target: '82.5 kg × 8', setId: 'proof-set', logged: false }) ? 'Started' : 'Not available')}
            />
            <Button label="End Live Activity" onPress={endWorkout} />
          </>
        )}
        <T>{status}</T>
      </View>
      <ListGroup title={`Commands waiting: ${commands.length}`}>
        {commands.map((c) => (
          <ListRow key={c} title={c} />
        ))}
      </ListGroup>
    </Screen>
  );
}
