import { ScrollView, StyleSheet, Text, View } from "react-native";

export default function AlertLog({ log }: { log: string[] }) {
  return (
    <View style={styles.box}>
      <Text style={styles.title}>Uyarı Geçmişi</Text>

      <View style={styles.logBox}>
        {log.length === 0 ? (
          <Text style={styles.empty}>Henüz uyarı yok.</Text>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true} // ✅ Android'de iç içe scroll için
          >
            {log.map((x, i) => (
              <Text key={i} style={styles.item}>
                • {x}
              </Text>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 18 },

  title: { fontWeight: "800", marginBottom: 8, color: "#111", fontSize: 16 },

  // ✅ sabit yükseklik: iç scroll çalışsın
  logBox: {
    height: 220, // İstersen 250 yap
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 12,
    padding: 12,
    backgroundColor: "#FAFAFA",
  },

  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 10 },

  item: { marginBottom: 8, color: "#111", fontSize: 14 },
  empty: { color: "#444" },
});
