import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card } from '../card';

type Props = {
  card: Card;
  height: number;
};

export function CardImage({ card, height }: Props) {
  return (
    <View style={[styles.frame, { height }]}>
      <Portrait key={card.imageUrl} card={card} />
    </View>
  );
}

function Portrait({ card }: { card: Card }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');

  if (status === 'failed') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Retry image for ${card.title}`}
        style={styles.retry}
        onPress={event => {
          event.stopPropagation();
          setStatus('loading');
        }}
      >
        <Text style={styles.message}>Image unavailable</Text>
        <Text style={styles.action}>Retry image</Text>
      </Pressable>
    );
  }

  return (
    <>
      <Image
        source={{ uri: card.imageUrl }}
        accessibilityLabel={card.title}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        cachePolicy="memory-disk"
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('failed')}
      />
      {status === 'loading' && (
        <ActivityIndicator accessibilityLabel="Loading image" color="#94E3DB" />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D3D47',
  },
  retry: { alignItems: 'center', padding: 16, gap: 8 },
  message: { color: '#FFFFFF' },
  action: { color: '#94E3DB', fontWeight: '600', textDecorationLine: 'underline' },
});
