import { beforeEach, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { fetchAllPages } from "@/lib/fetch-all";

vi.mock("@/lib/api", () => ({ api: { get: vi.fn() } }));
const get = vi.mocked(api.get);

beforeEach(() => get.mockReset());

it("enchaîne les pages jusqu'à la dernière en gardant les filtres", async () => {
  get
    .mockResolvedValueOnce({ data: { data: [1, 2], links: { next: "x" } } })
    .mockResolvedValueOnce({ data: { data: [3], links: { next: null } } });

  expect((await fetchAllPages<number>("/invoices", { statut: "emise" })).data).toEqual([1, 2, 3]);
  expect(get).toHaveBeenCalledTimes(2);
  expect(get.mock.calls[1][1]).toEqual({ params: { statut: "emise", per_page: 500, page: 2 } });
});

it("accepte une liste renvoyée sans pagination", async () => {
  get.mockResolvedValueOnce({ data: { data: [1] } });
  expect((await fetchAllPages<number>("/queue-entries")).data).toEqual([1]);
});
