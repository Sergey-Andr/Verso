import { beforeEach, describe, expect, it, vi } from "vitest";

const resolveCoordinateAddress = vi.fn();
const canonicalNameById = vi.fn();
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
const permanentRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_PERMANENT_REDIRECT:${url}`);
});

vi.mock("@/services/placeLookup", () => ({
  resolveCoordinateAddress: (...args: unknown[]) => resolveCoordinateAddress(...args),
  canonicalNameById: (...args: unknown[]) => canonicalNameById(...args),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
  permanentRedirect: (url: string) => permanentRedirect(url),
}));

vi.mock("../../../../../../i18n.server", () => ({
  useTranslation: async () => ({ i18n: { language: "uk" } }),
}));

const { default: CoordinateAddress } = await import("./page");

const paramsOf = (city: string, lat: string, lon: string) =>
  Promise.resolve({ city: encodeURIComponent(city), place: lat, lon });

beforeEach(() => {
  resolveCoordinateAddress.mockReset();
  canonicalNameById.mockReset();
  canonicalNameById.mockResolvedValue(null);
  notFound.mockClear();
  permanentRedirect.mockClear();
});

describe("старый адрес с координатами", () => {
  it("постоянно перенаправляется на название и номер ближайшего места", async () => {
    resolveCoordinateAddress.mockResolvedValue(598098);

    await expect(
      CoordinateAddress({ params: paramsOf("Клайпеда", "55.7068", "21.13912") }),
    ).rejects.toThrow(/NEXT_PERMANENT_REDIRECT/);

    expect(resolveCoordinateAddress).toHaveBeenCalledWith(
      "Клайпеда",
      55.7068,
      21.13912,
      "uk",
    );
    expect(permanentRedirect).toHaveBeenCalledWith(
      `/uk/${encodeURIComponent("погода")}/${encodeURIComponent("Клайпеда")}/598098`,
    );
  });

  it("ведёт сразу на каноническое название места, без второго перенаправления", async () => {
    resolveCoordinateAddress.mockResolvedValue(598098);
    canonicalNameById.mockResolvedValue("Клайпеда");

    await expect(
      CoordinateAddress({ params: paramsOf("Klaipeda", "55.70", "21.14") }),
    ).rejects.toThrow(/NEXT_PERMANENT_REDIRECT/);

    expect(canonicalNameById).toHaveBeenCalledWith(598098, "uk");
    expect(permanentRedirect).toHaveBeenCalledWith(
      `/uk/${encodeURIComponent("погода")}/${encodeURIComponent("Клайпеда")}/598098`,
    );
  });

  it("испорченные координаты дают 404 без поиска места", async () => {
    await expect(
      CoordinateAddress({ params: paramsOf("Київ", "91", "30.52") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(resolveCoordinateAddress).not.toHaveBeenCalled();
  });

  it("место не нашлось ни в каталоге, ни у геокодера — 404", async () => {
    resolveCoordinateAddress.mockResolvedValue(null);

    await expect(
      CoordinateAddress({ params: paramsOf("Київ", "50.45", "30.52") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
