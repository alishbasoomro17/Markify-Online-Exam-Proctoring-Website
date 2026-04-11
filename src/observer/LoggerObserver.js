export default class LoggerObserver {
  update(violation) {
    const logs = JSON.parse(localStorage.getItem("exam_logs") || "[]");
    const newEntry = {
      ...violation,
      timestamp: new Date().toISOString(),
    };
    logs.push(newEntry);
    localStorage.setItem("exam_logs", JSON.stringify(logs));
    console.log("[Logger] Violation saved to persistent storage.");
  }
}