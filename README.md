# Agents Guild

[Support Agents Guild on GitHub Sponsors](https://github.com/sponsors/thiagoazevedo86)

[Português (Brasil)](README.pt-BR.md)

**Beta.** See [Environments](#environments) for the current verification status.

Set up a team of AI agents for your project. Talk to the **Guildmaster**, who coordinates specialists and brings you the result after **QA** checks the delivery.

Released under the [MIT licence](LICENSE). Explore the agents and build a team on the [Agents Guild website](https://agentsguild.veelix.com.br/).

## Quick start

1. Open the [installation page](https://agentsguild.veelix.com.br/?lang=en#install) and select **Copy installation prompt**. Paste it into the chat with the agent you already use for your project.
2. Choose your specialists when the agent asks. Guildmaster and Sir QA are included. Confirm that the installed profiles and skills appear in your app.
3. When setup is complete, use **Copy first mission** on the site and send the request to the Guildmaster.

If your app asks for a file, open [Install from a file](https://agentsguild.veelix.com.br/?lang=en#installation-files). Attach `grok-bot.md` in your main Grok Bot chat and choose specialists there. The starter `agentes-chat.json` imports Guildmaster and Sir QA. To add specialists in Agentes.chat, ask the installing agent to generate a JSON file for the team you chose, then review it in **Settings › Import and export**.

## Local installation

You need Git, Node.js 22 or later and write access to the project. Open a terminal in the root of the project that will use the team.

```sh
git clone https://github.com/thiagoazevedo86/agents-guild.git ../agent-guild
node ../agent-guild/install.mjs --ui
```

Open the local address printed in the terminal. The local installer is in Brazilian Portuguese. Choose your environment and specialists, then select **Preparar equipe** (Prepare team). Guildmaster and Sir QA are included.

To install from the command line, list the available roles and pass the IDs of the specialists you want:

```sh
node ../agent-guild/install.mjs --list
node ../agent-guild/install.mjs --dir . --runtime opencode --roles developer,ux-ui,video
```

Use `--roles none` for Guildmaster and Sir QA. Use `agent-architect` to add the specialist who designs agents and their skills. If an agent needs to work from a local copy of the kit, point it to the [team-install skill](skills/team-install/SKILL.md).

With `--dir .`, the installer writes to the current directory. Without `--dir`, it detects the project or creates an `agent-team-project` subfolder. If you run it from the kit itself, the default destination is `Agent Team Projects/agent-team-project` under your home directory.

Repeat the command with the same environment and selection to update an installation. The installer reuses identical files, updates recognised versions and reports conflicts with customised files. Use `--doctor` to inspect the project before installing.

Version 0.1.4 adds on-demand static audits to **Sir Security Reviewer**. When asked to audit a module or repository, the reviewer records what was covered and can use an earlier report with the same scope to track fixes. Update an existing workspace by rerunning the installer with the same environment and role selection.

## Optional update alerts

You can opt in during setup or ask the Guildmaster to turn alerts on or off later. The Guildmaster checks public GitHub Releases at most once every seven days when you start a conversation or a new request. It stays silent unless it finds a newer version it has not already announced. Authorising an alert does not authorise an installation.

For local installations, use `--update-notices enable` or `--update-notices disable` at setup, or run `node .agent-team/update-notices.mjs enable` or `disable` afterwards. Repeating setup without the option preserves your choice. Imported profiles without access to the local helper need private persistent memory and web access for checks. [Releases and release notes](https://github.com/thiagoazevedo86/agents-guild/releases)

## Environments

| Environment | Setup and verification |
| --- | --- |
| OpenCode 1.x and V2 | Use `opencode` or `opencode-v2`. Open the installed project and select `team-manager`. Both versions were checked for profile and skill discovery. |
| Orca via OpenCode V2 | Use the [Orca terminal setup](#orca-via-opencode-v2). The full workflow was verified in the Orca terminal on WSL 2. |
| OpenBot Desktop | Follow the [OpenBot setup guide](skills/team-install/references/openbot.md). Portable files have been checked. Native skill assignment still needs verification in an authenticated session. |
| Portable | Use `portable` to install complete skill folders under `.agents/skills`. Start a session with an agent that supports that format and ask it to use `team-manager`. |
| Agentes.chat | Use `agentes-chat` to generate the workspace JSON with the selected agents and skill assignments. Review and confirm the import in the app. |
| Grok Bot | Use `grok-bot` to generate the Markdown setup package. Attach it in the primary Bot chat and verify the personal Bots and their skills. |

For Agentes.chat and Grok Bot, the installer prints the exact export path under `.agent-team/exports/<team>/<version>/`. A new release writes alongside earlier exports. Repeating the same release reuses identical files and reports conflicting edits. File generation has been verified. In-app setup, handoffs, and updating existing profiles still need end-to-end verification. See the [installation guide and acceptance test](docs/install.md#teste-de-aceite-no-aplicativo) in Portuguese.

### Orca via OpenCode V2

1. Open your project in Orca and launch OpenCode V2 in its terminal. On the [installation page](https://agentsguild.veelix.com.br/?lang=en#install), choose **Orca via OpenCode V2** and paste the installation prompt into OpenCode. For CLI setup, use `--runtime opencode-v2` from the project directory.
2. Select `team-manager` in OpenCode V2 in the Orca terminal. To try the reviewed workflow, include **Sir Developer** during setup and send the Guildmaster your first task.

The complete workflow ran with a live model in the Orca 1.4.304 terminal on WSL 2 with OpenCode 2.5.1. QA rejected the first candidate, Development corrected it, QA approved the new revision, and the Guildmaster validated the final verdict. The full installation produced nine profiles and ten skills. In Orca’s native chat, verification covered session launch and loading the Guildmaster skill. [Orca WSL hosts](https://orca.dev/docs/wsl-hosts)

## First task

With the Developer installed, ask the Guildmaster to fix a small bug and specify two cases QA should check. The Guildmaster records the criteria, coordinates the work and updates the affected documentation. QA checks the candidate against those criteria and sends any findings back for correction. A change to the brief or candidate requires a fresh review.

Run the local demonstration from the kit directory:

```sh
node demo.mjs
```

The demo runs tests that cover rejection, correction, approval and rejection of a stale verdict. Its QA verdicts are controlled test data. See the [demo](docs/demo.md), [QA guide](docs/qa.md), [skill validation](docs/validacao-skills.md) and [model suggestions](docs/models.md) for details in Portuguese.

## OpenCode permissions

The Guildmaster delegates to installed agents. QA, Security and the Release Manager have local read access, cannot edit through built-in tools, and require approval for shell commands. The Market Researcher can search and read the web and access its own references. The host applies permissions in portable mode. [OpenCode permissions](https://opencode.ai/docs/permissions/) · [V2 migration guide](https://opencode.ai/docs/migrate-v1/)
