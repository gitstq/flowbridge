/**
 * FlowBridge - Workflow Validator
 * Multi-level workflow validation engine with intelligent suggestions
 */

import type { Workflow, WorkflowNode, ValidationIssue, ValidationResult, ValidationSeverity } from '../types.js';
import { getNodeByName } from '../nodes/search.js';

/**
 * Known n8n node name patterns for fuzzy matching
 */
const KNOWN_NODE_PATTERNS: Record<string, string[]> = {
  'n8n-nodes-base': [
    'httpRequest', 'webhook', 'scheduleTrigger', 'manualTrigger', 'set', 'code',
    'if', 'switch', 'merge', 'splitInBatches', 'slack', 'telegram', 'emailSend',
    'emailTrigger', 'postgres', 'mysql', 'redis', 'respondToWebhook', 'wait',
    'executeWorkflow', 'noOp', 'readWriteFile', 'dateTime', 'crypto', 'errorTrigger',
  ],
  '@n8n/n8n-nodes-langchain': ['agent', 'openAi', 'chainLlm'],
};

/**
 * Find the closest matching node name using Levenshtein distance
 */
function findClosestNodeName(input: string): string | null {
  const normalizedInput = input.toLowerCase().replace(/[^a-z0-9.]/g, '');

  let bestMatch: string | null = null;
  let bestDistance = Infinity;

  for (const [prefix, names] of Object.entries(KNOWN_NODE_PATTERNS)) {
    for (const name of names) {
      const fullName = `${prefix}.${name}`;
      const normalized = fullName.toLowerCase().replace(/[^a-z0-9.]/g, '');

      // Check if the input contains the node name or vice versa
      if (normalizedInput.includes(name.toLowerCase()) || name.toLowerCase().includes(normalizedInput)) {
        return fullName;
      }

      // Calculate Levenshtein distance
      const distance = levenshteinDistance(normalizedInput, normalized);
      if (distance < bestDistance && distance <= Math.max(normalizedInput.length, normalized.length) * 0.4) {
        bestDistance = distance;
        bestMatch = fullName;
      }
    }
  }

  return bestMatch;
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Add a validation issue
 */
function addIssue(
  issues: ValidationIssue[],
  severity: ValidationSeverity,
  message: string,
  messageZh: string,
  opts?: { nodeId?: string; nodeName?: string; field?: string; suggestion?: string; suggestionZh?: string }
): void {
  issues.push({ severity, message, messageZh, ...opts });
}

/**
 * Validate a single node
 */
function validateNode(node: WorkflowNode, issues: ValidationIssue[]): void {
  // Check if node type exists in registry
  const knownNode = getNodeByName(node.type);

  if (!knownNode) {
    // Try to find a close match
    const suggestion = findClosestNodeName(node.type);
    addIssue(issues, 'error',
      `Unknown node type: "${node.type}"`,
      `未知的节点类型："${node.type}"`,
      {
        nodeId: node.id,
        nodeName: node.name,
        field: 'type',
        suggestion: suggestion ? `Did you mean "${suggestion}"?` : undefined,
        suggestionZh: suggestion ? `您是否想使用"${suggestion}"？` : undefined,
      }
    );
    return;
  }

  // Check required properties
  for (const prop of knownNode.properties) {
    if (prop.required && !(prop.name in node.parameters)) {
      addIssue(issues, 'warning',
        `Missing required property "${prop.displayName}" (${prop.displayNameZh}) in node "${node.name}"`,
        `节点"${node.name}"缺少必需属性"${prop.displayName}" (${prop.displayNameZh})`,
        {
          nodeId: node.id,
          nodeName: node.name,
          field: prop.name,
          suggestion: `Add "${prop.name}" to the node parameters`,
          suggestionZh: `请为该节点添加"${prop.name}"参数`,
        }
      );
    }
  }

  // Check node name uniqueness
  if (!node.name || node.name.trim().length === 0) {
    addIssue(issues, 'error',
      'Node has an empty name',
      '节点名称为空',
      { nodeId: node.id, suggestion: 'Give the node a descriptive name', suggestionZh: '请为节点设置一个描述性名称' }
    );
  }
}

/**
 * Validate workflow connections
 */
function validateConnections(workflow: Workflow, issues: ValidationIssue[]): void {
  const nodeNames = new Set(workflow.nodes.map((n) => n.name));

  for (const [sourceName, targets] of Object.entries(workflow.connections)) {
    if (!nodeNames.has(sourceName)) {
      addIssue(issues, 'error',
        `Connection source node "${sourceName}" does not exist in the workflow`,
        `连接源节点"${sourceName}"在工作流中不存在`,
        { field: sourceName }
      );
      continue;
    }

    for (const [outputType, connections] of Object.entries(targets)) {
      for (const conn of connections) {
        if (!nodeNames.has(conn.node)) {
          addIssue(issues, 'error',
            `Connection target node "${conn.node}" does not exist in the workflow`,
            `连接目标节点"${conn.node}"在工作流中不存在`,
            { field: conn.node }
          );
        }
      }
    }
  }
}

/**
 * Validate trigger nodes
 */
function validateTriggers(workflow: Workflow, issues: ValidationIssue[]): void {
  const triggerNodes = workflow.nodes.filter((n) => {
    const known = getNodeByName(n.type);
    return known && known.category === 'trigger';
  });

  if (triggerNodes.length === 0) {
    addIssue(issues, 'warning',
      'No trigger node found in the workflow. The workflow may not start automatically.',
      '工作流中未找到触发器节点。工作流可能无法自动启动。',
      { suggestion: 'Add a Schedule Trigger, Webhook, or Manual Trigger node', suggestionZh: '请添加定时触发器、Webhook或手动触发器节点' }
    );
  }

  // Check for multiple trigger nodes (warning, not error)
  if (triggerNodes.length > 1) {
    addIssue(issues, 'info',
      `Found ${triggerNodes.length} trigger nodes. This is valid but may cause unexpected behavior.`,
      `发现${triggerNodes.length}个触发器节点。这是合法的，但可能导致意外行为。`,
    );
  }
}

/**
 * Validate workflow structure
 */
function validateStructure(workflow: Workflow, issues: ValidationIssue[]): void {
  // Check for empty workflow
  if (workflow.nodes.length === 0) {
    addIssue(issues, 'error',
      'Workflow has no nodes',
      '工作流没有任何节点',
      { suggestion: 'Add at least a trigger node and an action node', suggestionZh: '请至少添加一个触发器节点和一个操作节点' }
    );
    return;
  }

  // Check for disconnected nodes
  const connectedNodes = new Set<string>();
  connectedNodes.add(Object.keys(workflow.connections)[0]); // First node is connected

  for (const targets of Object.values(workflow.connections)) {
    for (const connections of Object.values(targets)) {
      for (const conn of connections) {
        connectedNodes.add(conn.node);
      }
    }
  }

  for (const node of workflow.nodes) {
    if (!connectedNodes.has(node.name) && !workflow.connections[node.name]) {
      // Check if this node is a source in connections
      const isSource = Object.keys(workflow.connections).includes(node.name);
      if (!isSource) {
        addIssue(issues, 'warning',
          `Node "${node.name}" (${node.type}) appears to be disconnected from the workflow`,
          `节点"${node.name}" (${node.type}) 似乎与工作流断开连接`,
          {
            nodeId: node.id,
            nodeName: node.name,
            suggestion: 'Connect this node to the workflow or remove it',
            suggestionZh: '请将该节点连接到工作流中，或将其移除',
          }
        );
      }
    }
  }

  // Check for duplicate node names
  const nameCount = new Map<string, number>();
  for (const node of workflow.nodes) {
    nameCount.set(node.name, (nameCount.get(node.name) || 0) + 1);
  }
  for (const [name, count] of nameCount.entries()) {
    if (count > 1) {
      addIssue(issues, 'error',
        `Duplicate node name "${name}" found ${count} times. Node names must be unique.`,
        `发现重复的节点名称"${name}"，共${count}次。节点名称必须唯一。`,
        { field: name, suggestion: 'Rename nodes to have unique names', suggestionZh: '请重命名节点以确保名称唯一' }
      );
    }
  }
}

/**
 * Main validation function
 * Performs multi-level validation on an n8n workflow
 * @param workflow - The workflow to validate
 * @returns Validation result with all issues
 */
export function validateWorkflow(workflow: Workflow): ValidationResult {
  const issues: ValidationIssue[] = [];

  // Level 1: Structure validation
  validateStructure(workflow, issues);

  // Level 2: Node validation
  for (const node of workflow.nodes) {
    validateNode(node, issues);
  }

  // Level 3: Connection validation
  validateConnections(workflow, issues);

  // Level 4: Trigger validation
  validateTriggers(workflow, issues);

  const summary = {
    errors: issues.filter((i) => i.severity === 'error').length,
    warnings: issues.filter((i) => i.severity === 'warning').length,
    info: issues.filter((i) => i.severity === 'info').length,
  };

  return {
    valid: summary.errors === 0,
    issues,
    summary,
  };
}

/**
 * Quick validation - only checks for critical errors
 * Faster than full validation, suitable for real-time feedback
 */
export function quickValidate(workflow: Workflow): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (workflow.nodes.length === 0) {
    addIssue(issues, 'error', 'Workflow has no nodes', '工作流没有任何节点');
    return { valid: false, issues, summary: { errors: 1, warnings: 0, info: 0 } };
  }

  for (const node of workflow.nodes) {
    const knownNode = getNodeByName(node.type);
    if (!knownNode) {
      const suggestion = findClosestNodeName(node.type);
      addIssue(issues, 'error',
        `Unknown node type: "${node.type}"`,
        `未知的节点类型："${node.type}"`,
        {
          nodeId: node.id,
          nodeName: node.name,
          suggestion: suggestion ? `Did you mean "${suggestion}"?` : undefined,
          suggestionZh: suggestion ? `您是否想使用"${suggestion}"？` : undefined,
        }
      );
    }
  }

  const summary = {
    errors: issues.filter((i) => i.severity === 'error').length,
    warnings: 0,
    info: 0,
  };

  return { valid: summary.errors === 0, issues, summary };
}
