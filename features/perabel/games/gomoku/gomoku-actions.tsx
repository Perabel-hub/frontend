import { useTranslation } from "@/features/i18n/language-provider";
import { MatchMenu } from "@/features/perabel/shared/match-menu";
import { MenuActions, type MatchAction } from "@/features/perabel/shared/match-actions";
import type { GameRoom } from "@/features/perabel/shared/types";
import { setGomokuShows, useGomokuShows } from "@/features/perabel/games/gomoku/use-gomoku-shows";
import type { GomokuPanel, GomokuPermissions } from "@/features/perabel/games/gomoku/gomoku-permissions";

type Props = {
  room: GameRoom;
  viewerId: string;
  permissions: GomokuPermissions;
  numbers: boolean;
  onNumbersChange: (numbers: boolean) => void;
  openPanel: (panel: GomokuPanel) => void;
  returnToRoom: () => Promise<void>;
  actions: MatchAction[];
};

export function GomokuActions({
  room,
  viewerId,
  permissions,
  numbers,
  onNumbersChange,
  openPanel,
  returnToRoom,
  actions,
}: Props) {
  const t = useTranslation(), shows = useGomokuShows();
  const { finished, canReturn: canReturnToRoom } = permissions;
  return (
    <MatchMenu showReturn={finished || room.hostId === viewerId} canReturn={canReturnToRoom}
      onReturn={() => { if (finished) void returnToRoom(); else openPanel("return"); }}
      options={
        <><label className="gm-display-toggle">
          <span>{t("착수 순서 표시")}</span>
          <input type="checkbox" role="switch" aria-label={t("수순 표시")} checked={numbers}
            onChange={(event) => onNumbersChange(event.target.checked)} />
        </label>
        <label className="gm-display-toggle">
          <span>{t("움직이는 연출")}</span>
          <input type="checkbox" role="switch" checked={shows} onChange={(event) => setGomokuShows(event.target.checked)} />
        </label></>
      }
    >
      <MenuActions actions={actions} />
    </MatchMenu>
  );
}
