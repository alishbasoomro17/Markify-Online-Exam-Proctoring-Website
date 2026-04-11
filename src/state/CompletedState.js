import ExamState from "./ExamState";

export default class CompletedState extends ExamState {
  // No further transitions allowed from here usually
  constructor() {
    super();
    console.log("Exam Finished: Success.");
  }
}