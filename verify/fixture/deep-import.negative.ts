// NEGATIVE fixture — this MUST fail to type-check / resolve.
// The package's `exports` map only exposes ".", "./style.css" and
// "./package.json". A deep import into the library's private source tree must be
// blocked. The verify runner asserts that compiling this file FAILS.
// @ts-expect-error deep private path must not be importable by consumers
import { NButton } from "nexa-ui/src/components/Button";

export { NButton };
