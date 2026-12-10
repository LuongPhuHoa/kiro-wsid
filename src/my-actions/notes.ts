// The fixed sentences of the My actions view. A note is chosen by the kind of event and is never
// built from an error message, a record name or any value another Unit sent.

export const ACTION_NOTES = {
  intro: 'Actions you add here can be suggested along with the starter packs.',
  empty: 'No actions of your own yet. Add one and it can be suggested.',
  unreadable:
    'Your own actions could not be read, so the list starts empty. You can still add one.',
  saveFailed: 'That action could not be saved. What you typed is still here.',
  deleteFailed: 'That action could not be deleted, so it is still in the list.',
  gone: 'That action is no longer there. The list has been refreshed.',
  fixFields: 'Check the details and try again.',
} as const;

/** The short sentence under a field (functional spec, form validation). */
export const FIELD_ERRORS = {
  nameEmpty: 'Give it a name.',
  nameLong: 'Keep the name to 60 characters.',
  duration: 'Use a whole number of minutes from 1 to 240.',
  energy: 'Choose an energy.',
} as const;

export const savedText = (name: string): string => `Saved ${name}`;
export const deletedText = (name: string): string => `Deleted ${name}`;
export const confirmText = (name: string): string => `Delete ${name}?`;
