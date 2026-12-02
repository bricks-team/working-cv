import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const tokens = ["scale", "semantic", "theme"]
  .map((name) => read(`../packages/design-system/tokens/${name}.css`))
  .join("\n");
const declaredTokens = new Set(tokens.match(/--[\w-]+(?=\s*:)/g));
const appTokens = new Set([
  ...declaredTokens,
  ...(read("../apps/web/src/styles/globals.css").match(/--[\w-]+(?=\s*:)/g) ?? []),
]);
const semanticRadii = new Set(
  read("../packages/design-system/tokens/semantic.css").match(/--radius-[\w-]+(?=\s*:)/g),
);
semanticRadii.add("--radius-none");

const classBinding = /(?:class(?:names?)?|classes|recipe)$|^(?:base|variants)$/i;

function classContext(node) {
  let child = node;
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === "BinaryExpression" || parent.type === "TSLiteralType") return false;
    if (parent.type === "ConditionalExpression" && parent.test === child) return false;
    if (parent.type === "LogicalExpression" && parent.left === child) return false;
    if (parent.type === "JSXAttribute") return parent.name.name === "className";
    if (parent.type === "Property" && (parent.key.name ?? parent.key.value) === "className")
      return true;
    if (
      parent.type === "CallExpression" &&
      !["cn", "clsx", "cva", "twMerge"].includes(parent.callee.name)
    )
      return false;
    if (parent.type === "VariableDeclarator") return classBinding.test(parent.id.name ?? "");
    if (parent.type === "FunctionDeclaration") return classBinding.test(parent.id?.name ?? "");
    if (parent.type === "Program") return false;
    child = parent;
  }
  return false;
}

