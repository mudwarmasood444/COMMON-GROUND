/** © 2026 Shaik Mudwar Masood — COMMONGROUND
 * ESLint 9 flat config. `next lint` + eslint-config-next@15 work with ESLint 9 through FlatCompat (@eslint/eslintrc).
 * Rules are NOT relaxed to hide problems; only generated folders are ignored.
 */
import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

export default [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];
