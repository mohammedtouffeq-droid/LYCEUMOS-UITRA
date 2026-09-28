/**
 * Lyceum Learning OS Core: Graph Traversal & Prerequisite Engine (Web)
 *
 * Provides deterministic DAG traversal, prerequisite chain resolution,
 * blocking gap detection, and source provenance filtering.
 */

import { LearningEdge, LearningNode, PrerequisiteSource } from './types';

export interface PrerequisiteChainResult {
  targetNodeId: string;
  directPrerequisites: LearningNode[];
  allPrerequisites: LearningNode[];
  blockingNodes: LearningNode[];
  depth: number;
  hasCycles: boolean;
}

/**
 * Resolves the full transitive prerequisite chain for a target node.
 * Bounded by maxDepth to prevent excessive recursion.
 */
export function resolvePrerequisites(
  targetNodeId: string,
  nodes: LearningNode[],
  edges: LearningEdge[],
  maxDepth = 8
): PrerequisiteChainResult {
  const nodeMap = new Map<string, LearningNode>(nodes.map((n) => [n.id, n]));
  const directPrereqIds: string[] = [];
  const visited = new Set<string>();
  const allPrereqIds = new Set<string>();
  let hasCycles = false;

  // Step 1: Collect direct prerequisites (edges pointing to targetNodeId with PREREQUISITE_OF or DEPENDS_ON)
  for (const edge of edges) {
    if (edge.toNodeId === targetNodeId && (edge.relation === 'PREREQUISITE_OF' || edge.relation === 'DEPENDS_ON')) {
      directPrereqIds.push(edge.fromNodeId);
    } else if (edge.fromNodeId === targetNodeId && edge.relation === 'DEPENDS_ON') {
      // Alternate direction representation
      directPrereqIds.push(edge.toNodeId);
    }
  }

  // Step 2: DFS traversal for transitive prerequisite closure
  function traverse(currentId: string, currentDepth: number, path: Set<string>) {
    if (currentDepth > maxDepth) return;
    if (path.has(currentId)) {
      hasCycles = true;
      return;
    }
    path.add(currentId);
    visited.add(currentId);

    for (const edge of edges) {
      const isTarget = edge.toNodeId === currentId && (edge.relation === 'PREREQUISITE_OF' || edge.relation === 'DEPENDS_ON');
      if (isTarget) {
        allPrereqIds.add(edge.fromNodeId);
        if (!visited.has(edge.fromNodeId)) {
          traverse(edge.fromNodeId, currentDepth + 1, new Set(path));
        }
      }
    }
  }

  for (const id of directPrereqIds) {
    allPrereqIds.add(id);
    traverse(id, 1, new Set([targetNodeId]));
  }

  const directNodes = directPrereqIds.map((id) => nodeMap.get(id)).filter(Boolean) as LearningNode[];
  const allNodes = Array.from(allPrereqIds).map((id) => nodeMap.get(id)).filter(Boolean) as LearningNode[];

  // Blocking prerequisites are those where mastery is critically low (<55%) or unseen
  const blockingNodes = allNodes.filter(
    (n) => n.status === 'gap' || n.status === 'unseen' || (n.mastery !== null && n.mastery !== undefined && n.mastery < 55)
  );

  return {
    targetNodeId,
    directPrerequisites: directNodes,
    allPrerequisites: allNodes,
    blockingNodes,
    depth: maxDepth,
    hasCycles,
  };
}

/**
 * Returns outgoing downstream concepts that become unlocked or recommended
 * once the current node is mastered.
 */
export function getNextConcepts(
  currentNodeId: string,
  nodes: LearningNode[],
  edges: LearningEdge[]
): LearningNode[] {
  const nodeMap = new Map<string, LearningNode>(nodes.map((n) => [n.id, n]));
  const nextIds = new Set<string>();

  for (const edge of edges) {
    if (
      edge.fromNodeId === currentNodeId &&
      (edge.relation === 'PREREQUISITE_OF' || edge.relation === 'LEADS_TO' || edge.relation === 'BUILDS')
    ) {
      nextIds.add(edge.toNodeId);
    }
  }

  return Array.from(nextIds).map((id) => nodeMap.get(id)).filter(Boolean) as LearningNode[];
}

/**
 * Filter edges by authoritativeness.
 * Enforces the AI Boundary: separates authoritative syllabus links from generative predictions.
 */
export function filterEdgesBySource(
  edges: LearningEdge[],
  allowedSources: PrerequisiteSource[]
): LearningEdge[] {
  const sourceSet = new Set(allowedSources);
  return edges.filter((e) => sourceSet.has(e.source));
}
