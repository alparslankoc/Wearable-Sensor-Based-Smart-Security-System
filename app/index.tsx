import { useEffect, useRef, useState } from "react";
import {
  Button,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import * as Notifications from "expo-notifications";

import AlertLog from "../components/AlertLog";
import SensorCard from "../components/SensorCard";
import { SensorData, mockVeri, veriGetir } from "../services/api";

function saat() {
  return new Date().toLocaleTimeString("tr-TR");
}

// Bildirim davranışı (TS uyumlu)
Notifications.setNotificationHandler({
  handleNotification: async () =>
    ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    } as Notifications.NotificationBehavior),
});

async function bildirimIzinleriniAl() {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") {
    await Notifications.requestPermissionsAsync();
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("uyarilar", {
      name: "Uyarılar",
      importance: Notifications.AndroidImportance.HIGH,
    });

    await Notifications.setNotificationChannelAsync("acil", {
      name: "Acil Durum",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 500, 500],
    });
  }
}

async function bildir(
  baslik: string,
  icerik: string,
  kanal: "uyarilar" | "acil" = "uyarilar"
) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: baslik,
      body: icerik,
      sound: "default",
      ...(Platform.OS === "android" ? { channelId: kanal } : {}),
    },
    trigger: null,
  });
}

export default function AnaEkran() {
  const [calisiyor, setCalisiyor] = useState(false);
  const [mockMod, setMockMod] = useState(true);
  const [esp32Url, setEsp32Url] = useState("http://192.168.1.100");

  // Nabız alt/üst eşik
  const [nabizAlt, setNabizAlt] = useState("50");
  const [nabizUst, setNabizUst] = useState("120");

  const alt = Number(nabizAlt);
  const ust = Number(nabizUst);

  const [veri, setVeri] = useState<SensorData | null>(null);
  const [log, setLog] = useState<string[]>([]);

  // spam engelleme: false -> true geçişinde 1 kere bildir
  const sonFall = useRef(false);
  const sonInact = useRef(false);
  const sonHrLow = useRef(false);
  const sonHrHigh = useRef(false);
  const sonSOS = useRef(false);

  useEffect(() => {
    bildirimIzinleriniAl();
  }, []);

  useEffect(() => {
    if (!calisiyor) return;

    const timer = setInterval(async () => {
      const yeniVeri = mockMod ? mockVeri() : await veriGetir(esp32Url);
      setVeri(yeniVeri);

      // HR eşik kontrol
      const hrLow = Number.isFinite(alt) && yeniVeri.hr < alt;
      const hrHigh = Number.isFinite(ust) && yeniVeri.hr > ust;

      // Düşme
      if (yeniVeri.fall && !sonFall.current) {
        sonFall.current = true;
        const mesaj = `Düşme algılandı (${saat()})`;
        setLog((l) => [mesaj, ...l]);
        await bildir("BME Guard Uyarı", "Düşme algılandı!", "uyarilar");
      }
      if (!yeniVeri.fall) sonFall.current = false;

      // Hareketsizlik
      if (yeniVeri.inactivity && !sonInact.current) {
        sonInact.current = true;
        const mesaj = `Hareketsizlik algılandı (${saat()})`;
        setLog((l) => [mesaj, ...l]);
        await bildir("BME Guard Uyarı", "Hareketsizlik algılandı!", "uyarilar");
      }
      if (!yeniVeri.inactivity) sonInact.current = false;

      // Nabız düşük
      if (hrLow && !sonHrLow.current) {
        sonHrLow.current = true;
        const mesaj = `Nabız ALT eşik altına düştü: ${yeniVeri.hr} (Alt: ${alt}) - ${saat()}`;
        setLog((l) => [mesaj, ...l]);
        await bildir(
          "BME Guard Uyarı",
          `Nabız çok düşük! (${yeniVeri.hr} bpm)`,
          "uyarilar"
        );
      }
      if (!hrLow) sonHrLow.current = false;

      // Nabız yüksek
      if (hrHigh && !sonHrHigh.current) {
        sonHrHigh.current = true;
        const mesaj = `Nabız ÜST eşiği aştı: ${yeniVeri.hr} (Üst: ${ust}) - ${saat()}`;
        setLog((l) => [mesaj, ...l]);
        await bildir(
          "BME Guard Uyarı",
          `Nabız çok yüksek! (${yeniVeri.hr} bpm)`,
          "uyarilar"
        );
      }
      if (!hrHigh) sonHrHigh.current = false;

      // SOS (bileklikten gelecek)
      if (yeniVeri.sos && !sonSOS.current) {
        sonSOS.current = true;
        const mesaj = `ACİL DURUM (SOS) alındı! - ${saat()}`;
        setLog((l) => [mesaj, ...l]);
        await bildir(
          "🚨 BME Guard ACİL",
          "Bileklikten SOS sinyali alındı!",
          "acil"
        );
      }
      if (!yeniVeri.sos) sonSOS.current = false;
    }, 2000);

    return () => clearInterval(timer);
  }, [calisiyor, mockMod, esp32Url, nabizAlt, nabizUst]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>BME Guard</Text>

      <View style={styles.row}>
        <Text style={styles.rowText}>Mock (sensörsüz) mod</Text>
        <Switch value={mockMod} onValueChange={setMockMod} />
      </View>

      {!mockMod && (
        <>
          <Text style={styles.label}>ESP32 Adresi</Text>
          <TextInput
            style={styles.input}
            value={esp32Url}
            onChangeText={setEsp32Url}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="http://192.168.x.x"
          />
          <Text style={styles.hint}>Uygulama ESP32’den /data verisini çeker.</Text>
        </>
      )}

      <Text style={styles.label}>Nabız Eşikleri</Text>

      <View style={styles.thresholdRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.smallLabel}>Alt</Text>
          <TextInput
            style={styles.input}
            value={nabizAlt}
            onChangeText={setNabizAlt}
            keyboardType="numeric"
            placeholder="Örn: 50"
          />
        </View>

        <View style={{ width: 10 }} />

        <View style={{ flex: 1 }}>
          <Text style={styles.smallLabel}>Üst</Text>
          <TextInput
            style={styles.input}
            value={nabizUst}
            onChangeText={setNabizUst}
            keyboardType="numeric"
            placeholder="Örn: 120"
          />
        </View>
      </View>

      <View style={{ marginTop: 12 }}>
        <Button
          title={calisiyor ? "Durdur" : "Başlat"}
          onPress={() => setCalisiyor((v) => !v)}
        />
      </View>

      <SensorCard veri={veri} />
      <AlertLog log={log} />

      <View style={styles.clearBtn}>
        <Button title="Geçmişi Temizle" onPress={() => setLog([])} disabled={!log.length} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { padding: 20, paddingTop: 50, paddingBottom: 90 }, // altta boşluk

  title: { fontSize: 28, textAlign: "center", marginBottom: 18, fontWeight: "700" },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: "#FAFAFA",
    marginBottom: 12,
  },
  rowText: { fontWeight: "700", fontSize: 16 },

  label: { marginTop: 10, marginBottom: 6, fontWeight: "800", fontSize: 16 },
  smallLabel: { marginBottom: 6, fontWeight: "700" },

  input: {
    borderWidth: 1,
    borderColor: "#D0D0D0",
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#fff",
  },

  hint: { marginTop: 6, fontSize: 12, color: "#666" },

  thresholdRow: { flexDirection: "row", alignItems: "center" },

  clearBtn: { marginTop: 12 },
});
