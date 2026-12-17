import { useState, useEffect, useCallback, useMemo } from "react";

import { getAdiyamanWarnings } from "../services/meteoService.js";

export default function useAdiyamanWarnings() {
  const [data, setData] = useState(null);

  const [selectedDay, setSelectedDay] = useState(1);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState(null);

  const [request, setRequest] = useState({
    id: 0,
    live: false,
  });

  /* =====================================================
     DATA LOADING
     ===================================================== */

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadData() {
      setError(null);

      if (request.id === 0) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      try {
        const result = await getAdiyamanWarnings({
          live: request.live,
          signal: controller.signal,
        });

        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active && err.name !== "AbortError") {
          setError(
            err.message || "Adıyaman meteorolojik verileri yüklenemedi.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [request]);

  /* =====================================================
     DAY SELECTION
     ===================================================== */

  const changeDay = useCallback((day) => {
    if (day === 1 || day === 2) {
      setSelectedDay(day);
    }
  }, []);

  /* =====================================================
     REFRESH
     ===================================================== */

  const refresh = useCallback((live = false) => {
    setRefreshing(true);
    setError(null);

    setRequest((previous) => ({
      id: previous.id + 1,
      live: Boolean(live),
    }));
  }, []);

  /* =====================================================
     SELECTED DAY DATA
     ===================================================== */

  const dayData = useMemo(() => {
    if (!data) {
      return null;
    }

    return selectedDay === 1 ? data.today : data.tomorrow;
  }, [data, selectedDay]);

  const districts = useMemo(() => {
    return dayData?.districts ?? [];
  }, [dayData]);

  const alerts = useMemo(() => {
    return dayData?.alerts ?? [];
  }, [dayData]);

  const summary = useMemo(() => {
    return dayData?.summaryByLevel ?? null;
  }, [dayData]);

  return {
    data,
    dayData,

    selectedDay,
    changeDay,

    districts,
    alerts,
    summary,

    loading,
    refreshing,
    error,

    refresh,

    generatedAt: data?.generatedAt ?? null,
    snapshotDate: data?.date ?? null,
    province: data?.province ?? null,

    maxLevel: dayData?.maxLevel ?? null,
    activeAlertCount: dayData?.activeAlertCount ?? null,
    affectedDistrictCount: dayData?.affectedDistrictCount ?? null,
  };
}
