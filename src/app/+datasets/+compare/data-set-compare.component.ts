import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, tap } from 'rxjs';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@openng/optimus-ui/button';
import { Card } from '@openng/optimus-ui/card';
import { Message } from '@openng/optimus-ui/message';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import { Tag } from '@openng/optimus-ui/tag';
import { DatePipe, KeyValuePipe } from '@angular/common';
import { FileDownload } from '@shared/file/file-download';
import { MetricCard } from '../../+dashboard/metric-card/metric-card';
import { DataSetCompareStore } from './data-set-compare.store';
import { CompareTechnologyChart } from './compare-technology-chart/compare-technology-chart';
import {
  CompareTransitionMatrix,
  TransitionCellSelection,
} from './compare-transition-matrix/compare-transition-matrix';
import { CompareProjects } from './compare-projects/compare-projects';
import { CompareOrganisations } from './compare-organisations/compare-organisations';
import { CompareNamed } from './compare-named/compare-named';
import { CompareDeltaPipe, ComparePercentPipe } from './compare-delta.pipe';
import { changeSeverity, reasonKey } from './compare-severity';
import { LinkSide, StatusStage } from '@api/models/dataset/data-set-comparison-dto';

export type CompareTab = 'overview' | 'technologies' | 'organisations' | 'grants' | 'network';
const TABS: CompareTab[] = ['overview', 'technologies', 'organisations', 'grants', 'network'];

@Component({
  selector: 'app-data-set-compare',
  imports: [
    TranslocoPipe,
    Button,
    Card,
    Message,
    ProgressBar,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    Tag,
    RouterLink,
    DatePipe,
    KeyValuePipe,
    MetricCard,
    CompareTechnologyChart,
    CompareTransitionMatrix,
    CompareProjects,
    CompareOrganisations,
    CompareNamed,
    CompareDeltaPipe,
    ComparePercentPipe,
  ],
  templateUrl: './data-set-compare.component.html',
  styleUrl: './data-set-compare.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataSetCompareComponent {
  protected readonly store = inject(DataSetCompareStore);
  private readonly fileDownload = inject(FileDownload);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly changeSeverity = changeSeverity;
  protected readonly reasonKey = reasonKey;
  protected readonly linkSides: LinkSide[] = ['added', 'removed'];
  protected readonly stages: StatusStage[] = ['ror', 'gleif', 'geo', 'precision'];

  protected readonly selectedTab = signal<CompareTab>('overview');
  protected readonly downloading = signal(false);
  protected readonly recomputing = signal(false);

  protected readonly comparison = this.store.comparison;

  protected readonly coverage = computed(() => {
    const rows = this.comparison()?.organisations.coverage ?? [];
    return new Map(rows.map((row) => [row.attribute, row]));
  });

  protected readonly dataSources = computed(() => {
    const sources = this.comparison()?.technologyLinks.dataSources;
    if (!sources) {
      return [];
    }
    return [...new Set([...Object.keys(sources.base), ...Object.keys(sources.candidate)])].sort().map((name) => {
      const base = sources.base[name] ?? 0;
      const candidate = sources.candidate[name] ?? 0;
      return { name, base, candidate, delta: candidate - base };
    });
  });

  protected readonly snapshotRegistries = computed(() => {
    const snapshots = this.comparison()?.snapshots;
    return snapshots ? [...new Set([...Object.keys(snapshots.base), ...Object.keys(snapshots.candidate)])].sort() : [];
  });

  protected readonly labels = computed(
    () =>
      new Map(this.comparison()?.technologyLinks.perTechnology.map((row) => [row.short, row.label ?? row.short]) ?? []),
  );

  protected readonly selectedTechnologies = computed(() => this.store.projects().filter.technology);
  protected readonly selectedStatus = computed(() => this.store.organisations().filter.status);

  constructor() {
    this.activatedRoute.queryParamMap
      .pipe(
        tap((params) => {
          this.store.setPair(params.get('base') ?? undefined, params.get('candidate') ?? undefined);
          const tab = params.get('tab') as CompareTab | null;
          this.selectedTab.set(tab && TABS.includes(tab) ? tab : 'overview');
        }),
        takeUntilDestroyed(),
      )
      .subscribe();

    effect(() => {
      const tab = this.selectedTab();
      this.router.navigate([], {
        queryParams: { tab },
        queryParamsHandling: 'merge',
        relativeTo: this.activatedRoute,
        replaceUrl: true,
      });
    });
  }

  protected onTabChange(tab: string | number | undefined) {
    if (typeof tab === 'string' && TABS.includes(tab as CompareTab)) {
      this.selectedTab.set(tab as CompareTab);
    }
  }

  protected swap() {
    const pair = this.store.pair();
    if (!pair) {
      return;
    }
    this.router.navigate([], {
      queryParams: { base: pair.candidate, candidate: pair.base },
      queryParamsHandling: 'merge',
      relativeTo: this.activatedRoute,
    });
  }

  protected recompute() {
    this.recomputing.set(true);
    this.store
      .recompute$()
      .pipe(
        tap(() => this.store.reload()),
        finalize(() => this.recomputing.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  protected downloadReport(appendix: boolean) {
    this.downloading.set(true);
    this.fileDownload
      .downloadFile$(this.store.report$(appendix))
      .pipe(
        finalize(() => this.downloading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  protected toggleTechnology(short: string) {
    const selected = this.selectedTechnologies();
    this.store.changeProjectFilter({
      technology: selected.includes(short) ? selected.filter((item) => item !== short) : [...selected, short],
    });
  }

  protected filterAttribute(attribute: string) {
    this.store.changeOrganisationFilter({ attribute: [attribute] });
  }

  protected filterStatus(stage: StatusStage, cell: TransitionCellSelection) {
    const current = this.selectedStatus();
    const same = current?.stage === stage && current.base === cell.base && current.candidate === cell.candidate;
    this.store.changeOrganisationFilter({ status: same ? undefined : { stage, ...cell } });
  }

  protected statusSelection(stage: StatusStage): TransitionCellSelection | undefined {
    const status = this.selectedStatus();
    return status?.stage === stage ? status : undefined;
  }

  protected sortedEntries(record: Record<string, number> | undefined) {
    return Object.entries(record ?? {}).sort(([, a], [, b]) => b - a);
  }
}
