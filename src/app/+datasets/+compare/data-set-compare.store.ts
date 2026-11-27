import { patchState, signalStore, withComputed, withMethods, withProps, withState } from '@ngrx/signals';
import { computed, inject, resource } from '@angular/core';
import { firstValueFrom, of } from 'rxjs';
import { PaginatorState } from '@openng/optimus-ui/paginator';
import { SortMeta } from '@openng/optimus-ui/api';
import { DataSetsApi } from '@api/service/data-sets-api';
import { TableConstants } from '@shared/contants/table.constants';
import { SortUtil } from '@shared/util/sort';
import {
  NamedComparisonFilter,
  OrganisationComparisonFilter,
  ProjectComparisonFilter,
} from '@api/models/dataset/data-set-comparison-dto';

export type ComparisonTable = 'projects' | 'organisations' | 'grants' | 'programmes';

interface TableState<F> {
  pagination: PaginatorState;
  filter: F;
  sort: SortMeta[];
}

interface DataSetCompareState {
  base: string | undefined;
  candidate: string | undefined;
  projects: TableState<ProjectComparisonFilter>;
  organisations: TableState<OrganisationComparisonFilter>;
  grants: TableState<NamedComparisonFilter>;
  programmes: TableState<NamedComparisonFilter>;
}

const namedTable = (): TableState<NamedComparisonFilter> => ({
  pagination: TableConstants.INITIAL_STATE,
  filter: { change: [], search: '' },
  sort: [],
});

export const DataSetCompareStore = signalStore(
  withState<DataSetCompareState>({
    base: undefined,
    candidate: undefined,
    projects: {
      pagination: TableConstants.INITIAL_STATE,
      filter: { change: [], technology: [], dataSource: [], search: '' },
      sort: [],
    },
    organisations: {
      pagination: TableConstants.INITIAL_STATE,
      filter: { change: [], attribute: [], search: '' },
      sort: [],
    },
    grants: namedTable(),
    programmes: namedTable(),
  }),
  withProps(() => ({
    _api: inject(DataSetsApi),
  })),
  withComputed((store) => ({
    pair: computed(() => {
      const base = store.base();
      const candidate = store.candidate();
      return base && candidate && base !== candidate ? { base, candidate } : undefined;
    }),
  })),
  withProps((store) => ({
    _comparisonResource: resource({
      params: store.pair,
      loader: ({ params }) => firstValueFrom(store._api.getComparison(params.base, params.candidate)),
    }),
  })),
  // The row tables wait for the summary: the first request computes the comparison, the others read the cache.
  // computedAt is part of the key, so the tables load again after a recomputation.
  withComputed((store) => ({
    ready: computed(() => {
      const pair = store.pair();
      const comparison = store._comparisonResource.hasValue() ? store._comparisonResource.value() : undefined;
      return pair && comparison ? { ...pair, computedAt: comparison.computedAt } : undefined;
    }),
  })),
  withProps((store) => ({
    projectsResource: resource({
      params: () => {
        const pair = store.ready();
        return pair ? { ...pair, ...store.projects() } : undefined;
      },
      loader: ({ params }) =>
        firstValueFrom(
          store._api.getComparisonProjects(
            params.base,
            params.candidate,
            params.pagination,
            params.filter,
            params.sort,
          ),
        ),
    }),
    organisationsResource: resource({
      params: () => {
        const pair = store.ready();
        return pair ? { ...pair, ...store.organisations() } : undefined;
      },
      loader: ({ params }) =>
        firstValueFrom(
          store._api.getComparisonOrganisations(
            params.base,
            params.candidate,
            params.pagination,
            params.filter,
            params.sort,
          ),
        ),
    }),
    grantsResource: resource({
      params: () => {
        const pair = store.ready();
        return pair ? { ...pair, ...store.grants() } : undefined;
      },
      loader: ({ params }) =>
        firstValueFrom(
          store._api.getComparisonNamed(
            'grants',
            params.base,
            params.candidate,
            params.pagination,
            params.filter,
            params.sort,
          ),
        ),
    }),
    programmesResource: resource({
      params: () => {
        const pair = store.ready();
        return pair ? { ...pair, ...store.programmes() } : undefined;
      },
      loader: ({ params }) =>
        firstValueFrom(
          store._api.getComparisonNamed(
            'programmes',
            params.base,
            params.candidate,
            params.pagination,
            params.filter,
            params.sort,
          ),
        ),
    }),
  })),
  withComputed((store) => ({
    comparison: computed(() => store._comparisonResource.value()),
    loading: computed(() => store._comparisonResource.isLoading()),
    error: computed(() => store._comparisonResource.error()),
  })),
  withMethods((store) => {
    function setPair(base?: string, candidate?: string) {
      patchState(store, { base, candidate });
    }

    function reload() {
      store._comparisonResource.reload();
    }

    function changePage(table: ComparisonTable, pagination: PaginatorState) {
      patchState(store, (state) => ({ [table]: { ...state[table], pagination } }));
    }

    function changeSort(table: ComparisonTable, sort: object) {
      if (!SortUtil.isMultiSort(sort)) {
        return;
      }
      patchState(store, (state) => ({ [table]: { ...state[table], sort: sort.multisortmeta } }));
    }

    function changeProjectFilter(filter: Partial<ProjectComparisonFilter>) {
      patchState(store, (state) => ({
        projects: {
          ...state.projects,
          pagination: { ...state.projects.pagination, first: 0 },
          filter: { ...state.projects.filter, ...filter },
        },
      }));
    }

    function changeOrganisationFilter(filter: Partial<OrganisationComparisonFilter>) {
      patchState(store, (state) => ({
        organisations: {
          ...state.organisations,
          pagination: { ...state.organisations.pagination, first: 0 },
          filter: { ...state.organisations.filter, ...filter },
        },
      }));
    }

    function changeNamedFilter(table: 'grants' | 'programmes', filter: Partial<NamedComparisonFilter>) {
      patchState(store, (state) => ({
        [table]: {
          ...state[table],
          pagination: { ...state[table].pagination, first: 0 },
          filter: { ...state[table].filter, ...filter },
        },
      }));
    }

    function report$(appendix: boolean) {
      const pair = store.pair();
      return pair ? store._api.getComparisonReport(pair.base, pair.candidate, appendix) : of(undefined);
    }

    function recompute$() {
      const pair = store.pair();
      return pair ? store._api.deleteComparison(pair.base, pair.candidate) : of(undefined);
    }

    return {
      setPair,
      reload,
      changePage,
      changeSort,
      changeProjectFilter,
      changeOrganisationFilter,
      changeNamedFilter,
      report$,
      recompute$,
    };
  }),
);
