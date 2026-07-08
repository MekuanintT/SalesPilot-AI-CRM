export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-3xl font-bold">SalesPilot AI CRM</h1>
      <p className="text-muted-foreground max-w-md text-center">
        Frontend scaffold is running. Next up: auth pages, dashboard shell, and
        the sales pipeline Kanban board.
      </p>
      <code className="rounded-md bg-muted px-3 py-1 text-sm">
        API: {process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api'}
      </code>
    </main>
  );
}
