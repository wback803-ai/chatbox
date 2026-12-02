# FUTELVO × Chatbox — Integration Notes

This fork is kept as a Chatbox Community Edition fork while documenting the planned FUTELVO workflow separately from upstream Chatbox code.

## Confirmed Chatbox Capabilities

### 1. Multi-model providers
Chatbox supports multiple AI providers and model backends, including OpenAI, Azure OpenAI, Claude, Google, Ollama/local models, and OpenAI-compatible providers.

### 2. Work Mode
For multi-step work, Work Mode can use:
- Web Search
- Memory
- Code Execution
- Skills
- MCP
- Knowledge Base
- Desktop Working Directory

### 3. MCP
Chatbox supports MCP servers and custom MCP connections. Custom servers can be remote or local (desktop).

### 4. Knowledge Base
A knowledge base can be used for retrieval from project documents. This is useful for keeping FUTELVO rules and content records available to the AI.

### 5. Working Directory
Desktop Work Mode can be granted access to a local folder so the AI can read and write project files.

### 6. Code Execution
Work Mode can execute code in a local sandbox and create/process files.

### 7. Skills
Skills can provide reusable expert instructions for repeated workflows.

## FUTELVO Use Plan

Chatbox can be used as a local AI workspace around the existing FUTELVO repository.

Recommended project structure:

- futelvo-youtube/ — source of truth for channel metadata and content records.
- Chatbox — AI workspace for planning, analysis, document processing, and repetitive content operations.
- GitHub — version-controlled storage and review of approved changes.

## FUTELVO Rules

- Channel: FUTELVO
- Handle: @FUTELVO
- Slogan: Where Football Lives.
- Identity: Football • Gaming • Highlights • Shorts
- Current priority: football-first content and World Cup series.
- Never revive retired channel names or old branding.
- Never invent match details, scores, players, venues, dates, or publication data.
- Keep YouTube metadata consistent with the confirmed video record.
- Keep secrets, API keys, OAuth tokens, and passwords out of GitHub.

## Best Immediate Workflow

1. Connect Chatbox to an approved AI provider.
2. Enable Work Mode on desktop when multi-step work is needed.
3. Add only the required MCP servers.
4. Bind a FUTELVO knowledge base or working directory when available.
5. Use the FUTELVO GitHub repository as the project source of truth.
6. Make changes in small, reviewable commits.
7. Verify the result before publishing or deploying anything.

## Safety

Use Smart Approval or Always Ask for filesystem/tool operations. Do not enable Full Access unless the task and environment are trusted and understood.

This file documents the integration plan only; it does not modify Chatbox's upstream architecture or replace upstream functionality.
