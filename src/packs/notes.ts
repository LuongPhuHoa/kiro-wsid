// The fixed sentences of the Starter packs view. A note is chosen by the kind of event and is
// never built from an error message, a record name or any value another Unit sent.

export const PACK_NOTES = {
  intro: 'Choose which packs your suggestions can come from.',
  filterLabel: 'Kind',
  unreadable:
    'Your pack choices could not be read, so every pack is on and the kind is set to All.',
  packNotSaved: 'That switch could not be saved, so it is back as it was.',
  kindNotSaved: 'That kind could not be saved, so it is back as it was.',
  allOff:
    'Every pack is off. Turn one on to get suggestions from it. Actions you add yourself can still be suggested.',
} as const;
