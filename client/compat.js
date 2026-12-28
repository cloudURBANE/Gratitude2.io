// The game promises iOS 15, but its first releases (15.0 to 15.3) lack Array.prototype.at.
for (const T of [Array, String, ...[Int8Array, Uint8Array, Float32Array].map(t => Object.getPrototypeOf(t))]) if (!T.prototype.at) Object.defineProperty(T.prototype, 'at', { value(i) { i = Math.trunc(i) || 0; return this[i < 0 ? i + this.length : i]; }, writable: true, configurable: true });
