import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { hasSufficientEvidence, retrieveForTeam } from '../retrieval/retrievalService.js';
import { generateAnswer, rewriteQuery } from '../services/llmService.js';
import type { AskResponse, AuthenticatedTeam, Citation, RetrievedChunk } from '../types/index.js';
import { I_DONT_KNOW } from '../types/index.js';

const AgentState = Annotation.Root({
  team: Annotation<AuthenticatedTeam>(),
  question: Annotation<string>(),
  workingQuery: Annotation<string>(),
  chunks: Annotation<RetrievedChunk[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  rewriteUsed: Annotation<boolean>({
    reducer: (_prev, next) => next,
    default: () => false,
  }),
  answer: Annotation<string>(),
  citations: Annotation<Citation[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  status: Annotation<'answered' | 'not_found'>(),
});

type State = typeof AgentState.State;

async function retrieveNode(state: State): Promise<Partial<State>> {
  const chunks = await retrieveForTeam(state.team, state.workingQuery, 6);
  return { chunks };
}

function routeAfterEvaluate(state: State): 'rewrite' | 'generate' | 'finish' {
  if (hasSufficientEvidence(state.chunks)) return 'generate';
  if (!state.rewriteUsed) return 'rewrite';
  return 'finish';
}

async function rewriteNode(state: State): Promise<Partial<State>> {
  const workingQuery = await rewriteQuery(state.question);
  return { workingQuery: workingQuery || state.question, rewriteUsed: true };
}

async function generateNode(state: State): Promise<Partial<State>> {
  const answer = await generateAnswer(state.question, state.chunks);
  const citations: Citation[] = state.chunks.map((c) => ({
    document_id: c.documentId,
    document_name: c.documentName,
    section_id: c.sectionId,
    section_heading: c.sectionHeading,
    version: c.version,
  }));
  return { answer, citations, status: 'answered' };
}

async function finishNode(): Promise<Partial<State>> {
  return { status: 'not_found', answer: I_DONT_KNOW, citations: [] };
}

const graph = new StateGraph(AgentState)
  .addNode('retrieve', retrieveNode)
  .addNode('rewrite', rewriteNode)
  .addNode('generate', generateNode)
  .addNode('finish', finishNode)
  .addEdge(START, 'retrieve')
  .addConditionalEdges('retrieve', routeAfterEvaluate, {
    rewrite: 'rewrite',
    generate: 'generate',
    finish: 'finish',
  })
  .addEdge('rewrite', 'retrieve')
  .addEdge('generate', END)
  .addEdge('finish', END);

const compiled = graph.compile();

export async function runKnowledgeAgent(team: AuthenticatedTeam, question: string): Promise<AskResponse> {
  const result = await compiled.invoke({
    team,
    question,
    workingQuery: question,
    rewriteUsed: false,
  });

  if (result.status === 'not_found' || !result.answer) {
    return { success: true, answer: I_DONT_KNOW, citations: [], status: 'not_found' };
  }

  return {
    success: true,
    answer: result.answer,
    citations: result.citations ?? [],
    status: 'answered',
  };
}