const EmailObserver = require("../observer/EmailObserver");
const Subject = require("../observer/Subject");
const { IdleState, InProgressState, SubmittedState } = require("./statev2");

/**
 * Context for the Exam Session State Machine.
 *
 * Redis key schema:  exam_session:{examId}:{studentEmail}
 *
 * Possible Redis payloads
 *   { status: "in_progress", sessionToken, startedAt, examId, studentEmail }
 *   { status: "submitted",   submittedAt,  examId,    studentEmail }
 *   (key absent) → idle / no session
 */
class ExamSessionContext {
  /**
   * @param {import("ioredis").Redis} redis
   * @param {number|string}           examId
   * @param {string}                  studentEmail
   * @param {number}                  duration  exam duration in minutes
   */
  constructor(redis, examId, studentEmail, duration = 60) {
    this.redis        = redis;
    this.examId       = examId;
    this.studentEmail = studentEmail;
    this.duration     = duration;
    this._state       = null; // resolved lazily via load()

    this.subject = new Subject();

    // Register observers (based on config later)
    this.subject.subscribe(new EmailObserver());

  }

  

  redisKey() {
    return `exam_session:${this.examId}:${this.studentEmail}`;
  }

  transitionTo(newState) {
    this._state = newState;
  }

  /**
   * Reads Redis and resolves the correct state.
   * Must be called once before invoking startExam() / submitExam().
   */
  async load() {
    const raw = await this.redis.get(this.redisKey());
    if (!raw) {
      this._state = new IdleState(this);
      return;
    }
    const data = JSON.parse(raw);
    if (data.status === "submitted") {
      this._state = new SubmittedState(this);
    } else {
      // in_progress
      this._state = new InProgressState(this);
    }
  }

  getStateName() {
    return this._state?.getName() ?? "Unknown";
  }

  // ── Delegated actions ──────────────────────────────────────────────────────

  async startExam() {
    if (!this._state) await this.load();
    return this._state.startExam();
  }

  async submitExam() {
    if (!this._state) await this.load();
    return this._state.submitExam();
  }
}

module.exports = ExamSessionContext;