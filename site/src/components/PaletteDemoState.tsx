/** The demo counter and last-picked endpoint entry, for the custom-palette demos. */
export function PaletteDemoState({ count, picked }: { count: number; picked: string | null }) {
  return (
    <p className="palette-demo-state">
      Counter: <strong data-testid="count">{count}</strong>
      {picked && <> · Picked: <strong data-testid="picked">{picked}</strong></>}
    </p>
  )
}
