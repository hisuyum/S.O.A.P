import { Pressable, PressableProps, StyleProp, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number; // how far it shrinks while pressed
};

// A Pressable that shrinks very slightly while pressed and eases back.
// No bounce. (Reanimated skips this if the phone's "reduce motion" is on.)
export default function PressableScale({
  style,
  scaleTo = 0.98,
  onPressIn,
  onPressOut,
  ...rest
}: Props) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        scale.value = withTiming(scaleTo, { duration: 80 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withTiming(1, {
          duration: 140,
          easing: Easing.out(Easing.quad),
        });
        onPressOut?.(e);
      }}
      style={[style, animated]}
    />
  );
}
