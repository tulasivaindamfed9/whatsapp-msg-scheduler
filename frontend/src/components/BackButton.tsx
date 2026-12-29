
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BackButtonProps {
  fallbackPath: string;
  label?: string;
}

function BackButton({
  fallbackPath,
  // label = "Back",
}: BackButtonProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    // Check whether the user has a previous page in app history.
    const historyIndex = window.history.state?.idx;

    if (typeof historyIndex === "number" && historyIndex > 0) {
      navigate(-1);
    } else {
      // Open the fallback page if this page was opened directly.
      navigate(fallbackPath, { replace: true });
    }
  };

  return (
    <button
      type="button"
      className="secondary-button back-button"
      onClick={handleBack}
    >
      <ArrowLeft size={16} />
      {}
    </button>
  );
}

export default BackButton;
