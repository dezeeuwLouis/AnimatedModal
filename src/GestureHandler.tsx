import type { ReactNode } from "react";
import {
  GestureDetector,
  GestureHandlerRootView,
  type PanGesture,
} from "react-native-gesture-handler";

interface GestureHandlerProps {
  gesture: PanGesture;
  isEnabled: boolean;
  children: ReactNode;
}

export function GestureHandler({
  children,
  gesture,
  isEnabled,
}: GestureHandlerProps) {
  if (!isEnabled) return <>{children}</>;

  return (
    <GestureHandlerRootView>
      <GestureDetector gesture={gesture}>{children}</GestureDetector>
    </GestureHandlerRootView>
  );
}
