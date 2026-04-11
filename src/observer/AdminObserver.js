export default class AdminObserver {
  update(violation) {
    if (violation.type === "TAB_SWITCH") {
      console.error(`[ADMIN ALERT] Student potentially searching for answers! Type: ${violation.type}`);
    }
  }
}