
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarClock,
  MessageCircle,
  Plus,
  Users,
} from "lucide-react";

import { useAppDispatch, useAppSelector } from "../../app/hooks";

import { getSchedulesThunk } from "../../features/schedules/scheduleSlice";
import { getRecipientsThunk } from "../../features/recipients/recipientSlice";
import { getSettingsThunk } from "../../features/settings/settingsSlice";

import "./DashboardPage.css";

function DashboardPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const currentUser = useAppSelector(
  (state) => state.auth.currentUser,
);

  // Get data from Redux.
  const schedules = useAppSelector(
    (state) => state.schedules.schedules,
  );

  const recipients = useAppSelector(
    (state) => state.recipients.recipients,
  );

  const settings = useAppSelector(
  (state) =>
    currentUser?.id
      ? state.settings.settingsByUserId[currentUser.id]
      : undefined,
);

  const scheduleLoading = useAppSelector(
    (state) => state.schedules.isLoading,
  );

  const recipientLoading = useAppSelector(
    (state) => state.recipients.isLoading,
  );

  const settingsLoading = useAppSelector(
    (state) => state.settings.isLoading,
  );

  // Fetch the latest backend data when Dashboard opens.
  useEffect(() => {
    dispatch(getSchedulesThunk());
    dispatch(getRecipientsThunk());
    
  if (currentUser?.id) {
    dispatch(getSettingsThunk(currentUser.id));
  }
  }, [dispatch, currentUser?.id]);

  // Only active schedules should appear here.
  const activeSchedules = schedules.filter(
    (schedule) => schedule.isActive,
  );

  // Recipients do not have an enabled/active field in the backend.
  const totalRecipients = recipients.length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Good Morning 👋</h1>
          <p>
            Manage your daily WhatsApp messages from one place.
          </p>
        </div>

        <button
          type="button"
          className="primary-button dashboard-create-button"
          onClick={() => navigate("/schedules/create")}
        >
          <Plus size={17} />
          Create Schedule
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <div className="dashboard-card-icon">
            <CalendarClock size={20} />
          </div>

          <span className="card-label">
            Active Schedules
          </span>

          <strong className="dashboard-card-value">
            {scheduleLoading ? "..." : activeSchedules.length}
          </strong>

          <span className="dashboard-card-description">
            {schedules.length} schedules created
          </span>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-icon">
            <Users size={20} />
          </div>

          <span className="card-label">
            Recipients
          </span>

          <strong className="dashboard-card-value">
            {recipientLoading ? "..." : totalRecipients}
          </strong>

          <span className="dashboard-card-description">
            People added to your account
          </span>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-icon">
            <MessageCircle size={20} />
          </div>

          <span className="card-label">
            Default Time Zone
          </span>

          <strong className="dashboard-card-value">
            {settingsLoading
              ? "..."
              : settings?.timeZone ?? "—"}
          </strong>

          <span className="dashboard-card-description">
            Used when creating new schedules
          </span>
        </div>
      </div>

      <div className="dashboard-sections">
        <section className="dashboard-section">
          <div className="dashboard-section-header">
            <div>
              <h2>Active Schedules</h2>
              <p>
                Your currently active Good Morning schedules.
              </p>
            </div>

            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate("/schedules")}
            >
              View All
            </button>
          </div>

          {scheduleLoading ? (
            <div className="dashboard-empty">
              <p>Loading schedules...</p>
            </div>
          ) : activeSchedules.length === 0 ? (
            <div className="dashboard-empty">
              <p>No active schedules yet.</p>

              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate("/schedules/create")}
              >
                Create your first schedule
              </button>
            </div>
          ) : (
            <div className="dashboard-schedule-list">
              {activeSchedules.slice(0, 3).map((schedule) => (
                <div
                  className="dashboard-schedule-item"
                  key={schedule.id}
                >
                  <div>
                    <strong>{schedule.message}</strong>

                    <span>
                      {schedule.windowStart} - {schedule.windowEnd}
                    </span>
                  </div>

                  <span className="schedule-status">
                    Active
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-header">
            <div>
              <h2>Recipients</h2>
              <p>
                People who can receive your scheduled messages.
              </p>
            </div>

            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate("/recipients")}
            >
              Manage
            </button>
          </div>

          {recipientLoading ? (
            <div className="dashboard-empty">
              <p>Loading recipients...</p>
            </div>
          ) : recipients.length === 0 ? (
            <div className="dashboard-empty">
              <p>No recipients yet.</p>

              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate("/recipients/create")}
              >
                Add recipient
              </button>
            </div>
          ) : (
            <div className="dashboard-recipient-list">
              {recipients.slice(0, 4).map((recipient) => (
                <div
                  className="dashboard-recipient-item"
                  key={recipient.id}
                >
                  <div className="recipient-avatar">
                    {recipient.name.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <strong>{recipient.name}</strong>
                    <span>
                      {recipient.countryCode}{recipient.phone}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default DashboardPage;
