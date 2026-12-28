"use client";

import Link from "next/link";
import { DisplaySettings } from "./display-settings";
import { Modal } from "./ui";

export function DisplayDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Contrast and text size" onClose={onClose}>
      <DisplaySettings />
      <p className="mt-5 text-sm text-text-secondary">
        Kept in this browser. <Link href="/accessibility" className="font-semibold text-accent underline">More about accessibility</Link>
      </p>
    </Modal>
  );
}
