import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useIsStoreReady } from 'kiss-for-react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { triggerHaptic } from '../../../core/ui/HapticFeedback';
import { ToggleTheme } from '../toggle-theme-action';
import { useTheme } from './useTheme';

// Disabled while the saved state loads, since actions can't be dispatched until then.
export function ThemeToggle() {
  const theme = useTheme();
  const isStoreReady = useIsStoreReady();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  return (
    <TouchableOpacity
      style={[
        styles.themeToggle,
        { marginTop: insets.top > 0 ? insets.top : 10 } // Top margin based on safe area
      ]}
      disabled={!isStoreReady}
      onPress={() => {
        triggerHaptic('medium');
        dispatch(new ToggleTheme({ currentTheme: theme }));
      }}
      accessibilityLabel="Toggle light/dark theme"
    >
      <Ionicons
        name={theme === 'dark' ? "sunny" : "moon"}
        size={24}
        color="#6B4E31"
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  themeToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F4C385',
    justifyContent: 'center',
    alignItems: 'center',
    boxShadow: '0px 2px 3px rgba(0, 0, 0, 0.15)',
    elevation: 3,
  },
});
