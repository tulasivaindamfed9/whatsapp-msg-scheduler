
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Edit, Trash2 } from "lucide-react";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  getRecipientsThunk,
  deleteRecipientThunk,
} from "../../features/recipients/recipientSlice";

import "./RecipientsPage.css";
import BackButton from "../../components/BackButton";

function RecipientsPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const currentUser = useAppSelector(
    (state) => state.auth.currentUser,
  );

  const { recipients, isLoading, error } = useAppSelector(
    (state) => state.recipients,
  );

  // Fetch recipients when the page loads.
  useEffect(() => {
    if (currentUser) {
      dispatch(getRecipientsThunk());
    }
  }, [dispatch, currentUser?.id]);

  // Delete a recipient from the backend.
  const handleDelete = (recipientId: string) => {
    dispatch(deleteRecipientThunk(recipientId));
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <BackButton
  fallbackPath="/dashboard"
/>
          <h1>Recipients</h1>
          <p>Manage the WhatsApp numbers that receive your messages.</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => navigate("/recipients/create")}
        >
          Add Recipient
        </button>
      </div>

      {isLoading ? (
        <p>Loading recipients...</p>
      ) : error ? (
        <p className="form-error" style={{ color: "red" }}>
          {error}
        </p>
      ) : recipients.length === 0 ? (
        <div className="empty-state">
          <h2>No recipients yet</h2>
          <p>Add a WhatsApp number to use it in your schedules.</p>
        </div>
      ) : (
        <div className="recipients-list">
          {recipients.map((recipient) => (
            <div className="recipient-card" key={recipient.id}>
              <div className="recipient-info">
                <span className="recipient-name">
                  {recipient.name}
                </span>

                <span className="recipient-number">
                  {recipient.countryCode}{recipient.phone}
                </span>
              </div>

              <div className="recipient-actions">
                {/* edit */}
                <button
  type="button"
  className="secondary-button"
  onClick={() =>
    navigate(`/recipients/${recipient.id}/edit`)
  }
>
  <Edit size={20} />
</button>
{/* delete   */}
                <button
                  type="button"
                  className="danger-button"
                  onClick={() => handleDelete(recipient.id)}
                  aria-label={`Delete ${recipient.name}`}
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

export default RecipientsPage;
