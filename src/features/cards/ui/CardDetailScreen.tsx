import { triggerHaptic } from '../../../core/ui/HapticFeedback';
import { Ionicons } from '@expo/vector-icons';
import { CardImage } from './CardImage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Button, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardNotFound, FetchCard } from '../fetch-card-action';
import { SelectCard } from '../select-card-action';
import { ToggleLike } from '../toggle-like-action';
import { State } from '../../../core/app-state';
import { ThemedText } from '../../../core/ui/ThemedText';
import { ThemedView } from '../../../core/ui/ThemedView';
import { useIsDarkTheme } from '../../theme/ui/useTheme';
import { useDispatch, useExceptionFor, useSelect, useStoreEffect } from 'kiss-for-react';

export default function CardDetailScreen() {

    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const dispatch = useDispatch();
    const insets = useSafeAreaInsets();
    const isDarkTheme = useIsDarkTheme();
    const card = useSelect((state: State) => state.findCard(id));
    const selectedCardId = useSelect((state: State) => state.selectedCardId);
    const isLiked = useSelect((state: State) => state.likedCards.isCardLiked(id));

    const error = useExceptionFor(FetchCard, { scopeKey: id });
    useStoreEffect({
        deps: id,
        onMount: store => store.dispatch(new FetchCard(id)),
        onDepsChange: store => store.dispatch(new FetchCard(id)),
    });

    // Cached cards are available on mount. Direct links may load later.
    const selectCard = () => {
        if (card && card.id !== selectedCardId) dispatch(new SelectCard(card.id));
    };
    useStoreEffect({
        deps: card?.id ?? null,
        onMount: selectCard,
        onDepsChange: selectCard,
    });

    const handleBackPress = () => {
        triggerHaptic('medium');
        if (router.canGoBack()) router.back();
        else router.replace('/');
    };

    if (!card) {
        return (
            <ThemedView style={styles.placeholder}>
                {error ? (
                    <>
                        <ThemedText>{error.message}</ThemedText>
                        {error instanceof CardNotFound ? (
                            <TouchableOpacity onPress={() => router.replace('/')} style={styles.backToHome}>
                                <ThemedText>Home</ThemedText>
                            </TouchableOpacity>
                        ) : (
                            <Button title="Retry" onPress={() => dispatch(new FetchCard(id))} />
                        )}
                    </>
                ) : (
                    <ActivityIndicator size="large" accessibilityLabel="Loading card" />
                )}
            </ThemedView>
        );
    }

    const handleLikePress = () => {
        triggerHaptic('medium');
        dispatch(new ToggleLike(card.id));
    };

    return (
        <ThemedView style={styles.container}>
            <ThemedView style={[
                styles.header,
                {
                    paddingTop: ((insets.top > 0) ? insets.top : 0),
                    paddingBottom: 0,
                }
            ]}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={handleBackPress}
                    accessibilityLabel="Go back"
                >
                    <Ionicons
                        name="arrow-back"
                        size={26}
                        color={isDarkTheme ? "#FFFFFF" : "#000000"}
                    />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.likeButton}
                    onPress={handleLikePress} accessibilityLabel={isLiked ? "Unlike card" : "Like card"}
                >
                    <Ionicons
                        name={isLiked ? "heart" : "heart-outline"}
                        size={32}
                        color={isLiked ? "#ff4b4b" : (isDarkTheme ? "#FFFFFF" : "#000000")}
                    />
                </TouchableOpacity>
            </ThemedView>

            <CardImage card={card} height={330} />

            <ThemedView style={styles.content} variant="card">
                <ThemedText type="title" style={[
                    styles.title,
                    isDarkTheme ? styles.textShadowDark : styles.textShadowLight
                ]}>{card.title}</ThemedText>
                {selectedCardId === card.id && (
                    <ThemedText style={styles.description}>ID: {selectedCardId}</ThemedText>
                )}
                <ThemedView style={styles.descriptionContainer}>
                    {card.getDescriptionItems().map((item, index) => (
                        <ThemedText
                            key={index}
                            style={[
                                styles.description,
                                isDarkTheme ? styles.textShadowDark : styles.textShadowLight
                            ]}
                        >
                            {item}
                        </ThemedText>
                    ))}
                </ThemedView>
            </ThemedView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    textShadowLight: {
        textShadowColor: 'rgba(255, 255, 255, 0.9)', // White glow for light mode
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
    },
    textShadowDark: {
        textShadowColor: 'rgba(0, 0, 0, 0.9)', // Black shadow for dark mode
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 4,
    }, backButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'transparent',
        justifyContent: 'center',
        alignItems: 'center',
    },
    backToHome: {
        width: 60,
        height: 60,
        borderRadius: 30,
        marginTop: 10,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(125, 125, 125, 0.4)',
        elevation: 3,
    },
    likeButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'transparent',
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        flex: 1,
        padding: 24,
        marginTop: -20, // Overlapps image slightly because of the round corners.
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    title: {
        marginBottom: 4,
    },
    descriptionContainer: {
        marginTop: 8,
        backgroundColor: 'transparent',
    },
    description: {
        fontFamily: 'SpaceMono',
        fontSize: 13,
        lineHeight: 24,
    },
    placeholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
});
