import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  TouchableOpacity,
} from "react-native";

const { height: SCREEN_H } = Dimensions.get("window");

type AnimatedBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Karartmaya dokununca kapansın mı (varsayılan: true) */
  dismissOnBackdropPress?: boolean;
  /** Klavye açıldığında içeriği yukarı it (giriş alanlı modallar için) */
  keyboardAvoiding?: boolean;
  /** Kapatma işlemi geçici olarak engellensin mi (örn. kayıt sürerken) */
  closeDisabled?: boolean;
};

/**
 * Alttan yukarı kayarak açılan, kapanırken de animasyonlu şekilde aşağı
 * kayan bottom-sheet modal sarmalayıcısı. WatchFlix > CommentSheetModal'daki
 * spring slide-up + backdrop fade kalıbının yeniden kullanılabilir hali.
 *
 * `visible` false olduğunda hemen unmount edilmez; önce kapanış animasyonu
 * oynar, animasyon bitince içerik kaldırılır.
 */
export function AnimatedBottomSheet({
  visible,
  onClose,
  children,
  dismissOnBackdropPress = true,
  keyboardAvoiding = false,
  closeDisabled = false,
}: AnimatedBottomSheetProps) {
  const [mounted, setMounted] = useState(visible);
  const translateY = useRef(new Animated.Value(SCREEN_H)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 22,
          stiffness: 180,
          mass: 0.9,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: SCREEN_H,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
    // translateY/backdropOpacity ref'ler — bağımlılık yalnızca visible
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleRequestClose = useCallback(() => {
    if (closeDisabled) return;
    onClose();
  }, [closeDisabled, onClose]);

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <Animated.View
        style={[styles.backdrop, { opacity: backdropOpacity }]}
        pointerEvents="none"
      />

      {dismissOnBackdropPress ? (
        <TouchableOpacity
          activeOpacity={1}
          style={StyleSheet.absoluteFill}
          onPress={handleRequestClose}
        />
      ) : null}

      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}
          style={styles.contentWrap}
        >
          <Animated.View style={{ transform: [{ translateY }] }}>
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      ) : (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.contentWrap, { transform: [{ translateY }] }]}
        >
          {children}
        </Animated.View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#00000099",
  },
  contentWrap: {
    flex: 1,
    justifyContent: "flex-end",
  },
});
