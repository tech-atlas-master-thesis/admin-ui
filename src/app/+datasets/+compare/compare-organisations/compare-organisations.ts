import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TableModule, TablePageEvent } from '@openng/optimus-ui/table';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Chip } from '@openng/optimus-ui/chip';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { SelectItem } from '@openng/optimus-ui/api';
import { NgTemplateOutlet } from '@angular/common';
import { TableConstants } from '@shared/contants/table.constants';
import { TableSkeleton } from '@shared/table/table-skeleton/table-skeleton';
import { I18nService } from '@shared/i18n/i18n-service';
import { DataSetCompareStore } from '../data-set-compare.store';
import { CompareValuePipe } from '../compare-delta.pipe';
import { changeSeverity } from '../compare-severity';
import {
  ORGANISATION_ATTRIBUTES,
  ORGANISATION_CHANGES,
  OrganisationComparisonFilter,
  OrganisationComparisonRowDto,
  StatusStage,
} from '@api/models/dataset/data-set-comparison-dto';

@Component({
  selector: 'app-compare-organisations',
  imports: [
    TableModule,
    MultiSelect,
    InputText,
    Tag,
    Button,
    Checkbox,
    Chip,
    FormsModule,
    TranslocoPipe,
    NgTemplateOutlet,
    TableSkeleton,
    CompareValuePipe,
  ],
  templateUrl: './compare-organisations.html',
  styleUrl: './compare-organisations.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompareOrganisations {
  protected readonly store = inject(DataSetCompareStore);
  private readonly i18nService = inject(I18nService);

  protected readonly TableConstants = TableConstants;
  protected readonly changeSeverity = changeSeverity;
  protected readonly attributes = ORGANISATION_ATTRIBUTES;
  protected readonly stages: StatusStage[] = ['ror', 'gleif', 'geo', 'precision'];
  protected readonly matchStages = ['ror', 'gleif', 'geo'] as const;

  protected readonly state = this.store.organisations;
  protected readonly data = computed(() => this.store.organisationsResource.value());
  protected readonly loading = computed(() => this.store.organisationsResource.isLoading());

  protected readonly changeOptions = computed<SelectItem<string>[]>(() => {
    this.i18nService.currentLanguage();
    return ORGANISATION_CHANGES.map((change) => ({
      value: change,
      label: this.i18nService.instant(`dataSetCompare.organisationChange.${change}`),
    }));
  });

  protected readonly attributeOptions = computed<SelectItem<string>[]>(() => {
    this.i18nService.currentLanguage();
    return ORGANISATION_ATTRIBUTES.map((attribute) => ({
      value: attribute,
      label: this.i18nService.instant(`dataSetCompare.attribute.${attribute}`),
    }));
  });

  protected onFilter(filter: Partial<OrganisationComparisonFilter>) {
    this.store.changeOrganisationFilter(filter);
  }

  protected onPage(event: TablePageEvent) {
    this.store.changePage('organisations', event);
  }

  protected onSort(event: object) {
    this.store.changeSort('organisations', event);
  }

  protected matchDetails(row: OrganisationComparisonRowDto, stage: (typeof this.matchStages)[number]) {
    return {
      base: row.matchBase?.[stage] ?? null,
      candidate: row.matchCandidate?.[stage] ?? null,
    };
  }
}
