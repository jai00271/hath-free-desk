import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type IconName =
  | 'mic'
  | 'mic-off'
  | 'stop'
  | 'play'
  | 'check'
  | 'check-circle'
  | 'refresh'
  | 'qr'
  | 'send'
  | 'plus'
  | 'minus'
  | 'copy'
  | 'share'
  | 'whatsapp'
  | 'trash'
  | 'close'
  | 'sparkle'
  | 'camera'
  | 'image'
  | 'receipt'
  | 'package'
  | 'undo'
  | 'volume'
  | 'slash'
  | 'chevron-right'
  | 'help'
  | 'keyboard'
  | 'arrow-right'
  | 'more'
  | 'pencil'
  | 'alert';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function Icon({
  name,
  size = 22,
  color = '#111827',
  strokeWidth = 2,
}: IconProps) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  switch (name) {
    case 'mic':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="9" y="2" width="6" height="12" rx="3" {...common} />
          <Path d="M5 10v2a7 7 0 0 0 14 0v-2" {...common} />
          <Line x1="12" y1="19" x2="12" y2="22" {...common} />
          <Line x1="8" y1="22" x2="16" y2="22" {...common} />
        </Svg>
      );
    case 'mic-off':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="2" y1="2" x2="22" y2="22" {...common} />
          <Path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" {...common} />
          <Path d="M5 10v2a7 7 0 0 0 12 5" {...common} />
          <Path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" {...common} />
          <Path d="M9 9v3a3 3 0 0 0 5.12 2.12" {...common} />
          <Line x1="12" y1="19" x2="12" y2="22" {...common} />
        </Svg>
      );
    case 'stop':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="10" {...common} />
          <Rect x="9" y="9" width="6" height="6" rx="1" fill={color} stroke="none" />
        </Svg>
      );
    case 'play':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M8 5.5v13l11-6.5-11-6.5z" fill={color} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
        </Svg>
      );
    case 'check':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Polyline points="20 6 9 17 4 12" {...common} />
        </Svg>
      );
    case 'check-circle':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="10" {...common} />
          <Polyline points="8.5 12.5 11 15 16 9.5" {...common} />
        </Svg>
      );
    case 'refresh':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M21 12a9 9 0 1 1-2.64-6.36" {...common} />
          <Polyline points="21 3 21 9 15 9" {...common} />
        </Svg>
      );
    case 'qr':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="3" y="3" width="7" height="7" rx="1.5" {...common} />
          <Rect x="14" y="3" width="7" height="7" rx="1.5" {...common} />
          <Rect x="3" y="14" width="7" height="7" rx="1.5" {...common} />
          <Path d="M14 14h3v3h-3zM20 14v3M14 20h7" {...common} />
        </Svg>
      );
    case 'send':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M22 2 11 13" {...common} />
          <Path d="M22 2 15 22l-4-9-9-4 20-7z" {...common} />
        </Svg>
      );
    case 'plus':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="12" y1="5" x2="12" y2="19" {...common} />
          <Line x1="5" y1="12" x2="19" y2="12" {...common} />
        </Svg>
      );
    case 'minus':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="5" y1="12" x2="19" y2="12" {...common} />
        </Svg>
      );
    case 'copy':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="9" y="9" width="13" height="13" rx="2" {...common} />
          <Path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" {...common} />
        </Svg>
      );
    case 'share':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="18" cy="5" r="3" {...common} />
          <Circle cx="6" cy="12" r="3" {...common} />
          <Circle cx="18" cy="19" r="3" {...common} />
          <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" {...common} />
          <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" {...common} />
        </Svg>
      );
    case 'whatsapp':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
            {...common}
          />
        </Svg>
      );
    case 'trash':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Polyline points="3 6 5 6 21 6" {...common} />
          <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" {...common} />
        </Svg>
      );
    case 'close':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="18" y1="6" x2="6" y2="18" {...common} />
          <Line x1="6" y1="6" x2="18" y2="18" {...common} />
        </Svg>
      );
    case 'sparkle':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" {...common} />
        </Svg>
      );
    case 'camera':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" {...common} />
          <Circle cx="12" cy="13" r="4" {...common} />
        </Svg>
      );
    case 'image':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="3" y="3" width="18" height="18" rx="3" {...common} />
          <Circle cx="8.5" cy="8.5" r="1.5" fill={color} stroke="none" />
          <Polyline points="21 15 16 10 5 21" {...common} />
        </Svg>
      );
    case 'receipt':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4 3v18l3-2 2.5 2 2.5-2 2.5 2 2.5-2 3 2V3z" {...common} />
          <Line x1="8" y1="8" x2="16" y2="8" {...common} />
          <Line x1="8" y1="12" x2="14" y2="12" {...common} />
        </Svg>
      );
    case 'package':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M16.5 9.4 7.55 4.24" {...common} />
          <Path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" {...common} />
          <Polyline points="3.27 6.96 12 12.01 20.73 6.96" {...common} />
          <Line x1="12" y1="22.08" x2="12" y2="12" {...common} />
        </Svg>
      );
    case 'undo':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Polyline points="9 14 4 9 9 4" {...common} />
          <Path d="M20 20v-7a4 4 0 0 0-4-4H4" {...common} />
        </Svg>
      );
    case 'volume':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M11 5 6 9H2v6h4l5 4V5z" {...common} />
          <Path d="M15.54 8.46a5 5 0 0 1 0 7.07" {...common} />
          <Path d="M19.07 4.93a10 10 0 0 1 0 14.14" {...common} />
        </Svg>
      );
    case 'slash':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="9" {...common} />
          <Line x1="5.6" y1="5.6" x2="18.4" y2="18.4" {...common} />
        </Svg>
      );
    case 'chevron-right':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Polyline points="9 18 15 12 9 6" {...common} />
        </Svg>
      );
    case 'help':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="10" {...common} />
          <Path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" {...common} />
          <Line x1="12" y1="17" x2="12.01" y2="17" {...common} />
        </Svg>
      );
    case 'keyboard':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="2" y="5" width="20" height="14" rx="2.5" {...common} />
          <Line x1="6" y1="9" x2="6.01" y2="9" {...common} />
          <Line x1="10" y1="9" x2="10.01" y2="9" {...common} />
          <Line x1="14" y1="9" x2="14.01" y2="9" {...common} />
          <Line x1="18" y1="9" x2="18.01" y2="9" {...common} />
          <Line x1="7" y1="15" x2="17" y2="15" {...common} />
        </Svg>
      );
    case 'arrow-right':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="5" y1="12" x2="19" y2="12" {...common} />
          <Polyline points="12 5 19 12 12 19" {...common} />
        </Svg>
      );
    case 'more':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="5" r="2" fill={color} stroke="none" />
          <Circle cx="12" cy="12" r="2" fill={color} stroke="none" />
          <Circle cx="12" cy="19" r="2" fill={color} stroke="none" />
        </Svg>
      );
    case 'pencil':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" {...common} />
          <Line x1="12" y1="21" x2="21" y2="21" {...common} />
        </Svg>
      );
    case 'alert':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" {...common} />
          <Line x1="12" y1="9" x2="12" y2="13" {...common} />
          <Line x1="12" y1="17" x2="12.01" y2="17" {...common} />
        </Svg>
      );
  }
}
