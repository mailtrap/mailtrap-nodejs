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
  },
  plugins: ["@typescript-eslint"],
  rules: {},
  ignorePatterns: ["dist/**", "examples/**", "babel.config.js", "jest.config.js", ".eslintrc.js"],
};
