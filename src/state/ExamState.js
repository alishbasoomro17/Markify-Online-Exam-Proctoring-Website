export default class ExamState {
  getName() {
    return this.constructor.name;
  }

  start(ctx) {
    console.warn("Start action not available in this state.");
  }

  submit(ctx) {
    console.warn("Submit action not available in this state.");
  }

  autoSubmit(ctx) {
    console.warn("Auto-submit action not available in this state.");
  }
}