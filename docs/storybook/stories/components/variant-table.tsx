import { Box } from "@working-cv/design-system";
import type { ReactNode } from "react";

export function VariantTable<Row extends Record<string, string>>({
  rows,
  render,
}: {
  rows: Row[];
  render: (row: Row) => ReactNode;
}) {
  const columns = Object.keys(rows[0] ?? {});

  return (
    <Box>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          tableLayout: "auto",
        }}
      >
        <thead>
          <tr>
            {[...columns, "preview"].map((column) => (
              <th
                key={column}
                scope="col"
                style={{
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 500,
                  textAlign: "left",
                  borderBottom: "1px solid var(--stroke-neutral)",
                  color: "var(--foreground-muted)",
                }}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={JSON.stringify(row)}
              style={{ borderBottom: "1px solid var(--stroke-neutral)" }}
            >
              {columns.map((column) => (
                <td key={column} style={{ padding: "6px 12px", verticalAlign: "middle" }}>
                  <code
                    style={{
                      fontSize: 12,
                      fontFamily: "monospace",
                      color: "var(--foreground-muted)",
                    }}
                  >
                    {row[column]}
                  </code>
                </td>
              ))}
              <td style={{ padding: "12px" }}>{render(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ marginTop: 12, fontSize: 12, color: "var(--foreground-muted)" }}>
        {rows.length} combinations
      </p>
    </Box>
  );
}
