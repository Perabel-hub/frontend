import { gameDetails } from '@/features/perabel/shared/game-catalog';
import type { GameType } from '@/features/perabel/shared/types';
export function GameChoiceIcon({type,size=24}:{type:GameType;size?:number}) {
  const Icon=gameDetails(type).icon;
  return <Icon size={size}/>;
}
