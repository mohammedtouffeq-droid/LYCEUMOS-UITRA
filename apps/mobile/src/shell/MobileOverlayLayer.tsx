import React, {ReactNode} from 'react';
import {Modal, View, Pressable, StyleSheet} from 'react-native';

export interface MobileOverlayLayerProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  animationType?: 'none' | 'slide' | 'fade';
}

export function MobileOverlayLayer({
  visible,
  onClose,
  children,
  animationType = 'fade',
}: MobileOverlayLayerProps) {
  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType={animationType}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close dialog"
        />
        <View style={styles.content} accessibilityViewIsModal={true}>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 4, 10, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    width: '100%',
    maxWidth: 420,
    zIndex: 1,
  },
});
