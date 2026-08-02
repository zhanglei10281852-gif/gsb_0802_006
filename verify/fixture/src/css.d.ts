// Consumers import the stylesheet for side effects; give it a module type so a
// strict consumer tsconfig can resolve `import "nexa-ui/style.css"`.
declare module "nexa-ui/style.css";
