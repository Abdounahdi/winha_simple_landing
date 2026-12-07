"use client";

import Image from "next/image";
import { images } from "@/lib/images";
import { useT } from "./I18n";
import { AIcon } from "./icons";
import ui from "./ui.module.scss";

/** Shown instead of a page's content when its data couldn't be loaded. */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useT();
  return (
    <div className={`${ui.card} ${ui.empty}`} role="alert">
      <Image src={images.mascotWondering} alt="" width={110} height={110} />
      <strong>{t.common.loadFailed}</strong>
      <span>{t.common.loadFailedText}</span>
      <button type="button" className="a-btn a-btn--dark" onClick={onRetry} style={{ marginTop: 10 }}>
        <AIcon name="arrowRight" />
        {t.common.retry}
      </button>
    </div>
  );
}
