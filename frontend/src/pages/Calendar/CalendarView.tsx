import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  X,
  Clock3,
} from "lucide-react";

import type { Schedule } from "../../features/schedules/scheduleSlice";

import "./CalendarPage.css";

interface CalendarHoliday {
  date: string;
  name: string;
}

interface CalendarViewProps {
  schedules: Schedule[];
  excludedDates: string[];
  holidays?: CalendarHoliday[];
}

function CalendarView({
  schedules,
  excludedDates,
  holidays = [],
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthName = currentDate.toLocaleString("en-US", {
    month: "long",
  });

  const today = new Date();

  const formatDate = (day: number) => {
    const date = new Date(year, month, day);
    const monthValue = String(date.getMonth() + 1).padStart(2, "0");
    const dayValue = String(date.getDate()).padStart(2, "0");

    return `${date.getFullYear()}-${monthValue}-${dayValue}`;
  };

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Get active schedules that are not excluded on this date.
 const getScheduledItems = (date: string) =>
  schedules.filter((schedule) => {
    const isActive = schedule.isActive;
    const isNotExcluded = !schedule.excludedDates.includes(date);

    // A schedule should not appear before its creation date.
    const scheduleStartDate = schedule.createdAt.slice(0, 10);
    const isAfterCreation = date >= scheduleStartDate;

    return isActive && isNotExcluded && isAfterCreation;
  });

  // Get schedules that exclude this date.
  const getExcludedItems = (date: string) =>
    schedules.filter((schedule) =>
      schedule.excludedDates.includes(date),
    );

  const selectedSchedules = selectedDate
    ? getScheduledItems(selectedDate)
    : [];

  const selectedExcludedSchedules = selectedDate
    ? getExcludedItems(selectedDate)
    : [];

  const selectedHolidays = holidays.filter(
    (holiday) => holiday.date === selectedDate,
  );

  const closeModal = () => setSelectedDate(null);

  return (
    <div className="calendar-view">
      <div className="calendar-header">
        <button
          type="button"
          className="icon-button"
          onClick={goToPreviousMonth}
          aria-label="Previous month"
        >
          <ChevronLeft size={20} />
        </button>

        <div className="calendar-month">
          <CalendarDays size={20} />
          <strong>
            {monthName} {year}
          </strong>
        </div>

        <button
          type="button"
          className="icon-button"
          onClick={goToNextMonth}
          aria-label="Next month"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="calendar-weekdays">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
          (day) => (
            <div key={day}>{day}</div>
          ),
        )}
      </div>

      <div className="calendar-grid">
        {Array.from({ length: firstDay }).map((_, index) => (
          <div
            key={`empty-${index}`}
            className="calendar-day calendar-day-empty"
          />
        ))}

        {Array.from({ length: daysInMonth }).map((_, index) => {
          const day = index + 1;
          const dateValue = formatDate(day);

          const isToday =
            today.getFullYear() === year &&
            today.getMonth() === month &&
            today.getDate() === day;

          const isScheduled =
            getScheduledItems(dateValue).length > 0;

          const isExcluded =
            excludedDates.includes(dateValue);

          const isHoliday = holidays.some(
            (holiday) => holiday.date === dateValue,
          );

          const isSelected = selectedDate === dateValue;

          return (
            <button
              type="button"
              key={dateValue}
              className={`calendar-day calendar-day-button
                ${isToday ? "calendar-day-today" : ""}
                ${isScheduled ? "has-scheduled" : ""}
                ${isExcluded ? "has-excluded" : ""}
                ${isHoliday ? "has-holiday" : ""}
                ${isSelected ? "calendar-day-selected" : ""}`}
              onClick={() => setSelectedDate(dateValue)}
              aria-label={`View details for ${dateValue}`}
              aria-pressed={isSelected}
            >
              <span>{day}</span>

              <span className="calendar-day-indicators">
                {isScheduled && (
                  <span className="day-indicator scheduled-indicator" />
                )}

                {isExcluded && (
                  <span className="day-indicator excluded-indicator" />
                )}

                {isHoliday && (
                  <span className="day-indicator holiday-indicator" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Date details modal */}
      {selectedDate && (
        <div
          className="calendar-modal-overlay"
          onClick={closeModal}
        >
          <section
            className="calendar-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="calendar-modal-header">
              <div>
                <h2 id="calendar-modal-title">
                  {new Date(
                    `${selectedDate}T12:00:00`,
                  ).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </h2>

                <p>
                  {new Date(
                    `${selectedDate}T12:00:00`,
                  ).toLocaleDateString("en-IN", {
                    weekday: "long",
                  })}
                </p>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={closeModal}
                aria-label="Close calendar details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="calendar-modal-section">
              <h3>
                <span className="day-indicator scheduled-indicator" />
                Scheduled messages
              </h3>

              {selectedSchedules.length === 0 ? (
                <p className="calendar-modal-empty">
                  No scheduled messages for this date.
                </p>
              ) : (
                selectedSchedules.map((schedule) => (
                  <div
                    className="calendar-modal-item"
                    key={schedule.id}
                  >
                    <strong>
                      {schedule.message.length > 60
                        ? `${schedule.message.slice(0, 60)}...`
                        : schedule.message}
                    </strong>

                    <span>
                      <Clock3 size={15} />
                      {schedule.windowStart} – {schedule.windowEnd}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="calendar-modal-section">
              <h3>
                <span className="day-indicator excluded-indicator" />
                Excluded dates
              </h3>

              {selectedExcludedSchedules.length === 0 ? (
                <p className="calendar-modal-empty">
                  No schedules exclude this date.
                </p>
              ) : (
                selectedExcludedSchedules.map((schedule) => (
                  <div
                    className="calendar-modal-item"
                    key={schedule.id}
                  >
                    <strong>
                      {schedule.message.length > 60
                        ? `${schedule.message.slice(0, 60)}...`
                        : schedule.message}
                    </strong>

                    <p>This schedule skips this date.</p>
                  </div>
                ))
              )}
            </div>

            <div className="calendar-modal-section">
              <h3>
                <span className="day-indicator holiday-indicator" />
                Holidays
              </h3>

              {selectedHolidays.length === 0 ? (
                <p className="calendar-modal-empty">
                  {holidays.length === 0
                    ? "Holiday data has not been connected yet."
                    : "No holidays found for this date."}
                </p>
              ) : (
                selectedHolidays.map((holiday) => (
                  <p key={holiday.name}>{holiday.name}</p>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default CalendarView;