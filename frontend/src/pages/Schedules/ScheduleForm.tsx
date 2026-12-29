import { useEffect, useState } from "react";
import { useNavigate,useParams } from "react-router-dom";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { getRecipientsThunk } from "../../features/recipients/recipientSlice";
import { addScheduleThunk,getSchedulesThunk,updateScheduleThunk } from "../../features/schedules/scheduleSlice";
import { getSettingsThunk } from "../../features/settings/settingsSlice";

import "./ScheduleForm.css";

function ScheduleForm() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { scheduleId } = useParams();
const isEditMode = Boolean(scheduleId);

const existingSchedule = useAppSelector((state) =>
  state.schedules.schedules.find(
    (schedule) => schedule.id === scheduleId,
  ),
);

  const recipients = useAppSelector(
    (state) => state.recipients.recipients,
  );

  const recipientLoading = useAppSelector(
    (state) => state.recipients.isLoading,
  );

  const isLoading = useAppSelector(
    (state) => state.schedules.isLoading,
  );

const currentUser = useAppSelector(
  (state) => state.auth.currentUser,
);

const settings = useAppSelector((state) =>
  currentUser
    ? state.settings.settingsByUserId[currentUser.id]
    : undefined,
);

const settingsLoading = useAppSelector(
  (state) => state.settings.isLoading,
);
const settingsError = useAppSelector(
  (state) => state.settings.error,
);
  const [recipientIds, setRecipientIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const [startTime, setStartTime] = useState("05:00");
  const [endTime, setEndTime] = useState("05:30");

  const [excludedDates, setExcludedDates] = useState<string[]>([]);
  const [dateInput, setDateInput] = useState("");

  const [error, setError] = useState("");

  // Show an error if user settings could not be loaded.
useEffect(() => {
  if (!isEditMode && settingsError) {
    setError(settingsError);
  }
}, [isEditMode, settingsError]);

  // Load user settings to get the default timezone.
useEffect(() => {
  if (!isEditMode && currentUser && !settings) {
    dispatch(getSettingsThunk(currentUser.id));
  }
}, [dispatch, isEditMode, currentUser?.id, settings]);

  // Fetch recipients when the form opens.
  useEffect(() => {
    dispatch(getRecipientsThunk());
  }, [dispatch]);

  // Fetch schedules when editing.
useEffect(() => {
  if (isEditMode && !existingSchedule) {
    dispatch(getSchedulesThunk());
  }
}, [dispatch, isEditMode, existingSchedule]);

// Fill the form with existing schedule details.
useEffect(() => {
  if (existingSchedule) {
    setMessage(existingSchedule.message);
    setStartTime(existingSchedule.windowStart);
    setEndTime(existingSchedule.windowEnd);

    setRecipientIds(
      existingSchedule.recipients.map((recipient) => recipient.id),
    );

    setExcludedDates(existingSchedule.excludedDates);
  }
}, [existingSchedule]);

  const addExcludedDate = () => {
    if (!dateInput || excludedDates.includes(dateInput)) {
      return;
    }

    setExcludedDates((currentDates) => [...currentDates, dateInput]);
    setDateInput("");
  };

  const removeExcludedDate = (date: string) => {
    setExcludedDates((currentDates) =>
      currentDates.filter((item) => item !== date),
    );
  };

 const handleSubmit = async (
  event: React.FormEvent<HTMLFormElement>,
) => {
  event.preventDefault();
  setError("");

  if (recipientIds.length === 0) {
    setError("Please select at least one recipient.");
    return;
  }

  if (endTime <= startTime) {
    setError("End time must be later than start time.");
    return;
  }

  try {
    if (isEditMode && scheduleId) {
      await dispatch(
        updateScheduleThunk({
          scheduleId,
          data: {
            message,
            windowStart: startTime,
            windowEnd: endTime,
            recipientIds,
            excludedDates,
          },
        }),
      ).unwrap();
    } else {
      await dispatch(
        addScheduleThunk({
          message,
          windowStart: startTime,
          windowEnd: endTime,
          timeZone: settings?.timeZone ?? "Asia/Kolkata",
          recipientIds,
          excludedDates,
          isActive: true,
        }),
      ).unwrap();
    }

    navigate("/schedules");
  } catch (error) {
    setError(
      typeof error === "string"
        ? error
        : "Unable to save schedule. Please try again.",
    );
  }
};

  return (
    <form className="schedule-form" onSubmit={handleSubmit}>
      <div className="form-section">
        <h2>Schedule Details</h2>

        <div className="form-group">
          <label htmlFor="message">Message</label>

          <textarea
            id="message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Good morning! Have a wonderful day."
            rows={5}
            required
            maxLength={4096}
          />

          <span className="form-help">
            This message will be sent to your selected WhatsApp recipients.
          </span>
        </div>
      </div>

      <div className="form-section">
        <h2>Send Time</h2>

        <p className="section-description">
          The system will select a random time between these two times.
        </p>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="start-time">Start time</label>

            <input
              id="start-time"
              type="time"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="end-time">End time</label>

            <input
              id="end-time"
              type="time"
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
              required
            />
          </div>
        </div>
      </div>

      <div className="form-section">
        <h2>Recipients</h2>

        <p className="section-description">
          Select the WhatsApp numbers that should receive this message.
        </p>

        {recipientLoading ? (
          <p>Loading recipients...</p>
        ) : recipients.length === 0 ? (
          <div className="recipient-selection-empty">
            <p>No recipients available.</p>

            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate("/recipients/create")}
            >
              Add Recipient
            </button>
          </div>
        ) : (
          <div className="recipient-selection-list">
            {recipients.map((recipient) => (
              <label
                className="recipient-selection-item"
                key={recipient.id}
              >
                <input
                  type="checkbox"
                  checked={recipientIds.includes(recipient.id)}
                  onChange={() => {
                    setRecipientIds((current) =>
                      current.includes(recipient.id)
                        ? current.filter((id) => id !== recipient.id)
                        : [...current, recipient.id],
                    );
                  }}
                />

                <span>
                  <strong>{recipient.name}</strong>
                  <small>
                    {recipient.countryCode}
                    {recipient.phone}
                  </small>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="form-section">
        <h2>Excluded Dates</h2>

        <p className="section-description">
          Add specific dates when you don't want to send the message.
        </p>

        <div className="date-input-row">
          <input
            type="date"
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
          />

          <button
            type="button"
            className="secondary-button"
            onClick={addExcludedDate}
          >
            Add Date
          </button>
        </div>

        {excludedDates.length > 0 && (
          <div className="date-list">
            {excludedDates.map((date) => (
              <div className="date-item" key={date}>
                <span>{date}</span>

                <button
                  type="button"
                  className="remove-date-button"
                  onClick={() => removeExcludedDate(date)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => navigate("/schedules")}
        >
          Cancel
        </button>

        <button
  type="submit"
  className="primary-button"
 disabled={
  isLoading ||
  recipientLoading ||
  (!isEditMode && (settingsLoading || !settings))
}
>
  {isLoading
    ? "Saving..."
    : isEditMode
      ? "Update Schedule"
      : "Create Schedule"}
</button>
      </div>
    </form>
  );
}

export default ScheduleForm;