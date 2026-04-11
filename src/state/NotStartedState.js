import ExamState from "./ExamState";
import InProgressState from "./InProgressState";

export default class NotStartedState extends ExamState {
  start(ctx) {
    console.log("Exam starting...");
    ctx.setState(new InProgressState());
  }
}