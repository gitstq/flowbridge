/**
 * FlowBridge - Unit Tests
 * Tests for node search, workflow validation, and core functionality
 */

import { describe, it, expect } from 'vitest';
import { searchNodes, getNodeByName, getNodeEssentials, getCategories, getNodeCount, getNodesByCategory } from '../src/nodes/search.js';
import { validateWorkflow, quickValidate } from '../src/validators/workflow.js';

describe('Node Search', () => {
  it('should find HTTP Request node by English name', () => {
    const results = searchNodes('http request');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].node.name).toBe('n8n-nodes-base.httpRequest');
  });

  it('should find nodes by Chinese name', () => {
    const results = searchNodes('定时触发器');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].node.name).toBe('n8n-nodes-base.scheduleTrigger');
  });

  it('should find nodes by alias', () => {
    const results = searchNodes('curl');
    expect(results.length).toBeGreaterThan(0);
    expect(results.some(r => r.node.name === 'n8n-nodes-base.httpRequest')).toBe(true);
  });

  it('should find email node by Chinese query', () => {
    const results = searchNodes('发送邮件');
    expect(results.length).toBeGreaterThan(0);
  });

  it('should filter by category', () => {
    const results = searchNodes('trigger', { category: 'trigger' });
    for (const result of results) {
      expect(result.node.category).toBe('trigger');
    }
  });

  it('should respect limit parameter', () => {
    const results = searchNodes('node', { limit: 3 });
    expect(results.length).toBeLessThanOrEqual(3);
  });

  it('should return empty for non-matching query', () => {
    const results = searchNodes('xyznonexistent12345');
    expect(results.length).toBe(0);
  });

  it('should get node by exact name', () => {
    const node = getNodeByName('n8n-nodes-base.if');
    expect(node).toBeDefined();
    expect(node?.displayName).toBe('IF');
    expect(node?.displayNameZh).toBe('条件判断');
  });

  it('should return undefined for unknown node name', () => {
    const node = getNodeByName('nonexistent.node');
    expect(node).toBeUndefined();
  });

  it('should get node essentials', () => {
    const essentials = getNodeEssentials('n8n-nodes-base.webhook');
    expect(essentials).not.toBeNull();
    expect(essentials?.requiredProperties.length).toBeGreaterThan(0);
  });

  it('should return null essentials for unknown node', () => {
    const essentials = getNodeEssentials('nonexistent.node');
    expect(essentials).toBeNull();
  });

  it('should get categories', () => {
    const categories = getCategories();
    expect(categories.length).toBeGreaterThan(0);
    expect(categories[0].count).toBeGreaterThan(0);
  });

  it('should get node count', () => {
    const count = getNodeCount();
    expect(count).toBeGreaterThan(0);
  });

  it('should get nodes by category', () => {
    const aiNodes = getNodesByCategory('ai');
    expect(aiNodes.length).toBeGreaterThan(0);
    for (const node of aiNodes) {
      expect(node.category).toBe('ai');
    }
  });
});

