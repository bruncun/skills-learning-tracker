import type { Instrumentation } from "next";

/** Server errors nothing else caught. The route is its pattern, never the address someone visited. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, { routePath }) => {
  const { sendReport } = await import("./lib/report-server");
  await sendReport(error, `answer ${routePath}`);
};
