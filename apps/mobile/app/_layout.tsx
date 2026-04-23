import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0f172a" },
          headerTintColor: "#f8fafc",
          headerTitleStyle: { fontWeight: "600" },
          contentStyle: { backgroundColor: "#0b1220" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "My Garage" }} />
        <Stack.Screen name="vehicle" options={{ title: "Add Vehicle" }} />
        <Stack.Screen name="guide" options={{ title: "Repair Guide" }} />
      </Stack>
    </>
  );
}
