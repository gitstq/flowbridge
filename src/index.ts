/**
 * FlowBridge - MCP Server Entry Point
 * Implements the Model Context Protocol server for n8n workflow automation
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { searchNodes, getNodeByName, getNodeEssentials, getNodesByCategory, getCategories, getNodeCount } from './nodes/search.js';
import { validateWorkflow, quickValidate } from './validators/workflow.js';
import { testConnection, listWorkflows, getWorkflow, createWorkflow, updateWorkflow, activateWorkflow, deactivateWorkflow, executeWorkflow, listExecutions, getExecution } from './services/n8n-api.js';
import type { Workflow } from './types.js';
import type { N8nConfig } from './services/n8n-api.js';

// Parse environment configuration
function getConfig(): N8nConfig {
  return {
    baseUrl: process.env.N8N_BASE_URL || 'http://localhost:5678',
    apiKey: process.env.N8N_API_KEY || '',
    instanceName: process.env.N8N_INSTANCE_NAME || 'default',
  };
}

/**
 * Format a validation result for display
 */
function formatValidation(result: ReturnType<typeof validateWorkflow>): string {
  const lines: string[] = [];
  lines.push(`✅ Valid: ${result.valid}`);
  lines.push(`📊 Summary: ${result.summary.errors} errors, ${result.summary.warnings} warnings, ${result.summary.info} info`);

  if (result.issues.length > 0) {
    lines.push('');
    lines.push('📋 Issues:');
    for (const issue of result.issues) {
      const icon = issue.severity === 'error' ? '❌' : issue.severity === 'warning' ? '⚠️' : 'ℹ️';
      lines.push(`  ${icon} [${issue.severity.toUpperCase()}] ${issue.messageZh || issue.message}`);
      if (issue.suggestionZh) {
        lines.push(`     💡 ${issue.suggestionZh}`);
      }
      if (issue.nodeName) {
        lines.push(`     📍 Node: ${issue.nodeName}${issue.field ? ` → ${issue.field}` : ''}`);
      }
    }
  }

  return lines.join('\n');
}

/**
 * Create and configure the MCP server
 */
