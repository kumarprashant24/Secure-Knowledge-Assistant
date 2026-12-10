# Architecture

```mermaid
flowchart TB
  subgraph clients [Clients]
    Claude[Claude MCP Client]
    Apps[Company Apps]
  end

  subgraph edge [Edge]
    REST[Express REST API]
    MCP[MCP Streamable HTTP]
    Auth[API Key Middleware]
  end

  subgraph core [Core Services]
    Agent[LangGraph Agent]
    Retrieval[Semantic Retrieval]
    Rerank[Cross-Encoder Reranker]
    Ingest[Document Ingestion]
  end

  subgraph data [Data]
    PG[(PostgreSQL + pgvector)]
    Audit[(Audit Logs)]
  end

  Claude --> MCP
  Apps --> REST
  REST --> Auth
  MCP --> Auth
  Auth --> Agent
  Auth --> Retrieval
  Agent --> Retrieval
  Retrieval --> PG
  Retrieval --> Rerank
  Agent --> LLM[Claude / OpenAI]
  Ingest --> PG
  REST --> Audit
  MCP --> Audit
```