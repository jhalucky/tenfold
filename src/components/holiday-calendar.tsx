import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

export function HolidayCalendar({
  year,
  month,
  holidays,
  locale,
}: {
  year: number;
  month: number;
  holidays: Array<{ date: string; name: string }>;
  locale: string;
}) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mondayIndex = (first.getUTCDay() + 6) % 7;
  const byDate = new Map(holidays.map((holiday) => [holiday.date, holiday.name]));
  const cells: Array<{ day: number | null; date?: string; name?: string }> = [
    ...Array.from({ length: mondayIndex }, () => ({ day: null })),
    ...Array.from({ length: daysInMonth }, (_, index) => {
      const day = index + 1;
      const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      return { day, date, name: byDate.get(date) };
    }),
  ];
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));

  return (
    <div className="rounded-xl border border-border p-4">
      <p className="mb-3 font-medium">{monthLabel}</p>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1 font-medium">
            {day}
          </div>
        ))}
        {cells.map((cell, index) => (
          <div
            key={`${cell.date ?? "empty"}-${index}`}
            title={cell.name}
            className={cn(
              "flex min-h-10 flex-col items-center justify-center rounded-md border border-transparent text-sm",
              cell.day ? "text-foreground" : "",
              cell.name ? "border-foreground bg-foreground text-background" : "",
            )}
          >
            {cell.day ?? ""}
          </div>
        ))}
      </div>
    </div>
  );
}
