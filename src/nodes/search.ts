/**
 * FlowBridge - Node Search Engine
 * Provides fuzzy search and category-based filtering for the node knowledge base
 */

import type { NodeType, NodeCategory, NodeSearchResult } from '../types.js';
import { NODE_REGISTRY, NODE_ALIASES } from './registry.js';

/**
 * Normalizes a string for search matching
 * - Converts to lowercase
 * - Removes special characters
 * - Handles common abbreviations
 */
function normalize(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Calculates relevance score between a query and a node
 * Uses weighted matching across multiple fields
 */
function calculateRelevance(query: string, node: NodeType): { score: number; matchedFields: string[] } {
  const normalizedQuery = normalize(query);
  const queryTerms = normalizedQuery.split(' ').filter(Boolean);
  const matchedFields: string[] = [];
  let totalScore = 0;

  // Check exact name match (highest weight)
  if (normalize(node.name).includes(normalizedQuery)) {
    totalScore += 10;
    matchedFields.push('name');
  }

  // Check display name match (high weight)
  if (normalize(node.displayName).includes(normalizedQuery)) {
    totalScore += 8;
    matchedFields.push('displayName');
  }

  // Check Chinese display name match (high weight for Chinese users)
  if (normalize(node.displayNameZh).includes(normalizedQuery)) {
    totalScore += 8;
    matchedFields.push('displayNameZh');
  }

  // Check description match (medium weight)
  if (normalize(node.description).includes(normalizedQuery)) {
    totalScore += 5;
    matchedFields.push('description');
  }

  // Check Chinese description match
  if (normalize(node.descriptionZh).includes(normalizedQuery)) {
    totalScore += 5;
    matchedFields.push('descriptionZh');
  }

  // Check category match
  if (normalize(node.category).includes(normalizedQuery)) {
    totalScore += 3;
    matchedFields.push('category');
  }

  // Check alias match (high weight - covers common abbreviations)
  const aliases = NODE_ALIASES[node.name] || [];
  for (const alias of aliases) {
    if (normalize(alias).includes(normalizedQuery) || normalizedQuery.includes(normalize(alias))) {
      totalScore += 7;
      matchedFields.push('alias');
      break;
    }
  }

  // Check individual term matches for multi-word queries
  for (const term of queryTerms) {
    if (term.length < 2) continue;

    if (normalize(node.name).includes(term)) {
      totalScore += 3;
    }
    if (normalize(node.displayName).includes(term)) {
      totalScore += 3;
    }
    if (normalize(node.displayNameZh).includes(term)) {
      totalScore += 3;
    }

    // Check property names and display names
    for (const prop of node.properties) {
      if (normalize(prop.displayName).includes(term) || normalize(prop.displayNameZh).includes(term)) {
        totalScore += 1;
        if (!matchedFields.includes('properties')) {
          matchedFields.push('properties');
        }
      }
    }
  }

  return { score: totalScore, matchedFields: [...new Set(matchedFields)] };
}

/**
 * Search for nodes matching a query
 * @param query - Search query (supports English and Chinese)
 * @param options - Search options
 * @returns Array of search results sorted by relevance
 */
export function searchNodes(
  query: string,
  options?: {
    category?: NodeCategory;
    limit?: number;
    minScore?: number;
  }
): NodeSearchResult[] {
  const { category, limit = 10, minScore = 1 } = options || {};

  let candidates = NODE_REGISTRY;

  // Filter by category if specified
  if (category) {
    candidates = candidates.filter((n) => n.category === category);
  }

  // Calculate relevance for each candidate
  const results: NodeSearchResult[] = candidates
    .map((node) => {
      const { score, matchedFields } = calculateRelevance(query, node);
      return { node, relevanceScore: score, matchedFields };
    })
    .filter((r) => r.relevanceScore >= minScore)
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, limit);

  return results;
}

/**
 * Get a node by its exact name
 * @param name - The exact node type name
 * @returns The node type or undefined if not found
 */
export function getNodeByName(name: string): NodeType | undefined {
  return NODE_REGISTRY.find((n) => n.name === name);
}

/**
 * Get all nodes in a specific category
 * @param category - The node category
 * @returns Array of nodes in the category
 */
export function getNodesByCategory(category: NodeCategory): NodeType[] {
  return NODE_REGISTRY.filter((n) => n.category === category);
}

/**
 * Get all available categories with node counts
 */
export function getCategories(): Array<{ category: NodeCategory; count: number }> {
  const counts = new Map<NodeCategory, number>();
  for (const node of NODE_REGISTRY) {
    counts.set(node.category, (counts.get(node.category) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Get essential node information (compact format for token efficiency)
 * Returns only the most important fields for AI context
 */
export function getNodeEssentials(name: string): {
  name: string;
  displayName: string;
  displayNameZh: string;
  description: string;
  descriptionZh: string;
  category: string;
  requiredProperties: Array<{
    name: string;
    displayName: string;
    displayNameZh: string;
    type: string;
    options?: string[];
  }>;
} | null {
  const node = getNodeByName(name);
  if (!node) return null;

  return {
    name: node.name,
    displayName: node.displayName,
    displayNameZh: node.displayNameZh,
    description: node.description,
    descriptionZh: node.descriptionZh,
    category: node.category,
    requiredProperties: node.properties
      .filter((p) => p.required)
      .map((p) => ({
        name: p.name,
        displayName: p.displayName,
        displayNameZh: p.displayNameZh,
        type: p.type,
        options: p.options?.map((o) => `${o.name} (${o.value})`),
      })),
  };
}

/**
 * Get total node count in the registry
 */
export function getNodeCount(): number {
  return NODE_REGISTRY.length;
}
