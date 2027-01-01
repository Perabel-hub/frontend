import "@/features/perabel/shared/game-dialog.css";
import { useEffect, useRef, useState, useCallback, type CSSProperties } from "react";
import { BlockNav, DisplayPanel, type Display, type Panel } from "@/features/perabel/solo/blocks/block-nav";
import { Keyboard, RotateCcw, SlidersHorizontal, Volume2, X } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { actions, bind, bindable, defaults, INSTANT, keyName, labels, readControls, sliders, storageKey, type Binding, type Controls } from "@/features/perabel/solo/blocks/block-controls";

/** The keys and speeds stay on this device, whoever is signed in. */
export function useControls() {
  const [controls, setControls] = useState(defaults);
  useEffect(() => {
    let active = true;
    void Promise.resolve(readControls()).then(value => { if (active) setControls(value); });
    return () => { active = false; };
  }, []);
  const save = useCallback((value: Controls) => {
    localStorage.setItem(storageKey, JSON.stringify(value));
    setControls(value);
  }, []);
  return { controls, save };
}

export function BlockSettings({ close, preview, settings, panel, switchPanel, ...display }: Display & {
  panel: Panel;
  switchPanel: (panel: Panel) => void;
  close: () => void;
  preview: (volume: number) => void;
  settings: ReturnType<typeof useControls>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [controls, setDraft] = useState(settings.controls);
  const [failed, setFailed] = useState(false);
  function reset() {
    setCapture(null);
    const { volume, music, ambience } = panel === "sound" ? defaults : controls;
    setDraft({ ...(panel === "sound" ? controls : defaults), volume, music, ambience });
  }
  function confirm() {
    try { settings.save(controls); close(); }
    catch { setFailed(true); }
  }
  const [capture, setCapture] = useState<Binding | null>(null);
  const [invalid, setInvalid] = useState(false);
  const t = useTranslation();
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  function slider(name: keyof typeof sliders) {
    const { label, hint, min, max, step } = sliders[name], value = controls[name];
    const shown = name === "speed" && value >= INSTANT ? "∞" : value + " " + (["volume", "ambience", "music"].includes(name) ? "%" : name === "speed" ? t("칸/초") : "ms");
    return <label key={name}>
      <span>{t(label)}<b>{shown}</b></span>
      <input type="range" aria-label={t(label)} min={min} max={max} step={step} value={value} style={{ "--part": (value - min) / (max - min) } as CSSProperties}
        aria-valuetext={shown === "∞" ? t("바닥까지 바로") : shown}
        onChange={event => setDraft({ ...controls, [name]: event.target.valueAsNumber })}
        onPointerUp={name === "volume" ? event => preview(event.currentTarget.valueAsNumber) : undefined} />
      <small>{t(hint)}</small>
    </label>;
  }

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
        setDraft({ ...controls, keys: bind(controls.keys, capture, event.code) });
        setCapture(null);
      }}>
      <header><strong id="block-settings-title">{t("게임 설정")}</strong>
        <button type="button" aria-label={t("닫기")} onClick={close}><X size={19} /></button>
      </header>
      <BlockNav active={panel} open={switchPanel} />
      <section key={panel}>
        {panel === "keys" ? <>
          <div className="block-keyboard">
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
            {capture && <p role="status">{t(invalid ? "사용할 수 없는 키예요. 다른 키를 눌러 주세요." : "새 키를 누르세요. Esc로 취소할 수 있어요.")}</p>}
          </div>
          <div className="block-sliders">
            <h3><SlidersHorizontal size={18} />{t("반응 속도")}</h3>
            {(["das", "arr", "speed"] as const).map(slider)}
          </div>
        </> : panel === "sound" ? <div className="block-sliders">
          <h3><Volume2 size={18} />{t("소리")}</h3>
          {slider("music")}
          {slider("volume")}
          {slider("ambience")}
        </div> : <DisplayPanel panel={panel} {...display} />}
      </section>
      {failed && <p role="alert">{t("설정을 저장하지 못했어요.")}</p>}
      <footer>
        <button type="button" hidden={panel === "view" || panel === "theme"} onClick={reset}><RotateCcw size={15} />{t("기본값 복원")}</button>
        <button type="button" className="primary-button" onClick={confirm}>{t("확인")}</button>
      </footer>
    </dialog>
  );
}
