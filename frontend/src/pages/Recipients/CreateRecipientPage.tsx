
import RecipientForm from "./RecipientForm";
import "./RecipientsPage.css";
import BackButton from "../../components/BackButton";

function CreateRecipientPage() {
  

  return (
    <div className="page">
      <div className="page-header">
        <div>
           <BackButton
  fallbackPath="/recipients"
  label="Back to Recipients"
/>
          <h1>Add Recipient</h1>
          <p>Add a WhatsApp number for your scheduled messages.</p>
        </div>

       
      </div>

      <RecipientForm />
    </div>
  );
}

export default CreateRecipientPage;