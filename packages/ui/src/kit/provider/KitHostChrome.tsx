import type { ReactNode } from "react";
import { KitContext, type KitContextValue } from "./context";
import { useKit } from "./useKit";

/** Chrome reports taps to the host, not to the content controller. It shares layout and part measurement. */
export function KitHostChrome({
  children,
  onLink,
}: {
  children: ReactNode;
  onLink: KitContextValue["onLink"];
}) {
  const { controller: _controller, onLink: _link, ...kit } = useKit();
  return (
    <KitContext.Provider
      value={{ ...kit, interactive: kit.interactive && Boolean(onLink), ...(onLink ? { onLink } : {}) }}
    >
      {children}
    </KitContext.Provider>
  );
}
