export interface Player {
  id: string;
  number: string;
}

export type CourtPositions = (Player | null)[];

export interface Sub {
  playerIn: Player;
  playerOut: Player;
  position: number;
}
