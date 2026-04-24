import { useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { VehicleSchema } from "@mechanic/shared";
import { saveVehicle } from "../src/garage";
import { MAKES, YEARS, fetchModels } from "../src/vehicleData";

type ModalType = "year" | "make" | "model" | null;

type SelectModalProps = {
  visible: boolean;
  title: string;
  options: string[];
  onSelect: (val: string) => void;
  onClose: () => void;
};

function SelectModal({ visible, title, options, onSelect, onClose }: SelectModalProps) {
  const [search, setSearch] = useState("");
  const filtered = options.filter((o) =>
    o.toLowerCase().includes(search.toLowerCase()),
  );

  const handleSelect = (val: string) => {
    setSearch("");
    onSelect(val);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modal}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.modalClose}>✕</Text>
          </Pressable>
        </View>
        <TextInput
          style={styles.modalSearch}
          placeholder="Search…"
          placeholderTextColor="#64748b"
          value={search}
          onChangeText={setSearch}
          autoFocus
        />
        <FlatList
          data={filtered}
          keyExtractor={(item) => item}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable style={styles.modalItem} onPress={() => handleSelect(item)}>
              <Text style={styles.modalItemText}>{item}</Text>
            </Pressable>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

export default function AddVehicle() {
  const [year, setYear] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [engineHint, setEngineHint] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const router = useRouter();

  const openModel = async () => {
    if (!year || !make) return;
    setLoadingModels(true);
    const list = await fetchModels(make, Number(year));
    setModels(list);
    setLoadingModels(false);
    setActiveModal("model");
  };

  const selectYear = (y: string) => { setYear(y); setModel(""); setActiveModal(null); };
  const selectMake = (m: string) => { setMake(m); setModel(""); setActiveModal(null); };
  const selectModel = (m: string) => { setModel(m); setActiveModal(null); };

  const canPickModel = Boolean(year && make);
  const canSave = Boolean(year && make && model);

  const onSave = async () => {
    const parsed = VehicleSchema.safeParse({
      year: Number(year),
      make,
      model,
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
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Label>Year</Label>
        <Pressable style={styles.picker} onPress={() => setActiveModal("year")}>
          <Text style={year ? styles.pickerValue : styles.pickerPlaceholder}>
            {year || "Select year"}
          </Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <Label>Make</Label>
        <Pressable style={styles.picker} onPress={() => setActiveModal("make")}>
          <Text style={make ? styles.pickerValue : styles.pickerPlaceholder}>
            {make || "Select make"}
          </Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <Label>Model</Label>
        <Pressable
          style={[styles.picker, !canPickModel && styles.pickerDisabled]}
          onPress={openModel}
          disabled={!canPickModel}
        >
          <Text style={model ? styles.pickerValue : styles.pickerPlaceholder}>
            {loadingModels
              ? "Loading…"
              : model || (!canPickModel ? "Select year & make first" : "Select model")}
          </Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <Label>Engine (optional)</Label>
        <TextInput
          value={engineHint}
          onChangeText={setEngineHint}
          placeholder="e.g. 2.0T FSI"
          placeholderTextColor="#64748b"
          style={styles.input}
        />

        <Pressable
          onPress={onSave}
          disabled={!canSave}
          style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
        >
          <Text style={styles.saveText}>Save to garage</Text>
        </Pressable>
      </ScrollView>

      <SelectModal
        visible={activeModal === "year"}
        title="Year"
        options={YEARS}
        onSelect={selectYear}
        onClose={() => setActiveModal(null)}
      />
      <SelectModal
        visible={activeModal === "make"}
        title="Make"
        options={MAKES}
        onSelect={selectMake}
        onClose={() => setActiveModal(null)}
      />
      <SelectModal
        visible={activeModal === "model"}
        title="Model"
        options={models}
        onSelect={selectModel}
        onClose={() => setActiveModal(null)}
      />
    </KeyboardAvoidingView>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={styles.label}>{children}</Text>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: 20 },
  label: {
    color: "#94a3b8",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 16,
  },
  picker: {
    backgroundColor: "#111c31",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pickerDisabled: { opacity: 0.4 },
  pickerValue: { color: "#f8fafc", fontSize: 16 },
  pickerPlaceholder: { color: "#64748b", fontSize: 16 },
  chevron: { color: "#64748b", fontSize: 22 },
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
  saveBtnDisabled: { backgroundColor: "#1e3a8a", opacity: 0.5 },
  saveText: { color: "white", fontSize: 16, fontWeight: "600" },
  modal: { flex: 1, backgroundColor: "#0f172a" },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    paddingBottom: 12,
  },
  modalTitle: { color: "#f8fafc", fontSize: 20, fontWeight: "700" },
  modalClose: { color: "#94a3b8", fontSize: 20 },
  modalSearch: {
    backgroundColor: "#111c31",
    color: "#f8fafc",
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    marginHorizontal: 20,
    marginBottom: 8,
  },
  modalItem: {
    padding: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
  },
  modalItemText: { color: "#f8fafc", fontSize: 16 },
});
