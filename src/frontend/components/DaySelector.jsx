import { CalendarDays, CalendarRange } from "lucide-react";

export default function DaySelector({ selectedDay, onChange }) {
  const days = [
    {
      value: 1,
      label: "Bugün",
      icon: CalendarDays,
    },
    {
      value: 2,
      label: "Yarın",
      icon: CalendarRange,
    },
  ];

  return (
    <div className="day-selector" role="group" aria-label="Uyarı günü seçimi">
      {days.map((day) => {
        const Icon = day.icon;
        const isActive = selectedDay === day.value;

        return (
          <button
            key={day.value}
            type="button"
            className={`day-selector-button ${isActive ? "is-active" : ""}`}
            onClick={() => onChange(day.value)}
            aria-pressed={isActive}
          >
            <Icon size={17} strokeWidth={1.8} />

            <span>{day.label}</span>
          </button>
        );
      })}
    </div>
  );
}
