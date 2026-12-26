/** Application error with a safe message for API clients. */
export class AppError extends Error {
  constructor(
    readonly code: string,
    readonly clientMessage: string,
    readonly statusCode: number,
    readonly technicalMessage: string,
  ) {
    super(technicalMessage);
    this.name = 'AppError';
  }
}
