import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import type { RepairGuide, Tool } from "@mechanic/shared";
import { fetchGuide } from "../src/api";

export default function GuideScreen() {
  const params = useLocalSearchParams<{
    year: string;
    make: string;
    model: string;
    part: string;
  }>();
  const [guide, setGuide] = useState<RepairGuide | null>(null);
  const [cached, setCached] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    setError(null);
    setGuide(null);
    fetchGuide({
      year: Number(params.year),
      make: params.make,
      model: params.model,
      part: params.part,
    })
      .then((res) => {
        if (!alive) return;
        setGuide(res.guide);
        setCached(res.cached);
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [params.year, params.make, params.model, params.part]);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Couldn't load the guide</Text>
        <Text style={styles.errorBody}>{error}</Text>
      </View>
    );
  }

  if (!guide) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>
          Reading tutorials for {params.year} {params.make} {params.model}…
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>{guide.repair}</Text>
      <Text style={styles.subtitle}>
        {guide.vehicle.year} {guide.vehicle.make} {guide.vehicle.model}
      </Text>

      <View style={styles.badgeRow}>
        <Badge label={`Difficulty ${guide.difficulty}/5`} tone={difficultyTone(guide.difficulty)} />
        <Badge label={`${guide.estimatedMinutes} min`} tone="neutral" />
        {cached ? <Badge label="cached" tone="neutral" /> : null}
      </View>

      <Text style={styles.reason}>{guide.difficultyReason}</Text>

      <SectionHeader>Tools</SectionHeader>
      {guide.tools.map((tool, i) => (
        <ToolRow
          key={`${tool.name}-${i}`}
          tool={tool}
          checked={checked[i] ?? false}
          onToggle={() => setChecked((c) => ({ ...c, [i]: !c[i] }))}
        />
      ))}

      {guide.parts.length > 0 && (
        <>
          <SectionHeader>Parts</SectionHeader>
          {guide.parts.map((p, i) => (
            <View key={i} style={styles.row}>
              <Text style={styles.rowTitle}>{p.name}</Text>
              {p.oemHint ? <Text style={styles.rowMeta}>OEM: {p.oemHint}</Text> : null}
            </View>
          ))}
        </>
      )}

      {guide.safety.length > 0 && (
        <>
          <SectionHeader>Safety</SectionHeader>
          {guide.safety.map((s, i) => (
            <Text key={i} style={styles.bullet}>
              • {s}
            </Text>
          ))}
        </>
      )}

      <SectionHeader>Tutorials</SectionHeader>
      {guide.videos.map((v) => (
        <Pressable
          key={v.youtubeId}
          style={styles.videoCard}
          onPress={() =>
            Linking.openURL(`https://www.youtube.com/watch?v=${v.youtubeId}`)
          }
        >
          <Text style={styles.videoTitle} numberOfLines={2}>
            {v.title}
          </Text>
          <Text style={styles.videoMeta}>
            {v.channel}
            {v.minutes ? ` · ${Math.round(v.minutes)} min` : ""}
          </Text>
        </Pressable>
      ))}

      {guide.confidence < 0.6 && (
        <View style={styles.warning}>
          <Text style={styles.warningText}>
            Low confidence — videos may not match your exact vehicle. Double-check
            before starting.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function SectionHeader({ children }: { children: string }) {
  return <Text style={styles.sectionHeader}>{children}</Text>;
}

function ToolRow({
  tool,
  checked,
  onToggle,
}: {
  tool: Tool;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable onPress={onToggle} style={styles.toolRow}>
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked ? <Text style={styles.checkmark}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.toolName, checked && styles.toolNameChecked]}>
          {tool.name}
          {tool.drive ? ` (${tool.drive} drive)` : ""}
          {!tool.required ? " (optional)" : ""}
        </Text>
        {tool.why ? <Text style={styles.rowMeta}>{tool.why}</Text> : null}
      </View>
    </Pressable>
  );
}

function Badge({
  label,
  tone,
}: {
  label: string;
  tone: "good" | "warn" | "bad" | "neutral";
}) {
  const bg = {
    good: "#065f46",
    warn: "#854d0e",
    bad: "#7f1d1d",
    neutral: "#1e293b",
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

function difficultyTone(d: number): "good" | "warn" | "bad" {
  if (d <= 2) return "good";
  if (d <= 3) return "warn";
  return "bad";
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  title: { color: "#f8fafc", fontSize: 26, fontWeight: "700" },
  subtitle: { color: "#94a3b8", fontSize: 16, marginTop: 4 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  badgeText: { color: "#f8fafc", fontSize: 13, fontWeight: "600" },
  reason: { color: "#cbd5e1", marginTop: 12, fontSize: 14, lineHeight: 20 },
  sectionHeader: {
    color: "#94a3b8",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 28,
    marginBottom: 10,
  },
  toolRow: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 10,
    alignItems: "flex-start",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#3b82f6",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  checkboxChecked: { backgroundColor: "#3b82f6" },
  checkmark: { color: "white", fontWeight: "700" },
  toolName: { color: "#f8fafc", fontSize: 16 },
  toolNameChecked: { color: "#64748b", textDecorationLine: "line-through" },
  row: { paddingVertical: 8 },
  rowTitle: { color: "#f8fafc", fontSize: 16 },
  rowMeta: { color: "#94a3b8", fontSize: 13, marginTop: 2 },
  bullet: { color: "#cbd5e1", fontSize: 15, marginBottom: 6, lineHeight: 22 },
  videoCard: {
    backgroundColor: "#111c31",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  videoTitle: { color: "#f8fafc", fontSize: 15, fontWeight: "600" },
  videoMeta: { color: "#94a3b8", fontSize: 13, marginTop: 4 },
  warning: {
    backgroundColor: "#422006",
    borderRadius: 12,
    padding: 14,
    marginTop: 24,
  },
  warningText: { color: "#fde68a", fontSize: 14, lineHeight: 20 },
  loadingText: { color: "#cbd5e1", marginTop: 16, textAlign: "center" },
  errorTitle: { color: "#fca5a5", fontSize: 18, fontWeight: "600", marginBottom: 8 },
  errorBody: { color: "#94a3b8", textAlign: "center" },
});
