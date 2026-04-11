import ExamState from "./ExamState";
import CompletedState from "./CompletedState";
import AutoSubmittedState from "./AutoSubmittedState";

export default class InProgressState extends ExamState {
  submit(ctx) {
    console.log("User submitted the exam.");
    ctx.setState(new CompletedState());
  }

  autoSubmit(ctx) {
    console.log("Proctoring triggered auto-submission.");
    ctx.setState(new AutoSubmittedState());
  }
}