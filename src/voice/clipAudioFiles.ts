// Seeded sample clip id -> its recording in assets/audio/.
// To swap a recording, replace the file (keep the name); to add one, add a line here.
// A clip with no entry, or whose file fails to load, streams its transcript text-only.
export const CLIP_AUDIO: Record<string, number> = {
  'queue-meena': require('../../assets/audio/meena.m4a'),
  'queue-ritu': require('../../assets/audio/ritu.m4a'),
  'clip-counter-banter': require('../../assets/audio/counter-banter.m4a'),
  'clip-voice-undo': require('../../assets/audio/voice-undo.m4a'),
  'clip-draft-sku': require('../../assets/audio/new-item.m4a'),
};
