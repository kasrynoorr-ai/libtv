/**
 * ScriptNode type definitions — structured screenplay/scene data model.
 * Mirrors the TipTap editor output with scene, shot, and character breakdown.
 */

export interface ScriptNodeData {
  content: Record<string, any> | null; // TipTap JSONContent
  scenes: Scene[];
  characters: Character[];
  metadata: {
    genre: 'short-drama' | 'ad' | 'film' | 'mv' | 'other';
    duration?: number; // Estimated duration in seconds
    locations: string[];
  };
}

export interface Scene {
  id: string;
  number: number;
  title: string;
  location: string;
  time: 'day' | 'night' | 'dusk' | 'dawn';
  description: string;
  shots: Shot[];
  characterIds: string[];
}

export interface Shot {
  id: string;
  type: 'wide' | 'medium' | 'close' | 'extreme-close';
  description: string;
  duration: number;
  cameraMovement?: 'pan' | 'tilt' | 'zoom' | 'dolly' | 'static';
  dialogue?: {
    characterId: string;
    text: string;
    emotion?: string;
  };
}

export interface Character {
  id: string;
  name: string;
  description: string;
  archetype?: string;
}
