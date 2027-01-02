# CYB Math for HarmonyOS NEXT

This HarmonyOS Stage application opens with an ArkUI calculator. The exact arithmetic parser, statistics, editable history, tool picker, favorites, tablet rail, math keys, document picker and system share are implemented in ArkTS. ArkWeb is mounted on demand for the suite overview and twelve specialist tools, using the same offline content as the other platforms.

## Build

- HarmonyOS Command Line Tools 5.1.0.840 / SDK API 18, Java 17 and an existing Linux shell are required. Toolchain and caches may be configured on a non-system drive; `scripts/build-harmony.sh` expects the verified portable tools under the repository's D-drive `.toolchain/harmony/` folder.
- From the repository root, run `wsl.exe -d Ubuntu --exec bash work/cyb-math-harmony/scripts/build-harmony.sh` on Windows. `scripts/prepare-web.mjs` first embeds all 13 canonical engines and the native bridge into generated raw files.
- Output is `entry/build/default/outputs/default/entry-default-unsigned.hap` until a developer signing profile is configured in `build-profile.json5`.

An unsigned HAP is an engineering build, not a distributable installation package. A HarmonyOS developer identity, signing certificate/profile and physical-device test are still required before a consumer release. No private credentials, SDK or generated pages are committed.
