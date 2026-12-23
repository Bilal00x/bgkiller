import { withDangerousMod } from "@expo/config-plugins";
import type { ExpoConfig } from "@expo/config-types";
import fs from "fs";
import path from "path";

/**
 * Injects the BgKillerPackage into the generated MainApplication
 * so React Native registers the native module after `expo prebuild`.
 */
function withBgKillerAndroid(config: ExpoConfig) {
  return withDangerousMod(config, [
    "android",
    async ({
      modRequest,
      ...cfg
    }: {
      modRequest: { platformProjectRoot: string; projectRoot: string };
    }) => {
      // 1) Copy the Kotlin sources into the app module so they compile
      //    as part of the app (no separate autolinking needed).
      copyNativeSources(modRequest.projectRoot, modRequest.platformProjectRoot);

      // 2) Patch MainApplication to register BgKillerPackage.
      const mainAppPath = path.join(
        modRequest.platformProjectRoot,
        "app/src/main/java/com/bgkiller/MainApplication.kt"
      );
      if (!fs.existsSync(mainAppPath)) {
        // Fallback: search for MainApplication under the project root.
        const found = findFile(modRequest.platformProjectRoot, "MainApplication.kt");
        if (!found) return cfg as never;
        patchMainApplication(found);
        return cfg as never;
      }
      patchMainApplication(mainAppPath);
      return cfg as never;
    },
  ]);
}

function copyNativeSources(projectRoot: string, platformProjectRoot: string) {
  const srcDir = path.join(
    projectRoot,
    "modules/bgkiller/android/src/main/java/com/bgkiller"
  );
  const destDir = path.join(
    platformProjectRoot,
    "app/src/main/java/com/bgkiller"
  );
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const file of fs.readdirSync(srcDir)) {
    if (file.endsWith(".kt")) {
      fs.copyFileSync(path.join(srcDir, file), path.join(destDir, file));
    }
  }
}

function findFile(dir: string, name: string): string | null {
  try {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const hit = findFile(full, name);
        if (hit) return hit;
      } else if (entry.name === name) {
        return full;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function patchMainApplication(filePath: string) {
  let content = fs.readFileSync(filePath, "utf-8");
  if (content.includes("BgKillerPackage")) return;

  // Add import after the package declaration line.
  if (!content.includes("import com.bgkiller.BgKillerPackage")) {
    content = content.replace(
      /^package [^\n]+\n/,
      (m: string) => `${m}\nimport com.bgkiller.BgKillerPackage\n`
    );
  }

  // Register the package inside getPackages() / PackageList list.
  if (/PackageList\(this\)\.packages/.test(content)) {
    content = content.replace(
      /PackageList\(this\)\.packages/,
      "PackageList(this).packages.apply { add(BgKillerPackage()) }"
    );
  } else if (/mutableListOf<ReactPackage>/.test(content)) {
    content = content.replace(
      /(mutableListOf<ReactPackage>\([^)]*)(\))/,
      "$1, BgKillerPackage()$2"
    );
  } else if (/packages\.add\(/.test(content)) {
    content = content.replace(
      /(packages\.add\([^\n]*\n)/,
      "$1          packages.add(BgKillerPackage())\n"
    );
  }

  fs.writeFileSync(filePath, content, "utf-8");
}

export default withBgKillerAndroid;
