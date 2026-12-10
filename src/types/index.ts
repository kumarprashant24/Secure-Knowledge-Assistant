export type AuthenticatedTeam = 'hr' | 'finance' | 'general' | 'admin';

export type AskStatus = 'answered' | 'not_found';

export interface Citation {
  document_id: string;
  document_name: string;
  section_id: string;
  section_heading: string;
  version: string;
}

export interface AskResponse {
  success: true;
  answer: string;
  citations: Citation[];
  status: AskStatus;
}

export interface RetrievedChunk {
  documentUuid: string;
  documentId: string;
  documentName: string;
  sectionId: string;
  sectionHeading: string;
  version: string;
  team: string;
  content: string;
  score: number;
}

export interface AuthContext {
  apiKeyId: string;
  team: AuthenticatedTeam;
}

export const I_DONT_KNOW =
  "I don't know. The available documents do not contain sufficient information to answer this question.";

export const NOT_FOUND_GENERIC = 'The requested resource was not found.';