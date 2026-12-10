// Errors that cross a Unit boundary. They are thrown and caught by the caller.

export class UnreadableDataError extends Error {
  constructor(message = 'Saved data cannot be read') {
    super(message);
    this.name = 'UnreadableDataError';
  }
}

export class StorageFullError extends Error {
  constructor(message = 'Saved data cannot be written') {
    super(message);
    this.name = 'StorageFullError';
  }
}

export type NoFitReason = 'no-match' | 'all-packs-off' | 'time-missing';

export class NoFitError extends Error {
  readonly reason: NoFitReason;
  constructor(
    reason: NoFitReason = 'no-match',
    message = 'No action fits, even after relaxing mode, energy and time',
  ) {
    super(message);
    this.name = 'NoFitError';
    this.reason = reason;
  }
}

export class InvalidActionError extends Error {
  /** The fields to fix, so a form can mark each one. */
  readonly fields: string[];
  constructor(
    message = 'A personal action needs a name and a duration above zero',
    fields: string[] = [],
  ) {
    super(message);
    this.name = 'InvalidActionError';
    this.fields = fields;
  }
}

export class NoActiveSessionError extends Error {
  constructor(message = 'No timer session is active') {
    super(message);
    this.name = 'NoActiveSessionError';
  }
}
