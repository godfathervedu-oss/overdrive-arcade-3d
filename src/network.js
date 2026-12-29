// Optional transport. No socket opens in the static solo game.
export class Rooms extends EventTarget {
  constructor(url) {
    super();
    this.url = new URL(url);
    if (this.url.protocol !== "wss:" && this.url.hostname !== "localhost")
      throw Error("Use WSS");
    this.seq = 0;
    this.retry = 0;
  }
  connect() {
    this.closed = false;
    const s = (this.socket = new WebSocket(this.url));
    s.onopen = () => {
      if (this.ticket)
        this.send("resume", { ticket: this.ticket, last: this.tick });
      else this.dispatchEvent(new Event("ready"));
    };
    s.onmessage = (e) => {
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== "string") return;
      if (msg.type === "joined") {
        this.ticket = msg.ticket;
        this.tick = -1;
        this.retry = 0;
      }
      if (msg.type === "snapshot") {
        if (!Number.isSafeInteger(msg.tick) || msg.tick <= this.tick) return;
        this.tick = msg.tick;
      }
      this.dispatchEvent(new CustomEvent(msg.type, { detail: msg }));
    };
    s.onclose = () => {
      if (!this.closed && this.socket === s)
        this.timer = setTimeout(
          () => this.connect(),
          Math.min(15000, 500 * 2 ** this.retry++),
        );
    };
  }
  send(type, payload) {
    if (this.socket?.readyState !== 1) return false;
    this.socket.send(JSON.stringify({ type, payload, seq: ++this.seq }));
    return true;
  }
  queue(mode) {
    return this.send("queue", { mode });
  }
  host(mode) {
    return this.send("host", { mode });
  }
  join(code) {
    return this.send("join", { code });
  }
  invite(friendId) {
    return this.send("invite", { friendId });
  }
  addFriend(id) {
    return this.send("friendRequest", { id });
  }
  input({ x, y, jump, action, alt, aim }) {
    return this.send("input", { x, y, jump, action, alt, aim });
  }
  close() {
    this.closed = true;
    clearTimeout(this.timer);
    this.socket?.close();
    this.ticket = null;
  }
}
