/** One customer, followed from the salesperson to the dealer to the company. Scroll moves the steps. */
export const STEPS = [
  { who: "SALESPERSON", label: "THE NOTE" },
  { who: "SALESPERSON", label: "THE RECORD" },
  { who: "SALESPERSON", label: "THE NEXT CALL" },
  { who: "DEALER", label: "THE TEAM" },
  { who: "COMPANY", label: "EVERY DEALER" },
] as const;

/** DealMate is the salesperson's side; Recall starts here. */
export const RECALL_FROM = 3;

export const simStepAt = (sim: number) => Math.min(STEPS.length - 1, Math.floor(sim * STEPS.length));
/** A little way into the step, so arriving there never lands on the edge of the one before. */
export const simAt = (step: number) => (step === 0 ? 0 : (step + 0.3) / STEPS.length);
