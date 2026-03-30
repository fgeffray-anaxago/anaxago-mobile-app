import React, { useEffect, useRef } from 'react';
import { StyleSheet, Animated, Dimensions, Image } from 'react-native';
import { brand } from '@/src/constants/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('screen');

interface SplashScreenProps {
  dataReady: boolean;
  onFinish: () => void;
}

export function SplashScreen({ dataReady, onFinish }: SplashScreenProps) {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const fadeInDone = useRef(false);

  // Phase 1 : fade-in du logo au montage
  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start(() => {
      fadeInDone.current = true;
    });
  }, []);

  // Phase 2 : fade-out quand les données sont prêtes ET le fade-in est terminé
  useEffect(() => {
    if (!dataReady) return;

    const fadeOut = () => {
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(onFinish);
    };

    if (fadeInDone.current) {
      fadeOut();
    } else {
      // Si les données arrivent avant la fin du fade-in, on attend un peu
      const interval = setInterval(() => {
        if (fadeInDone.current) {
          clearInterval(interval);
          fadeOut();
        }
      }, 50);
      return () => clearInterval(interval);
    }
  }, [dataReady]);

  return (
    <Animated.View style={[styles.container, { opacity: screenOpacity }]}>
      <Animated.View style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}>
        <Image
          source={require('@/assets/images/anaxago-logo-white.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: brand.primary,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    elevation: 100,
  },
  logo: {
    width: 240,
    height: 46,
  },
});
