import PolicyStrategy from "./PolicyStrategy";

export default class LenientPolicy extends PolicyStrategy {
  constructor() {
    // Effectively infinite limit
    super("Lenient", 999);
  }

  applyPenalty(api) {
    // In lenient mode, we just keep logging without ending the session
    console.log("Lenient policy: Violation recorded but exam continues.");
  }
}