import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TransitionTableDto } from '@api/models/dataset/data-set-comparison-dto';

export interface TransitionCellSelection {
  base: string;
  candidate: string;
}

@Component({
  selector: 'app-compare-transition-matrix',
  templateUrl: './compare-transition-matrix.html',
  styleUrl: './compare-transition-matrix.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompareTransitionMatrix {
  title = input.required<string>();
  table = input.required<TransitionTableDto>();
  selected = input<TransitionCellSelection>();

  cellClick = output<TransitionCellSelection>();

  protected readonly matrix = computed(() => {
    const { states, cells } = this.table();
    const counts = new Map(cells.map((cell) => [`${cell.base}\u0000${cell.candidate}`, cell.count]));
    const maximum = Math.max(0, ...cells.filter((cell) => cell.base !== cell.candidate).map((cell) => cell.count));
    return states.map((base) => ({
      base,
      cells: states.map((candidate) => {
        const count = counts.get(`${base}\u0000${candidate}`) ?? 0;
        return {
          base,
          candidate,
          count,
          diagonal: base === candidate,
          // Changes are what the matrix is about, so only off-diagonal cells are shaded by size.
          opacity: base !== candidate && count && maximum ? 0.12 + 0.5 * (count / maximum) : 0,
        };
      }),
    }));
  });

  protected isSelected(base: string, candidate: string) {
    const selected = this.selected();
    return selected?.base === base && selected?.candidate === candidate;
  }
}
