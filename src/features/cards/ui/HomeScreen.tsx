import { FetchCardPages } from '../fetch-card-pages-action';
import { ToggleLike } from '../toggle-like-action';
import { ThemeToggle } from '../../theme/ui/ThemeToggle';
import { Card } from '../card';
import { State } from '../../../core/app-state';
import { triggerHaptic } from '../../../core/ui/HapticFeedback';
import ParallaxScrollView from './ParallaxScrollView';
import { ThemedText } from '../../../core/ui/ThemedText';
import { ThemedView } from '../../../core/ui/ThemedView';
import { useIsDarkTheme } from '../../theme/ui/useTheme';
import { useOpenCard } from './useOpenCard';
import { CardImage } from './CardImage';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useDispatch, useSelect, useStoreEffect } from 'kiss-for-react';
import React, { useMemo } from 'react';
import { StyleSheet, TouchableHighlight, TouchableOpacity, View } from 'react-native';

export default function HomeScreen() {
  const pages = useSelect((state: State) => state.cards);
  const selectedCardId = useSelect((state: State) => state.selectedCardId);
  const cards = useMemo(() => pages.pages.flatMap(page => page.cards), [pages]);
  // Fetches the first page of cards when the screen mounts. This
  // only runs after the store is ready (persisted state loaded).
  useStoreEffect({
    onMount: (store) => {
      if (store.state.cards.isEmpty) store.dispatch(new FetchCardPages('next'));
    },
  });
  const dispatch = useDispatch();
  const isDarkTheme = useIsDarkTheme();

  const handleCardPress = useOpenCard();

  const renderCard = ({ item }: { item: Card }) => {
    const transparentColor = 'rgba(0, 0, 0, 0)';
    const overlayColor = isDarkTheme
      ? 'rgba(20, 20, 20, 0.50)' // Darker overlay for dark theme
      : 'rgba(255, 255, 255, 0.60)'; // Lighter overlay for light theme

    return (
      <ThemedView testID={`card-${item.id}`} style={[styles.card, selectedCardId === item.id && styles.selectedCard]}>
        <TouchableHighlight
          onPress={() => handleCardPress(item.id)}
          delayPressIn={60}
          activeOpacity={0.6} // More transparent when pressed
          underlayColor={isDarkTheme ? "rgba(20, 20, 20, 0.8)" : "rgba(240, 240, 240, 0.8)"}
          style={{
            borderRadius: 12,
            overflow: 'hidden'
          }}
        >
          <View style={{ overflow: 'hidden', borderRadius: 12 }}>
            <CardImage card={item} height={350} />
            {/* Content overlay with transparent gradient */}
            <LinearGradient
              style={styles.cardContentOverlay}
              colors={[transparentColor, overlayColor, overlayColor]}
              locations={[0, 0.1, 1]} // First 10% is gradient from transparent to semi-transparent
            >
              <ThemedText type="defaultSemiBold" style={[
                styles.cardTitle,
                isDarkTheme ? styles.textShadowDark : styles.textShadowLight,
              ]} numberOfLines={1}>
                {item.title}
              </ThemedText>
              <View style={styles.speciesAndLikeRow}>
                <ThemedText numberOfLines={1} style={[
                  styles.cardDescription,
                  isDarkTheme ? styles.textShadowDark : styles.textShadowLight,
                  styles.expandedText
                ]}>
                  {item.species}</ThemedText>
                <LikeButton cardId={item.id} />
              </View>
            </LinearGradient>
          </View>
        </TouchableHighlight>
      </ThemedView>
    );
  };

  // Component for when there are no items.
  const EmptyComponent = () => null;

  return (
    <ParallaxScrollView
      data={cards}
      keyExtractor={(item: Card) => item.id}
      renderItem={renderCard}
      ListHeaderComponent={HeaderContent}
      ListEmptyComponent={EmptyComponent}
      onEndReached={pages.hasNextPage ? () => dispatch(new FetchCardPages('next')) : undefined}
      onEndReachedThreshold={0.2}
      headerBackgroundColor={{ light: '#A1CEDC', dark: '#1D3D47' }}
      headerImage={
        <Image
          source={require('@/assets/images/rick-and-morty-hero.png')}
          style={styles.reactLogo}
          contentFit="cover"
        />
      }
      headerActions={<ThemeToggle />}
    />
  );
}

function HeaderContent() {
  const totalCount: number = useSelect((state: State) => state.totalCount);

  return (
    <>
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Welcome!</ThemedText>
      </ThemedView>

      <ThemedView style={styles.cardListContainer}>
        <ThemedText type="subtitle" style={styles.cardListTitle}>
          {totalCount} cards available
        </ThemedText>
      </ThemedView>
    </>
  );
}

// The like button of a single card.
function LikeButton({ cardId }: { cardId: string }) {
  const isLiked: boolean = useSelect((state: State) => state.likedCards.isCardLiked(cardId));
  const isDarkTheme = useIsDarkTheme();
  const dispatch = useDispatch();

  return (
    <TouchableOpacity
      style={styles.likeButton}
      onPress={(event) => {
        event.stopPropagation();
        triggerHaptic('medium');
        dispatch(new ToggleLike(cardId));
      }}
    >
      <Ionicons
        name={isLiked ? "heart" : "heart-outline"}
        size={32}
        color={isLiked ? "#ff4b4b" : (isDarkTheme ? "#fff" : "#000")}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 24,
  }, reactLogo: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    width: '100%',
    height: '100%',
  },
  textShadowLight: {
    textShadowColor: 'rgba(255, 255, 255, 1)', // White glow for light mode
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 4,
  },
  textShadowDark: {
    textShadowColor: 'rgba(0, 0, 0, 1)', // Black shadow for dark mode
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 4,
  },
  cardListContainer: {
    flex: 1,
    marginBottom: 0,
  },
  cardListTitle: {
    marginBottom: 16,
  },
  cardList: {
    gap: 24,
  },
  card: {
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 12,
    overflow: 'hidden',
    marginHorizontal: 20,
    marginBottom: 24,  // Margin between cards
    backgroundColor: 'transparent',
    boxShadow: '0px 2px 6px rgba(0, 0, 0, 0.25)',
    elevation: 5,
  },
  selectedCard: {
    borderColor: '#2684FF',
  },
  cardContentOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 10,
    paddingBottom: 6,
    paddingLeft: 10,
    paddingRight: 6,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  cardTitle: {
    marginBottom: 8,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  cardDescription: {
    marginBottom: 8,
    opacity: 0.9,
    lineHeight: 20,
    fontSize: 16,
  },
  likeButton: {
    padding: 8,
  },
  loadingContainer: {
    padding: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  speciesAndLikeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  expandedText: {
    flex: 1,
  },
});
