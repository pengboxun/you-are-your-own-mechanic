import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Link, useFocusEffect, useRouter } from "expo-router";
import type { Vehicle } from "@mechanic/shared";
import { loadGarage } from "../src/garage";
import { fetchVehicleImageUrl, preloadVehicleImages } from "../src/vehicleImage";

function VehicleImage({ make, model, year }: { make: string; model: string; year: number }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    fetchVehicleImageUrl(make, model, year).then((u) => {
      console.log(`[VehicleImage] ${year} ${make} ${model} → ${u}`);
      setUrl(u);
    });
  }, [make, model, year]);

  if (!url) return <View style={styles.vehicleImgPlaceholder} />;
  return (
    <Image
      source={{ uri: url }}
      style={styles.vehicleImg}
      resizeMode="cover"
      onLoad={() => console.log(`[VehicleImage] loaded: ${url}`)}
      onError={(e) => console.log(`[VehicleImage] error: ${e.nativeEvent.error}`)}
    />
  );
}

export default function Home() {
  const [garage, setGarage] = useState<Vehicle[]>([]);
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [part, setPart] = useState("");
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      loadGarage().then((g) => {
        setGarage(g);
        if (!selected && g.length > 0) setSelected(g[0] ?? null);
        preloadVehicleImages(g);
      });
    }, [selected]),
  );

  const canSearch = selected !== null && part.trim().length > 1;

  const onSearch = () => {
    if (!canSearch || !selected) return;
    router.push({
      pathname: "/guide",
      params: {
        year: String(selected.year),
        make: selected.make,
        model: selected.model,
        part: part.trim(),
      },
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Text style={styles.sectionLabel}>Your vehicles</Text>

      {garage.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No vehicles saved yet.</Text>
          <Link href="/vehicle" asChild>
            <Pressable style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Add your first vehicle</Text>
            </Pressable>
          </Link>
        </View>
      ) : (
        <>
          <FlatList
            horizontal
            data={garage}
            keyExtractor={(v) => `${v.year}-${v.make}-${v.model}`}
            style={styles.garageList}
            contentContainerStyle={styles.garageRow}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => {
              const isSel =
                selected?.year === item.year &&
                selected?.make === item.make &&
                selected?.model === item.model;
              return (
                <Pressable
                  onPress={() => setSelected(item)}
                  style={[styles.vehicleCard, isSel && styles.vehicleCardActive]}
                >
                  <VehicleImage make={item.make} model={item.model} year={item.year} />
                  <View style={styles.vehicleCardBody}>
                    <Text style={styles.vehicleYear}>{item.year}</Text>
                    <Text style={styles.vehicleName}>
                      {item.make} {item.model}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />

          <Link href="/vehicle" asChild>
            <Pressable style={styles.addLink}>
              <Text style={styles.addLinkText}>+ Add another vehicle</Text>
            </Pressable>
          </Link>

          <Text style={[styles.sectionLabel, { marginTop: 28 }]}>
            What are you working on?
          </Text>

          <TextInput
            value={part}
            onChangeText={setPart}
            placeholder="e.g. PCV valve, brake pads, air filter"
            placeholderTextColor="#64748b"
            style={styles.input}
            returnKeyType="search"
            onSubmitEditing={onSearch}
          />

          <Pressable
            onPress={onSearch}
            disabled={!canSearch}
            style={[styles.primaryBtn, !canSearch && styles.btnDisabled]}
          >
            <Text style={styles.primaryBtnText}>Get the repair guide</Text>
          </Pressable>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  sectionLabel: {
    color: "#94a3b8",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: "#111c31",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 16,
  },
  emptyText: { color: "#cbd5e1", fontSize: 16 },
  garageList: { flexGrow: 0 },
  garageRow: { gap: 12, paddingVertical: 4 },
  vehicleCard: {
    backgroundColor: "#111c31",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    width: 160,
    height: 160,
  },
  vehicleCardActive: { borderColor: "#3b82f6" },
  vehicleCardBody: { paddingVertical: 8, paddingHorizontal: 12 },
  vehicleImg: { width: 160, height: 100 },
  vehicleImgPlaceholder: { width: 160, height: 100, backgroundColor: "#0f172a" },
  vehicleYear: { color: "#94a3b8", fontSize: 12 },
  vehicleName: { color: "#f8fafc", fontSize: 15, fontWeight: "600" },
  addLink: { marginTop: 12, alignSelf: "flex-start" },
  addLinkText: { color: "#60a5fa", fontSize: 14 },
  input: {
    backgroundColor: "#111c31",
    color: "#f8fafc",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 14,
  },
  primaryBtn: {
    backgroundColor: "#3b82f6",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  primaryBtnText: { color: "white", fontSize: 16, fontWeight: "600" },
  btnDisabled: { backgroundColor: "#1e3a8a", opacity: 0.5 },
});
