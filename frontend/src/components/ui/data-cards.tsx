import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import type { DataTableColumn } from "@/components/ui/data-table";

function cellContent<T>(column: DataTableColumn<T>, row: T): ReactNode {
  return column.render ? column.render(row) : column.accessor?.(row);
}

/** Sur une carte, une valeur absente n'apporte rien : elle est omise au lieu d'afficher « — ». */
const isEmpty = (content: ReactNode) =>
  content === null || content === undefined || typeof content === "boolean" || content === "" || content === "—";

type CardRole = NonNullable<DataTableColumn<unknown>["card"]>;

function roleOf<T>(column: DataTableColumn<T>): CardRole | undefined {
  if (column.card) return column.card;
  if (column.header === "Statut") return "badge";
  if (column.header === "" || column.header === "Actions") return "actions";
  return undefined;
}

export interface DataCardsProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
}

/**
 * Version téléphone d'un tableau : une carte par ligne. Le titre dit de qui
 * ou de quoi il s'agit, le statut est en face, les autres colonnes suivent
 * avec leur nom, les boutons sont en bas.
 */
export function DataCards<T>({ columns, rows, rowKey, onRowClick }: DataCardsProps<T>) {
  const title = columns.find((column) => column.card === "title") ?? columns.find((column) => !roleOf(column));
  const badges = columns.filter((column) => column !== title && roleOf(column) === "badge");
  const actions = columns.filter((column) => column !== title && roleOf(column) === "actions");
  // Une colonne secondaire reste masquée si le détail s'ouvre au toucher ;
  // sinon, la carte est le seul endroit où la lire.
  const fields = columns.filter(
    (column) => column !== title && !roleOf(column) && !(column.hideBelow && onRowClick),
  );

  return (
    <ul className="divide-y divide-border">
      {rows.map((row) => {
        const titleContent = title ? cellContent(title, row) : null;
        const shown = (list: DataTableColumn<T>[]) =>
          list.map((column) => ({ column, content: cellContent(column, row) })).filter(({ content }) => !isEmpty(content));
        const shownFields = shown(fields);
        const shownActions = shown(actions);

        return (
          <li
            key={rowKey(row)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={onRowClick ? "cursor-pointer bg-surface p-4 active:bg-surface-hover" : "bg-surface p-4"}
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 break-words text-[15px] font-semibold leading-snug text-text">
                {onRowClick ? (
                  // Le clic remonte à la carte ; le bouton la rend accessible au clavier.
                  <button
                    type="button"
                    className="max-w-full break-words rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {isEmpty(titleContent) ? "Voir le détail" : titleContent}
                  </button>
                ) : (
                  (titleContent ?? "—")
                )}
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-1">
                {shown(badges).map(({ column, content }) => (
                  <div key={column.key} className="flex">{content}</div>
                ))}
              </div>
              {onRowClick && <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-text-muted" />}
            </div>

            {shownFields.length > 0 && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                {shownFields.map(({ column, content }) => (
                  <div key={column.key} className="min-w-0 last:odd:col-span-2">
                    <dt className="text-xs text-text-muted">{column.header}</dt>
                    <dd className="break-words text-sm text-text">{content}</dd>
                  </div>
                ))}
              </dl>
            )}

            {shownActions.length > 0 && (
              // Boutons agrandis : ceux du tableau sont trop petits pour le doigt.
              <div className="mt-3 flex flex-wrap justify-end gap-2 [&_button]:min-h-10 [&_button]:min-w-10">
                {shownActions.map(({ column, content }) => (
                  <div key={column.key}>{content}</div>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
