import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getUserCareStats } from "@/services/database";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

interface CareStatisticsProps {
  userId: string;
}

export default function CareStatistics({ userId }: CareStatisticsProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<{
    thisWeek: { [species: string]: number };
    thisMonth: { [species: string]: number };
    thisYear: { [species: string]: number };
    lifetime: { [species: string]: number };
    personalThisMonth: { [species: string]: number };
    personalThisYear: { [species: string]: number };
    personalLifetime: { [species: string]: number };
    centerThisMonth: { [species: string]: number };
    centerThisYear: { [species: string]: number };
    centerLifetime: { [species: string]: number };
    outcomes: {
      released: number;
      transferred: number;
      deceased: number;
    };
    personalOutcomes: {
      released: number;
      transferred: number;
      deceased: number;
    };
    centerOutcomes: {
      released: number;
      transferred: number;
      deceased: number;
    };
  } | null>(null);

  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  useEffect(() => {
    loadStats();
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [userId]),
  );

  const loadStats = async () => {
    try {
      const careStats = await getUserCareStats(userId);
      setStats(careStats);
    } catch (error) {
      console.error("Error loading care stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const capitalizeSpecies = (species: string) => {
    return species
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const formatSpeciesCount = (speciesData: { [species: string]: number }) => {
    const entries = Object.entries(speciesData);
    if (entries.length === 0) return "None";

    return entries
      .sort((a, b) => b[1] - a[1])
      .map(
        ([species, count]) =>
          `${count} ${capitalizeSpecies(species)}${count > 1 ? "s" : ""}`,
      )
      .join(", ");
  };

  const getTotalCount = (speciesData: { [species: string]: number }) => {
    return Object.values(speciesData).reduce((sum, count) => sum + count, 0);
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <ActivityIndicator size="small" color={colors.tint} />
      </View>
    );
  }

  if (!stats) {
    return null;
  }

  const hasAnyStats = getTotalCount(stats.lifetime) > 0;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <Ionicons name="heart" size={24} color={colors.tint} />
        <Text style={[styles.title, { color: colors.text }]}>
          My Care Impact
        </Text>
      </View>

      {!hasAnyStats ? (
        <Text style={[styles.emptyText, { color: colors.tabIconDefault }]}>
          No animals tracked yet. Start adding animals to see your care impact!
        </Text>
      ) : (
        <>
          {/* PERSONAL ANIMALS SECTION */}
          <View style={styles.sectionHeader}>
            <Ionicons name="person" size={18} color={colors.tint} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Personal Animals
            </Text>
          </View>

          {/* This Month */}
          {getTotalCount(stats.personalThisMonth) > 0 && (
            <View style={styles.statRow}>
              <View style={styles.statLabel}>
                <Ionicons
                  name="calendar"
                  size={16}
                  color={colors.tabIconDefault}
                />
                <Text style={[styles.statPeriod, { color: colors.text }]}>
                  This Month
                </Text>
              </View>
              <Text
                style={[styles.statValue, { color: colors.tabIconDefault }]}
              >
                {formatSpeciesCount(stats.personalThisMonth)}
              </Text>
              <Text style={[styles.statTotal, { color: colors.tint }]}>
                {getTotalCount(stats.personalThisMonth)} total
              </Text>
            </View>
          )}

          {/* This Year */}
          {getTotalCount(stats.personalThisYear) > 0 && (
            <View style={styles.statRow}>
              <View style={styles.statLabel}>
                <Ionicons
                  name="today"
                  size={16}
                  color={colors.tabIconDefault}
                />
                <Text style={[styles.statPeriod, { color: colors.text }]}>
                  This Year
                </Text>
              </View>
              <Text
                style={[styles.statValue, { color: colors.tabIconDefault }]}
              >
                {formatSpeciesCount(stats.personalThisYear)}
              </Text>
              <Text style={[styles.statTotal, { color: colors.tint }]}>
                {getTotalCount(stats.personalThisYear)} total
              </Text>
            </View>
          )}

          {/* Lifetime */}
          {getTotalCount(stats.personalLifetime) > 0 && (
            <View style={styles.statRow}>
              <View style={styles.statLabel}>
                <Ionicons
                  name="infinite"
                  size={16}
                  color={colors.tabIconDefault}
                />
                <Text style={[styles.statPeriod, { color: colors.text }]}>
                  Lifetime
                </Text>
              </View>
              <Text
                style={[styles.statValue, { color: colors.tabIconDefault }]}
              >
                {formatSpeciesCount(stats.personalLifetime)}
              </Text>
              <Text style={[styles.statTotal, { color: colors.tint }]}>
                {getTotalCount(stats.personalLifetime)} total
              </Text>
            </View>
          )}

          {/* Personal Outcomes */}
          {(stats.personalOutcomes.released > 0 ||
            stats.personalOutcomes.transferred > 0 ||
            stats.personalOutcomes.deceased > 0) && (
            <View style={styles.statRow}>
              <View style={styles.statLabel}>
                <Ionicons
                  name="stats-chart"
                  size={16}
                  color={colors.tabIconDefault}
                />
                <Text style={[styles.statPeriod, { color: colors.text }]}>
                  Outcomes
                </Text>
              </View>
              <View style={styles.outcomesContainer}>
                {stats.personalOutcomes.released > 0 && (
                  <View style={styles.outcomeItem}>
                    <Ionicons name="leaf" size={14} color="#4CAF50" />
                    <Text
                      style={[
                        styles.outcomeText,
                        { color: colors.tabIconDefault },
                      ]}
                    >
                      {stats.personalOutcomes.released} Released
                    </Text>
                  </View>
                )}
                {stats.personalOutcomes.transferred > 0 && (
                  <View style={styles.outcomeItem}>
                    <Ionicons
                      name="swap-horizontal"
                      size={14}
                      color="#FF9800"
                    />
                    <Text
                      style={[
                        styles.outcomeText,
                        { color: colors.tabIconDefault },
                      ]}
                    >
                      {stats.personalOutcomes.transferred} Transferred
                    </Text>
                  </View>
                )}
                {stats.personalOutcomes.deceased > 0 && (
                  <View style={styles.outcomeItem}>
                    <Ionicons name="heart-dislike" size={14} color="#F44336" />
                    <Text
                      style={[
                        styles.outcomeText,
                        { color: colors.tabIconDefault },
                      ]}
                    >
                      {stats.personalOutcomes.deceased} Deceased
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* CENTER ANIMALS SECTION */}
          {(getTotalCount(stats.centerThisMonth) > 0 ||
            getTotalCount(stats.centerThisYear) > 0 ||
            getTotalCount(stats.centerLifetime) > 0 ||
            stats.centerOutcomes.released > 0 ||
            stats.centerOutcomes.transferred > 0 ||
            stats.centerOutcomes.deceased > 0) && (
            <>
              <View style={[styles.sectionHeader, { marginTop: 20 }]}>
                <Ionicons name="business" size={18} color={colors.tint} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Center Animals
                </Text>
              </View>

              {/* This Month */}
              {getTotalCount(stats.centerThisMonth) > 0 && (
                <View style={styles.statRow}>
                  <View style={styles.statLabel}>
                    <Ionicons
                      name="calendar"
                      size={16}
                      color={colors.tabIconDefault}
                    />
                    <Text style={[styles.statPeriod, { color: colors.text }]}>
                      This Month
                    </Text>
                  </View>
                  <Text
                    style={[styles.statValue, { color: colors.tabIconDefault }]}
                  >
                    {formatSpeciesCount(stats.centerThisMonth)}
                  </Text>
                  <Text style={[styles.statTotal, { color: colors.tint }]}>
                    {getTotalCount(stats.centerThisMonth)} total
                  </Text>
                </View>
              )}

              {/* This Year */}
              {getTotalCount(stats.centerThisYear) > 0 && (
                <View style={styles.statRow}>
                  <View style={styles.statLabel}>
                    <Ionicons
                      name="today"
                      size={16}
                      color={colors.tabIconDefault}
                    />
                    <Text style={[styles.statPeriod, { color: colors.text }]}>
                      This Year
                    </Text>
                  </View>
                  <Text
                    style={[styles.statValue, { color: colors.tabIconDefault }]}
                  >
                    {formatSpeciesCount(stats.centerThisYear)}
                  </Text>
                  <Text style={[styles.statTotal, { color: colors.tint }]}>
                    {getTotalCount(stats.centerThisYear)} total
                  </Text>
                </View>
              )}

              {/* Lifetime */}
              {getTotalCount(stats.centerLifetime) > 0 && (
                <View style={styles.statRow}>
                  <View style={styles.statLabel}>
                    <Ionicons
                      name="infinite"
                      size={16}
                      color={colors.tabIconDefault}
                    />
                    <Text style={[styles.statPeriod, { color: colors.text }]}>
                      Lifetime
                    </Text>
                  </View>
                  <Text
                    style={[styles.statValue, { color: colors.tabIconDefault }]}
                  >
                    {formatSpeciesCount(stats.centerLifetime)}
                  </Text>
                  <Text style={[styles.statTotal, { color: colors.tint }]}>
                    {getTotalCount(stats.centerLifetime)} total
                  </Text>
                </View>
              )}

              {/* Center Outcomes */}
              {(stats.centerOutcomes.released > 0 ||
                stats.centerOutcomes.transferred > 0 ||
                stats.centerOutcomes.deceased > 0) && (
                <View style={[styles.statRow, { borderBottomWidth: 0 }]}>
                  <View style={styles.statLabel}>
                    <Ionicons
                      name="stats-chart"
                      size={16}
                      color={colors.tabIconDefault}
                    />
                    <Text style={[styles.statPeriod, { color: colors.text }]}>
                      Outcomes
                    </Text>
                  </View>
                  <View style={styles.outcomesContainer}>
                    {stats.centerOutcomes.released > 0 && (
                      <View style={styles.outcomeItem}>
                        <Ionicons name="leaf" size={14} color="#4CAF50" />
                        <Text
                          style={[
                            styles.outcomeText,
                            { color: colors.tabIconDefault },
                          ]}
                        >
                          {stats.centerOutcomes.released} Released
                        </Text>
                      </View>
                    )}
                    {stats.centerOutcomes.transferred > 0 && (
                      <View style={styles.outcomeItem}>
                        <Ionicons
                          name="swap-horizontal"
                          size={14}
                          color="#FF9800"
                        />
                        <Text
                          style={[
                            styles.outcomeText,
                            { color: colors.tabIconDefault },
                          ]}
                        >
                          {stats.centerOutcomes.transferred} Transferred
                        </Text>
                      </View>
                    )}
                    {stats.centerOutcomes.deceased > 0 && (
                      <View style={styles.outcomeItem}>
                        <Ionicons
                          name="heart-dislike"
                          size={14}
                          color="#F44336"
                        />
                        <Text
                          style={[
                            styles.outcomeText,
                            { color: colors.tabIconDefault },
                          ]}
                        >
                          {stats.centerOutcomes.deceased} Deceased
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              )}
            </>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: "italic",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  statRow: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "rgba(0, 0, 0, 0.1)",
  },
  statLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  statPeriod: {
    fontSize: 14,
    fontWeight: "600",
  },
  statValue: {
    fontSize: 13,
    marginLeft: 22,
    marginBottom: 2,
  },
  statTotal: {
    fontSize: 16,
    fontWeight: "700",
    marginLeft: 22,
  },
  outcomesContainer: {
    marginLeft: 22,
    marginTop: 4,
    gap: 6,
  },
  outcomeItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  outcomeText: {
    fontSize: 13,
  },
});
