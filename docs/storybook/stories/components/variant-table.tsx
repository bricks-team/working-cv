import { Box } from "@working-cv/design-system";
import type { ElementType, ReactNode } from "react";

type VariantMap = Record<string, (string | boolean)[]>;
type ConditionProp = string | number | boolean | null | (() => void) | ((value: boolean) => void);
type ConditionMap = Record<string, Record<string, Record<string, ConditionProp>>>;

interface VariantTableProps {
  Component: ElementType;
  children?: ReactNode;
  conditionMap?: ConditionMap;
  variantMap: VariantMap;
}

function asString(value: string | boolean): string {
  if (value === true) {
    return "true";
  }
  if (value === false) {
    return "false";
  }
  return value;
}

function asUnion(value: string | boolean): string | boolean {
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  return value;
}

function generateCombinations(variantMap: VariantMap, conditionMap: ConditionMap) {
  const keys = [...new Set([...Object.keys(variantMap), ...Object.keys(conditionMap)])];
  let combinations: Record<string, string | boolean>[] = [{}];

  for (const key of keys) {
    const values = [
      ...new Set(
        [...(conditionMap[key] ? Object.keys(conditionMap[key]) : (variantMap[key] ?? []))].map(
          asUnion,
        ),
      ),
    ];
    const temp: Record<string, string | boolean>[] = [];

    for (const combo of combinations) {
      for (const value of values) {
        temp.push({ ...combo, [key]: value });
      }
    }

    combinations = temp;
  }

  return combinations;
}

function getCombinationValue(
  combination: Record<string, string | boolean>,
  key: string,
): string | boolean {
  const value = combination[key];
  if (value === undefined) {
    throw new Error(`Missing variant value for ${key}`);
  }
  return value;
}

export function VariantTable<TProps extends object>({
  variantMap,
  conditionMap = {},
  Component,
  children,
  ...rest
}: VariantTableProps & TProps) {
  const combinations = generateCombinations(variantMap, conditionMap);
  const keys = [...new Set([...Object.keys(variantMap), ...Object.keys(conditionMap)])];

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
            {keys.map((key) => (
              <th
                key={key}
                style={{
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 500,
                  textAlign: "left",
                  borderBottom: "1px solid var(--stroke-neutral)",
                  color: "var(--foreground-muted)",
                }}
              >
                {key}
              </th>
            ))}
            <th
              style={{
                padding: "8px 12px",
                fontSize: 12,
                fontWeight: 500,
                textAlign: "left",
                borderBottom: "1px solid var(--stroke-neutral)",
                color: "var(--foreground-muted)",
              }}
            >
              preview
            </th>
          </tr>
        </thead>
        <tbody>
          {combinations.map((combination) => {
            const conditionedProps: Record<string, ConditionProp> = {};
            for (const [key, value] of Object.entries(combination)) {
              const condition = conditionMap[key];
              if (!condition) {
                conditionedProps[key] = asUnion(value);
                continue;
              }
              const conditionValue = condition[asString(value)];
              if (conditionValue) {
                Object.assign(conditionedProps, conditionValue);
              }
            }

            const props = { ...rest, ...conditionedProps };
            const combinationKey = Object.values(combination).map(asString).join("-");

            return (
              <tr
                key={combinationKey}
                style={{
                  borderBottom: "1px solid var(--stroke-neutral)",
                }}
              >
                {keys.map((key) => (
                  <td
                    key={key}
                    style={{
                      padding: "6px 12px",
                      verticalAlign: "middle",
                    }}
                  >
                    <code
                      style={{
                        fontSize: 12,
                        fontFamily: "monospace",
                        color: "var(--foreground-muted)",
                      }}
                    >
                      {asString(getCombinationValue(combination, key))}
                    </code>
                  </td>
                ))}
                <td style={{ padding: "12px" }}>
                  <Component {...props}>{children}</Component>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p
        style={{
          marginTop: 12,
          fontSize: 12,
          color: "var(--foreground-muted)",
        }}
      >
        {combinations.length} combinations
      </p>
    </Box>
  );
}
