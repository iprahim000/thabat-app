// Reference list compiled by the developer; requires human review.

import { PROPHETS_LIST } from './namesData.mjs';

export interface ProphetNameEntry {
  id: string;
  nameAr: string;
  variants: string[];
  note?: string;
}

export const PROPHET_NAMES: ProphetNameEntry[] = PROPHETS_LIST as ProphetNameEntry[];
