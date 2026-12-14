const LOCALE = "tr-TR";
const TIME_ZONE = "Europe/Istanbul";

function parseDate(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value) {
  const date = parseDate(value);

  if (!date) {
    return "Bilinmiyor";
  }

  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function formatDate(value) {
  const date = parseDate(value);

  if (!date) {
    return "Bilinmiyor";
  }

  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatTime(value) {
  const date = parseDate(value);

  if (!date) {
    return "—";
  }

  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function formatDateRange(begin, end) {
  return `${formatDateTime(begin)} – ${formatDateTime(end)}`;
}

export function formatNumber(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return new Intl.NumberFormat(LOCALE).format(Number(value));
}

export function getRelativeTime(value) {
  const date = parseDate(value);

  if (!date) {
    return "Bilinmiyor";
  }

  const difference = Date.now() - date.getTime();

  if (difference < 0) {
    return "Güncelleme zamanı doğrulanamadı";
  }

  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) {
    return "Az önce";
  }

  if (minutes < 60) {
    return `${minutes} dakika önce`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} saat önce`;
  }

  const days = Math.floor(hours / 24);

  return `${days} gün önce`;
}

export function getIstanbulDate(value = new Date()) {
  const date = parseDate(value);

  if (!date) {
    return null;
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const getPart = (type) => parts.find((part) => part.type === type)?.value;

  return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
}

export function normalizeSearch(value = "") {
  return String(value)
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}
