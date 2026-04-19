// ─── State Pattern: Abstract base ────────────────────────────────────────────
class ExamSessionState {
    /**
     * @param {ExamSessionContext} ctx
     */
    constructor(ctx) {
        this.ctx = ctx;
    }

    async startExam() { throw new Error(`startExam() not valid in state: ${this.getName()}`); }
    async submitExam() { throw new Error(`submitExam() not valid in state: ${this.getName()}`); }
    getName() { throw new Error("getName() must be implemented"); }
}

// ─── IdleState ────────────────────────────────────────────────────────────────
// No active session for this student+exam pair. Starting is allowed.
class IdleState extends ExamSessionState {
    getName() { return "IdleState"; }

    async startExam() {
        const { redis, examId, studentEmail, duration } = this.ctx;

        const crypto = require("crypto");
        const sessionToken = crypto.randomBytes(48).toString("hex");

        // TTL = exam duration (seconds) + 5 min grace
        const ttl = duration * 60 + 300;

        const sessionData = {
            status: "in_progress",
            sessionToken,
            startedAt: Date.now(),
            examId,
            studentEmail,
        };

        await redis.set(
            this.ctx.redisKey(),
            JSON.stringify(sessionData),
            "EX",
            ttl
        );

        this.ctx.transitionTo(new InProgressState(this.ctx));
        return { status: "started", resumed: false, sessionToken };
    }
}

// ─── InProgressState ──────────────────────────────────────────────────────────
// A session is live. Re-starting the same exam from another tab returns the
// SAME session token (idempotent — same browser can safely resume).
class InProgressState extends ExamSessionState {
    getName() { return "InProgressState"; }

    async startExam() {
        // Same student, same exam — return the existing session (tab resume / refresh)
        const raw = await this.ctx.redis.get(this.ctx.redisKey());
        const session = JSON.parse(raw);
        return { status: "in_progress", resumed: true, sessionToken: session.sessionToken };
    }

    async submitExam() {
        // Mark as submitted in Redis (short TTL so student can see result, but can't restart)
        const { redis, examId, studentEmail } = this.ctx;
        const submittedData = { status: "submitted", examId, studentEmail, submittedAt: Date.now() };
        // Keep the submitted marker for 1 hour so duplicate submissions are blocked
        await redis.set(this.ctx.redisKey(), JSON.stringify(submittedData), "EX", 3600);
        this.ctx.transitionTo(new SubmittedState(this.ctx));

//         if (reason === "violation") {
//     await this.ctx.subject.notify({
//       type: "AUTO_SUBMIT_VIOLATION",
//       payload: {
//         examId,
//         studentEmail,
//         teacherEmail: "TODO_FETCH_FROM_DB"
//       }
//     });
//   }
        return { ok: true };
    }
}

// ─── SubmittedState ───────────────────────────────────────────────────────────
// Exam has been submitted. Neither start nor submit is allowed again.
class SubmittedState extends ExamSessionState {
    getName() { return "SubmittedState"; }

    async startExam() {
        const error = new Error("already_submitted");
        error.code = "already_submitted";
        error.message = "You have already submitted this exam and cannot retake it.";
        throw error;
    }

    async submitExam() {
        const error = new Error("already_submitted");
        error.code = "already_submitted";
        error.message = "This exam has already been submitted.";
        throw error;
    }
}

module.exports = { ExamSessionState, IdleState, InProgressState, SubmittedState };