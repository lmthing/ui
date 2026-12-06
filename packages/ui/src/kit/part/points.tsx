import { createContext, useContext, type ReactNode } from "react";
import { usePartContext } from "./part-context";

/** An extension's view (trial parts T6): drawn with its point's props, inside the host component's part scope. */
export type PointView = (props: Readonly<Record<string, unknown>>) => ReactNode;
/** The host's answer for one component instance (its line id) and one of its points, or nothing. */
export type PointRegistry = (component: string, point: string) => PointView | undefined;

const PointsContext = createContext<PointRegistry | undefined>(undefined);

/** Set by a host that places extensions; without it every point draws what the component draws today. */
export function KitPoints({ registry, children }: { registry: PointRegistry; children: ReactNode }) {
  return <PointsContext.Provider value={registry}>{children}</PointsContext.Provider>;
}

/** The extension filling this component's point, asked of the host by the component's own id. */
export function usePoint(point: string): PointView | undefined {
  const registry = useContext(PointsContext);
  const { component } = usePartContext();
  return registry?.(component, point);
}
