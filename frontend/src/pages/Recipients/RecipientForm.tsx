import { type FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { addRecipientThunk,updateRecipientThunk } from "../../features/recipients/recipientSlice";

function RecipientForm() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isLoading = useAppSelector(
  (state) => state.recipients.isLoading,
);



  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");


  // for editing recipient
  const { recipientId } = useParams();

  const isEditMode = Boolean(recipientId);
  const recipient = useAppSelector((state) =>
  state.recipients.recipients.find(
    (item) => item.id === recipientId,
  ),
);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  setError("");

  try {
    if (isEditMode && recipientId) {
      // Update existing recipient.
      await dispatch(
        updateRecipientThunk({
          recipientId,
          name: name.trim(),
          countryCode: countryCode.trim(),
          phone: phone.trim(),
        }),
      ).unwrap();
    } else {
      // Add new recipient.
      await dispatch(
        addRecipientThunk({
          name: name.trim(),
          countryCode: countryCode.trim(),
          phone: phone.trim(),
        }),
      ).unwrap();
    }

    // Go back to recipients page after successful save.
    navigate("/recipients");
  } catch (error) {
    setError(
      typeof error === "string"
        ? error
        : "Something went wrong. Please try again.",
    );
  }
};

// Get the selected recipient's details and fill the form.
useEffect(() => {
  if (isEditMode && recipient) {
    setName(recipient.name);
    setCountryCode(recipient.countryCode);
    setPhone(recipient.phone);
  }
}, [isEditMode, recipient]);

  return (
    <form className="recipient-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <h1>{isEditMode ? "Edit Recipient" : "Add Recipient"}</h1>
        <label htmlFor="recipient-name">Recipient name</label>

        <input
          id="recipient-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Example: Mom"
          required
          minLength={2}
          maxLength={100}
        />
      </div>

      <div className="form-group">
        <label htmlFor="country-code">Country calling code</label>

        <input
          id="country-code"
          type="text"
          value={countryCode}
          onChange={(event) => setCountryCode(event.target.value)}
          placeholder="Example: +91"
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="phone-number">WhatsApp phone number</label>

        <input
          id="phone-number"
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Example: 9876543210"
          required
        />

        <span className="form-help">
          Enter the phone number without the country code.
        </span>
      </div>

      {error && (
        <p className="form-error" style={{ color: "red" }}>
          {error}
        </p>
      )}

      <div className="form-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => navigate("/recipients")}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="primary-button"
          disabled={isLoading}
        >
          {isLoading
            ? "Saving..."
            : isEditMode
              ? "Update Recipient"
              : "Add Recipient"}
        </button>
      </div>
    </form>
  );
}

export default RecipientForm;
