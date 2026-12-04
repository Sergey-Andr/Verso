import { beforeEach, describe, expect, it, vi } from "vitest";

const resolveNameAddress = vi.fn();
const canonicalNameById = vi.fn();
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("@/services/placeLookup", () => ({
  resolveNameAddress: (...args: unknown[]) => resolveNameAddress(...args),
  canonicalNameById: (...args: unknown[]) => canonicalNameById(...args),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
  redirect: (url: string) => redirect(url),
}));

vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({ "x-forwarded-for": "78.56.1.1", "accept-language": "uk-UA" }),
}));

vi.mock("../../../../i18n.server", () => ({
  useTranslation: async () => ({ i18n: { language: "uk" } }),
}));

const { default: NameAddress } = await import("./page");

const paramsOf = (city: string) => Promise.resolve({ city: encodeURIComponent(city) });

beforeEach(() => {
  resolveNameAddress.mockReset();
  canonicalNameById.mockReset();
  canonicalNameById.mockResolvedValue(null);
  notFound.mockClear();
  redirect.mockClear();
});

describe("адрес из одного названия", () => {
  it("находит место тем же поиском, что у сайта, и ведёт на полный адрес", async () => {
    resolveNameAddress.mockResolvedValue(598098);

    await expect(NameAddress({ params: paramsOf("Klaipeda") })).rejects.toThrow(
      /NEXT_REDIRECT/,
    );

    expect(resolveNameAddress).toHaveBeenCalledWith("Klaipeda", "uk", {
      forwardedFor: "78.56.1.1",
      acceptLanguage: "uk-UA",
    });
    expect(redirect).toHaveBeenCalledWith(
      `/uk/${encodeURIComponent("погода")}/Klaipeda/598098`,
    );
  });

  it("ведёт сразу на каноническое название найденного места", async () => {
    resolveNameAddress.mockResolvedValue(598098);
    canonicalNameById.mockResolvedValue("Клайпеда");

    await expect(NameAddress({ params: paramsOf("Klaipeda") })).rejects.toThrow(
      /NEXT_REDIRECT/,
    );

    expect(redirect).toHaveBeenCalledWith(
      `/uk/${encodeURIComponent("погода")}/${encodeURIComponent("Клайпеда")}/598098`,
    );
  });

  it("ничего не нашлось — 404", async () => {
    resolveNameAddress.mockResolvedValue(null);

    await expect(NameAddress({ params: paramsOf("Ыыыыы") })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("пустое название — 404 без поиска", async () => {
    await expect(NameAddress({ params: paramsOf("  ") })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(resolveNameAddress).not.toHaveBeenCalled();
  });
});
