import prefixer from "postcss-prefix-selector";

// The staff panel (src/admin) keeps its own stylesheet. Every rule in it is scoped under `.admin-app`, so
// it can neither leak into the public website nor be overridden by the site's tokens: `:root`, `html`
// and `body` rules become rules on the `.admin-app` wrapper, everything else becomes a descendant rule.
export default {
  plugins: [
    prefixer({
      prefix: ".admin-app",
      includeFiles: [/src[\\/]admin[\\/]styles[\\/]/],
      transform(prefix, selector, prefixedSelector) {
        if (/^(:root|html|body|#root)$/.test(selector)) return prefix;
        if (selector.startsWith(":root[")) return prefix + selector.slice(":root".length);
        if (/^(html|body)\s/.test(selector)) return prefix + selector.replace(/^(html|body)/, "");
        return prefixedSelector;
      },
    }),
  ],
};
