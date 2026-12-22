/** Why a page could not load, so that a failed request never renders as "there is nothing here". */
export interface LoadError {
  /** The server refused: retrying won't help. */
  forbidden: boolean;
  message: string;
}

export function toLoadError(e: unknown): LoadError {
  const response = (e as { response?: { status?: number; data?: { detail?: unknown; message?: unknown } } })?.response;
  if (response?.status === 403) {
    return { forbidden: true, message: 'You don’t have access to this. Ask your administrator if you think you should.' };
  }
  if (!response) {
    return { forbidden: false, message: 'The server didn’t respond. Check your connection and try again.' };
  }
  const detail = response.data?.detail ?? response.data?.message;
  return {
    forbidden: false,
    message: typeof detail === 'string' && detail ? detail : `The server returned an error (${response.status}).`,
  };
}
