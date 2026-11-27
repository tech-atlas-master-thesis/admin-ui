import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { TableModule, TablePageEvent } from '@openng/optimus-ui/table';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { SelectItem } from '@openng/optimus-ui/api';
import { TableConstants } from '@shared/contants/table.constants';
import { TableSkeleton } from '@shared/table/table-skeleton/table-skeleton';
import { I18nService } from '@shared/i18n/i18n-service';
import { NgTemplateOutlet } from '@angular/common';
import { DataSetCompareStore } from '../data-set-compare.store';
import {
  PROJECT_CHANGES,
  ProjectComparisonFilter,
  ProjectComparisonRowDto,
  TechnologyMatchDto,
} from '@api/models/dataset/data-set-comparison-dto';
import { changeSeverity, reasonKey } from '../compare-severity';
import { CompareProjectText } from '../compare-project-text/compare-project-text';

@Component({
  selector: 'app-compare-projects',
  imports: [
    TableModule,
    MultiSelect,
    InputText,
    Tag,
    Button,
    Popover,
    Tooltip,
    CompareProjectText,
    FormsModule,
    TranslocoPipe,
    TableSkeleton,
    NgTemplateOutlet,
  ],
  templateUrl: './compare-projects.html',
  styleUrl: './compare-projects.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompareProjects {
  protected readonly store = inject(DataSetCompareStore);
  private readonly i18nService = inject(I18nService);

  protected readonly TableConstants = TableConstants;
  protected readonly changeSeverity = changeSeverity;
  protected readonly reasonKey = reasonKey;
  protected readonly fields = ['title', 'keywords', 'abstract'] as const;

  private readonly textPopover = viewChild.required<Popover>('textPopover');
  protected readonly textRow = signal<ProjectComparisonRowDto | undefined>(undefined);

  protected readonly state = this.store.projects;
  protected readonly data = computed(() => this.store.projectsResource.value());
  protected readonly loading = computed(() => this.store.projectsResource.isLoading());

  protected readonly changeOptions = computed<SelectItem<string>[]>(() => {
    this.i18nService.currentLanguage();
    return PROJECT_CHANGES.map((change) => ({
      value: change,
      label: this.i18nService.instant(`dataSetCompare.projectChange.${change}`),
    }));
  });

  protected readonly technologyOptions = computed<SelectItem<string>[]>(
    () =>
      this.store.comparison()?.technologyLinks.perTechnology.map((row) => ({
        value: row.short,
        label: row.label ?? row.short,
      })) ?? [],
  );

  protected readonly dataSourceOptions = computed<SelectItem<string>[]>(() => {
    const sources = this.store.comparison()?.technologyLinks.dataSources;
    const names = new Set([...Object.keys(sources?.base ?? {}), ...Object.keys(sources?.candidate ?? {})]);
    return [...names].sort().map((name) => ({ value: name, label: name }));
  });

  protected readonly labels = computed(
    () =>
      new Map(this.store.comparison()?.technologyLinks.perTechnology.map((row) => [row.short, row.label ?? row.short])),
  );

  protected onFilter(filter: Partial<ProjectComparisonFilter>) {
    this.store.changeProjectFilter(filter);
  }

  protected onPage(event: TablePageEvent) {
    this.store.changePage('projects', event);
  }

  protected onSort(event: object) {
    this.store.changeSort('projects', event);
  }

  protected hits(match: TechnologyMatchDto | null, field: (typeof this.fields)[number]) {
    return match?.matches[field] ?? [];
  }

  protected unchanged(row: ProjectComparisonRowDto) {
    const base = new Set(row.technologiesBase);
    return row.technologiesCandidate.filter((short) => base.has(short));
  }

  protected showText(event: Event, row: ProjectComparisonRowDto) {
    this.textRow.set(row);
    this.textPopover().toggle(event);
  }
}
