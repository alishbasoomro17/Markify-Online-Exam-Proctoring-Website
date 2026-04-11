export default class StudentObserver {
  update(violation) {
    // Dispatch a custom event for the React UI to catch
    const event = new CustomEvent("proctor-warning", { 
      detail: {
        message: violation.message || "Suspicious activity detected.",
        type: violation.type
      } 
    });
    window.dispatchEvent(event);
  }
}