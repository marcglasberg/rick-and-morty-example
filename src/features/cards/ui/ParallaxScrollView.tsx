import { ReactElement } from 'react';
import { ActivityIndicator, Button, FlatList, FlatListProps, ListRenderItem, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FetchCardPages } from '../fetch-card-pages-action';
import { State } from '../../../core/app-state';
import { ThemedText } from '../../../core/ui/ThemedText';
import { ThemedView } from '../../../core/ui/ThemedView';
import { useBottomTabOverflow } from '../../../core/ui/TabBarBackground';
import { useTheme } from '../../theme/ui/useTheme';
import { useDispatch, useExceptionFor, useIsFailed, useIsWaiting, useRetryAttempts, useSelect } from 'kiss-for-react';

// Keep FlatList's custom CellRendererComponent support. Reanimated's convenience
// Animated.FlatList intentionally excludes that configurable native prop.
const AnimatedFlatList = Animated.createAnimatedComponent<any>(FlatList);

const HEADER_HEIGHT = 250;

// Header content moves at half the scroll speed
const PARALLAX_FACTOR = 0.5;

// Distance over which opacity changes
const HEADER_OPACITY_SCROLL_DISTANCE = 200;


type Props<T> = Omit<FlatListProps<T>, 'renderItem' | 'data'> & {
  headerImage: ReactElement;
  headerBackgroundColor: { dark: string; light: string };
  headerActions?: ReactElement;
  renderItem: ListRenderItem<T>;
  data: readonly T[];
  keyExtractor: (item: T, index: number) => string;
  ListHeaderComponent?: React.ComponentType<any> | React.ReactElement | null;
  ListFooterComponent?: React.ComponentType<any> | React.ReactElement | null;
  ListEmptyComponent?: React.ComponentType<any> | React.ReactElement | null;
  contentContainerStyle?: FlatListProps<T>['contentContainerStyle'];
  minHeaderOpacity?: number;
};

export default function ParallaxScrollView<T>({
  headerImage,
  headerBackgroundColor,
  headerActions,
  renderItem,
  data,
  keyExtractor,
  ListHeaderComponent,
  ListFooterComponent,
  ListEmptyComponent,
  onEndReached,
  contentContainerStyle,
  minHeaderOpacity = 0.0, // Default minimum opacity when fully scrolled
  ...flatListProps
}: Props<T>) {
  const theme = useTheme();
  const isLoading: boolean = useIsWaiting(FetchCardPages);
  const hasFailed = useIsFailed(FetchCardPages);
  let footer = ListFooterComponent;
  if (hasFailed) {
    footer = <ManualRetryFooter />;
  } else if (isLoading) {
    footer = <LoadingFooter />;
  }
  const scrollY = useSharedValue(0);
  const bottom = useBottomTabOverflow();
  const insets = useSafeAreaInsets();

  const scrollHandler = useAnimatedScrollHandler(event => {
    scrollY.value = event.contentOffset.y;
  });

  // Create the animated style for the header content:
  // Move the header content down at half the scroll speed (for positive scroll only).
  const headerContentAnimatedStyle = useAnimatedStyle(() => {

    // For positive scroll (scrolling down):
    // - Apply parallax effect (move at half speed)
    // For negative scroll (pull to refresh):
    // - Stop parallax (no parallax effect)
    const translateY = scrollY.value >= 0
      ? scrollY.value * PARALLAX_FACTOR
      : 0;

    return {
      transform: [{ translateY }]
    };
  });

  // New animated style for header opacity
  const headerOpacityStyle = useAnimatedStyle(() => {

    // Calculate opacity based on scroll position
    const opacity = interpolate(
      scrollY.value,
      [0, HEADER_OPACITY_SCROLL_DISTANCE],
      [1, minHeaderOpacity],
      Extrapolation.CLAMP
    );

    return {
      opacity
    };
  });

  // The header with the parallax effect.
  const header = (
    <>
      {/* Parallax header - full width, no margins */}
      <Animated.View style={[
        styles.headerContainer,
        { backgroundColor: headerBackgroundColor[theme] },
        headerOpacityStyle
      ]}>
        {/* The header content that moves at a different speed than the scroll */}
        <Animated.View style={[
          styles.headerContentContainer,
          headerContentAnimatedStyle
        ]}>
          {headerImage}
        </Animated.View>

        {headerActions && (
          <View style={[
            styles.headerActions,
            { paddingTop: insets.top > 0 ? insets.top : 0 }
          ]}>
            {headerActions}
          </View>
        )}
      </Animated.View>

      {/* Container for the rest of the content with horizontal padding */}
      <View style={styles.contentContainer}>
        {/* The actual content following the header - separate from the parallax header */}
        {ListHeaderComponent && (typeof ListHeaderComponent === 'function'
          ? <ListHeaderComponent />
          : ListHeaderComponent)}
      </View>
    </>
  );
  return (
    <ThemedView style={styles.container}>
      <AnimatedFlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        scrollIndicatorInsets={{ bottom, top: insets.top }}
        contentContainerStyle={[
          {
            paddingBottom: bottom,
            paddingTop: 0,
          },
          contentContainerStyle,
        ]}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        onEndReached={hasFailed || isLoading ? undefined : onEndReached}
        ListEmptyComponent={ListEmptyComponent}
        {...flatListProps}
      />
    </ThemedView>
  );
}

// The "loading cards" indicator, with a spinner.
function LoadingFooter() {
  const nextPage = useSelect((state: State) => state.cards.pages.length + 1);
  const attempt = useRetryAttempts(FetchCardPages);
  const message = attempt === 0
    ? `Loading page ${nextPage}...`
    : `Retrying page ${nextPage}... (${attempt}/${FetchCardPages.maxRetries})`;

  return (
    <ThemedView style={[styles.footer, styles.loadingFooter]}>
      <ActivityIndicator size="small" />
      <ThemedText style={styles.footerText}>{message}</ThemedText>
    </ThemedView>
  );
}

// Manual retry button, when fetching cards fails.
function ManualRetryFooter() {
  const dispatch = useDispatch();
  const error = useExceptionFor(FetchCardPages);

  return (
    <ThemedView style={styles.footer}>
      <ThemedText style={styles.footerText}>
        {error?.message ?? 'Failed to load cards.'}
      </ThemedText>
      <Button
        title="Retry"
        onPress={() => dispatch(new FetchCardPages('next'))}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
  },
  headerContainer: {
    height: HEADER_HEIGHT,
    overflow: 'hidden',
    width: '100%',
    alignSelf: 'stretch',
  },
  headerContentContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: HEADER_HEIGHT,
    overflow: 'hidden',
  },
  headerActions: {
    position: 'absolute',
    top: 0, // Uses insets.top for dynamic safe area
    right: 16,
    zIndex: 20,
  },
  listContent: {
    gap: 16,
  },
  footer: {
    // Reserve space for the message and Retry button while the page loads.
    minHeight: 128,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    gap: 12,
  },
  loadingFooter: {
    flexDirection: 'row',
  },
  footerText: {
    fontSize: 16,
    textAlign: 'center',
  },
});
