"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const config_plugins_1 = require("@expo/config-plugins");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
/**
 * Injects the BgKillerPackage into the generated MainApplication
 * so React Native registers the native module after `expo prebuild`.
 */
function withBgKillerAndroid(config) {
    return (0, config_plugins_1.withDangerousMod)(config, [
        "android",
        async ({ modRequest, ...cfg }) => {
            // 1) Copy the Kotlin sources into the app module so they compile
            //    as part of the app (no separate autolinking needed).
            copyNativeSources(modRequest.projectRoot, modRequest.platformProjectRoot);
            // 2) Patch MainApplication to register BgKillerPackage.
            const mainAppPath = path_1.default.join(modRequest.platformProjectRoot, "app/src/main/java/com/bgkiller/MainApplication.kt");
            if (!fs_1.default.existsSync(mainAppPath)) {
                // Fallback: search for MainApplication under the project root.
                const found = findFile(modRequest.platformProjectRoot, "MainApplication.kt");
                if (!found)
                    return cfg;
                patchMainApplication(found);
                return cfg;
            }
            patchMainApplication(mainAppPath);
            return cfg;
        },
    ]);
}
function copyNativeSources(projectRoot, platformProjectRoot) {
    const srcDir = path_1.default.join(projectRoot, "modules/bgkiller/android/src/main/java/com/bgkiller");
    const destDir = path_1.default.join(platformProjectRoot, "app/src/main/java/com/bgkiller");
    if (!fs_1.default.existsSync(srcDir))
        return;
    fs_1.default.mkdirSync(destDir, { recursive: true });
    for (const file of fs_1.default.readdirSync(srcDir)) {
        if (file.endsWith(".kt")) {
            fs_1.default.copyFileSync(path_1.default.join(srcDir, file), path_1.default.join(destDir, file));
        }
    }
}
function findFile(dir, name) {
    try {
        for (const entry of fs_1.default.readdirSync(dir, { withFileTypes: true })) {
            const full = path_1.default.join(dir, entry.name);
            if (entry.isDirectory()) {
                const hit = findFile(full, name);
                if (hit)
                    return hit;
            }
            else if (entry.name === name) {
                return full;
            }
        }
    }
    catch {
        return null;
    }
    return null;
}
function patchMainApplication(filePath) {
    let content = fs_1.default.readFileSync(filePath, "utf-8");
    if (content.includes("BgKillerPackage"))
        return;
    // Add import after the package declaration line.
    if (!content.includes("import com.bgkiller.BgKillerPackage")) {
        content = content.replace(/^package [^\n]+\n/, (m) => `${m}\nimport com.bgkiller.BgKillerPackage\n`);
    }
    // Register the package inside getPackages() / PackageList list.
    if (/PackageList\(this\)\.packages/.test(content)) {
        content = content.replace(/PackageList\(this\)\.packages/, "PackageList(this).packages.apply { add(BgKillerPackage()) }");
    }
    else if (/mutableListOf<ReactPackage>/.test(content)) {
        content = content.replace(/(mutableListOf<ReactPackage>\([^)]*)(\))/, "$1, BgKillerPackage()$2");
    }
    else if (/packages\.add\(/.test(content)) {
        content = content.replace(/(packages\.add\([^\n]*\n)/, "$1          packages.add(BgKillerPackage())\n");
    }
    fs_1.default.writeFileSync(filePath, content, "utf-8");
}
exports.default = withBgKillerAndroid;
