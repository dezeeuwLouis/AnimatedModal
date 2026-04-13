import {
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { Modal, Pressable, StyleSheet, useWindowDimensions } from "react-native";
import { Gesture, type GestureType } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { ANIMATED_MODAL_ANIMATION_DURATION } from "./constants";
import { GestureHandler } from "./GestureHandler";

const MIN_TRANSLATE_DISTANCE_BEFORE_AUTO_CLOSING = 40;

export interface AnimatedModalProps {
  isVisible: boolean;
  children: ReactNode;
  onDismiss?: () => void;
  onModalOpen?: () => void;
  closeModal?: () => void;
  isSwipeToCloseEnabled?: boolean;
  simultaneousWith?: GestureType;
  accessibilityLabel?: string;
  overlayColor?: string;
}

export function AnimatedModal({
  isVisible,
  children,
  onDismiss,
  onModalOpen,
  closeModal: closeModalFromParent,
  isSwipeToCloseEnabled = false,
  simultaneousWith,
  accessibilityLabel,
  overlayColor = "rgba(0, 0, 0, 0.5)",
}: AnimatedModalProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [isModalDisplayed, setIsModalDisplayed] = useState(isVisible);
  const translateY = useSharedValue(isVisible ? 0 : windowHeight);

  const closeModal = useCallback(() => {
    translateY.set(
      withTiming(
        windowHeight,
        { duration: ANIMATED_MODAL_ANIMATION_DURATION },
        (finished) => {
          if (finished) runOnJS(setIsModalDisplayed)(false);
        },
      ),
    );
  }, [translateY, windowHeight]);

  const openModal = useCallback(() => {
    setIsModalDisplayed(true);
    translateY.set(
      withTiming(0, {}, () => {
        if (onModalOpen) runOnJS(onModalOpen)();
      }),
    );
  }, [translateY, onModalOpen]);

  const translateGesture = useMemo(
    () =>
      Gesture.Pan()
        .requireExternalGestureToFail(
          ...(simultaneousWith ? [simultaneousWith] : []),
        )
        .onChange((event) => {
          translateY.set(event.translationY);
        })
        .onFinalize(() => {
          if (translateY.value > MIN_TRANSLATE_DISTANCE_BEFORE_AUTO_CLOSING) {
            translateY.set(
              withTiming(
                windowHeight,
                { duration: ANIMATED_MODAL_ANIMATION_DURATION },
                (finished) => {
                  if (finished && closeModalFromParent)
                    runOnJS(closeModalFromParent)();
                },
              ),
            );
          } else {
            translateY.set(withTiming(0));
          }
        }),
    [translateY, windowHeight, closeModalFromParent, simultaneousWith],
  );

  const animatedStyle = useAnimatedStyle(() => ({
    flex: 1,
    transform: [
      {
        translateY: interpolate(
          translateY.value,
          [0, windowHeight],
          [0, windowHeight],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  useLayoutEffect(() => {
    if (isVisible) openModal();
    else closeModal();
  }, [isVisible, openModal, closeModal]);

  return (
    <Modal
      transparent
      animationType="fade"
      visible={isModalDisplayed}
      onDismiss={onDismiss}
      onRequestClose={closeModalFromParent}
      accessibilityLabel={accessibilityLabel}
    >
      <GestureHandler
        isEnabled={isSwipeToCloseEnabled}
        gesture={translateGesture}
      >
        <Pressable
          style={[styles.overlay, { backgroundColor: overlayColor }]}
          onPress={closeModalFromParent}
          accessible={false}
        >
          <Animated.View style={animatedStyle}>{children}</Animated.View>
        </Pressable>
      </GestureHandler>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
});
