const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

function gitOut(root, args) {
  try {
    return execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"]
    }).trim();
  } catch (error) {
    return "";
  }
}

function isDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || "");
}

function gitDates(root, relFile) {
  const abs = path.join(root, relFile);
  const modified = gitOut(root, ["log", "-1", "--format=%cs", "--", relFile]).split(/\r?\n/).filter(Boolean)[0];
  const published = gitOut(root, ["log", "--follow", "--format=%cs", "--reverse", "--", relFile]).split(/\r?\n/).filter(Boolean)[0];
  if (isDate(modified) && isDate(published)) {
    return { published: published, modified: modified, source: "git" };
  }
  const mtime = fs.statSync(abs).mtime.toISOString().slice(0, 10);
  return { published: mtime, modified: mtime, source: "mtime" };
}

module.exports = { gitDates: gitDates };
