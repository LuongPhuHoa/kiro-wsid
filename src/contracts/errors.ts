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

export class NoFitError extends Error {
  constructor(message = 'No action fits, even after relaxing mode, energy and time') {
    super(message);
    this.name = 'NoFitError';
  }
}

export class InvalidActionError extends Error {
  constructor(message = 'A personal action needs a name and a duration above zero') {
    super(message);
    this.name = 'InvalidActionError';
  }
}

export class NoActiveSessionError extends Error {
  constructor(message = 'No timer session is active') {
    super(message);
    this.name = 'NoActiveSessionError';
  }
}
