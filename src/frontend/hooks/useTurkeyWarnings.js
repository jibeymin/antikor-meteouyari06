import { useState, useEffect, useCallback } from "react";

import { getTurkeyWarnings } from "../services/meteoService.js";

export default function useTurkeyWarnings() {
  const [data, setData] = useState(null);

  const [selectedDay, setSelectedDay] = useState(1);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState(null);

  const [request, setRequest] = useState({
    id: 0,
    live: false,
  });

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
        const result = await getTurkeyWarnings({
          live: request.live,
          signal: controller.signal,
        });

        if (!result || typeof result !== "object") {
          throw new Error("Türkiye meteorolojik veri yapısı geçersiz.");
        }

        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active && err.name !== "AbortError") {
          setError(
            err.message || "Türkiye meteorolojik uyarıları yüklenemedi.",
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

  const changeDay = useCallback((day) => {
    if (day === 1 || day === 2) {
      setSelectedDay(day);
    }
  }, []);

  const refresh = useCallback((live = false) => {
    setRefreshing(true);
    setError(null);

    setRequest((previous) => ({
      id: previous.id + 1,
      live: Boolean(live),
    }));
  }, []);

  return {
    data,

    selectedDay,
    changeDay,

    loading,
    refreshing,
    error,

    refresh,
  };
}
