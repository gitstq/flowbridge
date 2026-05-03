/**
 * FlowBridge - n8n API Service
 * Handles communication with n8n REST API for workflow management
 */

import type { N8nWorkflowResponse, N8nExecutionResponse, Workflow } from '../types.js';

/** n8n API service configuration */
export interface N8nConfig {
  baseUrl: string;
  apiKey: string;
  instanceName?: string;
}

/** API error with context */
export class N8nApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public endpoint: string
  ) {
    super(message);
    this.name = 'N8nApiError';
  }
}

/**
 * Create headers for n8n API requests
 */
function createHeaders(apiKey: string): Record<string, string> {
  return {
    'X-N8N-API-KEY': apiKey,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

/**
 * Make an API request to n8n
 */
async function apiRequest<T>(
  config: N8nConfig,
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const url = `${config.baseUrl.replace(/\/$/, '')}${path}`;

  const options: RequestInit = {
    method,
    headers: createHeaders(config.apiKey),
  };

  if (body && method !== 'GET') {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  if (!response.ok) {
    const errorBody = await response.text().catch(() => 'Unknown error');
    throw new N8nApiError(
      `n8n API error: ${response.status} ${response.statusText} - ${errorBody}`,
      response.status,
      path
    );
  }

  return response.json() as Promise<T>;
}

/**
 * Test connection to n8n instance
 */
export async function testConnection(config: N8nConfig): Promise<{
  connected: boolean;
  version?: string;
  instanceId?: string;
  error?: string;
}> {
  try {
    const data = await apiRequest<{ version: string; instanceId: string }>(
      config, 'GET', '/api/v1/info'
    );
    return {
      connected: true,
      version: data.version,
      instanceId: data.instanceId,
    };
  } catch (error) {
    if (error instanceof N8nApiError) {
      return { connected: false, error: error.message };
    }
    return {
      connected: false,
      error: error instanceof Error ? error.message : 'Connection failed',
    };
  }
}

/**
 * List all workflows
 */
export async function listWorkflows(
  config: N8nConfig,
  options?: { active?: boolean; limit?: number; cursor?: string }
): Promise<{ data: N8nWorkflowResponse[]; nextCursor?: string }> {
  const params = new URLSearchParams();
  if (options?.active !== undefined) params.set('active', String(options.active));
  if (options?.limit) params.set('limit', String(options.limit));
  if (options?.cursor) params.set('cursor', options.cursor);

  const query = params.toString();
  const path = `/api/v1/workflows${query ? `?${query}` : ''}`;

  return apiRequest(config, 'GET', path);
}

/**
 * Get a specific workflow by ID
 */
export async function getWorkflow(
  config: N8nConfig,
  workflowId: string
): Promise<N8nWorkflowResponse & { nodes?: Workflow['nodes']; connections?: Workflow['connections'] }> {
  return apiRequest(config, 'GET', `/api/v1/workflows/${workflowId}`);
}

/**
 * Create a new workflow
 */
export async function createWorkflow(
  config: N8nConfig,
  workflow: { name: string; nodes?: Workflow['nodes']; connections?: Workflow['connections']; settings?: Record<string, unknown>; tags?: Array<{ name: string }> }
): Promise<N8nWorkflowResponse> {
  return apiRequest(config, 'POST', '/api/v1/workflows', workflow);
}

/**
 * Update an existing workflow
 */
export async function updateWorkflow(
  config: N8nConfig,
  workflowId: string,
  workflow: { name?: string; nodes?: Workflow['nodes']; connections?: Workflow['connections']; active?: boolean; settings?: Record<string, unknown> }
): Promise<N8nWorkflowResponse> {
  return apiRequest(config, 'PUT', `/api/v1/workflows/${workflowId}`, workflow);
}

/**
 * Delete a workflow
 */
export async function deleteWorkflow(
  config: N8nConfig,
  workflowId: string
): Promise<void> {
  await apiRequest(config, 'DELETE', `/api/v1/workflows/${workflowId}`);
}

/**
 * Activate a workflow
 */
export async function activateWorkflow(
  config: N8nConfig,
  workflowId: string
): Promise<N8nWorkflowResponse> {
  return apiRequest(config, 'POST', `/api/v1/workflows/${workflowId}/activate`);
}

/**
 * Deactivate a workflow
 */
export async function deactivateWorkflow(
  config: N8nConfig,
  workflowId: string
): Promise<N8nWorkflowResponse> {
  return apiRequest(config, 'POST', `/api/v1/workflows/${workflowId}/deactivate`);
}

/**
 * Execute a workflow
 */
export async function executeWorkflow(
  config: N8nConfig,
  workflowId: string,
  data?: Record<string, unknown>
): Promise<N8nExecutionResponse> {
  return apiRequest(config, 'POST', `/api/v1/workflows/${workflowId}/run`, { data });
}

/**
 * Get execution details
 */
export async function getExecution(
  config: N8nConfig,
  executionId: string
): Promise<N8nExecutionResponse> {
  return apiRequest(config, 'GET', `/api/v1/executions/${executionId}`);
}

/**
 * List executions
 */
export async function listExecutions(
  config: N8nConfig,
  options?: { limit?: number; cursor?: string; workflowId?: string; status?: string }
): Promise<{ data: N8nExecutionResponse[]; nextCursor?: string }> {
  const params = new URLSearchParams();
  if (options?.limit) params.set('limit', String(options.limit));
  if (options?.cursor) params.set('cursor', options.cursor);
  if (options?.workflowId) params.set('workflowId', options.workflowId);
  if (options?.status) params.set('status', options.status);

  const query = params.toString();
  const path = `/api/v1/executions${query ? `?${query}` : ''}`;

  return apiRequest(config, 'GET', path);
}
