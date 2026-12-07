"use client";

import { useT } from "./I18n";
import { AIcon } from "./icons";
import styles from "./SaveBar.module.scss";

/** Slides up from the bottom when a form has unsaved changes. */
export function SaveBar({ dirty, saving, onSave, onDiscard }: { dirty: boolean; saving: boolean; onSave: () => void; onDiscard: () => void }) {
  const { t } = useT();
  return (
    <div className={styles.bar} data-open={dirty || saving || undefined} inert={!(dirty || saving)}>
      <p>
        <span className={styles.dot} />
        {t.common.unsaved}
      </p>
      <div>
        <button type="button" className="a-btn a-btn--ghost" onClick={onDiscard} disabled={saving}>
          {t.common.discard}
        </button>
        <button type="button" className="a-btn a-btn--primary" onClick={onSave} disabled={saving}>
          {saving ? <span className={styles.spinner} /> : <AIcon name="check" />}
          {saving ? t.common.saving : t.common.save}
        </button>
      </div>
    </div>
  );
}
