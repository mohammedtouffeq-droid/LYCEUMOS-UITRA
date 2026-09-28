/**
 * Lyceum Learning OS Core: Mobile Graph Traversal Engine
 */

import { MobileLearningEdge, MobileLearningNode, MobilePrerequisiteChainResult } from './types';

/**
 * Resolves the full transitive prerequisite chain for a target node in mobile.
 */
export function resolveMobilePrerequisites(
  targetNodeId: string,
  nodes: MobileLearningNode[],
  edges: MobileLearningEdge[],
  maxDepth = 8
): MobilePrerequisiteChainResult {
  const nodeMap = new Map<string, MobileLearningNode>(nodes.map((n) => [n.id, n]));
  const directPrereqIds: string[] = [];
  const visited = new Set<string>();
  const allPrereqIds = new Set<string>();
  let hasCycles = false;

  for (const edge of edges) {
    if (edge.toNodeId === targetNodeId && (edge.relation === 'PREREQUISITE_OF' || edge.relation === 'DEPENDS_ON')) {
      directPrereqIds.push(edge.fromNodeId);
    }
  }

  function traverse(currentId: string, currentDepth: number, path: Set<string>) {
    if (currentDepth > maxDepth) return;
    if (path.has(currentId)) {
      hasCycles = true;
      return;
    }
    path.add(currentId);
    visited.add(currentId);

    for (const edge of edges) {
      if (edge.toNodeId === currentId && (edge.relation === 'PREREQUISITE_OF' || edge.relation === 'DEPENDS_ON')) {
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

  const directNodes = directPrereqIds.map((id) => nodeMap.get(id)).filter(Boolean) as MobileLearningNode[];
  const allNodes = Array.from(allPrereqIds).map((id) => nodeMap.get(id)).filter(Boolean) as MobileLearningNode[];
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