function splitVariants(candidate) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < candidate.length; index++) {
    const character = candidate[index];
    if (character === "[" || character === "(") depth++;
    if (character === "]" || character === ")") depth--;
    if (character === ":" && depth === 0) {
      parts.push(candidate.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(candidate.slice(start));
  return parts;
}

function staticClasses(check) {
  return {
    Literal(node) {
      if (typeof node.value === "string" && classContext(node)) check(node, node.value);
    },
    TemplateElement(node) {
      if (classContext(node)) check(node, node.value.cooked ?? node.value.raw);
    },
  };
}

function tokenError(utility, declarations) {
  const radius = /^rounded(?:-(?:ss|se|es|ee|tl|tr|bl|br|s|e|t|r|b|l))?(?:-(?<name>.+))?$/.exec(
    utility,
  );
  if (radius && !semanticRadii.has(`--radius-${radius.groups.name ?? ""}`))
    return "Use a declared semantic radius, such as rounded-control or rounded-container.";
  const color =
    /^(?:text|bg|border(?:-[xysetrbl])?|divide|outline|ring(?:-offset)?|fill|stroke|decoration)-(?<name>(?:background|foreground|stroke|focus|surface|text|border|primary|divider)(?:-[\w-]+)?)$/.exec(
      utility,
    )?.groups.name;
  if (color && !declarations.has(`--color-${color}`))
    return `The color token --color-${color} is not declared.`;
  const dimension =
    /^(?:[mp][xysetrbl]?|gap(?:-[xy])?|w|h|size|min-[wh]|max-[wh]|top|right|bottom|left|start|end|inset(?:-[xy])?)-(?<name>(?:dimension|control-height|component-icon|side-navigation-width)-[\w-]+)$/.exec(
      utility,
    )?.groups.name;
  if (dimension && !declarations.has(`--spacing-${dimension}`))
    return `The spacing token --spacing-${dimension} is not declared.`;
  const duration = /^duration-(?<name>.+)$/.exec(utility)?.groups.name;
  if (
    duration &&
    duration !== "0" &&
    !duration.startsWith("[var(") &&
    !declarations.has(`--duration-${duration}`)
  )
    return "Use a declared duration, such as duration-fast or duration-normal.";
  if (utility === "text-md") return "text-md is not a typography token. Use text-body.";
  if (
    /^(?:text-(?:body|caption|heading|title|label|field)(?:-[\w-]+)?|(?:text|leading)-t\d+)$/.test(
      utility,
    ) &&
    !declarations.has(`--${utility}`)
  )
    return `The typography token --${utility} is not declared.`;
  return null;
}

const semanticUtilities = {
  meta: { type: "problem", schema: [] },
  create(context) {
    const declarations = context.filename.replaceAll("\\", "/").includes("/apps/web/")
      ? appTokens
      : declaredTokens;
    return staticClasses((node, value) => {
      for (const candidate of value.split(/\s+/)) {
        const parts = splitVariants(candidate);
        const utility = parts.at(-1).replace(/^!|!$/g, "").split("/")[0];
        const error = tokenError(utility, declarations);
        if (error) context.report({ node, message: `${candidate}: ${error}` });
      }
    });
  },
};

const reducedPressMotion = {
  meta: { type: "problem", schema: [] },
  create(context) {
    return staticClasses((node, value) => {
      for (const candidate of value.split(/\s+/)) {
        const parts = splitVariants(candidate);
        const utility = parts.pop().replace(/^!|!$/g, "");
        if (
          parts.some((part) => /^(?:group-)?active(?:\/|$)|^data-\[pressed\]$/.test(part)) &&
          !parts.includes("motion-safe") &&
          /^(?:scale|translate|rotate)(?:-[xy])?-/.test(utility) &&
          !/^(?:scale(?:-[xy])?-100|(?:translate|rotate)(?:-[xy])?-0)$/.test(utility)
        )
          context.report({
            node,
            message: `${candidate}: Guard press transforms with motion-safe. Keep color feedback available under reduced motion.`,
          });
      }
    });
  },
};

const layoutPropConflicts = {
  meta: { type: "problem", schema: [] },
  create(context) {
    const components = new Map();
    return {
      ImportDeclaration(node) {
        if (
          node.source.value !== "@working-cv/design-system" &&
          !/(?:^|\/)layout(?:\/index)?$|^\.\/stack$|^\.\/flex$/.test(node.source.value)
        )
          return;
        for (const specifier of node.specifiers) {
          const name = specifier.imported?.name;
          if (["Flex", "Stack", "HStack", "VStack"].includes(name))
            components.set(specifier.local.name, name);
        }
      },
      ...staticClasses((node, value) => {
        let attribute = node.parent;
        while (attribute && attribute.type !== "JSXAttribute") attribute = attribute.parent;
        if (attribute?.name.name !== "className") return;
        const element = attribute.parent;
        const component = components.get(element.name.name);
        if (!component) return;
        const props = new Set(element.attributes.map((entry) => entry.name?.name));
        props.add("display");
        if (component !== "Flex") props.add("direction");
        for (const candidate of value.split(/\s+/)) {
          const parts = splitVariants(candidate);
          const utility = parts.pop();
          if (parts.some((part) => /[&*]/.test(part))) continue;
          const property =
            /^(?:block|inline(?:-(?:block|flex|grid|table))?|flex|grid|table(?:-(?:caption|cell|column|column-group|footer-group|header-group|row-group|row))?|flow-root|contents|list-item|hidden)$/.test(
              utility,
            )
              ? "display"
              : /^(?:flex-row|flex-col)(?:-reverse)?$/.test(utility)
                ? "direction"
                : utility.startsWith("items-")
                  ? "align"
                  : utility.startsWith("justify-")
                    ? "justify"
                    : /^flex-(?:no)?wrap(?:-reverse)?$/.test(utility)
                      ? "wrap"
                      : /^gap(?:-[xy])?-/.test(utility)
                        ? "gap"
                        : null;
          if (property && props.has(property))
            context.report({
              node,
              message: `${candidate}: ${component} sets ${property} through inline styles. ${property === "display" ? "Use Box for responsive display classes." : "Use Flex without that prop for responsive classes."}`,
            });
        }
      }),
    };
  },
};

export default {
  meta: { name: "design" },
  rules: {
    "semantic-utilities": semanticUtilities,
    "reduced-press-motion": reducedPressMotion,
    "layout-prop-conflicts": layoutPropConflicts,
  },
};
