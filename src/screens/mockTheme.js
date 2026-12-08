// The --m-* values every mockup reads from, so each direction restyles them completely.
export function mockTheme(c) {
  return {
    "--m-ui": c.ui,
    "--m-ui-hover": c.uiHover,
    "--m-primary": c.primary,
    "--m-on-primary": c.onPrimary,
    "--m-accent": c.accent,
    "--m-on-accent": c.onAccent,
    "--m-accent-text": c.accentText,
    "--m-surface": c.surface,
    "--m-light": c.light,
    "--m-card": c.card,
    "--m-ink": c.ink,
    "--m-deep": c.deep,
    "--m-on-deep": c.onDeep,
    "--m-link": c.linkColor,
    "--m-display": `'${c.display}', sans-serif`,
    "--m-body": `'${c.body}', sans-serif`,
    "--m-word": `'${c.wordFont}', sans-serif`,
    "--m-track": c.trackPx,
  };
}
