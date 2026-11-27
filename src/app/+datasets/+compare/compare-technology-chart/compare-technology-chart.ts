import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { axisBottom, max, scaleBand, scaleLinear, select } from 'd3';
import { TechnologyLinkRowDto } from '@api/models/dataset/data-set-comparison-dto';

const ROW_HEIGHT = 22;
const LABEL_WIDTH = 220;
const VALUE_WIDTH = 40;
const MARGIN = { top: 8, right: 16, bottom: 28, left: 8 };

@Component({
  selector: 'app-compare-technology-chart',
  templateUrl: './compare-technology-chart.html',
  styleUrl: './compare-technology-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The bars are drawn by d3, so the stylesheet is namespaced under the root class instead of scoped.
  encapsulation: ViewEncapsulation.None,
})
export class CompareTechnologyChart {
  rows = input.required<TechnologyLinkRowDto[]>();
  selected = input<string[]>([]);
  addedLabel = input('added');
  removedLabel = input('removed');

  technologyClick = output<string>();

  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('chart');

  protected readonly changedRows = computed(() =>
    this.rows()
      .filter((row) => row.added || row.removed)
      .sort((a, b) => a.field.localeCompare(b.field) || (a.label ?? a.short).localeCompare(b.label ?? b.short)),
  );

  constructor() {
    afterRenderEffect(() => this.draw(this.changedRows(), this.selected()));
  }

  private draw(rows: TechnologyLinkRowDto[], selected: string[]) {
    const element = this.svg().nativeElement;
    const width = Math.max(element.parentElement?.clientWidth ?? 640, 480);
    const height = MARGIN.top + MARGIN.bottom + rows.length * ROW_HEIGHT;
    const svg = select(element).attr('width', width).attr('height', height);
    svg.selectAll('*').remove();
    if (!rows.length) {
      return;
    }

    const extent = max(rows, (row) => Math.max(row.added, row.removed)) ?? 1;
    const plotLeft = MARGIN.left + LABEL_WIDTH + VALUE_WIDTH;
    const plotRight = width - MARGIN.right - VALUE_WIDTH;
    const x = scaleLinear().domain([-extent, extent]).range([plotLeft, plotRight]).nice();
    const y = scaleBand<string>()
      .domain(rows.map((row) => row.short))
      .range([MARGIN.top, height - MARGIN.bottom])
      .padding(0.2);

    const root = svg.append('g').attr('class', 'compare-technology-chart__plot');
    root
      .append('g')
      .attr('class', 'compare-technology-chart__axis')
      .attr('transform', `translate(0,${height - MARGIN.bottom})`)
      .call(
        axisBottom(x)
          .ticks(6)
          .tickFormat((value) => `${Math.abs(Number(value))}`),
      );
    root
      .append('line')
      .attr('class', 'compare-technology-chart__zero')
      .attr('x1', x(0))
      .attr('x2', x(0))
      .attr('y1', MARGIN.top)
      .attr('y2', height - MARGIN.bottom);

    const row = root
      .selectAll('g.compare-technology-chart__row')
      .data(rows)
      .join('g')
      .attr('class', (item) =>
        selected.includes(item.short)
          ? 'compare-technology-chart__row compare-technology-chart__row--selected'
          : 'compare-technology-chart__row',
      )
      .attr('transform', (item) => `translate(0,${y(item.short)})`)
      .on('click', (_, item) => this.technologyClick.emit(item.short));

    row
      .append('rect')
      .attr('class', 'compare-technology-chart__hit')
      .attr('x', 0)
      .attr('width', width)
      .attr('height', y.bandwidth());
    row
      .append('text')
      .attr('class', 'compare-technology-chart__label')
      .attr('x', MARGIN.left)
      .attr('y', y.bandwidth() / 2)
      .attr('dy', '0.35em')
      .text((item) => item.label ?? item.short)
      .append('title')
      .text((item) => `${item.field} · ${item.label ?? item.short}: ${item.base} → ${item.candidate}`);
    row
      .append('rect')
      .attr('class', 'compare-technology-chart__bar compare-technology-chart__bar--removed')
      .attr('x', (item) => x(-item.removed))
      .attr('width', (item) => x(0) - x(-item.removed))
      .attr('height', y.bandwidth())
      .append('title')
      .text((item) => `${item.removed} ${this.removedLabel()}`);
    row
      .append('rect')
      .attr('class', 'compare-technology-chart__bar compare-technology-chart__bar--added')
      .attr('x', x(0))
      .attr('width', (item) => x(item.added) - x(0))
      .attr('height', y.bandwidth())
      .append('title')
      .text((item) => `${item.added} ${this.addedLabel()}`);
    row
      .filter((item) => item.removed > 0)
      .append('text')
      .attr('class', 'compare-technology-chart__value')
      .attr('x', (item) => x(-item.removed) - 4)
      .attr('y', y.bandwidth() / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', 'end')
      .text((item) => `−${item.removed}`);
    row
      .filter((item) => item.added > 0)
      .append('text')
      .attr('class', 'compare-technology-chart__value')
      .attr('x', (item) => x(item.added) + 4)
      .attr('y', y.bandwidth() / 2)
      .attr('dy', '0.35em')
      .text((item) => `+${item.added}`);
  }
}
