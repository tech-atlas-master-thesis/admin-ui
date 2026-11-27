import { AuditInfoDto } from '@api/models/audit-info-dto';

export interface ComparisonSideDto<T = number> {
  base: T | null;
  candidate: T | null;
  delta: number | null;
}

export interface ComparisonDataSetMetaDto {
  id: string;
  pipeline: string;
  pipelineType: string;
  pipelineName: string;
  pipelineDescription?: string;
  created?: AuditInfoDto;
  projects: number;
  organisations: number;
  technologies: number;
  grants: number;
  programmes: number;
}

export interface TermDiffDto {
  added: string[];
  removed: string[];
}

export interface TechnologyConfigChangeDto {
  short: string;
  label: string;
  field: string | null;
  change: 'added' | 'removed' | 'changed';
  anyOf: TermDiffDto;
  excluded?: TermDiffDto;
  labelBefore?: string | null;
  fieldBefore?: string | null;
}

export interface UserConfigChangeDto {
  step: string;
  key: string;
  base: string | null;
  candidate: string | null;
}

export interface TechnologyLinkRowDto {
  short: string;
  label: string;
  field: string;
  inBase: boolean;
  inCandidate: boolean;
  base: number;
  candidate: number;
  added: number;
  removed: number;
  delta: number;
  jaccard: number | null;
}

export interface FieldLinkRowDto {
  field: string;
  base: number;
  candidate: number;
  added: number;
  removed: number;
  delta: number;
  jaccard: number | null;
}

export interface BorderlineDto {
  threshold: number;
  margin: number;
  below: number;
  above: number;
}

export interface NetworkRowDto {
  short: string;
  label: string;
  field: string;
  organisations: ComparisonSideDto;
  organisationsAdded: number;
  organisationsRemoved: number;
  jaccard: number | null;
}

export interface CoverageRowDto {
  attribute: string;
  base: number;
  candidate: number;
  delta: number;
  gained: number;
  lost: number;
  changed: number;
}

export interface TransitionTableDto {
  states: string[];
  cells: { base: string; candidate: string; count: number }[];
}

export type LinkSide = 'added' | 'removed';
export type StatusStage = 'ror' | 'gleif' | 'geo' | 'precision';

export interface DataSetComparisonDto {
  computedAt: string;
  version: number;
  base: ComparisonDataSetMetaDto;
  candidate: ComparisonDataSetMetaDto;
  config: {
    thresholds: { base: number; candidate: number };
    userConfig: UserConfigChangeDto[];
    technologies: TechnologyConfigChangeDto[];
  };
  snapshots: { base: Record<string, string>; candidate: Record<string, string>; differs: boolean };
  projects: ComparisonSideDto & { counts: Partial<Record<ProjectChange, number>> };
  links: ComparisonSideDto & { added: number; removed: number };
  technologyLinks: {
    linkReasons: Record<LinkSide, Record<string, number>>;
    linkProfiles: Record<LinkSide, Record<string, number>>;
    replacements: { from: string; to: string; count: number }[];
    borderline: { base: BorderlineDto; candidate: BorderlineDto };
    dataSources: { base: Record<string, number>; candidate: Record<string, number> };
    perTechnology: TechnologyLinkRowDto[];
    perField: FieldLinkRowDto[];
  };
  organisations: {
    counts: Partial<Record<OrganisationChange, number>>;
    coverage: CoverageRowDto[];
    transitions: Record<StatusStage, TransitionTableDto>;
    organisations: ComparisonSideDto;
    geoMoves: { moved: number; flagged: number; medianKm: number | null };
  };
  grants: {
    grants: ComparisonSideDto;
    counts: Partial<Record<NamedChange, number>>;
    projects: ComparisonSideDto;
    reassigned: number;
  };
  programmes: {
    programmes: ComparisonSideDto;
    counts: Partial<Record<NamedChange, number>>;
    projects: ComparisonSideDto;
  };
  network: { perTechnology: NetworkRowDto[]; edges: ComparisonSideDto };
  findings: string[];
}

