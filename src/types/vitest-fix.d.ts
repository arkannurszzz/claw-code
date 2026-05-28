// vitest 2.1.9 ships a broken self-referential `@vitest/expect/index.d.ts`
// (`export * from '@vitest/expect'` — infinite loop). The accompanying
// `import '@vitest/expect/dist/chai.cjs'` side-effect (which declares the
// global `Chai` namespace consumed by `VitestAssertion<Chai.Assertion, T>`)
// is lost when tsconfig `paths` redirects @vitest/expect → dist/index.d.ts.
// Re-load the chai augmentation here so `.not`, `.toContain`, etc. type-check.
/// <reference path="../../node_modules/@vitest/expect/dist/chai.d.cts" />
