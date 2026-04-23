import { useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { VehicleSchema } from "@mechanic/shared";
import { saveVehicle } from "../src/garage";

export default function AddVehicle() {
  const [year, setYear] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [engineHint, setEngineHint] = useState("");
  const router = useRouter();

  const onSave = async () => {
    const parsed = VehicleSchema.safeParse({
      year: Number(year),
      make: make.trim(),
      model: model.trim(),
      engineHint: engineHint.trim() || undefined,
    });
    if (!parsed.success) {
      Alert.alert("Check your entries", parsed.error.errors[0]?.message ?? "Invalid input");
      return;
    }
    await saveVehicle(parsed.data);
    router.back();
  };

  return (
    <View style={styles.container}>
      <Label>Year</Label>
      <TextInput
        value={year}
        onChangeText={setYear}
        keyboardType="number-pad"
        placeholder="2007"
        placeholderTextColor="#64748b"
        style={styles.input}
      />
      <Label>Make</Label>
      <TextInput
        value={make}
        onChangeText={setMake}
        autoCapitalize="words"
        placeholder="Volkswagen"
        placeholderTextColor="#64748b"
        style={styles.input}
      />
      <Label>Model</Label>
      <TextInput
        value={model}
        onChangeText={setModel}
        autoCapitalize="words"
        placeholder="GTI"
        placeholderTextColor="#64748b"
        style={styles.input}
      />
      <Label>Engine (optional)</Label>
      <TextInput
        value={engineHint}
        onChangeText={setEngineHint}
        placeholder="2.0T FSI"
        placeholderTextColor="#64748b"
        style={styles.input}
      />
      <Pressable onPress={onSave} style={styles.saveBtn}>
        <Text style={styles.saveText}>Save to garage</Text>
      </Pressable>
    </View>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={styles.label}>{children}</Text>;
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  label: {
    color: "#94a3b8",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#111c31",
    color: "#f8fafc",
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  saveBtn: {
    backgroundColor: "#3b82f6",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 28,
  },
  saveText: { color: "white", fontSize: 16, fontWeight: "600" },
});
