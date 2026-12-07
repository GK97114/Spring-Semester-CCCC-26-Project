import importPlugin from "eslint-plugin-import";

export default [
    {
        files: ["**/*.js"],
        plugins: {
            import: importPlugin,
        },
        rules: {
            "import/no-unresolved": "error",
        },
    },
];
