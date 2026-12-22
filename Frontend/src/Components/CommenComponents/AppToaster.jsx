import { AlertCircle, CheckCircle2, Info, LoaderCircle, X } from "lucide-react";
import { Toaster, toast } from "react-hot-toast";
import "./AppToaster.css";

const toastPresentation = {
  success: { label: "Success", Icon: CheckCircle2 },
  error: { label: "Action needed", Icon: AlertCircle },
  loading: { label: "Please wait", Icon: LoaderCircle },
  blank: { label: "Notification", Icon: Info },
  custom: { label: "Notification", Icon: Info },
};

function ToastCard({ toastItem }) {
  const presentation = toastPresentation[toastItem.type] || toastPresentation.blank;
  const message = typeof toastItem.message === "function"
    ? toastItem.message(toastItem)
    : toastItem.message;

  return (
    <div
      className={`app-toast app-toast--${toastItem.type} ${toastItem.visible ? "is-visible" : "is-exiting"}`}
      role={toastItem.ariaProps.role}
      aria-live={toastItem.ariaProps["aria-live"]}
    >
      <span className="app-toast__icon" aria-hidden="true">
        {toastItem.icon || <presentation.Icon size={21} strokeWidth={2.2} />}
      </span>
      <div className="app-toast__content">
        <span className="app-toast__label">{presentation.label}</span>
        <div className="app-toast__message">{message}</div>
      </div>
      <button
        className="app-toast__dismiss"
        type="button"
        aria-label="Dismiss notification"
        onClick={() => toast.dismiss(toastItem.id)}
      >
        <X size={17} />
      </button>
      {toastItem.type === "loading" && (
        <span className="app-toast__progress app-toast__progress--loading" aria-hidden="true" />
      )}
      {toastItem.type !== "loading" && Number.isFinite(toastItem.duration) && (
        <span
          className="app-toast__progress"
          style={{ "--toast-duration": `${toastItem.duration}ms` }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export default function AppToaster() {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      gutter={12}
      containerStyle={{ top: 20, right: 20, zIndex: 10000 }}
      toastOptions={{
        duration: 5000,
        success: { duration: 4500 },
        error: { duration: 6500 },
        loading: { duration: Infinity },
      }}
    >
      {(toastItem) => <ToastCard toastItem={toastItem} />}
    </Toaster>
  );
}
