import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/useColorScheme';

interface SubscriptionExpiredModalProps {
  visible: boolean;
  onDismiss: () => void;
  userId: string;
}

export default function SubscriptionExpiredModal({
  visible,
  onDismiss,
  userId,
}: SubscriptionExpiredModalProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const handleRenew = () => {
    onDismiss();
    router.push({
      pathname: '/auth/subscription-selection',
      params: { userId, isNewUser: 'false' }
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <Pressable
        style={styles.overlay}
        onPress={onDismiss}
      >
        <Pressable
          style={[styles.container, { backgroundColor: colors.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.iconContainer, { backgroundColor: colors.accent }]}>
            <Ionicons name="alert-circle" size={48} color="#fff" />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            Subscription Expired
          </Text>

          <Text style={[styles.message, { color: colors.textSecondary }]}>
            Your subscription has expired. Renew now to continue accessing all features.
          </Text>

          <TouchableOpacity
            style={[styles.renewButton, { backgroundColor: colors.tint }]}
            onPress={handleRenew}
          >
            <Text style={styles.renewButtonText}>Renew Subscription</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.dismissButton}
            onPress={onDismiss}
          >
            <Text style={[styles.dismissButtonText, { color: colors.textSecondary }]}>
              Not Now
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  renewButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  renewButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  dismissButton: {
    paddingVertical: 12,
  },
  dismissButtonText: {
    fontSize: 16,
  },
});
