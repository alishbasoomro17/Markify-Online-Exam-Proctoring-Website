import PolicyStrategy from "./PolicyStrategy";

export default class ModeratePolicy extends PolicyStrategy {
  constructor() {
    super("Moderate", 3);
  }

  applyPenalty(api) {
    console.error("MODERATE LIMIT REACHED: Auto-submitting exam.");
    api.autoSubmit();
  }
}