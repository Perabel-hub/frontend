import { useTranslation } from "@/features/i18n/language-provider";
import { GAME_OPTIONS, isSwitch, optionValue } from "@/features/perabel/shared/game-options";
import type { GameOptions, GameType } from "@/features/perabel/shared/types";

/** The settings of one game, for a form that is read with `readOptionForm`. */
export function GameOptionFields({ type, options }: { type: GameType; options?: GameOptions }) {
  const t = useTranslation();
  const all = GAME_OPTIONS[type].filter((option) => !option.placed), switches = all.filter(isSwitch);
  return (
    <div className="game-option-fields">
      {all.filter((option) => !isSwitch(option)).map((option) => (
        <label key={option.key}>{t(option.label)}
          <select name={`option-${option.key}`} defaultValue={String(optionValue(option, options))}>
            {option.choices.map(([value, name]) => <option key={String(value)} value={String(value)}>{t(name)}</option>)}
          </select>
          {option.note && <small>{t(option.note)}</small>}
        </label>
      ))}
      {switches.length > 0 && (
        <div className="gomoku-switch-group">
          {switches.map((option) => (
            <label key={option.key} className="gomoku-setting-switch">
              <span>{t(option.label)}{option.note && <small>{t(option.note)}</small>}</span>
              <input type="checkbox" role="switch" name={`option-${option.key}`} defaultChecked={optionValue(option, options) === true} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
