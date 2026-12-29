import { useEffect, useMemo } from "react";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { getSchedulesThunk } from "../../features/schedules/scheduleSlice";

import CalendarView from "./CalendarView";

import "./CalendarPage.css";
import BackButton from "../../components/BackButton";

function CalendarPage() {
  const dispatch = useAppDispatch();

  // Get schedules and loading information from Redux.
  const schedules = useAppSelector(
    (state) => state.schedules.schedules,
  );

  const isLoading = useAppSelector(
    (state) => state.schedules.isLoading,
  );

  const error = useAppSelector(
    (state) => state.schedules.error,
  );

  // Fetch the logged-in user's schedules when Calendar opens.
  useEffect(() => {
    dispatch(getSchedulesThunk());
  }, [dispatch]);

  // Collect excluded dates from all schedules.
  const excludedDates = useMemo(
    () => schedules.flatMap((schedule) => schedule.excludedDates),
    [schedules],
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <BackButton
  fallbackPath="/dashboard"
/>
          <h1>Calendar</h1>
          <p>
            View your scheduled dates and excluded dates.
          </p>
        </div>
      </div>

      {isLoading ? (
        <p>Loading calendar...</p>
      ) : error ? (
        <p className="form-error">{error}</p>
      ) : (
        <div className="calendar-container">
          <div className="calendar-card">
            <CalendarView
              schedules={schedules}
              excludedDates={excludedDates}
            />
          </div>

          <div className="calendar-card">
            <h2>Calendar information</h2>

            <div className="calendar-legend">
              <div className="legend-item">
                <span className="legend-dot legend-today" />
                <span>Today</span>
              </div>

              <div className="legend-item">
                <span className="legend-dot legend-excluded" />
                <span>Excluded date</span>
              </div>

              <div className="legend-item">
                <span className="legend-dot legend-scheduled" />
                <span>Scheduled message</span>
              </div>

              <div className="legend-item">
                <span className="legend-dot legend-holiday" />
                <span>Holiday</span>
              </div>
            </div>

            <p className="calendar-note">
              Enabled schedules are shown on dates that are not
              excluded. Holiday highlighting will be connected
              when holiday data is implemented.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default CalendarPage;