import { useEffect, useState, useCallback } from "react";

import { getHistory } from "../services/meteoService.js";

import { normalizeHistoryDates } from "../utils/historyAdapter.js";

export default function useWarningHistory() {
  const [dates, setDates] = useState([]);

  const [selectedDate, setSelectedDate] = useState("");

  const [snapshot, setSnapshot] = useState(null);

  const [loadingDates, setLoadingDates] = useState(true);

  const [loadingSnapshot, setLoadingSnapshot] = useState(false);

  const [datesError, setDatesError] = useState(null);

  const [snapshotError, setSnapshotError] = useState(null);

  const [retryKey, setRetryKey] = useState(0);

  const [snapshotRetryKey, setSnapshotRetryKey] = useState(0);

  /* =====================================================
     HISTORY DATE LIST
     ===================================================== */

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadDates() {
      setLoadingDates(true);
      setDatesError(null);

      try {
        const result = await getHistory({
          signal: controller.signal,
        });

        const normalized = normalizeHistoryDates(result);

        if (active) {
          setDates(normalized);

          setSelectedDate((previous) =>
            normalized.includes(previous) ? previous : (normalized[0] ?? ""),
          );
        }
      } catch (error) {
        if (active && error.name !== "AbortError") {
          setDatesError(error.message);
        }
      } finally {
        if (active) {
          setLoadingDates(false);
        }
      }
    }

    loadDates();

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryKey]);

  /* =====================================================
     SELECTED SNAPSHOT
     ===================================================== */

  useEffect(() => {
    if (!selectedDate) {
      setSnapshot(null);
      setLoadingSnapshot(false);
      setSnapshotError(null);
      return;
    }

    const controller = new AbortController();

    let active = true;

    async function loadSnapshot() {
      setLoadingSnapshot(true);
      setSnapshotError(null);
      setSnapshot(null);

      try {
        const result = await getHistory({
          date: selectedDate,
          signal: controller.signal,
        });

        if (active) {
          setSnapshot(result);
        }
      } catch (error) {
        if (active && error.name !== "AbortError") {
          setSnapshotError(error.message);
        }
      } finally {
        if (active) {
          setLoadingSnapshot(false);
        }
      }
    }

    loadSnapshot();

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedDate, snapshotRetryKey]);

  const selectDate = useCallback(
    (date) => {
      if (date !== selectedDate && dates.includes(date)) {
        setSnapshot(null);
        setSnapshotError(null);
        setLoadingSnapshot(true);
        setSelectedDate(date);
      }
    },
    [dates, selectedDate],
  );

  const refreshDates = useCallback(() => {
    setRetryKey((previous) => previous + 1);
  }, []);

  const refreshSnapshot = useCallback(() => {
    setSnapshotRetryKey((previous) => previous + 1);
  }, []);

  return {
    dates,
    selectedDate,
    selectDate,

    snapshot,

    loadingDates,
    loadingSnapshot,

    datesError,
    snapshotError,

    refreshDates,
    refreshSnapshot,
  };
}
