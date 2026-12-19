"use client";

import { useEffect, useMemo, useState } from "react";
import { getTextEdits, saveTextEdits, type TextChange, type TextEdits } from "@/lib/admin/data";
import { fill } from "@/lib/admin/i18n";
import { useT } from "./I18n";
import { AIcon } from "./icons";
import { LoadError } from "./LoadError";
import { SaveBar } from "./SaveBar";
import { useToast } from "./Toast";
import list from "./Orders.module.scss";
import ui from "./ui.module.scss";
import styles from "./Translations.module.scss";

type Lang = "en" | "fr" | "ar";
const LANGS: Lang[] = ["en", "fr", "ar"];
const EDITED = "__edited";
const PAGE = 40;

/** One text of the site: its key ("hero.lead") and its default in each language. */
export type TextRow = { key: string; section: string; defaults: Record<Lang, string | undefined> };

const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g) ?? [])];
const normalize = (s: string) => s.toLocaleLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function Translations({ rows }: { rows: TextRow[] }) {
  const [saved, setSaved] = useState<TextEdits | null>(null);
  const [draft, setDraft] = useState<TextEdits | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [section, setSection] = useState(rows[0]?.section ?? "");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const toast = useToast();
  const { t } = useT();
  const tr = t.translations;

  useEffect(() => {
    setFailed(false);
    getTextEdits()
      .then((e) => {
        setSaved(e);
        setDraft(e);
      })
      .catch(() => setFailed(true));
  }, [attempt]);

  // back to the first results whenever the list changes
  useEffect(() => setShown(PAGE), [section, query]);

  const sections = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r.section, (counts.get(r.section) ?? 0) + 1);
    return [...counts];
  }, [rows]);

  const value = (lang: Lang, row: TextRow) => draft?.[lang][row.key] ?? row.defaults[lang] ?? "";
  const isEdited = (lang: Lang, key: string) => !!draft && Object.hasOwn(draft[lang], key);
  const rowEdited = (row: TextRow) => LANGS.some((l) => isEdited(l, row.key));
  const editedCount = draft ? rows.filter(rowEdited).length : 0;

  const setText = (lang: Lang, row: TextRow, text: string) =>
    setDraft((d) => {
      if (!d) return d;
      const next = { ...d[lang] };
      // typing the default back in is the same as not editing it
      if (text === row.defaults[lang]) delete next[row.key];
      else next[row.key] = text;
      return { ...d, [lang]: next };
    });

  const q = normalize(query.trim());
  const visible = rows.filter((r) => {
    if (q) return normalize(r.key).includes(q) || LANGS.some((l) => normalize(value(l, r)).includes(q));
    if (section === EDITED) return rowEdited(r);
    return r.section === section;
  });

  const changes = (): TextChange[] => {
    if (!saved || !draft) return [];
    const out: TextChange[] = [];
    for (const lang of LANGS) {
      for (const [key, text] of Object.entries(draft[lang])) if (saved[lang][key] !== text) out.push({ lang, key, value: text });
      for (const key of Object.keys(saved[lang])) if (!Object.hasOwn(draft[lang], key)) out.push({ lang, key, value: null });
    }
    return out;
  };
  const pending = changes();
  const dirty = pending.length > 0;

  const save = async () => {
    if (pending.some((c) => c.value !== null && !c.value.trim())) {
      toast(tr.emptyFields, "error");
      return;
    }
    setSaving(true);
    try {
      const e = await saveTextEdits(pending);
      setSaved(e);
      setDraft(e);
      toast(tr.saved);
    } catch {
      toast(t.common.saveFailed, "error");
    } finally {
      setSaving(false);
    }
  };

  const label = (row: TextRow) =>
    row.key
      .split(".")
      .slice(1)
      .map((p) => (/^\d+$/.test(p) ? `#${Number(p) + 1}` : p))
      .join(" › ");

  return (
    <>
      <div className={ui.head}>
        <div>
          <h1 className={ui.title}>{tr.title}</h1>
          <p className={ui.subtitle}>{tr.sub}</p>
        </div>
      </div>

      <div className={list.toolbar}>
        <label className={`${ui.affix} ${list.search}`}>
          <AIcon name="search" />
          <input className={ui.input} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr.search} aria-label={tr.searchLabel} />
        </label>
        <div className={list.tabs} role="tablist" aria-label={tr.sections}>
          {sections.map(([id, n]) => (
            <button key={id} type="button" role="tab" aria-selected={!q && section === id} onClick={() => (setSection(id), setQuery(""))} className={list.tab}>
              {tr.sectionNames[id] ?? id}
              <span className={list.tabCount}>{n}</span>
            </button>
          ))}
          <button type="button" role="tab" aria-selected={!q && section === EDITED} onClick={() => (setSection(EDITED), setQuery(""))} className={list.tab}>
            <AIcon name="check" />
            {tr.edited}
            <span className={list.tabCount} data-hot={editedCount ? true : undefined}>
              {draft ? editedCount : "–"}
            </span>
          </button>
        </div>
      </div>

      {failed && !draft ? (
        <LoadError onRetry={() => setAttempt((a) => a + 1)} />
      ) : !draft ? (
        <div className={styles.list}>
          {[0, 1, 2].map((i) => (
            <div key={i} className={ui.card}>
              <div className="skeleton" style={{ height: 16, width: 140 }} />
              <div className={styles.fields}>
                {LANGS.map((l) => (
                  <div key={l} className="skeleton" style={{ height: 70 }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className={`${ui.card} ${ui.empty}`}>
          <strong>{q ? tr.empty : tr.noneEdited}</strong>
          <p>{q ? tr.emptyText : tr.noneEditedText}</p>
        </div>
      ) : (
        <div className={styles.list}>
          <p className={styles.count}>{fill(tr.count, { n: visible.length })}</p>
          {visible.slice(0, shown).map((row) => {
            const tags = placeholders(row.defaults.en ?? "");
            return (
              <section key={row.key} className={ui.card} data-edited={rowEdited(row) || undefined}>
                <header className={styles.rowHead}>
                  {(q || section === EDITED) && <span className={styles.section}>{tr.sectionNames[row.section] ?? row.section}</span>}
                  <code className={styles.key}>{label(row) || row.key}</code>
                  {rowEdited(row) && <span className={styles.changed}>{tr.changed}</span>}
                </header>
                <div className={styles.fields}>
                  {LANGS.map((lang) => {
                    if (row.defaults[lang] === undefined) return null;
                    const text = value(lang, row);
                    const edited = isEdited(lang, row.key);
                    const id = `t-${lang}-${row.key}`;
                    return (
                      <div key={lang} className={styles.field}>
                        <div className={styles.fieldHead}>
                          <label htmlFor={id}>
                            <b>{lang.toUpperCase()}</b> {tr.langs[lang]}
                          </label>
                          {edited && (
                            <button type="button" className={styles.reset} onClick={() => setText(lang, row, row.defaults[lang]!)} aria-label={fill(tr.resetLabel, { lang: tr.langs[lang] })}>
                              <AIcon name="undo" />
                              {tr.reset}
                            </button>
                          )}
                        </div>
                        <textarea
                          id={id}
                          className={`${ui.input} ${styles.text}`}
                          value={text}
                          onChange={(e) => setText(lang, row, e.target.value)}
                          lang={lang}
                          dir={lang === "ar" ? "rtl" : "ltr"}
                          rows={Math.min(6, Math.max(1, Math.ceil(text.length / 48)))}
                          data-edited={edited || undefined}
                          aria-invalid={!text.trim() || undefined}
                        />
                        {!text.trim() && <small className={styles.error}>{tr.emptyField}</small>}
                      </div>
                    );
                  })}
                </div>
                {tags.length > 0 && <p className={styles.hint}>{fill(tr.keep, { tags: tags.join(" ") })}</p>}
              </section>
            );
          })}
          {visible.length > shown && (
            <button type="button" className={`a-btn a-btn--ghost ${styles.more}`} onClick={() => setShown((s) => s + PAGE)}>
              {fill(t.customers.more, { n: visible.length - shown })}
            </button>
          )}
        </div>
      )}

      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={() => setDraft(saved)} />
    </>
  );
}
