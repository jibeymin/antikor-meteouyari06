/**
 * MGM MeteoUyarı sabitleri, renk seviyeleri ve hadise sözlüğü.
 */

export const MGM_ENDPOINTS = {
  today: 'https://servis.mgm.gov.tr/web/meteoalarm/today',
  tomorrow: 'https://servis.mgm.gov.tr/web/meteoalarm/tomorrow',
  towns: 'https://servis.mgm.gov.tr/web/meteoalarm/towns',
  ankaraSvg: 'https://www.mgm.gov.tr/meteouyari/Scripts/Map/SVG/90601.txt',
  adiyamanSvg: 'https://www.mgm.gov.tr/meteouyari/Scripts/Map/SVG/90201.txt'
};

export const MGM_HEADERS = {
  Origin: 'https://www.mgm.gov.tr',
  Referer: 'https://www.mgm.gov.tr/',
  'User-Agent': 'Antikor-Meteouyari-06-Bot/1.0'
};

export const ANKARA_PROVINCE_CODE = 6;
export const ANKARA_MERKEZ_ID = 90601;

export const ADIYAMAN_PROVINCE_CODE = 2;
export const ADIYAMAN_MERKEZ_ID = 90201;

export const TRACKED_PROVINCES = {
  ankara: {
    key: 'ankara',
    ilPlaka: ANKARA_PROVINCE_CODE,
    il: 'Ankara',
    merkezId: ANKARA_MERKEZ_ID,
    sourceUrl: 'https://www.mgm.gov.tr/meteouyari/Il.aspx?id=90601&Gun=1',
    svgPath: '90601.svg'
  },
  adiyaman: {
    key: 'adiyaman',
    ilPlaka: ADIYAMAN_PROVINCE_CODE,
    il: 'Adıyaman',
    merkezId: ADIYAMAN_MERKEZ_ID,
    sourceUrl: 'https://www.mgm.gov.tr/meteouyari/Il.aspx?id=90201&Gun=1',
    svgPath: '90201.svg'
  }
};

export const ALERT_LEVELS = {
  green: {
    level: 'green',
    code: 0,
    label: 'Tehlike Yok',
    colorHex: '#1DCE7D'
  },
  yellow: {
    level: 'yellow',
    code: 1,
    label: 'Az Tehlikeli',
    colorHex: '#F7F739'
  },
  orange: {
    level: 'orange',
    code: 2,
    label: 'Tehlikeli',
    colorHex: '#FFC757'
  },
  red: {
    level: 'red',
    code: 3,
    label: 'Çok Tehlikeli',
    colorHex: '#F94B65'
  }
};

export const SEVERITY_KEYS = ['yellow', 'orange', 'red'];

export const WEATHER_TYPES = {
  cold: { code: 'cold', label: 'Soğuk' },
  hot: { code: 'hot', label: 'Sıcak' },
  fog: { code: 'fog', label: 'Sis' },
  agricultural: { code: 'agricultural', label: 'Zirai Don' },
  ice: { code: 'ice', label: 'Buzlanma ve Don' },
  dust: { code: 'dust', label: 'Toz Taşınımı' },
  snowmelt: { code: 'snowmelt', label: 'Kar Erimesi' },
  avalanche: { code: 'avalanche', label: 'Çığ' },
  snow: { code: 'snow', label: 'Kar' },
  thunderstorm: { code: 'thunderstorm', label: 'Gökgürültülü Sağanak Yağış' },
  wind: { code: 'wind', label: 'Rüzgar' },
  rain: { code: 'rain', label: 'Yağmur' }
};

export function resolveWeather(code) {
  return WEATHER_TYPES[code] ?? { code, label: code };
}
