import catalogueJson from '@/data/inecConstituencies.json';

export type ConstituencyLevel = 'senatorial' | 'federal' | 'state_assembly';
export type ElectionConstituencyType =
  | 'Senatorial'
  | 'House of Reps'
  | 'State Assembly';

export interface ConstituencySource {
  id: string;
  publisher: string;
  document: string;
  pageUrl: string;
  canonicalUrl: string;
  waybackUrl: string;
  retrievedAt: string;
  publicationDate: string | null;
  sha256: string;
}

export interface Constituency {
  id: string;
  code: string;
  level: ConstituencyLevel;
  state: string;
  name: string;
  composition: string;
  collationCentre?: string;
  /** Source key resolving to catalogue.source. */
  source: string;
}

interface ConstituencyCatalogueData {
  version: number;
  source: ConstituencySource;
  counts: Record<ConstituencyLevel, number>;
  records: Constituency[];
}

const catalogue = catalogueJson as unknown as ConstituencyCatalogueData;
const byId = new Map(catalogue.records.map(record => [record.id, record]));

export const INEC_CONSTITUENCY_CATALOGUE_VERSION = catalogue.version;
export const INEC_CONSTITUENCY_SOURCE = catalogue.source;

export function constituencyLevelForElectionType(
  type: ElectionConstituencyType,
): ConstituencyLevel {
  switch (type) {
    case 'Senatorial':
      return 'senatorial';
    case 'House of Reps':
      return 'federal';
    case 'State Assembly':
      return 'state_assembly';
  }
}

export function getConstituency(idOrCode: string): Constituency | undefined {
  return byId.get(idOrCode);
}

export function getConstituencies(options: {
  level?: ConstituencyLevel;
  state?: string;
} = {}): Constituency[] {
  const state = options.state?.trim().toLocaleLowerCase();
  return catalogue.records.filter(record =>
    (!options.level || record.level === options.level)
    && (!state || record.state.toLocaleLowerCase() === state),
  );
}

export function getConstituencyCounts(): Readonly<Record<ConstituencyLevel, number>> {
  return catalogue.counts;
}