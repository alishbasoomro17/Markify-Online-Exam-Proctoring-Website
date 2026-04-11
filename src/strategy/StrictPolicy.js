import PolicyStrategy from "./PolicyStrategy";

export default class StrictPolicy extends PolicyStrategy {
  constructor() {
    // 1 violation limit
    super("Strict", 1);
  }

  applyPenalty(api) {
    console.error("STRICT VIOLATION: Auto-submitting exam.");
    api.autoSubmit();
  }
}