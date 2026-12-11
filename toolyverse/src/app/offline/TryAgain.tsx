'use client';

export function TryAgain() {
  return (
    <p>
      <button type="button" className="btn" onClick={() => location.reload()}>
        Try again
      </button>
    </p>
  );
}
