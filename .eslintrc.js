module.exports = {
  root: true,
  env: {
    node: true,
    es2021: true,
  },
  extends: [
    "airbnb-base",
    "airbnb-typescript/base",
    "plugin:prettier/recommended",
  ],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: "tsconfig.json",
    // typescript-eslint 5 supports TypeScript <5.2 only; lint runs on the
    // TypeScript 6 API the "typescript" alias points to.
    warnOnUnsupportedTypeScriptVersion: false,
  },
  plugins: ["@typescript-eslint"],
  rules: {},
  ignorePatterns: ["dist/**", "examples/**", "babel.config.js", "jest.config.js", ".eslintrc.js"],
};
