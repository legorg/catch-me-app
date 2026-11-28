'use strict';

const { describe, it } = require('node:test');
const { RuleTester } = require('eslint');
const tsParser = require('@typescript-eslint/parser');
const rule = require('./no-inline-styles');

// RuleTester integrates with node:test through these hooks.
RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

tester.run('no-inline-styles', rule, {
  valid: [
    { code: `<View style={styles.screen} />` },
    { code: `<View style={[styles.a, on && styles.b]} />` },
    { code: `<View style={on ? styles.a : styles.b} />` },
    // dynamic styles: the object is a call's argument
    { code: `<View style={dynamicStyles.fullscreenToggle({ top: 0, right: 0 })} />` },
    { code: `<ScrollView contentContainerStyle={styles.content} />` },
    // other props may take object literals
    { code: `<Pressable accessibilityState={{ disabled: true }} />` },
    { code: `<View hitSlop={{ top: 8 }} />` },
  ],

  invalid: [
    {
      code: `<View style={{ flex: 1 }} />`,
      errors: [{ messageId: 'inlineStyle', data: { prop: 'style' } }],
    },
    {
      code: `<View style={[styles.a, { flex: 1 }]} />`,
      errors: [{ messageId: 'inlineStyle' }],
    },
    {
      code: `<View style={on ? { flex: 1 } : styles.b} />`,
      errors: [{ messageId: 'inlineStyle' }],
    },
    {
      code: `<View style={[styles.a, on && { opacity: 0.5 }]} />`,
      errors: [{ messageId: 'inlineStyle' }],
    },
    {
      code: `<View style={{ flex: 1 } as ViewStyle} />`,
      errors: [{ messageId: 'inlineStyle' }],
    },
    {
      code: `<ScrollView contentContainerStyle={{ padding: 20 }} />`,
      errors: [{ messageId: 'inlineStyle', data: { prop: 'contentContainerStyle' } }],
    },
    // spreading a stylesheet entry still builds a new object inline
    {
      code: `<View style={{ ...styles.a, flex: 1 }} />`,
      errors: [{ messageId: 'inlineStyle' }],
    },
  ],
});
