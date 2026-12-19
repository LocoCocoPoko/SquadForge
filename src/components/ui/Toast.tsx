import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { CircleCheck, CircleAlert, X } from 'lucide-react';

type ToastMessage = {
  title: string;
  description?: string;
  variant?: 'success' | 'error';
};
const ToastContext = createContext<(message: ToastMessage) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dismiss = useCallback(() => {
    clearTimeout(timer.current);
    setMessage(null);
  }, []);
  const notify = useCallback(
    (next: ToastMessage) => {
      clearTimeout(timer.current);
      setMessage(next);
      timer.current = setTimeout(dismiss, 5000);
    },
    [dismiss],
  );
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-region" aria-live="polite">
        {message && (
          <div
            className={`toast ${message.variant === 'error' ? 'toast--error' : ''}`}
          >
            {message.variant === 'error' ? (
              <CircleAlert size={22} />
            ) : (
              <CircleCheck size={22} />
            )}
            <div>
              <strong>{message.title}</strong>
              {message.description && <p>{message.description}</p>}
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Dismiss notification"
              onClick={dismiss}
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
