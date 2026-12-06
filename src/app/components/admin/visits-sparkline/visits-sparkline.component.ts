import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';

export interface SparkPoint { date: string; total: number; unique: number; }

interface Col { x: number; w: number; label: string; }

// Tiny inline SVG chart for a table row: total views (line + soft area) and
// daily unique visitors (second line) over the same days, same scale.
// Hovering a day shows its numbers via the native SVG <title> tooltip.
@Component({
  selector: 'app-visits-sparkline',
  templateUrl: './visits-sparkline.component.html',
  styleUrls: ['./visits-sparkline.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisitsSparklineComponent implements OnChanges {
  @Input() series: SparkPoint[] = [];

  readonly w = 120;
  readonly h = 30;
  private readonly pad = 2;

  totalLine = '';
  totalArea = '';
  uniqueLine = '';
  cols: Col[] = [];
  sumTotal = 0;
  empty = true;
  summary = '';

  ngOnChanges(): void {
    const s = (this.series ?? []).map((p) => ({ date: p.date, total: +p.total || 0, unique: +p.unique || 0 }));
    const n = s.length;
    const max = Math.max(1, ...s.map((p) => Math.max(p.total, p.unique)));
    const innerW = this.w - 2 * this.pad;
    const x = (i: number) => this.pad + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
    const y = (v: number) => this.h - this.pad - (v / max) * (this.h - 2 * this.pad);
    const pts = (key: 'total' | 'unique') => s.map((p, i) => `${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ');

    this.sumTotal = s.reduce((a, p) => a + p.total, 0);
    this.empty = this.sumTotal === 0;
    this.totalLine = pts('total');
    this.uniqueLine = pts('unique');
    const base = (this.h - this.pad).toFixed(1);
    this.totalArea = n ? `${x(0).toFixed(1)},${base} ${this.totalLine} ${x(n - 1).toFixed(1)},${base}` : '';
    const colW = n <= 1 ? this.w : innerW / (n - 1);
    this.cols = s.map((p, i) => {
      const left = Math.max(0, x(i) - colW / 2);
      const right = Math.min(this.w, x(i) + colW / 2);
      return { x: left, w: right - left, label: `${p.date}: ${p.total} views, ${p.unique} unique` };
    });
    this.summary = `Last ${n} days: ${this.sumTotal} views`;
  }
}
