import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";

interface Row { id: number; name: string; price: number; city: string; note: string | null }

const rows: Row[] = [
  { id: 1, name: "Compresses", price: 900, city: "Dakar", note: null },
  { id: 2, name: "Gants", price: 300, city: "Thiès", note: "Boîte abîmée" },
];

const onDelete = vi.fn();
const columns: DataTableColumn<Row>[] = [
  { key: "id", header: "ID", accessor: (row) => row.id },
  { key: "name", header: "Nom", card: "title", accessor: (row) => row.name },
  { key: "price", header: "Prix", sortable: true, accessor: (row) => row.price },
  { key: "city", header: "Ville", hideBelow: "lg", accessor: (row) => row.city },
  { key: "note", header: "Note", render: (row) => row.note ?? "—" },
  { key: "status", header: "Statut", render: () => "Actif" },
  {
    key: "actions",
    header: "",
    render: (row) => (
      <button onClick={(event) => { event.stopPropagation(); onDelete(row.id); }}>Supprimer</button>
    ),
  },
];

function setPhone(isPhone: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: isPhone, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
}
const show = (onRowClick?: (row: Row) => void) =>
  render(<DataTable columns={columns} data={rows} rowKey={(row) => row.id} onRowClick={onRowClick} />);

describe("DataTable", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    onDelete.mockReset();
  });

  it("reste un tableau sur grand écran", () => {
    setPhone(false);
    show();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("affiche une carte par ligne sur téléphone, sans les valeurs vides", () => {
    setPhone(true);
    show();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("Compresses");
    expect(first).toHaveTextContent("Actif");
    expect(within(first).getByText("Prix")).toBeInTheDocument();
    expect(within(first).queryByText("Note")).not.toBeInTheDocument();
    expect(within(second).getByText("Boîte abîmée")).toBeInTheDocument();
  });

  it("montre une colonne secondaire seulement si aucun détail ne s'ouvre", () => {
    setPhone(true);
    const { unmount } = show();
    expect(screen.getByText("Dakar")).toBeInTheDocument();
    unmount();
    show(vi.fn());
    expect(screen.queryByText("Dakar")).not.toBeInTheDocument();
  });

  it("ouvre le détail une seule fois, et pas depuis un bouton d'action", async () => {
    setPhone(true);
    const onRowClick = vi.fn();
    show(onRowClick);
    await userEvent.click(screen.getByRole("button", { name: "Gants" }));
    expect(onRowClick).toHaveBeenCalledExactlyOnceWith(rows[1]);
    await userEvent.click(screen.getAllByRole("button", { name: "Supprimer" })[0]);
    expect(onDelete).toHaveBeenCalledWith(1);
    expect(onRowClick).toHaveBeenCalledOnce();
  });

  it("garde le tri sur téléphone", async () => {
    setPhone(true);
    show();
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Trier la liste" }), "Prix (croissant)");
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Gants");
  });
});