function createServer(): McpServer {
  const server = new McpServer({
    name: 'flowbridge',
    version: '1.0.0',
    description: '🪶 Lightweight MCP Bridge for n8n Workflow Automation - Node knowledge base, workflow validation, and API management',
  });

  // ===== Node Knowledge Base Tools =====

  server.tool(
    'search_nodes',
    'Search n8n node types by keyword. Supports English and Chinese queries. Returns matching nodes with relevance scores.',
    {
      query: z.string().describe('Search query (e.g., "http request", "数据库", "send email")'),
      category: z.string().optional().describe('Filter by category: trigger, action, transform, logic, ai, communication, database, file, utility, security'),
      limit: z.number().optional().describe('Maximum number of results (default: 10)'),
    },
    async ({ query, category, limit }) => {
      const results = searchNodes(query, {
        category: category as any,
        limit: limit || 10,
      });

      if (results.length === 0) {
        return {
          content: [{
            type: 'text' as const,
            text: `🔍 No nodes found matching "${query}". Try different keywords or check available categories with list_categories.`,
          }],
        };
      }

      const lines: string[] = [];
      lines.push(`🔍 Found ${results.length} node(s) matching "${query}":\n`);

      for (const result of results) {
        const { node, relevanceScore, matchedFields } = result;
        lines.push(`📌 ${node.displayName} (${node.displayNameZh})`);
        lines.push(`   📦 Type: ${node.name}`);
        lines.push(`   🏷️  Category: ${node.category}`);
        lines.push(`   📝 Description: ${node.descriptionZh || node.description}`);
        lines.push(`   ⭐ Relevance: ${relevanceScore} | Matched: ${matchedFields.join(', ')}`);

        if (node.properties.length > 0) {
          lines.push(`   📋 Properties (${node.properties.length}):`);
          for (const prop of node.properties.slice(0, 5)) {
            const req = prop.required ? '✅' : '⬜';
            const opts = prop.options ? ` [${prop.options.map(o => o.value).join(', ')}]` : '';
            lines.push(`     ${req} ${prop.displayName} (${prop.displayNameZh}): ${prop.type}${opts}`);
          }
          if (node.properties.length > 5) {
            lines.push(`     ... and ${node.properties.length - 5} more properties`);
          }
        }
        lines.push('');
      }

      return { content: [{ type: 'text' as const, text: lines.join('\n') }] };
    }
  );

  server.tool(
    'get_node_details',
    'Get detailed information about a specific n8n node type, including all properties and their configurations.',
    {
      nodeType: z.string().describe('The full node type name (e.g., "n8n-nodes-base.httpRequest")'),
    },
    async ({ nodeType }) => {
      const node = getNodeByName(nodeType);

      if (!node) {
        return {
          content: [{
            type: 'text' as const,
            text: `❌ Node type "${nodeType}" not found in the registry. Use search_nodes to find the correct node type name.`,
          }],
        };
      }

      const lines: string[] = [];
      lines.push(`📌 ${node.displayName} (${node.displayNameZh})`);
      lines.push(`📦 Type: ${node.name}`);
      lines.push(`🏷️  Category: ${node.category}`);
      lines.push(`📝 Description: ${node.description}`);
      lines.push(`📝 描述: ${node.descriptionZh}`);
      lines.push(`🔢 Version: ${node.version}`);
      lines.push(`📥 Inputs: ${node.inputs?.join(', ') || 'none'}`);
      lines.push(`📤 Outputs: ${node.outputs?.join(', ') || 'none'}`);

      if (node.properties.length > 0) {
        lines.push(`\n📋 Properties (${node.properties.length}):`);
        for (const prop of node.properties) {
          const req = prop.required ? '✅ REQUIRED' : '⬜ optional';
          lines.push(`\n  ${req} ${prop.displayName} (${prop.displayNameZh})`);
          lines.push(`     Type: ${prop.type} | Name: ${prop.name}`);
          if (prop.description) lines.push(`     Desc: ${prop.description}`);
          if (prop.descriptionZh) lines.push(`     描述: ${prop.descriptionZh}`);
          if (prop.default !== undefined) lines.push(`     Default: ${JSON.stringify(prop.default)}`);
          if (prop.placeholder) lines.push(`     Placeholder: ${prop.placeholder}`);
          if (prop.options) {
            lines.push(`     Options:`);
            for (const opt of prop.options) {
              lines.push(`       - ${opt.name} (${opt.value})${opt.description ? `: ${opt.description}` : ''}`);
            }
          }
        }
      }

      return { content: [{ type: 'text' as const, text: lines.join('\n') }] };
    }
  );

  server.tool(
    'get_node_essentials',
    'Get compact node information (only essential fields) to save tokens. Ideal for quick reference.',
    {
      nodeType: z.string().describe('The full node type name'),
    },
    async ({ nodeType }) => {
      const essentials = getNodeEssentials(nodeType);

      if (!essentials) {
        return {
          content: [{
            type: 'text' as const,
            text: `❌ Node type "${nodeType}" not found.`,
          }],
        };
      }

      const lines: string[] = [];
      lines.push(`📌 ${essentials.displayName} (${essentials.displayNameZh})`);
      lines.push(`📦 ${essentials.name} | 🏷️ ${essentials.category}`);
      lines.push(`📝 ${essentials.descriptionZh}`);

      if (essentials.requiredProperties.length > 0) {
        lines.push(`\n✅ Required Properties:`);
        for (const prop of essentials.requiredProperties) {
          const opts = prop.options ? ` [${prop.options.join(', ')}]` : '';
          lines.push(`  - ${prop.displayName} (${prop.displayNameZh}): ${prop.type}${opts}`);
        }
      }

      return { content: [{ type: 'text' as const, text: lines.join('\n') }] };
    }
  );

  server.tool(
    'list_categories',
    'List all available n8n node categories with node counts.',
    {},
    async () => {
      const categories = getCategories();
      const totalNodes = getNodeCount();

      const lines: string[] = [];
      lines.push(`📦 Node Registry: ${totalNodes} nodes in ${categories.length} categories\n`);

      for (const cat of categories) {
        lines.push(`🏷️  ${cat.category}: ${cat.count} nodes`);
      }

      lines.push(`\n💡 Use search_nodes with a category filter to find nodes in a specific category.`);

      return { content: [{ type: 'text' as const, text: lines.join('\n') }] };
    }
  );

  server.tool(
    'list_nodes_by_category',
    'List all nodes in a specific category.',
    {
      category: z.string().describe('Node category: trigger, action, transform, logic, ai, communication, database, file, utility, security'),
    },
    async ({ category }) => {
      const nodes = getNodesByCategory(category as any);

      if (nodes.length === 0) {
        return {
          content: [{
            type: 'text' as const,
            text: `❌ No nodes found in category "${category}". Use list_categories to see available categories.`,
          }],
        };
      }

      const lines: string[] = [];
      lines.push(`🏷️  Nodes in "${category}" (${nodes.length}):\n`);

      for (const node of nodes) {
        lines.push(`📌 ${node.displayName} (${node.displayNameZh})`);
        lines.push(`   📦 ${node.name}`);
        lines.push(`   📝 ${node.descriptionZh}`);
        lines.push('');
      }

      return { content: [{ type: 'text' as const, text: lines.join('\n') }] };
    }
  );

  // ===== Workflow Validation Tools =====

  server.tool(
    'validate_workflow',
    'Validate an n8n workflow JSON. Checks node types, required properties, connections, triggers, and structure. Returns detailed issues with Chinese suggestions.',
    {
      workflowJson: z.string().describe('The complete workflow JSON as a string'),
      quickMode: z.boolean().optional().describe('If true, only check for critical errors (faster)'),
    },
    async ({ workflowJson, quickMode }) => {
      let workflow: Workflow;
      try {
        workflow = JSON.parse(workflowJson);
      } catch {
        return {
          content: [{
            type: 'text' as const,
            text: '❌ Invalid JSON: Please provide a valid workflow JSON string.',
          }],
        };
      }

      if (!workflow.nodes || !Array.isArray(workflow.nodes)) {
        return {
          content: [{
            type: 'text' as const,
            text: '❌ Invalid workflow: Missing "nodes" array in the workflow JSON.',
          }],
        };
      }

      const result = quickMode ? quickValidate(workflow) : validateWorkflow(workflow);
      const formatted = formatValidation(result);

      return { content: [{ type: 'text' as const, text: formatted }] };
    }
  );

  // ===== n8n API Management Tools =====

  server.tool(
    'n8n_test_connection',
    'Test the connection to your n8n instance. Requires N8N_BASE_URL and N8N_API_KEY environment variables.',
    {},
    async () => {
      const config = getConfig();

      if (!config.apiKey) {
        return {
          content: [{
            type: 'text' as const,
            text: '⚠️ N8N_API_KEY environment variable is not set. Please configure it before using n8n API features.\n\nSet it via:\n  export N8N_API_KEY=your_api_key\n  export N8N_BASE_URL=http://localhost:5678',
          }],
        };
      }

      const result = await testConnection(config);

      if (result.connected) {
        return {
          content: [{
            type: 'text' as const,
            text: `✅ Connected to n8n instance successfully!\n🌐 URL: ${config.baseUrl}\n🔢 Version: ${result.version}\n🆔 Instance: ${result.instanceId}`,
          }],
        };
      }

      return {
        content: [{
          type: 'text' as const,
          text: `❌ Failed to connect to n8n instance.\n🌐 URL: ${config.baseUrl}\n❗ Error: ${result.error}\n\n💡 Make sure n8n is running and the API key is correct.`,
        }],
      };
    }
  );

  server.tool(
    'n8n_list_workflows',
    'List all workflows from your n8n instance.',
    {
      activeOnly: z.boolean().optional().describe('Only show active workflows'),
      limit: z.number().optional().describe('Maximum number of workflows to return (default: 20)'),
    },
    async ({ activeOnly, limit }) => {
      const config = getConfig();

      if (!config.apiKey) {
        return {
          content: [{
            type: 'text' as const,
            text: '⚠️ N8N_API_KEY not configured. Please set N8N_API_KEY and N8N_BASE_URL environment variables.',
          }],
        };
      }

      try {
        const result = await listWorkflows(config, {
          active: activeOnly,
          limit: limit || 20,
        });

        if (result.data.length === 0) {
          return {
            content: [{
              type: 'text' as const,
              text: '📭 No workflows found in your n8n instance.',
            }],
          };
        }

        const lines: string[] = [];
        lines.push(`📋 Workflows (${result.data.length}):\n`);

        for (const wf of result.data) {
          const status = wf.active ? '🟢 Active' : '⚪ Inactive';
          lines.push(`${status} [${wf.id}] ${wf.name}`);
          lines.push(`   📅 Updated: ${wf.updatedAt}`);
          if (wf.tags.length > 0) {
            lines.push(`   🏷️  Tags: ${wf.tags.map(t => t.name).join(', ')}`);
          }
          lines.push('');
        }

        return { content: [{ type: 'text' as const, text: lines.join('\n') }] };
      } catch (error) {
        return {
          content: [{
            type: 'text' as const,
            text: `❌ Failed to list workflows: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    }
  );

  server.tool(
    'n8n_get_workflow',
    'Get detailed information about a specific workflow including its nodes and connections.',
    {
      workflowId: z.string().describe('The workflow ID'),
    },
    async ({ workflowId }) => {
      const config = getConfig();

      if (!config.apiKey) {
        return {
          content: [{
            type: 'text' as const,
            text: '⚠️ N8N_API_KEY not configured.',
          }],
        };
      }

      try {
        const wf = await getWorkflow(config, workflowId);
        const lines: string[] = [];
        lines.push(`📌 Workflow: ${wf.name} [${wf.id}]`);
        lines.push(`🟢 Active: ${wf.active}`);
        lines.push(`📅 Created: ${wf.createdAt}`);
        lines.push(`📅 Updated: ${wf.updatedAt}`);

        if (wf.nodes && wf.nodes.length > 0) {
          lines.push(`\n🔗 Nodes (${wf.nodes.length}):`);
          for (const node of wf.nodes) {
            const known = getNodeByName(node.type);
            const displayName = known ? `${known.displayName} (${known.displayNameZh})` : node.type;
            lines.push(`  📌 ${node.name}: ${displayName}`);
          }
        }

        return { content: [{ type: 'text' as const, text: lines.join('\n') }] };
      } catch (error) {
        return {
          content: [{
            type: 'text' as const,
            text: `❌ Failed to get workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    }
  );

  server.tool(
    'n8n_execute_workflow',
    'Execute a workflow on your n8n instance.',
    {
      workflowId: z.string().describe('The workflow ID to execute'),
      data: z.string().optional().describe('Optional input data as JSON string'),
    },
    async ({ workflowId, data }) => {
      const config = getConfig();

      if (!config.apiKey) {
        return {
          content: [{
            type: 'text' as const,
            text: '⚠️ N8N_API_KEY not configured.',
          }],
        };
      }

      try {
        let parsedData: Record<string, unknown> | undefined;
        if (data) {
          parsedData = JSON.parse(data);
        }

        const execution = await executeWorkflow(config, workflowId, parsedData);
        const lines: string[] = [];
        lines.push(`🚀 Workflow execution started!`);
        lines.push(`🆔 Execution ID: ${execution.id}`);
        lines.push(`📊 Status: ${execution.status}`);
        lines.push(`⏱️  Started: ${execution.startedAt}`);

        if (execution.finished) {
          lines.push(`✅ Finished: ${execution.stoppedAt}`);
        } else {
          lines.push(`⏳ Still running... Use n8n_get_execution to check status.`);
        }

        return { content: [{ type: 'text' as const, text: lines.join('\n') }] };
      } catch (error) {
        return {
          content: [{
            type: 'text' as const,
            text: `❌ Failed to execute workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    }
  );

  server.tool(
    'n8n_activate_workflow',
    'Activate or deactivate a workflow.',
    {
      workflowId: z.string().describe('The workflow ID'),
      activate: z.boolean().describe('true to activate, false to deactivate'),
    },
    async ({ workflowId, activate }) => {
      const config = getConfig();

      if (!config.apiKey) {
        return {
          content: [{
            type: 'text' as const,
            text: '⚠️ N8N_API_KEY not configured.',
          }],
        };
      }

      try {
        const result = activate
          ? await activateWorkflow(config, workflowId)
          : await deactivateWorkflow(config, workflowId);

        const status = result.active ? '🟢 Activated' : '⚪ Deactivated';
        return {
          content: [{
            type: 'text' as const,
            text: `${status} workflow "${result.name}" [${result.id}] successfully.`,
          }],
        };
      } catch (error) {
        return {
          content: [{
            type: 'text' as const,
            text: `❌ Failed to ${activate ? 'activate' : 'deactivate'} workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    }
  );

  server.tool(
    'n8n_list_executions',
    'List recent workflow executions.',
    {
      limit: z.number().optional().describe('Maximum number of executions (default: 10)'),
      workflowId: z.string().optional().describe('Filter by workflow ID'),
    },
    async ({ limit, workflowId }) => {
      const config = getConfig();

      if (!config.apiKey) {
        return {
          content: [{
            type: 'text' as const,
            text: '⚠️ N8N_API_KEY not configured.',
          }],
        };
      }

      try {
        const result = await listExecutions(config, {
          limit: limit || 10,
          workflowId,
        });

        if (result.data.length === 0) {
          return {
            content: [{
              type: 'text' as const,
              text: '📭 No executions found.',
            }],
          };
        }

        const lines: string[] = [];
        lines.push(`📋 Recent Executions (${result.data.length}):\n`);

        for (const exec of result.data) {
          const statusIcon = exec.status === 'success' ? '✅' : exec.status === 'error' ? '❌' : '⏳';
          lines.push(`${statusIcon} [${exec.id}] ${exec.status.toUpperCase()}`);
          lines.push(`   ⏱️  ${exec.startedAt}${exec.stoppedAt ? ` → ${exec.stoppedAt}` : ''}`);
          lines.push('');
        }

        return { content: [{ type: 'text' as const, text: lines.join('\n') }] };
      } catch (error) {
        return {
          content: [{
            type: 'text' as const,
            text: `❌ Failed to list executions: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    }
  );

  return server;
}

/**
 * Start the FlowBridge MCP server
 */
async function main(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('FlowBridge failed to start:', error);
  process.exit(1);
});

export { createServer };
