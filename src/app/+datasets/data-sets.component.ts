import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { TableFilterEvent, TableModule, TablePageEvent } from '@openng/optimus-ui/table';
import { TableConstants } from '@shared/contants/table.constants';
import { DataSetsStore } from './data-sets.store';
import { TranslocoPipe } from '@jsverse/transloco';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { AuditPanel } from '@shared/info-panel/audit-info-panel/audit-panel.component';
import { Router, RouterLink } from '@angular/router';
import { PipelineFilterDto } from '@api/models/pipeline/pipeline-filter-dto';
import { PipelinesStore } from '../+pipelines/pipelines.store';
import { SelectItem } from '@openng/optimus-ui/api';
import { I18nService } from '@shared/i18n/i18n-service';
import { AuthorizationPipe } from '@shared/auth/authorization.pipe';
import { AuthRole } from '@shared/auth/auth-roles';
import { DataSetDto } from '@api/models/dataset/data-set-dto';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { tap } from 'rxjs';

@Component({
  selector: 'app-datasets',
  imports: [TableModule, TranslocoPipe, MultiSelect, FormsModule, Button, AuditPanel, RouterLink, AuthorizationPipe],
  templateUrl: './data-sets.component.html',
  styleUrl: './data-sets.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataSetsComponent {
  protected readonly TableConstants = TableConstants;
  protected readonly AuthRole = AuthRole;

  protected readonly dataSetsStore = inject(DataSetsStore);
  protected readonly pipelinesStore = inject(PipelinesStore);

  private readonly i18nService = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  protected readonly selectedDataSets = signal<DataSetDto[]>([]);

  typeOptions = computed<SelectItem<string>[]>(
    () =>
      this.pipelinesStore
        .pipelineTypes()
        ?.map((type) => ({ value: type.type, label: this.i18nService.localised(type.displayName, type.type) })) ?? [],
  );

  protected onFilter(event: TableFilterEvent) {
    this.dataSetsStore.changeFilter(event.filters as PipelineFilterDto);
  }

  protected onSort(event: object) {
    this.dataSetsStore.changeSort(event);
  }

  protected onPage(event: TablePageEvent) {
    this.dataSetsStore.changePage(event);
  }

  protected onSetDataSetActive(dataSet: DataSetDto, active: boolean) {
    this.dataSetsStore
      .toggleDataSetActive$(dataSet, active)
      .pipe(
        tap(() => this.dataSetsStore.reload()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  protected onDeleteDataSet(dataSet: DataSetDto) {
    this.dataSetsStore
      .deleteDataSet$(dataSet)
      .pipe(
        tap(() => this.dataSetsStore.reload()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  protected onSelectionChange(selection: DataSetDto[]) {
    this.selectedDataSets.set(selection.slice(-2));
  }

  protected onCompare() {
    const [first, second] = this.selectedDataSets();
    if (!first || !second) {
      return;
    }
    const [base, candidate] = this.createdAt(first) <= this.createdAt(second) ? [first, second] : [second, first];
    this.router.navigate(['/', 'datasets', 'compare'], { queryParams: { base: base.id, candidate: candidate.id } });
  }

  private createdAt(dataSet: DataSetDto) {
    return dataSet.created?.at ? new Date(dataSet.created.at).toISOString() : dataSet.id;
  }
}
