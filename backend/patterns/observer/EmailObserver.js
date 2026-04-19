const Observer = require("./Observer");

class EmailObserver extends Observer {
  async update(event) {
    if (event.type !== "VIOLATION") return;

    const { examId, studentEmail, violationType, details } = event.payload;

    console.log("📧 EMAIL ALERT TRIGGERED");
    console.log(`To Teacher: Exam ${examId}`);
    console.log(`Student: ${studentEmail}`);
    console.log(`Violation: ${violationType}`);
    console.log(`Details: ${details}`);

    //  Later replace with nodemailer
    console.log("[EmailObserver] Notification logic executed successfully.");
  }
}

module.exports = EmailObserver;