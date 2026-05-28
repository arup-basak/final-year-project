import { NotFound } from "@repo/ui/components/not-found"

export default function NotFoundPage() {
  return (
    <NotFound
      title="Documentation Not Found"
      description="The documentation page you're looking for doesn't exist or may have been moved. Try returning to the home page."
      homeHref="/"
    />
  )
}
