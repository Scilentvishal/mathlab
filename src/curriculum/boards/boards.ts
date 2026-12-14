import type { Board } from '../schema';

/**
 * Boards supported by the architecture. Chapter inventory is shared; per-board mapping status
 * is tracked on each chapter. NO mapping has been verified against an official syllabus document yet.
 * To verify: compare with the board's published syllabus, then set mappingStatus to 'verified'
 * and fill syllabusSource (see docs/DEVELOPER_GUIDE.md).
 */
export const BOARDS: readonly Board[] = [
  { id: 'cbse', name: 'CBSE / NCERT', mappingStatus: 'unverified' },
  { id: 'maharashtra', name: 'Maharashtra State Board', mappingStatus: 'unverified' },
];

export const DEFAULT_BOARD_ID = 'cbse';

