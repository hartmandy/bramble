import { Redirect, Tabs } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { HapticTab } from "@/components/HapticTab";
import { IconSymbol } from "@/components/ui/IconSymbol";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useBadge } from "@/contexts/BadgeContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getVisibleTabs } from "@/services/permissions";

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { user, loading } = useAuth();
  const {
    chatUnreadCount,
    scheduleUnreadCount,
    fosterUnreadCount,
    animalsUnreadCount,
  } = useBadge();
  const colors = Colors[colorScheme];

  const visibleTabs = getVisibleTabs(user);
  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={colors.tint} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Setting up your account...
        </Text>
      </View>
    );
  }
  if (!user) {
    return <Redirect href="/auth/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tabIconSelected,
        tabBarInactiveTintColor: colors.tabIconDefault,
        tabBarStyle: {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          ...Platform.select({
            ios: {
              position: "absolute",
            },
            default: {},
          }),
        },
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
      }}
    >
      {/* Animals - visible for all users */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Animals",
          tabBarLabel: "In Care",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={28} name="pawprint.fill" color={color} />
          ),
          tabBarBadge: animalsUnreadCount > 0 ? animalsUnreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.tint,
            color: "#FFFFFF",
          },
          href: visibleTabs.includes("animals") ? undefined : null,
        }}
      />

      {/* Reminders - visible for all users */}
      <Tabs.Screen
        name="schedule"
        options={{
          title: "Reminders",
          tabBarLabel: "Reminders",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={28} name="bell.fill" color={color} />
          ),
          tabBarBadge:
            scheduleUnreadCount > 0 ? scheduleUnreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.tint,
            color: "#FFFFFF",
          },
          href: visibleTabs.includes("schedule") ? undefined : null,
        }}
      />

      {/* Animals in Need - visible for center users only */}
      <Tabs.Screen
        name="foster-posts"
        options={{
          title: "Animals in Need",
          tabBarLabel: "In Need",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={28} name="heart" color={color} />
          ),
          tabBarBadge: fosterUnreadCount > 0 ? fosterUnreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.tint,
            color: "#FFFFFF",
          },
          // hidden for individual-only launch; restore `visibleTabs.includes("foster-posts") ? undefined : null` to re-enable
          href: null,
        }}
      />

      {/* Chat - visible for center users only */}
      <Tabs.Screen
        name="chat"
        options={{
          title: "Chat",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={28} name="message.fill" color={color} />
          ),
          tabBarBadge: chatUnreadCount > 0 ? chatUnreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.tint,
            color: "#FFFFFF",
          },
          // hidden for individual-only launch; restore `visibleTabs.includes("chat") ? undefined : null` to re-enable
          href: null,
        }}
      />

      {/* Admin Dashboard - visible for center admins only */}
      <Tabs.Screen
        name="admin"
        options={{
          title: "Admin",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={28} name="person.3.fill" color={color} />
          ),
          // hidden for individual-only launch; restore `visibleTabs.includes("admin") ? undefined : null` to re-enable
          href: null,
        }}
      />

      {/* Profile - visible for all users */}
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={28} name="person.fill" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: "500",
  },
});
