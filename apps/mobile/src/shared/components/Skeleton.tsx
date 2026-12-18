import { colors } from "../../theme/tokens";
import { useEffect, useRef } from "react";
import { Animated, View, type ViewStyle } from "react-native";

export interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

/** Animated placeholder used while list/detail data is loading. */
export function Skeleton({ width = "100%", height = 16, borderRadius = 8, style }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        { width: width as number, height, borderRadius, backgroundColor: colors.tileStrong, opacity },
        style,
      ]}
    />
  );
}

/** A small group of skeleton rows, useful for list placeholders. */
export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <View style={{ gap: 12 }}>
      {Array.from({ length: rows }).map((_, index) => (
        <View key={index} style={{ gap: 6 }}>
          <Skeleton height={18} width="70%" />
          <Skeleton height={14} width="40%" />
        </View>
      ))}
    </View>
  );
}