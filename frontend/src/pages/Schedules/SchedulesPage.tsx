import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Edit, Power, Trash2 } from "lucide-react";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  getSchedulesThunk,
  updateScheduleThunk,
  deleteScheduleThunk,
} from "../../features/schedules/scheduleSlice";

import "./SchedulesPage.css";
import BackButton from "../../components/BackButton";

function SchedulesPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const schedules = useAppSelector(
    (state) => state.schedules.schedules,
  );

  const isLoading = useAppSelector(
    (state) => state.schedules.isLoading,
  );

  const error = useAppSelector(
    (state) => state.schedules.error,
  );

  // Fetch schedules when this page opens.
  useEffect(() => {
    dispatch(getSchedulesThunk());
  }, [dispatch]);

  // Enable or disable a schedule.
  const handleToggleSchedule = (scheduleId: string, isActive: boolean) => {
    dispatch(
      updateScheduleThunk({
        scheduleId,
        data: {
          isActive: !isActive,
        },
      }),
    );
  };

  // Delete a schedule.
  const handleDeleteSchedule = (scheduleId: string) => {
    const shouldDelete = window.confirm(
      "Are you sure you want to delete this schedule?",
    );

    if (shouldDelete) {
      dispatch(deleteScheduleThunk(scheduleId));
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <BackButton
  fallbackPath="/dashboard"
/>
          <h1>Schedules</h1>
          <p>Create and manage your scheduled messages.</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => navigate("/schedules/create")}
        >
          Create Schedule
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      {isLoading && schedules.length === 0 ? (
        <p>Loading schedules...</p>
      ) : schedules.length === 0 ? (
        <div className="empty-state">
          <h2>No schedules yet</h2>
          <p>Create your first Good Morning message schedule.</p>
        </div>
      ) : (
        <div className="schedules-list">
          {schedules.map((schedule) => (
            <div className="schedule-card" key={schedule.id}>
              <div className="schedule-card-content">
                <div className="schedule-card-title-row">
                  <h2>
                    {schedule.message.length > 45
                      ? `${schedule.message.slice(0, 45)}...`
                      : schedule.message}
                  </h2>

                  <span
                    className={
                      schedule.isActive
                        ? "schedule-status"
                        : "schedule-status schedule-status-disabled"
                    }
                  >
                    {schedule.isActive ? "Active" : "Disabled"}
                  </span>
                </div>

                <p className="schedule-message">
                  {schedule.message}
                </p>

                <div className="schedule-details">
                  <span>
                    <strong>Time:</strong>{" "}
                    {schedule.windowStart} - {schedule.windowEnd}
                  </span>

                  <span>
                    <strong>Timezone:</strong>{" "}
                    {schedule.timeZone}
                  </span>

                  <span>
                    <strong>Recipients:</strong>{" "}
                    {schedule.recipients.length > 0
                      ? schedule.recipients
                          .map((recipient) => recipient.name)
                          .join(", ")
                      : "No recipients"}
                  </span>

                  <span>
                    <strong>Excluded dates:</strong>{" "}
                    {schedule.excludedDates.length > 0
                      ? schedule.excludedDates.join(", ")
                      : "None"}
                  </span>
                </div>
              </div>

              <div className="schedule-card-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    handleToggleSchedule(schedule.id, schedule.isActive)
                  }
                  disabled={isLoading}
                >
                  <Power size={16} />
                  {schedule.isActive ? "Disable" : "Enable"}
                </button>

                <button
  type="button"
  className="secondary-button"
  onClick={() => navigate(`/schedules/${schedule.id}/edit`)}
>
  <Edit size={16} />
</button>

                <button
                  type="button"
                  className="danger-button"
                  onClick={() => handleDeleteSchedule(schedule.id)}
                  disabled={isLoading}
                  aria-label="Delete schedule"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SchedulesPage;