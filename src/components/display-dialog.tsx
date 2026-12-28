"use client";

import { DisplaySettings } from "./display-settings";
import { Modal } from "./ui";

export function DisplayDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Accessibility" onClose={onClose}>
      <DisplaySettings />
    </Modal>
  );
}
