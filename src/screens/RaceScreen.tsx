import React, { useEffect } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRace } from "../race/useRace";
import { TRACK_LENGTH_M } from "../race/utils";
import { colors, radius, shadow } from "../theme";

const ProgressBar = ({ progress }: { progress: number }) => (
  <View style={styles.pbOuter}>
    <View
      style={[
        styles.pbInner,
        { width: `${Math.max(0, Math.min(100, progress))}%` },
      ]}
    />
  </View>
);

const PillButton = ({
  label,
  onPress,
  disabled,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "ghost";
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [
      styles.btn,
      variant === "primary" ? styles.btnPrimary : styles.btnGhost,
      pressed && { opacity: 0.9 },
      disabled && { opacity: 0.5 },
    ]}
  >
    <Text
      style={[styles.btnText, variant === "ghost" && { color: colors.text }]}
    >
      {label}
    </Text>
  </Pressable>
);

export default function RaceScreen() {
  const { status, standings, loadDrivers, startRace, resetRace } = useRace();

  useEffect(() => {
    loadDrivers();
  }, []);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={styles.title}>
          F1 Race — Track {TRACK_LENGTH_M.toLocaleString()} m
        </Text>

        <View style={styles.controls}>
          <PillButton
            label="Start Race"
            onPress={startRace}
            disabled={status === "running"}
          />
          <PillButton label="Reset" onPress={resetRace} variant="ghost" />
        </View>

        <FlatList
          data={standings}
          keyExtractor={(it) => String(it.driverNumber)}
          renderItem={({ item }) => (
            <View style={[styles.card, shadow.card]}>
              <Text style={styles.name}>
                #{item.driverNumber} — {item.name} {item.pit ? " • PIT" : ""}
              </Text>
              <View style={styles.row}>
                <Text style={styles.meta}>Speed</Text>
                <Text style={styles.value}>{item.speedKmh} km/h</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.meta}>Distance</Text>
                <Text style={styles.value}>{item.distanceM} m</Text>
              </View>
              <ProgressBar progress={item.progress} />
            </View>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          scrollEnabled={false}
        />

        <Text style={styles.status}>Status: {status.toUpperCase()}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  title: { fontWeight: "700", fontSize: 18, color: colors.text },
  controls: { flexDirection: "row", gap: 12 },
  card: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  name: { fontWeight: "700", marginBottom: 8, color: colors.text },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  meta: { color: colors.subtext },
  value: { fontWeight: "600", color: colors.text },
  pbOuter: {
    height: 10,
    backgroundColor: "#EEF2F7",
    borderRadius: 8,
    overflow: "hidden",
    marginTop: 8,
  },
  pbInner: { height: "100%", backgroundColor: colors.primary },
  status: { textAlign: "center", marginTop: 8, color: colors.subtext },
  btn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  btnPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  btnGhost: { backgroundColor: "#fff", borderColor: colors.border },
  btnText: { color: "#fff", fontWeight: "700" },
});
