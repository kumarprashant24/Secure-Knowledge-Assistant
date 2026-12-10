# Claude MCP setup (Streamable HTTP)

## Server

The MCP server listens on `http://localhost:3001/mcp` when the app is running.

Authenticate every request with header:

```
X-API-Key: general_key
```

For **ChatGPT** (no custom headers), put the dev key in the URL query string:

```
https://your-ngrok-host/mcp?api_key=general_key
```

Use HTTPS ngrok URLs only for remote connectors.

Use `hr_key` or `finance_key` for other team scopes.

## Claude Desktop configuration example

Add to your MCP settings (adjust host if remote):

```json
{
  "mcpServers": {
    "secure-knowledge-assistant": {
      "url": "http://localhost:3001/mcp",
      "headers": {
        "X-API-Key": "general_key"
      }
    }
  }
}
```

## Tools exposed

1. `search_knowledge` — semantic search with reranking (team-filtered)
2. `get_document_section` — fetch one section by IDs (generic 404 when unauthorized)
3. `list_sources` — list documents visible to the authenticated team

Team is always resolved from the API key. Tool arguments must not include team names.

## Manual smoke test

```bash
curl -s http://localhost:3001/health
```

Initialize and call tools using an MCP-capable client (Claude Desktop, MCP Inspector) with the URL and API key above.

Assessment MCP checklist for ChatGPT: [MCP_CHATGPT_TESTING.md](./MCP_CHATGPT_TESTING.md).