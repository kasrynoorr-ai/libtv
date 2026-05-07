'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Lightbulb, Sun, Moon } from 'lucide-react';

interface LightPosition {
  id: string;
  label: string;
  angle: number; // degrees around the subject
  elevation: number; // elevation angle
  x: number; // position in preview (percent)
  y: number; // position in preview (percent)
}

/**
 * 26 light positions arranged in a standard studio lighting ring.
 * Positions are defined by angle and elevation, mapped to 2D preview.
 */
const LIGHT_POSITIONS: LightPosition[] = [
  // Main ring (8 positions)
  { id: 'front', label: '正面', angle: 0, elevation: 0, x: 50, y: 45 },
  { id: 'front-right', label: '右前', angle: 45, elevation: 0, x: 65, y: 40 },
  { id: 'right', label: '右侧', angle: 90, elevation: 0, x: 75, y: 50 },
  { id: 'back-right', label: '右后', angle: 135, elevation: 0, x: 65, y: 60 },
  { id: 'back', label: '背面', angle: 180, elevation: 0, x: 50, y: 65 },
  { id: 'back-left', label: '左后', angle: 225, elevation: 0, x: 35, y: 60 },
  { id: 'left', label: '左侧', angle: 270, elevation: 0, x: 25, y: 50 },
  { id: 'front-left', label: '左前', angle: 315, elevation: 0, x: 35, y: 40 },

  // Upper ring (8 positions, elevated)
  { id: 'upper-front', label: '顶前', angle: 0, elevation: 45, x: 50, y: 25 },
  { id: 'upper-right', label: '顶右', angle: 90, elevation: 45, x: 80, y: 35 },
  { id: 'upper-back', label: '顶后', angle: 180, elevation: 45, x: 50, y: 80 },
  { id: 'upper-left', label: '顶左', angle: 270, elevation: 45, x: 20, y: 35 },

  // Lower ring (6 positions, below)
  { id: 'lower-front', label: '底前', angle: 0, elevation: -30, x: 50, y: 85 },
  { id: 'lower-right', label: '底右', angle: 90, elevation: -30, x: 70, y: 75 },
  { id: 'lower-left', label: '底左', angle: 270, elevation: -30, x: 30, y: 75 },

  // Fill lights (4 positions)
  { id: 'fill-left', label: '补左', angle: 315, elevation: 15, x: 15, y: 45 },
  { id: 'fill-right', label: '补右', angle: 45, elevation: 15, x: 85, y: 45 },
  { id: 'fill-top', label: '顶补', angle: 0, elevation: 60, x: 50, y: 15 },
  { id: 'fill-bottom', label: '底补', angle: 180, elevation: -45, x: 50, y: 90 },

  // Rim lights (4 positions)
  { id: 'rim-top', label: '轮廓顶', angle: 0, elevation: 80, x: 50, y: 5 },
  { id: 'rim-left', label: '轮廓左', angle: 270, elevation: 0, x: 5, y: 45 },
  { id: 'rim-right', label: '轮廓右', angle: 90, elevation: 0, x: 95, y: 45 },
  { id: 'rim-bottom', label: '轮廓底', angle: 180, elevation: -60, x: 50, y: 95 },
];

interface LightingPanelProps {
  onApplyLighting?: (config: LightingConfig) => void;
}

export interface LightingConfig {
  activeLights: string[];
  intensity: number;
  colorTemp: 'cool' | 'warm' | 'neutral';
  rimLight: boolean;
  rimIntensity: number;
}

export function LightingPanel({ onApplyLighting }: LightingPanelProps) {
  const [activeLights, setActiveLights] = useState<Set<string>>(new Set(['front']));
  const [intensity, setIntensity] = useState(80);
  const [colorTemp, setColorTemp] = useState<'cool' | 'warm' | 'neutral'>('neutral');
  const [rimLight, setRimLight] = useState(false);
  const [rimIntensity, setRimIntensity] = useState(50);

  const toggleLight = (id: string) => {
    setActiveLights((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 4) next.add(id); // Max 4 lights
      return next;
    });
  };

  const handleApply = () => {
    onApplyLighting?.({
      activeLights: Array.from(activeLights),
      intensity,
      colorTemp,
      rimLight,
      rimIntensity,
    });
  };

  return (
    <div className="space-y-4 p-4">
      {/* Lighting Preview */}
      <div className="relative w-full aspect-square bg-zinc-900 rounded-xl overflow-hidden max-h-64">
        {/* Head silhouette */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-24 h-28 rounded-[50%] bg-zinc-800 border-2 border-zinc-700" />
        </div>

        {/* Light position dots */}
        {LIGHT_POSITIONS.map((light) => (
          <button
            key={light.id}
            className={`absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-all ${
              activeLights.has(light.id)
                ? 'bg-yellow-400 border-yellow-300 shadow-lg shadow-yellow-400/50 scale-125'
                : 'bg-zinc-700 border-zinc-600 hover:bg-zinc-600'
            }`}
            style={{ left: `${light.x}%`, top: `${light.y}%` }}
            onClick={() => toggleLight(light.id)}
            title={light.label}
          >
            <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[8px] text-muted-foreground whitespace-nowrap">
              {activeLights.has(light.id) && light.label}
            </span>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="space-y-3">
        {/* Intensity */}
        <div>
          <Label className="text-xs text-muted-foreground flex justify-between">
            <span>亮度</span>
            <span>{intensity}%</span>
          </Label>
          <Slider
            value={[intensity]}
            onValueChange={([v]) => setIntensity(v)}
            min={0}
            max={100}
            step={1}
            className="mt-1"
          />
        </div>

        {/* Color Temperature */}
        <div>
          <Label className="text-xs text-muted-foreground mb-2 block">色温</Label>
          <div className="flex gap-1">
            {([
              { key: 'cool', label: '冷', icon: <Moon className="w-3 h-3" /> },
              { key: 'neutral', label: '中性', icon: <Sun className="w-3 h-3" /> },
              { key: 'warm', label: '暖', icon: <Lightbulb className="w-3 h-3" /> },
            ] as const).map(({ key, label, icon }) => (
              <Button
                key={key}
                variant={colorTemp === key ? 'default' : 'outline'}
                size="sm"
                className="flex-1 gap-1 h-8 text-xs"
                onClick={() => setColorTemp(key)}
              >
                {icon}
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Rim Light Toggle */}
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">轮廓光</Label>
          <Button
            variant={rimLight ? 'default' : 'outline'}
            size="sm"
            className="h-7 text-xs"
            onClick={() => setRimLight(!rimLight)}
          >
            {rimLight ? '已开启' : '已关闭'}
          </Button>
        </div>

        {rimLight && (
          <div>
            <Label className="text-xs text-muted-foreground flex justify-between">
              <span>轮廓强度</span>
              <span>{rimIntensity}%</span>
            </Label>
            <Slider
              value={[rimIntensity]}
              onValueChange={([v]) => setRimIntensity(v)}
              min={0}
              max={100}
              step={1}
              className="mt-1"
            />
          </div>
        )}

        {/* Apply Button */}
        <Button className="w-full mt-4" onClick={handleApply}>
          应用灯光
        </Button>
      </div>
    </div>
  );
}
