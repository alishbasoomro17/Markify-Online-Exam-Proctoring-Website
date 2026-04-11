import { useEffect } from "react";
import ExamMonitor from "../observer/ExamMonitor";
import StudentObserver from "../observer/StudentObserver";
import LoggerObserver from "../observer/LoggerObserver";
import AdminObserver from "../observer/AdminObserver";
import { useExam } from "../context/ExamContext";

// Initialize the Subject (Monitor)
const monitor = new ExamMonitor();
monitor.subscribe(new StudentObserver());
monitor.subscribe(new LoggerObserver());
monitor.subscribe(new AdminObserver());

export default function useProctoring() {
  // ✅ Define 'exam' clearly to avoid the 'no-undef' error
  const exam = useExam();

  useEffect(() => {
    // Check if state is 'InProgressState' to start monitoring
    if (exam.state.getName() !== "InProgressState") return;

    const handleViolation = (type, msg) => {
      const violation = { 
        type, 
        message: msg,
        // ✅ Accesses the policy name from the exam context
        policyName: exam.policy.name || exam.policy.constructor.name 
      };
      
      // Notify all Observers (Logger, Student UI, Admin)
      monitor.notify(violation);
      
      // Execute the Strategy Pattern logic (Count violations / Auto-submit)
      exam.executePolicy(violation);
    };

    const onBlur = () => handleViolation("TAB_SWITCH", "Warning: Tab switching is recorded as suspicious activity.");
    
    const onContextMenu = (e) => {
      e.preventDefault();
      handleViolation("RIGHT_CLICK", "Right-clicking is restricted during this exam.");
    };

    window.addEventListener("blur", onBlur);
    window.addEventListener("contextmenu", onContextMenu);

    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("contextmenu", onContextMenu);
    };
  }, [exam]); // ✅ Dependency 'exam' ensures the effect stays updated
}