import { inject } from '@angular/core';
import { Api } from '../api';
import { HttpClient } from '@angular/common/http';
import { PaginatorState } from '@openng/optimus-ui/paginator';
import { SortMeta } from '@openng/optimus-ui/api';
import { FilterUtil } from '@shared/util/filter';
import { PaginatedListDto } from '@api/models/paginated-list-dto';
import { SortUtil } from '@shared/util/sort';
import { TableConstants } from '@shared/contants/table.constants';
import { DatasetsFilterDto } from '@api/models/dataset/datasets-filter-dto';
import { DataSetObjectBase } from '@api/models/dataset/data-set-object-base';
import { DataSetDto } from '@api/models/dataset/data-set-dto';
import { DataSetObjectType } from '@api/models/dataset/data-set-object-type';
import { API_BASE_URL } from '@api/service/api-base-url.token';
import {
  DataSetComparisonDto,
  NamedComparisonFilter,
  NamedComparisonRowDto,
  OrganisationComparisonFilter,
  OrganisationComparisonRowDto,
  ProjectComparisonFilter,
  ProjectComparisonRowDto,
} from '@api/models/dataset/data-set-comparison-dto';

type QueryParams = Record<string, string | number | boolean | (string | number | boolean)[]>;

export class DataSetsApi extends Api {
  protected readonly httpClient = inject(HttpClient);
  protected readonly baseUrl = inject(API_BASE_URL);

  getDataSets(pagination: PaginatorState, filter: DatasetsFilterDto, sort: SortMeta[]) {
    const filterObject = FilterUtil.getFilter(filter) as Record<string, unknown>;
    return this.get<PaginatedListDto<DataSetDto>>('/datasets', {
      params: {
        sort: SortUtil.getSortString(sort),
        ...filterObject,
        offset: pagination.first ?? TableConstants.INITIAL_OFFSET,
        limit: pagination.rows ?? TableConstants.INITIAL_LIMIT,
      },
    });
  }

  getDataSet(dataSetId: string) {
    return this.get<DataSetDto>(`/datasets/${dataSetId}`);
  }

  updateDataSet(dataSetId: string, dataSet: DataSetDto) {
    return this.put<DataSetDto>(`/datasets/${dataSetId}`, dataSet);
  }

  deleteDataSet(dataSetId: string) {
    return this.delete<DataSetDto>(`/datasets/${dataSetId}`);
  }

  getDataSetObject(
    dataSetId: string,
    object: DataSetObjectType,
    pagination: PaginatorState,
    search: string | undefined,
    sort: SortMeta[] = [],
    includeData?: boolean,
  ) {
    const searchFilter = search !== undefined ? { search } : Object.create(null);
    return this.get<PaginatedListDto<DataSetObjectBase>>(`/datasets/${dataSetId}/${object}`, {
      params: {
        sort: SortUtil.getSortString(sort),
        ...searchFilter,
        includeData: includeData ?? false,
        offset: pagination.first ?? TableConstants.INITIAL_OFFSET,
        limit: pagination.rows ?? TableConstants.INITIAL_LIMIT,
      },
    });
  }

  exportDataSetFull(dataSetId: string) {
    return this.getFile(`/datasets/${dataSetId}/export`);
  }

  exportDataSetObjects(
    dataSetId: string,
    object: DataSetObjectType,
    search: string | undefined,
    includeData?: boolean,
  ) {
    const searchFilter = search !== undefined ? { search } : Object.create(null);
    return this.getFile(`/datasets/${dataSetId}/${object}/export`, {
      params: {
        ...searchFilter,
        includeData: includeData ?? false,
      },
    });
  }

  getComparison(base: string, candidate: string) {
    return this.get<DataSetComparisonDto>('/datasets/compare', { params: { base, candidate } });
  }

  deleteComparison(base: string, candidate: string) {
    return this.delete<unknown>('/datasets/compare', { params: { base, candidate } });
  }

  getComparisonProjects(
    base: string,
    candidate: string,
    pagination: PaginatorState,
    filter: ProjectComparisonFilter,
    sort: SortMeta[],
  ) {
    return this.get<PaginatedListDto<ProjectComparisonRowDto>>('/datasets/compare/projects', {
      params: {
        ...this.comparisonParams(base, candidate, pagination, sort, filter.search),
        change: filter.change,
        technology: filter.technology,
        dataSource: filter.dataSource,
      },
    });
  }

  getComparisonOrganisations(
    base: string,
    candidate: string,
    pagination: PaginatorState,
    filter: OrganisationComparisonFilter,
    sort: SortMeta[],
  ) {
    const params: QueryParams = {
      ...this.comparisonParams(base, candidate, pagination, sort, filter.search),
      change: filter.change,
      attribute: filter.attribute,
    };
    if (filter.status) {
      params['statusStage'] = filter.status.stage;
      params['statusBase'] = filter.status.base;
      params['statusCandidate'] = filter.status.candidate;
    }
    if (filter.geoFlag !== undefined) {
      params['geoFlag'] = filter.geoFlag;
    }
    return this.get<PaginatedListDto<OrganisationComparisonRowDto>>('/datasets/compare/organisations', { params });
  }

  getComparisonNamed(
    kind: 'grants' | 'programmes',
    base: string,
    candidate: string,
    pagination: PaginatorState,
    filter: NamedComparisonFilter,
    sort: SortMeta[],
  ) {
    return this.get<PaginatedListDto<NamedComparisonRowDto>>(`/datasets/compare/${kind}`, {
      params: { ...this.comparisonParams(base, candidate, pagination, sort, filter.search), change: filter.change },
    });
  }

  getComparisonReport(base: string, candidate: string, appendix: boolean) {
    return this.getFile('/datasets/compare/report', { params: { base, candidate, appendix } });
  }

  private comparisonParams(
    base: string,
    candidate: string,
    pagination: PaginatorState,
    sort: SortMeta[],
    search: string,
  ): QueryParams {
    const params: QueryParams = {
      base,
      candidate,
      offset: pagination.first ?? TableConstants.INITIAL_OFFSET,
      limit: pagination.rows ?? TableConstants.INITIAL_LIMIT,
    };
    if (sort.length) {
      params['sort'] = SortUtil.getSortString(sort);
    }
    if (search) {
      params['search'] = search;
    }
    return params;
  }
}
