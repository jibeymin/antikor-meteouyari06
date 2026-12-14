import {
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  ShieldAlert,
  HelpCircle,
} from "lucide-react";

export const WARNING_LEVELS = Object.freeze({
  green: {
    key: "green",
    code: 0,
    label: "Tehlike Yok",
    shortLabel: "Yeşil",
    color: "#1DCE7D",
    description: "Meteorolojik uyarı yapılmamıştır.",
    icon: ShieldCheck,
  },

  yellow: {
    key: "yellow",
    code: 1,
    label: "Az Tehlikeli",
    shortLabel: "Sarı",
    color: "#F7F739",
    description: "Hava durumu potansiyel tehlikelidir.",
    icon: AlertCircle,
  },

  orange: {
    key: "orange",
    code: 2,
    label: "Tehlikeli",
    shortLabel: "Turuncu",
    color: "#FFC757",
    description: "Meteorolojik koşullar tehlikelidir.",
    icon: AlertTriangle,
  },

  red: {
    key: "red",
    code: 3,
    label: "Çok Tehlikeli",
    shortLabel: "Kırmızı",
    color: "#F94B65",
    description: "Çok kuvvetli meteorolojik hadise beklenmektedir.",
    icon: ShieldAlert,
  },
});

export const UNKNOWN_LEVEL = {
  key: "unknown",
  code: null,
  label: "Durum Bilinmiyor",
  shortLabel: "Bilinmiyor",
  color: "#98A5C2",
  description: "Meteorolojik uyarı seviyesi doğrulanamadı.",
  icon: HelpCircle,
};

export const LEVEL_ORDER = ["green", "yellow", "orange", "red"];

export function getWarningLevel(level) {
  return Object.hasOwn(WARNING_LEVELS, level)
    ? WARNING_LEVELS[level]
    : UNKNOWN_LEVEL;
}

export function getWarningLevelByCode(code) {
  if (code === null || code === undefined || code === "") {
    return UNKNOWN_LEVEL;
  }

  return (
    Object.values(WARNING_LEVELS).find(
      (level) => level.code === Number(code),
    ) ?? UNKNOWN_LEVEL
  );
}
