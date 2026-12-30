import "@/features/perabel/shared/game-dialog.css";
import { useEffect, useRef, useState, useCallback } from "react";
import { Keyboard, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { actions, bind, bindable, defaults, keyName, labels, readControls, sliders, storageKey, type Binding, type Controls } from "@/features/perabel/solo/blocks/block-controls";

async function accountControls(userId: string, controls?: Controls): Promise<Controls> {
  const response = await fetch("/api/auth/block-controls", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, controls }),
  });
  if (!response.ok) throw new Error("Block settings unavailable");
  const saved = (await response.json()).controls;
  return saved ? { ...saved, keys: { ...defaults.keys, ...saved.keys } } : defaults;
}

export function useControls(userId: string | null) {
  const [controls, setControls] = useState(defaults);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const load = userId ? accountControls(userId) : Promise.resolve(readControls());
    load.then(value => {
      if (active) { setControls(value); setStatus("ready"); }
    }, () => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [userId, attempt]);
  const save = useCallback(async (value: Controls) => {
    if (userId) await accountControls(userId, value);
    else localStorage.setItem(storageKey, JSON.stringify(value));
    setControls(value);
  }, [userId]);
  return { controls, status, save, retry: () => { setStatus("loading"); setAttempt(n => n + 1); } };
}

export function BlockSettings({ close, preview, settings }: {
  close: () => void;
  preview: (volume: number) => void;
  settings: ReturnType<typeof useControls>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [controls, setDraft] = useState(settings.controls);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  async function confirm() {
    setSaving(true);
    try { await settings.save(controls); close(); }
    catch { setFailed(true); setSaving(false); }
  }
  const [capture, setCapture] = useState<Binding | null>(null);
  const [invalid, setInvalid] = useState(false);
  const t = useTranslation();
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  return (
    <dialog className="block-settings" aria-labelledby="block-settings-title" ref={dialog}
      onCancel={event => { event.preventDefault(); if (!saving) close(); }}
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
        <button type="button" disabled={saving} aria-label={t("닫기")} onClick={close}><X size={19} /></button>
      </header>
      {settings.status === "ready" ? <>
        <section inert={saving}>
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
          <h3><SlidersHorizontal size={16} />{t("반응 속도 및 소리")}</h3>
          {(Object.keys(sliders) as (keyof typeof sliders)[]).map(name => {
            const { label, hint, min, max, step } = sliders[name];
            const unit = name === "volume" ? "%" : name === "speed" ? t("칸/초") : "ms";
            return <label key={name}>
              <span>{t(label)}<small>{t(hint)}</small></span>
              <input type="range" aria-label={t(label)} min={min} max={max} step={step} value={controls[name]}
                aria-valuetext={controls[name] + " " + unit}
                onChange={event => setDraft({ ...controls, [name]: event.target.valueAsNumber })}
                onPointerUp={name === "volume" ? event => preview(event.currentTarget.valueAsNumber) : undefined} />
              <b>{controls[name]} {unit}</b>
            </label>;
          })}
        </section>
        {failed && <p role="alert">{t("설정을 저장하지 못했어요.")}</p>}
        <footer>
          <button type="button" disabled={saving} onClick={() => { setCapture(null); setDraft(defaults); }}><RotateCcw size={15} />{t("기본값 복원")}</button>
          <button type="button" className="primary-button" disabled={saving} onClick={confirm}>{t("확인")}</button>
        </footer>
      </> : <section>{settings.status === "error"
        ? <button type="button" onClick={settings.retry}>{t("설정 다시 불러오기")}</button>
        : t("불러오는 중")}</section>}
    </dialog>
  );
}
