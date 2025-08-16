import React from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRace } from "../race/useRace";
import { colors, radius, shadow } from "../theme";

export default function ResultsScreen() {
  const { standings, status, replay } = useRace();
  const results = standings.filter((s) => s.done);

  return (
    <View style={styles.root}>
      <View style={{ padding: 16, gap: 12 }}>
        <Text style={styles.title}>Results (by fastest)</Text>

        {results.length === 0 ? (
          <Text style={{ color: colors.subtext }}>
            Belum ada hasil. Jalankan balapan dulu.
          </Text>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(it) => String(it.driverNumber)}
            renderItem={({ item, index }) => (
              <View style={[styles.row, shadow.card]}>
                <Text style={styles.rank}>{index + 1}</Text>
                <Text style={styles.name}>
                  #{item.driverNumber} — {item.name}
                </Text>
                <Text style={styles.time}>{item.time}</Text>
              </View>
            )}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            scrollEnabled={false}
          />
        )}

        <Pressable
          onPress={replay}
          disabled={status !== "finished"}
          style={({ pressed }) => [
            styles.btn,
            pressed && { opacity: 0.9 },
            status !== "finished" && { opacity: 0.5 },
          ]}
        >
          <Text style={styles.btnText}>REPLAY</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  title: { fontWeight: "700", fontSize: 18, color: colors.text },
  row: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rank: {
    width: 24,
    textAlign: "center",
    fontWeight: "700",
    color: colors.text,
  },
  name: { flex: 1, color: colors.text, fontWeight: "600" },
  time: {
    width: 64,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
    color: colors.text,
  },
  btn: {
    marginTop: 8,
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "700", letterSpacing: 0.5 },
});
