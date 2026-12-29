import { useEffect } from "react";
import { CheckCircle2, Clock3, XCircle, ChevronLeft,ChevronRight } from "lucide-react";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { getHistoryThunk } from "../../features/history/historySlice";

import "./HistoryPage.css";
import BackButton from "../../components/BackButton";

function HistoryPage() {
  const dispatch = useAppDispatch();

  const {
    items,
    pagination,
    isLoading,
    error,
  } = useAppSelector((state) => state.history);

  // Fetch history whenever the current page changes.
useEffect(() => {
  dispatch(
    getHistoryThunk({
      page: 1,
      limit: 10,
    }),
  );
}, [dispatch]);

  const formatDateTime = (date: string | null) => {
    if (!date) {
      return "-";
    }

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusLabel = (status: string) => {
    return status.charAt(0) + status.slice(1).toLowerCase();
  };

  const handlePreviousPage = () => {
    if (pagination.hasPreviousPage && !isLoading) {
      dispatch(
        getHistoryThunk({
          page: pagination.page - 1,
          limit: pagination.limit,
        }),
      );
    }
  };

  const handleNextPage = () => {
    if (pagination.hasNextPage && !isLoading) {
      dispatch(
        getHistoryThunk({
          page: pagination.page + 1,
          limit: pagination.limit,
        }),
      );
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <BackButton
  fallbackPath="/dashboard"
/>
          <h1>History</h1>
          <p>
            View messages that were sent, delivered, failed, or skipped.
          </p>
        </div>
      </div>

      {isLoading ? (
        <p>Loading message history...</p>
      ) : error ? (
        <p className="form-error">{error}</p>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <Clock3 size={32} />

          <h2>No message history yet</h2>

          <p>
            Your message activity will appear here once the
            scheduler starts running.
          </p>
        </div>
      ) : (
        <>
          <div className="history-list">
            {items.map((item) => (
              <div className="history-item" key={item.id}>
                <div className="history-message">
                  <strong>{item.recipientName}</strong>

                  <span>{item.recipientPhone}</span>

                  <p>{item.message}</p>

                  {item.status === "FAILED" && item.errorMessage && (
                    <small>{item.errorMessage}</small>
                  )}
                </div>

                <div className="history-date">
                  <strong>
                    Scheduled: {formatDateTime(item.scheduledFor)}
                  </strong>

                  <span>
                    {item.sentAt
                      ? `Sent: ${formatDateTime(item.sentAt)}`
                      : "Not sent yet"}
                  </span>
                </div>

                <div
                  className={`history-status history-status-${item.status.toLowerCase()}`}
                >
                  {["SENT", "DELIVERED", "READ"].includes(item.status) ? (
                    <>
                      <CheckCircle2 size={15} />
                      {getStatusLabel(item.status)}
                    </>
                  ) : item.status === "FAILED" ? (
                    <>
                      <XCircle size={15} />
                      Failed
                    </>
                  ) : (
                    <>
                      <Clock3 size={15} />
                      {getStatusLabel(item.status)}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="history-pagination" style={{ display: "flex", justifyContent: "center", alignItems: "center", flexDirection: "column", gap: "10px" }}>
            <span>
              Page {pagination.page} of {pagination.totalPages}
              {" · "}
              {pagination.total} records
            </span>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                className="secondary-button"
                onClick={handlePreviousPage}
                disabled={!pagination.hasPreviousPage || isLoading}
              >
                <ChevronLeft size={15} />
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={handleNextPage}
                disabled={!pagination.hasNextPage || isLoading}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default HistoryPage;