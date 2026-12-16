#!/usr/bin/env node

/**
 * Build script to package the wait-for-operation action
 * Copies necessary files to dist/ folder
 */

const fs = require("fs");
const path = require("path");

const files = [
  "wait-for-operation.js",
  "wait-for-operation-action.js",
  "wait-for-operation-action.yml",
  "package.json",
];

const distDir = path.join(__dirname, "dist");

// Create dist directory if it doesn't exist
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
  console.log("✓ Created dist directory");
}

// Copy files
files.forEach((file) => {
  const src = path.join(__dirname, file);
  const dst = path.join(distDir, file);

  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
    console.log(`✓ Copied ${file}`);
  } else {
    console.warn(`⚠ Skipped ${file} (not found)`);
  }
});

console.log("\n✅ Build complete! Action is ready in dist/");
