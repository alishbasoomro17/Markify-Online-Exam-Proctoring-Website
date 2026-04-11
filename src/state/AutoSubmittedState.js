import ExamState from "./ExamState";

export default class AutoSubmittedState extends ExamState {
  constructor() {
    super();
    console.error("Exam Finished: Terminated due to violations.");
  }
}