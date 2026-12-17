export const DEFAULT_DASHBOARD_PROVINCE = "ankara";

export const DASHBOARD_PROVINCES = Object.freeze({
  ankara: Object.freeze({
    slug: "ankara",
    name: "Ankara",
    plate: "06",
    ilPlaka: 6,
    merkezId: 90601,
    districtCount: 25,

    sourceUrl: "https://www.mgm.gov.tr/meteouyari/Il.aspx?id=90601",

    dataPath: "/data/ankara.json",
    mapPath: "/data/maps/90601.svg",
    apiPath: "/api/ankara",
  }),

  adiyaman: Object.freeze({
    slug: "adiyaman",
    name: "Adıyaman",
    plate: "02",
    ilPlaka: 2,
    merkezId: 90201,
    districtCount: 9,

    sourceUrl: "https://www.mgm.gov.tr/meteouyari/Il.aspx?id=90201",

    dataPath: "/data/adiyaman.json",
    mapPath: "/data/maps/90201.svg",
    apiPath: "/api/adiyaman",
  }),
});

export function getDashboardProvince(slug) {
  return (
    DASHBOARD_PROVINCES[slug] ?? DASHBOARD_PROVINCES[DEFAULT_DASHBOARD_PROVINCE]
  );
}
