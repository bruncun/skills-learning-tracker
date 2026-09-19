import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { PageContainer } from "./page-container";

const meta = { component: PageContainer, title: "UI/PageContainer" } satisfies Meta<
  typeof PageContainer
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Page: Story = { args: { children: "Page width", width: "page" } };
export const Content: Story = { args: { children: "Content width", width: "content" } };
export const Detail: Story = { args: { children: "Detail width", width: "detail" } };
