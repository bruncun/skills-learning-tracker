import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Card } from "./card";
import { Skeleton } from "./skeleton";

const meta = { component: Skeleton, title: "UI/Skeleton" } satisfies Meta<typeof Skeleton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { className: "h-5 w-48" } };
export const DashboardShapes: Story = {
  args: { className: "h-5 w-32" },
  render: () => (
    <div className="grid max-w-3xl gap-4 md:grid-cols-3">
      <Card className="grid min-h-52 place-items-center">
        <Skeleton className="size-28 rounded-full" />
      </Card>
      <Card className="grid content-start gap-4">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-4 w-32" />
      </Card>
      <Card className="grid grid-cols-5 gap-1">
        {Array.from({ length: 25 }, (_, index) => (
          <Skeleton className="aspect-square w-full" key={index} />
        ))}
      </Card>
    </div>
  ),
};
