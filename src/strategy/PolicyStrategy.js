export default class PolicyStrategy {
  constructor(name, limit) {
    this.name = name;
    this.violations = 0;
    this.limit = limit;
  }

  // The 'execute' method is the standard interface for the Strategy Pattern
  execute(violation, api) {
    this.violations++;
    
    // Log for debugging
    console.log(`[${this.name} Policy] Violation #${this.violations}: ${violation.type}`);

    if (this.violations >= this.limit) {
      this.applyPenalty(api);
    }
  }

  // Subclasses will implement this specific behavior
  applyPenalty(api) {
    throw new Error("applyPenalty() must be implemented by the specific policy");
  }
}