import {
  Thermometer,
  Sun,
  CloudFog,
  Leaf,
  Snowflake,
  Wind,
  Droplets,
  Mountain,
  CloudSnow,
  CloudLightning,
  CloudRain,
  Cloud,
} from "lucide-react";

export const WEATHER_EVENTS = Object.freeze({
  cold: {
    label: "Soğuk",
    icon: Thermometer,
  },

  hot: {
    label: "Sıcak",
    icon: Sun,
  },

  fog: {
    label: "Sis",
    icon: CloudFog,
  },

  agricultural: {
    label: "Zirai Don",
    icon: Leaf,
  },

  ice: {
    label: "Buzlanma ve Don",
    icon: Snowflake,
  },

  dust: {
    label: "Toz Taşınımı",
    icon: Wind,
  },

  snowmelt: {
    label: "Kar Erimesi",
    icon: Droplets,
  },

  avalanche: {
    label: "Çığ",
    icon: Mountain,
  },

  snow: {
    label: "Kar",
    icon: CloudSnow,
  },

  thunderstorm: {
    label: "Gökgürültülü Sağanak Yağış",
    icon: CloudLightning,
  },

  wind: {
    label: "Rüzgar",
    icon: Wind,
  },

  rain: {
    label: "Yağmur",
    icon: CloudRain,
  },
});

export function getWeatherEvent(code) {
  const key = String(code ?? "")
    .trim()
    .toLowerCase();

  return Object.hasOwn(WEATHER_EVENTS, key)
    ? WEATHER_EVENTS[key]
    : {
        label: "Diğer Meteorolojik Hadise",
        icon: Cloud,
      };
}
