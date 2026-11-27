import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { FormsModule } from '@angular/forms';
import {
  ProjectComparisonRowDto,
  ProjectTextDto,
  TechnologyMatchDto,
} from '@api/models/dataset/data-set-comparison-dto';
import { highlight, HitKind } from './compare-highlight';

type TextField = 'title' | 'keywords' | 'abstract';
type Side = 'base' | 'candidate';

@Component({
  selector: 'app-compare-project-text',
  imports: [TranslocoPipe, SelectButton, FormsModule],
  templateUrl: './compare-project-text.html',
  styleUrl: './compare-project-text.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompareProjectText {
  row = input.required<ProjectComparisonRowDto>();

  // A project that only exists in one run has no choice of side.
  protected readonly side = linkedSignal<Side>(() => (this.row().change === 'left' ? 'base' : 'candidate'));
  protected readonly sideOptions = [
    { value: 'candidate', label: 'dataSetCompare.candidate' },
    { value: 'base', label: 'dataSetCompare.base' },
  ];

  protected readonly text = computed<ProjectTextDto>(() => {
    const row = this.row();
    return this.side() === 'base' && row.textBase ? { ...row.text, ...row.textBase } : row.text;
  });

  protected readonly title = computed(() => highlight(this.text().title ?? '', this.terms('title')));
  protected readonly abstract = computed(() => highlight(this.text().abstract ?? '', this.terms('abstract')));
  protected readonly keywords = computed(() => {
    const terms = this.terms('keywords');
    return this.text().keywords.map((keyword) => highlight(keyword, terms));
  });

  protected readonly hasHits = computed(() =>
    this.row().technologies.some((tech) => tech.base !== null || tech.candidate !== null),
  );

  /** Every term that matched this field in either run, labelled by the run(s) it matched in. */
  private terms(field: TextField): Map<string, HitKind> {
    const base = new Set<string>();
    const candidate = new Set<string>();
    const excluded = new Set<string>();
    const collect = (match: TechnologyMatchDto | null, target: Set<string>) => {
      match?.matches[field]?.forEach((hit) => target.add(hit.term));
      match?.excluded[field]?.forEach((hit) => excluded.add(hit.term));
    };
    for (const tech of this.row().technologies) {
      collect(tech.base, base);
      collect(tech.candidate, candidate);
    }
    const terms = new Map<string, HitKind>();
    excluded.forEach((term) => terms.set(term, 'excluded'));
    base.forEach((term) => terms.set(term, candidate.has(term) ? 'both' : 'base'));
    candidate.forEach((term) => terms.set(term, base.has(term) ? 'both' : 'candidate'));
    return terms;
  }
}
