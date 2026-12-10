process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgresql://ska:ska_password@localhost:5432/secure_knowledge';
process.env.EMBEDDING_PROVIDER = 'mock';
process.env.LLM_PROVIDER = 'anthropic';