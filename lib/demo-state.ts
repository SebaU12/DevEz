export type ContractStatus = "draft" | "company_pending" | "active";

export type DemoState = {
  contractStatus: ContractStatus;
  freelancerSigned: boolean;
  companySigned: boolean;
  currentMilestone: number;
};

export const demoStateKey = "izicontract-demo-state";

export const initialDemoState: DemoState = {
  contractStatus: "draft",
  freelancerSigned: false,
  companySigned: false,
  currentMilestone: 0,
};

export function readDemoState(): DemoState {
  if (typeof window === "undefined") return initialDemoState;
  try {
    return { ...initialDemoState, ...JSON.parse(localStorage.getItem(demoStateKey) || "{}") };
  } catch {
    return initialDemoState;
  }
}

export function saveDemoState(patch: Partial<DemoState>) {
  const next = { ...readDemoState(), ...patch };
  localStorage.setItem(demoStateKey, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("izi-demo-state", { detail: next }));
  return next;
}
