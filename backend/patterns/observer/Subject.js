class Subject {
  constructor() {
    this.observers = [];
  }

  subscribe(observer) {
    this.observers.push(observer);
    console.log("[Subject] Observer subscribed:", observer.constructor.name);
  }

  async notify(event) {
    console.log("[Subject] Notifying observers of event:", event.type);
    for (const obs of this.observers) {
      console.log("[Subject] Notifying observer:", obs.constructor.name);
      await obs.update(event);
    }
  }
}

module.exports = Subject;