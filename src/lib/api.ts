export type DrugLabel = {
  brandName: string;
  genericName: string;
  manufacturer: string;
  route: string;
};

export type LocalWeather = {
  temperature: number;
  apparentTemperature: number;
  condition: string;
  observedAt: string;
};

type OpenFdaResponse = {
  results?: Array<{
    openfda?: {
      brand_name?: string[];
      generic_name?: string[];
      manufacturer_name?: string[];
      route?: string[];
    };
  }>;
};

type OpenMeteoResponse = {
  current?: {
    temperature_2m: number;
    apparent_temperature: number;
    weather_code: number;
    time: string;
  };
};

const weatherDescriptions: Record<number, string> = {
  0: "Clear sky",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Rime fog",
  51: "Light drizzle",
  61: "Light rain",
  71: "Light snow",
  80: "Rain showers",
  95: "Thunderstorm",
};

export async function searchDrugLabel(searchTerm: string): Promise<DrugLabel | null> {
  const query = encodeURIComponent(`openfda.brand_name:"${searchTerm}"`);
  const response = await fetch(
    `https://api.fda.gov/drug/label.json?search=${query}&limit=1`,
  );
  if (!response.ok) {
    throw new Error(response.status === 404 ? "No FDA label found for that name." : "FDA lookup is temporarily unavailable.");
  }

  const payload = (await response.json()) as OpenFdaResponse;
  const fda = payload.results?.[0]?.openfda;
  if (!fda) return null;

  return {
    brandName: fda.brand_name?.[0] ?? searchTerm,
    genericName: fda.generic_name?.[0] ?? "Not listed",
    manufacturer: fda.manufacturer_name?.[0] ?? "Not listed",
    route: fda.route?.[0] ?? "Not listed",
  };
}

export async function fetchBaselWeather(): Promise<LocalWeather> {
  const params = new URLSearchParams({
    latitude: "47.5596",
    longitude: "7.5886",
    current: "temperature_2m,apparent_temperature,weather_code",
    timezone: "Europe/Zurich",
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error("Weather service is temporarily unavailable.");

  const payload = (await response.json()) as OpenMeteoResponse;
  const current = payload.current;
  if (!current) throw new Error("The weather service returned no current observation.");

  return {
    temperature: current.temperature_2m,
    apparentTemperature: current.apparent_temperature,
    condition: weatherDescriptions[current.weather_code] ?? "Variable conditions",
    observedAt: current.time,
  };
}
