/** Team detail payload as returned by GET /teams/:id (kept loosely typed, as before). */
export interface TeamDetailResponse {
  success: boolean;
  team: any;
  players: any[];
  matches: any[];
  tournaments: any[];
  stats: any;
}

export type TeamTab = 'squad' | 'matches' | 'tournaments';

export type RemovePlayerHandler = (playerId: string, playerName: string) => Promise<void>;
