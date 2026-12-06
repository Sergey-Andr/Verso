import { beforeEach, describe, expect, it, vi } from "vitest";

const placePointById = vi.fn();

vi.mock("@/services/placeLookup", () => ({
  placePointById: (...args: unknown[]) => placePointById(...args),
}));

const { resolveInvite } = await import(
  "@/app/(components)/Invite/resolveInvite"
);

const points: Record<number, { lat: number; lon: number }> = {
  598098: { lat: 55.71667, lon: 21.11667 },
  703448: { lat: 50.45466, lon: 30.5238 },
};

describe("точка места приглашения берётся по номеру", () => {
  beforeEach(() => {
    placePointById.mockReset();
    placePointById.mockImplementation(async (id: number) => points[id] ?? null);
  });

  it("обе стороны получают точные координаты места из GeoNames", async () => {
    const invite = await resolveInvite(
      {
        sender: { cityLabel: "Клайпеда", geonameId: 598098 },
        other: {
          cityLabel: "Київ",
          geonameId: 703448,
          caption: "мама",
          category: "family",
        },
      },
      "uk",
    );
    expect(invite).toEqual({
      sender: { cityLabel: "Клайпеда", geonameId: 598098, ...points[598098] },
      other: {
        cityLabel: "Київ",
        geonameId: 703448,
        caption: "мама",
        category: "family",
        ...points[703448],
      },
    });
    expect(placePointById).toHaveBeenCalledWith(598098, "uk");
  });

  it("неизвестный номер отправителя — приглашения нет", async () => {
    expect(
      await resolveInvite(
        { sender: { cityLabel: "A", geonameId: 1 }, other: null },
        "uk",
      ),
    ).toBe(null);
  });

  it("неизвестный номер второго места — остаётся один отправитель", async () => {
    const invite = await resolveInvite(
      {
        sender: { cityLabel: "Клайпеда", geonameId: 598098 },
        other: { cityLabel: "B", geonameId: 2 },
      },
      "uk",
    );
    expect(invite?.other).toBe(null);
    expect(invite?.sender.lat).toBe(points[598098].lat);
  });
});
