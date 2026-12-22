import { Command } from 'cmdk'
import { formatBinding, Omnibar } from 'use-kbd'

/**
 * A cmdk palette on use-kbd. `<Omnibar>`'s render function does the use-kbd
 * side: ⌘K, ranking (so cmdk's own filtering is off), endpoints, recents, and
 * running the chosen action. cmdk renders the list and handles arrow keys.
 * Actions that prompt for a number (`\d+` bindings) need `pendingParamAction`
 * / `submitParam`, which this example leaves out.
 */
export function CmdkPalette() {
  return (
    <Omnibar>
      {({ query, setQuery, results, remoteResults, execute, close, inputRef }) => {
        const remoteGroups = new Map<string, typeof remoteResults>()
        for (const r of remoteResults) {
          const group = r.entry.group ?? 'Results'
          remoteGroups.set(group, [...remoteGroups.get(group) ?? [], r])
        }
        return (
          <div className="cmdk-backdrop" onClick={e => { if (e.target === e.currentTarget) close() }}>
            <Command label="Command palette" shouldFilter={false} loop className="cmdk-palette">
              <Command.Input ref={inputRef} value={query} onValueChange={setQuery} placeholder="Search commands and fruits…" />
              <Command.List>
                <Command.Empty>No results</Command.Empty>
                {results.length > 0 && (
                  <Command.Group heading="Actions">
                    {results.map(r => (
                      <Command.Item key={r.id} value={r.id} onSelect={() => execute(r.id)}>
                        <span>{r.action.label}</span>
                        {r.bindings[0] && <kbd>{formatBinding(r.bindings[0])}</kbd>}
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}
                {[...remoteGroups].map(([group, items]) => (
                  <Command.Group key={group} heading={group}>
                    {items.map(r => (
                      <Command.Item key={r.id} value={r.id} onSelect={() => execute(r.id)}>
                        {r.entry.label}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ))}
              </Command.List>
            </Command>
          </div>
        )
      }}
    </Omnibar>
  )
}
