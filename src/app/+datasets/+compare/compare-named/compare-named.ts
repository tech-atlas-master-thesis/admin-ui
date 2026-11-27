import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TableModule, TablePageEvent } from '@openng/optimus-ui/table';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { SelectItem } from '@openng/optimus-ui/api';
import { NgTemplateOutlet } from '@angular/common';
import { TableConstants } from '@shared/contants/table.constants';
import { TableSkeleton } from '@shared/table/table-skeleton/table-skeleton';
import { I18nService } from '@shared/i18n/i18n-service';
import { DataSetCompareStore } from '../data-set-compare.store';
import { CompareDeltaPipe, CompareValuePipe } from '../compare-delta.pipe';
import { changeSeverity } from '../compare-severity';
import { NAMED_CHANGES, NamedComparisonFilter } from '@api/models/dataset/data-set-comparison-dto';

@Component({
  selector: 'app-compare-named',
  imports: [
    TableModule,
    MultiSelect,
    InputText,
    Tag,
    FormsModule,
    TranslocoPipe,
    NgTemplateOutlet,
    TableSkeleton,
    CompareDeltaPipe,
    CompareValuePipe,
  ],
  templateUrl: './compare-named.html',
  styleUrl: './compare-named.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompareNamed {
  protected readonly store = inject(DataSetCompareStore);
  private readonly i18nService = inject(I18nService);

  kind = input.required<'grants' | 'programmes'>();

  protected readonly TableConstants = TableConstants;
  protected readonly changeSeverity = changeSeverity;

  protected readonly columns = computed(() =>
    this.kind() === 'grants' ? ['programme', 'projects'] : ['grants', 'projects'],
  );
  protected readonly state = computed(() => (this.kind() === 'grants' ? this.store.grants() : this.store.programmes()));
  private readonly resource = computed(() =>
    this.kind() === 'grants' ? this.store.grantsResource : this.store.programmesResource,
  );
  protected readonly data = computed(() => this.resource().value());
  protected readonly loading = computed(() => this.resource().isLoading());

  protected readonly changeOptions = computed<SelectItem<string>[]>(() => {
    this.i18nService.currentLanguage();
    return NAMED_CHANGES.map((change) => ({
      value: change,
      label: this.i18nService.instant(`dataSetCompare.organisationChange.${change}`),
    }));
  });

  protected onFilter(filter: Partial<NamedComparisonFilter>) {
    this.store.changeNamedFilter(this.kind(), filter);
  }

  protected onPage(event: TablePageEvent) {
    this.store.changePage(this.kind(), event);
  }

  protected onSort(event: object) {
    this.store.changeSort(this.kind(), event);
  }
}
