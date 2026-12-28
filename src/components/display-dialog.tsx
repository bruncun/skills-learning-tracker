"use client";

import Link from "next/link";
import { DisplaySettings } from "./display-settings";
import { Modal } from "./ui";

export function DisplayDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Accessibility" onClose={onClose}>
      <DisplaySettings />
      <p className="mt-5 text-sm text-text-secondary">
        Kept in this browser. <Link href="/accessibility" className="font-semibold text-accent underline">What works, and what doesn&apos;t yet</Link>
      </p>
    </Modal>
  );
}
