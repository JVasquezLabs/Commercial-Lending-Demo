/**
 * UNUSED AS OF 2025-12-28
 *
 * This local Toaster component is not being used. App.jsx now imports Toaster from
 * @commercial-lending-demo/ui/components/toaster (shared package) instead of this local copy.
 *
 * Reason: All pages use useToast from the shared package (@commercial-lending-demo/ui), so the
 * Toaster must also come from the shared package to connect to the same toast state.
 * Using this local Toaster would create a separate toast instance, causing toasts
 * to be created but never displayed.
 *
 * Do not delete - kept for reference in case needed for portal-specific toast customization.
 */
import { useToast } from "@/components/ui/use-toast";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";

export function Toaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
/**
 * END UNUSED CODE - 2025-12-28
 * See comment at top of file for explanation.
 */ 