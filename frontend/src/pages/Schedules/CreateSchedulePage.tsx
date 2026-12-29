import {  useParams } from "react-router-dom";
import ScheduleForm from "./ScheduleForm";
import BackButton from "../../components/BackButton";

function CreateSchedulePage() {
 
  const { scheduleId } = useParams();

  const isEditMode = Boolean(scheduleId);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <BackButton
  fallbackPath="/schedules"
  // label="Back to Schedules"
/>
          <h1>{isEditMode ? "Edit Schedule" : "Create Schedule"}</h1>
          <p>
            {isEditMode
              ? "Update your scheduled WhatsApp message."
              : "Set up your daily Good Morning WhatsApp message."}
          </p>
        </div>

      </div>

      <ScheduleForm />
    </div>
  );
}

export default CreateSchedulePage;