// The layout worker, bundled to a string by esbuild.config.mjs
declare module "virtual:layout-worker" {
  const code: string;
  export default code;
}
