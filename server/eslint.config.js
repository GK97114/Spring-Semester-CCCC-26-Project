import importPlugin from "eslint-plugin-import";

export default [
    {
        files: ["**/*.js"],
        plugins: {
            import: importPlugin,
        },
        settings: {
            "import/resolver": {
                node: {
                    exportsCategory: "conditions",
                    conditions: ["node", "import", "default"],
                },
            },
        },
        rules: {
            "import/no-unresolved": "error",
        },
    },
];
