import { Dialog } from "@base-ui/react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Button } from "./button";
import { EditorDrawer } from "./editor-drawer";
import { TextField } from "./text-field";

const meta = {
  component: EditorDrawer,
  title: "UI/EditorDrawer",
} satisfies Meta<typeof EditorDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  args: {
    children: <TextField id="drawer-name" label="Name" placeholder="Enter a name" />,
    footer: (
      <div className="flex justify-end gap-3">
        <Dialog.Close render={<Button variant="ghost">Cancel</Button>} />
        <Button>Save</Button>
      </div>
    ),
    onOpenChange: () => undefined,
    open: true,
    title: "Edit item",
  },
};

export const LongBody: Story = {
  args: {
    ...Open.args,
    children: (
      <div className="grid gap-4">
        {Array.from({ length: 12 }, (_, index) => (
          <TextField id={`drawer-field-${index}`} key={index} label={`Field ${index + 1}`} />
        ))}
      </div>
    ),
  },
};

export const Closed: Story = {
  args: { ...Open.args, open: false },
};
