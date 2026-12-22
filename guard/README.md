# Agent skill integrity

Review a change before opening its checkout in an agent. Treat skill instructions, plugins, hooks and their scripts as executable code. Do not install or update them from search results, links in issues, marketplace rankings or badges. A familiar name does not establish origin.

## What runs

The pinned action uses Python's isolated mode and Git object reads. It runs no scripts from the inspected checkout and needs only contents read access. It compares paths, modes and SHA-256 digests of committed skill trees, lockfiles and agent directories with `.github/agent-skills.sha256`. A missing baseline permits zero pinned files. It checks selected agent instructions, package manifests and workflows for common installation commands and campaign indicators. It rejects symlinks and submodules in scope, bundled dependencies, oversized inputs and binary skill payloads. A source ending in `-kit` requires review and is not proof of malware.

Keep the action pinned to a reviewed full commit. Require review of the baseline, caller workflow and any changes to agent code. The inventory detects drift. A contributor who can replace both files and baseline can change the inventory, so protect these paths with trusted review and require the check in repository rules. Run it as an organization ruleset workflow where available. A PR check alone cannot block merges or protect a local checkout before CI finishes.

## Approving a change

1. Verify the publisher and full source commit independently. Document both in the PR. Examine the entire diff, including hidden files and bundled scripts, with agents and workspace hooks off.
2. Work in an isolated checkout without secrets. Vendor only the required files. Commit the reviewed content first. Do not run a downloaded installer.
3. Use a separate trusted checkout of this repository at the commit pinned by the workflow. From the target repository run the following, replacing the path. Review the resulting manifest diff and include it in the PR. Never regenerate on an unreviewed checkout just to pass CI.

```sh
checker=/trusted/guard/check.py
tmp=$(mktemp) && python3 -I "$checker" --snapshot > "$tmp" &&
  mkdir -p .github && mv "$tmp" .github/agent-skills.sha256
git diff -- .github/agent-skills.sha256
```

After committing the inventory, run `python3 -I "$checker"`. To test the checker itself use `python3 -I guard/test_check.py` from its trusted checkout.

## Local incident check

The Git check cannot see user installations, untracked or ignored files, or previously executed code. From a trusted checkout run the local check with paths that exist. Include project and home skill folders, custom roots, and adjacent skill lockfiles. For WSL also inspect the corresponding Windows profile. Local mode reads selected paths only, never follows discovered links or removes files, and reports skipped files for manual review. Use physical paths. Check link targets separately.

```sh
python3 -I /trusted/guard/check.py --local ~/.agents/skills ~/.claude/skills ~/.codex/skills ~/.cursor/skills ~/.config/opencode/skills
```

On Windows, use PowerShell to look for known artifacts without running them. Check any errors or unreadable locations separately.

```powershell
Get-ChildItem -LiteralPath $env:LOCALAPPDATA -Recurse -Force -File |
  Where-Object { $_.Name -in 'dxgibudget.exe','icmhost.exe','matrix-cache.bin' } |
  Select-Object -ExpandProperty FullName
```

Review full source URLs in installation history and lockfiles against [JFrog's research](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/). Do not paste shell history or credentials into issues. A clean scan cannot exclude prior execution. If an affected skill is found, stop using it, preserve evidence and quarantine it. Isolate potentially affected Windows or Windows-mounted hosts. From a clean device revoke sessions and rotate exposed credentials, including CI, cloud and GitHub tokens. Follow the [Vercel bulletin](https://vercel.com/kb/bulletin/security-bulletin-malicious-agent-skills-listed-on-skills-sh) and JFrog's recovery guidance before reusing the machine.
