import AsyncStorage from "@react-native-async-storage/async-storage";
import { VehicleSchema, type Vehicle } from "@mechanic/shared";
import { z } from "zod";

const KEY = "garage.v1";
const GarageSchema = z.array(VehicleSchema);

export async function loadGarage(): Promise<Vehicle[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  const parsed = GarageSchema.safeParse(JSON.parse(raw));
  return parsed.success ? parsed.data : [];
}

export async function saveVehicle(v: Vehicle): Promise<Vehicle[]> {
  const current = await loadGarage();
  const exists = current.some(
    (x) => x.year === v.year && x.make === v.make && x.model === v.model,
  );
  const next = exists ? current : [v, ...current];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function removeVehicle(v: Vehicle): Promise<Vehicle[]> {
  const current = await loadGarage();
  const next = current.filter(
    (x) => !(x.year === v.year && x.make === v.make && x.model === v.model),
  );
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
