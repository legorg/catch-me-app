'use strict';

/**
 * catchme/no-inline-styles
 *
 * Reports object literals in JSX style props so that every style lives in
 * styles.ts and is built from its tokens.
 *
 * Style props are `style` and every prop ending in `Style`
 * (contentContainerStyle, columnWrapperStyle, ...).
 *
 * What is reported: an object literal that is the prop's value, or that the
 * value can evaluate to through arrays, ternaries and `&&`/`||`/`??`:
 *   style={{ flex: 1 }}
 *   style={[styles.a, { flex: 1 }]}
 *   style={on ? { flex: 1 } : styles.b}
 *
 * What is allowed: references and calls, e.g. `styles.a`, `[styles.a, on && styles.b]`
 * or `dynamicStyles.fab(insets)` (an object passed to a call is its argument, not a style).
 */

const isStyleProp = (name) => name === 'style' || /Style$/.test(name);

/** The object literals an expression can evaluate to. */
function inlineObjects(node) {
  if (!node) return [];
  switch (node.type) {
    case 'ObjectExpression':
      return [node];
    case 'ArrayExpression':
      return node.elements.flatMap(inlineObjects);
    case 'ConditionalExpression':
      return [...inlineObjects(node.consequent), ...inlineObjects(node.alternate)];
    case 'LogicalExpression':
      return [...inlineObjects(node.left), ...inlineObjects(node.right)];
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSNonNullExpression':
      return inlineObjects(node.expression);
    default:
      return [];
  }
}

module.exports = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Disallow inline style objects; define styles in styles.ts' },
    schema: [],
    messages: {
      inlineStyle: 'Inline style in `{{prop}}`: define it in styles.ts (with its tokens) and reference it.',
    },
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || !isStyleProp(node.name.name)) return;
        if (node.value?.type !== 'JSXExpressionContainer') return;
        for (const object of inlineObjects(node.value.expression)) {
          context.report({ node: object, messageId: 'inlineStyle', data: { prop: node.name.name } });
        }
      },
    };
  },
};
