class Observer {
  async update(event) {
    throw new Error("update() must be implemented");
  }
}

module.exports = Observer;