export type ProjectChange = 'entered' | 'left' | 'changed' | 'organisations';
export type OrganisationChange = 'added' | 'removed' | 'changed' | 'conflict' | 'renamed';
export type NamedChange = 'added' | 'removed' | 'changed';

export const PROJECT_CHANGES: ProjectChange[] = ['changed', 'entered', 'left', 'organisations'];
export const ORGANISATION_CHANGES: OrganisationChange[] = ['conflict', 'changed', 'added', 'removed', 'renamed'];
export const NAMED_CHANGES: NamedChange[] = ['changed', 'added', 'removed'];
export const ORGANISATION_ATTRIBUTES = [
  'ror',
  'lei',
  'firmenbuchnummer',
  'geo',
  'precision',
  'website',
  'type',
  'country_code',
  'state',
  'city',
  'postal_code',
  'street',
  'house_number',
] as const;

export interface TermHitDto {
  term: string;
  count: number;
}

export interface TechnologyMatchDto {
  score: number | null;
  passed: boolean | null;
  matches: Record<'title' | 'keywords' | 'abstract', TermHitDto[]>;
  excluded: Record<'title' | 'keywords' | 'abstract', TermHitDto[]>;
}

export interface ProjectTechnologyDiffDto {
  short: string;
  label: string;
  link: 'added' | 'removed' | 'unchanged' | 'none';
  reason: string | null;
  base: TechnologyMatchDto | null;
  candidate: TechnologyMatchDto | null;
  newTerms: string[];
  lostTerms: string[];
}

export interface ProjectTextDto {
  title: string | null;
  keywords: string[];
  abstract: string | null;
}

export interface ProjectComparisonRowDto {
  key: string;
  dataSource: string;
  externalId: string;
  title: string;
  change: ProjectChange;
  added: string[];
  removed: string[];
  technologiesBase: string[];
  technologiesCandidate: string[];
  organisationsAdded: string[];
  organisationsRemoved: string[];
  technologies: ProjectTechnologyDiffDto[];
  maxScoreDelta: number;
  text: ProjectTextDto;
  textChanged: ('title' | 'keywords' | 'abstract')[];
  textBase: Partial<ProjectTextDto> | null;
}

export interface AttributeDiffDto {
  change: 'gained' | 'lost' | 'changed';
  base: unknown;
  candidate: unknown;
}

export interface OrganisationMatchSummaryDto {
  ror?: Record<string, unknown>;
  gleif?: Record<string, unknown>;
  geo?: Record<string, unknown>;
  address?: Record<string, string>;
  warnings: string[];
}

export interface OrganisationComparisonRowDto {
  key: string;
  name: string;
  nameBase: string | null;
  nameCandidate: string | null;
  identity: 'name' | 'alias' | 'added' | 'removed';
  change: OrganisationChange;
  changedAttributes: string[];
  conflicts: string[];
  attributes: Record<string, AttributeDiffDto>;
  geoDistanceKm: number | null;
  geoFlag: boolean;
  statusBase: Record<StatusStage, string>;
  statusCandidate: Record<StatusStage, string>;
  projects: ComparisonSideDto;
  type: string | null;
  matchBase: OrganisationMatchSummaryDto | null;
  matchCandidate: OrganisationMatchSummaryDto | null;
}

export interface NamedComparisonRowDto {
  key: string;
  name: string;
  change: NamedChange;
  changedAttributes: string[];
  attributes: Record<string, { base: unknown; candidate: unknown }>;
  base: Record<string, unknown> | null;
  candidate: Record<string, unknown> | null;
  projectsDelta: number;
}

export interface ProjectComparisonFilter {
  change: ProjectChange[];
  technology: string[];
  dataSource: string[];
  search: string;
}

export interface OrganisationComparisonFilter {
  change: OrganisationChange[];
  attribute: string[];
  status?: { stage: StatusStage; base: string; candidate: string };
  geoFlag?: boolean;
  search: string;
}

export interface NamedComparisonFilter {
  change: NamedChange[];
  search: string;
}
