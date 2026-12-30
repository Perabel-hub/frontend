import "@/features/perabel/shared/game-dialog.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Keyboard, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import { actions, bind, bindable, defaults, keyName, labels, readControls, sliders, storageKey, type Controls } from "@/features/perabel/solo/blocks/block-controls";

let current: Controls | undefined;
const changed = "perabel:blocks-controls-change";
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}
export function useControls() {
  return useSyncExternalStore(subscribe, () => current ??= readControls(), () => defaults);
}
function save(controls: Controls) {
  current = controls;
  try { localStorage.setItem(storageKey, JSON.stringify(controls)); } catch { /* Keep settings in memory. */ }
  window.dispatchEvent(new Event(changed));
}

export function BlockSettings({ close, preview }: { close: () => void; preview: (volume: number) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const controls = useControls();
  const [capture, setCapture] = useState<BlockAction | null>(null);
  const [invalid, setInvalid] = useState(false);
  const t = useTranslation();
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  return (
    <dialog className="block-settings" aria-labelledby="block-settings-title" ref={dialog}
      onCancel={event => { event.preventDefault(); close(); }}
      onKeyDown={event => {
        if (!capture || event.code === "Tab") return;
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat) return;
        if (event.code === "Escape") return setCapture(null);
        if (event.ctrlKey || event.altKey || event.metaKey || !bindable(event.code)) return setInvalid(true);
        save({ ...controls, keys: bind(controls.keys, capture, event.code) });
        setCapture(null);
      }}>
      <header><strong id="block-settings-title">{t("게임 설정")}</strong>
        <button type="button" aria-label={t("닫기")} onClick={close}><X size={19} /></button>
      </header>
      <section>
        <h3><Keyboard size={18} />{t("키 설정")}</h3>
        <div className="block-bindings">
          {actions.map(action => (
            <button type="button" key={action} aria-pressed={capture === action}
              onBlur={() => setCapture(null)}
              onClick={() => { setInvalid(false); setCapture(action === capture ? null : action); }}>
              {t(labels[action])}<kbd>{capture === action ? "…" : keyName(controls.keys[action])}</kbd>
            </button>
          ))}
        </div>
        <p role="status">{t(capture ? invalid ? "사용할 수 없는 키예요. 다른 키를 눌러 주세요." : "새 키를 누르세요. Esc로 취소할 수 있어요." : "이미 쓰는 키를 선택하면 두 키가 서로 바뀌어요.")}</p>
        <h3><SlidersHorizontal size={16} />{t("반응 속도 및 소리")}</h3>
        {(Object.keys(sliders) as (keyof typeof sliders)[]).map(name => {
          const { label, hint, min, max, step } = sliders[name];
          const unit = name === "volume" ? "%" : name === "speed" ? t("칸/초") : "ms";
          return <label key={name}>
            <span>{t(label)}<small>{t(hint)}</small></span>
            <input type="range" aria-label={t(label)} min={min} max={max} step={step} value={controls[name]}
              aria-valuetext={controls[name] + " " + unit}
              onChange={event => save({ ...controls, [name]: event.target.valueAsNumber })}
              onPointerUp={name === "volume" ? event => preview(event.currentTarget.valueAsNumber) : undefined} />
            <b>{controls[name]} {unit}</b>
          </label>;
        })}
      </section>
      <footer>
        <button type="button" onClick={() => save(defaults)}><RotateCcw size={15} />{t("기본값 복원")}</button>
        <button type="button" className="primary-button" onClick={close}>{t("완료")}</button>
      </footer>
    </dialog>
  );
}
