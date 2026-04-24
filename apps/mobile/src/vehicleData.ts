export const MAKES = [
  "Acura", "Alfa Romeo", "Audi", "BMW", "Buick", "Cadillac", "Chevrolet",
  "Chrysler", "Dodge", "Ferrari", "Fiat", "Ford", "Genesis", "GMC", "Honda",
  "Hyundai", "Infiniti", "Jaguar", "Jeep", "Kia", "Land Rover", "Lexus",
  "Lincoln", "Maserati", "Mazda", "Mercedes-Benz", "MINI", "Mitsubishi",
  "Nissan", "Oldsmobile", "Pontiac", "Porsche", "Ram", "Saab", "Saturn",
  "Scion", "Subaru", "Tesla", "Toyota", "Volkswagen", "Volvo",
];

const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from(
  { length: CURRENT_YEAR - 1979 },
  (_, i) => String(CURRENT_YEAR + 1 - i),
);

type NHTSAResponse = { Results: { Model_Name: string }[] };

const modelCache = new Map<string, string[]>();

export async function fetchModels(make: string, year: number): Promise<string[]> {
  const key = `${make}:${year}`;
  if (modelCache.has(key)) return modelCache.get(key)!;

  try {
    const byYear = await fetch(
      `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${year}?format=json`,
    );
    if (byYear.ok) {
      const data = (await byYear.json()) as NHTSAResponse;
      if (data.Results.length > 0) {
        const models = [...new Set(data.Results.map((r) => r.Model_Name))].sort();
        modelCache.set(key, models);
        return models;
      }
    }
  } catch {}

  // Fallback: fetch all models for this make regardless of year
  try {
    const byMake = await fetch(
      `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMake/${encodeURIComponent(make)}?format=json`,
    );
    if (byMake.ok) {
      const data = (await byMake.json()) as NHTSAResponse;
      const models = [...new Set(data.Results.map((r) => r.Model_Name))].sort();
      modelCache.set(key, models);
      return models;
    }
  } catch {}

  return [];
}
