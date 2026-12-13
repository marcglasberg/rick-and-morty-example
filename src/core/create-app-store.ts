import NetInfo from '@react-native-community/netinfo';
import { createStore, ShowUserException, UserException } from 'kiss-for-react';
import { Alert, AppState, Platform } from 'react-native';
import { AppPersistor } from './app-persistor';
import { State } from './app-state';
import { createDependencies } from './dependencies/create-dependencies';
import { Dependencies } from './dependencies/dependencies';
import { Environment } from './environment';

const userExceptionDialog: ShowUserException =
  (exception, count, next) => {

    // Use browser's alert on web
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.alert(exception.title ? `${exception.title}\n${exception.message}` : exception.message);
      }
      next();
    }
    //
    // Use React Native's Alert on mobile
    else {
      Alert.alert(
        exception.title || exception.message,
        exception.title ? exception.message : '',
        [{ text: 'OK', onPress: (_value?: string) => next() }]
      );
    }
  };

export function createAppStore(env: Environment) {
  return createStore<State, Dependencies, Environment>({
    initialState: State.initialState,
    env,
    deps: createDependencies,
    // Tells the store when the device is online, for the actions with `checkInternet`.
    // When NetInfo doesn't know yet (`isConnected` is null), assume we are online.
    onlineSource: (setOnline) => NetInfo.addEventListener((s) => setOnline(s.isConnected !== false)),
    // Tells the store when the app is in the foreground, for `onFocus` and `onBlur`.
    focusSource: (setFocused) => {
      setFocused(AppState.currentState === 'active');
      const subscription = AppState.addEventListener('change', (s) => setFocused(s === 'active'));
      return () => subscription.remove();
    },
    // Logging slows the app down, so it's on only in development.
    logger: __DEV__ ? console.log : null,
    logStateChanges: __DEV__,
    showUserException: userExceptionDialog,
    // User exceptions are shown to the user. In development, other errors are thrown, so that
    // we see them in the console. In release builds, they are logged and shown to the user as a
    // generic message.
    errorObserver: ({ error, action }) => {
      if (error instanceof UserException || __DEV__) return error;
      console.error(`Got ${error} in ${action ?? 'the persistor'}.`);
      return new UserException('Something went wrong. Please try again.', { hardCause: error });
    },
    persistor: new AppPersistor(),
  });
}
