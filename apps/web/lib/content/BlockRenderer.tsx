'use client';

import React from 'react';
import type { LearningBlock } from './types';
import {
  LearningObjectiveBlock,
  ConceptExplanationBlock,
  DefinitionBlock,
  WorkedExampleBlock,
  CommonMistakeBlock,
  AnalogyBlock,
  SummaryBlock,
} from './CoreBlocks';
import {
  DiagramSvgBlock,
  MathFormulaBlock,
  CodeSnippetBlock,
} from './VisualBlocks';
import {
  VideoStreamBlock,
  AudioExplanationBlock,
  InteractiveTranscriptBlock,
} from './MediaBlocks';
import {
  CheckInQuestionBlock,
  SandboxEmbedBlock,
} from './InteractiveBlocks';

export interface BlockRendererProps {
  block: LearningBlock;
  packId?: string;
  topicSlug?: string;
}

export function BlockRenderer({ block, packId = '', topicSlug = '' }: BlockRendererProps) {
  if (!block) return null;

  switch (block.block_type) {
    case 'learning_objective':
      return <LearningObjectiveBlock block={block} />;

    case 'concept_explanation':
    case 'key_idea':
    case 'callout_hint':
      return <ConceptExplanationBlock block={block} />;

    case 'definition':
      return <DefinitionBlock block={block} />;

    case 'worked_example':
    case 'step_by_step':
      return <WorkedExampleBlock block={block} />;

    case 'common_mistake':
      return <CommonMistakeBlock block={block} />;

    case 'analogy':
      return <AnalogyBlock block={block} />;

    case 'summary':
      return <SummaryBlock block={block} />;

    case 'diagram_svg':
    case 'concept_map':
      return <DiagramSvgBlock block={block} />;

    case 'math_formula':
      return <MathFormulaBlock block={block} />;

    case 'code_snippet':
      return <CodeSnippetBlock block={block} />;

    case 'video_stream':
      return <VideoStreamBlock block={block} />;

    case 'audio_explanation':
      return <AudioExplanationBlock block={block} />;

    case 'interactive_transcript':
      return <InteractiveTranscriptBlock block={block} />;

    case 'check_in_question':
    case 'interactive_activity':
      return (
        <CheckInQuestionBlock
          block={block}
          packId={packId}
          topicSlug={topicSlug}
        />
      );

    case 'sandbox_embed':
      return <SandboxEmbedBlock block={block} />;

    default:
      return (
        <div
          role="region"
          aria-label={block.title || 'Learning Content Block'}
          style={{
            padding: '16px',
            borderRadius: '12px',
            backgroundColor: 'var(--color-bg-secondary, #1a202c)',
            border: '1px solid var(--color-border-subtle, #2d3748)',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              fontSize: '11px',
              fontFamily: 'monospace',
              color: 'var(--color-text-secondary, #a0aec0)',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            Block #{block.sequence} • {block.block_type}
          </div>
          {block.title && (
            <h4
              style={{
                fontSize: '16px',
                fontWeight: 600,
                color: 'var(--color-text-primary, #ffffff)',
                marginBottom: '10px',
              }}
            >
              {block.title}
            </h4>
          )}
          <pre
            style={{
              fontSize: '12px',
              color: 'var(--color-text-muted, #718096)',
              overflowX: 'auto',
              whiteSpace: 'pre-wrap',
            }}
          >
            {JSON.stringify(block.payload, null, 2)}
          </pre>
        </div>
      );
  }
}
