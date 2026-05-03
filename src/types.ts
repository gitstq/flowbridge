/**
 * FlowBridge - Node Type Definitions
 * Defines the structure for n8n node metadata used in the knowledge base
 */

/** Supported node categories in n8n */
export type NodeCategory =
  | 'trigger'
  | 'action'
  | 'transform'
  | 'logic'
  | 'ai'
  | 'communication'
  | 'data'
  | 'utility'
  | 'file'
  | 'security'
  | 'database'
  | 'devops'
  | 'finance'
  | 'social';

/** Property type for node parameters */
export type PropertyType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'options'
  | 'collection'
  | 'fixedCollection'
  | 'multiOptions'
  | 'json'
  | 'notice';

/** Node property definition */
export interface NodeProperty {
  name: string;
  displayName: string;
  displayNameZh: string;
  type: PropertyType;
  required: boolean;
  default?: unknown;
  description?: string;
  descriptionZh?: string;
  options?: Array<{ name: string; value: string; description?: string }>;
  placeholder?: string;
}

/** Node type definition */
export interface NodeType {
  name: string;
  displayName: string;
  displayNameZh: string;
  description: string;
  descriptionZh: string;
  category: NodeCategory;
  icon?: string;
  color?: string;
  properties: NodeProperty[];
  inputs?: string[];
  outputs?: string[];
  version: number;
  defaults?: {
    name: string;
    color: string;
  };
}

/** Validation severity level */
export type ValidationSeverity = 'error' | 'warning' | 'info';

/** Validation result for a single check */
export interface ValidationIssue {
  severity: ValidationSeverity;
  message: string;
  messageZh: string;
  nodeId?: string;
  nodeName?: string;
  field?: string;
  suggestion?: string;
  suggestionZh?: string;
}

/** Workflow validation result */
export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  summary: {
    errors: number;
    warnings: number;
    info: number;
  };
}

/** n8n workflow node instance */
export interface WorkflowNode {
  id?: string;
  name: string;
  type: string;
  typeVersion: number;
  parameters: Record<string, unknown>;
  position?: [number, number];
  credentials?: Record<string, unknown>;
}

/** n8n workflow definition */
export interface Workflow {
  name: string;
  nodes: WorkflowNode[];
  connections: Record<string, Record<string, Array<{ node: string; type: string; index: number }>>>;
  active?: boolean;
  settings?: Record<string, unknown>;
  staticData?: unknown;
  tags?: Array<{ name: string }>;
}

/** Search result for node queries */
export interface NodeSearchResult {
  node: NodeType;
  relevanceScore: number;
  matchedFields: string[];
}

/** n8n API response types */
export interface N8nWorkflowResponse {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  tags: Array<{ id: string; name: string }>;
}

export interface N8nExecutionResponse {
  id: string;
  finished: boolean;
  mode: string;
  startedAt: string;
  stoppedAt?: string;
  status: 'success' | 'error' | 'waiting' | 'running' | 'canceled';
  workflowData?: Workflow;
}
