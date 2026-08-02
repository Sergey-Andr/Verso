import { beforeEach, describe, expect, it, vi } from "vitest";

const useNetworkState = vi.fn();

vi.mock("@/utils/networkState", () => ({
  useNetworkState: () => useNetworkState(),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, string>) =>
      vars ? `${key}:${Object.values(vars).join("|")}` : key,
    i18n: { language: "uk" },
  }),
}));

const { default: OfflineNotice } = await import(
  "@/app/(components)/OfflineNotice"
);

const render = (props: Parameters<typeof OfflineNotice>[0]) =>
  OfflineNotice(props) as { props: { children: unknown[] } } | null;

const flatten = (node: unknown): string => {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(flatten).join("");
  const element = node as { props?: { children?: unknown } };
  return flatten(element.props?.children);
};

const FETCHED_AT = Date.now() - 60 * 60 * 1000;
const FETCHED_LONG_AGO = Date.now() - 3 * 24 * 60 * 60 * 1000;

beforeEach(() => {
  useNetworkState.mockReset();
});

describe("OfflineNotice", () => {
  it("в сети не показывается вовсе", () => {
    useNetworkState.mockReturnValue("online");

    expect(render({ fetchedAt: FETCHED_AT })).toBeNull();
  });

  it("отказ сервера подписан иначе, чем отсутствие интернета", () => {
    useNetworkState.mockReturnValue("server-down");

    const text = flatten(render({ fetchedAt: FETCHED_AT }));

    expect(text).toContain("offline.server_title");
    expect(text).not.toContain("offline.title");
  });

  it("сегодняшние данные подписаны одним временем, без даты", () => {
    useNetworkState.mockReturnValue("offline");

    const text = flatten(render({ fetchedAt: FETCHED_AT }));

    expect(text).toContain("offline.updated:");
    expect(text).not.toContain("offline.updated_full");
  });

  it("данные не сегодняшние — тогда и дата нужна", () => {
    useNetworkState.mockReturnValue("offline");

    const text = flatten(render({ fetchedAt: FETCHED_LONG_AGO }));

    expect(text).toContain("offline.updated_full");
  });

  it("без сети сообщает об этом и называет время данных", () => {
    useNetworkState.mockReturnValue("offline");

    const text = flatten(render({ fetchedAt: FETCHED_AT }));

    expect(text).toContain("offline.title");
    expect(text).toContain("offline.updated");
  });

  it("на мобильном варианте подпись короче", () => {
    useNetworkState.mockReturnValue("offline");

    const text = flatten(render({ fetchedAt: FETCHED_AT, variant: "block" }));

    expect(text).toContain("offline.updated:");
    expect(text).not.toContain("offline.updated_full");
  });

  it("данные не обновились при живой сети — своя подпись, а не молчание", () => {
    useNetworkState.mockReturnValue("online");

    const text = flatten(render({ fetchedAt: FETCHED_AT, isStale: true }));

    expect(text).toContain("offline.stale_title");
    expect(text).toContain("offline.updated");
  });

  it("свежие данные при живой сети ничего не показывают", () => {
    useNetworkState.mockReturnValue("online");

    expect(render({ fetchedAt: FETCHED_AT, isStale: false })).toBeNull();
  });

  it("без времени данных показывает хотя бы сам факт отсутствия сети", () => {
    useNetworkState.mockReturnValue("offline");

    const text = flatten(render({}));

    expect(text).toContain("offline.title");
    expect(text).not.toContain("offline.updated");
  });
});
