/**
 * Prompt Engine — automatic prompt assembly during node connections.
 *
 * When a node connects to another, this engine reads the source node's
 * data and injects consistency parameters (character refs, camera moves,
 * audio duration, script descriptions) into the target node's prompt.
 */
import type { CharacterNodeData, ScriptRowData } from '@/types/nodes';

export interface PromptContext {
  visualDesc?: string;
  characterRef?: CharacterNodeData;
  cameraMove?: string;
  shotType?: string;
  emotion?: string;
}

/**
 * Assemble a complete prompt for image/video generation from
 * a visual description and optional context from connected nodes.
 */
export function assemblePrompt(visualDesc: string, context?: PromptContext): string {
  let prompt = visualDesc;

  if (context?.characterRef) {
    const char = context.characterRef;
    // Inject character description
    if (char.description) {
      prompt += `, ${char.description}`;
    }
    // Inject consistency parameters (Midjourney-style sref/cref)
    if (char.consistencySeed) {
      prompt += ` --sref ${char.consistencySeed}`;
    }
    if (char.imageUrl) {
      prompt += ` --cref ${char.imageUrl}`;
    }
  }

  if (context?.cameraMove) {
    const cameraTerms: Record<string, string> = {
      zoom_in: 'slow zoom in',
      zoom_out: 'slow zoom out',
      pan_left: 'camera panning left',
      pan_right: 'camera panning right',
      tilt_up: 'camera tilting up',
      tilt_down: 'camera tilting down',
      dolly_in: 'dolly zoom in',
      dolly_out: 'dolly zoom out',
      tracking: 'tracking shot following subject',
      handheld: 'handheld camera, slight shake',
      static: 'static camera, locked off',
      crane_up: 'crane shot rising up',
      crane_down: 'crane shot descending',
      aerial: 'aerial drone shot',
      orbit: 'orbital camera movement around subject',
      whip_pan: 'fast whip pan transition',
      push: 'push in on subject',
      pull: 'pull back from subject',
    };
    const term = cameraTerms[context.cameraMove];
    if (term) prompt += `, ${term}`;
  }

  if (context?.shotType) {
    const shotTerms: Record<string, string> = {
      ECU: 'extreme close up',
      CU: 'close up shot',
      MCU: 'medium close up',
      MS: 'medium shot',
      MLS: 'medium long shot',
      LS: 'long shot',
      ELS: 'extreme long shot, wide angle',
    };
    const term = shotTerms[context.shotType];
    if (term) prompt += `, ${term}`;
  }

  if (context?.emotion) {
    prompt += `, ${context.emotion} atmosphere`;
  }

  return prompt;
}

/**
 * Extract the first usable prompt from a script table row
 * for feeding into an image/video generation node.
 */
export function scriptRowToPrompt(row: ScriptRowData, characterDesc?: string): string {
  let prompt = row.visualDesc;

  if (characterDesc) {
    prompt += `, ${characterDesc}`;
  }

  const shotTerms: Record<string, string> = {
    CU: 'close up shot',
    MS: 'medium shot',
    LS: 'long shot',
  };
  if (row.shotType && shotTerms[row.shotType]) {
    prompt += `, ${shotTerms[row.shotType]}`;
  }

  if (row.emotion) {
    prompt += `, ${row.emotion} atmosphere`;
  }

  return prompt;
}
