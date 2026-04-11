export default class ExamMonitor {
  constructor() {
    this.observers = [];
  }

  // Add a new observer (e.g., Admin, Logger)
  subscribe(observer) {
    this.observers.push(observer);
  }

  // Remove an observer
  unsubscribe(observer) {
    this.observers = this.observers.filter((obs) => obs !== observer);
  }

  // Broadcast the violation to every subscriber
  notify(violation) {
    console.log(`[ExamMonitor] Broadcasting violation: ${violation.type}`);
    this.observers.forEach((observer) => observer.update(violation));
  }
}