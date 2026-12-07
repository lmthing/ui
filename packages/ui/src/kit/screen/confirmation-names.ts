import type { ScreenController } from "../interact";

/**
 * A confirmation says what it confirms: a row action without its own question is titled with the action's label
 * and the row's title ("Mark returned: Tent pegs"), and its button repeats the action; never only "Confirm".
 */
export function confirmationNames(
  controller: Pick<ScreenController, "partLabel">,
  confirmation: { message: string; label?: string | undefined; source: string },
  confirmLabel: string,
) {
  if (confirmation.label || confirmation.message !== confirmLabel)
    return { title: confirmation.message, action: confirmation.label ?? confirmLabel };
  const action = controller.partLabel(confirmation.source);
  const row = confirmation.source.slice(0, confirmation.source.lastIndexOf("/"));
  const title = action && (controller.partLabel(`${row}/root`) ?? controller.partLabel(row));
  return {
    title: action ? (title && title !== action ? `${action}: ${title}` : action) : confirmation.message,
    action: action ?? confirmLabel,
  };
}
