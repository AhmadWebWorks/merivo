export default function WorkspaceLoading() {
  return (
    <main aria-label="Loading workspace" className="mx-auto w-full max-w-6xl animate-pulse px-4 py-8 sm:px-6">
      <div className="h-3 w-32 rounded bg-muted"/>
      <div className="mt-3 h-9 w-56 rounded bg-muted"/>
      <div className="mt-3 h-4 w-80 max-w-full rounded bg-muted"/>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({length:4},(_,i)=><div key={i} className="h-32 rounded-xl border border-border bg-card p-5"><div className="h-3 w-24 rounded bg-muted"/><div className="mt-5 h-8 w-20 rounded bg-muted"/><div className="mt-3 h-3 w-28 rounded bg-muted"/></div>)}
      </div>
      <div className="mt-8 h-64 rounded-2xl border border-border bg-card"/>
    </main>
  )
}
