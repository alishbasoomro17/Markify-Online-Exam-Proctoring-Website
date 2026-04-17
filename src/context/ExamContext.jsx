import { createContext, useContext, useState, useCallback, useMemo } from "react";
import NotStartedState from "../state/NotStartedState";
import InProgressState from "../state/InProgressState";
import StrictPolicy from "../strategy/StrictPolicy";

const ExamContext = createContext();

export const ExamProvider = ({ children }) => {
  const [state, setState] = useState(new NotStartedState());
  const [policy, setPolicy] = useState(new StrictPolicy());

  // ✅ Move autoSubmit logic into a stable function to avoid circular dependencies
  const triggerAutoSubmit = useCallback(() => {
    state.autoSubmit({ setState });
  }, [state]);

  // ✅ Fixed handleViolation: It now uses the stable triggerAutoSubmit 
  // instead of the whole 'api' object
  const handleViolation = useCallback((violation) => {
    // We pass a mini-interface to the policy so it can trigger submission if needed
    policy.execute(violation, { autoSubmit: triggerAutoSubmit });
    
    // Force React to recognize class mutation for UI updates
    setPolicy(Object.assign(Object.create(Object.getPrototypeOf(policy)), policy));
  }, [policy, triggerAutoSubmit]);

  // ✅ Wrap the API in useMemo to prevent unnecessary re-renders of all consumers
  const api = useMemo(() => ({
    state,
    setState,
    startExam: () => setState(new InProgressState()),
    submitExam: () => state.submit({ setState }),
    autoSubmit: triggerAutoSubmit,
    policy,
    setPolicy,
    executePolicy: handleViolation,
  }), [state, policy, triggerAutoSubmit, handleViolation]);

  return (
    <ExamContext.Provider value={api}>
      {children}
    </ExamContext.Provider>
  );
};

export const useExam = () => useContext(ExamContext);