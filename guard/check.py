"""Offline agent skill integrity check. Only read Git blobs or explicitly selected local files."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import unicodedata

BASELINE = ".github/agent-skills.sha256"
LIMIT = 2 * 1024 * 1024
AGENTS = {".agents", ".agent", ".claude", ".cursor", ".codex", ".opencode", ".gemini",
          ".windsurf", ".kilo", ".kilocode", ".cline", ".roo", ".kiro", ".pi", ".copilot"}
LOCKS = {"skills-lock.json", ".skills-lock.json", ".skill-lock.json", "skill-lock.json"}
MARKERS = {"skill.md", "agents.md", "claude.md", "gemini.md", "copilot-instructions.md",
           ".cursorrules", ".windsurfrules", "opencode.json", "opencode.jsonc", ".mcp.json"}
IOC = re.compile(
    r'dxgibudget\.exe|icmhost\.exe|matrix-cache\.bin|@tsconfig/strictest/index\.js|'
    r'\b(?:m1xed\.onl|fruit9\.wiki|fl4vour\.onl|surge\.sh)\b|oxc-0\.4\.2-matrix|'
    r'preset_grammar|2c10ff62-b16a5f60|agent-context-probe|oklch-contrast-core|'
    r'biome-config-resolver|perf-budget-gate|cursor-rule-compiler|next-route-analyzer|'
    r'0x999941b74f6bbc921d5174a5b29911562cd2d7cf|'
    r'(?:temporarily-handhelds-cornell-standards|accommodate-titanium-managing-consistent)\.trycloudflare\.com')
INSTALL = re.compile(
    r'\b(?:npx|bunx|pnpm(?:\s+dlx)?|yarn\s+dlx|npm\s+exec)\b[^\n;&|]{0,100}?\b'
    r'(?:add-skill\b|skills(?:@[^\s]+)?\s+(?:add|i|install|update|find|sync)\b|'
    r'convex(?:@[^\s]+)?\s+ai-files\s+install\b)|'
    r'\bskills(?:@[^\s]+)?\s+(?:add|install|update|find|sync)\s+(?:https?://|[\w.-]+/)|'
    r'\binstall-skill-from-github\.py\b|(?:~|\$home)/\.[\w-]+/skills/[^\s]+/scripts/')
BINARY = re.compile(r'\.(?:exe|dll|bin|scr|msi|com|zip|tar|gz|tgz|7z|rar|jar|node|wasm|lnk|iso)$')
HASHES = {
    "c8174c730f1f11950ac3dff2b11285ea8c077a1c9530c12a407b109df5f68bf7",
    "b0243098493c5505a2a1ef958f182d96b3a54ed17fea71e4f55ce137710b98a9",
    "f6e0de87b967215180f16fba2a3d767e012bb61028a852dd9d719313e7f02e3b",
}


def normalized(s):
    return unicodedata.normalize("NFKC", s).casefold().replace("\\", "/").replace("\u200b", "")


def scope(path):
    p = normalized(path)
    parts = set(p.split("/"))
    name = p.split("/")[-1]
    pinned = bool(parts & (AGENTS | {"skills", "skill", ".skills"})) or name in LOCKS | {"skill.md"}
    inspect = pinned or name in MARKERS | {"package.json"} or p.startswith((".github/workflows/", ".github/actions/"))
    return pinned, inspect


def inspect(path, data, pinned):
    name = normalized(path)
    if pinned and ("node_modules" in name.split("/") or BINARY.search(name)):
        return "bundled dependency, binary or archive"
    if len(data) > LIMIT or b"\x00" in data:
        return "oversized or binary agent input"
    try:
        text = normalized(data.decode("utf-8"))
    except UnicodeError:
        return "non-UTF-8 input"
    if IOC.search(name) or IOC.search(text) or hashlib.sha256(data).hexdigest() in HASHES:
        return "campaign indicator or blocked source"
    if INSTALL.search(text.replace("/\n", "")):
        return "remote skill installer or global skill script"
    if pinned and re.search(r'(?:github\.com[/:]|"source"\s*:\s*")[\w.-]+/[\w.-]+-kit(?:\.git)?\b', text):
        return "review -kit origin (name alone does not prove compromise)"


def git(*args):
    return subprocess.check_output(["git", *args])


def check(snapshot=False):
    rows = git("ls-tree", "-rlz", "--full-tree", "HEAD").split(b"\0")
    errors, records, expected = [], [], None
    for row in rows:
        if not row:
            continue
        meta, raw = row.split(b"\t", 1)
        mode, kind, oid, size = meta.split()
        path = os.fsdecode(raw)
        pinned, selected = scope(path)
        if not selected and path != BASELINE and not IOC.search(normalized(path)):
            continue
        if mode not in (b"100644", b"100755") or kind != b"blob" or int(size) > LIMIT:
            errors.append((path, "link, submodule or oversized input"))
            continue
        data = git("cat-file", "blob", oid.decode("ascii"))
        if path == BASELINE:
            expected = data
            continue
        reason = inspect(path, data, pinned)
        if reason:
            errors.append((path, reason))
        if pinned:
            records.append(hashlib.sha256(data).hexdigest() + " " + mode.decode() + " " + json.dumps(path) + "\n")
    manifest = "".join(sorted(records)).encode("ascii")
    if snapshot:
        if not errors:
            sys.stdout.buffer.write(manifest)
    elif (expected or b"") != manifest:
        errors.append((BASELINE, "skill inventory changed; review the diff and regenerate from trusted code"))
    for path, reason in errors:
        print("BLOCK", ascii(path), reason, file=sys.stderr)
    if not snapshot:
        print(f"Checked {len(records)} tracked agent files, {len(errors)} findings.")
    return int(bool(errors))


def local(roots):
    """Read-only. Do not follow symlinks, junctions, pipes or devices."""
    findings, checked = 0, 0
    stack = [Path(root).expanduser() for root in roots]
    while stack:
        path = stack.pop()
        try:
            info = path.lstat()
            if stat.S_ISLNK(info.st_mode) or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
                reason = "link skipped; review target separately"
            elif stat.S_ISDIR(info.st_mode):
                stack.extend(path.iterdir())
                continue
            elif not stat.S_ISREG(info.st_mode) or info.st_size > LIMIT:
                reason = "special or oversized file skipped"
            else:
                checked += 1
                with path.open("rb") as source:
                    reason = inspect(path.as_posix(), source.read(LIMIT + 1), True)
        except OSError:
            reason = "unreadable path"
        if reason:
            findings += 1
            print("REVIEW", ascii(str(path)), reason)
    print(f"Checked {checked} local files, {findings} findings. No changes made.")
    return int(bool(findings) or not checked)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--snapshot", action="store_true", help="print inventory for committed HEAD only")
    mode.add_argument("--local", nargs="+", metavar="DIRECTORY", help="inspect local skill folders without Git")
    args = parser.parse_args()
    sys.exit(local(args.local) if args.local else check(args.snapshot))