describe('Workflow Validation', () => {
  it('should validate a valid workflow', () => {
    const workflow = {
      name: 'Test Workflow',
      nodes: [
        {
          name: 'Schedule Trigger',
          type: 'n8n-nodes-base.scheduleTrigger',
          typeVersion: 1.2,
          parameters: { rule: { interval: [{ field: 'hours', hoursInterval: 1 }] } },
        },
        {
          name: 'HTTP Request',
          type: 'n8n-nodes-base.httpRequest',
          typeVersion: 4.2,
          parameters: { method: 'GET', url: 'https://api.example.com' },
        },
      ],
      connections: {
        'Schedule Trigger': {
          main: [{ node: 'HTTP Request', type: 'main', index: 0 }],
        },
      },
    };

    const result = validateWorkflow(workflow);
    expect(result.valid).toBe(true);
    expect(result.summary.errors).toBe(0);
  });

  it('should detect unknown node types', () => {
    const workflow = {
      name: 'Invalid Workflow',
      nodes: [
        {
          name: 'Bad Node',
          type: 'n8n-nodes-base.nonexistent',
          typeVersion: 1,
          parameters: {},
        },
      ],
      connections: {},
    };

    const result = validateWorkflow(workflow);
    expect(result.valid).toBe(false);
    expect(result.summary.errors).toBeGreaterThan(0);
    expect(result.issues.some(i => i.message.includes('Unknown node type'))).toBe(true);
  });

  it('should detect missing required properties', () => {
    const workflow = {
      name: 'Missing Props',
      nodes: [
        {
          name: 'My Webhook',
          type: 'n8n-nodes-base.webhook',
          typeVersion: 2,
          parameters: {}, // Missing required: httpMethod, path
        },
      ],
      connections: {},
    };

    const result = validateWorkflow(workflow);
    expect(result.summary.warnings).toBeGreaterThan(0);
    expect(result.issues.some(i => i.message.includes('Missing required property'))).toBe(true);
  });

  it('should detect empty workflow', () => {
    const workflow = {
      name: 'Empty',
      nodes: [],
      connections: {},
    };

    const result = validateWorkflow(workflow);
    expect(result.valid).toBe(false);
    expect(result.issues.some(i => i.message.includes('no nodes'))).toBe(true);
  });

  it('should detect duplicate node names', () => {
    const workflow = {
      name: 'Duplicates',
      nodes: [
        {
          name: 'Same Name',
          type: 'n8n-nodes-base.noOp',
          typeVersion: 1,
          parameters: {},
        },
        {
          name: 'Same Name',
          type: 'n8n-nodes-base.noOp',
          typeVersion: 1,
          parameters: {},
        },
      ],
      connections: {},
    };

    const result = validateWorkflow(workflow);
    expect(result.valid).toBe(false);
    expect(result.issues.some(i => i.message.includes('Duplicate node name'))).toBe(true);
  });

  it('should warn about missing trigger', () => {
    const workflow = {
      name: 'No Trigger',
      nodes: [
        {
          name: 'Action',
          type: 'n8n-nodes-base.httpRequest',
          typeVersion: 4.2,
          parameters: { method: 'GET', url: 'https://example.com' },
        },
      ],
      connections: {},
    };

    const result = validateWorkflow(workflow);
    expect(result.summary.warnings).toBeGreaterThan(0);
    expect(result.issues.some(i => i.message.includes('trigger'))).toBe(true);
  });

  it('should detect invalid connection targets', () => {
    const workflow = {
      name: 'Bad Connection',
      nodes: [
        {
          name: 'Trigger',
          type: 'n8n-nodes-base.scheduleTrigger',
          typeVersion: 1.2,
          parameters: { rule: { interval: [{ field: 'hours', hoursInterval: 1 }] } },
        },
      ],
      connections: {
        'Trigger': {
          main: [{ node: 'NonExistent', type: 'main', index: 0 }],
        },
      },
    };

    const result = validateWorkflow(workflow);
    expect(result.summary.errors).toBeGreaterThan(0);
    expect(result.issues.some(i => i.message.includes('does not exist'))).toBe(true);
  });

  it('quick validate should only check critical errors', () => {
    const workflow = {
      name: 'Quick Test',
      nodes: [
        {
          name: 'Bad Node',
          type: 'n8n-nodes-base.nonexistent',
          typeVersion: 1,
          parameters: {},
        },
      ],
      connections: {},
    };

    const result = quickValidate(workflow);
    expect(result.valid).toBe(false);
    expect(result.summary.errors).toBeGreaterThan(0);
  });

  it('should provide Chinese suggestions for errors', () => {
    const workflow = {
      name: '中文测试',
      nodes: [
        {
          name: '错误节点',
          type: 'n8n-nodes-base.typoNode',
          typeVersion: 1,
          parameters: {},
        },
      ],
      connections: {},
    };

    const result = validateWorkflow(workflow);
    expect(result.issues.length).toBeGreaterThan(0);
    const issue = result.issues[0];
    expect(issue.messageZh).toBeDefined();
    expect(issue.messageZh.length).toBeGreaterThan(0);
  });
});
