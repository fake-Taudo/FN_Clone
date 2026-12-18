// Gemischter Spruch-Stapel für Ranka: Jeder Spruch kommt einmal pro Durchgang dran,
// und auch über die Grenze zweier Durchgänge hinweg folgt nie derselbe Spruch direkt auf sich selbst.
export class LineDeck {
  private deck: number[] = [];
  private last = -1;

  constructor(private lines: readonly string[], private rand: () => number = Math.random) {}

  next(): string {
    if (!this.lines.length) return "";
    if (!this.deck.length) {
      this.deck = this.lines.map((_, i) => i);
      for (let i = this.deck.length - 1; i > 0; i--) {
        const j = Math.floor(this.rand() * (i + 1));
        [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
      }
      // Gezogen wird von hinten: Läge dort der zuletzt gesagte Spruch, wandert er nach vorn.
      if (this.deck.length > 1 && this.deck[this.deck.length - 1] === this.last) this.deck.unshift(this.deck.pop()!);
    }
    this.last = this.deck.pop()!;
    return this.lines[this.last];
  }
}
