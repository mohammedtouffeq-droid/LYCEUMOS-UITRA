import {selectedExamples,selectedPacks} from './curriculum/expansion';
import bundle from './curriculum/lessons.json';
import packsData from './curriculum/packs.json';
import type { CompositeLesson, LearningBlock } from './content/types';

export interface CurriculumPack {
  id: string;
  name: string;
  country: string;
  region: string;
  level: string;
  source: string;
  subjects: Array<{
    id?: string;
    name: string;
    units: Array<{
      name: string;
      topics: string[];
      video_chapter?: string;
    }>;
  }>;
}

const allPacks: CurriculumPack[] = [...packsData.packs, ...selectedPacks];

export function listCurriculumPacks() {
  return allPacks.map(p => ({
    id: p.id,
    name: p.name,
    country: p.country,
    region: p.region,
    level: p.level,
    source: p.source,
    subjects: p.subjects.length,
    content_units: p.subjects.reduce((acc, s) => acc + (s.units?.length || 0), 0),
    topics: p.subjects.reduce((acc, s) => acc + (s.units?.reduce((uacc, u) => uacc + (u.topics?.length || 0), 0) || 0), 0),
  }));
}

export function getCurriculumPack(packId: string): CurriculumPack | null {
  const cleanId = packId.toLowerCase().trim();
  const match = allPacks.find(p => p.id.toLowerCase() === cleanId);
  return match || null;
}

export function searchCurriculum(q: string) {
  const query = q.toLowerCase().trim();
  const results: Array<{ pack_id: string; pack_name: string; subject: string; unit: string; topic: string; slug: string }> = [];

  for (const p of allPacks) {
    for (const s of p.subjects || []) {
      for (const u of s.units || []) {
        for (const t of u.topics || []) {
          if (!query || t.toLowerCase().includes(query) || s.name.toLowerCase().includes(query) || u.name.toLowerCase().includes(query)) {
            const slug = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            results.push({
              pack_id: p.id,
              pack_name: p.name,
              subject: s.name,
              unit: u.name,
              topic: t,
              slug,
            });
            if (results.length >= 60) return results;
          }
        }
      }
    }
  }

  return results;
}

const links: Record<string, string> = bundle.index;
const lessons: Record<string, typeof bundle.lessons.photosynthesis> = bundle.lessons;

export function getExample(packId: string, slug: string) {
  const key = links[packId + ':' + slug];
  return key ? lessons[key] : selectedExamples[packId + ':' + slug];
}

export function generateCompositeLesson(packId: string, topicSlug: string): CompositeLesson | null {
  const pack = getCurriculumPack(packId);
  if (!pack) return null;
  for (const subject of pack.subjects) {
    for (const unit of subject.units) {
      const topic = unit.topics.find(t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === topicSlug);
      if (!topic) continue;
      const label = topic;
      const example = getExample(pack.id, topicSlug);
      const id = pack.id + ':' + topicSlug;
      const blocks: LearningBlock[] = [];
      function add(type: LearningBlock['block_type'], title: string, payload: Record<string, unknown>) {
        blocks.push({
          id: id + ':' + type, sequence: blocks.length + 1, block_type: type, title, payload,
          teaches_concepts: [label], case_competency_uris: [],
          author_attribution: 'Lyceum', provenance: example ? 'CURRICULUM_AUTHORED' : 'SYSTEM_DERIVED',
          content_hash: '',
        });
      }
      if (example) {
        add('concept_explanation', example.title, { body: example.concept, key_takeaways: example.key_takeaways });
        const [problem, ...steps] = example.solved_example.split('\n').filter(Boolean);
        add('worked_example', 'Worked example', {
          problem, solution: steps.pop() || '', steps: steps.map((explanation, i) => ({ explanation, step_number: i + 1 })),
        });
        const check = example.check_in;
        add('check_in_question', 'Check your understanding', {
          question: check.question, options: check.choices, correct_index: check.correct_index, explanation: check.explanation,
        });
      } else {
        add('concept_explanation', 'Topic outline only', {
          body: 'This topic is listed in the catalog. A worked lesson is not available yet.',
          key_takeaways: [],
        });
      }
      return {
        pack_id: pack.id, topic_slug: topicSlug, title: topic, subject: subject.name, unit: unit.name,
        version: packsData.version, content_hash: '', estimated_minutes: example ? 10 : 0,
        blocks, downloads: {}, resources: { official: pack.source },
      };
    }
  }
  return null;
}
