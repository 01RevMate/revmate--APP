// Shows the Uiverse-based SuccessCard (credit and MIT licence in SuccessCard.tsx).
import { toast } from "sonner";
import { SuccessCard } from "@/components/SuccessCard";

/** Shows the success card as a toast. Call only after the server confirmed it. */
export function showSuccess(title: string, description?: string) {
  toast.custom(
    (id) => (
      <SuccessCard title={title} description={description} onDismiss={() => toast.dismiss(id)} />
    ),
    { duration: 3500 },
  );
}
