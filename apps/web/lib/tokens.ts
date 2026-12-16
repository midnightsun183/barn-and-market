// Colors from the approved draft 8 mockups. Plain values, so the phone app can reuse them.
export const colors = {
  paper: "#F7F2EA", card: "#FCFAF6", sand: "#F1E7D7", "sand-deep": "#EADFCD", butter: "#F3E6C4", mustard: "#E9C46A",
  mist: "#E4E8EA", "mist-line": "#C9D1D6", line: "#E3D9C9", "line-deep": "#CDB894",
  ink: "#2B2622", body: "#51473D", "body-cool": "#444B50", muted: "#6E6255",
  rust: "#9A3F22", clay: "#8E4A2F", denim: "#2E4A62", slate: "#3D5468",
} as const;
export const colorVars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--c-${k}`, v]));
