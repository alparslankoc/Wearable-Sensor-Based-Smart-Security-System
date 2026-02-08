import { StyleSheet, Text, View } from "react-native";
import type { SensorData } from "../services/api";

export default function SensorCard({
  veri,
}: {
  veri: SensorData | null;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.text}>Nabız: {veri?.hr ?? "-"} bpm</Text>
      <Text style={styles.text}>Düşme: {veri?.fall ? "VAR" : "YOK"}</Text>
      <Text style={styles.text}>
        Hareketsizlik: {veri?.inactivity ? "VAR" : "YOK"}
      </Text>
      <Text style={styles.alert}>
        Acil Durum (SOS): {veri?.sos ? "VAR" : "YOK"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 12,
    padding: 15,
    marginTop: 14,
    backgroundColor: "#FFFFFF",
  },
  text: { fontSize: 16, marginBottom: 6, color: "#111" },
  alert: { marginTop: 10, fontWeight: "800", color: "red" },
});
