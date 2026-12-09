import type { FeatureCollection, Geometry } from 'geojson';

export type GeographyQuery = { state?: string; lga?: string; ward?: string };
export type GeographyItem = {
  id: string; name: string; expected: number; boundaryAvailable: boolean;
  coordinates?: [number, number] | null; locationStatus?: string; registeredVoters?: number;
};
export type GeographyResponse = {
  level: 'states' | 'lgas' | 'wards' | 'pus';
  selection: { state?: string; lga?: string; ward?: string };
  items: GeographyItem[];
  boundaries: FeatureCollection<Geometry>;
  bbox: number[] | null;
  breadcrumbs: { label: string; query: GeographyQuery }[];
  totalExpected: number;
  source: string;
};
