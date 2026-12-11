/** Token bucket: `burst` at once, refilled at `perSecond`. */
export class Bucket {
  private level: number;
  private at: number;
  private burst: number;
  private perSecond: number;
  constructor(burst: number, perSecond: number, now: number) { this.level = burst; this.at = now; this.burst = burst; this.perSecond = perSecond; }
  take(now: number): boolean {
    this.level = Math.min(this.burst, this.level + ((now - this.at) / 1000) * this.perSecond);
    this.at = now;
    if (this.level < 1) return false;
    this.level -= 1;
    return true;
  }
  full(now: number): boolean { return this.level + ((now - this.at) / 1000) * this.perSecond >= this.burst; }
}

/** One bucket per key (e.g. IP address). */
export class Limiter {
  private map = new Map<string, Bucket>();
  private burst: number;
  private perSecond: number;
  constructor(burst: number, perSecond: number) { this.burst = burst; this.perSecond = perSecond; }
  take(key: string, now: number): boolean {
    let b = this.map.get(key);
    if (!b) this.map.set(key, (b = new Bucket(this.burst, this.perSecond, now)));
    return b.take(now);
  }
  sweep(now: number): void { for (const [k, b] of this.map) if (b.full(now)) this.map.delete(k); }
}
